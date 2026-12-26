import assert from 'node:assert/strict'
import {test} from 'node:test'
import {gunzipSync,gzipSync} from 'node:zlib'
import {packedModels} from '../src/asset.js'
import {monta} from '../src/pacote.js'

const num=v=>{const b=Buffer.alloc(4);b.writeUInt32LE(v);return b}
function pacote(files){
  const h={},corpo=[];let at=0
  for(const [nome,b] of Object.entries(files)){h[nome]=[at,b.length,b.length,[[0,0,b.length,0,0,0,b.length]]];corpo.push(Buffer.from(b));at+=b.length}
  const j=Buffer.from(JSON.stringify(h))
  return gzipSync(Buffer.concat([num(0x31474e46),num(j.length),j,...corpo]))
}
const z=pacote({'models/a.bin':'ABC','models/b.bin':'DEFGHIJ'})
const index={pacotes:[['./pacote/x.bin',['models/a.bin','models/b.bin']]]}

test('pedidos ao mesmo tempo baixam o pacote uma vez, e ele sai da memória no fim',async()=>{
  let n=0
  const pega=packedModels(index,async url=>{assert.equal(url,'./pacote/x.bin');n++;return new Response(z)})
  const r=await Promise.all(['./models/b.bin','models/b.bin','./models/a.bin'].map(q=>pega(q).then(r=>r.text())))
  assert.deepEqual(r,['DEFGHIJ','DEFGHIJ','ABC'])
  assert.equal(n,1)
  assert.equal(await (await pega('models/b.bin')).text(),'DEFGHIJ')
  assert.equal(n,2)
  assert.equal(pega.tem('./models/a.bin'),true)
  assert.equal(pega.tem('models/porto.bin'),false)
})
test('falha não fica guardada, pacote estragado é recusado, o que não está em pacote passa direto',async()=>{
  let n=0
  const pega=packedModels(index,async url=>{
    if(url.includes('outro'))return new Response('normal')
    n++
    return n===1?new Response('',{status:404}):new Response(n===2?gzipSync('curto demais'):gunzipSync(z)) // a edição portátil entrega aberto
  })
  await assert.rejects(pega('models/a.bin'),/404/)
  await assert.rejects(pega('models/a.bin'),/inválido/)
  assert.equal(await (await pega('models/a.bin')).text(),'ABC')
  assert.equal(await (await pega('./models/outro.bin')).text(),'normal')
})
test('receita devolve os números originais: diferença com sinal, planos e registro com passo',()=>{
  const v=new Int16Array([5,-3,32000,-32000,0,7]),n=6,src=new Uint8Array(12)
  let a=0
  v.forEach((x,i)=>{const d=(x-a)<<16>>16;a=x;const q=(d<<1^d>>31)&65535;src[i]=q&255;src[n+i]=q>>8})
  const out=monta(src,24,[[2,0,6,4,2,1,12]])
  assert.deepEqual([0,1,2,3,4,5].map(i=>new DataView(out.buffer).getInt16(i*4,true)),[...v])
})
