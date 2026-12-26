// Poeira que fica: cada carro deixa uma esteira de terra no ar que incha, sobe devagar e vai embora com o vento.
// Atrapalha de verdade: a de quem está na sua frente fecha a visão. Acende quando o sol está atrás dela.
import * as T from 'three'
import {clamp,heading,random,roadPoint} from '../../route.js'

const {abs,min,max}=Math,TOTAL=380
const vert=/*glsl*/`
attribute vec4 onde,anda,jeito; // onde+nascimento   velocidade+vida   tamanho, força, sorteio, sombra
uniform float seconds;
uniform vec3 sun,keyLight,bounce;
varying vec2 Q,T0;varying vec4 Cor;varying vec3 S;varying float H;
void main(){
  float t=seconds-onde.w,v=t/max(.01,anda.w);
  if(v<0.||v>=1.||anda.w<.01){gl_Position=vec4(3.,3.,3.,1.);return;}
  float freio=(1.-exp(-1.9*t))/1.9;
  vec3 c=onde.xyz+anda.xyz*freio+vec3(-.75,.0,.35)*t;
  float r=jeito.x*(.34+1.95*(1.-exp(-1.25*t))+.16*t);
  c.y+=r*.52+.10*t;
  vec4 p=viewMatrix*vec4(c,1.);
  float a=jeito.z*6.283+(jeito.z-.5)*t*.35,s=sin(a),k=cos(a);
  Q=position.xy;T0=mat2(k,s,-s,k)*position.xy*(.10+.06*jeito.z)+vec2(jeito.z*7.3,jeito.z*3.1);
  vec2 q=position.xy*r*vec2(1.25,.85);
  p.xy+=q;
  // Altura de cada canto acima do chão: a nuvem se desfaz antes de encostar, sem corte reto.
  vec3 dir_=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),cima=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  H=(c.y+dir_.y*q.x+cima.y*q.y-onde.y)/max(.16,r*.42);
  S=mat3(viewMatrix)*sun;
  // Perto demais da câmera some, senão vira um véu na tela toda.
  float perto=smoothstep(.8,2.9,-p.z);
  float some=smoothstep(0.,.045,t)*(1.-v)*(1.-v*.35);
  vec3 dir=normalize(c-cameraPosition);
  float contra=pow(max(0.,dot(dir,sun)),4.);
  vec3 luz=bounce*.86+keyLight*(.42+.40*contra)*(1.-jeito.w);
  Cor=vec4(vec3(.90,.62,.48)*luz,jeito.y*some*perto*(1.-smoothstep(130.,210.,-p.z)));
  gl_Position=projectionMatrix*p;
}`
const frag=/*glsl*/`
uniform sampler2D fields;
varying vec2 Q,T0;varying vec4 Cor;varying vec3 S;varying float H;
void main(){
  float r=dot(Q,Q);
  if(r>=1.)discard;
  vec4 a=texture2D(fields,T0),b=texture2D(fields,T0*2.7+.37);
  float nuvem=a.r*.60+b.g*.42+.13,n=smoothstep(.0+.44*r,.74+.08*r,nuvem);
  float f=(1.-r)*smoothstep(.0,1.,H);
  vec3 g=normalize(vec3(Q+(vec2(a.g,b.r)-.5)*1.5,.55));
  float lado=.5+.5*dot(g,S);
  gl_FragColor=vec4(Cor.rgb*(.62+.62*lado)*(.88+.30*(nuvem-.4)),sat1(Cor.a*f*n*1.9));
}`.replace('void main(){\n  float r','float sat1(float x){return clamp(x,0.,1.);}\nvoid main(){\n  float r')
export function criaPoeira(ctx,sombra){
  const {u,scene}=ctx,g=new T.InstancedBufferGeometry(),R=random(515)
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
  const at=['onde','anda','jeito'].map(n=>{const a=new T.InstancedBufferAttribute(new Float32Array(TOTAL*4),4).setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a})
  g.instanceCount=TOTAL
  u.poeira.value.w=0 // a poeira de roda que vem com o jogo sai; a daqui faz as duas coisas
  const seconds={value:0},mat=new T.ShaderMaterial({name:'Poeira',vertexShader:vert,fragmentShader:frag,
    uniforms:{seconds,sun:u.sun,keyLight:u.keyLight,bounce:u.bounce,fields:u.fields},transparent:true,depthWrite:false})
  const raiz=new T.Mesh(g,mat);raiz.name='Poeira';raiz.frustumCulled=false;raiz.layers.set(7);raiz.renderOrder=187;scene.add(raiz)
  let k=0,antes=-1,sujo=false,perto_=0
  const p=new T.Vector3(),anda=new WeakMap(),jato=new WeakMap(),teto=ctx.celular?200:TOTAL
  g.instanceCount=teto
  function sopra(t,d,l,vx,vy,vz,tam,forca,vida){
    roadPoint(d,l,.12,p)
    const i=k++%teto
    at[0].setXYZW(i,p.x,p.y,p.z,t);at[1].setXYZW(i,vx,vy,vz,vida);at[2].setXYZW(i,tam,forca,R(),sombra(d));sujo=true
  }
  function rastro(o,vel,t,dt,meu){
    const v=abs(vel);if(v<5)return
    const passo=meu?3.4:4.2,resto=(anda.get(o)??0)+v*dt
    let n=Math.floor(resto/passo);anda.set(o,resto-n*passo)
    if(n>3)n=3
    const h=heading(o.d),s=o.sign<0?-1:1,forca=clamp((v-4)/24,0,1),derrapa=min(1,abs(o.sideVel||0)*.22)
    // Jato de cada roda de trás: baixo, denso, abre pro lado.
    const pr=meu?.62:3.0,r2=(jato.get(o)??0)+v*dt;let m=min(6,Math.floor(r2/pr));jato.set(o,r2%pr)
    if(meu||abs(o.d-perto_)<70)while(m-->0)for(const q of [-1,1]){
      const emp=v*(.50+.22*R())*s,fora=q*(.7+R()*1.5+derrapa*1.4)+(o.sideVel||0)*.25,at0=1.55+R()*.35+R()*dt*v
      sopra(t-R()*dt,o.d-s*at0,o.l+q*.70,Math.sin(h)*emp+Math.cos(h)*fora,.25+R()*.75+derrapa*.5,-Math.cos(h)*emp+Math.sin(h)*fora,
        .46+R()*.36+derrapa*.25,(.50+.45*forca)*(1+.4*derrapa),1.1+R()*1.0)
    }
    while(n-->0){
      const j=(R()-.5),atras=2.2+R()*passo,emp=v*.10*s
      sopra(t-R()*dt,o.d-s*atras,o.l+j*1.7,Math.sin(h)*emp+(R()-.5)*1.6,.35+R()*.8+derrapa,-Math.cos(h)*emp+(R()-.5)*1.6,
        1.05+R()*.75+forca*.55+derrapa*.6,(meu?.22:.40)*(.35+.65*forca)*(1+.5*derrapa),2.3+R()*2.2+forca*1.2)
    }
  }
  return {
    raiz,
    update({s,tempo}){
      seconds.value=s.time
      let dt=s.time-antes
      if(antes<0||dt<0||dt>1.5){antes=s.time;at[1].array.fill(0);at[1].needsUpdate=true;k=0;return}
      if(dt<=0)return
      antes=s.time;dt=min(dt,.2);perto_=s.d
      rastro(s,s.vel,s.time,dt,true)
      for(const o of s.traffic)if(o.active&&!o.parked&&abs(o.d-s.d)<190)rastro(o,o.speed,s.time,dt,false)
      if(sujo){for(const a of at)a.needsUpdate=true;sujo=false}
    },
    solta(){raiz.removeFromParent();g.dispose();mat.dispose()}
  }
}
