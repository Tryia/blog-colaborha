# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primário:** profissionais de RH e de financeiro de empresas médias e grandes (de ~50 a mais de 500 colaboradores) que cuidam da operação de benefícios (saúde, odonto, PAT/VR/VA, VT, seguros) e chegam pelo Google ou por assistentes de IA buscando entender uma regra, um reajuste ou uma obrigação.
- **Secundário:** colaboradores que usam esses benefícios e querem entender o próprio plano, vale ou seguro.

## Product Purpose

Blog de conteúdo da ColaboRHa (consultoria de BPO de benefícios corporativos). Explica benefícios corporativos sem complicação para quem gere e para quem usa.

**Sucesso:** tráfego orgânico qualificado de RH/financeiro que vira pedido de **diagnóstico gratuito** no site institucional (`https://colaborha.com.br/#diagnostico`).

## Positioning

Conteúdo escrito do ponto de vista de quem faz a operação mensal de benefícios há mais de 20 anos: prático, com fonte oficial, focado no que o RH precisa revisar ou decidir. Não é portal de notícias genérico nem conteúdo de operadora de vale.

## Operating Context

- Mantido por **uma pessoa**, que revisa e publica com ajuda de IA (Claude Code).
- Artigos são arquivos Markdown em `src/content/blog/`, produzidos pelas skills locais `pesquisar-pautas` e `produzir-artigo` (`.claude/skills/`). Feitos à mão, entram como commit sem push; a pessoa revisa e publica.
- Todo artigo tem **no mínimo 1.500 palavras** e termina com "Perguntas frequentes". O `npm run build` roda antes o `npm run checar` e falha se um artigo publicado sair do padrão.
- Rascunhos (`draft: true`) aparecem só no `npm run dev`.
- Publicação: GitHub (`main`) → Cloudflare Pages, em `https://blog.colaborha.com.br`.
- Automação: tarefa agendada na nuvem (Claude Code) às terças e quintas, 7h (Brasília). Ela pesquisa a pauta (notícia forte ou o próximo item de `docs/pautas/perenes.md`), escreve o artigo e abre um pull request `artigo/<slug>`. Nada vai ao ar sem o merge da pessoa.

## Capabilities and Constraints

- Astro 7, site estático, sem CMS. Home, lista com filtro por categoria, página de artigo, página `/design` (fora do índice), 404, sitemap, robots.txt, llms.txt.
- Categorias fixas: Benefícios; Saúde e Bem-estar; Legislação e Compliance; Gestão de RH; Custos e Reajustes.
- Todo artigo exige capa com licença livre (Unsplash, Pexels, Pixabay, Wikimedia Commons ou outra fonte com licença Creative Commons) e crédito; nunca imagem gerada por IA nem foto da fonte sem licença.
- Português do Brasil.
- Não decidido: newsletter, busca, páginas de categoria.

## Brand Commitments

- Nome sempre **ColaboRHa** ("RH" maiúsculo).
- Voz do site institucional: profissional e acolhedora, direta, frases curtas, sem juridiquês ("Tecnologia que agiliza. Pessoas que resolvem."; "Nós assumimos o operacional. Você assume a estratégia."). No blog, com didática: termo técnico explicado na primeira ocorrência.
- Texto sem "cara de IA" (regras na skill `produzir-artigo`), incluindo nenhum travessão no meio de frase.
- Identidade visual herdada de `colaborha.com.br` (ver `DESIGN.md`). Logo e favicon oficiais em `src/assets/` e `public/`.
- Não usar concorrentes (operadoras de vale e plataformas de benefícios) como fonte.

## Evidence on Hand

- Pode ser citado como fato da ColaboRHa: **mais de 20 anos** de mercado.
- **Não** citar outros números do site institucional (ex.: "até 80% menos carga administrativa") sem fonte interna confirmada.
- Não há depoimentos, cases, clientes nomeáveis ou resultados autorizados para o blog. Não inventar.
- Serviços descritos em `colaborha.com.br`: BPO de benefícios; saúde e bem-estar (inclui NR-1); facilidades e seguros (PAT, VT, seguro de vida); tecnologia (portal próprio, atendimento via WhatsApp); diagnóstico gratuito.

## Product Principles

1. Toda afirmação sensível (lei, prazo, valor, multa) tem fonte, de preferência oficial, linkada no próprio dado.
2. Útil primeiro, venda depois: o convite ao diagnóstico vive no rodapé, não no meio do texto.
3. Falar com os dois públicos: o que muda para o RH e o que muda para o colaborador.
4. Poucos artigos com fonte boa valem mais que volume.
5. Leitura rápida e leve: site estático, imagens otimizadas, nota alta de performance e SEO.
