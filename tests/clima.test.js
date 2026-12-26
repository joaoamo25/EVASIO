import test from 'node:test'
import assert from 'node:assert/strict'
import {climas,climaDe,efeitos} from '../src/clima.js'
import {profiles} from '../src/fidelity.js'

const cor=(v,max)=>v.length===3&&v.every(x=>Number.isFinite(x)&&x>=0&&x<=max)
test('Todo clima tem os campos completos e em faixa de luz de tela',()=>{
  for(const [nome,c] of Object.entries(climas)){
    for(const k of ['luz','ambiente','nevoa'])if(c[k])assert.ok(cor(c[k],1.5),nome+'.'+k)
    assert.ok(cor(c.ceu,1.5)&&cor(c.contorno,1)&&cor(c.cor.sombra,.1)&&cor(c.cor.realce,1.2),nome)
    assert.equal(c.clarao.length,4,nome)
    for(const k of ['tempo','poente','noite','bruma','serra','limpo','farol','feixe','giro'])assert.ok(Number.isFinite(c[k]),nome+'.'+k)
    for(const k of ['exposicao','contraste','pivo','saturacao','vinheta','grao','brilho'])assert.ok(Number.isFinite(c.cor[k]),nome+'.cor.'+k)
    assert.ok(c.postes.passo>1&&c.postes.altura>1,nome)
    assert.ok(Object.isFrozen(c)&&Object.isFrozen(c.cor),nome)
  }
  for(const n of ['praia','dolomitas','outback','novayork','toquio','noite'])assert.ok(climas[n])
  assert.equal(climaDe('nome que não existe'),climas.afternoon)
})
test('Leve não paga efeito nenhum e o celular paga menos que o computador',()=>{
  assert.deepEqual({...efeitos(profiles[1])},{passos:0,reflexos:0,lataria:0})
  assert.deepEqual(efeitos(profiles[1],true),efeitos(profiles[1]))
  assert.ok(efeitos(profiles[0],true).passos<efeitos(profiles[0]).passos)
  assert.ok(efeitos(profiles[0],true).reflexos<efeitos(profiles[0]).reflexos)
  for(const p of profiles)assert.ok(efeitos(p).passos<=16,'o laço do facho vai até 16')
})
