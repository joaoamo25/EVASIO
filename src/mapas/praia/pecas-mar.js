// Arrebentação: ondas que nascem lá fora, levantam, quebram e chegam na areia. Uma malha só, animada no vértice.
import * as T from 'three'
import {LENGTH,altitude,heading,roadPoint,smooth} from '../../route.js'
import {common} from '../../light.js'
import {CAMADA} from '../pecas/monta.js'

// Onde a areia encontra a água em cada metro da estrada: [metro, lateral].
export function linhaDaAgua(relevo,de=-900,ate=LENGTH+900,passo=8){
  const p=new T.Vector3(),l=[]
  for(let d=de;d<=ate;d+=passo){
    let a=-14
    for(;a>-260;a-=2){roadPoint(d,a,0,p);if(relevo(p.x,p.z)<.05)break}
    l.push(a)
  }
  const suave=l.map((_,i)=>{let s=0,n=0;for(let k=-7;k<=7;k++){const q=l[i+k];if(q!=null){const w=8-Math.abs(k);s+=q*w;n+=w}}return s/n})
  return {de,passo,l:suave,em(d){const t=Math.min(l.length-1.001,Math.max(0,(d-de)/passo)),i=Math.floor(t);return suave[i]+(suave[i+1]-suave[i])*(t-i)}}
}
const vertice=/*glsl*/`
attribute vec2 fora;     // rumo do mar aberto
attribute vec4 onda;     // x = corte da onda (-1 frente, 1 costas), y = metro na praia, z = qual onda, w = força (0 no costão)
varying vec3 P,N;varying vec4 O;varying float Longe,Alto;
uniform float clock;
float s(float x){return clamp(x,0.,1.);}
void main(){
  float m=onda.y;
  // Cada pedaço da praia recebe a onda num tempo um pouco diferente.
  float fase=fract(clock/13.+onda.z/3.+.16*sin(m*.0093)+.09*sin(m*.0231+1.7)+.03*sin(m*.071));
  float dist=mix(66.,1.5,pow(fase,1.12));
  float a=onda.w*(.20+1.25*smoothstep(62.,30.,dist))*mix(.16,1.,smoothstep(3.,24.,dist))*(.70+.30*sin(m*.041+onda.z*2.));
  float x=onda.x,larg=mix(3.4,8.5,s(dist/60.)),h=x<0.?exp(-x*x*9.):exp(-x*x*3.2);
  float quebra=smoothstep(33.,24.,dist);
  vec3 p=position;
  p.xz+=fora*(dist+x*larg-quebra*(1.-abs(x))*.7*a);
  p.y=.06+a*h*1.15;
  P=p;Longe=dist;Alto=h*a;O=vec4(x,m,quebra*onda.w,fase);
  float dh=(x<0.?-18.*x*h:-6.4*x*h)*a/larg;
  N=normalize(vec3(-fora.x*dh,1.,-fora.y*dh));
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`
const fragmento=common+/*glsl*/`
varying vec3 P,N;varying vec4 O;varying float Longe,Alto;
void main(){
  vec3 V=cameraPosition-P;float d=length(V);V/=d;
  vec3 n=normalize(N);
  vec4 a=texture2D(fields,vec2(O.y*.031,O.x*.10+Longe*.018)),b=texture2D(fields,vec2(O.y*.13,O.x*.32+Longe*.05)),e=texture2D(fields,P.xz*.33);
  float borda=smoothstep(1.,.55,abs(O.x));
  // Crista fina de sol antes de quebrar; depois a frente vira espuma e deixa renda pra trás.
  float crista=smoothstep(.55,1.,Alto)*smoothstep(-.35,.02,O.x)*smoothstep(.25,.05,O.x)*smoothstep(.42,.70,a.g+.25*b.r);
  float massa=O.z*smoothstep(.95,.30,O.x+.55*(a.r-.5)+.4*(b.g-.5))*smoothstep(-1.,-.80,O.x+.16*(b.b-.5));
  float renda=O.z*smoothstep(1.,.1,O.x)*smoothstep(.50,.66,b.b*.6+e.g*.45);
  float espuma=sat(crista*.9+massa*(.70+.5*(e.r-.2))+renda*.55)*borda;
  float f=pow(1.-sat(dot(n,V)),3.);
  vec3 agua=mix(vec3(.10,.46,.50),vec3(.30,.74,.70),sat(Alto*.9))*(bounce*1.1+keyLight*(.30+.45*sat(dot(n,sun))));
  agua=mix(agua,mist*.95,f*.5);
  vec3 branco=vec3(.95,.955,.94)*(bounce*1.02+keyLight*(.24+.52*sat(dot(n,sun))))*(.86+.20*e.g);
  vec3 c=mix(agua,branco,espuma);
  float alfa=max(espuma*.96,borda*sat(Alto*1.5)*.80)*smoothstep(0.,.06,O.w)*smoothstep(1.,.93,O.w);
  if(alfa<.01)discard;
  gl_FragColor=vec4(aerial(c,P),alfa);
}`
export function criaOndas(ctx,linha){
  const passo=7,K=[-1,-.7,-.45,-.25,-.1,.05,.25,.5,.75,1],pos=[],fora=[],onda=[],idx=[],p=new T.Vector3(),q=new T.Vector3()
  const de=linha.de+40,n=Math.floor((LENGTH+850-de)/passo)
  for(let w=0;w<3;w++)for(let i=0;i<=n;i++){
    const d=de+i*passo,l=linha.em(d);roadPoint(d,l,0,p)
    // Rumo pra fora: perpendicular à linha da água, não à estrada.
    roadPoint(d-20,linha.em(d-20),0,q);const ax=q.x,az=q.z;roadPoint(d+20,linha.em(d+20),0,q)
    let nx=q.z-az,nz=-(q.x-ax);const c=Math.hypot(nx,nz)||1,h=heading(d);nx/=c;nz/=c
    if(nx*-Math.cos(h)+nz*-Math.sin(h)<0){nx=-nx;nz=-nz}
    const forca=1-.72*smooth(9,17,altitude(d))
    for(const k of K){pos.push(p.x,0,p.z);fora.push(nx,nz);onda.push(k,d,w,forca)}
    if(i){const b=pos.length/3-K.length,a=b-K.length;for(let j=0;j<K.length-1;j++)idx.push(a+j,b+j,b+j+1,a+j,b+j+1,a+j+1)}
  }
  const g=new T.BufferGeometry(),f=(k,v,t)=>g.setAttribute(k,new T.Float32BufferAttribute(v,t))
  f('position',pos,3);f('fora',fora,2);f('onda',onda,4);g.setIndex(idx)
  const mat=new T.ShaderMaterial({name:'Ondas',uniforms:{...ctx.u},vertexShader:vertice,fragmentShader:fragmento,transparent:true,depthWrite:false,side:T.DoubleSide})
  const m=new T.Mesh(g,mat);m.name='Ondas';m.layers.set(CAMADA.LONGE);m.renderOrder=62;m.frustumCulled=false;m.matrixAutoUpdate=false
  ctx.scene.add(m)
  return {raiz:m,solta(){m.removeFromParent();g.dispose();mat.dispose()}}
}
