// Despeja a estrada da ficha em JSON, pra ilha.py fazer o relevo em volta dela.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const raiz=new URL('../../',import.meta.url).pathname
const {escolheMapa}=await import(pathToFileURL(raiz+'src/mapas/index.js'))
const R=await import(pathToFileURL(raiz+'src/route.js'))
await escolheMapa('praia')
const L=[]
for(let d=-1200;d<=R.LENGTH+1200;d+=8){const p=R.roadPoint(d,0,0);L.push([d,p.x,p.y,p.z,R.heading(d),R.pave(d)].map(x=>+x.toFixed(3)))}
writeFileSync(process.argv[2],JSON.stringify(L))
