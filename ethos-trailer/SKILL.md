---
name: ethos-trailer
description: Cria vídeos e trailers animados do Ethos Reader (ethosreader.com) em estilo desenhado à mão, com câmera contínua e transições suaves em que uma forma vira a próxima cena. Use quando pedirem trailer, vídeo de lançamento, teaser, anúncio, reel ou animação do Ethos, ou "um vídeo igual àquele", e também para mudar textos, tempos, cenas ou trilha de um vídeo já feito com esta skill.
---

# Trailer do Ethos

Cada frame é uma função pura do tempo, desenhada em Canvas 2D (`draw(ctx, t)`), capturada no Chrome e codificada com ffmpeg. Não usa pacotes npm nem banco de imagens ou músicas.

Antes de criar cenas, leia:
- `references/estilo.md`: a gramática visual, medida frame a frame no vídeo de referência.
- `references/marca.md`: cores, fontes, logo e o que pode ser afirmado sobre o produto.

## Fluxo

1. **Copie o modelo** `templates/trailer/` para uma pasta do projeto do usuário. Não edite o modelo para um vídeo específico.
2. **Confira os fatos** em https://ethosreader.com. Preço, plataformas e chamada mudam; o site vence `marca.md`.
3. **Escreva o roteiro como uma cadeia de formas**: para cada cena, a ideia, a legenda (até 5 palavras) e *qual forma dela abre a próxima*. Se não houver essa forma, a cena ainda não está pronta.
4. **Defina os tempos** em `timeline.mjs`. Imagem e trilha leem o mesmo arquivo.
5. **Desenhe** em `scenes.mjs` com as funções de `engine/sketch.mjs`.
6. **Revise com folhas de contato** antes de renderizar tudo.
7. **Gere a trilha, renderize e confira o vídeo pronto.**

```
node SKILL/scripts/render.mjs --project DIR --stills 1,2.5,4,6 --out folha.jpg
node SKILL/scripts/audio.mjs  --project DIR
node SKILL/scripts/render.mjs --project DIR --out trailer.mp4
```

Outras opções: `--from 5 --to 8` (só um trecho), `--mute`, `--workers N` (padrão 3; use 2 com pouca memória), `--fps`, `--serve` (prévia ao vivo no navegador).
Requisitos: Node 22+, Chrome ou Edge, ffmpeg (Windows: `winget install Gyan.FFmpeg`).

## Motor (`engine/sketch.mjs`)

| Função | Para quê |
|---|---|
| `seg(t,a,b,curva)` | progresso 0 a 1; base de toda animação |
| `ease.io / out / back / sine` | câmera / entrada / assentar com leve exagero / flutuar |
| `shape`, `ink`, `hatch`, `fill` | forma completa, traço (com `prog` para desenhar aos poucos), hachura, cor |
| `feather`, `featherPts` | a pena; `x,y` é a ponta, `rot` gira nela, `bend` curva o topo |
| `zoomAt` + `expLerp` | zoom em um ponto; interpole a escala com `expLerp`, senão ele "dispara" |
| `iris` | a próxima cena nasce dentro de um círculo desenhado |
| `burst`, `speed` | riscos que acompanham zoom e panorâmica |
| `title`, `label`, `paragraphs` | textos com as fontes da marca |

A trilha usa `engine/synth.mjs` (`pluck`, `pad`, `noise`, `whoosh`, `thump`, `reverb`).

## Regras que evitam retrabalho

- Nada de `Math.random()` ou `Date`: use `rnd(i, semente)`. Os frames são renderizados fora de ordem, em paralelo.
- Objeto com várias camadas que entra ou sai com transparência precisa ir em camada própria (veja `device`), senão vira um fantasma cinza.
- Legenda e personagem não dividem a mesma área.
- A cena seguinte já deve estar em movimento quando a transição termina.
- Não use o mascote do vídeo de referência. O personagem do Ethos é a pena.

## Conferência final

- Folha densa (um frame a cada 0,1 s) em **cada** transição: sem salto, sem quadro vazio.
- Legendas legíveis por pelo menos 1,5 s; acentos corretos.
- `ffprobe`: 1920x1080, 24 fps, h264 yuv420p, áudio com a mesma duração.
- Volume entre -17 e -14 LUFS, pico abaixo de -1 dBFS.
- Diga ao usuário que a trilha foi conferida por medição, não de ouvido.
