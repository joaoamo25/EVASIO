// Defeitos já corrigidos, um teste para cada. Sem tela:  node --test testes/falhas.mjs
// Os que precisam de navegador estão em falhas-tela.js. A tabela está em docs/FALHAS.md.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync,readFileSync} from 'node:fs'
import {Drive,TICK} from '../src/drive.js'
import {conserta,GOAL,LIMIT,podeConsertar} from '../src/chase.js'
import {escolheMapa} from '../src/mapas/index.js'
import {random} from '../src/route.js'
import {TouchDeck} from '../src/touch.js'
import {recusa,tenta} from '../src/asset.js'
import {Guardado,MAPAS} from '../src/garagem.js'
import {fichas,usaFicha} from '../src/fichas.js'
import {lerCarro} from '../src/motor.js'
import {contactFrame,DentSolver} from '../src/damage-core.js'

// Todo mapa que tiver pasta entra na conta sozinho.
const pasta=new URL('../src/mapas/',import.meta.url)
const {abs}=Math,MUNDOS=readdirSync(pasta).filter(m=>m!=='teste'&&existsSync(new URL(m+'/index.js',pasta)))
const nada={throttle:0,brake:0,turn:0,hand:0,boost:0},fundo={...nada,throttle:1}
function corrida(semente=1000){
  const ev=[],s=new Drive((t,d)=>ev.push([t,d]))
  s.weather=1;s.assist='tour';s.seed=semente;s.reset(0,'chase');s.ev=ev
  return s
}
const anda=(s,seg,cmd)=>{for(let k=0;k<seg/TICK&&!s.finished;k++){s.tick(typeof cmd==='function'?cmd(s,k*TICK):cmd,TICK);if(s.wrecked&&s.wreckTime>4.8)s.recover()}return s}
const reto=s=>({...fundo,turn:Math.max(-1,Math.min(1,(1.6-s.l)*.45-s.lat*.11))})
const para=s=>({...nada,brake:s.vel>.2?1:0,hand:1})

for(const mapa of MUNDOS)test('quem toca no acelerador e para é preso logo, sem viatura nascer em cima: '+mapa,async()=>{
  await escolheMapa(mapa)
  const s=corrida();let encostou=false
  anda(s,25,(s,t)=>{if(s.chase.cops.some(c=>abs(c.d-s.d)<4.2&&abs(c.l-s.l)<1.7))encostou=true;return t<.3?fundo:para(s)})
  assert.equal(s.chase.ending,'preso')
  assert.equal(encostou,false)
  assert.equal(s.ev.filter(e=>e[0]==='impact').length,0)
})
test('viatura que passa do ponto volta: ninguém fica parado à toa até o tempo acabar',async()=>{
  await escolheMapa('campo')
  for(const seg of [4,6,9]){
    const s=corrida(1000+seg*37)
    anda(s,60,(s,t)=>t<seg?reto(s):para(s))
    assert.equal(s.chase.ending,'preso',`parou aos ${seg} s`)
    assert.ok(s.runTime<seg+30,`levou ${s.runTime.toFixed(0)} s`)
  }
})
test('fugir de ré também não escapa da polícia',async()=>{
  await escolheMapa('campo')
  const s=corrida(1111);let longe=0
  anda(s,120,(s,t)=>{for(const c of s.chase.cops)if(!c.parked)longe=Math.max(longe,c.d-s.d);return t<12?reto(s):{...nada,brake:1}})
  assert.ok(s.chase.ending==='preso'||s.chase.ending==='destruido',String(s.chase.ending))
  assert.ok(longe<275,`viatura esquecida ${longe.toFixed(0)} m à frente`)
})
test('viatura atolada para trás sai de cena e dá lugar a outra',async()=>{
  await escolheMapa('campo')
  const s=corrida();anda(s,9,reto)
  const c=s.chase.cops.find(c=>!c.parked);assert.ok(c)
  for(let k=0;k<5/TICK&&s.chase.cops.includes(c);k++){c.d=s.d-60;c.vel=0;c.sideVel=0;s.tick(reto(s),TICK)}
  assert.equal(s.chase.cops.includes(c),false)
  assert.equal(s.traffic.includes(c),false)
})
test('conserto: só parado, custa 4 s para todos e não vale antes da largada nem depois do fim',async()=>{
  await escolheMapa('campo')
  const s=corrida()
  assert.equal(podeConsertar(s),false)
  anda(s,2,fundo);assert.equal(podeConsertar(s),false)
  s.vel=0;assert.equal(podeConsertar(s),true)
  conserta(s);assert.equal(s.chase.fine,4)
  s.wrecked=true;s.wreckTime=1;conserta(s);assert.equal(s.chase.fine,7)
  s.wrecked=true;s.wreckTime=4.7;conserta(s);assert.equal(s.chase.fine,7)
  s.d=GOAL-.01;s.vel=30;anda(s,.5,fundo)
  assert.equal(s.chase.ending,'fuga')
  assert.ok(abs(s.chase.time-(s.runTime+7))<1e-9)
  assert.ok(abs(LIMIT-s.chase.left-s.chase.time)<.02,'placar e relógio contam o mesmo tempo')
  assert.equal(podeConsertar(s),false)
})
test('chegar no exato instante em que o tempo acaba, ou em que seria preso, é fuga; e o fim só acontece uma vez',async()=>{
  await escolheMapa('campo')
  for(const mexe of [s=>s.runTime=LIMIT-TICK/2,s=>s.chase.caught=2.999]){
    const s=corrida();anda(s,1,fundo);s.d=GOAL-.05;s.vel=20;mexe(s)
    anda(s,2,fundo)
    assert.equal(s.chase.ending,'fuga')
    assert.equal(s.ev.filter(e=>e[0]==='chaseEnd').length,1)
  }
})
test('recomeçar 50 vezes não deixa resto: mesma semente, mesma fuga, nenhuma viatura sobrando',async()=>{
  await escolheMapa('campo')
  const s=corrida(4242),marca=()=>[s.d,s.l,s.vel,s.chase.hp,s.chase.turbo,s.chase.cops.map(c=>c.d.toFixed(6)+c.role).join()].join('|')
  anda(s,14,reto);const antes=marca()
  for(let i=0;i<50;i++){
    if(i%5===0){s.chase.hp=0;anda(s,.1,fundo)}
    if(i%7===0)s.impact(16,1)
    s.reset(0,'chase')
    assert.equal(s.chase.cops.length,0);assert.equal(s.traffic.some(t=>t.cop),false);assert.equal(s.wrecked,false);assert.equal(s.finished,false)
    if(i%10)anda(s,3+i%4,reto)
  }
  s.hitHistory.clear();s.reset(0,'chase');anda(s,14,reto)
  assert.equal(marca(),antes)
})
test('quadro longo é repartido e semente estranha não quebra',async()=>{
  await escolheMapa('campo')
  const a=corrida(),b=corrida()
  for(let i=0;i<20;i++)a.tick(fundo,.25)
  for(let i=0;i<600;i++)b.tick(fundo,TICK)
  assert.ok(abs(a.d-b.d)<.05)
  for(const semente of [0,-7,NaN,1e15,.5,'abc',undefined]){const s=corrida(semente);anda(s,6,reto);assert.ok(Number.isFinite(s.d)&&s.d>20)}
})
test('mãos ao acaso em todos os mapas: nada vira NaN, ninguém passa da barreira perto do jogador, no máximo quatro viaturas vivas',async()=>{
  for(const [m,mapa] of MUNDOS.entries()){
    await escolheMapa(mapa)
    for(let i=0;i<3;i++){
      const s=corrida(900+i*37+m),R=random(s.seed);let ate=0,cmd=fundo
      usaFicha(Object.keys(fichas)[(i*3+m)%8])
      anda(s,70,(s,t)=>{
        for(const c of s.traffic){
          assert.ok(Number.isFinite(c.d+c.l+c.yaw+c.speed),mapa)
          if(abs(c.d-s.d)<250)assert.ok(abs(c.l)<14,`${mapa}: carro a ${c.l.toFixed(1)} m do eixo`)
          if(c.cop)assert.ok(s.chase.cops.includes(c))
        }
        assert.ok(s.chase.cops.filter(c=>!c.parked&&!c.wrecked).length<=4)
        if(t>ate){ate=t+.3+R()*1.4;cmd={throttle:R()>.25?1:0,brake:R()>.8?1:0,turn:R()*2-1,hand:R()>.85?1:0,boost:R()>.5?1:0}}
        return cmd
      })
    }
  }
  usaFicha('s')
})

// ---- toque
function botao(tipo,x,y,w,h,pai){
  const n={dataset:{hold:tipo},caixa:{left:x,top:y,right:x+w,bottom:y+h,width:w,height:h},classList:{toggle(){}},style:{setProperty(){},removeProperty(){}},
    getBoundingClientRect(){return this.caixa},setPointerCapture(){throw Error('NotFoundError')},parentElement:pai}
  pai[tipo]=n
  return n
}
test('pedal vale mesmo sem captura do ponteiro e quando a tela muda de tamanho com o dedo nele',()=>{
  const pai={querySelector:q=>pai[q.match(/"(\w+)"/)[1]]},gas=botao('throttle',500,200,60,100,pai);botao('brake',430,220,60,80,pai)
  const d=new TouchDeck({reach:1}),v={turn:0,throttle:0,brake:0}
  d.begin({pointerId:7,clientX:530,clientY:250},gas);d.read(v);assert.equal(v.throttle,1)
  gas.caixa={...gas.caixa,top:150,bottom:250};d.mede();v.throttle=0;d.read(v);assert.equal(v.throttle,1)
  gas.caixa={...gas.caixa,width:0};d.mede();v.throttle=0;d.read(v);assert.equal(v.throttle,0) // o controle sumiu: solta
})

// ---- rede e aparelho
test('rede que pisca tenta de novo; arquivo que não existe não insiste',async()=>{
  let n=0
  assert.equal(await tenta(async()=>{if(++n<3)throw TypeError('Failed to fetch');return 'ok'},[1,1]),'ok')
  n=0;await assert.rejects(tenta(async()=>{n++;throw recusa('x',404)},[1,1]));assert.equal(n,1)
  n=0;await assert.rejects(tenta(async()=>{n++;throw recusa('x',503)},[1,1]));assert.equal(n,3)
})
test('guardado estranho ou armazenamento proibido não impede o jogo de abrir',()=>{
  const antes=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const poe=v=>Object.defineProperty(globalThis,'localStorage',{configurable:true,get:v})
  try{
    poe(()=>{throw Object.assign(Error('negado'),{name:'SecurityError'})})
    const g=new Guardado();assert.equal(g.d.carro,'s');g.salva();assert.equal(g.escapou(MAPAS[0].id,100).recorde,true)
    for(const texto of ['','null','[]','{"carro":3,"mapa":"lua","cores":{"s":-1},"feitos":{"campo":{"fugas":1e99,"melhor":-5}}}','{quebrado','"oi"',
      '{"feitos":{"campo":{"fugas":2,"melhor":"Infinity"}},"corridas":null}']){
      poe(()=>({getItem:()=>texto,setItem(){}}))
      const g=new Guardado()
      assert.equal(g.d.carro,'s');assert.ok(MAPAS.some(m=>m.id===g.d.mapa));assert.ok(g.cor().hex)
      for(const m of MAPAS){assert.ok(g.melhor(m.id)>=0&&Number.isFinite(g.melhor(m.id)));assert.ok(g.fugas(m.id)>=0)}
    }
  }finally{antes?Object.defineProperty(globalThis,'localStorage',antes):delete globalThis.localStorage}
})

// ---- dano
test('batida atrás não engole a letra da placa em nenhum dos oito carros',()=>{
  for(const id of ['s','shibuya','touge','perua','rali80','cunha','central','sedan_rali']){
    const b=readFileSync(new URL('../carros/'+id+'.car',import.meta.url)),d=lerCarro(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),{own:'escala',label:id})
    const at=d.body.attributes,rest=at.position.array,ids=at.finish.array,idx=d.body.index.array
    const solta=new DentSolver({rest,normal:at.normal.array,ids,idx,scale:32767,front:d.front,rear:d.rear,variant:0})
    let z=0;for(let i=2;i<rest.length;i+=3)z=Math.max(z,rest[i])
    for(const [px,dv,nx] of [[-.6,9,-.25],[.3,4,0]])solta.strike(contactFrame({point:[px,.55,z],normal:[nx,0,1],deltaV:dv,closing:dv,energyJ:700*dv*dv,speed:-dv,slipSpeed:1}))
    const a=solta.position,face=[],letra=[]
    for(let i=0;i<ids.length/2;i++)if(rest[3*i+2]>1.2){if(ids[2*i]===19&&i%7===0)letra.push(3*i);if(ids[2*i]===11)face.push(3*i)}
    const y0=Math.min(...letra.map(j=>rest[j+1])),y1=Math.max(...letra.map(j=>rest[j+1]))
    // Só o fundo da placa: o BRASIL da faixa usa a mesma cor, mas fica na altura das letras.
    const fundo=Math.min(...face.filter(j=>abs(rest[j])<.21&&rest[j+1]>y0-.02&&rest[j+1]<y1+.05).map(j=>rest[j+2]))
    face.splice(0,face.length,...face.filter(j=>abs(rest[j])<.21&&rest[j+1]>y0-.02&&rest[j+1]<y1+.05&&rest[j+2]<fundo+.001))
    assert.ok(letra.length>40&&face.length>5,id)
    // A placa é um plano: acha o dela depois da batida e confere que toda letra ficou do lado de fora.
    let n=0,mx=0,my=0,mz=0,xx=0,yy=0,xy=0,xz=0,yz=0
    for(const j of face){n++;mx+=a[j];my+=a[j+1];mz+=a[j+2]}mx/=n;my/=n;mz/=n
    for(const j of face){const u=a[j]-mx,v=a[j+1]-my,w=a[j+2]-mz;xx+=u*u;yy+=v*v;xy+=u*v;xz+=u*w;yz+=v*w}
    const det=xx*yy-xy*xy,gu=(xz*yy-yz*xy)/det,gv=(yz*xx-xz*xy)/det
    for(const j of letra)assert.ok(a[j+2]-(mz+(a[j]-mx)*gu+(a[j+1]-my)*gv)>-.0005,id+': letra afundou')
    assert.ok(mz<z-.02,id+': a placa andou com a lata')
  }
})
