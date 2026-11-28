// YouTube Data API v3 (proprio deste projeto). Credenciais:
//  - no PC: .segredos/youtube-cliente.json (OAuth "App para computador") + .segredos/youtube-token.json (gerado por npm run autorizar-youtube)
//  - no GitHub Actions: secrets YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
import {existsSync, readFileSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {SEG} from './util.mjs';

export const ESCOPOS = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly'];

/* limpa o que costuma vir junto ao colar no GitHub: espacos, quebras de linha, aspas e o rotulo "Valor:" */
const limpo = (s) => (s || '').trim().replace(/^(valor|value)\s*:\s*/i, '').replace(/^["']|["']$/g, '').trim();

export const cliente = () => {
  if (process.env.YT_CLIENT_ID) return {client_id: limpo(process.env.YT_CLIENT_ID), client_secret: limpo(process.env.YT_CLIENT_SECRET)};
  const f = join(SEG, 'youtube-cliente.json');
  if (!existsSync(f)) throw new Error(`Falta ${f} (Google Cloud > Credenciais > ID do cliente OAuth > App para computador) ou as variaveis YT_CLIENT_ID/YT_CLIENT_SECRET.`);
  const j = JSON.parse(readFileSync(f, 'utf8'));
  return j.installed || j.web;
};
const refreshToken = () => {
  if (process.env.YT_REFRESH_TOKEN) return limpo(process.env.YT_REFRESH_TOKEN);
  const f = join(SEG, 'youtube-token.json');
  if (!existsSync(f)) throw new Error('YouTube nao autorizado. Rode: npm run autorizar-youtube');
  return JSON.parse(readFileSync(f, 'utf8')).refresh_token;
};
let _tk;
const acesso = async () => {
  if (_tk && Date.now() < _tk.ate) return _tk.v;
  const c = cliente();
  const r = await (await fetch('https://oauth2.googleapis.com/token', {method: 'POST', body: new URLSearchParams({client_id: c.client_id, client_secret: c.client_secret, refresh_token: refreshToken(), grant_type: 'refresh_token'})})).json();
  if (r.error === 'invalid_client') throw new Error(`YT_CLIENT_ID ou YT_CLIENT_SECRET errado (tamanhos recebidos: id ${c.client_id?.length ?? 0}, secret ${c.client_secret?.length ?? 0}; o certo e id 72 e secret 35). Cole de novo nos Secrets do GitHub.`);
  if (!r.access_token) throw new Error('Token do YouTube recusado (expirou ou foi revogado). Rode npm run autorizar-youtube e atualize o secret YT_REFRESH_TOKEN. ' + JSON.stringify(r));
  _tk = {v: r.access_token, ate: Date.now() + (r.expires_in - 120) * 1000};
  return _tk.v;
};

/* publica: 'agora' (publico), ou data ISO para agendar (privado ate a hora), ou 'privado' */
export const enviar = async ({arquivo, titulo, descricao, tags = [], publicar = 'agora', categoria = '24'}) => {
  const tk = await acesso();
  const agendar = publicar !== 'agora' && publicar !== 'privado';
  const meta = {
    snippet: {title: titulo.slice(0, 100), description: descricao.slice(0, 4900), tags, categoryId: categoria, defaultLanguage: 'pt-BR', defaultAudioLanguage: 'pt-BR'},
    status: {privacyStatus: publicar === 'agora' ? 'public' : 'private', ...(agendar ? {publishAt: new Date(publicar).toISOString()} : {}), selfDeclaredMadeForKids: false, containsSyntheticMedia: true},
  };
  const tam = statSync(arquivo).size;
  const ini = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {method: 'POST', headers: {Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Length': String(tam), 'X-Upload-Content-Type': 'video/mp4'}, body: JSON.stringify(meta)});
  if (!ini.ok) throw new Error(`YouTube recusou: ${ini.status} ${await ini.text()}`);
  const up = await fetch(ini.headers.get('location'), {method: 'PUT', headers: {Authorization: `Bearer ${tk}`, 'Content-Type': 'video/mp4', 'Content-Length': String(tam)}, body: readFileSync(arquivo)});
  const v = await up.json();
  if (!v.id) throw new Error('Upload falhou: ' + JSON.stringify(v).slice(0, 500));
  return {id: v.id, link: `https://youtube.com/watch?v=${v.id}`, status: v.status};
};

/* miniatura personalizada (o canal precisa ter o telefone verificado no YouTube) */
export const miniatura = async (id, arquivo) => {
  const tk = await acesso();
  const r = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${id}`, {method: 'POST', headers: {Authorization: `Bearer ${tk}`, 'Content-Type': 'image/jpeg'}, body: readFileSync(arquivo)});
  if (!r.ok) throw new Error(`Miniatura recusada: ${r.status} ${(await r.text()).slice(0, 300)}`);
};
