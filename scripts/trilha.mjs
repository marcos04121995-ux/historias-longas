// Trilha de fundo sintetizada (sem musica de terceiros, sem direitos autorais):
// acordes suaves por "clima" da cena + arpejo/pulso + chuva/vento, abaixando sob as falas.
import {SR, gravarWav} from './util.mjs';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// acordes em notas MIDI
const A = {Am: [57, 60, 64], F: [53, 57, 60], Dm: [50, 53, 57], E: [52, 56, 59], C: [48, 52, 55], G: [55, 59, 62], Em: [52, 55, 59], D: [50, 54, 57], B: [47, 51, 54], Fmaj7: [53, 57, 60, 64], Cmaj7: [48, 52, 55, 59], Gm: [55, 58, 62], Bb: [46, 50, 53], Eb: [51, 55, 58]};
const CLIMAS = {
  misterio: {seq: ['Am', 'F', 'Dm', 'E'], dur: 7, arp: 0, pulso: 0, brilho: 0.25},
  tenso: {seq: ['Dm', 'Bb', 'Gm', 'E'], dur: 5, arp: 0, pulso: 1.2, brilho: 0.2},
  triste: {seq: ['Am', 'F', 'C', 'G'], dur: 7, arp: 0.9, pulso: 0, brilho: 0.3},
  terno: {seq: ['C', 'Am', 'F', 'G'], dur: 6, arp: 0.6, pulso: 0, brilho: 0.4},
  feliz: {seq: ['C', 'G', 'Am', 'F'], dur: 4, arp: 0.3, pulso: 0, brilho: 0.5},
  sonho: {seq: ['Fmaj7', 'Cmaj7'], dur: 8, arp: 0.75, pulso: 0, brilho: 0.45},
  acao: {seq: ['Em', 'C', 'D', 'B'], dur: 3, arp: 0.25, pulso: 2, brilho: 0.35},
  epico: {seq: ['Dm', 'Bb', 'F', 'C'], dur: 5, arp: 0, pulso: 1, brilho: 0.45},
};

/* blocos: [{ini, fim, clima, chuva, vento}], falas: [[ini, fim]] */
export const gerarTrilha = (arquivo, DUR, blocos, falas) => {
  const n = Math.ceil(DUR * SR);
  const out = new Float32Array(n);
  let rng = 12345;
  const ruido = () => ((rng = (rng * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
  let lpChuva = 0, lpVento = 0, bi = 0, fi = 0, duck = 1;
  const XF = 2.5; // segundos de transicao entre climas
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    while (bi < blocos.length - 1 && t >= blocos[bi].fim) bi++;
    const b = blocos[bi];
    const prev = bi > 0 ? blocos[bi - 1] : null;
    const w = prev && t - b.ini < XF ? (t - b.ini) / XF : 1;
    let s = voz(CLIMAS[b.clima] || CLIMAS.misterio, t - b.ini, t) * w;
    if (w < 1) s += voz(CLIMAS[prev.clima] || CLIMAS.misterio, t - prev.ini, t) * (1 - w);
    // chuva e vento
    const r = ruido();
    if (b.chuva) { lpChuva += 0.35 * (r - lpChuva); s += lpChuva * 0.05; }
    if (b.vento) { lpVento += 0.008 * (r - lpVento); s += lpVento * 0.5 * (0.6 + 0.4 * Math.sin(t * 0.37)); }
    // abaixa sob as falas
    while (fi < falas.length && t > falas[fi][1] + 0.3) fi++;
    const fala = fi < falas.length && t > falas[fi][0] - 0.25;
    duck += ((fala ? 0.45 : 1) - duck) * (1 / (SR * 0.25));
    out[i] = s * duck;
  }
  // entrada e saida suaves + normaliza
  let pk = 1e-9;
  for (let i = 0; i < n; i++) { const t = i / SR; const env = Math.min(1, t / 2, (DUR - t) / 3); out[i] *= Math.max(0, env); pk = Math.max(pk, Math.abs(out[i])); }
  const g = 0.32 / pk;
  for (let i = 0; i < n; i++) out[i] *= g;
  if (arquivo) gravarWav(arquivo, Int16Array.from(out, (v) => Math.round(v * 32767)));
  return out;
};

const voz = (c, tl, t) => {
  const idx = Math.floor(tl / c.dur);
  const fase = tl - idx * c.dur;
  const notas = A[c.seq[((idx % c.seq.length) + c.seq.length) % c.seq.length]];
  const ant = A[c.seq[(((idx - 1) % c.seq.length) + c.seq.length) % c.seq.length]];
  const x = Math.min(1, fase / 1.2);
  let s = 0;
  const pad = (ns, g) => {
    for (const m of ns) {
      const f = hz(m);
      s += g * (Math.sin(2 * Math.PI * f * t) + 0.6 * Math.sin(2 * Math.PI * f * 1.003 * t) + c.brilho * 0.4 * Math.sin(4 * Math.PI * f * t)) / ns.length;
    }
    const b = hz(ns[0] - 12);
    s += g * 0.6 * Math.sin(2 * Math.PI * b * t);
  };
  pad(notas, x * 0.5);
  if (x < 1) pad(ant, (1 - x) * 0.5);
  s *= 0.75 + 0.25 * Math.sin(t * 0.9);
  if (c.arp) {
    const k = Math.floor(fase / c.arp);
    const ta = fase - k * c.arp;
    const m = notas[k % notas.length] + 12 * (1 + (k % 2));
    s += 0.28 * Math.exp(-ta * 3.2) * Math.sin(2 * Math.PI * hz(m) * t) * Math.min(1, ta * 200);
  }
  if (c.pulso) {
    const p = 1 / c.pulso;
    const tp = tl % p;
    s += 0.55 * Math.exp(-tp * 9) * Math.sin(2 * Math.PI * (55 + 40 * Math.exp(-tp * 30)) * tp);
  }
  return s;
};
