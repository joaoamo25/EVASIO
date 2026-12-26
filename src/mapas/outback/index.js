// Deserto: rali na terra vermelha, fim de tarde. Do pátio da fazenda até o fim do desfiladeiro.
// lugar: metros que o desenho (mundo.js e pecas-*.js) e as placas usam. Mexeu nos trechos, confira aqui.
const trechos=[
  {m:430},                                                                                  //    0 reta do cupim
  {m:170,curva:26},{m:120,curva:32},{m:80,curva:34},                                        //  430 direita longa que fecha
  {m:130},{m:46,subida:3.4},{m:52,subida:-3.6},{m:70},                                      //  800 lombada
  {m:130,curva:-44},{m:34},{m:112,curva:46},{m:112,curva:-52},{m:104,curva:36},             // 1098 sequência
  {m:420,subida:-.3},                                                                       // 1590 reta da cerca e do mata-burro
  {m:90,curva:-10,subida:-3.4},{m:80},{m:90,curva:-8,subida:3.4},                           // 2010 rio seco
  {m:200},{m:36,curva:-26},{m:52,curva:-66},{m:40,curva:-18},                               // 2270 cotovelo à esquerda
  {m:170},{m:48,subida:3.2},{m:56,subida:-3.4},{m:330},                                     // 2598 reta com lombada
  {m:160,curva:58},{m:50},{m:120,curva:-40},{m:46,subida:3},{m:46,subida:-3},{m:130,curva:56}, // 3202 trecho rápido
  {m:300},                                                                                  // 3734 vista das chapadas
  {m:120,curva:-34},{m:170},                                                                // 4034 entrada do desfiladeiro
  {m:120,curva:30},{m:40},{m:130,curva:-44},{m:50},{m:120,curva:46},{m:60},{m:120,curva:-34}, // 4324 desfiladeiro
  {m:1700}                                                                                  // 4964 saída, planície e o poente
]
export const lugar={
  largada:[0,430],fecha:[430,800],lombadas:[[976,1028],[2816,2872],[3580,3626]],sequencia:[1098,1590],
  mataBurro:1700,cerca:[1450,2005],moinhos:[[1845,25],[3060,-31]],rio:2140,cotovelo:[2470,2598],
  rapido:[3202,3734],garganta:[4180,5010],porteira:5130
}
export default {
  nome:'Outback',ordem:3,lugar:'Austrália',
  estrada:{
    altura:22,
    faixas:{ida:1,volta:1,largura:3.1,margem:.6},   // 7,4 m de terra: dá pra dois carros, aperta com três
    acostamento:.85,                                  // cascalho solto até a leira de terra que a máquina deixou na beira
    trechos,suaveCurva:14,suaveSubida:16,
    piso:{tipo:'terra',aspereza:2.1,poeira:1,corPoeira:[.72,.42,.28],fora:'cascalho',
      // Trilho batido no meio, cascalho solto na beira e por fora do cotovelo, areia fofa fora do trilho na travessia do rio.
      em:(d,l)=>{
        const a=Math.abs(l)
        if(Math.abs(d-lugar.rio)<9&&a>2.35)return 'areia'
        return a>2.75+.3*Math.sin(d*.05)||d>2500&&d<2580&&l>1.4?'cascalho':'terra'
      }},
    ambiente:{mar:0,vento:.55,mata:0},
    lugares:[
      {name:'Reta do Cupim',label:'Largada',start:0},{name:'Longa que Fecha',label:'Longa que Fecha',start:430},
      {name:'Sequência da Raposa',label:'Sequência',start:1060},{name:'Reta do Mata-burro',label:'Mata-burro',start:1590},
      {name:'Rio Seco',label:'Rio Seco',start:2010},{name:'Cotovelo do Moinho',label:'Cotovelo',start:2400},
      {name:'Três Lombadas',label:'Três Lombadas',start:2620},{name:'Desfiladeiro',label:'Desfiladeiro',start:4150}
    ]
  },
  clima:{estilo:'outback',molhado:0,chuva:0,nuvem:0,visao:4},
  regras:{
    meta:5130,tempo:180,estrelas:[0,800,1600,2600,3500],
    bloqueios:[{d:1790,sides:[1]},{d:2960,sides:[-1,1]},{d:3880,sides:[1]},{d:4240,sides:[-1]}],
    vao:4.4,viaturas:4,agressividade:1.2,
    trafego:{ida:[170,140],volta:[185,180],velocidade:[14,6.5],tintas:null}
  },
  carros:['rali80','cunha'],
  textos:{saida:'fim do desfiladeiro',frase:'Atravesse o deserto e o desfiladeiro antes de a polícia fechar a estrada.',fugiu:'O desfiladeiro ficou na poeira.',fechou:'Fecharam o desfiladeiro.'},
  imagens:['schist'],
  monta:async ctx=>(await import('./mundo.js')).monta(ctx)
}
