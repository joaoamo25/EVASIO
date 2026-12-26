// Espalha objetos aos milhares com poucas chamadas de desenho: cada tipo tem até três versões, da detalhada à simples.
import * as T from 'three'
import {CHUNK,random,roadPoint,heading} from '../../route.js'
import {CAMADA} from './base.js'

const m=new T.Matrix4(),q=new T.Quaternion(),eixo=new T.Vector3(0,1,0),pos=new T.Vector3(),esc=new T.Vector3(),e=new T.Euler()
// tipos: {nome:{niveis:[{geo,mat,ate,camada,sombra}],max}}   ate = distância em metros onde esse nível acaba
//   sombra: geometria simples que projeta sombra no lugar da detalhada (camada 10)
// semeia(i,acaso,poe,d0): chamada uma vez por pedaço de 80 m. poe(nome,{d,l | x,z, y, escala, larg, giro, tinta, tomba, afunda})
// chao: o terreno (pra saber a altura). Sem ele, y sai do nível da pista.
export function criaEspalhador(ctx,{tipos,semeia,chao,semente=7919,frente=0,tras=60}){
  const raiz=new T.Group();raiz.name='Espalhados';ctx.scene.add(raiz)
  const nomes=Object.keys(tipos),malhas={},alcance=frente||Math.max(...nomes.flatMap(n=>tipos[n].niveis.map(v=>v.ate)))
  const instancia=(geo,mat,max,camada,nome)=>{
    const g=new T.BufferGeometry()
    for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k])
    g.setIndex(geo.index)
    const tinta=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
    g.setAttribute('tinta',tinta)
    const o=new T.InstancedMesh(g,mat,max)
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.frustumCulled=false;o.layers.set(camada);o.count=0;o.name=nome
    o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false
    raiz.add(o)
    return {o,tinta,n:0,max}
  }
  for(const nome of nomes){
    const t=tipos[nome],max=t.max??600
    malhas[nome]=t.niveis.map((v,i)=>({ate2:v.ate*v.ate,
      cena:instancia(v.geo,v.mat,max,v.camada??(i?CAMADA.SEM_SOMBRA:CAMADA.SOLIDO),nome+' '+i),
      vulto:v.sombra?instancia(v.sombra,v.mat,max,CAMADA.SO_SOMBRA,nome+' sombra '+i):null}))
  }
  const pedacos=new Map()
  function pedaco(i){
    const lista=[],acaso=random(semente+i*7349)
    const poe=(nome,o)=>{
      if(!malhas[nome])throw Error('Espalhador: tipo '+nome+' não existe')
      if(o.d!=null)roadPoint(o.d,o.l??0,0,pos);else pos.set(o.x,0,o.z)
      const y=o.y??(chao?chao.altura(pos.x,pos.z):pos.y)
      const s=o.escala??1,giro=o.giro??acaso()*6.283
      e.set(o.tomba??0,o.d!=null&&o.giro!=null?giro-heading(o.d):giro,0,'YXZ')
      q.setFromEuler(e)
      esc.set(s*(o.larg??1),s,s*(o.larg??1))
      pos.y=y-(o.afunda??.08*s)
      const mat=new Float32Array(16);m.compose(pos,q,esc).toArray(mat)
      const c=o.tinta??[1,1,1]
      lista.push({nome,x:pos.x,z:pos.z,mat,tinta:[c[0],c[1],c[2],acaso()]})
    }
    semeia(i,acaso,poe,i*CHUNK)
    return lista
  }
  let lx=Infinity,lz=Infinity,antes
  return {
    raiz,materiais:[...new Set(nomes.flatMap(n=>tipos[n].niveis.map(v=>v.mat)))],
    // Pedaços antigos continuam valendo: chame depois de mudar o que semeia() leva em conta.
    refaz(){pedacos.clear();lx=Infinity},
    update({camera,d,emVolta,forca,view}){
      const {x,z}=camera.position
      if(!forca&&antes===emVolta&&Math.hypot(x-lx,z-lz)<9)return
      lx=x;lz=z;antes=emVolta
      const c=Math.floor(d/CHUNK),n=Math.ceil(alcance/CHUNK)+1,denso=Math.min(1,view.density/.87)
      for(const k of pedacos.keys())if(k<c-n-1||k>c+n+1)pedacos.delete(k)
      for(const t of nomes)for(const v of malhas[t]){v.cena.n=0;if(v.vulto)v.vulto.n=0}
      const a=heading(d),fx=Math.sin(a),fz=-Math.cos(a)
      for(let i=c-(emVolta?n:Math.ceil(tras/CHUNK)+1);i<=c+n;i++){
        if(!pedacos.has(i))pedacos.set(i,pedaco(i))
        for(const o of pedacos.get(i)){
          const dx=o.x-x,dz=o.z-z,r2=dx*dx+dz*dz
          if(!emVolta&&dx*fx+dz*fz<-tras)continue
          // Aparelho fraco: tira os de longe, sempre os mesmos.
          if(denso<1&&r2>3600&&o.tinta[3]>denso)continue
          for(const v of malhas[o.nome])if(r2<v.ate2){
            for(const alvo of v.vulto&&r2<14400?[v.cena,v.vulto]:[v.cena])if(alvo.n<alvo.max){
              alvo.o.instanceMatrix.array.set(o.mat,alvo.n*16)
              alvo.tinta.array.set(o.tinta,alvo.n*4)
              alvo.n++
            }
            break
          }
        }
      }
      for(const t of nomes)for(const v of malhas[t])for(const alvo of v.vulto?[v.cena,v.vulto]:[v.cena]){
        alvo.o.count=alvo.n;alvo.o.visible=alvo.n>0
        for(const b of [alvo.o.instanceMatrix,alvo.tinta]){
          b.clearUpdateRanges();b.addUpdateRange(0,alvo.n*b.itemSize);b.needsUpdate=true
        }
      }
    },
    solta(){
      raiz.removeFromParent()
      raiz.traverse(o=>{if(o.isInstancedMesh){o.geometry.dispose();o.dispose()}})
      for(const n of nomes)for(const v of tipos[n].niveis){v.geo.dispose();v.sombra?.dispose();v.mat.dispose()}
    }
  }
}
