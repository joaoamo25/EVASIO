// Coisas da praia feitas em código: farol, píer, guarda-sol, posto de salva-vidas, prancha, poste, banco, pedra e barco.
import {Vector3} from 'three'
import {ACAB,Malha} from '../pecas/monta.js'
const v=(x,y,z)=>new Vector3(x,y,z),{LISO,CONCRETO,METAL,MADEIRA,VIDRO}=ACAB
const branco=[.90,.88,.84],vermelho=[.66,.16,.11],pau=[.50,.38,.26],aco=[.56,.57,.56]

export function farol(){
  const m=new Malha(),L=24
  m.tubo(v(0,-3,0),v(0,.6,0),4.6,4.4,[.56,.52,.46],{lados:L,t:CONCRETO})
  m.tubo(v(0,.6,0),v(0,13.5,0),2.75,1.95,branco,{lados:L,t:LISO,tampa:false})
  for(const [y,a,r] of [[13.5,.30,2.75],[13.8,.12,2.9]])m.tubo(v(0,y,0),v(0,y+a,0),r-.25,r,branco,{lados:L,t:LISO})
  for(let i=0;i<16;i++){const g=i/16*6.283,x=Math.cos(g)*2.75,z=Math.sin(g)*2.75;m.tubo(v(x,13.9,z),v(x,15.0,z),.03,.03,[.25,.25,.25],{lados:4,t:METAL,tampa:false})
    const h=(i+1)/16*6.283;for(const y of [14.45,15.0])m.tubo(v(x,y,z),v(Math.cos(h)*2.75,y,Math.sin(h)*2.75),.03,.03,[.25,.25,.25],{lados:4,t:METAL,tampa:false})}
  m.tubo(v(0,13.9,0),v(0,14.9,0),1.45,1.45,branco,{lados:L})
  m.tubo(v(0,14.9,0),v(0,16.8,0),1.38,1.38,[.55,.52,.40],{lados:12,t:VIDRO,luz:.35})
  for(let i=0;i<12;i++){const g=i/12*6.283;m.tubo(v(Math.cos(g)*1.42,14.9,Math.sin(g)*1.42),v(Math.cos(g)*1.42,16.8,Math.sin(g)*1.42),.045,.045,vermelho,{lados:4,tampa:false})}
  m.tubo(v(0,16.8,0),v(0,17.0,0),1.75,1.75,vermelho,{lados:L}).tubo(v(0,17.0,0),v(0,18.4,0),1.68,.25,vermelho,{lados:L}).bolota(0,18.6,0,.28,.28,.28,vermelho,()=>.5,{aspero:0}).tubo(v(0,18.7,0),v(0,20,0),.04,.02,aco,{lados:4,t:METAL})
  for(const [y,g] of [[3.2,.3],[6.6,1.1],[10,.3]]){const r=2.72-.8*y/13;m.caixa(Math.cos(g)*r,y,Math.sin(g)*r,.16,1.15,.62,[.16,.19,.22],{giro:-g,t:VIDRO})}
  m.caixa(-2.55,.6,0,.5,2.2,1.05,[.36,.15,.11],{t:MADEIRA})
  return m.geometria()
}
export function pier(comp=78){
  // Corre no -z local, com o tablado na altura zero. Estacas até o fundo.
  const m=new Malha(),tab=[.55,.45,.34]
  for(let z=0;z<comp;z+=3)m.caixa(0,-.22,-z-1.5,4.6,.22,2.94,tab.map(c=>c*(.88+.24*((z*7919)%13)/13)),{t:MADEIRA})
  for(let z=2;z<comp;z+=6)for(const x of [-2,2])m.tubo(v(x,-9,-z),v(x,1.05,-z),.17,.15,[.38,.31,.24],{lados:6,t:MADEIRA})
  for(const x of [-2.1,2.1])for(const y of [.5,1.0])m.caixa(x,y,-comp/2,.09,.11,comp,[.80,.77,.70],{t:MADEIRA})
  // Quiosque na ponta, telhado de quatro águas.
  const c=-comp-3.6;m.caixa(0,-.24,c,10,.26,8.4,tab,{t:MADEIRA})
  for(const x of [-4.5,4.5])for(const z of [-3.7,3.7]){m.tubo(v(x,-9,c+z),v(x,3,c+z),.18,.15,[.80,.77,.70],{lados:6,t:MADEIRA})}
  m.caixa(0,0,c,5,2.5,4,[.86,.80,.68],{t:MADEIRA})
  const a=5.7,b=5,h=3,A=v(-a,h,c+b),B=v(a,h,c+b),C=v(a,h,c-b),D=v(-a,h,c-b),T=v(-1.6,5.5,c),U=v(1.6,5.5,c),t=[.44,.23,.17]
  m.face(A,B,U,T,t,MADEIRA).face(C,D,T,U,t,MADEIRA).face(B,C,U,U,t,MADEIRA).face(D,A,T,T,t,MADEIRA)
  return m.geometria()
}
export function guardaSol(){
  // Gomos claros e coloridos: a tinta da instância colore; o gomo branco fica quase branco.
  const m=new Malha(),n=8
  m.tubo(v(0,-.4,0),v(.12,2.35,0),.028,.022,[.88,.86,.82],{lados:5,tampa:false})
  for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,c=i%2?[.95,.95,.95]:[.62,.62,.62],p=g=>v(.12+Math.cos(g)*1.25,1.92,Math.sin(g)*1.25),q=g=>v(.12+Math.cos(g)*.7,2.24,Math.sin(g)*.7)
    m.face(p(b),p(a),q(a),q(b),c,LISO);m.face(q(b),q(a),v(.12,2.38,0),v(.12,2.38,0),c,LISO)
    m.face(p(a),p(b),p(b).setY(1.80),p(a).setY(1.80),c.map(e=>e*.9),LISO)}
  return m.geometria()
}
export function espreguicadeira(){
  const m=new Malha(),c=[.94,.93,.90]
  for(const s of [-.85,.85]){
    m.caixa(s,.28,.1,.62,.07,1.35,c);m.face(v(s-.31,.34,-.55),v(s+.31,.34,-.55),v(s+.31,.86,-1.12),v(s-.31,.86,-1.12),c);m.face(v(s-.31,.35,.75),v(s+.31,.35,.75),v(s+.31,.355,-.55),v(s-.31,.355,-.55),s<0?[.30,.52,.60]:[.84,.62,.35])
    for(const x of [-.27,.27])for(const z of [.65,-.5])m.caixa(s+x,0,z,.05,.3,.05,[.75,.74,.72])
  }
  return m.geometria()
}
export function postoSalvaVidas(){
  const m=new Malha(),am=[.90,.70,.20]
  for(const x of [-1.2,1.2])for(const z of [-1.1,1.1])m.tubo(v(x*1.25,-.6,z*1.25),v(x,2.1,z),.09,.08,branco,{lados:5,t:MADEIRA})
  m.caixa(0,2.1,0,3.4,.16,3.2,[.80,.76,.68],{t:MADEIRA,fundo:true});m.caixa(0,2.26,-.35,2.5,1.0,2.1,am,{t:MADEIRA});m.caixa(0,3.26,-.35,2.42,.85,2.02,[.18,.23,.26],{t:VIDRO})
  m.face(v(-1.75,4.1,1.3),v(1.75,4.1,1.3),v(1.75,4.75,-1.7),v(-1.75,4.75,-1.7),vermelho);m.face(v(-1.75,4.02,1.3),v(1.75,4.02,1.3),v(1.75,4.1,1.3),v(-1.75,4.1,1.3),branco)
  for(const x of [-1.65,1.65]){m.caixa(x,2.26,.7,.06,.95,.06,branco);m.caixa(x,3.1,.1,.06,.06,3,branco);m.caixa(x,2.26,1.5,.06,.95,.06,branco)}
  m.caixa(0,3.12,1.52,3.3,.06,.06,branco)
  for(const x of [-.5,.5])m.tubo(v(x,-.3,3.2),v(x,2.2,1.6),.05,.05,branco,{lados:4,t:MADEIRA});for(let i=1;i<6;i++)m.caixa(0,i*.38-.15,3.2-i*.27,1,.05,.12,branco)
  return m.geometria()
}
export function pranchas(){
  const m=new Malha();[[.0,[.93,.92,.88]],[.72,[.88,.52,.25]],[1.42,[.36,.62,.66]]].forEach(([x,c],i)=>{
    const h=2.1+i*.25,t=.08*(i-1);let a
    for(let k=0;k<=8;k++){const s=k/8,w=.27*Math.sqrt(Math.max(0,1-(s*2-1)**2*(s<.5?.75:1))),y=s*h-.25,p=[v(x+t*s-w,y,.12*s),v(x+t*s+w,y,.12*s)];if(a){m.face(a[0],a[1],p[1],p[0],c);if(k===4||k===5)m.face(a[0].clone().setZ(a[0].z+.012),a[1].clone().setZ(a[1].z+.012),p[1].clone().setZ(p[1].z+.012),p[0].clone().setZ(p[0].z+.012),[.80,.24,.18])}a=p}
  });return m.geometria()
}
export function poste(){
  // Braço curvo pro lado da pista (-x local).
  const m=new Malha(),c=[.50,.53,.50];m.tubo(v(0,-.3,0),v(0,.55,0),.15,.13,c,{lados:7,t:METAL}).tubo(v(0,.5,0),v(0,7.4,0),.085,.06,c,{lados:7,t:METAL,tampa:false})
  let a=v(0,7.4,0);for(let i=1;i<=5;i++){const g=i/5*1.35,b=v(-Math.sin(g)*2.0,7.4+(1-Math.cos(g))*0+Math.sin(g)*.8,0);m.tubo(a,b,.055,.05,c,{lados:6,t:METAL,tampa:false});a=b}
  m.caixa(a.x-.35,a.y-.10,0,.85,.13,.28,[.62,.63,.62],{t:METAL});m.caixa(a.x-.38,a.y-.12,0,.6,.03,.2,[.93,.91,.84],{fundo:true})
  return m.geometria()
}
export function banco(){const m=new Malha();for(let i=0;i<3;i++){m.caixa(0,.43,-.18+i*.17,1.7,.05,.14,pau,{t:MADEIRA,fundo:true});m.caixa(0,.58+i*.15,.27+i*.03,1.7,.11,.04,pau,{t:MADEIRA})}for(const x of [-.7,.7]){m.caixa(x,0,0,.09,.45,.5,[.30,.31,.30],{t:METAL});m.caixa(x,.4,.28,.08,.6,.06,[.30,.31,.30],{t:METAL})}return m.geometria()}
export function placaDeCurva(){const m=new Malha();m.caixa(0,-.3,0,.07,2.3,.07,aco,{t:METAL});m.caixa(0,1.5,.05,.62,.78,.03,[.90,.70,.14]);for(const s of [-1,1])m.face(v(-.14,1.89+s*.27,.072),v(.0,1.89+s*.27,.072),v(.17,1.89,.072),v(.03,1.89,.072),[.08,.08,.08]);return m.geometria()}
export function pedra(acaso,det=2){const m=new Malha();m.bolota(0,.15,0,1,.72,.85,[.30,.255,.22],acaso,{t:7,aspero:.17,detalhe:det});return m.geometria(true)}
// Piscina do hotel: deque claro, água e quatro guarda-sóis fechados.
export function piscina(){
  const m=new Malha(),d=[.78,.72,.62];m.caixa(0,-.8,0,20,.98,10.5,d,{t:CONCRETO});m.caixa(0,.10,0,13.4,.12,5.6,[.90,.88,.83]);m.caixa(0,.14,0,12.6,.10,4.8,[.16,.60,.70],{t:VIDRO,luz:.12})
  for(const x of [-8,-3,3,8]){m.tubo(v(x,.1,4.2),v(x,2.5,4.2),.03,.03,[.9,.88,.84],{lados:4});m.tubo(v(x,2.05,4.2),v(x,2.65,4.2),1.35,.05,[.93,.90,.83],{lados:8})}
  return m.geometria()
}
export function cerquinha(){const m=new Malha();for(let i=0;i<14;i++)m.caixa(0,0,-1.42+i*.218,.03,.95+.06*(i%2),.09,branco,{t:MADEIRA});for(const y of [.25,.72])m.caixa(.04,y,0,.03,.07,3.04,branco,{t:MADEIRA});m.caixa(.05,0,-1.5,.09,1.15,.09,branco,{t:MADEIRA});return m.geometria()}
export function veleiro(){
  const m=new Malha(),c=[.95,.94,.91],V=[.96,.93,.86];for(const x of [-1.6,1.6]){let a;for(let i=0;i<=8;i++){const s=i/8*2-1,w=.45*(1-s*s*s*s)**.5,z=s*5.2,p=[v(x-w,.95,z),v(x,-.4,z*.92),v(x+w,.95,z)];if(a){m.face(a[1],p[1],p[0],a[0],c);m.face(p[1],a[1],a[2],p[2],c);m.face(a[0],p[0],p[2],a[2],[.85,.80,.70])}a=p}}
  m.caixa(0,.8,.3,3,.18,4.6,c);m.caixa(0,1,.6,2.3,.8,2.2,c,{topo:.85});m.tubo(v(0,1,-.6),v(0,12.5,-.4),.10,.06,aco,{lados:5});const t=v(0,12.2,-.35)
  m.face(v(0,2,-.4),v(.35,2.1,4.4),v(.55,6.8,2.6),t,V);m.face(v(0,1.4,-5),v(-.35,2.2,-.9),v(-.35,6,-.9),v(0,10.8,-.5),V);return m.geometria()
}
