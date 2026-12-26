// As obras grandes, por pedaço de 80 m: viaduto do trem com a luz listrada e o trem passando, túnel por dentro da torre,
// rampa e ponte pênsil. Só malha parada, um material; as contas de lugar vêm da planta.
import * as T from 'three'
import {common} from '../../light.js'
import {CHUNK,heading,pave,roadPoint} from '../../route.js'
import {ACAB,CAMADA,Malha,materialPadrao} from '../pecas/base.js'
import {COTA,CRUZA,FIM,MARGEM,MEIA,PONTE,RAMPA,TORRE1,TORRE2,TUNEL} from './tracado.js'
import {CALCADA} from './planta.js'
const {METAL,CONCRETO,MADEIRA,LUZ,LISO,CALCADA:PEDRA}=ACAB,{sin,cos,PI,abs,min,max,floor,ceil}=Math,V=(x,y,z)=>new T.Vector3(x,y,z)

export const VAO=92/7,COLUNA0=CRUZA[2][0]+VAO/2      // colunas do viaduto: nunca no meio de um cruzamento
export const TRILHO=COTA+7.42
const fe=[.150,.165,.160],fe2=[.105,.115,.115],lamp=[1,.86,.62]

// Uma malha que escreve na régua de uma reta: x = l, z = -t. Depois tudo vira mundo de uma vez.
function local(planta,k,t0){
  const r=planta.R[k],m=new Malha(),[ox,oz]=planta.no(k,t0,0)
  m.mundo=()=>{for(let i=0;i<m.pos.length;i+=3){const l=m.pos[i],t=-m.pos[i+2];m.pos[i]=ox+r.rx*l+r.ux*t;m.pos[i+2]=oz+r.rz*l+r.uz*t}return m}
  return m
}
export function criaObras(ctx,planta){
  const mat=materialPadrao(ctx.u);mat.name='Obras'
  const guarda=new Map()   // i -> malhas do pedaço
  const poe=(i,m)=>{if(m.vazia)return;if(!guarda.has(i))guarda.set(i,[]);guarda.get(i).push(m)}
  // ------------------------------------------------ viaduto
  const el0=planta.tIni[2]-150,el1=planta.tFim[2]+258,luzesDoViaduto=[]
  for(let c=floor((el0-COLUNA0)/VAO);COLUNA0+c*VAO<el1;c+=6){
    const a=COLUNA0+c*VAO,m=local(planta,2,a),b=(x,y,z,l,h,p,cor=fe,o)=>m.caixa(x,y,z,l,h,p,cor,{t:METAL,fundo:true,...o})
    const comp=VAO*6
    for(let j=0;j<6;j++){
      const z=-j*VAO,t=a+j*VAO
      // Pórtico: duas colunas rebitadas e a viga que atravessa a rua.
      let tem=0
      for(const s of [-1,1]){
        const x=s*(MEIA+.72),[wx,wz]=planta.no(2,t,x),q=planta.perto.acha(wx,wz)
        if(q&&q.borda<.55)continue
        tem++
        b(x,COTA-.1,z,.46,5.5,.10);b(x-.2,COTA-.1,z,.05,5.5,.42);b(x+.2,COTA-.1,z,.05,5.5,.42)
        m.caixa(x,COTA-.05,z,.85,.42,.85,[.36,.35,.33],{t:CONCRETO,topo:.9})
        m.face(V(x-s*.2,COTA+3.9,z),V(x-s*.2,COTA+5.4,z),V(x-s*1.7,COTA+5.4,z),V(x-s*1.0,COTA+4.9,z),fe,METAL)
        if(j%2===0){m.caixa(x-s*.62,COTA+4.35,z,.40,.11,.20,lamp,{t:LUZ,luz:1.5,fundo:true});b(x-s*.32,COTA+4.45,z,.4,.05,.05);const [lx,lz]=planta.no(2,t,x-s*.9);planta.luz(lx,lz,COTA+4.3,11,[1,.80,.52],.62)}
      }
      b(0,COTA+5.35,z,2*MEIA+2.0,.92,.12);b(0,COTA+5.32,z,2*MEIA+2.0,.07,.46);b(0,COTA+6.22,z,2*MEIA+2.0,.07,.46)
      for(let x=-7;x<=7;x+=1.4)b(x,COTA+5.38,z,.07,.85,.30,fe2)
      // Reforços da viga de borda.
      for(const s of [-1,1])for(let q=0;q<6;q++)b(s*8.02,COTA+6.2,z-q*VAO/6,.10,1.15,.10,fe2)
      for(const s of [-1,1])m.tubo(V(s*4.1,COTA+6.25,z),V(s*1.1,COTA+6.25,z-VAO),.05,.05,fe2,{t:METAL,lados:3,tampa:false})
    }
    const cz=-comp/2
    for(const x of [-3.85,-1.35,1.35,3.85])b(x,COTA+6.28,cz,.30,.72,comp)
    for(const s of [-1,1]){
      b(s*7.9,COTA+6.15,cz,.12,1.25,comp);b(s*7.9,COTA+7.38,cz,.42,.06,comp)
      b(s*6.6,COTA+7.02,cz,1.7,.07,comp,[.20,.17,.14],{t:MADEIRA})
      for(const y of [7.95,8.45])b(s*7.9,COTA+y,cz,.045,.045,comp,fe2)
      for(let q=0;q<24;q++)b(s*7.9,COTA+7.4,-q*comp/24,.05,1.1,.05,fe2)
      b(s*5.35,COTA+7.2,cz,.16,.22,comp,[.42,.40,.34],{t:LISO}) // terceiro trilho com capa
      for(const q of [-.72,.72])b(s*2.6+q,COTA+7.24,cz,.07,.15,comp,[.40,.38,.36])
    }
    const n=Math.round(comp/.66);for(let q=0;q<n;q++)for(const s of [-1,1])m.caixa(s*2.6,COTA+7.02,-q*comp/n,2.6,.20,.25,q%7?[.17,.14,.115]:[.22,.18,.14],{t:MADEIRA,fundo:true})
    const mid=planta.no(2,a+comp/2,0),q=planta.perto.acha(...mid);m.mundo();poe(floor((q?.d??a)/CHUNK),m)
  }
  // Estação: plataformas, cobertura acesa e escada pra calçada.
  {
    const a=1508,L=62,m=local(planta,2,a),z=-L/2
    for(const s of [-1,1]){
      m.caixa(s*9.0,COTA+7.05,z,2.5,.28,L,[.36,.35,.33],{t:CONCRETO,fundo:true}).caixa(s*7.82,COTA+7.33,z,.18,.03,L,[.85,.62,.10],{t:LISO})
      m.caixa(s*8.8,COTA+10.6,z,3.3,.12,L,[.14,.19,.165],{t:METAL,fundo:true}).caixa(s*10.42,COTA+10.42,z,.08,.42,L+.1,[.10,.15,.13],{t:METAL,fundo:true}).caixa(s*7.2,COTA+10.42,z,.08,.42,L+.1,[.10,.15,.13],{t:METAL,fundo:true})
      m.caixa(s*10.2,COTA+7.3,z,.06,2.1,L,[.13,.22,.19],{t:METAL,fundo:true})
      for(let q=0;q<=10;q++){m.caixa(s*9.95,COTA+7.3,-q*L/10,.14,3.35,.14,[.11,.17,.15],{t:METAL});if(q<10){m.caixa(s*8.7,COTA+10.44,-(q+.5)*L/10,.16,.08,1.5,[1,.95,.80],{t:LUZ,luz:1.5,fundo:true});m.caixa(s*10.16,COTA+8.5,-(q+.5)*L/10,.03,.55,3.4,[.60,.66,.62],{t:LUZ,luz:.10})}}
      // Placa da estação com nome inventado: só a faixa, sem letra.
      for(const q of [.25,.75])m.caixa(s*9.7,COTA+9.75,-q*L,.05,.42,2.6,[.05,.055,.06],{t:LISO}).caixa(s*9.66,COTA+9.86,-q*L,.05,.20,1.7,[.82,.82,.78],{t:LISO})
      // Escada descendo pelo meio da calçada.
      const n=22;for(let q=0;q<n;q++)m.caixa(s*9.4,COTA+7.05-(q+1)*.318,4+q*.34-.34,1.5,.07,.36,[.24,.24,.24],{t:METAL,fundo:true})
      for(const x of [8.62,10.18])m.tubo(V(s*x,COTA+8.05,3.6),V(s*x,COTA+1.05,11.2),.035,.035,[.11,.17,.15],{t:METAL,lados:4,tampa:false}).tubo(V(s*x,COTA+6.9,3.6),V(s*x,COTA+.12,11.2),.09,.09,[.11,.17,.15],{t:METAL,lados:4,tampa:false})
      m.caixa(s*9.4,COTA+9.9,7,1.9,.09,8.2,[.14,.19,.165],{t:METAL,fundo:true})
    }
    m.mundo();poe(floor((a+L/2)/CHUNK),m)
  }
  // Semáforo pendurado na viga, onde não cabe poste.
  for(const c of CRUZA[2]){
    const m=local(planta,2,c+VAO/2-.4)
    for(const x of [-3.4,3.4]){m.caixa(x,COTA+4.35,0,.36,1.02,.26,[.46,.32,.05],{t:METAL,fundo:true});for(const [y,cor,l] of [[.18,[.18,1,.66],2],[.5,[.12,.08,.01],0],[.82,[.13,.02,.02],0]])m.caixa(x,COTA+4.35+y-.11,.14,.22,.22,.03,cor,{t:LUZ,luz:l});m.caixa(x,COTA+5.35,0,.06,.1,.06,fe2)}
    m.mundo();poe(floor(c/CHUNK),m)
  }
  // ------------------------------------------------ túnel por dentro da torre
  {
    const [t0,t1]=TUNEL,k=4,W=MEIA+1.45,pe=3.9,al=7.35,pedra=[.44,.415,.375],pedra2=[.52,.49,.44],az=[.66,.62,.54],N=9
    const arco=(r,a,i,n)=>{const g=PI*i/n;return [-cos(g)*r,pe+sin(g)*(a-pe)]}
    for(let t=t0;t<t1-.1;t+=35){
      const m=local(planta,k,t),L=min(35,t1-t),z1=-L
      for(const s of [-1,1]){
        const q=(l,y0,y1,c,tipo=PEDRA,brilha=0)=>{const f=[V(s*l,COTA+y0,0),V(s*l,COTA+y1,0),V(s*l,COTA+y1,z1),V(s*l,COTA+y0,z1)];m.face(...f,c,tipo,brilha)}
        q(W,-.1,1.0,[.20,.24,.23],LISO);q(W,1.0,1.12,[.10,.12,.12],LISO);q(W,1.12,pe,az,ACAB.CALCADA,.15);q(W-.75,-.1,.30,[.38,.37,.35],CONCRETO)
        m.face(V(s*(W-.75),COTA+.30,0),V(s*W,COTA+.30,0),V(s*W,COTA+.30,z1),V(s*(W-.75),COTA+.30,z1),[.30,.295,.285],CONCRETO)
        m.tubo(V(s*(W-.7),COTA+1.25,0),V(s*(W-.7),COTA+1.25,z1),.03,.03,[.40,.40,.38],{t:METAL,lados:4,tampa:false})
        for(let q=2;q<L;q+=4)m.caixa(s*(W-.7),COTA+.3,-q,.05,.95,.05,[.36,.36,.35],{t:METAL})
      }
      // Abóbada em azulejo claro, com nervura a cada 8 m e as duas fileiras de lâmpada.
      for(let i=0;i<N;i++){const a=arco(W,al,i,N),b=arco(W,al,i+1,N);m.face(V(a[0],COTA+a[1],0),V(b[0],COTA+b[1],0),V(b[0],COTA+b[1],z1),V(a[0],COTA+a[1],z1),i%2?az:az.map(c=>c*.95),LISO,.10+.12*sin(PI*(i+.5)/N))}
      for(let q=(8-t%8)%8;q<L;q+=8){
        for(let i=0;i<N;i++){const a=arco(W-.12,al-.12,i,N),b=arco(W-.12,al-.12,i+1,N);m.face(V(a[0],COTA+a[1],-q),V(b[0],COTA+b[1],-q),V(b[0],COTA+b[1],-q-.5),V(a[0],COTA+a[1],-q-.5),[.34,.34,.32],CONCRETO)}
        for(const s of [-1,1]){m.caixa(s*2.42,COTA+6.62,-q-4,.34,.10,1.9,[1,.92,.74],{t:LUZ,luz:1.7,fundo:true});const [x,z]=planta.no(k,t+q+4,s*6.6);planta.luz(x,z,COTA+6.4,10,[1,.84,.58],.62)}
      }
      m.mundo();poe(floor((t+17)/CHUNK),m)
    }
    // Portais: arco de aduelas, cornija, relógio aceso e lanternas. Nas duas bocas.
    for(const [t,s] of [[t0-.9,1],[t1+.9,-1]]){
      const m=local(planta,k,t),X=11.6,alto=14.2,n=14,f=s*.0,fr=s*.9
      const w=(...p)=>{const q=p.map(([x,y,z])=>V(x,COTA+y,z));if(s<0)q.reverse();m.face(...q,pedra,PEDRA)}
      for(const l of [-1,1]){const p=[[l*W,-.1,f],[l*X,-.1,f],[l*X,alto,f],[l*W,alto,f]];w(...(l>0?p:p.reverse()))}
      for(let i=0;i<n;i++){const a=arco(W,al,i,n),b=arco(W,al,i+1,n);w([a[0],a[1],f],[b[0],b[1],f],[b[0],alto,f],[a[0],alto,f]);
        // Aduelas saltadas, uma sim outra não um pouco mais.
        const R=1.22,A=arco(W*R/1.1,al*1.12,i,n),B=arco(W*R/1.1,al*1.12,i+1,n),z=f+s*(i%2?.34:.24);const q=[V(a[0],COTA+a[1],z),V(b[0],COTA+b[1],z),V(B[0],COTA+B[1],z),V(A[0],COTA+A[1],z)];m.face(...q,i%2?pedra2:pedra2.map(c=>c*.9),PEDRA).face(V(a[0],COTA+a[1],z),V(b[0],COTA+b[1],z),V(b[0],COTA+b[1],f-s*1),V(a[0],COTA+a[1],f-s*1),pedra2.map(c=>c*.7),PEDRA)}
      m.caixa(0,COTA+al-.1,f+s*.25,1.3,1.7,.7,pedra2,{t:PEDRA,topo:1.25,fundo:true})
      m.caixa(0,COTA+alto,f,2*X+.8,.55,1.7,pedra2,{t:CONCRETO,fundo:true}).caixa(0,COTA+alto-.45,f,2*X+.3,.45,1.1,pedra,{t:CONCRETO,fundo:true}).caixa(0,COTA+alto+.55,f,2*X,.9,.8,pedra,{t:PEDRA})
      for(const l of [-1,1]){m.caixa(l*(X-.75),COTA-.1,f+s*.25,1.5,alto,.6,pedra2,{t:PEDRA});m.caixa(l*(W+.55),COTA+4.4,f+s*.62,.42,.95,.42,[1,.80,.48],{t:LUZ,luz:1.3,fundo:true,topo:.8});m.caixa(l*(W+.55),COTA+5.35,f+s*.62,.55,.18,.55,[.10,.10,.10],{t:METAL});const [x,z]=planta.no(k,t-s*2.5,l*(W+.4));planta.luz(x,z,COTA+4.6,9,[1,.74,.42],.8)}
      // Relógio.
      const c=V(0,COTA+11.3,f+s*.38),r=1.45,q=24;for(const [rr,cor,l,dz] of [[r+.22,[.12,.115,.10],0,0],[r,[1,.90,.68],.55,.05]]){const o=m.ponto(V(0,c.y,c.z+s*dz),cor,l?LUZ:METAL,l);for(let i=0;i<=q;i++)m.ponto(V(cos(i/q*2*PI)*rr,c.y+sin(i/q*2*PI)*rr,c.z+s*dz),cor,l?LUZ:METAL,l);for(let i=0;i<q;i++)m.idx.push(o,o+1+i,o+2+i)}
      for(let i=0;i<12;i++){const g=i*PI/6;m.caixa(sin(g)*r*.86,c.y+cos(g)*r*.86-.07,c.z+s*.08,.07,.14,.02,[.05,.05,.05],{fundo:true})}
      m.tubo(V(0,c.y,c.z+s*.09),V(-.62*s,c.y+.42,c.z+s*.09),.045,.03,[.04,.04,.04],{lados:4}).tubo(V(0,c.y,c.z+s*.10),V(.25*s,c.y+1.08,c.z+s*.10),.035,.02,[.04,.04,.04],{lados:4})
      m.mundo();poe(floor((t+(s>0?-6:6))/CHUNK),m)
    }
  }
  // ------------------------------------------------ rampa e ponte (na régua da pista: d e l)
  const p=V(0,0,0),pt=(d,l,h)=>roadPoint(d,l,h,p).clone()
  const deck=d=>roadPoint(d,0,0,p).y,topoTorre=66,CABO=MEIA+1.75
  const alturaCabo=d=>{ // altura do cabo acima da pista
    if(d>=TORRE1&&d<=TORRE2){const u=(d-(TORRE1+TORRE2)/2)/((TORRE2-TORRE1)/2);return deckLinha(d,TORRE1,TORRE2)+3.2+(topoTorre-3.2)*u*u-deck(d)}
    const [a,b]=d<TORRE1?[TORRE1,PONTE-6]:[TORRE2,MARGEM+6],u=(d-a)/(b-a);return deck(a)+topoTorre+(deck(b)+.6-deck(a)-topoTorre)*u-9*u*(1-u)-deck(d)
  }
  const deckLinha=(d,a,b)=>deck(a)+(deck(b)-deck(a))*(d-a)/(b-a)
  const azul=[.255,.335,.375],azul2=[.165,.225,.260],pedra=[.33,.32,.305]
  // Fio de lâmpadas no cabo e luz forte na torre: aqui só o halo; a lâmpada é malha.
  for(let d=PONTE+5;d<MARGEM;d+=10)for(const s of [-1,1]){const h=alturaCabo(d);if(h<1.5||abs(d-TORRE1)<5||abs(d-TORRE2)<5)continue;const q=pt(ceil(d/10)*10,s*CABO,alturaCabo(ceil(d/10)*10)+.49);planta.em(q.x,q.z).brilhos.push({x:q.x,y:q.y,z:q.z,r:1.5,cor:[1,.84,.58]})}
  for(const c of [TORRE1,TORRE2])for(const s of [-1,1]){
    const q=pt(c,s*(MEIA+2.7),topoTorre+3.9);planta.em(q.x,q.z).brilhos.push({x:q.x,y:q.y,z:q.z,r:4,cor:[1,.26,.14]})
    for(const h of [13,topoTorre*.55+3.4]){const f=pt(c-2.7,s*(MEIA+.9),h);planta.em(f.x,f.z).brilhos.push({x:f.x,y:f.y,z:f.z,r:5.5,cor:[1,.78,.50]})}
  }
  function naPista(i){
    const d0=i*CHUNK,d1=d0+CHUNK;if(d1<RAMPA)return null
    const m=new Malha()
    const barra=(a,b,l,h,larg,alt,cor,t=METAL)=>{ // barra reta entre dois metros da pista
      const n=max(1,ceil((b-a)/16));for(let j=0;j<n;j++){const u=a+(b-a)*j/n,w=a+(b-a)*(j+1)/n,A=[pt(u,l-larg/2,h),pt(u,l+larg/2,h),pt(u,l+larg/2,h+alt),pt(u,l-larg/2,h+alt)],B=[pt(w,l-larg/2,h),pt(w,l+larg/2,h),pt(w,l+larg/2,h+alt),pt(w,l-larg/2,h+alt)];for(let q=0;q<4;q++)m.face(A[q],B[q],B[(q+1)%4],A[(q+1)%4],cor,t)}
    }
    const naPonte=(a,b)=>[max(a,PONTE),min(b,MARGEM)]
    // Rampas: parapeito de pedra e parede até o chão, com pilastra.
    for(const [a,b] of [[max(d0,RAMPA+24),min(d1,PONTE)],[max(d0,MARGEM),d1]])if(b>a)for(const s of [-1,1]){
      barra(a,b,s*(MEIA+.72),-.4,.42,1.45,pedra,PEDRA);barra(a,b,s*(MEIA+.72),1.05,.62,.14,pedra.map(c=>c*1.15),CONCRETO)
      for(let d=ceil(a/8)*8;d<b;d+=8){
        const l=s*(MEIA+.95),A=pt(d,l,-.4),B=pt(min(d+8,b),l,-.4),y=COTA-1,fora=[s*cos(heading(d))*.02,s*sin(heading(d))*.02];m.face(V(A.x,y,A.z),V(B.x,y,B.z),B,A,pedra.map(c=>c*.85),PEDRA)
        const C=pt(d,s*(MEIA+1.1),0);m.caixa(C.x,y,C.z,.7,max(.2,A.y-y+1.9),.9,pedra,{t:PEDRA,giro:-heading(d)})
      }
    }
    let [a,b]=naPonte(d0,d1)
    if(b>a){
      for(const s of [-1,1]){
        // Guarda de aço junto da pista, passeio e grade de fora.
        barra(a,b,s*(MEIA+.50),.42,.10,.30,[.42,.44,.45]);barra(a,b,s*(MEIA+.50),.86,.12,.10,[.42,.44,.45])
        barra(a,b,s*(MEIA+1.35),-.35,1.9,.30,[.24,.24,.24],CONCRETO);barra(a,b,s*(MEIA+2.35),-1.5,.30,1.6,azul)
        for(const h of [.55,1.15])barra(a,b,s*(MEIA+2.35),h,.06,.06,azul2)
        for(let d=ceil(a/4)*4;d<b;d+=4){const C=pt(d,s*(MEIA+.50),-.05);m.caixa(C.x,C.y,C.z,.12,1.0,.12,[.36,.38,.39],{t:METAL,giro:-heading(d)});const D=pt(d,s*(MEIA+2.35),0);m.caixa(D.x,D.y,D.z,.07,1.2,.07,azul2,{t:METAL,giro:-heading(d)})}
        // Cabo principal, com lâmpadas, e os pendurais.
        const n=10;for(let d=a;d<b-.1;d+=n){const e=min(b,d+n);if((d<TORRE1&&e>TORRE1)||(d<TORRE2&&e>TORRE2)){const c=d<TORRE1&&e>TORRE1?TORRE1:TORRE2;m.tubo(pt(d,s*CABO,alturaCabo(d)),pt(c,s*CABO,topoTorre),.36,.36,azul2,{t:METAL,lados:6,tampa:false}).tubo(pt(c,s*CABO,topoTorre),pt(e,s*CABO,alturaCabo(e)),.36,.36,azul2,{t:METAL,lados:6,tampa:false})}
          else m.tubo(pt(d,s*CABO,alturaCabo(d)),pt(e,s*CABO,alturaCabo(e)),.36,.36,azul2,{t:METAL,lados:6,tampa:false})}
        for(let d=ceil(a/10)*10;d<b;d+=10){
          const h=alturaCabo(d);if(h<1.5||abs(d-TORRE1)<5||abs(d-TORRE2)<5)continue
          for(const e of [-.16,.16])m.tubo(pt(d+e,s*CABO,-.2),pt(d+e,s*CABO,h),.045,.045,[.34,.39,.42],{t:METAL,lados:3,tampa:false})
          const L=pt(d,s*CABO,h+.36);m.caixa(L.x,L.y,L.z,.26,.26,.26,[1,.92,.76],{t:LUZ,luz:1.8,fundo:true})
        }
      }
      for(let d=ceil(a/20)*20;d<b;d+=20){const A=pt(d,0,-1.6);m.caixa(A.x,A.y,A.z,2*MEIA+4.6,1.1,.5,azul2,{t:METAL,giro:-heading(d),fundo:true})}
    }
    for(const c of [TORRE1,TORRE2])if(c>=d0&&c<d1){
      // Torre de aço escalonada, desenho nosso: duas pernas, três travessas e o portal de luz sobre a pista.
      const g=-heading(c),o=pt(c,0,0),leg=(s,y0,y1,l,pr,cor,op)=>{const q=pt(c,s*(MEIA+2.7),0);m.caixa(q.x,y0,q.z,l,y1-y0,pr,cor,{t:METAL,giro:g,...op})}
      const y=o.y,trav=(h,alt,pr,cor=azul,larg=2*MEIA+4)=>m.caixa(o.x,y+h,o.z,larg,alt,pr,cor,{t:METAL,luz:.24,giro:g,fundo:true})
      for(const s of [-1,1]){
        leg(s,-4,3,7.5,9.5,pedra,{t:CONCRETO,topo:.92});leg(s,3,y+topoTorre*.55,3.4,4.8,azul,{topo:.90,luz:.34});leg(s,y+topoTorre*.55,y+topoTorre+1.2,2.9,3.9,azul,{topo:.88,luz:.20})
        leg(s,y-1,y+7.6,3.5,5.2,azul2,{topo:.96});leg(s,y+topoTorre+1.2,y+topoTorre+3.4,1.5,2.2,azul2,{topo:.7})
        for(const w of [-1,1]){const q=pt(c,s*(MEIA+2.7)+w*.75,0);m.caixa(q.x,y+8,q.z,.22,topoTorre*.5,4.75,azul2,{t:METAL,giro:g,topo:.93})}
        const L=pt(c,s*(MEIA+2.7),topoTorre+3.4);m.caixa(L.x,L.y,L.z,.7,.9,.7,[1,.30,.16],{t:LUZ,luz:1.0,fundo:true})
        const F=pt(c-3,s*(MEIA+1.0),0);planta.luz(F.x,F.z,y+6.5,14,[1,.80,.52],.9)
      }
      trav(7.6,3.2,3.4);trav(10.8,.5,4.2,azul2);trav(7.2,.4,4.2,azul2);trav(topoTorre*.55,2.4,2.8);trav(topoTorre-2.4,2.8,2.6);trav(topoTorre+.4,.5,3.4,azul2)
      for(let i=0;i<7;i++){const q=pt(c-1.75,(i-3)*2.2,8.6);m.caixa(q.x,q.y,q.z,1.1,1.1,.12,i===3?[1,.78,.36]:[1,.88,.64],{t:LUZ,luz:i===3?1.4:.8,giro:g,fundo:true})}
      for(const [h0,h1] of [[11.6,topoTorre*.55],[topoTorre*.55+2.4,topoTorre-2.4]])for(const s of [-1,1]){const A=pt(c,s*(MEIA+1.4),h0),B=pt(c,-s*(MEIA+1.4),h1);m.tubo(A,B,.30,.30,azul,{t:METAL,lados:4,tampa:false})}
    }
    return m
  }

  // ------------------------------------------------ luz listrada embaixo do trilho
  const listras=new T.ShaderMaterial({name:'Listras',uniforms:ctx.u,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.SrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`varying vec3 P;varying vec2 q;void main(){P=position;q=uv;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`,
    fragmentShader:common+/*glsl*/`varying vec3 P;varying vec2 q;
    float faixa(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
    void main(){
      float dist=length(P-cameraPosition),l=abs(q.x),fd=fwidth(q.y);
      // Vãos entre os trilhos e o passeio deixam o céu passar; dormente e viga cortam em listras.
      float vao=faixa(l,-1.,.95,.30)+faixa(l,4.15,5.35,.30)*.95+smoothstep(7.9,9.6,l);
      float viga=smoothstep(.55,1.25,abs(mod(q.y+${(VAO/2).toFixed(4)},${VAO.toFixed(4)})-${(VAO/2).toFixed(4)}));
      float per=1.32,b=abs(fract(q.y/per)-.5)*2.,dorm=mix(smoothstep(.36,.62,b),.52,smoothstep(.25,.8,fd/per*2.));
      float trilho=faixa(l,1.25,3.95,.22)*dorm*.62;
      float L=sat(vao*(.62+.38*dorm)+trilho)*viga;
      float some=exp(-dist*.0065);
      float a=mix(1.,mix(.56,1.,L),some*(1.-smoothstep(9.4,11.,l)*1.));
      vec3 luz=(bounce*1.1+mist*.35)*vec3(.92,1.,1.10)*(L*.150*some)*(1.-smoothstep(8.5,11.,l));
      gl_FragColor=vec4(luz,a);
    }`})
  function tapete(i){
    const d0=max(i*CHUNK,planta.tIni[2]-30),d1=min((i+1)*CHUNK,planta.tFim[2]+30);if(d1<=d0||i*CHUNK<1080||i*CHUNK>2060)return null
    const pos=[],uv=[],idx=[],X=[-11,-7.9,-7.6,-3.8,0,3.8,7.6,7.9,11],n=20
    for(let j=0;j<=n;j++){
      const d=d0+(d1-d0)*j/n
      for(const l of X){roadPoint(d,l,abs(l)<=7.61?-.00117*l*l+.012:CALCADA-COTA+.012,p);const [t,m]=planta.proj(2,p.x,p.z);pos.push(p.x,p.y,p.z);uv.push(m,t-COLUNA0)}
    }
    const w=X.length;for(let j=0;j<n;j++)for(let k=0;k<w-1;k++){const a=j*w+k;idx.push(a,a+1,a+w,a+1,a+w+1,a+w)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere()
    const o=new T.Mesh(g,listras);o.userData.own=true;o.name='Listras';o.layers.set(CAMADA.LONGE);o.renderOrder=1;return o
  }

  // ------------------------------------------------ trem
  const tm=new Malha(),inox=[.42,.44,.45]
  tm.caixa(0,.55,0,2.95,2.75,15.0,inox,{t:METAL,fundo:true}).caixa(0,3.30,0,2.6,.32,14.8,[.30,.31,.32],{t:METAL}).caixa(0,.1,0,2.4,.5,13,[.07,.07,.075],{t:METAL,fundo:true})
  for(const s of [-1,1]){tm.caixa(s*1.485,1.0,0,.02,.18,14.9,[.12,.26,.36],{t:LISO});for(let i=0;i<8;i++)tm.caixa(s*1.485,1.62,-6.3+i*1.8,.03,.88,i%3===1?.82:1.25,[1,.93,.74],{t:LUZ,luz:1.15,fundo:true})}
  for(const s of [-1,1])for(const x of [-.9,.9])tm.caixa(x,1.2,s*7.52,.26,.2,.03,s<0?[1,.95,.82]:[1,.12,.08],{t:LUZ,luz:s<0?1.8:1.1,fundo:true})
  const tg=tm.geometria(),trem=new T.InstancedMesh(tg,mat,5);tg.setAttribute('tinta',new T.InstancedBufferAttribute(new Float32Array(20).fill(1),4))
  trem.frustumCulled=false;trem.count=0;trem.name='Trem';trem.layers.set(CAMADA.SEM_SOMBRA);ctx.scene.add(trem)
  const mx=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(0,-planta.R[2].a+PI,0)),um=V(1,1,1)
  let ultimo=-1
  return {
    raiz:trem,materiais:[mat,listras],semObjeto:[mat,listras],
    noTrecho(i,grupo){
      const m=naPista(i);let v=0
      for(const o of [...(guarda.get(i)??[]),...(m&&!m.vazia?[m]:[])]){
        const g=o.geo??=o.geometria(),mesh=new T.Mesh(o===m?g:g.clone(),mat);mesh.userData.own=true;mesh.name='obra '+v++;mesh.layers.set(CAMADA.SEM_SOMBRA);grupo.add(mesh)
      }
      const t=tapete(i);if(t)grupo.add(t)
    },
    update({d,tempo}){
      // O trem vem de encontro, a 15 m/s, uma composição a cada 26 s.
      const perto=d>900&&d<2060;trem.count=0
      if(!perto)return
      const ciclo=(tempo%26)*15,cab=min(el1-20,1700+260)-ciclo+0
      for(let k=0;k<5;k++){const t=cab+k*15.7;if(t<el0+8||t>el1-8)continue;const [x,z]=planta.no(2,t,-2.6);trem.setMatrixAt(trem.count++,mx.compose(p.set(x,TRILHO-.05,z),q,um))}
      trem.instanceMatrix.needsUpdate=true
    },
    solta(){trem.removeFromParent();trem.dispose();tg.dispose();mat.dispose();listras.dispose();for(const l of guarda.values())for(const m of l)m.geo?.dispose()}
  }
}
