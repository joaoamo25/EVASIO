// Pista de teste do motor: cidade, saída e costa no mesmo caminho. Fica escondida do menu (?mapa=teste).
// ?mapa=teste&piso=terra mostra a mesma estrada em terra batida.
const terra=!!globalThis.location?.search.includes('piso=terra')
export default {
  nome:'Pista de teste',ordem:99,lugar:'Só pra conferir o motor',
  estrada:{
    altura:16,
    faixas:{ida:2,volta:2,largura:3.4},
    acostamento:.6,guia:.14,piso:terra?'terra':'asfalto',
    trechos:[
      {m:420},{m:260,curva:22},{m:380},{m:280,curva:-34},{m:340,subida:1.5},{m:240,curva:26},   // avenida
      {m:260,subida:-2},{m:260,curva:38,subida:-2,largura:11},{m:300,curva:-44,largura:11},     // a pista estreita na saída da cidade
      {m:180,largura:11},{m:240,curva:-36,subida:2},{m:320,curva:52,subida:2},{m:280},{m:300,curva:-58,subida:-1.5},
      {m:360,curva:34},{m:420,subida:-1},{m:260,curva:46},{m:300,curva:-40},{m:1500}
    ]
  },
  clima:{
    estilo:'novayork',molhado:terra?0:1,chuva:0,nuvem:.25
  },
  regras:{
    meta:5000,tempo:170,estrelas:[0,800,1700,2700,3800],
    bloqueios:[{d:1500,sides:[-1]},{d:2950,sides:[1]},{d:4300,sides:[-1,1]}],
    trafego:{ida:[60,60],volta:[70,80]}
  },
  carros:['s'],
  textos:{saida:'fim da costa',fugiu:'A costa ficou pra trás.'},
  monta:async ctx=>(await import('./mundo.js')).monta(ctx)
}
