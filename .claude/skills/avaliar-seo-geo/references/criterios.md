# De onde vem cada critério

Base para explicar ou contestar uma nota. Todas as páginas abaixo foram abertas e lidas em 24/12/2026; o que não abriu está no fim e não foi usado. Os limites do script ficam em `LIMITE`, no começo de `scripts/avaliar-seo-geo.mjs`.

**Legenda de consenso**
- **[G]** Google (Search Central, web.dev, Lighthouse)
- **[B]** Bing ou Microsoft
- **[IA]** OpenAI ou Perplexity
- **[F+]** várias ferramentas concordam (Yoast, Rank Math, Semrush, Ahrefs), sem regra oficial
- **[F1]** uma ferramenta só
- **[A]** pesquisa acadêmica

Regra de peso: o que é [G] ou [B] pesa mais e pode reprovar. [F+] ajusta a nota. [F1] tira pouco e nunca reprova sozinho.

## O que a nota promete (e o que não promete)

- O Google diz que ninguém garante a primeira posição ("No one can guarantee a #1 ranking on Google."), e que os sistemas de IA dele usam o mesmo ranqueamento da busca ("is still SEO"). https://developers.google.com/search/docs/fundamentals/do-i-need-seo · https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- O Bing diz que GEO "does not guarantee grounding or citations". A OpenAI diz, sobre o ChatGPT search, "Placement is not guaranteed." https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a · https://help.openai.com/en/articles/9237897-chatgpt-search
- Por isso o texto fixo da nota (`TEXTO_NOTA`) diz que 8,0 ou mais "aumenta a chance", e não que o artigo vai ranquear.

## Falhas graves (limitam a nota da frente a 3,0)

| Falha | Frente | Fonte |
|---|---|---|
| `noindex` na página (robots, googlebot ou bingbot) | SEO e GEO | [G] Lighthouse `is-crawlable`, o maior peso da nota de SEO; [B] §8 |
| robots.txt bloqueia `*`, Googlebot ou Bingbot | SEO e GEO | [G][B] idem |
| `nosnippet`, `max-snippet:0`, `noarchive` ou `nocache` | GEO | [G] esses controles podem tirar a página do AI Overviews e do AI Mode (https://developers.google.com/search/docs/fundamentals/gen-ai-controls); [B] §10, NOARCHIVE tira do Copilot |

## SEO

### Utilidade e intenção de busca (julgado, peso 20) [G][B]
Resolve o que o título promete, e o leitor sai sabendo agir. Abrangência conta, tamanho não.
- Google, perguntas de autoavaliação ("will someone leave feeling they've learned enough"), https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Bing, "Fully satisfy user intent", §11

### Confiança e fontes, E-E-A-T (julgado, peso 15) [G][B]
- Afirmações regulatórias e números têm fonte primária com link.
- Autoria e data estão visíveis.
- Não há erro factual nem de português.

Benefícios, planos de saúde, folha e direito do trabalho são temas YMYL, onde o peso da confiança é maior. O E-E-A-T não é fator de ranqueamento isolado, mas orienta os sistemas.
- https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- https://developers.google.com/search/docs/fundamentals/gen-ai-attribution-factuality
- Bing §15, https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a

### Título para o Google (medido, peso 10)
- **Palavra-chave no título** [G]: presença, "in prominent locations" (https://developers.google.com/search/docs/essentials). **Na primeira metade** [F+]: Yoast (KeyphraseInSEOTitleAssessment) e Rank Math.
- **De 30 a 60 caracteres** [F+]. O Google não tem limite ("there's no limit on how long a `<title>` element can be") e só corta pela largura. Os números são das ferramentas: Yoast de 400 a 600 px, Ahrefs "under 70", Semrush de 50 a 60. Por isso passar de 60 tira só 2 pontos.
- Fontes:
  - https://developers.google.com/search/docs/appearance/title-link
  - https://github.com/Yoast/wordpress-seo/blob/trunk/packages/yoastseo/src/scoring/assessments/seo/PageTitleWidthAssessment.js
  - https://ahrefs.com/blog/on-page-seo/
  - https://www.semrush.com/blog/on-page-seo/

### Descrição para o Google (medido, peso 8)
- **Existe e resume a página** [G][B]. O Lighthouse reprova a página sem ela. https://developers.google.com/search/docs/appearance/snippet · https://developer.chrome.com/docs/lighthouse/seo/meta-description
- **De 120 a 160 caracteres** [F+]. O Google não tem limite. Yoast usa de 120 a 156 e Ahrefs "under 160". O número só evita corte no resultado.
- **Palavra-chave na descrição** [F+], Yoast, Rank Math, Ahrefs. https://yoast.com/meta-descriptions/

### Palavra-chave no lugar certo (medido, peso 10)
- **Termos que o público usa** [G]: https://developers.google.com/search/docs/essentials
- **No primeiro parágrafo** [F+]: Yoast (IntroductionKeywordAssessment), Rank Math nos primeiros 10%. Converge com o Bing, que pede a informação essencial no topo.
- **Em pelo menos um subtítulo** [F+]: Yoast pede de 30% a 75% dos subtítulos, Rank Math e Semrush pedem "naturally".
- **No slug** [F+]: o Google pede só palavras legíveis com hífen e diz que palavras na URL "have hardly any effect beyond appearing in breadcrumbs". Por isso tira só 1,5 ponto.
- **Densidade acima de 3% tira pontos** [F1] para o número, [G][B] para a proibição de keyword stuffing. Não existe densidade ideal (Ahrefs: "There's no such thing as an optimal keyword density"), então a densidade só pune excesso e nunca premia um número.
- Fontes:
  - https://developers.google.com/search/docs/essentials/spam-policies
  - https://ahrefs.com/blog/keyword-density/
  - https://github.com/Yoast/wordpress-seo/blob/trunk/packages/yoastseo/src/scoring/assessments/seo/KeywordDensityAssessment.js

### Estrutura e leitura (medido, peso 12)
- **Seções de até 300 palavras** [F1]: Yoast, SubheadingDistributionTooLongAssessment.
- **Parágrafos de até 150 palavras** [F+]: Yoast 150, Rank Math 120. A Microsoft lista "long blocks of text" entre o que evitar.
- **Frases longas: no máximo 25% passam de 25 palavras** [F1]. O Yoast usa 25 palavras para português (`pt/config/sentenceLength.js`: `recommendedLength: 25`) e 20 para inglês. Até 25% é verde, acima de 30% é vermelho.
- **Um H1 só** [F+]: o layout gera o H1 a partir do título, então `# ` no corpo cria um segundo H1. Fontes: Yoast SingleH1, Ahrefs, Bing §13.
- **Índice Flesch para o português** [A][F1], **só informativo** (tira 1 ponto abaixo de 25).
  - A fórmula é a de Martins et al. (1996), como o Yoast implementa: 248,835 − 1,015 × (palavras/frase) − 84,6 × (sílabas/palavra).
  - O Yoast tirou o Flesch da nota na versão 19.3. O Ahrefs não achou correlação com a posição ("virtualmente zero").
  - Em texto B2B técnico, de 40 a 60 é aceitável.
  - Fontes:
    - https://github.com/Yoast/wordpress-seo/blob/trunk/packages/yoastseo/src/languageProcessing/languages/pt/helpers/calculateFleschReadingScore.js
    - https://yoast.com/flesch-reading-ease/
    - https://ahrefs.com/pt/blog/indice-de-flesch-de-facilidade-de-leitura/

### Links internos e externos (medido, peso 10)
- **Links internos: 2 dão nota cheia** [G] para o princípio, [F+] para o mínimo. O Google pede "Every page you care about should have a link from at least one other page" e diz que não há número ideal. O Yoast exige pelo menos 1. Os 2 internos são escolha nossa. https://developers.google.com/search/docs/crawling-indexing/links-crawlable
- **Link interno quebrado** [G]: aponta para artigo que não existe ou é rascunho.
- **Pelo menos 2 domínios externos de fonte** [G][F+][A]. O Google diz que "linking to other sites can build trust". Yoast e Rank Math exigem link externo. A fonte do frontmatter (`sourceUrl`) conta, porque a página mostra o link.
- **Âncora genérica** [G]: a lista do Lighthouse para português inclui "clique aqui", "ir", "mais", "mais informação", "mais informações" e "veja mais". https://github.com/GoogleChrome/lighthouse/blob/main/core/audits/seo/link-text.js
- **Âncora com a palavra-chave do próprio artigo** [F1]: o Yoast aponta como link que disputa o mesmo termo (TextCompetingLinksAssessment).
- **Link http em vez de https**: tira meio ponto (ajuste nosso).

### Imagens (medido, peso 7)
- **Capa existe e tem pelo menos 1.200 px de largura** [G]. O Google pede imagens grandes para o Discover e os resultados de destaque, e no mínimo 50 mil pixels no Article. https://developers.google.com/search/docs/appearance/structured-data/article
- **Texto alternativo descritivo, de 20 a 150 caracteres** [G][B]. O Google chama o alt de "the most important attribute" e pede para não encher de palavras-chave. O Lighthouse audita `image-alt`. O Semrush sugere até 125 caracteres [F1]. https://developers.google.com/search/docs/appearance/google-images
- **Imagem no corpo sem alt**: pela mesma fonte.
- Imagem decorativa com `alt=""` é válida para o Lighthouse e não tira ponto.

### Página e dados estruturados (medido, peso 8; precisa do build)
- **Indexável** [G][B]: sem `noindex`. Ver a tabela de falhas graves.
- **Um `<h1>`, `<title>`, meta description igual à do frontmatter, canonical, `og:image`, `lang="pt-BR"`** [G]. Fontes: Lighthouse (`document-title`, `meta-description`, `canonical`), title-link e Bing §6.
- **BlogPosting com headline, datePublished e image** [G]. O Google diz que não há propriedade obrigatória, mas recomenda essas. https://developers.google.com/search/docs/appearance/structured-data/article
- **FAQPage com o mesmo número de perguntas da seção visível** [G][B], **peso baixo**. O Google descontinuou o resultado rico de FAQ em 07/05/2026, e a documentação saiu do ar em 15/06/2026. Mesmo assim, a marcação precisa bater com o conteúdo visível, porque marcação divergente "may be ignored" (Bing). https://developers.google.com/search/updates
- **Controles de snippet** [G][B]: ver as falhas graves.

## GEO

O estudo GEO de Princeton (KDD 2024) é a referência de peso. Ele mediu a fatia de palavras atribuída a cada fonte nas respostas de IA em relação a uma versão sem otimização. As porcentagens foram calculadas a partir da Tabela 1:

| Método | Ganho |
|---|---|
| Citações literais | +41% |
| Estatísticas | +31% |
| Fluência | +28% |
| Citar fontes | +27% |
| Termos técnicos | +18% |
| Fácil de entender | +14% |
| Tom de autoridade | +10% |
| Repetir palavra-chave | −8% |

Em textos de leis e governo, citar fontes e trazer estatísticas foi o que mais ajudou. Use o estudo como direção, não como regra de buscador: ele mediu um motor simulado e o Perplexity, não cliques. https://arxiv.org/abs/2311.09735 · https://arxiv.org/html/2311.09735

### Resposta direta no começo (julgado, peso 15) [B]
O primeiro parágrafo entrega o fato central. O Bing pede "Avoid long introductions before addressing the main topic" (§18).

### Dados com fonte e data (medido, peso 15) [A][B]
Número, valor ou prazo vem com a fonte no mesmo parágrafo. Números de exemplo de cálculo anunciado como tal ficam fora da conta, e período ("nos últimos 12 meses") não é dado, mas prazo ("em 30 dias") é. Estatísticas deram +31% no estudo de Princeton. A Microsoft pede dado específico ("42 dB") em vez de adjetivo e manda evitar afirmações vagas.
- https://about.ads.microsoft.com/en/blog/post/october-2025/optimizing-your-content-for-inclusion-in-ai-search-answers
- Bing §15, "can be independently verified"

### Citações e fontes nomeadas (medido, peso 10) [A][G][B]
- Fontes externas nomeadas, com link: citar fontes deu +27% no estudo.
- Pelo menos uma citação literal entre aspas, com autoria: +41%, o maior efeito medido.
- Uma citação literal só entra se foi conferida na fonte. Ver a regra "nunca invente" na SKILL.md.

### Trechos que se sustentam sozinhos (julgado, peso 12) [B], com contraponto [G]
Cada seção é entendida sem as outras: sem "como vimos acima", e com o nome da entidade em vez de "ela" ou "o órgão".
- A Microsoft pede respostas "concise... self-contained". O Bing quer "Key statements do not rely on implied content" (§15) e entidades nomeadas de forma consistente (§16).
- O Google discorda de picotar o texto ("There's no requirement to break your content into tiny pieces for AI"). Avalie se o trecho se sustenta, não se ele é curto.

### Perguntas frequentes (medido, peso 10) [B]
- De 4 a 6 perguntas, cada uma respondida em 25 a 90 palavras.
- As respostas não remetem ao texto e não repetem um subtítulo.
- A Microsoft recomenda pares de pergunta e resposta. A seção visível vale mais para GEO do que a marcação FAQPage, que perdeu o resultado rico no Google. Os números 4 a 6 e 25 a 90 são do padrão do blog, não de uma ferramenta.

### Estrutura fácil de extrair (medido, peso 10) [B][G]
- Tabela quando há comparação de números, listas para passos e pelo menos um subtítulo em forma de pergunta.
- Pelo menos 4 seções.
- A Microsoft diz que listas e tabelas criam "reusable segments" e que subtítulos descritivos dão contexto a cada pedaço. O Google pede "clear headings".

### Definições e termos precisos (julgado, peso 10) [A][B]
Termos técnicos do setor, definidos na primeira menção. Termos técnicos deram +18% no estudo. O Bing pede "Facts and definitions are explicit" (§15).

### Informação própria e autoridade (julgado, peso 13) [G][B]
O artigo traz análise ou orientação que não está na fonte, em vez de só resumir. O Google pede conteúdo "non-commodity" ("Don't just recycle what others on the internet have already said"). O Bing trata reescrita sem perspectiva nova como scraping.

### Datas e acesso dos robôs (medido, peso 5) [IA][G][B]
- **Datas explícitas no texto.** A OpenAI diz que o ChatGPT considera "how recent the information is". O Google e o Bing pedem fatos atualizados. https://help.openai.com/en/articles/9237897-chatgpt-search
- **robots.txt libera Googlebot, Bingbot, OAI-SearchBot e PerplexityBot e tem a linha Sitemap.**
  - O OAI-SearchBot é o robô que põe o site no ChatGPT search, e o Perplexity recomenda liberar o PerplexityBot. https://developers.openai.com/api/docs/bots · https://docs.perplexity.ai/guides/bots
  - GPTBot e Google-Extended são só de treino e não contam. O Google-Extended não afeta AI Overviews nem o ranqueamento. https://developers.google.com/search/docs/fundamentals/gen-ai-controls

## Mitos (o script não pontua)

| Mito | O que as fontes dizem |
|---|---|
| Existe densidade ideal de palavra-chave | Não existe (Ahrefs). Repetição artificial é spam (Google). |
| Tamanho do texto é fator de ranqueamento | "The length of the content alone doesn't matter for ranking purposes" (Google). O mínimo de 1.500 palavras do blog é escolha editorial, por isso não entra na nota. |
| Título tem limite oficial de 60 caracteres e descrição de 160 | O Google não tem limite. Os números são das ferramentas. |
| Meta description ajuda a ranquear | Não é fator de ranqueamento (Ahrefs, Yoast). Ela serve ao snippet. |
| Índice Flesch ajuda a ranquear | Correlação "virtualmente zero" (Ahrefs). Por isso ele é só informativo. |
| Número ou ordem ideal de subtítulos | "no magical, ideal amount" (Google). |
| É preciso llms.txt, schema especial ou Markdown para aparecer na IA | O Google ignora o llms.txt e diz que não é preciso marcação nem arquivo novo. |
| FAQPage garante resultado rico | Descontinuado em 07/05/2026. |
| Bloquear o Google-Extended tira do AI Overviews | Não tira e não afeta o ranqueamento. |
| Título com "power word", número e emoção (Rank Math) | Heurística de uma ferramenta, contra a orientação do Google de não exagerar. |

## O que não abriu (e não foi usado)

- Moz: a ferramenta de leitura recusa o domínio.
- A página do SEO Writing Assistant do Semrush deu HTTP 401, então a escala da nota dele não foi confirmada. Usei a base de conhecimento de legibilidade e o blog.
- O FAQ para publishers da OpenAI entregou outro artigo.
- O PDF original de Martins et al. (1996) é imagem escaneada. A constante 248,835 vem do código do Yoast.
- As diretrizes de FAQPage do Google saíram do ar em 15/06/2026.
