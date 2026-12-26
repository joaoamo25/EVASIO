import assert from 'node:assert/strict'
import test from 'node:test'
import {SurfaceImages,handheld,inteira,mipSize,nitidez} from '../src/surface-images.js'
import {renderPixelCap,profiles} from '../src/fidelity.js'

test('Only handheld Auto and Low cap the offscreen buffers below their desktop preset',()=>{
  assert.deepEqual(profiles.map(p=>renderPixelCap(p,false)),profiles.map(p=>p.pixels))
  assert.deepEqual(profiles.map(p=>renderPixelCap(p,true)),[2100000,1000000,...profiles.slice(2).map(p=>p.pixels)])
})

test('cada aparelho recebe a nitidez certa',()=>{
  assert.equal(handheld(false,375,812),false)
  assert.equal(handheld(true,844,390),true)
  assert.equal(handheld(true,1400,1024),false)
  assert.deepEqual([nitidez(false,0),nitidez(false,1),nitidez(true,0),nitidez(true,1),nitidez(true,2)],[2,0,1,0,2])
  assert.equal(inteira('luce.webp',1),false)
  assert.equal(inteira('chip.webp',1),true)
  assert.equal(inteira('chip.webp',0),false)
  assert.equal(inteira('luce.webp',2),true)
  assert.deepEqual(mipSize(8192,768,8192),[8192,768])
  assert.deepEqual(mipSize(8192,768,4096),[4096,384])
})

test('abre com a metade e troca pela inteira sem mudar a referência; sem metade ou sem rede continua de pé',async()=>{
  const pedidos=[];let redesenhou=0,solta=0,rede=true
  const source={loadAsync:async url=>{pedidos.push(url);if(!rede||url.includes('/p/nova'))throw Error('x');return {url}}}
  const bank=new SurfaceImages(true,0,8192,()=>redesenhou++,source)
  const longe=await bank.load('luce.webp'),perto=await bank.load('chip.webp'),nova=await bank.load('nova.webp')
  assert.deepEqual(pedidos,['./surface/p/luce.webp','./surface/p/chip.webp','./surface/p/nova.webp','./surface/nova.webp'])
  perto.addEventListener('dispose',()=>solta++)
  await bank.completa(()=>0)
  assert.equal(perto.image.url,'./surface/chip.webp')
  assert.equal(longe.image.url,'./surface/p/luce.webp') // celular no automático: panorama fica na metade
  assert.equal(nova.image.url,'./surface/nova.webp')
  assert.deepEqual([solta,redesenhou],[1,1])
  bank.select(4);clearTimeout(bank.timer);await bank.refresh()
  assert.equal(longe.image.url,'./surface/luce.webp')
  rede=false
  bank.select(1);clearTimeout(bank.timer);await bank.refresh()
  assert.equal(longe.image.url,'./surface/luce.webp') // sem rede, fica com a que tem
})
