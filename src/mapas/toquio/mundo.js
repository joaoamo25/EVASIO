// Neon: junta a rua, a via expressa, o caracol, a ponte e o túnel. As peças próprias estão em pecas-*.js.
import {BufferAttribute,BufferGeometry,Mesh,Vector3 as V} from 'three'
import {CHUNK,altitude,noise,pave,random,roadPoint} from '../../route.js'
import {ACAB,CAMADA,Malha,carregaImagens,criaCidade,criaLuzes,criaPista,criaPostes,materialProprio,montaMundo,poeHorizonte} from '../pecas/monta.js'
import {BORDA,CRUZ,RUA,VIADUTO,marco} from './tracado.js'
import {espelha,materialRua,molhaPista} from './pecas-material.js'
import {desenhaQuadra,limpaPlanta,livre,luzesDaQuadra} from './pecas-quadra.js'
import {VAO,luzesDoCruzamento,acendeTunel,bordaTunel,bordaVia,detalhes,luzesDoCaracol,luzesDoTunel,luzesDosVarais,luzesDoPatio,aneisDePredio,limpaAnel,naVia,noTunel} from './pecas-via.js'

const BAIA=[385,985] // x do cais de cada lado do canal
// Chão da cidade e paredão do cais. O mar do jogo aparece sozinho onde não tem chão.
function criaChao(ctx){
  const mat=materialProprio(ctx.u,/*glsl*/`void main(){
    if(passId>.5&&passId<1.5)discard;
    vec3 n=normalize(N);
    vec4 a=texture2D(fields,P.xz*.013),b=texture2D(fields,P.xz*.11);
    vec3 c=vec3(.085,.085,.095)*(.6+.5*a.g+.4*b.r);
    vec3 cor=iluminado(c,n,P,0.);
    // Rua de lá embaixo: poça de luz de poste e loja, sem lâmpada de verdade.
    vec2 g=P.xz/vec2(31.,27.),id=floor(g);
    float s=hash21(id),r=length(fract(g)-.5-.25*(vec2(s,fract(s*7.))-.5));
    vec3 l=mix(vec3(1.,.60,.26),mix(vec3(1.,.25,.55),vec3(.25,.7,1.),step(.5,fract(s*13.))),step(.62,s));
    cor+=l*exp(-r*r*16.)*.24*n.y*(.6+.8*b.g);
    gl_FragColor=vec4(aerial(cor,P),1.);}`)
  mat.name='Chão da cidade'
  const m=new Malha(),y=RUA-.62,L=3200,q=(x,z,h=y)=>new V(x,h,z),n=8
  const placa=(x0,x1)=>{for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=a=>x0+(x1-x0)*a/n,z=a=>-L-1400+2*L*a/n;m.face(q(x(i),z(j+1)),q(x(i+1),z(j+1)),q(x(i+1),z(j)),q(x(i),z(j)),[.1,.1,.1])}}
  placa(-L,BAIA[0]);placa(BAIA[1],L)
  for(const [x,s] of [[BAIA[0],1],[BAIA[1],-1]])m.face(q(x,s*L-1400,-3),q(x,-s*L-1400,-3),q(x,-s*L-1400),q(x,s*L-1400),[.1,.1,.1])
  const o=new Mesh(m.geometria(),mat);o.name='Chão da cidade';o.frustumCulled=false;o.layers.set(CAMADA.PISO);ctx.scene.add(o)
  return {raiz:o,materiais:[mat],solta(){o.removeFromParent();o.geometry.dispose();mat.dispose()}}
}
// Canal embaixo da ponte: a cidade da outra margem escorrida na água, conta fechada e um quadrado só.
function criaAgua(ctx){
  const mat=materialProprio(ctx.u,/*glsl*/`
  uniform vec2 margem;
  void main(){
    vec3 d=P-cameraPosition;float dist=length(d);d/=dist;
    vec2 e=P.xz*.045+clock*vec2(.011,.017),g=P.xz*.0091-clock*vec2(.006,.003);
    vec4 a=texture2D(fields,e),b=texture2D(fields,g),h=texture2D(fields,P.xz*.21+clock*vec2(-.03,.02));
    float longe=smoothstep(40.,420.,dist);
    vec2 r=(a.rg-.5)*.20*(1.-.6*longe)+(b.rg-.5)*.16+(h.rb-.5)*.13*(1.-longe);
    vec3 n=normalize(vec3(r.x,1.,r.y)),R=reflect(d,n);R.y=abs(R.y);
    float t=((R.x>0.?margem.y:margem.x)-P.x)/(abs(R.x)<.02?.02*sign(R.x+.001):R.x);
    float z=P.z+R.z*t,y=R.y*t;
    vec3 luz=vec3(0.);
    for(int i=0;i<2;i++){
      float w=i==0?9.:23.,id=floor(z/w)+float(i)*71.+(R.x>0.?0.:500.),s=hash21(vec2(id,3.1)),q=fract(z/w)-.5;
      vec3 c=s<.30?vec3(1.,.62,.28):s<.52?vec3(.85,.93,1.):s<.68?vec3(.15,.75,1.):s<.84?vec3(1.,.22,.55):vec3(.5,.3,1.);
      luz+=c*exp(-q*q*(i==0?26.:12.))*step(.34,fract(s*17.))*exp(-y/(7.+46.*fract(s*7.)))*(i==0?.62:.40);
    }
    float fr=.05+.95*pow(1.-sat(dot(-d,n)),4.);
    vec3 cor=vec3(.012,.018,.032)+(mist*.62+brilhoCeu.rgb*.4+luz*1.15/(1.+t*.0011))*fr;
    cor+=(luzDeRua(vec3(0.,1.,0.),P)*.10);
    gl_FragColor=vec4(aerial(cor,P),1.);
  }`,{uniforms:{margem:{value:[BAIA[0],BAIA[1]]}}})
  mat.name='Canal'
  const m=new Malha(),n=10;for(let i=0;i<4;i++)for(let j=0;j<n;j++){const x=a=>BAIA[0]+(BAIA[1]-BAIA[0])*a/4,z=a=>-4600+3400*a/n;m.face(new V(x(i),.06,z(j+1)),new V(x(i+1),.06,z(j+1)),new V(x(i+1),.06,z(j)),new V(x(i),.06,z(j)),[0,0,0])}
  const o=new Mesh(m.geometria(),mat);o.name='Canal';o.layers.set(CAMADA.LONGE);ctx.scene.add(o)
  return {raiz:o,solta(){o.removeFromParent();o.geometry.dispose();mat.dispose()}}
}
// Rua que cruza a nossa: dois pedaços do mesmo asfalto molhado saindo do cruzamento.
function travessa(pista){
  return {noTrecho(i,g){
    if(Math.floor(CRUZ/CHUNK)!==i)return
    const pos=[],nor=[],uv=[],tom=[],meia=[],idx=[]
    for(const lado of [-1,1]){
      const b=pos.length/3,n=14
      for(let a=0;a<=n;a++)for(const d of [CRUZ-11.5,CRUZ+11.5]){
        const l=lado*(pave(CRUZ)+.2+a*8),p=roadPoint(d,l,-.03);p.y=roadPoint(CRUZ,0).y-.03-(a?0:.02)
        pos.push(p.x,p.y,p.z);nor.push(0,1,0);uv.push(l,d);tom.push(0,0,0);meia.push(400)
        if(a&&d>CRUZ){const k=pos.length/3-1;idx.push(k-3,k-2,k-1,k-2,k,k-1)}
      }
    }
    const G=new BufferGeometry(),A=(k,v,n)=>G.setAttribute(k,new BufferAttribute(new Float32Array(v),n))
    A('position',pos,3);A('normal',nor,3);A('uv',uv,2);A('tone',tom,3);A('meia',meia,1);G.setIndex(idx);G.computeBoundingSphere()
    const o=new Mesh(G,pista.material);o.name='travessa';o.userData.own=true;o.layers.set(1);o.renderOrder=-3;g.add(o)
  }}
}
// Roda-gigante acesa na outra margem: o marco que se vê da ponte. Uma malha só, parada.
function criaRoda(ctx,mat){
  const m=new Malha(),R=42,c=new V(1052,RUA+48,-3140),aco=[.42,.46,.52],n=36
  const p=(a,r,z=0)=>new V(c.x+z,c.y+Math.sin(a)*r,c.z+Math.cos(a)*r),luz=(a,b,cor,f)=>m.tubo(a,b,.34,.34,cor,{lados:4,t:ACAB.LUZ,luz:f,tampa:false})
  for(let k=0;k<n;k++){
    const a=k/n*6.2832,b=(k+1)/n*6.2832,cor=[[.15,.85,1],[1,.22,.62],[.55,.35,1],[1,.62,.25]][Math.floor(k/3)%4]
    for(const z of [-1.6,1.6]){luz(p(a,R,z),p(b,R,z),cor,2.6);luz(p(a,R*.93,z),p(b,R*.93,z),cor,1.3);if(k%2===0)luz(p(a,2,z*.4),p(a,R*.93,z),cor,.8)}
    if(k%2===0){const q=p(a,R+2.4);m.caixa(q.x,q.y-1.6,q.z,2,2.4,2,[.85,.88,.92],{t:ACAB.LUZ,luz:.5})}
  }
  for(const z of [-6,6])for(const s of [-1,1])m.tubo(new V(c.x+z,RUA-1,c.z+s*20),new V(c.x+z*.4,c.y,c.z),.9,.6,aco,{lados:6,t:ACAB.LUZ,luz:.18})
  const o=new Mesh(m.geometria(),mat);o.name='Roda-gigante';o.layers.set(CAMADA.LONGE);ctx.scene.add(o)
  espelha(o,ctx.u,ctx.rig.vazia)
  return {raiz:o,solta(){o.removeFromParent();o.geometry.dispose()}}
}
export async function monta(ctx){
  limpaPlanta()
  const {u}=ctx
  const [ceu,im]=await Promise.all([
    poeHorizonte(ctx,'./mapas/toquio/horizonte.webp',{repete:3,luz:1.5,nevoa:.06,base:-1.2,tom:[.62,.70,.92]}),
    carregaImagens({rua:'./mapas/toquio/rua.webp',vitrine:'vitrines_toquio.webp',vitrineLuz:'vitrines_toquio_luz.webp',paineis:'paineis_toquio.webp',fachada:'fachadas_toquio.webp',fachadaLuz:'fachadas_toquio_luz.webp'})
  ])
  const material=materialRua(u,im)
  const guia=[.36,.355,.35],piso=[.25,.25,.262]
  const calcada=[[[.10,-.05],[.10,.15,guia,ACAB.CONCRETO],[.32,.16,guia,ACAB.CALCADA],[3.7,.21,piso,ACAB.CALCADA],[3.72,-.6,piso,ACAB.CONCRETO]]]
  const borda=d=>noTunel(d)?bordaTunel(d):naVia(d)||d>=BORDA.ponte?bordaVia():calcada
  const pista=molhaPista(criaPista(ctx,{
    centro:'tracejada',corCentro:'branca',periodo:10,pinta:4,corA:[.145,.146,.156],corB:[.16,.158,.164],
    materialLateral:material,esquerda:borda,direita:borda,
    detalhe(m,d0,d1){acendeTunel(m);detalhes(m,d0,d1);desenhaQuadra(m,d0/CHUNK)}
  }),{cruza:CRUZ})
  const estende=pista.noTrecho
  pista.noTrecho=(i,g)=>{estende(i,g);for(const o of g.children)if(o.material===material)espelha(o,u,ctx.rig.vazia)}
  const cidade=criaCidade(ctx,{
    imagens:{fachada:im.fachada,fachadaLuz:im.fachadaLuz},andares:[4,4,4,4],vidro:[.05,.1,.05,.35],max:520,alcance:900,
    predios(i,acaso,poe,d0){
      if(d0<-300||d0>marco.tunel+200)return
      const p=new V()
      if(d0<marco.caracol+40||d0>marco.cais+120&&d0<marco.ponte-90)for(const lado of [-1,1])for(let k=0;k<4;k++){
        const via=naVia(d0),d=d0+acaso()*80,larg=16+acaso()*18,prof=16+acaso()*12,recuo=(via?26:20)+k*20+acaso()*14
        roadPoint(d,lado*(pave(d)+recuo+prof/2),0,p)
        const alt=(via?26:24)+acaso()**1.6*70+k*7,f=Math.floor(acaso()*4),luz=.18+acaso()*.35
        if(p.x>BAIA[0]-30&&p.x<BAIA[1]+20||!livre(p.x,p.z,d,24+Math.max(larg,prof)*.7))continue
        poe({d,lado,recuo,larg,prof,alt,base:RUA-1-altitude(d),fachada:f,luz,vitrine:-1})
      }
      // Beira do canal, dos dois lados: a cidade que se vê da ponte.
      if(d0>marco.ponte-90&&d0<marco.tunel)for(let k=0;k<9;k++){
        const oeste=acaso()<.5,x=oeste?BAIA[0]-24-acaso()*120:BAIA[1]+24+acaso()*120,z=-2900+(acaso()*2-1)*620
        const larg=18+acaso()*22,alt=16+acaso()**2*80,f=Math.floor(acaso()*4)
        if(!livre(x,z,1e6,30+larg*.7))continue
        poe({x,z,giro:oeste?Math.PI/2:-Math.PI/2,base:RUA-1,larg,prof:20,alt,fachada:f,luz:.35+acaso()*.3,vitrine:-1})
      }
      // Em volta do caracol: um anel de prédios baixos com painel no telhado, e a cidade atrás.
      if(d0<=marco.caracol&&d0+80>marco.caracol)for(const o of aneisDePredio())poe({x:o.x,z:o.z,giro:o.giro,base:RUA-1,larg:o.larg,prof:14,alt:o.alt,fachada:o.f,luz:.45,vitrine:o.v})
      if(d0>=marco.caracol-80&&d0<marco.cais)for(let k=0;k<4;k++){
        const a=acaso()*6.283,r=112+acaso()*60,c=roadPoint(marco.caracol+100),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r,larg=16+acaso()*14
        if(!livre(x,z,1e6,14+larg*.7)||x>BAIA[0]-30)continue
        poe({x,z,giro:a,base:RUA-1,larg,prof:18,alt:16+acaso()**1.4*48,fachada:Math.floor(acaso()*4),luz:.2+acaso()*.3,vitrine:-1})
      }
    }
  })
  // Lâmpada branca nos postes da rua, sódio na via, branca azulada na ponte.
  const braco=new Malha()
  braco.tubo(new V(0,6.3,0),new V(-1.2,6.75,0),.035,.03,[.3,.31,.32],{lados:5,t:ACAB.METAL})
  braco.caixa(-1.45,6.70,0,.62,.10,.22,[.3,.31,.32],{t:ACAB.METAL,fundo:true}).caixa(-1.45,6.655,0,.5,.05,.17,[1,.93,.82],{t:ACAB.LUZ,luz:1.9,fundo:true})
  const daRua=d=>d<marco.rampa-20&&Math.abs(d-CRUZ)>=20&&Math.abs(d-VIADUTO)>=4
  const rua=criaPostes(ctx,{cada:VAO,lado:'ambos',recuo:.82,altura:6.65,braco:1.17,cor:[1,.86,.66],forca:.62,raio:13,modelo:braco,onde:daRua})
  const via=criaPostes(ctx,{cada:26,lado:'ambos',recuo:.70,altura:7.4,braco:1.7,cor:[1,.60,.22],forca:1.7,raio:21,onde:d=>naVia(d)&&d>marco.rampa+20&&d<marco.caracol+150})
  const cais=criaPostes(ctx,{cada:30,lado:'ambos',recuo:.9,altura:7.6,braco:1.9,cor:[.86,.93,1],forca:1.35,raio:20,onde:d=>d>marco.cais+4&&d<marco.tunel+4})
  const acerta={update({d}){
    // Risco de lâmpada no asfalto: vale o poste do trecho em que o carro está.
    const w=u.postes.value,c=u.posteCor.value,q=(passo,lado,alto,f,cor)=>{w.set(passo,lado,alto,f);c.set(...cor,0)}
    if(d<marco.rampa)q(VAO,pave(d)+.82-1.45,6.65,.26,[1,.86,.66])
    else if(d<marco.caracol+150)q(26,pave(d)+.7-1.98,7.4,.62,[1,.60,.22])
    else if(d<marco.cais)q(34,4,7,0,[1,1,1])
    else if(d<marco.tunel)q(30,pave(d)+.9-2.18,7.6,.50,[.86,.93,1])
    else q(8,2.42,6.28,.30,[.86,.94,1])
  }}
  const luzes=criaLuzes(ctx,{forca:.62,fontes:i=>[...luzesDoCruzamento(i),...rua.fontes(i),...via.fontes(i),...cais.fontes(i),...luzesDaQuadra(i),...luzesDosVarais(i),...luzesDoPatio(i),...luzesDoCaracol(i),...luzesDoTunel(i)]})
  const solta={solta(){for(const t of Object.values(im))t.dispose();limpaPlanta()}}
  return montaMundo(ctx,[criaChao(ctx),criaAgua(ctx),criaRoda(ctx,material),pista,travessa(pista),cidade,rua,via,cais,luzes,acerta,ceu,solta])
}
