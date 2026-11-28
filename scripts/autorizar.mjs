// Autoriza o canal do YouTube UMA vez no PC e mostra o refresh token para colar no GitHub (secret YT_REFRESH_TOKEN).
import {exec} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {ESCOPOS, cliente} from './youtube.mjs';
import {SEG} from './util.mjs';

const c = cliente();
const porta = 53683;
const redir = `http://127.0.0.1:${porta}`;
const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({client_id: c.client_id, redirect_uri: redir, response_type: 'code', scope: ESCOPOS.join(' '), access_type: 'offline', prompt: 'consent'})}`;
const codigo = await new Promise((ok, erro) => {
  const srv = createServer((req, res) => {
    const q = new URL(req.url, redir).searchParams;
    res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
    res.end(q.get('code') ? '<h2>Pronto! Pode fechar esta aba.</h2>' : '<h2>Autorizacao cancelada.</h2>');
    srv.close();
    q.get('code') ? ok(q.get('code')) : erro(new Error(q.get('error') || 'sem codigo'));
  }).listen(porta, '127.0.0.1');
  console.log('Abra este endereco e entre com a conta DO CANAL de historias longas:\n' + url);
  exec(process.platform === 'win32' ? `start "" "${url}"` : `xdg-open "${url}"`);
});
const t = await (await fetch('https://oauth2.googleapis.com/token', {method: 'POST', body: new URLSearchParams({code: codigo, client_id: c.client_id, client_secret: c.client_secret, redirect_uri: redir, grant_type: 'authorization_code'})})).json();
if (!t.refresh_token) throw new Error('Falhou: ' + JSON.stringify(t));
mkdirSync(SEG, {recursive: true});
writeFileSync(join(SEG, 'youtube-token.json'), JSON.stringify({...t, obtido: Date.now()}, null, 2));
console.log(`\nAutorizado. Token salvo em ${join(SEG, 'youtube-token.json')}.`);
console.log('Para a nuvem: copie o campo "refresh_token" desse arquivo para o secret YT_REFRESH_TOKEN no GitHub.');
