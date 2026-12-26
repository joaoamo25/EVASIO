// O que enche a calçada e os telhados, modelado em código. Medidas em metros, cor como aparece na tela.
// Coisa de fachada (escada, toldo, andaime) nasce encostada na parede e cresce pra +z. O resto olha pra -z.
import * as T from 'three'
import {random} from '../../route.js'
import {ACAB,CAMADA,Malha,materialPadrao,materialProprio} from '../pecas/base.js'
const {METAL,CONCRETO,MADEIRA,LUZ,VIDRO,TERRA,LISO,FOLHA}=ACAB,V=(x,y,z)=>new T.Vector3(x,y,z)
const ferro=[.055,.058,.065],aco=[.34,.35,.36],escuro=[.10,.105,.115],{cos,sin,PI}=Math

function escada(simples){
  const m=new Malha(),b=(x,y,z,l,a,p,c=ferro)=>m.caixa(x,y,z,l,a,p,c,{t:METAL,fundo:true}),alt=[.42,3.67,6.90,10.10],X=1.82,F=1.12
  alt.forEach((y,i)=>{
    b(0,y,F/2,X*2,.07,F)
    b(0,y+.92,F,X*2,.05,.045);b(0,y+.48,F,X*2,.03,.03)
    for(const s of [-1,1]){b(s*X,y+.92,F/2,.045,.05,F);b(s*X,y,F,.05,.95,.05);if(!simples){b(s*X,y+.48,F/2,.03,.03,F);m.tubo(V(s*X*.96,y,F*.8),V(s*X*.96,y-.75,.05),.022,.022,ferro,{t:METAL,lados:3,tampa:false})}}
    if(!simples)for(let k=1;k<12;k++)b(-X+k*X/6,y+.05,F,.022,.88,.022)
    if(i<3){const p=alt[i+1]-y,x0=-.95,x1=.95;for(const z of [.30,.86])m.tubo(V(x0,y+.05,z),V(x1,y+p,z),.045,.045,ferro,{t:METAL,lados:3,tampa:false});if(!simples)for(let k=1;k<9;k++)b(x0+(x1-x0)*k/9,y+p*k/9,.58,.26,.03,.56)}
  })
  if(!simples){for(const x of [1.2,1.6])b(x,-1.5,F-.08,.04,1.95,.04);for(let k=0;k<6;k++)b(1.4,-1.4+k*.32,F-.08,.4,.03,.03)}
  return m.geometria()
}
function tanque(simples){
  const m=new Malha(),pau=[.235,.185,.150],n=simples?7:14
  for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])m.tubo(V(x*1.15,0,z*1.15),V(x*.95,2.5,z*.95),.09,.08,escuro,{t:METAL,lados:4})
  if(!simples)for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]){m.tubo(V(a[0]*1.13,.2,a[1]*1.13),V(b[0]*.97,2.3,b[1]*.97),.03,.03,escuro,{t:METAL,lados:3,tampa:false});m.tubo(V(b[0]*1.13,.2,b[1]*1.13),V(a[0]*.97,2.3,a[1]*.97),.03,.03,escuro,{t:METAL,lados:3,tampa:false})}
  m.caixa(0,2.5,0,2.9,.16,2.9,[.16,.13,.11],{t:MADEIRA,fundo:true})
  m.tubo(V(0,2.66,0),V(0,5.4,0),1.5,1.42,pau,{t:MADEIRA,lados:n,tampa:false})
  if(!simples)for(const y of [2.95,3.6,4.3,5.0])m.tubo(V(0,y,0),V(0,y+.06,0),1.52,1.51,escuro,{t:METAL,lados:n,tampa:false})
  m.tubo(V(0,5.35,0),V(0,6.5,0),1.66,.05,[.13,.125,.13],{t:LISO,lados:n,tampa:false})
  return m.geometria(false)
}
const casinha=()=>new Malha().caixa(0,0,0,3.4,2.7,3.0,[.27,.22,.20],{t:ACAB.TIJOLO}).caixa(0,2.7,0,3.7,.16,3.3,escuro).caixa(-3.6,.25,1.4,1.7,1.25,1.2,aco,{t:METAL}).caixa(-3.6,.2,-.7,1.3,1.0,1.1,[.42,.43,.42],{t:METAL}).tubo(V(3.2,0,1),V(3.2,2.0,1),.22,.22,aco,{t:METAL,lados:7}).caixa(3.2,2.0,1,.62,.35,.62,aco,{t:METAL}).geometria()
function antena(){
  const m=new Malha();m.tubo(V(0,0,0),V(0,9,0),.32,.20,[.30,.31,.33],{t:METAL,lados:5}).tubo(V(0,9,0),V(0,18,0),.14,.05,[.46,.20,.16],{t:METAL,lados:4})
  m.caixa(0,18,0,.34,.34,.34,[1,.12,.08],{t:LUZ,luz:1.4,fundo:true});return m.geometria()
}
function coroa(){
  // Coroa da torre: lanternim aceso e pirâmide de cobre com a luz subindo por ela.
  const m=new Malha(),pedra=[.40,.375,.335],cobre=[.22,.46,.38]
  m.caixa(0,0,0,8.4,2.2,8.4,pedra,{t:CONCRETO}).caixa(0,2.2,0,9.0,.35,9.0,pedra.map(c=>c*.7),{t:CONCRETO,fundo:true}).caixa(0,2.5,0,7,3.2,7,[.95,.72,.40],{t:LUZ,luz:.25})
  for(let i=0;i<4;i++)for(let k=-2;k<=2;k++){const g=i*PI/2,x=k*1.6,z=3.62;m.caixa(x*cos(g)+z*sin(g),2.5,-x*sin(g)+z*cos(g),.62,3.2,.5,pedra,{t:CONCRETO,giro:g})}
  m.caixa(0,5.7,0,8.2,.5,8.2,pedra,{t:CONCRETO,fundo:true})
  const p=(s,y)=>[V(-s,y,s),V(s,y,s),V(s,y,-s),V(-s,y,-s)],q=[p(3.7,6.2),p(2.2,10.4),p(.9,14.4),p(.12,17.4)]
  for(let k=1;k<4;k++)for(let i=0;i<4;i++)m.face(q[k-1][i],q[k-1][(i+1)%4],q[k][(i+1)%4],q[k][i],cobre.map(c=>c*(1.05-k*.12)),LISO,[0,.42,.22,.10][k])
  m.tubo(V(0,17.2,0),V(0,23,0),.12,.03,[.5,.5,.46],{t:METAL,lados:4});return m.geometria()
}
function toldo(){
  const m=new Malha(),w=2.02,c=[1,1,1],A=[V(-w,.83,.02),V(w,.83,.02),V(w,.10,1.30),V(-w,.10,1.30)]
  m.face(A[3],A[2],A[1],A[0],c).face(V(-w,-.20,1.31),V(w,-.20,1.31),V(w,.10,1.30),V(-w,.10,1.30),c.map(q=>q*.86))
  for(const s of [-1,1])m.face(V(s*w,.10,.02),V(s*w,.10,1.3),V(s*w,.83,.02),V(s*w,.83,.02),c.map(q=>q*.7))
  return m.geometria()
}
function andaime(){
  // Passagem coberta de obra: metade dos prédios da cidade vive com uma.
  const m=new Malha(),L=10.4,verde=[.085,.20,.165],tubo=[.30,.31,.32]
  for(let i=0;i<=4;i++)for(const z of [.35,3.0]){const x=-L/2+.15+i*(L-.3)/4;m.tubo(V(x,0,z),V(x,3,z),.045,.045,tubo,{t:METAL,lados:5,tampa:false});m.caixa(x,0,z,.24,.05,.24,tubo,{t:METAL})}
  for(let i=0;i<4;i++){const x=-L/2+.15+i*(L-.3)/4,p=(L-.3)/4;m.tubo(V(x,1.7,3),V(x+p,2.95,3),.024,.024,tubo,{t:METAL,lados:3,tampa:false}).tubo(V(x+p,1.7,3),V(x,2.95,3),.024,.024,tubo,{t:METAL,lados:3,tampa:false})}
  m.caixa(0,3,1.68,L+.3,.20,3.2,[.30,.24,.17],{t:MADEIRA,fundo:true}).caixa(0,3.2,3.22,L+.3,1.05,.06,verde,{t:MADEIRA})
  for(const s of [-1,1])m.caixa(s*(L/2+.12),3.2,1.68,.06,1.05,3.1,verde,{t:MADEIRA})
  for(let i=0;i<4;i++)m.caixa(-L/2+L*(i+.5)/4,2.86,1.7,.42,.09,.12,[1,.92,.74],{t:LUZ,luz:1.1,fundo:true})
  return m.geometria()
}
function lixo(simples){
  const m=new Malha(),a=random(5),saco=[.045,.047,.055]
  for(const [x,z,r,y] of [[-.75,.1,.44,0],[0,.15,.50,0],[.72,.05,.42,0],[-.35,-.38,.40,0],[.38,-.36,.43,0],[.05,-.05,.42,.52],[-.5,.05,.34,.50],[1.2,.3,.32,0]])m.bolota(x,y+r*.72,z,r,r*.86,r,x>1?[.13,.22,.36]:saco,a,{t:METAL,aspero:.16,detalhe:simples?0:1})
  if(!simples)m.caixa(-1.35,0,.1,.55,.42,.4,[.42,.32,.21],{t:MADEIRA,giro:.3}).caixa(-1.3,.42,.1,.45,.3,.36,[.38,.29,.20],{t:MADEIRA,giro:-.2})
  return m.geometria(true)
}
function lixo2(){
  const m=new Malha();for(const x of [-.4,.4])m.tubo(V(x,0,.32),V(x,.78,.32),.27,.31,[.28,.29,.30],{t:METAL,lados:10}).tubo(V(x,.78,.32),V(x,.90,.32),.33,.10,[.33,.34,.35],{t:METAL,lados:10})
  return m.caixa(1.15,0,.3,.6,.5,.45,[.44,.33,.22],{t:MADEIRA,giro:.2}).caixa(1.2,.5,.3,.42,.32,.4,[.40,.30,.20],{t:MADEIRA,giro:-.3}).geometria()
}
function hidrante(){
  const m=new Malha(),c=[.52,.14,.10],k=[.55,.55,.52]
  m.tubo(V(0,0,0),V(0,.08,0),.19,.18,c,{t:METAL,lados:10}).tubo(V(0,.08,0),V(0,.62,0),.125,.115,c,{t:METAL,lados:10}).tubo(V(0,.62,0),V(0,.68,0),.16,.16,c,{t:METAL,lados:10}).tubo(V(0,.68,0),V(0,.82,0),.13,.04,k,{t:METAL,lados:10})
  m.tubo(V(-.22,.46,0),V(.22,.46,0),.06,.06,k,{t:METAL,lados:8}).tubo(V(0,.42,0),V(0,.42,-.22),.075,.08,k,{t:METAL,lados:8});return m.geometria()
}
function jornais(){
  const m=new Malha();[[-.55,[1,1,1]],[0,[.30,.30,.32]],[.55,[.85,.85,.85]]].forEach(([x,c])=>{m.caixa(x,.28,0,.48,.72,.42,c,{t:METAL}).caixa(x,0,0,.14,.28,.14,escuro,{t:METAL}).face(V(x-.18,.52,-.215),V(x+.18,.52,-.215).setX(x-.18).setX(x-.18),V(x-.18,.9,-.215),V(x+.18,.9,-.215),escuro);m.caixa(x,.56,-.2,.36,.30,.03,[.10,.12,.14],{t:VIDRO})})
  return m.geometria()
}
const correio=()=>new Malha().caixa(0,.14,0,.56,.86,.52,[.11,.20,.17],{t:METAL}).tubo(V(-.28,1.0,0),V(.28,1.0,0),.26,.26,[.12,.22,.19],{t:METAL,lados:12}).caixa(-.2,0,0,.06,.14,.4,escuro,{t:METAL}).caixa(.2,0,0,.06,.14,.4,escuro,{t:METAL}).geometria()
const parquimetro=()=>new Malha().tubo(V(0,0,0),V(0,1.05,0),.035,.035,aco,{t:METAL,lados:6}).caixa(0,1.05,0,.18,.26,.13,[.24,.25,.27],{t:METAL}).tubo(V(0,1.31,-.06),V(0,1.31,.06),.09,.09,[.24,.25,.27],{t:METAL,lados:8}).geometria()
function arvore(simples){
  const m=new Malha(),a=random(21),pau=[.17,.145,.125],folha=[.155,.185,.095]
  m.caixa(0,0,0,1.5,.03,1.5,[.10,.085,.07],{t:TERRA}).tubo(V(0,0,0),V(.08,2.5,.03),.10,.07,pau,{t:MADEIRA,lados:simples?4:6,tampa:false})
  if(simples)m.bolota(0,4.2,0,1.45,1.6,1.45,folha.map(c=>c*.8),a,{t:FOLHA,aspero:.3,detalhe:1})
  else{
    for(let i=0;i<5;i++){const g=i*1.257+a();m.tubo(V(.08,2.3+i*.1,.03),V(cos(g)*1.0,3.7+a()*1.1,sin(g)*1.0),.045,.015,pau,{t:MADEIRA,lados:4,tampa:false})}
    for(let i=0;i<5;i++){const g=i*1.257+a();m.folhagem(cos(g)*.75,3.5+i*.34,sin(g)*.75,1.0,.85,1.0,26,.80,folha,a)}
  }
  return m.geometria(true)
}
function canteiro(){
  const m=new Malha(),a=random(8);m.caixa(0,0,0,1.7,.55,1.7,[.33,.32,.31],{t:CONCRETO,topo:.94});m.bolota(-.2,.85,.1,.62,.5,.6,[.13,.18,.08],a,{t:FOLHA,aspero:.3}).bolota(.36,.8,-.2,.45,.42,.45,[.16,.20,.09],a,{t:FOLHA,aspero:.3});return m.geometria(true)
}
function bloco(){
  // Barreira de concreto com faixa laranja.
  const m=new Malha(),c=[.42,.41,.39],L=1.0,P=[[-.30,0],[-.30,.10],[-.15,.32],[-.10,.82],[.10,.82],[.15,.32],[.30,.10],[.30,0]]
  for(let i=1;i<P.length;i++){const [z0,y0]=P[i-1],[z1,y1]=P[i];m.face(V(-L,y0,z0),V(-L,y1,z1),V(L,y1,z1),V(L,y0,z0),i===3||i===5?[.62,.27,.08]:c,CONCRETO)}
  for(const s of [-1,1]){m.face(V(s*L,0,-.30),V(s*L,0,.30),V(s*L,.32,.15),V(s*L,.32,-.15),c,CONCRETO).face(V(s*L,.32,-.15),V(s*L,.32,.15),V(s*L,.82,.10),V(s*L,.82,-.10),c,CONCRETO)}
  return m.geometria()
}
function cavalete(){
  const m=new Malha(),br=[.72,.71,.68],la=[.78,.30,.06]
  for(const s of [-1,1])for(const z of [-.28,.28])m.tubo(V(s*1.0,0,z),V(s*.96,1.05,0),.035,.035,br,{t:MADEIRA,lados:4,tampa:false})
  for(let i=0;i<8;i++)m.caixa(-1.05+i*.3,.82,0,.3,.24,.05,i%2?br:la,{t:LISO,fundo:true})
  for(const s of [-1,1])m.caixa(s*.8,1.06,0,.14,.17,.12,[1,.62,.10],{t:LUZ,luz:1.1});return m.geometria()
}
const cone=()=>new Malha().caixa(0,0,0,.36,.04,.36,[.09,.09,.09]).tubo(V(0,.04,0),V(0,.34,0),.13,.085,[.80,.27,.05],{lados:8,tampa:false}).tubo(V(0,.34,0),V(0,.48,0),.085,.062,[.78,.78,.76],{lados:8,tampa:false}).tubo(V(0,.48,0),V(0,.72,0),.062,.025,[.80,.27,.05],{lados:8}).geometria()
function semaforo(simples){
  const m=new Malha(),p=[.33,.34,.35],am=[.46,.32,.05],n=simples?4:7
  m.tubo(V(0,0,0),V(0,.5,0),.17,.13,p,{t:METAL,lados:n}).tubo(V(0,.5,0),V(0,5.9,0),.10,.075,p,{t:METAL,lados:n})
  m.tubo(V(0,5.2,0),V(-2.0,6.15,0),.065,.055,p,{t:METAL,lados:n,tampa:false}).tubo(V(-2.0,6.15,0),V(-5.4,6.5,0),.055,.04,p,{t:METAL,lados:n})
  if(!simples)m.tubo(V(0,5.85,0),V(-2.6,6.2,0),.02,.02,p,{t:METAL,lados:3,tampa:false})
  const cab=(x,y,g)=>{
    const c=cos(g),s=sin(g),q=(a,h,b)=>V(x+a*c+b*s,y+h,-a*s+b*c)
    m.caixa(x,y,0,.36,1.06,.26,am,{giro:g,t:METAL,fundo:true})
    for(const [i,cor,l] of [[0,g?[.10,.02,.02]:[.18,1,.66],g?0:2.0],[1,[.12,.08,.01],0],[2,g?[1,.10,.06]:[.13,.02,.02],g?1.8:0]])for(const z of [-1,1]){
      const h=.18+i*.34,r=.125,e=z*.135,k=simples?4:8,w=[];for(let j=0;j<k;j++)w.push(q(cos(j/k*2*PI+PI/4)*r,h+sin(j/k*2*PI+PI/4)*r,e))
      for(let j=1;j<k-1;j++){const o=m.ponto(w[0],cor,LUZ,l);m.ponto(w[j],cor,LUZ,l);m.ponto(w[j+1],cor,LUZ,l);m.idx.push(o,o+1,o+2)}
      if(!simples)m.caixa(q(0,0,e+z*.09).x,y+h+.13,q(0,0,e+z*.09).z,.30,.025,.20,ferro,{giro:g,t:METAL,fundo:true})
    }
  }
  cab(-5.15,5.42,0);cab(-3.0,5.24,0);cab(-.30,3.2,0);cab(0,4.0,PI/2)
  if(!simples)m.caixa(.24,1.0,0,.12,.34,.24,am,{t:METAL})
  return m.geometria()
}
function placas(){
  const m=new Malha(),p=[.36,.37,.37]
  m.tubo(V(0,0,0),V(0,3.1,0),.035,.035,p,{t:METAL,lados:5}).caixa(0,2.92,0,.92,.20,.025,[.05,.26,.17],{t:LISO,fundo:true}).caixa(0,2.68,0,.025,.20,.92,[.05,.26,.17],{t:LISO,fundo:true})
  // Mão única: seta branca no preto. Vale pros dois lados da placa.
  m.caixa(0,2.18,0,.92,.32,.02,[.05,.05,.055],{t:LISO,fundo:true})
  for(const z of [-.014,.014]){m.caixa(.08,2.31,z,.52,.07,.004,[.80,.80,.78]);const i=m.ponto(V(-.38,2.345,z),[.8,.8,.78]);m.ponto(V(-.16,2.23,z),[.8,.8,.78]);m.ponto(V(-.16,2.46,z),[.8,.8,.78]);m.idx.push(i,i+1,i+2)}
  // Cesto de lixo de grade.
  m.tubo(V(.75,0,.1),V(.75,.82,.1),.26,.32,[.12,.16,.13],{t:METAL,lados:10,tampa:false}).tubo(V(.75,.82,.1),V(.75,.87,.1),.34,.34,[.15,.20,.16],{t:METAL,lados:10})
  return m.geometria()
}
function metro(){
  // Entrada do metrô: buraco com degrau, grade verde e as duas bolas acesas.
  const m=new Malha(),v=[.09,.21,.155],L=2.3,W=.95
  m.face(V(-W,.012,L),V(W,.012,L),V(W,.012,-L),V(-W,.012,-L),[.012,.012,.014])
  for(let i=0;i<6;i++)m.caixa(0,.014,-L+.2+i*.42,W*2-.1,.012,.05,[.20-.03*i,.20-.03*i,.19-.03*i],{t:CONCRETO})
  const grade=(x0,z0,x1,z1)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/.16);m.tubo(V(x0,1.02,z0),V(x1,1.02,z1),.03,.03,v,{t:METAL,lados:4,tampa:false}).tubo(V(x0,.16,z0),V(x1,.16,z1),.02,.02,v,{t:METAL,lados:3,tampa:false});for(let i=0;i<=n;i+=1)m.caixa(x0+(x1-x0)*i/n,.0,z0+(z1-z0)*i/n,.022,1.02,.022,v,{t:METAL})}
  grade(-W,-L,-W,L);grade(W,-L,W,L);grade(-W,L,W,L)
  for(const s of [-1,1]){m.tubo(V(s*W,0,-L),V(s*W,2.35,-L),.055,.04,v,{t:METAL,lados:6});m.bolota(s*W,2.56,-L,.21,.21,.21,[.45,1,.62],()=>.5,{t:LUZ,sombra:0,detalhe:1});for(let k=m.tipo.length/2-240;k<m.tipo.length/2;k++)m.tipo[k*2+1]=1.0}
  m.caixa(0,1.15,L,W*2,.42,.05,[.045,.05,.055],{fundo:true}).caixa(0,1.26,L-.035,W*1.5,.16,.02,[.72,.72,.70])
  return m.geometria()
}
function bueiro(){
  const m=new Malha(),n=14;for(const [r,y,c] of [[.46,0,[.10,.10,.105]],[.38,.004,[.155,.155,.16]],[.24,.008,[.10,.10,.105]]]){const o=m.ponto(V(0,y,0),c,METAL);for(let i=0;i<=n;i++)m.ponto(V(cos(i/n*2*PI)*r,y,sin(i/n*2*PI)*r),c,METAL);for(let i=0;i<n;i++)m.idx.push(o,o+2+i,o+1+i)}
  return m.geometria()
}
function chamine(){
  const m=new Malha();m.caixa(0,0,0,.9,.12,.9,escuro,{t:METAL});for(let i=0;i<6;i++)m.tubo(V(0,.1+i*.47,0),V(0,.1+(i+1)*.47,0),.27,.27,i%2?[.76,.75,.72]:[.74,.27,.06],{t:LISO,lados:12,tampa:false});return m.tubo(V(0,2.92,0),V(0,2.98,0),.30,.30,escuro,{t:METAL,lados:12,tampa:false}).geometria()
}
function seta(s){
  const m=new Malha(),W=1.25,am=[.95,.55,.06],pt=[.03,.03,.035]
  for(const x of [-.9,.9])m.tubo(V(x,0,0),V(x,1.9,0),.04,.04,aco,{t:METAL,lados:4,tampa:false})
  m.caixa(0,.95,0,W*2,.95,.05,[.17,.175,.18],{t:METAL,fundo:true}).face(V(-W,.95,.027),V(W,.95,.027),V(W,1.90,.027),V(-W,1.90,.027),am,LISO,.5)
  for(let k=-1;k<=1;k++)for(const l of [-1,1]){const z=.032,x=k*.78*s,a=[V(x-.20*s,1.42,z),V(x+.02*s,1.42,z),V(x-.20*s,1.42+l*.40,z),V(x-.42*s,1.42+l*.40,z)].map(p=>(p.x+=.20*s,p));m.face(...a,pt)}
  return m.geometria()
}
function farois(){
  const m=new Malha();for(const s of [-1,1])m.caixa(s*.62,.56,-2.20,.30,.13,.05,[1,.96,.86],{t:LUZ,luz:2.4,fundo:true});return m.geometria()
}
const taxi=()=>new Malha().caixa(0,0,0,.78,.17,.26,[1,.93,.74],{t:LUZ,luz:1.15,topo:.82,fundo:true}).geometria()

// Carro parado: a mesma lataria do trânsito, com as cores resolvidas aqui. De longe, uma versão de caixas.
const tinta=[[1,1,1],[.03,.042,.054],[.032,.035,.042],[.021,.022,.026],[.38,.395,.427],[.5,.505,.51],[.072,.071,.074],[.30,.012,.02],[.34,.012,.02],[.34,.012,.02],[.52,.56,.62],[.62,.61,.56],[.02,.12,.30],[.60,.40,.04],[.053,.056,.064],[.126,.14,.164],[.45,.05,.015],[.23,.22,.21],[.092,.091,.088],[.018,.021,.023],[.3,.28,.24],[0,.2,.06],[.6,.6,.62],[.014,.0145,.017]]
function carro(dado){
  const pos=[],nor=[],cor=[],tipo=[],idx=[]
  const junta=(g,mx)=>{
    const p=g.attributes.position,n=g.attributes.normal,f=g.attributes.finish,o=pos.length/3,a=V(0,0,0),nm=new T.Matrix3().getNormalMatrix(mx)
    for(let i=0;i<p.count;i++){
      a.fromBufferAttribute(p,i).applyMatrix4(mx);pos.push(a.x,a.y,a.z);a.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();nor.push(a.x,a.y,a.z)
      const m=f?f.getX(i):15,occ=f?.35+.65*f.getY(i)/255:1,c=tinta[m]??[.11,.11,.11];cor.push(c[0]*occ,c[1]*occ,c[2]*occ);tipo.push(m<3||m===23?VIDRO:m===4||m===5||m===22||m===10?METAL:LISO,0)
    }
    for(const i of g.index.array)idx.push(o+i)
  }
  junta(dado.body,new T.Matrix4())
  return {pos,nor,cor,tipo,idx,junta}
}
export function carroParado(dado){
  const c=carro(dado),mx=new T.Matrix4()
  for(const z of [dado.front,dado.rear])for(const s of [-1,1]){
    mx.makeRotationY(s>0?0:PI).setPosition(s*dado.offset,z>0?dado.radius:dado.frontRadius,z);c.junta(dado.wheel,mx)
  }
  // Sombra embaixo: um tapete escuro que fecha o vão entre as rodas.
  {const o=c.pos.length/3;for(const [x,z] of [[-.86,-2.0],[.86,-2.0],[.86,2.05],[-.86,2.05]]){c.pos.push(x,.022,z);c.nor.push(0,1,0);c.cor.push(.012,.013,.016);c.tipo.push(0,0)}c.idx.push(o,o+2,o+1,o,o+3,o+2)}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(c.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(c.nor,3));g.setAttribute('cor',new T.Float32BufferAttribute(c.cor,3));g.setAttribute('tipo',new T.Float32BufferAttribute(c.tipo,2));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(c.pos.length/3*2),2))
  g.setIndex(c.idx);return g
}
// Versão de meia distância: junta os vértices que caem na mesma casinha de `cel` metros. Sobra a silhueta e as cores.
function reduz(g,cel){
  const A=['position','normal','cor','tipo'].map(k=>g.attributes[k]),p=A[0],m=new Map(),de=new Int32Array(p.count),soma=[]
  for(let i=0;i<p.count;i++){
    const k=Math.round(p.getX(i)/cel)+','+Math.round(p.getY(i)/cel)+','+Math.round(p.getZ(i)/cel)+','+(A[2].getX(i)>.35?1:0)
    if(!m.has(k)){m.set(k,soma.length);soma.push(new Float64Array(12))}
    const j=de[i]=m.get(k),s=soma[j];s[11]++
    let q=0;for(const a of A)for(let e=0;e<a.itemSize;e++)s[q++]+=a.array[i*a.itemSize+e]
  }
  const idx=[],I=g.index.array;for(let i=0;i<I.length;i+=3){const [a,b,c]=[de[I[i]],de[I[i+1]],de[I[i+2]]];if(a!==b&&b!==c&&a!==c)idx.push(a,b,c)}
  const o=new T.BufferGeometry();let q=0
  for(const [n,a] of [['position',A[0]],['normal',A[1]],['cor',A[2]],['tipo',A[3]]]){const v=new Float32Array(soma.length*a.itemSize);soma.forEach((s,j)=>{for(let e=0;e<a.itemSize;e++)v[j*a.itemSize+e]=n==='tipo'?Math.round(s[q+e]/s[11]):s[q+e]/s[11]});q+=a.itemSize;o.setAttribute(n,new T.BufferAttribute(v,a.itemSize))}
  o.setAttribute('uv',new T.BufferAttribute(new Float32Array(soma.length*2),2));o.setIndex(idx);o.computeVertexNormals();return o
}
function carroLonge(alto=1.42){
  const m=new Malha(),b=[1,1,1],vi=[.045,.055,.07],p=[.03,.03,.034]
  m.caixa(0,.30,0,1.78,.52,4.35,b,{t:VIDRO,topo:.97}).caixa(0,.80,.25,1.58,alto-.82,2.35,vi,{t:VIDRO,topo:.80}).caixa(0,alto-.05,.25,1.28,.05,1.85,b,{t:VIDRO})
  for(const s of [-1,1]){for(const z of [-1.35,1.35])m.tubo(V(s*.72,.33,z),V(s*.90,.33,z),.33,.33,p,{lados:8});m.caixa(s*.62,.62,2.17,.34,.13,.03,[.34,.012,.02],{fundo:true}).caixa(s*.62,.56,-2.17,.32,.13,.03,[.52,.55,.6],{fundo:true})}
  m.face(V(-.88,.022,2.1),V(.88,.022,2.1),V(.88,.022,-2.1),V(-.88,.022,-2.1),[.012,.013,.016]);return m.geometria()
}

// Lataria molhada: reflete o céu por cima, o cânion escuro de lado e a luz das vitrines em volta.
const lataria=ctx=>Object.assign(materialProprio(ctx.u,/*glsl*/`
void main(){
  vec3 n=normalize(N),V=cameraPosition-P;float dist=length(V);V/=dist;if(dot(n,V)<0.)n=-n;
  bool tinta=Tipo.x>8.5&&Cor.r>.35;
  float py=P.y-5.92,chao=.38+.72*smoothstep(.05,.70,py);
  vec3 c=tinta?Cor*Tinta.rgb*.95:Cor;
  vec3 R=reflect(-V,n);
  float f=pow(1.-sat(dot(n,V)),4.);
  vec3 cor=iluminado(c,n,P,0.)*chao*(.74+.52*sat(n.y));
  vec3 lado=mist*.34+luzDeRua(vec3(0.,1.,0.),P+vec3(R.x,0.,R.z)*5.)*.55,ceu=mist*1.55;
  vec3 amb=mix(lado*smoothstep(-.35,.05,R.y),ceu,smoothstep(.22,.78,R.y));
  float k=Tipo.x>8.5?(tinta?.075+.62*f:.11+.70*f):Tipo.x>2.5?.20+.3*f:.02;
  cor=mix(cor,amb,k*chao)+k*1.6*sirenGloss(n,V,P)+c*Tipo.y;
  // Gotas: brilho miúdo na tinta de cima.
  float gota=texture2D(chip,P.xz*2.3).b;cor+=tinta?mist*.10*smoothstep(.66,.8,gota)*sat(n.y)*(1.-smoothstep(6.,18.,dist)):vec3(0.);
  gl_FragColor=vec4(aerial(cor,P),1.);
}`),{name:'Carros parados',side:T.DoubleSide})
export function tiposDaCidade(ctx){
  const mat=materialPadrao(ctx.u),pintura=lataria(ctx),folha=materialPadrao(ctx.u,{vento:.6}),S=CAMADA.SEM_SOMBRA,L=CAMADA.LONGE
  const n=(geo,ate,camada=S,m=mat)=>({geo,mat:m,ate,camada}),frota=ctx.renderer.trafficData
  const carros={};[3,4,5].forEach((q,i)=>{const d=frota?.[q],g=d&&carroParado(d);carros['carro'+i]={max:90,niveis:[...(d?[n(g,ctx.celular?12:19,S,pintura),n(reduz(g,.10),ctx.celular?45:80,S,pintura)]:[]),n(carroLonge(i===2?1.95:1.42),260,S,pintura)]}})
  return {
    ...carros,
    escada:{max:140,niveis:[n(escada(false),75),n(escada(true),230,L)]},
    toldo:{max:220,niveis:[n(toldo(),190)]},
    andaime:{max:24,niveis:[n(andaime(),260)]},
    tanque:{max:160,niveis:[n(tanque(false),130,L),n(tanque(true),700,L)]},
    casinha:{max:200,niveis:[n(casinha(),420,L)]},
    antena:{max:60,niveis:[n(antena(),900,L)]},
    coroa:{max:24,niveis:[n(coroa(),1000)]},
    lixo:{max:60,niveis:[n(lixo(false),45,L),n(lixo(true),140,L)]},
    lixo2:{max:40,niveis:[n(lixo2(),95,L)]},
    hidrante:{max:40,niveis:[n(hidrante(),90,L)]},
    jornais:{max:40,niveis:[n(jornais(),110,L)]},
    correio:{max:30,niveis:[n(correio(),100,L)]},
    parquimetro:{max:40,niveis:[n(parquimetro(),90,L)]},
    arvore:{max:80,niveis:[n(arvore(false),70,S,folha),n(arvore(true),330,S,folha)]},
    canteiro:{max:30,niveis:[n(canteiro(),160,L)]},
    bloco:{max:160,niveis:[n(bloco(),300)]},
    cavalete:{max:60,niveis:[n(cavalete(),230)]},
    cone:{max:90,niveis:[n(cone(),110,L)]},
    semaforo:{max:46,niveis:[n(semaforo(false),70),n(semaforo(true),420)]},
    placas:{max:30,niveis:[n(placas(),110,L)]},
    metro:{max:12,niveis:[n(metro(),170)]},
    bueiro:{max:20,niveis:[n(bueiro(),80,L)]},
    chamine:{max:10,niveis:[n(chamine(),200)]},
    setaD:{max:20,niveis:[n(seta(1),420)]},setaE:{max:20,niveis:[n(seta(-1),420)]},
    farois:{max:60,niveis:[n(farois(),260)]},
    taxi:{max:70,niveis:[n(taxi(),200)]}
  }
}
