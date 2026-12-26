// Chão do mapa por função de altura. Pedaços quadrados que ficam mais finos perto do carro e se refazem sozinhos.
// O chão se ajeita à estrada: plano na beira, sobe ou desce até a sua função numa rampa.
import * as T from 'three'
import {common,skyFunctions} from '../../light.js'
import {defineChao,pave,roadPoint,smooth} from '../../route.js'
import {preserveTags} from '../../weather.js'
import {CAMADA,luzGLSL} from './base.js'
import {Perto} from './perto.js'

const vertice=/*glsl*/`
attribute vec4 mapa;
varying vec3 P,N;
varying vec4 M;
void main(){P=position;N=normal;M=mapa;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`
const topo=/*glsl*/`
varying vec3 P,N;
varying vec4 M;            // x = metros além da borda da pista (até 250), y e z = mascara() da ficha, w = altura acima da pista
uniform sampler2D chip,weather;
uniform float damp,nivel;
uniform vec3 corA,corB,corC,rochaA,rochaB,praia;
`
// Troque com a opção glsl. Devolve a cor do chão (sem luz) num ponto. perto vai de 0 (longe) a 1 (colado).
const corPadrao=/*glsl*/`
vec3 corChao(vec3 p,vec3 n,vec4 m,float perto){
  vec4 g=texture2D(fields,p.xz*.0061),f=texture2D(fields,p.xz*.043),t=texture2D(fields,p.xz*.31);
  vec3 c=mix(corA,corB,smoothstep(.34,.68,g.r*.6+f.g*.4));
  c=mix(c,corC,smoothstep(.55,.80,g.b*.62+f.r*.3+.1*t.a));
  c*=.70+.36*f.b+.30*t.g;
  // Encosta íngreme vira rocha, com estratos na horizontal.
  float ing=smoothstep(.24,.50,1.-n.y+.16*(f.a-.5));
  vec2 v=vec2(p.x*.031+p.z*.027,p.y*.11);
  vec4 e=texture2D(fields,v),h=texture2D(chip,v*3.1);
  vec3 r=mix(rochaA,rochaB,smoothstep(.3,.72,e.r*.55+e.b*.35+.12*sin(p.y*1.3+e.g*7.)))*(.72+.5*h.b);
  c=mix(c,r,ing);
  return c;
}
`
const chao=/*glsl*/`
void main(){
  if(P.y<nivel-9.)discard;
  // No reflexo a câmera olha de baixo do asfalto: chão abaixo do nível da pista taparia tudo.
  if(passId>.5&&passId<1.5&&(M.x<1.5||M.w<-.05))discard;
  vec3 n=normalize(N);
  float dist=length(cameraPosition-P),perto=1.-smoothstep(12.,60.,dist);
  vec3 c=corChao(P,n,M,perto);
  vec4 brita=texture2D(chip,P.xz*.57+P.y*.2);
  c*=1.+(brita.b-.47)*.85*perto;
  if(nivel> -900.){
    float molhado=1.-smoothstep(nivel+.05,nivel+1.3+brita.r*.4,P.y);
    c=mix(c,praia,smoothstep(3.2,1.1,P.y-nivel));
    c*=1.-.38*molhado;
  }
  c*=1.-.24*damp;
  n=normalize(n+vec3(brita.r-.5,0.,brita.g-.5)*(.5*perto));
  gl_FragColor=vec4(aerial(iluminado(c,n,P,1.),P),1.);
}`
// Água rasa por cima do fundo: turquesa que fecha com a profundidade, onda quebrando e espuma na beira.
// No fundo ela some e quem aparece é o mar do céu (light.js), com a mesma cor.
const agua=/*glsl*/`
varying vec3 P;
varying float F;
uniform vec3 raso;
void main(){
  vec3 dir=normalize(P-cameraPosition);
  vec3 c=lake(dir,cameraPosition);
  float f=max(0.,F),t=clock;
  vec4 a=texture2D(fields,P.xz*.021+vec2(t*.006,-t*.004)),b=texture2D(fields,P.xz*.13-vec2(t*.013,t*.009));
  vec3 luz=bounce*1.05+keyLight*.55+luzDeRua(vec3(0.,1.,0.),P);
  float fres=pow(1.-sat(-dir.y),4.);
  vec3 tr=raso*luz*(.82+.3*a.g);
  c=mix(tr,c,sat(smoothstep(.6,6.5,f)*.75+fres*.55));
  // Três frentes de onda andando pra praia, cada uma com sua franja.
  float onda=f+(a.r-.5)*1.5,frente=0.;
  float fase=fract(onda*.34+t*.085);
  frente=smoothstep(.80,.97,fase)*(1.-smoothstep(.97,1.,fase))*smoothstep(4.6,1.2,f)*smoothstep(.02,.4,f);
  float beira=smoothstep(.62,.0,f+(b.r-.5)*.5+.22*sin(t*.7+a.b*9.));
  float espuma=sat(frente*smoothstep(.30,.62,b.g+.25*a.b)*1.1+beira*smoothstep(.28,.6,b.b+.2*b.r));
  c=mix(c,vec3(.93,.96,.97)*luz*.95,espuma*.88);
  float alfa=max(smoothstep(.0,1.5,f)*.93+.05,espuma*.9)*smoothstep(0.,.06,f+.06);
  gl_FragColor=vec4(aerial(c,P),alfa);
}`

const N=32 // casas por lado de cada pedaço
// opções:
//   altura(x,z,q) -> metros. q = estrada mais perto {d,l,dist,borda,y} ou null. Obrigatória.
//   mascara(x,z,q,y) -> [a,b] de 0 a 1, chega em M.yz pro seu glsl
//   mesa: metros planos ao lado da pista   rampa: metros pra sair do nível da pista até a sua altura
//   raio: até onde existe chão             casa: tamanho do pedaço mais fino, em metros (160 = malha de 5 m)
//   cores: {corA,corB,corC,rochaA,rochaB,praia}   glsl: troca corChao()   mar: true liga água no nível 0
export function criaTerreno(ctx,op){
  const {u,scene}=ctx,perto=op.perto??new Perto(op.alcance)
  const mesa=op.mesa??4.5,rampa=op.rampa??26,casa=op.casa??160,raio=op.raio??1150,niveis=op.niveis??3
  const mar=!!op.mar,cores={corA:[.20,.25,.10],corB:[.31,.33,.14],corC:[.36,.31,.19],rochaA:[.25,.24,.23],rochaB:[.52,.48,.43],praia:[.80,.70,.52],raso:[.16,.56,.58],...op.cores}
  const un={...u,nivel:{value:mar?0:-1000}}
  for(const k in cores)un[k]={value:new T.Vector3(...cores[k])}
  const material=new T.ShaderMaterial({name:'Chão',vertexShader:vertice,fragmentShader:common+topo+luzGLSL+(op.glsl??corPadrao)+chao,uniforms:un,side:T.DoubleSide})
  const deAgua=mar?new T.ShaderMaterial({name:'Água rasa',side:T.DoubleSide,uniforms:un,...preserveTags,
    vertexShader:`attribute float fundo;varying vec3 P;varying float F;void main(){P=position;F=fundo;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`,
    fragmentShader:common+skyFunctions+agua}):null
  const raiz=new T.Group();raiz.name='Terreno';scene.add(raiz)

  // Altura final num ponto do mundo, já encaixada na estrada. Use pra plantar qualquer coisa.
  function altura(x,z,q=perto.acha(x,z)){
    if(q&&q.borda<0)return q.y-.42
    const h=op.altura(x,z,q)
    if(!q||q.borda>=mesa+rampa)return h
    const t=smooth(mesa,mesa+rampa,q.borda),beira=q.y-.10-.32*(1-smooth(.2,1.2,q.borda))
    return beira+(h-beira)*t
  }
  defineChao((d,l)=>{
    const e=pave(d)
    const p=roadPoint(d,l)
    if(Math.abs(l)<=e+mesa)return p.y-.05
    return altura(p.x,p.z,{d,l,dist:Math.abs(l),borda:Math.abs(l)-e,y:p.y})
  })

  // Índices com saia: a borda do pedaço desce um pouco e tampa a fresta com o vizinho mais grosso.
  const lado=N+1,idx=[]
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*lado+i;idx.push(a,a+lado,a+1,a+1,a+lado,a+lado+1)}
  const aro=[]
  for(let i=0;i<N;i++)aro.push(i)
  for(let j=0;j<N;j++)aro.push(j*lado+N)
  for(let i=N;i>0;i--)aro.push(N*lado+i)
  for(let j=N;j>0;j--)aro.push(j*lado)
  const base=lado*lado
  for(let k=0;k<aro.length;k++){const a=aro[k],b=aro[(k+1)%aro.length],c=base+k,d=base+(k+1)%aro.length;idx.push(a,b,c,b,d,c)}
  const indice=new T.BufferAttribute(new Uint16Array(idx),1)
  const alt=new Float32Array((lado+2)*(lado+2))

  function pedaco(x0,z0,tam){
    const passo=tam/N,total=base+aro.length
    const pos=new Float32Array(total*3),nor=new Float32Array(total*3),map=new Float32Array(total*4),fundo=mar?new Float32Array(base):null
    let k=0,baixo=Infinity
    const w=lado+2,info=[]
    for(let j=-1;j<=lado;j++)for(let i=-1;i<=lado;i++,k++){
      const x=x0+i*passo,z=z0+j*passo,q=perto.acha(x,z),y=altura(x,z,q)
      alt[k]=y;if(y<baixo)baixo=y
      if(i>=0&&j>=0&&i<lado&&j<lado){
        const m=op.mascara?.(x,z,q,y)
        info.push(q?Math.min(250,q.borda):250,m?.[0]??0,m?.[1]??0,q?y-q.y:0)
      }
    }
    k=0
    const v=new T.Vector3()
    for(let j=0;j<lado;j++)for(let i=0;i<lado;i++,k++){
      const c=(j+1)*w+i+1
      pos[k*3]=x0+i*passo;pos[k*3+1]=alt[c];pos[k*3+2]=z0+j*passo
      v.set(alt[c-1]-alt[c+1],2*passo,alt[c-w]-alt[c+w]).normalize().toArray(nor,k*3)
      for(let q=0;q<4;q++)map[k*4+q]=info[k*4+q]
      if(fundo)fundo[k]=-alt[c]
    }
    for(const a of aro){
      for(let q=0;q<3;q++){pos[k*3+q]=pos[a*3+q];nor[k*3+q]=nor[a*3+q]}
      pos[k*3+1]-=passo*.55
      for(let q=0;q<4;q++)map[k*4+q]=map[a*4+q]
      k++
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3))
    g.setAttribute('mapa',new T.BufferAttribute(map,4));g.setIndex(indice);g.computeBoundingSphere()
    const grupo=new T.Group(),m=new T.Mesh(g,material)
    m.layers.set(op.camada??CAMADA.SOLIDO);m.renderOrder=8
    grupo.add(m)
    if(mar&&baixo<.05){
      // Só as casas entre a areia molhada e 9 m de fundo viram água; mais fundo que isso o céu desenha.
      const f=[]
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){
        const a=j*lado+i,cs=[a,a+1,a+lado,a+lado+1],mx=Math.max(...cs.map(c=>fundo[c])),mn=Math.min(...cs.map(c=>fundo[c]))
        if(mx>-.05&&mn<9)f.push(a,a+lado,a+1,a+1,a+lado,a+lado+1)
      }
      if(f.length){
        const h=new T.BufferGeometry(),pa=pos.slice(0,base*3)
        for(let i=0;i<base;i++)pa[i*3+1]=.03
        h.setAttribute('position',new T.BufferAttribute(pa,3));h.setAttribute('fundo',new T.BufferAttribute(fundo,1))
        h.setIndex(f);h.computeBoundingSphere()
        const b=new T.Mesh(h,deAgua);b.layers.set(CAMADA.LONGE);b.renderOrder=60
        grupo.add(b)
      }
    }
    grupo.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false})
    return grupo
  }

  const vivos=new Map(),fila=[]
  let px=Infinity,pz=Infinity
  const maior=casa*2**(niveis-1)
  function planeja(x,z){
    const quer=new Map()
    const divide=(x0,z0,tam)=>{
      const dx=Math.max(0,x0-x,x-x0-tam),dz=Math.max(0,z0-z,z-z0-tam),dist=Math.hypot(dx,dz)
      if(dist>raio)return
      if(tam>casa&&dist<tam*.62){
        const h=tam/2
        divide(x0,z0,h);divide(x0+h,z0,h);divide(x0,z0+h,h);divide(x0+h,z0+h,h)
      }else quer.set(x0+','+z0+','+tam,[x0,z0,tam,dist])
    }
    const c=Math.ceil(raio/maior)+1,i0=Math.floor(x/maior),j0=Math.floor(z/maior)
    for(let i=-c;i<=c;i++)for(let j=-c;j<=c;j++)divide((i0+i)*maior,(j0+j)*maior,maior)
    fila.length=0
    for(const [k,v] of quer)if(!vivos.has(k))fila.push([k,...v])
    fila.sort((a,b)=>a[4]-b[4])
    return quer
  }
  let quer=new Map()
  const joga=k=>{const g=vivos.get(k);g.removeFromParent();for(const m of g.children)m.geometry.dispose();vivos.delete(k)}
  return {
    raiz,material,materiais:deAgua?[material,deAgua]:[material],altura,perto,
    // Ponto no chão do mundo a partir de metro da estrada e distância lateral.
    noChao(d,l,alvo=new T.Vector3()){roadPoint(d,l,0,alvo);alvo.y=altura(alvo.x,alvo.z);return alvo},
    update({camera,forca}){
      const {x,z}=camera.position
      const andou=Math.hypot(x-px,z-pz)
      if(andou>casa*.18||forca){px=x;pz=z;quer=planeja(x,z)}
      const tudo=forca||!vivos.size||andou>casa*2
      let n=tudo?Infinity:1
      while(fila.length&&n-->0){
        const [k,x0,z0,tam]=fila.shift()
        if(vivos.has(k))continue
        const g=pedaco(x0,z0,tam);vivos.set(k,g);raiz.add(g)
      }
      // O antigo só sai quando o substituto já está no lugar: nunca abre buraco.
      if(!fila.length)for(const k of [...vivos.keys()])if(!quer.has(k))joga(k)
    },
    solta(){for(const k of [...vivos.keys()])joga(k);raiz.removeFromParent();material.dispose();deAgua?.dispose();defineChao(null)}
  }
}
