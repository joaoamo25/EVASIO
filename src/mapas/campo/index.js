// Serra: o mundo original da base, com a cara das Dolomitas. A estrada é a de route.js (sem `estrada` aqui).
export default {
  nome:'Dolomitas',ordem:2,lugar:'Itália',
  estrada:null,
  clima:{estilo:'dolomitas',tempo:1},
  regras:null,            // usa regrasPadrao de chase.js
  carros:['s'],
  textos:{saida:'túnel',frase:'Cruze o túnel antes de a polícia fechar a estrada.',fugiu:'O túnel fechou atrás de você.',fechou:'Fecharam o túnel.'},
  imagens:['bark','schist','slate','groves','treeline.webp','aretes.webp','botany.webp'],
  monta:async ctx=>(await import('./mundo.js')).monta(ctx)
}
