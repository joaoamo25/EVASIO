// O estúdio da garagem: o carro de verdade do jogo numa plataforma girando, com luz de estúdio, piso polido e as
// cotas do desenho técnico no chão. Usa o mesmo WebGL do jogo e o mesmo verniz; o cenário da serra fica parado.
import * as T from 'three'
import {common} from './light.js'
import {Motor} from './motor.js'
import {arruma,baixaCarro,pinta} from './garagem.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const suave=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const FORA=()=>new T.Matrix4().makeScale(0,0,0).setPosition(9,9,9) // fora do mapa de sombra da serra

// As caixas de luz que o verniz reflete: uma grande no teto, dois tubos compridos ao lado e um rebatedor atrás.
const luzes=/*glsl*/`
float caixa(vec2 p,vec2 m,float b){vec2 d=abs(p)-m;return 1.-smoothstep(-b,b,max(d.x,d.y));}
vec3 ambiente(vec3 d){
  vec3 c=mix(vec3(.070,.075,.084),vec3(.150,.158,.172),smoothstep(-.05,.55,d.y));
  c=mix(c,vec3(.050,.053,.058),smoothstep(.02,-.35,d.y));
  if(d.y>.03){
    vec2 p=d.xz/d.y;
    c+=vec3(1.16,1.18,1.20)*caixa(p,vec2(.46,1.55),.10);
    c+=vec3(.92,.95,1.0)*caixa(vec2(abs(p.x)-1.62,p.y),vec2(.085,2.3),.045);
  }
  float l=max(.001,abs(d.x));
  vec2 w=vec2(d.z,d.y)/l;
  c+=(d.x<0.?vec3(.62,.66,.74):vec3(.80,.76,.70))*caixa(w-vec2(0.,.30),vec2(1.35,.075),.045);
  vec2 f=vec2(d.x,d.y)/max(.001,abs(d.z));
  c+=vec3(.55,.57,.60)*caixa(f-vec2(0.,.42),vec2(.62,.10),.07);
  return c;
}`
const parede=/*glsl*/`
vec3 fundo(vec3 d){
  float h=d.y;
  vec3 c=mix(vec3(.034,.037,.044),vec3(.122,.130,.145),exp(-abs(h+.03)*(h<-.03?2.6:4.6)));
  c+=vec3(.050,.055,.064)*exp(-h*h*5.)*exp(-d.x*d.x*2.);
  return c;
}`
const vDir='varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const vChao='varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'

const piso=parede+/*glsl*/`
varying vec3 vP;
uniform sampler2D espelho,numeros;
uniform mat4 espelhoVP;
uniform vec2 giro;        // seno e cosseno da plataforma
uniform vec4 corpo;       // frente, traseira, meia largura, brilho das cotas
uniform vec4 rodas;       // meia bitola, eixo de trás, eixo da frente, raio
uniform vec4 lados;       // de que lado vão as cotas: x, força, z, força
uniform vec3 tinta;
float faixa(float d,float m,float a){return 1.-smoothstep(m-a,m+a,abs(d));}
// Linha de cota: traço com vão pro número, setas nas pontas e linhas de chamada.
float cota(vec2 q,float a,float b,float vao,float a1){
  float w=.0042,m=.5*(a+b),dentro=step(a,q.y)*step(q.y,b);
  float k=faixa(q.x,w,a1)*dentro*step(vao,abs(q.y-m));
  float s=min(q.y-a,b-q.y);
  k=max(k,(1.-smoothstep(-a1,a1,abs(q.x)-s*.20))*step(0.,s)*step(s,.17));
  float c=min(abs(q.y-a),abs(q.y-b));
  k=max(k,faixa(c,w*.8,a1)*step(-.30,q.x)*step(q.x,.075));
  return k;
}
void main(){
  vec3 V=normalize(cameraPosition-vP);
  float r=length(vP.xz),a1=max(.0012,.75*fwidth(vP.x)+.75*fwidth(vP.z));
  vec2 q=vec2(giro.y*vP.x+giro.x*vP.z,-giro.x*vP.x+giro.y*vP.z); // no eixo do carro
  float claro=.70*exp(-r*r*.060)+.46*exp(-r*r*.012);
  vec3 c=vec3(.205,.214,.232)*claro+vec3(.016,.017,.020);
  // régua em volta da plataforma: um traço a cada 5 graus
  float g=atan(vP.z,vP.x)*57.29578,anel=r-3.20;
  c+=vec3(.20,.21,.23)*claro*faixa(anel,.006,a1);
  float t5=abs(fract(g/5.+.5)-.5)*5.*.01745*r,t30=abs(fract(g/30.+.5)-.5)*30.*.01745*r;
  c+=vec3(.20,.21,.23)*claro*max(faixa(t5,.0035,a1)*step(0.,anel)*step(anel,.055),faixa(t30,.005,a1)*step(0.,anel)*step(anel,.13));
  // sombra de contato
  vec2 meio=vec2(0.,.5*(corpo.x+corpo.y)),m=vec2(corpo.z-.24,.5*(corpo.y-corpo.x)-.30);
  vec2 dd=abs(q-meio)-m;
  float d=length(max(dd,0.))+min(max(dd.x,dd.y),0.);
  float sombra=mix(.055,1.,smoothstep(-.16,.62,d));
  for(int i=0;i<2;i++){
    vec2 e=vec2(abs(q.x)-rodas.x,q.y-(i==0?rodas.y:rodas.z));
    sombra*=mix(.30,1.,smoothstep(.0,.34,length(max(abs(e)-vec2(.10,.12),0.))));
  }
  float nv=max(0.,V.y),f=pow(1.-nv,4.);
  vec4 h=espelhoVP*vec4(vP,1.);
  vec2 uv=h.xy/h.w*.5+.5;
  float lod=1.35+2.1*smoothstep(0.,1.6,max(0.,d+.35));
  vec3 e=textureLod(espelho,uv,lod).rgb;
  c*=sombra;
  c+=e*(.20+.62*f)*mix(.55,1.,sombra);
  // cotas
  vec2 l=vec2((q.x-lados.x*(corpo.z+.40))*lados.x,q.y);
  float k=cota(l,corpo.x,corpo.y,.46,a1)*lados.y;
  float base=lados.z>0.?corpo.y+.44:corpo.x-.44;
  vec2 n=vec2((q.y-base)*lados.z,q.x);
  k=max(k,cota(n,-corpo.z,corpo.z,.44,a1)*lados.w);
  vec2 u=vec2(-(q.y-meio.y)*lados.x/.86+.5,.5-l.x/.215);
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)k=max(k,texture2D(numeros,vec2(u.x,.5+.5*u.y)).a*lados.y);
  u=vec2(q.x*lados.z/.80+.5,.5-n.x/.20);
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)k=max(k,texture2D(numeros,vec2(u.x,.5*u.y)).a*lados.w);
  c=mix(c,tinta*(.55+.45*claro),k*corpo.w);
  gl_FragColor=vec4(mix(c,fundo(-V),smoothstep(3.4,10.5,r)),1.);
}`
const revela=/*glsl*/`
varying vec2 uv0;
uniform sampler2D cena;
uniform vec2 px;
uniform float luz,tempo;
float ruido(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00584))));}
void main(){
  vec3 c=texture2D(cena,uv0).rgb;
  vec3 brilho=max(textureLod(cena,uv0,3.).rgb-.62,0.)*.16+max(textureLod(cena,uv0,4.6).rgb-.46,0.)*.22+max(textureLod(cena,uv0,6.).rgb-.32,0.)*.16;
  c+=brilho;
  vec2 o=uv0-.5;
  c*=1.05-.62*dot(o,o);
  c*=luz;
  c+=(ruido(gl_FragCoord.xy+tempo)-.5)*.010;
  gl_FragColor=vec4(c,1.);
}`

export class Estudio{
  constructor(game){
    const r=this.r=game.r
    this.game=game
    const meio=r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float')?T.HalfFloatType:T.UnsignedByteType
    // caixa de luz para o verniz, feita uma vez só
    this.cubo=new T.WebGLCubeRenderTarget(256,{type:meio,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    const cx=new T.Mesh(new T.BoxGeometry(8,8,8),new T.ShaderMaterial({side:T.BackSide,vertexShader:vDir,fragmentShader:luzes+'varying vec3 vP;void main(){gl_FragColor=vec4(ambiente(normalize(vP)),1.);}'}))
    const cena=new T.Scene();cena.add(cx)
    this.forra=()=>{new T.CubeCamera(.1,30,this.cubo).update(r,cena)}
    const n=v=>({value:v}),longe=()=>new T.Vector4(1e4,0,1e4,0)
    this.u={...game.u,probe:n(this.cubo.texture),probeAntes:n(this.cubo.texture),probeOnde:n(new T.Vector4(0,1.2,0,1)),probeAntesOnde:n(new T.Vector4(0,1.2,0,1)),sun:n(V(.42,.83,.36).normalize()),keyLight:n(V(.98,.97,.95)),bounce:n(V(.44,.455,.48)),mist:n(V(.09,.095,.105)),
      noite:n(0),dusk:n(0),under:n(0),damp:n(0),rain:n(0),rainCloud:n(0),forest:n(0),odometer:n(0),passId:n(0),clock:n(0),sight:n(1e6),rangeShift:n(0),
      contorno:n(V()),farol:n(0),lataria:n(0),postes:n(new T.Vector4(32,5,7,0)),shadeVP:n(FORA()),shadeLastVP:n(FORA()),shadeHistory:n(0),playerPos:n(V()),playerDir:n(V(0,0,-1)),eyePos:n(V()),brakePower:n(0),lampsOn:n(.8),
      cars:n(Array.from({length:6},longe)),sirens:n(Array.from({length:4},longe))}
    this.cena=new T.Scene()
    this.camera=new T.PerspectiveCamera(27,1.6,.1,80)
    this.reflexo=new T.PerspectiveCamera()
    this.prato=new T.Group()
    this.fundo=new T.Mesh(new T.SphereGeometry(40,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:vDir,fragmentShader:parede+'varying vec3 vP;void main(){gl_FragColor=vec4(fundo(normalize(vP)),1.);}'}))
    this.fundo.renderOrder=-90
    this.tela=document.createElement('canvas');this.tela.width=1024;this.tela.height=512
    this.numeros=new T.CanvasTexture(this.tela);this.numeros.anisotropy=8
    this.espelho=new T.WebGLRenderTarget(2,2,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.alvo=new T.WebGLRenderTarget(2,2,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.p={espelho:n(this.espelho.texture),numeros:n(this.numeros),espelhoVP:n(new T.Matrix4()),giro:n(new T.Vector2(0,1)),corpo:n(new T.Vector4(-2.2,2.2,.95,1)),rodas:n(new T.Vector4(.8,1.3,-1.2,.34)),lados:n(new T.Vector4(1,0,1,0)),tinta:n(V(.95,.74,.09))}
    this.chao=new T.Mesh(new T.CircleGeometry(24,64).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:this.p,vertexShader:vChao,fragmentShader:piso}))
    this.cena.add(this.fundo,this.chao,this.prato)
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
    this.f={cena:n(this.alvo.texture),px:n(new T.Vector2()),luz:n(0),tempo:n(0)}
    this.filme=new T.Mesh(g,new T.ShaderMaterial({uniforms:this.f,depthTest:false,depthWrite:false,vertexShader:'varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:revela}))
    this.filme.frustumCulled=false
    this.plana=new T.OrthographicCamera(-1,1,1,-1,.1,10)
    this.angulo=2.5;this.alto=.17;this.impulso=0;this.parado=0;this.luz=0;this.desvio=0;this.zoom=1
    this.quieto=matchMedia('(prefers-reduced-motion: reduce)')
    this.pedido=0
  }
  // Troca o carro da plataforma. A luz apaga, o próximo entra e ela acende. Quem pede por último ganha.
  async mostra(id,cor){
    const vez=++this.pedido
    if(this.id===id){this.pinta(cor);return true}
    const {cheio,leve}=await baixaCarro(id)
    if(vez!==this.pedido)return false
    this.troca={id,cheio,leve:leve||null,cor}
    if(!this.motor)this.entra()
    return true
  }
  entra(){
    const {id,cheio,leve,cor}=this.troca;this.troca=null
    this.tira()
    this.id=id
    const m=this.motor=new Motor(cheio,this.u,common,cor.hex,this.game.data?.[0])
    const e=this.vulto=leve?new Motor(leve,this.u,common,cor.hex):null
    for(const c of [m,e])if(c){
      c.params.coatState?.value.set(0,0,0,0);c.params.sillState?.value.set(0,0,0)
      c.pose(.35,.30,0,0,0,.10,.55,0,.35)
      this.prato.add(c)
    }
    this.pinta(cor)
    cheio.body.computeBoundingBox()
    const b=cheio.body.boundingBox
    // Largura da lataria, sem os espelhos: mede só abaixo da linha do vidro.
    let meia=0
    const p=cheio.body.attributes.position.array
    for(let i=0;i<p.length;i+=3)if(p[i+1]<.72&&p[i]>meia)meia=p[i]
    this.p.corpo.value.set(b.min.z,b.max.z,meia,1)
    this.p.rodas.value.set(cheio.offset,cheio.rear,cheio.front,cheio.radius)
    this.medidas={comprimento:Math.round((b.max.z-b.min.z)*1000),largura:Math.round(meia*2000),altura:Math.round(b.max.y*1000),entre:Math.round((cheio.rear-cheio.front)*1000)}
    this.prato.position.z=0
    this.escreve()
    this.luz=0
    arruma(this.game,id)
    this.onTroca?.(id,this.medidas)
  }
  escreve(){
    const c=this.tela.getContext('2d'),mm=v=>String(v).replace(/(\d)(\d{3})$/,'$1 $2')
    c.clearRect(0,0,1024,512);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
    c.font='400 186px Michroma,Fuga,sans-serif'
    c.fillText(mm(this.medidas.comprimento),512,132,960);c.fillText(mm(this.medidas.largura),512,388,960)
    this.numeros.needsUpdate=true
  }
  pinta(cor){this.cor=cor;for(const c of [this.motor,this.vulto])if(c)pinta(c,cor);if(this.troca)this.troca.cor=cor}
  tira(){
    for(const c of [this.motor,this.vulto])if(c){c.removeFromParent();c.material.dispose()}
    this.motor=this.vulto=null
  }
  arrasta(dx,dy){this.angulo+=dx*.0085;this.impulso=dx*.0085*60;this.alto=Math.min(.62,Math.max(.045,this.alto+dy*.004));this.parado=0}
  // Direcional da direita: velocidade em vez de distância.
  empurra(x,y,dt){if(!x&&!y)return;this.angulo+=x*dt*2.6;this.alto=Math.min(.62,Math.max(.045,this.alto+y*dt*.9));this.impulso=0;this.parado=0}
  desenha(agora){
    const {r,camera:c}=this,dt=Math.min(.1,Math.max(0,(agora-(this.antes??agora))/1000));this.antes=agora
    if(this.troca){this.luz-=dt*5.5;if(this.luz<=0)this.entra()}
    else this.luz=Math.min(1,this.luz+dt*1.7)
    if(!this.motor)return false
    if(!this.forrado){this.forrado=true;this.forra()}
    this.parado+=dt
    if(this.parado>.05){this.angulo+=this.impulso*dt;this.impulso*=Math.exp(-dt*4)}
    if(!this.quieto.matches)this.angulo+=dt*.26*suave(1.6,3.4,this.parado)
    // plataforma
    const a=this.angulo,s=Math.sin(a),k=Math.cos(a)
    this.prato.rotation.y=-a
    this.u.playerDir.value.set(s,0,-k)
    this.p.giro.value.set(s,k)
    // câmera
    const w=r.domElement.width,h=r.domElement.height,ar=w/h
    const raio=9.1*Math.max(1,1.62/ar)*(1+.05*(1-suave(0,1,this.luz)))*this.zoom
    c.aspect=ar;c.fov=27
    c.position.set(0,.52+Math.sin(this.alto)*raio,Math.cos(this.alto)*raio)
    c.lookAt(0,.52,0)
    if(this.desvio||this.sobe)c.setViewOffset(ar,1,-this.desvio*ar,this.sobe||0,ar,1);else c.clearViewOffset()
    c.updateProjectionMatrix();c.updateMatrixWorld()
    this.u.eyePos.value.copy(c.position)
    // cotas do lado de quem olha, apagando na virada
    const cx=s*1,cz=k*1 // olho no eixo do carro
    this.p.lados.value.set(cx>=0?1:-1,suave(.34,.60,Math.abs(cx)),cz>=0?1:-1,suave(.62,.84,Math.abs(cz)))
    // reflexo no piso
    const m=this.reflexo
    m.position.set(c.position.x,-c.position.y,c.position.z)
    m.up.set(0,-1,0).applyQuaternion(c.quaternion);m.up.set(0,1,0)
    m.lookAt(0,-.52,0)
    m.projectionMatrix.copy(c.projectionMatrix)
    m.updateMatrixWorld()
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert()
    this.p.espelhoVP.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
    const ew=Math.max(2,w>>1),eh=Math.max(2,h>>1)
    if(this.espelho.width!==ew||this.espelho.height!==eh)this.espelho.setSize(ew,eh)
    if(this.alvo.width!==w||this.alvo.height!==h)this.alvo.setSize(w,h)
    const cor=r.getClearColor(this.guarda??=new T.Color()).getHex(),info=r.info
    info.reset()
    r.setClearColor(0)
    this.chao.visible=this.fundo.visible=false
    this.motor.visible=!this.vulto;if(this.vulto)this.vulto.visible=true
    r.setRenderTarget(this.espelho);r.render(this.cena,m)
    this.chao.visible=this.fundo.visible=this.motor.visible=true;if(this.vulto)this.vulto.visible=false
    r.setRenderTarget(this.alvo);r.render(this.cena,c)
    r.setRenderTarget(null)
    this.f.px.value.set(1/w,1/h);this.f.luz.value=suave(0,1,this.luz);this.f.tempo.value=agora%97
    r.render(this.filme,this.plana)
    r.setClearColor(cor)
    return true
  }
  // Saiu da garagem: devolve a memória de vídeo das telas e do carro em exposição.
  solta(){this.pedido++;this.antes=this.troca=undefined;this.tira();this.id=null;this.espelho.setSize(2,2);this.alvo.setSize(2,2)}
}
