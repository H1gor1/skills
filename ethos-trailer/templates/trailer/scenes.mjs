import * as S from '/engine/sketch.mjs';
import { T } from './timeline.mjs';
const { W, H, THEMES, clamp, lerp, ease, seg, noise, rnd, ink, fill, shape, hatch, bez, ellipse, rrect, line, title, label, FONT } = S;
const P = THEMES.paper, N = THEMES.night;

const TEXT = [
  'José Dias dividia-se agora entre mim e minha mãe, alternando os jantares da Gloria com os almoços de Matacavallos. Tudo corria bem. Ao fim de dous annos de casado, salvo o desgosto grande de não ter um filho, tudo corria bem.',
  'Eu era advogado de algumas casas ricas, e os processos vinham chegando. Escobar contribuira muito para as minhas estréas no fòro.',
  'Demais, as nossas relações de familia estavam previamente feitas; Sancha e Capitú continuavam depois de casadas a amizade da escola, Escobar e eu a do seminario.',
];
const PCT = .58;

// ===================================================== 1. a pena e o livro
const DOT = [1214, 664];
const BL = [610, 742], TL = [636, 470], ST = [960, 512], SB = [960, 790], TR = [1284, 470], BR = [1310, 742];
const pageL = [...bez(ST, [880, 452], [740, 446], TL), ...bez(TL, [630, 560], [618, 650], BL), ...bez(BL, [730, 716], [880, 726], SB)];
const pageR = [...bez(ST, [1040, 452], [1180, 446], TR), ...bez(TR, [1290, 560], [1302, 650], BR), ...bez(BR, [1190, 716], [1040, 726], SB)];
const bookStroke = [...bez(SB, [880, 726], [730, 716], BL), ...bez(BL, [618, 650], [630, 560], TL), ...bez(TL, [740, 446], [880, 452], ST), ...bez(ST, [1040, 452], [1180, 446], TR), ...bez(TR, [1290, 560], [1302, 650], BR), ...bez(BR, [1190, 716], [1040, 726], SB), ST];
const bookR = S.resample(bookStroke, 500);

function featherPose(t) {
  const h = 400, [d0, d1] = T.draw, start = bookR[0];
  if (t < T.land) { // folha caindo: o balanço diminui até pousar
    const p = t / T.land, k = 1 - p, sw = Math.sin(p * Math.PI * 3.2 + .4) * k; const ang = sw * .75;
    const cx = start[0] + 118 + sw * 430, cy = lerp(-330, 760 - 190, ease.sine(p) * .35 + p * .65) - Math.abs(sw) * 40;
    const dx = -118, dy = 200; return { x: cx + dx * Math.cos(ang) - dy * Math.sin(ang), y: cy + dx * Math.sin(ang) + dy * Math.cos(ang), h, rot: ang, bend: -sw * .5 };
  }
  const q = t - T.land, settle = Math.exp(-q * 4.5) * Math.sin(q * 13);
  if (t < d0) { const an = seg(t, d0 - .45, d0 - .05, ease.sine); return { x: start[0], y: lerp(770, start[1], seg(t, T.land, d0 - .3, ease.sine)), h, rot: settle * .1 + an * .1, bend: settle * .55 - an * .15 }; }
  if (t < d1) { const p = seg(t, d0, d1, ease.sine), i = p * 499, a = bookR[Math.floor(i)], b = bookR[Math.min(499, Math.ceil(i))], c = bookR[Math.min(499, Math.floor(i) + 14)]; const vx = (c[0] - a[0]) / 60; return { x: lerp(a[0], b[0], i % 1), y: lerp(a[1], b[1], i % 1), h, rot: .1 - clamp(vx, -1, 1) * .16, bend: -clamp(vx, -1, 1) * .22 + Math.sin(t * 9) * .02 }; }
  const p = seg(t, d1 + .05, T.dot, ease.io), up = Math.sin(p * Math.PI) * 130, r = t - T.dot, tap = r > 0 ? Math.exp(-r * 6) * Math.sin(r * 16) : 0;
  const lift = seg(t, T.dot + .3, T.dot + 1.3, ease.io);
  return { x: lerp(ST[0], DOT[0], p) + lift * 90, y: lerp(ST[1], DOT[1], p) - up - lift * 150, h, rot: lerp(.1, .02, p) + Math.sin(p * Math.PI) * .16 + lift * .25, bend: tap * .4 - Math.sin(p * Math.PI) * .25 };
}

function rowsOn(ctx, side, p) { // linhas de texto que acompanham a curva da página
  for (let i = 0; i < 9; i++) {
    const q = clamp(p * 9 - i * .8); if (q <= 0) continue; const v = .16 + i * .078, x0 = side < 0 ? 676 : 1000, x1 = side < 0 ? 920 : 1244;
    const last = i === 8 || i === 4, len = last ? (side > 0 && i === 8 ? .82 : .6) : 1, y = u => { const k = side < 0 ? u : 1 - u; return 470 + v * 270 + 26 - Math.sin(k * Math.PI * .8 + .2) * 22 + k * 34; };
    if (side > 0 && i === 8) break; const pts = []; for (let j = 0; j <= 20; j++) { const u = j / 20 * len; pts.push([lerp(x0, x1, u), y(u)]); }
    ink(ctx, pts, { w: 4, color: '#9a8d77', seed: 40 + i + side, amp: 1.2, prog: q });
  }
}

function sceneBook(ctx, t) {
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
  const z = seg(t, T.toNight[0], T.toNight[1], p => ease.io(p)), s = S.expLerp(1, 15, z) * (1 + .03 * seg(t, 0, 6, ease.sine)), sp = [lerp(DOT[0], W / 2, z), lerp(DOT[1], H / 2, z)];
  ctx.save(); S.zoomAt(ctx, DOT, sp, s);
  ink(ctx, line([180, 792], [1740, 792]), { w: 2.2, color: '#b9ab91', seed: 2, amp: 1.5, prog: seg(t, .1, 1.5, ease.io) });
  const f = featherPose(t), draw = seg(t, T.draw[0], T.draw[1], ease.sine), body = seg(t, T.draw[1] - .5, T.draw[1] + .3, ease.sine);
  // sombra de contato
  const hgt = clamp(1 - (780 - f.y) / 700); if (t < T.draw[0] + .3) hatch(ctx, ellipse(f.x + 60, 796, 40 + 90 * hgt, 7), { angle: .05, gap: 3, alpha: .5 * hgt * (1 - seg(t, T.draw[0], T.draw[0] + .3)), dens: () => .9, len: 24, w: 1.3 });
  if (body > 0) {
    hatch(ctx, ellipse(960, 792, 400, 13), { angle: .05, gap: 4, alpha: .45 * body, dens: () => .8, len: 30 });
    const cover = [[596, 752], [622, 462], [1298, 462], [1324, 752], [975, 803], [945, 803]]; shape(ctx, cover, { color: P.accent, w: 5, seed: 12, fillA: body, prog: body, hatchA: .3 });
    for (const [pg, sd] of [[pageL, 21], [pageR, 22]]) { fill(ctx, pg, P.bg); fill(ctx, pg, P.surface, body); }
    hatch(ctx, pageL, { alpha: .2 * body, dens: u => clamp((u - .72) * 2.6), gap: 7, seed: 31 }); hatch(ctx, pageR, { alpha: .2 * body, dens: u => clamp((.28 - u) * 2.6), gap: 7, seed: 32 });
    const r = seg(t, T.draw[1] - .3, T.dot, ease.sine); rowsOn(ctx, -1, r); rowsOn(ctx, 1, r);
  }
  ink(ctx, bookR, { w: 6, color: P.ink, seed: 9, prog: draw, step: 7 });
  if (t > T.dot) { const r = t - T.dot; for (let i = 0; i < 3; i++) { const q = clamp((r - i * .13) / .9); if (q > 0 && q < 1) ink(ctx, ellipse(DOT[0], DOT[1], 12 + 95 * ease.out(q)), { w: 2.4, color: P.accent, closed: true, seed: 60 + i, alpha: (1 - q) * .8 }); } fill(ctx, ellipse(DOT[0], DOT[1], 8 * ease.back(clamp(r / .22))), P.ink); }
  S.feather(ctx, { ...f, fillA: 1 }); ctx.restore();
  title(ctx, 'Toda leitura tem uma pausa.', W / 2, 948, { t, a: 2.7, b: 5.85, size: 88, align: 'center' });
  if (z > 0 && z < 1) S.burst(ctx, sp[0], sp[1], { r0: 120, r1: 1250, alpha: .4 * Math.sin(z * Math.PI) });
}

// ===================================================== 2. a noite dentro do livro
const MOON = [1420, 318, 118];
const SMOKE = 'umanoitedestasvindodacidadeparaoengenhonovoencontreinotremdacentralumrapazaquidobairro'.split('');
const stars = Array.from({ length: 90 }, (_, i) => [rnd(i, 201) * W, rnd(i, 202) * 620, rnd(i, 203)]);
const hill = (y, amp, f, seed, dx) => { const o = [[-60, H + 40]]; for (let x = -60; x <= W + 60; x += 30) o.push([x, y + noise((x + dx) * f, seed) * amp + noise((x + dx) * f * 2.7, seed + 1) * amp * .3]); o.push([W + 60, H + 40]); return o; };
const trainX = u => lerp(-300, 1690, clamp(u / 7.2)); // u: tempo na cena; x da chaminé

function sceneNight(ctx, t) {
  const u = t - T.night, z = seg(t, T.toMoon[0], T.toMoon[1], ease.io), s = S.expLerp(1, 11, z), sp = [lerp(MOON[0], W / 2, z), lerp(MOON[1], H / 2, z)];
  ctx.save(); S.zoomAt(ctx, MOON, sp, s * lerp(1.1, 1, seg(u, 0, 2.4, ease.out)));
  const g = ctx.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#120e08'); g.addColorStop(.55, '#2a1a12'); g.addColorStop(1, '#6b3122'); ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, H + 600);
  for (const [x, y, r] of stars) { const tw = .45 + .55 * Math.sin(t * (1 + r * 2) + r * 40) ** 2; if (r > .82) S.star(ctx, x, y, 7 + r * 5, '#f1e6d0', tw * .9); else { ctx.fillStyle = `rgba(241,230,208,${tw * .55})`; ctx.beginPath(); ctx.arc(x, y, 1 + r * 1.3, 0, 7); ctx.fill(); } }
  S.glow(ctx, MOON[0], MOON[1], 430, '#d89b5a', .34); const m = ellipse(MOON[0], MOON[1], MOON[2]); fill(ctx, m, P.bg);
  hatch(ctx, m, { color: '#8a6a45', alpha: .4 * (1 - z), gap: 7, len: 30, seed: 15, dens: (a, b) => clamp(a * .9 + b * .7 - .7) }); for (const [a, b, r] of [[-38, -30, 20], [26, 24, 28], [40, -46, 11], [-46, 40, 13]]) ink(ctx, ellipse(MOON[0] + a, MOON[1] + b, r, r * .85), { w: 2, color: '#b79f7c', closed: true, seed: r, alpha: 1 - z });
  ink(ctx, m, { w: 4, color: '#120e08', closed: true, seed: 7 });
  const px = u * 26;
  shape(ctx, hill(640, 95, .0021, 301, px * .5), { color: '#3a2016', w: 3, line: '#160f08', hatchC: '#0e0a05', hatchA: .35, gap: 13, seed: 51, dens: (a, b) => b * .8 });
  shape(ctx, hill(735, 80, .003, 311, px * 1.4), { color: '#28180f', w: 3.5, line: '#120c06', hatchC: '#080502', hatchA: .4, gap: 12, seed: 52, dens: (a, b) => b * .9 });
  // fumaça feita de letras do livro
  const ty = 806, cX = trainX(u) - 6, cY = ty - 176;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 90; i++) { const e = i * .085 - .4, age = u - e; if (age <= 0 || age > 3.4) continue; const x = trainX(e) - 6 - age * 34 + noise(age * .8 + i * 5, 21) * 34 * Math.min(1, age), y = cY - 14 - 118 * (1 - Math.exp(-age * .95)) * 1.7 + noise(age * .7 + i * 3, 22) * 26 * Math.min(1, age), a = Math.min(1, age * 4) * (1 - age / 3.4); ctx.save(); ctx.translate(x, y); ctx.rotate(noise(age * .6 + i, 23) * .8); ctx.globalAlpha = a * .95; ctx.fillStyle = '#f1e6d0'; ctx.font = i % 3 ? FONT.read(33 + age * 15) : FONT.display(33 + age * 15); ctx.fillText(SMOKE[i % SMOKE.length], 0, 0); ctx.restore(); }
  ctx.restore();
  train(ctx, trainX(u), ty, u);
  // viaduto
  const br = [[-60, ty], [W + 60, ty], [W + 60, H + 40], [-60, H + 40]]; fill(ctx, br, '#1b120a'); for (let i = -1; i < 11; i++) { const x = i * 196 + 60; const ar = [...ellipse(x + 98, ty + 128, 72, 84, 40, Math.PI).slice(0, 21), [x + 170, H + 40], [x + 26, H + 40]]; fill(ctx, ar, '#2f1b11'); ink(ctx, ar, { w: 3, color: '#0d0804', seed: 70 + i }); }
  hatch(ctx, br, { color: '#000', alpha: .35, gap: 11, seed: 77, dens: () => .5 }); ink(ctx, line([-60, ty], [W + 60, ty]), { w: 7, color: '#0d0804', seed: 78 }); ink(ctx, line([-60, ty + 26], [W + 60, ty + 26]), { w: 3, color: '#0d0804', seed: 79 });
  ctx.restore();
  title(ctx, 'Entre na história.', 150, 330, { t, a: 7.7, b: 11.5, size: 104, color: N.ink });
  if (z > 0 && z < 1) S.burst(ctx, sp[0], sp[1], { r0: MOON[2] * s * 1.05, r1: MOON[2] * s + 900, color: '#f1e6d0', alpha: .35 * Math.sin(z * Math.PI) });
}

function train(ctx, x, y, u) {
  const O = '#0d0804', bob = Math.sin(u * 9) * 1.4;
  const wheel = (wx, r) => { const c = [wx, y - r]; fill(ctx, ellipse(c[0], c[1], r), '#3b2c1d'); ink(ctx, ellipse(c[0], c[1], r), { w: 4, color: O, closed: true, seed: 90 }); const a = x / r; for (let k = 0; k < 3; k++) { const b = a + k * Math.PI / 3; ink(ctx, line([c[0] - Math.cos(b) * r * .8, c[1] - Math.sin(b) * r * .8], [c[0] + Math.cos(b) * r * .8, c[1] + Math.sin(b) * r * .8]), { w: 2.4, color: O, amp: .4 }); } };
  // farol
  const g = ctx.createLinearGradient(x + 60, 0, x + 620, 0); g.addColorStop(0, 'rgba(242,190,110,.55)'); g.addColorStop(1, 'rgba(242,190,110,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + 58, y - 88); ctx.lineTo(x + 640, y - 190); ctx.lineTo(x + 640, y + 10); ctx.closePath(); ctx.fill();
  for (let c = 0; c < 4; c++) { const X = x - 246 - (c + 1) * 288, b = Math.sin(u * 9 + c) * 1.5; if (X > W + 50 || X < -330) continue;
    ink(ctx, line([X + 262, y - 40], [X + 292, y - 40]), { w: 7, color: O, seed: 91 });
    shape(ctx, rrect(X, y - 142 + b, 264, 112, 12), { color: c % 2 ? '#7a3226' : '#8c3a2b', line: O, w: 5, seed: 92 + c, hatchA: .35 }); shape(ctx, rrect(X - 8, y - 156 + b, 280, 18, 8), { color: '#4e2318', line: O, w: 4, seed: 96 + c, hatchA: 0 });
    for (let k = 0; k < 4; k++) { const wx = X + 20 + k * 58; S.glow(ctx, wx + 23, y - 98 + b, 62, '#e9a95c', .38); shape(ctx, rrect(wx, y - 124 + b, 46, 50, 6), { color: '#f2c67e', line: O, w: 3.4, seed: 100 + k, hatchC: '#a8642a', hatchA: .3, gap: 8 });
      if ((c * 4 + k) % 5 === 1) { fill(ctx, ellipse(wx + 22, y - 105 + b, 8.5), '#3a2016'); fill(ctx, [[wx + 7, y - 76 + b], [wx + 12, y - 92 + b], [wx + 32, y - 92 + b], [wx + 38, y - 76 + b]], '#3a2016'); fill(ctx, [[wx + 20, y - 88 + b], [wx + 31, y - 85 + b], [wx + 42, y - 88 + b], [wx + 42, y - 79 + b], [wx + 31, y - 76 + b], [wx + 20, y - 79 + b]], '#fdfaf2'); } }
    wheel(X + 50, 19); wheel(X + 96, 19); wheel(X + 170, 19); wheel(X + 216, 19); }
  // locomotiva
  shape(ctx, rrect(x - 222, y - 164 + bob, 104, 134, 10), { color: '#5c2419', line: O, w: 5, seed: 110, hatchA: .35 }); shape(ctx, rrect(x - 236, y - 180 + bob, 132, 20, 8), { color: '#35170f', line: O, w: 4, seed: 111, hatchA: 0 }); shape(ctx, rrect(x - 198, y - 142 + bob, 54, 46, 6), { color: '#f2c67e', line: O, w: 3.4, seed: 112, hatchC: '#a8642a' });
  shape(ctx, rrect(x - 122, y - 124 + bob, 178, 80, 26), { color: '#8c3a2b', line: O, w: 5, seed: 113, hatchA: .4 }); for (const k of [-70, -16]) ink(ctx, line([x + k, y - 122 + bob], [x + k, y - 46 + bob]), { w: 4, color: '#d89b5a', seed: 114 });
  shape(ctx, [[x - 20, y - 122 + bob], [x - 26, y - 176 + bob], [x + 14, y - 176 + bob], [x + 8, y - 122 + bob]], { color: '#35170f', line: O, w: 4.5, seed: 115, hatchA: .2 }); shape(ctx, S.ellipse(x - 62, y - 126 + bob, 20, 18), { color: '#d89b5a', line: O, w: 4, seed: 116 });
  S.glow(ctx, x + 60, y - 88 + bob, 70, '#ffe2a6', .9); shape(ctx, ellipse(x + 56, y - 88 + bob, 12), { color: '#fff2ca', line: O, w: 3.5, seed: 117, hatchA: 0 });
  shape(ctx, [[x + 40, y - 40], [x + 62, y - 40], [x + 96, y - 6], [x + 40, y - 6]], { color: '#35170f', line: O, w: 4, seed: 118 }); shape(ctx, rrect(x - 226, y - 46, 276, 16, 5), { color: '#35170f', line: O, w: 4, seed: 119, hatchA: 0 });
  wheel(x - 176, 32); wheel(x - 98, 32); wheel(x - 24, 32); wheel(x + 34, 18); const a = x / 32; ink(ctx, line([x - 176 + Math.cos(a) * 18, y - 32 + Math.sin(a) * 18], [x - 24 + Math.cos(a) * 18, y - 32 + Math.sin(a) * 18]), { w: 6, color: '#d89b5a', seed: 120, amp: .3 });
}

// ===================================================== 3. três telas
const DEV = {
  phone: { w: 400, h: 800, sx: 15, sy: 15, sw: 370, sh: 770, r: 48, m: 34, barY: 716 },
  laptop: { w: 980, h: 630, sx: 18, sy: 18, sw: 944, sh: 594, r: 22, m: 170, barY: 554 },
  kindle: { w: 540, h: 740, sx: 40, sy: 40, sw: 460, sh: 610, r: 30, m: 42, barY: 562 },
};
const bar = (k, p) => { const d = DEV[k], x = -d.w / 2 + d.sx + d.m, w = d.sw - d.m * 2; return { x0: p.x + x * p.s, x1: p.x + (x + w) * p.s, xp: p.x + (x + w * PCT) * p.s, y: p.y + (-d.h / 2 + d.sy + d.barY) * p.s }; };

function layout(t) {
  const g = seg(t, T.gather[0], T.gather[1], ease.io), cam = 960 + 2200 * seg(t, ...T.toLaptop) + 2200 * seg(t, ...T.toKindle), mix = (a, b) => ({ x: lerp(a[0], b[0], g), y: lerp(a[1], b[1], g), s: lerp(a[2], b[2], g) });
  const bob = k => Math.sin(t * 1.3 + k) * 5;
  const pos = { phone: mix([1370, 552, 1.12], [5360 - 575, 652, .74]), laptop: mix([3500, 520, 1.02], [5360, 640, .7]), kindle: mix([5740, 548, 1.14], [5360 + 590, 652, .76]) }; Object.values(pos).forEach((p, i) => p.y += bob(i * 2));
  return { pos, cam, g };
}
function threads(pos) { // caminho único: celular -> notebook -> kindle
  const a = bar('phone', pos.phone), b = bar('laptop', pos.laptop), c = bar('kindle', pos.kindle);
  const link = (p, q) => { const d = q.x0 - p.xp, k = Math.min(1, d / 900); return [...bez([p.xp, p.y], [p.xp + d * .3, p.y], [p.xp + d * .28, p.y + 95 * k], [p.xp + d * .5, (p.y + q.y) / 2 + 20 * k], 40), ...bez([p.xp + d * .5, (p.y + q.y) / 2 + 20 * k], [p.xp + d * .72, (p.y + q.y) / 2 - 60 * k], [p.xp + d * .75, q.y], [q.x0, q.y], 40), [q.xp, q.y]]; };
  return [[[a.x0, a.y], [a.xp, a.y]], link(a, b), link(b, c)];
}

// entra e sai como um grupo só (camada própria), senão as camadas translúcidas viram um fantasma cinza
let layer;
function device(ctx, k, p, th, o) {
  const app = o.app ?? 1, gone = 1 - (o.alpha ?? 1), a = (1 - gone) * clamp(app * 2.2); if (a <= 0) return;
  if (a >= 1) return deviceBody(ctx, k, p, th, o);
  layer ??= Object.assign(document.createElement('canvas'), { width: W, height: H }); const l = layer.getContext('2d');
  l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, W, H); l.setTransform(ctx.getTransform()); deviceBody(l, k, { ...p, y: p.y + gone * 70 }, th, o);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha *= a; ctx.drawImage(layer, 0, 0); ctx.restore();
}
function deviceBody(ctx, k, p, th, { app = 1, filled = 1 }) {
  const d = DEV[k], x = -d.w / 2, y = -d.h / 2, O = th.dark ? '#050402' : P.ink;
  ctx.save(); ctx.translate(p.x, p.y); const sc = p.s * lerp(.9, 1, ease.back(app)); ctx.scale(sc, sc);
  const einkT = k === 'kindle' ? { ...P, surface: '#e8e5da', ink: '#2a2824', soft: '#6a675f', hair: '#c4c0b2' } : th;
  hatch(ctx, k === 'laptop' ? ellipse(0, d.h / 2 + 56, 640, 16) : ellipse(0, d.h / 2 + 26, d.w * .52, 13), { angle: .04, gap: 4, alpha: .4, dens: () => .75, len: 32, color: O });
  if (k === 'laptop') { const base = [[x - 24, -y + 4], [-x + 24, -y + 4], [-x + 96, -y + 38], [-x + 74, -y + 52], [x - 74, -y + 52], [x - 96, -y + 38]]; shape(ctx, base, { color: th.dark ? '#3b2c1d' : '#cbbda2', line: O, w: 5, seed: 130, hatchA: .22 }); ink(ctx, line([-110, -y + 16], [110, -y + 16]), { w: 4, color: O, seed: 131, alpha: .5 }); }
  shape(ctx, rrect(x, y, d.w, d.h, d.r), { color: k === 'laptop' ? '#3a3128' : k === 'kindle' ? '#2f2a24' : '#2a241d', line: O, w: 6, seed: 132, prog: clamp(app * 1.3), hatchA: .35, hatchC: '#000' });
  if (th.dark) ink(ctx, rrect(x - 5, y - 5, d.w + 10, d.h + 10, d.r + 4), { w: 2.5, color: '#5c4632', closed: true, seed: 133 });
  const sx = x + d.sx, sy = y + d.sy, scr = rrect(sx, sy, d.sw, d.sh, k === 'phone' ? 34 : k === 'laptop' ? 10 : 6); fill(ctx, scr, einkT.surface); ctx.save(); S.trace(ctx, scr); ctx.clip();
  const lx = sx + d.m, w = d.sw - d.m * 2, cx = sx + d.sw / 2, ca = seg(app, .35, 1, ease.sine); ctx.globalAlpha *= ca;
  let ty = sy + (k === 'phone' ? 74 : k === 'laptop' ? 112 : 62);
  if (k === 'laptop') { fill(ctx, [[sx, sy], [sx + d.sw, sy], [sx + d.sw, sy + 48], [sx, sy + 48]], th.bg); ink(ctx, line([sx, sy + 48], [sx + d.sw, sy + 48]), { w: 2, color: th.hair, seed: 134 }); for (let i = 0; i < 3; i++) ink(ctx, ellipse(sx + 28 + i * 24, sy + 24, 7), { w: 2.4, color: th.soft, closed: true, seed: 135 + i, amp: .5 }); fill(ctx, rrect(cx - 190, sy + 9, 380, 30, 15), th.surface); label(ctx, 'ethosreader.com', cx, sy + 30, { size: 17, color: th.soft, align: 'center', track: .02, weight: 600 }); }
  label(ctx, 'CAPÍTULO V', cx, ty, { size: 14, color: einkT.soft, align: 'center' });
  ctx.save(); ctx.font = FONT.display(k === 'kindle' ? 38 : 33); ctx.fillStyle = einkT.ink; ctx.textAlign = 'center'; ctx.fillText('As pirâmides.', cx, ty + 44); ctx.restore();
  S.paragraphs(ctx, TEXT, lx, ty + 54, w, { size: k === 'kindle' ? 22 : k === 'laptop' ? 20 : 19.5, lh: 1.46, color: einkT.ink, maxY: sy + d.barY - 44 });
  const by = sy + d.barY; label(ctx, '58% DO LIVRO', lx, by - 16, { size: 13, color: einkT.soft, alpha: filled }); fill(ctx, rrect(lx, by - 2.5, w, 5, 2.5), einkT.hair); if (k === 'phone') fill(ctx, rrect(lx, by - 3.5, w * PCT, 7, 3.5), th.accent);
  ctx.restore(); ink(ctx, scr, { w: 3, color: O, closed: true, seed: 136 }); ctx.restore();
}

function sceneDevices(ctx, t, th) {
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H); const { pos, cam, g } = layout(t), m = seg(t, T.morph[0], T.morph[1], ease.lin);
  const vel = Math.max(Math.sin(seg(t, ...T.toLaptop, ease.lin) * Math.PI), Math.sin(seg(t, ...T.toKindle, ease.lin) * Math.PI)); S.speed(ctx, cam * 1.2, { alpha: .26 * vel });
  ctx.save(); ctx.translate(960 - cam, 0);
  const gone = i => 1 - seg(t, T.morph[0] - .15 + i * .1, T.morph[0] + .4 + i * .1, ease.sine);
  device(ctx, 'laptop', pos.laptop, th, { t, app: seg(t, T.toLaptop[0] + .4, T.toLaptop[1] + .1, ease.lin), alpha: gone(1), filled: seg(t, T.toLaptop[1], T.toLaptop[1] + .4) });
  device(ctx, 'phone', pos.phone, th, { t, app: seg(t, T.phone, T.phone + 1.1, ease.lin), alpha: gone(0) });
  device(ctx, 'kindle', pos.kindle, th, { t, app: seg(t, T.toKindle[0] + .4, T.toKindle[1] + .1, ease.lin), alpha: gone(2), filled: seg(t, T.toKindle[1], T.toKindle[1] + .4) });
  const opt = { t, color: th.ink };
  title(ctx, 'Comece no\ncelular.', 190, 470, { ...opt, a: 13.1, b: 15.35, size: 122 }); if (t < 15.4) title(ctx, 'Grátis e sem conta.', 194, 706, { ...opt, a: 13.7, b: 15.35, size: 46, color: th.soft, font: FONT.read });
  title(ctx, 'Claro,', 190, 440, { ...opt, a: 15.4, b: 19.4, size: 122 }); title(ctx, 'sépia', 190, 577, { ...opt, a: T.sepia[0] + .15, b: 19.4, size: 122 }); title(ctx, 'ou noturno.', 190, 714, { ...opt, a: T.dark[0] + .15, b: 19.4, size: 122 });
  title(ctx, 'Continue\nno site.', 2330, 440, { ...opt, a: T.toLaptop[1] - .45, b: T.gather[0] + .1, size: 112 });
  title(ctx, 'Ou no\nnavegador\ndo Kindle.', 4600, 400, { ...opt, a: T.toKindle[1] - .45, b: T.gather[0] + .2, size: 122 });
  title(ctx, 'Uma leitura, três telas.', 5360, 208, { ...opt, a: T.gather[1] - .5, b: T.morph[0] + .15, size: 108, align: 'center' });
  // o fio
  const [t0, t1, t2] = threads(pos), p1 = seg(t, T.toLaptop[0] - .15, T.toLaptop[1] + .25), p2 = seg(t, T.toKindle[0] - .15, T.toKindle[1] + .25), lw = 7;
  if (m <= 0) { for (const [pt, p] of [[t1, p1], [t2, p2]]) if (p > 0) { ink(ctx, pt, { w: lw, color: th.accent, prog: p, seed: 140, amp: 1 }); if (p < 1) { const h = S.at(pt, p); S.glow(ctx, h[0], h[1], 60, '#d89b5a', .55); S.star(ctx, h[0], h[1], 20, th.accent); } }
    if (g >= 1) { const q = (t - T.gather[1]) / (T.morph[0] - T.gather[1]), h = S.at([...t0, ...t1, ...t2], ease.sine(clamp(q * 1.05))); S.glow(ctx, h[0], h[1], 46, '#d89b5a', .6); S.star(ctx, h[0], h[1], 17, th.accent); } }
  ctx.restore();
  if (m > 0) finale(ctx, t, [...t0, ...t1, ...t2].map(([x, y]) => [x + 960 - cam, y]), m);
}

// ===================================================== 4. o fio vira a pena, a pena vira a marca
function finale(ctx, t, thread, m) {
  const l = seg(t, ...T.lockup, ease.io), size = 218, h1 = size * .98, base = 452; ctx.save(); ctx.font = FONT.display(size); ctx.letterSpacing = `${-size * .01}px`; const tw = ctx.measureText('Ethos').width; ctx.restore();
  const fw = .6 * h1, gap = size * .33, x0 = W / 2 - (fw + gap + tw) / 2, end = t - 32.0, bow = end > 0 ? Math.sin(clamp(end / .9) * Math.PI) * .1 : 0, arr = t - T.lockup[1], wob = arr > 0 ? Math.exp(-arr * 4) * Math.sin(arr * 12) * .09 : 0;
  const pose = [lerp(W / 2 - 150, x0, l), lerp(770, base + size * .13, l), lerp(520, h1, l), -.12 * Math.sin(l * Math.PI) + bow * .5, Math.sin(l * Math.PI) * .3 + wob + bow * 1.4];
  const target = S.featherPts(...pose);
  if (m < 1) { const n = target.length, src = S.resample(thread, n), pts = target.map((q, i) => { const p = ease.io(clamp(m * 1.35 - i / n * .35)), a = Math.sin(p * Math.PI) * 60 * Math.sin(i / n * 9); return [lerp(src[i][0], q[0], p), lerp(src[i][1], q[1], p) + a]; }); const f = seg(m, .82, 1, ease.sine); if (f) fill(ctx, target, P.accent, f); ink(ctx, pts, { w: lerp(7, 5, m), color: P.accent, seed: 140, amp: 1, step: 7 }); }
  else { const r = t - T.morph[1]; S.burst(ctx, W / 2, 500, { r0: 330, r1: 700, n: 44, color: P.accent, alpha: .5 * seg(r, 0, .12) * (1 - seg(r, .15, .7)) }); S.feather(ctx, { x: pose[0], y: pose[1], h: pose[2], rot: pose[3], bend: pose[4], outline: 0, hatchA: .28 * (1 - l) }); }
  if (l > .3) { ctx.save(); ctx.font = FONT.display(size); ctx.fillStyle = P.ink; ctx.letterSpacing = `${-size * .01}px`; const g = ctx.globalAlpha; let x = x0 + fw + gap; [...'Ethos'].forEach((c, i) => { const p = seg(t, T.lockup[0] + .6 + i * .07, T.lockup[0] + 1.3 + i * .07, ease.out); ctx.globalAlpha = g * p; ctx.fillText(c, x, base + (1 - p) * 60); x += ctx.measureText(c).width; }); ctx.restore(); }
  title(ctx, 'Continue de onde parou.', W / 2, 610, { t, a: T.lockup[1] + .35, size: 66, color: P.soft, font: FONT.read, align: 'center' });
  const c = seg(t, T.cta, T.cta + .6, ease.back), ca = seg(t, T.cta, T.cta + .3, ease.sine);
  if (ca > 0) { ctx.save(); ctx.globalAlpha *= ca; ctx.translate(W / 2, 742); ctx.scale(lerp(.86, 1, c), lerp(.86, 1, c)); fill(ctx, rrect(-255, -48, 510, 96, 24), P.ink); ink(ctx, rrect(-255, -48, 510, 96, 24), { w: 4, color: P.ink, closed: true, seed: 150 }); label(ctx, 'BAIXAR NA GOOGLE PLAY', 0, 10, { size: 29, color: P.bg, align: 'center' }); ctx.restore(); }
  label(ctx, 'ethosreader.com', W / 2, 872, { size: 36, color: P.ink, align: 'center', track: .01, weight: 600, alpha: seg(t, T.cta + .3, T.cta + .8, ease.sine) });
}

// ===================================================== montagem
function devices(ctx, t) {
  const wipes = [[T.sepia, THEMES.sepia], [T.dark, THEMES.night], [T.light, THEMES.paper]]; let base = THEMES.paper, over = null;
  for (const [r, th] of wipes) { if (t >= r[1]) base = th; else if (t > r[0]) over = [seg(t, ...r, ease.io), th]; }
  sceneDevices(ctx, t, base); if (over) S.iris(ctx, 1370, 560, over[0] * 1560, () => sceneDevices(ctx, t, over[1]), { line: over[1].dark ? '#5c4632' : P.ink, w: 5 });
}
export function draw(ctx, t) {
  const [a0, a1] = T.toNight, [b0, b1] = T.toMoon;
  if (t < a1) { sceneBook(ctx, t); if (t > a0) { const z = seg(t, a0, a1), r = 8 * S.expLerp(1, 15, z) * S.expLerp(1, 11, z); S.iris(ctx, lerp(DOT[0], W / 2, z), lerp(DOT[1], H / 2, z), r, () => sceneNight(ctx, t), { w: 5, alpha: seg(t, a0, a0 + .5, ease.sine) }); } }
  else if (t < b1) { sceneNight(ctx, t); const z = seg(t, b0, b1); if (t > T.phone) S.iris(ctx, lerp(MOON[0], W / 2, z), lerp(MOON[1], H / 2, z), MOON[2] * S.expLerp(1, 11, z) - 2, () => devices(ctx, t), { w: 0 }); }
  else devices(ctx, t);
}
