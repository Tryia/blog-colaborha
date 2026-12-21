# Ajuste pela página, padrão de palavra-chave e marca da ColaboRHa nas imagens

Data: 2026-12-21. Pedido do Flávio: levar ao Blog ColaboRHa as mesmas mudanças feitas no Blog Tryia nesse dia (repositório `Tryia/blog-tryia`, `docs/superpowers/specs/2026-12-21-ajuste-padrao-geo-marca-design.md`). Este documento registra só o que muda em relação àquele desenho.

## O que vem igual da Tryia

- **Pedir ajuste pela página de aprovação.** Botão "Pedir ajuste" (de 10 a 2.000 caracteres). A função do Cloudflare grava `docs/ajustes/<slug>.md` no ramo do artigo com o commit `Pedido de ajuste: <slug>`. Com o pedido pendente a página não deixa publicar nem pedir de novo. `docs/ajustes/` entra nas pastas permitidas de um PR de artigo.
- **Tarefa de ajuste na nuvem** ("Blog ColaboRHa: ajuste pedido"), disparada pelo push em `artigo/*` que mexe em `docs/ajustes/*`, mais rodadas de segurança às 12h e 17h dos dias úteis. Segue a skill `aplicar-ajuste`, faz o commit `Ajuste: <resumo>` com "O que mudou", nunca mescla e nunca usa `--force`.
- **E-mail "Versão revisada para aprovar"**: o aviso do GitHub passa a tratar `synchronize` quando o último commit começa com `Ajuste:`.
- **Palavra-chave** (`palavraChave`) no `title` ou `seoTitle`, na `description`, no primeiro parágrafo e num `##`, conferida sem acento e sem maiúscula.
- **Marca nas imagens**: `npm run marcar` grava o logo no próprio arquivo (EXIF `colaborha-marca`), branco em canto escuro, e recusa marcar duas vezes. A conferência exige a marca na capa e nas imagens locais do corpo.
- **Licenças**: como a capa passa a ser imagem modificada, CC BY-SA sai das capas novas e CC BY leva "adaptada" no crédito.
- **Data do padrão** `DATA_PADRAO = '2026-12-22'`: as checagens novas valem só para artigo com `pubDate` a partir dela.

## O que fica diferente no ColaboRHa

- **Tamanho e perguntas frequentes.** O ColaboRHa já tinha mínimo de 1.500 palavras, perguntas frequentes obrigatórias, FAQPage e de 2 a 5 links internos, e a skill pede de 4 a 6 perguntas e aceita artigo-guia de 2.500 a 3.500 palavras. O padrão novo confere de 4 a 6 perguntas (com "?" e resposta) e não põe teto de palavras. O Blog Tryia usa 3 a 5 perguntas e teto de 2.500.
- **Onde vai o logo.** O blog corta a capa de três jeitos, sempre centralizado: 1200 x 630 no topo do artigo e no compartilhamento, 16:9 nos cards e cerca de 3:2 no destaque da página inicial. O logo vai no canto inferior direito da área que aparece em todos eles, com 16% da largura dessa área (o logo da ColaboRHa é mais comprido que o da Tryia) e margem de 4%. Por isso a imagem de compartilhamento continua com corte centralizado (na Tryia ela passou a ser cortada por baixo).
- **Limite conhecido do logo.** No destaque da página inicial, em telas de computador de 900 a cerca de 1.250 px de largura, a altura da foto acompanha o texto e o card fica quase quadrado: ali o logo pode sair cortado. Em celular e em telas a partir de 1.280 px ele aparece inteiro. Corrigir pede mudar o desenho do card (proporção fixa), o que fica para outra decisão.
- **Formatos.** `npm run marcar` aceita só JPEG, PNG e WebP, que guardam a marca no EXIF. GIF, TIFF e AVIF são recusados com mensagem clara.
- **Logo.** `src/assets/marca-colaborha.png`, 800 px, tirado do logo de 1.920 px do site da ColaboRHa. A versão branca usa o canal alfa, e o "h" vazado continua legível.
- **Textos para quem aprova.** Quem aprova no ColaboRHa fala direto com o Claude, então os textos dizem "peça ao Claude" (na Tryia, "fale com o Flávio").
- **FAQ compartilhado.** A leitura das perguntas frequentes passa de `src/lib/faq.ts` para `src/lib/faq.mjs`, usada pela página e pela conferência. O FAQPage dos artigos publicados não muda.

## Ordem para pôr no ar

Com o pedido pendente a página não deixa publicar, e só a tarefa de ajuste apaga o pedido. Por isso a tarefa "Blog ColaboRHa: ajuste pedido" e o gatilho do GitHub são criados **antes** do push na `main`.

## Anti-objetivos (iguais aos da Tryia)

- Ajuste publicar sozinho. Só o botão Publicar publica.
- A tarefa de ajuste mexer fora do artigo, das imagens dele, do histórico da pauta e do pedido.
- Segredo novo no ambiente da nuvem do Claude ou variável nova no Cloudflare.
- Build quebrar por causa de artigo já publicado.
- Marca em imagens de artigos já publicados.
