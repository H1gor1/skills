// Motor de desenho "feito à mão" em Canvas 2D. Determinístico: mesmo t => mesmo frame.
export const W = 1920, H = 1080;

// ---------- marca padrão (a do exemplo; troque no projeto, veja SKILL.md) ----------
export const THEMES = {
  paper: { bg: '#f5efe2', surface: '#fdfaf2', ink: '#231e18', soft: '#6b5f4e', hair: '#ddd2bc', accent: '#8c3a2b', dark: 0 },
  sepia: { bg: '#e9dbb9', surface: '#f3e8cc', ink: '#3b2f1e', soft: '#725e42', hair: '#cdba91', accent: '#7a3226', dark: 0 },
  night: { bg: '#151109', surface: '#1e1912', ink: '#e8dec9', soft: '#9c8f77', hair: '#37301f', accent: '#d89b5a', dark: 1 },
};
export const FEATHER_D = 'M111.65 298.75c-7.94 8.15-10.65 10.39-10.65 8.8 0-1.88 11.23-31.76 18.07-48.05 9.93-23.67 33.97-71.87 46.39-93 16.85-28.68 36.53-57.95 49.43-73.5 2.06-2.47 4.08-5.18 4.51-6 1.86-3.64-24.41 26.54-33.52 38.5-19.32 25.39-45.3 68.33-64.43 106.5l-6.76 13.5-1.49-3.5c-2.77-6.5-5.28-17.46-5.88-25.59-.99-13.41 2.59-31.12 9.26-45.91l2.7-6 1.66 6.5c2.72 10.63 7.92 18.71 6.33 9.82-1.38-7.7-.83-23.89 1.02-29.99 2.31-7.62 15-26.59 27.15-40.58 5.38-6.19 9.92-11.25 10.11-11.25.19 0 .09 4.61-.21 10.25-.62 11.75.88 19.07 1.98 9.66.79-6.68 4.61-18.15 8.38-25.15 5.78-10.74 20.08-22.32 41.61-33.71 9.88-5.22 30.22-13.61 35.66-14.69l3.33-.67-.7 11.21c-1.28 20.07-5.36 39.75-10.27 49.43-3.42 6.76-9.09 14.32-14.15 18.89-3.71 3.35-6.53 5.32-18.18 12.72l-3.5 2.22 4.5-.62c2.48-.35 8.1-2.37 12.5-4.5s8.09-3.78 8.2-3.67c.57.56-8.78 22.14-15.66 36.13-11.34 23.04-19.89 31.62-41.23 41.37-1.01.46-1.95.89-2.82 1.28-6.36 2.9-8.98 4.1-8.86 4.49.08.27 1.5.16 3.91-.04.47-.04.98-.08 1.53-.13 7.58-.6 14.29-2.31 19.42-4.97 1.76-.9 3.43-1.41 3.72-1.12 1.03 1.03-8.6 13.27-15.73 20-11.08 10.45-25.92 19.39-38.48 23.19-3.3 1-6.55 2.22-7.21 2.71-1.69 1.25-6.67 14.48-9.91 26.32l-2.72 9.9z';

// ---------- tempo e curvas ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const ease = {
  lin: p => p,
  io: p => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2,     // câmera
  sine: p => .5 - Math.cos(Math.PI * p) / 2,                         // flutuar
  out: p => 1 - (1 - p) ** 4,                                        // entrar e assentar
  in: p => p * p * p,
  back: p => 1 + 2.1 * (p - 1) ** 3 + 1.1 * (p - 1) ** 2,            // passa um pouco e volta
};
/** progresso 0..1 de t entre a e b, com curva */
export const seg = (t, a, b, e = ease.io) => e(clamp((t - a) / (b - a)));
/** janela: entra em a, sai em b, com fades fi/fo */
export const win = (t, a, b, fi = .4, fo = .35) => Math.min(seg(t, a, a + fi, ease.sine), 1 - seg(t, b - fo, b, ease.sine));

// ---------- ruído ----------
const hash = (i, s) => { let x = Math.imul((i | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((s | 0) + 0x7f4a7c15, 0xc2b2ae35); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
export const rnd = hash;
export const noise = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, s), hash(i + 1, s), u) * 2 - 1; };

// "fervura": o traço é redesenhado poucas vezes por segundo; a câmera não.
let boil = 0;
export const setTime = t => { boil = Math.floor(t * 6) % 4; };

// ---------- formas (arrays de [x,y]) ----------
export const line = (...p) => p;
export function bez(p0, p1, p2, p3, n = 32) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0], u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]); } return o; }
export function ellipse(cx, cy, rx, ry = rx, n = 72, a0 = -Math.PI / 2) { const o = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }
export function rrect(x, y, w, h, r) { const o = []; const c = (cx, cy, a) => { for (let i = 0; i <= 6; i++) { const b = a + i / 6 * Math.PI / 2; o.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); } }; c(x + w - r, y + r, -Math.PI / 2); c(x + w - r, y + h - r, 0); c(x + r, y + h - r, Math.PI / 2); c(x + r, y + r, Math.PI); return o; }
export function resample(pts, n, closed = false) {
  const p = closed ? [...pts, pts[0]] : pts, d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = d[d.length - 1], o = []; let j = 1;
  for (let i = 0; i < n; i++) { const s = L * i / (n - 1); while (j < p.length - 1 && d[j] < s) j++; const k = (s - d[j - 1]) / ((d[j] - d[j - 1]) || 1); o.push([lerp(p[j - 1][0], p[j][0], k), lerp(p[j - 1][1], p[j][1], k)]); }
  o.len = L; return o;
}
export const length = (pts, closed) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (closed) L += Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]); return L; };
/** ponto na fração p do caminho */
export function at(pts, p) { const r = resample(pts, 400); return r[Math.round(clamp(p) * 399)]; }
export function trace(ctx, pts, closed = true) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (closed) ctx.closePath(); }
export function fill(ctx, pts, color, alpha = 1) { ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; trace(ctx, pts); ctx.fill(); ctx.restore(); }

/** traço de nanquim: largura variável + tremor; prog desenha o traço aos poucos */
export function ink(ctx, pts, { w = 5, color = '#231e18', closed = false, seed = 1, amp = 1.3, prog = 1, step = 9, alpha = 1, taper = false } = {}) {
  if (prog <= 0 || alpha <= 0) return;
  const L = length(pts, closed), n = clamp(Math.ceil(L / step), 8, 700), r = resample(pts, n, closed), m = Math.max(2, Math.ceil(n * prog)), a = [], b = [], s = seed * 31 + boil * 7;
  for (let i = 0; i < m; i++) {
    const p = r[i], q0 = r[Math.max(0, i - 1)], q1 = r[Math.min(n - 1, i + 1)];
    let nx = -(q1[1] - q0[1]), ny = q1[0] - q0[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const edge = closed && prog >= 1 ? Math.min(1, Math.min(i, n - 1 - i) / 4) : 1;
    const o = noise(i * .16, s) * amp * edge; let hw = w * .5 * (1 + .32 * noise(i * .11, seed * 13 + 5));
    if (taper) hw *= Math.min(1, .15 + Math.min(i, m - 1 - i) / (m * .18));
    const x = p[0] + nx * o, y = p[1] + ny * o; a.push([x + nx * hw, y + ny * hw]); b.push([x - nx * hw, y - ny * hw]);
  }
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; trace(ctx, a.concat(b.reverse())); ctx.fill();
  if (!taper) for (const p of [r[0], r[m - 1]]) { ctx.beginPath(); ctx.arc(p[0], p[1], w * .48, 0, 7); ctx.fill(); }
  ctx.restore();
}

/** hachura a lápis dentro da forma; dens(u,v) 0..1 decide onde há risco */
export function hatch(ctx, pts, { angle = -.9, gap = 9, color = '#231e18', alpha = .22, w = 1.4, seed = 3, len = 46, dens = (u, v) => (u + v) / 2 } = {}) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2, c = Math.cos(angle), s = Math.sin(angle);
  ctx.save(); trace(ctx, pts); ctx.clip(); ctx.strokeStyle = color; ctx.globalAlpha *= alpha; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
  let k = 0;
  for (let v = -R; v < R; v += gap) for (let u = -R; u < R; u += len * 1.15) {
    k++; const uu = u + rnd(k, seed) * len * .5, vv = v + noise(k, seed + 9) * gap * .35, l = len * (.5 + rnd(k, seed + 2) * .6);
    const mx = cx + (uu + l / 2) * c - vv * s, my = cy + (uu + l / 2) * s + vv * c;
    if (rnd(k, seed + 4) > dens((mx - x0) / (x1 - x0), (my - y0) / (y1 - y0))) continue;
    ctx.moveTo(cx + uu * c - vv * s, cy + uu * s + vv * c); ctx.lineTo(cx + (uu + l) * c - (vv + 1) * s, cy + (uu + l) * s + (vv + 1) * c);
  }
  ctx.stroke(); ctx.restore();
}

/** forma completa: preenchimento + hachura + contorno */
export function shape(ctx, pts, { color, line: lc = '#231e18', w = 5, seed = 1, prog = 1, fillA = 1, hatchA = .2, hatchC = '#231e18', gap = 9, amp = 1.3, dens } = {}) {
  if (color) fill(ctx, pts, color, fillA);
  if (hatchA && fillA > 0) hatch(ctx, pts, { alpha: hatchA * fillA, color: hatchC, seed, gap, ...(dens ? { dens } : {}) });
  if (w) ink(ctx, pts, { w, color: lc, closed: true, seed, prog, amp });
}

// ---------- pena (logo) ----------
let F = null;
export function loadFeather(n = 460) {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', FEATHER_D); const L = p.getTotalLength(); F = [];
  for (let i = 0; i < n; i++) { const q = p.getPointAtLength(L * i / n); F.push([(q.x - 101) / 265, (q.y - 307) / 265]); }
}
/** contorno da pena. (x,y) = ponta; h = altura; rot gira na ponta; bend curva o topo */
export function featherPts(x, y, h, rot = 0, bend = 0) {
  return F.map(([a, b]) => { const d = Math.hypot(a, b), r = rot + bend * d * d, c = Math.cos(r), s = Math.sin(r); return [x + (a * c - b * s) * h, y + (a * s + b * c) * h]; });
}
export function feather(ctx, { x, y, h, rot = 0, bend = 0, color = '#8c3a2b', outline = 1, fillA = 1, hatchA = .28, lineColor = '#231e18' }) {
  const p = featherPts(x, y, h, rot, bend); fill(ctx, p, color, fillA);
  if (hatchA && fillA) hatch(ctx, p, { alpha: hatchA * fillA, gap: h * .022, len: h * .11, w: h * .004, seed: 8, angle: -.35 + rot, color: '#2a0f0a', dens: (u, v) => .25 + v * .6 });
  if (outline > 0) ink(ctx, p, { w: h * .0125, color: lineColor, closed: true, seed: 5, amp: h * .002, alpha: outline, step: h * .012 });
}

// ---------- câmera, íris, energia ----------
/** leva o ponto p do mundo para sp na tela, com escala s */
export const zoomAt = (ctx, p, sp, s) => { ctx.translate(sp[0], sp[1]); ctx.scale(s, s); ctx.translate(-p[0], -p[1]); };
export const expLerp = (a, b, p) => Math.exp(lerp(Math.log(a), Math.log(b), p));
export const blob = (cx, cy, r, seed = 4) => ellipse(cx, cy, r, r, 120).map(([x, y], i, all) => { const a = i / all.length * Math.PI * 2, k = 1 + .012 * Math.sin(a * 3 + seed) + .008 * Math.sin(a * 5 + boil * .5 + seed); return [cx + (x - cx) * k, cy + (y - cy) * k]; });
/** a próxima cena nasce dentro de um círculo desenhado */
export function iris(ctx, cx, cy, r, draw, { line: lc = '#231e18', w = 6, alpha = 1 } = {}) {
  if (r <= 0) return; const b = blob(cx, cy, r); ctx.save(); ctx.globalAlpha *= alpha; trace(ctx, b); ctx.clip(); draw(); ctx.restore();
  if (w && r < 1300) ink(ctx, b, { w, color: lc, closed: true, seed: 6, alpha });
}
/** riscos a lápis saindo de um ponto: acompanham todo zoom */
export function burst(ctx, cx, cy, { r0 = 200, r1 = 900, n = 60, color = '#231e18', alpha = .3, seed = 2, w = 2 } = {}) {
  if (alpha <= .005) return; ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < n; i++) { const a = (i + rnd(i, seed + boil)) / n * Math.PI * 2, s = lerp(r0, r1, rnd(i, seed + 1 + boil) * .55), e = s + (r1 - r0) * (.12 + rnd(i, seed + 2) * .35); ctx.moveTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); ctx.lineTo(cx + Math.cos(a) * e, cy + Math.sin(a) * e); }
  ctx.stroke(); ctx.restore();
}
/** riscos horizontais: panorâmica rápida */
export function speed(ctx, x0, { color = '#231e18', alpha = .3, n = 46, seed = 5 } = {}) {
  if (alpha <= .005) return; ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < n; i++) { const span = W + 600, x = (((rnd(i, seed) * span - x0 * (.7 + rnd(i, seed + 3) * .6)) % span) + span) % span - 300, y = rnd(i, seed + 1) * H, l = 90 + rnd(i, seed + 2) * 260; ctx.moveTo(x, y); ctx.lineTo(x + l, y); }
  ctx.stroke(); ctx.restore();
}
export function star(ctx, x, y, r, color, alpha = 1) { ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .22 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.fill(); ctx.restore(); }
export function glow(ctx, x, y, r, color, alpha) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, color + '00'); ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }

// ---------- texto ----------
export const FONT = { display: s => `600 ${s}px Fraunces`, read: s => `400 ${s}px Newsreader`, sans: (s, w = 700) => `${w} ${s}px Karla` };
/** título: cada palavra sobe e assenta; sai junta. Use \n para quebrar. */
export function title(ctx, text, x, y, { t, a, b = 1e9, size = 92, color = '#231e18', align = 'left', font = FONT.display, lh = 1.12, stagger = .09, dur = .7, rise = .28 } = {}) {
  if (t < a || t > b) return; const out = 1 - seg(t, b - .35, b, ease.sine); let k = 0;
  ctx.save(); ctx.font = font(size); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.letterSpacing = font === FONT.display ? `${-size * .01}px` : '0px';
  const sp = ctx.measureText(' ').width, g = ctx.globalAlpha;
  text.split('\n').forEach((ln, li) => { const ws = ln.split(' '), tw = ws.reduce((s, w) => s + ctx.measureText(w).width, 0) + sp * (ws.length - 1); let cx = align === 'center' ? x - tw / 2 : x;
    for (const w of ws) { const p = seg(t, a + k * stagger, a + k * stagger + dur, ease.out); k++; ctx.globalAlpha = g * p * out; ctx.fillText(w, cx, y + li * size * lh + (1 - p) * size * rise - (1 - out) * size * .12); cx += ctx.measureText(w).width + sp; } });
  ctx.restore();
}
export function label(ctx, text, x, y, { size = 20, color = '#6b5f4e', alpha = 1, align = 'left', track = .12, weight = 700 } = {}) { ctx.save(); ctx.globalAlpha *= alpha; ctx.font = FONT.sans(size, weight); ctx.letterSpacing = `${size * track}px`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(text, x + (align === 'center' ? size * track / 2 : 0), y); ctx.restore(); }
const cache = new Map();
/** parágrafos justificados; devolve o y final */
export function paragraphs(ctx, paras, x, y, width, { size = 20, lh = 1.5, color = '#231e18', maxY = 1e9, indent = 1.2 } = {}) {
  ctx.save(); ctx.font = FONT.read(size); ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.letterSpacing = '0px';
  const key = size + '|' + width + '|' + paras.length + paras[0].slice(0, 12); let L = cache.get(key);
  if (!L) { L = []; const sp = ctx.measureText(' ').width; paras.forEach((p, pi) => { let cur = [], cw = 0, ind = pi ? size * indent : 0; const push = last => { const tw = cur.reduce((s, w) => s + w[1], 0); L.push({ ind, g: last ? sp : (width - ind - tw) / Math.max(1, cur.length - 1), ws: cur }); cur = []; cw = 0; ind = 0; }; for (const w of p.split(' ')) { const m = ctx.measureText(w).width; if (cur.length && cw + m > width - ind) push(false); cur.push([w, m]); cw += m + sp; } push(true); }); cache.set(key, L); }
  for (const l of L) { y += size * lh; if (y > maxY) break; let cx = x + l.ind; for (const [w, m] of l.ws) { ctx.fillText(w, cx, y); cx += m + l.g; } }
  ctx.restore(); return y;
}

// ---------- papel ----------
let paperTex, grainTex;
export function loadPaper() {
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  paperTex = mk(); let g = paperTex.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  // manchas suaves: ruído pequeno ampliado
  for (const [n, a] of [[14, .034], [44, .024], [130, .014]]) { const s = document.createElement('canvas'); s.width = n; s.height = Math.round(n * .5625); const q = s.getContext('2d'), d = q.createImageData(s.width, s.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 96; d.data[i + 1] = 78; d.data[i + 2] = 50; d.data[i + 3] = rnd(i, n) * 255; } q.putImageData(d, 0, 0); g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, W, H); }
  g.globalAlpha = 1;
  for (let i = 0; i < 170; i++) { const x = rnd(i, 71) * W, y = rnd(i, 72) * H, r = .5 + rnd(i, 73) ** 4 * 1.6; g.fillStyle = `rgba(60,45,28,${.15 + rnd(i, 74) * .4})`; g.beginPath(); g.ellipse(x, y, r, r * .7, rnd(i, 75) * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(80,60,40,.16)'; g.lineWidth = 1; for (let i = 0; i < 26; i++) { const x = rnd(i, 81) * W, y = rnd(i, 82) * H, a = rnd(i, 83) * 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + .8) * 20, y + Math.sin(a + .8) * 20); g.stroke(); }
  grainTex = mk(); g = grainTex.getContext('2d'); const d = g.createImageData(W, H); for (let i = 0; i < d.data.length; i += 4) { const v = rnd(i, 5) > .5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = rnd(i, 6) * 9; } g.putImageData(d, 0, 0);
}
/** aplicar por último, em espaço de tela, em toda cena */
export function paperOver(ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(paperTex, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(grainTex, 0, 0); ctx.globalCompositeOperation = 'color-dodge'; ctx.fillStyle = '#0c0c0c'; ctx.fillRect(0, 0, W, H); ctx.restore(); } // o dodge devolve os ~4% de luz que a textura tira: as cores batem com a marca
