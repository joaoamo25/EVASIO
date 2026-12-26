import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {engineBank,MotorSynth} from '../src/engine.js'
import {ANTIGOS,gravados,motorDe,motores} from '../src/motores.js'
import {fichas,garagem} from '../src/fichas.js'
import {abreTrechos} from '../src/trechos.js'

const rate=48000,bank=engineBank(rate)
function toca(motor,{giro,pe=1,seg=.6,takes=null}){
  const s=new MotorSynth(rate,bank),p=new Float32Array(s.target.length),n=Math.ceil(seg*rate/128)*128,L=new Float32Array(n),R=new Float32Array(n)
  p[10]=p[19]=p[44]=1;p[111]=motor;p[82]=3;p[1]=p[2]=pe;p[0]=giro
  if(takes)s.set({takes})
  s.set(p)
  for(let i=0;i<n;i+=128)s.process(L.subarray(i,i+128),R.subarray(i,i+128))
  return L.subarray(n>>1).map((v,i)=>(v+R[(n>>1)+i])/2)
}
const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)
const tom=(x,hz)=>{let c=0,s=0;for(let i=0;i<x.length;i++){const w=.5-.5*Math.cos(2*Math.PI*i/x.length),a=2*Math.PI*hz*i/rate;c+=w*x[i]*Math.cos(a);s+=w*x[i]*Math.sin(a)}return Math.hypot(c,s)/x.length}

test('cada carro da garagem tem o seu motor, com o corte da ficha',()=>{
  assert.equal(new Set(garagem.map(motorDe)).size,garagem.length)
  for(const id of [...garagem,'viatura']){
    const m=bank.cars[motorDe(id)],e=motores[motorDe(id)-ANTIGOS]
    assert.equal(e.nome,id);assert.equal(m.rpm,fichas[id].redline,id+': corte diferente da ficha')
    assert.equal(e.lado.length,e.ignicao.length);if(e.atraso)assert.equal(e.atraso.length,e.ignicao.length)
  }
})
test('a ignição cai na frequência certa e nenhum estoura',()=>{
  for(const id of garagem){
    const m=bank.cars[motorDe(id)],giro=.8*m.rpm,x=toca(motorDe(id),{giro}),hz=giro*m.spacing.length/120
    assert(x.every(Number.isFinite));const pico=x.reduce((a,v)=>Math.max(a,Math.abs(v)),0)
    assert(pico<.98&&rms(x)>.03,id+' pico '+pico+' rms '+rms(x))
    // a família da ignição vence o que cai no meio dela (no boxer desigual e no V8 cruzado as meias ordens também falam)
    const dentro=tom(x,hz)+tom(x,2*hz)+tom(x,3*hz),fora=tom(x,1.13*hz)+tom(x,2.13*hz)+tom(x,3.13*hz)
    assert(dentro>3*fora,id+' '+dentro/fora)
  }
})
test('o comando de válvulas do central entra perto de 5.800 rpm e só com o pé',()=>{
  const m=motorDe('central'),salto=pe=>20*Math.log10(rms(toca(m,{giro:5950,pe}))/rms(toca(m,{giro:5650,pe})))
  assert(salto(1)>2,'com o pé '+salto(1));assert(salto(0)<1.5,'sem o pé '+salto(0))
})
test('os trechos gravados abrem, cabem no limite e só tocam no carro dono',async()=>{
  for(const id of gravados){
    const b=await readFile(new URL(`../public/som/${id}.bin`,import.meta.url));assert(b.length<250*1024,id+' '+b.length)
    const t=abreTrechos(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),motorDe(id))
    for(let i=0;i<t.at.length;i++)assert(t.at[i]>=0&&t.at[i]+2*t.len[i]<t.data.length-1,id+': ciclo fora do arquivo')
    for(const [k,f] of t.find.entries())if(f)for(let b=0;b<64;b++)assert(f[b]<=f[64+b]&&f[64+b]<t.at.length,id+' '+k)
    const giro=(t.span[0][0]+t.span[0][1])/2,outro=motorDe(id==='s'?'cunha':'s')
    assert.notDeepEqual(toca(motorDe(id),{giro,takes:t}),toca(motorDe(id),{giro}))
    assert.deepEqual(toca(outro,{giro,takes:t}),toca(outro,{giro}))
  }
})
