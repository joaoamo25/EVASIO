import test from 'node:test'
import assert from 'node:assert/strict'
import {Nivel,Teto,palpite} from '../src/nivel.js'
import {profiles,renderPixelCap} from '../src/fidelity.js'
import {resolutionPlan} from '../src/driving-resolution.js'

const gaveta=()=>{const m={};return {getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=v},m}}
const forte={toque:false},fraco={toque:true,memoria:2,nucleos:8},celular={toque:true,memoria:4,nucleos:8}
// Roda por tantos segundos com quadros de tantos ms; devolve as ordens com o segundo em que saíram.
function roda(n,segundos,ms,{chao=false,topo=false}={}){
  const o=[];let t=0,i=0
  while(t<segundos){const dt=(typeof ms==='function'?ms(i++,t):ms)/1000;t+=dt;const r=n.quadro(dt,60,chao,topo);if(r)o.push([r,+t.toFixed(2)])}
  return o
}
test('palpite só derruba celular com pouca memória ou poucos núcleos',()=>{
  assert.deepEqual([palpite(forte),palpite(fraco),palpite(celular),palpite({toque:true,memoria:4,nucleos:4}),palpite({toque:false,memoria:2,nucleos:2})],[0,1,0,1,0])
})
test('aparelho lento baixa a resolução primeiro, cai pro Leve em poucos segundos e abre certo na próxima vez',()=>{
  const g=gaveta(),n=new Nivel(celular,g)
  assert.equal(roda(n,1,80)[0][0],'chao')
  const [[ordem,quando]]=roda(n,5,80,{chao:true});assert.equal(ordem,'leve');assert.ok(quando<=4,quando+' s')
  roda(n,12,26,{chao:true})
  assert.equal(new Nivel(celular,g).perfil,1)
})
test('tela travada em 30 quadros não é celular fraco: a imagem não cai',()=>{
  const g=gaveta(),n=new Nivel(celular,g)
  assert.deepEqual(roda(n,30,33.3),[]);assert.deepEqual(roda(n,30,33.3,{chao:true}),[])
  assert.equal(n.perfil,0);assert.equal(JSON.parse(g.m['evasio-nivel']).n,0)
})
test('a tela de abertura descobre o ritmo do aparelho sem desenhar',()=>{
  for(const [ms,hz] of [[33.4,30],[16.7,60],[8.3,60],[41,30],[50,60]]){
    const t=new Teto();let k=0;while(t.medindo(k<3?.09:ms/1000))k++
    assert.equal(t.hz,hz,ms+' ms');assert.ok(k<13)
  }
})
test('encolher sem ganhar quadro devolve a imagem; se ganhou, deixa como está',()=>{
  const t=new Teto()
  assert.deepEqual([t.janela(1,30),t.janela(.9,30),t.janela(.7,30),t.janela(.6,30)],[0,0,0,1]);assert.equal(t.hz,30)
  assert.equal(t.janela(1,55),0);assert.equal(t.hz,60)
  const u=new Teto();assert.deepEqual([u.janela(1,30),u.janela(.7,45),u.janela(.6,50),u.janela(.6,51)],[0,0,0,0]);assert.equal(u.hz,60)
})
test('no celular a imagem nunca desce ao ponto de virar escada',()=>{
  const pontos=q=>{const f=resolutionPlan(profiles[q],852,393,3,60,true).floor;return renderPixelCap(profiles[q],true)*f*f}
  assert.ok(pontos(0)>540000,pontos(0));assert.ok(pontos(1)>=240000,pontos(1))
})
test('tropeços da largada não derrubam aparelho bom',()=>{
  const g=gaveta(),n=new Nivel(forte,g)
  assert.deepEqual(roda(n,15,i=>i<4||i%17===0?120:16.7),[])
  assert.equal(n.perfil,0);assert.equal(JSON.parse(g.m['evasio-nivel']).n,0)
})
test('se caiu à toa volta ao normal uma vez só, e a segunda queda fica guardada',()=>{
  const g=gaveta(),n=new Nivel(celular,g)
  assert.equal(roda(n,5,90,{chao:true})[0][0],'leve');n.certo=false
  assert.deepEqual(roda(n,3,16.7).map(x=>x[0]).filter(o=>o!=='chao'),['topo'])
  assert.deepEqual(roda(n,8,16.7,{topo:true}).map(x=>x[0]),['normal'])
  assert.equal(roda(n,9,60,{chao:true})[0][0],'leve')
  assert.ok(!roda(n,20,16.7,{topo:true}).some(x=>x[0]==='normal'));assert.equal(n.perfil,1)
  assert.equal(JSON.parse(g.m['evasio-nivel']).n,1)
})
test('no meio da corrida só cai com a resolução já no chão',()=>{
  const n=new Nivel(forte,gaveta());roda(n,3,16.7)
  assert.ok(roda(n,6,50).every(x=>x[0]==='chao'));assert.equal(n.perfil,0)
  assert.deepEqual(roda(n,6,33,{chao:true}),[])
  assert.equal(roda(n,9,50,{chao:true})[0][0],'leve')
})
test('aparelho já aprovado aguenta um aperto passageiro, e a queda dele não fica guardada',()=>{
  const g=gaveta();roda(new Nivel(forte,g),14,16.7)
  const n=new Nivel(forte,g);assert.equal(n.certo,true)
  roda(n,3,16.7);assert.deepEqual(roda(n,3,50,{chao:true}),[]);roda(n,3,16.7)
  assert.equal(roda(n,9,50,{chao:true})[0][0],'leve')
  assert.equal(JSON.parse(g.m['evasio-nivel']).n,0)
})
test('lento demais manda a resolução pro chão sem esperar',()=>{
  const n=new Nivel(fraco,gaveta())
  assert.equal(roda(n,2,120)[0][0],'chao')
})
test('menu lento liga uma vez, e aba escondida não conta',()=>{
  const n=new Nivel(forte,gaveta())
  for(const dt of [.016,.3,9,.3])assert.equal(n.parado(dt),false)
  assert.equal(n.parado(.3),true)
  assert.equal(n.parado(.3),false)
})
test('aparelho com folga sobe pra Alta no menu; se não aguentar, volta e não insiste',()=>{
  const g=gaveta(),n=new Nivel(celular,g);roda(n,15,16.7,{topo:true})
  for(let i=0;i<9;i++)n.folgado(true,60,60)
  assert.equal(n.sobe(),false);n.folgado(true,60,60);assert.equal(n.sobe(),true);assert.equal(n.perfil,3)
  roda(n,14,16.7);assert.equal(JSON.parse(g.m['evasio-nivel']).n,3);assert.equal(new Nivel(celular,g).perfil,3)
  assert.deepEqual(roda(n,3,30),[]) // aperto com resolução sobrando: a resolução resolve
  assert.equal(roda(n,8,30,{chao:true})[0][0],'normal');assert.equal(n.perfil,0)
  for(let i=0;i<30;i++)n.folgado(true,60,60)
  assert.equal(n.sobe(),false);const m=new Nivel(celular,g);for(let i=0;i<30;i++)m.folgado(true,60,60);assert.equal(m.sobe(),false)
})
