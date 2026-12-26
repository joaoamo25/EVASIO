<p align="center"><img src="docs/capa.jpg" alt="EVASIO: um cupê escuro foge de duas viaturas numa estrada molhada à noite"></p>

# EVASIO

[English](README.en.md)

Jogo de perseguição que roda no navegador, no computador e no celular. A polícia vai fechar a estrada: chegue ao fim antes dela.

**Grátis, sem cadastro, sem anúncio.** Feito em português, com controle, teclado ou toque.

[**Jogar agora**](https://joaoamo25.github.io/EVASIO/) · [**Baixar**](https://joaoamo25.github.io/EVASIO/EVASIO.zip) · [@joao.escala1p1](https://instagram.com/joao.escala1p1)

## Baixar e jogar sem internet

1. Baixe o [EVASIO.zip](https://joaoamo25.github.io/EVASIO/EVASIO.zip) e descompacte.
2. Dois cliques em `EVASIO.html`. Ele abre no Chrome, no Edge ou no Firefox.

É um arquivo só, com tudo dentro. Não instala nada.

No celular, abra o link de jogar, deite o aparelho e use **Adicionar à tela de início** pra ficar em tela cheia.

## Como se joga

| | Teclado | Controle Xbox | Controle PlayStation | Celular |
|---|---|---|---|---|
| Dirige | setas ou WASD | analógico esquerdo | analógico esquerdo | polegar esquerdo |
| Acelera e freia | cima e baixo | RT e LT | R2 e L2 | pedais à direita |
| Turbo | Shift ou N | X | quadrado | botão amarelo |
| Freio de mão | espaço | A | xis | botão redondo |
| Olha pra trás | B | RB | R1 | |

- Passe raspando nos carros pra encher o turbo. Vários seguidos valem mais.
- Parou cercado por 3 segundos, foi preso.
- O jogo avisa por qual lado passar no bloqueio.
- Controle sem marca também funciona: em **Ajustes**, use **Ensinar os botões**.

## Os mapas

<p align="center"><img src="docs/cinco-mapas.jpg" alt="Os cinco mapas, em imagens do próprio jogo: praia, Dolomitas, outback, Nova York e Tóquio"></p>

| | Mapa | Clima | Até onde fugir |
|---|---|---|---|
| 1 | **Praia** (Havaí) | fim de tarde, sol | 5,1 km, até o farol |
| 2 | **Dolomitas** (Itália) | noite, asfalto molhado | 5,4 km, até o túnel |
| 3 | **Outback** (Austrália) | poente, terra | 5,1 km, até o fim do desfiladeiro |
| 4 | **Nova York** (Estados Unidos) | crepúsculo depois da chuva | 4,9 km, até a ponte |
| 5 | **Tóquio** (Japão) | noite, chuva | 5,0 km, até o túnel |

Cada mapa abre quando você escapa do anterior. No modo treino, todos ficam abertos.

## A garagem

| Carro | Jeito | Potência | Peso | De casa |
|---|---|---|---|---|
| **ESCALA S** | Cupê de motor traseiro. Equilibrado, aceita erro. | 480 cv | 1.645 kg | Praia |
| **ESCALA SHIBUYA** | Kit largo e asa alta. Anda muito, amassa fácil. | 280 cv | 1.375 kg | Tóquio |
| **ESCALA TOUGE** | Solta a traseira e segura no pé. Nasceu pra descer serra. | 287 cv | 1.540 kg | Dolomitas |
| **ESCALA PERUA** | Perua de família com motor de corrida. Pesada e dura. | 600 cv | 2.225 kg | Nova York |
| **ESCALA RALI 80** | Quadradão de rali dos anos 80. Aguenta tudo. | 200 cv | 1.325 kg | Outback |
| **ESCALA CUNHA** | Curto e baixo, em forma de cunha. Vira num sopro. | 190 cv | 1.055 kg | Outback |
| **ESCALA CENTRAL** | Motor no meio. Preciso na curva e o mais frágil. | 274 cv | 1.445 kg | Tóquio |
| **ESCALA SEDÃ** | Sedã de rali com asa. Faz tudo bem. | 280 cv | 1.545 kg | Tóquio |

São desenhos nossos, inspirados em famílias de carro. Nenhum tem logotipo, nome ou placa de verdade.

## Rodar o código

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```
npm install
npm run dev      # abre em http://127.0.0.1:5173
npm run build    # site pronto em dist/
npm run baixar   # arquivo único em baixar/EVASIO.html
```

| Pasta | O que tem |
|---|---|
| `src/chase.js` | regras da fuga e a cabeça da polícia |
| `src/fichas.js`, `src/chassis.js` | física e a ficha de cada carro ([como funciona](docs/FISICA.md)) |
| `src/mapas/` | um mapa por pasta ([como fazer o seu](src/mapas/COMO_FAZER.md)) |
| `oficina/` | gera os carros em 3D por código, com o Blender em Python |
| `testes/bot.mjs` | robô que joga sem tela, pra medir a dificuldade |

## Quem fez

João, da [Escala 1:1](https://instagram.com/joao.escala1p1).

Quer um jogo desse com a sua marca? Me chama no direct.

## Licença

Grátis pra jogar, estudar e mudar **sem fins comerciais** ([PolyForm Noncommercial](LICENSE)). Pra usar ganhando dinheiro, precisa de licença comercial: chama no [@joao.escala1p1](https://instagram.com/joao.escala1p1). O resumo está em [NOTICE.md](NOTICE.md). Código, sons, fontes e texturas de terceiros seguem a licença de cada autor: [CREDITOS.md](CREDITOS.md).

## Aviso

É ficção. Na rua, dirija direito. O jogo tem luz piscando, em ritmo abaixo de 3 vezes por segundo; com **reduzir movimento** ligado no aparelho, ela fica parada.

