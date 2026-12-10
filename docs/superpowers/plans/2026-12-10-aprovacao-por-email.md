# Aprovação por e-mail: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a cada PR `artigo/*` aberto, chega um e-mail com o link de uma página no blog que publica (merge) ou descarta (fecha) o PR, sem que a pessoa precise abrir o GitHub.

**Architecture:** O webhook do GitHub chama uma Cloudflare Pages Function, que envia o e-mail pelo Resend. A página `/aprovar/<n>` é outra Function, que lê e age no PR pela API do GitHub. Toda a lógica fica em módulos JS puros em `aprovacao/`, testados com `node:test` e com `fetch` injetado. Os arquivos em `functions/` só repassam a requisição para esses módulos.

**Tech Stack:** Cloudflare Pages Functions (Workers runtime, Web Crypto), JavaScript ESM sem dependências novas, Node 24 `node:test`, GitHub REST API (`2022-11-28`), API de e-mail do Resend.

**Spec:** `docs/superpowers/specs/2026-12-08-aprovacao-por-email-design.md`

## Global Constraints

- Repositório fixo: `Tryia/blog-colaborha`. Base: `main`. Head: prefixo `artigo/`, no mesmo repositório.
- Pastas permitidas num PR publicável: `src/content/blog/`, `src/assets/blog/` e `docs/pautas/`.
- Host que pode agir: só `blog.colaborha.com.br`. Nos outros, responde "indisponível neste endereço" (404).
- Variáveis do ambiente Production: `GITHUB_TOKEN`, `APROVACAO_SECRET`, `GITHUB_WEBHOOK_SECRET`, `RESEND_API_KEY` e `EMAIL_APROVACAO` (aceita vários e-mails separados por vírgula). Opcional: `EMAIL_REMETENTE`, com padrão `Blog ColaboRHa <onboarding@resend.dev>`.
- Token do link: `HMAC-SHA256(APROVACAO_SECRET, "pr:<n>")` em base64url sem `=`, conferido em tempo constante.
- Toda resposta de `/aprovar` leva estes cabeçalhos: `Content-Type: text/html; charset=utf-8`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer` e `X-Frame-Options: DENY`. O `_headers` não vale para Functions.
- GET nunca chama merge nem close.
- Merge com `merge_method: "merge"` e `sha` igual ao head mostrado na página.
- Textos em português simples, sem jargão (nada de "PR", "merge" ou "branch" na tela nem no e-mail). Nenhum travessão (—).
- Sem dependências novas no `package.json`. `npm run build` continua passando.

## Review Focus

1. **Link aberto por antivírus ou prévia de link (GET):** não pode publicar nem descartar nada. Teste na Task 5.
2. **O artigo mudou depois do e-mail** (a rotina corrigiu um conflito e o head mudou): Publicar não publica a versão nova sem ela ter sido mostrada. Teste do `sha` divergente na Task 5.
3. **Clique duplo no Publicar, ou POST num PR já mesclado:** a resposta é a mensagem amigável "já publicado", nunca um erro. Teste na Task 5.
4. **GitHub com `mergeable: null` logo depois de um push:** tentar de novo e, se continuar assim, pedir para recarregar. Teste na Task 5.
5. **Token do GitHub vencido ou revogado (401 ou 403 do GitHub):** frase amigável pedindo para avisar o Claude, sem stack trace e com status 502. Teste na Task 5.

---

### Task 1: Regras puras (`aprovacao/regras.js`)

**Files:**
- Create: `aprovacao/regras.js`
- Test: `aprovacao/regras.test.js`
- Modify: `package.json` (script `"test": "node --test aprovacao/"`)

**Interfaces:**
- Produces:
  - `REPO = 'Tryia/blog-colaborha'`, `HOST = 'blog.colaborha.com.br'`, `PASTAS_PERMITIDAS: string[]`
  - `ehPrDeArtigo(pr: GithubPr): boolean`
  - `arquivosForaDasPastas(caminhos: string[]): string[]`
  - `aliasPrevia(branch: string): string`, `urlPrevia(branch): string`, `urlArtigo(branch): string`
  - `secaoHtml(bodyHtml: string, titulo: string): string | null`
  - `estadoDoPr(pr: GithubPr): 'publicado' | 'descartado' | 'calculando' | 'conflito' | 'pronto'`

- [ ] **Step 1: Escrever os testes**

```js
test('aliasPrevia segue a regra do Cloudflare', () => {
  assert.equal(aliasPrevia('artigo/fim-da-escala-6x1-beneficios'), 'artigo-fim-da-escala-6x1-ben');
  assert.equal(aliasPrevia('artigo/bpo-de-beneficios-ou-corretora'), 'artigo-bpo-de-beneficios-ou');
  assert.equal(urlPrevia('artigo/bpo-de-beneficios-ou-corretora'), 'https://artigo-bpo-de-beneficios-ou.blog-colaborha.pages.dev/');
  assert.equal(urlArtigo('artigo/conferir-fatura-plano-de-saude'), 'https://blog.colaborha.com.br/blog/conferir-fatura-plano-de-saude/');
});
test('ehPrDeArtigo exige artigo/* -> main no mesmo repositório', () => {
  const pr = (head, base = 'main', repo = 'Tryia/blog-colaborha') =>
    ({ head: { ref: head, repo: { full_name: repo } }, base: { ref: base, repo: { full_name: 'Tryia/blog-colaborha' } } });
  assert.equal(ehPrDeArtigo(pr('artigo/x')), true);
  assert.equal(ehPrDeArtigo(pr('capa-pixabay')), false);
  assert.equal(ehPrDeArtigo(pr('artigo/x', 'outra')), false);
  assert.equal(ehPrDeArtigo(pr('artigo/x', 'main', 'alguem/fork')), false);
  assert.equal(ehPrDeArtigo(pr('artigo/x', 'main', null)), false); // fork apagado: head.repo null
});
test('arquivosForaDasPastas lista só o que não é artigo', () => {
  assert.deepEqual(arquivosForaDasPastas(['src/content/blog/a.md', 'src/assets/blog/a.jpg', 'docs/pautas/historico/x.md']), []);
  assert.deepEqual(arquivosForaDasPastas(['src/content/blog/a.md', 'functions/aprovar/[pr].js', 'public/_headers']), ['functions/aprovar/[pr].js', 'public/_headers']);
  assert.deepEqual(arquivosForaDasPastas(['src/content/blog-falso/a.md']), ['src/content/blog-falso/a.md']);
});
test('secaoHtml recorta a seção pelo título h2', () => {
  const html = '<h2 dir="auto">Resumo</h2>\n<p dir="auto">Texto A</p>\n<h2 dir="auto">Para revisar</h2>\n<ul dir="auto">\n<li>Item</li>\n</ul>\n<p dir="auto">A prévia do Cloudflare aparece neste PR. Faça o merge para publicar; feche o PR para descartar.</p>\n<hr>\n<p dir="auto"><em>Generated by</em></p>';
  assert.equal(secaoHtml(html, 'Resumo'), '<p dir="auto">Texto A</p>');
  const revisar = secaoHtml(html, 'para revisar');
  assert.match(revisar, /<li>Item<\/li>/);
  assert.doesNotMatch(revisar, /Generated by|prévia do Cloudflare/);
  assert.equal(secaoHtml(html, 'Pontos de atenção'), null);
});
test('estadoDoPr', () => {
  assert.equal(estadoDoPr({ state: 'closed', merged: true }), 'publicado');
  assert.equal(estadoDoPr({ state: 'closed', merged: false }), 'descartado');
  assert.equal(estadoDoPr({ state: 'open', merged: false, mergeable: null }), 'calculando');
  assert.equal(estadoDoPr({ state: 'open', merged: false, mergeable: false }), 'conflito');
  assert.equal(estadoDoPr({ state: 'open', merged: false, mergeable: true }), 'pronto');
});
```

- [ ] **Step 2:** `npm test` → FAIL (módulo não existe).
- [ ] **Step 3: Implementar `aprovacao/regras.js`.** Alias: minúsculas, `[^a-z0-9]` vira `-`, corta em 28 caracteres e tira os `-` do fim. `secaoHtml` procura o `<h2 ...>` cujo texto (sem tags, `trim`, sem diferença de maiúsculas) é igual ao título e vai até o próximo `<h2` ou `<hr`. Retira o parágrafo que contém "prévia do Cloudflare" e faz `trim`. Devolve `null` quando não acha o título.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `Aprovação: regras puras (PR de artigo, pastas, prévia, seções)`.

### Task 2: Token do link e assinatura do webhook (`aprovacao/token.js`)

**Files:**
- Create: `aprovacao/token.js`
- Test: `aprovacao/token.test.js`

**Interfaces:**
- Produces:
  - `async assinarPr(segredo: string, pr: number): Promise<string>` (base64url)
  - `async conferirToken(segredo: string, pr: number, token: string): Promise<boolean>`
  - `async assinarWebhook(segredo: string, corpo: string): Promise<string>`, que devolve `'sha256=<hex>'` (usada nos testes)
  - `async webhookValido(segredo: string, corpo: string, cabecalho: string | null): Promise<boolean>`
- Só `crypto.subtle` (Web Crypto), para rodar igual no Node e no Workers.

- [ ] **Step 1: Escrever os testes**

```js
test('token do PR confere só para o mesmo PR e o mesmo segredo', async () => {
  const t = await assinarPr('s3gredo', 4);
  assert.match(t, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(await conferirToken('s3gredo', 4, t), true);
  assert.equal(await conferirToken('s3gredo', 5, t), false);
  assert.equal(await conferirToken('outro', 4, t), false);
  assert.equal(await conferirToken('s3gredo', 4, ''), false);
  assert.equal(await conferirToken('s3gredo', 4, t.slice(0, -1) + (t.endsWith('A') ? 'B' : 'A')), false);
});
test('assinatura do webhook no formato do GitHub', async () => {
  // valor de referência da documentação do GitHub (segredo "It's a Secret to Everybody", corpo "Hello, World!")
  assert.equal(await assinarWebhook("It's a Secret to Everybody", 'Hello, World!'),
    'sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17');
  const h = await assinarWebhook('w', '{"a":1}');
  assert.equal(await webhookValido('w', '{"a":1}', h), true);
  assert.equal(await webhookValido('w', '{"a":2}', h), false);
  assert.equal(await webhookValido('w', '{"a":1}', null), false);
  assert.equal(await webhookValido('w', '{"a":1}', 'sha1=abc'), false);
});
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar.** Para comparar em tempo constante, use XOR acumulado sobre os bytes, com o tamanho conferido antes.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `Aprovação: token do link e assinatura do webhook`.

### Task 3: Cliente do GitHub (`aprovacao/github.js`)

**Files:**
- Create: `aprovacao/github.js`
- Test: `aprovacao/github.test.js`

**Interfaces:**
- Consumes: `REPO` (Task 1).
- Produces: `criarGithub({ token: string, fetch: typeof fetch })`, que devolve:
  - `lerPr(n)`: GET `/repos/${REPO}/pulls/${n}` com `Accept: application/vnd.github.html+json`. Devolve o JSON, com `body_html`.
  - `listarArquivos(n)`: GET `/pulls/${n}/files?per_page=100&page=k`, até vir uma página com menos de 100. Devolve `string[]` (`filename`).
  - `mesclar(n, sha)`: PUT `/pulls/${n}/merge` com o corpo `{ merge_method: 'merge', sha }`.
  - `fechar(n)`: PATCH `/pulls/${n}` com o corpo `{ state: 'closed' }`.
  - `class ErroGithub extends Error { status: number }`, lançado quando a resposta não é `ok`.
- Cabeçalhos de toda chamada: `Authorization: Bearer <token>`, `X-GitHub-Api-Version: 2022-11-28`, `User-Agent: blog-colaborha-aprovacao`. O `Accept` padrão é `application/vnd.github+json`.

- [ ] **Step 1: Escrever os testes.** O `fetch` falso registra as chamadas `{ url, method, headers, body }` e devolve respostas preparadas.
  - `lerPr(5)`: URL `https://api.github.com/repos/Tryia/blog-colaborha/pulls/5`, Accept html e Bearer presentes.
  - `listarArquivos`: com 100 + 3 itens, faz duas chamadas (`page=1`, `page=2`) e devolve 103 nomes.
  - `mesclar(5, 'abc')`: método PUT, corpo `{"merge_method":"merge","sha":"abc"}`.
  - `fechar(5)`: método PATCH, corpo `{"state":"closed"}`.
  - Resposta 401 → rejeita com `ErroGithub` e `status === 401`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `Aprovação: cliente da API do GitHub`.

### Task 4: Páginas e e-mail (`aprovacao/paginas.js`)

**Files:**
- Create: `aprovacao/paginas.js`
- Test: `aprovacao/paginas.test.js`

**Interfaces:**
- Produces (todas devolvem string HTML completa, com `<meta name="robots" content="noindex, nofollow">` e CSS embutido nas cores do `DESIGN.md`: tinta `#17304f`, acento `#8acb1a`, superfície `#f1f5f9`, fonte `Instrument Sans, Arial, sans-serif`; botão Publicar no acento; Descartar como link discreto):
  - `paginaArtigo({ numero, titulo, resumoHtml, revisarHtml, urlPrevia, token, sha })`: título, resumo, botão "Ler o artigo como vai ficar" (`target="_blank" rel="noopener noreferrer"`), seção "Pontos para conferir" (revisarHtml), formulário POST `action="/aprovar/<numero>"` com os campos ocultos `t`, `sha` e `acao=publicar` e o botão "Publicar". Por último, o link "Descartar este artigo", que aponta para `/aprovar/<numero>?t=<token>&descartar=1`.
  - `paginaConfirmarDescarte({ numero, titulo, token })`: explica "O assunto sai da lista da rotina. Se mudar de ideia, peça ao Claude." e traz o formulário POST com `acao=descartar` e o botão "Sim, descartar".
  - `paginaMensagem({ titulo, texto, link?: { href, rotulo } })`.
  - `emailAviso({ titulo, resumoHtml, atencaoHtml, link })`, que devolve `{ subject, html, text }`. O `subject` é `Artigo novo para aprovar: ${titulo}`. O HTML traz o resumo, a atenção (ou, sem ela, a frase "Os pontos para conferir estão na página.") e o botão "Ler e aprovar". O `text` é a versão sem tags com o link.
- `resumoHtml`, `revisarHtml` e `atencaoHtml` são HTML já sanitizado pelo GitHub e entram como estão. `titulo` e os outros textos passam por `escaparHtml`.

- [ ] **Step 1: Escrever os testes.**
  - Título `<script>x</script>` aparece escapado em `paginaArtigo`, `paginaMensagem` e no `emailAviso.html`.
  - `paginaArtigo` contém `name="t" value="<token>"`, `name="sha" value="<sha>"`, `value="publicar"` e `noindex`.
  - `paginaArtigo` não contém as palavras `merge`, `pull request` nem `branch`, e não contém `—`.
  - `emailAviso` sem `atencaoHtml` contém "Os pontos para conferir estão na página."; `subject` é exato; `text` contém o link.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `Aprovação: página e e-mail`.

### Task 5: Fluxo das requisições (`aprovacao/handlers.js`)

**Files:**
- Create: `aprovacao/handlers.js`
- Test: `aprovacao/handlers.test.js`

**Interfaces:**
- Consumes: Tasks 1 a 4.
- Produces (todas devolvem `Response` com os cabeçalhos das Global Constraints):
  - `async tratarPagina({ request, env, params, fetch, esperar })`, para GET `/aprovar/:pr`.
  - `async tratarAcao({ request, env, params, fetch, esperar })`, para POST `/aprovar/:pr` (form `t`, `acao`, `sha`).
  - `async tratarWebhook({ request, env, fetch })`, para POST `/aprovar/aviso`.
  - `esperar(ms)` é injetável. O padrão é `setTimeout` em Promise; os testes passam um que resolve na hora.

**Regras (em ordem):**
1. Host diferente de `HOST`, ou falta alguma variável obrigatória → 404 "Página indisponível neste endereço."
2. `params.pr` não é inteiro positivo, ou o token não confere → 403 "Link inválido. Use o botão do e-mail mais recente."
3. `lerPr`. Se `ehPrDeArtigo` for falso → 403 "Este link não é de um artigo do blog."
4. Com `estado === 'calculando'`: relê até 3 vezes com `esperar(1500)`. Se continuar → 200 "O sistema ainda está preparando este artigo. Recarregue a página em alguns segundos."
5. `publicado` → mensagem "Este artigo já foi publicado." com link para `urlArtigo`. `descartado` → "Este artigo foi descartado." `conflito` → a frase de conflito do spec.
6. Algum arquivo de `listarArquivos` fora das pastas → "Este artigo traz mudanças técnicas. Peça ao Claude para revisar antes de publicar." (sem botão).
7. GET com `descartar=1` → `paginaConfirmarDescarte`. GET normal → `paginaArtigo`, com `resumoHtml = secaoHtml(body_html,'Resumo')`, `revisarHtml = secaoHtml(body_html,'Pontos de atenção') ?? secaoHtml(body_html,'Para revisar')` e `sha = pr.head.sha`.
8. POST `acao=publicar`: as regras 1 a 6 de novo; `sha` diferente de `pr.head.sha` → 409 "O artigo mudou desde que você abriu a página." com link para abrir de novo. Se não, `mesclar(n, sha)` → 200 "Pronto! Em cerca de 2 minutos o artigo estará no ar." com link para `urlArtigo`.
9. POST `acao=descartar`: regras 1 a 5 → `fechar(n)` → 200 "Artigo descartado. O assunto não volta para a rotina. Se mudar de ideia, peça ao Claude."
10. `ErroGithub` em qualquer ponto → 502 "Não foi possível falar com o GitHub agora. Tente de novo mais tarde ou avise o Claude." 405 ou 409 no `mesclar` → trate como "calculando" ou "conflito": relê o PR e mostra a mensagem do estado.
11. Webhook: depois da regra 1, `webhookValido` falso → 401. `X-GitHub-Event: ping` → 200. Outro evento, ação diferente de `opened` e `reopened`, ou `!ehPrDeArtigo(payload.pull_request)` → 204. Senão: `lerPr(n)`, `emailAviso({ titulo: pr.title sem o prefixo "Artigo: ", resumoHtml, atencaoHtml: secaoHtml(...,'Pontos de atenção'), link: 'https://blog.colaborha.com.br/aprovar/<n>?t=<token>' })` e POST `https://api.resend.com/emails` com `{ from, to: EMAIL_APROVACAO.split(',').map(trim), subject, html, text }` e Bearer `RESEND_API_KEY`. Resposta não ok → 502, para o GitHub mostrar a entrega como falha e permitir reenvio.

- [ ] **Step 1: Escrever os testes.** O `fetch` falso responde por URL e método e registra as chamadas. Tem um PR padrão aberto, `mergeable: true`, `head.sha 'abc'`, com arquivos permitidos. Casos:
  - host `artigo-x.blog-colaborha.pages.dev` → 404, sem nenhuma chamada ao GitHub;
  - token de outro PR → 403;
  - **(Review 1)** GET em qualquer estado → nenhuma chamada PUT nem PATCH registrada;
  - GET pronto → 200 com o formulário e `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`;
  - PR com `functions/x.js` → mensagem de mudanças técnicas e POST publicar sem PUT;
  - head `capa-pixabay` → 403;
  - **(Review 2)** POST com `sha=velho` → 409, sem PUT;
  - POST publicar ok → PUT com `{"merge_method":"merge","sha":"abc"}` e 200 com a URL do artigo;
  - **(Review 3)** POST publicar num PR `merged: true` → 200 "já foi publicado", sem PUT;
  - **(Review 4)** `mergeable: null` nas 4 leituras → "preparando" e `esperar` chamado 3 vezes; null e depois true → página normal;
  - **(Review 5)** GitHub 401 → 502 com a frase amigável;
  - descartar → PATCH `{"state":"closed"}` e 200;
  - webhook com assinatura errada → 401 e nenhum e-mail;
  - webhook `opened` de `artigo/x` → 1 POST ao Resend com `to` em lista e o link contendo `/aprovar/<n>?t=`;
  - webhook `synchronize` → 204 e nenhum e-mail;
  - Resend 500 → 502.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `Aprovação: fluxo da página, das ações e do webhook`.

### Task 6: Functions do Cloudflare Pages

**Files:**
- Create: `functions/aprovar/[pr].js` (`onRequestGet` chama `tratarPagina`; `onRequestPost` chama `tratarAcao`)
- Create: `functions/aprovar/aviso.js` (`onRequestPost` chama `tratarWebhook`)

**Interfaces:**
- Consumes: Task 5. O contexto do Pages traz `{ request, env, params }`. Passe `fetch: globalThis.fetch.bind(globalThis)`.

- [ ] **Step 1:** Criar os dois arquivos, cada um com uma linha por handler.
- [ ] **Step 2:** `npm test` → PASS. `npm run build` → termina em "Complete!", sem erro. O `dist/` não ganha nada de `functions/`.
- [ ] **Step 3:** Commit `Aprovação: Functions /aprovar/:pr e /aprovar/aviso`.

### Task 7: Skill da rotina, calendário e pasta do histórico

**Files:**
- Modify: `.claude/skills/pesquisar-pautas/SKILL.md` (Fluxo, Calendário editorial e Modo automático, linhas 67 a 107)
- Modify: `docs/pautas/perenes.md` (só o bloco "Como usar", linhas 5 a 13; não tocar na Fila, que os PRs #5 e #6 editam)
- Create: `docs/pautas/historico/LEIAME.md`

Conteúdo decidido:
- **Repetição e calendário:** conta como usado o tema que estiver num artigo da `main` ou em **qualquer** branch `origin/artigo/*`, com PR aberto ou descartado. Para saber o que cada branch cobre, ler o arquivo de histórico dela (`git show origin/artigo/<slug>:docs/pautas/historico/...`) ou o artigo. Descartado não volta; para voltar, o Claude apaga a branch quando a pessoa pedir.
- **Histórico:** cada execução cria `docs/pautas/historico/AAAA-MM-DD-<slug>.md`, com o mesmo conteúdo de antes. O `docs/pautas/historico.md` fica só como registro antigo (sem editar). Para checar repetição, ler a pasta e o arquivo antigo.
- **Calendário:** a rotina não marca mais `- [x]` no `perenes.md`. O uso fica registrado no arquivo de histórico ("calendário, item N"). O bloco "Como usar" do `perenes.md` passa a dizer isso.
- **Passo 0 (manutenção):** para cada PR `artigo/*` aberto com conflito com a `main`: `git switch` na branch, `git merge origin/main`, resolver (juntar as duas alterações), `npm run build` e `git push`, sem `--force`. Se não der, dizer no resumo final.
- **O PR só contém** arquivos de `src/content/blog/`, `src/assets/blog/` e `docs/pautas/historico/`. Se precisar mexer em outra coisa, não mexe e diz no resumo.
- **Corpo do PR:** `## Resumo` (2 a 3 linhas), `## Pontos de atenção` (até 5 itens de uma linha, o que a pessoa deve olhar), `## Fontes`, `## Capa` e `## Para revisar` (detalhado, como hoje). Trocar o lembrete por: "Você recebe um e-mail com o botão para ler e aprovar este artigo."
- Os trechos "revisão humana acontece no pull request" passam a dizer: "a pessoa aprova pela página do link enviado por e-mail; a rotina nunca faz merge".

- [ ] **Step 1:** Editar os três arquivos.
- [ ] **Step 2:** Conferir com `grep -n "historico.md\|perenes.md\|ainda aberta\|Faça o merge" .claude/skills/pesquisar-pautas/SKILL.md`. Só pode sobrar menção ao `historico.md` como registro antigo.
- [ ] **Step 3:** Commit `Rotina: histórico por arquivo, descarte bloqueia o tema, aviso por e-mail`.

### Task 8: Preparar os PRs pendentes (#4, #5, #6)

Branches: `artigo/fim-da-escala-6x1-beneficios`, `artigo/bpo-de-beneficios-ou-corretora` e `artigo/conferir-fatura-plano-de-saude`.

- [ ] **Step 1:** Em cada branch (worktree temporário), mover a entrada nova do `docs/pautas/historico.md` para `docs/pautas/historico/<data>-<slug>.md` e restaurar `historico.md` e `perenes.md` da `origin/main`. A entrada do item do calendário vai para o arquivo novo ("calendário, item N"). Commit `Histórico desta pauta em arquivo próprio`.
- [ ] **Step 2:** Conferir que `git diff --name-only origin/main...<branch>` só lista as pastas permitidas.
- [ ] **Step 3:** Conferir que `git merge-tree --write-tree` não conflita para os pares (4,5), (4,6) e (5,6), nem para os três em sequência. Rodar `node scripts/checar-artigos.mjs` no resultado dos três juntos → sai com 0.
- [ ] **Step 4:** Push das três branches, push normal e só depois da autorização da pessoa (Task 9).

### Task 9: Publicar e configurar (com a pessoa)

- [ ] **Step 1:** Push de `aprovacao-email`. Abrir `https://aprovacao-email.blog-colaborha.pages.dev/aprovar/1?t=x` → "Página indisponível neste endereço." Isso prova que as Functions subiram.
- [ ] **Step 2:** Com a autorização da pessoa, merge de `aprovacao-email` na `main` e push. Abrir `https://blog.colaborha.com.br/aprovar/1?t=x` → 404 "indisponível", porque as variáveis ainda não existem.
- [ ] **Step 3:** Guiar a pessoa:
  - gerar `APROVACAO_SECRET` e `GITHUB_WEBHOOK_SECRET` com `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`, em arquivo no scratchpad, fora do repositório;
  - criar o token fine-grained do GitHub e a chave do Resend;
  - cadastrar as variáveis no Pages (Production) e fazer um novo deploy;
  - criar o webhook (evento Pull requests). O ping do GitHub deve voltar 200.
- [ ] **Step 4:** Push das branches da Task 8. Mandar à pessoa os links dos #4, #5 e #6, calculados com `assinarPr`. Ela aprova o #4 pelo link. Conferir o artigo no ar.
- [ ] **Step 5:** Atualizar o prompt da tarefa agendada (`RemoteTrigger update` em `trig_01FFVU2WcfUNGRuuJPt6C9mP`) com o mesmo `job_config` e o texto novo: regra de branches "aberta ou descartada", passo 0, pastas permitidas e seção "Pontos de atenção".
- [ ] **Step 6:** Teste de ponta a ponta: com a autorização da pessoa, `RemoteTrigger run` → chega o e-mail do PR novo → a página abre.
