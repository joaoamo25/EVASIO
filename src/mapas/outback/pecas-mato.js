// O mato: capim, moita e árvore. As figuras saem do atlas mato.webp (8 x 4 celas, feito em tools/outback/mato.py).
//   linha 0: 4 spinifex, 4 capim alto   linha 1: 3 arbusto de sal, 3 acácia, 2 secos   linha 2: 7 árvores de longe   linha 3: 5 ramos de folha
import * as T from 'three'
import {CHUNK,altitude,bank,clamp,noise as ruido,pave,random,roadPoint} from '../../route.js'
import {ACAB,CAMADA,Malha,criaEspalhador,materialProprio} from '../pecas/monta.js'
import {alturaSolo,mato01,noLeito,naGarganta,sombraVale} from './pecas-chao.js'
import arvores from './arvores.js'

const {abs,sin,cos,min,max}=Math
const noise=(x,z)=>.5+.5*ruido(x,z) // de 0 a 1
const luzMato=/*glsl*/`
uniform sampler2D mato;
// Lê o atlas sem deixar a cela vizinha vazar de longe, e engorda o recorte pra folha fina não sumir.
vec4 cela(vec2 uv){
  vec2 t=uv*vec2(2048.,1024.),dx=dFdx(t),dy=dFdy(t);
  float lod=clamp(.5*log2(max(1.,max(dot(dx,dx),dot(dy,dy))))-.35,0.,4.2);
  vec4 c=textureLod(mato,uv,lod);
  c.a*=1.+lod*.34;
  return c;
}
// Folha: recebe luz dos dois lados e acende quando o sol está atrás.
vec3 luzFolha(vec3 c,vec3 n,vec3 V,vec3 p,float sh){
  float nl=dot(n,sun),contra=pow(sat(dot(-V,sun)),3.);
  return c*(ambientLight(n,p)*1.02+keyLight*sh*(.62*sat(nl*.62+.38)+.06))+c*vec3(1.05,.95,.72)*keyLight*sh*(.42*contra+.12*sat(-nl));
}
`
// ---- figura em pé virada pra câmera
const vertFigura=/*glsl*/`
attribute vec4 onde,como; // onde: lugar e tamanho   como: cela, sorteio, sombra, alcance em metros
varying vec3 P,Lado;
varying vec2 Uv,Q;
varying vec4 Como;
uniform float clock;
void main(){
  vec2 v=cameraPosition.xz-onde.xz;
  float dist=length(v);v/=max(dist,.01);
  float s=onde.w*(1.-smoothstep(como.w*.72,como.w,dist));
  Lado=vec3(v.y,0.,-v.x);
  float e=como.y>.5?1.:-1.;
  Q=vec2(position.x,position.y);
  P=onde.xyz+Lado*(position.x*s)+vec3(0.,(position.y-.065)*s,0.);
  float a=clock*1.9+onde.x*.21+onde.z*.17;
  P.xz+=(sin(a)+.5*sin(a*2.3+1.))*position.y*position.y*s*.035*vec2(.8,.6);
  vec2 k=vec2(mod(como.x,8.),3.-floor(como.x/8.));
  Uv=(k+vec2(.5+position.x*e*.97,.006+position.y*.985))*vec2(.125,.25);
  Como=como;
  gl_Position=s<.02?vec4(3.,3.,3.,1.):projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`
const fragFigura=luzMato+/*glsl*/`
varying vec3 Lado;
varying vec2 Q;
varying vec4 Como;
void main(){
  vec4 t=cela(Uv);
  // Pé redondo: a moita encosta no chão em meia-lua, como se vê de cima, e não numa linha reta.
  if(t.a<.42||Q.y<.035+.42*Q.x*Q.x+.02*sin(Q.x*31.+Como.y*50.))discard;
  vec3 V=normalize(cameraPosition-P);
  float r=fract(Como.y*7.13),q=fract(Como.y*23.7),mancha=texture2D(fields,P.xz*.013).g;
  vec3 n=normalize(Lado*Q.x*1.7+vec3(0.,.30+Q.y*.75,0.)+vec3(V.x,0.,V.z)*.55);
  vec3 c=t.rgb*mix(vec3(.66,.74,.70),vec3(.98,.90,.76),sat(r*.75+(mancha-.4)*1.1))*(.74+.34*q);
  // Pé da moita: escuro e empoeirado da terra do lugar.
  float pe=1.-smoothstep(.03,.24,Q.y-.42*Q.x*Q.x);
  c=mix(c,vec3(.40,.20,.125)*(.35+t.g),pe*.42)*(1.-.28*pe*pe);
  float sh=surfaceLight(P+vec3(0.,.15,0.),n)*(1.-Como.z);
  gl_FragColor=vec4(aerial(luzFolha(c,n,V,P,sh),P),1.);
}`
// ---- sombra comprida no chão, puxada pro lado contrário do sol
const vertMancha=/*glsl*/`
attribute vec4 onde,como;
uniform vec3 sun;
varying vec2 Q;
varying float F;
void main(){
  vec2 v=cameraPosition.xz-onde.xz;
  float dist=length(v),s=onde.w*(1.-smoothstep(como.w*.72,como.w,dist));
  vec2 a=normalize(-sun.xz),b=vec2(-a.y,a.x);
  Q=vec2(position.x*2.,position.y);
  vec3 p=onde.xyz;
  p.xz+=b*(position.x*s*.92)+a*(position.y*s*1.5-s*.42);
  p.y+=.045+.02*s;
  F=(1.-smoothstep(22.,48.,dist))*(1.-.75*como.z);
  gl_Position=F<.01||s<.02?vec4(3.,3.,3.,1.):projectionMatrix*vec4(mat3(viewMatrix)*(p-cameraPosition),1.);
}`
const fragMancha=/*glsl*/`
varying vec2 Q;
varying float F;
void main(){
  float y=Q.y-.28,r=length(vec2(Q.x*(1.+.5*Q.y),y<0.?y*4.2:y*1.28));
  float a=1.-smoothstep(.12,1.,r);
  gl_FragColor=vec4(mix(vec3(1.),vec3(.42,.33,.40),a*F),1.);
}`
function figuras(lista,mat,mancha,raio,centro){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3))
  g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3])
  g.setAttribute('onde',new T.InstancedBufferAttribute(new Float32Array(lista.flatMap(o=>o.onde)),4))
  g.setAttribute('como',new T.InstancedBufferAttribute(new Float32Array(lista.flatMap(o=>o.como)),4))
  g.instanceCount=lista.length;g.boundingSphere=new T.Sphere(centro.clone(),raio)
  const um=(m,ordem)=>{const o=new T.Mesh(g,m);o.layers.set(CAMADA.LONGE);o.userData.own=true;o.renderOrder=ordem;return o}
  return [um(mat,10),...(mancha?[um(mancha,9)]:[])] // chão, sombra, mato: nesta ordem a sombra não cai em cima da folha
}

export function criaCapim(ctx,atlas,fila){
  const {u}=ctx,un={mato:{value:atlas}}
  const mat=materialProprio(u,fragFigura,{vertex:vertFigura,uniforms:un,side:T.DoubleSide,name:'Capim'})
  const mancha=new T.ShaderMaterial({name:'Sombra do capim',vertexShader:vertMancha,fragmentShader:fragMancha,uniforms:{sun:u.sun},
    blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-60,side:T.DoubleSide})
  const p=new T.Vector3(),vivos=new Map(),todos=new Set()
  let perto,denso=1
  const conta=o=>{const g=o.geometry;g.instanceCount=Math.ceil(g.attributes.onde.count*denso)}
  const poe=(R,alvo,d,l,tam,cela,alcance,chance=1)=>{
    const r=R(),o=lugar(d,l);if(!o)return
    const [x,y,z,b,dq,lq]=o
    if(r>mato01(x,z,dq,lq,b)*chance)return
    alvo.push({onde:[x,y,z,tam],como:[cela,R(),sombraVale(dq,lq),alcance]})
  }
  function lugar(d,l){
    const W=pave(d),b=abs(l)-W
    roadPoint(d,l,0,p)
    if(b>11){ // longe da beira pode cair em cima de outro pedaço da estrada: confere
      const q=perto.acha(p.x,p.z)
      if(!q||q.borda<1.5)return null
      return [p.x,alturaSolo(p.x,p.z,q.d,q.l,q.borda,q.y),p.z,q.borda,q.d,q.l]
    }
    return [p.x,alturaSolo(p.x,p.z,d,l,b,altitude(d)+bank(d)*clamp(l,-W-4,W+4)),p.z,b,d,l]
  }
  return {
    usa(terreno){perto=terreno.perto},
    configura(view){denso=min(1,view.density/.87)*(ctx.celular?.72:1);for(const o of todos)conta(o)},
    noTrecho(i,grupo){
      fila.poe(i,grupo,430,()=>this.perto(i))
      fila.poe(i,grupo,1e4,()=>this.fundo(i))
    },
    *perto(i){
      const d0=i*CHUNK,R=random(4421+i*977),A=[]
      let n=0
      for(const lado of [-1,1]){
        // Franja no alto do barranco, colada na estrada.
        for(let k=0;k<760;k++){
          const d=d0+R()*CHUNK,b=.95+R()**1.9*7.5,junto=noise(d*.12,lado*5)
          const alto=R()<.30+.45*junto,t=.55+R()*.55
          poe(R,A,d,lado*(pave(d)+b),alto?t*1.25+.25:t+.25,(alto?4:0)+Math.floor(R()*4),(alto?70:55)+110*R()**2,1.5)
          if(++n%40===0)yield
        }
        for(let k=0;k<620;k++){
          const d=d0+R()*CHUNK,b=7+R()**1.35*62,alto=noise(d*.03+9,b*.03*lado)>.52,t=.7+R()*.75
          poe(R,A,d,lado*(pave(d)+b),alto?t*1.3+.2:t+.25,(R()<.72===alto?4:0)+Math.floor(R()*4),70+130*R()**1.4,1.25)
          if(++n%40===0)yield
        }
        // Arbustos: sal perto, acácia mais atrás.
        for(let k=0;k<96;k++){
          const d=d0+R()*CHUNK,b=2.6+R()**1.5*60,r=R()
          poe(R,A,d,lado*(pave(d)+b),.9+R()*.9,r<.86?8+Math.floor(R()*3):14+Math.floor(R()*2),230,1.3)
        }
        yield
        for(let k=0;k<64;k++){
          const d=d0+R()*CHUNK,b=8+R()**1.2*85
          poe(R,A,d,lado*(pave(d)+b),1.9+R()*1.9,11+Math.floor(R()*3),300,1.2)
        }
        yield
      }
      // Arbustos agarrados no pé do paredão.
      if(naGarganta(d0+40)>.2)for(let k=0;k<34;k++){
        const d=d0+R()*CHUNK,lado=R()<.5?-1:1,o=lugar(d,lado*(pave(d)+2.2+R()*2.6)),r=R()
        if(o)A.push({onde:[o[0],o[1],o[2],.5+R()*.8],como:[r<.5?Math.floor(R()*4):r<.8?8+Math.floor(R()*3):14,R(),sombraVale(d,0),200]})
      }
      yield
      // Embaralha: aparelho fraco desenha só o começo da lista e o ralo sai igual em todo lugar.
      for(let k=A.length-1;k>0;k--){const j=Math.floor(R()*(k+1)),t=A[k];A[k]=A[j];A[j]=t}
      const c=roadPoint(d0+40,0,0,p).clone(),o=figuras(A,mat,mancha,125,c)
      for(const m of o)m.name='capim'
      conta(o[0]);todos.add(o[0]);vivos.set(i,o)
      return o
    },
    // Fundo: moitas grandes até onde a vista alcança.
    *fundo(i){
      const d0=i*CHUNK,R=random(9137+i*611),L=[]
      for(let k=0;k<380;k++){
        const d=d0+R()*CHUNK,b=60+R()**1.15*420,r=R()
        poe(R,L,d,(k&1?1:-1)*(pave(d)+b),r<.55?2.4+R()*2.6:3+R()*3.2,r<.35?8+Math.floor(R()*3):r<.93?11+Math.floor(R()*3):14,1000,1.25)
        if(k%40===39)yield
      }
      const o=figuras(L,mat,null,520,roadPoint(d0+40,0,0,p).clone());o[0].name='moitas'
      return o
    },
    update({camera}){
      // Pedaço de capim longe demais nem é chamado.
      for(const [i,o] of vivos){
        if(!o[0].parent?.parent){vivos.delete(i);todos.delete(o[0]);continue}
        const dist=o[0].geometry.boundingSphere.center.distanceTo(camera.position)
        o[0].visible=dist<340;o[1].visible=dist<115
      }
    },
    semObjeto:[mat,mancha],
    solta(){mat.dispose();mancha.dispose()}
  }
}

// ---------------------------------------------------------------- árvores
const vertLonge=/*glsl*/`
attribute vec4 tinta;
varying vec3 P,Lado;
varying vec2 Uv,Q;
varying vec4 Como;
void main(){
  vec3 o=instanceMatrix[3].xyz;
  vec2 v=normalize(cameraPosition.xz-o.xz);
  float s=length(instanceMatrix[1].xyz);
  Lado=vec3(v.y,0.,-v.x);Q=position.xy;
  float t=position.z; // tamanho da figura
  P=o+(Lado*position.x+vec3(0.,position.y,0.))*s*t;
  Uv=uv;Como=vec4(0.,tinta.a,0.,1.);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`
const fragArvore=luzMato+/*glsl*/`
void main(){
  vec3 n=normalize(N),V=cameraPosition-P;
  float dist=length(V);V/=dist;
  vec3 c;
  float sh=surfaceLight(P,n);
  if(Tipo.x>9.5){
    vec4 t=cela(Uv);
    if(t.a<.40)discard;
    c=t.rgb*Cor*Tinta.rgb;
    c=luzFolha(c,n,V,P,sh);
  }else{
    // Casca de eucalipto: lisa e clara, com placa solta e mancha; no pé fica da cor da terra.
    if(dot(n,V)<0.)n=-n;
    vec4 a=texture2D(fields,vec2(P.x+P.z,P.y*.42)*.31),b=texture2D(fields,vec2((P.x-P.z)*1.7,P.y*.16));
    c=Cor*Tinta.rgb*(.72+.44*a.g)*(1.-.34*smoothstep(.56,.74,b.r));
    c=c*(ambientLight(n,P)+keyLight*(sat(dot(n,sun))*.98+.06)*sh);
  }
  gl_FragColor=vec4(aerial(c,P),1.);
}`
const v3=(x,y,z)=>new T.Vector3(x,y,z)
const casca={gum:[[.42,.27,.19],[.86,.77,.66]],mulga:[[.17,.10,.07],[.26,.18,.13]],morta:[[.30,.20,.14],[.52,.41,.32]]}
function geoArvore(a,acaso,nivel){
  // nivel 0: perto; 1: só o vulto que faz sombra
  const m=new Malha(),{galhos:g,tufos:f}=a,[pe,alto]=casca[a.tipo],gum=a.tipo==='gum'
  for(let i=0;i<g.length;i+=8){
    const A=v3(g[i],g[i+1],g[i+2]),B=v3(g[i+3],g[i+4],g[i+5]),r=g[i+6]
    if(nivel&&r<.035)continue
    const k=min(1,max(0,(A.y+B.y)/2.6)),c=pe.map((q,j)=>q+(alto[j]-q)*k)
    m.tubo(A,B,r,g[i+7],c,{lados:nivel?3:r>.09?8:r>.03?5:3,t:ACAB.MADEIRA,tampa:false})
  }
  let cx=0,cy=0,cz=0,n=f.length/4
  for(let i=0;i<f.length;i+=4){cx+=f[i]/n;cy+=f[i+1]/n;cz+=f[i+2]/n}
  const u=v3(),w=v3(),q=v3()
  for(let i=0;i<f.length;i+=4){
    const x=f[i],y=f[i+1],z=f[i+2],t=f[i+3],vezes=nivel?1:2
    for(let k=0;k<vezes;k++){
      const giro=acaso()*6.283,cai=(acaso()-.5)*(nivel?2.6:1.1),L=t*(nivel?.42:.70+acaso()*.25)
      u.set(cos(giro),0,sin(giro));w.set(-sin(giro)*sin(cai),cos(cai),cos(giro)*sin(cai))
      const ox=x+(acaso()-.5)*.5,oy=y+(acaso()-.5)*.35,oz=z+(acaso()-.5)*.5
      // Normal de bola: a copa inteira acende do lado do sol.
      const nx=(ox-cx)*.9,ny=(oy-cy)*1.1+.5,nz=(oz-cz)*.9
      const cela=gum?24+Math.floor(acaso()*3):27+Math.floor(acaso()*2),cu=cela%8,cv=0
      const fundo=.72+.4*min(1,Math.hypot(nx,ny,nz)/2.6),cor=[fundo*(1.0+acaso()*.18),fundo,fundo*(.92+acaso()*.1)],j=m.pos.length/3,e=acaso()<.5?-1:1
      for(const [a1,b1] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        q.set(ox,oy,oz).addScaledVector(u,a1*L).addScaledVector(w,b1*L)
        const id=m.ponto(q,cor,nivel?0:10,acaso(),(cu+.5+a1*e*.48)*.125,(cv+.5+b1*.48)*.25)
        m.nor[id]=[nx,ny,nz]
      }
      m.idx.push(j,j+1,j+2,j,j+2,j+3)
    }
  }
  return m.geometria(false)
}
function geoFigura(cela,lado){
  const g=new T.BufferGeometry(),u=cela%8,v=3-Math.floor(cela/8)
  g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,lado,.5,0,lado,.5,1,lado,-.5,1,lado],3))
  g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3))
  const p=[];for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]])p.push((u+.015+a*.97)*.125,(v+.006+b*.985)*.25)
  g.setAttribute('uv',new T.Float32BufferAttribute(p,2));g.setIndex([0,1,2,0,2,3])
  return g
}
export function criaArvores(ctx,atlas,solo,terreno){
  const {u}=ctx,un={mato:{value:atlas}},acaso=random(77)
  const mat=materialProprio(u,fragArvore,{uniforms:{...un,vento:{value:.35}},side:T.DoubleSide,name:'Árvore'})
  const longe=materialProprio(u,fragFigura,{vertex:vertLonge,uniforms:un,side:T.DoubleSide,name:'Árvore de longe'})
  const tipos={}
  arvores.forEach((a,k)=>{tipos['a'+k]={max:k<4?260:220,niveis:[
    {geo:geoArvore(a,acaso,0),mat,ate:72,camada:CAMADA.SEM_SOMBRA,sombra:geoArvore(a,acaso,1)},
    {geo:geoFigura(16+k,a.lado),mat:longe,ate:950,camada:CAMADA.LONGE}]}})
  const p=new T.Vector3()
  const e=criaEspalhador(ctx,{
    tipos,chao:{altura:solo},semente:6007,tras:90,
    semeia(i,R,poe,d0){
      const livre=(d,l,folga)=>{roadPoint(d,l,0,p);const q=terreno.perto.acha(p.x,p.z);return q&&q.borda>folga&&naGarganta(q.d)*(1-Math.min(1,q.borda/330))<.1?q:null}
      const planta=(d,l,folga,k,s)=>{
        const q=livre(d,l,folga);if(!q)return
        const c=.88+R()*.26
        poe('a'+k,{d,l,escala:s,larg:.92+R()*.2,afunda:0,tinta:[c*(1+R()*.10),c,c*.96]})
      }
      const sorte=()=>{const r=R();return r<.20?0:r<.34?1:r<.52?2:r<.70?3:r<.80?4:r<.95?5:6}
      // Perto: em grupos, com vão pra ver longe. Longe: mais cheio, vira a linha escura da planície.
      for(let k=0;k<5;k++){const d=d0+R()*80,l=(R()<.5?-1:1)*(9.5+R()**1.4*26);if(noise(d*.017,l*.05+4)>.40)planta(d,l,4.6,sorte(),.72+R()*.42)}
      for(let k=0;k<26;k++){const d=d0+R()*80,l=(R()<.5?-1:1)*(30+R()*110);if(noise(d*.012+5,l*.012)>.36)planta(d,l,8,sorte(),.75+R()*.5)}
      for(let k=0;k<56;k++)planta(d0+R()*80,(R()<.5?-1:1)*(120+R()*430),20,sorte(),.85+R()*.55)
      // Largada: a cena do cartão.
      if(!i)for(const [d,l,k,s] of [[66,-14.5,0,1.12],[88,-25,3,1.05],[118,-13,5,.9],[104,17,4,1.05],[93,25,6,1.0],[140,15,3,.95],[128,30,2,1.0],[150,-20,2,1.05],[176,-12.5,3,.8]])if(d<80)planta(d,l,4,k,s)
      if(i===1)for(const [d,l,k,s] of [[88,-25,3,1.05],[118,-13,5,.9],[104,17,4,1.05],[93,25,6,1.0],[140,15,3,.95],[128,30,2,1.0],[150,-20,2,1.05]])planta(d,l,4,k,s)
      // Eucaliptos grandes acompanham o rio seco.
      if(noLeito(d0+40,60)+noLeito(d0,60)+noLeito(d0+80,60)+noLeito(d0+40,-60)>.05||abs(d0-2140)<130)for(let k=0;k<26;k++){
        const l=(k%2?1:-1)*(13+R()**1.2*190),s=(R()<.5?-1:1)*(18+R()*9),d=2140+34*sin(l*.0105+.5)-34*sin(.5)+9*sin(l*.031)+s
        if(d>=d0&&d<d0+80)planta(d,l,6,R()<.6?Math.floor(R()*2):2,.95+R()*.45)
      }
    }
  })
  return e
}
