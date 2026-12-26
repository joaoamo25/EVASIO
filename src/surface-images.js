import * as T from 'three'
import {asset,recusa,tenta} from './asset.js'

// Cada textura tem duas versões: a metade (public/surface/p, feita por tools/metades.py) e a inteira.
// O jogo abre com as metades e vai trocando pelas inteiras quando já dá pra jogar, conforme o aparelho:
//   0 fica tudo na metade (nível Leve)   1 celular: inteira só no que passa perto da câmera   2 tudo inteiro
// Panoramas e atlas de arquitetura, sempre vistos de longe numa tela pequena:
const compact=new Set(['luce.webp','tramonto.webp','aretes.webp','treeline.webp',
  'villages.webp','stella.webp','bridges.webp','forte.webp','tunnels.webp'])

export function handheld(coarse,width,height){
  return !!coarse&&Math.min(width,height)>0&&Math.min(width,height)<=960
}
export const nitidez=(touch,index)=>index===1?0:touch&&index===0?1:2
export const inteira=(file,nivel)=>nivel===2||nivel===1&&!compact.has(file)
export function mipSize(w,h,maxSide,shift=0){
  while(Math.max(w,h)/2**shift>maxSide&&shift<12)shift++
  return [Math.max(1,w>>shift),Math.max(1,h>>shift)]
}

const normal=new T.TextureLoader()
const path=(file,meia)=>asset('./surface/'+(meia?'p/':'')+file)
export function materialImage(file,bank){
  return bank?bank.load(file):normal.loadAsync(path(file))
}
// O jogo de um arquivo só não leva as metades: quando precisa de uma, encolhe a inteira na hora.
const semMetades=()=>!!globalThis.__evasioFiles&&!Object.keys(globalThis.__evasioFiles).some(k=>k.startsWith('surface/p/'))
const espera=ms=>new Promise(resolve=>setTimeout(resolve,ms))

// ImageBitmap decodifica fora da linha do jogo e sobe sem engasgo, mas navegador antigo ignora as opções
// em silêncio. Um PNG de 1x2 (vermelho em cima, azul embaixo) tira a dúvida uma vez.
const opcoes={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}
const prova='iVBORw0KGgoAAAANSUhEUgAAAAEAAAACCAIAAAAW4yFwAAAADUlEQVR4nGP4zwAC/wEIAAH/2ZC7NQAAAABJRU5ErkJggg=='
let bitmaps
export function usaBitmap(){
  return bitmaps??=(async()=>{
    if(typeof createImageBitmap!=='function'||typeof document==='undefined')return false
    try{
      const bytes=Uint8Array.from(atob(prova),c=>c.charCodeAt(0)),b=await createImageBitmap(new Blob([bytes],{type:'image/png'}),opcoes)
      const c=document.createElement('canvas');c.width=1;c.height=2
      const x=c.getContext('2d');x.drawImage(b,0,0);b.close()
      const p=x.getImageData(0,0,1,1).data
      return p[2]>200&&p[0]<50
    }catch{return false}
  })()
}

// Do not use a 2D canvas as a conversion step. Several atlases store
// roughness or occlusion in alpha, independent of the RGB data.
export class SurfaceImages {
  constructor(touch,index,maxSide,redraw,source=new T.ImageLoader()){
    this.touch=touch
    this.nivel=nitidez(touch,index)
    this.maxSide=maxSide||8192
    this.redraw=redraw
    this.source=source
    this.items=[]
  }
  async pega(file,meia){
    const encolhe=meia&&semMetades(),url=path(file,meia&&!encolhe)
    if(await usaBitmap()){
      const blob=await tenta(async()=>{
        const r=await fetch(url)
        if(!r.ok||/html/.test(r.headers.get('content-type')))throw recusa(url,r.ok?404:r.status)
        return r.blob()
      })
      let image=await createImageBitmap(blob,opcoes)
      const {width:w,height:h}=image,[x,y]=mipSize(w,h,this.maxSide,encolhe?1:0)
      if(x!==w||y!==h){
        image.close()
        image=await createImageBitmap(blob,{...opcoes,resizeWidth:x,resizeHeight:y,resizeQuality:'medium'})
      }
      return {image,flipY:false}
    }
    return {image:await this.source.loadAsync(url),flipY:true}
  }
  // Depois que a placa de vídeo recebeu, a cópia na memória comum é só peso.
  // Se o navegador perder o contexto, restaura() busca de novo (vem do cache).
  veste(texture,{image,flipY}){
    texture.image=image
    texture.flipY=flipY
    texture.onUpdate=image.close?()=>{texture.onUpdate=null;image.close();texture.image={width:image.width,height:image.height,complete:false}}:null
    texture.needsUpdate=true
  }
  async load(file){
    const entry={file,texture:new T.Texture(),meia:!(semMetades()&&inteira(file,this.nivel))}
    let data
    try{data=await this.pega(file,entry.meia)}
    catch{entry.meia=false;data=await this.pega(file,false)} // sem metade: vai a inteira mesmo
    this.veste(entry.texture,data)
    this.items.push(entry)
    if(this.aberto)this.agenda()
    return entry.texture
  }
  // Outras texturas que também têm versão inteira (terra da mata e ondas): {texture,pega()}.
  static extras=[]
  quer(entry){return entry.pega?entry.meia&&this.nivel>0:entry.meia===inteira(entry.file,this.nivel)}
  select(index){
    const nivel=nitidez(this.touch,index)
    if(nivel===this.nivel)return
    this.nivel=nivel
    if(this.aberto)this.agenda()
  }
  // Scrubbing through presets must not enqueue full texture sets.
  agenda(){clearTimeout(this.timer);this.timer=setTimeout(()=>this.refresh(),550)}
  // O jogo já abriu: começa a trocar as metades pelas inteiras. folga() diz quanto esperar entre uma e outra.
  completa(folga){this.aberto=true;this.folga=folga??this.folga;return this.refresh()}
  refresh(){return this.pending??=this.troca().finally(()=>{this.pending=null})}
  async troca(){
    const falhou=new Set()
    for(;;){
      const entry=[...SurfaceImages.extras,...this.items].find(e=>!falhou.has(e)&&this.quer(e))
      if(!entry)return
      const meia=!entry.meia,t=entry.texture
      let data
      try{data=entry.pega?await entry.pega():await this.pega(entry.file,meia)}
      catch{falhou.add(entry);continue} // Keep the resident version if connectivity drops.
      if(!entry.pega&&!this.items.includes(entry)){data.image.close?.();continue} // o mapa dela já saiu
      await espera(this.folga?.()??16)
      t.dispose()
      if(entry.pega){t.image=data;t.needsUpdate=true;SurfaceImages.extras.splice(SurfaceImages.extras.indexOf(entry),1)}
      else this.veste(t,data)
      entry.meia=meia
      this.redraw?.()
    }
  }
  async restaura(){
    await Promise.all(this.items.map(async e=>{try{this.veste(e.texture,await this.pega(e.file,e.meia))}catch{}}))
    this.redraw?.()
  }
}
