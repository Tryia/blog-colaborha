---
name: ColaboRHa
description: Design system consolidado a partir de colaborha.com.br (captura de 2026-11-28). Fonte única de verdade para o Blog ColaboRHa.
colors:
  navy: '#17304f'        # cor da marca: texto principal, títulos, superfícies escuras
  navy-deep: '#11243b'   # hover/fundo escuro mais profundo
  navy-soft: 'rgba(23, 48, 79, .70)'  # texto secundário
  navy-line: 'rgba(23, 48, 79, .10)'  # bordas e divisores
  lime: '#8acb1a'        # ação principal (CTA), destaques
  lime-dark: '#75ac16'   # hover do CTA
  surface: '#f1f5f9'     # fundos de cards e blocos suaves
  white: '#ffffff'
  danger: '#ef4444'
typography:
  fontFamily: '"Instrument Sans", Arial, sans-serif'
  weights: [400, 500]    # o site usa só regular e medium — títulos em 400
  hero:        { size: 'clamp(2.75rem, 1.6rem + 2.6vw, 3.75rem)', lineHeight: 1.02, letterSpacing: '-.02em' }
  headline-lg: { size: 'clamp(2.25rem, 1.79rem + 1.9vw, 3rem)',  lineHeight: 1.06, letterSpacing: '-.015em' }
  headline-md: { size: 'clamp(2rem, 1.69rem + 1.26vw, 2.5rem)',  lineHeight: 1.08, letterSpacing: '-.01em' }
  headline-sm: { size: 'clamp(1.5rem, 1.35rem + .63vw, 1.75rem)', lineHeight: 1.15, letterSpacing: '-.005em' }
  body-lg:     { size: '1.125rem', lineHeight: 1.65 }
  body:        { size: '1rem',     lineHeight: 1.5 }
  caption:     { size: '.8125rem', lineHeight: 1.38 }
  eyebrow:     { size: '.6875rem', lineHeight: 1.45, letterSpacing: '.06em', transform: uppercase, weight: 500 }
rounded:
  control: '6px'   # links de menu, inputs, chips
  cta: '8px'       # botões
  card: '12px'     # cards e blocos
  full: '9999px'   # badges
layout:
  container: 'max-width 1312px + 3rem, padding-inline 1rem (1.5rem ≥ 640px)'
  section-y: '5rem (8rem ≥ 1024px)'
  header-height: '4rem, sticky, branco 90% + blur'
motion:
  fast: '150ms'
  normal: '300ms'
  ease-out: 'cubic-bezier(0.16, 1, 0.3, 1)'
---

# ColaboRHa — DESIGN.md

## Overview
Marca de BPO de benefícios corporativos com mais de 20 anos de mercado. A personalidade é **profissional, calma e confiável**: "Tecnologia que agiliza. Pessoas que resolvem." O público é o RH e o financeiro de empresas médias e grandes — e, no blog, também o colaborador que usa os benefícios. A sensação deve ser de **ordem depois do caos**: muito branco, tipografia grande e leve, uma única cor de ação.

## Colors
- **Navy `#17304f`** é a cor da marca e do texto. Nunca use preto puro.
- **Lime `#8acb1a`** é exclusiva para a **ação principal** (botão "Diagnóstico gratuito") e pequenos destaques. Texto sobre lime é sempre navy.
- **Surface `#f1f5f9`** para cards e blocos suaves; **navy** como superfície escura para blocos de destaque (texto branco).
- Hierarquia de texto por opacidade do navy: 100% (títulos), 70% (texto de apoio), 10% (linhas).

## Typography
Uma família só: **Instrument Sans**, pesos 400 e 500. Títulos são grandes e em **peso regular (400)** com tracking levemente negativo — a elegância vem do tamanho, não do negrito.
Padrão de título em dois tons: a primeira frase em navy 100%, a continuação em **opacidade 60%** ("BPO de Benefícios Corporativos. <span 60%>Gestão completa para o seu RH.</span>").
Eyebrow: 11px, uppercase, tracking .06em, medium, 70% de opacidade.

## Layout
Container largo (até ~1312px), seções com respiro generoso (80–128px). Header sticky de 64px com fundo branco translúcido e borda navy/10 ao rolar. Grids de 12 colunas no desktop; tudo em uma coluna no mobile.

## Elevation
Quase sem sombras. Separação por **borda navy/10** e por fundo surface. Sombra só em elementos flutuantes.

## Shapes
Raios pequenos e consistentes: 6px (controles), 8px (botões), 12px (cards). Badges em pílula.

## Components
- **Botão primário:** fundo lime, texto navy, 500, raio 8px, altura 44–52px, hover lime-dark.
- **Botão secundário:** fundo navy, texto branco, raio 6px, hover navy-deep.
- **Link de navegação:** 14px, navy 70% → 100% no hover, fundo surface no hover, raio 6px.
- **Card claro:** fundo surface (ou branco com borda navy/10), raio 12px, padding 20–36px.
- **Card escuro:** fundo navy, texto branco, raio 12px, padding 40px.
- **Badge/chip:** 12px, navy, pílula, borda navy/10.

## Do's and Don'ts
- ✅ Use lime só para a ação mais importante da tela.
- ✅ Títulos grandes em peso 400 com a segunda parte a 60%.
- ✅ Muito espaço em branco; bordas finas em vez de sombras.
- ❌ Não use negrito pesado (700/800) em títulos.
- ❌ Não use preto puro nem cinzas neutros — derive do navy.
- ❌ Não coloque texto branco sobre lime.
