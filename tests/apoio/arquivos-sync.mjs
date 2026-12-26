import * as fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {abre,monta} from '../../src/pacote.js'
export * from 'node:fs'

const raiz=new URL('../../',import.meta.url),abertos=new Map()
let pacotes
// Arquivo de public/models ou public/surface que hoje só existe dentro de um pacote. null se não for o caso.
export function doPacote(onde){
  const nome=/public\/((?:models|surface)\/.+)$/.exec(onde instanceof URL||/^file:/.test(onde)?fileURLToPath(onde):String(onde))?.[1]
  pacotes??=JSON.parse(/id="evasio-packs">([\s\S]*?)<\/script>/.exec(fs.readFileSync(new URL('index.html',raiz),'utf8'))[1]).pacotes
  const url=nome&&pacotes.find(([,nomes])=>nomes.includes(nome))?.[0]
  if(!url)return null
  if(!abertos.has(url)){
    const b=gunzipSync(fs.readFileSync(new URL('public/'+url,raiz)))
    abertos.set(url,abre(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)))
  }
  const {files,dados}=abertos.get(url),[ini,len,size,receita]=files[nome]
  return Buffer.from(monta(dados.subarray(ini,ini+len),size,receita))
}
export function readFileSync(onde,...resto){
  try{return fs.readFileSync(onde,...resto)}
  catch(e){const dado=e.code==='ENOENT'&&doPacote(onde);if(!dado)throw e;return dado}
}
export default {...fs,readFileSync}
