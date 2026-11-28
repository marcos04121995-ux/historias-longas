# Historias longas: como deixar rodando sozinho na nuvem

Projeto separado do pipeline antigo. Nada em `pipeline/` ou `cidade-2199/` foi alterado.

## Como funciona
1. Uma vez por semana, o Claude escreve 7 roteiros (skill `historias-longas`) em `fila/`.
2. Todo dia às 9h (Brasília), o GitHub Actions pega o primeiro da fila, gera as vozes, renderiza o vídeo 1920x1080, posta no YouTube com miniatura e capítulos e move o roteiro para `publicados/`.

## Passo a passo (uma vez só)

### 1. Git e GitHub
- Instale o GitHub Desktop (desktop.github.com), que já traz o Git.
- File > Add local repository > escolha esta pasta `historias-longas` > "create a repository".
- Publish repository. **Público** = minutos ilimitados de GitHub Actions (os roteiros ficam visíveis, mas as chaves ficam protegidas nos Secrets). **Privado** = 2.000 min/mês, o que cabe só se os vídeos forem curtos (ver tabela abaixo).

### 2. YouTube API
- Google Cloud Console > crie um projeto (ou use o mesmo de antes) > ative a "YouTube Data API v3".
- Credenciais > ID do cliente OAuth > tipo "App para computador" > baixe o JSON e salve como `historias-longas/.segredos/youtube-cliente.json`.
- Tela de consentimento OAuth: clique em **"Publicar app" (Em produção)**. Em modo "Teste", o token vence a cada 7 dias e a postagem automática para.
- Rode `npm run autorizar-youtube` e entre com a conta **do canal novo**.
- Vídeos enviados por API ainda não auditada podem ficar presos como privados. Se isso acontecer, peça a auditoria (é gratuita): Google > "YouTube API Services - Audit and Quota Extension Form".
- Para a miniatura personalizada, o canal precisa estar com o telefone verificado (youtube.com/verify).

### 3. Secrets no GitHub (Settings > Secrets and variables > Actions)
| Secret | Valor |
|---|---|
| `ELEVENLABS_API_KEY` | sua chave do ElevenLabs |
| `YT_CLIENT_ID` | `client_id` do youtube-cliente.json |
| `YT_CLIENT_SECRET` | `client_secret` do youtube-cliente.json |
| `YT_REFRESH_TOKEN` | `refresh_token` do `.segredos/youtube-token.json` |

Variável opcional (aba Variables): `VOZ_PROVEDOR` = `edge` para usar as vozes grátis da Microsoft em vez do ElevenLabs.

### 4. Testar
Actions > "Video diario" > Run workflow > postar = `nao`. O vídeo fica disponível para baixar em "Artifacts".

## Custos e tempos (medido no teste: 58 s de vídeo levaram cerca de 2,5 min para renderizar neste PC)
| Duração | Palavras | Caracteres de voz | Render no GitHub (estimado) |
|---|---|---|---|
| 7 min | ~1.000 | ~6 mil | 30 a 60 min |
| 15 min | ~2.200 | ~13 mil | 1 a 2 h |
| 22 min | ~3.300 | ~19 mil | 1,5 a 3 h |

- O limite por execução no GitHub é de 6 h, então tudo cabe. Num repositório privado, porém, 30 vídeos de 15 min passam dos 2.000 minutos do mês.
- ElevenLabs postando todo dia: 15 min/dia dá cerca de 400 mil caracteres por mês, o que exige um plano maior. Com `VOZ_PROVEDOR=edge` o custo é zero, mas a voz é mais robótica e só existe 1 voz masculina e 2 femininas em pt-BR.

## Comandos locais
```
npm run fila                                                        # confere a fila
node scripts/montar.mjs fila/<arq>.json --so-folha --provedor edge  # prévia grátis (folha.png + thumb.jpg)
node scripts/montar.mjs fila/<arq>.json --provedor edge             # vídeo completo grátis
npm run diario                                                      # gera o próximo da fila sem postar
```
