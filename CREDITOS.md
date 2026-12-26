# Créditos

- **Imagens** da capa, dos cartões de mapa, dos horizontes, das fachadas e dos letreiros: geradas por IA no Higgsfield (Seedream 5.5 e Nano Banana 3), com tratamento próprio.
- **Mapa de Tóquio**: painéis abstratos, portas de enrolar, placas e toldos de `public/mapas/toquio/rua.webp` são desenhados por conta em `tools/toquio_texturas.py`, sem imagem de fora. `horizonte.webp` é o horizonte de cima sem a torre.
- **Mapa de Nova York**: `public/mapas/novayork/` sai de `tools/vitrines-novayork.py`, que recombina a arte acima (vitrines e fachadas) com letreiros de nomes genéricos em Anton e IBM Plex. Prédios, mobiliário, viaduto, túnel e ponte são modelados em código. Os carros parados reaproveitam a frota da base (MIT).
- **Fontes** (SIL Open Font License): Inter Tight, Michroma, Archivo, Dela Gothic One, Anton, IBM Plex Sans Condensed, IBM Plex Mono.
- **Som dos motores**: síntese própria, com timbre medido em gravações do freesound.org e, em parte dos carros, pedaços delas cortados em ciclos, filtrados e comprimidos. A lista completa, com o que é medida e o que é trecho, está em `docs/SOM.md`.
  - CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/): "vehicle car porsche 911 revving engine motor boxer", de jerry.berumen (https://freesound.org/people/jerry.berumen/sounds/772802/); "Count down and drive away car rally gravel.wav", de luminadii (https://freesound.org/people/luminadii/sounds/336787/); "DeLorean DMC-12 (V6 PRV engine)", de SkyernAklea (https://freesound.org/people/SkyernAklea/sounds/623436/); "Sports Car Accelerating/Speeding Up Fast - Exhaust", de EvanBoyerman (https://freesound.org/people/EvanBoyerman/sounds/754775/).
  - CC0: "Rally Car Takeoff", de monte32 (814880); "subaru impreza start up-idle-launch limiter.wav", de t33kno (369797); "WRX - Exhaust sounds", de ulose2piranha (273334); "porsche_911.wav", de mharo (55727); "Nissan Maxima burnout", de audible-edge (71740); "S63 AMG V8 Engine Revs", de marcelweiss (505321); "Muscle car sounds.mp3", de Superhollyward (332636); "Turbo Spooling and Blow Off.WAV", de EwanPenman11 (659544).

## Mapa da praia

- Texturas CC0 da Poly Haven (polyhaven.com): `rock_wall_10` (muro de pedra) e `palm_bark` (casca do coqueiro).
- Texturas CC0 da ambientCG (ambientcg.com): `LeafSet022`, `LeafSet023`, `Foliage001`, `Foliage002`, `Foliage006` (folhas do atlas), `Ground080` (areia), `Grass004` (grama) e `Rock030` (pedra vulcânica).
- Ilha, vulcão, nuvens, coqueiros, hotéis, farol e o resto: feitos por nós em código, em `tools/praia/` e `src/mapas/praia/`. As fachadas vêm de `public/arte/fachadas_praia.webp`.
- **Outback** (capim, árvores, terra e placas em `public/mapas/outback/`): feito por conta própria em Blender, numpy e SVG, com os geradores em `tools/outback/`. Texto das placas em Inter (SIL Open Font License), já desenhado na imagem.

## Código de terceiros (MIT)

- Strada, de Leonxlnx e colaboradores: https://github.com/Leonxlnx/Strada
- three.js: https://github.com/mrdoob/three.js
- meshoptimizer, de Arseny Kapoulkine: https://github.com/zeux/meshoptimizer. `src/pacote.js` é adaptado do decodificador de referência.

Os textos completos das licenças estão em `LICENCAS-TERCEIROS.txt`, e no jogo em Ajustes, Licenças.
