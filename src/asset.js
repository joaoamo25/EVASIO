// The portable build injects Blob URLs before the game module runs.
// The regular website resolves the same paths relative to its index.
import {abre,monta} from './pacote.js'

function key(path){return path.replace(/^\.\//,'')}
export function asset(path){
  return globalThis.__evasioFiles?.[key(path)]??path
}

// Internet de celular pisca: cada arquivo tem três chances antes de virar erro. O que não existe (404) nem insiste.
export async function tenta(baixa,pausas=[500,1800]){
  for(let i=0;;i++){
    try{return await baixa()}
    catch(e){if(e.definitivo||i>=pausas.length)throw e}
    await new Promise(vai=>setTimeout(vai,pausas[i]))
  }
}
export function recusa(url,status){
  return Object.assign(Error('Could not load '+url+' ('+status+')'),{definitivo:!(status>=500||status===408||status===429)})
}
async function conteudo(url,request=u=>fetch(u)){
  let dados=await tenta(async()=>{
    const r=await request(asset(url))
    if(!r.ok)throw recusa(url,r.status)
    return r.arrayBuffer()
  })
  // Alguns servidores, e a edição de um arquivo só, já entregam aberto.
  if(new Uint8Array(dados,0,1)[0]===31)
    dados=await new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return abre(dados)
}
const tira=({files,dados},nome)=>{
  const [ini,len,size,receita]=files[nome]
  return monta(dados.subarray(ini,ini+len),size,receita).buffer
}
// Um pacote inteiro, fora do índice (carros da garagem, mapas novos): devolve {nome:()=>ArrayBuffer}.
export async function abrePacote(url){
  const p=await conteudo(url)
  return Object.fromEntries(Object.keys(p.files).map(nome=>[nome,()=>tira(p,nome)]))
}

// Os modelos vêm em pacotes (tools/pacotes.mjs): cada um é baixado uma vez, quando alguém pede o
// primeiro arquivo dele, e solto da memória quando o último sai. Quem pede recebe o arquivo original.
// índice: {pacotes:[[url,[nomes]],...]}, gravado no index.html.
export function packedModels(index,request){
  const onde=new Map(),voando=new Map()
  index.pacotes.forEach(([,nomes],i)=>{for(const n of nomes)onde.set(n,i)})
  const baixa=async i=>({...await conteudo(index.pacotes[i][0],request),falta:new Set(index.pacotes[i][1])})
  const pega=async path=>{
    const nome=key(path),i=onde.get(nome)
    if(i===undefined)return request(asset(path))
    if(!voando.has(i))voando.set(i,baixa(i))
    const este=voando.get(i)
    try{
      const p=await este
      if(!p.files[nome])throw Error('Missing '+nome+' in its bundle')
      const out=tira(p,nome)
      p.falta.delete(nome)
      const solta=()=>{if(voando.get(i)===este)voando.delete(i)}
      clearTimeout(p.relogio)
      if(!p.falta.size)solta()
      else (p.relogio=setTimeout(solta,20000)).unref?.() // ninguém pediu o resto: solta a memória
      return new Response(out)
    }catch(e){if(voando.get(i)===este)voando.delete(i);throw e}
  }
  // Já vai buscando o pacote desse arquivo, sem esperar.
  pega.adianta=path=>{const i=onde.get(key(path));if(i!==undefined&&!voando.has(i))voando.set(i,baixa(i).catch(()=>{voando.delete(i);throw Error('Could not load '+path)}))}
  pega.tem=path=>onde.has(key(path))
  return pega
}

let pooled
function pool(){
  if(pooled===undefined){
    const content=globalThis.document?.getElementById?.('evasio-packs')?.textContent
    pooled=content?packedModels(JSON.parse(content),url=>fetch(asset(url))):null
  }
  return pooled
}
export function binary(path){
  const p=pool()
  return p?p(path):fetch(asset(path))
}
// Falso quando o trecho do mapa atual não usa esse modelo e o pacote ficou sem ele.
export const temModelo=path=>pool()?pool().tem(path):!path.endsWith('-p.bin')
