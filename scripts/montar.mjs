// roteiro.json -> vozes -> linha do tempo -> trilha + mixagem -> folha.png -> video.mp4 (1920x1080) + thumb.jpg + descricao.txt
// Uso: node scripts/montar.mjs <roteiro.json> [--so-folha] [--provedor edge|elevenlabs]
import {copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {basename, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gerarTrilha} from './trilha.mjs';
import {falar} from './vozes.mjs';
import {RAIZ, SR, args, ffmpeg, gravarJson, gravarWav, lerJson, lerWav, mmss, passo, remotion, slug} from './util.mjs';

const CENARIOS = ['cidade', 'floresta', 'campo', 'montanha', 'mar', 'farol', 'estrada', 'vila', 'deserto', 'ilha', 'casa', 'quarto', 'escritorio', 'escola', 'bunker'];

const semTags = (s) => s.replace(/\[[^\]]*\]\s*/g, '').trim();

/* corta silencio do comeco/fim e nivela o volume */
const tratar = (a) => {
  let x = Float32Array.from(a, (v) => v / 32768);
  const lim = 0.015, jan = Math.round(SR * 0.01);
  let i0 = 0, i1 = x.length - 1;
  while (i0 < x.length - jan && Math.max(...x.subarray(i0, i0 + jan).map(Math.abs)) < lim) i0 += jan;
  while (i1 > i0 + jan && Math.max(...x.subarray(i1 - jan, i1).map(Math.abs)) < lim) i1 -= jan;
  x = x.slice(Math.max(0, i0 - Math.round(SR * 0.04)), Math.min(x.length, i1 + Math.round(SR * 0.12)));
  let s = 0; for (const v of x) s += v * v;
  const rms = Math.sqrt(s / (x.length || 1));
  const g = Math.min(6, 0.09 / (rms || 1));
  return x.map((v) => { v *= g; const m = Math.abs(v); return m < 0.7 ? v : Math.sign(v) * (0.7 + 0.28 * Math.tanh((m - 0.7) / 0.28)); });
};

/* divide a fala em blocos de legenda (ate ~11 palavras), tempo proporcional ao tamanho */
const blocos = (texto, ini, fim) => {
  const frases = semTags(texto).split(/(?<=[.!?…;:,])\s+/);
  const out = [];
  for (const fr of frases) {
    const ws = fr.split(/\s+/).filter(Boolean);
    const ult = out.at(-1);
    if (ult && ult.split(/\s+/).length + ws.length <= 8) { out[out.length - 1] = `${ult} ${fr}`; continue; }
    for (let i = 0; i < ws.length; i += 11) out.push(ws.slice(i, i + 11).join(' '));
  }
  const total = out.reduce((s, b) => s + b.length, 0) || 1;
  let t = ini;
  return out.map((b) => { const d = ((fim - ini) * b.length) / total; const r = {texto: b, ini: t, fim: t + d}; t += d; return r; });
};

export const validar = (e) => {
  const erros = [];
  if (!e.titulo) erros.push('falta "titulo"');
  if (!e.elenco?.narrador) erros.push('falta "elenco.narrador"');
  if (!e.capitulos?.length) erros.push('falta "capitulos"');
  (e.capitulos || []).forEach((c, ci) => (c.cenas || []).forEach((s, si) => {
    if (s.cenario && !CENARIOS.includes(s.cenario)) erros.push(`capitulo ${ci + 1} cena ${si + 1}: cenario "${s.cenario}" nao existe (${CENARIOS.join(', ')})`);
    (s.falas || []).forEach(([q]) => { if (!e.elenco[q]) erros.push(`capitulo ${ci + 1} cena ${si + 1}: "${q}" nao esta no elenco`); });
    (s.personagens || []).forEach((p) => { if (!e.elenco[p.id]) erros.push(`capitulo ${ci + 1} cena ${si + 1}: personagem "${p.id}" nao esta no elenco`); });
  }));
  if (erros.length) throw new Error('Roteiro com problema:\n - ' + erros.join('\n - '));
};

export const montar = async (arquivo, op = {}) => {
  const e = lerJson(arquivo);
  if (!e) throw new Error(`Nao achei ${arquivo}`);
  validar(e);
  const provedor = op.provedor || process.env.VOZ_PROVEDOR || e.provedor || 'elevenlabs';
  const nome = e.slug || slug(e.titulo);
  const trab = join(RAIZ, 'trabalho', nome), saida = join(RAIZ, 'saida', nome);
  mkdirSync(trab, {recursive: true});
  mkdirSync(saida, {recursive: true});
  const elenco = {...e.elenco, narrador: {tipo: 'narrador', ...e.elenco.narrador}};

  // lista de falas na ordem
  const lista = [];
  e.capitulos.forEach((c, ci) => c.cenas.forEach((s, si) => (s.falas || []).forEach(([quem, texto, extra = {}]) => lista.push({ci, si, quem, texto, extra}))));
  if (e.final?.fala) lista.push({final: true, quem: 'narrador', texto: e.final.fala, extra: {}});
  const caracteres = lista.reduce((s, l) => s + semTags(l.texto).length, 0);
  const limite = +(process.env.MAX_CARACTERES || e.maxCaracteres || 14000);
  console.log(`Roteiro: ${lista.length} falas, ${caracteres} caracteres, vozes: ${provedor}`);
  if (provedor === 'elevenlabs' && caracteres > limite) throw new Error(`Roteiro tem ${caracteres} caracteres, acima do limite de ${limite} (MAX_CARACTERES). Encurte ou aumente o limite.`);

  passo(`Vozes (${provedor}, com cache)`);
  let gastos = 0;
  for (const [k, l] of lista.entries()) {
    const el = elenco[l.quem];
    const r = await falar({texto: l.texto, el, provedor, pasta: join(RAIZ, 'cache-vozes')});
    gastos += r.caracteres;
    const tmp = join(trab, `tmp-${k}.wav`);
    ffmpeg(['-i', r.mp3, '-ac', '1', '-ar', String(SR), '-c:a', 'pcm_s16le', tmp]);
    l.audio = tratar(lerWav(tmp));
    rmSync(tmp);
    l.dur = l.audio.length / SR;
    if (k % 10 === 0 || !r.cache) console.log(`  ${k + 1}/${lista.length} ${l.quem}${r.cache ? ' (cache)' : ''}: ${semTags(l.texto).slice(0, 50)}`);
  }

  passo('Linha do tempo');
  const cenas = [], falas = [], capitulos = [];
  let cur = 0.25, n = 0;
  e.capitulos.forEach((c, ci) => {
    const cartao = ci === 0 ? 0 : (c.cartao ?? 3);
    capitulos.push({n: ci + 1, titulo: c.titulo, ini: cur, cartao});
    cur += cartao;
    c.cenas.forEach((s, si) => {
      const ini = cur;
      cur += s.abre ?? 0.5;
      lista.filter((l) => l.ci === ci && l.si === si).forEach((l) => {
        cur += l.extra.antes ?? 0;
        const fi = cur, ff = cur + l.dur;
        falas.push({quem: l.quem, ini: fi, fim: ff, blocos: blocos(l.texto, fi, ff)});
        l.ini = fi;
        cur = ff + (l.extra.depois ?? (l.quem === 'narrador' ? 0.45 : 0.3));
      });
      cur += s.fecha ?? 0.4;
      cenas.push({cenario: s.cenario || 'cidade', hora: s.hora || 'noite', efeitos: s.efeitos || [], paleta: s.paleta, camera: s.camera || ['zoom', 'pan', 'afasta', 'fixo'][n % 4], panDir: n % 2 ? 1 : -1, alvo: s.alvo, personagens: s.personagens || [], clima: s.clima || 'misterio', seed: s.seed ?? n * 7 + 3, ini, fim: cur});
      n++;
    });
  });
  let final = null;
  if (e.final) {
    const lf = lista.find((l) => l.final);
    const ini = cur;
    if (lf) { lf.ini = ini + 0.8; falas.push({quem: 'narrador', ini: lf.ini, fim: lf.ini + lf.dur, blocos: []}); }
    final = {ini, texto: e.final.texto, sub: e.final.sub};
    cur = ini + Math.max(8, (lf?.dur ?? 0) + 3);
  }
  const DUR = +cur.toFixed(2);
  console.log(`  ${falas.length} falas, ${cenas.length} cenas, ${capitulos.length} capitulos, duracao ${mmss(DUR)}`);
  const [dMin, dMax] = e.duracaoAlvo || [5, 25];
  if (DUR < dMin * 60 || DUR > dMax * 60) console.log(`  AVISO: duracao ${mmss(DUR)} fora da meta de ${dMin} a ${dMax} min. Ajuste o tamanho do roteiro.`);

  passo('Trilha e mixagem');
  const blocosTrilha = cenas.map((c) => ({ini: c.ini, fim: c.fim, clima: c.clima, chuva: c.efeitos.includes('chuva'), vento: c.efeitos.some((x) => ['neve', 'neblina', 'folhas'].includes(x))}));
  if (final) blocosTrilha.push({ini: final.ini, fim: DUR, clima: e.final.clima || 'terno'});
  const trilha = gerarTrilha(null, DUR, blocosTrilha, falas.map((f) => [f.ini, f.fim]));
  const mix = new Float32Array(Math.ceil(DUR * SR));
  for (let i = 0; i < mix.length; i++) mix[i] = trilha[i] * (e.volumeTrilha ?? 0.55);
  for (const l of lista) { const o = Math.round(l.ini * SR); for (let i = 0; i < l.audio.length && o + i < mix.length; i++) mix[o + i] += l.audio[i]; }
  gravarWav(join(trab, 'mix.wav'), Int16Array.from(mix, (v) => { const m = Math.abs(v); const y = m < 0.85 ? v : Math.sign(v) * (0.85 + 0.14 * Math.tanh((m - 0.85) / 0.14)); return Math.round(y * 32767); }));

  const dados = {estilo: e.estilo || 'sombra', titulo: e.titulo, tituloTela: e.tituloTela, elenco, cenas, falas, capitulos, final, thumb: e.thumb, DUR, audio: 'mix.wav'};
  gravarJson(join(RAIZ, 'src', 'dados.json'), dados);

  passo('Folha de conferencia');
  remotion(['still', 'src/index.ts', 'Folha', join(saida, 'folha.png'), `--public-dir=${trab}`, '--log=error']);
  remotion(['still', 'src/index.ts', 'Thumb', join(saida, 'thumb.jpg'), `--public-dir=${trab}`, '--image-format=jpeg', '--jpeg-quality=90', '--log=error']);

  // descricao com capitulos clicaveis (YouTube exige 00:00 no primeiro e pelo menos 3)
  const marcas = capitulos.map((c, i) => `${i === 0 ? '00:00' : mmss(c.ini)} ${c.titulo}`);
  const descricao = [e.descricao || '', '', ...(capitulos.length >= 3 ? ['Capítulos:', ...marcas, ''] : []), (e.hashtags || []).join(' '), '', 'Vozes e imagens criadas com auxílio de inteligência artificial. História original.'].join('\n').trim() + '\n';
  writeFileSync(join(saida, 'descricao.txt'), descricao);
  const meta = {slug: nome, titulo: e.titulo, descricao, tags: e.tags || [], DUR, provedor, caracteres, caracteresGastos: gastos, roteiro: basename(arquivo)};
  gravarJson(join(saida, 'meta.json'), meta);
  copyFileSync(arquivo, join(saida, 'roteiro.json'));
  if (op.soFolha) { console.log(`\nFolha: ${join(saida, 'folha.png')}`); return {saida, DUR, meta}; }

  passo(`Video 1920x1080 (${mmss(DUR)})`);
  const video = join(saida, 'video.mp4');
  remotion(['render', 'src/index.ts', 'Historia', video, `--public-dir=${trab}`, '--crf=22', '--log=error', ...(process.env.CONCORRENCIA ? [`--concurrency=${process.env.CONCORRENCIA}`] : [])]);
  console.log(`\nPronto: ${saida}`);
  return {saida, DUR, meta, video, thumb: join(saida, 'thumb.jpg')};
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = args();
  if (!a._[0]) { console.log('Uso: node scripts/montar.mjs <roteiro.json> [--so-folha] [--provedor edge|elevenlabs]'); process.exit(1); }
  montar(resolve(a._[0]), {soFolha: !!a['so-folha'], provedor: a.provedor}).catch((err) => { console.error('\nERRO: ' + err.message); process.exit(1); });
}
void existsSync;
