// mede a fuga com cada carro da garagem: MAPA=campo node testes/carros.mjs 4 .9   (partidas por carro, habilidade)
// Um processo por núcleo: com 4 partidas termina em menos de um minuto.
import {execFile} from 'node:child_process'
import {cpus} from 'node:os'
import {fileURLToPath} from 'node:url'
import {CARROS} from '../src/garagem.js'
import {fichas} from '../src/fichas.js'
const N=+process.argv[2]||4,k=process.argv[3]||'.9',bot=fileURLToPath(new URL('bot.mjs',import.meta.url))
const fila=[...CARROS],saida=new Map()
const mede=c=>new Promise((ok,erro)=>execFile(process.execPath,[bot,String(N),k,c.id],{env:process.env},(e,o)=>e?erro(e):ok(o.trim())))
await Promise.all(Array.from({length:Math.min(4,cpus().length)},async()=>{for(let c;c=fila.shift();)saida.set(c.id,await mede(c))}))
for(const c of CARROS)console.log(Object.values(c.barras).join('/').padEnd(8)+('dano x'+fichas[c.id].dano).padEnd(12),saida.get(c.id))
