// Prédios aos montes numa chamada de desenho: uma caixa por prédio e a fachada desenhada no material,
// de um atlas de imagem (2 x 2 fachadas + 4 vitrines) ou, sem imagem, janelas calculadas.
import * as T from 'three'
import {CHUNK,bank,heading,pave,random,roadPoint} from '../../route.js'
import {CAMADA,materialProprio} from './base.js'

const vertice=/*glsl*/`
attribute vec4 dado;   // x = fachada (0 a 3), y = vitrine (0 a 3, -1 sem), z = fração de janelas acesas, w = sorteio
attribute vec3 tinta;
varying vec3 P,N,Cor,Q;
varying vec2 Uv,Tipo;
varying vec4 Tinta;
flat varying vec4 Dado; // flat: o sorteio tem que ser idêntico em todo o prédio
flat varying vec3 Medida,L;
void main(){
  Medida=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  L=normal;Q=position*Medida;Dado=dado;
  N=mat3(instanceMatrix)*(normal/(Medida*Medida));
  Cor=tinta;Tinta=vec4(1.);Tipo=vec2(0.);Uv=uv;
  P=(instanceMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`
const fragmento=/*glsl*/`
varying vec3 Q;
flat varying vec4 Dado;
flat varying vec3 Medida,L;
uniform float acende,vitrineAlta,brilhoJanela,brilhoVitrine;
uniform vec4 andares;    // andares desenhados em cada uma das 4 fachadas
uniform vec4 vidro;      // 0 a 1: quanto cada fachada reflete o céu
uniform float peDireito; // metros por andar
#ifdef ATLAS
uniform sampler2D fachada;
#endif
#ifdef ATLAS_LUZ
uniform sampler2D fachadaLuz;
#endif
#ifdef VITRINE
uniform sampler2D vitrine;
#endif
#ifdef VITRINE_LUZ
uniform sampler2D vitrineLuz;
#endif
vec4 cela(sampler2D t,vec2 uv,vec2 canto,vec2 tam,vec2 dx,vec2 dy){
  return textureGrad(t,canto+(.004+.992*fract(uv))*tam,dx*tam,dy*tam);
}
void main(){
  vec3 n=normalize(N),V=cameraPosition-P;
  float dist=length(V);V/=dist;
  if(dot(n,V)<0.)n=-n;
  int f=int(Dado.x+.5);
  float cima=step(.5,abs(L.y)),h=Q.y;
  // Largura da face em que estamos e posição nela, em metros, a partir da quina.
  float deLado=step(.5,abs(L.x));
  float larg=mix(Medida.x,Medida.z,deLado);
  float x=mix(Q.x*sign(L.z+.001),-Q.z*sign(L.x+.001),deLado)+larg*.5;
  vec3 c,luz=vec3(0.);
  float espelho=vidro[f];
  float terreo=Dado.y>-.5?vitrineAlta:0.;
  if(cima>.5){
    c=vec3(.20,.20,.20)*(.8+.5*texture2D(fields,P.xz*.07).g);
    espelho=0.;
  }else if(h<terreo){
    // Vão de loja com largura igual à altura, ajustado pra caber inteiro na face.
    float n0=max(1.,floor(larg/vitrineAlta+.35)),vao=floor(x/larg*n0);
    vec2 uv=vec2(x/larg*n0,h/vitrineAlta),dx=dFdx(uv),dy=dFdy(uv);
    float sorte=hash21(vec2(vao+Dado.w*91.,Dado.w*37.+deLado));
    float qual=floor(mod(Dado.y+floor(sorte*2.6)+vao,4.));
    #ifdef VITRINE
      vec2 canto=vec2(qual*.25,0.),tam=vec2(.25,1.);
      c=cela(vitrine,uv,canto,tam,dx,dy).rgb;
      #ifdef VITRINE_LUZ
        luz=cela(vitrineLuz,uv,canto,tam,dx,dy).rgb;
      #else
        luz=c*smoothstep(.55,.9,max(c.r,max(c.g,c.b)));
      #endif
    #else
      vec2 g=fract(uv);
      float v=step(.07,g.x)*step(g.x,.93)*step(.10,g.y)*step(g.y,.72);
      c=mix(vec3(.16,.15,.15),vec3(.12,.13,.14),v);
      luz=mix(vec3(1.,.74,.42),vec3(.72,.88,1.),step(.6,sorte))*v*(.55+.45*g.y);
      float faixa=step(.78,g.y)*step(g.y,.94)*step(.1,g.x)*step(g.x,.9);
      luz=mix(luz,vec3(sorte,fract(sorte*7.3),fract(sorte*3.7))*.9+.1,faixa);
    #endif
    luz*=brilhoVitrine*step(.16,sorte);
    espelho=.3;
  }else{
    float alto=andares[f]*peDireito;
    float y=h-terreo,n0=max(1.,floor(larg/alto*2.+.5))*.5;
    vec2 uv=vec2(x/larg*n0,y/alto),dx=dFdx(uv),dy=dFdy(uv);
    uv.x+=floor(Dado.w*4.)*.25;
    // Cada janela tem o seu sorteio: a luz do atlas não repete igual de andar em andar.
    vec2 id=vec2(floor(uv.x*6.),floor(uv.y*andares[f]))+Dado.w*53.;
    float acesa=step(hash21(id),Dado.z);
    #ifdef ATLAS
      vec2 canto=vec2(mod(float(f),2.)*.5,.5-floor(float(f)*.5)*.5),tam=vec2(.5);
      c=cela(fachada,uv,canto,tam,dx,dy).rgb;
      #ifdef ATLAS_LUZ
        vec3 m=cela(fachadaLuz,uv,canto,tam,dx,dy).rgb;
        luz=m*acesa*1.35;
        // Janela que o desenho mostra acesa e o sorteio apagou volta a ser vidro escuro.
        c=mix(c,vec3(.10,.115,.135)*(.6+max(c.r,c.b)),smoothstep(.12,.4,max(m.r,m.b))*(1.-acesa));
      #endif
      c*=Cor;
    #else
      vec2 g=fract(uv*vec2(4.,andares[f])),a=clamp(fwidth(uv)*vec2(4.,andares[f]),.0,1.);
      vec2 r=smoothstep(vec2(.16)-a*.5,vec2(.16)+a*.5,g)*(1.-smoothstep(vec2(.84,.78)-a*.5,vec2(.84,.78)+a*.5,g));
      float v=mix(r.x*r.y,.42,smoothstep(.45,1.,max(a.x,a.y)));
      vec4 s=texture2D(fields,vec2(x,h)*.05+Dado.w);
      c=mix(Cor*(.72+.5*s.g),vec3(.09,.11,.14),v);
      float dura=hash21(floor(uv*vec2(4.,andares[f]))+Dado.w*53.);
      luz=mix(vec3(1.,.72,.38),vec3(.75,.86,1.),step(.72,fract(dura*9.)))*v*step(dura,Dado.z)*(.35+.65*fract(dura*31.));
      espelho=max(espelho,v*.7);
    #endif
    luz*=brilhoJanela;
  }
  // Sujeira que escorre e escurecida no pé e no encontro com a calçada.
  c*=.82+.26*texture2D(fields,vec2(x*.09,h*.017)+Dado.w).b;
  c*=.62+.38*smoothstep(0.,2.4,h);
  vec3 cor=iluminado(c,n,P,1.);
  float fr=pow(1.-sat(dot(n,V)),3.);
  vec3 R=reflect(-V,n);
  vec3 ceu=mix(mist,bounce*1.5,sat(R.y*1.6))+brilhoCeu.rgb*.6;
  cor=mix(cor,ceu,espelho*(.16+.6*fr)*sat(.4+R.y*1.2));
  cor+=espelho*(keyLight*pow(sat(dot(R,sun)),220.)*1.4*surfaceLight(P,n)+.4*sirenGloss(n,V,P));
  cor+=luz*acende;
  gl_FragColor=vec4(aerial(cor,P),1.);
}`

const mx=new T.Matrix4(),qt=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3()
// opções:
//   predios(i,acaso,poe,d0): uma vez por pedaço de 80 m. poe({d,lado,recuo,larg,alt,prof,fachada,vitrine,luz,tinta,giro,base})
//     d = metro do centro, lado = -1 ou 1, recuo = metros entre o fim do piso e a fachada, larg = frente (ao longo da rua)
//     também aceita {x,z,giro,base} no lugar de d/lado/recuo
//   imagens: {fachada,fachadaLuz,vitrine,vitrineLuz} (texturas de carregaImagens)   andares: [4,4,6,4]
//   vidro: [0,.1,.8,0]   acende: 0 a 1 (ou função de d)   alcance: metros
export function criaCidade(ctx,op){
  const {predios,imagens:im={},andares=[4,4,4,4],vidro=[.05,.1,.6,.1],vitrineAlta=4.6,peDireito=3.3,alcance=900,max=900,semente=5501}=op
  const un={acende:{value:1},brilhoJanela:{value:op.brilhoJanela??1},brilhoVitrine:{value:op.brilhoVitrine??1},vitrineAlta:{value:vitrineAlta},peDireito:{value:peDireito},
    andares:{value:new T.Vector4(...andares)},vidro:{value:new T.Vector4(...vidro)}}
  const defines={}
  for(const [k,d] of [['fachada','ATLAS'],['fachadaLuz','ATLAS_LUZ'],['vitrine','VITRINE'],['vitrineLuz','VITRINE_LUZ']])if(im[k]){un[k]={value:im[k]};defines[d]=1}
  const mat=materialProprio(ctx.u,fragmento,{uniforms:un,vertex:vertice,defines})
  mat.name='Fachadas'
  const g=new T.BoxGeometry(1,1,1).translate(0,.5,0)
  const dado=new T.InstancedBufferAttribute(new Float32Array(max*4),4),tinta=new T.InstancedBufferAttribute(new Float32Array(max*3),3)
  g.setAttribute('dado',dado);g.setAttribute('tinta',tinta)
  const mesh=new T.InstancedMesh(g,mat,max);mesh.count=0;mesh.frustumCulled=false;mesh.name='Prédios';mesh.layers.set(CAMADA.SOLIDO)
  ctx.scene.add(mesh)
  const guarda=new Map()
  let ultimo,antes
  function pedaco(i){
    const r=[],acaso=random(semente+i*6151)
    predios(i,acaso,o=>{
      const prof=o.prof??18,base=o.base??-1.2
      let giro=o.giro??0
      if(o.d!=null){
        roadPoint(o.d,0,0,p);const y=p.y+Math.min(0,o.lado*bank(o.d)*pave(o.d))
        roadPoint(o.d,o.lado*(pave(o.d)+(o.recuo??4)+prof/2),0,p);p.y=y
        giro=giro-heading(o.d)+(o.lado>0?-Math.PI/2:Math.PI/2)
      }else p.set(o.x,0,o.z)
      // A frente do prédio é a face +z da caixa, virada pra rua.
      e.set(0,giro,0);qt.setFromEuler(e);p.y+=base;s.set(o.larg??20,o.alt??30,prof)
      const m=new Float32Array(16);mx.compose(p,qt,s).toArray(m)
      r.push([m,o.fachada??0,o.vitrine??-1,o.luz??.4,o.sorte??acaso(),...(o.tinta??[1,1,1])])
    },i*CHUNK)
    return r
  }
  return {
    raiz:mesh,materiais:[mat],
    refaz(){guarda.clear();ultimo=null},
    update({d,emVolta,forca}){
      un.acende.value=typeof op.acende==='function'?op.acende(d):op.acende??Math.max(ctx.u.noite.value,ctx.u.farol.value)
      const c=Math.floor(d/CHUNK)
      if(c===ultimo&&emVolta===antes&&!forca)return
      ultimo=c;antes=emVolta
      const n=Math.ceil(alcance/CHUNK),tras=emVolta?6:2
      for(const k of guarda.keys())if(k<c-8||k>c+n+2)guarda.delete(k)
      let q=0
      for(let i=c-tras;i<=c+n;i++){
        if(!guarda.has(i))guarda.set(i,pedaco(i))
        for(const o of guarda.get(i)){
          if(q>=max)break
          mesh.instanceMatrix.array.set(o[0],q*16);dado.setXYZW(q,o[1],o[2],o[3],o[4]);tinta.setXYZ(q,o[5],o[6],o[7]);q++
        }
      }
      mesh.count=q
      mesh.instanceMatrix.needsUpdate=dado.needsUpdate=tinta.needsUpdate=true
    },
    solta(){mesh.removeFromParent();g.dispose();mat.dispose();mesh.dispose();for(const t of Object.values(im))t.dispose()}
  }
}

// Divide a beira da rua em quarteirões com esquinas e lotes. Use dentro de predios():
//   predios:(i,acaso,poe)=>quarteiroes(i,poe,{de:200,ate:4000,quadra:120,rua:16,...})
export function quarteiroes(i,poe,{de=-160,ate=1e9,quadra=120,rua=16,lados=[-1,1],lote=[14,26],alt=[18,60],prof=[14,22],recuo=3.8,semente=31,
  fachadas=[0,1,2,3],vitrine=true,luz=[.25,.6],tinta}={}){
  for(let k=Math.ceil(i*CHUNK/quadra);k*quadra<(i+1)*CHUNK;k++)for(const lado of lados){
    const a=k*quadra+rua/2,b=(k+1)*quadra-rua/2,acaso=random(semente+k*977+(lado>0?13:0))
    if(b<de||a>ate)continue
    let d=a
    while(d<b-6){
      let l=lote[0]+acaso()*(lote[1]-lote[0])
      if(b-d-l<lote[0]*.7)l=b-d
      const f=fachadas[Math.floor(acaso()*fachadas.length)],h=alt[0]+(alt[1]-alt[0])*acaso()**1.7
      poe({d:d+l/2,lado,recuo,larg:l-.05,alt:h,prof:prof[0]+acaso()*(prof[1]-prof[0]),fachada:f,vitrine:vitrine?Math.floor(acaso()*4):-1,
        luz:luz[0]+acaso()*(luz[1]-luz[0]),tinta:tinta?tinta(acaso):[.86+acaso()*.22,.86+acaso()*.2,.86+acaso()*.18]})
      d+=l
    }
  }
}

// Letreiro, painel e outdoor: placa que brilha, com frente e verso, tirada de um atlas em grade.
//   imagem, colunas, linhas   semeia(i,acaso,poe,d0): poe({d,lado,recuo,y,larg,alt,cela,giro,brilho})
//     giro 0 = de frente pra rua, 90 = atravessado, virado pra quem vem (o normal dos letreiros verticais)
//   fontes(i) devolve a luz colorida que cada placa joga na rua, pronta pra criaLuzes
export function criaLetreiros(ctx,{imagem,colunas=1,linhas=1,semeia,brilho=1.25,alcance=620,max=260,semente=911,cores,raio=11,forca=.8}){
  const g=new T.BoxGeometry(1,1,.16),dado=new T.InstancedBufferAttribute(new Float32Array(max*4),4)
  g.setAttribute('dado',dado)
  const mat=materialProprio(ctx.u,/*glsl*/`
    varying vec4 Dado;varying vec3 L;uniform sampler2D imagem;uniform vec2 grade;uniform float brilho;
    void main(){
      vec3 n=normalize(N),V=normalize(cameraPosition-P);if(dot(n,V)<0.)n=-n;
      vec3 c=vec3(.05,.05,.055),luz=vec3(0.);
      if(abs(L.z)>.5){
        vec2 id=vec2(mod(Dado.x,grade.x),grade.y-1.-floor(Dado.x/grade.x));
        c=texture2D(imagem,(id+.006+.988*Uv)/grade).rgb;
        float v=max(c.r,max(c.g,c.b));
        luz=c*(.35+.65*smoothstep(.12,.7,v))*brilho*Dado.y;
      }
      gl_FragColor=vec4(aerial(iluminado(c*.5,n,P,0.)+luz,P),1.);
    }`,{uniforms:{imagem:{value:imagem},grade:{value:new T.Vector2(colunas,linhas)},brilho:{value:brilho}},
    vertex:`attribute vec4 dado;varying vec3 P,N,Cor,L;varying vec2 Uv,Tipo;varying vec4 Tinta,Dado;
    void main(){L=normal;Uv=uv;Dado=dado;Cor=vec3(1.);Tinta=vec4(1.);Tipo=vec2(0.);N=mat3(instanceMatrix)*normal;P=(instanceMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`})
  mat.name='Letreiros'
  const mesh=new T.InstancedMesh(g,mat,max);mesh.frustumCulled=false;mesh.count=0;mesh.name='Letreiros';mesh.layers.set(CAMADA.SEM_SOMBRA)
  ctx.scene.add(mesh)
  const guarda=new Map()
  let ultimo
  const pega=i=>{
    if(!guarda.has(i)){
      const r=[],acaso=random(semente+i*4093)
      semeia(i,acaso,o=>{
        const l=o.lado*(pave(o.d)+(o.recuo??3.6))
        roadPoint(o.d,l,o.y??6,p)
        e.set(0,-heading(o.d)+(o.lado>0?-Math.PI/2:Math.PI/2)+(o.giro??0)*Math.PI/180*o.lado,0);qt.setFromEuler(e);s.set(o.larg??1.2,o.alt??4.8,1)
        const m=new Float32Array(16);mx.compose(p,qt,s).toArray(m)
        roadPoint(o.d,o.lado*(pave(o.d)+(o.recuo??3.6)-1.5),o.y??6,p)
        r.push({m,cela:o.cela??0,brilho:o.brilho??1,x:p.x,y:p.y,z:p.z})
      },i*CHUNK)
      guarda.set(i,r)
    }
    return guarda.get(i)
  }
  return {
    raiz:mesh,materiais:[mat],
    fontes:i=>pega(i).map(o=>({x:o.x,y:o.y,z:o.z,raio,cor:cores?.[o.cela]??[.9,.6,.8],forca:forca*o.brilho})),
    update({d,forca:tudo}){
      const c=Math.floor(d/CHUNK)
      if(c===ultimo&&!tudo)return
      ultimo=c
      for(const k of guarda.keys())if(Math.abs(k-c)>alcance/CHUNK+3)guarda.delete(k)
      let n=0
      for(let i=c-1;i<=c+Math.ceil(alcance/CHUNK);i++)for(const o of pega(i)){
        if(n>=max)break
        mesh.instanceMatrix.array.set(o.m,n*16);dado.setXYZW(n,o.cela,o.brilho,0,0);n++
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=dado.needsUpdate=true
    },
    solta(){mesh.removeFromParent();g.dispose();mat.dispose();mesh.dispose();imagem.dispose()}
  }
}
