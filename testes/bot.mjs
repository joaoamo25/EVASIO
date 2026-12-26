// joga sozinho, sem tela: mede dificuldade da fuga
//   node testes/bot.mjs 8 .6,.9,1.2            o carro s, três habilidades, oito partidas de cada
//   node testes/bot.mjs 8 .9 todos             os oito carros da garagem
//   node testes/bot.mjs 8 .9 rali80 terra      carro e piso forçado (tipos em src/piso.js)
//   MAPA=praia node testes/bot.mjs 8 .9        outro mapa
// O robô padrão é o de sempre: só enxerga o próximo bloqueio e costuma bater no segundo da chicane. É a régua do alvo
// de mais ou menos 60%. ENXERGA=1 liga um motorista que vê os dois e freia antes.
// habilidade: quanto o robô usa do que o pneu aguenta. 1 anda no limite, 0.6 é passeio, 1.2 abusa.
import {Drive,TICK} from '../src/drive.js'
import {curve,faixas,pave} from '../src/route.js'
import {capacidade} from '../src/chassis.js'
import {garagem,usaFicha} from '../src/fichas.js'
import {usaPiso} from '../src/piso.js'
import {escolheMapa} from '../src/mapas/index.js'
import {pathToFileURL} from 'node:url'
await escolheMapa(process.env.MAPA||'campo')
const {abs,sin,min,max,sqrt,sign}=Math,cl=(x,a,b)=>min(b,max(a,x))
// Pista de várias faixas: testa cada lugar possível e fica no que tem mais caminho livre, sem ziguezaguear à toa.
function larga(s,casa,want,largo){
  let melhor=-1e9,go=casa,vai=want
  const lim=3+largo
  for(let l=-lim;l<=lim;l+=.45){
    let livre=140,seg=want
    for(const b of s.traffic){
      if(!b.active||b.cop&&!b.parked&&!b.wrecked)continue
      const dz=b.d-s.d,contra=b.sign<0&&!b.cop
      if(dz<-6||dz>140*(contra?1.6:1))continue
      const w=b.muro?.w??2.3+1.6*abs(sin(b.yaw)),bl=b.muro?.l??b.l
      // No meio da troca também não pode bater: vale o caminho entre onde está e onde quer ir.
      if(abs(bl-l)>w&&!(dz<9&&(bl-l)*(bl-s.l)<0))continue
      const util=contra?dz*.55:b.parked||b.wrecked?dz:dz+max(0,b.speed)*2.2
      if(util<livre){livre=max(0,util);seg=contra?want*.8:b.parked||b.wrecked?max(3,sqrt(max(0,(dz-8)*10))):max(4,b.speed+sqrt(max(0,(dz-7)*8)))}
    }
    const nota=livre-abs(l-s.l)*3.2-abs(l-casa)*1.1-(l<0&&faixas.volta.length?9:0)
    if(nota>melhor){melhor=nota;go=l;vai=min(want,seg)}
  }
  return [go,vai]
}
export function joga(skill,seed=0,log=false){
  const ev={};const s=new Drive((t,d)=>{if(t==='impact'&&d.critical)ev.critico=(ev.critico||0)+1;const k=t==='chase'?d.type:t;ev[k]=(ev[k]||0)+1});s.weather=1;s.assist='tour';s.seed=1000+seed*37;s.reset(0,'chase')
  const largo=pave(0)-4.25,casa=1.5+(faixas.ida[0]-2.021)
  let colado=0,solta=0,lane=1.6,plan=0,want=0,minV=99;const input={throttle:1,brake:0,turn:0,hand:0,boost:0}
  let near=[];
  for(let k=0;k<120*260&&!s.finished;k++){
    const t=k*TICK
    if(t>=plan){plan=t+.12+seed%3*.01
      let lim=80**2;const hold=.79*capacidade(s);for(let i=0;i<=200;i+=8){const c=abs(curve(s.d+i));if(c>.001)lim=min(lim,hold*skill/c+1.4*hold*skill*max(0,i-10-s.vel*.3))}want=sqrt(lim)
      let go=casa
      if(largo>.3)[go,want]=larga(s,go,want,largo)
      else for(const b of s.traffic.slice().sort((a,b)=>b.d-a.d)){if(!b.active||b.cop&&!b.parked&&!b.wrecked)continue;const dz=b.d-s.d;const r=20+s.vel*(b.sign<0&&!b.cop?2.6:1.7);if(dz<-5||dz>r)continue
        const w=2.25+1.6*abs(sin(b.yaw));if(abs(b.l-go)<w){const L=b.l-w+3.4+largo,R=3.4+largo-(b.l+w);go=cl(b.l+(L>R?-1:1)*(w+.15),-3-largo,3+largo);if(max(L,R)<0)want=min(want,max(3,sqrt(max(0,(dz-8)*10))))}
        if(abs(b.l-s.l)<2.1&&dz>0&&dz<s.vel*.8)want=min(want,max(4,b.sign*b.speed+2))}
      // Obstáculos parados em sequência: chega numa velocidade em que dá tempo de trocar de lado, como faz quem está vendo.
      let de=s.d,onde=s.l
      if(process.env.ENXERGA)for(const b of s.traffic.filter(b=>b.active&&(b.parked||b.wrecked)&&b.d>s.d-2&&b.d<s.d+30+s.vel*2.6).sort((a,b)=>a.d-b.d)){
        const w=2.4+1.6*abs(sin(b.yaw)),L=b.l-w+3.4+largo,R=3.4+largo-(b.l+w);if(abs(b.l-onde)>w)continue
        const vai=b.l+(L>R?-1:1)*(w+.1),v=(.62+.42*skill)*max(1,b.d-de-4)/(.35+abs(vai-onde)/2.3)
        want=min(want,max(8,sqrt(v*v+2*4.5*max(0,de-s.d))));onde=vai;de=b.d+4}
      lane=go}
    input.turn=cl((lane-s.l)*.45-s.lat*.11,-1,1);const df=want-s.vel;input.throttle=cl(.2+df*.4,0,1);input.brake=cl(-df*.17,0,1);input.boost=s.chase.turbo>.25&&df>4?1:0
    // Empurrando um carro parado: ninguém faz isso por meio minuto. Freia um instante, desgruda e desvia.
    if(s.vel<17&&s.nearby.some(b=>b.d-s.d>3&&b.d-s.d<5.4&&abs(b.l-s.l)<1.7&&(b.wrecked||b.parked)))colado+=TICK;else colado=max(0,colado-TICK*.5)
    if(colado>1.2)solta=t+.9,colado=0
    if(t<solta){input.throttle=input.boost=0;input.brake=1}
    s.tick(input,TICK);if(s.wrecked&&s.wreckTime>4.8)s.recover();if(s.runTime>8)minV=min(minV,s.vel)
    if(log&&k%1200===0)console.log((t).toFixed(0)+'s d='+s.d.toFixed(0)+' v='+(s.vel*3.6).toFixed(0)+' hp='+s.chase.hp.toFixed(0)+' turbo='+s.chase.turbo.toFixed(2)+' cops='+s.chase.cops.map(c=>c.role+':'+(s.d-c.d).toFixed(0)+'/'+c.l.toFixed(1)+(c.wrecked?'X':'')).join(' '))
  }
  const c=s.chase;return {skill,fim:c.ending,t:+s.runTime.toFixed(1),d:Math.round(s.d),hp:Math.round(c.hp),finos:c.near,contra:c.oncoming,derrub:c.downed,pico:Math.round(s.peak),w:c.wounds,crit:ev.critico||0,ev:JSON.stringify(ev)}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]==='log'){if(process.argv[5])usaFicha(process.argv[5]);if(process.argv[6])usaPiso(process.argv[6]);console.log(joga(+process.argv[3]||1,+process.argv[4]||0,true))}
  else{
    const N=+process.argv[2]||6,ks=(process.argv[3]||'.6,.75,.9,1.05,1.2').split(',').map(Number),carros=process.argv[4]||'s'
    if(process.argv[5])usaPiso(process.argv[5])
    for(const id of carros==='todos'?garagem:carros.split(','))for(const k of ks){
      usaFicha(id)
      const R=[];for(let i=0;i<N;i++)R.push(joga(k,i))
      const m=f=>(R.reduce((a,r)=>a+f(r),0)/N).toFixed(1),n=e=>R.filter(r=>r.fim===e).length
      console.log(id.padEnd(10),'hab',k,'| fugiu',n('fuga')+'/'+N,'preso',n('preso'),'destr',n('destruido'),'fechou',n('fechou'),'nada',R.filter(r=>!r.fim).length,'| t',m(r=>r.t),'d',m(r=>r.d),'hp',m(r=>r.hp),'finos',m(r=>r.finos),'derrub',m(r=>r.derrub),'crit',m(r=>r.crit),'| dano',['mureta','carro','bloqueio','viatura'].map(q=>q+' '+m(r=>r.w[q]||0)).join(' '))
    }
  }
}
