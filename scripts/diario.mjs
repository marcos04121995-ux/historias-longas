// Rotina diaria: pega o proximo roteiro de fila/, monta o video e posta no YouTube.
// So posta com --postar ou POSTAR=sim (o GitHub Actions liga isso). Sem isso, so gera o video.
import {existsSync, mkdirSync, readdirSync, renameSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {montar} from './montar.mjs';
import {enviar, miniatura} from './youtube.mjs';
import {RAIZ, args, gravarJson, lerJson, passo} from './util.mjs';

const a = args();
const postar = !!a.postar || process.env.POSTAR === 'sim';
const FILA = join(RAIZ, 'fila'), FEITOS = join(RAIZ, 'publicados');
mkdirSync(FILA, {recursive: true});
mkdirSync(FEITOS, {recursive: true});

const proximo = readdirSync(FILA).filter((f) => f.endsWith('.json')).sort()[0];
if (!proximo) { console.error('Fila vazia: escreva novos roteiros em fila/ (skill historias-longas).'); process.exit(1); }
const restantes = readdirSync(FILA).filter((f) => f.endsWith('.json')).length - 1;
console.log(`Roteiro de hoje: ${proximo} (depois dele sobram ${restantes} na fila)`);

try {
  const r = await montar(join(FILA, proximo), {provedor: a.provedor});
  const reg = {data: new Date().toISOString(), roteiro: proximo, titulo: r.meta.titulo, duracao: r.DUR, provedor: r.meta.provedor, caracteres: r.meta.caracteresGastos};
  if (postar) {
    passo('Upload no YouTube');
    const v = await enviar({arquivo: r.video, titulo: r.meta.titulo, descricao: r.meta.descricao, tags: r.meta.tags, publicar: process.env.PUBLICAR || 'agora'});
    console.log(`  ${v.link} (${v.status?.privacyStatus})`);
    if (v.status?.privacyStatus === 'private' && (process.env.PUBLICAR || 'agora') === 'agora') console.log('  AVISO: o YouTube deixou o video PRIVADO. Projeto de API nao verificado: peca a auditoria no Google ou publique no Studio.');
    try { await miniatura(v.id, r.thumb); console.log('  miniatura enviada'); } catch (e) { console.log('  ' + e.message); }
    Object.assign(reg, {youtube: v.id, link: v.link, status: v.status?.privacyStatus});
    renameSync(join(FILA, proximo), join(FEITOS, proximo));
  } else console.log('\n(sem --postar: video gerado mas nao enviado; o roteiro continua na fila)');
  const pf = join(RAIZ, 'publicacoes.json');
  const lista = lerJson(pf, []);
  lista.push({...reg, postado: postar});
  gravarJson(pf, lista);
  if (postar) rmSync(join(RAIZ, 'trabalho', r.meta.slug), {recursive: true, force: true});
  if (restantes < 3) console.log(`\nATENCAO: so restam ${restantes} roteiros na fila.`);
} catch (e) {
  console.error('\nERRO: ' + e.message);
  process.exit(1);
}
void existsSync;
