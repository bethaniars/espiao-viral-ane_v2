# ESPIÃO VIRAL A.N.E. — gratuito

Radar de descoberta assistida/automatizada de referências públicas de vídeos sobre energia solar.

## O que esta versão faz

- GitHub Actions agenda pesquisas diariamente às 08:00 de Brasília.
- Consulta feeds RSS públicos do Bing com buscas direcionadas a URLs de TikTok e Instagram Reels.
- Filtra links que apontam para os domínios das plataformas.
- Deduplica URLs e salva resultados em `data/videos.json`.
- Mantém status e histórico de execuções em JSON.
- Dashboard GitHub Pages lê os arquivos JSON.
- Permite adicionar referências manualmente no navegador.
- Gera pautas editoriais baseadas no posicionamento comercial da A.N.E.

## Limitações importantes

Esta implementação usa resultados públicos indexados pelo Bing. Não acessa diretamente os feeds do Instagram/TikTok, não coleta todos os vídeos e não garante encontrar os mais virais. A disponibilidade e a quantidade dos resultados variam conforme a indexação e as regras do mecanismo de busca.

O feed RSS não fornece necessariamente visualizações, curtidas, comentários, criador ou miniatura. Esses campos permanecem vazios quando não são fornecidos. A pontuação é de relevância temática, não uma métrica de viralização.

O endpoint RSS público não é uma API com SLA. Pode mudar, limitar ou bloquear solicitações. O workflow registra falhas e preserva o arquivo anterior caso uma execução não encontre resultados.

## Publicar

1. Crie um repositório público no GitHub.
2. Envie todos os arquivos e pastas deste projeto para a raiz do repositório.
3. Vá a **Settings → Pages**.
4. Selecione **Deploy from a branch**, branch `main`, pasta `/ (root)`.
5. Em **Actions → General → Workflow permissions**, permita leitura e escrita de conteúdo do repositório.
6. Abra **Actions → Atualizar Espião Viral A.N.E. → Run workflow** para executar a primeira pesquisa.
7. Depois, o workflow será agendado diariamente às 08:00 de Brasília.

Não é necessário criar chave, secret, conta em serviço de dados ou banco externo.

## Estrutura

- `index.html`, `styles.css`, `app.js`: dashboard.
- `scripts/video-radar.mjs`: pesquisa, normalização e deduplicação.
- `.github/workflows/video-radar.yml`: agenda e commit automático.
- `data/videos.json`: referências encontradas.
- `data/radar-status.json`: status da última execução.
- `data/history.json`: histórico resumido.

## Privacidade e custos

Não há chave de API nem serviço pago. O workflow consome a cota gratuita de GitHub Actions e usa um feed público de busca. Referências adicionadas manualmente ficam no LocalStorage do navegador e não são automaticamente sincronizadas com o JSON do repositório.
