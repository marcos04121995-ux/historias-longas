// Utilidades do projeto historias-longas (independente do pipeline/ antigo).
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SEG = join(RAIZ, '.segredos');
export const SR = 44100;

export const args = (argv = process.argv.slice(2)) => {
  const o = {_: []};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const [k, v] = a.slice(2).split('='); o[k] = v ?? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true); } else o._.push(a);
  }
  return o;
};
export const lerJson = (f, padrao) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8').replace(/^﻿/, '')) : padrao);
export const gravarJson = (f, d) => writeFileSync(f, JSON.stringify(d, null, 2));
export const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
export const passo = (t) => console.log(`\n== ${t} (${new Date().toLocaleTimeString('pt-BR')})`);

/* segredo: variavel de ambiente (GitHub Actions) ou arquivo em .segredos/ (PC) */
export const segredo = (env, arquivo) => {
  if (process.env[env]) return process.env[env].trim();
  const f = join(SEG, arquivo);
  return existsSync(f) ? readFileSync(f, 'utf8').trim() : '';
};

const cli = join(RAIZ, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
export const remotion = (a, quieto = false) => execFileSync(process.execPath, [cli, ...a], {cwd: RAIZ, stdio: quieto ? ['ignore', 'pipe', 'inherit'] : 'inherit', maxBuffer: 1 << 26});
export const ffmpeg = (a) => remotion(['ffmpeg', '-y', '-v', 'error', ...a], true);

/* WAV PCM16 mono */
export const lerWav = (f) => { const b = readFileSync(f); const d = b.indexOf('data') + 8; return new Int16Array(b.buffer.slice(b.byteOffset + d, b.byteOffset + d + ((b.length - d) & ~1))); };
export const gravarWav = (f, a, sr = SR) => {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + a.length * 2, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(a.length * 2, 40);
  writeFileSync(f, Buffer.concat([h, Buffer.from(a.buffer, a.byteOffset, a.byteLength)]));
};
export const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
