// Toca os motores fora do navegador, com o mesmo código do jogo, sem tempo real e sem placa de som.
//   node tools/som/toca.mjs tarefas.json   cada tarefa: {motor, t:[s], giro:[rpm], carga:[0..1], [vel], [marcha], [corte], [troca], saida, [mono]}
//   node tools/som/toca.mjs puxadas pasta  12 s por carro: marcha lenta, acelerada parada, três marchas, pé fora
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {engineBank,MotorSynth} from '../../src/engine.js'
import {motorDe,motores,ANTIGOS} from '../../src/motores.js'
import {fichas,garagem} from '../../src/fichas.js'

const rate=48000,aqui=fileURLToPath(new URL('../../',import.meta.url))
const bank=engineBank(rate)
const vai=(xs,ys,t)=>{let k=0;while(k<xs.length-2&&t>xs[k+1])k++;const u=Math.min(1,Math.max(0,(t-xs[k])/(xs[k+1]-xs[k]||1)));return ys[k]+(ys[k+1]-ys[k])*u}
export async function trechos(id){
  const arq=path.join(aqui,'public/som',id+'.bin')
  if(!existsSync(arq))return null
  const {abreTrechos}=await import('../../src/trechos.js')
  const b=await readFile(arq)
  return abreTrechos(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),motorDe(id))
}
export function toca(motor,dur,quadro,takes){
  const s=new MotorSynth(rate,bank),n=Math.ceil(dur*rate/128)*128,L=new Float32Array(n),R=new Float32Array(n),p=new Float32Array(s.target.length)
  p[10]=p[19]=p[44]=1;p[111]=motor;p[82]=1
  if(takes)s.set({takes})
  for(let i=0;i<n;i+=128){
    if(i%768===0){quadro(p,i/rate);s.set(p)}
    s.process(L.subarray(i,i+128),R.subarray(i,i+128))
  }
  return [L,R]
}
export function onda(L,R){
  const n=L.length,b=Buffer.alloc(44+4*n),pcm=x=>Math.round(Math.min(1,Math.max(-1,x))*32767)
  b.write('RIFF',0);b.writeUInt32LE(36+4*n,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22)
  b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(4*n,40)
  for(let i=0;i<n;i++){b.writeInt16LE(pcm(L[i]),44+4*i);b.writeInt16LE(pcm(R[i]),46+4*i)}
  return b
}
// Uma puxada com os números da ficha: massa, torque, marchas e tempo de troca do carro de verdade.
// A pista encolhe conforme o carro, para caber três marchas até o décimo segundo.
export function puxada(id){
  let p
  for(let pressa=1;pressa<4;pressa+=.12){p=corrida(id,pressa);if(p.cheio)break}
  return p.quadro
}
function corrida(id,pressa){
  const f=fichas[id],q=[],dt=1/120,topo=f.redline
  let rpm=f.idle,vel=0,marcha=1,troca=0,fase='lenta',cheio=false
  for(let t=0;t<12;t+=dt){
    let gas=0,carga=0,corte=0
    if(t<1.6)fase='lenta'
    else if(t<3.6)fase='parada'
    else if(fase==='parada'){fase='anda';rpm=f.largada;vel=0}
    if(fase==='lenta'){rpm+=(f.idle-rpm)*dt*4}
    if(fase==='parada'){
      const u=t-1.6
      gas=u<.42||u>.95&&u<1.42?1:0;carga=gas*.72
      rpm+=dt*(gas?(topo*.93-rpm)*(4.6-2.2*f.delivery*4):-(rpm-f.idle)*1.9)
      rpm=Math.max(f.idle,rpm)
    }
    if(fase==='anda'||fase==='solta'){
      const teto=f.gears[marcha-1]
      if(fase==='anda'&&!troca){gas=1;carga=1}
      const i=Math.min(f.torque.length-1,Math.floor(rpm/100)),forca=f.torque[i]*topo*Math.PI/30/(teto/3.6)*f.rendimento
      if(carga)vel+=pressa*dt*Math.min(forca,f.weight*9.8*f.mu*.8)/f.weight
      vel-=dt*(.5*1.2*f.cda*vel*vel/f.weight+(gas?0:4.2))
      const certo=vel*3.6/teto*topo
      if(troca>0){
        troca-=dt;corte=1;gas=1
        if(troca<=0){troca=0}
        rpm+=(certo-rpm)*Math.min(1,dt/Math.max(.03,f.troca)*3.2)
      }else rpm=Math.max(certo,rpm+(certo-rpm)*dt*2.2)
      if(fase==='anda'&&!troca&&rpm>topo*.985){
        if(marcha<3){marcha++;troca=Math.max(.05,f.troca)}
        else{fase='solta';cheio=true}
      }
      if(fase==='anda'&&t>10){cheio=marcha===3&&rpm>topo*.9;fase='solta'}
      if(fase==='solta'){gas=0;carga=0}
    }
    q.push([rpm,gas,carga,vel/65,corte,marcha])
  }
  return {cheio,quadro:(p,t)=>{
    const [rpm,gas,carga,v,corte,m]=q[Math.min(q.length-1,Math.round(t/dt))]
    p[0]=Math.min(topo+100,rpm);p[1]=gas;p[2]=corte?.1:carga;p[3]=Math.min(1.4,v);p[9]=corte;p[82]=m;p[83]=corte?.5:0;p[16]=.5
    p[107]=p[108]=v*65/(2*Math.PI*f.radius)
  }}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.argv[2]==='puxadas'){
    const pasta=process.argv[3];await mkdir(pasta,{recursive:true})
    const ids=process.argv[4]?process.argv[4].split(','):[...garagem,'viatura']
    for(const id of ids){
      const [L,R]=toca(motorDe(id),12,puxada(id),process.env.SO_SINTESE?null:await trechos(id))
      await writeFile(path.join(pasta,id+'.wav'),onda(L,R))
    }
  }else for(const j of JSON.parse(await readFile(process.argv[2]))){
    const m=Number.isInteger(j.motor)?j.motor:motorDe(j.motor),fim=j.t.at(-1)
    if(j.muda)Object.assign(bank.cars[m],j.muda) // experiência: troca um número do motor sem mexer no arquivo
    const [L,R]=toca(m,fim,(p,t)=>{
      p[0]=vai(j.t,j.giro,t);p[1]=p[2]=Array.isArray(j.carga)?vai(j.t,j.carga,t):j.carga;p[3]=j.vel||0;p[82]=j.marcha||3
    },j.trechos?await trechos(j.motor):null)
    const y=new Float32Array(L.length);for(let i=0;i<y.length;i++)y[i]=(L[i]+R[i])/2
    await writeFile(j.saida,Buffer.from(y.buffer))
  }
}
