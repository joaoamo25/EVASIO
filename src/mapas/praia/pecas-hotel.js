// Hotéis com sacada de verdade perto do carro (laje, divisória, guarda-corpo) e uma caixa com a mesma fachada longe.
import * as T from 'three'
import {Malha,materialProprio} from '../pecas/monta.js'

// Acabamento: 0 reboco, 1 pedaço exato da fachada (uv do atlas), 2 fachada repetida, 3 grade de barras, 4 vidro, 5 telhado de telha.
export function materialHotel(ctx,fachada){
  const mat=materialProprio(ctx.u,/*glsl*/`
    uniform sampler2D fachada;
    void main(){
      vec3 n=normalize(N),V=cameraPosition-P;float dist=length(V);V/=dist;
      if(dot(n,V)<0.)n=-n;
      int m=int(Tipo.x+.5);
      vec3 c=Cor*Tinta.rgb;float vidro=0.;
      vec4 f=texture2D(fields,vec2(P.x+P.z,P.y)*.043);
      if(m==1)c*=texture2D(fachada,Uv).rgb*1.06;
      else if(m==2){
        // Tipo.y guarda a casa do atlas. Uv em repetições.
        vec2 canto=vec2(mod(Tipo.y,2.)*.5,.5-floor(Tipo.y*.5)*.5),dx=dFdx(Uv)*.5,dy=dFdy(Uv)*.5;
        c*=textureGrad(fachada,canto+(.004+.992*fract(Uv))*.5,dx,dy).rgb*1.02;
      }else if(m==3){
        float w=fwidth(Uv.x),b=abs(fract(Uv.x*7.7)-.5);
        if(w*7.7>.55||b>.13)discard;
      }else if(m==4){vidro=1.;c*=.5+.8*texture2D(fields,floor(Uv*vec2(.6,.31)+.5)*.173+Tinta.a).g;}
      else if(m==5)c*=(.78+.4*f.g)*(1.-.35*smoothstep(.30,.5,abs(fract(Uv.y*3.2)-.5))*(1.-smoothstep(.1,.5,fwidth(Uv.y*3.2))));
      else{
        float esc=texture2D(fields,vec2((P.x+P.z)*.21,P.y*.024)).g;
        c*=(.92+.14*f.r)*(1.-.09*smoothstep(.55,.85,esc)*(1.-abs(n.y)));
      }
      vec3 cor=iluminado(c,n,P,1.);
      if(vidro>.0){
        vec3 r=reflect(-V,n);float fr=.22+.6*pow(1.-sat(dot(n,V)),3.);
        cor=mix(cor,mix(mist,bounce*1.5,sat(r.y*1.6)),fr);
        cor+=keyLight*pow(sat(dot(r,sun)),160.)*1.2;
      }
      gl_FragColor=vec4(aerial(cor,P),1.);
    }`,{uniforms:{fachada:{value:fachada}},side:T.DoubleSide})
  mat.name='Hotéis';return mat
}
const v=(x,y,z)=>new T.Vector3(x,y,z)
// Janelas recortadas do atlas, em fração da imagem inteira com o zero em cima (x0,y0,x1,y1).
const px=(x0,y0,x1,y1)=>[x0/1000,1-y1/1000,x1/1000,1-y0/1000]
const cel={
  branco:{casa:0,baia:[0,1,2,3].flatMap(b=>[0,1,2,3].map(a=>px(8+b*125,44+a*85.6,118+b*125,113+a*85.6))),andaresNoAtlas:5.85,baias:4},
  creme:{casa:1,baia:[0,1].flatMap(b=>[0,1,2,3,4].map(a=>px(629+b*250.5,44+a*79.2,747+b*250.5,112+a*79.2))),andaresNoAtlas:6.3,baias:4},
  azul:{casa:2,baia:[0,1].flatMap(b=>[0,1,2,3,4].map(a=>px(2+b*340,512+a*82.4,157+b*340,576+a*82.4))),andaresNoAtlas:6.1,baias:3},
  rosa:{casa:3,baia:[0,1].flatMap(b=>[0,1,2,3].map(a=>px(633+b*122,524+a*97.8,745+b*122,598+a*97.8))),andaresNoAtlas:5.1,baias:4}
}
function pedaco(m,a,b,c,d,uv,cor){
  const k=m.ponto(a,cor,1,0,uv[0],uv[1]);m.ponto(b,cor,1,0,uv[2],uv[1]);m.ponto(c,cor,1,0,uv[2],uv[3]);m.ponto(d,cor,1,0,uv[0],uv[3])
  m.idx.push(k,k+1,k+2,k,k+2,k+3)
}
function faceRepetida(m,a,b,h,casa,nx,ny,cor){
  const k=m.ponto(a,cor,2,casa,0,0);m.ponto(b,cor,2,casa,nx,0);m.ponto(v(b.x,b.y+h,b.z),cor,2,casa,nx,ny);m.ponto(v(a.x,a.y+h,a.z),cor,2,casa,0,ny)
  m.idx.push(k,k+1,k+2,k,k+2,k+3)
}
// Frente e fundos são as faces +z e -z, com sacada. Base no zero. Devolve {perto, longe}.
export function hotel(acaso,{tipo='branco',baias=6,larg=3.7,andares=10,pe=3.15,fundo=15,sacada=1.6,parede=[.77,.73,.66],laje=[.86,.83,.77],guarda='barra',terreo=4.4,telhado=false}){
  const A=cel[tipo],L=baias*larg,alto=andares*pe,x0=-L/2,m=new Malha(),q=new Malha(),escuro=parede.map(e=>e*.55),bege=[.70,.64,.54]
  const nucleo=(k,com)=>{
    // Térreo recuado de vidro, com colunas.
    k.caixa(0,-1.5,0,L-2.4,terreo+1.5,fundo-2.2,[.23,.27,.28],{t:com?4:0})
    if(com)for(const s of [-1,1]){
      // Caixilho, faixa de luz do saguão e parede de pedra clara na ponta.
      const z=s*(fundo/2-1.07);k.caixa(0,2.75,z,L-2.4,.12,.10,laje);k.caixa(0,.0,z,L-2.4,.45,.14,bege)
      for(let x=-L/2+1.4;x<L/2-1;x+=1.85)k.caixa(x,.2,z,.08,terreo-.5,.10,laje)
      k.caixa(0,3.3,s*(fundo/2-1.6),L-3,.25,.3,[.95,.80,.55],{luz:.5})
      k.caixa(-L*.36,-1.5,s*(fundo/2-.9),L*.2,terreo+1.4,.5,bege)
    }
    k.caixa(0,terreo-.35,0,L+1.2,.42,fundo+sacada*2+.8,laje)
    k.caixa(0,terreo+alto,0,L+.3,1.05,fundo+sacada*1.2,laje)
    k.caixa(L*.18*(acaso()<.5?-1:1),terreo+alto+1,0,L*.24,3.2,fundo*.42,parede)
    k.caixa(-L*.30,terreo+alto+1,fundo*.1,2.6,1.3,2.2,[.55,.54,.52])
  }
  nucleo(m,true);nucleo(q,false)
  if(telhado)for(const k of [m,q])k.caixa(0,terreo+alto+1.02,0,L+2.4,3.4,fundo+sacada*2+2,[.46,.25,.17],{t:5,topo:.35})
  for(let i=0;i<=baias;i+=Math.max(1,Math.round(baias/4)))for(const s of [-1,1])m.caixa(x0+i*larg,-1.5,s*(fundo/2+sacada-.35),.55,terreo+1.2,.55,laje)
  // Empenas: parede lisa com uma coluna de janelas pequenas.
  for(const s of [-1,1]){
    m.caixa(s*(L/2+.02),terreo,0,.30,alto,fundo+sacada*2,parede);q.caixa(s*(L/2+.02),terreo,0,.30,alto,fundo+sacada*2,parede)
    for(let a=0;a<andares;a++)for(const z of [-fundo*.16,fundo*.20]){
      const y=terreo+a*pe+1.0,x=s*(L/2+.19)
      m.face(v(x,y,z+s*.75),v(x,y,z-s*.75),v(x,y+1.35,z-s*.75),v(x,y+1.35,z+s*.75),[.20,.24,.27],4)
      m.caixa(x,y-.12,z,.10,.10,1.8,laje)
    }
    // Sacada do meio, a que olha pro mar.
    for(let a=0;a<andares;a++){
      const y=terreo+a*pe,x=s*(L/2+.16)
      m.face(v(x+s*.02,y+.1,s*1.7),v(x+s*.02,y+.1,-s*1.7),v(x+s*.02,y+2.45,-s*1.7),v(x+s*.02,y+2.45,s*1.7),[.24,.29,.31],4)
      m.caixa(x+s*.75,y-.1,0,1.5,.2,4,laje,{fundo:true});m.caixa(x+s*1.45,y+.1,0,.09,.95,4,guarda==='cheia'?parede:laje);for(const z of [-1.96,1.96])m.caixa(x+s*.75,y+.1,z,1.5,.95,.09,guarda==='cheia'?parede:laje)
    }
  }
  for(const s of [-1,1]){
    const zf=s*fundo/2,ze=s*(fundo/2+sacada)
    faceRepetida(q,v(-s*L/2,terreo,ze),v(s*L/2,terreo,ze),alto,A.casa,baias/A.baias,andares/A.andaresNoAtlas,[.96,.95,.93])
    for(let a=0;a<andares;a++){
      const y=terreo+a*pe
      m.caixa(0,y-.10,s*(fundo/2+sacada/2),L,.22,sacada+.02,laje,{fundo:true})
      for(let b=0;b<baias;b++){
        const x=x0+b*larg,uv=A.baia[Math.floor(acaso()*A.baia.length)],e=[.80,.79,.78]
        const p=[v(x,y+.1,zf),v(x+larg,y+.1,zf),v(x+larg,y+pe-.1,zf),v(x,y+pe-.1,zf)]
        s>0?pedaco(m,p[0],p[1],p[2],p[3],uv,e):pedaco(m,p[1],p[0],p[3],p[2],uv,e)
      }
      const g=y+.12
      if(guarda==='cheia')m.caixa(0,g-.12,ze-s*.07,L,1.12,.14,parede)
      else{
        m.caixa(0,g+.94,ze-s*.05,L,.07,.07,[.93,.92,.90]);m.caixa(0,g+.08,ze-s*.05,L,.05,.05,[.93,.92,.90])
        if(guarda==='vidro')m.face(v(-L/2,g+.12,ze-s*.05),v(L/2,g+.12,ze-s*.05),v(L/2,g+.92,ze-s*.05),v(-L/2,g+.92,ze-s*.05),[.55,.68,.68],4)
        else m.face(v(-L/2,g+.12,ze-s*.05),v(L/2,g+.12,ze-s*.05),v(L/2,g+.94,ze-s*.05),v(-L/2,g+.94,ze-s*.05),[.90,.89,.87],3)
      }
      // Uma ou outra sacada com cadeira ou toalha.
      for(let b=0;b<baias;b++)if(acaso()<.30)m.caixa(x0+(b+.25+acaso()*.5)*larg,y+.12,s*(fundo/2+sacada*.5),.6,.75,.6,acaso()<.4?[.30,.46,.52]:[.86,.84,.80])
    }
    for(let b=1;b<baias;b++)m.caixa(x0+b*larg,terreo,s*(fundo/2+sacada/2),.18,alto,sacada,parede)
  }
  void escuro;void bege
  return {perto:m.geometria(),longe:q.geometria()}
}
// Casa térrea de telhado de quatro águas, pra vila perto do farol e fundos dos jardins.
export function casa(acaso,{larg=11,fundo=8,alto=3.1,parede=[.84,.80,.72],telha=[.42,.24,.17]}={}){
  const m=new Malha(),L=larg,F=fundo
  m.caixa(0,-.2,0,L,alto+.2,F,parede);m.caixa(0,-5,0,L+.5,4.95,F+.5,[.40,.34,.28]) // embasamento fundo: a casa também para em ladeira
  const e=.7,y=alto,h=y+2.1,A=v(-L/2-e,y,F/2+e),B_=v(L/2+e,y,F/2+e),C=v(L/2+e,y,-F/2-e),D=v(-L/2-e,y,-F/2-e),M=v(-L*.22,h,0),N_=v(L*.22,h,0)
  m.face(A,B_,N_,M,telha,5).face(C,D,M,N_,telha,5).face(B_,C,N_,N_,telha,5).face(D,A,M,M,telha,5)
  m.caixa(0,y-.14,0,L+e*2,.14,F+e*2,[.80,.77,.70],{fundo:true})
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=(i-1)*L*.3,z=s*(F/2+.03),w=i===1?1.0:1.5,b=i===1?0:.9,t=i===1?2.15:1.25
    m.face(v(x-s*w/2,b,z),v(x+s*w/2,b,z),v(x+s*w/2,b+t,z),v(x-s*w/2,b+t,z),i===1?[.36,.24,.17]:[.20,.25,.28],i===1?0:4)
  }
  for(const x of [-L/2-.35,L/2+.35])m.caixa(x,0,F/2+.4,.14,y,.14,[.90,.88,.84])
  return m.geometria()
}
