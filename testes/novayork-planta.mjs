// Confere a planta de Nova York sem tela: nada dentro da pista, contagem por pedaço. node testes/novayork-planta.mjs
import {escolheMapa} from '../src/mapas/index.js'
import {pave,LENGTH} from '../src/route.js'
await escolheMapa('novayork')
const {fazPlanta}=await import('../src/mapas/novayork/planta.js')
const {extras}=await import('../src/mapas/novayork/extras.js').catch(()=>({}))
const t0=Date.now(),p=fazPlanta();extras?.(p)
let pior={},soma={},n=0;const max={}
for(const [i,b] of p.baldes){n++;for(const k in b){soma[k]=(soma[k]||0)+b[k].length;if(b[k].length>(max[k]?.[0]??0))max[k]=[b[k].length,i]}
  for(const q of b.predios){if(q.y>14)continue;const c=Math.cos(q.giro),s=Math.sin(q.giro);for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1]]){const x=q.x+u*q.larg/2*c+w*q.prof/2*s,z=q.z-u*q.larg/2*s+w*q.prof/2*c,e=p.perto.acha(x,z);if(e&&e.borda<2)(pior.predio??=[]).push([Math.round(e.d),+e.borda.toFixed(1)])}}
  for(const q of b.coisas){const e=p.perto.acha(q.x,q.z);if(e&&e.borda<.45&&q.y<14)(pior[q.nome]??=[]).push([Math.round(e.d),+e.borda.toFixed(2)])}}
console.log('ms',Date.now()-t0,'baldes',n,'total',soma,'maior',max)
console.log('perto demais da pista:',Object.fromEntries(Object.entries(pior).map(([k,v])=>[k,v.length+' '+JSON.stringify(v.slice(0,6))])))
const tipos={};for(const b of p.baldes.values())for(const q of b.coisas)tipos[q.nome]=(tipos[q.nome]||0)+1
console.log(tipos)
