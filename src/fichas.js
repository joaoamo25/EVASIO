// Ficha técnica de cada carro da garagem e das viaturas. Só número: nada aqui toca em tela ou em rede.
// Os números saem da família real que inspirou cada forma. Fonte de cada um e o que é estimativa: docs/FISICA.md.
//
// Unidades: kg (já com motorista de 75 kg), cv, N·m, rpm, m, km/h, s.
//   frente    parte do peso no eixo dianteiro, parado
//   tracao    parte do torque que vai pro eixo dianteiro (0 traseira, 1 dianteira)
//   trava     quanto o diferencial segura a roda que patina (0 aberto, 1 soldado)
//   largada   giro em que o motorista solta a embreagem para arrancar
//   giro      inércia de guinada dividida pelo peso, em m²: quanto menor, mais fácil rodar
//   rolagem   parte da rigidez de rolagem na frente: mais alto sai de frente, mais baixo sai de traseira
//   aderencia g de lado do pneu no asfalto seco, na carga nominal
//   pico      ângulo em que o pneu chega no máximo, em graus. Pneu antigo e de perfil alto chega mais tarde
//   terra     multiplica a aderência fora do asfalto: pneu de rali agarra, pneu largo de rua boia
//   ajuda     quanto a eletrônica do carro segura: tc = deslize que ela deixa (1 = nenhum a mais), esc = de 0 a 1
const {PI,asin,atan,max,min,tan,round}=Math

const CRUAS={
  s:{nome:'ESCALA S',familia:'cupê alemão de motor traseiro, tração traseira, geração atual',
    peso:1645,potencia:480,torque:[[900,300],[1800,480],[2300,570],[5000,570],[6500,518],[7500,430]],corte:7500,marchaLenta:900,
    marchas:[4.89,3.17,2.15,1.56,1.18,.94,.76],final:3.39,raio:.348,troca:0.05,resposta:.12,rendimento:0.91,largada:4600,
    tracao:0,trava:.35,entreEixos:2.45,frente:.39,altura:.47,giro:1.40,rolagem:.53,
    aderencia:1.15,freada:1.16,pneus:[245,305],pico:7.6,terra:.86,vmax:311,cda:.55,asa:true,baixa:.00010,
    freio:.60,lock:.56,mola:1,discos:0,ajuda:{tc:1.15,esc:.75},dano:1},

  shibuya:{nome:'ESCALA SHIBUYA',familia:'cupê japonês rotativo dos anos 90 com kit largo, tração traseira',
    peso:1375,potencia:280,torque:[[900,150],[2000,240],[3500,290],[5000,314],[6500,302],[7500,262],[8200,215]],corte:8000,marchaLenta:900,
    marchas:[3.483,2.015,1.391,1,.719],final:4.1,raio:.318,troca:0.21,resposta:.24,rendimento:0.89,largada:5200,
    tracao:0,trava:.65,entreEixos:2.425,frente:.50,altura:.46,giro:1.32,rolagem:.45,
    aderencia:1.005,freada:1.13,pneus:[245,285],pico:8,terra:.84,vmax:255,cda:0.6,baixa:.00012,
    freio:.61,lock:.66,mola:1.12,discos:0,ajuda:{tc:2.3,esc:.22},dano:1.05},

  touge:{nome:'ESCALA TOUGE',familia:'fastback japonês V6 dos anos 2000, tração traseira',
    peso:1540,potencia:287,torque:[[900,250],[2000,310],[3600,350],[4800,371],[6200,325],[6900,275]],corte:6700,marchaLenta:750,
    marchas:[3.794,2.324,1.624,1.271,1,.794],final:3.538,raio:.332,troca:0.22,resposta:.07,rendimento:0.89,largada:4400,
    tracao:0,trava:.55,entreEixos:2.65,frente:.53,altura:.49,giro:1.52,rolagem:.55,
    aderencia:0.945,freada:1.16,pneus:[225,245],pico:8.2,terra:.88,vmax:250,cda:0.6,baixa:.00004,
    freio:.63,lock:.64,mola:1.02,discos:0,ajuda:{tc:1.9,esc:.35},dano:1.15},

  perua:{nome:'ESCALA PERUA',familia:'perua alemã V8 biturbo, tração integral, geração atual',
    peso:2225,potencia:600,torque:[[900,420],[2050,800],[4500,800],[6000,702],[6700,590]],corte:6700,marchaLenta:700,
    marchas:[5,3.2,2.143,1.72,1.313,1,.823,.64],final:3.076,raio:.362,troca:0.09,resposta:.19,rendimento:0.87,largada:3600,
    tracao:.40,trava:.55,entreEixos:2.93,frente:.55,altura:.54,giro:2.0,rolagem:.56,
    aderencia:1.16,freada:1.14,pneus:[285,285],pico:7.8,terra:.92,vmax:280,limitador:true,cda:0.8,baixa:0,
    freio:.62,lock:.60,mola:.95,discos:1,ajuda:{tc:1.1,esc:.9},dano:0.95},

  rali80:{nome:'ESCALA RALI 80',familia:'hatch italiano de rali do fim dos anos 80, tração integral',
    peso:1325,potencia:200,torque:[[900,150],[2000,230],[3000,304],[4400,300],[5500,256],[6500,205]],corte:6600,marchaLenta:850,
    marchas:[3.5,2.176,1.523,1.156,.916],final:3.111,raio:.291,troca:0.18,resposta:0.22,rendimento:0.92,largada:5000,
    tracao:.47,trava:.60,entreEixos:2.48,frente:.61,altura:.53,giro:1.42,rolagem:0.35,
    aderencia:0.945,freada:1.14,pneus:[205,205],pico:9.2,terra:1.14,vmax:220,cda:0.66,baixa:0,
    freio:.66,lock:.66,mola:.88,discos:2,ajuda:{tc:2.1,esc:.18},dano:0.85},

  cunha:{nome:'ESCALA CUNHA',familia:'cupê italiano de rali dos anos 70, V6 central, tração traseira, entre-eixos curto',
    peso:1055,potencia:190,torque:[[900,140],[2500,196],[4000,226],[5500,218],[7000,191],[7800,160]],corte:7800,marchaLenta:900,
    marchas:[3.554,2.459,1.781,1.32,.986],final:3.824,raio:.314,troca:.24,resposta:.05,rendimento:0.88,largada:4800,
    tracao:0,trava:.55,entreEixos:2.18,frente:.40,altura:.45,giro:1.08,rolagem:.62,
    aderencia:0.92,freada:1.12,pneus:[205,205],pico:9.6,terra:1.10,vmax:232,cda:0.58,baixa:.00003,
    freio:.55,lock:.68,mola:.9,discos:2,ajuda:{tc:2,esc:.30},dano:0.80},

  central:{nome:'ESCALA CENTRAL',familia:'esportivo japonês de motor central V6, anos 90, tração traseira',
    peso:1445,potencia:274,torque:[[900,190],[2500,250],[4000,272],[5400,284],[7300,264],[8200,215]],corte:8000,marchaLenta:800,
    marchas:[3.071,1.727,1.23,.967,.771],final:4.062,raio:.312,troca:0.2,resposta:.05,rendimento:0.9,largada:5600,
    tracao:0,trava:.40,entreEixos:2.53,frente:.42,altura:.45,giro:1.28,rolagem:.57,
    aderencia:0.965,freada:1.17,pneus:[205,225],pico:7.8,terra:.86,vmax:270,cda:0.49,baixa:.00005,
    freio:.58,lock:.58,mola:1.08,discos:0,ajuda:{tc:1.3,esc:.55},dano:1.225},

  sedan_rali:{nome:'ESCALA SEDÃ',familia:'sedã japonês turbo de rali dos anos 2000, tração integral',
    peso:1545,potencia:280,torque:[[900,170],[2500,300],[4000,394],[4400,394],[6000,325],[7000,270]],corte:7200,marchaLenta:750,
    marchas:[3.636,2.235,1.521,1.137,.971,.756],final:3.9,raio:.312,troca:0.2,resposta:0.24,rendimento:0.88,largada:5200,
    tracao:.41,trava:.70,entreEixos:2.54,frente:.59,altura:.50,giro:1.50,rolagem:.44,
    aderencia:0.98,freada:1.18,pneus:[225,225],pico:8.2,terra:1.04,vmax:250,cda:0.66,baixa:.00006,
    freio:.63,lock:.64,mola:1.02,discos:0,ajuda:{tc:1.7,esc:.30},dano:0.925},

  // Viaturas: patrulha de verdade é pesada e alta. Os números são dos testes públicos de viatura (docs/FISICA.md).
  viatura:{nome:'Viatura',familia:'sedã de patrulha V8, tração traseira',
    peso:2030,potencia:375,torque:[[900,360],[2500,480],[4250,529],[5250,498],[6200,380]],corte:6100,marchaLenta:650,
    marchas:[4.71,3.14,2.1,1.67,1.29,1,.84],final:2.62,raio:.358,troca:.16,resposta:.08,rendimento:0.86,largada:2600,
    tracao:0,trava:.45,entreEixos:3.05,frente:.53,altura:.55,giro:2.05,rolagem:.58,
    aderencia:1.06,freada:1.12,pneus:[245,245],pico:8.4,terra:.95,vmax:224,limitador:true,cda:0.78,baixa:0,
    freio:.63,lock:.62,mola:.95,discos:0,ajuda:{tc:1.15,esc:.85},dano:1},

  viatura_pesada:{nome:'Viatura pesada',familia:'utilitário de patrulha V6 biturbo, tração integral',
    peso:2225,potencia:406,torque:[[900,330],[2000,500],[3500,563],[4500,555],[5500,518],[6300,420]],corte:6300,marchaLenta:650,
    marchas:[4.70,2.99,2.15,1.80,1.52,1.28,1,.85],final:3.31,raio:.372,troca:.17,resposta:.2,rendimento:0.82,largada:2700,
    tracao:.40,trava:.55,entreEixos:3.02,frente:.52,altura:.64,giro:2.15,rolagem:.58,
    aderencia:1.05,freada:1.12,pneus:[255,255],pico:8.6,terra:1.0,vmax:238,limitador:true,cda:1,baixa:0,
    freio:.63,lock:.60,mola:.88,discos:0,ajuda:{tc:1.1,esc:.9},dano:1},

  viatura_leve:{nome:'Viatura de bairro',familia:'compacto de patrulha, tração dianteira: é a que fica atravessada nos bloqueios',
    peso:1330,potencia:130,torque:[[900,130],[2000,170],[4500,180],[6000,152],[6600,120]],corte:6500,marchaLenta:750,
    marchas:[3.6,2.05,1.39,1.03,.8],final:4.0,raio:.31,troca:.24,resposta:.1,rendimento:.88,largada:2500,
    tracao:1,trava:0,entreEixos:2.6,frente:.60,altura:.55,giro:1.55,rolagem:.58,
    aderencia:.92,freada:1.05,pneus:[205,205],pico:8.8,terra:1,vmax:195,cda:.68,baixa:0,
    freio:.68,lock:.62,mola:.9,discos:2,ajuda:{tc:1.1,esc:.8},dano:1},

  // Os dois esportivos que sobraram do jogo original. Ainda andam no modo de corrida e no trânsito.
  falco:{nome:'Falco R',familia:'supercarro V10 do jogo original',
    peso:1430,potencia:702,torque:[[900,420],[3000,560],[6500,640],[8000,616],[8850,540]],corte:8850,marchaLenta:900,
    marchas:null,velocidades:[89,132,180,228,273,313,349],raio:.364,troca:.092,resposta:.068,rendimento:0.88,largada:5000,
    tracao:0,trava:.45,entreEixos:2.77,frente:.438,altura:.412,giro:1.624,rolagem:.53,
    aderencia:1.28,freada:1.24,pneus:[265,345],pico:7.4,terra:.8,vmax:335,cda:0.72,baixa:.000196,
    freio:.615,lock:.52,mola:1.115,discos:1,ajuda:{tc:1.1,esc:.8},dano:1},
  strale:{nome:'Strale 82',familia:'turbo dos anos 80 do jogo original',
    peso:1150,potencia:362,torque:[[900,200],[2500,300],[4200,400],[6000,410],[7440,330]],corte:7440,marchaLenta:900,
    marchas:null,velocidades:[82,133,191,243,292],raio:.334,troca:.243,resposta:.235,rendimento:0.86,largada:4200,
    tracao:0,trava:.45,entreEixos:2.49,frente:.484,altura:.528,giro:1.47,rolagem:.58,
    aderencia:1.06,freada:1.14,pneus:[225,255],pico:9,terra:.95,vmax:278,cda:0.66,baixa:.000089,
    freio:.646,lock:.56,mola:.873,discos:2,ajuda:{tc:1.15,esc:.7},dano:1}
}

// Carroceria: distância do centro até o para-choque da frente e o de trás, meia largura, e o lugar das rodas.
// Os da garagem seguem o cabeçalho dos arquivos em carros/. Mudou a malha, acerte aqui: testes/fisica.mjs confere.
const CORPOS={
  s:{nariz:2.24,cauda:2.274,meia:.994,roda:[.842,-1.202,1.338],ombro:.178},
  falco:{nariz:2.305,cauda:2.36,meia:1.04,roda:[.885,-1.317,1.453],ombro:.137},
  strale:{nariz:2.215,cauda:2.208,meia:.955,roda:[.823,-1.177,1.313],ombro:.091},
  shibuya:{nariz:2.21,cauda:2.18,meia:1.01,roda:[.871,-1.20,1.30],ombro:.17},
  touge:{nariz:2.23,cauda:2.15,meia:.96,roda:[.817,-1.27,1.33],ombro:.16},
  perua:{nariz:2.40,cauda:2.41,meia:.975,roda:[.845,-1.38,1.42],ombro:.15},
  rali80:{nariz:2.02,cauda:1.96,meia:.87,roda:[.727,-1.18,1.32],ombro:.10},
  cunha:{nariz:1.97,cauda:1.94,meia:.90,roda:[.764,-1.16,1.20],ombro:.16},
  central:{nariz:2.24,cauda:2.22,meia:.914,roda:[.761,-1.265,1.265],ombro:.17},
  sedan_rali:{nariz:2.21,cauda:2.18,meia:.89,roda:[.727,-1.29,1.25],ombro:.12},
  viatura:{nariz:2.24,cauda:2.274,meia:.994,roda:[.842,-1.202,1.338],ombro:.178},
  viatura_leve:{nariz:2.305,cauda:2.36,meia:1.04,roda:[.885,-1.317,1.453],ombro:.137},
  viatura_pesada:{nariz:2.305,cauda:2.36,meia:1.04,roda:[.885,-1.317,1.453],ombro:.137}
}

// Contorno visto de cima, com os cantos chanfrados, para o cálculo de batida.
function casco({nariz,cauda,meia,ombro}){
  const w=meia-.011,n=nariz-.028,b=cauda-.018
  return [[n,-w+ombro],[n,w-ombro],[n-.298,w],[-b+.232,w],[-b,w-ombro],[-b,-w+ombro],[-b+.232,-w],[n-.298,-w]]
}
// Curva de torque em passos de 100 rpm, para o motor não procurar ponto por ponto a cada passo.
function mapa(pontos,corte){
  const out=new Float32Array(Math.ceil(corte/100)+4)
  for(let i=0;i<out.length;i++){
    const r=i*100
    let k=0
    while(k<pontos.length-2&&r>pontos[k+1][0])k++
    const [a,x]=pontos[k],[b,y]=pontos[k+1]
    out[i]=max(0,r<=pontos[0][0]?x*(.35+.65*r/pontos[0][0]):x+(y-x)*(r-a)/(b-a))
  }
  return out
}
// Prepara a ficha para o motor de física, com os nomes que ele já usava.
function monta(id){
  const f=CRUAS[id],c=CORPOS[id]
  const gears=f.velocidades??f.marchas.map(m=>f.corte*PI/30*f.raio/(m*f.final)*3.6)
  // Quanto maior o pneu para o peso que carrega, mais ele rende: 17 N por milímetro de banda é a carga nominal.
  const nominal=f.pneus.map(mm=>17*mm)
  const [x,a,b]=c.roda
  return Object.freeze({
    id,familia:f.familia,
    // o que o resto do jogo lê de um carro
    name:f.nome,power:f.potencia,weight:f.peso,speed:f.vmax,grip:round(f.aderencia/1.083*100)/100,edge:c.meia,tint:0,year:'',type:f.familia,dano:f.dano,
    // chassi
    wb:f.entreEixos,radius:f.raio,front:f.frente,height:f.altura,inertia:f.giro,drive:f.tracao,trava:f.trava,rolagem:f.rolagem,
    nose:c.nariz,tail:c.cauda,casco:casco(c),rodas:{x:Math.fround(x)+.034,f:Math.fround(a),r:Math.fround(b)},
    // motor e câmbio
    redline:f.corte,idle:f.marchaLenta,gears,torque:mapa(f.torque,f.corte),torqueMax:max(...f.torque.map(p=>p[1])),
    rendimento:f.rendimento,largada:f.largada,delivery:f.resposta,troca:f.troca,limitador:!!f.limitador,
    // pneu, freio, ar
    mu:f.aderencia,muX:f.aderencia*f.freada,pico:f.pico*PI/180,picoX:.105*f.pico/8,terra:f.terra,nominal,
    aquaplana:28+min(8,620/((f.pneus[0]+f.pneus[1])*.05)),
    cda:f.cda,aero:f.baixa,asa:!!f.asa,brakes:f.freio,discos:f.discos,lock:f.lock,spring:f.mola,
    tc:f.ajuda.tc,esc:f.ajuda.esc
  })
}
export const fichas=Object.fromEntries(Object.keys(CRUAS).map(id=>[id,monta(id)]))
// Os carros que a garagem oferece, na ordem em que o dono pediu.
export const garagem=['s','shibuya','touge','perua','rali80','cunha','central','sedan_rali']
// As três carrocerias que o jogo original conhece por número.
export const setup=[fichas.s,fichas.falco,fichas.strale]

// ---- troca de carro: usaFicha('perua') vale para o jogo inteiro, já no próximo passo da física
let escolhida=null
const ouvintes=new Set()
export const fichaAtual=()=>escolhida
export function aoTrocarFicha(f){ouvintes.add(f);return ()=>ouvintes.delete(f)}
export function usaFicha(id){
  const f=fichas[id]
  if(!f)throw Error('Ficha desconhecida: '+id)
  escolhida=f
  for(const avisa of ouvintes)avisa(f)
  return f
}
// Ficha de física de quem está andando. Um objeto sem entre-eixos é só vitrine: aí vale o número da carroceria.
export const fisica=s=>s.ficha?.wb?s.ficha:setup[s.carId??s.id]

// ---- as contas do pneu que não mudam durante o jogo
// Fórmula mágica: F = sen(C·atan(B·s)), com s=1 no pico. C sai de quanto o pneu ainda segura depois de soltar.
export function forma(desliza){
  const C=2/PI*(PI-asin(desliza))
  return {C,B:tan(PI/(2*C))}
}
export const aprox=(x,a,b)=>min(b,max(a,x))
export const graus=r=>atan(r)*180/PI
