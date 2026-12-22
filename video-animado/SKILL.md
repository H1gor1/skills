---
name: video-animado
description: Gera vídeos animados em estilo desenhado à mão (trailer de produto, teaser, lançamento, anúncio, explicativo, abertura) com câmera contínua, transições suaves em que uma forma vira a próxima cena, textos e trilha original, usando a marca de qualquer produto ou site. Use quando pedirem para criar um vídeo, trailer, teaser ou animação de um produto, site, app ou ideia, e também para mudar textos, tempos, cenas ou trilha de um vídeo já feito com esta skill.
---

# Vídeo animado

Cada frame é uma função pura do tempo, desenhada em Canvas 2D (`draw(ctx, t)`), capturada no Chrome e codificada com ffmpeg. Não usa pacotes npm nem banco de imagens ou músicas. Saída: 1920x1080 horizontal.

Antes de criar cenas, leia `references/estilo.md`, a gramática visual medida frame a frame em `references/full.mp4`.

`templates/exemplo-ethos/` é um trailer completo de 33 s, feito para um leitor de livros. Use como referência de código, **nunca** como conteúdo: nome, cores, logo, textos e personagem devem vir do produto pedido. `references/marca-exemplo-ethos.md` mostra como registrar uma marca.

## Fluxo

1. **Extraia a marca** do site ou dos arquivos do usuário: cores, fontes, logo (SVG de preferência), frases e fatos. Anote em `marca.md` na pasta do projeto. Não invente números, notas ou depoimentos.
2. **Escolha o personagem**: de preferência um elemento da logo ou o objeto central do produto. Não use o mascote do vídeo de referência.
3. **Escreva o roteiro como uma cadeia de formas**: para cada cena, a ideia, a legenda (até 5 palavras) e *qual forma dela abre a próxima*. Se não houver essa forma, a cena ainda não está pronta. Termine voltando ao personagem ou à logo.
4. **Copie** `templates/exemplo-ethos/` para uma pasta de trabalho do usuário e refaça as cenas ali. Não edite o exemplo.
5. **Aplique a marca** no topo de `scenes.mjs` (abaixo).
6. **Defina os tempos** em `timeline.mjs`. Imagem e trilha leem o mesmo arquivo.
7. **Desenhe** com as funções de `engine/sketch.mjs`.
8. **Revise com folhas de contato** antes de renderizar tudo.
9. **Gere a trilha, renderize e confira o vídeo pronto.**

```
node SKILL/scripts/render.mjs --project DIR --stills 1,2.5,4,6 --out folha.jpg
node SKILL/scripts/audio.mjs  --project DIR
node SKILL/scripts/render.mjs --project DIR --out video.mp4
```

Outras opções: `--from 5 --to 8` (só um trecho), `--mute`, `--workers N` (padrão 3; use 2 com pouca memória), `--fps`, `--serve` (prévia ao vivo no navegador).
Requisitos: Node 22+, Chrome ou Edge, ffmpeg (Windows: `winget install Gyan.FFmpeg`).

## Aplicar outra marca

No topo de `scenes.mjs`, com os arquivos de fonte na pasta do projeto:

```js
import * as S from '/engine/sketch.mjs';
Object.assign(S.THEMES.paper, { bg: '#f4f7f5', surface: '#ffffff', ink: '#14231c', soft: '#52665c', hair: '#cfdcd4', accent: '#0f7a4f' });
document.fonts.add(await new FontFace('Marca', 'url(/project/marca.woff2)', { weight: '700' }).load());
S.FONT.display = s => `700 ${s}px Marca`;   // também: FONT.read e FONT.sans
```

- Troque `sepia` e `night` só se o vídeo usar esses temas.
- Logo em SVG: converta o `d` em pontos com `getPointAtLength` (veja `loadFeather`). Com pontos, ela pode ser desenhada aos poucos, curvar e surgir de outra forma. `feather` é a logo do exemplo; não use em outra marca.
- Fontes que já vêm em `assets/fonts/`: Fraunces, Newsreader e Karla. Servem de padrão quando o produto não tem fonte própria.

## Motor (`engine/sketch.mjs`)

| Função | Para quê |
|---|---|
| `seg(t,a,b,curva)` | progresso 0 a 1; base de toda animação |
| `ease.io / out / back / sine` | câmera / entrada / assentar com leve exagero / flutuar |
| `shape`, `ink`, `hatch`, `fill` | forma completa, traço (com `prog` para desenhar aos poucos), hachura, cor |
| `rrect`, `ellipse`, `bez`, `line`, `resample` | formas como listas de pontos |
| `zoomAt` + `expLerp` | zoom em um ponto; interpole a escala com `expLerp`, senão ele "dispara" |
| `iris` | a próxima cena nasce dentro de um círculo desenhado |
| `burst`, `speed` | riscos que acompanham zoom e panorâmica |
| `title`, `label`, `paragraphs` | textos com as fontes da marca |

A trilha usa `engine/synth.mjs` (`pluck`, `pad`, `noise`, `whoosh`, `thump`, `reverb`). Componha uma nova para cada vídeo; a do exemplo serve de ponto de partida.

## Regras que evitam retrabalho

- Nada de `Math.random()` ou `Date`: use `rnd(i, semente)`. Os frames são renderizados fora de ordem, em paralelo.
- Objeto com várias camadas que entra ou sai com transparência precisa ir em camada própria (veja `device` no exemplo), senão vira um fantasma cinza.
- Legenda e personagem não dividem a mesma área.
- A cena seguinte já deve estar em movimento quando a transição termina.

## Conferência final

- Folha densa (um frame a cada 0,1 s) em **cada** transição: sem salto, sem quadro vazio.
- Legendas legíveis por pelo menos 1,5 s; acentos corretos.
- Nada do exemplo sobrou: procure por "Ethos" no projeto quando o produto for outro.
- `ffprobe`: 1920x1080, 24 fps, h264 yuv420p, áudio com a mesma duração.
- Volume entre -17 e -14 LUFS, pico abaixo de -1 dBFS.
- Diga ao usuário que a trilha foi conferida por medição, não de ouvido.
