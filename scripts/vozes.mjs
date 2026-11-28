// Vozes: "elevenlabs" (pago, melhor qualidade) ou "edge" (gratis, vozes neurais da Microsoft).
// Cada fala fica em cache por hash do texto+voz: rodar de novo nao gasta credito.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {segredo} from './util.mjs';

const API = 'https://api.elevenlabs.io/v1';
const chave = () => {
  const k = segredo('ELEVENLABS_API_KEY', 'elevenlabs.txt');
  if (!k) throw new Error('Falta a chave do ElevenLabs: variavel ELEVENLABS_API_KEY ou historias-longas/.segredos/elevenlabs.txt');
  return k;
};
const req = async (caminho, op = {}) => {
  const r = await fetch(API + caminho, {...op, headers: {'xi-api-key': chave(), 'Content-Type': 'application/json', ...(op.headers || {})}});
  if (!r.ok) throw new Error(`ElevenLabs ${caminho}: ${r.status} ${(await r.text()).slice(0, 400)}`);
  return r;
};

let _vozes;
const vozId = async (nome) => {
  if (/^[A-Za-z0-9]{20}$/.test(nome)) return nome;
  _vozes ??= (await (await req('/voices?show_legacy=true')).json()).voices;
  const v = _vozes.find((x) => x.name === nome) || _vozes.find((x) => x.name.toLowerCase().startsWith(nome.toLowerCase()));
  if (v) return v.voice_id;
  throw new Error(`Voz "${nome}" nao esta na sua conta ElevenLabs. Adicione em elevenlabs.io > Vozes ou use o voice_id.`);
};
const modeloEleven = () => process.env.ELEVENLABS_MODELO || 'eleven_multilingual_v2';

const eleven = async (texto, el, mp3) => {
  const id = await vozId(el.voz);
  const corpo = {text: texto, model_id: modeloEleven(), voice_settings: {stability: el.estabilidade ?? 0.4, similarity_boost: 0.75, ...(el.velocidade ? {speed: el.velocidade} : {})}};
  const r = await req(`/text-to-speech/${id}?output_format=mp3_44100_128`, {method: 'POST', body: JSON.stringify(corpo)});
  writeFileSync(mp3, Buffer.from(await r.arrayBuffer()));
};

const edge = async (texto, el, mp3, pasta) => {
  const {MsEdgeTTS, OUTPUT_FORMAT} = await import('msedge-tts');
  const tts = new MsEdgeTTS();
  await tts.setMetadata(el.edge || 'pt-BR-AntonioNeural', OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const tmp = join(pasta, 'tmp-edge');
  rmSync(tmp, {recursive: true, force: true});
  mkdirSync(tmp, {recursive: true});
  const pct = (v) => `${v >= 1 ? '+' : ''}${Math.round((v - 1) * 100)}%`;
  const {audioFilePath} = await tts.toFile(tmp, texto, {rate: pct(el.velocidadeEdge ?? el.velocidade ?? 1), pitch: el.tomEdge || '+0Hz'});
  renameSync(audioFilePath || join(tmp, readdirSync(tmp).find((f) => f.endsWith('.mp3'))), mp3);
  rmSync(tmp, {recursive: true, force: true});
  tts.close?.();
};

/* texto pode ter tags de emocao no inicio "[sad] ..." (so o ElevenLabs v3 entende; nas outras sao removidas) */
export const falar = async ({texto, el, provedor, pasta}) => {
  mkdirSync(pasta, {recursive: true});
  const usaTags = provedor === 'elevenlabs' && /v3/.test(modeloEleven());
  const limpo = usaTags ? texto : texto.replace(/\[[^\]]*\]\s*/g, '').trim();
  const voz = provedor === 'edge' ? el.edge || 'pt-BR-AntonioNeural' : el.voz;
  const h = createHash('sha1').update([provedor, limpo, voz, el.estabilidade ?? 0.4, el.velocidade ?? 1, el.velocidadeEdge ?? '', el.tomEdge ?? '', provedor === 'elevenlabs' ? modeloEleven() : ''].join('|')).digest('hex').slice(0, 14);
  const mp3 = join(pasta, `${h}.mp3`);
  if (existsSync(mp3)) return {mp3, cache: true, caracteres: 0};
  for (let tent = 1; ; tent++) {
    try {
      if (provedor === 'edge') await edge(limpo, el, mp3, pasta); else await eleven(limpo, el, mp3);
      return {mp3, cache: false, caracteres: limpo.length};
    } catch (e) {
      if (tent >= 3) throw e;
      console.log(`  (tentando de novo: ${String(e.message).slice(0, 120)})`);
      await new Promise((ok) => setTimeout(ok, 3000 * tent));
    }
  }
};
