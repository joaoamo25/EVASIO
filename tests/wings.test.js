import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {loadWings} from '../src/wings.js'

const original=globalThis.fetch
globalThis.fetch=async p=>new Response(await readFile(new URL('../public/'+p,import.meta.url)))
const flock=await loadWings({})
globalThis.fetch=original
const matrix=new T.Matrix4(),p=new T.Vector3(),v=new T.Vector3(),prev=new T.Vector3()
const batches=flock.root.children

test('Packed plumage retains the fixed torso and fully weighted bilateral wings',()=>{
  for(const bird of batches){
    const g=bird.geometry
    assert.ok(g.index.count>2400)
    const {position,plumage,normal}=g.attributes
    let body=0,left=0,right=0
    for(let i=0;i<position.count;i++){
      const tag=plumage.getW(i)
      assert([0,1].includes(tag))
      assert(Math.abs(v.fromBufferAttribute(normal,i).length()-1)<.001)
      if(!tag)body++
      else if(position.getX(i)<0)left++
      else right++
    }
    assert(left===right&&left>195&&body>155)
  }
})
test('Lift, bank and wing pose are deterministic across frame rates and route jumps',()=>{
  for(const d of [0,800,3030,8600,16800,17585,19728,23993]){
    flock.update(d,11)
    assert(batches.some(b=>b.count))
    const snapshot=batches.map(b=>b.instanceMatrix.array.slice(0,b.count*16))
    for(let i=0;i<134;i++)flock.update(23999-d,i*.038)
    flock.update(d,11)
    for(const [j,batch] of batches.entries()){
      assert.deepEqual(batch.instanceMatrix.array.slice(0,batch.count*16),snapshot[j])
      for(let i=0;i<batch.count;i++){
        batch.getMatrixAt(i,matrix)
        const e=matrix.elements
        assert(Math.abs(e[3])<.63&&Math.abs(e[7])<.68)
        e[3]=e[7]=0
        if(matrix.determinant()<.98)continue
        const backward=v.setFromMatrixColumn(matrix,2)
        prev.setFromMatrixPosition(matrix)
        flock.update(d,11.02)
        batch.getMatrixAt(i,matrix)
        p.setFromMatrixPosition(matrix).sub(prev)
        assert(p.length()>.10&&p.length()<.32)
        assert(p.normalize().dot(backward)<-.999)
        flock.update(d,11)
      }
    }
  }
})
