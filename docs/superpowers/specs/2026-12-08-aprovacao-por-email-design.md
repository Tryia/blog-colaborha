# Aprovação dos artigos por e-mail: design

Data: 2026-12-08. Status: aguardando aprovação final (revisado por um segundo leitor; decisão sobre descarte tomada).

## Intenção

A tarefa agendada na nuvem (terça e quinta, 7h, horário de Brasília) escreve um artigo e abre um pull request no GitHub. O artigo só vai ao ar com o merge desse PR. Quem aprova não usa GitHub e não sabia que havia artigos esperando: os PRs #4 e #5 ficaram parados.

A pessoa quer receber um **e-mail** a cada artigo novo e aprovar com um clique, sem ver o GitHub. A revisão humana continua obrigatória: os artigos citam leis, prazos e valores.

## Objetivos

- Um e-mail por artigo novo, com título, resumo, pontos de atenção e um botão "Ler e aprovar".
- Uma página de aprovação com: link para ler a prévia, botão **Publicar**, botão **Descartar** e o estado atual escrito em português simples.
- Publicar = merge do PR na `main`. O Cloudflare Pages publica em cerca de 2 minutos.
- Quem aprova nunca precisa abrir o GitHub.
- Conflito entre dois artigos pendentes não pode travar a aprovação sem aviso.

## Fora do escopo (v1)

- Editar o texto ou pedir ajuste pela página. Ajustes continuam pedidos ao Claude, numa conversa.
- Vários aprovadores, login, painel com a lista de pendentes.
- WhatsApp.
- Publicar sem revisão humana.

## Não pode acontecer

- Publicar sem clique humano. Por exemplo: o antivírus do e-mail ou a prévia de link abrindo a URL e disparando a publicação.
- O token do GitHub chegar ao navegador, ao e-mail ou ao repositório.
- A página agir sobre um PR que não seja `artigo/*` → `main` deste repositório.
- A página `/aprovar` aparecer no Google, ou a mudança quebrar o build ou o site estático.

## Restrições

- O site é Astro estático (`astro.config.mjs`), publicado pelo Cloudflare Pages com integração Git: a `main` vai para produção e cada branch ganha uma prévia em `https://<alias>.blog-colaborha.pages.dev`.
- `public/_headers` define `X-Frame-Options: SAMEORIGIN`, então a prévia (outro domínio) não pode ser embutida na página do blog: a página usa um link para ela.
- A rotina roda no ambiente "Default" da nuvem do Claude, com rede total. As variáveis de ambiente vêm desse ambiente. A regra "nunca faça merge" da rotina continua: quem faz o merge é a página.
- Quem aprova não é técnico: todas as mensagens em português simples, sem jargão.
- Custo zero ou perto disso.

## Abordagens consideradas

1. **E-mail com página de aprovação no blog.** Escolhida pela pessoa. É o canal que ela já olha, mostra o artigo inteiro antes de aprovar e não depende de app.
2. **App do Claude:** responder "pode publicar" na conversa da rotina. Fica de reserva. Depende do app, a notificação se mistura com as outras e ainda falta testar se a conversa responde dias depois.
3. **WhatsApp:** pelo CallMeBot (grátis, não oficial, só para o próprio número) ou pela API da Meta (custa centavos por mensagem, exige conta empresarial e número dedicado). A pessoa achou que não era o ideal.
4. **Painel de edição (Decap ou Sveltia CMS):** descartado, porque exige login com a conta do GitHub.

## Desenho

### Fluxo

1. A rotina produz o artigo e abre o PR, como hoje.
2. O GitHub avisa a Function `/aprovar/aviso` por webhook (`pull_request`, ações `opened` e `reopened`). A Function confere a assinatura do webhook (`X-Hub-Signature-256` com `GITHUB_WEBHOOK_SECRET`), confere se é `artigo/*` → `main` deste repositório e envia o e-mail pela API do Resend. **A rotina nunca recebe o `APROVACAO_SECRET` nem a chave do Resend.** Assim ela não consegue montar um link válido nem aprovar sozinha, porque lê páginas da web que não são confiáveis.
3. O e-mail tem assunto `Artigo novo para aprovar: <título>`. O corpo traz o resumo (2 a 3 linhas) e os pontos de atenção (lista curta), tirados das seções "Resumo" e "Para revisar" do corpo do PR, que a rotina já escreve. Depois vem o botão **Ler e aprovar**, que aponta para `https://blog.colaborha.com.br/aprovar/<n>?t=<token>`.
4. **GET da página:** uma Cloudflare Pages Function lê o PR na API do GitHub e mostra o título, os pontos de atenção (seção "Para revisar" do corpo do PR), o botão **Ler o artigo**, que abre a prévia numa aba nova, e os botões **Publicar** e **Descartar** (formulários POST, com o token).
5. **POST publicar:** valida o token e o PR (aberto, head `artigo/*` do mesmo repositório, base `main`, sem conflito). Confere também que o PR só mexe em `src/content/blog/`, `src/assets/blog/` e `docs/pautas/`. Se houver qualquer outro arquivo (código, skills, `_headers`), recusa com a frase "Este artigo traz mudanças técnicas; peça ao Claude para revisar", porque quem aprova lê só o texto. Passando nas conferências, faz o merge com merge commit, o mesmo método dos PRs anteriores. A resposta diz: "Publicado. Em cerca de 2 minutos o artigo estará em <URL do artigo no blog>".
6. **POST descartar:** pede confirmação e fecha o PR sem apagar a branch. **Descartar quer dizer "não quero esse assunto"** (decisão da pessoa): a branch que fica é o que impede a rotina de voltar ao tema. Para trazer o assunto de volta, a pessoa pede ao Claude, que apaga a branch.
7. Estados que a página trata, cada um com uma frase simples:
   - já publicado;
   - descartado;
   - com conflito: "Este artigo precisa de um ajuste técnico antes de publicar. A rotina corrige na próxima execução (terça ou quinta, 7h), ou peça ao Claude.";
   - GitHub ainda calculando se dá para mesclar (`mergeable: null`): tentar de novo por alguns segundos e, se não resolver, pedir para recarregar;
   - erro do GitHub ou token do GitHub vencido: dizer que não foi possível e pedir para avisar o Claude.

### Segurança

- **Token do link:** `HMAC-SHA256(APROVACAO_SECRET, "pr:<n>")` em base64url, conferido em tempo constante. Cada link vale só para o próprio PR e não expira na v1. Quem tiver o e-mail consegue aprovar aquele artigo: risco aceito (ver "Decisões minhas").
- **GET nunca altera nada.** Só o POST, com o token no corpo do formulário, publica ou descarta.
- **Token do GitHub:** fine-grained, restrito a `Tryia/blog-colaborha`, com permissões *Contents* (leitura e escrita) e *Pull requests* (leitura e escrita), validade de 1 ano. Fica guardado só como secret do Cloudflare Pages.
- **Cabeçalhos das respostas de `/aprovar`:** `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store` e `Referrer-Policy: no-referrer`. O último impede que o token vaze quando a pessoa abre a prévia.
- **Secrets só no ambiente Production do Pages.** Nas prévias `*.pages.dev`, que também carregam as Functions, a página responde "indisponível neste endereço" e não age. Mesmo em produção, a página só age no host `blog.colaborha.com.br`: no endereço `blog-colaborha.pages.dev` ela responde do mesmo jeito.
- **Webhook:** só aceita evento com assinatura válida. Os outros eventos e as outras branches são ignorados com resposta 204.
- **Situação do GitHub (conferida em 2026-12-08):** o repositório é público, e a `main` não tem proteção de branch nem rulesets. O merge pela API funciona sem revisão nem checagem obrigatória. Se alguém ativar proteção depois, a página precisa mostrar o erro com clareza.

### Onde fica o código

- `functions/aprovar/...`: Pages Functions em JavaScript puro, sem dependências novas. O HTML sai de template string com CSS embutido, nas cores e fontes do `DESIGN.md` (tinta `#17304f`, acento `#8acb1a`, Instrument Sans com fallback Arial). O código comum (token, chamadas ao GitHub) fica num módulo que não vire rota.
- `functions/aprovar/aviso`: recebe o webhook do GitHub, lê o PR (título, corpo, branch), calcula o token e envia o e-mail pelo Resend.
- Testes com `node:test`, rodados por `npm test`: token, assinatura do webhook, extração das seções do corpo do PR e checagem dos arquivos permitidos. Ficam fora do `npm run build`, para não pesar no deploy.

### Mudanças na rotina e nas skills

Na skill `pesquisar-pautas`, seção "Modo automático":
- **Novo passo 0: manutenção.** Para cada PR `artigo/*` aberto e com conflito com a `main`: `git merge origin/main` na branch, resolver o conflito (histórico e calendário: manter as duas entradas; artigos: juntar as duas alterações), `npm run build` e push normal, sem `--force`. Se não conseguir, dizer no resumo final.
- **Histórico:** passa a ser um arquivo por execução, `docs/pautas/historico/AAAA-MM-DD-<slug>.md`, para que dois PRs nunca disputem a mesma linha. O `docs/pautas/historico.md` atual fica como registro antigo, com uma nota apontando a pasta. Para checar repetição de tema, a rotina lê a pasta e o arquivo antigo.
- **Assuntos descartados:** a checagem de repetição e a fila do calendário passam a considerar **qualquer** branch `origin/artigo/*`, com PR aberto ou fechado, e não só as abertas. Um assunto descartado não volta, nem depois de 180 dias, enquanto a branch existir. Para ver o que já foi usado nessas branches, a rotina lê os arquivos de histórico delas. O prompt da tarefa troca "branch `artigo/*` ainda aberta" por essa regra.
- **Corpo do PR:** manter os títulos `## Resumo` e `## Para revisar` fixos, porque o e-mail é montado a partir deles. Os pontos de atenção vêm em lista curta, com um ponto por linha.
- **PR só com o artigo:** o PR traz apenas arquivos de `src/content/blog/`, `src/assets/blog/` e `docs/pautas/`. Qualquer outra mudança vai num PR separado, fora da rotina.
- Os textos sobre revisão passam a dizer que ela acontece na página de aprovação, com o link chegando por e-mail. O lembrete no corpo do PR muda junto.

No prompt da tarefa agendada (`trig_01FFVU2WcfUNGRuuJPt6C9mP`): incluir a manutenção e a regra de só mexer nessas pastas. Manter "nunca faça merge". A rotina não envia e-mail nem recebe secret novo.

### Configuração que a pessoa faz (o Claude guia, passo a passo)

1. **Resend:** criar a conta com o e-mail que vai receber os avisos e gerar uma chave de API. Remetente na v1: `onboarding@resend.dev`, que só entrega para o e-mail da própria conta, e isso basta aqui. Depois, se quiser: verificar `colaborha.com.br` com registros DNS num subdomínio, sem mexer no e-mail da empresa, para ter remetente próprio e outros destinatários.
2. **GitHub:** criar o token fine-grained descrito acima. Se a organização Tryia exigir, aprovar o token nas configurações da organização.
3. **Cloudflare Pages:** no projeto `blog-colaborha`, em *Settings* → *Variables and Secrets*, ambiente **Production**, cadastrar `GITHUB_TOKEN`, `APROVACAO_SECRET`, `GITHUB_WEBHOOK_SECRET`, `RESEND_API_KEY` e `EMAIL_APROVACAO`.
4. **Webhook no GitHub:** no repositório, em *Settings* → *Webhooks*, apontar para `https://blog.colaborha.com.br/aprovar/aviso`, com content type JSON, o mesmo `GITHUB_WEBHOOK_SECRET` e só o evento *Pull requests*.

`APROVACAO_SECRET` e `GITHUB_WEBHOOK_SECRET` são valores aleatórios de 32 bytes, gerados na hora da configuração. Nada novo entra no ambiente da nuvem do Claude.

### Artigos já pendentes

Depois de tudo no ar, disparar o aviso dos PRs #4 e #5, por exemplo fechando e reabrindo cada PR (o que gera o evento `reopened`). O primeiro uso real do fluxo é a pessoa aprovar o #4 pelo e-mail. Antes, o conflito do #5 no `historico.md` é resolvido pela manutenção (passo 0) ou à mão.

### Aceite

- `npm test` passa e o `npm run build` continua passando.
- Link com token errado ou de outro PR → recusado. PR que não é `artigo/*` → `main` → recusado.
- GET nunca muda nada. A resposta de `/aprovar` tem `noindex` e `no-store`.
- PR com arquivo fora das pastas permitidas → Publicar recusado. Webhook com assinatura errada → ignorado, sem e-mail.
- Na prévia `*.pages.dev`, a página responde "indisponível". Isso também prova que as Functions foram publicadas com o site.
- O e-mail chega com o botão funcionando. Publicar põe o artigo no ar. Descartar fecha o PR e mantém a branch.

## Deixado para quem constrói

- Estrutura exata dos arquivos em `functions/`, visual da página (seguindo o `DESIGN.md`) e texto exato do e-mail e da página.
- Formato final do JSON do aviso e a mensagem de erro do script.
- Como obter a URL da prévia. Regra observada nas duas prévias existentes: nome da branch em minúsculas, o que não for letra ou número vira `-`, corte em 28 caracteres e sem `-` no fim. Exemplo: `artigo/fim-da-escala-6x1-beneficios` vira `artigo-fim-da-escala-6x1-ben`. Também dá para buscar a URL de outra forma confiável.
- URL do artigo publicado: `https://blog.colaborha.com.br/blog/<slug>/`. Confirmar no roteamento do Astro.
- Conferir que a pasta raiz do projeto no Cloudflare Pages é a raiz do repositório, para as Functions serem encontradas. A prévia da branch prova isso.
- Se o Publicar tem uma segunda tela de confirmação. O Descartar tem.
- Se o e-mail é reenviado quando a rotina corrige um conflito. Não é obrigatório: o link vale para o PR, e a página sempre mostra o estado atual.

## Decisões minhas (para a pessoa conferir)

- **Link único por artigo em vez de código por e-mail.** É um passo a menos para quem aprova. Risco: quem tiver o e-mail consegue aprovar ou descartar aquele artigo, e só aquele. Dá para pôr login depois.
- **Resend** como serviço de e-mail, porque o plano gratuito sobra para 2 e-mails por semana.
- **O e-mail é enviado pelo blog, avisado pelo GitHub, e não pela rotina.** Assim a rotina, que lê páginas da web, nunca tem como aprovar sozinha.
- **Publicar só vale para PR que mexe apenas no artigo, na imagem e no histórico de pautas.** Mudança técnica nunca passa por quem não lê código.
- **Descartar fecha o PR sem apagar a branch,** e é essa branch que tira o assunto da lista. A decisão de que descartar significa "não quero esse assunto" foi da pessoa.
- **O histórico de pautas vira um arquivo por execução,** para acabar com o conflito entre artigos pendentes.
