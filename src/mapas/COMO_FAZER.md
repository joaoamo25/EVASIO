# Como fazer um mapa

Um mapa é uma pasta `src/mapas/<id>/` com dois arquivos:

- `index.js`: a **ficha**. Só dado: estrada, clima, regras, textos. Roda no Node, sem tela. Não importe three aqui.
- `mundo.js`: o **desenho**. Só é baixado quando alguém escolhe o mapa.

Os ids `praia`, `campo`, `outback`, `novayork` e `toquio` já estão no catálogo (`src/mapas/index.js`). Criou a pasta, o mapa aparece. Não precisa mexer em mais nada do jogo.
Exemplo completo usando todas as peças: `src/mapas/teste/`.

## Ver e testar

```
npx vite --host 127.0.0.1 --port <SUA PORTA>          # abra /?mapa=<id>
MAPA=<id> node testes/bot.mjs 8 .6,.9,1.2             # dificuldade, sem tela
PORTA=<..> ../../vez.sh 120 node testes/mapa.cjs <id> p '[{"d":100},{"d":2000,"cam":1},{"seg":30}]'   # fotos em testes/saida/
PORTA=<..> ../../vez.sh 200 node testes/troca.cjs campo <id> campo   # entra e sai do mapa, mede memória
```
Em `mapa.cjs`: `d` põe o carro parado naquele metro; `cam` 0 perto, 1 longe; `orb` câmera livre (`{"azimuth":2.5,"pitch":0.2,"radius":9,"height":0.9,"fov":55}`); `seg` faz o robô dirigir; `paleta` troca as cores do céu sem editar a ficha.

## A ficha

```js
export default {
  nome:'Praia', ordem:1, lugar:'Ilha vulcânica ao entardecer',
  estrada:{
    altura:8,                                   // altura da largada em metros. O mar é sempre 0.
    faixas:{ida:2, volta:2, largura:3.4, canteiro:0, margem:.55},   // volta:0 = mão única. Também aceita posições: ida:[1.7,5.1]. Mão inglesa: ida:[-1.7], volta:[1.7]
    trechos:[                                   // na ordem. curva em graus (+ direita), subida em %, largura total do piso em m (opcional)
      {m:400}, {m:260,curva:35}, {m:300,curva:-50,subida:2,largura:11}
    ],
    // ou pontos:[[x,z,y,largura?], ...] quando o lugar no mundo importa. -z é o norte.
    piso:'asfalto',                             // 'terra' | 'areia' | {tipo:'terra',aderencia:.76,aspereza:2.1,poeira:1,corPoeira:[r,g,b]}
    //   no objeto cabem ainda fora:'areia' (o que tem depois da borda) e em:(d,l)=>'cascalho' (chão que muda de lugar).
    //   tipos: asfalto, molhado, terra, cascalho, areia, grama. O que cada um faz com o pneu: src/piso.js
    acostamento:.43,                            // metros entre o fim do piso e a barreira (onde o carro bate)
    guia:.14,                                   // altura da guia, 0 sem
    tuneis:[[900,1100]],                        // só escurece e acende a luz de túnel; o tubo é você que desenha
    ambiente:{mar:.6, vento:.3, mata:0}         // som de fundo, 0 a 1
  },
  clima:{
    estilo:'praia',                             // OBRIGATÓRIO: 'praia' | 'dolomitas' | 'outback' | 'novayork' | 'toquio' | 'noite' (src/clima.js)
    molhado:0, chuva:0, nuvem:0,                // opcional, 0 a 1 ou função de d. Sem isto vale o `tempo` do estilo.
    nevoa:0, visao:1,                           // neblina extra 0 a 1; multiplica até onde se enxerga
    paleta:{ /* ver abaixo */ }
  },
  regras:{
    meta:5000,                                  // onde escapa. A estrada tem que ter pelo menos 900 m além disso.
    tempo:170, estrelas:[0,800,1700,2700,3800],
    bloqueios:[{d:1500,sides:[-1]}],            // sides: lado fechado. Dois lados = dois bloqueios seguidos, 48 m entre eles. Ponha em reta.
    vao:4.6, viaturas:4, agressividade:1,       // agressividade: .7 mansa, 1 serra, 1.4 brava
    trafego:{ida:[60,60],volta:[70,80],velocidade:[15.7,7.4],tintas:[2,4]}   // [mínimo, sorteado] em metros entre carros
  },
  carros:['s'],                                 // carros do lugar, pra garagem
  textos:{saida:'farol', frase:'...', fugiu:'...', fechou:'...'},
  imagens:[],                                   // texturas da base além das básicas: 'schist','slate','bark','groves'...
  monta:async ctx=>(await import('./mundo.js')).monta(ctx)
}
```
O que faltar em `regras` vem de `regrasPadrao` (`src/chase.js`). Alvo de dificuldade: por volta de 60% de fuga com o robô em .9 no primeiro mapa, caindo até uns 30% no último. **Curva:** raio = metros / (graus × 0,01745). Abaixo de uns 60 m de raio vira freada forte; 120 a 250 m é o gostoso de fazer rápido.

### Clima: primeiro o estilo, depois a paleta
**Toda ficha precisa de `clima.estilo`** com um dos climas prontos de `src/clima.js`: `praia`, `dolomitas`, `outback`, `novayork`, `toquio` ou `noite`. É o estilo que acende farol, facho no ar, halo das lâmpadas, giroflex, risco de luz no asfalto molhado, contorno do carro e a cor final da imagem. **Só `paleta.noite:1` não acende nada disso.** Nome errado para o jogo com aviso.

O estilo já traz sol, névoa, chuva e cor prontos. Use sem paleta primeiro e olhe as fotos. Mudança boa pro clima todo vai em `src/clima.js`; `paleta` é só o ajuste do seu mapa, por cima. Cada campo é opcional, número/lista ou função de `d` (a cor muda no caminho):

| campo | o que é | exemplo dia | exemplo noite |
|---|---|---|---|
| `sol` | [rumo, altura] em **graus**, 0 = norte (no clima.js é em radianos) | [-35,24] | [-31,12] |
| `luz` | cor do sol ou da lua | [1.15,1.02,.82] | [.16,.21,.30] |
| `sombra` | luz que vem do céu | [.46,.52,.62] | [.11,.13,.18] |
| `nevoa` | cor da distância | [.70,.79,.88] | [.07,.09,.13] |
| `poente` | 0 dia, 1 pôr do sol nas nuvens | 0 | 0 |
| `noite` | escurece o céu, 0 a 1. Mude junto com o estilo, nunca sozinho | 0 | 1 |
| `tom` | multiplica o céu todo | [1,1,1] | |
| `clarao` | brilho no horizonte [r,g,b,queda] | | [.08,.05,.04,5] |
| `chao` | mapa sem mar: cor do chão lá longe | [.3,.3,.3] | |

Sem `chao`, tudo abaixo do horizonte é mar no nível 0.

## O mundo

```js
import {criaPista,criaTerreno,criaEspalhador,montaMundo,poeHorizonte,perfis} from '../pecas/monta.js'
export async function monta(ctx){
  const ceu=await poeHorizonte(ctx,'horizonte_praia.webp',{repete:3})
  const terreno=criaTerreno(ctx,{mar:true, altura:(x,z,q)=>!q?-14 : q.l<0 ? q.y-q.borda*.2 : q.y+q.borda*.3})
  const pista=criaPista(ctx,{centro:'dupla',corCentro:'amarela',direita:[perfis.calcada()],esquerda:[perfis.mureta()]})
  return montaMundo(ctx,[terreno,pista,ceu])
}
```
Tudo sai de `../pecas/monta.js`. A lista completa de opções está no comentário em cima de cada função.

| peça | arquivo | pra quê |
|---|---|---|
| `criaPista` | pista.js | piso (asfalto seco/molhado ou terra), faixas pintadas, bordas. `perfis`: `guia`, `calcada`, `mureta`, `grade`, `acostamento`, ou uma lista de pontos sua. `esquerda`/`direita` aceitam função de d. `detalhe(malha,d0,d1)` acrescenta o que quiser. |
| `criaTerreno` | terreno.js | chão por `altura(x,z,q)`; abre caminho pra estrada sozinho. `mar:true` liga água rasa, onda e espuma. `glsl` troca a cor do chão (`vec3 corChao(vec3 p,vec3 n,vec4 m,float perto)`). |
| `criaEspalhador` | espalha.js | árvore, pedra, placa, barraca: milhares por pouco. Até 3 níveis de detalhe por tipo. `chao:terreno`. |
| `criaCidade` + `quarteiroes` | cidade.js | prédios com fachada e vitrine de imagem, janela acesa sorteada. |
| `criaLetreiros` | cidade.js | painel, neon e outdoor que brilham e tingem a rua. |
| `criaPostes`, `criaLuzes` | luzes.js | poste com halo; `criaLuzes({fontes})` leva a luz de tudo pro chão, carro e parede, e desliga a poça de luz do clima. Com `lado:'ambos'` o risco no asfalto molhado cai em cima das suas lâmpadas. |
| `poeHorizonte` | ceu.js | fundo distante. `luz` acende as janelas da imagem. |
| `carregaImagens` | imagem.js | nome puro = `public/arte/`; `'./mapas/<id>/x.webp'` = arquivo seu em `public/mapas/<id>/`. |
| `Malha`, `materialPadrao`, `materialProprio`, `ACAB`, `CAMADA` | base.js | modelar em código. `caixa`, `tubo`, `bolota`, `folhagem`, `face`. Um material só serve pro mapa todo. |

`q` (de `altura`, `mascara` e `terreno.perto.acha(x,z)`) é o ponto da estrada mais perto: `d` metro, `l` lateral (+ direita), `borda` metros além do fim do piso, `y` altura da pista. É reaproveitado: copie se for guardar. É `null` a mais de 1600 m.

### Regras que evitam dor de cabeça
- **Luz:** material seu usa `materialProprio(u,'void main(){...}')` e chama `iluminado(cor,n,P,1.)` e `aerial(cor,P)`. É isso que faz farol, giroflex e poste funcionarem. `farol`, `giro`, `noite` e `brilhoCeu` já estão declarados: não repita `uniform` deles. `MeshStandardMaterial` do three fica preto.
- **Camadas:** `CAMADA.SOLIDO` faz sombra e aparece no reflexo; `SEM_SOMBRA` só reflexo; `LONGE` só na tela. Use a mais barata que servir.
- **Orçamento** (tela 960 x 540, como sai em `mapa.cjs`): até ~150 desenhos e ~900 mil triângulos. A serra fica entre 100 e 177.
- **Coordenadas:** `roadPoint(d,l,altura)` dá o ponto no mundo; `heading(d)` é o rumo. Modelo no espalhador olha pra `-z`; com `d` e `giro:0` ele olha pro sentido da estrada.
- **Sorteio** sempre com o `acaso` que a peça entrega, nunca `Math.random()`: o mundo tem que ser igual toda vez.
- **Uniforme novo:** passe em `materialProprio(...,{uniforms})`. Não escreva direto em `ctx.u`.
- **Memória:** peça sua com geometria ou textura precisa de `solta()`. Confira com `troca.cjs`: o número de texturas tem que voltar ao começo.
- Peça sua é um objeto com qualquer um destes: `raiz`, `noTrecho(i,grupo)` (pedaço de 80 m; marque `mesh.userData.own=true`), `configura(view)`, `comeca(e)`, `update(e)`, `agua(e)`, `solta()`. `e` traz `d, s, tempo, camera, view, forca, emVolta, orbita`.
- Nada de marca de verdade, placa válida ou luz grande piscando acima de 3 vezes por segundo.
