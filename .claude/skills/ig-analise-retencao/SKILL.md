---
name: ig-analise-retencao
description: Analisa a RETENÇÃO de transcrições de Reels — o que segura a pessoa do começo ao fim. Mapeia pattern interrupts, lacunas de curiosidade, cliffhangers, re-ganchos no meio, mudanças de ritmo, gatilhos de engajamento e o loop/CTA de fechamento. Use quando pedirem para analisar "retenção", "o que prende até o fim", "o que segura o vídeo", "por que não dá scroll", "o fechamento", "o CTA", "os gatilhos de comentário/compartilhamento". Aceita texto colado direto OU uma pasta com vários arquivos de transcrição.
---

# ig-analise-retencao — Análise do que segura até o fim

Analisa o **meio e o fim**: tudo que impede a pessoa de dar scroll depois do
gancho, e como o vídeo fecha. Objetivo é mapear as **técnicas de retenção** que o
criador repete.

## Passo 0 — Leia a lente primeiro (obrigatório)

Antes de julgar, leia `.claude/skills/ig-contexto/SKILL.md`. Use as seções
"Retenção", "Gatilhos de engajamento" e "Loop e CTA de fechamento" como régua —
a régua é a do Reels, não a de um texto formal.

## Passo 1 — Reúna o material

- **Texto direto:** uma transcrição ou várias coladas juntas — use o que veio.
- **Pasta de transcrições:** leia **todos** os `.txt` da pasta, trate **cada
  arquivo como um vídeo**, e analise o **conjunto** procurando padrões
  recorrentes. Ignore arquivos vazios/ruído (ex.: só "MÚSICA").

Com pasta, o foco é o **estilo geral** do criador, não um vídeo isolado.

## Passo 2 — Rastreie a curva de atenção de cada vídeo

Leia cada transcrição inteira (já assumindo que o gancho fisgou) e identifique
os mecanismos de retenção, marcando **onde** aparecem (início / meio / fim):

- **Pattern interrupts** — mudança de assunto, tom, exemplo ou ritmo que
  "reseta" a atenção.
- **Curiosity gaps encadeados** — abre uma pergunta e já planta a próxima antes
  de responder.
- **Cliffhangers / adiamento** — "espera que o melhor vem agora", "o final é o
  que mais surpreende".
- **Re-gancho no meio** (~40–60%) — reaquece a promessa pra segurar quem ia sair.
- **Mudança de ritmo** — acelera, desacelera, pausa dramática (até onde dá pra
  inferir pela fala/pontuação).
- **Open loops** — pontas soltas que prometem fechar depois.
- **Gatilhos de engajamento** — comentário (pergunta direta, opinião divisiva,
  "comenta aí"), compartilhamento ("manda pra alguém"), salvamento ("salva pra
  não esquecer").
- **Loop / CTA de fechamento** — como termina: pede ação? deixa gancho pro
  próximo? costura o fim de volta no começo (re-watch)? ou só "morre"?

Cite o **trecho real** de cada mecanismo encontrado.

## Passo 3 — Mapeie os padrões do criador

- Quais técnicas de retenção ele **mais usa**? (com frequência aproximada)
- Existe uma **estrutura recorrente** de meio (ex.: sempre encadeia curiosity
  gaps; sempre tem um re-gancho na metade)?
- Como ele **fecha** os vídeos? Tem um padrão de CTA/loop? Os finais geram
  re-watch ou desistência?
- Onde estão os **buracos de retenção** — trechos que provavelmente perdem a
  pessoa (enrolação, gordura, queda de tensão)?

## Formato da saída

1. **Resumo da estratégia de retenção** (2–4 frases).
2. **Por vídeo:** mecanismos encontrados, com posição (início/meio/fim) e trecho.
3. **Padrões recorrentes:** técnicas repetidas, com frequência e exemplos reais.
4. **Pontos fortes e buracos de retenção**, com trechos.
5. **Análise dos fechamentos:** padrão de CTA/loop e força deles.
6. **Recomendações específicas** baseadas nos padrões dele, com exemplos das
   transcrições.

Seja **concreto**: sempre cite o trecho. Lembre que ritmo, cortes e texto na
tela não aparecem na transcrição — quando um efeito provável for visual/edição,
diga isso em vez de inventar.
