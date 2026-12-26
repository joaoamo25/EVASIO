// Desenha a planta vista de cima em testes/saida/planta.svg
import {writeFileSync,mkdirSync} from 'node:fs'
import {escolheMapa} from '../src/mapas/index.js'
import {roadPoint,pave} from '../src/route.js'
await escolheMapa('novayork')
const {fazPlanta}=await import('../src/mapas/novayork/planta.js')
const {extras}=await import('../src/mapas/novayork/extras.js').catch(()=>({}))
const p=fazPlanta();extras?.(p)
const o=[],pol=(pts,c)=>o.push(`<path d="M${pts.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="${c}"/>`)
for(const b of p.baldes.values())for(const c of b.chao)pol(c.p,c.tipo?'#8a8a86':'#33363c')
for(const b of p.baldes.values())for(const q of b.predios){const c=Math.cos(q.giro),s=Math.sin(q.giro),f=(u,w)=>[q.x+u*q.larg/2*c+w*q.prof/2*s,q.z-u*q.larg/2*s+w*q.prof/2*c];pol([f(-1,-1),f(1,-1),f(1,1),f(-1,1)],['#a4503c','#c9bfae','#6f97b3','#a5835f'][q.fachada]+'99')}
let a=[],e=[];for(let d=-190;d<4700;d+=4){for(const [l,s] of [[a,-1],[e,1]]){const q=roadPoint(d,s*pave(d));l.push([q.x,q.z])}}
pol([...a,...e.reverse()],'#111')
const cor={arvore:'#3c3',semaforo:'#0f8',bloco:'#fa0',metro:'#0af',seta:'#f0f',carro0:'#ff6',carro1:'#ff6',carro2:'#ff6'}
for(const b of p.baldes.values())for(const q of b.coisas)if(cor[q.nome])o.push(`<circle cx="${q.x.toFixed(1)}" cy="${q.z.toFixed(1)}" r="1.4" fill="${cor[q.nome]}"/>`)
mkdirSync('testes/saida',{recursive:true})
const [x,y,w,h]=(process.argv[2]||'-250 -2700 2300 2950').split(' ')
writeFileSync('testes/saida/planta.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.min(1600,1500*w/h)}" height="${Math.min(1500,1600*h/w)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e8e8e2"/>${o.join('')}</svg>`)
