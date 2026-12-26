// Praia: avenida à beira-mar, encosta do vulcão e a chegada no farol. O mapa mais fácil.
// Mudou a estrada? Rode python3 tools/praia/ilha.py de novo: a ilha é feita em volta dela.
export default {
  nome:'Praia',ordem:1,lugar:'Havaí',
  estrada:{
    altura:4.2,
    faixas:{ida:2,volta:2,largura:3.4,margem:.55},
    acostamento:.43,guia:.14,piso:{tipo:'asfalto',fora:'areia'},
    trechos:[
      // avenida dos hotéis, com o vulcão no fim da reta
      {m:460},{m:280,curva:-9},{m:240},{m:260,curva:16},{m:240},{m:220,curva:-9},
      // enseada do parque: a praia faz a volta pra esquerda
      {m:320,curva:-36},{m:200},{m:220,curva:-14},
      // encosta: sobe pelo pé do vulcão, mar lá embaixo
      {m:240,curva:30,subida:3},{m:260,curva:-44,subida:5},{m:240,curva:48,subida:5},{m:180,subida:4},{m:260,curva:-46,subida:3},{m:280,curva:56,subida:.5},
      // desce até a ponta do farol
      {m:260,curva:-34,subida:-3},{m:280,curva:44,subida:-4.5},{m:300,curva:-38,subida:-4},{m:260,curva:20,subida:-2.2},
      {m:460},
      // depois da chegada
      {m:320,curva:18},{m:340,curva:-14},{m:640}
    ],
    ambiente:{mar:.7,vento:.35,mata:.1}
  },
  clima:{
    estilo:'praia',molhado:0,chuva:0,nuvem:0,visao:2.4
  },
  regras:{
    meta:5080,tempo:172,estrelas:[0,900,1900,3000,4100],viaturas:3,agressividade:.8,
    bloqueios:[{d:1500,sides:[-1]},{d:3020,sides:[1]},{d:4860,sides:[-1]}],
    trafego:{ida:[58,58],volta:[66,66],velocidade:[15.7,7.4]}
  },
  carros:['s'],
  textos:{saida:'farol',frase:'Chegue ao farol antes de a polícia fechar a avenida.',fugiu:'O farol ficou pra trás. Ninguém no retrovisor.',fechou:'Fecharam a avenida.'},
  monta:async ctx=>(await import('./mundo.js')).monta(ctx)
}
