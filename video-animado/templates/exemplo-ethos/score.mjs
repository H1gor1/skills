// Trilha original: 80 bpm (batida = 0,75 s), ré maior. Os efeitos leem os tempos de timeline.mjs.
import { DURATION, T } from './timeline.mjs';
export function score(m) {
  const B = .75, chords = [ // [início, baixo, notas]
    [6, 47, [59, 62, 66, 69]], [9, 43, [59, 62, 67, 69]], [12, 38, [57, 62, 66, 69]], [15, 45, [57, 61, 64, 69]], [18, 43, [59, 62, 67, 71]],
    [21, 38, [57, 62, 66, 69]], [24, 40, [59, 62, 67, 71]], [27, 45, [57, 61, 64, 71]], [29.25, 38, [57, 62, 66, 69]],
  ];
  // abertura: poucas notas, deixa o papel respirar
  for (const [t, n, v] of [[T.land, 74, .2], [3, 69, .15], [3.75, 71, .16], [4.5, 74, .18], [T.dot, 66, .26], [T.dot, 78, .15]]) m.pluck(t, n, v, { dur: 3.2 });
  m.pad(2.4, 6, [50, 57, 62], .016);
  chords.forEach(([t, bass, ns], i) => {
    const end = chords[i + 1]?.[0] ?? DURATION - .6, last = i === chords.length - 1;
    m.pad(t - .3, end, [bass + 12, ...ns.slice(0, 3)], .019); m.pluck(t, bass, .24, { dur: 3.4, bright: .7, send: .25 });
    const pat = [0, 2, 1, 3, 2, 1, 3, 2]; if (!last) for (let k = 0; t + k * B / 2 < end - .01; k++) m.pluck(t + k * B / 2, ns[pat[k % 8]] + (k % 8 === 3 ? 12 : 0), k % 2 ? .075 : .105, { pan: Math.sin(k * 1.9) * .5, dur: 2, bright: .4 });
    else ns.forEach((n, k) => m.pluck(t + k * .09, n + 12, .15, { dur: 3.6, pan: k * .25 - .4 }));
  });
  // melodia
  for (const [t, n, v = .17] of [[7.5, 78], [8.25, 76], [9, 74], [10.5, 71], [11.25, 74], [12, 78, .2], [13.5, 81], [15, 76], [16.5, 73], [18, 74], [19.5, 79], [21, 81, .2], [22.5, 78], [24, 79, .2], [25.5, 83], [26.25, 81], [27, 76], [28.5, 73], [29.25, 74, .24], [30.75, 81, .16], [31.5, 86, .14]]) m.pluck(t, n, v, { dur: 3, bright: .6, pan: .12 });

  // efeitos, bem baixos
  m.noise(.2, T.land, { f: p => 500 + 260 * Math.sin(p * 10), vol: .035, env: p => Math.abs(Math.sin(p * Math.PI * 3.2)) * (1 - p * .5) });
  m.thump(T.land, .16, 200, 90, .09);
  m.noise(...T.draw, { f: p => 3100 + 700 * Math.sin(p * 41), q: 1.6, vol: .05, env: p => (.35 + .65 * Math.abs(Math.sin(p * 27))) * Math.min(1, p * 12, (1 - p) * 12), pan: p => Math.sin(p * 6.28 + 3.6) * .4, send: .08 });
  m.thump(T.dot, .34, 170, 60, .16);
  m.whoosh(T.toNight[0], T.toNight[1] + .2, .15); m.whoosh(T.toMoon[0], T.toMoon[1] + .1, .13, -1);
  for (let t = 7.2, k = 0; t < 11.9; t += .1875, k++) { const g = Math.min(1, (t - 7.2) / 1.5, (11.9 - t) / 1.1); m.noise(t, t + .11, { f: () => (k % 4 ? 850 : 480), vol: (k % 4 ? .024 : .05) * g, env: p => (1 - p) ** 2 * Math.min(1, p * 20), pan: () => -.4 + (t - 7.2) * .12, send: .2 }); }
  for (const [r, n] of [[T.sepia, 83], [T.dark, 78], [T.light, 86]]) { m.thump(r[0], .1, 420, 180, .04); m.pluck(r[0], n, .06, { dur: 1.2 }); m.whoosh(r[0], r[1] + .1, .05); }
  m.whoosh(...T.toLaptop, .12); m.whoosh(...T.toKindle, .12); m.whoosh(...T.gather, .1, -1); m.whoosh(T.morph[0], T.morph[1] + .1, .1);
  for (const t of [T.toLaptop[1], T.toKindle[1]]) m.thump(t, .14, 160, 70, .1);
  m.thump(T.morph[1], .24, 150, 50, .2); m.thump(T.cta, .1, 300, 140, .05);
  m.reverb(.55);
}
