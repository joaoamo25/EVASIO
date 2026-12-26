import * as T from 'three'
import {lampField} from './lamp-field.js'
import {climate} from './climate.js'
import {climaDe} from './clima.js'
import {materialImage} from './surface-images.js'
import {tunnelLampColors} from './tunnels-light.js'
import {mix,smooth,tunnels,ranges,tunnelShade} from './route.js'

// Só o que carro, asfalto, céu e chuva usam. O resto é do mapa: campo `imagens` da ficha.
export const surfaceFiles=['weather','chip','fields','beads','luce.webp','tramonto.webp']
export async function fetchMaps(names,onLoad,images){
  const items=await Promise.all(names.map(async n=>{
    const f=n.includes('.')?n:n+'.webp'
    const t=await materialImage(f,images)
    const key=f.split('.')[0]
    t.name=key
    t.wrapS=t.wrapT=T.RepeatWrapping
    if(['luce','tramonto','aretes'].includes(key))t.wrapT=T.ClampToEdgeWrapping
    if(['weather','chip'].includes(key))t.anisotropy=4
    if(['bark','schist','slate'].includes(key))t.anisotropy=2
    onLoad?.()
    return [key,{value:t}]
  }))
  return Object.fromEntries(items)
}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),M=()=>new T.Matrix4(),U=value=>({value})
function vazia(){
  const t=new T.DataTexture(new Uint8Array(4),1,1)
  t.needsUpdate=true
  return t
}
export class LightRig {
  constructor(textures){
    this.u={...textures,timedRun:U(0),sun:U(V()),keyLight:U(V()),bounce:U(V()),mist:U(V()),
      shadeVP:U(M()), shadeDepth:U(null), shadePixel:U(1/2048), passId:U(0),
      shadeLastVP:U(M()), shadeLast:U(null), shadeHistory:U(0),
      probe:U(null),probeAntes:U(null),probeOnde:U(new T.Vector4(0,0,0,1)),probeAntesOnde:U(new T.Vector4()),mirrorMap:U(null), mirrorVP:U(M()),
      terrainReach:U(new T.Vector2(930,467)),
      clock:U(0),dusk:U(0),seaGate:U(0),waterLevel:U(0),rangeShift:U(0),
      damp:U(1), rain:U(0), rainCloud:U(0), canopySample:U(new T.Vector2()),under:U(0), tunnelHue:U(V(.98,.90,.76)), odometer:U(0), forest:U(0), sight:U(650),
      eyePos:U(V()),playerPos:U(V()),playerDir:U(V()), brakePower:U(0),lampsOn:U(0),wind:U(0),
      lampOutput:U(lampField()),
      cars:U(Array.from({length:6},()=>new T.Vector4(1e4,0,1e4,0))),
      axes:U(Array.from({length:6},()=>V(0,0,-1))),
      // Do mapa: silhueta do horizonte, reflexo planar da água, luz de rua, clarão e tom do céu, chão distante.
      aretes:U(null),lagoMap:U(null),lagoVP:U(M()),
      luzes:U(null),luzesArea:U(new T.Vector4(0,0,1/256,0)),luzesBase:U(0),
      giroCeu:U(0),horizonteLuz:U(0),horizonteUV:U(new T.Vector4(0,0,0,1)),horizonteTom:U(new T.Vector4(1,1,1,0)),chaoLonge:U(new T.Vector4(.2,.2,.2,0)),
      poeira:U(new T.Vector4(.42,.33,.24,0)),
      noite:U(0),sirens:U(Array.from({length:4},()=>new T.Vector4(1e4,0,1e4,0))),
      farol:U(0),giro:U(.42),bruma:U(1),serra:U(1),contorno:U(V()),ceuTom:U(V(1,1,1)),brilhoCeu:U(new T.Vector4(0,0,0,6)),
      reflexos:U(2),lataria:U(1),limpo:U(0),postes:U(new T.Vector4(32,5.4,7.5,0)),posteCor:U(new T.Vector4(1,.82,.58,.62)),
    }
    this.vazia=vazia()
    this.limpaMapa()
    this.style='afternoon'
    this.weather=0
    this.local={}
    this.update(0,0)
  }
  // Volta tudo que um mapa pode ter mudado ao padrão da serra.
  limpaMapa(){
    const u=this.u
    this.paleta=null
    for(const k of ['aretes','lagoMap','luzes'])u[k].value=this.vazia
    u.luzesArea.value.set(0,0,1/256,0);u.luzesBase.value=0
    u.brilhoCeu.value.set(0,0,0,6);u.ceuTom.value.set(1,1,1);u.giroCeu.value=u.horizonteLuz.value=0
    u.horizonteUV.value.set(0,0,0,1);u.horizonteTom.value.set(1,1,1,0)
    u.chaoLonge.value.set(.2,.2,.2,0);u.poeira.value.w=0
  }
  // Paleta da ficha (clima.paleta). Vale por cima do estilo; cada campo é opcional. d entra pra cor mudar no caminho.
  pinta(p,d){
    const u=this.u,v=x=>typeof x==='function'?x(d):x
    if(p.sol){
      const [az,el]=v(p.sol).map(g=>g*Math.PI/180)
      u.sun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el))
      u.giroCeu.value=(-.536-az)/(2*Math.PI) // as nuvens acompanham o sol
    }
    if(p.luz)u.keyLight.value.fromArray(v(p.luz))
    if(p.sombra)u.bounce.value.fromArray(v(p.sombra))
    if(p.nevoa)u.mist.value.fromArray(v(p.nevoa))
    if(p.poente!=null)u.dusk.value=v(p.poente)
    if(p.noite!=null)u.noite.value=v(p.noite)
    if(p.tom)u.ceuTom.value.fromArray(v(p.tom))
    if(p.clarao)u.brilhoCeu.value.fromArray(v(p.clarao))
    if(p.horizonteLuz!=null)u.horizonteLuz.value=v(p.horizonteLuz)
    if(p.chao)u.chaoLonge.value.set(...v(p.chao),1)
  }
  update(d,time){
    const u=this.u
    const {rain,wetness,cover}=climate(this.local,this.weather,d)
    u.rain.value=rain
    u.damp.value=wetness
    const c=this.clima=climaDe(this.style)
    const a=this.style==='journey'?smooth(12500,23500,d):c.poente
    const cloud=c.nuvens??cover
    u.rainCloud.value=cloud
    const az=c.sol.azimute
    const h=this.style==='journey'||this.style==='sunset'?mix(.206,.062,a):c.sol.altura
    u.canopySample.value.set(0,0)
    u.clock.value=time%2048
    u.dusk.value=a
    u.seaGate.value=smooth(17260,20620,d)
    u.sun.value.set(Math.sin(az)*Math.cos(h),Math.sin(h),-Math.cos(az)*Math.cos(h))
    u.keyLight.value.set(mix(1.09,1.22,a),mix(.94,.639,a),mix(.71,.32,a))
    u.bounce.value.set(mix(.465,.378,a),mix(.495,.341,a),mix(.547,.39,a))
    u.mist.value.set(mix(.728,.803,a),mix(.805,.623,a),mix(.871,.571,a))
    if(c.luz)u.keyLight.value.fromArray(c.luz)
    if(c.ambiente)u.bounce.value.fromArray(c.ambiente)
    if(c.nevoa)u.mist.value.fromArray(c.nevoa)
    // De noite os valores do clima já são os finais. De dia a nuvem apaga o sol e acinzenta o resto.
    if(cloud>0&&c.noite<.4){
      const k=u.keyLight.value,b=u.bounce.value,m=u.mist.value
      k.multiplyScalar(1-.933*cloud)
      b.set(mix(b.x,.489-a*.079,cloud),mix(b.y,.541-a*.131,cloud),mix(b.z,.593-a*.151,cloud))
      m.set(mix(m.x,.566-a*.107,cloud),mix(m.y,.625-a*.159,cloud),mix(m.z,.675-a*.171,cloud))
    }else if(cloud>0)u.keyLight.value.multiplyScalar(1-.62*cloud)
    // À noite a lua fica no lugar do sol, fraca. Farol e giroflex fazem o resto (nightLights).
    u.noite.value=c.noite
    u.farol.value=c.farol
    u.giro.value=c.giro
    u.bruma.value=c.bruma
    u.serra.value=c.serra
    u.limpo.value=c.limpo
    u.contorno.value.fromArray(c.contorno)
    u.ceuTom.value.fromArray(c.ceu)
    u.brilhoCeu.value.fromArray(c.clarao)
    const p=c.postes
    u.postes.value.set(p.passo,p.lado,p.altura,p.forca);u.posteCor.value.set(...p.cor,p.poca)
    // A paleta da ficha manda por cima do clima.
    if(this.paleta)this.pinta(this.paleta,d)
    u.under.value=tunnelShade(d)
    u.odometer.value=d
    const tunnel=ranges(d,tunnels,281)
    if(tunnel)u.tunnelHue.value.fromArray(tunnelLampColors[tunnels.indexOf(tunnel)]??[.98,.90,.76])
    u.rangeShift.value=d*.000079
  }
}
// Quantise the origin along the light's own two raster axes. A cached
// orthographic map may move tens of metres between updates. Recentring
// it in integral texels avoids a new subpixel phase on every road tree.
export function snapShadow(camera,width,height){
  const px=(camera.right-camera.left)/(width*camera.zoom)
  const py=(camera.top-camera.bottom)/(height*camera.zoom)
  const m=camera.matrixWorldInverse.elements
  camera.translateX(m[12]-Math.round(m[12]/px)*px)
  camera.translateY(m[13]-Math.round(m[13]/py)*py)
  camera.updateMatrixWorld()
}
export const common=/*glsl*/`
uniform vec3 sun, keyLight, bounce, mist, eyePos, playerPos, playerDir;
uniform sampler2DShadow shadeDepth,shadeLast;
uniform mat4 shadeLastVP;
uniform float shadeHistory;
uniform sampler2D fields;
uniform mat4 shadeVP;
uniform float shadePixel,passId,dusk,clock,rangeShift,under,sight,forest,rainCloud;
uniform float noite,farol,giro,bruma;
uniform vec4 sirens[4],postes,posteCor,brilhoCeu;
uniform sampler2D luzes;
uniform vec4 luzesArea;
uniform float luzesBase;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec3 safeNorm(vec3 x){return x*inversesqrt(max(1.e-8,dot(x,x)));}
float sunShaft(vec3 v){float k=max(0.,dot(v,sun));return k*k*k*k;}
vec3 fogTint(vec3 v){
  float k=sunShaft(v);
  return mist*(.78+.22*k)+vec3(.132,.082,.027)*k*(1.-rainCloud)*(1.-.97*noite)+brilhoCeu.rgb*.42;
}
vec3 aerial(vec3 col,vec3 p){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);
  float thick=(.00082+forest*.00197+rainCloud*.00581)*bruma;
  float haze=1.-exp(-dist*thick);
  float falloff=smoothstep(.64,1.,dist/sight);
  return mix(col,fogTint(ray/max(.001,dist)),haze+falloff*(1.-haze)*.56);
}
// Poste, letreiro e vitrine do mapa: um retrato de cima da luz que chega ao chão em volta do jogador (pecas/luzes.js).
// Alfa guarda a altura da lâmpada; acima dela a luz some.
vec3 luzDeRua(vec3 n,vec3 p){
  if(luzesArea.w<=0.)return vec3(0.);
  vec2 q=(p.xz-luzesArea.xy)*luzesArea.z;
  float borda=max(abs(q.x-.5),abs(q.y-.5));
  if(borda>=.5)return vec3(0.);
  vec4 t=textureLod(luzes,q,0.);
  float alto=1.-smoothstep(-1.5,4.5,p.y-luzesBase-t.a*64.);
  return t.rgb*t.rgb*(3.*luzesArea.w*alto*(1.-smoothstep(.40,.5,borda))*(.55+.45*n.y));
}
// Farol do jogador: dois lóbulos, um aberto e perto, outro fechado e longe. Vale para tudo na cena.
vec3 farolLuz(vec3 n,vec3 p){
  vec3 q=p-(playerPos+vec3(0.,.66,0.)+playerDir*1.7);
  float ahead=dot(q,playerDir),d2=dot(q,q);
  if(ahead<=0.||d2>25600.)return vec3(0.);
  vec3 L=q*inversesqrt(d2+.01);
  float c=dot(L,playerDir);
  float wide=smoothstep(.70,.97,c),core=smoothstep(.955,.998,c);
  float rise=1.-.62*smoothstep(.02,.26,L.y);
  float face=.30+.70*sat(-dot(n,L)*1.6);
  return vec3(1.,.955,.875)*(face*rise*(wide*.84/(1.+d2*.0062)+core*1.05*(.38+.62*smoothstep(25.,420.,d2))/(1.+d2*.00052)));
}
// Giroflex das viaturas. A cor perde um pouco de saturação perto da lâmpada, como numa câmera de verdade.
vec3 sirenCor(float w){return w>0.?vec3(1.12,.115,.070):vec3(.085,.255,1.30);}
vec3 sireneLuz(vec3 n,vec3 p){
  vec3 sum=vec3(0.);
  for(int i=0;i<4;i++){
    float w=sirens[i].w;
    if(w==0.)continue;
    vec3 q=sirens[i].xyz-p;
    float d2=dot(q,q);
    if(d2>4900.)continue;
    float f=abs(w)*giro/(1.+d2*.030)*(1.-d2/4900.);
    float face=.20+.80*sat(dot(n,q*inversesqrt(d2+.01))*.85+.15);
    sum+=sirenCor(w)*(f*face*.92);
  }
  return sum;
}
vec3 nightLights(vec3 n,vec3 p){
  vec3 sum=sireneLuz(n,p);
  if(farol>.001)sum+=farolLuz(n,p)*farol;
  return sum+luzDeRua(n,p);
}
// Reflexo do giroflex na lataria.
vec3 sirenGloss(vec3 n,vec3 v,vec3 p){
  vec3 sum=vec3(0.),r=reflect(-v,n);
  for(int i=0;i<4;i++){
    float w=sirens[i].w;
    if(w==0.)continue;
    vec3 q=sirens[i].xyz-p;
    float d2=dot(q,q);
    if(d2>2500.)continue;
    float a=sat(dot(r,q*inversesqrt(d2+.01)));
    float s=pow(a,7.)*.20+pow(a,64.)*1.5;
    sum+=(w>0.?vec3(1.4,.16,.09):vec3(.13,.38,1.7))*(s*abs(w)/(1.+d2*.012));
  }
  return sum*giro;
}
vec3 ambientLight(vec3 n,vec3 p){
  return bounce*(.847+.306*n.y+.055*n.x)*mix(1.,.452,under)+nightLights(n,p);
}
float coverageAt(sampler2DShadow atlas,vec3 s){
  float g=max(abs(s.x-.5),abs(s.y-.5));
  if(g>.50||s.z<0.||s.z>=1.)return 1.;
  if(passId>.5)return texture(atlas,s);
  vec2 t=vec2(shadePixel,shadePixel*1.6);
  vec2 o=vec2(.749,.36);
  // Four hardware-filtered comparison taps at the corners of a rotated grid.
  float a=texture(atlas,s+vec3(o*t,0.));
  a+=texture(atlas,s-vec3(o*t,0.));
  if(shadePixel>.000635)return mix(a*.5,1.,smoothstep(.405,.50,g));
  a+=texture(atlas,s+vec3(vec2(-o.y,o.x)*t,0.));
  a+=texture(atlas,s-vec3(vec2(-o.y,o.x)*t,0.));
  return mix(a*.25,1.,smoothstep(.405,.50,g));
}
float staticShadow(vec3 p){
  vec3 here=(shadeVP*vec4(p,1.)).xyz*.5+.5;
  float sunlit=coverageAt(shadeDepth,here);
  if(shadeHistory>0.){
    vec3 last=(shadeLastVP*vec4(p,1.)).xyz*.5+.5;
    sunlit=mix(sunlit,coverageAt(shadeLast,last),shadeHistory);
  }
  return sunlit;
}
float surfaceLight(vec3 p,vec3 n){
  float sh=staticShadow(p+n*.036+sun*.034);
  return sh*(1.-under*.993);
}
float hash21(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
`
export const skyFunctions=/*glsl*/`
uniform sampler2D luce,tramonto,aretes,lagoMap;
uniform mat4 lagoVP;
uniform float seaGate,serra,limpo,giroCeu,horizonteLuz;
uniform vec4 chaoLonge;
uniform vec4 horizonteUV,horizonteTom; // UV: voltas (0 = serra), giro, ângulo da base, 1/altura
uniform vec3 ceuTom;
const float itau=.15915494309;
vec3 air(vec3 d,float u){
  // Both lookup tables describe the same 3D cloud. Their channels contain
  // integrated opacity, skylight and visibility, then transmission towards
  // the two sun elevations and the high cirrus layer. The same calculation
  // is used in the road mirror, lake, and each face of the car probe.
  float el=asin(clamp(d.y,-.04,1.));
  vec2 uv=vec2(u,(el+.045)*.618889);
  float height=max(.0,d.y);
  float broad=smoothstep(.011,.736,height);
  float s=sat(dot(d,sun));
  float s2=s*s,s4=s2*s2,s8=s4*s4,s16=s8*s8;
  float shoulder=s16*s16;
  float solar=shoulder*shoulder;
  vec3 volume=textureLod(luce,uv,.886*passId).rgb;
  vec3 paths=textureLod(tramonto,uv,.886*passId).rgb;
  float strength=min(volume.r,volume.b);
  float high=paths.b;
  if(limpo>0.){
    // Céu aberto: só o miolo das nuvens fica, e o véu alto some.
    strength*=smoothstep(limpo*.95,limpo*.62+.38,strength)*(1.-.35*limpo);
    high*=1.-.85*limpo;
  }
  float silver=min(strength,mix(paths.r,paths.g,dusk));
  float warm=exp(-height*7.26);
  vec3 day=mix(vec3(.907,.931,.968),vec3(.243,.443,.711),1.-exp(-height*3.23));
  day+=vec3(.135,.092,.057)*s8;
  vec3 late=mix(vec3(.959,.637,.417),vec3(.176,.251,.422),1.-exp(-height*4.143));
  late+=vec3(.284,.054,-.057)*s8;
  late=mix(late,vec3(1.,.817,.522),warm*(.22+.78*s4));
  vec3 color=mix(day,late,dusk);
  vec3 lamp=mix(vec3(1.,.954,.863),vec3(1.,.595,.256),dusk);
  color=mix(color,mix(vec3(.967,.973,.983),vec3(.956,.555,.437),dusk),high*(.378+.53*broad));
  // Front layers filter the light from behind them. Keep the lower
  // surface cool to separate bright, sun-facing edges from the core.
  vec3 foot=mix(vec3(.251,.282,.346),vec3(.187,.18,.264),dusk);
  vec3 ambient=foot*strength+min(strength,volume.g)*mix(vec3(.419,.431,.466),vec3(.24,.205,.226),dusk);
  float glow=(.592+.253*s8+.531*shoulder+.813*solar);
  float inner=sqrt(silver*strength);
  vec3 cloud=ambient+lamp*glow*(silver*.737+inner*.263);
  float back=mix(.763,.31,dusk);
  cloud+=vec3(.161,.155,.14)*s8*strength*back;
  color=color*(1.-strength)+cloud;
  float halo=solar*solar;
  color+=lamp*(shoulder*.128+halo*.299+halo*halo*.41)*(.412+.588*(1.-volume.r));
  // Do not wipe out the storm texture when the rain reaches the valley.
  float y=dot(color,vec3(.213,.715,.072));
  vec3 storm=mist*(.911+(y-.61)*.769-.327*broad);
  color=mix(color,storm,rainCloud);
  vec3 excess=max(color-.764,vec3(0.));
  color=min(color,vec3(.764))+.21*excess/(.208+.895*excess);
  float disc=smoothstep(.999932,.999961,s);
  float corona=.22*pow(s,467.)+.243*pow(s,1968.);
  color+=mix(vec3(1.,.942,.844),vec3(1.,.807,.461),dusk)*
    (corona+disc*.652)*(1.-rainCloud)*(.801+.199*(1.-volume.r));
  return color;
}
vec3 mountain(vec3 d,float u,float angle,vec3 sky){
  float ua=u+rangeShift*itau;
  float cosSun=sunShaft(d);
  // The valley narrows to a broken line of headlands where it opens
  // onto the water. Taller peaks stay behind the driver in the east.
  // Looking out of the bay the alpine skyline recedes into the low
  // blue distance. Vary the whole mountain group together, preserving
  // the undistorted shape of individual peaks at the water's edge.
  float sea=seaGate*smoothstep(-.86,.513,-d.x+max(0.,d.z)*.18);
  float relief=max(.012,serra)*.947/(1.+sea*sea*(3.74+1.62*cosSun));
  vec2 suv=vec2(ua,(angle/relief+.051)/.47);
  vec4 mountain=textureLod(aretes,suv,passId*.75+.03);
  // Resolve the cold snow flutes against the warmer western faces.
  // Limit local contrast to solid texels so a distant ridge never gains
  // a fringe where it meets the sky.
  vec4 broad=textureLod(aretes,suv,1.71+passId*.55);
  vec3 ridge=mountain.rgb+clamp(mountain.rgb-broad.rgb,vec3(-.133),vec3(.133))*(.524*broad.a);
  float summit=smoothstep(.044,.193,suv.y*.47-.051);
  float lit=dot(ridge,vec3(.211,.714,.075));
  float snow=smoothstep(.503,.74,lit+.047*summit);
  float fluting=smoothstep(.045,.15,ridge.b-ridge.r+.082);
  vec3 shade=ridge*vec3(.744,.903,1.121)+vec3(.012,.036,.066)*(.601+.399*fluting);
  vec3 cornice=mix(ridge*vec3(.981,1.029,1.067),vec3(.932,.964,.993),.117);
  ridge=mix(ridge,mix(shade,cornice,snow),(.291+.683*summit)*(1.-.468*dusk));
  vec3 warm=vec3(1.,.59,.281)*cosSun;
  ridge=mix(ridge,ridge*vec3(.574,.547,.641)+warm*.29,dusk);
  ridge=mix(ridge,(ridge*.419+vec3(.183,.216,.254))*(1.-dusk*.25),sea);
  vec2 puv=vec2(ua*8.,angle*3.35);
  vec3 billow=textureLod(fields,puv+vec2(clock/2048.,0.),1.341+passId).rgb;
  vec3 eddies=textureLod(fields,vec2(ua*22.,angle*12.)+billow.gb*.067,2.1+passId).rgb;
  float height=angle-(.063+.097*(billow.b-.5))*relief;
  float lowMist=exp(-abs(height)*26.);
  float field=billow.x*.739+eddies.g*.46+.23*(eddies.r-.5);
  float fog=lowMist*smoothstep(.416,.881,field)*.858;
  ridge=mix(ridge,fogTint(d)*1.126,fog);
  ridge+=cosSun*cosSun*vec3(.091,.077,.062)*(1.-.734*summit);
  ridge=mix(ridge,mist,.81*rainCloud);
  ridge=mix(ridge,mist*.784+.082*warm,sea*.37);
  vec3 c=mix(sky,ridge,mountain.a);
  return c;
}
vec3 atmosphereDay(vec3 d){
  float u=atan(d.x,-d.z)*itau+.5;
  float angle=d.y*inversesqrt(max(.00001,1.-d.y*d.y));
  vec3 sky=air(d,u+giroCeu);
  vec3 c=sky;
  if(horizonteUV.x>.5){
    // Imagem de horizonte do mapa (pecas/ceu.js), com a cor dela e um véu de neblina subindo do chão.
    float y=(angle-horizonteUV.z)*horizonteUV.w;
    if(y<1.){
      vec4 m=textureLod(aretes,vec2((u+horizonteUV.y)*horizonteUV.x+rangeShift*itau,y),passId*.75);
      vec3 cor=m.rgb*horizonteTom.rgb*mix((bounce*.9+keyLight*.42)*1.15,vec3(1.),noite);
      cor=mix(cor,fogTint(d),sat(horizonteTom.w*(1.6-y)));
      c=mix(sky,cor,m.a);
    }
  }else if(angle<.423)c=mountain(d,u,angle+eyePos.y*.000065,sky);
  return c;
}
vec3 nocturne(vec3 c){
  float y=dot(c,vec3(.25,.65,.10));
  vec3 dark=mix(vec3(.105,.145,.225),vec3(.62),rainCloud*.8);
  return mix(c,mix(vec3(y),c,.38)*dark*(.55+.75*y),noite);
}
// Clarão da cidade no horizonte: some para cima, e a nuvem baixa segura um resto dele.
vec3 clarao(float y){return brilhoCeu.rgb*(exp(-max(0.,y)*brilhoCeu.w)+.22*rainCloud);}
vec3 atmosphere(vec3 d){
  vec3 c=nocturne(atmosphereDay(d))*ceuTom+clarao(d.y);
  if(horizonteLuz>0.){
    // Panorama próprio do mapa: o que passa de meio tom na textura é janela acesa.
    float angle=d.y*inversesqrt(max(.00001,1.-d.y*d.y));
    float y=(angle-horizonteUV.z)*horizonteUV.w;
    vec4 m=textureLod(aretes,vec2((atan(d.x,-d.z)*itau+.5+horizonteUV.y)*horizonteUV.x+rangeShift*itau,y),passId*.75);
    c+=m.rgb*smoothstep(.42,.75,max(m.r,max(m.g,m.b)))*m.a*horizonteLuz*step(y,1.);
  }
  return c;
}
uniform sampler2D onda;
vec3 lakeDay(vec3 d,vec3 camera){
  float t=-camera.y/min(-.0001,d.y);
  vec2 p=camera.xz+d.xz*t;
  // Decimetre chop travels on a larger swell. Integer repeats over the
  // clock cycle keep the wave phase continuous on long drives.
  float epoch=clock/2048.;
  vec4 swell=texture2D(onda,p/48.-vec2(36.,83.)*epoch);
  vec2 chop=texture2D(onda,p/13.+vec2(55.,-122.)*epoch).ba-.5;
  vec4 gust=texture2D(fields,p*.00352-vec2(7.,18.)*epoch);
  vec2 cap=texture2D(onda,mat2(.844,.536,-.536,.844)*p/5.33-vec2(57.,196.)*epoch).ba-.5;
  float turbulence=.61+.69*smoothstep(.22,.783,gust.b)+rainCloud*.52;
  vec2 ripples=(swell.rg-.5)*.216+turbulence*(.168*chop+.102*cap);
  // Unresolved short crests disappear into the longer onshore swell.
  vec4 banding=texture2D(fields,p*vec2(.0078,.033)+vec2(-9.,-21.)*epoch);
  ripples+=(banding.gr-.5)*(.053+.069*smoothstep(129.,1508.,t));
  // A pixel against the far bank can cover more than a complete wave
  // tile. Resolve that missing band of reflected energy in angular space
  // with log spacing in distance and an unbroken periodic azimuth.
  float distant=smoothstep(183.,1184.,t)*smoothstep(.0,.032,-d.y);
  float pitch=log(.028-d.y);
  vec2 quarter=vec2(atan(d.x,-d.z)*itau,pitch);
  vec2 bearing=camera.xz*vec2(.00018,.00014);
  vec4 swellFar=textureLod(onda,quarter*vec2(2.,.241)+bearing+vec2(-1.,4.)*epoch,.18+.61*passId)-.5;
  vec4 crest=textureLod(onda,quarter*vec2(5.,.448)+bearing.yx*2.-vec2(4.,-7.)*epoch,.241+.53*passId)-.5;
  vec2 run=swellFar.ba*.54+crest.ba*.46;
  vec2 seaFace=distant*(swellFar.rg*.028+run*.072);
  ripples+=seaFace;
  vec3 norm=normalize(vec3(ripples.x,1.,ripples.y));
  vec3 ray=reflect(d,norm);
  vec3 sky=atmosphereDay(vec3(ray.x,abs(ray.y),ray.z));
  float grazing=1.-clamp(-dot(d,norm),.0,1.);
  float fresnel=.022+.978*sq(sq(grazing))*grazing;
  // Work in the same display-referred response as the rest of the valley.
  float r=sqrt(fresnel);
  vec3 tint=mix(vec3(.032,.219,.268),vec3(.081,.325,.359),smoothstep(.19,.872,gust.g));
  tint=mix(tint,tint*vec3(.91,.649,.737),dusk);
  float caustic=(gust.x-.5)*.235+(banding.g-.5)*.237+(swell.g-.5)*.108;
  vec3 water=tint*(1.+caustic);
  vec4 hit=lagoVP*vec4(p.x,0.,p.y,1.);
  vec2 spot=hit.xy/hit.w*.5+.5;
  float reach=1.-smoothstep(1483.,5370.,t);
  float mask=min(min(spot.x,spot.y),min(1.-spot.x,1.-spot.y));
  vec2 distortion=ripples*mix(vec2(.226,.491),vec2(.074,.247),grazing)*(.225+.775*reach);
  // Blur in the long axis of the reflection lobe. Alpha and radiance
  // are filtered together to keep luminous water visible between masts.
  vec2 uv=spot+distortion+seaFace*vec2(.053,.151);
  vec2 widthUV=vec2(.00161,.00424)*distant;
  vec4 remote=texture2D(lagoMap,uv)*.438;
  remote+=texture2D(lagoMap,uv+widthUV)*.281;
  remote+=texture2D(lagoMap,uv-widthUV)*.281;
  vec3 shore=remote.rgb/max(remote.a,.21);
  float reflectivity=remote.a*step(.01,hit.w)*smoothstep(0.,.056,mask);
  vec3 reflection=mix(sky,shore,reflectivity);
  vec3 c=mix(water,reflection,.062+.73*r);
  // Occluded piers and shores interrupt the sky's long golden reflection.
  c*=1.-.152*reflectivity*(1.-r);
  float alignment=clamp(dot(ray,sun),0.,1.);
  float width=smoothstep(45.,532.,t);
  float s=pow(alignment,mix(2140.,498.,width));
  float glitter=max(0.,dot(normalize(ray.xz),normalize(sun.xz)));
  float band=pow(glitter,78.)*exp(-abs(ray.y-sun.y)*6.73);
  float split=band*(.078+max(.0,banding.z+chop.y-.48+run.x*distant)*1.433);
  float facets=clamp(.793+3.07*run.y+.603*crest.x,.237,1.378);
  s*=mix(1.,facets,distant);
  c*=1.+distant*(.261*run.y+.196*swellFar.x+.117*crest.y);
  c+=mix(vec3(1.,.822,.593),vec3(1.,.5,.18),dusk)*(2.24*s+split)*(1.-.924*reflectivity)*(1.-rainCloud);
  c=mix(c,mist,(.42+.385*smoothstep(155.,1130.,t))*rainCloud);
  c+=vec3(.068,.063,.078)*seaGate*(1.-rainCloud);
  c=mix(c,fogTint(d),.43*smoothstep(2000.,10000.,t));
  if(d.y>-.005)c=mix(atmosphereDay(d),c,smoothstep(.0,.005,-d.y));
  return c;
}
vec3 lake(vec3 d,vec3 camera){
  if(chaoLonge.w>.5){
    // Mapa sem água: abaixo do horizonte é chão, sumindo na neblina.
    vec3 p=camera+d*min(6000.,camera.y/max(.0001,-d.y));
    return aerial(chaoLonge.rgb*(bounce*1.1+keyLight*.45),p);
  }
  return nocturne(lakeDay(d,camera))*ceuTom+clarao(-d.y)*.55;
}
`
export function makeSky(u){
  const mesh=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    uniforms:u, vertexShader:`
      varying vec3 vDir;
      void main(){
        vDir=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:common+skyFunctions+`
      varying vec3 vDir;
      void main(){
        vec3 d=normalize(vDir);
        vec3 c;
        if(d.y<-.00001 && cameraPosition.y>0.)c=lake(d,cameraPosition);
        else c=atmosphere(d);
        gl_FragColor=vec4(c,step(passId,1.5)); // no cubo de reflexo o céu sai com alfa 0: ele está longe, o resto está perto
      }`,side:T.BackSide,depthWrite:false,depthTest:true,
  }))
  mesh.renderOrder=100
  mesh.frustumCulled=false
  return mesh
}
