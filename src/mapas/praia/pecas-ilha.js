// A ilha: altura lida de uma imagem (tools/praia/ilha.py), cor do chão e a malha de longe, que mostra o vulcão desde a largada.
import * as T from 'three'
import {common} from '../../light.js'
import {asset} from '../../asset.js'
import {CAMADA,carregaImagem} from '../pecas/monta.js'

export const X0=-2560,Z0=-7400,P=8,W=520,H=1080,PASTA='./mapas/praia/'
const LARG=W*P,ALTO=H*P

export async function leAltura(){
  const b=await (await fetch(asset(PASTA+'ilha_alt.webp'))).blob()
  const im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):Object.assign(document.createElement('canvas'),{width:W,height:H})
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);im.close?.()
  const px=g.getImageData(0,0,W,H).data,h=new Float32Array(W*H)
  for(let i=0;i<h.length;i++)h[i]=(px[i*4]*256+px[i*4+1])/50-40
  const casa=(i,j)=>h[Math.min(H-1,Math.max(0,j))*W+Math.min(W-1,Math.max(0,i))]
  const cub=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
  // Curva suave entre os pontos: na praia não aparece degrau.
  return (x,z)=>{
    const u=(x-X0)/P,v=(z-Z0)/P,i=Math.floor(u),j=Math.floor(v),t=u-i,s=v-j
    const l=k=>cub(casa(i-1,j+k),casa(i,j+k),casa(i+1,j+k),casa(i+2,j+k),t)
    return cub(l(-1),l(0),l(1),l(2),s)
  }
}
// Cor do chão de perto: a cor da ilha manda, a textura de areia, grama ou lava dá o miúdo.
// Copa de árvore salpicada no verde: dá escala ao morro sem gastar um triângulo.
const mata=/*glsl*/`
vec3 comMata(vec3 c,vec3 p,float d,float ny){
  float verde=smoothstep(.0,.09,c.g-c.r)*.85+.15,k=1.-smoothstep(1500.,3200.,d);
  float em=smoothstep(.90,.72,ny); // ladeira forte: projeta de lado, senão a mancha escorre
  float a=mix(texture2D(fields,p.xz*.021).g,texture2D(fields,vec2(p.x-p.z,p.y*1.3)*.019).g,em),b=mix(texture2D(fields,p.xz*.0077).b,texture2D(fields,vec2(p.x-p.z,p.y*1.4)*.0071).b,em);
  return c*(1.+k*(.16*(b-.5)*2.-verde*.42*smoothstep(.52,.64,a)+.10));
}
`
export const corDoChao=mata+/*glsl*/`
uniform sampler2D ilhaCor,ilhaLuz,areiaT,gramaT,lavaT;
vec3 corPronta;
// Mesmo ar da malha de longe: na divisa entre as duas não pode aparecer degrau de neblina.
vec3 arDaIlha(vec3 c,vec3 p){vec3 v=p-cameraPosition;float d=length(v);return mix(c,fogTint(v/d)*vec3(.93,.97,1.04),1.-exp(-d*.00015));}
#define aerial arDaIlha
#define praia corPronta
vec3 corChao(vec3 p,inout vec3 n,vec4 m,float perto){
  vec2 q=(p.xz-vec2(${X0}.,${Z0}.))/vec2(${LARG}.,${ALTO}.);
  vec3 c=texture2D(ilhaCor,q).rgb,l=texture2D(ilhaLuz,q).rgb;
  float dist=length(p-cameraPosition),longe=smoothstep(60.,220.,dist);
  vec4 f=texture2D(fields,p.xz*.043),g=texture2D(fields,p.xz*.19);
  // De longe vale o relevo fino guardado na imagem; o triângulo é grande demais pra mostrar sulco.
  vec3 fino=vec3(l.r*2.-1.,0.,l.b*2.-1.);fino.y=sqrt(max(.05,1.-dot(fino.xz,fino.xz)));
  n=normalize(mix(n,fino,longe*smoothstep(26.,60.,m.x)));
  float areia=m.y,lava=m.z;
  float borda=(f.r-.5)*2.4+(g.g-.5)*1.5;
  vec3 a=texture2D(areiaT,p.xz*.31).rgb,a2=texture2D(areiaT,p.xz*.047+.3).rgb;
  vec3 gr=texture2D(gramaT,p.xz*.52).rgb*mix(vec3(1.),texture2D(gramaT,p.xz*.083).rgb*2.,.45);
  gr=mix(gr,vec3(.49),smoothstep(28.,110.,dist)*.8);
  vec3 lv=texture2D(lavaT,p.xz*.17+p.y*.09).rgb;
  vec3 seco=vec3(.87,.80,.66)*mix(vec3(1.),(a*.65+a2*.35)*2.,.62)*(.95+.12*f.b);
  // Areia pisada: marcas largas perto da avenida, lisa perto da água.
  seco*=1.-.10*smoothstep(.52,.70,g.b+.2*f.g)*smoothstep(1.2,2.6,p.y);
  vec3 relva=mix(vec3(.255,.300,.125),vec3(.435,.425,.215),smoothstep(.34,.66,f.g*.6+g.r*.4))*gr*2.;
  vec3 solta=c*mix(mix(gr,vec3(.5),longe*.6),lv,sat(lava))*2.;
  float ehAreia=smoothstep(.42,.58,areia+borda*.10);
  // Capim avança na areia em línguas, com terra clara entre os dois.
  float falha=smoothstep(.50,.62,f.b*.6+g.r*.4+.25*areia);
  relva=mix(relva,seco*.93,falha*.55*smoothstep(.02,.4,areia));
  // Corte da encosta: terra vermelha e pedra vulcânica à mostra onde é íngreme.
  float ing=smoothstep(.975,.86,n.y+(f.g-.5)*.13+(g.r-.5)*.06)*smoothstep(0.,.25,lava)*(1.-longe*.6);
  // Projeta pelos dois lados do mundo e mistura: girar a textura com a normal riscava tudo.
  float eixo=smoothstep(.40,.60,abs(n.x)/(abs(n.x)+abs(n.z)+.001)),qy=p.y*1.15;
  vec2 qv=vec2(p.x+p.z,qy);
  vec3 lt=mix(texture2D(lavaT,vec2(p.x,qy)*.21).rgb*mix(vec3(1.),texture2D(lavaT,vec2(p.x,qy)*.063+.4).rgb*2.,.6),
    texture2D(lavaT,vec2(p.z,qy)*.21).rgb*mix(vec3(1.),texture2D(lavaT,vec2(p.z,qy)*.063+.4).rgb*2.,.6),eixo);
  vec3 barro=mix(vec3(.365,.262,.190),vec3(.530,.428,.315),smoothstep(.35,.65,texture2D(fields,vec2(qv.x*.02,qv.y*.16)).r))*mix(lt*1.75,vec3(.82),smoothstep(35.,150.,dist)*.65);
  float gramado=(1.-smoothstep(0.,.35,lava))*(1.-smoothstep(60.,130.,m.x));
  vec3 terra=mix(mix(solta,relva,gramado*(1.-longe*.35)),barro,ing);
  c=mix(terra,seco,ehAreia*(1.-lava));
  if(m.x>45.)c=mix(c,comMata(c,p,dist,n.y),smoothstep(45.,140.,m.x)*(1.-areia));
  c*=mix(1.,.55+.45*l.g,smoothstep(90.,260.,dist)); // sombra grande do morro, além do alcance da sombra do carro
  corPronta=c;
  return c;
}
`
export async function ligaTexturas(){
  const [cor,luz,areia,grama,lava]=await Promise.all([carregaImagem(PASTA+'ilha_cor.webp'),carregaImagem(PASTA+'ilha_luz.webp'),
    ...['areia','grama','lava'].map(n=>carregaImagem(PASTA+n+'.webp',{repete:true}))])
  cor.flipY=luz.flipY=false;cor.needsUpdate=luz.needsUpdate=true
  return {ilhaCor:{value:cor},ilhaLuz:{value:luz},areiaT:{value:areia},gramaT:{value:grama},lavaT:{value:lava}}
}
// Tudo que fica além do terreno detalhado. Perto do carro esta malha afunda e some debaixo do chão de verdade.
export async function malhaDeLonge(ctx,tex){
  const b=await (await fetch(asset(PASTA+'ilha.bin'))).arrayBuffer(),n=new Uint16Array(b,0,1)[0],t=new Uint32Array(b,4,1)[0]
  const q=new Uint16Array(b,8,n*3),pos=new Float32Array(n*3)
  for(let i=0;i<n;i++){pos[i*3]=X0+q[i*3]*P/2;pos[i*3+1]=q[i*3+2]/50-40;pos[i*3+2]=Z0+q[i*3+1]*P/2}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(new Uint16Array(b,8+n*6,t*3),1))
  const mat=new T.ShaderMaterial({name:'Ilha ao longe',uniforms:{...ctx.u,ilhaCor:tex.ilhaCor,ilhaLuz:tex.ilhaLuz},
    vertexShader:/*glsl*/`varying vec3 P;varying vec2 q;
      void main(){P=position;q=(P.xz-vec2(${X0}.,${Z0}.))/vec2(${LARG}.,${ALTO}.);
        float d=distance(P.xz,cameraPosition.xz);P.y-=1.5+120.*(1.-smoothstep(840.,1120.,d));
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`,
    fragmentShader:common+mata+/*glsl*/`varying vec3 P;varying vec2 q;uniform sampler2D ilhaCor,ilhaLuz;
      void main(){
        if(P.y<-.4)discard;
        vec3 c=texture2D(ilhaCor,q).rgb,l=texture2D(ilhaLuz,q).rgb,n=vec3(l.r*2.-1.,0.,l.b*2.-1.);
        n.y=sqrt(max(.05,1.-dot(n.xz,n.xz)));
        c=comMata(c,P,distance(P,cameraPosition),n.y);
        c*=bounce*(.847+.306*n.y)*(.86+.14*l.g)+keyLight*(sat(dot(n,sun))*.95+.05)*l.g;
        vec3 v=P-cameraPosition;float d=length(v);
        // Ar mais limpo que o da pista: o vulcão tem que aparecer nítido lá da largada.
        float ar=1.-exp(-d*.00015);
        gl_FragColor=vec4(mix(c,fogTint(v/d)*vec3(.93,.97,1.04),ar),1.);
      }`})
  const m=new T.Mesh(g,mat);m.name='Ilha ao longe';m.layers.set(CAMADA.LONGE);m.renderOrder=12;m.frustumCulled=false;m.matrixAutoUpdate=false
  ctx.scene.add(m)
  return {raiz:m,solta(){m.removeFromParent();g.dispose();mat.dispose();for(const k in tex)tex[k].value.dispose()}}
}
