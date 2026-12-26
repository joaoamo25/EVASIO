# A física da FUGA

O carro anda em passos de 1/120 de segundo. O mesmo motor move o jogador e as viaturas. Onde mexer:

| Quero mudar | Arquivo |
|---|---|
| motor, peso, pneu, câmbio de um carro | `src/fichas.js` |
| o que cada chão faz com o pneu | `src/piso.js` |
| as ajudas ao dedo | tabela `AJUDAS`, em `src/chassis.js` |
| a cabeça da polícia | `src/chase.js` |

Para trocar de carro: `usaFicha('perua')`. No meio da fuga a troca espera o recomeço. Para saber o chão: `piso(d,l)`.

## O modelo

- **Pneu.** Fórmula mágica (Pacejka) reduzida a três números por chão: em que ângulo o pneu dá o máximo, quanto dá, e quanto ainda segura depois de soltar. Frear e virar dividem o mesmo pneu (elipse de atrito). Pneu carregado demais rende menos por quilo, por isso largura e peso importam.
- **Rodas.** As quatro giram por conta própria: podem patinar, travar e perder contato na curva. O peso passa de roda em roda ao acelerar, frear e virar. A parte da rolagem que fica na frente decide se o carro sai de frente ou de traseira.
- **Motor e câmbio.** Curva de torque, marchas de verdade, embreagem patinando na largada, atraso do turbo, freio-motor. Tração traseira, dianteira ou integral, com diferencial que trava mais ou menos.
- **Turbo do jogo.** Multiplica o torque por até 2,25. Passa pelo câmbio e pelo pneu: em primeira, no molhado, só patina.
- **Ar.** Arrasto pelo tamanho do carro. A velocidade máxima sai da conta, não é um limite escrito (fora os carros que têm limitador).
- **Pancada.** Quantidade de movimento e giro se conservam, com o peso de cada carro. Nenhuma batida cria energia.

## O chão

Quem diz o chão é a ficha do mapa (`piso` em `src/route.js`). Dois campos opcionais: `fora:'areia'` para o que vem depois da borda da pista, e `em:(d,l)=>...` para chão que muda de lugar.

Carro de rali agarra mais na terra; carro de pneu largo boia. Na terra o pneu precisa de mais ângulo, então o carro anda de lado e dá para segurar.

## O que é ajuda, e não física

- **agarra**: 15% a mais de pneu para o jogador, 10% para a polícia.
- **curva** e **alinha**: com o dedo parado o carro acompanha a estrada e aponta para ela.
- **volante**: o dedo pede a curva, a mão calcula o ângulo da roda. O contra-esterço sai sozinho, porque a roda da frente procura o rumo do carro, como numa direção de verdade.
- **cede**: com o dedo todo virado o freio alivia até a metade, para desviar freando.
- **Trava de meia-volta**: passou de uns 45 graus atravessado, algo puxa o nariz de volta. Parou atravessado com o pé no acelerador, o carro se alinha.
- **Pneu na fuga** aguenta mais guard-rail e pancada.
- ABS, controle de tração e de estabilidade são do carro, e cada ficha diz quanto seguram. O carro `s` perdoa quase tudo; `shibuya`, `touge` e `cunha` soltam a traseira.

## Polícia

Mesmo motor, mesmos pneus. Cada motorista tem tempo de reação (0,13 a 0,28 s), mão mais ou menos pesada, e erra: entra forte na curva, hesita, vira atrasado. Manobras: empurrar, tocar no canto traseiro para rodar o carro, espremer, frear na frente, cercar. Perto de bloqueio ninguém ultrapassa.

Duas ajudas, com limite:

1. O motor da viatura é acertado uma vez, na saída, pela potência por quilo do jogador (de 75% a 175% do de fábrica). Não muda se ele vai bem ou mal.
2. Quem ficou mais de 45 m para trás ganha até 25% de torque, que some quando chega perto.

O reforço nasce uns 90 a 105 m atrás, fora da câmera. A dificuldade de cada mapa é `regras.agressividade`.

## Medido contra o carro real

`node testes/fisica.mjs` mede sem nenhuma ajuda, no seco. Primeiro o jogo, depois a referência. `~` é estimativa nossa: não achamos medida publicada. Medidas americanas (0 a 60 mph, 70 a 0 mph) foram convertidas, então a referência também tem folga.

| Carro | 0 a 100 (s) | 100 a 0 (m) | Lateral (g) | Máxima (km/h) |
|---|---|---|---|---|
| `s` | 3,5 / 3,4 | 30,9 / 34,5 | 1,06 / 1,06 | 295 / 311 |
| `shibuya` | 5,4 / 5,6 | 35,5 / 38,9 | 1,00 / 0,93 | 256 / 250 |
| `touge` | 6,0 / 5,9 | 38,6 / 39 | 0,89 / 0,88 | 258 / 250 |
| `perua` | 3,7 / 3,6 | 33,7 / 35,8 | 1,01 / 1 | 278 / 280 |
| `rali80` | 6,0 / 5,7 | 40,3 / ~40 | 0,93 / ~0,88 | 228 / 220 |
| `cunha` | 6,0 / 6,4 | 39,5 / ~41 | 0,85 / ~0,85 | 230 / 232 |
| `central` | 6,0 / 5,6 | 37,0 / 37,9 | 0,89 / 0,86 | 273 / 265 |
| `sedan_rali` | 5,3 / 5,2 | 37,1 / ~38 | 0,93 / ~0,92 | 249 / 250 |
| `viatura` | 5,8 / 6,4 | 37,3 / 41,9 | 0,93 / ~0,88 | 222 / 224 |
| `viatura_pesada` | 5,8 / 6,5 | 38,0 / 42,5 | 0,89 / ~0,86 | 236 / 238 |

O que ficou longe: `s` freia melhor e corre um pouco menos que a referência; `shibuya` agarra mais porque a ficha tem o kit largo; as viaturas têm pneu melhor que o de fábrica. Distribuição de peso, altura do centro de massa, inércia, área frontal e parte das marchas são estimativas plausíveis.

#

## Conferir

- `node testes/fisica.mjs`: tabela, conservação na batida, quadro longo, mesma semente, piso, manobra da polícia.
- `MAPA=campo node testes/bot.mjs 8 .6,.9,1.2`: dificuldade com o carro `s`. `ENXERGA=1` liga um robô que vê o bloqueio duplo antes.
- `MAPA=campo node testes/carros.mjs`: os oito carros, em menos de um minuto.
