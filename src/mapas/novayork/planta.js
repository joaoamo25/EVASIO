// A planta da cidade: decide onde fica cada prédio, calçada, poste e saco de lixo. Só conta, nada de desenho,
// então roda no Node e dá pra conferir sem tela (testes/novayork-planta.mjs).
// Cada reta da estrada tem uma régua própria: t = metros ao longo (igual a d no meio da reta), l = lateral (+ direita).
import {ShapeUtils,Vector2,Vector3} from 'three'
import {CHUNK,altitude,heading,pave,random,roadPoint} from '../../route.js'
import {Perto} from '../pecas/perto.js'
import {COTA,CRUZA,FIM,LADOS,MARGEM,MEIA,PONTE,RAMPA,RETAS,TUNEL} from './tracado.js'

export const ANDAR=3.3,TERREO=4.6
export const RUA=COTA-.075,CALCADA=COTA+.085
const v=new Vector3(),{abs,floor,max,min,round,sin,cos,PI}=Math
// Toldo 3D sai na frente do toldo que o desenho da loja já tem. Cor de cada loja do atlas que tem um.
const TOLDO={1:[.055,.17,.15],3:[.21,.055,.065],5:[.10,.17,.27],7:[.055,.057,.064],8:[.30,.075,.06],9:[.065,.10,.17]}
export const vaos=larg=>max(1,floor(larg/TERREO+.35))
// Mesma conta do shader (pecas-predios.js): que loja cai em cada vão.
const PASSO=[1,5,7,11]
export const loja=(tipo,base,vao,n,sorte)=>{const q=(base+vao*PASSO[floor(sorte*4)])%12;return tipo===0?q:vao===floor(n/2)?12+base%3:tipo===2?q:15}

export function fazPlanta(){
  const perto=new Perto(700),baldes=new Map()
  const novo=()=>({predios:[],cornijas:[],coisas:[],luzes:[],chao:[],guias:[],pintura:[],vapor:[],paineis:[],brilhos:[]})
  const balde=i=>{if(!baldes.has(i))baldes.set(i,novo());return baldes.get(i)}
  const indice=(x,z)=>{const q=perto.acha(x,z);return q?floor(q.d/CHUNK):0}
  const em=(x,z)=>balde(indice(x,z))

  const R=RETAS.map((r,k)=>{
    const dm=k===5?r.d0+55:(r.d0+r.d1)/2,a=heading(dm);roadPoint(dm,0,0,v)
    return {...r,k,dm,a,ox:v.x,oz:v.z,ux:sin(a),uz:-cos(a),rx:cos(a),rz:sin(a),frente:MEIA+r.estac+r.calc}
  })
  const no=(k,t,l)=>{const r=R[k];return [r.ox+r.ux*(t-r.dm)+r.rx*l,r.oz+r.uz*(t-r.dm)+r.rz*l]}
  const proj=(k,x,z)=>{const r=R[k],a=x-r.ox,b=z-r.oz;return [r.dm+a*r.ux+b*r.uz,a*r.rx+b*r.rz]}
  // Onde os eixos das retas se cruzam, na régua de cada uma.
  const tFim=[],tIni=[0]
  for(let k=0;k<5;k++){tFim[k]=proj(k,R[k+1].ox,R[k+1].oz)[0];tIni[k+1]=proj(k+1,R[k].ox,R[k].oz)[0]}
  const giroFrente=(k,s)=>-R[k].a+(s>0?-PI/2:PI/2)   // fachada virada pra rua
  // Corredores que continuam em frente depois da esquina: prédio nenhum pode tapar.
  const corredores=[]
  for(let k=0;k<5;k++)if(FIM[k]==='segue')corredores.push({k,t0:tFim[k]-20,t1:tFim[k]+262,meia:R[k].frente-.4})
  corredores.push({k:2,t0:tIni[2]-150,t1:tIni[2],meia:11}) // de onde o trem vem

  function livre(x,z,giro,larg,prof,folga=2.6){
    const c=cos(giro),s=sin(giro),n=max(2,round(larg/7)),m=max(2,round(prof/9))
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const a=(i/n-.5)*larg,b=(j/m-.5)*prof,px=x+a*c+b*s,pz=z-a*s+b*c
      const q=perto.acha(px,pz)
      if(q&&q.borda<folga)return false
      for(const o of corredores){const [t,l]=proj(o.k,px,pz);if(t>o.t0&&t<o.t1&&abs(l)<o.meia)return false}
    }
    return true
  }

  // ---------------------------------------------------------------- prédios
  const caixa=(x,z,y,giro,larg,alt,prof,o={})=>em(x,z).predios.push({x,z,y,giro,larg,alt,prof,fachada:o.fachada??0,terreo:o.terreo??-1,base:o.base??0,luz:o.luz??.4,tinta:o.tinta??[1,1,1],sorte:o.sorte??.5})
  const cornija=(x,z,y,giro,larg,prof,alt,sal,tinta)=>em(x,z).cornijas.push({x,z,y,giro,larg,prof,alt,sal,tinta})
  const coisa=(nome,x,z,y,giro=0,o={})=>em(x,z).coisas.push({nome,x,z,y,giro,...o})
  const luz=(x,z,y,raio,cor,forca)=>em(x,z).luzes.push({x,y,z,raio,cor,forca})
  const tijolos=[[1,1,1],[.80,.76,.76],[1.12,.98,.86],[.92,1.0,1.08],[.70,.66,.68],[1.22,1.16,1.02]]
  const pedras=[[1,1,1],[.88,.86,.84],[.78,.80,.84],[1.04,.96,.86],[.68,.66,.66]]
  const pardos=[[1,1,1],[.84,.80,.80],[.70,.68,.72],[1.14,1.06,.98],[1.02,.86,.78]]
  const vidros=[[1,1,1],[.62,.70,.78],[.78,.74,.70],[.50,.56,.62]]
  const cimalhas=[[.12,.16,.14],[.17,.13,.11],[.10,.10,.11],[.30,.27,.23],[.22,.14,.12]]
  const um=(a,l)=>l[floor(a()*l.length)]
  // Um prédio inteiro. (x,z) é o meio da frente; a fachada olha pra giro. Devolve false se não coube.
  function predio(a,x,z,giro,larg,prof,estilo,o={}){
    const nx=sin(giro),nz=cos(giro),y=o.y??COTA,cx=x-nx*prof/2,cz=z-nz*prof/2
    if(!o.semTeste&&!livre(cx,cz,giro,larg-.4,prof-.4,o.folga))return false
    const sorte=a(),base=floor(a()*12),n=o.andares??6,lit=o.luz??(.36+a()*.36),terreo=o.terreo??0
    const alturaDe=q=>(terreo>=0?TERREO:0)+q*ANDAR
    const topo=(alt,l,p,forte,cor)=>cornija(cx,cz,y+alt-.05,giro,l,p,forte?1.15:.62,forte?.78:.34,cor)
    let fim
    if(estilo==='cortico'){
      const f=o.fachada??(a()<.72?0:3),tinta=o.tinta??um(a,f?pardos:tijolos),cor=um(a,cimalhas)
      fim=alturaDe(n);caixa(cx,cz,y,giro,larg,fim+.9,prof,{fachada:f,terreo,base,luz:lit,tinta,sorte})
      topo(fim+.05,larg,prof,true,cor);cornija(cx,cz,y+TERREO-.10,giro,larg,prof,.34,.20,cor)
      if(f===0&&larg>9&&!o.semEscada)coisa('escada',x,z,y+TERREO,giro,{larg:larg/12})
      if(a()<.5)coisa('tanque',cx+nx*(prof/2-4.4)+nz*(a()-.5)*larg*.4,cz+nz*(prof/2-4.4)-nx*(a()-.5)*larg*.4,y+fim+.85,a()*3)
      else coisa('casinha',cx+nx*(prof/2-6)+nz*larg*.2,cz+nz*(prof/2-6)-nx*larg*.2,y+fim+.8,giro)
    }else if(estilo==='vidro'){
      const tinta=o.tinta??um(a,vidros),pod=min(3,n)
      caixa(cx,cz,y,giro,larg,alturaDe(pod),prof,{fachada:a()<.5?1:2,terreo,base,luz:lit,tinta:um(a,pedras),sorte})
      fim=alturaDe(n);const e=o.recua??(1+a()*2.5)
      caixa(cx-nx*e*.5,cz-nz*e*.5,y+alturaDe(pod)-.1,giro,larg-e*2,fim-alturaDe(pod),prof-e*1.5,{fachada:2,luz:lit+.12,tinta,sorte})
      caixa(cx,cz,y+fim-.2,giro,larg*.5,5.5,prof*.5,{fachada:2,luz:0,tinta:[.3,.32,.35],sorte})
      if(n>24)coisa('antena',cx,cz,y+fim+5.2,giro,{escala:1+a()*.6})
    }else if(estilo==='deco'){
      // Torre escalonada: cada lance menor que o de baixo, com a coroa de cobre em cima.
      const tinta=o.tinta??um(a,pedras),lances=o.lances??[.42,.26,.20,.12];let q=0,l=larg,p=prof
      lances.forEach((f,i)=>{
        const alt=round(n*f)*ANDAR+(i||terreo<0?0:TERREO)
        caixa(cx,cz,y+q-(i?.1:0),giro,l,alt,p,{fachada:1,terreo:i?-1:terreo,base,luz:lit,tinta,sorte});cornija(cx,cz,y+q+alt-.4,giro,l,p,.7,.32,tinta.map(c=>c*.5))
        q+=alt;l*=.78;p*=.78
      })
      fim=q;coisa('coroa',cx,cz,y+q-.3,giro,{escala:min(l,p)/.78/10})
    }else{
      // Pedra, tijolo ou os dois: embasamento de pedra e corpo de tijolo, com o alto recuado.
      const pedra=estilo==='pedra',misto=!pedra&&a()<.6,f=pedra?1:3,tinta=o.tinta??um(a,pedra?pedras:pardos),cor=pedra?tinta.map(c=>c*.52):um(a,cimalhas)
      let q=0
      if(misto){q=alturaDe(2);caixa(cx,cz,y,giro,larg+.12,q,prof+.12,{fachada:1,terreo,base,luz:lit,tinta:um(a,pedras),sorte});cornija(cx,cz,y+q-.3,giro,larg,prof,.5,.30,[.46,.44,.41])}
      const alto=n>9?round(n*(.55+a()*.2)):n,h1=alturaDe(alto)
      caixa(cx,cz,y+max(0,q-.1),giro,larg,h1-max(0,q-.1)+.8,prof,{fachada:f,terreo:misto?-1:terreo,base,luz:lit,tinta,sorte})
      topo(h1,larg,prof,n<=9,cor);if(!misto&&terreo>=0)cornija(cx,cz,y+TERREO-.12,giro,larg,prof,.42,.24,cor)
      fim=h1
      if(n>9){
        const e=2+a()*2.5,h2=(n-alto)*ANDAR
        caixa(cx-nx*e*.35,cz-nz*e*.35,y+h1-.1,giro,larg-e*2,h2+.9,prof-e*1.6,{fachada:f,luz:lit,tinta,sorte});cornija(cx-nx*e*.35,cz-nz*e*.35,y+h1+h2,giro,larg-e*2,prof-e*1.6,.9,.5,cor)
        fim=h1+h2
      }
      if(a()<.62)coisa('tanque',cx+nx*(prof*.18)+nz*(a()-.5)*larg*.3,cz+nz*(prof*.18)-nx*(a()-.5)*larg*.3,y+fim+.75,a()*3,{escala:1.15})
      coisa('casinha',cx-nx*2,cz-nz*2,y+fim+.7,giro,{escala:1.3})
    }
    if(terreo>=0&&!o.semLuz){
      const nv=vaos(larg)
      for(let i=0;i<nv;i++){
        const q=(i+.5)/nv-.5,px=x+cos(giro)*q*larg,pz=z-sin(giro)*q*larg,qual=loja(terreo,base,i,nv,sorte)
        const cor=TOLDO[qual]
        if(cor)coisa('toldo',px+nx*.02,pz+nz*.02,y+2.62,giro,{larg:larg/nv/4.6,tinta:cor})
        const fraca=[2,6,11].includes(qual)
        luz(px+nx*1.7,pz+nz*1.7,y+2.6,fraca?5:7.5,qual===4?[.35,.9,.65]:qual===10?[1,.18,.20]:qual===5?[.8,.95,1]:[1,.68,.36],fraca?.25:.62)
      }
    }
    return true
  }

  // Estilo de cada zona: mistura da primeira fila, altura das de trás.
  const zona={
    avenida:{mix:[['cortico',.22],['tijolo',.38],['pedra',.40]],n:[12,24],fundo:[22,38],longe:[34,58]},
    rua:{mix:[['cortico',.46],['tijolo',.34],['pedra',.20]],n:[9,17],fundo:[14,28],longe:[28,48]},
    viaduto:{mix:[['cortico',.46],['tijolo',.38],['pedra',.16]],n:[9,18],fundo:[16,30],longe:[26,46]},
    praca:{mix:[['pedra',.36],['tijolo',.18],['vidro',.46]],n:[14,30],fundo:[28,46],longe:[38,62]},
    torres:{mix:[['pedra',.40],['vidro',.42],['deco',.18]],n:[16,32],fundo:[30,52],longe:[42,68]},
    cais:{mix:[['cortico',.5],['tijolo',.5]],n:[6,11],fundo:[12,24],longe:[22,40]},
    margem:{mix:[['cortico',.7],['tijolo',.3]],n:[4,6],fundo:[4,7],longe:[4,7]}
  }
  const sorteia=(a,mix)=>{let x=a();for(const [e,p] of mix){if((x-=p)<0)return e}return mix[0][0]}
  const entre=(a,[p,q])=>round(p+(q-p)*a()**1.4)
  const lotes={cortico:[10.5,13.5],tijolo:[17,25],pedra:[18,27],vidro:[23,33],deco:[25,32]}

  // Uma fila de lotes de ta a tb, na linha lateral l0. fila 0 = frente da rua.
  function fila(k,s,ta,tb,l0,fil,sem,tipo=R[k].tipo){
    const z=zona[tipo],a=random(sem),giro=giroFrente(k,s)
    let t=ta
    while(tb-t>6){
      const est=fil===0?sorteia(a,z.mix):a()<(fil===1?.36:.5)?'vidro':a()<.24?'deco':a()<.5?'pedra':'tijolo'
      let [p,q]=lotes[est],w=p+(q-p)*a();if(fil)w=max(w,24)
      if(tb-t-w<9.5)w=tb-t
      const e=est==='cortico'&&w>15?'tijolo':est,n=fil===0?(e==='cortico'?(a()<.7?4:5):entre(a,z.n)):entre(a,fil===1?z.fundo:z.longe)
      const prof=fil?26+a()*6:e==='cortico'?15+a()*4:17+a()*5,[x,zz]=no(k,t+w/2,s*(l0+(fil?a()*4:0)))
      const terreo=fil?-1:e==='cortico'?0:e==='tijolo'?(a()<.7?0:2):R[k].tipo==='praca'||a()<.5?2:1
      const ok=predio(a,x,zz,giro,w-.06,prof,e,{andares:n,terreo})
      if(!fil&&ok)frente(a,k,s,t,w,l0)
      t+=w
    }
  }
  // O que fica encostado na fachada e na beira da calçada na frente de um lote.
  function frente(a,k,s,t,w,l0){
    const r=R[k],beira=MEIA+r.estac,giro=giroFrente(k,s),larga=r.calc,q=(tt,l,nome,o={},g=giro,y=CALCADA)=>{const [x,z]=no(k,tt,s*l);coisa(nome,x,z,y,g,o)}
    if(r.tipo==='praca'&&t>r.d0-20&&t<r.d1+20&&w>9)outdoors(a,k,s,t,w,l0)
    if(t>r.d1-40||t<r.d0+30&&k)return
    if(a()<.13&&w>11&&larga>4){q(t+w/2,l0,'andaime',{larg:1});return}
    if(a()<.55)q(t+a()*w,beira+.75,'lixo',{escala:.85+a()*.4},a()*6)
    if(a()<.35)q(t+a()*w,l0-.55,'lixo2',{escala:.9+a()*.3},giro+(a()-.5)*.6)
    if(a()<.30)q(t+a()*w,beira+.62,'hidrante')
    if(a()<.34)q(t+a()*w,beira+.70,'jornais',{tinta:um(a,[[.75,.16,.12],[.13,.28,.55],[.80,.60,.10],[.16,.40,.26]])},giro+PI)
    if(a()<.22)q(t+a()*w,beira+.8,'correio',{},giro+PI)
    if(a()<.45)q(t+w*.5,beira+1.05,'arvore',{escala:.8+a()*.45,tinta:[.8+a()*.3,.85+a()*.25,.8]},a()*6)
    if(a()<.3)q(t+a()*w,beira+.7,'parquimetro')
  }

  // Painel aceso preso na fachada (ou onde mandarem). A luz dele cai na rua na cor da arte.
  const CORES=[[.34,.56,.58],[.92,.70,.40],[1,.36,.28],[.95,.32,.26],[.52,.62,.95],[.86,.83,.68]]
  let ultima=-1
  function painel(x,z,y,giro,larg,cela,o={}){
    const nx=sin(giro),nz=cos(giro);em(x,z).paineis.push({x:x+nx*.3,z:z+nz*.3,y,giro,larg,alt:o.alt??larg/2,cela,brilho:o.brilho??1,fundo:o.fundo??.5})
    for(const q of larg>12?[-.28,.28]:[0]){const px=x+cos(giro)*q*larg+nx*(o.longe??5),pz=z-sin(giro)*q*larg+nz*(o.longe??5);luz(px,pz,COTA+9,o.raio??15,CORES[cela],(o.forca??.85)*.55)}
  }
  function outdoors(a,k,s,t,w,l0){
    const giro=giroFrente(k,s),outra=()=>{let c;do c=floor(a()*6);while(c===ultima||c===4);return ultima=c}
    let y=COTA+TERREO+1.2
    const n=1+floor(a()*2.6)
    for(let i=0;i<n;i++){const larg=min(w-1.4,10+a()*8),[x,z]=no(k,t+w/2+(a()-.5)*(w-larg-1),s*l0);y+=larg/4+.3;painel(x,z,y,giro,larg,outra(),{forca:i?.25:.8});y+=larg/4+1+a()*3}
    // Um atravessado, virado pra quem vem.
    if(a()<.6){const larg=5.2,[x,z]=no(k,t+.8,s*(l0-larg/2-.25));painel(x,z,COTA+8.8+a()*5,-R[k].a,larg,outra(),{alt:2.6,forca:.3,raio:9,longe:1})}
  }

  // ---------------------------------------------------------------- chão
  const chao=(b,tipo,y,...p)=>b.chao.push({tipo,y,p})
  // Retângulo na régua da reta, cortado em pedaços de até 80 m pra cair no balde certo.
  function reto(k,t0,t1,l0,l1,tipo,y){
    if(t1-t0<.05)return
    const n=max(1,Math.ceil((t1-t0)/80))
    for(let i=0;i<n;i++){const a=t0+(t1-t0)*i/n,b=t0+(t1-t0)*(i+1)/n,m=no(k,(a+b)/2,(l0+l1)/2);chao(em(...m),tipo,y,no(k,a,l0),no(k,b,l0),no(k,b,l1),no(k,a,l1))}
  }
  // Meio-fio: linha de pontos, com a calçada do lado esquerdo de quem anda por ela (lado=1) ou do direito (-1).
  const guia=(pts,lado=1)=>{for(let i=1;i<pts.length;i++){const [a,b]=lado>0?[pts[i-1],pts[i]]:[pts[i],pts[i-1]];em((a[0]+b[0])/2,(a[1]+b[1])/2).guias.push({a,b})}}
  function poligono(pts,tipo,y){
    const c=pts.map(p=>new Vector2(p[0],p[1])),mx=pts.reduce((q,p)=>q+p[0],0)/pts.length,mz=pts.reduce((q,p)=>q+p[1],0)/pts.length,b=em(mx,mz)
    for(const [i,j,l] of ShapeUtils.triangulateShape(c,[]))chao(b,tipo,y,pts[i],pts[j],pts[l])
  }
  const pinta=(k,t0,t1,l0,l1,forca=1)=>em(...no(k,(t0+t1)/2,(l0+l1)/2)).pintura.push({y:COTA,forca,p:[no(k,t0,l0),no(k,t1,l0),no(k,t1,l1),no(k,t0,l1)]})
  const FORA=36 // a pista começa a abrir e virar 36 m antes da esquina

  R.forEach((r,k)=>{
    const t0=k?r.d0+FORA:-190,t1=k===5?RAMPA+25:r.d1-FORA,ruas=CRUZA[k],F=r.frente
    // De que metro a que metro vai cada fila de prédios, por lado.
    const faixa=s=>{
      let a=-190,b=k===5?PONTE-95:0
      if(k)a=s===-LADOS[k-1]?(FIM[k-1]==='segue'?tIni[k]+R[k-1].frente:tIni[k]-R[k-1].frente-22):r.d0+34
      if(k<5)b=s===-LADOS[k]?(FIM[k]==='segue'?tFim[k]+262:tFim[k]+R[k+1].frente-.3):r.d1-34
      return [a,b]
    }
    for(const s of [-1,1]){
      const [a,b]=faixa(s),cortes=[...ruas.map(c=>[c-7.4,c+7.4])]
      if(k===4)cortes.push([TUNEL[0]-1,TUNEL[1]+1])
      if(k<5&&s===-LADOS[k]&&FIM[k]==='segue')cortes.push([tFim[k]+128,tFim[k]+143])
      if(k===1&&s===-LADOS[1])cortes.push([tFim[1]-13,tFim[1]+13])
      cortes.sort((p,q)=>p[0]-q[0])
      for(const [i,l0] of [[0,F],[1,F+26],[2,F+66]]){
        let t=a+(i&&k&&s===-LADOS[k-1]&&FIM[k-1]==='segue'?20:0),q=0
        for(const [c0,c1] of [...cortes,[b,b]]){if(c1<=t){q++;continue}if(c0>b&&c0!==b)continue;fila(k,s,t,min(c0,b),l0,i,1000*k+100*(s+2)+10*i+q++*7919+17);t=c1}
      }
      if(k===5)continue
      // Calçada, vagas e meio-fio, de esquina em esquina.
      const beira=MEIA+.10,vaga=MEIA+(r.estac||.10),bordas=[t0,...ruas.filter(c=>c>t0&&c<t1).flatMap(c=>[c-4.6,c+4.6]),t1]
      for(let i=0;i<bordas.length;i+=2){
        const p=bordas[i],q=bordas[i+1],m=r.estac?7.5:0
        if(k===4&&p<TUNEL[1]&&q>TUNEL[0]){/* o túnel tem calçada própria */}
        reto(k,p,q,s*vaga,s*(F+3),1,CALCADA)
        if(m){
          reto(k,p,p+m,s*beira,s*vaga,1,CALCADA);reto(k,q-m,q,s*beira,s*vaga,1,CALCADA);reto(k,p+m,q-m,s*(MEIA-.05),s*vaga,0,RUA)
          guia([no(k,p,s*F),no(k,p,s*beira),no(k,p+m,s*beira),no(k,p+m,s*vaga),no(k,q-m,s*vaga),no(k,q-m,s*beira),no(k,q,s*beira),no(k,q,s*F)],-s)
          estaciona(k,s,p+m,q-m)
        }else guia([no(k,p,s*F),no(k,p,s*beira),no(k,q,s*beira),no(k,q,s*F)],-s)
      }
      for(const c of ruas)if(c>t0&&c<t1)travessa(k,s,c)
    }
    if(k<5)for(const c of ruas)if(c>t0&&c<t1)faixaDePedestre(k,c)
  })

  // Carros parados na vaga, quase encostados: são eles que a gente raspa quando erra.
  function estaciona(k,s,p,q){
    const a=random(round(p*7+s*31)),l=s*(MEIA+R[k].estac/2+.16)
    for(let t=p+3;t<q-2.4;t+=5.35+a()*.9){
      if(a()<.10||k===4&&t>TUNEL[0]-7&&t<TUNEL[1]+7)continue
      const [x,z]=no(k,t,l+(a()-.5)*.14),taxi=a()<.16
      const qual=floor(a()*(taxi?2:3));coisa('carro'+qual,x,z,RUA,-R[k].a+(a()-.5)*.03,{tinta:taxi?[.95,.60,.07]:um(a,[[.13,.14,.16],[.36,.38,.41],[.62,.63,.64],[.17,.23,.33],[.33,.09,.10],[.76,.75,.72],[.13,.24,.21],[.46,.44,.40]])})
      if(taxi)coisa('taxi',x,z,RUA,-R[k].a,{modelo:qual})
    }
  }
  // Rua que cruza: asfalto que some na névoa, barreira na boca e fila de carro esperando atrás.
  function travessa(k,s,c){
    const r=R[k],F=r.frente,a=random(round(c*13+s*5)),fundo=F+150,lado=R[k].a+(s>0?PI/2:-PI/2)
    reto(k,c-4.6,c+4.6,s*(MEIA-.05),s*fundo,0,RUA)
    for(const [p,q] of [[c-7.4,c-4.6],[c+4.6,c+7.4]])reto(k,p,q,s*(F+3),s*fundo,1,CALCADA)
    guia([no(k,c-4.6,s*F),no(k,c-4.6,s*fundo)],-s);guia([no(k,c+4.6,s*F),no(k,c+4.6,s*fundo)],s)
    // Faixa de pedestre da travessa.
    for(let t=c-3.9;t<c+4.1;t+=1.05)em(...no(k,t,s*F)).pintura.push({y:RUA,forca:.85,p:[no(k,t,s*(MEIA+r.estac+.6)),no(k,t,s*(MEIA+r.estac+3.4)),no(k,t+.45,s*(MEIA+r.estac+3.4)),no(k,t+.45,s*(MEIA+r.estac+.6))]})
    // No fundo da rua, um prédio alto fecha a vista.
    const [fx,fz]=no(k,c,s*(F+128));predio(a,fx,fz,giroFrente(k,s),26,24,a()<.5?'pedra':'vidro',{andares:12+floor(a()*16),terreo:-1})
    // Barreira da polícia: blocos de concreto, cavaletes e cones.
    const boca=MEIA+(r.estac?1.3:1.0)
    for(let i=-2;i<=2;i++){const [x,z]=no(k,c+i*2.02,s*(boca+(i%2?.18:0)));coisa('bloco',x,z,RUA,-r.a+PI/2+(a()-.5)*.05)}
    for(const i of [-1.4,1.5]){const [x,z]=no(k,c+i,s*(boca+1.5));coisa('cavalete',x,z,RUA,giroFrente(k,s)+(a()-.5)*.2)}
    for(const i of [-3.6,-.2,3.4]){const [x,z]=no(k,c+i,s*(boca+.95+a()*.5));coisa('cone',x,z,RUA,a()*6)}
    // Quem ficou preso atrás do bloqueio, de farol aceso.
    let l=F+2.2
    for(let i=0;i<4;i++){
      if(i&&a()<.25){l+=6;continue}
      const taxi=a()<.6,[x,z]=no(k,c+(i%2?1.9:-1.7)*(a()<.8?1:-1),s*l),g=-(R[k].a+(s>0?-PI/2:PI/2))
      const qual=floor(a()*2);coisa('carro'+qual,x,z,RUA,g,{tinta:taxi?[.95,.60,.07]:um(a,[[.12,.13,.15],[.5,.5,.52],[.2,.24,.32],[.3,.09,.09]])})
      if(taxi)coisa('taxi',x,z,RUA,g,{modelo:qual})
      if(!i||a()<.6){coisa('farois',x,z,RUA,g);const [fx,fz]=no(k,c,s*(l-5));if(!i)luz(fx,fz,COTA+.7,8,[1,.93,.80],.5)}
      l+=5.6+a()*1.5
    }
    // Semáforo depois do cruzamento, com o braço por cima da pista.
    if(k!==2){const [x,z]=no(k,c+6.1,s*(MEIA+.95));coisa('semaforo',x,z,CALCADA,-r.a+(s>0?0:PI));const [gx,gz]=no(k,c+6,s*3.6);luz(gx,gz,COTA+5.6,8,[.10,1,.62],.55)}
    {const [x,z]=no(k,c-6.0,s*(MEIA+(k===2?2.2:1.05)));coisa('placas',x,z,CALCADA,-r.a+(s>0?0:PI))}
    if(a()<.30){const [x,z]=no(k,c+(a()<.5?-9:9),s*(MEIA+r.estac+1.6));coisa('metro',x,z,CALCADA,-r.a+(s>0?0:PI))}
    if(a()<.55){const [x,z]=no(k,c+(a()-.5)*3,s*(MEIA+r.estac*.5+3.4));em(x,z).vapor.push({x,y:RUA+.05,z,escala:1+a()*.5});coisa('bueiro',x,z,RUA+.012,0)}
    else if(r.estac&&a()<.6){const [x,z]=no(k,c+5.9,s*(MEIA+2.1));coisa('chamine',x,z,CALCADA,0);em(x,z).vapor.push({x,y:CALCADA+2.9,z,escala:1.25})}
  }
  function faixaDePedestre(k,c){
    for(const [p,q] of [[c-8.9,c-5.9],[c+5.7,c+8.7]])for(let l=-MEIA+.45;l<MEIA-.6;l+=1.06)pinta(k,p,q,l,l+.5,.9)
    pinta(k,c-10.6,c-10.1,-MEIA+.3,MEIA-.3,.9)
  }

  // ---------------------------------------------------------------- esquinas
  for(let k=0;k<5;k++){
    const r=R[k],p=R[k+1],so=-LADOS[k],si=LADOS[k],F=r.frente,G=p.frente,d0=r.d1-FORA,d1=p.d0+FORA,a=random(700+k*37)
    // Dentro da curva: um prédio só, de quina arredondada, feito de fatias que acompanham a guia.
    const est={avenida:'pedra',rua:'tijolo',viaduto:'tijolo',praca:'vidro',torres:'pedra'}[r.tipo],n=[14,11,12,20,22][k],tinta=um(a,est==='pedra'?pedras:pardos),fach=est==='pedra'?1:est==='vidro'?2:3
    const linha=d=>{const m=min(1,max(0,min(d-d0,d1-d)/30));return pave(d)+(d<(d0+d1)/2?r.estac+r.calc:p.estac+p.calc)*(1-m)+4.6*m}
    const pts=[];for(let d=d0;d<=d1+.01;d+=3)pts.push([d,...roadPoint(d,si*(pave(d)+.10),0,v).toArray().filter((_,i)=>i!==1)])
    const beira=pts.map(q=>[q[1],q[2]]),dentro=pts.map(([d])=>{const q=roadPoint(d,si*(linha(d)+2.4),0,v);return [q.x,q.z]})
    for(let i=1;i<beira.length;i++)chao(em(...beira[i]),1,CALCADA,beira[i-1],beira[i],dentro[i],dentro[i-1])
    guia(beira,-si)
    const terreo=k===4?1:0,cor=est==='pedra'?tinta.map(c=>c*.5):[.14,.13,.12],ns=11
    for(let i=0;i<ns;i++){
      const da=d0-2+(d1-d0+4)*i/ns,db=d0-2+(d1-d0+4)*(i+1)/ns,A=roadPoint(da,si*linha(da),0,v).clone(),B=roadPoint(db,si*linha(db),0,v).clone()
      const w=Math.hypot(A.x-B.x,A.z-B.z),x=(A.x+B.x)/2,z=(A.z+B.z)/2,dm=(da+db)/2,c=roadPoint(dm,0,0,v)
      // A frente olha pro eixo da rua, perpendicular à corda.
      let tx=(B.x-A.x)/w,tz=(B.z-A.z)/w,nx=-tz,nz=tx;if((c.x-x)*nx+(c.z-z)*nz<0){nx=-nx;nz=-nz}
      const giro=Math.atan2(nx,nz),prof=17,cx=x-nx*prof/2,cz=z-nz*prof/2,alt=TERREO+n*ANDAR
      caixa(cx,cz,COTA,giro,w+.08,alt+.8,prof,{fachada:fach,terreo,base:(i*7)%12,luz:.52,tinta,sorte:.31})
      cornija(cx,cz,COTA+alt,giro,w+.3,prof,1.05,.7,cor);cornija(cx,cz,COTA+TERREO-.12,giro,w+.1,prof,.42,.24,cor)
      const nv=vaos(w+.08);for(let j=0;j<nv;j++){const q=((j+.5)/nv-.5)*w;luz(x+tx*q+nx*1.7,z+tz*q+nz*1.7,COTA+2.6,7.5,[1,.70,.40],.55)}
    }
    {const c=roadPoint((d0+d1)/2,si*(linha((d0+d1)/2)+22),0,v);if(k<3)coisa('tanque',c.x,c.z,COTA+TERREO+n*ANDAR+.6,1,{escala:1.3})}
    // Fora da curva: o pátio da esquina e, quando a rua segue, a boca dela fechada com barreira.
    const E=[];for(let d=d0;d<=d1+.01;d+=2){const q=roadPoint(d,so*(pave(d)+.10),0,v),[t,l]=proj(k,q.x,q.z);E.push({d,x:q.x,z:q.z,t,m:l*so})}
    const P=e=>[e.x,e.z],canto=(t,m)=>no(k,t,so*m),fachadaNova=tFim[k]+G+3
    if(FIM[k]==='fecha'){
      const q=[...E.map(P),no(k+1,p.d0+FORA,so*(G+3)),canto(fachadaNova,F+3),canto(d0,F+3)]
      poligono(q,1,CALCADA);guia(E.map(P),-so)
    }else{
      let im=0;E.forEach((e,i)=>{if(e.m>E[im].m)im=i})
      const lc=E[im].m+.05,ij=E.findIndex((e,i)=>i>im&&e.m<-lc),longe=tFim[k]+262
      poligono([...E.slice(0,im+1).map(P),canto(longe,lc),canto(longe,F+3),canto(d0,F+3)],1,CALCADA)
      poligono([...E.slice(im,ij+1).map(P),canto(longe,-lc),canto(longe,lc)],0,RUA)
      poligono([...E.slice(ij).map(P),no(k+1,p.d0+FORA,so*(G+3)),canto(fachadaNova,-lc)],1,CALCADA)
      reto(k,fachadaNova,longe,-so*(F+3),-so*lc,1,CALCADA)
      guia(E.slice(0,im+1).map(P).concat([canto(longe,lc)]),-so);guia(E.slice(ij).map(P),-so);guia([canto(longe,-lc),P(E[ij])],-so)
      // Fila do lado de lá da rua que segue, e a torre que fecha a avenida.
      fila(k,-so,fachadaNova+19,longe,F,0,9000+k);fila(k,-so,fachadaNova+40,longe,F+30,1,9100+k)
      const [tx,tz]=no(k,longe+6,0),b=random(9200+k)
      predio(b,tx,tz,-r.a,2*F+16,34,k===4?'vidro':'deco',{andares:[44,30,26,0,46][k],terreo:-1,semTeste:true,tinta:k===4?[.6,.68,.76]:[.95,.92,.88],luz:.42})
      // Blocos e setas acompanhando a borda da pista, dizendo pra que lado vira.
      let ult=-9,j=0
      for(let i=im;i<=ij;i++){
        const e=E[i];if(e.d-ult<2.1)continue;ult=e.d
        const g=-heading(e.d),[ax,az]=[so*cos(heading(e.d)),so*sin(heading(e.d))]
        coisa('bloco',e.x+ax*.75,e.z+az*.75,RUA,g+PI/2)
        if(j++%4===1)coisa(LADOS[k]>0?'setaD':'setaE',e.x+ax*1.9,e.z+az*1.9,RUA,-r.a)
      }
      for(const [t,m] of [[16,-2.6],[22,2.4],[30,-3],[38,1.6]]){const [x,z]=canto(E[ij].t+t,m),taxi=a()<.6,qual=floor(a()*2);coisa('carro'+qual,x,z,RUA,-r.a+PI,{tinta:taxi?[.95,.60,.07]:[.2,.22,.26]});if(taxi)coisa('taxi',x,z,RUA,-r.a+PI,{modelo:qual});coisa('farois',x,z,RUA,-r.a+PI)}
      {const [x,z]=canto(E[ij].t+9,0);luz(x,z,COTA+.7,10,[1,.93,.8],.6);em(x,z).vapor.push({x,y:RUA,z,escala:1.7})}
      // Semáforos pendurados na boca da esquina.
      for(const m of [lc+.9,-lc-.9]){const [x,z]=canto(E[ij].t+4,m);coisa('semaforo',x,z,CALCADA,-r.a+(m*so>0?0:PI))}
    }
    // Pátio: árvores, entrada do metrô, banca.
    const meio=E.filter(e=>e.d>(d0+d1)/2&&e.d<d1-6)
    for(const [i,e] of meio.entries())if(i%4===1){
      const h=heading(e.d),x=e.x+so*cos(h)*3.2,z=e.z+so*sin(h)*3.2,q=perto.acha(x,z)
      if(q.borda>2.4&&livreDePredio(x,z))coisa(i%8===1?'arvore':'canteiro',x,z,CALCADA,a()*6,{escala:i%8===1?1.1:1,tinta:[.9,.95,.85]})
    }
    const e=meio[floor(meio.length*.35)]
    if(e){const h=heading(e.d),x=e.x+so*cos(h)*7.5,z=e.z+so*sin(h)*7.5;if(livreDePredio(x,z)){coisa('metro',x,z,CALCADA,-h);luz(x,z,COTA+2.6,7,[.45,1,.62],.35)}}
  }
  function livreDePredio(x,z){
    for(const o of corredores){const [t,l]=proj(o.k,x,z);if(t>o.t0&&t<o.t1&&abs(l)<o.meia-4)return false}
    const i=indice(x,z)
    for(let j=i-1;j<=i+1;j++)for(const b of baldes.get(j)?.predios??[]){
      if(b.y>COTA+2)continue
      const c=cos(b.giro),s=sin(b.giro),dx=x-b.x,dz=z-b.z
      if(abs(dx*c-dz*s)<b.larg/2+1.6&&abs(dx*s+dz*c)<b.prof/2+1.6)return false
    }
    return true
  }
  // ---------------------------------------------------------------- lugares únicos
  {
    // A torre que engole a avenida: embasamento de lado a lado, túnel no meio, corpo escalonado e coroa de cobre.
    const k=4,g=-R[k].a,[t0,t1]=TUNEL,m=(t0+t1)/2,L=t1-t0,pod=TERREO+8*ANDAR,tinta=[1,.97,.92],w=27
    const cx=(l,t,larg,prof,y,alt,o)=>{const [x,z]=no(k,t,l);caixa(x,z,y,g,larg,alt,prof,{fachada:1,luz:.42,tinta,sorte:.12,...o})}
    for(const s of [-1,1]){cx(s*(9.9+w/2),m,w,L,COTA,pod,{terreo:1,base:2});const [x,z]=no(k,m,s*(9.9+w/2));cornija(x,z,COTA+TERREO-.12,g,w,L,.42,.24,[.5,.48,.44])}
    em(...no(k,m,0)).predios.push({...em(...no(k,m,s0())).predios.at(-1),x:no(k,m,0)[0],z:no(k,m,0)[1],y:COTA+14.4,larg:20,alt:pod-14.4,prof:L-.2,terreo:-1,alto:true})
    const [x,z]=no(k,m,0);cornija(x,z,COTA+pod-.3,g,20+2*w,L,1.4,.9,[.46,.44,.40])
    cx(0,m,56,L-26,COTA+pod-.2,16*ANDAR);cornija(x,z,COTA+pod+16*ANDAR-.4,g,56,L-26,.9,.5,[.46,.44,.40])
    cx(0,m,40,62,COTA+pod+16*ANDAR-.3,12*ANDAR);cornija(x,z,COTA+pod+28*ANDAR-.6,g,40,62,.9,.5,[.46,.44,.40])
    cx(0,m,27,40,COTA+pod+28*ANDAR-.4,9*ANDAR);cornija(x,z,COTA+pod+37*ANDAR-.7,g,27,40,.9,.5,[.46,.44,.40])
    coisa('coroa',x,z,COTA+pod+37*ANDAR-.4,g,{escala:2.7})
  }
  function s0(){return 9.9+27/2}
  {
    // O painel da ESCALA fecha a vista da praça, de frente pra quem vem. Outro, menor, no fim da primeira rua.
    const q=no(3,tFim[3]+R[4].frente-.35,0);painel(...q,COTA+19,-R[3].a,28,4,{forca:1,longe:9,raio:20,brilho:1.15})
    for(const [l,c,y,w] of [[-22,2,14.6,12],[22,5,14.8,12],[-22,1,22.5,12],[22,0,22.8,12]]){const p=no(3,tFim[3]+R[4].frente-.35,l);if(livreDePredio(...no(3,tFim[3]+R[4].frente-6,l)))painel(...p,COTA+y,-R[3].a,w,c,{forca:.5})}
  }
  // Outra margem, depois da ponte: galpões baixos.
  for(const s of [-1,1])for(const [l0,f] of [[19,0],[52,1]])fila(5,s,MARGEM+70,MARGEM+720,l0,f,8000+s*10+f,'margem')

  return {baldes,R,no,proj,tFim,tIni,perto,livre,giroFrente,coisa,luz,predio,caixa,cornija,em,livreDePredio,vazio:novo()}
}
