// Traçado da cidade, só dado. A malha é de ruas a 90 graus: o carro entra e sai de cada esquina numa curva aberta.
// A ficha (index.js) usa pra fazer a estrada; a planta (planta.js) usa pra saber onde plantar prédio.
export const COTA=6          // altura da cidade em metros. O rio é 0.
export const MEIA=7.6        // meia largura do piso: 4 faixas de mão única
export const VIRADA=106      // metros de cada esquina. Raio de uns 67 m, pista alargada pra 19 m
export const LARGA=19
// tipo manda no que se planta. estac = vaga de estacionamento (m), calc = calçada (m), do fim do piso pra fora.
export const RETAS=[
  {tipo:'avenida', m:640,estac:2.5,calc:4.6},
  {tipo:'rua',     m:330,estac:2.4,calc:3.6},
  {tipo:'viaduto', m:760,estac:0,  calc:5.0},
  {tipo:'praca',   m:540,estac:0,  calc:7.0},
  {tipo:'torres',  m:660,estac:2.5,calc:5.0},
  {tipo:'cais',    m:560,estac:0,  calc:4.4}
]
export const LADOS=[1,-1,1,-1,1] // pra que lado vira cada esquina
export const FIM=['segue','segue','segue','fecha','segue'] // na esquina, a rua em frente continua ou dá num prédio
let d=0
export const trechos=[]
RETAS.forEach((r,k)=>{
  r.d0=d;d+=r.m;r.d1=d
  if(k<5)trechos.push({m:r.m},{m:VIRADA,curva:90*LADOS[k],largura:LARGA})
  if(k<5)d+=VIRADA
})
const cais=RETAS[5].d0
// Depois da última esquina: um pedaço plano, a rampa e a ponte.
export const RAMPA=cais+90, PONTE=cais+610, TORRE1=PONTE+230, TORRE2=TORRE1+640, MARGEM=TORRE2+230
trechos.push({m:90},{m:700,subida:4.2},{m:180,subida:1.4},{m:260,subida:0},{m:180,subida:-1.4},{m:700,subida:-3.2},{m:600})
export const META=TORRE2-40
export const VIADUTO=[RETAS[2].d0-10,RETAS[2].d1+10]
export const TUNEL=[RETAS[4].d0+330,RETAS[4].d0+470]
// Ruas que cruzam, por reta (metro do meio da rua). As viaturas fecham a pista em algumas delas.
export const CRUZA=[[84,176,268,360,452,544],[842,940],[1270,1362,1454,1546,1638,1730,1822],[2150,2262,2380,2492],[2782,2874,2960,3254],[3530]]
