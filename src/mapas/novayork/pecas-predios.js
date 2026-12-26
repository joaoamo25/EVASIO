// Os prédios da planta em duas chamadas de desenho: caixas com fachada de imagem e cimalhas que saltam da parede.
// Parente de pecas/cidade.js, com 16 térreos em vez de 4, janela com fundo de verdade e luz de rua subindo pela parede.
import * as T from 'three'
import {CHUNK} from '../../route.js'
import {CAMADA,materialPadrao,materialProprio} from '../pecas/base.js'

const vertice=/*glsl*/`
attribute vec4 dado;   // x fachada, y térreo (0 comércio, 1 portaria, 2 misto, -1 sem), z janelas acesas, w sorteio
attribute vec4 tinta;  // a = primeira loja
varying vec3 P,N,Cor,Q;
varying vec2 Uv,Tipo;
varying vec4 Tinta;
flat varying vec4 Dado;
flat varying vec3 Medida,L;
flat varying float Base;
void main(){
  Medida=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  L=normal;Q=position*Medida;Dado=dado;Base=tinta.a;
  N=mat3(instanceMatrix)*(normal/Medida);
  Cor=tinta.rgb;Tinta=vec4(1.);Tipo=vec2(0.);Uv=uv;
  P=(instanceMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`
const fragmento=/*glsl*/`
varying vec3 Q;
flat varying vec4 Dado;
flat varying vec3 Medida,L;
flat varying float Base;
uniform float acende;
uniform sampler2D fachada,janelas,vitrine,vitrineLuz;
const vec4 andares=vec4(4.,4.,6.,4.),vidro=vec4(.05,.09,.62,.06);
const float TERREO=4.6,ANDAR=3.3;
vec4 cela(sampler2D t,vec2 uv,vec2 canto,float tam,vec2 dx,vec2 dy){
  return textureGrad(t,canto+(.006+.988*fract(uv))*tam,dx*tam,dy*tam);
}
void main(){
  vec3 n=normalize(N),V=cameraPosition-P;
  float dist=length(V);V/=dist;
  if(dot(n,V)<0.)n=-n;
  int f=int(Dado.x+.5);
  float h=Q.y,deLado=step(.5,abs(L.x));
  float larg=mix(Medida.x,Medida.z,deLado);
  float x=mix(Q.x*sign(L.z+.001),-Q.z*sign(L.x+.001),deLado)+larg*.5;
  vec3 c,luz=vec3(0.);
  float espelho=vidro[f],terreo=Dado.y>-.5?TERREO:0.,sombra=1.;
  vec3 desvio=vec3(0.);
  if(abs(L.y)>.5){
    c=vec3(.16,.165,.175)*(.8+.5*texture2D(fields,P.xz*.07).g);
    espelho=.12;
  }else if(h<terreo){
    float nv=max(1.,floor(larg/TERREO+.35)),vao=min(nv-1.,floor(x/larg*nv));
    vec2 uv=vec2(x/larg*nv,h/TERREO),dx=dFdx(uv),dy=dFdy(uv);
    float b=Base+deLado*3.,pw=floor(Dado.w*4.),qual=mod(b+vao*(pw<.5?1.:pw<1.5?5.:pw<2.5?7.:11.),12.);
    if(Dado.y>.5)qual=abs(vao-floor(nv*.5))<.5?12.+mod(b,3.):Dado.y>1.5?qual:15.;
    vec2 canto=vec2(mod(qual,4.)*.25,.75-floor(qual*.25)*.25);
    c=cela(vitrine,uv,canto,.25,dx,dy).rgb;
    luz=cela(vitrineLuz,uv,canto,.25,dx,dy).rgb;
    float s=hash21(vec2(vao*7.+Dado.w*91.,Dado.w*37.+deLado));
    luz*=1.25*(.75+.5*s);
    espelho=.10+.3*smoothstep(.1,.3,max(luz.r,luz.b));
    c*=.72+.28*smoothstep(0.,.5,h);
  }else{
    float alto=andares[f]*ANDAR,y=h-terreo;
    float n0=f==0?max(1.,floor(larg/alto+.5)):max(1.,floor(larg/alto*2.+.5))*.5;
    vec2 uv=vec2(x/larg*n0,y/alto),dx=dFdx(uv),dy=dFdy(uv);
    if(f==2)uv.x+=floor(Dado.w*7.)/7.;else if(f!=0)uv.x+=floor(Dado.w*2.)*.5;
    if(f==2)uv.y+=floor(Dado.w*13.)/6.;
    float cols=f==2?7.:6.;
    vec2 id=vec2(floor(uv.x*cols),floor(uv.y*andares[f]))+floor(Dado.w*53.);
    float s=hash21(id+Dado.w),acesa=step(s,Dado.z);
    vec2 canto=vec2(mod(float(f),2.)*.5,.5-floor(float(f)*.5)*.5);
    c=cela(fachada,uv,canto,.5,dx,dy).rgb;
    vec2 jl=cela(janelas,uv,canto,.5,dx,dy).rg; // x: é vidro, y: quanto dali é luz
    vec3 m=c*jl.y;
    // Cada janela acesa tem a sua lâmpada: âmbar, branca, ou só a televisão.
    float t=fract(s*57.);
    vec3 lampada=t<.62?vec3(1.,.90,.74):t<.86?vec3(1.05,1.05,1.):vec3(.62,.80,1.12);
    luz=m*lampada*acesa*(.70+1.0*fract(s*131.))*1.2;
    // Apagada: vidro escuro com um resto da cortina, e o céu do cânion refletido em cima.
    {float g=dot(c,vec3(.33));c=mix(c,vec3(.17,.20,.24)*(.30+g*.62),jl.x*(1.-acesa));}
    if(f!=2)espelho=max(espelho,jl.x*(1.-acesa)*(.55+.45*fract(s*17.)));
    // Relevo: a parede vizinha clara vira aresta pega pela luz do céu.
    float perto=1.-smoothstep(25.,90.,dist);
    if(perto>0.){
      float e1=dot(cela(fachada,uv+vec2(0.,.0035),canto,.5,dx,dy).rgb,vec3(.33)),e2=dot(cela(fachada,uv+vec2(.0025,0.),canto,.5,dx,dy).rgb,vec3(.33));
      float a=dot(c,vec3(.33));sombra+=perto*clamp((a-e1)*1.6+(a-e2)*.7,-.30,.42);
    }
    c*=Cor;
  }
  c*=.80+.30*texture2D(fields,vec2(x*.09,h*.017)+Dado.w).b;
  // Pé molhado e escuro; parede de baixo do cânion recebe menos céu.
  float py=P.y-6.;
  c*=.74+.26*smoothstep(0.,1.6,py);
  vec3 base=iluminado(c,n,P,0.);
  float canion=mix(.80,1.95,smoothstep(3.,52.,py));
  vec3 cor=base*canion*sombra;
  // Luz de vitrine e poste subindo pela fachada.
  cor+=c*luzDeRua(vec3(0.,1.,0.),vec3(P.x+n.x*2.2,P.y,P.z+n.z*2.2))*.42;
  float fr=pow(1.-sat(dot(n,V)),3.);
  vec3 R=reflect(-V,n);
  vec3 ceu=mix(mist*.75,mist*1.5+bounce*.25,sat(R.y*1.5));
  cor=mix(cor,ceu,espelho*(.16+.62*fr)*sat(.35+R.y*1.2)*step(abs(L.y),.5));
  cor+=espelho*.5*sirenGloss(n,V,P);
  cor+=luz*acende;
  gl_FragColor=vec4(aerial(cor,P),1.);
}`

// Anel de cimalha: perfil em volta do prédio. canto.x e canto.z = -1 ou 1, sai = quanto salta, alto = 0 a 1.
function anel(){
  const perfil=[[0,0,.62],[.28,.06,.55],[.34,.30,1],[.72,.42,.72],[.78,.70,1.15],[1,.78,1.0],[1,1,1.35],[-.9,1,1.0]],pos=[],nor=[],cor=[],idx=[]
  const Q=[[-1,1],[1,1],[1,-1],[-1,-1]]
  for(let i=1;i<perfil.length;i++)for(let l=0;l<4;l++){
    const a=Q[l],b=Q[(l+1)%4],[s0,y0]=perfil[i-1],[s1,y1,c]=perfil[i],n=[(a[0]+b[0])/2,0,(a[1]+b[1])/2],k=pos.length/3
    const ds=s1-s0,dy=(y1-y0)*1.4,m=Math.hypot(ds,dy)||1,ny=-ds/m,nh=dy/m
    for(const [q,s,y] of [[a,s0,y0],[b,s0,y0],[b,s1,y1],[a,s1,y1]]){pos.push(q[0],y,q[1]);nor.push(n[0]*nh,i===perfil.length-1?1:ny,n[2]*nh);cor.push(s,c)}
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('sai',new T.Float32BufferAttribute(cor,2));g.setIndex(idx)
  return g
}
const vertAnel=/*glsl*/`
attribute vec2 sai;
attribute vec4 lugar,medida; // lugar = x,y,z,giro   medida = largura, profundidade, altura, salto
attribute vec3 tinta;
varying vec3 P,N,Cor;varying vec2 Uv,Tipo;varying vec4 Tinta;
void main(){
  vec3 q=vec3(position.x*(medida.x*.5+sai.x*medida.w),position.y*medida.z,position.z*(medida.y*.5+sai.x*medida.w));
  float c=cos(lugar.w),s=sin(lugar.w);
  P=lugar.xyz+vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);
  N=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c);
  Cor=tinta*sai.y;Uv=vec2(q.x+q.z,q.y);Tipo=vec2(0.);Tinta=vec4(1.,1.,1.,.5);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`

export function criaPredios(ctx,planta,im,{alcance=9,max=1500,maxAnel=700}={}){
  const mat=materialProprio(ctx.u,fragmento,{uniforms:{acende:{value:1},fachada:{value:im.fachada},janelas:{value:im.janelas},vitrine:{value:im.terreo},vitrineLuz:{value:im.terreoLuz}},vertex:vertice})
  mat.name='Fachadas'
  const g=new T.BoxGeometry(1,1,1).translate(0,.5,0)
  // Sem o fundo de baixo: ninguém vê.
  g.setIndex([...g.index.array].filter((_,i)=>i<18||i>=24))
  const dado=new T.InstancedBufferAttribute(new Float32Array(max*4),4),tinta=new T.InstancedBufferAttribute(new Float32Array(max*4),4)
  g.setAttribute('dado',dado);g.setAttribute('tinta',tinta)
  const mesh=new T.InstancedMesh(g,mat,max);mesh.count=0;mesh.frustumCulled=false;mesh.name='Prédios';mesh.layers.set(CAMADA.SEM_SOMBRA)
  const ag=anel(),ig=new T.InstancedBufferGeometry();ig.index=ag.index;for(const k in ag.attributes)ig.setAttribute(k,ag.attributes[k])
  const A=['lugar','medida','tinta'].map((k,i)=>{const a=new T.InstancedBufferAttribute(new Float32Array(maxAnel*(i<2?4:3)),i<2?4:3);ig.setAttribute(k,a);return a})
  const am=materialPadrao(ctx.u);am.vertexShader=vertAnel;am.name='Cimalhas'
  const aneis=new T.Mesh(ig,am);aneis.frustumCulled=false;aneis.name='Cimalhas';aneis.layers.set(CAMADA.SEM_SOMBRA)
  const raiz=new T.Group();raiz.name='Cidade';raiz.add(mesh,aneis);ctx.scene.add(raiz)
  const mx=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler()
  let antes
  return {
    raiz,materiais:[mat,am],
    update({d,emVolta,forca}){
      const c=Math.floor(d/CHUNK),k=c+(emVolta?.5:0)
      if(k===antes&&!forca)return
      antes=k;let n=0,m=0
      // De perto pra longe: o que está na frente tapa o resto e a placa de vídeo nem pinta.
      for(let j=0;j<=alcance+2;j++)for(const i of j?[c+j,c-j]:[c]){
        if(i<c-(emVolta?5:2)||i>c+alcance)continue
        const b=planta.baldes.get(i);if(!b)continue
        for(const o of b.predios){
          if(n>=max)break
          e.set(0,o.giro,0);mx.compose(p.set(o.x,o.y,o.z),q.setFromEuler(e),s.set(o.larg,o.alt,o.prof)).toArray(mesh.instanceMatrix.array,n*16)
          dado.setXYZW(n,o.fachada,o.terreo,o.luz,o.sorte);tinta.setXYZW(n,...o.tinta,o.base);n++
        }
        if(i<=c+5)for(const o of b.cornijas){
          if(m>=maxAnel)break
          A[0].setXYZW(m,o.x,o.y,o.z,o.giro);A[1].setXYZW(m,o.larg,o.prof,o.alt,o.sal);A[2].setXYZ(m,...o.tinta);m++
        }
      }
      mesh.count=n;ig.instanceCount=m
      for(const a of [mesh.instanceMatrix,dado,tinta,...A])a.needsUpdate=true
    },
    solta(){raiz.removeFromParent();g.dispose();mat.dispose();mesh.dispose();ig.dispose();ag.dispose();am.dispose();for(const t of Object.values(im))t.dispose()}
  }
}
