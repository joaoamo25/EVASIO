// Alicerce das peças: camadas de desenho, juntador de malhas e o material que já recebe a luz do jogo.
import * as T from 'three'
import {common} from '../../light.js'

// Em que passada do quadro o objeto aparece. Ponha com objeto.layers.set(CAMADA.X).
export const CAMADA={
  SOLIDO:0,     // tela, sombra, reflexo do asfalto e reflexo na lataria (o mais caro)
  PISO:1,       // tela e lataria: chão que não faz sombra nem se reflete
  FOLHA:3,      // tela, reflexos e a passada de sombra recortada (precisa de folhaSombra no mundo)
  SEM_SOMBRA:4, // tela e reflexo do asfalto
  LONGE:6,      // só tela: o mais barato
  SO_SOMBRA:10  // não aparece: vulto simples que só projeta sombra
}
// Como o material se comporta. Vai no atributo `tipo` de cada vértice.
export const ACAB={LISO:0,CONCRETO:1,CALCADA:2,METAL:3,TERRA:4,TIJOLO:5,MADEIRA:6,FOLHA:7,LUZ:8,VIDRO:9,COPA:10}

const v=(x,y,z)=>new T.Vector3(x,y,z)
// Malha em metros. cor = [r,g,b] de 0 a 1 como aparece na tela. luz = brilho próprio (janela, lâmpada).
export class Malha{
  pos=[];cor=[];tipo=[];uv=[];idx=[];nor=[]
  ponto(p,c,t=0,luz=0,u=0,w=0){
    this.pos.push(p.x,p.y,p.z);this.cor.push(...c);this.tipo.push(t,luz);this.uv.push(u,w)
    return this.pos.length/3-1
  }
  // Quatro cantos em sentido anti-horário vistos de fora.
  face(a,b,c,d,cor,t=0,luz=0){
    const w=a.distanceTo(b),h=b.distanceTo(c)
    const i=this.ponto(a,cor,t,luz,0,0);this.ponto(b,cor,t,luz,w,0);this.ponto(c,cor,t,luz,w,h);this.ponto(d,cor,t,luz,0,h)
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
    return this
  }
  // Caixa com base em (x,y,z), girada em y. topo encolhe a parte de cima.
  caixa(x,y,z,larg,alt,prof,cor,{giro=0,t=0,luz=0,topo=1,fundo=false}={}){
    const c=Math.cos(giro),s=Math.sin(giro)
    const q=(i,j,k)=>{const e=j?topo:1,a=i*larg*.5*e,b=k*prof*.5*e;return v(x+a*c+b*s,y+j*alt,z-a*s+b*c)}
    const A=q(-1,0,1),B=q(1,0,1),C=q(1,0,-1),D=q(-1,0,-1),E=q(-1,1,1),F=q(1,1,1),G=q(1,1,-1),H=q(-1,1,-1)
    this.face(A,B,F,E,cor,t,luz).face(B,C,G,F,cor,t,luz).face(C,D,H,G,cor,t,luz).face(D,A,E,H,cor,t,luz).face(E,F,G,H,cor,t,luz)
    if(fundo)this.face(D,C,B,A,cor,t,luz)
    return this
  }
  // Tubo de lados iguais entre dois pontos, com raio em cada ponta.
  tubo(a,b,r0,r1,cor,{lados=6,t=0,luz=0,tampa=true}={}){
    const eixo=b.clone().sub(a).normalize(),x=Math.abs(eixo.y)>.9?v(1,0,0):v(0,1,0)
    const u=x.cross(eixo).normalize(),w=eixo.clone().cross(u)
    const p=(c,r,i)=>{const g=i/lados*Math.PI*2;return c.clone().addScaledVector(u,Math.cos(g)*r).addScaledVector(w,Math.sin(g)*r)}
    for(let i=0;i<lados;i++){
      this.face(p(a,r0,i),p(a,r0,i+1),p(b,r1,i+1),p(b,r1,i),cor,t,luz)
      if(tampa&&r1>.001){const j=this.ponto(b,cor,t,luz);this.idx.push(j,this.ponto(p(b,r1,i),cor,t,luz),this.ponto(p(b,r1,i+1),cor,t,luz))}
    }
    return this
  }
  // Bola amassada: pedra, copa de árvore, arbusto. acaso() devolve 0 a 1.
  bolota(x,y,z,rx,ry,rz,cor,acaso,{t=0,aspero=.22,detalhe=1,sombra=.45}={}){
    const g=new T.IcosahedronGeometry(1,detalhe).attributes.position,m=new Map()
    for(let i=0;i<g.count;i+=3){
      const f=[]
      for(let j=0;j<3;j++){
        const n=v().fromBufferAttribute(g,i+j),k=[n.x,n.y,n.z].map(e=>e.toFixed(3)).join()
        if(!m.has(k))m.set(k,1-aspero+acaso()*aspero*2)
        const r=m.get(k),e=1-sombra*Math.max(0,.5-n.y*.5)
        f.push([v(x+n.x*rx*r,y+n.y*ry*r,z+n.z*rz*r),cor.map(q=>q*e)])
      }
      const a=this.ponto(f[0][0],f[0][1],t);this.ponto(f[1][0],f[1][1],t);this.ponto(f[2][0],f[2][1],t)
      this.idx.push(a,a+1,a+2)
    }
    return this
  }
  // Copa de folhas: n cartões recortados em volta de um centro, iluminados como uma bola. Bonito de perto e barato.
  // rx,ry,rz: tamanho da copa   tam: lado do cartão. De longe troque por bolota().
  folhagem(x,y,z,rx,ry,rz,n,tam,cor,acaso){
    const a=v(),b=v(),c=v(),o=v()
    for(let i=0;i<n;i++){
      const t=acaso()*6.283,h=acaso()*2-1,r=Math.sqrt(1-h*h),f=.55+.45*Math.sqrt(acaso())
      o.set(Math.cos(t)*r,h,Math.sin(t)*r)
      a.set(acaso()-.5,(acaso()-.5)*.7,acaso()-.5).normalize()
      b.copy(o).addScaledVector(c.set(acaso()-.5,acaso()-.5,acaso()-.5),1.1).cross(a).normalize()
      a.cross(b).normalize()
      const L=tam*(.7+acaso()*.6)*.5,e=(.62+.38*(h*.5+.5)*f)*(.85+acaso()*.3),k=cor.map(q=>q*e),semente=.01+acaso()*.98
      const j=this.pos.length/3
      for(const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const w=v(x+o.x*rx*f,y+o.y*ry*f,z+o.z*rz*f).addScaledVector(a,p*L).addScaledVector(b,q*L)
        this.ponto(w,k,10,semente,p*.5+.5,q*.5+.5)
        this.nor[this.pos.length/3-1]=[o.x,o.y+.35,o.z]
      }
      this.idx.push(j,j+1,j+2,j,j+2,j+3)
    }
    return this
  }
  get vazia(){return !this.idx.length}
  geometria(liso=false){
    let g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('cor',new T.Float32BufferAttribute(this.cor,3))
    g.setAttribute('tipo',new T.Float32BufferAttribute(this.tipo,2))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.idx)
    if(liso)g=soldada(g)
    g.computeVertexNormals()
    for(const i in this.nor)g.attributes.normal.setXYZ(i,...v(...this.nor[i]).normalize().toArray())
    g.computeBoundingSphere()
    return g
  }
}
// Junta a normal de vértices no mesmo lugar, pra copa e pedra ficarem arredondadas.
function soldada(g){
  const p=g.attributes.position,m=new Map(),dono=new Int32Array(p.count)
  for(let i=0;i<p.count;i++){
    const k=[p.getX(i),p.getY(i),p.getZ(i)].map(e=>e.toFixed(3)).join()
    if(!m.has(k))m.set(k,i)
    dono[i]=m.get(k)
  }
  g.setIndex(Array.from(g.index.array,i=>dono[i]))
  return g
}

export const vertice=/*glsl*/`
attribute vec3 cor;
attribute vec2 tipo;
varying vec3 P,N,Cor;
varying vec2 Uv,Tipo;
varying vec4 Tinta;
uniform float clock,vento;
#ifdef USE_INSTANCING
  attribute vec4 tinta; // rgb multiplica a cor, a é um número sorteado por objeto
#endif
void main(){
  vec4 p=vec4(position,1.);
  N=normal;Cor=cor;Uv=uv;Tipo=tipo;Tinta=vec4(1.,1.,1.,.5);
  #ifdef USE_INSTANCING
    // Escala diferente por eixo: a normal divide pela escala ao quadrado.
    vec3 e=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
    N=mat3(instanceMatrix)*(normal/e);
    p=instanceMatrix*p;Tinta=tinta;
    if(vento>0.&&(tipo.x>9.5||tipo.x>6.5&&tipo.x<7.5)){
      float a=clock*1.7+instanceMatrix[3].x*.13+instanceMatrix[3].z*.17;
      p.xz+=vento*position.y*position.y*.0022*vec2(sin(a)+.4*sin(a*2.7+position.x),cos(a*.83)*.6);
    }
  #endif
  P=(modelMatrix*p).xyz;
  N=mat3(modelMatrix)*N;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`
export const varia=/*glsl*/`
varying vec3 P,N,Cor;
varying vec2 Uv,Tipo;
varying vec4 Tinta;
uniform sampler2D chip,weather;
uniform float damp,lampsOn;
`
// Luz completa num ponto: ambiente, farol, giroflex, poste, sol ou lua com sombra. Use em qualquer shader de mapa.
export const luzGLSL=/*glsl*/`
vec3 iluminado(vec3 albedo,vec3 n,vec3 p,float recebe){
  float nl=sat(dot(n,sun));
  return albedo*(ambientLight(n,p)+keyLight*(nl*.92+.08)*mix(1.,surfaceLight(p,n),recebe));
}
`
const fragmento=/*glsl*/`
void main(){
  vec3 n=normalize(N),V=cameraPosition-P;
  float dist=length(V);V/=max(dist,.001);
  if(dot(n,V)<0.&&Tipo.x<9.5)n=-n;
  int m=int(Tipo.x+.5);
  vec3 c=Cor*Tinta.rgb;
  float brilho=Tipo.y;
  if(m==10){
    // Cartão de folhas: em cada casa uma folha torta. Longe demais pra ver folha, sobra a mancha.
    vec2 g=Uv*5.,id=floor(g);
    float s=hash21(id+Tipo.y*71.),a=s*6.283,aa=length(fwidth(g));
    vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(fract(g)-.5-.22*(vec2(fract(s*7.1),fract(s*13.7))-.5));
    float r=length((Uv-.5)*2.),folha=length(q*vec2(1.,2.1))-.47;
    if(folha>mix(0.,.22,smoothstep(.4,1.3,aa))||r>.86+.22*(s-.5))discard;
    c*=.78+.44*fract(s*31.);
    c*=1.-.25*smoothstep(.05,.0,abs(q.y))*(1.-smoothstep(.1,.5,aa));
    brilho=0.;m=7;
  }
  float perto=1.-smoothstep(18.,70.,dist),gloss=0.;
  // Textura em metros na face mais voltada pro olho.
  vec3 e=abs(n);
  vec2 q=e.y>max(e.x,e.z)?P.xz:e.x>e.z?P.zy:P.xy;
  if(m!=8){
    vec4 g=texture2D(chip,q*.62),f=texture2D(fields,q*.071);
    float grao=(g.b-.47)*perto;
    if(m==0)c*=1.+grao*.10;
    else if(m==1){
      float escorre=texture2D(fields,q*vec2(.21,.024)).g;
      c*=(.80+.34*f.r)*(1.+grao*.55)*(1.-.30*smoothstep(.52,.86,escorre)*(1.-e.y));
      gloss=.10*damp;
    }else if(m==2){
      vec2 j=abs(fract(Uv/vec2(1.5,1.5))-.5);
      float aa=clamp(fwidth(Uv.x)+fwidth(Uv.y),.001,.4);
      float junta=1.-smoothstep(.485-aa*.4,.493+aa*.1,max(j.x,j.y));
      c*=mix(.62,1.,mix(junta,1.,smoothstep(.12,.4,aa)))*(.84+.28*f.b)*(1.+grao*.5);
      c*=1.-.24*damp;gloss=.22*damp;
    }else if(m==3){c*=.9+.2*f.g;gloss=.62;}
    else if(m==4)c*=(.62+.76*f.g)*(1.+grao*1.1)*(1.-.2*damp);
    else if(m==5){
      vec2 t=q/vec2(.235,.075);t.x+=.5*mod(floor(t.y),2.);
      vec2 b=abs(fract(t)-.5);
      float aa=clamp(fwidth(t.y),.0,1.);
      float massa=smoothstep(.40,.47,max(b.y,b.x-.03))*(1.-smoothstep(.25,.8,aa));
      c*=(.80+.42*hash21(floor(t)))*(1.+grao*.4);
      c=mix(c,vec3(.44,.42,.39)*(.8+.4*f.r),massa*.7);
    }else if(m==6)c*=.72+.5*texture2D(fields,q*vec2(.09,1.3)).b;
    else if(m==7){
      c*=.70+.62*f.b+.35*(texture2D(fields,q*.31).r-.5)*perto;
      c*=1.+.9*pow(sat(dot(-V,sun)),6.)*keyLight; // folha contra a luz
    }else if(m==9)gloss=.9;
  }
  vec3 cor=iluminado(c,n,P,1.);
  if(gloss>.01){
    float f=pow(1.-sat(dot(n,V)),4.);
    vec3 r=reflect(-V,n);
    cor=mix(cor,mist*(.55+.45*sat(r.y)),gloss*(.10+.55*f));
    cor+=gloss*(keyLight*surfaceLight(P,n)*pow(sat(dot(normalize(V+sun),n)),90.)+.55*sirenGloss(n,V,P));
  }
  cor+=c*brilho;
  gl_FragColor=vec4(aerial(cor,P),1.);
}`
// Material padrão das peças. A cor e o acabamento vêm da malha, então um material só serve pro mapa inteiro.
export function materialPadrao(u,{vento=0,extra=''}={}){
  return new T.ShaderMaterial({name:'Mapa',vertexShader:vertice,fragmentShader:common+varia+luzGLSL+extra+fragmento,
    uniforms:{...u,vento:{value:vento}},side:T.DoubleSide})
}
// Material com fragmento seu. Escreva void main() com P, N, Cor, Uv, Tipo, Tinta e as funções de light.js.
export function materialProprio(u,fragment,{uniforms={},vertex=vertice,...opcoes}={}){
  return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:common+varia+luzGLSL+fragment,uniforms:{...u,vento:{value:0},...uniforms},...opcoes})
}
export function parado(obj,camada){
  obj.updateMatrixWorld(true)
  obj.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;if(camada!=null)o.layers.set(camada)})
  return obj
}
export function solta(raiz){
  raiz.removeFromParent()
  raiz.traverse(o=>{
    o.geometry?.dispose()
    for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])m.dispose()
    o.dispose?.()
  })
}
