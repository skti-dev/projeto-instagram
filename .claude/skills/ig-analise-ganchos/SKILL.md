---
name: ig-analise-ganchos
description: Analisa os GANCHOS (primeiros segundos / aberturas) de transcrições de Reels de um criador. Classifica o TIPO de cada gancho, explica por que aquilo trava o scroll e mapeia os padrões de abertura que ele repete. Use quando pedirem para analisar "ganchos", "aberturas", "como ele começa os vídeos", "as primeiras frases", "o início dos Reels", "o que prende nos primeiros segundos". Aceita texto colado direto OU uma pasta com vários arquivos de transcrição.
---

# ig-analise-ganchos — Análise das aberturas

Analisa **só os primeiros segundos** de cada vídeo: o gancho. Objetivo é
entender como esse criador **trava o scroll** e que **padrões de abertura** ele
repete.

## Passo 0 — Leia a lente primeiro (obrigatório)

Antes de qualquer julgamento, leia `.claude/skills/ig-contexto/SKILL.md`. Toda
classificação de gancho usa a régua do Reels descrita lá (seção "Gancho"),
**não** a régua de um texto formal.

## Passo 1 — Reúna o material

A entrada pode vir de dois jeitos:

- **Texto direto no prompt:** o usuário colou uma transcrição ou várias coladas
  juntas. Use o que ele mandou.
- **Pasta de transcrições:** o usuário apontou um caminho de pasta. Nesse caso:
  leia **todos** os arquivos de transcrição da pasta (`.txt`), trate **cada
  arquivo como um vídeo** e use o **conjunto** para achar padrões. Ignore
  arquivos vazios ou que sejam claramente só ruído (ex.: só "MÚSICA").

Quando for pasta, o foco é o **estilo geral do criador** — padrões que se
repetem entre vídeos —, não a crítica de um vídeo isolado.

## Passo 2 — Recorte o gancho de cada vídeo

Para cada transcrição, isole a **abertura**: a(s) primeira(s) frase(s), o
equivalente aos ~3 primeiros segundos de fala. É só isso que esta Skill analisa.

## Passo 3 — Classifique cada gancho

Para cada abertura, identifique o **TIPO** (pode combinar mais de um). Use os
tipos da lente como vocabulário base:

- Afirmação polêmica / contra-intuitiva
- Promessa direta (de valor/tempo)
- Curiosity gap (lacuna de curiosidade)
- Pergunta que cutuca a dor
- Negativa / proibição ("ninguém te conta…")
- In media res (já no meio da ação/história)
- Callout de público ("se você é…")
- Número / lista ("3 coisas que…")
- Outro — nomeie o padrão que você observar

Para cada um, escreva **por que trava o scroll** (qual tensão/promessa/curiosidade
ele cria) e cite o **trecho real**.

## Passo 4 — Mapeie os padrões do criador

Olhando o conjunto, responda:

- Quais **tipos de gancho ele mais repete?** (com contagem aproximada)
- Existe uma **fórmula de abertura** recorrente? (ex.: sempre abre com pergunta
  + promessa)
- Ele comete os **erros que matam gancho** (saudação, auto-apresentação,
  "hoje eu vim falar sobre…", contexto antes da fisgada)? Onde?
- Quais aberturas são as **mais fortes** e quais são as **mais fracas**, e por quê?

## Formato da saída

1. **Resumo do estilo de gancho** (2–4 frases): como esse criador costuma abrir.
2. **Tabela / lista por vídeo:** trecho de abertura → tipo → por que funciona (ou
   não).
3. **Padrões recorrentes:** os tipos repetidos, com frequência e exemplos reais.
4. **Pontos fortes e fracos** das aberturas, com trechos.
5. **Recomendações específicas** (não genéricas) — baseadas nos próprios padrões
   dele, com exemplos tirados das transcrições.

Seja **concreto**: sempre cite o trecho. Se um efeito provável vem do
visual/edição e não da fala, diga — a transcrição é só o texto falado.
