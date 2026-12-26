// Luz de rua. Um retrato de cima (128 x 128 pontos, 256 m) guarda quanta luz chega ao chão em volta do carro;
// todo material do jogo lê esse retrato em ambientLight(). Cabe quantas lâmpadas quiser pelo preço de uma leitura.
import * as T from 'three'
import {CHUNK,heading,pave,random,roadPoint} from '../../route.js'
import {preserveTags,quad} from '../../weather.js'
import {ACAB,CAMADA,Malha,materialPadrao} from './base.js'

const L=128,METRO=2
// fontes(i) -> [{x,y,z,raio,cor:[r,g,b],forca}] das lâmpadas do pedaço i (80 m). y é a altura da lâmpada no mundo.
// forca: número ou função de d. Sem ela, acende junto com o farol do clima.
export function criaLuzes(ctx,{fontes,forca}){
  const u=ctx.u,dado=new Uint8Array(L*L*4),soma=new Float32Array(L*L*5)
  const tex=new T.DataTexture(dado,L,L)
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  u.luzes.value=tex
  const guarda=new Map()
  let cx=Infinity,cz=Infinity
  return {
    refaz(){guarda.clear();cx=Infinity},
    update({d,s}){
      roadPoint(d,s.l,0,centro)
      u.luzesArea.value.w=typeof forca==='function'?forca(d):forca??Math.max(u.noite.value,u.farol.value)
      u.posteCor.value.w=0 // a poça de luz do clima.js sai: quem ilumina o chão aqui é o retrato
      if(Math.abs(centro.x-cx)<14&&Math.abs(centro.z-cz)<14)return
      cx=Math.round(centro.x/METRO)*METRO;cz=Math.round(centro.z/METRO)*METRO
      const x0=cx-L,z0=cz-L,c=Math.floor(d/CHUNK),lista=[]
      for(const k of guarda.keys())if(Math.abs(k-c)>4)guarda.delete(k)
      for(let i=c-2;i<=c+2;i++){if(!guarda.has(i))guarda.set(i,fontes(i));lista.push(...guarda.get(i))}
      soma.fill(0)
      let base=Infinity
      for(const f of lista)base=Math.min(base,f.y)
      if(base===Infinity)base=0
      for(const f of lista){
        const px=(f.x-x0)/METRO-.5,pz=(f.z-z0)/METRO-.5,r=f.raio/METRO
        for(let j=Math.max(0,Math.ceil(pz-r));j<=Math.min(L-1,pz+r);j++)for(let i=Math.max(0,Math.ceil(px-r));i<=Math.min(L-1,px+r);i++){
          const q=1-((i-px)**2+(j-pz)**2)/(r*r)
          if(q<=0)continue
          const e=q*q*(f.forca??1),k=(j*L+i)*5
          soma[k]+=f.cor[0]*e;soma[k+1]+=f.cor[1]*e;soma[k+2]+=f.cor[2]*e;soma[k+3]+=(f.y-base)*e;soma[k+4]+=e
        }
      }
      for(let k=0;k<L*L;k++){
        const a=k*5,b=k*4,e=soma[a+4]
        for(let q=0;q<3;q++)dado[b+q]=Math.min(255,Math.sqrt(soma[a+q]/3)*255)
        dado[b+3]=e?Math.min(255,soma[a+3]/e/64*255):0
      }
      tex.needsUpdate=true
      u.luzesArea.value.x=x0;u.luzesArea.value.y=z0;u.luzesArea.value.z=1/(L*METRO)
      u.luzesBase.value=base
    },
    solta(){tex.dispose()}
  }
}
const centro=new T.Vector3()

// Postes de um ou dois lados, com lâmpada acesa, halo e a luz no chão.
//   cada: metros entre postes   lado: 'direita' | 'esquerda' | 'ambos' | 'alternado'   recuo: metros além do piso
//   altura, braco, cor (da luz), forca, raio, corPoste, onde(d) -> false pula   modelo: Malha sua (braço aponta pra -x... ver direcao)
export function criaPostes(ctx,op={}){
  const {cada=38,lado='alternado',recuo=.9,altura=8,braco=2.3,cor=[1,.72,.40],forca=1,raio=17,corPoste=[.17,.18,.19],aceso=1,onde}=op
  const m=new Malha(),v=(x,y,z)=>new T.Vector3(x,y,z)
  // O modelo olha pro eixo da pista em -x.
  m.tubo(v(0,0,0),v(0,.7,0),.14,.12,corPoste,{t:ACAB.METAL}).tubo(v(0,.7,0),v(0,altura-.5,0),.085,.055,corPoste,{t:ACAB.METAL})
  m.tubo(v(0,altura-.5,0),v(-.5,altura-.05,0),.05,.045,corPoste,{t:ACAB.METAL}).tubo(v(-.5,altura-.05,0),v(-braco,altura+.1,0),.045,.04,corPoste,{t:ACAB.METAL})
  m.caixa(-braco-.25,altura+.02,0,.8,.12,.26,corPoste,{t:ACAB.METAL,fundo:true})
  m.caixa(-braco-.28,altura-.02,0,.62,.05,.2,cor.map(c=>Math.min(1,c*.4+.6)),{t:ACAB.LUZ,luz:1.5*aceso,fundo:true})
  const geo=(op.modelo??m).geometria(),mat=materialPadrao(ctx.u),max=90
  geo.setAttribute('tinta',new T.InstancedBufferAttribute(new Float32Array(max*4).fill(1),4))
  const mesh=new T.InstancedMesh(geo,mat,max);mesh.frustumCulled=false;mesh.count=0;mesh.name='Postes'
  // Halo: cartão que olha pra câmera e some de perto. Preserva a marca que o borrão de movimento usa.
  const hg=quad(),lugar=new T.InstancedBufferAttribute(new Float32Array(max*3),3);hg.setAttribute('lugar',lugar)
  const halo=new T.Mesh(hg,new T.ShaderMaterial({...preserveTags,blendDst:T.OneFactor,uniforms:{...ctx.u,corHalo:{value:new T.Vector3(...cor)},forca:{value:.34*aceso}},
    vertexShader:`attribute vec3 lugar;varying vec2 q;varying float f;uniform float rainCloud;void main(){q=position.xy;vec4 p=viewMatrix*vec4(lugar,1.);float r=length(p.xyz);f=(1.-smoothstep(150.,330.,r))*smoothstep(2.,9.,r);p.xy+=position.xy*(1.5+r*.012+1.6*rainCloud);p.xyz*=.985;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 q;varying float f;uniform vec3 corHalo;uniform float forca;void main(){float r=dot(q,q);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(corHalo,forca*f*(a*a*a*.55+pow(a,18.)));}`}))
  halo.frustumCulled=false;halo.renderOrder=190;halo.layers.set(CAMADA.SEM_SOMBRA)
  const raiz=new T.Group();raiz.name='Postes de luz';raiz.add(mesh,halo);ctx.scene.add(raiz)
  const lados=k=>lado==='ambos'?[-1,1]:lado==='direita'?[1]:lado==='esquerda'?[-1]:[k%2?1:-1]
  const p=new T.Vector3(),q=new T.Quaternion(),um=new T.Vector3(1,1,1),e=new T.Euler(),mx=new T.Matrix4()
  const lampada=(d,s,alvo)=>roadPoint(d,s*(pave(d)+recuo-braco-.28),altura,alvo)
  let ultimo
  return {
    raiz,materiais:[mat,halo.material],
    // Lâmpadas do pedaço i, prontas pra criaLuzes.
    fontes(i){
      const r=[]
      if(aceso)for(let k=Math.ceil(i*CHUNK/cada);k*cada<(i+1)*CHUNK;k++){
        const d=k*cada
        if(d<-40||onde&&!onde(d))continue
        for(const s of lados(k)){lampada(d,s,p);r.push({x:p.x,y:p.y,z:p.z,raio,cor,forca})}
      }
      return r
    },
    update({d,forca:tudo}){
      // O risco de poste no asfalto molhado (clima.js) usa as lâmpadas daqui. Só sabe fazer os dois lados iguais.
      const w=ctx.u.postes.value,ligado=lado==='ambos'&&aceso&&!(onde&&!onde(d))
      w.set(cada,pave(d)+recuo-braco-.28,altura,ligado?(w.w||.9*forca)*Math.max(ctx.u.noite.value,ctx.u.farol.value):0)
      ctx.u.posteCor.value.set(...cor,0)
      const k0=Math.ceil((d-120)/cada),k1=Math.floor((d+700)/cada)
      if(k0===ultimo&&!tudo)return
      ultimo=k0
      let n=0
      for(let k=k0;k<=k1;k++){
        const x=k*cada
        if(onde&&!onde(x))continue
        for(const s of lados(k)){
          if(n>=max)break
          roadPoint(x,s*(pave(x)+recuo),-.05,p)
          e.set(0,-heading(x)+(s<0?Math.PI:0),0);q.setFromEuler(e)
          mesh.setMatrixAt(n,mx.compose(p,q,um))
          lampada(x,s,p);lugar.setXYZ(n,p.x,p.y-.05,p.z);n++
        }
      }
      mesh.count=n;hg.instanceCount=aceso?n:0
      mesh.instanceMatrix.needsUpdate=lugar.needsUpdate=true
    },
    solta(){raiz.removeFromParent();geo.dispose();mat.dispose();hg.dispose();halo.material.dispose();mesh.dispose()}
  }
}
