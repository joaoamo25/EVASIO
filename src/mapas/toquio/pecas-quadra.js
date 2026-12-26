// Os prédios colados na rua: cada lote tem fachada, térreo com loja, porta de enrolar ou máquina, painel, letreiro em pé,
// toldo e ar-condicionado. Tudo entra na malha do pedaço de 80 m da pista, então a rua inteira é um desenho por pedaço.
import {Vector3 as V} from 'three'
import {CHUNK,altitude,pave,random,roadPoint} from '../../route.js'
import {ACAB} from '../pecas/monta.js'
import {BORDA,CRUZ,RUA,VIADUTO,marco} from './tracado.js'
import {NEON} from './pecas-material.js'

const {abs,floor,max,min,round}=Math
// Recortes de rua.webp em pontos: x, y, largura, altura.
const px=(x,y,w,h)=>[(x+1.5)/1024,1-(y+h-1.5)/1024,(x+w-1.5)/1024,1-(y+1.5)/1024]
export const RECORTE={
  roxo:px(0,0,512,128),anel:px(512,0,512,128),laranja:px(0,128,512,128),ciano:px(512,128,512,128),quente:px(0,256,512,128),branco:px(512,256,512,128),
  pe:[px(0,384,128,384),px(128,384,128,384),px(256,384,128,384),px(384,384,128,384)],
  enrola:[px(512,384,256,256),px(768,384,256,256)],porta:px(512,640,256,256),janela:[px(768,640,256,128),px(768,768,256,128)],
  toldo:px(512,896,256,64),cartaz:px(768,896,256,64),
  curva:px(0,768,128,128),zebra:px(128,768,128,128),siga:px(256,768,128,128),proibido:px(384,768,128,128),
  expresso:px(0,896,256,128),saida:px(256,896,256,128)
}
const paineis=['roxo','anel','laranja','ciano','quente','branco']
export const corPainel={roxo:[.52,.28,1],anel:[1,.36,.46],laranja:[1,.42,.26],ciano:[.12,.66,1],quente:[1,.70,.38],branco:[.80,.90,1]}
const corPe=[[.62,.30,1],[1,.36,.42],[.95,.55,.75],[.82,.90,1]]
export const corLetreiro=[[1,.24,.52],[1,.42,.12],[.22,.70,.85],[1,.26,.12],[.50,.22,1],[.24,.80,.30],[.10,.85,.75],[1,.62,.18]]
const luzVitrine=[[1,.52,.22],[.95,.95,.90],[.62,.78,1],[.85,.32,.85]]

// Trechos sem prédio: cruzamento, viaduto que passa por cima, e do caracol em diante o mundo é outro.
const vaos=[[CRUZ-14,CRUZ+14],[VIADUTO-6.5,VIADUTO+6.5],[marco.caracol-30,marco.cais+150],[marco.ponte-10,1e9]]
function livres(a,b){
  let r=[[a,b]]
  for(const [x,y] of vaos)r=r.flatMap(([p,q])=>y<=p||x>=q?[[p,q]]:[...(x>p+4?[[p,x]]:[]),...(y<q-4?[[y,q]]:[])])
  return r
}
// Outra parte da estrada passa por aqui? (caracol, rampa por cima do cais)
const pontos=[]
export function livre(x,z,d,folga=9){
  if(!pontos.length)for(let k=-160;k<marco.fim+200;k+=9){const p=roadPoint(k);pontos.push([k,p.x,p.z])}
  for(const [k,a,b] of pontos)if(abs(k-d)>45&&(a-x)**2+(b-z)**2<folga*folga)return false
  return true
}
const naVia=d=>d>marco.rampa+20&&d<BORDA.fimDaVia
function jeito(d){
  if(naVia(d))return {recuo:d<marco.via?6.4:5.2,andar:[5,13],largo:[9,15],loja:false,neon:.9,prof:15}
  if(d>=marco.cais)return {recuo:2.9,andar:[2,5],largo:[10,18],loja:true,neon:.5,prof:16}
  if(abs(d-CRUZ)<75)return {recuo:3.1,andar:[6,11],largo:[8,13],loja:true,neon:1,prof:16}
  return {recuo:2.9,andar:[3,8],largo:[5.8,10.5],loja:true,neon:.92,prof:13}
}
const guarda=new Map()
export const limpaPlanta=()=>{guarda.clear();pontos.length=0}
// Decide tudo do pedaço i de uma vez: a malha e as luzes leem a mesma planta.
export function planta(i){
  if(guarda.has(i))return guarda.get(i)
  const r=random(9100+i*7717),lotes=[],d0=i*CHUNK
  if(d0>-240)for(const lado of [-1,1])for(const [a,b] of livres(d0,d0+CHUNK)){
    let d=a
    while(d<b-.5){
      const J=jeito(d);let w=min(b-d,J.largo[0]+r()*(J.largo[1]-J.largo[0]));if(b-d-w<J.largo[0]*.8)w=b-d
      const m=d+w/2,rec=J.recuo+(naVia(d)?r()*3.4:0)
      const andares=round(J.andar[0]+(J.andar[1]-J.andar[0])*r()**1.35)
      const L={a:d,b:d+w,lado,rec,prof:J.prof,via:naVia(d),alt:4.35+andares*3.3,f:floor(r()*4),sorte:.02+r()*.96,
        tinta:[.80+r()*.24,.80+r()*.22,.80+r()*.2],vaos:[],pe:[],outdoor:null,janela:r()<.38?floor(r()*2):-1,ar:floor(r()*3)}
      d+=w
      const p=roadPoint(m,lado*(pave(m)+rec+J.prof*.5)),q=roadPoint(m,lado*(pave(m)+rec+J.prof))
      if(!livre(p.x,p.z,m,J.prof*.5+9)||!livre(q.x,q.z,m,12)){r();continue}
      // Esquina do cruzamento: prédio alto com telão nas duas faces.
      if(abs(L.a-CRUZ-14)<.2)L.quina='a';else if(abs(L.b-CRUZ+14)<.2)L.quina='b'
      if(L.quina)L.alt=4.35+3.3*(8+floor(r()*4))
      const n=max(1,round(w/3.9))
      for(let k=0;k<n;k++){
        const s=r()
        const t=!J.loja?'enrola':s<.34?'enrola':s<.80?'vitrine':'porta'
        L.vaos.push({t,k:t==='vitrine'?[0,1,2,3,1,0][floor(r()*6)]:floor(r()*2),painel:r()<.86*J.neon?paineis[floor(r()*6)]:null,toldo:t==='enrola'&&r()<.3,maquina:t!=='vitrine'&&r()<.24})
      }
      // Vizinhos de lote com o mesmo painel comprido ficam iguais ao cartão: um painel só pra dois vãos.
      if(n>1&&r()<.5)for(const v of L.vaos)v.painel&&=L.vaos[0].painel
      if(!L.via){
        if(r()<J.neon)L.pe.push({em:r()<.5?.12:.88,k:floor(r()*8),abstrato:r()<.42?floor(r()*4):-1,y:4.9+r()*1.2,alt:min(L.alt-5.6,5.1+r()*2.2),larg:1.25+r()*.35})
        if(r()<J.neon*.55)L.pe.push({em:.5,k:floor(r()*8),abstrato:r()<.6?floor(r()*4):-1,y:5.2+r()*3,alt:min(L.alt-6,3.8+r()*2),larg:1.1})
        L.pe=L.pe.filter(o=>o.alt>2.6)
      }else{
        // Lado da via: quase todo prédio tem letreiro na altura da pista, e mais da metade das janelas está acesa.
        const piso=altitude(m)-RUA
        L.sorte=(floor(r()*12)+.55+.43*r())/13;L.alt=max(L.alt,piso+4+r()*9)
        if(r()<.7)L.faixa={p:paineis[floor(r()*5)],y:piso+.6+r()*3.2,h:1.5+r()*.9}
        if(r()<.55)L.pe.push({em:.5,k:floor(r()*8),abstrato:r()<.4?floor(r()*3):-1,y:piso-1+r()*3,alt:5+r()*3,larg:1.6})
        if(r()<.85)L.pe.push({em:r()<.5?.1:.9,k:floor(r()*8),abstrato:r()<.35?floor(r()*3):-1,y:piso+1+r()*5,alt:7+r()*4,larg:2+r()*.5})
        L.pe=L.pe.filter(o=>o.y+o.alt<L.alt+1)
        if(L.alt>piso+3&&L.alt<piso+22&&r()<.92)L.outdoor=paineis[floor(r()*4)]
      }
      lotes.push(L)
    }
  }
  guarda.set(i,lotes)
  if(guarda.size>60)guarda.delete(guarda.keys().next().value)
  return lotes
}
const chaoEm=(L,d,l)=>L.via?RUA+.05:roadPoint(d,l).y+.17
// Luz que cada letreiro e vitrine joga na rua, pra criaLuzes.
export function luzesDaQuadra(i){
  const r=[],p=new V()
  for(const L of planta(i)){
    if(L.via){
      for(const o of L.pe){
        const d=L.a+(L.b-L.a)*o.em;roadPoint(d,L.lado*(pave(d)+L.rec-2.4),0,p)
        r.push({x:p.x,y:RUA+o.y+o.alt*.4,z:p.z,raio:17,cor:o.abstrato>=0?corPe[o.abstrato]:corLetreiro[o.k],forca:1.15})
      }
      if(L.faixa){const d=(L.a+L.b)/2;roadPoint(d,L.lado*(pave(d)+L.rec-2.2),0,p);r.push({x:p.x,y:RUA+L.faixa.y+1,z:p.z,raio:14,cor:corPainel[L.faixa.p],forca:.95})}
      continue
    }
    const n=L.vaos.length,w=(L.b-L.a)/n
    L.vaos.forEach((v,k)=>{
      const d=L.a+w*(k+.5),y=chaoEm(L,d,L.lado*pave(d))
      if(v.painel){roadPoint(d,L.lado*(pave(d)+L.rec-1.3),0,p);r.push({x:p.x,y:y+3.7,z:p.z,raio:8.5,cor:corPainel[v.painel],forca:.62})}
      if(v.t==='vitrine'||v.t==='porta'){roadPoint(d,L.lado*(pave(d)+L.rec-1),0,p);r.push({x:p.x,y:y+2.6,z:p.z,raio:6.5,cor:v.t==='porta'?[1,.78,.46]:luzVitrine[v.k],forca:v.t==='porta'?.35:.68})}
    })
    for(const o of L.pe){
      const d=L.a+(L.b-L.a)*o.em;roadPoint(d,L.lado*(pave(d)+L.rec-1.8),0,p)
      r.push({x:p.x,y:p.y+o.y+o.alt*.6,z:p.z,raio:11,cor:o.abstrato>=0?corPe[o.abstrato]:corLetreiro[o.k],forca:.62})
    }
  }
  return r
}

// Quadro com recorte de imagem. a, b, c, d: pé esquerdo, pé direito, topo direito, topo esquerdo.
export function quadro(m,a,b,c,d,[u0,v0,u1,v1],t,luz=0,cor=[1,1,1]){
  const i=m.ponto(a,cor,t,luz,u0,v0);m.ponto(b,cor,t,luz,u1,v0);m.ponto(c,cor,t,luz,u1,v1);m.ponto(d,cor,t,luz,u0,v1)
  m.idx.push(i,i+1,i+2,i,i+2,i+3)
}
const metal=[.20,.21,.22],escuro=[.10,.10,.105],concreto=[.33,.325,.32]
export function desenhaQuadra(m,i,perto=true){
  for(const L of planta(i)){
    const {lado,rec,prof,alt}=L,w=L.b-L.a
    // x: 0 a w da esquerda pra direita de quem olha a fachada. f: metros pra fora (rua) da fachada.
    const P=(x,y,f=0)=>{
      const d=lado>0?L.b-x:L.a+x,l=lado*(pave(d)+rec-f),p=new V()
      roadPoint(d,l,0,p);p.y=(L.via?RUA+.05:p.y+.17)+y
      return p
    }
    const T=NEON.FACHADA+L.f,terreo=L.via?0:4.35,topo=alt
    const face=(a,b,c,d,larg,y0,y1)=>{const n=max(1,round(larg/13.2*2))*.5;quadro(m,a,b,c,d,[L.sorte*4|0,(y0-4.35)/13.2,(L.sorte*4|0)+n,(y1-4.35)/13.2],T,L.sorte,L.tinta)}
    // Corpo
    face(P(0,terreo),P(w,terreo),P(w,topo),P(0,topo),w,terreo,topo)
    face(P(0,-.8,-prof),P(0,-.8,0),P(0,topo,0),P(0,topo,-prof),prof,-.8,topo)
    face(P(w,-.8,0),P(w,-.8,-prof),P(w,topo,-prof),P(w,topo,0),prof,-.8,topo)
    m.face(P(0,topo),P(w,topo),P(w,topo,-prof),P(0,topo,-prof),concreto,ACAB.CONCRETO)
    // Platibanda e caixas no telhado: quebram a linha reta contra o céu.
    caixaDe(m,P,0,w,topo,topo+.55,.12,-.25,concreto)
    const s=random(floor(L.sorte*1e6)),q=.2+s()*.5
    caixaDe(m,P,w*q,w*q+min(w*.3,3.4),topo,topo+2.2+s()*1.4,-2-s()*4,-6-s()*3,concreto)
    if(s()<.4)caixaDe(m,P,w*.1,w*.1+.12,topo,topo+4.5,-1.2,-1.32,metal,ACAB.METAL)
    if(L.faixa){
      const {p,y,h}=L.faixa
      caixaDe(m,P,.5,w-.5,y,y+h,.32,0,escuro,ACAB.METAL)
      quadro(m,P(.58,y+.08,.34),P(w-.58,y+.08,.34),P(w-.58,y+h-.08,.34),P(.58,y+h-.08,.34),RECORTE[p],NEON.PAINEL,1.1)
    }
    if(L.outdoor){
      const h=min(3.4,w*.3);
      caixaDe(m,P,.6,w-.6,topo+1.3,topo+1.4+h,.35,.0,escuro)
      quadro(m,P(.7,topo+1.4,.38),P(w-.7,topo+1.4,.38),P(w-.7,topo+1.3+h,.38),P(.7,topo+1.3+h,.38),RECORTE[L.outdoor],NEON.TELAO,1.15)
      for(const x of [1,w-1])caixaDe(m,P,x-.08,x+.08,topo,topo+1.4,.2,.05,metal,ACAB.METAL)
    }
    if(!L.via)terreoDe(m,P,L,w,perto)
    if(L.quina)telao(m,P,L,w)
    for(const o of L.pe){
      const x=(lado>0?1-o.em:o.em)*w,f0=.18,f1=f0+o.larg,y0=o.y,y1=o.y+o.alt,e=.13
      const rec=o.abstrato>=0?RECORTE.pe[o.abstrato]:[(o.k+.012)/8,.004,(o.k+.988)/8,.996]
      const tp=o.abstrato>=0?NEON.PAINEL:NEON.LETREIRO,luz=o.abstrato===3?.92:1.2
      // Caixa atravessada: uma face pra quem vem, outra pra quem vai. Texto nunca sai espelhado.
      const A=P(x+e,y0,f0),B=P(x+e,y0,f1),C=P(x+e,y1,f1),D=P(x+e,y1,f0),A2=P(x-e,y0,f0),B2=P(x-e,y0,f1),C2=P(x-e,y1,f1),D2=P(x-e,y1,f0)
      quadro(m,B,A,D,C,rec,tp,luz);quadro(m,A2,B2,C2,D2,rec,tp,luz)
      m.face(B,B2,C2,C,escuro,ACAB.METAL);m.face(D,C,C2,D2,escuro,ACAB.METAL);m.face(A2,B2,B,A,escuro,ACAB.METAL)
      for(const y of [y0+.35,y1-.35])caixaDe(m,P,x-.04,x+.04,y-.04,y+.04,f0,0,metal,ACAB.METAL)
    }
  }
}
// Telão grande: um na frente, outro virado pro cruzamento, e lojas na parede de lado.
function telao(m,P,L,w){
  const s=random(floor(L.a*7+L.lado*31)),k=(L.quina==='a'?0:2)+(L.lado>0?1:0),q=(k+1)%4,e=.35
  const lado0=(L.quina==='a')===(L.lado<0) // a parede do cruzamento é a da esquerda de quem olha a fachada?
  caixaDe(m,P,.5,w-.5,9.2,16.4,e,0,escuro,ACAB.METAL)
  quadro(m,P(.7,9.4,e+.02),P(w-.7,9.4,e+.02),P(w-.7,16.2,e+.02),P(.7,16.2,e+.02),RECORTE[paineis[k]],NEON.TELAO,1.05)
  const X=lado0?-e:w+e,x0=lado0?0:w,a=L.prof-1.2,b=1.2
  // esquerda e direita de quem olha essa parede de fora
  const [f0,f1]=lado0?[-a,-b]:[-b,-a]
  const Q=(f,y,x=X)=>P(x,y,f)
  for(const [y0,y1,r,t] of [[6.2,14.6,RECORTE[paineis[q]],NEON.TELAO],[16,17.6,RECORTE[paineis[(q+2)%6]],NEON.PAINEL]]){
    m.face(Q(f0-.15,y0-.15),Q(f1+.15,y0-.15),Q(f1+.15,y1+.15),Q(f0-.15,y1+.15),escuro,ACAB.METAL)
    m.face(Q(f0-.15,y1+.15),Q(f1+.15,y1+.15),Q(f1+.15,y1+.15,x0),Q(f0-.15,y1+.15,x0),escuro,ACAB.METAL).face(Q(f1+.15,y0-.15,x0),Q(f1+.15,y0-.15),Q(f1+.15,y1+.15),Q(f1+.15,y1+.15,x0),escuro,ACAB.METAL).face(Q(f0-.15,y0-.15),Q(f0-.15,y0-.15,x0),Q(f0-.15,y1+.15,x0),Q(f0-.15,y1+.15),escuro,ACAB.METAL)
    const z=X+(lado0?-.03:.03);quadro(m,Q(f0,y0,z),Q(f1,y0,z),Q(f1,y1,z),Q(f0,y1,z),r,t,1.05)
  }
  for(let j=0;j<3;j++){
    const n=(f1-f0)/3,u=f0+j*n+(n>0?.25:-.25),v=f0+(j+1)*n-(n>0?.25:-.25),c=floor(s()*4),z=x0+(lado0?-.05:.05)
    quadro(m,Q(u,.02,z),Q(v,.02,z),Q(v,4.2,z),Q(u,4.2,z),[(c+.012)/4,.006,(c+.988)/4,.994],NEON.VITRINE,1.2)
  }
}
// Caixa no referencial da fachada. f0 = frente, f1 = fundo.
function caixaDe(m,P,x0,x1,y0,y1,f0,f1,cor,t=ACAB.CONCRETO,luz=0){
  const A=P(x0,y0,f0),B=P(x1,y0,f0),C=P(x1,y1,f0),D=P(x0,y1,f0),E=P(x0,y0,f1),F=P(x1,y0,f1),G=P(x1,y1,f1),H=P(x0,y1,f1)
  m.face(A,B,C,D,cor,t,luz).face(B,F,G,C,cor,t,luz).face(E,A,D,H,cor,t,luz).face(D,C,G,H,cor,t,luz).face(E,F,B,A,cor,t,luz)
}
function terreoDe(m,P,L,w,perto){
  const n=L.vaos.length,b=w/n,parede=L.tinta.map(c=>c*(L.f===0?.42:L.f===2?.40:.24)),tp=L.f===0?ACAB.TIJOLO:ACAB.CONCRETO
  L.vaos.forEach((v,k)=>{
    const x0=k*b,x1=x0+b,g=.28,o0=x0+g,o1=x1-g,vit=v.t==='vitrine'
    const h=vit?4.15:v.t==='porta'?3.05:2.95,fundo=vit?-.12:-.42
    // Pilares e verga
    m.face(P(x0,-.7),P(o0,-.7),P(o0,4.35),P(x0,4.35),parede,tp).face(P(o1,-.7),P(x1,-.7),P(x1,4.35),P(o1,4.35),parede,tp)
    m.face(P(o0,h),P(o1,h),P(o1,4.35),P(o0,4.35),parede,tp)
    m.face(P(o0,-.7,0),P(o0,-.7,fundo),P(o0,h,fundo),P(o0,h,0),parede,tp).face(P(o1,-.7,fundo),P(o1,-.7,0),P(o1,h,0),P(o1,h,fundo),parede,tp)
    m.face(P(o0,h,0),P(o0,h,fundo),P(o1,h,fundo),P(o1,h,0),escuro,tp)
    const q=[P(o0,-.03,fundo),P(o1,-.03,fundo),P(o1,h,fundo),P(o0,h,fundo)]
    if(vit)quadro(m,...q,[(v.k+.012)/4,.006,(v.k+.988)/4,.994],NEON.VITRINE,1.25)
    else if(v.t==='porta')quadro(m,...q,RECORTE.porta,NEON.CLARO,.95)
    else quadro(m,...q,RECORTE.enrola[v.k],NEON.CLARO,0)
    // Painel deitado em cima da porta
    if(v.painel&&!(vit&&v.k<2)){
      const y0=vit?4.4:3.12,y1=y0+(vit?.95:1.12),f=.30
      const junta=L.vaos[k+1]?.painel===v.painel&&!(L.vaos[k+1].t==='vitrine')&&!vit
      const e1=junta?x1:x1-.12
      caixaDe(m,P,x0+.12,e1,y0,y1,f,0,escuro,ACAB.METAL)
      quadro(m,P(x0+.17,y0+.05,f+.01),P(e1-.05,y0+.05,f+.01),P(e1-.05,y1-.05,f+.01),P(x0+.17,y1-.05,f+.01),RECORTE[v.painel],NEON.PAINEL,1.12)
    }
    if(v.toldo){
      const y=2.98,f=1.05
      quadro(m,P(x0+.1,y-.42,f),P(x1-.1,y-.42,f),P(x1-.1,y,.05),P(x0+.1,y,.05),RECORTE.toldo,NEON.CLARO,0)
      quadro(m,P(x0+.1,y-.62,f),P(x1-.1,y-.62,f),P(x1-.1,y-.42,f),P(x0+.1,y-.42,f),RECORTE.toldo,NEON.CLARO,0)
    }
    if(v.maquina){
      // Máquina de bebida acesa encostada na parede.
      const x=x0+.75
      caixaDe(m,P,x-.5,x+.5,0,1.86,.72,.02,[.36,.37,.39],ACAB.METAL)
      quadro(m,P(x-.48,.03,.73),P(x+.48,.03,.73),P(x+.48,1.84,.73),P(x-.48,1.84,.73),[(2+.082)/4,.088,(2+.360)/4,.652],NEON.VITRINE,1.45)
    }
    if(v.t==='porta')for(const x of [o0+.25]){ // lanterna de papel ao lado da porta
      lanterna(m,P(x,2.72,.42),.24);caixaDe(m,P,x-.02,x+.02,3.05,3.10,.44,0,escuro,ACAB.METAL)
    }
  })
  if(L.janela>=0){
    const y0=4.9,y1=7.1
    quadro(m,P(w*.12,y0,.05),P(w*.88,y0,.05),P(w*.88,y1,.05),P(w*.12,y1,.05),RECORTE.janela[L.janela],NEON.CLARO,.95)
    caixaDe(m,P,w*.10,w*.90,y0-.12,y0,.14,0,concreto)
  }
  // Condensadora, cano e caixa de luz: miudeza que tira a cara de bloco.
  if(perto)for(let k=0;k<L.ar;k++){
    const x=w*(.2+.28*k),y=8+k*3.3
    if(y<L.alt-1.5){caixaDe(m,P,x-.42,x+.42,y,y+.62,.42,.04,[.52,.52,.50],ACAB.METAL);caixaDe(m,P,x-.42,x+.42,y-.06,y,.46,0,metal,ACAB.METAL)}
  }
  caixaDe(m,P,w-.16,w-.07,0,L.alt,.12,.03,[.26,.26,.25],ACAB.METAL)
}
export function lanterna(m,p,r=.24,cor=[1,.20,.07]){
  // Papel em gomos: a vela no meio deixa o centro mais claro que as pontas.
  const v=y=>new V(p.x,p.y+y,p.z),f=[.55,.88,1,.88,.55],q=cor.map(c=>min(1,c*.8+.12))
  for(let k=0;k<4;k++)m.tubo(v(-.30+k*.15),v(-.15+k*.15),r*f[k],r*f[k+1],k===1||k===2?q:cor,{lados:8,t:ACAB.LUZ,luz:k===1||k===2?1.15:.72,tampa:false})
  for(const y of [-.36,.30])m.tubo(v(y),v(y+.06),r*.5,r*.5,escuro,{lados:6,t:ACAB.METAL})
}
export {caixaDe}
