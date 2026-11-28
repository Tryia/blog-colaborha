---
name: Blog ColaboRHa
description: Benefícios corporativos explicados sem complicação, no mesmo mundo visual de colaborha.com.br.
colors:
  tinta: "#17304f"
  escuro: "#11243b"
  tinta-suave: "rgba(23, 48, 79, 0.7)"
  linha: "rgba(23, 48, 79, 0.1)"
  acento: "#8acb1a"
  acento-hover: "#75ac16"
  superficie: "#f1f5f9"
  branco: "#ffffff"
  linha-forte: "rgba(23, 48, 79, 0.25)"
  sobre-escuro: "rgba(255, 255, 255, 0.75)"
  rascunho-fundo: "#fef3c7"
  rascunho-linha: "#fcd34d"
  rascunho-texto: "#78350f"
typography:
  display:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "clamp(2.75rem, 1.6rem + 2.6vw, 3.75rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  headline-lg:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "clamp(2.25rem, 1.79rem + 1.9vw, 3rem)"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.015em"
  headline-md:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "clamp(2rem, 1.69rem + 1.26vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  headline-sm:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "clamp(1.5rem, 1.35rem + 0.63vw, 1.75rem)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.005em"
  title:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 400
    lineHeight: 1.2
  body-lg:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.7
  subhead:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.3
  body:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  ui-lg:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
  ui:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.38
  small:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
  label:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0.06em"
rounded:
  control: "6px"
  cta: "8px"
  card: "12px"
  full: "9999px"
spacing:
  gutter-mobile: "16px"
  gutter: "24px"
  container: "1312px"
  section-y-mobile: "80px"
  section-y: "128px"
components:
  button-primary:
    backgroundColor: "{colors.acento}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.cta}"
    padding: "0 24px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.acento-hover}"
  button-primary-sm:
    backgroundColor: "{colors.acento}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-dark:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.branco}"
    rounded: "{rounded.cta}"
    padding: "0 24px"
    height: "52px"
  button-dark-hover:
    backgroundColor: "{colors.escuro}"
  button-ghost:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.cta}"
    padding: "0 24px"
    height: "52px"
  button-ghost-hover:
    backgroundColor: "{colors.superficie}"
  chip:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  chip-filter-active:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.branco}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
  card-post:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.card}"
    padding: "24px"
  card-cta-dark:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.branco}"
    rounded: "{rounded.card}"
    padding: "clamp(32px, 4vw, 56px)"
  share-button:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.full}"
    size: "44px"
  share-button-hover:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.branco}"
  nav-link:
    textColor: "{colors.tinta-suave}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  nav-link-hover:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
---

# Design System: Blog ColaboRHa

## Overview

**Creative North Star: "A Mesa Organizada"**

O blog é a mesa de quem já arrumou a bagunça: muito branco, cada coisa no seu lugar, uma única cor que diz "pode seguir". O leitor de RH chega de portais, planilhas e faturas confusas; aqui ele encontra calma. A confiança vem do espaço e de uma tipografia grande e leve, não de ornamento.

O clima é **sereno e confiável**. O sistema herda o mundo visual de colaborha.com.br (mesma fonte, mesma paleta, mesmos raios e o título em dois tons) e o ajusta para leitura: colunas de texto estreitas, corpo em 18px justificado com hifenização, imagens de capa largas com crédito. Tudo é plano; a profundidade vem de bordas finas e da troca entre branco, superfície clara e o bloco escuro.

Os componentes são **discretos e precisos**: bordas de 1px, cantos suaves, estados de hover silenciosos. Só o botão de diagnóstico, na cor de acento, levanta a voz.

**Key Characteristics:**
- Uma família tipográfica (Instrument Sans), hierarquia por tamanho, títulos em peso 400.
- Título em dois tons: afirmação em tinta, complemento a 60%.
- Paleta de marca: tinta + acento sobre branco e superfície.
- Plano, sem sombras; separação por linha 1px e por fundo.
- Leitura em coluna de ~42rem, hifenizada em português; justificada só a partir de 640px.

## Colors

Paleta institucional da ColaboRHa, com um único acento e neutros derivados da tinta.

### Primary
- **Tinta** (#17304f): cor da marca e de todo o texto. Títulos, corpo, botão escuro, bloco de CTA do rodapé, chip de filtro ativo, hover dos botões de compartilhar.
- **Escuro** (#11243b): hover de superfícies em tinta.

### Secondary
- **Acento** (#8acb1a): exclusivo da ação principal ("Diagnóstico gratuito", no header e no bloco do rodapé), do contorno de foco sobre fundo escuro e de pequenos destaques de leitura (sublinhado de link e marcador de lista no artigo). Texto sobre acento é sempre tinta.
- **Acento hover** (#75ac16): hover do botão de acento e marcador de lista.

### Neutral
- **Tinta suave** (tinta a 70%): texto de apoio, datas, legendas, links de navegação, descrições de card.
- **Linha** (tinta a 10%): bordas de card, chips, botões de contorno, divisores e borda do header ao rolar.
- **Linha forte** (tinta a 25%): borda do card no hover.
- **Sobre escuro** (branco a 75%): texto de apoio dentro de blocos em tinta.
- **Superfície** (#f1f5f9): fundo de citações, selo de fonte, hover de botões e links, fundo de imagem enquanto carrega.
- **Branco** (#ffffff): fundo da página e dos cards.
- **Rascunho** (fundo #fef3c7, linha #fcd34d, texto #78350f): só na etiqueta e no aviso de rascunho, visíveis apenas em `npm run dev`.

Seleção de texto em acento a 35% com texto tinta; `caret-color` e `accent-color` em tinta.

### Named Rules
**The One Voice Rule.** O acento aparece em uma única ação por tela. Se dois botões verdes disputam a mesma dobra, um deles vira contorno. Na prática: quando o bloco de CTA do rodapé entra na tela, o botão do header passa a contorno.

**The No Black Rule.** Nenhum preto puro nem cinza neutro: todo tom escuro ou de apoio deriva da tinta (#17304f) por opacidade.

## Typography

**Display Font:** Instrument Sans (com Arial, sans-serif)
**Body Font:** Instrument Sans (com Arial, sans-serif)

**Character:** uma voz só, contida. Os títulos são grandes e em peso regular, com tracking levemente negativo; a autoridade vem da escala e do respiro. Pesos carregados: 400 e 500 (auto-hospedados via @fontsource).

### Hierarchy
- **Display** (400, clamp 44→60px, 1.02, -0.02em): H1 da home e de abertura.
- **Headline LG** (400, clamp 36→48px, 1.06, -0.015em): H1 de artigo, da lista de artigos e do 404.
- **Headline MD** (400, clamp 32→40px, 1.08): título do card em destaque e do bloco de CTA do rodapé.
- **Headline SM** (400, clamp 24→28px, 1.15): H2 de seção e H2 dentro do artigo.
- **Title** (400, 22px, 1.2): título dos cards de artigo.
- **Subhead** (500, 20px, 1.3): H3 dentro do artigo.
- **Body LG** (400, 18px, 1.7): corpo do artigo e textos de abertura; coluna de no máximo ~42rem. No artigo, hifenizado (`hyphens: auto`, lang pt-BR) e **justificado só a partir de 640px**; no celular, alinhado à esquerda.
- **Body** (400, 16px, 1.5): interface geral.
- **UI LG** (400, 15px, 1.55): descrição dos cards, links do rodapé, rótulo "Blog".
- **UI** (500, 14px): botões pequenos, links do menu, filtros, rótulo de compartilhar, "Ler artigo".
- **Caption** (400, 13px, 1.38): datas, crédito de foto, fonte, migalhas.
- **Small** (400, 12px, 1.33): chip de categoria.
- **Label** (500, 11px, 0.06em, maiúsculas): só rótulo de grupo (colunas do rodapé). Nunca acima de um título.

### Named Rules
**The Two-Tone Rule.** Títulos de abertura e de bloco se dividem em afirmação (tinta 100%) e complemento (tinta a 60%), como em "Nós assumimos o operacional. *Você assume a estratégia.*" O complemento a 60% só em texto grande.

**The No Eyebrow Rule.** Nenhum rótulo em maiúsculas acima de um título, como no colaborha.com.br. O título carrega o próprio peso; se a informação importa, ela entra no título ou no texto de apoio.

**The Pretty Break Rule.** Todo parágrafo usa `text-wrap: pretty` e todo título `text-wrap: balance`: nenhuma palavra sozinha na última linha.

**The Regular Weight Rule.** Títulos sempre em 400. Peso 500 só em botões, rótulos, `strong` do artigo e cabeçalhos de tabela. Nunca 700/800.

## Layout

Container de até 1312px + gutters (16px no celular, 24px a partir de 640px). Seções com 80px de respiro vertical no celular e 128px a partir de 1024px. A home e a lista são alinhadas à esquerda; o artigo centraliza uma coluna de leitura de ~42rem, com a capa mais larga (até 72rem) acima dela.

A grade de cards é `auto-fill` com mínimo de 340px, gap de 24px. O card em destaque da home vira duas colunas (imagem 1.3 : texto 1) a partir de 900px. O header tem 64px, fica fixo no topo e esconde o rótulo "Blog" e o link institucional abaixo de 640px. O rodapé tem três colunas (2:1:1) e cai para duas abaixo de 768px.

## Elevation & Depth

O sistema é **plano**. Não há sombras em nenhum componente. A profundidade vem de três camadas: branco (página e cards), superfície #f1f5f9 (citações, selos, hovers) e tinta (bloco de CTA do rodapé). Bordas de 1px na cor linha separam o que precisa de contorno. O header ganha apenas uma borda inferior ao rolar e um fundo branco a 90% com desfoque.

### Named Rules
**The Flat Desk Rule.** Nada flutua. Se um elemento precisa se destacar, ele troca de fundo ou ganha uma linha de 1px, nunca uma sombra.

## Shapes

Cantos suaves e consistentes em três degraus: 6px para controles (links de menu, botões pequenos, selo de fonte, avisos), 8px para botões, 12px para cards, capas e blocos. Chips, filtros e botões de compartilhar são pílulas ou círculos completos. Imagens de capa são sempre 16:9 nos cards e 1200:630 no artigo, com `object-fit: cover` e foco ajustável por artigo.

## Components

### Buttons
Discretos até o momento da ação.
- **Shape:** cantos suaves (8px); versão pequena do header com 6px.
- **Primary (acento):** fundo acento, texto tinta, peso 500, altura 52px e 24px de padding lateral (36px e 14px na versão pequena). Usado só para o diagnóstico.
- **Dark:** fundo tinta, texto branco; hover escuro. Ação secundária forte (ex.: "Ver artigos" no 404).
- **Ghost:** fundo branco com borda linha; hover superfície. "Ver todos", "Ir para o início".
- **Hover / Focus:** troca de fundo em 150ms. Foco por teclado global (não por componente): contorno 2px tinta, offset 3px; dentro de blocos escuros (`.on-dark`) o contorno vira acento.

### Chips
- **Style:** pílula branca com borda linha, texto tinta 12–13px.
- **State:** nos filtros da lista de artigos, o ativo vira tinta com texto branco; inativos em tinta suave com hover superfície. Etiqueta "Rascunho" em âmbar, só no ambiente local.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** branco, com a imagem 16:9 em cima e o texto abaixo (24px de padding).
- **Shadow Strategy:** nenhuma (ver Elevation & Depth).
- **Border:** 1px linha; no hover escurece para tinta a 25%, a imagem amplia 3% em 600ms e a seta de "Ler artigo" anda 3px.
- **Internal Padding:** 24px; 40px no card em destaque.
- **Link:** o título é o link e se estende sobre o card inteiro (stretched link); a foto tem `alt` vazio e "Ler artigo" é decorativo. Foco por teclado desenha o contorno no card.

### Navigation
- **Header:** logo oficial + divisor + "Blog"; links 14px em tinta suave que ficam tinta com fundo superfície no hover; página atual em tinta. CTA de acento pequeno à direita.
- **Migalhas do artigo:** caption em tinta suave, "Artigos / Categoria".
- **Rodapé:** rótulos de grupo em label maiúsculo; links 15px em tinta suave.

### Article Reading Column (signature)
A coluna do artigo é o coração do blog. Corpo 18px com entrelinha 1.7, justificado com hifenização; H2 em headline-sm com respiro de 2.5em acima; links sublinhados em acento (2px, offset 3px) que viram tinta no hover; marcadores de lista em acento-hover; citações em bloco superfície com 12px de raio, sem barra lateral; imagens internas com 12px. O selo "Baseado em" (superfície, 6px) abre o texto e a "Fonte original" fecha, acima da barra de compartilhamento.

### Article Opening
Ordem fixa no topo do artigo, toda no eixo da coluna de texto (42rem, centralizada): migalhas, H1, linha de apoio, metadados, **Em resumo** e a fila de ferramentas. O **Em resumo** é um bloco em superfície, raio 12px, com rótulo em UI (14px/500) e 2 ou 3 itens em 16px com marcador acento hover: a resposta antes da capa, inclusive no celular. A fila de ferramentas tem duas pílulas de 44px com borda linha: "Compartilhar" (menu nativo ou copiar link) e, quando o artigo tem 3 ou mais H2, "Neste artigo · N seções", um sumário recolhível com links para as seções.

### Empty State
Quando um filtro não tem artigos: título em headline-sm, uma linha de apoio em tinta suave e duas ações (botão escuro "Ver todos os artigos" e botão contorno "Diagnóstico gratuito"), alinhados à esquerda. Filtros e atalhos de categoria só listam assuntos com artigo, com a contagem; com menos de dois assuntos, não aparecem.

### "O que muda na prática" (signature)
O componente que só este blog tem: RH e colaborador lado a lado, a promessa de falar com os dois públicos virando forma. Uma mesa com duas metades: borda 1px linha, raio 12px, divisor de 1px; a metade do RH em branco, a do colaborador em superfície. Cada metade abre com um rótulo em UI (14px/500) com ícone de traço em acento hover (pasta para o RH, pessoa para o colaborador) e texto em 16px, alinhado à esquerda. Duas colunas a partir de 640px; empilhado no celular. Vem sempre depois de um H2 "O que muda na prática" (ou equivalente) e aparece no máximo uma vez por artigo.

### Share Bar
No topo do artigo, um único botão pílula "Compartilhar" (menu nativo do celular ou copiar link). No fim, a barra completa: rótulo em tinta suave + círculos de 44px com borda linha e ícone 18px (LinkedIn, WhatsApp, Facebook, X, Instagram, Copiar link). Hover inverte para tinta com ícone branco. Aparece abaixo dos metadados e no fim do artigo; mensagem de status ("Link copiado.") anunciada para leitores de tela.

### Footer CTA Block
Bloco em tinta, raio 12px, padding fluido de 32 a 56px: título headline-md em dois tons (sem label acima), com texto ligado à categoria do artigo, texto de apoio em branco a 75% e o botão de acento alinhado à base à direita (quebra para baixo no celular).

## Do's and Don'ts

### Do:
- **Do** usar Instrument Sans 400 em todos os títulos, com a segunda frase a 60% (The Two-Tone Rule).
- **Do** reservar o acento (#8acb1a) para uma única ação por tela, sempre com texto tinta.
- **Do** separar superfícies com borda 1px em tinta a 10% ou com troca para superfície #f1f5f9.
- **Do** manter o corpo do artigo em 18px, coluna de ~42rem, hifenizado; justificado só a partir de 640px.
- **Do** dar crédito à foto embaixo de toda capa (autor e licença) e usar capas 16:9 nos cards.
- **Do** escolher capas que mostrem o benefício ou a rotina concreta do tema (refeição do dia a dia, transporte, consulta, documento ou fatura sem dados legíveis), nunca uma reunião genérica de terno.
- **Do** usar o bloco "O que muda na prática" quando o assunto afeta RH e colaborador.

### Don't:
- **Don't** usar sombras em cards, botões ou blocos (The Flat Desk Rule).
- **Don't** usar negrito 700/800 em títulos.
- **Don't** usar preto puro, cinzas neutros ou cores fora da paleta (The No Black Rule).
- **Don't** colocar texto branco sobre acento nem texto pequeno em acento sobre branco.
- **Don't** usar barra lateral grossa colorida em citações ou cards.
- **Don't** colocar eyebrow (label em maiúsculas) acima de títulos (The No Eyebrow Rule).
- **Don't** criar anéis de foco por componente; o foco é global (tinta, ou acento sobre escuro).
