// Os dois materiais do mapa Neon: o da rua (prédio, vitrine, letreiro e concreto num desenho só) e o asfalto encharcado.
import {ACAB,materialPadrao} from '../pecas/monta.js'

// Acabamentos a mais, no mesmo atributo `tipo` da malha comum.
export const NEON={
  PAINEL:20,   // recorte de rua.webp que brilha inteiro. luz = força
  CLARO:21,    // recorte de rua.webp em que só o que é claro brilha (porta, janela)
  VITRINE:22,  // vitrines_toquio + luz
  LETREIRO:23, // paineis_toquio
  FACHADA:24,  // 24 a 27: uma das quatro fachadas. uv em repetições, luz = sorteio do prédio
  BAIXO:28,    // concreto embaixo da pista: some do espelho do asfalto, que olha de baixo
  TELAO:29,    // recorte de rua.webp que desliza devagar
  AZULEJO:30   // parede branca do túnel
}
const troca=(s,a,b)=>{if(!s.includes(a))throw Error('Neon: o material comum mudou, não achei "'+a.slice(0,50)+'"');return s.replace(a,b)}

// Espelho borrado na vertical: em asfalto molhado o letreiro vira um risco comprido na direção de quem olha.
const borrao=/*glsl*/`
vec3 espelhoLongo(vec2 uv,float lod,float comprido,float sorte){
  // Qualidade Leve lê uma vez só; celular, quatro; o resto, seis.
  if(reflexos==0)return textureLod(mirrorMap,clamp(uv,.002,.998),lod+1.5*step(.05,comprido)).rgb;
  int n=reflexos>1?6:4;
  vec3 soma=vec3(0.);float peso=0.;
  for(int i=0;i<n;i++){
    float t=(float(i)+sorte)/float(n),e=(.10-t*t*1.3)*comprido,w=1.-.60*t;
    vec3 s=textureLod(mirrorMap,clamp(uv+vec2(0.,e),.002,.998),lod+t*1.7*step(.02,comprido)).rgb;
    soma+=s*s*w;peso+=w;
  }
  return sqrt(soma/peso);
}
`
export function materialRua(u,im){
  const m=materialPadrao(u)
  m.name='Rua neon'
  for(const k in im)m.uniforms[k]={value:im[k]}
  let f=m.fragmentShader
  f=troca(f,'void main(){\n  vec3 n=normalize(N)',/*glsl*/`
uniform sampler2D rua,vitrine,vitrineLuz,paineis,fachada,fachadaLuz,mirrorMap;
uniform mat4 mirrorVP;
uniform int reflexos;
`+borrao+`void main(){
  if(passId>.5&&passId<1.5&&(Tipo.x>27.5&&Tipo.x<28.5||P.y<playerPos.y-1.3)&&P.y<playerPos.y+4.)discard;
  vec3 n=normalize(N)`)
  f=troca(f,'float brilho=Tipo.y;',/*glsl*/`float brilho=Tipo.y;
  vec3 aceso=vec3(0.);
  vec2 dx=dFdx(Uv),dy=dFdy(Uv);
  float vidro=0.;
  if(m>=20){
    brilho=0.;
    if(m==20||m==29){
      vec2 q=Uv;
      if(m==29)q.x=(floor(Uv.x*2.)+fract(fract(Uv.x*2.)+clock*.012))*.5;
      c*=textureGrad(rua,q,dx,dy).rgb;
      aceso=c*Tipo.y;c*=.5;
    }else if(m==21){
      c*=textureGrad(rua,Uv,dx,dy).rgb;
      aceso=c*Tipo.y*smoothstep(.36,.72,max(c.r,max(c.g,c.b)));
    }else if(m==22){
      c*=textureGrad(vitrine,Uv,dx,dy).rgb;
      aceso=textureGrad(vitrineLuz,Uv,dx,dy).rgb*Tipo.y;
      vidro=.25;
    }else if(m==23){
      c*=textureGrad(paineis,Uv,dx,dy).rgb;
      aceso=c*(.35+.65*smoothstep(.12,.7,max(c.r,max(c.g,c.b))))*Tipo.y;c*=.5;
    }else if(m>=24&&m<=27){
      int k=m-24;
      vec2 canto=vec2(mod(float(k),2.)*.5,.5-floor(float(k)*.5)*.5);
      vec2 q=canto+(.004+.992*fract(Uv))*.5;
      c*=textureGrad(fachada,q,dx*.5,dy*.5).rgb;
      vec3 l=textureGrad(fachadaLuz,q,dx*.5,dy*.5).rgb;
      vec2 id=vec2(floor(Uv.x*6.),floor(Uv.y*4.))+floor(Tipo.y*997.);
      float viva=step(hash21(id),.22+.42*fract(Tipo.y*13.));
      aceso=l*viva*1.05;
      c=mix(c,vec3(.10,.115,.135)*(.6+max(c.r,c.b)),smoothstep(.12,.4,max(l.r,l.b))*(1.-viva));
      c*=.74+.34*texture2D(fields,vec2(Uv.x*.37,Uv.y*.05)+Tipo.y).b;
      vidro=k==3?.35:.10;
    }else if(m==28){
      c*=(.80+.34*texture2D(fields,P.xz*.071).r);
    }else if(m==30){
      vec2 j=abs(fract(Uv*vec2(.8333,1.25))-.5);
      float aa=clamp(fwidth(Uv.x)+fwidth(Uv.y),.001,.4);
      c*=mix(.78,1.,mix(1.-smoothstep(.485-aa*.4,.495,max(j.x,j.y)),1.,smoothstep(.12,.4,aa)));
      aceso=c*Tipo.y;vidro=.5;
    }
  }`)
  // Calçada molhada também espelha a rua.
  f=troca(f,'cor+=c*brilho;',/*glsl*/`cor+=c*brilho+aceso;
  if(vidro>.0){
    vec3 r=reflect(-V,n);
    float fr=pow(1.-sat(dot(n,V)),3.);
    cor+=(mist*.8+brilhoCeu.rgb)*vidro*(.10+.8*fr)*sat(.5+r.y)+vidro*.5*sirenGloss(n,V,P);
  }
  if(m==2&&n.y>.6&&passId<.5&&dist<70.){
    vec4 cl=mirrorVP*vec4(P,1.);
    vec2 q=cl.xy/cl.w*.5+.5;
    vec4 a=texture2D(weather,P.xz*vec2(.087,.071)),b=texture2D(chip,P.xz*.36);
    float poca=smoothstep(.40,.66,a.g+.10*(b.b-.5)),fr=pow(1.-sat(dot(n,V)),3.);
    q+=((b.rg-.5)*mix(.05,.008,poca)+(a.rb-.5)*.004);
    float dentro=smoothstep(0.,.04,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
    vec3 e=espelhoLongo(q,mix(2.4,.8,poca),mix(.24,.04,poca),.35+.3*hash21(gl_FragCoord.xy));
    float k=(mix(.16,.34,poca)+fr*mix(.62,.60,poca))*damp*dentro*(1.-smoothstep(45.,70.,dist));
    cor=mix(cor,e*1.55,min(.8,k));
  }`)
  // Ao desenhar o próprio espelho, a textura dele não pode estar ligada: quem cuida é espelha(), por malha.
  m.uniforms.mirrorMap={value:null}
  m.fragmentShader=f
  return m
}

export function espelha(o,u,vazia){
  o.onBeforeRender=()=>{o.material.uniforms.mirrorMap.value=u.passId.value===1?vazia:u.mirrorMap.value}
}
// Asfalto: mais escuro, mais molhado, com risco comprido, e as faixas do cruzamento pintadas em cima da conta comum.
export function molhaPista(pista,{cruza,meia=13}){
  const m=pista.material
  let f=m.fragmentShader
  m.uniforms.cruza={value:cruza};m.uniforms.meiaCruza={value:meia}
  f=troca(f,'void main(){',borrao+/*glsl*/`
uniform float cruza,meiaCruza;
// Cruzamento de todos os lados: uma faixa em cada rua e duas em X no meio. x e y em metros a partir do centro.
vec4 zebra(vec4 t,float gasto){
  vec2 q=vec2(coord.x,coord.y-cruza);
  float R=meiaCruza;
  if(abs(q.y)>R+9.)return t;
  float fw=max(.01,max(fwidth(q.x),fwidth(q.y)));
  float a=0.;
  if(abs(q.y)<R+7.5)t.a=0.;
  // faixas que atravessam a nossa rua (listras no sentido da rua)
  float s=abs(fract(q.x/.95)-.5)*.95;
  float listra=mix(1.-smoothstep(.235-fw*.5,.235+fw*.5,s),.5,smoothstep(.3,.9,fw));
  a=max(a,listra*(1.-smoothstep(1.9,1.9+fw,abs(abs(q.y)-R+1.1))));
  // faixas que atravessam a rua de lado
  s=abs(fract(q.y/.95)-.5)*.95;
  listra=mix(1.-smoothstep(.235-fw*.5,.235+fw*.5,s),.5,smoothstep(.3,.9,fw));
  a=max(a,listra*(1.-smoothstep(1.9,1.9+fw,abs(abs(q.x)-R-1.1)))*step(abs(q.y),R-3.2));
  // o X
  float primeira=9.;
  for(int i=0;i<2;i++){
    vec2 e=normalize(vec2(1.,i==0?.92:-.92)),f=vec2(-e.y,e.x);
    float l=dot(q,e),w=dot(q,f);
    s=abs(fract(l/.95)-.5)*.95;
    listra=mix(1.-smoothstep(.235-fw*.5,.235+fw*.5,s),.5,smoothstep(.3,.9,fw));
    a=max(a,listra*(1.-smoothstep(1.9,1.9+fw,abs(w)))*step(abs(q.y),R-3.3)*step(abs(q.x),R-1.2)*step(2.3,primeira));
    primeira=abs(w);
  }
  // linha de parar
  a=max(a,(1.-smoothstep(.24,.24+fw,abs(abs(q.y)-R-3.6)))*step(0.,q.x*q.y)*step(.25,abs(q.x)));
  a*=gasto;
  return a>t.a?vec4(.84,.84,.81,a):t;
}
void main(){`)
  f=troca(f,'vec4 t=pintura(.8);','vec4 t=zebra(pintura(.8),.8);')
  f=troca(f,'vec4 tinta=pintura(smoothstep(-.44,-.16,fine+.41*large-top.a*.57));',
    'float gasto=smoothstep(-.44,-.16,fine+.41*large-top.a*.57);vec4 tinta=zebra(pintura(gasto),gasto);')
  f=troca(f,'vec3 env=textureLod(mirrorMap,clamp(uvRefl,.002,.998),lod).rgb;',
    'vec3 env=espelhoLongo(uvRefl,lod*.8,mix(.30,.035,puddle),hash21(gl_FragCoord.xy+fract(clock)*61.));')
  f=troca(f,'reflectivity*=(1.-tinta.a*.34)','reflectivity=min(.88,((.10+.92*fres)*moisture+(.36+.45*fres)*puddle)*smoothstep(0.,.135,damp)*valid*(1.-.45*shoulder)*(1.-smoothstep(90.,230.,dist)));reflectivity*=(1.-tinta.a*.30)')
  f=troca(f,'c=mix(c,env*(1.+.55*noite),reflectivity);','c=mix(c,env*(1.12+.55*noite),reflectivity);')
  m.fragmentShader=f
  return pista
}
export {ACAB}
