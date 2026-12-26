import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {abrePacote} from '../src/asset.js'
import {abre,monta} from '../src/pacote.js'
import {forma,pacote} from '../tools/pacotes.mjs'
import {malha} from '../tools/malha.mjs'

const abreZ=z=>{const p=abre(new Uint8Array(gunzipSync(z)).buffer);return nome=>{const [ini,len,size,r]=p.files[nome];return Buffer.from(monta(p.dados.subarray(ini,ini+len),size,r))}}

test('carro da garagem volta igual e ocupa menos da metade do gzip puro',async t=>{
  const cheio=readFileSync('carros/s-lite.car'),f=forma('s.car',cheio),z=await pacote([['cheio',f]])
  assert.ok(malha.igual(cheio,abreZ(z)('cheio'),f.partes.filter(p=>p[0]==='i')))
  assert.ok(z.length<cheio.length*.3,z.length+' de '+cheio.length)
  const antes=globalThis.fetch;t.after(()=>globalThis.fetch=antes)
  globalThis.fetch=async()=>new Response(z)
  assert.equal((await abrePacote('./carros/s.bin')).cheio().byteLength,cheio.length)
})
test('malha de índices: leque, faixa, vértice repetido e pulo longe voltam com o mesmo lado',()=>{
  const ix=[0,1,2,2,1,3,2,3,4,0,1,2,900,1,2,5,6,7,7,6,5,70000,3,70001,0,0,0,1,2,3]
  const b=Buffer.alloc(ix.length*4);ix.forEach((v,i)=>b.writeUInt32LE(v,i*4))
  const z=malha.grava(b,ix.length,4),out=Buffer.from(monta(new Uint8Array(z),b.length,[[3,0,ix.length,0,4,1,z.length]]))
  assert.ok(malha.igual(b,out,[['i',0,ix.length,4]]))
})
test('formato desconhecido entra sem descrição e volta idêntico',async()=>{
  const b=Buffer.alloc(24*500+7);for(let i=0;i<500;i++)for(let c=0;c<6;c++)b.writeFloatLE(Math.round(1e3*Math.sin(i*.02+c))/1e3,i*24+c*4)
  assert.equal(Buffer.compare(b,abreZ(await pacote([['mapa.bin',forma('mapa.bin',b)]]))('mapa.bin')),0)
})
test('o índice da página aponta pra pacotes que existem, com os arquivos dentro, e nenhum tem coisa de outro mapa',()=>{
  const {pacotes}=JSON.parse(readFileSync('index.html','utf8').match(/id="evasio-packs">(.*?)<\/script>/)[1])
  for(const [url,nomes] of pacotes){
    const p=abre(new Uint8Array(gunzipSync(readFileSync('public/'+url.slice(2)))).buffer)
    assert.deepEqual(Object.keys(p.files).sort(),[...nomes].sort(),url)
  }
  const base=pacotes.find(([u])=>u.includes('/base-'))[1]
  assert.ok(!base.some(n=>/villages|bridges|tunnels|lago|riva|cascata|forte|pass|bosco/.test(n)))
})
