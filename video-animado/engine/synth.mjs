// Mini sintetizador offline (sem dependências, sem samples => sem licença de música).
import fs from 'node:fs';
export const SR = 48000;
const mtof = m => 440 * 2 ** ((m - 69) / 12);
export class Mix {
  constructor(dur) { this.n = Math.ceil(dur * SR); this.dur = dur; this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); this.sL = new Float32Array(this.n); this.sR = new Float32Array(this.n); this.seed = 1; }
  rand() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  put(i, v, pan, send) { if (i < 0 || i >= this.n) return; const l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); this.L[i] += v * l; this.R[i] += v * r; this.sL[i] += v * l * send; this.sR[i] += v * r * send; }
  /** nota de piano de feltro / kalimba */
  pluck(t, midi, vel = .2, { pan = 0, dur = 2.6, bright = .5, send = .45 } = {}) {
    const f = mtof(midi), s = Math.round(t * SR), N = Math.round(dur * SR), parts = [[1, 1, 1], [2.001, .42 * bright, 1.9], [3.003, .2 * bright, 3], [4.01, .1 * bright, 4.4], [6.2, .06 * bright, 11]];
    for (let i = 0; i < N; i++) { const q = i / SR, at = Math.min(1, q / .006), rel = Math.min(1, (N - i) / (SR * .08)); let v = 0; for (const [m, a, d] of parts) if (f * m < 16000) v += a * Math.sin(2 * Math.PI * f * m * q) * Math.exp(-q * d * 1.7); this.put(s + i, v * vel * at * rel, pan, send); }
  }
  /** cama de cordas suave */
  pad(t0, t1, notes, vol = .03, { send = .5, att = 1.2, rel = 1.5 } = {}) {
    const s = Math.round(t0 * SR), N = Math.round((t1 - t0 + rel) * SR);
    notes.forEach((m, k) => { for (const [det, pan] of [[-.06, -.6], [.05, .6]]) { const f = mtof(m + det), ph = k * 1.7 + pan; for (let i = 0; i < N; i++) { const q = i / SR, e = Math.min(1, q / att) * Math.min(1, (N - i) / (SR * rel)), w = 2 * Math.PI * f * q + ph + .25 * Math.sin(q * 4.6 + k); this.put(s + i, (Math.sin(w) + .3 * Math.sin(2 * w) + .1 * Math.sin(3 * w)) * vol * e * e * (3 - 2 * e), pan, send); } } });
  }
  /** ruído filtrado: sopro, lápis, papel. f e env são funções de 0..1 */
  noise(t0, t1, { f = () => 1200, q = 1.2, vol = .1, env = p => Math.sin(p * Math.PI), pan = () => 0, send = .2 } = {}) {
    const s = Math.round(t0 * SR), N = Math.round((t1 - t0) * SR); let lo = 0, bd = 0;
    for (let i = 0; i < N; i++) { const p = i / N, g = 2 * Math.sin(Math.PI * Math.min(.22, f(p) / SR)); lo += g * bd; const hi = this.rand() - lo - bd / q; bd += g * hi; this.put(s + i, bd * vol * 2.4 * env(p), pan(p), send); }
  }
  thump(t, vol = .4, f0 = 120, f1 = 48, d = .22) { const s = Math.round(t * SR), N = Math.round(d * SR * 2); let ph = 0; for (let i = 0; i < N; i++) { const q = i / SR; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-q * 30)) / SR; this.put(s + i, Math.sin(ph) * vol * Math.exp(-q / d * 5) * Math.min(1, i / 60), 0, .15); } }
  whoosh(t0, t1, vol = .1, dir = 1) { this.noise(t0, t1, { f: p => 260 + 1500 * Math.sin(p * Math.PI) ** 2, q: .9, vol, env: p => Math.sin(p * Math.PI) ** 2, pan: p => dir * (p * 1.4 - .7), send: .35 }); }
  reverb(wet = .5, size = 1.25, fb = .83) {
    for (const [src, dst, off] of [[this.sL, this.L, 0], [this.sR, this.R, 23]]) {
      const out = new Float32Array(this.n);
      for (const d0 of [1557, 1617, 1491, 1422, 1277, 1356]) { const d = Math.round((d0 + off) * size), b = new Float32Array(d); let j = 0, lp = 0; for (let i = 0; i < this.n; i++) { const y = b[j]; lp += (y - lp) * .55; b[j] = src[i] + lp * fb; out[i] += y / 6; j = (j + 1) % d; } }
      for (const d of [225 + off, 556 + off, 441 + off]) { const b = new Float32Array(d); let j = 0; for (let i = 0; i < this.n; i++) { const y = b[j], v = out[i] + y * .5; b[j] = v; out[i] = y - v * .5; j = (j + 1) % d; } }
      for (let i = 0; i < this.n; i++) dst[i] += out[i] * wet;
    }
  }
  /** normaliza, faz fade final e grava WAV 16 bits */
  write(file, { peak = .84, fadeOut = 1.2 } = {}) {
    let m = 0; for (let i = 0; i < this.n; i++) { this.L[i] = Math.tanh(this.L[i] * 1.1); this.R[i] = Math.tanh(this.R[i] * 1.1); m = Math.max(m, Math.abs(this.L[i]), Math.abs(this.R[i])); }
    const b = Buffer.alloc(44 + this.n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + this.n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(this.n * 4, 40);
    for (let i = 0; i < this.n; i++) { const g = peak / m * Math.min(1, (this.n - i) / (SR * fadeOut)); b.writeInt16LE(Math.round(this.L[i] * g * 32767), 44 + i * 4); b.writeInt16LE(Math.round(this.R[i] * g * 32767), 46 + i * 4); }
    fs.writeFileSync(file, b);
  }
}
