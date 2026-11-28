// Mostra a fila de roteiros e confere se todos estao validos (nao gasta credito).
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {validar} from './montar.mjs';
import {RAIZ, lerJson} from './util.mjs';

const FILA = join(RAIZ, 'fila');
const arqs = readdirSync(FILA).filter((f) => f.endsWith('.json')).sort();
let ok = true, total = 0;
for (const f of arqs) {
  const e = lerJson(join(FILA, f));
  let chars = 0, palavras = 0;
  e.capitulos?.forEach((c) => c.cenas?.forEach((s) => s.falas?.forEach(([, t]) => { const x = t.replace(/\[[^\]]*\]\s*/g, ''); chars += x.length; palavras += x.split(/\s+/).length; })));
  total += chars;
  let st = 'ok';
  try { validar(e); } catch (err) { st = err.message.replace(/\n/g, ' '); ok = false; }
  console.log(`${f}  |  ${palavras} palavras (~${(palavras / 135).toFixed(1)} min)  |  ${chars} caracteres  |  ${st}`);
}
console.log(`\n${arqs.length} roteiros na fila, ${total} caracteres no total.`);
process.exit(ok ? 0 : 1);
