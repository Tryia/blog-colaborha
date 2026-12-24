# Réguas dos critérios julgados

Seis critérios dependem de leitura e não de contagem. Para cada um há uma régua com o que vale 10, 8, 5, 2 e 0. Notas intermediárias, de meio em meio ponto, servem para o que fica entre duas faixas. Na dúvida, fique com a faixa de baixo.

O leitor do blog é o RH e o financeiro de empresas médias e grandes, que contratam os benefícios, e o colaborador que usa os benefícios (veja "Público e categorias" na `produzir-artigo`; o campo `audience` diz para quem é o artigo). "Intenção de busca" é o que essa pessoa quer resolver quando digita a `palavraChave` no Google ou pergunta à IA.

O JSON tem estes nomes de critério: `utilidade`, `confianca`, `respostaDireta`, `trechosAutonomos`, `definicoes`, `informacaoPropria`. Cada um leva `nota`, `motivo` (uma frase com a evidência, citando o trecho quando a nota for 9 ou 10) e `melhorar` (o que faria a nota subir, em uma frase, ou vazio).

## utilidade: Utilidade e intenção de busca (SEO, peso 20)

Por que pesa mais: o sistema de ranqueamento do Google premia conteúdo feito para pessoas, que deixa o leitor satisfeito sem precisar buscar de novo. As perguntas de autoavaliação do Google ("o conteúdo traz informação, pesquisa ou análise original?", "descreve o tema por completo?", "vai além do óbvio?") são a base desta régua.

- **10.** Resolve por completo o que a pessoa buscou. Traz o fato, o que ele significa para o RH (ou para o colaborador) e o que fazer, com passos ou exemplos concretos da rotina (a folha, a renovação do contrato, o aviso aos colaboradores). Não sobra pergunta óbvia sem resposta e não há trecho de enchimento.
- **8.** Responde bem e tem aplicação prática, mas falta um ponto que o leitor esperaria (prazo, exceção, quem é afetado) ou há uma ou duas seções genéricas.
- **5.** Resume bem a fonte, mas a parte prática é genérica ("o RH deve ficar atento", "é importante acompanhar") ou falta um pedaço importante do tema.
- **2.** Não responde ao que o título promete ou é quase todo genérico.
- **0.** Fora do tema da palavra-chave, ou enganoso.

Para subir: acrescentar um exemplo da rotina do RH, um passo a passo, uma comparação (antes e depois, regra atual e proposta) ou a resposta à pergunta que o leitor faria logo depois.

## confianca: Confiança e fontes (SEO, peso 15)

Por que importa: confiabilidade é o centro do E-E-A-T do Google, e em tema de saúde e dinheiro (planos de saúde, folha de pagamento, direito do trabalho, norma da ANS) o padrão é mais alto. Bing e as IAs também preferem fonte primária clara.

- **10.** Cada fato sensível (norma, prazo, valor, percentual) vem da fonte primária (lei, CLT, Ministério do Trabalho, eSocial, ANS, pesquisa original), dita pelo nome no texto, com data e link. O texto separa fato de proposta, de estimativa e de opinião. Nada exagerado, nenhuma promessa.
- **8.** Fontes primárias e datas em quase tudo, com um ou dois dados atribuídos de forma vaga ("segundo especialistas", "dados do setor") ou sem a data.
- **5.** Mistura fonte primária com notícia de terceiros como se fossem iguais, ou vários dados sem atribuição clara, ou uma proposta tratada como regra.
- **2.** Dados importantes sem fonte, ou fonte fraca (blog, agregador, concorrente) no lugar da original.
- **0.** Erro factual, número que não bate com a fonte ou afirmação inventada.

Para subir: trocar a fonte secundária pela original, pôr data e nome da fonte junto do dado, deixar claro o que ainda é proposta.

## respostaDireta: Resposta direta no começo (GEO, peso 15)

Por que importa: buscadores de IA e o próprio Google costumam citar um trecho curto que responde à pergunta. O primeiro parágrafo é o candidato mais forte, e precisa fazer sentido sozinho, sem o resto da página.

No ColaboRHa, o `summary` aparece em "Em resumo", logo abaixo da data e antes do texto, e conta como começo do artigo junto com o primeiro parágrafo. A `produzir-artigo` aceita a resposta no primeiro ou no segundo parágrafo. Resposta completa no `summary` ou no primeiro parágrafo vale 10. Resposta só no segundo parágrafo vale no máximo 8.

- **10.** Em 2 ou 3 frases, o primeiro parágrafo responde à pergunta principal do título com o dado central, a fonte e a data, usando a palavra-chave de forma natural. Lido sozinho, numa resposta de IA, informa e está certo.
- **8.** Responde à pergunta, mas falta um dos elementos (dado, fonte ou data) ou a resposta se estende por mais de 3 frases.
- **5.** O primeiro parágrafo contextualiza ("O mercado de saúde passa por mudanças...") e a resposta só aparece no segundo ou no terceiro.
- **2.** A resposta fica no meio do artigo.
- **0.** O artigo não responde à pergunta do título.

Para subir: reescrever o primeiro parágrafo começando pela resposta, com o número e quem o divulgou, e deixar o contexto para o segundo.

## trechosAutonomos: Trechos que se sustentam sozinhos (GEO, peso 12)

Por que importa: as IAs leem a página em pedaços e citam o pedaço que responde, fora do contexto. O Google também classifica passagens de uma página. Um trecho que começa com "Isso" ou "Como vimos" perde o sentido quando é citado sozinho.

- **10.** Cada seção abre com uma frase que responde ao seu subtítulo. Sujeitos e números são ditos de novo em vez de "ele", "isso", "esse índice". Parágrafos com uma ideia cada. Qualquer seção copiada sozinha numa resposta de IA faz sentido.
- **8.** Quase todas as seções se sustentam, com alguns pronomes soltos ou uma seção que começa pelo contexto.
- **5.** Várias seções dependem do que veio antes ("como dissemos", "nesse cenário", "o índice" sem dizer qual).
- **2.** O texto é um bloco contínuo que só faz sentido lido do começo ao fim.
- **0.** Não há divisão em trechos aproveitáveis.

Para subir: reescrever a primeira frase de cada seção como resposta direta ao subtítulo e trocar pronomes soltos pelo nome da coisa.

## definicoes: Definições e termos precisos (GEO, peso 10)

Por que importa: o estudo GEO de Princeton mediu ganho de visibilidade com termos técnicos e linguagem precisa, e as IAs juntam informação por entidade (órgão, norma, indicador). Nome completo e definição curta ajudam a IA a reconhecer do que se trata.

- **10.** Todo termo técnico (coparticipação, carência, sinistralidade, eSocial, PAT, NR, convenção coletiva) é definido em uma frase na primeira vez. Órgãos e normas aparecem com o nome completo pelo menos uma vez ("Lei nº 7.418, de 1985", "Norma Regulamentadora nº 1"). Números sempre com unidade e período. O mesmo conceito tem sempre o mesmo nome.
- **8.** Termos principais definidos, com um ou dois termos técnicos sem definição ou uma norma citada só pela sigla.
- **5.** Vários termos técnicos sem definição, ou siglas sem o nome por extenso.
- **2.** Texto cheio de jargão que o RH não entenderia.
- **0.** Termos usados de forma errada.

Para subir: definir em uma frase cada termo técnico na primeira vez, escrever por extenso a norma e o órgão, completar unidade e período dos números.

## informacaoPropria: Informação própria e autoridade (GEO, peso 13)

Por que importa: buscadores e IAs preferem a página que acrescenta algo às outras sobre o mesmo assunto. O estudo GEO de Princeton também mediu ganho com tom de autoridade e com conteúdo fácil de entender. A régua cobra análise própria, nunca dado inventado: a `produzir-artigo` proíbe números, clientes e casos da ColaboRHa.

- **10.** Além do fato, o artigo traz interpretação que não está na fonte: o que muda para o RH e para o colaborador, um cálculo de exemplo, um roteiro de aviso aos colaboradores, uma lista de verificação, os erros comuns. Tom seguro e direto, sem exagero nem "pode ser que talvez".
- **8.** Tem análise própria em uma ou duas seções. O resto é relato da fonte.
- **5.** Quase só relata a fonte com outras palavras. A parte própria é genérica.
- **2.** Paráfrase da notícia, sem nada novo.
- **0.** Cópia ou quase cópia da fonte.

Para subir: acrescentar um exemplo numérico com os dados da fonte, um roteiro prático ou a comparação entre cenários, sempre a partir de informação confirmada.
