import * as T from 'three'
import {attachAero} from './aero.js'
import {attachFlex} from './flex.js'
import {setupArm,moveArm} from './wishbone.js'
import {designFor,gridDesign,liveryShader} from './livery.js'
import {localVehicles} from './fleet.js'
import {rebatiza} from './letreiros.js'
import {LENGTH} from './route.js'
import {binary} from './asset.js'
import {prepareCalipers,attachCalipers} from './calipers.js'
import {attachRolling,rollingVertex,rollingFragment} from './rolling.js'
import {selectRims} from './rim.js'
import {setup} from './fichas.js'
import {attachCabin,glazing} from './glazing.js'

export const lineup = [
  {year:'2026', type:'Twin-turbo flat six', tint:5},
  {year:'2026', type:'Naturally aspirated V10', tint:1},
  {year:'1982', type:'Turbocharged V6', tint:3},
].map((c,i)=>{const {name,power,weight,speed,grip,edge}=setup[i];return {name,...c,power,weight,speed,grip,edge}}) // números: fichas.js
export const colours=[
  ['Titanium','#626a76'],['Vermilion','#ab1e0a'],['Giallo','#f2a218'],['Alpine','#0e5148'],
  ['Porcelain','#d6d3cc'],['Midnight','#15191f'],['Riviera','#184e8a'],['Barolo','#6f1223'],
]
export function paint(p){
  const rgb=typeof p==='string'?p:colours[p][1]
  return new T.Color(rgb).convertLinearToSRGB()
}
// O carro do jogador é o cupê do Escala, esculpido em código (ver carro/). Os demais vêm da base.
// Quem entrega o carro do jogador é a garagem (garagem.js): dono.abre() devolve {cheio, leve}.
export const dono={abre:null}
export const ownCar=async(lite=false)=>{const c=await dono.abre();return lite?c.leve:c.cheio}
export async function vehicleData(id,lite=false,own=''){
  if(id===0&&!lite&&dono.abre)return ownCar()
  const res=await binary('./models/'+(own||id)+(lite?'-lite':'')+'.car')
  if(!res.ok) throw Error('Vehicle '+id+' unavailable')
  return lerCarro(await res.arrayBuffer(),{id,lite,own,label:localVehicles[id-3]??lineup[id]?.name})
}
export function lerCarro(buf,{id=0,lite=false,own='',label}={}){
  if(new Uint32Array(buf,0,1)[0]!==0x31525453) throw Error('Invalid vehicle data')
  const [offset,radius,frontRadius,rear,front,tail]=new Float32Array(buf,4,6)
  let p=28
  function group(){
    const [n,i]=new Uint32Array(buf,p,2);p+=8
    const v=new Int16Array(buf,p,n*8);p+=n*16
    const idx=new Uint32Array(buf,p,i);p+=i*4
    const g=new T.BufferGeometry()
    const pos=new Float32Array(n*3), normal=new Int16Array(n*3), surface=new Uint8Array(n*2)
    for(let k=0;k<n;k++){
      for(let j=0;j<3;j++){
        pos[k*3+j]=v[k*8+j]/12000
        normal[k*3+j]=v[k*8+j+3]
      }
      surface[k*2]=v[k*8+6];surface[k*2+1]=v[k*8+7]
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
    g.setAttribute('finish',new T.BufferAttribute(surface,2))
    g.setIndex(new T.BufferAttribute(idx,1))
    g.computeBoundingSphere()
    return g
  }
  const variant=id
  const corpo=group(),body=lite&&!own?rebatiza(corpo,variant):corpo
  return prepareCalipers({id:id%3,own:!!own,variant,label,lite,offset,radius,frontRadius,rear,front,tail,body,wheel:group()})
}
const vertexShader=/*glsl*/`
varying vec3 vLocal,vWorld,vNormal,vFace;
varying vec2 vFinish;
attribute vec2 finish;
#ifndef LITE
uniform vec3 playerDir,playerPos;
#endif
${rollingVertex}
void main(){
  vLocal=position;
  vFace=normal;
  vNormal=mat3(modelMatrix)*normal;
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  wheelFrame(vWorld);
  vFinish=finish*vec2(1.,1./255.);
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`
const fragmentShader=/*glsl*/`
${liveryShader}
uniform vec3 paintRGB,segunda,tunnelHue;
uniform float odometer,damp,rain;
uniform sampler2D beads;
uniform samplerCube probe,probeAntes;
uniform vec4 probeOnde,probeAntesOnde; // de onde cada captura foi feita; w da primeira: quanto a nova já entrou
// Reflexo do cenário. As duas últimas capturas se misturam enquanto a próxima é feita, cada uma corrigida pelo quanto o carro
// andou desde ela. Esfera, e não caixa: na quina da caixa toda linha reta quebrava.
float alcance(vec3 rel,vec3 R,float r){
  float b=dot(rel,R);
  return -b+sqrt(max(.01,b*b-dot(rel,rel)+r*r));
}
vec4 macia(samplerCube mapa,vec3 dir,float blur,float macio){
  if(macio<=0.)return textureCube(mapa,dir,blur);
  // Vidro quase plano amplia o mapa: quatro leituras em losango apagam o quadriculado e a escada.
  vec3 t=normalize(cross(dir,abs(dir.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(dir,t);
  return .25*(textureCube(mapa,dir+(t*.38+b*.92)*macio,blur)+textureCube(mapa,dir+(b*.38-t*.92)*macio,blur)+
              textureCube(mapa,dir-(t*.38+b*.92)*macio,blur)+textureCube(mapa,dir-(b*.38-t*.92)*macio,blur));
}
// O céu fica parado em relação ao carro; copa, poste e prédio passam. O alfa do cubo diz qual é qual.
vec3 captura(samplerCube mapa,vec3 rel,vec3 R,float blur,float macio){
  float perto=mix(42.,12.5,smoothstep(.04,.42,abs(R.y)));
  vec4 o=macia(mapa,normalize(rel+R*alcance(rel,R,perto)),blur,macio);
  vec4 c=textureCube(mapa,normalize(rel*.02+R),blur);
  float coisa=smoothstep(.12,.62,o.a);
  // Se atrás da coisa só tem mais coisa, a leitura de perto serve de fundo.
  return mix(mix(c.rgb,o.rgb,smoothstep(.2,.8,c.a)),o.rgb,coisa);
}
vec3 refletido(vec3 P,vec3 R,float blur,float macio){
  vec3 c=captura(probe,P-probeOnde.xyz,R,blur,macio);
  if(probeOnde.w<.999)c=mix(captura(probeAntes,P-probeAntesOnde.xyz,R,blur,macio),c,probeOnde.w);
  return c;
}
uniform float brake, lamps, interiorShade, reverse;
#ifdef LITE
uniform vec4 mirrorLamps;
#endif
#ifndef LITE
uniform vec4 coatState;
uniform float surfaceTag;
uniform vec3 sillState;
uniform vec4 cars[6];
uniform vec3 axes[6];
#endif
uniform vec3 contorno;
uniform int lataria;
varying vec3 vLocal,vWorld,vNormal,vFace;
varying vec2 vFinish;
${rollingFragment}
${glazing}
float pow5(float t){float q=t*t;return q*q*t;}
vec3 finishColor(int m){
  if(m==0)return paintRGB;
  if(m==1)return vec3(.025,.038,.049);
  if(m==2)return vec3(.032,.035,.042);
  if(m==3)return vec3(.021,.022,.026);
  if(m==4)return vec3(.38,.395,.427);
  if(m==5)return vec3(.58,.584,.589);
  if(m==6)return vec3(.072,.071,.074);
  if(m==7)return vec3(.39,.009,.023);
  if(m==8 || m==9)return vec3(.54,.014,.028);
  if(m==10)return vLocal.z< -1.38&&wheelFinish.w<2.5?vec3(.143,.174,.198):vec3(.74,.81,.94);
  if(m==11)return vec3(.91,.891,.813);
  if(m==12)return vec3(.02,.197,.54);
  if(m==13)return vec3(.95,.634,.038);
  if(m==14)return vec3(.053,.056,.064);
  if(m==15)return vWheel.x>=0.&&coachFinish.z>.5?forgedRim(coachFinish.z):vec3(.126,.14,.164);
  if(m==16)return vec3(.74,.053,.015);
  if(m==17)return vec3(.23,.22,.21);
  if(m==18)return vec3(.092,.091,.088);
  if(m==19)return vec3(.018,.021,.023);
  if(m==20)return vec3(.39,.357,.293);
  if(m==21)return vec3(.0,.262,.071); // verde da bandeira na placa
  if(m==22)return vec3(.86,.872,.89); // emblema cromado
  if(m==23)return vec3(.014,.0145,.017); // segunda cor da pintura (preto brilhante)
  return vec3(.11);
}
void main(){
  vec3 P=vWorld,V=normalize(cameraPosition-P);
  vec3 N=normalize(vNormal);
  if(dot(N,V)<0.)N*=-1.;
  float occ=vFinish.y;
  int m=int(vFinish.x+.5);
  // 23: a segunda cor de lataria dos carros de dois tons. Mesmo verniz, outra tinta.
  bool dois=m==23;
  if(dois)m=0;
  vec3 base=dois?segunda:finishColor(m);
  #ifdef LITE
    // The light forging uses a single strip across the spoke instead
    // of separate machined and painted faces. Keep the steel disc bare.
    if(vWheel.x>=0.&&coachFinish.z>.5&&(m==4||(m==17&&vLocal.x>.1)))
      base=mix(base,forgedRim(coachFinish.z),.59);
  #endif
  if(m==0&&coachFinish.x>.5)base=racingPaint(base,vLocal);
  float satin=float(m==0&&coachFinish.y==1.);
  float nacre=float(m==0&&coachFinish.y==2.);
  float clear=float(m==0||m==1||m==2||m==7||m==14||m==23);
  float metal=float(m==4||m==5||m==15||m==17||m==22);
#ifndef LITE
  if(vWheel.x>=0.){
    // Keep an anodised finish on the Strale spokes and Falco centre lock.
    // A selected wheel colour also tints the machined flats between the
    // boss and the turned lip, leaving the hardware in its native finish.
    if(m==13||m==16)metal=.59;
    if(coachFinish.z>.5&&(m==13||m==4||(m==17&&vLocal.x>.1))){
      float rr=dot(vLocal.yz,vLocal.yz);
      if(rr>.00436&&rr<sq(wheelFinish.x-.011))
        base=mix(forgedRim(coachFinish.z),vec3(.649,.668,.691),.178);
    }
  }
#endif
  float matte=float(m==3||m==6||m==11||m==12||(m>=18&&m!=22&&m!=23));
  float shade=surfaceLight(P,N);
  vec3 H=normalize(V+sun);
  float sparkle=0.,drip=0.,film=0.,streak=0.;
  float varnish=float(m==0||m==23);
  float glass=float(m==1);
  vec3 microN=N;
#ifdef LITE
  // The main pass can resolve droplets on a car one lane away. Read
  // the existing capillary field once, fading out before it aliases.
  // Explicit LOD keeps silhouettes and the edges of paint decals stable.
  vec3 range=P-cameraPosition;
  float dist2=dot(range,range);
  if(passId<.5&&dist2<196.&&(m==0||m==1)){
    vec3 axis=abs(vFace);
    vec2 tex=axis.y>max(axis.x,axis.z)?vLocal.xz:axis.x>axis.z?vLocal.zy:vLocal.xy;
    float closeUp=1.-smoothstep(42.,196.,dist2);
    vec4 d=textureLod(beads,tex*.672,.5*log2(max(1.,dist2)));
    float moisture=sat(.78*damp+.54*rain);
    drip=closeUp*moisture*smoothstep(.183,.75,d.b);
    vec3 tangent=cross(N,abs(N.y)<.8?vec3(0,1,0):vec3(0,0,1));
    vec2 slope=(d.rg-.5)*(.762*drip);
    N=normalize(N+tangent*slope.x+cross(N,tangent)*slope.y);
    base*=1.+closeUp*(d.a-.5)*.084-.092*drip;
    sparkle=.026*drip*(.32+.68*shade);
  }
#else
  vec3 axis=abs(normalize(vFace));
  vec2 tex=vLocal.xy;
  if(axis.y>max(axis.x,axis.z))tex=vLocal.xz;
  else if(axis.x>axis.z)tex=vLocal.zy;
  // The capillary field is in metres. Only a few millimetre-size drops
  // should stay resolved when the side panels fill the frame. Let the
  // smaller ones join the varnish at their actual projected pixel size.
  vec4 d=texture2D(beads,tex*.899,-.096);
  vec4 textureGrain=texture2D(fields,tex*vec2(1.82,.74)+.235);
  vec4 splatter=texture2D(fields,tex*vec2(6.94,1.58));
  float noise=d.a-.5;
  float layer=smoothstep(.03,.46,N.y+.16);
  float drops=smoothstep(.082,.637,d.b)*smoothstep(.067,.81,d.b*2.04);
  float buildup=clamp(.188+textureGrain.g+.33*splatter.r,.251,1.);
  float moisture=coatState.x;
  float stream=coatState.w;
  float beadRoof=1.-smoothstep(.76,1.35,vLocal.y)*.276*sillState.z;
  float moving=stream*glass*smoothstep(.193,.747,splatter.g)*smoothstep(.29,.571,textureGrain.r);
  float cling=(.521+.469*layer)*(.862+.138*textureGrain.r)-.089*glass;
  drip=min(.934,drops*moisture*clear*cling*buildup*beadRoof+.115*moving);
  vec3 Tn=normalize(cross(N,abs(N.y)<.8?vec3(0,1,0):vec3(0,0,1)));
  vec3 B=cross(N,Tn);
  vec2 slope=(d.rg-.5);
  vec2 warp=slope*drip*1.574;
  float nlBase=max(0.,dot(H,N));
  microN=normalize(N+warp.x*Tn+warp.y*B);
  vec2 peel=(textureGrain.rb-.5)*.0046+vec2(noise,-noise)*.0071;
  N=normalize(N+(peel.x*Tn+peel.y*B)*varnish);
  float dirtMask=(1.-smoothstep(.15,.83,vLocal.y+textureGrain.r*.127))*(.5+.5*axis.z);
  film=smoothstep(.32,.731,textureGrain.b*.46+splatter.g*.64+noise*.741)*dirtMask;
  streak=smoothstep(.348,.76,textureGrain.r*.57+splatter.g*.78)*dirtMask;
  base*=1.+noise*(.068+.12*float(m==6))-.041*drip;
  if(m==14){
    vec2 weave=tex*172.;
    vec2 a=fract(weave),k=floor(weave);
    float strand=mod(k.x+k.y,2.)<.5?a.x:a.y;
    base*=.98+.263*strand-.308*strand*strand*strand;
  }
  sparkle=(.43*pow(nlBase,112.)+.026)*noise*clear;
#endif
  float nv=sat(dot(N,V)),nl=max(0.,dot(N,sun));
  float f=pow5(1.-nv);
  vec3 R=reflect(-V,N);
  float blur=m==6||m==3||(m>=18&&m!=22&&m!=23)?3.5:m==22?1.9:m==15?1.64:m==0||m==23?.07+3.26*satin:0.;
#ifndef LITE
  if(vWheel.x>=0.&&metal>.5){
    float grain=m==17&&vLocal.x<.051?3.73:.92;
    blur=max(blur,grain+1.41*vWheel.x);
  }
#endif
  // The interference tint of pearl is strongest on grazing panels.
  if(nacre>.5){
    base+=mix(vec3(.016,.004,-.011),vec3(.049,.109,.19),pow(1.-nv,1.56))*(.673+nl*.327);
    sparkle*=2.373;
  }
  // Vidro: leitura macia e um pouco desfocada. Pintura e metal continuam com o desfoque próprio.
  vec3 env=refletido(P,R,m==1?.55:blur,m==1&&lataria>0?.0085:0.);
  float envY=dot(env,vec3(.317,.569,.114));
  // Clearcoat reflects light independently from the coloured layer below it.
  float spec=.041+.20*clear+.508*metal;
  if(m==0||m==23)spec=.306+.057*damp-.158*satin+.031*nacre;
  if(m==1)spec=.591;
#ifndef LITE
  // Only the four bonded window groups. The headlight lenses and
  // reversing camera use the same material tag beyond these limits.
  bool windowPane=m==1&&vLocal.y>.73&&vLocal.z> -1.32&&vLocal.z<1.69;
  float transmission=1.;
  if(windowPane){
    // Measure against the side rail in rest space. Denting the glass
    // changes specular normals while its tint stays with the pane.
    float door=step(cabinRail.x-.102,abs(vLocal.x)+cabinRail.y*(vLocal.y-1.));
    float rear=(1.-door)*step(.30,vLocal.z);
    // Vidro com película: por dentro escurece, por fora devolve o céu, a copa e o prédio que passam.
    transmission=.56-.10*door-.12*rear;
    spec=.335+.03*damp+.055*door+.045*rear;
  }
#endif
  if(m==5)spec=.836;
  if(m==7)spec=.176;
  float coat=mix(spec,1.-matte*.79,f);
  vec3 ambient=ambientLight(N,P)*(1.-.081*forest);
  float ndh=sat(dot(N,H));
  vec3 lit=base*(ambient+keyLight*nl*shade);
  if(m==0||m==23)lit*=.673+.246*nv+.148*nl;
  vec3 reflection=max(vec3(.0),(env-.227)*1.266+.217)*(1.09+.227*f);
  if(noite>.4)reflection=env*(1.55+.3*f);
  vec3 color=lit*(1.-.59*coat)+reflection*coat;
#ifndef LITE
  if(windowPane)color=mix(cabinView(vLocal,V,reflection,shade)*transmission,
                          mix(vec3(dot(reflection,vec3(.3,.59,.11))),reflection,.74)*vec3(.97,.99,1.),coat);
#endif
  color+=sparkle*(1.-.9*noite);
  if(clear+metal>.5){
    color+=sirenGloss(N,V,P)*(.35+.65*coat);
    if(contorno.b>0.){
      // Luz de borda: a faixa clara do horizonte e a lua, vistas no verniz. É ela que desenha a silhueta.
      float faixa=smoothstep(-.03,.07,R.y)*(1.-smoothstep(.09,.52,R.y));
      float alto=smoothstep(.30,1.,R.y);
      float lado=.55+.45*dot(R,vec3(sun.x,0.,sun.z));
      float mata=1.-.42*forest*(1.-.5*noite);
      // O que se espelha é a beira da estrada: copa, vão, poste. Por isso a faixa é recortada e corre com o carro.
      vec3 rel=P-playerPos;
      float passo=odometer+dot(rel,playerDir)+dot(R,playerDir)*(8.5/max(.12,length(R.xz-playerDir.xz*dot(R.xz,playerDir.xz))));
      float recorte=.86;
      if(lataria>0){
        vec3 beira=textureLod(fields,vec2(passo*.0125,R.y*.23+.31),1.2).rgb;
        recorte=.42+1.05*smoothstep(.38,.62,beira.g*.6+beira.b*.4);
      }
      color+=contorno*(coat*(faixa*lado*recorte*1.42+alto*.13)+f*.50*recorte)*mata*(1.-under)*(1.-.62*satin);
      if(postes.w>0.){
        vec3 luz=rel+R*(postes.z/max(.05,R.y));
        float px=abs(abs(dot(luz,vec3(-playerDir.z,0.,playerDir.x)))-postes.y);
        float pd=odometer+dot(luz,playerDir);
        pd=abs(mod(pd+.5*postes.x,postes.x)-.5*postes.x);
        color+=posteCor.rgb*postes.w*coat*smoothstep(.05,.30,R.y)*(1.7*exp(-px*1.5-pd*1.1)+.30*exp(-px*.42-pd*.30))*(1.-under);
      }
    }
#ifndef LITE
    // Sobra de luz do céu na tinta: a cor do carro tem que chegar em quem joga, clara ou escura.
    color+=base*contorno*(.30+.34*sat(N.y))*(1.-under);
    if(lataria>0&&noite>.4){
      // Farol das viaturas batendo na traseira de quem foge.
      vec3 acesa=vec3(0.);
      for(int i=0;i<6;i++){
        vec3 q=P-cars[i].xyz-vec3(0.,.68,0.)-axes[i]*1.95;
        float d2=dot(q,q),ao2=dot(q,axes[i]);
        if(ao2<=0.||d2>2500.)continue;
        vec3 L=q*inversesqrt(d2+.02);
        float cone=smoothstep(.80,.985,dot(L,axes[i]));
        float dif=sat(-dot(N,L)),esp=pow(sat(dot(R,-L)),90.);
        acesa+=(base*dif*.62+(spec*.30+f)*esp*1.9)*cone/(1.+d2*.0135);
      }
      color+=vec3(1.,.95,.86)*acesa*lamps;
    }
#endif
  }
  // A highlight narrower than one pixel can flash between the two
  // sides of a low-resolution crease. Broaden it and preserve its energy.
  vec2 focus=vec2(1.);
  #ifdef LITE
    vec3 span=fwidth(N);
    focus=1./(1.+vec2(523.,2450.)*min(.022,.066*dot(span,span)));
  #else
    if(vWheel.x>=0.){
      vec3 span=fwidth(N);
      float spread=.061*dot(span,span)+.0041*vWheel.x;
      focus=1./(1.+vec2(523.,2450.)*min(.029,spread));
    }
  #endif
  float gloss=pow(ndh,523.*focus.x)*1.17*focus.x+pow(ndh,2450.*focus.y)*4.6*focus.y;
  color+=keyLight*shade*spec*(pow(ndh,38.)*(.23+.872*satin)+gloss*(1.-satin*.957));
  if(under>.01){
    // Pairs of ceiling lights above the lane at eight-metre intervals.
    float station=odometer+dot(P-playerPos,playerDir);
    float beam=.5-.5*cos(station*.7853981634);
    vec3 shine=tunnelHue*under;
    float up=sat(N.y*.59+.35);
    color+=shine*base*(.285+.456*beam)*(.37+.72*up);
    float reflY=max(.035,R.y);
    vec3 spot=P+R*((6.28+playerPos.y-P.y)/reflY);
    float x=abs(dot(spot-playerPos,vec3(-playerDir.z,0.,playerDir.x)));
    float t=odometer+dot(spot-playerPos,playerDir);
    float edge=abs(mod(t,8.)-4.);
    float soft=exp(-abs(x-2.42)*2.454-max(0.,edge-1.)*1.477);
    color+=shine*soft*coat*smoothstep(.11,.384,R.y)*1.61;
  }
#ifndef LITE
  vec3 wet=textureLod(probe,reflect(-V,microN),.87).rgb;
  float keySpec=pow(sat(dot(microN,H)),88.)*shade;
  float beadGlint=pow(sat(dot(microN,normalize(vec3(-.69,.67,.316)))),13.);
  // A low-angle bead picks up the sky, but its centre still carries
  // the pigment of the door beneath the water. Use the same key shadow.
  vec3 meniscus=wet*(.237+f*.388)+keyLight*(1.576*keySpec+.154*beadGlint);
  color=mix(color,color*(.654-.152*f)+meniscus,drip);
  float right=smoothstep(-.4,.4,vLocal.x);
  float dirt=mix(coatState.y,coatState.z,right);
  float caked=mix(sillState.x,sillState.y,right);
  float low=1.-smoothstep(.08,.51,vLocal.y);
  float flung=1.-smoothstep(.043,.548,abs(abs(vLocal.x)-.866));
  float trail=smoothstep(-1.35,.76,vLocal.z)*flung+.22*low;
  float mineral=smoothstep(.362,.576,.54*textureGrain.g+.57*splatter.r-.14*noise);
  float veil=(.183+.624*dirt)*film+(.064+.469*dirt)*streak;
  float grains=(.411+trail)*(.34*dirt+.829*caked)*mineral*dirtMask;
  float mud=min(.91,veil+grains)*sat(varnish+.322*matte+.123*metal);
  vec3 earth=mix(vec3(.352,.297,.226),vec3(.165,.132,.102),sat(moisture*.87+stream*.33));
  earth*=.497+envY*.54+nl*shade*.68;
  color=mix(color,earth,mud);
#endif
  color*=mix(.088,1.,pow(occ,.907));
  if(vWheel.x>=0.)color=rollingSurface(color,m,ambient,reflection,shade);
  else color*=mix(.59,1.,smoothstep(.0,.47,vLocal.y+float(m==6||m==15||m==4)*.3));
#ifndef LITE
  if(m==3&&vWheel.x<0.)color=archLiner(color,ambient);
#endif
  color*=interiorShade;
  if(m==4||m==5)color+=ambient*.147*occ*(1.-max(vWheel.x,0.)*.83);
  if(m==11)color+=base*.224*occ;
  if(m==22)color+=(ambient*.42+vec3(.052))*occ;
  if(vHeat>.0001){
    float patina=.943+.057*cos(length(vLocal.yz)*989.);
    float t=vHeat*patina;
    color+=vec3(1.48*t,.686*t*t,.113*t*t*t);
  }
  if(m==9)color+=vec3(1.,.139,.074)*(1.34+brake*1.56);
  if(m==8)color+=vec3(1.,.073,.04)*(.16+brake*2.7);
  // The headlamp has a dark convex lens over a reflective cup. Only
  // the small focal image and light pipes are tagged as emitters.
  if(m==1&&wheelFinish.w<2.5&&vLocal.z< -1.54&&abs(vLocal.x)>.38&&vLocal.y>.53){
    // Thin optical coating on the glass, violet at the outer edge.
    // Lens normals are in the original frame, even after panel damage.
    vec3 n=normalize(vFace);
    vec3 axis=normalize(vec3(.076*sign(vLocal.x),wheelFinish.w>1.5?.21:.285,-1.));
    float incidence=sat(dot(n,axis));
    float caustic=smoothstep(.937,.999,incidence)*smoothstep(.59,.98,nv);
    float rim=1.-smoothstep(.73,.88,incidence);
    vec3 tint=wheelFinish.w>1.5?vec3(.219,.185,.126):vec3(.074,.173,.266);
    color=color*(.591+.25*f)+(.061+.219*rim)*vec3(.41,.44,.68)*occ;
    color+=tint*(.48+1.69*lamps)*caustic;
  }
  if(m==10){
    if(vLocal.z< -1.38&&wheelFinish.w<2.5){
      // Narrow forward lobe, a slower roll-off on a raised lamp at
      // oblique angles. Keep the glass edges beneath the white point.
      bool classic=wheelFinish.w>1.5;
      vec3 bulb=classic?vec3(1.,.823,.614):vec3(.766,.891,1.);
      float lobe=nv*nv;
      float flux=(.514+.52*lobe+.452*lobe*lobe)*(.86+lamps*1.89);
      flux*=mix(.67,1.,occ);
      if(vLocal.y<.53)flux*=classic?.533:.762;
      color=.676*min(color,vec3(.53))+bulb*flux/(.89+.604*flux);
    }else{
      color+=vec3(.78,.89,1.)*(vLocal.z>.7?(.08+reverse*1.56):(.76+1.23*lamps));
    }
  }
  // Surface tag in alpha permits a sharp player silhouette in the shutter pass.
  #ifdef LITE
    if(m>=7&&m<=10){
      vec2 pair=vLocal.z<0.?mirrorLamps.xy:mirrorLamps.zw;
      float power=mix(pair.x,pair.y,smoothstep(-.167,.167,vLocal.x));
      color*=mix(.095,1.,power);
    }
    float tag=.78;
  #else
    float tag=surfaceTag;
  #endif
  if(m==9 || (m==8 && brake>.1)) tag+=.116;
  gl_FragColor=vec4(aerial(color,P),tag);
}`
export class Motor extends T.Group{
  constructor(data,common,lib,tint,sharedLayout){
    super()
    this.data=data
    const uniforms=this.params={...common,paintRGB:{value:paint(tint)},segunda:{value:paint(tint)},brake:{value:0},lamps:{value:0},reverse:{value:0},interiorShade:{value:1}}
    uniforms.coachFinish={value:new T.Vector4(0,0,0,data.id)}
    if(data.lite)uniforms.mirrorLamps={value:new T.Vector4(1,1,1,1)}
    if(!data.lite){
      uniforms.surfaceTag={value:.04}
      uniforms.coatState={value:new T.Vector4(.85,.044,.044,.174)}
      uniforms.sillState={value:new T.Vector3(.018,.018,0)}
      this.updateCabin=attachCabin(uniforms,data.id)
    }
    this.updateRolling=attachRolling(this)
    this.material=new T.ShaderMaterial({vertexShader,fragmentShader:lib+fragmentShader,uniforms,
      side:T.DoubleSide,defines:data.lite?{LITE:1}:{}})
    this.shell=new T.Mesh(data.body,this.material)
    this.shell.name=data.label??lineup[data.id].name
    this.add(this.shell)
    this.rims=[]
    for(const z of [data.rear,data.front]) for(const s of [-1,1]){
      const r=z>0?data.radius:data.frontRadius
      const obj=new T.Mesh(data.wheel,this.material)
      obj.position.set(s*data.offset,r,z)
      obj.userData.radius=r
      obj.userData.rideOffset=0
      obj.userData.hubShift=0
      obj.scale.set(s,r/data.radius,s*r/data.radius)
      if(data.lite)obj.rotation.order='YXZ'
      else setupArm(obj)
      this.rims.push(obj)
      this.add(obj)
    }
    this.updateCalipers=attachCalipers(this)
    this.updateAero=attachAero(this,sharedLayout)
    this.updateFlex=attachFlex(this)
  }
  tinta(cor){return paint(cor)}
  setPaint(tint){this.params.paintRGB.value.copy(paint(tint));this.partnerTint=undefined}
  setDesign(order){
    const [livery,clearcoat,rims]=designFor(order)
    this.params.coachFinish.value.set(livery,clearcoat,rims,this.data.id)
  }
  poseTraffic(t,lamps,shutter=false){
    // Pooled cars may have come straight from a race or a different
    // starting slot. Reset the design in place without touching player
    // paint orders, damage uniforms or the common road materials.
    const design=t.cop?[4,0,3]:t.remote?t.design:gridDesign(t.grid)
    if(t.remote&&t.tint!==this.partnerTint){
      this.setPaint(t.tint)
      this.partnerTint=t.tint
    }
    if(this.data.lite||t.remote)this.params.coachFinish.value.set(design[0],design[1],design[2],this.data.id)
    selectRims(this)
    // Competitors have real axle speeds and suspension, unlike the
    // kinematic village traffic. Beyond the timing line race.js keeps
    // distance moving but stops advancing their wheel phase.
    const coast=t.finished?Math.max(0,t.d-LENGTH):0
    const rear=t.rearWheel==null?t.travel/this.data.radius:t.rearWheel+coast/this.data.radius
    const front=t.frontWheel==null?t.travel/this.data.frontRadius:t.frontWheel+coast/this.data.frontRadius
    this.pose(rear,t.steer||0,t.pitch||0,t.roll||0,t.heave||0,
      t.brakeLight??t.brake??0,lamps,t.reverseLight,front,t.visualRide??t.ride,shutter?t:null)
  }
  pose(rollRad,steer,pitch,roll,heave,brake,light,reverse=0,frontRad=rollRad,ride=null,shutter=null){
    this.updateRolling(ride,shutter)
    const turn=ride?Math.tan(steer):0
    const rack=turn*this.data.offset/(this.data.rear-this.data.front)
    for(let i=0;i<4;i++){
      const wheel=this.rims[i]
      wheel.rotation.x=i>1?-frontRad:-rollRad
      // Wheel models are ordered rear first. Each wheel follows the
      // filtered road contact, independent of any permanently bent upright.
      const hub=wheel.userData,contact=ride?.wheels[(i+2)%4]
      hub.rideOffset=contact?.travel??0
      wheel.position.y=hub.radius+hub.rideOffset+hub.hubShift
      // The inner wheel runs on a tighter circle than the outer one.
      if(i>1)wheel.rotation.y=ride?-Math.atan(turn/(1+(i===2?1:-1)*rack)):-steer
      if(hub.arm)moveArm(wheel,pitch,roll,heave,contact)
    }
    this.updateCalipers?.()
    this.updateFlex?.(ride)
    this.updateCabin?.(steer,pitch,roll)
    this.shell.rotation.set(pitch,0,roll)
    this.shell.position.y=heave
    this.params.brake.value=brake
    this.params.lamps.value=light
    this.params.reverse.value=reverse?1:0
  }
}
