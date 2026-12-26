import {fisica,setup} from './fichas.js'
import {agarra,agua,superficie} from './piso.js'
import {resetRide,sampleRide} from './ride.js'
import {stepAero,stepBrakes} from './thermals.js'
import {bank,clamp,curve,grade,heading,mix,smooth,tunnelShade,LENGTH} from './route.js'

// Modelo do carro: quatro rodas que giram por conta própria, cada uma com o seu pneu, o seu peso e o seu chão.
// Os números de cada carro moram em fichas.js, os de cada chão em piso.js. O texto que explica tudo: docs/FISICA.md.
export {fisica,setup}
const {abs,asin,atan,atan2,cos,exp,hypot,max,min,sign,sin,sqrt,tan}=Math
export const damp=(a,b,g,t)=>mix(a,b,1-exp(-g*t))
const GRAVITY=9.81,AIR=1.2,RPM=30/Math.PI

export function setRatio(s,snap){
  const cfg=fisica(s)
  const gears=cfg.gears
  const speed=s.kmh
  let next=s.vel<-.08||s.reverseHold>.39?-1:clamp(s.gear,1,gears.length)
  if(!snap&&s.manual&&!s.autopilot&&next>0){
    // The automatic clutch selects first again at a complete stop.
    // Buffer a single paddle pull through the previous torque cut. Check
    // the speed at engagement, as a locked wheel may already have recovered.
    if(speed<3.7&&s.throttle<.03&&s.brake>.09)next=1
    if(s.request&&s.shift<=0){
      const selected=next+s.request
      if(selected>=1&&selected<=gears.length){
        const fraction=speed/gears[selected-1]
        if(s.request<0&&fraction>.985)s.event('shiftLimit')
        else if(s.request<0||fraction>.13)next=selected
      }
      s.request=0
    }
  }else{
    s.request=0
    const point=.80+.155*s.throttle
    while(next>0&&next<gears.length&&speed>gears[next-1]*point)next++
    while(next>1&&speed<gears[next-2]*(.585+.172*s.throttle))next--
  }
  if(next!==s.gear&&(snap||next===-1||s.gear===-1||s.shift<=0)){
    if(!snap&&speed>12&&next>0){
      const length=next>s.gear?cfg.troca:min(.126,cfg.troca)
      s.shiftFrom=s.gear
      s.shift=s.shiftLength=length
      s.downshift=next<s.gear
      s.event('shift',next-s.gear)
    }
    s.gear=next
  }
  return speed/(s.gear===-1?48:gears[s.gear-1])*cfg.redline
}

// ---- ajudas ao polegar. Tudo o que NÃO é física de carro está nesta tabela, e só nela (docs/FISICA.md explica).
//   agarra    aderência extra
//   curva     quanto o carro segue a estrada sozinho com o dedo parado
//   alinha    com que pressa ele volta a apontar para a estrada
//   volante   quanto o dedo pode passar do pico do pneu da frente
//   cede      quanto o freio alivia com o dedo todo virado, para o carro ainda desviar freando
//   tc, esc   multiplicam o que a eletrônica de cada carro já faz
export const AJUDAS={
  auto:{agarra:1.10,curva:1,alinha:3.92,volante:1.02,cede:.3,tc:.8,esc:1.3},
  tour:{agarra:1.15,curva:.889,alinha:3.2,volante:1.08,cede:.5,tc:1,esc:1},
  // carro puro, sem ajuda nenhuma: é assim que testes/fisica.mjs mede contra o carro de verdade
  banco:{agarra:1,curva:0,alinha:0,volante:1,cede:0,tc:1,esc:0},
  sport:{agarra:1,curva:.436,alinha:2.6,volante:1.25,cede:0,tc:1.5,esc:.5}
}
const ajudaDe=s=>s.autopilot?AJUDAS.auto:AJUDAS[s.assist]??AJUDAS.sport

// Inércia de uma roda com pneu (kg·m²) e quanto o motor pesa para girar, visto pelo torque dele.
const RODA=1.25,girador=cfg=>.10+.00015*cfg.torqueMax
const relacao=(cfg,g)=>cfg.redline/RPM*cfg.radius*3.6/(g<0?48:cfg.gears[g-1])
const trem={torque:0,inercia:0,brake:0,resist:0}

// Motor, embreagem e câmbio: devolve o torque que chega às rodas e o que segura o carro fora dos pneus.
function powertrain(s,cfg,dt){
  const u=s.vel, speed=abs(u), hand=s.hand
  if(s.reverseHold>.39){
    if(s.throttle>.18||s.brake<.125||s.wrecked)s.reverseHold=0
  }else if(!s.wrecked&&s.brake>.47&&speed<.16&&s.throttle<.05&&hand<.1&&s.d>.04){
    s.reverseHold+=dt
  }else s.reverseHold=0
  s.shift=max(0,s.shift-dt)
  s.setRatio(s.wrecked)
  const back=s.gear<0
  const rev=cfg.redline
  const throttle=back?(s.reverseHold>.39?s.brake:0):s.throttle
  const brake=s.wrecked ? .845:back?(s.reverseHold<.39?max(.22,s.throttle):0):s.brake
  s.brakeLight=s.wrecked?1:back?(s.throttle>.18?s.throttle:0):s.brake
  s.reverseLight=back&&!s.wrecked?1:0
  const G=relacao(cfg,s.gear)
  // O giro vem das rodas de tração, não da estrada: roda patinando faz o motor gritar.
  const coupled=abs(s.wheelRate)*G*RPM
  const idle=cfg.idle+sin(8.7*s.time)*27+sin(14.5*s.time)*14+
    s.engineDamage*(sin(31.3*s.time)*65+sin(11.9*s.time)*42)
  // Embreagem patinando na largada: o motor fica perto do giro de largada até a roda alcançar.
  const clutch=max(idle,idle+throttle*(cfg.largada-cfg.idle+hand*900)-coupled*.35)
  const revFlare=hand*throttle*1248
  const paddle=s.manual&&!s.autopilot&&!s.wrecked&&!back
  const match=paddle&&s.downshift&&s.shift>0?sin(Math.PI*s.shift/s.shiftLength):0
  const rpm=s.wrecked?idle:clamp(max(clutch,coupled+revFlare+match*267),min(810,cfg.idle-90),rev)
  s.rpm=damp(s.rpm,rpm,s.shift>0?24:14,dt)
  const load=s.rpm/rev,over=max(load,coupled/rev)
  const opening=paddle?max(throttle*(1-smooth(.968,1.,over)),match*.15)
    :throttle*(1-smooth(.968,1.015,over))
  // Turbo demora a encher e esvazia na hora.
  s.driveLoad=damp(s.driveLoad,opening,opening>s.driveLoad?1/cfg.delivery:20,dt)
  const shiftCut=s.shift>0?smooth(1,.77,s.shift/s.shiftLength)*smooth(.03,.59,s.shift/s.shiftLength):0
  const at=clamp(max(coupled,clutch),0,rev+150)*.01,i=at|0
  const full=mix(cfg.torque[i],cfg.torque[i+1],at-i)*(1+1.25*s.nitro)*(s.preparo??1)
  const limited=cfg.limitador?1-smooth(cfg.speed-3,cfg.speed+1,s.kmh):1
  const pull=full*s.driveLoad*limited*(1-.92*shiftCut)*(1-.454*s.engineDamage)*(1-.839*brake)
  // Tirou o pé: o próprio motor segura as rodas, mais ainda em giro alto.
  const drag=cfg.torqueMax*(.045+.095*load+(paddle?.05*load*load:0))*(1-s.driveLoad)*
    (1-shiftCut)*smooth(1.2,4.5,speed)*(back?0:1)
  const linked=clamp((coupled-clutch*.55)/(clutch*.45),0,1)*(1-shiftCut)
  trem.torque=s.wrecked?0:(back?-1:1)*(pull-drag)*G*cfg.rendimento
  trem.inercia=s.wrecked?0:linked*girador(cfg)*G*G
  trem.brake=brake
  // Ar, chapa amassada e guard-rail raspando. O rolamento mora em cada roda.
  const air=(.5*AIR*cfg.cda*speed*speed+s.ride.wingDragN)/cfg.weight
  const scrub=s.scrape*(.34+.076*speed+(.00083+.00126*s.grinding)*speed*speed)
  const bent=s.bodyWear*(.271+.000546*speed*speed)
  trem.resist=air+scrub+bent
  return trem
}

// ---- pneu
// Fórmula mágica com deslize combinado. O deslize de cada direção é dividido pelo seu pico: 1 é o máximo do pneu.
// Os dois se somam como vetores, então quem freia demais perde curva e quem curva demais perde freio (elipse).
// A roda gira por conta própria: motor empurra, freio segura, o chão puxa. A conta do giro é implícita
// (Newton dentro de um intervalo seguro), por isso não explode nem com passo longo.
const pneu={fx:0,fy:0,corte:0,freou:0}
function rolling(w,vx,vy,torque,brake,I,dt,R,muX,muY,N,peakX,peakY,tc,abs_){
  const {B,C}=w.piso
  const ground=max(abs(vx),3),ix=1/(ground*peakX*w.piso.pico)
  const sy=-vy/(ground*tan(peakY*w.piso.pico))
  if(w.omega===null)w.omega=vx/R // primeira vez depois de reposicionar o carro
  const before=w.omega,turn=abs(before)>.4?sign(before):sign(abs(torque)>brake?torque:vx)||1
  const T=torque-turn*brake,top=muX*N
  let lo=before+dt*(T-R*top)/I,hi=before+dt*(T+R*top)/I
  let x=clamp(before,lo,hi),f=0,q=0
  for(let n=0;n<7;n++){
    const sx=(x*R-vx)*ix,s=hypot(sx,sy),z=B*s,a=C*atan(z)
    f=sin(a)
    q=s>1e-6?f/s:B*C
    const g=I*(x-before)-dt*(T-R*top*q*sx)
    if(g>0)hi=x;else lo=x
    const dq=s>1e-6?(cos(a)*C*B/(1+z*z)-q)/s:0
    const slope=I+dt*R*R*ix*top*max(0,q+(s>1e-6?sx*sx/s*dq:0))
    let next=x-g/slope
    if(!(next>=lo&&next<=hi))next=.5*(lo+hi)
    const step=abs(next-x)
    x=next
    if(step<.004)break
  }
  if(x*turn<=0&&brake>=abs(torque)&&brake>0)x=0 // travou
  const free=x
  let sx=(x*R-vx)*ix
  if(tc&&torque*turn>0&&sx*turn>0){
    // Controle de tração: deixa passar até "tc" vezes o pico, menos o que a curva já está usando.
    const limit=sqrt(max(.12,tc*tc-sy*sy))
    if(sx*turn>limit){sx=turn*limit;x=vx/R+sx/(ix*R)}
  }else if(abs_&&brake>0&&sx*turn<0&&abs(vx)>2.2){
    const limit=abs_*sqrt(max(.2,1.15-.7*sy*sy))
    if(-sx*turn>limit){sx=-turn*limit;x=vx/R+sx/(ix*R)}
  }
  const s=hypot(sx,sy)
  f=sin(C*atan(B*s))
  q=s>1e-6?f/s:B*C
  w.omega=x
  w.kappa=sx
  const fx=pneu.fx=top*q*sx,fy=pneu.fy=muY*N*q*sy
  pneu.corte=clamp(abs(free-x)*I/(dt*max(60,abs(torque)+brake)),0,1)
  pneu.freou=brake>0?clamp(turn*(torque-R*fx-I*(x-before)/dt),0,brake):0
  return s>1e-6?f:0
}

export function resetChassis(s){
  Object.assign(s,{
    vel:0,sideVel:0,lat:0,yaw:0,rot:0,steer:0,slide:0,angle:0,wheel:0,
    gear:1,rpm:934,shift:0,shiftLength:0,request:0,downshift:false,driveLoad:0,throttle:0,brake:0,hand:0,reverseHold:0,
    brakeLight:0,reverseLight:0,frontWheel:0,rearWheel:0,
    pitch:0,roll:0,heave:0,shake:0,slip:0,camYaw:0,camRoll:0,lamps:0,
    ax:0,ay:0,normalG:1,abs:0,tcs:0,pitchRate:0,rollRate:0,heaveRate:0,
    scrape:0,grinding:0,damage:0,bodyWear:0,alignment:0,hitTimer:0,contact:null,wrecked:false,wreckTime:0,incident:null,
    curb:0,steerDemand:0,frontSlip:0,rearSlip:0,slipRatio:0,
    engineDamage:0,tyreDamage:[0,0,0,0],nitro:0,wheelRate:0
  })
  resetRide(s)
}

// Quanto o carro aguenta de lado neste ponto, em m/s². É o que motorista de verdade sente no banco: serve ao
// robô de teste, ao piloto automático e à cabeça da polícia para escolher a velocidade de curva.
export function capacidade(s,d=s.d,l=s.l){
  const cfg=fisica(s),p=superficie(d,l)
  return cfg.mu*agarra(p,agua(s,tunnelShade(d)),cfg.terra)*GRAVITY*.93*ajudaDe(s).agarra
}

// Coordinates use forward and right. Positive yaw and wheel lock turn right.
// Relative yaw rotates the body from the centreline tangent. Turning on a
// banked curve changes this tangent even with both wheels pointed straight.
const torques=[0,0,0,0],brakes=[0,0,0,0]
export function stepChassis(s,input,dt){
  const cfg=fisica(s),help=ajudaDe(s),mass=cfg.weight,R=cfg.radius
  const auto=s.autopilot
  const hand=s.wrecked?0:clamp(+input.hand||0,0,1)
  const turn=s.wrecked?0:clamp(+input.turn||0,-1,1)
  const gas=s.wrecked?0:clamp(+input.throttle||0,0,1)
  const stop=s.wrecked ? .83:clamp(+input.brake||0,0,1)
  s.throttle=damp(s.throttle,gas,gas>s.throttle?19:31,dt)
  s.hand=damp(s.hand,hand,hand>s.hand?13:8,dt)
  s.brake=damp(s.brake,stop,26,dt)
  s.angle=damp(s.angle,turn,auto?19:turn===0?13.4:turn*s.angle<0?11.2:7.8,dt)
  const u=s.vel,v=s.sideVel,r=s.rot,speed=abs(u)
  const slope=grade(s.d)
  const incline=bank(s.d)-.00234*s.l
  const k=curve(s.d)
  const rRoad=heading(s.d)
  const cy=cos(s.yaw),sy=sin(s.yaw)
  const pitchGrade=(grade(s.d+2)-grade(s.d-2))*.25
  const vertical=clamp(1+speed*speed*pitchGrade/GRAVITY,.69,1.251)
  s.normalG=damp(s.normalG,vertical,8,dt)
  s.lamps=tunnelShade(s.d)
  stepAero(s,dt)
  const wingDown=s.ride.wingDownN/mass
  const g=GRAVITY*(s.normalG+cfg.aero*speed*speed)+wingDown
  // The moving blade is 0.67 m behind the rear axle, about 1.07 m high.
  // Its additional force changes the balance as well as total tyre load.
  const aft=wingDown*(cfg.front+.67/cfg.wb)
  const dragMoment=s.ride.wingDragN/mass*1.07
  const transfer=clamp((s.ax*cfg.height+dragMoment)/(cfg.wb*g),-.3,.3)
  const weightF=clamp(cfg.front-aft/g-transfer,.17,.86)
  const ride=sampleRide(s,cfg,dt,speed,cy,sy,weightF,g)
  const {torque,inercia,brake,resist}=powertrain(s,cfg,dt)
  const a=cfg.wb*(1-cfg.front),b=cfg.wb*cfg.front
  const dir=u<-.01?-1:1
  const wheels=ride.wheels

  // ---- aderência de cada roda. Pneu carregado demais rende menos por quilo: por isso carro leve com pneu
  // largo vira mais, e por isso a roda de dentro, quando alivia, não devolve tudo para a de fora.
  let capF=0,capR=0,loose=0
  for(let i=0;i<4;i++){
    const w=wheels[i],N=w.load*g*mass
    w.muY=cfg.mu*help.agarra*w.grip*clamp(1-.11*(N/cfg.nominal[i>>1]-1),.7,1.09)
    w.capacity=w.muY*N/mass
    if(i<2)capF+=w.capacity;else capR+=w.capacity
    loose+=w.piso.solto*.25
  }
  s.solto=loose
  const holdF=capF*cfg.wb/b,holdR=capR*cfg.wb/a
  // O dedo pede pelo que o carro aguenta parado de nariz: freando a traseira alivia, mas o desvio não pode encolher.
  const evenly=min(holdF,holdR),hold=mix(evenly,max(evenly,.96*(capF+capR)),smooth(.1,.5,brake))

  // ---- volante. O dedo pede quanto o carro deve girar; a mão calcula o ângulo da roda que entrega isso.
  const beta=atan2(v,max(2.4,speed))
  const course=s.yaw+dir*beta
  const reverse=dir<0
  const inputMax=min(speed*.887*cfg.lock/cfg.wb,hold*help.volante/max(3,speed))
  const preview=curve(s.d+u*(auto ? .138:.103))
  // Timed sectors deliberately leave most of each turn to the driver.
  const feed=s.racing&&!auto?(s.assist==='tour' ? .281:.143):help.curva
  const rFeed=preview*u*feed/max(.82,1-s.l*preview)
  const straighten=clamp(speed*.53,.06,help.alinha)
  const headingError=clamp(course,-.47,.47)
  const aimAssist=reverse?0:(rFeed-straighten*headingError)
  const demand=(s.angle+s.alignment)*inputMax*dir+(1-.727*s.hand)*aimAssist
  const target=clamp(demand,-inputMax*1.12,inputMax*1.12)
  const low=1-smooth(3,10,speed)
  // Devagar vale a geometria: ângulo da roda para o giro pedido. Quase parado, é o batente direto do dedo.
  const manual=mix(s.angle*cfg.lock,atan(cfg.wb*target/max(1.5,speed))*dir,.72*smooth(1.5,7,speed))
  const peakF=cfg.pico*(wheels[0].piso.pico+wheels[1].piso.pico)*.5
  let desired=manual
  if(low<1){
    if(!reverse){
      // A roda da frente aponta sozinha para onde o carro está indo (é o que o cáster faz numa direção de verdade)
      // e soma o deslize que a curva pede, nunca muito além do pico: por isso o contra-esterço sai natural.
      const travelling=atan2(v+a*r,max(3,u))
      const {B,C}=wheels[0].piso,share=clamp(target*speed/max(.5,holdF),-.985,.985)
      // Pneu que já está freando ou puxando precisa de mais ângulo para dar a mesma força de lado.
      const busy=min(1.2,(abs(wheels[0].kappa)+abs(wheels[1].kappa))*.5),want=abs(share)
      let need=tan(asin(want)/C)/B
      if(busy>.05)for(let n=0;n<5;n++){const q=hypot(busy,need);need=min(1.6,want*q/sin(C*atan(B*q)))}
      const slip=need*sign(share)*peakF+(target-r)*.17
      desired=travelling+clamp(slip,-peakF*help.volante,peakF*help.volante)
    }
    desired=mix(desired,manual,low)
  }
  // The driver can oppose a damaged rack. A fresh tie-rod strike reaches
  // the wheels even when the wreck has no steering input.
  s.steerDemand=clamp((s.wrecked?0:desired)+ride.rack,-cfg.lock,cfg.lock)
  s.steer=damp(s.steer,s.steerDemand,19.5,dt)
  const sd=sin(s.steer),cd=cos(s.steer)

  // ---- torque de tração por roda. O diferencial passa força da roda que gira mais para a que gira menos.
  const lock=(x,y,share)=>{const m=55+cfg.trava*abs(share)*.5;return clamp((x-y)*55,-m,m)}
  const om=i=>wheels[i].omega??u/R
  let front=torque*cfg.drive,rear=torque-front
  if(cfg.drive>0&&cfg.drive<1){
    const centre=lock((om(0)+om(1))*.5,(om(2)+om(3))*.5,torque)
    front-=centre;rear+=centre
  }
  const tl=cfg.drive>0?lock(om(0),om(1),front):0,tr=cfg.drive<1?lock(om(2),om(3),rear):0
  torques[0]=front*.5-tl;torques[1]=front*.5+tl
  torques[2]=rear*.5-tr;torques[3]=rear*.5+tr
  // ---- freio: divide pelo peso de cada eixo no momento (distribuição eletrônica) e soma o freio de mão atrás.
  const press=brake*18*mass*R*(1-(help.cede||0)*abs(s.angle)),bias=mix(cfg.brakes,weightF,.6)
  for(let i=0;i<4;i++)brakes[i]=press*(i<2?bias:1-bias)*.5*(1-wheels[i].fade)+(i<2?0:s.hand*mass*R*5.2)
  // ---- estabilidade eletrônica: segura uma roda só, e o que ela consegue depende do pneu daquela roda.
  const esc=s.wrecked||reverse?0:cfg.esc*help.esc*(1-s.hand)*smooth(5,14,speed)
  if(esc>.01){
    const excess=clamp(target,-hold/max(6,speed),hold/max(6,speed))-r
    const error=excess-sign(excess)*min(abs(excess),.07+.05*loose)
    // Se a traseira passou do pico, ela age mesmo sem erro de guinada.
    const drift=beta-clamp(beta,-peakF*.9,peakF*.9)
    const moment=(error*3.4+drift*9)*esc*cfg.inertia*mass
    if(moment){
      const spinning=moment*r<0,side=moment>0?1:0 // freia o lado para onde o nariz precisa ir
      const i=spinning?side:2+side
      brakes[i]+=min(abs(moment)/ride.track*2*R,wheels[i].capacity*mass*R*.8)
    }
  }

  // ---- as quatro rodas
  const tcOn=cfg.tc*help.tc,absOn=.52
  const share=cfg.drive>0&&cfg.drive<1?.25:.5
  const wet=s.wetness*(1-.54*s.lamps)
  let along=0,right=0,moment=0,rolled=0,lossT=0,lossB=0,brakeF=0,brakeR=0,leftF=0,leftR=0
  let slipF=0,slipR=0,useF=0,useR=0,spun=0
  const roll=smooth(0,.6,speed+abs(v))
  for(let i=0;i<4;i++){
    const w=wheels[i],steered=i<2,arm=steered?a:-b
    const fwd=u-r*w.x,out=v+r*arm
    const vx=steered?fwd*cd+out*sd:fwd,vy=steered?out*cd-fwd*sd:out
    const N=w.load*g*mass,driven=steered?cfg.drive>0:cfg.drive<1
    const use=rolling(w,vx,vy,driven?torques[i]:0,brakes[i],RODA+(driven?inercia*share:0),dt,R,
      w.muY*cfg.muX/cfg.mu,w.muY,N,cfg.picoX,cfg.pico,s.wrecked?0:tcOn,s.wrecked||!steered&&s.hand>.15?0:absOn)
    const fx=pneu.fx/mass,fy=pneu.fy/mass
    w.fx=fx;w.fy=fy
    w.contactUse=use
    if(use>1e-5)w.capacity=hypot(fx,fy)/use
    const x=steered?fx*cd-fy*sd:fx,y=steered?fy*cd+fx*sd:fy
    // Rolamento: borracha amassando, chão cedendo, água na frente do pneu.
    const drag=dir*roll*w.load*(w.rola*g+.0045*speed+w.drag)
    along+=x-drag;right+=y
    moment+=arm*y-w.x*(x-drag)
    rolled+=drag
    const angle=atan2(-vy,max(5.5,abs(vx)))/w.piso.pico
    if(steered){slipF+=angle*.5;useF+=use*.5;brakeF+=pneu.freou;if(i===0)leftF=pneu.freou}
    else{slipR+=angle*.5;useR+=use*.5;brakeR+=pneu.freou;if(i===2)leftR=pneu.freou}
    if(brakes[i]>abs(torques[i]))lossB=max(lossB,pneu.corte);else lossT=max(lossT,pneu.corte)
    if(driven)spun+=w.omega*(steered?cfg.drive:1-cfg.drive)*.5
  }
  s.wheelRate=spun
  s.frontSlip=slipF;s.rearSlip=slipR
  const groundX=-GRAVITY*(slope*cy+incline*sy)*smooth(0,1.6,speed)
  const groundY=GRAVITY*(slope*sy-incline*cy)*smooth(.37,3.5,speed)
  const longitudinal=along+groundX-dir*resist
  const lateral=right+groundY
  // ---- trava de meia-volta: passou de uns 45 graus atravessado, algo puxa o nariz de volta. Não é física, é ajuda:
  // numa estrada de duas faixas, no celular, rodar de vez acaba com a fuga. Vale igual para a polícia.
  const askew=abs(s.yaw),arrest=smooth(.78,1.25,askew)*smooth(.2,3,speed+abs(v))
  const yawAcc=moment/cfg.inertia-sign(s.yaw)*arrest*15-r*arrest*3.4
  let nextR=clamp(r+yawAcc*dt,-7,7)
  // Parou atravessado, de cara para o guard-rail: com o pé no acelerador o carro se alinha com a estrada.
  const stuck=s.wrecked?0:smooth(.3,.62,askew)*(1-smooth(5,10,speed+abs(v)))*max(gas,s.gear<0?1:0)
  if(stuck)nextR=mix(nextR,-sign(s.yaw)*min(1.9,.5+askew*1.5),1-exp(-dt*9*stuck))
  // Integrate momentum in the original frame, then rotate it into the
  // new body frame. An Euler approximation to the rotation added kinetic
  // energy during high-rate spins, especially at the first contact.
  const turnStep=.5*(r+nextR)*dt,c=cos(turnStep),sn=sin(turnStep)
  const ahead=u+longitudinal*dt,across=v+lateral*dt
  let nextU=ahead*c+across*sn
  let nextV=across*c-ahead*sn
  // At walking speed the longitudinal direction is governed by the clutch.
  if(speed<2.5&&(u>=0&&s.gear>0&&nextU<0||u<=0&&s.gear<0&&nextU>0))nextU=0
  if(speed<.137&&gas<.01&&s.reverseHold<=.39)nextU=0
  if((s.hand>.73||hand>.78)&&speed<.31)nextU=0
  if(s.wrecked&&speed<.171||s.d===0&&nextU<0)nextU=0
  if(speed<7){
    const slowR=nextU*tan(s.steer)/cfg.wb
    // At low road speed the tyres follow the rack only once lateral
    // velocity and rotation are also close to the rolling solution.
    // A broadside impact on a parked car must still slide on its tyres.
    const residual=abs(nextV-slowR*b)+.68*abs(nextR-slowR)
    const calm=(1-smooth(1.3,7,speed))*(1-smooth(.22,1.16,residual))*(1-exp(-dt*24))
    nextR=mix(nextR,slowR,calm)
    nextV=mix(nextV,slowR*b,calm)
  }
  // Static friction cancels the brake reaction of a turned, parked
  // wheel. A real lateral impact still moves the body out of this state.
  if(nextU===0&&abs(v)<.07&&abs(r)<.065)nextR=nextV=0
  s.vel=clamp(nextU,min(-12.1,u),max(u,125))
  s.sideVel=clamp(nextV,-60,60)
  s.rot=nextR
  const forward=s.vel*c-s.sideVel*sn,side=s.vel*sn+s.sideVel*c
  s.lat=forward*sy+side*cy
  const progress=(forward*cy-side*sy)/(1-s.l*k)
  s.d=clamp(s.d+progress*dt,s.cop?-150:0,LENGTH) // a polícia chega de antes da largada
  s.l+=s.lat*dt
  if(s.d===0&&s.vel<0)s.vel=0
  s.yaw+=.5*(r+s.rot)*dt-(heading(s.d)-rRoad)
  // Net acceleration loads the suspension. A parked car stays level.
  s.ax=damp(s.ax,clamp((forward-u)/dt,-17,13),13,dt)
  s.ay=damp(s.ay,clamp((side-v)/dt,-23,23),11,dt)
  s.slide=damp(s.slide,-beta,14,dt)
  const onF=brakeF/(R*mass),onR=brakeR/(R*mass)
  stepBrakes(s,dt,onF,onR,dir*(wheels[0].omega+wheels[1].omega)*.5*R,dir*(wheels[2].omega+wheels[3].omega)*.5*R,dir*.5*(r+s.rot),cd,useF,useR,
    brakeF>1?leftF/brakeF:undefined,brakeR>1?leftR/brakeR:undefined)
  s.frontWheel=(s.frontWheel+(wheels[0].omega+wheels[1].omega)*.5*dt)%(Math.PI*2)
  s.rearWheel=(s.rearWheel+(wheels[2].omega+wheels[3].omega)*.5*dt)%(Math.PI*2)
  s.wheel=s.rearWheel
  s.abs=damp(s.abs,brake>.28&&speed>3?clamp(lossB*1.6+wet*.1*brake,0,1):0,23,dt)
  s.tcs=damp(s.tcs,brake<.1&&gas>.1&&s.hand<.5&&speed>.18?clamp(lossT*1.8,0,1):0,15,dt)
  const slip=max(abs(slipR),abs(slipF))
  const scrub=smooth(.105,.29,slip)
  const locked=s.hand*smooth(2,18,speed)
  const spinning=clamp(max(abs(wheels[2].kappa),abs(wheels[3].kappa),abs(wheels[0].kappa))*.22-.24,0,1)
  s.slipRatio=max(scrub,locked,spinning,s.tcs*.24,s.abs*.27)
  const motion=smooth(.3,3.5,speed+abs(v))
  s.slip=damp(s.slip,clamp(motion*(s.slipRatio+ride.shoulder*.09+s.scrape*.45),0,1),20,dt)
}

// Exact underdamped response to a held target. Contact impulses add to
// the incoming velocity. Taking extra solver steps near a collision then
// leaves the body resonance and settling time unchanged.
function spring(s,position,velocity,target,stiffness,halfDamping,rate,dt,lo,hi){
  const k=stiffness*rate*rate,decay=halfDamping*rate
  const frequency=sqrt(k-decay*decay)
  const envelope=exp(-decay*dt)
  const c=envelope*cos(frequency*dt),q=envelope*sin(frequency*dt)/frequency
  const x=s[position]-target,v=s[velocity]
  const next=target+(c+decay*q)*x+q*v
  const speed=(c-decay*q)*v-k*q*x
  s[position]=clamp(next,lo,hi)
  // A hard stop absorbs outward travel without trapping a returning spring.
  s[velocity]=(next>=hi&&speed>0||next<=lo&&speed<0)?0:speed
}

export function suspension(s,dt){
  const cfg=fisica(s)
  const ride=s.ride,rate=cfg.spring
  const wingG=ride.wingDownN/(cfg.weight*GRAVITY)
  const pitch=clamp(s.ax*(cfg.height*.00621)+ride.pitch+.015*wingG,-.048,.033)
  const roll=clamp(s.ay*(cfg.height*.00581)+ride.roll,-.072,.072)
  // The downforce already in the grip model compresses the suspension
  // gradually. The stiffer track car supports more load per mm of travel.
  const sink=min(.014,.013*(cfg.aero*s.vel*s.vel+wingG)/(rate*rate))
  const heave=clamp((1-s.normalG)*.067+ride.heave-sink,-.032,.024)
  spring(s,'pitch','pitchRate',pitch,338,13,rate,dt,-.075,.075)
  spring(s,'roll','rollRate',roll,302,12,rate,dt,-.126,.126)
  spring(s,'heave','heaveRate',heave,248,9.5,rate,dt,-.046,.044)
  s.camYaw=damp(s.camYaw,clamp(s.yaw-.39*s.slide,-.623,.623),7.52,dt)
  s.camRoll=damp(s.camRoll,clamp(s.ay*.00107,-.032,.032),5.41,dt)
  const scrape=s.scrape*.018*sin(s.time*62.9)
  s.shake=s.damage*.064*sin(s.time*82.3)+scrape+ride.vibration
}
