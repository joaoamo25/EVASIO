// Tudo que tem folha: coqueiro, arbusto, capim e árvore, com um atlas só (tools/praia/texturas.py) e vento.
import * as T from 'three'
import {common} from '../../light.js'
import {luzGLSL,varia} from '../pecas/monta.js'

// Tipo.x: 0 cor lisa, 1 casca do coqueiro, 2 folha recortada. Tipo.y: quanto a ponta balança.
const vertice=/*glsl*/`
attribute vec3 cor;attribute vec2 tipo;attribute vec4 tinta;
varying vec3 P,N,Cor;varying vec2 Uv,Tipo;varying vec4 Tinta;
uniform float clock,mole;
void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  float a=clock*1.15+instanceMatrix[3].x*.11+instanceMatrix[3].z*.09,h=position.y;
  // Tronco inteiro cede um pouco com a rajada, a folha treme por conta própria.
  p.xz+=mole*h*h*.0011*vec2(.65+sin(a)*.8+.3*sin(a*2.3),.35*cos(a*.8));
  float b=clock*2.6+position.x*1.3+position.z*1.1+tinta.a*40.;
  p.xyz+=tipo.y*vec3(sin(b)*.10,sin(b*1.4+1.7)*.13,cos(b*.9)*.10);
  N=mat3(instanceMatrix)*normal;Cor=cor;Uv=uv;Tipo=tipo;Tinta=tinta;P=p.xyz;
  gl_Position=PROJ;
}`
const noOlho=vertice.replace('PROJ','projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.)')
const naSombra=vertice.replace('PROJ','projectionMatrix*viewMatrix*vec4(P,1.)')
const recorte=/*glsl*/`
  vec2 lado=fwidth(Uv)*vec2(2048.,1024.);
  // Longe a folha fina some na média da textura; o corte desce junto pra copa não ralear.
  float nivel=max(0.,log2(max(lado.x,lado.y)+.001));
  vec4 f=texture2D(folhas,Uv);
  if(f.a<mix(.50,.31,sat(nivel*.30)))discard;
`
export function materialFolha(u,atlas,casca,mole=1){
  const uniforms={...u,folhas:{value:atlas},casca:{value:casca},mole:{value:mole}}
  const mat=new T.ShaderMaterial({name:'Folhas',side:T.DoubleSide,uniforms,vertexShader:noOlho,fragmentShader:common+varia+luzGLSL+/*glsl*/`
    uniform sampler2D folhas,casca;
    void main(){
      vec3 n=normalize(N),V=cameraPosition-P;float dist=length(V);V/=dist;
      vec3 c=Cor*Tinta.rgb,cor;
      if(Tipo.x>1.5){
        ${recorte}
        // A normal vem da forma da copa, não do cartão: a planta ganha volume.
        c*=f.rgb;
        float s=surfaceLight(P,n),nl=dot(n,sun);
        cor=c*(ambientLight(n,P)*1.02+keyLight*s*(.18+.92*sat(nl*.75+.25)));
        // Sol atravessando a folha.
        float atras=sat(-nl*.5+.35)*.35+pow(sat(dot(-V,sun)),4.)*1.1;
        cor+=c*vec3(1.10,1.12,.50)*keyLight*s*atras*.62;
        cor+=keyLight*s*.10*pow(sat(dot(reflect(-V,n),sun)),14.);
      }else{
        if(dot(n,V)<0.)n=-n;
        if(Tipo.x>.5){
          vec3 t=texture2D(casca,Uv).rgb;float anel=fract(Uv.y*3.1+.35*sin(Uv.x*3.14));
          c*=t*2.1*(.80+.28*smoothstep(0.,.22,anel)*smoothstep(1.,.75,anel));
          c*=mix(1.,.72,smoothstep(.45,.7,texture2D(fields,vec2(Uv.x*.2,P.y*.11)+Tinta.a).g));
        }
        cor=iluminado(c,n,P,1.);
      }
      gl_FragColor=vec4(aerial(cor,P),1.);
    }`})
  const sombra=new T.ShaderMaterial({name:'Sombra das folhas',side:T.DoubleSide,uniforms,vertexShader:naSombra,colorWrite:false,
    fragmentShader:`uniform sampler2D folhas;varying vec2 Uv,Tipo;float sat(float x){return clamp(x,0.,1.);}void main(){if(Tipo.x>1.5){vec4 f=texture2D(folhas,Uv);if(f.a<.42)discard;}gl_FragColor=vec4(1.);}`})
  return {mat,sombra}
}
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
class Planta{
  pos=[];nor=[];cor=[];tipo=[];uv=[];idx=[]
  p(p,n,c,t,m,u,w){this.pos.push(p.x,p.y,p.z);this.nor.push(n.x,n.y,n.z);this.cor.push(c[0],c[1],c[2]);this.tipo.push(t,m);this.uv.push(u,w);return this.pos.length/3-1}
  q(a,b,c,d){this.idx.push(a,b,c,a,c,d)}
  geometria(){
    const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k))
    f('position',this.pos,3);f('normal',this.nor,3);f('cor',this.cor,3);f('tipo',this.tipo,2);f('uv',this.uv,2)
    g.setIndex(this.idx);g.computeBoundingSphere();return g
  }
}
// Linha da fronde no atlas: 0 e 1 verdes, 2 amarelada, 3 seca.
const fila=k=>[1-(k*256+3)/1024,1-(k*256+253)/1024]
// alto: altura do tronco; tomba: quanto a copa sai do pé, em metros; detalhe: 0 perto, 1 meio, 2 longe.
export function coqueiro(acaso,{alto=10,tomba=2.2,curva=1,rumo=0,frondes=26,comp=4.6}={},detalhe=0){
  const m=new Planta(),dir=v(Math.cos(rumo),0,Math.sin(rumo))
  const eixo=t=>v(0,alto*t,0).addScaledVector(dir,tomba*(curva>0?t**1.8:1-(1-t)**1.9)+.28*Math.sin(t*5.2)*t*(1-t))
  const raio=t=>(.125+.055*(1-t)+.13*Math.exp(-t*22))*(alto>11?1.08:1)
  const lados=[8,5,3][detalhe],aneis=[10,5,3][detalhe]
  let antes
  for(let i=0;i<=aneis;i++){
    const t=(i/aneis)**(detalhe?1:1.15),c=eixo(t),r=raio(t),l=[]
    for(let k=0;k<=lados;k++){
      const a=k/lados*6.2832,n=v(Math.cos(a),.05,Math.sin(a)),e=.80+.20*Math.min(1,t*8)
      l.push(m.p(c.clone().addScaledVector(n,r).setY(c.y-(i?0:.35)),n,[e,e*.97,e*.92],1,0,k/lados*2,t*alto*.62))
    }
    if(antes)for(let k=0;k<lados;k++)m.q(antes[k],l[k],l[k+1],antes[k+1])
    antes=l
  }
  const topo=eixo(1),N=[frondes,Math.round(frondes*.72),13][detalhe],seg=[9,5,3][detalhe]
  for(let i=0;i<N;i++){
    // Folha nova sobe, folha velha cai: a idade anda de 0 a 1 pela copa em espiral.
    const id=(i+.5)/N,az=i*2.39996+acaso()*.35,L=comp*(.80+.22*acaso())*(1-.28*(1-Math.min(1,id*4)))*(id>.93?.86:1)
    let el=1.36-1.62*id**1.12+(acaso()-.5)*.22
    const cai=(1.15+.55*acaso())*(.62+.55*Math.min(1,id*1.6)),torce=(acaso()-.5)*.9
    const seca=detalhe<2&&id>.955,k=seca?3:id>.80?(acaso()<.6?2:1):i%2,[v0,v1]=fila(k),meio=(v0+v1)/2
    const larg=.98*(seca?.6:1)*(detalhe===2?1.18:1)*(comp/5.2),p=topo.clone(),passo=L/seg,cola=[]
    p.y+=.10-.22*id
    for(let j=0;j<=seg;j++){
      const t=j/seg,ce=Math.cos(el),d=v(Math.cos(az)*ce,Math.sin(el),Math.sin(az)*ce),lado=v(-Math.sin(az),0,Math.cos(az)),cima=v().crossVectors(lado,d).normalize()
      if(cima.y<0&&el>-1.4)cima.negate()
      const g=torce*t,s=lado.clone().multiplyScalar(Math.cos(g)).addScaledVector(cima,Math.sin(g)),up=cima.clone().multiplyScalar(Math.cos(g)).addScaledVector(lado,-Math.sin(g))
      // Folíolo aberto em V na folha nova e pendurado na velha.
      const v0_=.42-1.25*id,n=v(d.x*.25,.55,d.z*.25).addScaledVector(up,.75).add(v(Math.cos(az)*.35*id,0,Math.sin(az)*.35*id)).normalize()
      const sombra=(.50+.50*Math.min(1,t*2.0+.12))*(.74+.26*(1-id*.7)),c=[sombra,sombra,sombra],mexe=t*t*1.25
      const u=(2+t*1020)/2048,linha=[]
      linha.push(m.p(p.clone(),n,c,2,mexe,u,meio))
      for(const h of [-1,1]){
        const q=(w,a)=>p.clone().addScaledVector(s,h*w*Math.cos(a)).addScaledVector(up,w*Math.sin(a))
        const nh=n.clone().addScaledVector(s,h*.30).normalize(),vb=h<0?v1:v0
        if(detalhe===0){
          const a=q(larg*.5,v0_),b=a.clone().addScaledVector(s,h*larg*.5*Math.cos(v0_-.55)).addScaledVector(up,larg*.5*Math.sin(v0_-.55)).add(v(0,-.10*id,0))
          linha.push(m.p(a,nh,c,2,mexe,u,(meio+vb)/2),m.p(b,nh,c,2,mexe*1.15,u,vb))
        }else linha.push(m.p(q(larg,v0_-.25),nh,c,2,mexe,u,vb))
      }
      cola.push(linha)
      p.addScaledVector(d,passo);el-=cai*(j+.8)/(seg*seg)*2
      if(el<-1.5)el=-1.5
    }
    for(let j=0;j<seg;j++){
      const a=cola[j],b=cola[j+1]
      if(detalhe===0){m.q(a[0],b[0],b[1],a[1]);m.q(a[1],b[1],b[2],a[2]);m.q(a[0],b[0],b[3],a[3]);m.q(a[3],b[3],b[4],a[4])}
      else{m.q(a[0],b[0],b[1],a[1]);m.q(a[0],b[0],b[2],a[2])}
    }
  }
  if(detalhe<2){
    // Palha no miolo e um cacho de cocos.
    const bola=(x,y,z,r,c,n=1)=>{
      const g=new T.IcosahedronGeometry(1,n).attributes.position,b=m.pos.length/3
      for(let i=0;i<g.count;i++){const q=v().fromBufferAttribute(g,i);m.p(v(x+q.x*r,y+q.y*r*1.15,z+q.z*r),q,c.map(e=>e*(.7+.3*(q.y*.5+.5))),0,0,0,0);m.idx.push(b+i)}
    }
    bola(topo.x,topo.y+.02,topo.z,.27,[.30,.25,.14],1)
    if(!detalhe)for(let i=0;i<9;i++){const a=i*2.4+acaso(),r=.30+.16*acaso();bola(topo.x+Math.cos(a)*r,topo.y-.26-.24*acaso(),topo.z+Math.sin(a)*r,.125,acaso()<.3?[.52,.40,.16]:[.36,.42,.15],1)}
  }
  return m.geometria()
}
// Casa do atlas: 0 naupaca, 1 hibisco, 2 primavera, 3 jasmim-manga, 4 cerca viva, 5 cróton, 6 capim, 7 capim seco, 8 folha de espada.
const casa=k=>{const s=341/2048,h=341/1024,x=.5+(k%3)*s,y=1-Math.floor(k/3)*h,b=.002;return [x+b,y-h+b,x+s-b,y-b]}
// Copa de cartões virados pra fora. n cartões, tam = lado em metros, chato = quanto o fundo é achatado.
export function copa(m,acaso,{x=0,y=0,z=0,rx=1,ry=.8,rz=1,n=22,tam=1,k=0,tom=[1,1,1],mexe=.12,baixo=-.15}){
  const [u0,v0,u1,v1]=casa(k)
  for(let i=0;i<n;i++){
    const h=baixo+(1-baixo)*(i+.5)/n,r=Math.sqrt(Math.max(0,1-h*h)),a=i*2.39996+acaso()*.7,f=.62+.38*acaso()
    const o=v(Math.cos(a)*r,h,Math.sin(a)*r),c=v(x+o.x*rx*f,y+o.y*ry*f,z+o.z*rz*f)
    const fora=o.clone().add(v(acaso()-.5,acaso()*.6,acaso()-.5).multiplyScalar(.9)).normalize(),lado=v(-Math.sin(a),0,Math.cos(a)).addScaledVector(v(acaso()-.5,acaso()-.5,acaso()-.5),.5).cross(fora).normalize(),cima=lado.clone().cross(fora).normalize()
    const L=tam*(.75+.5*acaso())*.5,e=(.46+.54*Math.min(1,(h+.35)*.9*f+.12))*(.88+.24*acaso()),t=tom.map(q=>q*e),n_=o.clone().add(v(0,.45,0)).normalize()
    const p=(s,q)=>c.clone().addScaledVector(lado,s*L).addScaledVector(cima,q*L)
    m.q(m.p(p(-1,-1),n_,t,2,mexe,u0,v0),m.p(p(1,-1),n_,t,2,mexe,u1,v0),m.p(p(1,1),n_,t,2,mexe,u1,v1),m.p(p(-1,1),n_,t,2,mexe,u0,v1))
  }
  return m
}
// Cartões em pé cruzados: capim e folha de espada.
export function touceira(m,acaso,{k=6,n=3,larg=1,alto=.8,abre=.25,tom=[1,1,1],x=0,z=0}){
  const [u0,v0,u1,v1]=casa(k)
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI+acaso()*.5,d=v(Math.cos(a),0,Math.sin(a)),f=v(-d.z,0,d.x),b=(acaso()-.5)*abre*2,l=larg*.5*(.85+.3*acaso()),h=alto*(.8+.4*acaso()),o=v(x+f.x*b*.3,-.04,z+f.z*b*.3),n_=v(f.x*.2,1,f.z*.2).normalize()
    const q=(s,t)=>o.clone().addScaledVector(d,s*l).addScaledVector(f,b*t*h).add(v(0,h*t,0)),e=tom.map(c=>c*.62)
    m.q(m.p(q(-1,0),n_,e,2,0,u0,v0),m.p(q(1,0),n_,e,2,0,u1,v0),m.p(q(1,1),n_,tom,2,.45,u1,v1),m.p(q(-1,1),n_,tom,2,.45,u0,v1))
  }
  return m
}
export function galho(m,a,b,r0,r1,lados=5,cor=[.42,.36,.30]){
  const e=b.clone().sub(a).normalize(),u=(Math.abs(e.y)>.9?v(1,0,0):v(0,1,0)).cross(e).normalize(),w=e.clone().cross(u),A=[],B=[]
  for(let k=0;k<=lados;k++){const g=k/lados*6.2832,n=u.clone().multiplyScalar(Math.cos(g)).addScaledVector(w,Math.sin(g));A.push(m.p(a.clone().addScaledVector(n,r0),n,cor,0,0,0,0));B.push(m.p(b.clone().addScaledVector(n,r1),n,cor,0,0,0,0))}
  for(let k=0;k<lados;k++)m.q(A[k],B[k],B[k+1],A[k+1])
}
export const nova=()=>new Planta()
