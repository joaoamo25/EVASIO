// Neon: cidade inspirada em Tóquio, à noite e na chuva. O mais difícil. Rua de neon, cruzamento, via expressa,
// caracol, ponte e túnel de luz branca. Aqui só dado; o desenho está em mundo.js.
import {BORDA,META,RUA,marco,trechos} from './tracado.js'
// Quanto de luz de sódio tem no ar: sobe na rampa, cheia na via, some na ponte.
const s=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const sodio=d=>s(BORDA.rampa-20,BORDA.rampa+160,d)*(1-s(BORDA.fimDaVia+40,BORDA.ponte-60,d))
const mistura=(a,b)=>d=>a.map((v,i)=>v+(b[i]-v)*sodio(d))

export default {
  nome:'Tóquio',ordem:5,lugar:'Japão',
  estrada:{
    altura:RUA,
    // Mão inglesa: no Japão se dirige do lado esquerdo.
    faixas:{ida:[-1.72],volta:[1.72],largura:3.44,margem:.72},
    acostamento:.42,guia:.15,
    trechos,
    tuneis:[[BORDA.tunel,marco.fim+400]],
    ambiente:{mar:0,vento:.12,mata:0}
  },
  clima:{
    estilo:'toquio',molhado:1,chuva:.55,nuvem:.34,
    paleta:{tom:[.92,.88,1],clarao:mistura([.125,.080,.108,2.7],[.165,.092,.078,2.4]),sombra:mistura([.092,.092,.128],[.138,.118,.126]),nevoa:mistura([.082,.074,.112],[.118,.086,.098])}
  },
  regras:{
    meta:META,tempo:184,estrelas:[0,550,1400,2400,3400],
    bloqueios:[{d:1070,sides:[1]},{d:2960,sides:[-1,1]},{d:4400,sides:[1]}],
    agressividade:1.12,
    trafego:{ida:[116,106],volta:[190,176],velocidade:[13.5,6.5]}
  },
  carros:['shibuya','central','sedan_rali'],
  textos:{saida:'túnel',frase:'Cruze o túnel branco antes de a polícia fechar a cidade.',fugiu:'A cidade ficou pra trás.',fechou:'Fecharam o túnel.'},
  monta:async ctx=>(await import('./mundo.js')).monta(ctx)
}
