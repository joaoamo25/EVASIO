// Clima de cada mapa: sol ou lua, luz ambiente, névoa, céu, farol, giroflex e cor final, num lugar só.
// Quem usa é o LightRig (light.js): basta `game.rig.style='toquio'`. O campo `tempo` é o mesmo índice de
// climate.js (0 varia pela estrada, 1 depois da chuva, 2 chuva, 3 seco) e também vale para a aderência:
// quem troca de mapa copia para `state.weather` e `game.rig.weather`. Ver docs/RENDER.md.
import {profiles} from './fidelity.js'

// Valores em luz de tela (0 a 1 = preto a branco), como o resto do motor. Não são lineares.
const neutra={
  exposicao:1, contraste:1.087, pivo:.345, saturacao:.944,
  sombra:[.009,.011,.016],   // cor somada nas sombras
  realce:[1,1,1],            // cor multiplicada nas altas luzes
  vinheta:.479, grao:.0073, brilho:1,
  filme:0                    // quanto da curva ACES entra no fim: 0 é a curva original
}
const dia={
  tempo:3, poente:0, noite:0,
  sol:{azimute:-.536,altura:.206},
  luz:null, ambiente:null, nevoa:null, // null: usa a curva original de tarde e poente
  nuvens:null,                         // null: vem do tempo. 0 a 1 fecha o céu de chuva
  limpo:0,                             // 0 céu carregado do original, 1 azul aberto
  bruma:1,                             // multiplica a densidade da névoa
  serra:1,                             // altura da serra pintada no céu. 0 some com ela
  ceu:[1,1,1], clarao:[0,0,0,6],       // tinta do céu; clarão somado no horizonte (cor e o quão rente ele fica)
  farol:0, feixe:0,                    // luz do farol na cena e facho visível no ar
  giro:.42,                            // força da luz do giroflex no cenário
  contorno:[0,0,0],                    // luz de borda na lataria
  // Fila de postes dos dois lados da pista: de quanto em quanto (m), distância do eixo, altura, força e cor.
  // Só a luz: risco no molhado, brilho que corre na lataria e poça de luz no piso (`poca`, 0 se o mapa já faz a dele).
  postes:{passo:32,lado:5.4,altura:7.5,forca:0,poca:.62,cor:[1,.82,.58]},
  // Névoa rente ao chão: densidade por metro, altura em que ela cai a um terço (m), cor em luz de tela e quanto o sol acende nela.
  nevoaChao:{densidade:0,altura:6,sol:0,cor:[.7,.7,.7]},
  cor:neutra
}
const clima=(o,pai=dia)=>Object.freeze({...pai,...o,postes:Object.freeze({...pai.postes,...o.postes}),cor:Object.freeze({...pai.cor,...o.cor}),nevoaChao:Object.freeze({...pai.nevoaChao,...o.nevoaChao})})

const noite=clima({
  tempo:1, noite:1,
  luz:[.160,.210,.305], ambiente:[.106,.132,.180], nevoa:[.066,.091,.130],
  bruma:1.35, farol:1, feixe:1, giro:1, contorno:[.25,.32,.44],
  cor:{exposicao:1.22,contraste:1.05,pivo:.20,saturacao:1.0,sombra:[.006,.014,.026],realce:[1.02,1.0,.97],vinheta:.42,grao:.0125,brilho:1.3,filme:.3},
  nevoaChao:{densidade:.0024,altura:4.5,sol:.35,cor:[.105,.135,.185]}
})
export const climas=Object.freeze({
  // Estilos do jogo original, sem mudança de imagem.
  afternoon:clima({tempo:0}),
  sunset:clima({tempo:0,poente:1}),
  journey:clima({tempo:0}),
  // EVASIO: serra à noite, asfalto molhado.
  noite,
  // Praia no fim da tarde: sol baixo e dourado vindo do mar, sombra azulada, ar limpo que deixa ver o vulcão longe.
  praia:clima({
    poente:.16, sol:{azimute:-1.955,altura:.262},
    luz:[1.50,1.10,.68], ambiente:[.40,.475,.60], nevoa:[.86,.86,.85],
    bruma:.30, serra:.42, limpo:1, ceu:[.98,1.02,1.04],
    cor:{exposicao:1.02,contraste:1.09,saturacao:1.0,sombra:[.006,.011,.020],realce:[1.02,1.0,.965],vinheta:.32,filme:.75},
    nevoaChao:{densidade:.00042,altura:7,sol:.55,cor:[.80,.84,.86]}
  }),
  // Dolomitas no fim da tarde: luz rasante cor de cobre na pedra e vale já azul.
  dolomitas:clima({
    poente:.72, sol:{azimute:-.536,altura:.105},
    luz:[1.28,.80,.47], ambiente:[.50,.515,.61], nevoa:[.735,.655,.685],
    bruma:1.15, serra:1.45, limpo:.30, ceu:[1.03,.98,1.02], farol:.38, feixe:.25, contorno:[.46,.34,.32],
    cor:{exposicao:1.13,contraste:1.10,saturacao:1.04,sombra:[.006,.010,.026],realce:[1.03,1.0,.95],vinheta:.44,filme:.75},
    nevoaChao:{densidade:.0016,altura:9,sol:.9,cor:[.60,.56,.66]}
  }),
  // Outback no fim da tarde: sol baixo e alaranjado, sombra comprida e arroxeada, poeira acesa no ar.
  outback:clima({
    poente:1, sol:{azimute:.91,altura:.165},
    luz:[1.32,.98,.68], ambiente:[.405,.395,.41], nevoa:[.70,.535,.455],
    bruma:.62, serra:0, limpo:.12, ceu:[.99,.945,.945], farol:.22, giro:.62,
    cor:{exposicao:1.03,contraste:1.12,saturacao:1.0,sombra:[.012,.006,.012],realce:[1.03,1.0,.95],vinheta:.42,grao:.009,filme:.75},
    nevoaChao:{densidade:.0011,altura:6,sol:.8,cor:[.72,.47,.34]}
  }),
  // Nova York no crepúsculo: o céu ainda tem cor, as luzes já estão acesas.
  novayork:clima({
    tempo:1, poente:1, noite:.46, sol:{azimute:-.536,altura:.062},
    luz:[.36,.27,.25], ambiente:[.215,.225,.295], nevoa:[.300,.270,.330],
    bruma:1.25, serra:0, ceu:[1.02,.92,1.04], clarao:[.150,.082,.040,5.2],
    farol:.72, feixe:.55, giro:.85, contorno:[.42,.38,.46],
    postes:{passo:30,lado:6.2,altura:8.5,forca:.85,cor:[1,.80,.52]},
    cor:{exposicao:1.17,contraste:1.07,pivo:.27,saturacao:1.04,sombra:[.004,.012,.030],realce:[1.04,1.0,.94],vinheta:.44,grao:.0105,brilho:1.25,filme:.4},
    nevoaChao:{densidade:.0017,altura:5,sol:0,cor:[.245,.25,.33]}
  }),
  // Tóquio à noite na chuva: céu baixo aceso pelo neon, asfalto espelhando tudo.
  toquio:clima({
    tempo:2, noite:1,
    luz:[.070,.078,.120], ambiente:[.112,.108,.168], nevoa:[.108,.088,.150],
    bruma:1.05, serra:0, ceu:[1.06,.90,1.18], clarao:[.165,.062,.150,2.8],
    farol:.92, feixe:1.1, giro:1, contorno:[.34,.27,.42],
    postes:{passo:26,lado:6.0,altura:7.5,forca:1,cor:[.80,.90,1]},
    cor:{exposicao:1.06,contraste:1.05,pivo:.22,saturacao:1.10,sombra:[.006,.010,.034],realce:[1.03,.985,1.0],vinheta:.42,grao:.0125,brilho:1.4,filme:.55},
    nevoaChao:{densidade:.0014,altura:4.5,sol:0,cor:[.20,.15,.26]}
  },noite)
})
export const climaDe=nome=>climas[nome]||climas.afternoon

// Quanto de efeito cada qualidade paga. Nenhum deles cria passe novo: o facho e o halo do giroflex
// entram no passe de ar que já existia, e o risco de luz no asfalto é conta fechada no próprio piso.
//   passos   amostras do facho do farol (0 desliga facho e halo no ar)
//   reflexos luzes que riscam o asfalto molhado: 0 nenhuma, 1 giroflex e carro do jogador, 2 mais os carros
//   lataria  1 liga farol de viatura e contorno completo na lataria do jogador
const niveis=[
  {passos:9,reflexos:2,lataria:1},  // Automática
  {passos:0,reflexos:0,lataria:0},  // Leve
  {passos:8,reflexos:2,lataria:1},
  {passos:11,reflexos:2,lataria:1},
  {passos:13,reflexos:2,lataria:1},
  {passos:16,reflexos:2,lataria:1}
].map(Object.freeze)
const celular=Object.freeze({passos:6,reflexos:1,lataria:1})
export function efeitos(view,handheld=false){
  const i=Math.max(0,profiles.indexOf(view))
  return handheld&&i===0?celular:niveis[i]
}
