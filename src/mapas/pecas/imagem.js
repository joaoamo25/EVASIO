// Imagem do mapa, baixada só quando ele abre. Nome sem ./ vem da arte pronta (public/arte, lista em atlas.json).
// Arquivo próprio do mapa: ponha em public/mapas/<id>/ e chame './mapas/<id>/nome.webp'.
import * as T from 'three'
import {asset} from '../../asset.js'
export async function carregaImagem(caminho,{repete=false,nitidez=4}={}){
  const t=await new T.TextureLoader().loadAsync(asset(caminho.startsWith('./')?caminho:'./arte/'+caminho))
  t.wrapS=repete===true||repete==='x'?T.RepeatWrapping:T.ClampToEdgeWrapping
  t.wrapT=repete===true?T.RepeatWrapping:T.ClampToEdgeWrapping
  t.anisotropy=nitidez
  t.name=caminho
  return t
}
export const carregaImagens=async o=>Object.fromEntries(await Promise.all(Object.entries(o).filter(([,v])=>v).map(async([k,v])=>[k,await carregaImagem(v)])))
