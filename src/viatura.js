// Viatura: giroflex no teto, letreiro nas portas e a luz que bate na estrada toda (uniform sirens, em light.js).
import * as T from 'three'
import {roadPoint} from './route.js'

const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const roof={3:[1.475,.98],4:[1.655,1.045]}
// Barra do teto: um lampejo por lado, no mesmo compasso da luz de cena.
export function flash(time){
  if(calm?.matches)return {red:.45,blue:.45,side:1,on:.45}
  const x=(time*1.2)%1,half=x*2%1,on=half>.16&&half<.80?1:.05
  return {red:x<.5?on:.04,blue:x>=.5?on:.04,side:x<.5?1:-1,on}
}
// A luz que toma a cena e a borda da tela pulsa devagar: no total 2,4 pulsos por segundo, sem estrobo.
// Acima de 3 por segundo em área grande há risco pra quem tem epilepsia fotossensível. Todas no mesmo compasso.
export function wave(time){
  if(calm?.matches)return {red:.3,blue:.3,side:-1,on:.34}
  const x=(time*1.2)%1,p=Math.sin(Math.PI*(x*2%1)),on=.10+.90*p*p
  return {red:x<.5?on:0,blue:x>=.5?on:0,side:x<.5?1:-1,on}
}
const vertex=`varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
let shared
function kit(){
  if(shared)return shared
  const bar=new T.BoxGeometry(1.16,.092,.27,12,1,1),p=bar.attributes.position
  for(let i=0;i<p.count;i++){const e=Math.abs(p.getX(i))/.58;p.setZ(i,p.getZ(i)*(1-.16*e*e)+.04*e*e);if(p.getY(i)>0)p.setX(i,p.getX(i)*.985)}
  bar.computeVertexNormals()
  const c=document.createElement('canvas');c.width=1024;c.height=192
  const x=c.getContext('2d');x.fillStyle='#fff';x.font='italic 900 176px "Arial Black",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('POLÍCIA',512,102,990)
  const map=new T.CanvasTexture(c);map.anisotropy=8
  const g=document.createElement('canvas');g.width=g.height=128
  const y=g.getContext('2d'),r=y.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.09,'rgba(255,255,255,.72)');r.addColorStop(.32,'rgba(255,255,255,.16)');r.addColorStop(1,'rgba(255,255,255,0)');y.fillStyle=r;y.fillRect(0,0,128,128)
  return shared={bar,map,glow:new T.CanvasTexture(g),door:new T.PlaneGeometry(1.34,.25)}
}
const keepTag={blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,transparent:true,depthWrite:false}
export function dress(car,variant){
  if(car.police)return car.police
  const k=kit(),[top,wide]=roof[variant]||roof[3],root=new T.Group(),u={flash:{value:new T.Vector2()}}
  const bar=new T.Mesh(k.bar,new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:`
    varying vec3 vP,vN;uniform vec2 flash;
    void main(){
      float x=abs(vP.x);bool red=vP.x<0.;
      float cell=smoothstep(.0,.05,abs(fract(x*7.2)-.5)*2.-.08);
      float mid=1.-smoothstep(.085,.10,x);
      float on=red?flash.x:flash.y;
      vec3 lens=red?vec3(.30,.012,.010):vec3(.012,.05,.34);
      vec3 hot=red?vec3(1.,.13,.08):vec3(.16,.42,1.);
      vec3 c=lens*(.35+.65*vN.y)+hot*on*(.55+1.1*cell);
      c+=vec3(1.)*pow(on,3.)*.42*cell;
      c=mix(c,vec3(.02),mid);
      if(vP.y<-.034)c=vec3(.012);
      gl_FragColor=vec4(c,.78);
    }`}))
  bar.position.set(0,top+.04,.12)
  root.add(bar)
  const ink=new T.MeshBasicMaterial({map:k.map,color:0x07090c,...keepTag,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor})
  for(const s of [-1,1]){
    const m=new T.Mesh(k.door,ink);m.position.set(s*(wide+.012),.735,.30);m.rotation.y=s*Math.PI/2;m.renderOrder=2;root.add(m)
  }
  const glows=[]
  for(const [x,color] of [[-.36,0xff2414],[.36,0x2f6bff]]){
    const m=new T.Sprite(new T.SpriteMaterial({map:k.glow,color,...keepTag,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor}))
    m.position.set(x,top+.07,.12);m.scale.setScalar(2.5);m.renderOrder=6;root.add(m);glows.push(m)
  }
  root.traverse(o=>o.layers.set(5))
  car.shell.add(root)
  return car.police={root,u,glows}
}
// Com o jogo parado no menu o relógio da cena não anda, mas o giroflex sim.
const clock=s=>s.chase?.clock??s.time
export function pulse(car,t,s,dead){
  const time=clock(s)
  const p=car.police
  if(!p)return
  p.root.visible=!!t.cop
  if(!t.cop)return
  const f=dead?{red:.02,blue:.02}:flash(time)
  p.u.flash.value.set(f.red,f.blue)
  p.glows[0].material.opacity=f.red;p.glows[1].material.opacity=f.blue
}
const point=new T.Vector3()
// As quatro viaturas mais próximas iluminam o cenário, mesmo as que estão fora da câmera.
export function sirens(u,s){
  const slots=u.sirens.value,c=s.chase
  let n=0
  if(c)for(const t of c.cops.slice().sort((a,b)=>Math.abs(a.d-s.d)-Math.abs(b.d-s.d))){
    if(n>=slots.length||!t.active||t.wrecked&&t.wreckTime>2.5||Math.abs(t.d-s.d)>150)continue
    const f=wave(clock(s))
    roadPoint(t.d,t.l,1.72,point)
    slots[n++].set(point.x,point.y,point.z,f.side*f.on)
  }
  while(n<slots.length)slots[n++].set(1e4,0,1e4,0)
}
