// O caminho do mapa Neon. Só dado: a ficha e o desenho leem daqui, então mudar um trecho muda os dois.
// Nível da rua = 6 m. O mar é 0. Via expressa a uns 20 m.
export const RUA=6
const plano=[
  // 1. rua de neon, apertada
  ['neon',{m:350}],['',{m:96,curva:64}],['',{m:165}],['',{m:100,curva:-78}],['',{m:200}],['',{m:84,curva:44}],['',{m:140}],
  // 2. o cruzamento enorme
  ['cruza',{m:86,largura:22}],
  ['rua2',{m:120}],['',{m:84,curva:-52}],['',{m:95}],
  // 3. sobe pra via expressa
  ['rampa',{m:215,subida:6.6}],
  ['via',{m:70}],['',{m:130,curva:52}],['',{m:120,curva:-66}],['',{m:80}],['',{m:150,curva:90}],['',{m:128,curva:-50}],['',{m:150}],
  ['',{m:112,curva:-74}],['',{m:136,curva:70}],['',{m:230}],['',{m:100,curva:-56}],['',{m:120}],
  // 4. o caracol
  ['caracol',{m:352,curva:-630,subida:-4.03,largura:10.8}],
  ['cais',{m:130}],['',{m:104,curva:58}],['',{m:150}],
  // 5. ponte e túnel
  ['ponte',{m:170,subida:6}],['',{m:360,curva:16}],['',{m:180,subida:-5.4}],
  ['tunel',{m:210}],['',{m:150,curva:-34}],['',{m:260}],['',{m:150,curva:40}],['',{m:760}]
]
// marco.neon, marco.cruza... = metro em que começa cada parte.
export const marco={},trechos=[]
let d=0
for(const [nome,t] of plano){if(nome)marco[nome]=d;trechos.push(t);d+=t.m}
marco.fim=d
// Onde a borda da pista troca de tipo. Tem que ser múltiplo de 80 m: a borda é escolhida por pedaço.
export const BORDA={rampa:1520,fimDaVia:3680,ponte:4000,tunel:4720}
export const META=marco.tunel+330
// O meio do cruzamento e o arco do viaduto que passa por cima da rua.
export const CRUZ=marco.cruza+43
export const VIADUTO=302
