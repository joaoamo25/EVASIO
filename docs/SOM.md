# Som dos motores

Cada carro tem um motor próprio. Trocar de carro troca o som, na garagem e na pista. **Ninguém da equipe ouve:** tudo aqui foi acertado por medida. O teste final é o ouvido do dono.

## Para ouvir
`docs/som/todos.mp3` toca os oito na ordem abaixo e fecha com a viatura (12 s cada, 0,6 s de pausa). Um arquivo por carro na mesma pasta. O roteiro é igual para todos: marcha lenta, duas aceleradas parado, três marchas, pé fora. A pista foi encurtada para caber três marchas em 12 s. Os espectros estão em `docs/som/espectros.jpg`. Gera de novo com `tools/som/gera.sh`.

| Carro | Motor | O que ouvir |
|---|---|---|
| `s` | seis contrapostos biturbo | uivo limpo que sobe, sopro curto da válvula ao tirar o pé |
| `shibuya` | rotativo de dois rotores, biturbo | marcha lenta falhada ("brap"), zumbido liso no alto, válvula com batida, tiro |
| `touge` | V6 3,5 aspirado | rouco, médio forte de "trompete", sem turbo |
| `perua` | V8 biturbo cruzado | grave torto, dois tiros seguidos do mesmo lado, estalos ao tirar o pé |
| `rali80` | quatro em linha turbo | assobio alto, turbina que bate, sequência de tiros com o pé fora (antiatraso) |
| `cunha` | V6 com carburadores | ar sugado o tempo todo, grito agudo no alto |
| `central` | V6 aspirado de giro alto | liso até 5.800 rpm, aí o volume pula e o som abre de uma vez |
| `sedan_rali` | quatro contrapostos turbo | borbulhado torto (coletor desigual), válvula de alívio |
| `viatura` | V8 americano | grave, só no trânsito e atrás do jogador |

## Como funciona
- `src/motores.js`: a ficha sonora de cada motor (ordem e intervalo de ignição, lado do escape, atraso do coletor, turbo, estalo, limitador, comando de válvulas). `motorDe(id da ficha)` diz qual motor toca.
- `src/motores-timbre.js`: a curva de timbre medida, 49 pontos por carro. É gerada, não se edita.
- `src/sonic-power.js`: a síntese, explosão por explosão. Os motores do jogo original continuam iguais.
- `public/som/<carro>.bin`: ciclos cortados das gravações, só do carro escolhido (16 a 199 KB). Entram no giro em que foram gravados, presos ao mesmo ponto do ciclo; fora dali a síntese segue sozinha. O `touge` não tem: a única gravação livre desse motor traz pneu cantando. Sem o arquivo, o carro toca só na síntese.
- `src/audio.js`: `toque(id)` é a acelerada curta da garagem. Passa pelo volume do menu, então respeita o som desligado.
- Pacote do áudio: a posição 29 é a carroceria (vidro e cabine) e a 111 é o motor.

## De onde veio cada medida
Todas do freesound.org, licença conferida na página de cada som. "Trecho" quer dizer que pedaços da gravação vão dentro do jogo, cortados em ciclos, filtrados e comprimidos. "Medida" quer dizer que só os números entraram.

| Carro | Gravação (título original) | Autor | Licença | Uso |
|---|---|---|---|---|
| `s` | [vehicle car porsche 911 revving engine motor boxer](https://freesound.org/people/jerry.berumen/sounds/772802/) | jerry.berumen | CC BY 4.0 | trecho |
| `s` | [porsche_911.wav](https://freesound.org/people/mharo/sounds/55727/) | mharo | CC0 | medida |
| `shibuya`, `perua`, `rali80` | [Rally Car Takeoff](https://freesound.org/people/monte32/sounds/814880/) | monte32 | CC0 | trecho (os dois primeiros), medida |
| `touge` | [Nissan Maxima burnout (04-25-2009).wav](https://freesound.org/people/audible-edge/sounds/71740/) | audible-edge | CC0 | medida |
| `perua` | [S63 AMG V8 Engine Revs](https://freesound.org/people/marcelweiss/sounds/505321/) | marcelweiss | CC0 | medida |
| `rali80` | [Count down and drive away car rally gravel.wav](https://freesound.org/people/luminadii/sounds/336787/) | luminadii | CC BY 4.0 | trecho |
| `cunha` | [DeLorean DMC-12 (V6 PRV engine)](https://freesound.org/people/SkyernAklea/sounds/623436/) | SkyernAklea | CC BY 4.0 | trecho |
| `central` | [Sports Car Accelerating/Speeding Up Fast - Exhaust](https://freesound.org/people/EvanBoyerman/sounds/754775/) (V6 3,2 com comando variável) | EvanBoyerman | CC BY 4.0 | trecho |
| `central` | [Sports Car Accelerating/Speeding Up Medium - Exhaust](https://freesound.org/people/EvanBoyerman/sounds/754776/) | EvanBoyerman | CC BY 4.0 | só conferência |
| `sedan_rali` | [subaru impreza start up-idle-launch limiter.wav](https://freesound.org/people/t33kno/sounds/369797/) | t33kno | CC0 | trecho |
| `sedan_rali` | [WRX - Exhaust sounds](https://freesound.org/people/ulose2piranha/sounds/273334/) | ulose2piranha | CC0 | trecho |
| `viatura` | [Muscle car sounds.mp3](https://freesound.org/people/Superhollyward/sounds/332636/) | Superhollyward | CC0 | medida |
| válvula de alívio | [Turbo Spooling and Blow Off.WAV](https://freesound.org/people/EwanPenman11/sounds/659544/) | EwanPenman11 | CC0 | medida |

**Onde a referência é parecida, e não a mesma:** a `perua` usa um V8 de corrida aspirado e um V8 biturbo de outra marca; a `cunha` usa um V6 injetado (o som de carburador é da síntese); o `touge` usa o irmão de 3,0 litros. A gravação da subida de montanha tem vários carros e o autor diz que um deles é rotativo, sem dizer qual: o trecho do `shibuya` foi escolhido pela conta (seis faces por três voltas, troca de marcha perto de 8.000 rpm). Não achei gravação livre de rotativo identificada pelo nome.

**Busca:** a página de busca do freesound é vedada a robôs (`robots.txt`). As primeiras buscas foram automáticas, antes de eu ver isso; depois parei e usei só as páginas dos sons já achados. Para procurar mais, faça à mão no navegador.

## Medidas
**Timbre.** No mesmo giro da gravação, a diferença média em 1/6 de oitava, até 3,3 kHz, ficou entre 1,5 e 6 dB (no `sedan_rali` com o pé embaixo, 8 dB: a gravação é abafada e de giro baixo, a do jogo é mais aberta de propósito).

**Cada um parece mais com a própria referência?** Só a síntese, sem os trechos gravados: 14 de 16 trechos com o pé embaixo e 6 de 6 com o pé fora. Os dois erros: a segunda gravação do `s` empata com o `touge` (5,2 dB cada um) e um trecho de giro baixo do V6 da `cunha` ficou mais perto do `rali80`. Com os trechos gravados por cima, 12 de 16, porque eles puxam para a gravação principal e afastam das outras. Duas gravações que não entraram na afinação também caíram no motor certo (`central` e `sedan_rali`). Refaz com `python3 tools/som/distancia.py`.

**Entre si**, mesmo giro (5.000 rpm), pé embaixo, em dB. A diagonal é o mesmo motor tocado duas vezes.

```
                    s   shibuya     touge     perua    rali80     cunha   central sedan_ral
s                 0.7       8.9       3.1       9.4       8.5       5.1       3.3       9.7
shibuya           9.0       0.5       7.1       6.7       3.7       9.3       9.8       6.3
touge             3.1       7.2       0.7       8.3       7.0       5.2       4.0       8.5
perua             9.4       6.7       7.9       0.6       5.7      11.4      11.1       4.1
rali80            8.5       3.6       6.8       5.7       0.4       8.9       9.5       5.4
cunha             5.1       9.2       5.5      11.4       8.9       0.5       3.4      11.8
central           3.2       9.9       4.4      11.3       9.6       3.4       0.7      11.7
sedan_rali        9.8       6.2       8.1       4.1       5.3      11.8      11.5       0.5
mesmo motor até 0.7 dB; motores diferentes de 3.1 a 11.8 dB
```

Os mais próximos são os seis cilindros aspirados e o `s` (de 3 a 5 dB); turbo, válvula, marcha lenta, estalo e o pulo do `central` separam mais ainda e não entram nesta conta.

**Volume.** Aceleração cheia de 40% a 97% do corte: -17,5 LUFS em todos, o mesmo do motor do jogo original. Marcha lenta: -28,5 LUFS em todos. Pico até 0,86 nas puxadas; nada estoura.

**Processador** (Node e Chromium desta máquina, um segundo de som): motor original 1,1 a 1,6% do tempo, os novos de 1,0 a 2,2%. Montar o banco de motores leva 70 a 85 ms contra 55 do original, uma vez, no primeiro toque. Em celular de verdade não foi medido.

## Ferramentas
Precisam de numpy, scipy, pillow e ffmpeg, e das gravações baixadas em `temp/som-ref/<número>.mp3` (não vão no repositório).
- `python3 tools/som/afina.py 6 [ids]`: toca a síntese no giro da gravação, compara e corrige o timbre; no fim iguala o volume.
- `python3 tools/som/corta.py [ids]`: corta os ciclos. Depois rode `afina.py --volume`.
- `python3 tools/som/confere_ordens.py [ids]` e `distancia.py [--trechos]`: conferência em número.
- `node --test tests/motores.test.js`, `PORTA=... node testes/som.js` (navegador, os dois caminhos) e `testes/som-jogo.js` (dentro do jogo).
