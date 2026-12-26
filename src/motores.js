// O motor de cada carro da garagem, em número. Quem toca isto é a PowerUnit, em sonic-power.js. Só número: nada aqui
// toca em tela, em rede ou em arquivo. O timbre (motores-timbre.js) foi medido em gravações livres por tools/som/afina.py;
// a lista das gravações e o que veio de cada uma: docs/SOM.md.
//
//   ignicao  intervalo entre uma explosão e a outra. A soma dá um ciclo (duas voltas do virabrequim)
//   ganho    força de cada explosão, na ordem de ignição. O rotativo tem seis: três faces em cada rotor
//   lado     por qual escape ela sai (0 esquerdo, 1 direito). No V8 cruzado os lados não se alternam: daí o borbulhado
//   atraso   ms a mais até o coletor. Coletor desigual atrasa sempre os mesmos dois cilindros
//   mistura  quanto um lado vaza no outro;  bancos  quanto os dois lados soam diferentes (é isso que faz a meia ordem)
//   aspero   quanto o timbre aberto entra com giro e carga;  solto  variação de uma explosão para a outra
//   sopro    ruído de gás na ponta;  adm  peso da admissão;  ronco  ar sugado, que é ruído;  bate  peso do bloco e dos suportes;  valvula  comando e tucho
//   turbo    {peso, lag, apito:[Hz parado, Hz a mais no máximo, ganho], ar, alivio, batida:[Hz, ganho], prende}
//   estalo   {chance por segundo, forca, dura em s}: tiro no escape com o pé fora.  prende: antiatraso, a turbina não cai
//   limite   [Hz, parte do tempo sem faísca] no corte de giro
//   embolo   quanto a marcha lenta falha
//   agudo    {de, ate, forca, ar, curva}: o timbre de giro alto e em que giro ele entra. `de` igual a `ate` é troca de
//            comando de válvulas: entra de uma vez, só com o pé no motor. ar: quanto a admissão cresce junto
import {TIMBRE} from './motores-timbre.js'

const FAIXAS=49,BASE=40,PASSO=6 // curva de timbre: 49 pontos, 6 por oitava, a partir de 40 Hz
// Curva por pontos [Hz, dB], para a boca de admissão, que não dá para isolar em gravação nenhuma.
const pontos=(...p)=>Array.from({length:FAIXAS},(_,i)=>{
  const f=BASE*2**(i/PASSO)
  let k=0
  while(k<p.length-2&&f>p[k+1][0])k++
  return p[k][1]+(p[k+1][1]-p[k][1])*Math.min(1,Math.max(0,Math.log(f/p[k][0])/Math.log(p[k+1][0]/p[k][0])))
})
const V6={ignicao:[1,1,1,1,1,1],lado:[0,1,0,1,0,1]}
const SOBE={corte:7500,mistura:.7,bancos:.5,aspero:1,solto:1,sopro:1,adm:1,bate:1,valvula:.07,ronco:.6,nivel:1,lenta:1,limite:[17,.5],embolo:0,turbo:null,estalo:null,garganta:1026,camara:186,suporte:121,altura:.35,dentes:[13,17,21,24,27,30,33],
  boca:pontos([40,-24],[110,-10],[230,0],[360,-3],[620,-11],[950,-7],[1500,-15],[3000,-24],[6000,-36],[10000,-46])}
const CRUS={
  // seis contrapostos, 3,0 biturbo: os seis canos se encontram antes da ponta, ondas quase iguais, uivo limpo no alto
  s:{...V6,corte:7500,ganho:[1.03,.98,1,1.02,.97,1],mistura:.85,bancos:.4,sopro:.6,adm:.8,solto:.34,limite:[19,.42],
    agudo:{de:4600,ate:7400,forca:1.05,ar:.3,curva:pontos([40,-8],[250,-5],[600,0],[950,8],[1700,7],[2600,8],[3800,5],[7000,2],[10000,0])},
    turbo:{peso:.8,lag:9,apito:[2100,3900,.030],ar:.8,alivio:.75,batida:[13,.12]},estalo:{chance:5,forca:1.5,dura:.6}},
  // dois rotores, biturbo: duas explosões por volta, três faces por rotor. Sem válvula no cabeçote, sem batida de tucho
  shibuya:{ignicao:[1,1,1,1],ganho:[1.06,.96,1.0,1.05,.93,1.0],lado:[0,0,0,0],corte:8000,mistura:1,aspero:1.12,solto:.38,sopro:.5,adm:.6,bate:.5,valvula:.012,
    embolo:1,limite:[14,.5],garganta:1477,suporte:152,camara:217,
    agudo:{de:4500,ate:7800,forca:1,ar:.3,curva:pontos([40,-14],[150,-9],[330,1],[520,6],[900,5],[1500,9],[2300,7],[4000,2],[10000,-4])},
    turbo:{peso:1.05,lag:6.2,apito:[2400,4300,.042],ar:.9,alivio:1.5,batida:[17,.75]},estalo:{chance:6,forca:2.3,dura:.9}},
  // V6 3,5 aspirado: dois escapes compridos que quase não se falam, ronco rouco de "trompete"
  touge:{...V6,corte:6700,ganho:[1.12,.9,1.04,.92,1.08,.94],atraso:[0,.22,.05,.3,-.04,.26],mistura:.38,bancos:.45,aspero:1.1,solto:1.1,sopro:1.2,adm:1.1,
    limite:[13,.5],garganta:930,suporte:108,camara:164,
    agudo:{de:3800,ate:6300,forca:1.1,ar:.4,curva:pontos([40,-6],[220,-3],[480,1],[700,9],[1050,9],[1500,1],[2400,-2],[10000,-4])},estalo:{chance:2.5,forca:1.5,dura:.5}},
  // V8 biturbo de virabrequim cruzado: ordem 1-5-4-8-6-3-7-2. Dois tiros seguidos do mesmo lado, duas vezes por ciclo
  perua:{ignicao:[1,1,1,1,1,1,1,1],lado:[0,1,0,1,1,0,1,0],ganho:[1.18,.89,1.16,.81,.82,1.18,.89,1.06],atraso:[0,1.46,1.91,0,.94,.04,0,.41],corte:6700,mistura:.62,bancos:.42,
    aspero:.95,solto:.5,sopro:.7,adm:.7,bate:1.25,limite:[12,.5],garganta:820,suporte:88,camara:128,
    agudo:{de:3000,ate:6200,forca:1,ar:.2,curva:pontos([40,-3],[120,2],[200,5],[320,0],[520,6],[760,5],[1300,0],[3000,-3],[10000,-4])},
    turbo:{peso:.55,lag:7.5,apito:[1700,3100,.016],ar:.7,alivio:.5,batida:[11,.1]},estalo:{chance:10,forca:2.6,dura:1.2}},
  // quatro em linha turbo com antiatraso: sem o pé, a mistura queima no coletor e a turbina continua cheia
  rali80:{ignicao:[1,1,1,1],lado:[0,0,0,0],ganho:[1.25,.57,1.32,.86],atraso:[0,.85,.03,.18],mistura:1,corte:6600,aspero:1.15,solto:.8,sopro:1.2,adm:.8,bate:1.05,valvula:.09,
    limite:[9,.55],garganta:785,suporte:112,camara:150,
    agudo:{de:3400,ate:6200,forca:1,ar:.4,curva:pontos([40,-3],[200,-2],[360,4],[560,4],[900,0],[1500,8],[3000,9],[5000,3],[10000,0])},
    turbo:{peso:1.3,lag:4.6,apito:[1900,4700,.075],ar:1.25,alivio:1.2,batida:[21,1],prende:.62},estalo:{chance:13,forca:3.6,dura:1.8}},
  // V6 aspirado de três carburadores duplos: a boca de admissão fica atrás da cabeça do motorista
  cunha:{...V6,corte:7800,ganho:[1.32,.78,.92,1.28,.82,.88],atraso:[0,.3,.1,.05,.34,.06],mistura:.8,bancos:.1,aspero:1.12,solto:.32,sopro:.4,adm:2.2,ronco:.85,bate:.9,valvula:.105,
    limite:[11,.45],garganta:690,suporte:126,camara:205,
    agudo:{de:3000,ate:6600,forca:1.05,ar:1.2,curva:pontos([40,-10],[300,-5],[600,-6],[1000,10],[1700,3],[2500,12],[4400,12],[7000,6],[10000,0])},
    boca:pontos([40,-26],[120,-12],[260,-3],[430,0],[640,-7],[1050,1],[1500,-6],[2300,-3],[3200,-13],[6000,-26],[10000,-40]),estalo:{chance:5,forca:1.9,dura:.7}},
  // V6 aspirado de giro alto: perto de 5.800 rpm o comando passa para o perfil bravo
  central:{...V6,corte:8000,ganho:[1.02,.99,1.01,.98,1.02,.98],mistura:.62,bancos:.1,aspero:1,solto:.22,sopro:.35,adm:.9,ronco:.4,bate:.85,valvula:.06,
    limite:[21,.45],garganta:1240,suporte:133,camara:212,
    agudo:{de:5800,ate:5800,forca:1.24,ar:1.15,curva:pontos([40,-3],[300,-2],[640,5],[1000,6],[1500,3],[2100,10],[3200,10],[5000,5],[10000,2])},
    boca:pontos([40,-28],[130,-14],[300,-4],[480,0],[760,-6],[1250,-2],[1900,-6],[2700,-4],[4200,-16],[7000,-28],[10000,-40])},
  // quatro contrapostos turbo: um par de cilindros tem o coletor bem mais comprido. A ordem fica torta e o ronco borbulha
  sedan_rali:{ignicao:[1,1,1,1],lado:[0,0,1,1],ganho:[1.16,1.02,.86,.96],atraso:[0,.12,1.75,1.55],mistura:1,corte:7200,aspero:.95,solto:1.1,sopro:1,adm:.7,bate:1.2,
    limite:[12,.5],garganta:860,suporte:94,camara:140,
    agudo:{de:3300,ate:6400,forca:1,ar:.2,curva:pontos([40,-3],[150,0],[250,5],[430,6],[700,1],[1300,-2],[3000,-2],[10000,-4])},
    turbo:{peso:1.05,lag:4.9,apito:[2000,4100,.036],ar:1,alivio:1.7,batida:[15,.45]},estalo:{chance:5,forca:2.1,dura:.8}},
  // V8 americano grande, de patrulha: comando manso, abafador comprido
  viatura:{ignicao:[1,1,1,1,1,1,1,1],lado:[0,0,1,0,1,1,0,1],ganho:[1.08,.92,1.05,.95,1.02,.9,1.06,1.02],atraso:[0,.3,.12,.5,.05,.42,.2,.36],corte:6100,mistura:.55,bancos:.8,
    aspero:.8,solto:1.1,sopro:.9,adm:.65,bate:1.3,embolo:.18,limite:[9,.5],garganta:700,suporte:82,camara:118},
}
// Os três primeiros números são dos motores do jogo original (o 1 e o 2 ainda andam no trânsito e no modo corrida).
export const ANTIGOS=3
const ordem=Object.keys(CRUS)
// Quem tem trechos gravados em public/som. O touge não tem: a única gravação livre do motor dele traz pneu cantando.
export const gravados=new Set(['s','shibuya','perua','rali80','cunha','central','sedan_rali'])
const antigo={falco:1,strale:2}
export const motorDe=id=>antigo[id]??(ordem.includes(id)?ANTIGOS+ordem.indexOf(id):ANTIGOS)
export const motores=ordem.map(id=>({...SOBE,...CRUS[id],...TIMBRE[id],nome:id}))

// ---- da curva para a pressão: uma explosão curta que, tocada em fila, devolve o timbre medido (fase mínima)
const giros=new Map()
function fft(re,im,inversa){
  const n=re.length
  let g=giros.get(n)
  if(!g){
    g=[new Float64Array(n/2),new Float64Array(n/2)]
    for(let k=0;k<n/2;k++){g[0][k]=Math.cos(2*Math.PI*k/n);g[1][k]=Math.sin(2*Math.PI*k/n)}
    giros.set(n,g)
  }
  const [cos,sin]=g,sinal=inversa?1:-1
  for(let i=1,j=0;i<n;i++){
    let b=n>>1
    for(;j&b;b>>=1)j^=b
    j^=b
    if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}
  }
  for(let m=2;m<=n;m*=2){
    const h=m/2,passo=n/m
    for(let i0=0;i0<n;i0+=m){
      for(let k=0;k<h;k++){
        const c=cos[k*passo],s=sinal*sin[k*passo],i=i0+k,q=i+h,x=re[q]*c-im[q]*s,y=re[q]*s+im[q]*c
        re[q]=re[i]-x;im[q]=im[i]-y;re[i]+=x;im[i]+=y
      }
    }
  }
  if(inversa)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n}
}
export function pressao(curva,rate,n,estica=1){
  const N=rate>60000?8192:4096,re=new Float64Array(N),im=new Float64Array(N),ult=curva.length-1
  for(let k=0;k<=N/2;k++){
    const f=Math.max(8,k*rate/N*estica),x=PASSO*Math.log2(f/BASE)
    let db
    if(x<=0)db=curva[0]+x*2.6
    else if(x>=ult)db=curva[ult]-(x-ult)*4
    else{const i=Math.floor(x),t=x-i;db=curva[i]+(curva[i+1]-curva[i])*t*t*(3-2*t)}
    re[k]=re[(N-k)%N]=db*Math.LN10/20
  }
  fft(re,im,true)
  for(let i=1;i<N/2;i++){re[i]*=2;re[N-i]=0}
  im.fill(0)
  fft(re,im,false)
  for(let k=0;k<N;k++){const a=Math.exp(re[k]);re[k]=a*Math.cos(im[k]);im[k]=a*Math.sin(im[k])}
  fft(re,im,true)
  const y=new Float32Array(n)
  for(let i=0;i<n;i++)y[i]=re[i]*Math.min(1,(n-i)*4/n)
  return y
}
