// Chão do deserto: relevo, a beira cavada da estrada (barranco baixo de terra), o leito seco do rio e a cor da terra.
// A mesma conta de cor serve pro terreno, pra beira e pro piso, por isso não aparece emenda.
import * as T from 'three'
import {CHUNK,altitude,bank,clamp,defineChao,noise as ruido,pave,roadPoint,smooth} from '../../route.js'
import {CAMADA,criaPista,criaTerreno} from '../pecas/monta.js'
import {lugar} from './index.js'

const {abs,sin,max,min}=Math
const noise=(x,z)=>.5+.5*ruido(x,z) // de 0 a 1
const faixa=(d,a,b,m)=>smooth(a-m,a,d)*(1-smooth(b,b+m,d))
// ---- rio seco: distância (com sinal) até o meio do leito, seguindo o rio, que serpenteia
const curvaRio=l=>34*sin(l*.0105+.5)-34*sin(.5)+9*sin(l*.031)
export const aoRio=(d,l)=>d-lugar.rio-curvaRio(l)
export const LEITO=15
// 0 a 1: quanto o ponto está dentro do leito
export const noLeito=(d,l)=>1-smooth(LEITO-4,LEITO+3,abs(aoRio(d,l)))
// ---- sombra do paredão no fundo do desfiladeiro. O sol está baixo e quase de lado: só entra nas bocas.
export const sombraVale=(d,l)=>{
  const [a,b]=lugar.garganta
  return .86*smooth(a+4,a+40,d)*(1-smooth(b-52,b-8,d))*(1-smooth(60,120,abs(l)))
}
export const naGarganta=(d,m=0)=>faixa(d,lugar.garganta[0],lugar.garganta[1],m||30)

// Altura do barranco da beira: a estrada foi raspada tantas vezes que ficou mais baixa que o campo.
function barranco(d,lado){
  const c=lugar.cotovelo
  let h=.36+.36*noise(d*.013+(lado>0?40:0),lado*3.7)+.14*noise(d*.07,lado*9.1)
  h*=1-.92*noLeito(d,lado*7)
  h*=1-.8*faixa(d,lugar.mataBurro-3,lugar.mataBurro+3,7)
  if(lado>0)h*=1-.55*faixa(d,c[0]+20,c[1]-10,25)
  return h
}
// Campo aberto, longe da beira. b = metros além do fim do piso.
function campo(x,z,d,l,b,y){
  let h=y+.36+1.5*(noise(x*.011+7,z*.011)-.42)*smooth(7,46,b)+7*(noise(x*.0029,z*.0029+3)-.5)*smooth(50,320,b)
  h+=.22*(noise(x*.09,z*.09)-.5)*smooth(4,12,b)
  // O rio cava além do que a estrada já desceu.
  const r=aoRio(d,l)
  if(abs(r)<46&&abs(l)<420){
    const fundo=y-.05-.5*smooth(6,30,b)+.25*(noise(x*.16,z*.16)-.5)
    h+=(fundo-h)*(1-smooth(LEITO-3,LEITO+5+5*noise(l*.05,3),abs(r)))*(1-smooth(300,420,abs(l)))
  }
  return h
}
// Altura do que se vê, da borda do piso pra fora.
export function alturaSolo(x,z,d,l,b,y){
  const lado=l<0?-1:1,h=barranco(d,lado),sul=noise(d*.55,b*.9+lado*20)
  if(b<.62)return y-.045-.02*b
  const perfil=y-.05+h*smooth(.62,1.75,b)+.13*(sul-.42)*smooth(.62,1.1,b)*(1-smooth(5,9,b))+.10*(noise(d*1.7,b*2.3+lado*9)-.5)*smooth(.62,1.0,b)*(1-smooth(2.4,4,b))
  const t=smooth(2.2,10,b)
  return perfil+(campo(x,z,d,l,b,y)-perfil)*t
}
export function mato01(x,z,d,l,b){
  // Quanto cresce: nada na garganta e no leito, mais nas manchas.
  return clamp(.50+.85*noise(x*.021+3,z*.021),0,1)*(1-noLeito(d,l)*(abs(l)<420?1:0))*(1-.9*naGarganta(d)*(1-smooth(12,30,b)))*smooth(.5,1.5,b)
}

// ---- cor
export const corDaTerra=/*glsl*/`
uniform sampler2D terraTex;
const vec3 AREIA=vec3(.74,.57,.43);
// Terra vermelha em p (metros). solto: 0 batida, 1 cascalho. Devolve a cor; inc = inclinação miúda, em eixos do mundo.
vec3 solo(vec2 p,float dist,float solto,out vec2 inc){
  float perto=1.-smoothstep(10.,46.,dist),meio=1.-smoothstep(60.,210.,dist);
  vec4 g=texture2D(fields,p*.0057),f=texture2D(fields,p*.041),k=texture2D(fields,mat2(.8,.6,-.6,.8)*p*.23);
  vec4 t=texture2D(terraTex,p*.333),w=texture2D(terraTex,mat2(.6,-.8,.8,.6)*p*.107+.31);
  vec3 c=mix(vec3(.46,.28,.205),vec3(.605,.405,.30),smoothstep(.28,.72,f.r*.6+g.g*.5));
  c=mix(c,vec3(.725,.53,.415),smoothstep(.52,.86,f.b*.55+g.b*.35+k.r*.22)*.62);          // poeira clara
  c=mix(c,vec3(.37,.205,.145),smoothstep(.60,.90,g.r*.6+k.g*.5)*.5);                    // terra mais escura
  c*=1.+(t.b-.42)*1.25*perto+(w.b-.42)*.55*meio;
  float pedra=smoothstep(.20,.34,t.a)*perto*mix(.55,1.,solto);
  c=mix(c,mix(vec3(.42,.27,.21),vec3(.74,.57,.46),fract(t.a*7.3))*(.55+1.1*t.b),pedra*.85);
  float pw=smoothstep(.20,.36,w.a)*(1.-smoothstep(26.,80.,dist))*solto;
  c=mix(c,vec3(.48,.32,.25)*(.6+.9*w.b),pw*.7);
  inc=(vec2(t.r,1.-t.g)-.5)*(.70+1.1*solto)*perto+(vec2(w.r,1.-w.g)-.5)*(.40+.8*solto)*meio+(k.rg-.5)*.22*meio;
  return c;
}
vec3 luzTerra(vec3 n,vec3 p,float sh){return ambientLight(n,p)+keyLight*(sat(dot(n,sun))*1.25+.20)*sh;}
`
const corChao=corDaTerra
const chao=/*glsl*/`
void main(){
  if(passId>.5&&passId<1.5&&(M.x<1.5||M.w<-.05))discard;
  vec3 n=normalize(N);
  float dist=length(cameraPosition-P);
  vec2 inc;
  float solto=1.-smoothstep(1.4,5.,M.x+1.5*(texture2D(fields,P.xz*.31).g-.5));
  vec3 c=solo(P.xz,dist,solto,inc);
  // Mato rasteiro e palha entre as moitas. De longe ele toma o lugar das figuras que já sumiram.
  vec4 v=texture2D(fields,P.xz*.127),q=texture2D(fields,P.xz*.029+.4),z=texture2D(fields,P.xz*.61);
  float cresce=max(0.,M.y),longe=smoothstep(45.,240.,dist);
  float moita=smoothstep(.40,.66,v.g*.46+q.r*.34+z.b*.24+.10*longe)*cresce;
  vec3 palha=mix(vec3(.60,.50,.31),vec3(.33,.33,.19),smoothstep(.35,.65,v.b*.6+z.r*.4))*(.60+.6*z.g);
  c=mix(c,palha,moita*mix(.50,.94,longe));
  c*=1.-.20*cresce*(1.-longe)*smoothstep(.35,.7,v.r);
  // Leito seco: areia clara com marca de água.
  if(M.z>.01){
    vec4 a=texture2D(fields,P.xz*vec2(.09,.21));
    c=mix(c,AREIA*(.74+.42*a.g+.3*(z.g-.5))*mix(vec3(1.),c/vec3(.60,.38,.27),.30),M.z*smoothstep(.0,.5,M.z+.5*(a.r-.4)));
  }
  float sombra=1.-max(0.,-M.y);
  float ing=1.-n.y;
  c=mix(c,c*vec3(.80,.70,.66),smoothstep(.06,.22,ing)*(1.-longe));
  n=normalize(n+vec3(inc.x,0.,inc.y)*(1.-.6*moita));
  float sh=surfaceLight(P,normalize(N))*sombra;
  vec3 cor=c*luzTerra(n,P,sh)*mix(.62,1.,sombra*.5+.5);
  gl_FragColor=vec4(aerial(cor,P),1.);
}`
const piso=/*glsl*/`
uniform vec4 valeR; // começo e fim do desfiladeiro, meio do rio, mata-burro
void main(){
  vec3 norm=normalize(N),v=cameraPosition-P;
  float dist=length(v);v/=dist;
  float x=coord.x,d=coord.y,a=abs(x),perto=1.-smoothstep(8.,34.,dist),meio=1.-smoothstep(40.,150.,dist);
  vec4 larga=texture2D(fields,coord*vec2(.047,.0093)),media=texture2D(fields,coord*vec2(.29,.043)+.3);
  // Riscos compridos: um por pneu que já passou.
  vec4 fio=texture2D(fields,vec2(x*.83+(larga.g-.5)*.35,d*.0061)+.17),fino=texture2D(fields,vec2(x*2.9+(larga.g-.5)*1.1,d*.021)+.61);
  float xx=x+(larga.r-.5)*.85+(media.g-.5)*.14;
  float mao=abs(xx)-1.62,sulco=abs(abs(mao)-.76);
  float trilho=1.-smoothstep(.14,.46,sulco);
  float miolo=1.-smoothstep(.0,.34,abs(xx)-.12+.2*(media.r-.5)),fora=smoothstep(2.75,3.75,a+.9*(media.r-.45));
  float solto=sat((miolo*.75+fora+.34*smoothstep(.55,.8,media.b))*(1.-.85*trilho));
  vec2 inc;
  vec3 c=solo(P.xz,dist,solto,inc);
  // Trilho: terra socada, lisa e um tom mais escura, com risco fino. O resto fica com a poeira solta por cima.
  float risco=(fino.r-.5)*.8+(fio.b-.5)*.9;
  c*=1.+risco*(.46-.22*solto)*mix(.55,1.,perto);
  c=mix(c,c*vec3(.80,.76,.75),trilho*(.52+.4*(fio.g-.4)));
  c=mix(c,vec3(.74,.52,.40)*(.86+.3*media.g),sat(.52*miolo+.45*fora)*smoothstep(.35,.7,media.g*.6+larga.b*.5)*.62);
  // Marca do desenho do pneu, só colado na câmera.
  float fw=fwidth(d);
  float dente=smoothstep(.1,.6,sin(d*46.+9.*abs(sulco-.05)*sign(mao)))*(1.-smoothstep(.10,.15,abs(sulco-.02)))*(1.-smoothstep(.012,.035,fw))*smoothstep(.45,.62,larga.a+.2*media.b);
  c*=1.-.20*dente;
  // Costela de vaca onde se freia e acelera.
  float costela=sin(d*8.2+media.r*4.+x*.5)*smoothstep(.50,.74,larga.a)*trilho*(1.-smoothstep(9.,38.,dist));
  c*=1.+costela*.07;
  // Travessia do rio: areia por cima da terra.
  float rio=1.-smoothstep(8.,17.,abs(d-valeR.z)+3.*(media.r-.5));
  c=mix(c,AREIA*(.80+.34*media.g)*(1.-.22*trilho+.25*risco),rio*.62);
  float vale=.86*smoothstep(valeR.x+4.,valeR.x+40.,d)*(1.-smoothstep(valeR.y-52.,valeR.y-8.,d));
  // Abaulada de leve: o meio mais alto que a beira, e o trilho afundado. Só na luz.
  vec2 dir=normalize(vec2(playerDir.x,playerDir.z)+1.e-5);
  float cava=(smoothstep(.05,.30,sulco)-smoothstep(.30,.52,sulco))*sign(abs(mao)-.76)*sign(mao)*sign(xx)*.10*meio;
  inc*=1.-.45*trilho;
  vec3 n=normalize(norm+vec3(inc.x,0.,inc.y)+vec3(-dir.y,0.,dir.x)*cava+vec3(dir.x,0.,dir.y)*costela*.10);
  float ao,grain=media.r-.5;
  vec3 farois=localLight(P,playerPos,playerDir,brakePower,lampsOn,grain,lampOutput[0],ao);
  if(crashLight.w>0.){vec3 q=crashLight.xyz-P;farois+=vec3(1.,.317,.059)*crashLight.w*.63/(.31+dot(q,q));}
  for(int i=0;i<6;i++){
    vec4 car=cars[i];vec3 dp=car.xyz-P;
    if(dot(dp,dp)<1089.){float b;farois+=localLight(P,car.xyz,axes[i],car.w,lampsOn,grain,lampOutput[i+1],b);ao*=b;}
  }
  float sh=surfaceLight(P,norm)*(1.-vale);
  vec3 cor=c*(luzTerra(n,P,sh)*mix(1.,.80,vale)+farois*.72);
  // Poeira fina devolve a luz rasante quando se olha contra o sol.
  cor+=c*keyLight*sh*.34*pow(sat(dot(-v,normalize(vec3(sun.x,0.,sun.z)))),4.)*pow(1.-sat(v.y),3.);
  gl_FragColor=vec4(aerial(cor*ao,P),1.);
}`
const troca=(material,fim)=>{
  const f=material.fragmentShader
  material.fragmentShader=f.slice(0,f.lastIndexOf('void main(){'))+fim
}

export function criaChao(ctx,terra,fila){
  const {u}=ctx
  terra.wrapS=terra.wrapT=T.RepeatWrapping
  const terreno=criaTerreno(ctx,{
    mesa:0,rampa:.01,raio:1500,niveis:4,casa:160,camada:CAMADA.PISO,
    altura(x,z,q){
      if(!q)return 21
      // Debaixo da beira detalhada o terreno grosso desce, pra não furar.
      return alturaSolo(x,z,q.d,q.l,max(.7,q.borda),q.y)-.42*(1-smooth(8.5,11.5,q.borda))
    },
    mascara(x,z,q){
      if(!q)return [.6,0]
      const s=sombraVale(q.d,q.l),m=mato01(x,z,q.d,q.l,q.borda)
      return [s>.03?-s:m,abs(q.l)<420?noLeito(q.d,q.l):0]
    },
    glsl:corChao
  })
  const un=terreno.material.uniforms
  un.terraTex={value:terra}
  troca(terreno.material,chao)
  terreno.material.name='Terra do campo'
  // Altura exata do que aparece, pra plantar.
  const solo=(x,z)=>{
    const q=terreno.perto.acha(x,z)
    return q?q.borda<0?q.y:alturaSolo(x,z,q.d,q.l,q.borda,q.y):21
  }
  defineChao((d,l)=>{
    const p=roadPoint(d,l),e=pave(d),b=abs(l)-e
    return b<0?p.y:alturaSolo(p.x,p.z,d,l,b,p.y)
  })

  const pista=criaPista(ctx,{piso:'terra',linhas:[],borda:null})
  pista.material.uniforms.terraTex={value:terra}
  const [ga,gb]=lugar.garganta
  pista.material.uniforms.valeR={value:new T.Vector4(ga,gb,lugar.rio,lugar.mataBurro)}
  {
    const f=pista.material.fragmentShader,i=f.lastIndexOf('void main(){')
    pista.material.fragmentShader=f.slice(0,i)+corDaTerra+piso
  }

  // Beira: tira fina de 1,25 m por 13 colunas, com o mesmo material do terreno.
  const B=[.12,.45,.7,.95,1.2,1.5,1.85,2.3,2.9,3.8,5.2,7.2,10,13.5],PASSO=1.25,linhas=CHUNK/PASSO+1,n=B.length
  const p=new T.Vector3()
  const beira={
    noTrecho(i,grupo){fila.poe(i,grupo,560,()=>this.tira(i))},
    *tira(i){
      const d0=i*CHUNK,pos=new Float32Array(linhas*n*6),nor=new Float32Array(linhas*n*6),map=new Float32Array(linhas*n*8),idx=[]
      let k=0
      for(const lado of [-1,1]){
        const base=k
        for(let r=0;r<linhas;r++){
          if(r%6===5)yield
          const d=d0+r*PASSO,W=pave(d)
          for(let j=0;j<n;j++,k++){
            const b=B[j]+(j>1&&j<n-1?.22*(noise(d*.6,j*3.3+lado)-.5):0),l=lado*(W+b)
            roadPoint(d,l,0,p)
            // roadPoint já traz a inclinação da pista; além da borda ela some aos poucos.
            const y=altitude(d)+bank(d)*clamp(l,-W-4,W+4)
            let h=alturaSolo(p.x,p.z,d,l,b,y)
            if(j===n-1)h-=.55
            pos[k*3]=p.x;pos[k*3+1]=h;pos[k*3+2]=p.z
            const s=sombraVale(d,l)
            map[k*4]=b;map[k*4+1]=s>.03?-s:mato01(p.x,p.z,d,l,b);map[k*4+2]=noLeito(d,l);map[k*4+3]=h-y
            if(r&&j){const e=k;const q=[e-n-1,e-n,e-1,e];lado>0?idx.push(q[0],q[1],q[2],q[1],q[3],q[2]):idx.push(q[0],q[2],q[1],q[1],q[2],q[3])}
          }
        }
        // Normal pelas vizinhas (a emenda entre pedaços usa a diferença de um lado só; o passo é curto e não aparece).
        for(let r=0;r<linhas;r++)for(let j=0;j<n;j++){
          const q=base+r*n+j,a=base+max(0,r-1)*n+j,b=base+min(linhas-1,r+1)*n+j,c=base+r*n+max(0,j-1),e=base+r*n+min(n-1,j+1)
          const ax=pos[b*3]-pos[a*3],ay=pos[b*3+1]-pos[a*3+1],az=pos[b*3+2]-pos[a*3+2]
          const bx=pos[e*3]-pos[c*3],by=pos[e*3+1]-pos[c*3+1],bz=pos[e*3+2]-pos[c*3+2]
          p.set(by*az-bz*ay,bz*ax-bx*az,bx*ay-by*ax).normalize()
          if(p.y<0)p.negate()
          p.toArray(nor,q*3)
        }
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3))
      g.setAttribute('mapa',new T.BufferAttribute(map,4));g.setIndex(idx);g.computeBoundingSphere()
      const m=new T.Mesh(g,terreno.material)
      m.name='beira';m.userData.own=true;m.renderOrder=-2
      return [m]
    }
  }
  return {terreno,pista,beira,solo}
}
