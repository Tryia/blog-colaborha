---
name: avaliar-seo-geo
description: Dá nota de 0 a 10 de SEO (Google, Bing) e de GEO (ser citado por ChatGPT, Gemini, Perplexity, AI Overviews) a um artigo do Blog ColaboRHa, critério por critério (texto, título, descrição, palavra-chave, leitura, links, imagens, dados estruturados, dados com fonte, citações, perguntas frequentes), e melhora o artigo até as duas notas chegarem a 8,0. Use sempre logo depois de escrever ou revisar um artigo do blog, na skill produzir-artigo, na rotina automática da pesquisar-pautas e na aplicar-ajuste, antes do commit. Use também quando pedirem nota, avaliação, auditoria, diagnóstico ou "como está o SEO" ou "o GEO" de um artigo do blog, publicado ou não, mesmo que a palavra "nota" não apareça.
---

# Avaliar SEO e GEO: Blog ColaboRHa

Cada artigo do blog é escrito para ser achado no Google (SEO) e citado pelas IAs de busca (GEO). Esta skill mede o quanto o artigo segue as boas práticas das duas frentes e devolve duas notas de 0 a 10, com o que melhorar. O artigo só vai para aprovação com **as duas notas em 8,0 ou mais**, ou depois de duas rodadas de melhoria.

A nota mede o artigo, não promete posição. O Google avisa que ninguém garante ranqueamento, e a posição também depende da concorrência pelo tema e da autoridade do site. Por isso o texto que acompanha a nota no e-mail (gerado pelo script, sempre o mesmo) diz que nota alta aumenta a chance, sem garantir. Não escreva outra coisa no lugar.

## Como a nota é feita

São 18 critérios, 9 de SEO e 9 de GEO, cada um com nota de 0 a 10 e um peso. A nota de cada frente é a média ponderada.

Algumas falhas tiram o artigo da busca ou das respostas de IA de uma vez, e por isso limitam a nota da frente a 3,0, por melhor que seja o resto. São elas: página com `noindex`, robots.txt bloqueando o Google ou o Bing, e diretivas `nosnippet`, `noarchive`, `nocache` ou `max-snippet:0` (essas, só no GEO). O relatório avisa em "Falha grave". Nesse caso a correção é no site, não no texto: conte em "Pontos de atenção" e não gaste as rodadas de melhoria reescrevendo o artigo.

- **12 critérios medidos** pelo `npm run avaliar`, sempre do mesmo jeito: título, descrição, palavra-chave, estrutura e leitura, links, imagens, página e dados estruturados, dados com fonte, citações, perguntas frequentes, estrutura fácil de extrair, datas e acesso dos robôs.
- **6 critérios julgados** por você, com as réguas de `references/rubrica.md`: utilidade e intenção de busca, confiança e fontes, resposta direta no começo, trechos que se sustentam sozinhos, definições e termos precisos, informação própria e autoridade.

O índice Flesch para o português aparece no relatório só como informação: o Yoast tirou o índice da nota e o Ahrefs não achou relação dele com a posição no Google, então ele tira no máximo 1 ponto, quando o texto fica muito difícil (abaixo de 25).

Números de um exemplo de cálculo anunciado como tal ficam fora da conta de dados com fonte, do anúncio até o próximo subtítulo. O anúncio é um subtítulo como "Um exemplo com números" ou um parágrafo que diz "exemplo", "suponha", "imagine" ou "hipotético" e que já traz um número, fala em números ou cálculo, ou termina com dois-pontos ("Suponha um contrato com 30% de coparticipação.", "Os números abaixo são um exemplo."). "Por exemplo" no meio da frase não conta. Use isso só para exemplo de verdade, com números inventados para mostrar a conta. Dado real (lei, prazo, valor, pesquisa) continua precisando de fonte, mesmo dentro de um exemplo.

A origem de cada critério e de cada limite (Google Search Central, Bing, Yoast, Rank Math, Semrush, o estudo GEO de Princeton e as orientações das IAs de busca) está em `references/criterios.md`. Leia quando precisar explicar ou contestar uma nota.

## Passo a passo

1. **Gere a página.** `npm run build`. O critério "Página e dados estruturados" lê `dist/blog/<slug>/index.html`; sem build, ele fica fora da nota e o relatório avisa.
2. **Meça.** `npm run avaliar -- <slug>`. Sai a nota de cada critério medido, o que melhorar e um modelo do JSON dos critérios julgados.
3. **Julgue.** Leia o artigo inteiro, como um editor exigente que não escreveu o texto, e leia `references/rubrica.md`. Dê as 6 notas julgadas, de meio em meio ponto, cada uma com um motivo de uma frase e o que melhorar. Quem escreveu tende a se achar melhor do que é, então:
   - nota 9 ou 10 só com o trecho que a justifica citado no motivo;
   - na dúvida entre duas faixas da régua, fique com a de baixo;
   - julgue o texto que está no arquivo, não o que você quis escrever;
   - nunca suba uma nota para alcançar o 8,0. A nota baixa é o que mostra onde melhorar.
4. **Calcule.** Salve o JSON num arquivo fora do repositório e rode o script com ele:

   ```bash
   cat > /tmp/avaliacao-<slug>.json <<'EOF'
   { "utilidade": { "nota": 8, "motivo": "...", "melhorar": "..." }, ... }
   EOF
   npm run avaliar -- <slug> --julgamento /tmp/avaliacao-<slug>.json
   ```

   Sai o relatório em Markdown, a "Linha para o Resumo" e se as duas notas chegaram a 8,0.

## Abaixo de 8,0: melhorar e avaliar de novo

Vale para artigo novo (rotina automática e `produzir-artigo`). Não vale para ajuste nem para avaliação a pedido (veja abaixo).

1. Comece pela lista "Onde a nota mais subiria" do relatório, que já vem na ordem do ganho.
2. Cada mudança segue a `produzir-artigo`: tom, "Sem cara de IA", sem travessão fora de citação, no máximo uma menção à ColaboRHa (no último parágrafo antes das Perguntas frequentes), pelo menos 1.500 palavras, de 4 a 6 perguntas frequentes e de 2 a 5 links internos.
3. **Nunca invente para subir a nota.** Dado, fonte, data e citação literal só entram se você abriu a página de origem e conferiu. Se o relatório pede uma citação ou mais uma fonte e você não tem como confirmar, deixe sem. A regra de fatos da `produzir-artigo` vale mais que a nota.
4. Rode `npm run build` e avalie de novo do passo 2, julgando os 6 critérios outra vez a partir do texto novo, sem copiar as notas da rodada anterior.
5. No máximo **duas rodadas** de melhoria. Se alguma nota continuar abaixo de 8,0, siga com o artigo mesmo assim e conte em "Pontos de atenção", em português simples, qual nota ficou baixa e por quê (por exemplo, "A nota de GEO ficou em 7,6 porque o tema tem uma fonte só.").

## Onde a nota aparece

- **Pull request (rotina automática):**
  - No `## Resumo`, cole a "Linha para o Resumo" do script como último parágrafo, sem mudar nada. Ela vai no e-mail para quem aprova.
  - Acrescente a seção `## Nota de SEO e GEO`, com o relatório inteiro do script, depois de `## Para revisar` e antes da última linha do corpo.
- **Histórico da pauta:** uma linha `- **Nota de SEO e GEO:** SEO 8,6 e GEO 8,1, depois de 1 rodada de melhoria` no arquivo de `docs/pautas/historico/`.
- **Ajuste (`aplicar-ajuste`):** avalie depois do ajuste, sem a rodada de melhoria, porque o ajuste faz só o que foi pedido. Ponha uma linha no "O que mudou", por exemplo `- A nota ficou em 8,6 de SEO e 8,1 de GEO, de 0 a 10.`. Se a nota caiu abaixo de 8,0 por causa do pedido, diga isso numa segunda linha simples.
- **Uso interativo (`produzir-artigo`):** mostre as duas notas e os três primeiros itens de "Onde a nota mais subiria" na entrega.

## Avaliação a pedido

Quando pedirem a nota de um artigo, publicado ou não, rode os passos de 1 a 4 e mostre o relatório. Não mexa no artigo sem pedido. Em artigo anterior a 22/12/2026, os critérios do padrão novo (palavra-chave, perguntas frequentes) costumam vir zerados porque ele foi escrito antes dessa regra. Diga isso e aponte o que daria mais nota numa revisão.

## Quando o script e você discordam

O script mede regras simples e pode errar no detalhe (uma "fonte" que é só a palavra "lei", uma frase que ele cortou no lugar errado). Se uma nota medida estiver claramente errada, não mexa no texto para agradar o script: registre o caso em "Pontos de atenção" ou no resumo final, para o Flávio pedir o ajuste do script.
