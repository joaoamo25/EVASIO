// Pedra: chapadas em camadas ao longe, o desfiladeiro perto do fim, matacões, pedra de rio e cupinzeiro.
// Formações inventadas: mesas baixas e compridas, com talude e capa de mato. Nenhuma copia um lugar de verdade.
import * as T from 'three'
import {clamp,heading,noise as ruido,pave,random,roadPoint,smooth} from '../../route.js'
import {CAMADA,Malha,materialProprio,parado} from '../pecas/monta.js'
import {lugar} from './index.js'
import {sombraVale} from './pecas-chao.js'

const {abs,sin,cos,min,max,hypot,PI,floor}=Math
const noise=(x,z)=>.5+.5*ruido(x,z) // de 0 a 1
const vert=/*glsl*/`
attribute vec2 dado; // x = 0 capa e talude, 1 paredão   y = sombra do vale
varying vec3 P,N;varying vec2 D;
void main(){P=position;N=normal;D=dado;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`
export const pedraGLSL=/*glsl*/`
uniform sampler2D schist,terraTex;
vec3 rocha(vec3 p,inout vec3 n,float parede,float dist){
  float perto=1.-smoothstep(25.,130.,dist),meio=1.-smoothstep(220.,900.,dist);
  // Camadas quase na horizontal, com leve mergulho e ondulação.
  float y=p.y+dot(p.xz,vec2(.006,-.009))+2.2*(texture2D(fields,p.xz*.0031).r-.5);
  vec4 a=texture2D(fields,vec2(.37+dot(p.xz,vec2(.0009,.0007)),y*.0175)),b=texture2D(fields,vec2(.71+dot(p.xz,vec2(.0021,-.0016)),y*.083));
  vec3 e=abs(n);
  float h=e.x>e.z?p.z:p.x;
  vec2 q=vec2(h,p.y);
  vec3 c=mix(vec3(.42,.19,.12),vec3(.68,.345,.205),smoothstep(.30,.68,a.r*.62+b.g*.38));
  c=mix(c,vec3(.74,.47,.32),smoothstep(.60,.76,a.b*.6+b.r*.4)*.62);
  c=mix(c,vec3(.29,.115,.078),smoothstep(.62,.76,a.g*.55+b.b*.45)*.6);
  float junta=smoothstep(.40,.30,b.a)*parede;
  c*=1.-.30*junta;
  // Mancha escura que a água deixa escorrendo, e rachadura em pé.
  vec4 g=texture2D(fields,vec2(h*.047,p.y*.0052)),r=texture2D(fields,vec2(h*.21,p.y*.017)+.3);
  c*=1.-.46*smoothstep(.55,.80,g.r)*parede;
  c*=1.-.20*smoothstep(.58,.84,r.b)*parede*mix(.5,1.,meio);
  vec4 s=texture2D(schist,q*vec2(.043,.075)),s2=texture2D(schist,q*vec2(.21,.33)+.4),s3=texture2D(schist,p.xz*.11);
  s=mix(s3,s,parede);
  c*=1.+(s.b-.5)*1.25*max(perto,.55*meio)+(s2.b-.5)*.75*perto*parede;
  // Talude: cascalho e moitas de spinifex. Capa: mato ralo.
  vec4 m=texture2D(fields,p.xz*.021),k=texture2D(fields,p.xz*.137),z=texture2D(fields,p.xz*.52+.2);
  vec3 t=mix(vec3(.52,.255,.155),vec3(.37,.165,.108),smoothstep(.3,.7,m.r*.6+k.b*.4))*(.72+.5*z.g);
  float moita=smoothstep(.50,.60,k.g*.55+z.r*.33+m.b*.18)*smoothstep(.45,.7,n.y);
  t=mix(t,mix(vec3(.31,.27,.115),vec3(.52,.42,.20),z.b)*(.55+.6*z.r),moita*.85);
  c=mix(t,c,parede);
  vec2 d=(s.rg-.5)*(.9*max(perto,.4*meio))+(s2.rg-.5)*.7*perto*parede;
  vec3 lado=e.x>e.z?vec3(0.,0.,1.):vec3(1.,0.,0.);
  n=normalize(n-(lado*d.x+vec3(0.,1.,0.)*d.y*parede)*.95);
  return c;
}
`
const frag=pedraGLSL+/*glsl*/`
varying vec2 D;
void main(){
  if(passId>.5&&passId<1.5&&P.y<cameraPosition.y-30.)discard;
  vec3 liso=normalize(N),faca=normalize(cross(dFdx(P),dFdy(P)));
  if(dot(faca,liso)<0.)faca=-faca;
  float dist=length(cameraPosition-P);
  vec3 n=normalize(mix(liso,faca,.62*D.x+.12));
  float parede=smoothstep(.30,.62,D.x+.35*(texture2D(fields,P.xz*.05).g-.5));
  vec3 c=rocha(P,n,parede,dist);
  // Quem olha pro céu é mais claro que a parte de baixo de cada degrau.
  float ceu=.70+.36*sat(n.y*.8+.35);
  float sh=surfaceLight(P,liso)*(1.-D.y);
  vec3 cor=c*(ambientLight(n,P)*ceu+keyLight*(sat(dot(n,sun))*1.05+.04)*sh);
  // Luz que bate num paredão e volta pro outro.
  cor+=c*vec3(.62,.27,.13)*keyLight*.16*(1.-sat(dot(n,sun)))*D.x;
  cor=mix(cor,cor*vec3(1.05,.86,.95),smoothstep(300.,1200.,dist));
  gl_FragColor=vec4(mix(aerial(cor,P),cor,.22),1.);
}`
// Pedra solta e cupinzeiro usam a mesma cor, mas vêm do espalhador (instâncias).
const fragSolta=pedraGLSL+/*glsl*/`
uniform float cupim;
void main(){
  vec3 n=normalize(N);
  float dist=length(cameraPosition-P);
  vec3 c;
  float y=Uv.y; // 0 no pé, 1 no topo
  if(Tipo.x>.5){
    // Cupinzeiro: barro socado, reboco em gomos, mais claro onde foi remendado.
    vec4 a=texture2D(fields,vec2(P.x+P.z,P.y*.7)*.39),b=texture2D(fields,vec2(P.x-P.z,P.y)*1.7),t=texture2D(terraTex,vec2(P.x+P.z*.7,P.y)*.8);
    c=mix(vec3(.46,.185,.110),vec3(.66,.31,.185),a.g*.7+b.r*.4)*(.70+.35*b.g+.5*(t.b-.4));
    c=mix(c,vec3(.70,.37,.23),smoothstep(.62,.8,a.b)*.5);
    n=normalize(n+vec3(b.r-.5,(b.g-.5)*.6,b.b-.5)*.55*(1.-smoothstep(20.,80.,dist)));
  }else{
    c=rocha(P*vec3(1.7,1.7,1.7),n,.75,dist);
    c=mix(c,vec3(.56,.335,.235)*(.7+.6*texture2D(fields,P.xz*3.1).g),Tinta.a>.0&&Tipo.y>.5?.8:.28);
    c=mix(c,vec3(dot(c,vec3(.4,.4,.2)))*vec3(1.35,1.12,.92),Tinta.a>2.?1.:0.);
  }
  c*=Cor*Tinta.rgb;
  c=mix(c,vec3(.50,.25,.155),(1.-smoothstep(.0,.30,y))*.62);
  float oc=mix(.50,1.,smoothstep(-.02,.30,y));
  float sh=surfaceLight(P,n);
  vec3 cor=c*(ambientLight(n,P)*oc+keyLight*(sat(dot(n,sun))*1.02+.05)*sh*mix(.75,1.,oc));
  gl_FragColor=vec4(aerial(cor,P),1.);
}`

// ---- chapada: contorno fechado puxado pra cima em degraus de pedra
// contorno: [[x,z],...] em ordem anti-horária vista de cima (x pra direita, z pra baixo); base(x,z) dá o chão
export function chapada({contorno,base,alto,talude=.6,abre=1.5,passo=7,semente=1,amassa=1,vale=null,livre=null,leque=null}){
  const R=random(semente*977+5),P=[]
  // Contorno em passo igual
  const n0=contorno.length
  for(let i=0;i<n0;i++){
    const a=contorno[i],b=contorno[(i+1)%n0],L=hypot(b[0]-a[0],b[1]-a[1]),k=max(1,Math.round(L/(a[2]??passo)))
    for(let j=0;j<k;j++){const t=j/k;P.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
  }
  const n=P.length,nx=[],nz=[],arco=[0]
  const giro=P.reduce((s,p,i)=>{const q=P[(i+1)%n];return s+p[0]*q[1]-q[0]*p[1]},0)>0?1:-1
  for(let i=0;i<n;i++){
    let tx=0,tz=0
    for(let k=1;k<=3;k++){const a=P[(i-k+n)%n],b=P[(i+k)%n];tx+=b[0]-a[0];tz+=b[1]-a[1]}
    const L=hypot(tx,tz)||1;nx.push(tz/L*giro);nz.push(-tx/L*giro)
    if(i)arco.push(arco[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]))
  }
  // Reentrância: baía larga, coluna e rachadura. Nunca passa do contorno pra fora (a estrada mora lá).
  const fenda=new Float32Array(n),baia=new Float32Array(n)
  for(let i=0;i<n;i++){
    const s=arco[i]
    baia[i]=amassa*(-21*noise(s*.013+semente,semente*3.1)-8*noise(s*.047,semente*7.7+3))
    fenda[i]=-amassa*(2.8*noise(s*.23,semente)+(noise(s*.11+50,semente*2)>.70?3.4*noise(s*.9,9):0))
  }
  // Linhas de baixo pra cima: [altura 0..1, recuo, 1 = paredão]
  const linhas=[],hT=alto*talude,L=(y,o,w,cam=0)=>linhas.push({y,o,w,cam})
  L(-3,hT*abre*1.12+2,0);for(const t of [0,.2,.42,.64,.84,1])L(hT*t,hT*abre*(1-t)**1.25,0)
  let y=hT,rec=0,cam=1
  while(y<alto-.5){
    const h=min(alto-y,max(1.6,alto*(.05+.13*R()))),q=R()
    L(y+.05*h,rec-.2,1,cam);L(y+h*.55,rec+.15,1,cam);L(y+h*.94,rec+.35,1,cam)
    y+=h;rec+=q<.22?alto*.055*(1+R()):q<.6?.5+R()*.8:-.35*R();cam++
  }
  L(alto,rec+1.6,.55,cam);L(alto+1.1,rec+3.5,0,cam);L(alto+1.7,rec+9,0,cam) // o miolo da capa fica aberto: a câmera nunca chega acima dela
  const m=linhas.length,pos=new Float32Array((n*m)*3),dado=new Float32Array(n*m*2)
  const chao=P.map((p,i)=>base(p[0]+nx[i]*4,p[1]+nz[i]*4))
  // Longe da estrada sobra lugar: o entulho sobe mais e se abre em leque, em vez de parede de caixote.
  const abreMais=P.map(p=>leque?leque(p[0],p[1]):0)
  // Chão médio nas camadas altas: a capa é reta mesmo que o campo ondule.
  const media=chao.reduce((a,b)=>a+b,0)/n
  for(let j=0;j<m;j++){
    const l=linhas[j]
    for(let i=0;i<n;i++){
      const k=j*n+i,s=arco[i],g=abreMais[i],hi=hT*(1+2.4*g),ly=l.y<=hT?l.y*(1+2.4*g):hi+(l.y-hT)*(alto-hi)/(alto-hT)
      let o=-l.o+baia[i]
      if(l.w)o+=fenda[i]*(.55+.9*noise(s*.05,l.cam*3.7))-amassa*(3.1*noise(s*.075+l.cam*5.3,l.cam*1.9)+1.2*noise(s*.33,l.cam*8.1+l.y*.3))
      else if(j<7){ // talude sai pra fora: ravina e leque
        o=l.o*(1+4.2*g)+baia[i]-amassa*2-hT*(1+2*g)*.30*noise(s*.055,semente+4)*(1-l.y/hT)-1.4*noise(s*.21,l.y*.2)
        if(j===0)o+=1.5
      }
      else o+=-amassa*2.6-1-2*noise(s*.03,l.y) // a capa nasce pra dentro da quina, nunca por cima do vão
      let x=P[i][0]+nx[i]*o,z=P[i][1]+nz[i]*o
      if(livre&&j<9){const q=livre(x,z);if(q>0){x-=nx[i]*q;z-=nz[i]*q}}
      const y0=j<7?base(x,z):0,cresce=1+.05*(noise(s*.018,semente*5)-.5)
      const yy=j<7?y0+(media+ly*cresce-y0)*smooth(-.02,1,l.y/hT)+ (l.y<=0?l.y:0):media+ly*cresce+(l.w>.6?.9*(noise(s*.06,l.cam*2.3)-.5):0)
      pos[k*3]=x;pos[k*3+1]=yy;pos[k*3+2]=z
      dado[k*2]=j<7&&talude<.3?(.35+.65*l.y/hT)*(1-g):l.w;dado[k*2+1]=vale?vale(x,z,yy):0
    }
  }
  const idx=[]
  for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n
    giro>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('dado',new T.BufferAttribute(dado,2))
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
  return g
}
const oval=(x,z,a,b,giro,k=14,bico=.18,s=1)=>Array.from({length:k},(_,i)=>{
  const t=-i/k*2*PI,r=1+bico*(noise(i*1.7,s*5.1)-.5)*2,u=cos(t)*a*r,v=sin(t)*b*r
  return [x+u*cos(giro)-v*sin(giro),z+u*sin(giro)+v*cos(giro)]
})
export function criaPedras(ctx,terra,solo,terreno){
  const {u,scene}=ctx,un={schist:u.schist,terraTex:{value:terra}}
  const mat=materialProprio(u,frag,{vertex:vert,uniforms:un,name:'Paredão',side:T.DoubleSide})
  const pedraSolta=materialProprio(u,fragSolta,{uniforms:un,name:'Pedra solta',side:T.DoubleSide})
  const raiz=new T.Group();raiz.name='Chapadas';scene.add(raiz)
  const chao=(x,z)=>solo(x,z)
  const poe=(g,camada,nome)=>{const o=new T.Mesh(g,mat);o.name=nome;o.layers.set(camada);o.renderOrder=6;raiz.add(o)}
  // [x, z, comprimento, largura, giro, altura, parte que é talude]
  const longe=[
    [-330,-560,250,105,1.15,74,.60],[-370,-1080,230,110,1.35,82,.56],[-200,-1640,260,120,1.05,88,.60],[120,-2150,230,100,.75,80,.6],
    [640,-1330,175,95,.35,64,.55],[610,-2080,190,110,-.5,78,.58],
    [2230,-780,210,150,1.3,96,.58],[1330,-420,240,90,.15,58,.62],[2060,-1700,230,120,1.4,84,.58],
    [1880,-2420,220,130,1.2,90,.55],[760,-2720,170,120,.9,72,.6],
    [620,-3900,250,110,.7,82,.6],[1790,-3950,260,120,-.4,86,.58],[700,-4700,300,120,.3,90,.6]
  ]
  for(const [i,[x,z,a,b,g,h,t]] of longe.entries())poe(chapada({contorno:oval(x,z,a,b,g,16,.2,i+1),base:chao,alto:h,talude:t,abre:1.45,passo:11,semente:i+3,amassa:.72}),CAMADA.LONGE,'chapada '+i)
  // Desfiladeiro: dois maciços, um de cada lado, com a face encostada na estrada.
  const [ga,gb]=lugar.garganta,p=new T.Vector3()
  const vale=(x,z,y)=>{const q=terreno.perto.acha(x,z);return q?sombraVale(q.d,q.l)*(1-smooth(15,23,y-q.y)*(q.l<0?1:.4)):0}
  const livre=(x,z)=>{const q=terreno.perto.acha(x,z);return q&&q.borda<3.1?3.1-q.borda:0}
  for(const lado of [-1,1]){
    const c=[],R=random(lado+90)
    // Boca de entrada: abre pro lado, com quina.
    const pt=(d,l,s)=>{roadPoint(d,l,0,p);c.push([p.x,p.z,s])}
    pt(ga-20,lado*150,6);pt(ga-6,lado*78,3.2);pt(ga+4,lado*34,2.4);pt(ga+18,lado*17,2)
    for(let d=ga+34;d<gb-24;d+=16)pt(d,lado*(pave(d)+7.4+3.4*noise(d*.021,lado*4)+(noise(d*.012,lado+8)>.62?5:0)),2)
    pt(gb-12,lado*17,2.2);pt(gb+4,lado*36,3);pt(gb+10,lado*85,6);pt(gb-10,lado*165,12)
    const a=c[c.length-1],b=c[0],fx=lado*(150)
    c[c.length-1][2]=16
    for(const t of [.2,.5,.8])c.push([a[0]+(b[0]-a[0])*t+fx*(1.1-abs(t-.5)),a[1]+(b[1]-a[1])*t,16])
    poe(chapada({contorno:c,base:(x,z)=>chao(x,z),alto:lado<0?41:25,talude:.13,abre:.62,passo:4,semente:lado+30,amassa:.30,vale,livre,leque:(x,z)=>{const q=terreno.perto.acha(x,z);return q?smooth(13,60,q.borda):1}}),CAMADA.SOLIDO,'desfiladeiro')
  }
  parado(raiz)
  return {raiz,pedraSolta,solta(){raiz.removeFromParent();for(const o of raiz.children)o.geometry.dispose();mat.dispose()}}
}

// ---- peças pequenas, em unidade de 1 m
export function matacao(semente,detalhe=2,achata=.72,miuda=0){
  const g=new T.IcosahedronGeometry(1,detalhe),R=random(semente*31),q=g.attributes.position,m=new Malha(),n=q.count
  // Corta a bola com planos: pedra quebrada tem face reta.
  const planos=Array.from({length:9},()=>{const a=R()*6.283,h=R()*1.6-.6,r=Math.sqrt(max(0,1-min(1,h*h)));return [cos(a)*r,h,sin(a)*r,.58+R()*.34]})
  const v=new T.Vector3()
  for(let i=0;i<n;i++){
    v.fromBufferAttribute(q,i).normalize()
    let r=1;for(const [a,b,c,d] of planos){const k=v.x*a+v.y*b+v.z*c;if(k>.05)r=min(r,d/k)}
    r*=.94+.14*noise(v.x*3+semente,v.y*3+v.z*2.3)
    m.ponto(new T.Vector3(v.x*r,(v.y*r+.42)*achata,v.z*r*.86),[1,1,1],0,miuda,0,clamp((v.y*r+.42)*achata,0,1));m.idx.push(i)
  }
  return m.geometria(detalhe>1)
}
export function cupinzeiro(semente,simples=false){
  const m=new Malha(),R=random(semente*53+1),lados=simples?7:16,alt=simples?5:13,torres=1+floor(R()*2.2)
  for(let t=0;t<torres;t++){
    const x0=t?(R()-.5)*.62:0,z0=t?(R()-.5)*.5:0,h=t?.42+R()*.34:1,rb=(t?.25:.43)+R()*.10,ex=(R()-.5)*.20,ez=(R()-.5)*.14,g0=R()*6
    const raio=(y,a)=>{
      const p=Math.pow(1-y**1.55,.72)*(1-.10*y)+.16*(1-y)**7
      const gomo=.09*sin(a*3+g0+y*2.2)+.08*sin(a*7+g0*2-y*4)+.42*(noise(cos(a)*1.6+semente*3,sin(a)*1.6+y*4.5+t*9)-.5)
      return rb*p*(1+gomo*(1-.3*y))
    }
    const base=m.pos.length/3
    for(let j=0;j<=alt;j++)for(let i=0;i<lados;i++){
      const y=(j/alt)**.92,a=i/lados*2*PI,r=raio(y,a)+.02*(noise(i*3.1,j*2.7+semente)-.5)
      const c=.80+.26*noise(i*.7+semente,j*.6)
      m.ponto(new T.Vector3(x0+ex*y*y+cos(a)*r,y*h*(1-.05*sin(a*2+g0)*y)-.04,z0+ez*y+sin(a)*r*.86),[c,c,c],1,0,0,y*h)
    }
    for(let j=0;j<alt;j++)for(let i=0;i<lados;i++){const a=base+j*lados+i,b=base+j*lados+(i+1)%lados;m.idx.push(a,a+lados,b,b,a+lados,b+lados)}
  }
  return m.geometria(true)
}
