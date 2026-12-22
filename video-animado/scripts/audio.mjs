// node audio.mjs --project DIR   =>  DIR/audio.wav  (a partir de score.mjs)
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Mix } from '../engine/synth.mjs';
const i = process.argv.indexOf('--project'), dir = i < 0 ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../templates/exemplo-ethos') : path.resolve(process.argv[i + 1]);
const { DURATION } = await import(pathToFileURL(path.join(dir, 'timeline.mjs'))), { score } = await import(pathToFileURL(path.join(dir, 'score.mjs')));
const m = new Mix(DURATION); score(m); m.write(path.join(dir, 'audio.wav')); console.log('ok', path.join(dir, 'audio.wav'));
