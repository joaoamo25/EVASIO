// confere a leitura de controles sem tela: node testes/controle.mjs
import assert from 'node:assert/strict'
import {Controle,Licao,LICOES,BOTOES as B,botaoDe,glifo,marcaDe} from '../src/controle.js'
const loja={};globalThis.localStorage={getItem:k=>loja[k]??null,setItem:(k,v)=>{loja[k]=v}}
let lista=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>lista},configurable:true})
const pad=(id,mapping,b=17,e=4,index=0)=>({id,mapping,index,connected:true,buttons:Array.from({length:b},()=>({value:0,pressed:false})),axes:Array(e).fill(0)})
const aperta=(p,i,v=1)=>{p.buttons[i]={value:v,pressed:v>.5}}
let n=0;const ok=(nome,f)=>{f();n++;console.log('certo:',nome)}

ok('reconhece as marcas',()=>{
  assert.equal(marcaDe('Xbox 360 Controller (XInput STANDARD GAMEPAD)'),'xbox')
  assert.equal(marcaDe('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'),'play')
  assert.equal(marcaDe('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'),'switch')
  assert.equal(marcaDe('054c-09cc-Wireless Controller',false),'play')
  assert.equal(marcaDe('USB Gamepad (Vendor: 0079 Product: 0011)',false),'generico')
})
ok('padrão: gatilho, analógico com zona morta, botão novo só uma vez',()=>{
  const p=pad('Xbox','standard'),c=new Controle();lista=[p]
  p.axes[0]=.08;aperta(p,7,.6);c.ler(0);assert.equal(c.e[0],0);assert.ok(Math.abs(c.b[B.rt]-.6)<1e-6);assert.deepEqual([...c.novos],[B.rt])
  c.ler(16);assert.equal(c.novos.length,0);p.axes[0]=-1;c.ler(32);assert.equal(c.e[0],-1)
})
ok('confirmar segurado não vira freio de mão, acelerador segurado continua valendo',()=>{
  const p=pad('Xbox','standard'),c=new Controle();lista=[p];aperta(p,0);aperta(p,7);c.ler(0);c.trava()
  c.ler(16);assert.equal(c.b[B.a],0);assert.equal(c.b[B.rt],1);aperta(p,0,0);c.ler(32);aperta(p,0);c.ler(48);assert.equal(c.b[B.a],1);assert.deepEqual([...c.novos],[B.a])
})
ok('Switch: confirma quem está escrito A',()=>{assert.equal(botaoDe('confirma','switch'),'b');assert.equal(botaoDe('volta','switch'),'a');assert.match(glifo('confirma','controle','switch'),/>A</);assert.match(glifo('turbo','controle','switch'),/>Y</)})
ok('dicas por marca',()=>{assert.match(glifo('acelera','controle','xbox'),/>RT</);assert.match(glifo('acelera','controle','play'),/>R2</);assert.match(glifo('acelera','controle','switch'),/>ZR</);assert.match(glifo('turbo','controle','play'),/svg/);assert.match(glifo('turbo','teclado'),/Shift/);assert.equal(glifo('turbo','toque'),'')})
ok('menu repete quando segura',()=>{
  const p=pad('Xbox','standard'),c=new Controle();lista=[p];aperta(p,13);c.ler(0);assert.equal(c.passo(0),3);c.ler(16);assert.equal(c.passo(16),0);c.ler(400);assert.equal(c.passo(400),3);c.ler(530);assert.equal(c.passo(530),3)
  aperta(p,13,0);p.axes[1]=-.9;c.ler(600);assert.equal(c.passo(600),1)
})
ok('genérico sem mapeamento: gatilho em eixo não acelera sozinho',()=>{
  const p=pad('Microsoft X-Box 360 pad (Vendor: 045e Product: 028e)','',11,8),c=new Controle();lista=[p];c.ler(0);assert.equal(c.b[B.rt],0)
  p.axes[5]=-1;c.ler(16);assert.equal(c.b[B.rt],0);p.axes[5]=1;c.ler(32);assert.equal(c.b[B.rt],1);p.axes[6]=-1;c.ler(48);assert.equal(c.b[B.esquerda],1)
})
ok('genérico de USB com direcional em um eixo só',()=>{
  const p=pad('USB Gamepad (Vendor: 0079 Product: 0011)','',12,10),c=new Controle();lista=[p];p.axes[9]=3.29;c.ler(0);assert.equal(c.b[12]+c.b[13]+c.b[14]+c.b[15],0)
  p.axes[9]=-1;c.ler(1);assert.equal(c.b[B.cima],1);p.axes[9]=.714;c.ler(2);assert.equal(c.b[B.esquerda],1);p.axes[9]=.143;c.ler(3);assert.equal(c.b[B.baixo],1);aperta(p,7);c.ler(4);assert.equal(c.b[B.rt],1)
})
ok('ensinar os botões de um controle desconhecido',()=>{
  const p=pad('Controle Estranho','',12,2),c=new Controle();lista=[p];c.ler(0);const l=new Licao(c)
  const passo=(f,g)=>{l.ouve();l.ouve();f();assert.ok(l.ouve(),'passo '+l.i);g();l.ouve()}
  passo(()=>p.axes[0]=1,()=>p.axes[0]=0);passo(()=>p.axes[0]=-1,()=>p.axes[0]=0);passo(()=>p.axes[1]=1,()=>p.axes[1]=0);passo(()=>p.axes[1]=-1,()=>p.axes[1]=0)
  for(let i=4;i<LICOES.length;i++)passo(()=>aperta(p,i-1),()=>aperta(p,i-1,0))
  assert.ok(l.fim);const d=new Controle();aperta(p,3);p.axes[0]=-1;d.ler(0);assert.equal(d.b[B.rt],1);assert.equal(d.e[0],-1)
})
ok('dois controles: vale o último que mexeu; sem permissão não quebra',()=>{
  const a=pad('Xbox','standard',17,4,0),b=pad('DualSense Wireless Controller','standard',17,4,1),c=new Controle();lista=[a,b];c.ler(1);aperta(b,2);c.ler(20);assert.equal(c.marca,'play');aperta(b,2,0);c.ler(30);assert.equal(c.marca,'play');aperta(a,2);c.ler(40);assert.equal(c.marca,'xbox')
  Object.defineProperty(globalThis,'navigator',{value:{getGamepads(){throw new DOMException('negado','SecurityError')}}});const d=new Controle();assert.equal(d.ler(0),null);assert.equal(d.permitido,false)
})
console.log(n,'conferidos')
