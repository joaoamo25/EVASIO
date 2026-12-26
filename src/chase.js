// EVASIO: sair do lago e cruzar o túnel do Bosco Verde antes de a polícia fechar a estrada.
// As viaturas usam o mesmo motor, pneu e suspensão do jogador (chassis.js). Aqui mora só a cabeça delas,
// as regras e a pontuação. Nenhum acesso a tela: dá pra simular no Node.
import {climate} from './climate.js'
import {capacidade,damp,resetChassis,setRatio,stepChassis,suspension} from './chassis.js'
import {barrierContact,vehicleContact} from './contact.js'
import {fichas,fisica} from './fichas.js'
import {paint} from './motor.js'
import {clamp,curve,faixas,pave,random,smooth} from './route.js'

const {abs,cos,sin,max,min,sign,sqrt}=Math
// Regras do mapa. Cada ficha em src/mapas traz as suas; o que ela não disser fica com o valor daqui (serra).
export const regrasPadrao={
  meta:5352,                          // metro em que o jogador escapa
  tempo:185,                          // segundos até fecharem a saída
  estrelas:[0,900,1900,3000,4150],    // metro em que entra cada estrela
  viaturas:4,                         // máximo colado no jogador ao mesmo tempo (1 a 4)
  agressividade:1,                    // .7 mansa, 1 serra, 1.4 brava: velocidade, pressa e intervalo entre pancadas
  // Bloqueios em trechos com visão. sides = lado onde a viatura fica atravessada; a passagem é do outro.
  bloqueios:[{d:2010,sides:[-1]},{d:3165,sides:[1]},{d:4045,sides:[-1,1]},{d:4870,sides:[1,-1]}],
  vao:4.6,                            // largura livre que sobra no bloqueio, em metros
  // Trânsito: distância mínima e sorteada entre carros de cada mão, em metros; velocidade em m/s.
  trafego:{ida:[118,96],volta:[150,140],velocidade:[15.71,7.45],tintas:null}
}
export let regras=regrasPadrao
export let {meta:GOAL,tempo:LIMIT,estrelas:STARS,bloqueios:BLOCKS}=regrasPadrao
export function defineRegras(r){
  regras={...regrasPadrao,...r,trafego:{...regrasPadrao.trafego,...r?.trafego}}
  ;({meta:GOAL,tempo:LIMIT,estrelas:STARS,bloqueios:BLOCKS}=regras)
}
const BUST=3                     // segundos parado e cercado até ser preso
const PARKED=4.4                 // abaixo disso (m/s) conta como parado
export const HURT={rail:2,car:1.75,block:1.9,cop:2.6,wreck:30,heal:14}
// A agressividade do mapa mexe no ritmo de curva da polícia e no descanso entre manobras, nada mais.
const brava=()=>1.45*regras.agressividade
let LANE=2.95                    // limite lateral que um motorista busca: 1,3 m pra dentro da borda da pista
export const endings={fuga:'Escapou',preso:'Preso',destruido:'Carro destruído',fechou:'Fecharam o túnel'}

let serial=0
// A central manda viatura à altura do carro que foge: o motor dela é acertado uma vez, na saída da garagem, pela
// relação peso-potência do jogador (de 75% a 175% do motor de fábrica). Não muda conforme ele vai bem ou mal.
export function preparo(s){
  const eu=fisica(s),ela=fichas.viatura
  return clamp(1.16*(eu.power/eu.weight)/(ela.power/ela.weight),.75,1.75)
}
// Carro com menos pneu é seguido por patrulha comum, que também não faz milagre em curva. Vale para a fuga toda.
const patrulha=s=>clamp(.62+.38*fisica(s).mu/fichas.s.mu,.9,1)
class Cop{
  constructor(s,role,model=3){
    this.cop=true
    this.key=++serial
    this.variant=model
    this.id=this.carId=model%3
    this.car=this.ficha=role==='block'?fichas.viatura_leve:this.id?fichas.viatura_pesada:fichas.viatura
    this.preparo=preparo(s);this.ritmo=patrulha(s)
    this.tint=5
    this.railPaint=paint(5).toArray()
    this.role=role
    this.side=serial%2?1:-1
    this.sign=1
    this.active=true
    this.finished=false
    this.passed=true
    this.repairs=0
    this.lastImpact=null
    this.d=this.before=s.d-90
    this.l=this.lane=this.targetLane=1.5
    this.time=this.travel=this.delay=0
    // Manobra em curso (nome, fase, até quando) e o descanso até a próxima.
    this.manobra=null;this.rest=2.5+serial%3
    // O motorista: mão pesada ou leve, tempo de reação e o que ele acha que o jogador está fazendo.
    const rng=s.chase?.rng??Math.random
    this.mao=.94+rng()*.1
    this.reacao=.13+rng()*.15
    this.viu=null
    this.golpes=0 // pancadas somadas, em m/s: viatura também quebra
    this.erro=null;this.proximoErro=5+rng()*9
    this.parked=false
    this.targetSpeed=0
    this.assist='sport'
    this.autopilot=true
    this.manual=false
    this.input={throttle:0,turn:0,brake:0,hand:0}
    this.rain=s.rain;this.wetness=s.wetness;this.cover=s.cover||0
    this.sampleWater=s.sampleWater
    resetChassis(this)
  }
  get speed(){return this.vel}
  set speed(v){this.vel=v}
  get kmh(){return abs(this.vel)*3.6}
  setRatio(snap){return setRatio(this,snap)}
  event(){}
}

export function resetChase(s){
  s.l=1.67+(faixas.ida[0]-2.021)
  LANE=2.95+(pave(s.d)-4.25)
  serial=0 // lado e fôlego de cada viatura saem do número dela: zera para a mesma semente dar a mesma fuga
  s.chase={
    cops:[],stars:0,spawn:3.2,hp:100,turbo:.4,boosting:false,caught:0,left:LIMIT,
    fine:0,near:0,oncoming:0,downed:0,blocks:BLOCKS.map(b=>({...b,done:false})),
    plan:0,ending:null,wounds:{},rng:random(7177^(s.seed||0)),combo:0,comboTime:0,goal:GOAL
  }
}
// Abertura: duas viaturas chegando por trás, só de cenário. Somem quando a fuga começa.
export function stage(s){
  const c=s.chase
  for(const [i,back,l,yaw] of [[0,9.4,-1.75,.10],[1,15.5,2.3,-.12]]){
    const t=new Cop(s,'tail',i?4:3)
    place(s,t,s.d-back,l,0);t.yaw=yaw;t.parked=true;t.set=true
    c.cops.push(t);s.traffic.push(t)
  }
  s.updateTraffic(0)
}
const say=(s,type,data)=>s.event('chase',{type,...data})

function place(s,t,d,l,speed){
  resetChassis(t)
  t.d=t.before=max(-140,d);t.l=t.lane=t.targetLane=l
  t.vel=speed
  t.wrecked=false;t.wreckTime=0
  t.rpm=clamp(t.setRatio(true),955,6500)
}
// Papéis, na ordem em que entram: colar atrás, fechar de um lado, fechar do outro, passar e frear na frente.
const roles=['tail','side','side','front']
function summon(s){
  const c=s.chase
  const want=min(regras.viaturas,c.stars)
  const alive=c.cops.filter(t=>!t.parked&&t.active&&!t.wrecked)
  if(alive.length>=want||s.wrecked)return
  const used=alive.map(t=>t.role)
  const role=roles.find((r,i)=>i<want&&used.filter(u=>u===r).length<roles.slice(0,i+1).filter(q=>q===r).length)||'tail'
  const t=new Cop(s,role,role==='front'?3:role==='side'&&c.stars>2?4:3)
  if(role==='side')t.side=alive.find(u=>u.role==='side')?.side===1?-1:1
  place(s,t,s.d-(c.cops.length?105:88),1.5+(faixas.ida[0]-2.021),max(18,s.vel+9))
  c.cops.push(t);s.traffic.push(t)
  if(c.cops.length===1)say(s,'sirene')
}
function barricade(s){
  const c=s.chase
  for(const b of c.blocks){
    if(b.done||s.d<b.d-430||c.stars<2)continue
    b.done=b.up=true
    // Trânsito desviado antes de fechar a pista: ninguém faz fila na passagem.
    for(const t of s.traffic)if(!t.cop&&t.d-s.d>225&&t.d>b.d-215&&t.d<b.d+260)t.active=false
    b.sides.forEach((side,i)=>{
      // Pista larga pede mais viaturas lado a lado, em zigue-zague pra não nascerem encostadas.
      const d=b.d+i*48,meia=pave(d),fecha=2*meia-regras.vao,n=max(1,Math.ceil(fecha/4.4))
      const passo=n>1?min(4.4,(fecha-4.1)/(n-1)):0
      for(let j=0;j<n;j++){
        const t=new Cop(s,'block',4)
        t.parked=true
        place(s,t,d+(j%2)*3.9,side*(2.32+(meia-4.25)-j*passo),0)
        t.yaw=side*1.22
        // Várias juntas valem como um muro só pra quem desvia.
        if(n>1)t.muro={l:side*(2.32+(meia-4.25)-(n-1)*passo/2),w:(n-1)*passo/2+3.6}
        c.cops.push(t);s.traffic.push(t)
      }
    })
    say(s,'bloqueio',{lado:b.sides[0]})
  }
}

// Velocidade que a pista permite, olhando as próximas curvas: uma fração do que o pneu dela aguenta neste chão.
function pace(t,level){
  const hold=min(capacidade(t),capacidade(t,t.d+45,t.lane),capacidade(t,t.d+110,t.lane))
  const nerve=(1+.031*level+.09*(brava()-1))*t.mao*t.ritmo*(t.erro?.tipo==='forte'?1.13:1)
  const grip=hold*nerve,brake=hold*(.68+.03*level)
  let limit=67*67
  const margin=8+max(0,t.vel)*(t.reacao+.05)
  for(let i=0;i<=222;i+=6){
    const k=abs(curve(t.d+i))
    if(k>.001)limit=min(limit,grip/k+2*brake*max(0,i-margin))
  }
  return sqrt(limit)
}
// Quem está no caminho: devolve velocidade segura e a faixa livre pra desviar.
function traffic(s,t,lane,want){
  let speed=want,go=lane
  const u=max(4,t.vel),reach=14+u*1.75
  for(const b of s.traffic){
    if(b===t||!b.active||b.cop&&!b.parked&&!b.wrecked)continue
    const dz=b.d-t.d
    const oncoming=b.sign<0&&!b.cop
    if(dz< -5.4||dz>(oncoming?reach*1.7:reach))continue
    const width=b.muro?.w??2.2+1.5*abs(sin(b.yaw)),bl=b.muro?.l??b.l
    if(abs(bl-go)>width&&abs(bl-t.l)>width)continue
    if(dz<5.2){go=t.l+(sign(t.l-bl)||1)*.4;continue}
    // Passa pelo lado com mais asfalto.
    const left=bl-width+LANE+.5,right=LANE+.5-(bl+width)
    const side=left>right?-1:1
    const free=max(left,right)
    go=clamp(bl+side*(width+.12),-LANE-.15,LANE+.15)
    const late=abs(go-t.l)>1.3&&dz<u*.55
    if(free<0||late)speed=min(speed,max(oncoming?6:b.speed*(b.sign||1)+1,sqrt(max(0,(dz-7)*11))))
  }
  return [speed,go]
}
// Erro de gente: entra forte demais na curva, tira o pé na dúvida ou puxa a direção atrasado. Quanto mais
// estrelas, mais treinado o motorista que chega e mais raro o erro.
function falha(s,t,dt){
  if(t.erro){if((t.erro.ate-=dt)<=0)t.erro=null;return}
  if((t.proximoErro-=dt)>0)return
  const rng=s.chase.rng,x=rng()
  t.erro=x<.42?{tipo:'forte',ate:2.2}:x<.74?{tipo:'duvida',ate:.7+.5*rng()}:{tipo:'atraso',ate:1.6}
  t.proximoErro=(14+rng()*16)*(.8+.18*s.chase.stars)
}
// Quem decide é o que o motorista viu há um instante, não o que o jogador faz agora.
function observa(s,t,dt){
  const v=t.viu??={l:s.l,v:s.vel,lat:s.lat}
  const k=1-Math.exp(-dt/(t.reacao*(t.erro?.tipo==='atraso'?2.6:1)))
  v.l+=(s.l-v.l)*k;v.v+=(s.vel-v.v)*k;v.lat+=(s.lat-v.lat)*k
}
// Lado por onde cabe uma viatura inteira entre o carro que foge e o guard-rail.
const cabe=(l,side)=>LANE+.45-side*l>2.35
function escolhe(s,t,gap){
  const c=s.chase,rng=c.rng,v=s.vel
  const cansa=(4.6-c.stars*.45+rng()*2.2)/brava()
  if(t.role==='front'&&gap< -9&&gap> -24){
    // Já está na frente: ou freia seco, ou vai tirando velocidade até parar todo mundo.
    const cerco=c.stars>3&&c.cops.some(b=>b!==t&&b.active&&!b.wrecked&&!b.parked&&abs(b.d-s.d)<9)
    t.manobra=cerco?{nome:'cerco',ate:3.4,v}:{nome:'freada',ate:1.15,v}
    t.rest=cansa+1.5
  }else if(t.role==='tail'&&gap>3&&gap<10){
    const livre=s.l>0?-1:1,side=cabe(s.l,livre)?livre:0
    // Toque no canto traseiro para rodar o carro. Só com espaço, e nunca acima de uns 150 por hora.
    if(c.stars>1&&side&&v<42&&rng()<.62)t.manobra={nome:'rodar',fase:'encosta',side,ate:5}
    else t.manobra={nome:'empurra',ate:.95}
    t.rest=cansa
  }else if(t.role==='side'&&abs(gap)<7){
    t.manobra={nome:'espreme',ate:1.05};t.rest=cansa
  }else t.rest=.5
}
function think(s,t){
  const c=s.chase,level=c.stars,m=t.manobra
  const gap=s.d-t.d,eye=t.viu??s,v=max(0,eye.v??s.vel),pl=eye.l
  LANE=2.95+(pave(t.d)-4.25)
  const free=pace(t,level)
  let want=v,lane=t.lane
  t.ramming=false
  // Jogador parado ou de ré: quem passou do ponto volta de ré até encostar. Antes ia embora, e ninguém vinha no lugar.
  const lento=s.vel<PARKED&&!s.wrecked
  t.re=lento&&gap<(t.re?-7.8:-10.5)
  if(t.re){
    t.manobra=null
    const alguem=c.cops.some(b=>b!==t&&b.active&&b.d<t.d&&t.d-b.d<7.5&&abs(b.l-t.l)<2.2)
    t.targetSpeed=alguem?0:-clamp((-gap-6)*.7,1.6,10.5)
    t.targetLane=clamp(s.l+(t.role==='side'?t.side*2.5:0),.9-LANE,LANE-.9) // de ré ninguém roça a mureta
    return
  }
  const near=abs(gap)<30
  if(s.wrecked||c.caught>.25&&gap<16&&gap> -14){
    // Cercou: para em volta sem atropelar.
    want=gap>(t.role==='front'?-9:7.5)?min(9,v+max(0,gap-7)*.5):0
    lane=t.role==='side'?clamp(s.l+t.side*2.5,-LANE,LANE):s.l
  }else if(m?.nome==='rodar'&&gap>1.2&&gap<14){
    const beside=(t.l-s.l)*m.side
    if(m.fase==='encosta'){
      // Primeiro abre para o lado, depois adianta: o para-lama da frente fica junto da roda de trás do outro.
      const hang=beside>2.1?3.5:5.6
      want=v+clamp((gap-hang)*1.7,-6,10)
      lane=clamp(pl+m.side*2.6,-LANE-.45,LANE+.45)
      if(gap>2.5&&gap<4.6&&beside>2.12&&beside<3.2&&abs(t.vel-s.vel)<2.6){m.fase='vira';m.ate=1}
    }else{
      // Vira para dentro com o pé embaixo: o toque é no canto, e quem gira é o carro da frente.
      want=v+clamp((gap-3.4)*2.5,-4,3);lane=pl-m.side*2.2;t.ramming=true
    }
  }else if(t.role==='tail'&&gap< -2.6){
    // Passou do ponto e virou rolha na frente dele: abre para o outro lado, alivia e volta para trás.
    want=max(7,v-4.5);lane=pl>0?-LANE:LANE
  }else if(t.role==='tail'||gap>34){
    const hang=m?.nome==='empurra'?3.6:8.6-level*.35
    want=v+clamp((gap-hang)*.62,-9,10+level*2.2+max(0,gap-40)*.18)
    lane=near?clamp(pl,-LANE,LANE):1.4+(faixas.ida[0]-2.021)
    if(m?.nome==='empurra'){want=v+3.6+level*.75;t.ramming=true}
  }else if(t.role==='side'){
    const beside=gap-.9
    want=v+clamp(beside*.74,-8,9+level*1.6)
    const press=m?.nome==='espreme'?1.72:2.5
    let side=t.side
    if(abs(pl+side*2.35)>LANE+.35&&near)side=-side
    if(gap<7)lane=clamp(pl+side*press,-LANE-.1,LANE+.1)
    else lane=clamp(pl+side*2.6,-LANE,LANE)
    t.side=side
  }else{
    // Passa, entra na frente e freia.
    if(gap> -7.5){
      want=v+clamp((gap+17)*.6,2,9+level*2)
      const side=abs(pl-2.45)<LANE&&pl>0?-1:1
      lane=clamp(pl+side*2.6,-LANE,LANE)
    }else{
      want=m?.nome==='freada'?v*.52:m?.nome==='cerco'?max(0,m.v*(m.ate/3.4)-2):v+clamp((gap+14.5)*.55,-6,7)
      lane=clamp(pl,-LANE,LANE)
    }
  }
  if(lento&&gap< -2.6)want=0
  // Perto de um bloqueio ninguém ultrapassa nem empurra: segura uma dúzia de metros atrás e deixa a barreira trabalhar.
  if(gap>-6&&!s.wrecked&&c.cops.some(b=>b.parked&&b.d>s.d-22&&b.d<s.d+120)){
    t.manobra=null;t.rest=max(t.rest,1.2)
    want=min(want,v+clamp((gap-13)*.6,-7,6))
  }
  // Ninguém quer entrar na traseira de quem parou: guarda distância de freada, a não ser que o toque seja de propósito.
  if(gap>0&&!t.ramming&&s.vel<12&&abs(t.l-s.l)<2.4)want=min(want,sqrt(max(0,s.vel)**2+1.2*capacidade(t)*max(0,gap-6.4-t.vel*t.reacao)))
  if(t.erro?.tipo==='duvida')want=min(want,max(6,t.vel-4))
  want=min(want,free)
  const [safe,go]=traffic(s,t,lane,want)
  // Duas viaturas não ocupam o mesmo lugar.
  let final=go
  for(const b of c.cops)if(b!==t&&b.active&&!b.parked&&abs(b.d-t.d)<6.4&&abs(b.l-final)<2.05&&b.key<t.key){
    if(t.d<b.d)want=min(want,max(0,b.vel-1.4))
    else final=clamp(b.l+(sign(t.l-b.l)||1)*2.15,-LANE,LANE)
  }
  t.targetSpeed=min(want,safe)
  t.targetLane=final
}
function drive(s,t,dt){
  const input=t.input,u=t.vel,m=t.manobra
  if(t.parked){
    input.throttle=input.turn=input.brake=0;input.hand=1 // só o freio de mão, como todo carro estacionado: dá pra empurrar a frente
    const yaw=t.yaw
    stepChassis(t,input,dt)
    if(abs(t.vel)+abs(t.sideVel)<.4)t.yaw=yaw
    return
  }
  t.lane=damp(t.lane,t.targetLane,m?.fase==='vira'?9:t.ramming?5.2:t.erro?.tipo==='atraso'?1.9:3.9,dt)
  t.nitro=0
  if(t.wrecked){
    t.wreckTime+=dt
    input.throttle=0;input.turn=0;input.brake=.5;input.hand=0
  }else{
    observa(s,t,dt)
    falha(s,t,dt)
    if(t.lastImpact&&t.lastImpact!==t.ultima){
      t.ultima=t.lastImpact
      const dv=t.ultima.deltaV
      t.golpes+=max(0,dv-1.5)
      if(dv>12||t.golpes>26)t.wrecked=true
    }
    if(t.ride.burstMask)t.wrecked=true
    const deficit=t.targetSpeed-u
    input.turn=clamp((t.lane-t.l)*.52-t.lat*.118,-.98,.98)
    input.throttle=clamp(.2+deficit*.42,0,1)
    input.brake=t.targetSpeed<.5&&u<1.2?.5:clamp(-deficit*.19,0,1)
    input.hand=0
    // Ré: o pedal do freio parado engata, como no carro do jogador; o acelerador segura.
    if(t.re){input.brake=u>t.targetSpeed?1:.2;input.throttle=u<t.targetSpeed-3?.6:0;input.turn=clamp((t.yaw+clamp((t.lane-t.l)*.08,-.22,.22))*2.6,-.8,.8)}
    // Rádio: quem ficou mais de 45 m para trás, fora da câmera, ganha até 25% de motor para não sumir da fuga.
    // Passa pelo pneu e pelo câmbio como todo o resto, e acaba assim que ela chega perto.
    const gap=s.d-t.d
    t.nitro=clamp((gap-45)/60,0,1)*.2
    t.rest-=dt
    if(t.manobra&&(t.manobra.ate-=dt)<=0)t.manobra=null
    if(!t.manobra&&t.rest<0&&abs(gap)<24&&s.vel>13&&!s.wrecked)escolhe(s,t,gap)
  }
  stepChassis(t,input,dt)
  t.travel+=t.vel*dt
}
function tidy(s,dt){
  const c=s.chase
  for(const b of c.blocks)if(b.up){
    if(s.d>b.d+20){b.up=false;continue}
    for(const t of s.traffic)if(!t.cop&&t.sign<0&&t.d>b.d+58&&t.d<b.d+300&&t.d-s.d>170)t.active=false
  }
  for(let i=c.cops.length-1;i>=0;i--){
    const t=c.cops[i],gap=s.d-t.d
    if(t.wrecked&&!t.counted&&!t.parked){
      t.counted=true;c.spawn=max(c.spawn,4.5)
      // Só vale a que saiu da pista perto do jogador.
      if(abs(gap)<32){c.downed++;c.turbo=min(1,c.turbo+.35);say(s,'derrubou',{total:c.downed})}
    }
    // Presa num carro batido ou virada ao contrário, fora da câmera: sai de cena e a central manda outra.
    t.atolada=!t.parked&&!t.wrecked&&abs(t.vel)<1&&s.vel>7&&gap>38?(t.atolada||0)+dt:0
    if(gap>(t.parked?70:t.wrecked?60:225)||t.wrecked&&t.wreckTime>9&&abs(gap)>40||t.atolada>2.5||!t.parked&&gap< -270){
      t.active=false
      c.cops.splice(i,1)
      const k=s.traffic.indexOf(t);if(k>=0)s.traffic.splice(k,1)
      c.spawn=max(c.spawn,1.2)
    }
  }
}
// Passar raspando: a recompensa de quem arrisca.
function graze(s,t){
  const c=s.chase,gap=t.d-s.d
  if(t.cop&&!t.parked)return
  if(t.lastGap!=null&&t.lastGap>0&&gap<=0&&!t.grazed){
    t.grazed=true
    const room=abs(s.l-t.l)-abs(sin(t.yaw))*1.2
    const rush=s.vel-t.sign*t.speed
    if(room>1.7&&room<3.05&&rush>9&&s.vel>15&&!s.wrecked){
      const contra=t.sign<0&&!t.cop
      const close=1-smooth(1.95,3.05,room)
      c.combo=c.comboTime>0?min(5,c.combo+1):1
      c.comboTime=7
      const gain=((contra?.15:.09)+.1*close)*(1+.15*(c.combo-1))
      c.turbo=min(1,c.turbo+gain)
      c.near++
      if(contra)c.oncoming++
      say(s,'fino',{ganho:gain,contra,combo:c.combo,perto:close})
    }
  }
  t.lastGap=gap
}
// Chamado por traffic.js depois do trânsito comum. near já tem os civis perto.
export function stepChase(s,dt,near){
  const c=s.chase
  if(!c)return
  if(dt&&s.started&&!c.ending){
    c.spawn-=dt
    let stars=0
    for(let i=0;i<STARS.length;i++)if(s.d>=STARS[i])stars=i+1
    if(s.runTime<3)stars=0
    if(stars>c.stars){
      c.stars=stars
      if(stars>1){c.hp=min(100,c.hp+HURT.heal);say(s,'estrela',{estrelas:stars})}
    }
    if(c.stars&&c.spawn<=0){summon(s);c.spawn=1.4}
    barricade(s)
    if(s.runTime>=c.plan||c.plan-s.runTime>1){
      c.plan=s.runTime+.055
      for(const t of c.cops)if(t.active&&!t.parked&&!t.wrecked){climate(t,s.weather??1,t.d);think(s,t)}
    }
  }
  for(const t of c.cops){
    if(!t.active)continue
    if(t.set){near.push(t);continue}
    t.before=t.d
    if(dt&&s.started){t.time+=dt;drive(s,t,dt)}
    if(abs(t.d-s.d)>462)continue
    for(const other of near)if(abs(t.d-other.d)<5.5)vehicleContact(other,t,false)
    barrierContact(t,false,s.rails)
    if(dt)suspension(t,dt)
    near.push(t)
  }
  if(dt&&s.started&&!c.ending){
    c.comboTime-=dt
    for(const t of near)graze(s,t)
    tidy(s,dt)
  }
}
export function chaseImpact(s,data){
  const c=s.chase
  if(!c||c.ending)return
  const dv=data.deltaV||0,other=data.other
  // Batida de viatura tira o controle, não a vida. Quem destrói o carro é poste, bloqueio e contramão.
  const source=!data.traffic?'mureta':!other?.cop?'carro':other.parked?'bloqueio':'viatura'
  const rate={mureta:HURT.rail,carro:HURT.car,bloqueio:HURT.block,viatura:HURT.cop}[source]
  const loss=(data.critical?HURT.wreck:max(0,dv-1.1)*rate)*(s.ficha?.dano??1)
  c.wounds[source]=(c.wounds[source]||0)+loss
  if(loss>.4){c.hp=max(0,c.hp-loss);c.combo=0;c.comboTime=0;say(s,'dano',{perda:loss})}
}
// Turbo: mais que dobra o torque do motor (chassis.js). Passa pelo câmbio e pelo pneu, então na largada molhada só patina.
export function boost(s,input,dt){
  const c=s.chase
  const on=!!input.boost&&c.turbo>.004&&s.vel>4&&!s.wrecked&&!c.ending&&abs(s.yaw)<.5&&(input.throttle>.2)
  if(on&&!c.boosting)say(s,'turbo')
  c.boosting=on
  s.nitro=damp(s.nitro,on?1:0,on?9:14,dt)
  if(on)c.turbo=max(0,c.turbo-.25*dt)
  else if(s.started)c.turbo=min(1,c.turbo+.012*dt)
}
export function finishChase(s,ending){
  const c=s.chase
  if(c.ending)return
  c.ending=ending
  c.time=s.runTime+c.fine // o mesmo tempo que o relógio da tela descontou
  c.boosting=false
  s.finished=true
  s.autopilot=false
  s.event('chaseEnd',{ending})
}
export function judge(s,dt){
  const c=s.chase
  if(!c||c.ending||!s.started)return
  c.left=max(0,LIMIT-s.runTime-c.fine)
  const close=c.cops.some(t=>t.active&&!t.wrecked&&abs(t.d-s.d)<13&&(!t.parked||abs(t.d-s.d)<8))
  if(!s.wrecked&&abs(s.vel)<PARKED&&close)c.caught=min(BUST,c.caught+dt)
  else c.caught=max(0,c.caught-dt*1.1)
  if(s.d>=GOAL)return finishChase(s,'fuga')
  if(c.hp<=0&&(!s.wrecked||s.wreckTime>2.1))return finishChase(s,'destruido')
  if(c.caught>=BUST)return finishChase(s,'preso')
  if(c.left<=0)return finishChase(s,'fechou')
}
// Só conserta quem parou, estourou pneu ou capotou. Custa 4 segundos do relógio; quem capotou já pagou os que esperou.
export const podeConsertar=s=>s.started&&!s.finished&&!!(s.wrecked||s.vel<3||s.ride?.burstMask)
export function conserta(s){
  s.chase.fine+=s.wrecked?max(0,4-s.wreckTime):4
  s.recover()
}
// Depois de um capotamento o carro volta à pista e a polícia chega de novo.
export function regroup(s){
  const c=s.chase
  if(!c)return
  let i=0
  for(const t of c.cops)if(!t.parked){place(s,t,s.d-62-26*i++,i%2?1.5:-1.2,9);t.rest=5}
  c.caught=0
}
