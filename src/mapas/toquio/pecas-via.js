// Tudo que não é prédio: poste de concreto e fios, viaduto que cruza a rua, via expressa, caracol, ponte e túnel branco.
import {Vector3 as V} from 'three'
import {altitude,curve,heading,pave,random,roadPoint} from '../../route.js'
import {ACAB,cada} from '../pecas/monta.js'
import {BORDA,CRUZ,RUA,VIADUTO,marco} from './tracado.js'
import {NEON} from './pecas-material.js'
import {RECORTE,lanterna,livre,quadro} from './pecas-quadra.js'

const {abs,cos,max,min,sin,sign}=Math
const metal=[.24,.25,.26],escuro=[.09,.09,.095],concreto=[.40,.392,.38],poste=[.34,.33,.315]
export const naVia=d=>d>=BORDA.rampa&&d<BORDA.fimDaVia
export const noTunel=d=>d>=BORDA.tunel
const R=(d,l,h=0)=>roadPoint(d,l,h,new V())
// Caixa com eixo na estrada: de d0 a d1, de l0 a l1, de h0 a h1 (altura da pista).
function bloco(m,d0,d1,l0,l1,h0,h1,cor,t=ACAB.CONCRETO,luz=0){
  const A=R(d0,l0,h0),B=R(d0,l1,h0),C=R(d0,l1,h1),D=R(d0,l0,h1),E=R(d1,l0,h0),F=R(d1,l1,h0),G=R(d1,l1,h1),H=R(d1,l0,h1)
  m.face(A,B,C,D,cor,t,luz).face(F,E,H,G,cor,t,luz).face(B,F,G,C,cor,t,luz).face(E,A,D,H,cor,t,luz).face(D,C,G,H,cor,t,luz).face(E,F,B,A,cor,t,luz)
}
// Placa redonda: leque de triângulos com o recorte quadrado da imagem.
function disco(m,d,l,h,r,[u0,v0,u1,v1]){
  const c=m.ponto(R(d,l,h),[1,1,1],NEON.PAINEL,.08,(u0+u1)/2,(v0+v1)/2)
  for(let k=0;k<=14;k++){const a=k/14*6.2832,x=cos(a),y=sin(a);m.ponto(R(d,l+x*r,h+y*r),[1,1,1],NEON.PAINEL,.08,(u0+u1)/2+x*(u1-u0)*.47,(v0+v1)/2+y*(v1-v0)*.47);if(k)m.idx.push(c,c+k,c+k+1)}
}
// Degradê de baixo pra cima nas últimas n caixas desenhadas.
function degrade(m,h0,h1,baixo,cima,n){
  for(let i=m.pos.length/3-24*n;i<m.pos.length/3;i++){const t=min(1,max(0,(m.pos[i*3+1]-h0)/(h1-h0)));for(let k=0;k<3;k++)m.cor[i*3+k]=baixo[k]+(cima[k]-baixo[k])*t}
}
// Fio com barriga entre dois pontos. Três lados bastam.
function fio(m,a,b,barriga=.5,r=.017,n=6,cor=[.035,.035,.04]){
  let p=a
  for(let k=1;k<=n;k++){
    const t=k/n,q=a.clone().lerp(b,t);q.y-=barriga*4*t*(1-t)
    m.tubo(p,q,r,r,cor,{lados:3,tampa:false});p=q
  }
}
export const VAO=40 // metros entre postes da rua
const altos=[9.0,8.7,8.4,7.3,6.9]
const recuoPoste=.82
const semPoste=k=>{const d=k*VAO;return abs(d-CRUZ)<20||abs(d-VIADUTO)<4||d>marco.rampa-20||d<-90}
// Poste de concreto com transformador, cruzetas e o emaranhado de fios.
function postes(m,d0,d1){
  cada(d0,d1,VAO,(d,k)=>{
    for(const lado of [-1,1]){
      const l=lado*(pave(d)+recuoPoste),tem=!semPoste(k)
      const s=random(k*31+(lado>0?7:0))
      if(tem){
        m.tubo(R(d,l,-.2),R(d,l,9.6),.17,.115,poste,{lados:8,t:ACAB.CONCRETO})
        for(let h=1.3;h<1.9;h+=.6)m.tubo(R(d,l,h),R(d,l,h+.28),.172,.172,[.70,.55,.08],{lados:8,tampa:false})
        for(const h of [9.05,8.45])bloco(m,d-.05,d+.05,l-.85,l+.85,h-.06,h+.04,metal,ACAB.METAL)
        for(const h of [9.05,8.45])for(const x of [-.75,-.3,.3,.75])m.tubo(R(d,l+x,h),R(d,l+x,h+.16),.035,.045,[.62,.62,.60],{lados:5})
        if(s()<.62)for(const x of [-.36,.36]){ // transformadores
          const p=x+.02
          m.tubo(R(d+.34,l+p,6.95),R(d+.34,l+p,7.85),.27,.27,[.42,.43,.43],{lados:8,t:ACAB.METAL})
          bloco(m,d,d+.6,l-.6,l+.6,6.86,6.95,metal,ACAB.METAL)
        }
        bloco(m,d+.12,d+.34,l-.16,l+.16,2.3,2.9,[.33,.33,.32],ACAB.METAL)
        if(s()<.7){ // placa redonda virada pra quem vem
          const e=l-lado*.36,q=s()<.5?RECORTE.siga:RECORTE.proibido,h=2.75
          disco(m,d-.2,e,h+.3,.30,q)
        }
      }
      if(!tem||semPoste(k+1))continue
      const f=d+VAO,g=lado*(pave(f)+recuoPoste)
      altos.forEach((h,j)=>{const x=[-.75,.3,.75,-.12,.10][j];fio(m,R(d,l+x,h+.1),R(f,g+x,h+.1),.35+.12*j+s()*.2,j>2?.028:.014,5)})
      // Ramais pra fachada e um que atravessa a rua.
      for(let j=0;j<2;j++){const a=d+4+s()*30,t=(a-d)/VAO;fio(m,R(d,l,7.2+j*.5),R(a,lado*(pave(a)+3),6.2+s()*2),.3,.012,4)}
      if(lado<0&&s()<.75){const a=d+(s()<.5?0:VAO);fio(m,R(d,l,8.2),R(a,-l,7.6+s()),.55,.013,7)}
    }
  })
}
// Fileira de lanternas de papel de um lado ao outro.
function varais(m,d0,d1){
  cada(d0,d1,16,d=>{
    if(d<470||d>860)return
    const W=pave(d)+2.7,a=R(d,-W,7.2),b=R(d,W,7.2)
    fio(m,a,b,.75,.012,8)
    for(let k=1;k<9;k++){const t=k/9,p=a.clone().lerp(b,t);p.y-=.75*4*t*(1-t)+.40;lanterna(m,p,.21,k%3===1?[1,.78,.42]:[1,.18,.07])}
  })
}
export function luzesDosVarais(i){
  const r=[]
  cada(i*80,i*80+80,16,d=>{if(d<470||d>860)return;for(const l of [-3,3]){const p=R(d,l,6.2);r.push({x:p.x,y:p.y,z:p.z,raio:7.5,cor:[1,.30,.12],forca:.42})}})
  return r
}
// Guarda-corpo de cano branco entre a calçada e a rua, em pedaços.
function guardas(m,d0,d1){
  cada(d0,d1,10,(d,k)=>{
    if(d>marco.rampa-6||d<-60)return
    const s=random(k*17)
    for(const lado of [-1,1]){
      if(s()<.45||abs(d+4-CRUZ)<8+10)continue
      const l=x=>lado*(pave(x)+.56)
      for(const h of [.42,.78])for(let a=d;a<d+7.5;a+=3.75)m.tubo(R(a,l(a),h),R(a+3.75,l(a+3.75),h),.03,.03,[.72,.73,.74],{lados:5,t:ACAB.METAL,tampa:false})
      for(const a of [d,d+3.75,d+7.5])m.tubo(R(a,l(a),0),R(a,l(a),.82),.036,.036,[.72,.73,.74],{lados:5,t:ACAB.METAL})
    }
  })
}
// O viaduto antigo que atravessa a rua lá na frente, como no cartão.
function viaduto(m){
  const d=VIADUTO,L=70,baixo=6.6,q=(l,a,h)=>R(d,0,0).add(new V(cos(heading(d))*l+sin(heading(d))*a,h,sin(heading(d))*l-cos(heading(d))*a))
  const cx=(l0,l1,a0,a1,h0,h1,cor,t=ACAB.CONCRETO,luz=0)=>{
    const P=[q(l0,a0,h0),q(l1,a0,h0),q(l1,a0,h1),q(l0,a0,h1),q(l0,a1,h0),q(l1,a1,h0),q(l1,a1,h1),q(l0,a1,h1)]
    m.face(P[0],P[1],P[2],P[3],cor,t,luz).face(P[5],P[4],P[7],P[6],cor,t,luz).face(P[3],P[2],P[6],P[7],cor,t,luz).face(P[4],P[5],P[1],P[0],cor,t,luz).face(P[1],P[5],P[6],P[2],cor,t,luz).face(P[4],P[0],P[3],P[7],cor,t,luz)
  }
  for(let l=-L;l<L;l+=20){
    cx(l,l+20,-4.6,4.6,baixo+.9,baixo+1.5,concreto);cx(l,l+20,-3.2,-1.2,baixo,baixo+.9,concreto);cx(l,l+20,1.2,3.2,baixo,baixo+.9,concreto)
    for(const a of [-4.6,4.35])cx(l,l+20,a,a+.25,baixo+1.5,baixo+2.45,concreto)
  }
  for(const l of [-8.4,8.4,-27,27,-46,46]){cx(l-.8,l+.8,-1.6,1.6,-.7,baixo-1,concreto);cx(l-1.6,l+1.6,-3.6,3.6,baixo-1,baixo,concreto)}
  // Faixa zebrada de altura e lâmpadas embaixo.
  for(let l=-6;l<6;l+=2)quadro(m,q(l,-4.63,baixo+1),q(l+2,-4.63,baixo+1),q(l+2,-4.63,baixo+1.42),q(l,-4.63,baixo+1.42),RECORTE.zebra,NEON.PAINEL,.12)
  for(const l of [-3.5,3.5])cx(l-.6,l+.6,-.1,.1,baixo+.72,baixo+.84,[1,.93,.80],ACAB.LUZ,1.8)
  for(const l of [-30,-14,14,30]){cx(l-.05,l+.05,-4.5,-4.4,baixo+2.4,baixo+6.4,metal,ACAB.METAL);cx(l-.35,l+.35,-4.6,-3.4,baixo+6.35,baixo+6.5,[1,.62,.26],ACAB.LUZ,1.8)}
}
// ---------------------------------------------------------------- via elevada
const muretaVia=[[.34,-.05],[.40,.12,concreto,ACAB.CONCRETO],[.54,.34,concreto,ACAB.CONCRETO],[.60,.92,concreto,ACAB.CONCRETO],[.82,.92,concreto,ACAB.CONCRETO],[.86,-.6,concreto,ACAB.CONCRETO],[.86,-1.3,concreto,NEON.BAIXO]]
export const bordaVia=()=>[muretaVia]
function tabuleiro(m,d0,d1){
  for(let d=d0;d<d1;d+=8){
    const e=min(d+8,d1)
    if(!naVia(d)&&!(d>=BORDA.ponte&&d<BORDA.tunel))continue
    const y=altitude(d)-RUA
    if((d<marco.ponte||d>marco.tunel-60)&&y<4.4){ // rampa: parede de arrimo até o chão
      for(const lado of [-1,1]){const a=lado*(pave(d)+.86),b=lado*(pave(e)+.86);const A=R(d,a,-1.2),B=R(e,b,-1.2),C=B.clone(),D=A.clone();C.y=D.y=RUA-.8;m.face(A,B,C,D,concreto,NEON.BAIXO)}
      continue
    }
    const W=pave(d)+.86,X=pave(e)+.86
    m.face(R(d,-W,-1.3),R(e,-X,-1.3),R(e,X,-1.3),R(d,W,-1.3),[.27,.265,.26],NEON.BAIXO)
  }
}
function pilares(m,d0,d1){
  cada(d0,d1,38,d=>{
    if(!(d>marco.rampa+70&&d<marco.caracol-20))return
    const y=altitude(d),base=RUA-.8-y,c=[.30,.295,.285]
    bloco(m,d-1,d+1,-1.2,1.2,base,-2.6,c,NEON.BAIXO);bloco(m,d-1.1,d+1.1,-pave(d),pave(d),-2.6,-1.3,c,NEON.BAIXO)
  })
}
// Olhos de gato em cima da mureta: âmbar de um lado, branco do outro. Dão a velocidade e desenham a curva.
function olhos(m,d0,d1){
  cada(d0,d1,6,d=>{
    if(d<BORDA.rampa+20||d>marco.caracol-8)return
    for(const lado of [-1,1]){const l=lado*(pave(d)+.71);bloco(m,d-.05,d+.05,l-.09,l+.09,.92,1.05,lado<0?[1,.95,.85]:[1,.55,.12],ACAB.LUZ,1.7)}
  })
}
// Setas amarelas e pretas do lado de fora das curvas fechadas.
function setas(m,d0,d1){
  cada(d0,d1,11,d=>{
    const k=curve(d+4)
    if(abs(k)<1/150||d<marco.rampa+60||d>marco.ponte||d>marco.cais-10&&d<marco.cais+60)return
    const lado=-sign(k),l=lado*(pave(d)+.72),t=.46,r=k>0?RECORTE.curva:[RECORTE.curva[2],RECORTE.curva[1],RECORTE.curva[0],RECORTE.curva[3]]
    m.tubo(R(d,l,.85),R(d,l,1.15),.04,.04,metal,{lados:5,t:ACAB.METAL})
    quadro(m,R(d,l-t,1.12),R(d,l+t,1.12),R(d,l+t,2.04),R(d,l-t,2.04),r,NEON.PAINEL,.62)
    m.face(R(d+.03,l+t,1.12),R(d+.03,l-t,1.12),R(d+.03,l-t,2.04),R(d+.03,l+t,2.04),escuro,ACAB.METAL)
  })
}
function portico(m,d,placa){
  const W=pave(d)+.72
  for(const l of [-W,W])bloco(m,d-.16,d+.16,l-.16,l+.16,.8,7.0,metal,ACAB.METAL)
  for(const h of [6.0,6.9])bloco(m,d-.12,d+.12,-W,W,h-.1,h+.1,metal,ACAB.METAL)
  for(let l=-W+1;l<W;l+=1.8)m.tubo(R(d,l,6),R(d,l+.9,6.9),.05,.05,metal,{lados:4,t:ACAB.METAL,tampa:false})
  const a=-W+.7,b=a+6.2,h=5.3
  quadro(m,R(d-.2,a,h),R(d-.2,b,h),R(d-.2,b,h+3.1),R(d-.2,a,h+3.1),placa,NEON.PAINEL,.95)
  for(let x=a+.6;x<b;x+=1.6)bloco(m,d-.95,d-.75,x-.3,x+.3,h-.32,h-.22,[1,.95,.85],ACAB.LUZ,1.8)
  bloco(m,d-.18,d-.05,a,b,h,h+3.1,escuro,ACAB.METAL)
}
// ---------------------------------------------------------------- caracol
const VOLTA=200 // uma volta inteira, arredondada pro passo de 4 m das peças
function caracol(m,d0,d1){
  const a=marco.caracol,b=marco.cais
  for(let d=max(d0,Math.floor((a-20)/4)*4);d<min(d1,b+4);d+=4){
    const e=d+4,W=pave(d),X=pave(e)
    // Curva pra esquerda: o miolo é l negativo. Fio de luz contínuo guia a derrapagem.
    const dentro=[.10,.85,1],fora=[1,.16,.62]
    for(const [lado,c] of [[-1,dentro],[1,fora]]){
      const A=R(d,lado*(W+.49),.64),B=R(e,lado*(X+.49),.64),C=R(e,lado*(X+.52),.76),D=R(d,lado*(W+.52),.76)
      m.face(A,B,C,D,c,ACAB.LUZ,1.5)
    }
    // A volta de cima fica atrás do carro na estrada, e o jogo não desenha o que ficou atrás: a laje dela entra aqui.
    // Os pontos são os dela mesma, uma volta atrás, pra não sobrar parede fora do lugar.
    if(d>=a+VOLTA&&d<b+4){
      const f=(c,l,h)=>R(c-VOLTA,l,h),D=d-VOLTA,cor=[.33,.325,.315],Z=pave(D)+.88,Y=pave(D+4)+.88
      m.face(f(d,-Z,-1.32),f(e,-Y,-1.32),f(e,Y,-1.32),f(d,Z,-1.32),cor,NEON.BAIXO)
      for(const s of [-1,1]){m.face(f(d,s*Z,-1.32),f(e,s*Y,-1.32),f(e,s*Y,.9),f(d,s*Z,.9),cor,NEON.BAIXO);m.face(f(d,s*(Z+.01),.66),f(e,s*(Y+.01),.66),f(e,s*(Y+.01),.76),f(d,s*(Z+.01),.76),s<0?dentro:fora,ACAB.LUZ,1.2)}
      if((d-a)%8<4){for(const l of [-2.6,2.6])bloco(m,D+.4,D+3.2,l-.08,l+.08,-1.46,-1.34,[.86,.95,1],ACAB.LUZ,2);bloco(m,D-.3,D+.3,-Z,Z,-1.75,-1.32,cor,NEON.BAIXO)}
    }
  }
  cada(d0,d1,VOLTA/10,d=>{ // colunas de fora e de dentro, do chão até a laje mais alta
    if(d<a+6||d>b-6)return
    const y=RUA-.8-altitude(d)
    for(const l of [-(pave(d)+1.35),pave(d)+1.35])bloco(m,d-.4,d+.4,l-.4,l+.4,y,-.5,[.36,.352,.34],NEON.BAIXO)
    bloco(m,d-.35,d+.35,-pave(d)-1.7,pave(d)+1.7,-1.9,-1.3,[.30,.295,.285],NEON.BAIXO)
  })
}
// Centro do círculo e o anel de prédios em volta, longe de toda pista.
let anel=null
export const limpaAnel=()=>{anel=null}
export function centroDoCaracol(){const d=marco.caracol+176,p=R(d,-32);return p}
export function aneisDePredio(){
  if(anel)return anel
  anel=[];const c=centroDoCaracol(),s=random(404)
  for(let k=0;k<9;k++){
    const a=k/9*6.283+.2+s()*.2,r=66+s()*10,x=c.x+cos(a)*r,z=c.z+sin(a)*r,larg=17+s()*8,o={x,z,a,giro:Math.PI/2-a+Math.PI,larg,alt:13+s()*16,f:Math.floor(s()*4),v:Math.floor(s()*4),painel:Math.floor(s()*4),pe:Math.floor(s()*8)}
    if(livre(x,z,1e6,24)&&x<350)anel.push(o)
  }
  return anel
}
const deitados=['roxo','anel','laranja','ciano']
function luzesDoAnel(m){
  const c=centroDoCaracol()
  for(const o of aneisDePredio()){
    // Painel no telhado e letreiro em pé na fachada, os dois virados pro caracol.
    const n=new V(-cos(o.a),0,-sin(o.a)),e=new V(-n.z,0,n.x),f=new V(o.x,0,o.z).addScaledVector(n,7.3),q=(x,y,z=0)=>f.clone().addScaledVector(e,x).addScaledVector(n,z).setY(RUA-1+y)
    const l=o.larg*.42,y=o.alt+1.2
    quadro(m,q(-l,y),q(l,y),q(l,y+l*.55),q(-l,y+l*.55),RECORTE[deitados[o.painel]],NEON.TELAO,1.1)
    m.face(q(l+.2,y-.2,-.2),q(-l-.2,y-.2,-.2),q(-l-.2,y+l*.55+.2,-.2),q(l+.2,y+l*.55+.2,-.2),escuro,ACAB.METAL)
    for(const x of [-l*.7,l*.7])m.face(q(x-.15,o.alt-.2,-.1),q(x+.15,o.alt-.2,-.1),q(x+.15,y,-.1),q(x-.15,y,-.1),metal,ACAB.METAL)
    const w=1.1,x=-o.larg*.36,h=min(o.alt-3,9)
    quadro(m,q(x-w,o.alt-h-1,.15),q(x+w,o.alt-h-1,.15),q(x+w,o.alt-1,.15),q(x-w,o.alt-1,.15),[(o.pe+.012)/8,.004,(o.pe+.988)/8,.996],NEON.LETREIRO,1.2)
  }
  // Mastro no miolo: quatro faces de painel que iluminam a descida inteira.
  const w=1.7
  for(let k=0;k<4;k++){
    const g=k*Math.PI/2+.4,n=new V(cos(g),0,sin(g)),e=new V(-n.z,0,n.x),q=(x,y,z=w)=>new V(c.x,RUA+y,c.z).addScaledVector(n,z).addScaledVector(e,x)
    for(let j=0;j<3;j++)quadro(m,q(-w,4+j*7),q(w,4+j*7),q(w,10.7+j*7),q(-w,10.7+j*7),RECORTE.pe[(k+j)%3],NEON.PAINEL,1.05)
    m.face(q(-w,-.7),q(w,-.7),q(w,26),q(-w,26),escuro,NEON.BAIXO)
    m.face(q(-w-.12,3.9,w-.01),q(w+.12,3.9,w-.01),q(w+.12,25.1,w-.01),q(-w-.12,25.1,w-.01),escuro,ACAB.METAL)
  }
}
export function luzesDoCaracol(i){
  const r=[]
  cada(i*80,i*80+80,10,d=>{
    if(d<marco.caracol-10||d>marco.cais+6)return
    for(const [l,cor] of [[-pave(d),[.18,.75,1]],[pave(d),[1,.22,.62]]]){const p=R(d,l,2);r.push({x:p.x,y:p.y+1,z:p.z,raio:8,cor,forca:.62})}
  })
  return r
}
// ---------------------------------------------------------------- ponte
export const TORRES=[marco.ponte+175,marco.ponte+535]
const TOPO=40
function cabo(d){ // altura do cabo principal acima da pista
  const [a,b]=TORRES,meio=(a+b)/2,y=altitude(d)
  if(d>=a&&d<=b)return 3+(TOPO-altitude(a)-3)*((d-meio)/(meio-a))**2
  const [t,f]=d<a?[a,marco.ponte+12]:[b,marco.tunel-12],q=(d-f)/(t-f)
  return max(1.2,1.2+(TOPO-1.2-y)*q)
}
function ponte(m,d0,d1){
  const a=marco.ponte+12,b=marco.tunel-12
  for(let d=max(d0,a);d<min(d1,b);d+=8){
    const e=min(d+8,b)
    for(const lado of [-1,1]){
      const l=lado*(pave(d)+1.35),g=lado*(pave(e)+1.35)
      m.tubo(R(d,l,cabo(d)),R(e,g,cabo(e)),.24,.24,[.62,.70,.80],{lados:6,t:ACAB.METAL,luz:.30,tampa:false})
      m.tubo(R(d,l,-.6),R(d,l,cabo(d)),.035,.035,[.58,.66,.76],{lados:4,t:ACAB.METAL,luz:.34,tampa:false})
      const p=R(d,l,cabo(d)+.22);m.caixa(p.x,p.y,p.z,.30,.34,.30,[.80,.93,1],{t:ACAB.LUZ,luz:3.4})
      // Fita de luz na beira do tabuleiro
      m.face(R(d,lado*(pave(d)+.56),.80),R(e,lado*(pave(e)+.56),.80),R(e,lado*(pave(e)+.56),.88),R(d,lado*(pave(d)+.56),.88),[.62,.86,1],ACAB.LUZ,1.3)
    }
  }
  for(const d of TORRES)if(d>=d0&&d<d1){
    const W=pave(d)+1.35,y=altitude(d)
    for(const lado of [-1,1])for(let k=0;k<6;k++){
      // Perna em gomos, iluminada de baixo pra cima.
      const h0=-y-1+(TOPO+1)*k/6,h1=-y-1+(TOPO+1)*(k+1)/6,x=lado*(W+1.1),q=h0+y<7?NEON.BAIXO:ACAB.LUZ
      bloco(m,d-1.3,d+1.3,x-1,x+1,h0,h1,[.5,.5,.6],q,q===NEON.BAIXO?0:.66);degrade(m,RUA,TOPO,[.26,.54,.62],[.52,.30,.58],1)
     
      bloco(m,d-1.36,d-1.3,x-.10,x+.10,max(h0,.5),h1,[.55,.88,1],ACAB.LUZ,1.6)
    }
    for(const h of [TOPO-y-2.2,(TOPO-y)*.62])bloco(m,d-1,d+1,-W-.2,W+.2,h,h+1.8,[.44,.40,.66],ACAB.LUZ,.45)
    bloco(m,d-1.2,d+1.2,-W-2,W+2,-3.4,-1.35,concreto,NEON.BAIXO)
    for(const lado of [-1,1])bloco(m,d-.2,d+.2,lado*(W+1.1)-.2,lado*(W+1.1)+.2,TOPO-y,TOPO-y+.5,[1,.10,.06],ACAB.LUZ,2)
  }
}
// ---------------------------------------------------------------- túnel branco
const branco=[.80,.83,.86]
export function bordaTunel(d){
  const W=pave(d)
  return [[[.34,-.05],[.44,.14,concreto,ACAB.CONCRETO],[.50,.95,concreto,ACAB.CONCRETO],[.92,.95,[.5,.5,.5],ACAB.CONCRETO],[.92,4.7,branco,NEON.AZULEJO],[.2,5.9,[.55,.57,.60],ACAB.CONCRETO],[-1.4,6.62,[.30,.31,.33],ACAB.CONCRETO],[-W-.01,6.72,[.24,.25,.27],ACAB.CONCRETO]]]
}
export function acendeTunel(m){
  // O azulejo do perfil nasce apagado: aqui ele ganha a luz de dentro.
  for(let i=0;i<m.tipo.length;i+=2)if(m.tipo[i]===NEON.AZULEJO&&!m.tipo[i+1])m.tipo[i+1]=.50
}
function tunel(m,d0,d1){
  const a=BORDA.tunel
  cada(d0,d1,8,d=>{
    if(d<a-1)return
    for(const l of [-2.42,2.42]){bloco(m,d+2.6,d+5.4,l-.17,l+.17,6.28,6.40,[.92,.97,1],ACAB.LUZ,2.6)}
    for(const lado of [-1,1]){const x=lado*(pave(d)+.90),y=lado*(pave(d+8)+.90);m.face(R(d,x,1.35),R(d+8,y,1.35),R(d+8,y,1.50),R(d,x,1.50),[.95,.42,.10],ACAB.LUZ,.75)}
  })
  cada(d0,d1,80,d=>{ // porta de emergência verde
    if(d<a)return
    const x=-(pave(d)+.89);m.face(R(d+20,x,.95),R(d+21.4,x,.95),R(d+21.4,x,3.1),R(d+20,x,3.1),[.10,.42,.26],ACAB.LUZ,.4);m.face(R(d+20,x+.02,3.25),R(d+21.4,x+.02,3.25),R(d+21.4,x+.02,3.7),R(d+20,x+.02,3.7),[.20,1,.55],ACAB.LUZ,1.4)
  })
  if(a>=d0&&a<d1){
    // Boca: parede larga de concreto com aro branco aceso.
    const W=pave(a)+.92,alto=16,cor=[.42,.42,.43]
    bloco(m,a,a+2,-46,-W,-3,alto,cor);bloco(m,a,a+2,W,46,-3,alto,cor);bloco(m,a,a+2,-W,W,6.7,alto,cor)
    for(const l of [-W-.35,W+.05])bloco(m,a-.12,a,l,l+.30,-.2,6.9,[.92,.97,1],ACAB.LUZ,2.4)
    bloco(m,a-.12,a,-W-.35,W+.35,6.75,7.05,[.92,.97,1],ACAB.LUZ,2.4)
    for(let l=-44;l<46;l+=5.5)bloco(m,a-.1,a,l,l+.14,-2,alto-1,[.30,.30,.31])
    bloco(m,a-.5,a+2.4,-47,47,alto,alto+.9,concreto)
  }
}
export function luzesDoTunel(i){
  const r=[]
  cada(i*80,i*80+80,8,d=>{if(d<BORDA.tunel-4)return;const p=R(d+4,0,6.2);r.push({x:p.x,y:p.y,z:p.z,raio:10,cor:[.86,.94,1],forca:.95})})
  return r
}
// ---------------------------------------------------------------- cruzamento
export function luzesDoCruzamento(i){
  if(Math.floor(CRUZ/80)!==i)return []
  const r=[],poe=(d,l,h,raio,cor,forca)=>{const p=R(d,l,h);r.push({x:p.x,y:p.y,z:p.z,raio,cor,forca})}
  poe(CRUZ,0,7,26,[.92,.95,1],.62);poe(CRUZ-11,-9,8,17,[.30,.55,1],.8);poe(CRUZ-11,9,8,17,[1,.35,.55],.8);poe(CRUZ+11,-9,8,17,[1,.55,.25],.8);poe(CRUZ+11,9,8,17,[.62,.32,1],.8)
  for(const s of [-1,1])for(const l of [26,42,58])poe(CRUZ,s*l,6,15,l%4?[1,.45,.5]:[.4,.7,1],.6)
  return r
}
// Semáforo deitado, do jeito de lá: três lentes na horizontal e só o verde aceso.
function semaforo(m,d,lado,frente){
  const l0=lado*(pave(d)+.8),l1=lado*(pave(d)-3.2),s=frente
  m.tubo(R(d,l0,-.1),R(d,l0,6.3),.13,.10,poste,{lados:8,t:ACAB.METAL});m.tubo(R(d,l0,6.1),R(d,l1,6.1),.06,.05,metal,{lados:5,t:ACAB.METAL})
  const a=min(l1,l1+lado*1.7),b=max(l1,l1+lado*1.7)
  bloco(m,d-.12,d+.12,a,b,5.45,5.98,[.30,.31,.32],ACAB.METAL)
  const cores=[[.10,1,.72],[.20,.16,.05],[.20,.05,.04]]
  cores.forEach((c,k)=>{const l=(s>0?a+.32+k*.53:b-.32-k*.53),z=d-s*.13;const i=m.ponto(R(z,l,5.71),c,ACAB.LUZ,k?0:2.2);for(let j=0;j<=10;j++){const g=j/10*6.2832;m.ponto(R(z,l+cos(g)*.19,5.71+sin(g)*.19),c,ACAB.LUZ,k?0:2.2);if(j)m.idx.push(i,i+j,i+j+1)}})
}
function cruzamento(m){
  semaforo(m,CRUZ-19,-1,1);semaforo(m,CRUZ+19,1,-1)
  // Rua de lado: painéis em pé e prédio dos dois lados, sumindo na chuva.
  const s=random(77),q=(l,a,h)=>{const p=R(CRUZ,0,0),g=heading(CRUZ);return new V(p.x+cos(g)*l+sin(g)*a,p.y+h,p.z+sin(g)*l-cos(g)*a)}
  for(const lado of [-1,1])for(const a of [-1,1])for(let k=0;k<4;k++){
    const l0=lado*(30.3+k*13),l1=l0+lado*13,y=17+s()*22,z0=a*13.6,z1=a*27,f=NEON.FACHADA+Math.floor(s()*4),st=.05+s()*.9,cor=[.9,.9,.9]
    const w=(p,r,u,v)=>quadro(m,p,r,r.clone().setY(r.y+y),p.clone().setY(p.y+y),[0,0,u,y/13.2],f,st,cor)
    w(q(l0,z0,-.5),q(l1,z0,-.5),1);w(q(l0,z0,-.5),q(l0,z1,-.5),1);w(q(l1,z0,-.5),q(l1,z1,-.5),1)
    m.face(q(l0,z0,y-.5),q(l1,z0,y-.5),q(l1,z1,y-.5),q(l0,z1,y-.5),concreto,ACAB.CONCRETO)
  }
  for(const lado of [-1,1])for(let k=0;k<6;k++)for(const a of [-13.4,13.4]){
    const l=lado*(33+k*8+s()*3),y=4+s()*4,h=4+s()*4,x=a-sign(a)*.3,w=-sign(a)*(1.3+s()*.5),ab=s()<.5
    const rc=ab?RECORTE.pe[Math.floor(s()*4)]:(j=>[(j+.012)/8,.004,(j+.988)/8,.996])(Math.floor(s()*8)),t=ab?NEON.PAINEL:NEON.LETREIRO
    // de quem está no cruzamento olhando pra fora: esquerda e direita trocam com o lado
    const e=lado>0?[max(x,x+w),min(x,x+w)]:[min(x,x+w),max(x,x+w)]
    quadro(m,q(l,e[0],y),q(l,e[1],y),q(l,e[1],y+h),q(l,e[0],y+h),rc,t,1.1)
    const v=s(),vk=Math.floor(s()*4),A=a-sign(a)*.02,l0=l-3.6*lado,l1=l
    const f=(a>0)===(lado>0)?[l1,l0]:[l0,l1]
    if(v<.8)quadro(m,q(f[0],A,0),q(f[1],A,0),q(f[1],A,3.6),q(f[0],A,3.6),[(vk+.012)/4,.006,(vk+.988)/4,.994],NEON.VITRINE,1.1)
  }
}
const torreDoPatio=(d,k)=>[d,(k%2?1:-1)*(pave(d)+4.6)]
const noPatio=d=>d>BORDA.fimDaVia-10&&d<marco.cais+150
export function luzesDoPatio(i){
  const r=[]
  cada(i*80,i*80+80,22,(d,k)=>{if(!noPatio(d))return;const [a,l]=torreDoPatio(d,k),p=R(a,l*.8,12);r.push({x:p.x,y:p.y,z:p.z,raio:27,cor:k%3?[1,.66,.30]:[.86,.94,1],forca:1.5})})
  return r
}
// Pátio entre o caracol e o cais: contêineres empilhados dos dois lados.
function patio(m,d0,d1){
  cada(d0,d1,22,(d,k)=>{ // torre com quatro refletores
    if(!noPatio(d))return
    const [a,l]=torreDoPatio(d,k),cor=k%3?[1,.72,.36]:[.9,.96,1],s=l>0?-1:1
    m.tubo(R(a,l,-.4),R(a,l,12.4),.20,.12,metal,{lados:6,t:ACAB.METAL});bloco(m,a-1.3,a+1.3,l-.08,l+.08,12.2,12.4,metal,ACAB.METAL)
    for(const x of [-1.05,-.35,.35,1.05])bloco(m,a+x-.26,a+x+.26,l+s*.10,l+s*.34,11.9,12.35,cor,ACAB.LUZ,2.3)
  })
  // Dois painéis grandes em cima das pilhas, virados pra quem sai do caracol.
  for(const [d,lado,q] of [[BORDA.fimDaVia+26,1,'ciano'],[BORDA.fimDaVia+58,-1,'laranja'],[BORDA.fimDaVia+80-.5,1,'anel']])if(d>=d0&&d<d1){
    const l0=lado*(pave(d)+5.4),l1=lado*(pave(d)+13.4),a=min(l0,l1),b=max(l0,l1)
    quadro(m,R(d,a,6),R(d,b,6),R(d,b,9),R(d,a,9),RECORTE[q],NEON.TELAO,1.1);bloco(m,d+.02,d+.2,a-.15,b+.15,5.85,9.15,escuro,ACAB.METAL)
    for(const l of [a+1,b-1])bloco(m,d+.05,d+.25,l-.1,l+.1,-.5,6,metal,ACAB.METAL)
  }
  const cores=[[.58,.17,.11],[.13,.30,.52],[.15,.44,.34],[.66,.42,.10],[.52,.54,.57],[.40,.15,.33]]
  cada(d0,d1,7.2,(d,k)=>{
    if(d<BORDA.fimDaVia+4||d>marco.cais+146)return
    const s=random(k*53)
    for(const lado of [-1,1])for(let f=0;f<3;f++){
      const l=lado*(pave(d)+6+f*3.4),n=1+Math.floor(s()*(f?3:2)),c=R(d+3,l+lado*1.2)
      if(!livre(c.x,c.z,d,12))continue
      for(let j=0;j<n;j++){
        const cor=cores[Math.floor(s()*6)],a=d+s()*.3,h=-.4+j*2.62
        bloco(m,a,a+6.1,min(l,l+lado*2.45),max(l,l+lado*2.45),h,h+2.58,cor,ACAB.METAL)
        for(let x=.5;x<6;x+=.8)bloco(m,a+x,a+x+.22,l-lado*.05,l,h+.18,h+2.4,cor.map(v=>v*.62),ACAB.METAL)
      }
    }
  })
}
export function detalhes(m,d0,d1){
  if(CRUZ>=d0&&CRUZ<d1)cruzamento(m)
  if(d0<marco.rampa){postes(m,d0,d1);varais(m,d0,d1);guardas(m,d0,d1)}
  if(VIADUTO>=d0&&VIADUTO<d1)viaduto(m)
  tabuleiro(m,d0,d1);olhos(m,d0,d1);pilares(m,d0,d1);setas(m,d0,d1)
  for(const [d,p] of [[marco.via+46,RECORTE.expresso],[2452,RECORTE.expresso],[marco.caracol-250,RECORTE.saida]])if(d>=d0&&d<d1)portico(m,d,p)
  if(d1>marco.caracol-20&&d0<marco.cais+4)caracol(m,d0,d1)
  if(d0===3520)luzesDoAnel(m)
  if(d1>BORDA.fimDaVia&&d0<marco.ponte)patio(m,d0,d1)
  if(d1>marco.ponte&&d0<marco.tunel)ponte(m,d0,d1)
  if(d1>marco.tunel)tunel(m,d0,d1)
}
