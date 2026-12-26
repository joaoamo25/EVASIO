// Os carros da garagem moram em carros/<id>.car e carros/<id>-lite.car. Aqui eles viram um arquivo só por carro,
// no formato de src/pacote.js, que o jogo baixa quando alguém escolhe: carros/<id>.bin tem 'cheio' e 'leve'.
// Vale para o servidor de desenvolvimento e para a versão final. Nada disso vai para o repositório.
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {forma,pacote} from './pacotes.mjs'

const FORA=new Set(['escala']) // o cupê antigo já está dentro do pacote principal
export function lista(pasta){
  if(!existsSync(pasta))return []
  return readdirSync(pasta).filter(f=>f.endsWith('.car')&&!f.endsWith('-lite.car')).map(f=>f.slice(0,-4)).filter(id=>!FORA.has(id)).sort()
}
// Gravar leva um segundo por carro, então o resultado fica guardado em temp/carros e só muda se o modelo mudar.
export async function embrulha(pasta,id){
  const cheio=readFileSync(path.join(pasta,id+'.car')),l=path.join(pasta,id+'-lite.car'),itens=[['cheio',cheio]]
  if(cheio.readUInt32LE(0)!==0x31525453)throw Error(id+'.car não é um carro STR1')
  if(existsSync(l))itens.push(['leve',readFileSync(l)])
  const marca=createHash('sha256').update('2');for(const [,b] of itens)marca.update(b)
  const guarda=path.join(pasta,'../temp/carros'),f=path.join(guarda,id+'-'+marca.digest('hex').slice(0,12)+'.bin')
  if(existsSync(f))return readFileSync(f)
  const z=await pacote(itens.map(([nome,b])=>[nome,forma('x.car',b)]))
  mkdirSync(guarda,{recursive:true});writeFileSync(f,z)
  return z
}
export function carros(){
  let pasta='carros'
  return {
    name:'carros-da-garagem',
    configResolved(c){pasta=path.join(c.root,'carros')},
    configureServer(servidor){
      servidor.middlewares.use(async(req,res,next)=>{
        const id=/\/carros\/([a-z0-9_]+)\.bin(?:\?|$)/.exec(req.url||'')?.[1]
        if(!id)return next()
        if(!lista(pasta).includes(id)){res.statusCode=404;res.end();return}
        try{const corpo=await embrulha(pasta,id);res.setHeader('Content-Type','application/octet-stream');res.end(corpo)}catch(e){next(e)}
      })
    },
    async generateBundle(){
      for(const id of lista(pasta)){
        const source=await embrulha(pasta,id)
        this.emitFile({type:'asset',fileName:'carros/'+id+'.bin',source})
        console.log('carro',id.padEnd(12),(source.length/1e6).toFixed(2)+' MB')
      }
    }
  }
}
