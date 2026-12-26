// O que gente deixou no deserto: cerca, mata-burro, moinho, caixa d'água, placas e a porteira do fim. E o que o chão tem: cupinzeiro, pedra, galho caído.
import * as T from 'three'
import {CHUNK,altitude,heading,noise as ruido,pave,random,roadPoint,smooth} from '../../route.js'
import {ACAB,CAMADA,Malha,cada,criaEspalhador,materialPadrao,materialProprio} from '../pecas/monta.js'
import {lugar} from './index.js'
import {LEITO,noLeito,naGarganta,sombraVale} from './pecas-chao.js'
import {cupinzeiro,matacao} from './pecas-rocha.js'

const {abs,sin,cos,PI,min,max,floor}=Math,V=(x,y,z)=>new T.Vector3(x,y,z)
const noise=(x,z)=>.5+.5*ruido(x,z) // de 0 a 1
const ferrugem=[.40,.20,.115],aco=[.47,.42,.38],madeira=[.40,.31,.24],lenha=[.33,.25,.19],branco=[.80,.74,.66]

// ---- espalhados
export function criaSoltos(ctx,pedraSolta,solo,terreno){
  const p=V(),tipos={},S=CAMADA.SEM_SOMBRA
  for(let k=0;k<4;k++)tipos['cupim'+k]={max:90,niveis:[{geo:cupinzeiro(k+1),mat:pedraSolta,ate:62},{geo:cupinzeiro(k+1,true),mat:pedraSolta,ate:420,camada:CAMADA.LONGE}]}
  for(let k=0;k<3;k++)tipos['pedra'+k]={max:260,niveis:[{geo:matacao(k+1,3),mat:pedraSolta,ate:34},{geo:matacao(k+1,1),mat:pedraSolta,ate:260,camada:S}]}
  for(let k=0;k<2;k++)tipos['seixo'+k]={max:900,niveis:[{geo:matacao(k+7,1,.6,1),mat:pedraSolta,ate:42,camada:S}]}
  return criaEspalhador(ctx,{tipos,chao:{altura:solo},semente:3301,
    semeia(i,R,poe,d0){
      const cor=(a=.12)=>{const c=1.16+(R()-.5)*2*a;return [c*(1+(R()-.5)*.1),c,c*(1+(R()-.5)*.1)]}
      const vale=d=>1.12-.12*sombraVale(d,0)
      const ok=(d,l,f)=>{roadPoint(d,l,0,p);const q=terreno.perto.acha(p.x,p.z);return q&&q.borda>f&&noLeito(q.d,q.l)<.1}
      // Cupinzeiros: soltos pelo campo, alguns bem na beira, de meio metro a mais de dois.
      for(let k=0;k<11;k++){
        const d=d0+R()*80,l=(R()<.5?-1:1)*(7.2+R()**1.5*70),e=R()<.32?1.6+R()*1.2:.6+R()*1.0
        if(naGarganta(d)<.05&&noise(d*.011+2,l*.03)>.34&&ok(d,l,2.4+e*.5))poe('cupim'+floor(R()*4),{d,l,escala:e,larg:.9+R()*.45,afunda:.03,tinta:cor(.1)})
      }
      if(!i)for(const [d,l,e,k] of [[58,-9.6,1.55,1],[64,11.5,2.0,2],[79,-12.5,.8,0]])poe('cupim'+k,{d,l,escala:e,larg:1.15,afunda:.03})
      if(i===1)for(const [d,l,e,k] of [[96,-8.6,1.7,3],[104,9.8,2.1,0],[131,-8.4,1.1,2]])poe('cupim'+k,{d,l,escala:e,larg:1.1,afunda:.03})
      // Pedras: dormem em grupo.
      for(let k=0;k<5;k++){
        const d=d0+R()*80,l=(R()<.5?-1:1)*(8+R()**1.6*60),n=1+floor(R()*5),t=.25+R()**2.2*.9
        if(noise(d*.02+20,l*.02)<.45)continue
        for(let j=0;j<n;j++){const a=d+(R()-.5)*t*6,b=l+(R()-.5)*t*6;if(ok(a,b,2+t))poe('pedra'+floor(R()*3),{d:a,l:b,escala:t*(.35+R()*.8),larg:.9+R()*.6,tomba:(R()-.5)*.5,tinta:cor(.14)})}
      }
      // Cascalho graúdo que a roda jogou pra beira.
      for(let k=0;k<150;k++){
        const d=d0+R()*80,lado=R()<.5?-1:1,b=.05+R()**1.6*1.9
        poe('seixo'+(k&1),{d,l:lado*(pave(d)+b),escala:.022+R()**3*.085,larg:.9+R()*.6,afunda:.004,tinta:cor(.3)})
      }
      // Pé do paredão: blocos que caíram.
      if(naGarganta(d0+40)>0||naGarganta(d0)>0)for(let k=0;k<54;k++){
        const d=d0+R()*80,lado=R()<.5?-1:1,b=2.5+R()**.8*3.4,t=.16+R()**2.6*1.15,g=naGarganta(d)
        if(R()<g&&b>1.7+t)poe('pedra'+floor(R()*3),{d,l:lado*(pave(d)+b),escala:t,larg:.9+R()*.5,tomba:(R()-.5)*.8,tinta:cor(.12).map(c=>c*vale(d))})
      }
      // Leito seco: seixo claro, rolado, em faixas.
      if(abs(d0+40-lugar.rio)<110)for(let k=0;k<330;k++){
        const d=lugar.rio+(R()-.5)*2*(LEITO+6)+0,l=(R()<.5?-1:1)*(3.9+R()**1.5*70)
        const dd=d+34*sin(l*.0105+.5)-34*sin(.5)+9*sin(l*.031)
        if(dd<d0||dd>=d0+80||abs(l)-pave(dd)<.7)continue
        const t=.05+R()**2.6*.42,c=cor(.16);roadPoint(dd,l,0,p)
        const g=R()<.6;poe(t>.16?'pedra'+floor(R()*3):'seixo'+(k&1),{d:dd,l,escala:t,larg:1.1+R()*.5,tomba:(R()-.5)*.3,tinta:g?[c[0]*1.25,c[1]*1.75,c[2]*2.3]:c})
      }
    }})
}

// ---- moinho: torre de cantoneira, roda de 18 pás, leme e a caixa d'água de zinco do lado
function torreMoinho(){
  const m=new Malha(),H=10.2,b=1.35,t=.24,q=(y,sx,sz)=>{const r=b+(t-b)*y/H;return V(sx*r,y,sz*r)}
  const cantos=[[-1,-1],[1,-1],[1,1],[-1,1]],T1={lados:4,t:ACAB.METAL,tampa:false}
  for(const [x,z] of cantos)m.tubo(q(-.3,x,z),q(H,x,z),.045,.035,ferrugem,T1)
  const niveis=[0,2.3,4.4,6.3,8.0,9.4]
  for(let k=0;k<niveis.length;k++)for(let i=0;i<4;i++){
    const a=cantos[i],c=cantos[(i+1)%4],y=niveis[k],y1=niveis[k+1]
    if(k)m.tubo(q(y,...a),q(y,...c),.022,.022,ferrugem,T1)
    if(y1){m.tubo(q(y,...a),q(y1,...c),.014,.014,aco,T1);m.tubo(q(y,...c),q(y1,...a),.014,.014,aco,T1)}
  }
  m.tubo(V(0,0,0),V(0,H+.2,0),.03,.03,aco,T1)
  m.caixa(0,8.0,0,1.5,.05,1.5,lenha,{t:ACAB.MADEIRA,fundo:true}) // tábua de serviço
  for(let k=0;k<22;k++)m.tubo(V(.62-.012*k,.4+k*.36,b-.05-k*.047),V(.32-.012*k,.4+k*.36,b-.05-k*.047),.011,.011,ferrugem,{lados:3,t:ACAB.METAL,tampa:false})
  // caixa d'água de chapa ondulada, bebedouro e cano
  const X=4.6,R0=1.75,n=40
  for(let i=0;i<n;i++){
    const a=i/n*2*PI,c=(i+1)/n*2*PI,p=(g,y,r)=>V(X+cos(g)*r,y,sin(g)*r),k=.80+.24*noise(i*.6,3)+(i%2?.05:-.05),cor=[.50*k,.40*k,.32*k]
    m.face(p(c,0,R0+(i%2?.03:0)),p(a,0,R0+(i%2?0:.03)),p(a,2.3,R0+(i%2?0:.03)),p(c,2.3,R0+(i%2?.03:0)),cor,ACAB.METAL)
    m.face(p(c,2.3,R0),p(a,2.3,R0),V(X,2.75,0),V(X,2.75,0),[.44*k,.33*k,.26*k],ACAB.METAL)
  }
  for(const y of [.03,.8,1.55,2.28])for(let i=0;i<20;i++){const a=i/20*2*PI,c=(i+1)/20*2*PI;m.tubo(V(X+cos(a)*1.79,y,sin(a)*1.79),V(X+cos(c)*1.79,y,sin(c)*1.79),.022,.022,ferrugem,{lados:3,t:ACAB.METAL,tampa:false})}
  m.caixa(X,0,3.2,3.2,.52,.75,[.50,.44,.38],{t:ACAB.CONCRETO});m.caixa(X,.40,3.2,2.95,.125,.52,[.10,.10,.09],{t:ACAB.LISO})
  m.tubo(V(X,.6,1.7),V(X,.6,3.0),.03,.03,aco,T1)
  return m.geometria()
}
function rodaMoinho(){
  const m=new Malha(),n=18,R0=.42,R1=1.62
  for(let i=0;i<n;i++){
    if(i===5||i===12)continue // duas pás já caíram
    const a=i/n*2*PI,d=.115,k=.72+.5*noise(i*2.3,1),p=(r,g,z)=>V(cos(g)*r,sin(g)*r,z),cor=i%4===1?ferrugem.map(q=>q*1.1):aco.map(q=>q*k*1.2)
    m.face(p(R0,a-d*.8,.03),p(R1,a-d,.10),p(R1,a+d,-.10),p(R0,a+d*.8,-.03),cor,ACAB.METAL)
    m.tubo(V(0,0,.0),p(R1,a,0),.010,.008,ferrugem,{lados:3,t:ACAB.METAL,tampa:false})
  }
  for(const r of [.62,1.38])for(let i=0;i<n;i++){const a=i/n*2*PI,c=(i+1)/n*2*PI;m.tubo(V(cos(a)*r,sin(a)*r,.02),V(cos(c)*r,sin(c)*r,.02),.012,.012,ferrugem,{lados:3,t:ACAB.METAL,tampa:false})}
  m.tubo(V(0,0,-.12),V(0,0,.42),.09,.07,ferrugem,{lados:8,t:ACAB.METAL})
  return m.geometria()
}
function lemeMoinho(){
  const m=new Malha()
  m.caixa(0,-.16,.28,.34,.34,.62,ferrugem,{t:ACAB.METAL,fundo:true});m.tubo(V(0,0,.4),V(0,.05,2.2),.022,.018,ferrugem,{lados:4,t:ACAB.METAL})
  m.face(V(0,-.30,1.5),V(0,-.55,2.75),V(0,.62,2.75),V(0,.34,1.5),[.52,.40,.31],ACAB.METAL)
  return m.geometria()
}

// ---- placas (figuras em placas.webp, 4 x 3 celas). Cada uma: metro, lado, cela, tipo
const PLACAS=[
  [150,1,0,'losango'],[395,1,2,'rali'],[905,1,3,'rali'],[1062,1,4,'rali'],[1640,1,5,'rali'],[1995,1,6,'rali'],[2415,1,7,'rali'],[2720,1,3,'rali'],[4095,1,1,'rali']
]
const fragPlaca=/*glsl*/`
uniform sampler2D placas;
void main(){
  vec4 t=texture2D(placas,Uv);
  if(t.a<.5)discard;
  vec3 n=normalize(N),V=cameraPosition-P;float dist=length(V);V/=dist;
  if(dot(n,V)<0.)n=-n;
  vec4 g=texture2D(fields,Uv*vec2(3.1,2.3)),k=texture2D(terraTex,Uv*2.);
  vec3 c=t.rgb*(.80+.3*g.r);
  c=mix(c,vec3(.60,.27,.13),sat(.75*smoothstep(.52,.82,g.g+.22*(1.-Tipo.y))+.18)); // poeira grudada
  vec3 cor=c*(ambientLight(n,P)*1.55+keyLight*(sat(dot(n,sun))*.95+.10)*surfaceLight(P,n))+t.rgb*farolLuz(n,P)*.35;
  gl_FragColor=vec4(aerial(cor,P),1.);
}`
export function criaCoisas(ctx,imagens,solo){
  const {u,scene}=ctx,mat=materialPadrao(u),raiz=new T.Group();raiz.name='Coisas';scene.add(raiz)
  imagens.placas.wrapS=T.ClampToEdgeWrapping
  const matPlaca=materialProprio(u,'uniform sampler2D terraTex;'+fragPlaca,{uniforms:{placas:{value:imagens.placas},terraTex:{value:imagens.terra}},side:T.DoubleSide,name:'Placas'})
  const p=V(),poe=(g,m,camada=CAMADA.SOLIDO,pai=raiz)=>{const o=new T.Mesh(g,m);o.layers.set(camada);pai.add(o);return o}
  const nochao=(d,l)=>{roadPoint(d,l,0,p);const v=p.clone();v.y=solo(v.x,v.z);return v}

  // Moinhos
  const rodas=[],torre=torreMoinho(),roda=rodaMoinho(),leme=lemeMoinho()
  for(const [d,l] of lugar.moinhos){
    const g=new T.Group(),b=nochao(d,l);g.position.copy(b);g.position.y-=.05;g.rotation.y=-heading(d)+(l>0?.5:2.4);raiz.add(g)
    poe(torre,mat,CAMADA.SOLIDO,g)
    const c=new T.Group();c.position.set(0,10.35,0);c.rotation.y=-g.rotation.y+2.2;g.add(c)
    poe(leme,mat,CAMADA.SEM_SOMBRA,c);const r=poe(roda,mat,CAMADA.SEM_SOMBRA,c);r.position.z=-.46;rodas.push([r,c])
  }

  // Tudo que é parado e único num objeto só por lugar: mata-burro, porteira e postes das placas.
  const fixo=new Malha(),chapas=new Malha()
  const eixo=(d,l,h)=>roadPoint(d,l,h).clone()
  { // mata-burro: fosso escuro e trilhos de ferro atravessados
    const D=lugar.mataBurro,W=pave(D)+.45,T2={lados:6,t:ACAB.METAL}
    for(let s=-W;s<W-.01;s+=W/3)fixo.face(eixo(D-1.2,s,.012),eixo(D-1.2,s+W/3,.012),eixo(D+1.2,s+W/3,.012),eixo(D+1.2,s,.012),[.075,.045,.035],ACAB.TERRA)
    for(let k=0;k<10;k++){const d=D-1.12+k*.249;for(let s=-W;s<W-.01;s+=W/2)fixo.tubo(eixo(d,s,.035),eixo(d,s+W/2,.035),.046,.046,k%3?[.30,.235,.205]:[.36,.24,.18],T2)}
    for(const s of [-1,1]){
      // cavalete branco dos dois lados, com a tábua inclinada
      const l0=s*(W+.32),l1=s*(W+1.9),pe=(d,l,h)=>{const v=nochao(d,l);v.y+=h;return v}
      for(const d of [D-1.25,D+1.25])fixo.tubo(pe(d,l0,-.4),pe(d,l0,1.22),.085,.08,branco,{lados:7,t:ACAB.MADEIRA})
      fixo.tubo(pe(D,l1+s*1.2,-.4),pe(D,l1+s*1.2,1.35),.10,.09,madeira,{lados:7,t:ACAB.MADEIRA})
      for(const h of [.45,.95])for(const d of [D-1.25,D+1.25])fixo.tubo(pe(d,l0,h),pe(D,l1+s*1.2,h+.1),.045,.045,branco,{lados:5,t:ACAB.MADEIRA})
      for(const h of [.45,1.0])fixo.tubo(pe(D-1.25,l0,h),pe(D+1.25,l0,h),.045,.045,branco,{lados:5,t:ACAB.MADEIRA})
    }
  }
  { // porteira do fim: dois troncos, travessa e tabuleta
    const D=lugar.porteira,l=pave(D)+2.6,A=nochao(D,-l),B=nochao(D,l),alto=max(A.y,B.y)+5.9
    for(const q of [A,B]){fixo.tubo(V(q.x,q.y-.5,q.z),V(q.x+.05,alto+.5,q.z),.24,.17,lenha,{lados:9,t:ACAB.MADEIRA});for(let k=0;k<3;k++)fixo.tubo(V(q.x,q.y+1.2+k*.045,q.z),V(q.x,q.y+1.23+k*.045,q.z),.26,.26,aco,{lados:9,t:ACAB.METAL})}
    const a=V(A.x,alto,A.z),b=V(B.x,alto,B.z),fora=b.clone().sub(a).normalize()
    fixo.tubo(a.clone().addScaledVector(fora,-.8),b.clone().addScaledVector(fora,.8),.17,.15,lenha,{lados:8,t:ACAB.MADEIRA})
    for(const s of [-1,1]){const o=s<0?a:b;fixo.tubo(V(o.x,alto-1.3,o.z),o.clone().addScaledVector(fora,-s*1.4),.07,.07,lenha,{lados:6,t:ACAB.MADEIRA})}
    chapa(D-.02,0,alto-roadPoint(D,0,0).y-1.0,8,3.6,1.0,0,true)
    for(const s of [-1.3,1.3]){const c=eixo(D,s,0);fixo.tubo(V(c.x,alto-.60,c.z),V(c.x,alto-.08,c.z),.012,.012,aco,{lados:4,t:ACAB.METAL})}
  }
  // Uma chapa de placa virada pra quem vem. cela na imagem 4 x 3.
  function chapa(d,l,h,cela,larg,alt,giro=0,solta=false){
    const a=heading(d)+giro,c=eixo(d,l,0);if(!solta)c.y=solo(c.x,c.z)
    const x=cos(a),z=sin(a),q=(s,y)=>V(c.x+x*s,c.y+h+y,c.z+z*s)
    const u0=(cela%4)/4,v0=1-(floor(cela/4)+1)/3,i=chapas.pos.length/3
    for(const [s,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])chapas.ponto(q(s*larg/2,y*alt/2),[1,1,1],0,y*.5+.5,u0+(.004+(s*.5+.5)*.992)/4,v0+(.006+(y*.5+.5)*.988)/3)
    chapas.idx.push(i,i+1,i+2,i,i+2,i+3)
    return c
  }
  for(const [d,lado,cela,tipo] of PLACAS){
    const l=lado*(pave(d)+2.35),R=random(d),giro=(R()-.5)*.16+.05
    if(tipo==='losango'){const c=chapa(d,l,1.95,cela,1.5,1.5,giro);chapa(d,l,.92,9,.95,.36,giro);const a=heading(d);fixo.tubo(V(c.x+sin(a)*.05,c.y-.4,c.z-cos(a)*.05),V(c.x+sin(a)*.05,c.y+2.6,c.z-cos(a)*.05),.042,.042,aco,{lados:6,t:ACAB.METAL})}
    else{
      const c=chapa(d,l,1.42,cela,1.9,.95,giro),a=heading(d)+giro
      for(const s of [-.72,.72]){const x=c.x+cos(a)*s+sin(a)*.06,z=c.z+sin(a)*s-cos(a)*.06,y=solo(x,z);fixo.tubo(V(x,y-.4,z),V(x,c.y+1.98,z),.052,.048,madeira,{lados:6,t:ACAB.MADEIRA})}
    }
  }
  // Setas no lado de fora do cotovelo.
  for(let k=0;k<6;k++){
    const d=lugar.cotovelo[0]+24+k*15,l=pave(d)+2.3,c=nochao(d,l),a=heading(d-34)-.05,x=cos(a),z=sin(a)
    fixo.tubo(V(c.x,c.y-.4,c.z),V(c.x,c.y+1.35,c.z),.04,.04,[.62,.55,.48],{lados:5,t:ACAB.MADEIRA})
    const q=(s,y)=>V(c.x+x*s-z*.05*-1,c.y+y,c.z+z*s-x*.05)
    fixo.face(q(-.42,.62),q(.42,.62),q(.42,1.32),q(-.42,1.32),[.12,.10,.09],ACAB.LISO)
    for(const [y0,y1] of [[.70,.97],[1.24,.97]])for(const s of [-.02])fixo.face(q(.20+s,y0),q(.34+s,y0),q(-.10+s,y1),q(-.24+s,y1),[.90,.62,.10],ACAB.LISO),fixo.face(q(-.24+s,y1),q(-.10+s,y1),q(.34+s,y0),q(.20+s,y0),[.90,.62,.10],ACAB.LISO)
  }
  poe(fixo.geometria(),mat).name='fixo';poe(chapas.geometria(),matPlaca,CAMADA.SEM_SOMBRA).name='placas'

  return {
    raiz,
    // Cerca de arame: estaca de ferro a cada 5 m, mourão a cada 25, quatro fios bambos.
    noTrecho(i,grupo){
      const [a,b]=lugar.cerca,d0=max(a,i*CHUNK),d1=min(b,(i+1)*CHUNK)
      if(d1<=d0)return
      const m=new Malha(),R=random(i*71+5)
      for(const lado of [-1,1]){
        const L=d=>lado*(pave(d)+8.2+3*noise(d*.004,lado)-4.3*(1-smooth(0,26,abs(d-lugar.mataBurro))))
        const pe=d=>nochao(d,L(d))
        cada(d0,d1+4.99,5,(d,k)=>{
          if(noLeito(d,L(d))>.3)return
          const o=pe(d),mourao=k%5===0,t=(R()-.5)*(mourao?.12:.22),r=(R()-.5)*.18,h=mourao?1.42:1.22
          const topo=y=>V(o.x+t*y,o.y+y,o.z+r*y)
          if(d<d1){if(mourao)m.tubo(topo(-.4),topo(h+R()*.15),.085,.07,madeira.map(c=>c*(.8+R()*.4)),{lados:6,t:ACAB.MADEIRA});else m.tubo(topo(-.3),topo(h),.021,.019,ferrugem.map(c=>c*(.7+R()*.4)),{lados:3,t:ACAB.METAL})}
          const n=min(d+5,b);if(n<=d||d>=d1||noLeito(n,L(n))>.3)return
          const q=pe(n)
          for(const y of [.32,.62,.92,1.14]){
            const meio=o.clone().add(q).multiplyScalar(.5);meio.y+=y-.05-.05*noise(d,y*9)
            const A=V(o.x+t*y,o.y+y,o.z+r*y),B=V(q.x,q.y+y,q.z)
            m.tubo(A,meio,.0055,.0055,aco,{lados:3,t:ACAB.METAL,tampa:false});m.tubo(meio,B,.0055,.0055,aco,{lados:3,t:ACAB.METAL,tampa:false})
          }
        })
      }
      if(m.vazia)return
      const o=new T.Mesh(m.geometria(),mat);o.layers.set(CAMADA.SEM_SOMBRA);o.name='cerca';o.userData.own=true;grupo.add(o)
    },
    update({tempo}){
      for(const [k,[r,c]] of rodas.entries()){r.rotation.z=tempo*(1.25+.3*k)+.4*sin(tempo*.31+k);c.rotation.y+=(.0006*sin(tempo*.4+k));r.updateMatrix()}
    },
    solta(){raiz.removeFromParent();raiz.traverse(o=>o.geometry?.dispose());mat.dispose();matPlaca.dispose()}
  }
}
