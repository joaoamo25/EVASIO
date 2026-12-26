// Física no banco de provas, sem tela: node testes/fisica.mjs            (sai com erro se algo fugir do esperado)
// Mede cada carro como revista mede e compara com o carro real da mesma família. Fontes em docs/FISICA.md.
import {readFileSync,existsSync} from 'node:fs'
import {Drive,TICK} from '../src/drive.js'
import {capacidade} from '../src/chassis.js'
import {vehicleContact} from '../src/contact.js'
import {fichas,garagem,usaFicha} from '../src/fichas.js'
import {PISOS,piso,usaPiso} from '../src/piso.js'
import {bank,curve,grade,heading,random,roadPoint} from '../src/route.js'

const {abs,atan2,cos,hypot,max,min,sin,sqrt}=Math
let falhas=0
const confere=(ok,texto)=>{console.log((ok?'  ok     ':'  FALHOU ')+texto);if(!ok)falhas++}

// Um pedaço da estrada quase plano e reto vira a pista de provas: o carro anda, o chão fica parado embaixo dele.
let RETA=0,melhor=9
for(let d=20;d<23900;d+=.5){
  const q=abs(grade(d))*3+abs(bank(d)-.0023)*3+abs(curve(d))*50+abs(grade(d+2)-grade(d-2))*9
  if(q<melhor){melhor=q;RETA=d}
}
function carro(id,{agua=0,ajuda='banco',v=0}={}){
  usaFicha(id)
  const s=new Drive()
  s.trafficEnabled=false;s.assist=ajuda;s.wetness=agua;s.reset(RETA);s.l=1;s.vel=v
  s.rpm=max(900,s.setRatio(true))
  return s
}
const prende=s=>{s.d=RETA;s.l=1;s.yaw=0}
function arranca(id){
  const s=carro(id);let t=0
  while(s.kmh<100&&t<20){prende(s);s.tick({throttle:1});t+=TICK}
  return [t,s]
}
function maxima(id){
  const [,s]=arranca(id)
  for(let i=0;i<120*110;i++){const v=s.vel;prende(s);s.tick({throttle:1});if(i>3600&&s.vel-v<1e-5)break}
  return s.kmh
}
function freia(id,agua=0){
  const s=carro(id,{agua,v:100/3.6});let x=0
  while(s.vel>.05&&x<200){prende(s);x+=s.vel*TICK;s.tick({brake:1})}
  return x
}
// Círculo de 91 m de diâmetro, como nas revistas: 74 km/h, volante abrindo devagar até onde o pneu deixa.
function lateral(id){
  const s=carro(id,{v:20.5});let g=0
  for(let i=0;i<120*13;i++){
    prende(s);s.tick({turn:min(1,i/1100),throttle:max(0,min(1,.25+(20.5-s.vel)*.6))})
    if(i>240&&abs(s.slide)<.35)g=max(g,abs(s.vel*s.rot)/9.81)
  }
  return g
}

// 0 a 100 (s), 100 a 0 (m), lateral (g), máxima (km/h). "~" é estimativa nossa: não achamos medida publicada.
const real={
  s:[3.4,34.5,1.06,311],shibuya:[5.6,38.9,.93,250],touge:[5.9,39,.88,250],perua:[3.6,35.8,1,280],
  rali80:[5.7,'~40','~.88',220],cunha:[6.4,'~41','~.85',232],central:[5.6,37.9,.86,265],sedan_rali:[5.2,'~38','~.92',250],
  viatura:[6.4,41.9,'~.88',224],viatura_pesada:[6.5,42.5,'~.86',238]
}
const folga=[.14,.13,.13,.06],num=x=>typeof x==='string'?+x.slice(1):x
console.log('\nMedido no jogo / carro real da família (~ = estimativa nossa)')
console.log('carro           0 a 100 (s)     100 a 0 (m)     lateral (g)     máxima (km/h)   100 a 0 molhado')
for(const id in real){
  const m=[arranca(id)[0],freia(id),lateral(id),maxima(id)],r=real[id],molhado=freia(id,1)
  const cel=(x,q,casas)=>(x.toFixed(casas)+' / '+q).padEnd(16)
  console.log(id.padEnd(16)+cel(m[0],r[0],1)+cel(m[1],r[1],1)+cel(m[2],r[2],2)+cel(m[3],r[3],0)+molhado.toFixed(1))
  m.forEach((x,i)=>{const e=abs(x/num(r[i])-1);if(e>folga[i])confere(false,`${id}: ${['0 a 100','freada','lateral','máxima'][i]} fora ${(e*100).toFixed(0)}%`)})
  if(!(molhado>m[1]*1.08&&molhado<m[1]*1.4))confere(false,id+': freada no molhado estranha')
}

// ---- cada carro tem o seu jeito: mesma curva, pé embaixo, sem ajuda de estabilidade
let CURVA=0;melhor=9
for(let d=60;d<23900;d+=.5){const q=abs(grade(d))*3+abs(curve(d)-.0125)*300+abs(curve(d+4)-curve(d-4))*200;if(q<melhor){melhor=q;CURVA=d}}
function sai(id,chao){
  usaPiso(chao);usaFicha(id)
  const s=new Drive();s.trafficEnabled=false;s.assist='sport';s.wetness=0;s.reset(CURVA);s.l=0
  const v=s.vel=sqrt(capacidade(s)/curve(CURVA))*.95;s.rot=v*curve(CURVA);s.ay=s.rot*v;s.rpm=s.setRatio(true)
  let deriva=0,fora=0
  for(let i=0;i<300;i++){s.d=CURVA;s.l=0;s.tick({throttle:1,turn:.4});fora-=s.lat*TICK;deriva=max(deriva,abs(atan2(s.sideVel,max(3,s.vel))))}
  return [deriva*57.3,fora]
}
console.log('\nPé embaixo no meio da curva: ângulo de derrapagem da traseira (graus) e quanto o carro abre em 2,5 s (m)')
console.log('carro           asfalto seco        terra')
const jeito={}
for(const id of garagem){
  const a=sai(id,'asfalto'),b=sai(id,'terra');jeito[id]=[a[0],b[0]]
  console.log(id.padEnd(16)+(a[0].toFixed(0)+'°  '+a[1].toFixed(1)+' m').padEnd(20)+b[0].toFixed(0)+'°  '+b[1].toFixed(1)+' m')
}
usaPiso()
confere(jeito.touge[0]>jeito.perua[0]*1.5&&jeito.shibuya[0]>jeito.s[0],'os de tração traseira soltam a traseira antes dos outros')
confere(jeito.cunha[1]>jeito.rali80[1],'na terra o entre-eixos curto escorrega mais que a tração integral')

// ---- pancada
console.log('\nPancada')
function soma(a,b,onde){
  const o=roadPoint(98,0),p={n:0,e:0,giro:0,energia:0}
  for(const [q,id] of [[a,a.ficha],[b,b.ficha]]){
    const m=id.weight,ang=heading(q.d)+q.yaw,u=q===a?q.vel:q.speed
    const vn=u*cos(ang)-q.sideVel*sin(ang),ve=u*sin(ang)+q.sideVel*cos(ang),pos=onde?.[q===a?0:1]??roadPoint(q.d,q.l),x=-(pos.z-o.z),y=pos.x-o.x
    p.n+=m*vn;p.e+=m*ve;p.giro+=m*(x*ve-y*vn)+m*id.inertia*q.rot;p.energia+=.5*m*(u*u+q.sideVel**2+id.inertia*q.rot**2)
  }
  return p
}
{
  const rng=random(4242),ids=Object.keys(fichas);let n=0,pior=0,piorGiro=0,ganhou=0
  for(let i=0;i<900;i++){
    const s=carro(ids[i%ids.length],{v:14+rng()*30}),t={ficha:fichas[ids[(i*7+3)%ids.length]],id:0,sign:1,time:0,delay:0,tyreDamage:[0,0,0,0],pitch:0,roll:0}
    s.reset(98);Object.assign(s,{l:0,vel:14+rng()*30,sideVel:rng()*6-3,yaw:rng()*.6-.3,rot:rng()-.5})
    Object.assign(t,{d:98+3.7+rng()*.7,l:rng()*3-1.5,speed:rng()*24,sideVel:rng()*2-1,yaw:rng()*.6-.3,rot:rng()-.5})
    const onde=[roadPoint(s.d,s.l),roadPoint(t.d,t.l)],antes=soma(s,t,onde);vehicleContact(s,t);if(!s.contact)continue
    n++
    const dep=soma(s,t,onde),escala=s.ficha.weight*20
    pior=max(pior,hypot(dep.n-antes.n,dep.e-antes.e)/escala)
    piorGiro=max(piorGiro,abs(dep.giro-antes.giro)/(escala*2))
    ganhou=max(ganhou,dep.energia/antes.energia-1)
  }
  confere(n>300&&pior<1e-9,`${n} batidas entre carros de pesos diferentes: quantidade de movimento conservada (erro ${pior.toExponential(1)})`)
  confere(piorGiro<.001,`momento de giro conservado (erro ${piorGiro.toExponential(1)})`)
  confere(ganhou<1e-9,'nenhuma batida cria energia')
}
{
  // A manobra de verdade, com a viatura de verdade: ela emparelha atrás, vira para dentro e o carro da frente roda.
  let maior=0,resto=0,acertos=0
  for(let seed=0;seed<6;seed++){
    usaFicha('s')
    const s=new Drive();s.weather=1;s.assist='tour';s.seed=seed;s.reset(0,'chase')
    let t=null,desde=0,giro=0
    for(let k=0;k<120*60&&!(desde&&(s.time-desde>10||s.time-desde>4&&abs(s.yaw)<.08));k++){
      for(const b of s.traffic)if(!b.cop)b.active=false
      const c=s.chase;c.turbo=0
      if(s.time>14){c.stars=3;c.spawn=9;t??=c.cops[0];for(const x of c.cops)if(x!==t)x.active=false;if(t)t.role='tail'}
      if(t&&s.time>20&&!desde&&abs(s.d-t.d)<12&&abs(curve(s.d+20))<.003){t.manobra={nome:'rodar',fase:'encosta',side:s.l>0?-1:1,ate:5};t.rest=99;t.erro=null;t.proximoErro=99;desde=s.time}
      const e=18-s.vel;s.tick({throttle:max(0,min(1,.25+e*.4)),brake:e<-3?.3:0,turn:max(-1,min(1,(.8-s.l)*.45-s.lat*.12))})
      if(desde)giro=max(giro,abs(s.yaw))
    }
    if(giro>.15)acertos++
    maior=max(maior,giro);resto=max(resto,abs(s.yaw))
  }
  confere(acertos>=2&&maior<1.35&&resto<.3,`toque no canto traseiro: pegou em ${acertos} de 6 tentativas, girou até ${(maior*57.3).toFixed(0)}° e o jogador recuperou`)
}

// ---- não explode, repete igual
console.log('\nNúmeros firmes')
{
  const rng=random(99);let bom=true
  for(const id of garagem)for(const m of Object.keys(PISOS)){
    usaPiso(m);usaFicha(id)
    const s=new Drive();s.seed=5;s.weather=1;s.assist=rng()<.5?'tour':'sport';s.reset(0,'chase')
    for(let i=0;i<60;i++){
      s.tick({throttle:rng()<.8?1:0,brake:rng()<.2?1:0,hand:rng()<.2?1:0,turn:rng()*2-1,boost:rng()<.3?1:0},[.004,.016,.1,.5,1.3][Math.floor(rng()*5)])
      if(s.wrecked&&s.wreckTime>2)s.recover()
      const tudo=s.d+s.l+s.vel+s.sideVel+s.yaw+s.rot+s.rpm+s.ride.wheels.reduce((a,w)=>a+w.omega+w.load+w.fx+w.fy,0)
      if(!Number.isFinite(tudo)||abs(s.l)>4.2||abs(s.yaw)>2.2||abs(s.vel)>110)bom=false
    }
  }
  usaPiso()
  confere(bom,'quadro longo (até 1,3 s), comandos ao acaso, oito carros em seis pisos: nada explode e ninguém atravessa a mureta')
}
{
  const roda=(passo)=>{usaFicha('cunha');const s=new Drive();s.seed=31;s.weather=1;s.assist='tour';s.reset(0,'chase')
    for(let i=0;i<120*40;i+=passo*120){const k=Math.floor(i/60);s.tick({throttle:1,turn:sin(k*1.7)*.5,brake:k%9===8?.7:0,boost:k%7===3?1:0},passo)}
    return [s.d,s.l,s.vel,s.yaw,s.chase.hp,...s.chase.cops.flatMap(c=>[c.d,c.l,c.vel])]}
  const a=roda(1/30),b=roda(1/30),c=roda(1/60)
  confere(a.length>5&&a.every((x,i)=>x===b[i]),'mesma semente, mesma fuga, polícia inclusive, até a última casa')
  confere(a.every((x,i)=>abs(x-c[i])<1e-6),'30 ou 60 quadros por segundo dão a mesma partida')
}

// ---- piso
console.log('\nPiso (carro s, freada de 100 a 0 seco, em metros)')
{
  const m={}
  for(const p of Object.keys(PISOS)){usaPiso(()=>p);m[p]=freia('s')}
  console.log('  '+Object.entries(m).map(([p,x])=>p+' '+x.toFixed(0)).join('   '))
  confere(m.asfalto<m.molhado&&m.molhado<m.terra&&m.terra<m.cascalho&&m.cascalho<m.grama,'asfalto, molhado, terra, cascalho e grama param nessa ordem')
  // Duas rodas na areia puxam o carro para a areia.
  usaPiso((d,l)=>l>1?'areia':'asfalto')
  const s=carro('s',{v:25});for(let i=0;i<30;i++){s.d=RETA;s.l=1;s.tick({})}
  confere(s.yaw>.002,'duas rodas na areia puxam o carro para o lado dela')
  usaPiso()
  confere(piso(10,0)==='asfalto','sem mapa escolhido vale o asfalto da serra')
}

// ---- carroceria da física e malha do jogo têm que ser do mesmo tamanho
for(const id of garagem){
  const f=new URL(`../carros/${id}.car`,import.meta.url)
  if(!existsSync(f)){console.log('  aviso  ',id+': ainda sem malha, medidas da família real');continue}
  const b=readFileSync(f),[off,,,tras,frente,cauda]=[0,1,2,3,4,5].map(i=>b.readFloatLE(4+i*4)),c=fichas[id]
  confere(abs(c.rodas.x-.034-off)<.02&&abs(c.rodas.f-frente)<.03&&abs(c.rodas.r-tras)<.03&&abs(c.tail-cauda)<.05,id+': rodas e para-choque no lugar da malha')
}
console.log(falhas?`\n${falhas} falha(s)`:'\nTudo certo')
process.exitCode=falhas?1:0
