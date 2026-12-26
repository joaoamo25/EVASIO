// A estrada: piso de asfalto ou terra, faixas pintadas e o que acompanha a borda (guia, calçada, mureta, grade).
// Segue a estrada da ficha sozinha, inclusive onde ela alarga.
import * as T from 'three'
import {common} from '../../light.js'
import {glint} from '../../luz-pista.js'
import {riscosGLSL} from '../../asfalto.js'
import {tunnelLampColors} from '../../tunnels-light.js'
import {CHUNK,PAVE,bank,clamp,faixas,heading,pave,piso,ranges,roadPoint,smooth,tunnels} from '../../route.js'
import {ACAB,Malha,materialPadrao,parado} from './base.js'

const vertice=/*glsl*/`
invariant gl_Position;
attribute vec3 tone;
attribute float meia;
varying vec3 P,N,tunel;
varying vec2 coord;
varying float W;
void main(){
  P=position;N=normal;coord=uv;tunel=tone;W=meia;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`
const comum=/*glsl*/`
varying vec3 P,N,tunel;
varying vec2 coord;
varying float W;
uniform sampler2D chip,weather,mirrorMap;
uniform mat4 mirrorVP;
uniform float damp,rain;
uniform vec4 linhas[8];   // x = lugar em metros, y = meia largura, z = período (0 = contínua), w = trecho pintado do período
uniform vec4 corLinhas[8];
uniform vec4 bordaCor;    // a = distância da linha de borda até o fim do piso (0 = sem linha)
uniform vec3 pisoA,pisoB;
`
// Poças, espelho e respingo com a mesma conta do asfalto da serra: o som e o pneu leem a mesma máscara.
const asfalto=/*glsl*/`
vec2 rings(vec2 p,float t){
  vec2 id=floor(p);
  float phase=hash21(id)*12.584+t,life=fract(phase),r0=hash21(id+floor(phase)*5.97);
  vec2 q=fract(p)-vec2(r0,fract(133.71*r0))*.3-.35;
  float r=length(q),x=(r-.34*life)*27.;
  float curve=sin(x*2.35)*max(0.,1.-abs(x*.318));
  return q*inversesqrt(dot(q,q)+.001)*curve*(1.-smoothstep(.41,1.,life))*smoothstep(.0,.11,life);
}
vec4 pintura(float gasto){
  float fw=max(.002,fwidth(coord.x)),fd=max(.004,fwidth(coord.y));
  vec4 r=vec4(0.);
  for(int i=0;i<8;i++){
    vec4 q=linhas[i];
    if(q.y<=0.)break;
    float a=1.-smoothstep(q.y-fw*.5,q.y+fw*.5,abs(coord.x-q.x));
    a*=min(1.,2.*q.y/fw);
    if(q.z>0.){
      float s=abs(mod(coord.y+5.,q.z)-q.z*.5);
      a*=mix(1.-smoothstep(q.w*.5-fd*.5,q.w*.5+fd*.5,s),q.w/q.z,smoothstep(.5,2.,fd/q.z*4.));
    }
    if(a>r.a)r=vec4(corLinhas[i].rgb,a);
  }
  if(bordaCor.a>0.){
    float a=1.-smoothstep(.055-fw*.5,.055+fw*.5,abs(abs(coord.x)-W+bordaCor.a));
    a*=min(1.,.11/fw);
    if(a>r.a)r=vec4(bordaCor.rgb,a);
  }
  r.a*=gasto;
  return r;
}
void main(){
  vec3 norm=normalize(N),v=cameraPosition-P;
  float dist=length(v);v/=dist;
  // lane: distância do eixo como se a pista tivesse a largura da serra. O desgaste da borda cai no lugar certo.
  float lane=max(0.,abs(coord.x)-W+4.25),d=coord.y;
  vec2 uv=coord;
  if(passId>1.5){
    vec4 chipTex=texture2D(chip,uv*.213);
    vec3 c=(pisoA+(chipTex.b-.5)*.2)*(1.-texture2D(weather,uv*vec2(.087,.071)).g*.378*damp);
    vec4 t=pintura(.8);c=mix(c,t.rgb,t.a);
    c*=bounce*.974+keyLight*.379*surfaceLight(P,norm)+luzDeRua(norm,P);
    gl_FragColor=vec4(aerial(c,P),1.);
    return;
  }
  vec4 rock=texture2D(chip,uv*.359),grit=texture2D(chip,uv*vec2(.129,.166)+.418);
  vec4 top=texture2D(weather,uv*vec2(.087,.071)),shape=texture2D(fields,uv*vec2(.044,.018));
  float fine=(rock.b-.5)*.8+(grit.b-.5)*.58,large=(top.r-.5)*.55+(shape.z-.5)*.45,grain=large+fine;
  float shoulder=smoothstep(3.63,4.52,lane+.19*grain),sideGutter=smoothstep(3.85,4.334,lane+grain*.07);
  float laneWear=.5+.5*sin(abs(coord.x)*3.59+.3+shape.x*.49);
  float wear=smoothstep(.03,1.,laneWear)*smoothstep(.19,.62,abs(coord.x))*(1.-shoulder);
  float inside=max(tunel.r,max(tunel.g,tunel.b));
  float wet=damp*(1.-inside*.442);
  float water=top.g*.95+shape.y*.39+.074*fine+.083*shoulder-wear*.053;
  float puddle=smoothstep(.643,.783,water+.029*rain)*wet;
  float moisture=wet*sat(.28+water*.56+fine*.06+laneWear*.035);
  float rough=sat(.643-.31*moisture-.321*puddle);
  float shading=staticShadow(P+norm*.046+sun*.036)*(1.-inside);
  vec3 amb=bounce*(.847+.306*norm.y+.055*norm.x)*mix(1.,.377,inside)+luzDeRua(norm,P);
  float lampPhase=.5-.5*cos(d*.7853981634);
  amb+=tunel*(.264+.511*lampPhase)*.8;
  vec3 base=mix(pisoA,pisoB,sideGutter);
  base+=large*.159+fine*.285;
  base*=1.-.091*wear-.19*moisture-.16*puddle;
  base*=1.-noite*moisture*.42-noite*puddle*.22;
  base-=top.a*.131;
  vec4 tinta=pintura(smoothstep(-.44,-.16,fine+.41*large-top.a*.57));
  base=mix(base,tinta.rgb*.93+grain*.25,tinta.a*.86);
  float occlusion=1.-.44*smoothstep(3.96,4.588,lane)-.109*shoulder;
  float ao;
  // Farol quebrado escurece, mas nunca apaga a estrada de quem está fugindo.
  vec4 lampadas=max(lampOutput[0],vec4(.55,.55,0.,0.)*noite);
  vec3 artificial=localLight(P,playerPos,playerDir,brakePower,max(inside,lampsOn),grain,lampadas,ao);
  artificial*=1.-.14*noite;
  if(farol>.001)artificial+=farolLuz(norm,P)*(farol*.82*(1.-inside)*mix(lampadas.x,lampadas.y,.5));
  vec3 giroPiso=sireneLuz(norm,P);
  if(crashLight.w>0.){
    vec3 q=crashLight.xyz-P;
    artificial+=vec3(1.,.317,.059)*crashLight.w*.63/(.31+dot(q,q));
  }
  for(int i=0;i<6;i++){
    vec4 car=cars[i];vec3 dp=car.xyz-P;
    if(dot(dp,dp)<1089.){
      float a;
      artificial+=localLight(P,car.xyz,axes[i],car.w,max(inside,lampsOn),grain,lampOutput[i+1],a);
      ao*=a;
    }
  }
  vec2 bump=(rock.rg-.5)*.87+(grit.rg-.5)*.36+(top.br-.5)*.21;
  if(rain>.025&&inside<.88&&dist<24.&&puddle>.02){
    vec2 pulses=rings(uv*1.911,clock*2.37)+rings(uv*2.746-.318,clock*3.13)*.759;
    float strength=rain*puddle*(1.-inside)*(1.-smoothstep(6.,24.,dist));
    bump+=pulses*strength*.783;
    artificial+=vec3(.247,.279,.326)*abs(pulses.x+pulses.y)*strength;
  }
  vec3 nr=normalize(norm+vec3(bump.x,0.,bump.y)*(.273-.208*puddle));
  float nH=sat(dot(nr,normalize(v+sun))),fres=pow(1.-sat(dot(norm,v)),3.16);
  vec4 clip=mirrorVP*vec4(P,1.);
  vec2 uvRefl=clip.xy/clip.w*.5+.5,texels=uvRefl*vec2(textureSize(mirrorMap,0));
  vec2 du=dFdx(texels),dv=dFdy(texels);
  float lod=min(3.,.5*log2(max(1.,max(dot(du,du),dot(dv,dv)))))+.29+rough*2.33;
  float distortion=mix(.061,.007,puddle)*(.4+.6*(1.-smoothstep(6.,150.,dist)));
  uvRefl+=(bump*distortion+((top.rb-.5)*.0035+(grit.rg-.5)*.0011)*puddle)*vec2(.694,1.278);
  vec3 env=textureLod(mirrorMap,clamp(uvRefl,.002,.998),lod).rgb;
  float valid=smoothstep(0.,.04,min(min(uvRefl.x,uvRefl.y),min(1.-uvRefl.x,1.-uvRefl.y)));
  float reflectivity=(.033+fres*.316)*moisture+(.31+.36*fres)*puddle+.036*fres;
  reflectivity*=(1.-tinta.a*.34)*smoothstep(0.,.135,damp)*valid*(1.-.61*shoulder)*(1.-smoothstep(75.,201.,dist));
  vec3 c=base*(amb+keyLight*(.32+.41*max(0.,dot(norm,sun)))*shading*shading+artificial*mix(.84,1.24,noite)+giroPiso*1.25)*occlusion;
  c=mix(c,env*(1.+.55*noite),reflectivity);
  vec3 luzes=vec3(0.);
  if(reflexos>0&&noite+farol>.2&&damp>.03&&dist<90.){
    vec3 lamina=normalize(norm+vec3(bump.x,0.,bump.y)*mix(.050,.012,puddle));
    float filme=(sat(moisture*1.35)*.72+puddle*.75)*(1.-.45*shoulder)*(1.-inside*.6)*(.62+.76*smoothstep(-.35,.45,fine+.4*large));
    luzes=riscos(P,lamina,v,dist,coord.x,d,filme,mix(.030,.0032,sat(puddle*1.2)),inside);
  }
  float spec=.107*pow(nH,53.)+moisture*.287*pow(nH,284.)+puddle*1.91*pow(nH,1441.);
  c+=keyLight*(spec+.267*pow(nH,114.)*smoothstep(.601,.891,rock.b+.204*grit.b-.163*wear)*(1.-.86*puddle))*shading;
  if(inside>.01){
    vec3 R=reflect(-v,nr);
    float h=max(.062,R.y);
    vec3 ray=R*(6.28/h);
    float rs=d+dot(ray,playerDir),rx=coord.x+dot(ray.xz,vec2(-playerDir.z,playerDir.x));
    float bar=exp(-abs(abs(rx)-2.42)*.94-max(0.,abs(mod(rs,8.)-4.)-1.12)*.81);
    c+=tunel*bar*(.048+.205*puddle)*smoothstep(.06,.434,h);
  }
  c+=artificial*mix(.21+moisture*.31+fine*.14,.030+.13*max(0.,fine+.22)*(1.-.6*puddle),noite);
  c=c*ao+luzes*(.35+.65*ao);
  gl_FragColor=vec4(aerial(c,P),1.);
}`
// Terra batida: dois trilhos compactados por mão, cascalho solto no meio e na borda, sem pintura nem espelho.
const terra=/*glsl*/`
void main(){
  vec3 norm=normalize(N),v=cameraPosition-P;
  float dist=length(v);v/=dist;
  float lane=max(0.,abs(coord.x)-W+4.25),d=coord.y;
  vec4 larga=texture2D(fields,coord*vec2(.061,.012)),media=texture2D(fields,coord*vec2(.33,.071)+.3);
  float perto=1.-smoothstep(14.,52.,dist);
  vec4 pedra=texture2D(chip,coord*.71),areia=texture2D(chip,coord*.223+.4);
  // Trilho a cada 1,75 m, com o desvio de quem passou antes.
  float x=coord.x+(larga.r-.5)*.55;
  float trilho=smoothstep(.25,.92,.5+.5*cos((abs(x)-1.12)*3.59))*smoothstep(.2,.6,abs(x))*(1.-smoothstep(3.2,3.9,lane));
  float solto=(1.-trilho)*smoothstep(.36,.7,media.g*.6+larga.b*.5);
  float borda=smoothstep(3.4,4.4,lane+media.r*.5);
  vec3 c=mix(pisoA,pisoB,sat(larga.g*.8+media.b*.5-.2));
  c*=.80+.42*media.r+(areia.b-.47)*.34*perto;
  c=mix(c,c*vec3(.80,.78,.77),trilho*.62);
  c=mix(c,pisoB*(.72+.75*pedra.b),solto*.55+borda*.35);
  c*=1.-.42*damp*(.6+.4*trilho);
  // Costela de vaca: ondinha atravessada onde o carro freia e acelera.
  float costela=sin(d*7.4+media.r*3.)*smoothstep(.45,.75,larga.a)*trilho*(1.-smoothstep(9.,34.,dist));
  vec2 bump=(pedra.rg-.5)*(.45+.75*solto)*perto+(media.ra-.5)*.5+vec2(0.,costela*.22);
  vec3 n=normalize(norm+vec3(bump.x,0.,bump.y)*.62);
  float ao,grain=media.r-.5;
  vec3 farois=localLight(P,playerPos,playerDir,brakePower,lampsOn,grain,lampOutput[0],ao);
  if(crashLight.w>0.){vec3 q=crashLight.xyz-P;farois+=vec3(1.,.317,.059)*crashLight.w*.63/(.31+dot(q,q));}
  for(int i=0;i<6;i++){
    vec4 car=cars[i];vec3 dp=car.xyz-P;
    if(dot(dp,dp)<1089.){float a;farois+=localLight(P,car.xyz,axes[i],car.w,lampsOn,grain,lampOutput[i+1],a);ao*=a;}
  }
  farois*=1.-.14*noite;
  if(farol>.001)farois+=farolLuz(n,P)*farol*.82;
  float sh=surfaceLight(P,norm);
  vec3 luz=bounce*(.847+.306*n.y+.055*n.x)+luzDeRua(n,P)+sireneLuz(n,P)+keyLight*(.16+.92*sat(dot(n,sun)))*sh;
  vec3 cor=c*(luz+farois*(.72+.16*costela));
  cor+=keyLight*sh*.05*pow(sat(dot(n,normalize(v+sun))),18.);
  gl_FragColor=vec4(aerial(cor*ao,P),1.);
}`

const branca=[.86,.84,.78],amarela=[.90,.66,.14]
const paleta={branca,amarela}
// Linhas a partir das faixas da ficha. centro: 'tracejada' | 'dupla' | 'continua' | 'nada'.
function linhasDasFaixas({centro='tracejada',corCentro='branca',periodo=9,pinta=3.42}){
  const r=[],cor=c=>Array.isArray(c)?c:paleta[c]||branca
  const entre=lista=>{const s=[...lista].sort((a,b)=>a-b);for(let i=1;i<s.length;i++)r.push([(s[i]+s[i-1])/2,.055,periodo,pinta,branca])}
  entre(faixas.ida);entre(faixas.volta)
  if(faixas.volta.length){
    const a=Math.max(...faixas.volta),b=Math.min(...faixas.ida),m=(a+b)/2
    if(centro==='dupla')r.push([m-.13,.055,0,0,cor(corCentro)],[m+.13,.055,0,0,cor(corCentro)])
    else if(centro==='continua')r.push([m,.06,0,0,cor(corCentro)])
    else if(centro==='tracejada')r.push([m,.055,periodo,pinta,cor(corCentro)])
  }
  return r
}

// Perfis prontos pra borda. Cada ponto é [distância pra fora do fim do piso, altura, cor, acabamento].
// O trecho entre dois pontos usa a cor do segundo. dentro: true espelha pros dois lados.
const cinza=[.47,.455,.42],claro=[.60,.585,.55],metal=[.44,.455,.47],barro=[.30,.25,.185]
export const perfis={
  acostamento:({larg=3,cor=barro}={})=>[[.33,-.03],[larg,-.10,cor,ACAB.TERRA],[larg+1.6,-.75,cor,ACAB.TERRA]],
  guia:({altura=.14}={})=>[[.10,-.05],[.10,altura,claro,ACAB.CONCRETO],[.30,altura+.01,claro,ACAB.CONCRETO],[.32,-.2,cinza,ACAB.CONCRETO]],
  calcada:({larg=3.6,altura=.14,cor=[.43,.42,.40]}={})=>[[.10,-.05],[.10,altura,claro,ACAB.CONCRETO],[.32,altura+.01,claro,ACAB.CONCRETO],[larg,altura+.05,cor,ACAB.CALCADA],[larg+.02,-.6,cinza,ACAB.CONCRETO]],
  mureta:({altura=.86,cor=claro}={})=>[[.30,-.05],[.36,.10,cor,ACAB.CONCRETO],[.52,.33,cor,ACAB.CONCRETO],[.60,altura,cor,ACAB.CONCRETO],[.80,altura,cor,ACAB.CONCRETO],[.88,.33,cor,ACAB.CONCRETO],[1.04,-.1,cor,ACAB.CONCRETO]],
  grade:()=>[[.46,.46],[.40,.52,metal,ACAB.METAL],[.46,.60,metal,ACAB.METAL],[.46,.65,metal,ACAB.METAL],[.40,.73,metal,ACAB.METAL],[.46,.80,metal,ACAB.METAL],[.50,.80,metal,ACAB.METAL]]
}

const u0=new T.Vector3(),u1=new T.Vector3()
// Puxa um perfil ao longo da estrada, de d0 a d1. lado: -1 esquerda, 1 direita.
export function extruda(m,d0,d1,lado,perfil,{passo=4,base=0}={}){
  let antes
  for(let d=d0;d<=d1+.001;d+=passo){
    const W=pave(d),linha=perfil.map(([x,y])=>roadPoint(d,lado*(W+x),y+base).clone())
    if(antes)for(let i=1;i<perfil.length;i++){
      const [,,cor=cinza,t=0]=perfil[i],q=[antes[i-1],linha[i-1],linha[i],antes[i]]
      if(lado<0)q.reverse()
      const larg=q[0].distanceTo(q[3]),k=[]
      for(const [j,p] of q.entries()){
        const longe=j===1||j===2
        const fora=lado>0?j>1:j<2
        k.push(m.ponto(p,cor,t,0,perfil[i-1][0]+(fora?larg:0),(longe?d:d-passo)))
      }
      m.idx.push(k[0],k[2],k[1],k[0],k[3],k[2])
    }
    antes=linha
  }
  return m
}

// opções:
//   piso: 'asfalto' | 'terra' (padrão: o da ficha)   corA, corB: cor do piso no meio e na borda
//   centro, corCentro, periodo, pinta: linha do meio   linhas: [[lugar, meiaLargura, período, pintado, cor], ...] troca tudo
//   borda: 'branca' | 'amarela' | null                 esquerda, direita: lista de perfis (ver perfis) ou função (d)=>lista
//   detalhe(malha,d0,d1): acrescenta o que quiser ao pedaço (postes baixos, juntas, tachões)
export function criaPista(ctx,op={}){
  const {u}=ctx,deTerra=(op.piso??piso.tipo)!=='asfalto'
  const lista=op.linhas??linhasDasFaixas(op),L=[],C=[]
  for(let i=0;i<8;i++){
    const [x=0,w=0,per=0,on=0,cor=branca]=lista[i]??[]
    L.push(new T.Vector4(x,w,per,on));C.push(new T.Vector4(...(Array.isArray(cor)?cor:paleta[cor]||branca),1))
  }
  if(lista.length>8)console.warn('Pista: só cabem 8 linhas pintadas')
  const borda=op.borda===null?null:paleta[op.borda??'branca']||op.borda
  const material=new T.ShaderMaterial({name:deTerra?'Terra':'Asfalto',vertexShader:vertice,side:T.DoubleSide,
    fragmentShader:common+comum+glint+(deTerra?terra:riscosGLSL+asfalto),
    uniforms:{...u,linhas:{value:L},corLinhas:{value:C},bordaCor:{value:new T.Vector4(...(borda||branca),borda?op.recuoBorda??.313:0)},
      pisoA:{value:new T.Vector3(...(op.corA??(deTerra?[.46,.29,.19]:[.321,.317,.318])))},
      pisoB:{value:new T.Vector3(...(op.corB??(deTerra?[.52,.37,.25]:[.373,.347,.309])))}}})
  const lateral=op.materialLateral??materialPadrao(u)
  const larguraMax=PAVE,n=Math.max(7,2*Math.ceil(larguraMax/1.5)+1)
  // Faixas mais juntas perto da borda, onde o caimento e a sarjeta aparecem.
  const xs=Array.from({length:n},(_,i)=>{const t=i/(n-1)*2-1;return Math.sign(t)*(1-(1-Math.abs(t))**1.25)})
  const doLado=(v,d)=>typeof v==='function'?v(d):v
  return {
    material,lateral,materiais:[material,lateral],
    noTrecho(i,grupo){
      const d0=i*CHUNK,d1=d0+CHUNK,linhasD=CHUNK/2+1,total=n*linhasD
      const pos=new Float32Array(total*3),nor=new Float32Array(total*3),uv=new Float32Array(total*2),tone=new Float32Array(total*3),meia=new Float32Array(total)
      const idx=new Uint16Array((n-1)*(linhasD-1)*6),p=new T.Vector3()
      let k=0,q=0
      for(let r=0;r<linhasD;r++){
        const d=d0+r*2,W=pave(d),a=heading(d),b=bank(d)
        const tun=ranges(d,tunnels,3),peso=tun?smooth(-3,4,Math.min(d-tun[0],tun[1]-d)):0
        const rgb=peso?tunnelLampColors[tunnels.indexOf(tun)%tunnelLampColors.length]:null
        for(let j=0;j<n;j++,k++){
          const l=xs[j]*(W+.335)
          roadPoint(d,l,-.00117*l*l,p).toArray(pos,k*3)
          roadPoint(d-1,l,0,u0);roadPoint(d+1,l,0,u1).sub(u0)
          u0.set(Math.cos(a),b-.00234*l,Math.sin(a)).cross(u1).normalize().toArray(nor,k*3)
          uv[k*2]=l;uv[k*2+1]=d;meia[k]=W
          if(rgb)for(let c=0;c<3;c++)tone[k*3+c]=rgb[c]*peso
          if(r&&j){const e=k;idx[q++]=e-n-1;idx[q++]=e-n;idx[q++]=e-1;idx[q++]=e-n;idx[q++]=e;idx[q++]=e-1}
        }
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3))
      g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('tone',new T.BufferAttribute(tone,3));g.setAttribute('meia',new T.BufferAttribute(meia,1))
      g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere()
      const mesh=new T.Mesh(g,material)
      mesh.name='road';mesh.userData.own=true;mesh.layers.set(1);mesh.renderOrder=-3
      grupo.userData.asphalt=pos       // o reflexo só é desenhado até onde o piso alcança na tela
      grupo.add(mesh)
      const m=new Malha()
      for(const [lado,v] of [[-1,op.esquerda],[1,op.direita]])for(const perfil of doLado(v,d0)??[])extruda(m,d0,d1,lado,perfil,{passo:op.passo??4})
      op.detalhe?.(m,d0,d1)
      if(!m.vazia){
        const borda=new T.Mesh(m.geometria(),lateral)
        borda.name='borda';borda.userData.own=true
        grupo.add(borda)
      }
    },
    solta(){material.dispose();lateral.dispose()}
  }
}
// Repete algo a cada tantos metros dentro de um pedaço, sem perder nem dobrar item na emenda.
export function cada(d0,d1,passo,f){
  for(let k=Math.ceil(d0/passo);k*passo<d1;k++)f(k*passo,k)
}
export {parado}
