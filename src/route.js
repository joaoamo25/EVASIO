import {Vector3, MathUtils} from 'three'
export const {clamp,lerp}=MathUtils
export const mix=lerp
export const TAU=Math.PI*2
// A estrada em si é trocável: tracaEstrada(ficha) redesenha tudo e estes nomes passam a valer pra nova.
// Sem ficha vale a serra da base, intacta. PAVE = meia largura do piso, RAIL = onde fica a barreira.
export const CHUNK=80
export let LENGTH=24000, STAGE=4000, PAVE=4.25, RAIL=4.68
export let sections=[
  {name:'Lago di Sera',label:'Lakeside',start:0},
  {name:'Bosco Verde',label:'Old forest',start:4000},
  {name:'San Luca',label:'The villages',start:8000},
  {name:'Val di Rocca',label:'Upper valley',start:12000},
  {name:'Passo delle Aquile',label:'Mountain pass',start:16000},
  {name:'Costa d’Oro',label:'Sunset coast',start:20000}
]
export let finishName='Punta Stella'
export let tunnels=[[1472,1648],[5352,5512],[7112,7352],[10400,10560],[12912,13128],[14800,14944],[16312,16720],[19040,19144],[21136,21336],[22960,23152]]
export let bridges=[[712,1032],[2896,3128],[5896,6080],[8936,9312],[11304,11576],[14104,14456],[17832,18144],[19712,19928],[20600,20976],[22520,22704],[23592,23792]]
export let towns=[[2096,2392],[3248,3520],[7792,8544],[9632,9920],[10720,11112],[12128,12400],[15304,15648],[18640,18840],[21456,21920],[23232,23472]]
export let creeks=[[3720,4676],[4968,5264]]
export let forests=[[185,593],[1100,1440],[1730,1920],[2512,2776],[3696,5312],[5528,5856],[6224,7056],[7384,7624],[9440,9592],[11592,11960],[12600,12880],[13296,13904],[15016,15208],[15920,16200],[18360,18592],[19360,19648],[22064,22416]]
export const ranges=(d,arr,pad=0)=>{
  for(let i=0;i<arr.length;i++){
    const a=arr[i]
    if(d<a[0]-pad)return null
    if(d<=a[1]+pad)return a
  }
  return null
}
export function smooth(a,b,x){
  const f=clamp((x-a)/(b-a),0,1)
  return f*f*(3-2*f)
}
export function blend(d,list,pad){
  const m=ranges(d,list,pad)
  return m?smooth(-pad,0,Math.min(d-m[0],m[1]-d)):0
}
export function random(seed){
  let x=seed|0
  return ()=>{
    x=x+0x6d2b79f5|0
    let t=Math.imul(x^x>>>15,1|x)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
function hash(i){
  let k=Math.imul(i^0x51b7028f,0x68e31da4)
  k=Math.imul(k^(k>>>14),0x1b56c4e9)
  return ((k^k>>>13)>>>0)/2147483648-1
}
export function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),fx=smooth(0,1,x-i),fz=smooth(0,1,z-j)
  const k=i+j*9311
  return mix(mix(hash(k),hash(k+1),fx),mix(hash(k+9311),hash(k+9312),fx),fz)
}
export const stageAt=d=>clamp(Math.floor(d/STAGE),0,sections.length-1)
export function timeStr(t){
  if(!(t>=0)||!Number.isFinite(t))return '–:––.–––'
  const ms=Math.floor(t*1000+1e-6)
  return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
// All world queries share the same arc length table. Positive offset is the uphill shoulder.
const pad=1600
let size,X,Z,Y,A,K,S,B,W=null
function allocate(){
  size=LENGTH+pad*2+10
  ;[X,Z,Y,A,K,S,B]=Array.from({length:7},()=>new Float64Array(size))
}
allocate()
const elevation=[
  [-1700,48],[-200,68],[0,62],[181,55],[530,61],[1130,85],[1600,67],[2270,34],[2690,25],[2970,39],[3500,20],[4040,38],
  [4700,71],[4960,68],[5540,95],[5910,121],[6400,99],[6760,103],[7350,57],[7800,26],[8400,11],[8750,24],[9170,29],[9610,18],[10106,36],[10740,62],[11060,65],[11450,88],[11720,79],[12410,117],
  [13190,174],[13600,185],[14180,217],[14600,198],[15500,267],[15940,289],[16380,322],[16700,338],[17440,354],[18000,326],[18300,301],[18880,278],[19400,242],[19770,214],[20100,222],[20600,184],[21030,163],[21440,135],[22040,119],[22540,83],[23010,75],[23400,47],[23870,58],[24180,65],[25700,72]
]
function sampleSpline(points,d,i){
  const [a,y]=points[i], [b,t]=points[i+1], [c,r]=points[Math.max(0,i-1)], [e,q]=points[Math.min(i+2,points.length-1)]
  const f=(d-a)/(b-a)
  const m0=(t-r)*(b-a)/(b-c),m1=(q-y)*(b-a)/(e-a)
  return mix(y,t,f*f*(3-2*f))+f*(1-f)*((1-f)*m0-f*m1)
}
const initHeading=[[-1700,0],[-440,-.16],[-189,.31],[-76,-.028],[-12,-.009],[5,.007],[73,.395],[105,.48],[190,-.281],[235,-.336],[317,.385],[376,.416],[468,-.174],[552,-.465],[661,.199],[721,.192],[851,-.354],[999,-.196]]
function buildPath(){
  const nodes=initHeading.slice()
  const rng=random(0xd66e21)
  let d=999,a=-.196
  while(d<LENGTH+pad+20){
    const sec=stageAt(d)
    const twist=[.9,.93,.84,1.04,1.16,.90][sec]
    const b=rng()>.73?a*.48+(rng()-.5)*.51:-Math.sign(a||1)*(.15+rng()*.57)*twist
    const span=Math.max(Math.abs(a-b)*[118,107,132,100,86,111][sec],(74+rng()**2*125)/twist)
    d+=span
    nodes.push([d,b]);a=b
    if(rng()<.21){
      d+=28+26*rng()
      a*=.945; nodes.push([d,a])
    }
  }
  let gi=0,hi=0
  for(let i=0;i<size;i++){
    const d=i-pad
    while(d>nodes[gi+1][0])gi++
    while(d>elevation[hi+1][0])hi++
    A[i]=sampleSpline(nodes,d,gi)
    Y[i]=sampleSpline(elevation,d,hi)+1.55*Math.sin(.019*d+.16)+.8*Math.sin(.0083*d+.51)+.117*Math.sin(d*.047)
    if(i>0){
      const theta=(A[i-1]+A[i])*.5
      const len=Math.sqrt(1-(Y[i]-Y[i-1])**2)
      X[i]=X[i-1]+Math.sin(theta)*len;Z[i]=Z[i-1]-Math.cos(theta)*len
    }
  }
  finishPath()
}
function finishPath(){
  for(let i=1;i<size-1;i++){
    S[i]=(Y[i+1]-Y[i-1])*.5
    K[i]=(A[i+1]-A[i-1])*.5
    B[i]=clamp((A[Math.min(size-1,i+15)]-A[Math.max(0,i-15)])*-.114,-.065,.065)
  }
  const ox=X[pad],oz=Z[pad]
  for(let i=0;i<size;i++){X[i]-=ox;Z[i]-=oz}
}
buildPath()
const get=(data,d)=>{const a=clamp(d+pad,1,size-3),i=Math.floor(a);return mix(data[i],data[i+1],a-i)}
export const heading=d=>get(A,d), grade=d=>get(S,d), altitude=d=>get(Y,d), curve=d=>get(K,d), bank=d=>get(B,d)
export function roadPoint(d,l=0,h=0,target=new Vector3()){
  const a=heading(d)
  return target.set(get(X,d)+l*Math.cos(a),get(Y,d)+h+l*bank(d),get(Z,d)+l*Math.sin(a))
}
export function direction(d,target=new Vector3()){
  const a=heading(d)
  return target.set(Math.sin(a),grade(d),-Math.cos(a)).normalize()
}
export function sidePoint(d,l,h=0,target=new Vector3()){
  if(!serra)return roadPoint(d,l,h,target)
  const limited=clamp(l,-32,32)
  roadPoint(d,limited,h,target)
  target.x+=l-limited
  return target
}
export const creekExtent=d=>blend(d,creeks,31)
export const creekWidth=d=>10.84+1.38*noise(d*.034,932)+.516*noise(d*.093,388)
// Sample the longitudinal profile through a monotone warp. Closely
// spaced contours form little pools and rapids without reversing the flow.
export const creekHead=d=>altitude(d+1.538*Math.sin(.45*d)+.171*Math.sin(1.34*d))-.388+bank(d)*5.25
// Uneven banks left by the plough. Their height also controls the snow
// coverage in the ground material. Keep the kerbs and bridge joints clear.
export function drift(d,l){
  if(!serra||d<16732||d>18344)return 0
  const width=Math.abs(l)
  if(width<4.53||width>8.38)return 0
  const verge=smooth(4.53,5.25,width)*(1-smooth(5.41,8.38,width))
  const line=smooth(16732,16926,d)*(1-smooth(17980,18344,d))*(1-blend(d,bridges,35))
  const pile=noise(d*.056,Math.sign(l)*8+.047*width)+.313*noise(d*.311,l*.651)
  return (.023+.287*smooth(-.223,.794,pile))*line*verge
}
export function terrainHeight(d,l){
  if(!serra)return chao(d,l)
  if(l< -32){
    // Continue the road section down to the actual water level. The old
    // profile resumed climbing offshore and was cut off at a constant
    // offset, leaving angular yellow wedges across the mouth of a bay.
    if(l<=-166)return -7
    const edge=terrainHeight(d,-32)
    if(edge<0)return -7
    const wood=blend(d,forests,76)
    const broad=noise(d*.0082,62.59),bay=noise(d*.021,19.36)
    const span=clamp(7+Math.pow(edge,.863)*1.32+wood*18+broad*18+bay*9,13,142)
    const x=-l-32
    const along=noise(d*.052,x*.039)+.47*noise(d*.119,x*.092)
    const f=(x+smooth(0,22,x)*(along*4.32+2.35*noise(d*.155,x*.182)))/span
    const rough=(3.47*along+7.82*broad+4.31*bay+2.64*noise(d*.029,x*.031))*smooth(0,13,x)
    // Shadowed ribs alternate with lower coves. Even in heavily wooded
    // areas the outermost points meet the lake on an irregular contour.
    const rib=1.-Math.abs(noise(.034*d+x*.006,x*.032))
    // Vertical curtains at the end of a gallery used to read as straight
    // triangular ramps across the lake. Interleave a short crest, steeper
    // joint faces and a longer foot of loose stone. The surface still
    // shares its first point with the regularly spaced verge survey.
    const cap=smooth(47,108,edge)
    const fault=noise(d*.031+x*.014,104.31+x*.022)
    const offset=.107*cap*fault+.041*noise(d*.137,x*.053)
    const front=f+offset*smooth(0,.26,f)
    const scar=.221*smooth(-.04,.261,front)+.493*smooth(.192,.424,front)+
               .213*smooth(.373,.767,front)+.073*smooth(.61,.931,front)
    const fall=mix(f,scar,.802*cap*smooth(0,7,x))
    const fluting=(rib-.558)*6.7+noise(d*.162,x*.263)*2.61
    const base=rough*(1.-smooth(.78,1.08,f))
    const shoulder=smooth(0,.157,f)*(1.-smooth(.54,1.,f))
    const y0=edge*(1.-fall)+base+shoulder*(rib*7.9-6.+cap*fluting*1.72)
    return mix(clamp(y0,-7,Math.max(6,edge+3)), -7, smooth(107,134,x))
  }
  const a=Math.max(0,Math.abs(l)-PAVE)
  const rocky=(noise(d/21,l/9)+.55*noise(d/7,l/3)+.2*noise(d/2,l/1.26))*Math.min(3.1,.07+a*.128)
  const viaduct=blend(d,bridges,24)
  const village=blend(d,towns,32)
  const wood=blend(d,forests,76)
  const cliff=blend(d,tunnels,35)
  const gradeBias=bank(d)*clamp(l,-32,32)
  let height
  if(l>0){
    const strength=.87+.31*Math.cos(d*.021)+.56*noise(d/83,15)
    height=.043+Math.max(0,a-.95)*(.78+.36*strength)*Math.max(.16,strength)
    height+=rocky+.14*noise(d*.24,l*.2)
    height+=smooth(.6,10,a)*cliff*11.6
    height=mix(height,Math.max(0,a-14)*1.07+.01+rocky*.16,village)
    if(d>3686&&d<5296&&l<21){
      const ext=creekExtent(d)
      if(ext>0){
        const end=creekWidth(d)
        const channel=smooth(5.03,6.55,l)*(1-smooth(end-1.62,end+.57,l))
        const flood=creekHead(d)-altitude(d)-gradeBias-.44+rocky*.212
        const rise=.113+Math.max(0,l-end)*(.87+strength*.722)+rocky*.678
        const slope=mix(rise,height,smooth(end+2.35,20.,l))
        height=mix(height,mix(slope,flood,channel),ext*smooth(4.93,5.51,l))
      }
    }
  }else{
    const slope=1.09+.35*noise(d*.009,52)
    height=.01-Math.max(0,a-1.11)*slope+rocky
    height=mix(height,Math.max(0,a-1.32)*(.35+noise(d*.019,42)*.32)+rocky*1.29,wood*.98)
    height=mix(height,.01+rocky*.11-Math.max(0,a-14)*1.17,village*.78)
    height=mix(height,Math.max(0,a-.33)*1.41+rocky+11*smooth(.8,8,a),cliff)
  }
  const y=altitude(d)+gradeBias-.038+smooth(0,.84,a)*height+drift(d,l)
  // The cut under a bridge is full width beneath the deck. Farther
  // out, gullies meet it at oblique angles. Keep the abutments fixed.
  const west=smooth(10,32,-l)
  let notch=viaduct
  if(west&&ranges(d,bridges,56)){
    const swale=blend(d,bridges,39+12*noise(d*.038,l*.147))
    notch=mix(viaduct,swale,west)
  }
  let final=mix(y,Math.min(-3,y-51),notch)
  if(l>25){
    const p=sidePoint(d,l)
    const n=noise(p.x*.006,p.z*.006)
    const far=altitude(d)+10+Math.min(126,l*.433)*(.68+.56*n)+noise(d*.019,l*.052)*6
    final=mix(final,far,smooth(25,84,l))
  }
  if(l< -29)final-=(-(l+29)/54)*Math.max(0,final+5)*.81
  return final
}
export function groundPoint(d,l,h=0){
  const v=sidePoint(d,l);v.y=terrainHeight(d,l)+h
  return v
}
export function tunnelShade(d){
  const m=ranges(d,tunnels,9)
  return m?smooth(-7,9,Math.min(d-m[0],m[1]-d)):0
}


// ---------------------------------------------------------------- mapas novos
// serra: true enquanto a estrada é a da base. Os módulos do jogo que têm posição fixa dela consultam isto.
export let serra=true
// O que muda no carro e na poeira. aderencia 1 = asfalto. aspereza 1 = asfalto. poeira 0 a 1.
const asfalto={tipo:'asfalto',aderencia:1,aspereza:1,poeira:0,corPoeira:[.42,.33,.24]}
export let piso=asfalto
// Centro de cada faixa, em metros a partir do eixo. ida = mão do jogador (positivo é a direita).
const mao={ida:[2.021],volta:[-2.021]}
export let faixas=mao
// Sons de fundo e folhas soltas, de 0 a 1.
const quieto={mar:0,vento:.25,mata:0,folhas:0}
export let ambiente=quieto
// Guia da calçada, em metros (0 = sem guia). Pedaço de carro batido apoia nela.
export let guia=.124
const original={LENGTH,STAGE,PAVE,RAIL,sections,finishName,tunnels,bridges,towns,creeks,forests}
let chao=chaoRaso
// Meia largura do piso e posição da barreira no metro d. Na serra a largura é uma só.
export const pave=d=>W?get(W,d):PAVE
export const barreira=d=>pave(d)+RAIL-PAVE
function chaoRaso(d,l){
  const fora=Math.max(0,Math.abs(l)-pave(d))
  return altitude(d)+bank(d)*clamp(l,-pave(d)-4,pave(d)+4)-.04-.05*Math.min(1,fora)
}
// O terreno do mapa se registra aqui: (d,l) -> altura do chão. Fragmento de batida e eco usam.
export function defineChao(f){chao=f||chaoRaso}

// Média móvel dupla: entra e sai da curva aos poucos, sem mudar o ângulo total.
function suaviza(v,raio){
  for(let volta=0;volta<2;volta++){
    const c=new Float64Array(v.length+1)
    for(let i=0;i<v.length;i++)c[i+1]=c[i]+v[i]
    for(let i=0;i<v.length;i++){
      const a=Math.max(0,i-raio),b=Math.min(v.length-1,i+raio)
      v[i]=(c[b+1]-c[a])/(b-a+1)
    }
  }
  return v
}
// trechos: [{m, curva (graus, + direita), subida (% , + sobe), largura (m, opcional)}]
function porTrechos(e){
  const k=new Float64Array(size),g=new Float64Array(size),w=new Float64Array(size).fill(PAVE*2)
  let i=pad,algumaLargura=false
  for(const t of e.trechos){
    const n=Math.max(1,Math.round(t.m)),passo=(t.curva||0)*Math.PI/180/n
    for(let j=0;j<n&&i<size;j++,i++){
      k[i]=passo;g[i]=(t.subida||0)/100
      if(t.largura){w[i]=t.largura;algumaLargura=true}
    }
  }
  suaviza(k,e.suaveCurva??16);suaviza(g,e.suaveSubida??40)
  A[pad]=(e.rumo||0)*Math.PI/180
  for(let j=pad+1;j<size;j++)A[j]=A[j-1]+(k[j]+k[j-1])*.5
  for(let j=pad-1;j>=0;j--)A[j]=A[j+1]-(k[j]+k[j+1])*.5
  Y[pad]=e.altura??20
  for(let j=pad+1;j<size;j++)Y[j]=Y[j-1]+(g[j]+g[j-1])*.5
  for(let j=pad-1;j>=0;j--)Y[j]=Y[j+1]-(g[j]+g[j+1])*.5
  if(algumaLargura){suaviza(w,18);W=w.map(v=>v/2)}
}
// pontos: [[x, z, y, largura?], ...] em metros. O carro sai do primeiro rumo ao segundo. -z é o norte.
function porPontos(e){
  const p=e.pontos,n=p.length,lista=[]
  const pt=i=>i<0?p[0].map((v,k)=>2*v-(p[1][k]??v)):i>=n?p[n-1].map((v,k)=>2*v-(p[n-2][k]??v)):p[i]
  const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
  for(let i=0;i<n-1;i++){
    const q=[pt(i-1),pt(i),pt(i+1),pt(i+2)],passos=Math.max(8,Math.ceil(Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1])))
    for(let j=0;j<passos;j++)lista.push([0,1,2,3].map(k=>cr(...q.map(v=>v[k]??(k===3?PAVE*2:0)),j/passos)))
  }
  lista.push([0,1,2,3].map(k=>p[n-1][k]??(k===3?PAVE*2:0)))
  let arco=0,j=1
  const s=[0];for(let i=1;i<lista.length;i++)s.push(s[i-1]+Math.hypot(...[0,1,2].map(k=>lista[i][k]-lista[i-1][k])))
  let antes
  const w=new Float64Array(size).fill(PAVE*2)
  for(let i=pad;i<size;i++,arco++){
    while(j<s.length-1&&s[j]<arco)j++
    const t=clamp((arco-s[j-1])/Math.max(1e-6,s[j]-s[j-1]),0,1),a=lista[j-1],b=lista[j]
    let h=Math.atan2(b[0]-a[0],-(b[1]-a[1]))
    if(antes!=null){while(h-antes>Math.PI)h-=TAU;while(h-antes<-Math.PI)h+=TAU}
    A[i]=antes=h;Y[i]=mix(a[2],b[2],t);w[i]=mix(a[3],b[3],t)
  }
  for(let i=0;i<pad;i++){A[i]=A[pad];Y[i]=Y[pad];w[i]=w[pad]}
  suaviza(A,e.suaveCurva??8);suaviza(Y,e.suaveSubida??30)
  if(p.some(v=>v.length>3)){suaviza(w,18);W=w.map(v=>v/2)}
}
export function tracaEstrada(e){
  W=null;chao=chaoRaso
  if(!e){
    ({LENGTH,STAGE,PAVE,RAIL,sections,finishName,tunnels,bridges,towns,creeks,forests}=original)
    serra=true;piso=asfalto;faixas=mao;ambiente=quieto;guia=.124
    allocate();buildPath()
    return
  }
  serra=false
  const f=e.faixas||{},larg=f.largura??3.5,meio=(f.canteiro??0)/2
  const lista=(v,lado,outra)=>Array.isArray(v)?v.slice():Array.from({length:v??1},(_,i)=>
    outra===0?(i-((v??1)-1)/2)*larg:lado*(meio+larg*(i+.5)))
  faixas={ida:lista(f.ida,1,f.volta),volta:lista(f.volta,-1)}
  const extremo=Math.max(...[...faixas.ida,...faixas.volta].map(Math.abs))+larg/2
  PAVE=e.largura?e.largura/2:extremo+(f.margem??.55)
  RAIL=PAVE+(e.acostamento??.43)
  piso={...asfalto,...(e.piso==='terra'?{tipo:'terra',aderencia:.76,aspereza:2.1,poeira:1}:e.piso==='areia'?{tipo:'areia',aderencia:.66,aspereza:1.7,poeira:.8,corPoeira:[.62,.53,.39]}:typeof e.piso==='object'?e.piso:{})}
  ambiente={...quieto,...e.ambiente}
  guia=e.guia??0
  tunnels=e.tuneis||[];bridges=[];towns=[];creeks=[];forests=[]
  const total=e.comprimento??Math.floor(e.trechos?e.trechos.reduce((a,t)=>a+t.m,0):
    e.pontos.reduce((a,p,i,v)=>i?a+Math.hypot(p[0]-v[i-1][0],p[1]-v[i-1][1],p[2]-v[i-1][2]):0,0)-5)
  LENGTH=Math.max(400,Math.round(total));STAGE=LENGTH
  sections=e.lugares?.length?e.lugares.map(p=>typeof p==='string'?{name:p,label:p,start:0}:p):[{name:e.nome||'',label:e.nome||'',start:0}]
  finishName=e.chegada||''
  allocate()
  if(e.pontos)porPontos(e);else porTrechos(e)
  for(let i=1;i<size;i++){
    const theta=(A[i-1]+A[i])*.5,subida=clamp(Y[i]-Y[i-1],-.35,.35)
    Y[i]=Y[i-1]+subida
    const len=Math.sqrt(1-subida*subida)
    X[i]=X[i-1]+Math.sin(theta)*len;Z[i]=Z[i-1]-Math.cos(theta)*len
  }
  // No traçado por pontos o mundo fica no lugar que a ficha pediu. Por trechos, a largada é (0,0).
  const [x0,z0]=e.pontos?e.pontos[0]:[0,0]
  finishPath()
  if(e.inclinacao!=null)for(let i=0;i<size;i++)B[i]*=e.inclinacao
  if(e.pontos)for(let i=0;i<size;i++){X[i]+=x0;Z[i]+=z0}
}
