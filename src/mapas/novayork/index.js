// Mapa 4: metrópole de pedra e tijolo no fim do dia, asfalto ainda molhado. Avenida de mão única, esquina em ângulo reto,
// rua debaixo do trem, praça dos painéis, túnel por dentro de uma torre e fuga pela ponte pênsil.
import {COTA,MEIA,META,TUNEL,trechos} from './tracado.js'
export default {
  nome:'Nova York',ordem:4,lugar:'Estados Unidos',
  estrada:{
    altura:COTA,
    faixas:{ida:4,volta:0,largura:3.4,margem:MEIA-6.8},
    trechos,suaveCurva:16,inclinacao:0, // cidade plana: a esquina não tem caimento
    acostamento:.43,guia:.14,
    tuneis:[TUNEL],
    ambiente:{mar:0,vento:.18,mata:0}
  },
  clima:{
    estilo:'novayork',molhado:1,chuva:0,nuvem:.50,visao:1.25,
    paleta:{
      sol:[-31,7],luz:[.20,.215,.25],sombra:[.385,.440,.515],nevoa:[.385,.500,.620],
      poente:0,noite:.22,tom:[1.02,1.13,1.24],clarao:[.02,.03,.04,3.2],chao:[.13,.14,.16]
    }
  },
  regras:{
    meta:META,tempo:180,estrelas:[0,650,1500,2500,3500],
    bloqueios:[{d:1454,sides:[-1]},{d:1822,sides:[1]},{d:2380,sides:[-1]},{d:2874,sides:[1]},{d:3254,sides:[-1]},{d:3990,sides:[1]}],
    vao:5.4,viaturas:4,agressividade:.95,
    // Tinta 2 é o amarelo dos táxis: metade da frota.
    trafego:{ida:[11,17],volta:[1,1],velocidade:[9,5],tintas:[2,0,2,5,2,4,2,7]}
  },
  carros:['perua','s'],
  textos:{saida:'ponte',frase:'Atravesse a cidade e cruze a ponte antes de fecharem tudo.',fugiu:'A ponte ficou pra trás.',fechou:'Fecharam a ponte.'},
  imagens:[],
  passos:20,
  monta:async ctx=>(await import('./mundo.js')).monta(ctx)
}
