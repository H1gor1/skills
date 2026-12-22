// Renderiza um projeto. Sem dependências npm: Node 22+, Chrome/Edge e ffmpeg.
//   node render.mjs --project DIR --stills 1,2.5,4 --out folha.jpg   (folha de contato para revisar)
//   node render.mjs --project DIR --out video.mp4 [--from 0 --to 10] [--workers 3]
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const project = path.resolve(arg('project', path.join(SKILL, 'templates/exemplo-ethos'))), out = path.resolve(arg('out', 'video.mp4'));
const fps = +arg('fps', 24), workers = +arg('workers', 3);
const { DURATION } = await import(pathToFileURL(path.join(project, 'timeline.mjs')));

function find(name) {
  const w = spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], { encoding: 'utf8' }); if (w.status === 0) return w.stdout.split(/\r?\n/)[0].trim();
  const la = process.env.LOCALAPPDATA; if (la) { const root = path.join(la, 'Microsoft/WinGet/Packages'); if (fs.existsSync(root)) for (const d of fs.readdirSync(root)) if (d.startsWith('Gyan.FFmpeg')) for (const v of fs.readdirSync(path.join(root, d))) { const f = path.join(root, d, v, 'bin', name + '.exe'); if (fs.existsSync(f)) return f; } }
  throw new Error(name + ' não encontrado. Windows: winget install Gyan.FFmpeg');
}
const ffmpeg = find('ffmpeg');
const browser = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
if (!browser) throw new Error('Chrome/Edge não encontrado; defina CHROME_PATH');

// servidor local: /engine e /assets da skill, /project do projeto
const mime = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); const base = u.startsWith('/project/') ? project : SKILL; const f = path.join(base, u.startsWith('/project/') ? u.slice(9) : u);
  if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/engine/player.html`;
if (process.argv.includes('--serve')) { console.log(url + '#play'); await new Promise(() => {}); }

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'video-animado-'));
const chrome = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((res, rej) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) res(m[0]); }); setTimeout(() => rej(new Error('Chrome não respondeu\n' + b)), 30000).unref(); });
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const wait = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { const [r, j] = wait.get(m.id); wait.delete(m.id); m.error ? j(new Error(m.error.message)) : r(m.result); } else if (m.method === 'Runtime.exceptionThrown') console.error('PÁGINA:', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params = {}, sessionId) => new Promise((r, j) => { const i = ++id; wait.set(i, [r, j]); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const cleanup = async () => { try { await Promise.race([send('Browser.close'), new Promise(r => setTimeout(r, 2000))]); } catch {} chrome.kill(); srv.close(); await new Promise(r => setTimeout(r, 400)); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} };

async function openPage() {
  const { targetId } = await send('Target.createTarget', { url }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }); await send('Runtime.enable', {}, sessionId);
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  for (let i = 0; !(await ev('window.ready===true')); i++) { if (i > 150) throw new Error('página não carregou'); await new Promise(r => setTimeout(r, 100)); }
  return ev;
}

let code = 0;
try {
  const stills = arg('stills'); const from = +arg('from', 0), to = Math.min(+arg('to', DURATION), DURATION);
  const times = stills ? stills.split(',').map(Number) : Array.from({ length: Math.round((to - from) * fps) }, (_, i) => from + i / fps);
  const n = Math.min(workers, times.length), pages = await Promise.all(Array.from({ length: n }, openPage)), t0 = Date.now();
  const audio = path.join(project, 'audio.wav'), hasAudio = !stills && fs.existsSync(audio) && !process.argv.includes('--mute'); const cols = Math.min(4, times.length);
  const args = stills
    ? ['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '1', '-i', '-', '-vf', `scale=${times.length === 1 ? 1920 : 640}:-2,tile=${cols}x${Math.ceil(times.length / cols)}`, '-frames:v', '1', '-q:v', '3']
    : ['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', ...(hasAudio ? ['-ss', String(from), '-t', String(to - from), '-i', audio] : []), '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', ...(hasAudio ? ['-c:a', 'aac', '-b:a', '256k'] : []), '-movflags', '+faststart'];
  const ff = spawn(ffmpeg, ['-v', 'error', '-y', ...args, out], { stdio: ['pipe', 'inherit', 'inherit'] }); const done = new Promise(r => ff.on('close', r));
  for (let i = 0; i < times.length; i += n) {
    const jpgs = await Promise.all(times.slice(i, i + n).map((t, k) => pages[k](`frameJpeg(${t})`)));
    for (const j of jpgs) if (!ff.stdin.write(Buffer.from(j, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (!stills && i % 120 < n) console.log(`${i}/${times.length} frames  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); code = await done; console.log(code ? 'ffmpeg falhou' : `ok ${out}  (${times.length} frames, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
} catch (e) { console.error(e); code = 1; } finally { await cleanup(); process.exit(code); }
