// A beira da avenida: guia, gramado, calçada e o muro baixo de pedra vulcânica, com textura de verdade.
import {CHUNK,noise,pave,roadPoint} from '../../route.js'
import {Malha,carregaImagem,materialProprio} from '../pecas/monta.js'
import {PASTA} from './pecas-ilha.js'

// Acabamentos desta peça (vão no `tipo` do vértice).
export const B={CONCRETO:0,GRAMA:1,CALCADA:2,PEDRA:3,REBOCO:4,AREIA:5,MADEIRA:6,LAVA:7}
export async function materialBorda(ctx,tex){
  const [muro,muroN]=await Promise.all(['muro','muro_n'].map(n=>carregaImagem(PASTA+n+'.webp',{repete:true})))
  const mat=materialProprio(ctx.u,/*glsl*/`
    uniform sampler2D muroT,muroN,areiaT,gramaT,lavaT;
    void main(){
      vec3 n=normalize(N),V=cameraPosition-P;float dist=length(V);V/=dist;
      if(dot(n,V)<0.)n=-n;
      int m=int(Tipo.x+.5);
      vec3 c=Cor;float s=1.,brilho=0.;
      float perto=1.-smoothstep(20.,70.,dist);
      vec4 f=texture2D(fields,P.xz*.071),g=texture2D(chip,P.xz*.62);
      if(m==3){
        vec2 q=Uv*vec2(.44,.52);
        vec3 t=texture2D(muroT,q).rgb,h=texture2D(muroN,q).rgb*2.-1.;
        vec3 T=normalize(abs(n.y)>.8?vec3(1.,0.,.01):vec3(n.z,0.,-n.x)),Bn=cross(n,T);
        n=normalize(n*max(.35,h.z)+(T*h.x+Bn*h.y)*1.25*perto);
        c*=t*vec3(1.66,1.55,1.42)*(.82+.42*texture2D(fields,Uv*.045).g);
        // Topo queimado de sol e pé sujo de areia.
        c=mix(c,vec3(.62,.545,.42)*(.7+t.g),smoothstep(.30,.0,Tipo.y+(f.g-.5)*.35)*.55);
        c*=.80+.30*smoothstep(0.,.6,Tipo.y);
      }else if(m==1){
        vec3 t=texture2D(gramaT,P.xz*.52).rgb*mix(vec3(1.),texture2D(gramaT,P.xz*.083).rgb*2.,.45)*2.;
        c=mix(vec3(.255,.300,.125),vec3(.435,.425,.215),smoothstep(.34,.68,f.g*.6+f.r*.45))*t;
        c=mix(c,vec3(.60,.51,.37)*(.7+.6*t.g),smoothstep(.60,.76,f.b*.7+g.b*.3)*.7);
        c*=.72+.28*smoothstep(0.,.18,Tipo.y);
      }else if(m==2){
        // Placas de 1,5 m, cada uma num tom, com junta serrada.
        vec2 q=vec2(Uv.x,Uv.y/1.5),j=abs(fract(q)-.5);float aa=clamp(fwidth(q.y),.001,.5);
        c*=(.90+.16*hash21(floor(q)))*(.84+.30*f.b)*(1.+(g.b-.47)*.45*perto);
        c*=1.-.42*smoothstep(.487-aa*.5,.496,j.y)*(1.-smoothstep(.08,.3,aa));
        c=mix(c,vec3(.72,.62,.47),smoothstep(.62,.80,f.r*.6+g.g*.3)*.45);
      }else if(m==5){
        vec3 a=texture2D(areiaT,P.xz*.31).rgb;
        c*=a*2.*(.82+.34*f.g)*(1.+(g.b-.47)*.6*perto);
      }else if(m==7){
        vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
        c*=Tinta.rgb*(texture2D(lavaT,P.zy*.37).rgb*w.x+texture2D(lavaT,P.xz*.37).rgb*w.y+texture2D(lavaT,P.xy*.37).rgb*w.z)*2.1*(.75+.5*f.g);
      }else if(m==6)c*=.75+.5*texture2D(fields,Uv.yx*vec2(1.3,.09)).b;
      else{
        c*=(.82+.32*texture2D(fields,vec2(P.x+P.z,P.y)*.071).r)*(1.+(g.b-.47)*(m==0?.55:.16)*perto);
        if(m==4){
          float esc=texture2D(fields,vec2((P.x+P.z)*.21,P.y*.024)).g;
          c*=1.-.24*smoothstep(.55,.85,esc)*(1.-abs(n.y));c*=.74+.26*smoothstep(0.,.35,Tipo.y);
        }else{
          float aa=clamp(fwidth(Uv.y),.001,1.);
          c*=1.-.35*smoothstep(.488-aa*.3,.497,abs(fract(Uv.y/2.4)-.5))*(1.-smoothstep(.15,.6,aa));
        }
      }
      gl_FragColor=vec4(aerial(iluminado(c,n,P,1.),P),1.);
    }`,{uniforms:{muroT:{value:muro},muroN:{value:muroN},areiaT:tex.areiaT,gramaT:tex.gramaT,lavaT:tex.lavaT},side:2})
  mat.name='Beira'
  return {mat,solta(){muro.dispose();muroN.dispose();mat.dispose()}}
}
const a=(d,k)=>noise(d*.9+k,k*3.7)-.5
// Faixa contínua ao longo da estrada. pontos(d) -> [[lateral além do piso, altura, cor, acabamento, altura do chão], ...]
export function faixaAoLongo(m,d0,d1,lado,pontos,passo=4){
  let antes
  const n=Math.max(1,Math.round((d1-d0)/passo))
  for(let k=0;k<=n;k++){
    const d=d0+(d1-d0)*k/n,W=pave(d),l=pontos(d).map(p=>({p:roadPoint(d,lado*(W+p[0]),p[1]).clone(),cor:p[2],t:p[3]??0,h:p[4]??p[1]}))
    let u=0
    for(let i=0;i<l.length;i++){if(i)u+=l[i].p.distanceTo(l[i-1].p);l[i].u=u}
    if(antes)for(let i=1;i<l.length;i++){
      const c=l[i].cor,t=l[i].t,b=m.pos.length/3
      // Pedra: o desenho corre deitado no muro. O resto usa u na largura e v no comprimento.
      const uv=(o,e)=>t===B.PEDRA?[e,o.u]:[o.u-l[1].u,e],e0=d-(d1-d0)/n
      const q=(o,e)=>m.ponto(o.p,c,t,o.h,...uv(o,e))
      q(antes[i-1],e0);q(l[i-1],d);q(l[i],d);q(antes[i],e0)
      m.idx.push(...(lado>0?[b,b+2,b+1,b,b+3,b+2]:[b,b+1,b+2,b,b+2,b+3]))
    }
    antes=l
  }
}
const areia=[.74,.64,.48],concreto=[.60,.575,.53],placa=[.535,.50,.455],verde=[.3,.36,.13],creme=[.80,.72,.585],pedra=[1,1,1]
export const muroDePedra=(alto=.70,terra=.34)=>d=>{
  const h=alto+.10*a(d*.21,3)+.09*a(d,1),x=.02*a(d,7)
  return [[-.10,-.055,areia,B.AREIA],[-.06+.10*a(d*2,9),.004,areia,B.AREIA],[terra+.10*a(d*3,5),.02+.03*a(d*2,2),areia,B.AREIA],
    [.52+x,.05,areia,B.AREIA],[.56+x,.30,pedra,B.PEDRA,.3],[.62+x*2,h-.05,pedra,B.PEDRA,h],[.70+.05*a(d*1.3,4),h+.03*a(d*2,8),pedra,B.PEDRA,.9],
    [1.0+.05*a(d*1.1,6),h+.02*a(d*2.3,2),pedra,B.PEDRA,.95],[1.10,h-.08,pedra,B.PEDRA,h],[1.16,-.5,pedra,B.PEDRA,.1]]
}
const guia=(h=.14)=>[[.02,-.06],[.06,h-.02,concreto,B.CONCRETO],[.10,h+.005,concreto,B.CONCRETO],[.30,h+.012,concreto,B.CONCRETO]]
export const calcadao=d=>[...guia(),[.31,.13,verde,B.GRAMA,0],[.9,.165,verde,B.GRAMA,.2],[2.0,.16,verde,B.GRAMA,.2],[2.05,.165,placa,B.CALCADA],[4.0,.17,placa,B.CALCADA],[4.05,.13,verde,B.GRAMA,.05],[5.2,.12,verde,B.GRAMA,.2],[5.3,-.5,verde,B.GRAMA,.1]]
export const beiraDeMato=d=>[...guia(),[.31,.12,verde,B.GRAMA,0],[1.1,.10,verde,B.GRAMA,.2],[2.3,-.02,verde,B.GRAMA,.2],[2.6,-.5,verde,B.GRAMA,.1]]
// Muro baixo dos jardins, com pilar e vão de entrada.
export function muroDeJardim(m,d0,d1,{afasta=5.45,alto=1.15,cor=creme,pilar=true}={}){
  faixaAoLongo(m,d0,d1,1,()=>[[afasta,-.4],[afasta,alto,cor,B.REBOCO,alto],[afasta-.05,alto+.01,cor,B.REBOCO,1],[afasta-.05,alto+.09,cor,B.REBOCO,1],[afasta+.27,alto+.09,cor,B.REBOCO,1],[afasta+.27,alto,cor,B.REBOCO,1],[afasta+.22,-.4,cor,B.REBOCO,0]],6)
  if(pilar)for(const d of [d0,d1]){
    faixaAoLongo(m,d-.26,d+.26,1,()=>[[afasta-.14,-.4],[afasta-.14,alto+.34,cor,B.REBOCO,1],[afasta+.38,alto+.34,cor,B.REBOCO,1],[afasta+.38,-.4,cor,B.REBOCO,0]],1)
    for(const e of [-.26,.26]){
      const W=pave(d),q=(l,h)=>roadPoint(d+e,W+l,h).clone(),k=m.pos.length/3
      for(const [l,h] of [[afasta-.14,-.4],[afasta+.38,-.4],[afasta+.38,alto+.34],[afasta-.14,alto+.34]])m.ponto(q(l,h),cor,B.REBOCO,Math.max(0,h),l,h)
      m.idx.push(...(e<0?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2]))
    }
  }
}
// Peça: chama desenha(malha,d0,d1) em cada pedaço de 80 m.
export function criaBeira(ctx,material,desenha,camada=0){
  return {noTrecho(i,grupo){
    const m=new Malha();desenha(m,i*CHUNK,(i+1)*CHUNK)
    if(m.vazia)return
    const o=new ctx.T.Mesh(m.geometria(),material.mat)
    o.name='beira';o.userData.own=true;o.layers.set(camada);grupo.add(o)
  },solta(){material.solta()}}
}
