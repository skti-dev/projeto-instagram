---
name: ig-perfil-comunicacao
description: Sintetiza as análises de Reels de um criador (ganchos, vocabulário/tom, storytelling, retenção) num único PERFIL DE COMUNICAÇÃO prescritivo, salvo como arquivo Markdown reutilizável. O perfil é uma ferramenta — entregue depois junto de uma copy qualquer para a IA reescrever o texto na voz daquele influenciador. Use quando pedirem para "criar/gerar o perfil de comunicação", "consolidar a análise", "perfil de voz", "guia de estilo do influenciador", "juntar as análises num perfil", ou quando o objetivo for um artefato que permita escrever copy no estilo de alguém. Aceita as análises já prontas OU só as transcrições brutas (faz as análises antes de sintetizar).
---

# ig-perfil-comunicacao — Síntese do perfil de voz do criador

Esta é a **etapa de síntese**. As Skills de análise (`ig-analise-ganchos`,
`ig-analise-vocabulario`, `ig-analise-storytelling`, `ig-analise-retencao`)
olham o criador em **dimensões separadas**. Esta Skill **junta tudo** num único
**perfil de comunicação** — um arquivo Markdown que descreve a voz do criador de
forma **prescritiva** e **autossuficiente**.

O perfil **não é um relatório pra ler e esquecer**. É uma **ferramenta
reutilizável**: depois ele será colado numa conversa nova, junto de uma copy
qualquer, pra a IA **reescrever o texto na voz daquele influenciador**. Por isso
duas regras valem acima de tudo:

- **Prescritivo, não descritivo.** Cada item é uma **regra acionável** ("abra
  sempre com X", "nunca use Y"), não uma observação ("ele costuma usar X"). Quem
  for aplicar o perfil precisa saber **o que fazer**, não só **o que ele faz**.
- **Autossuficiente.** O arquivo tem que **funcionar sozinho**, colado numa
  conversa que **não tem** acesso às transcrições, nem às outras Skills, nem a
  este projeto. Tudo que for necessário pra escrever na voz do criador precisa
  estar **dentro do arquivo** — inclusive exemplos literais suficientes pra
  calibrar o tom.

## Passo 0 — Leia a lente primeiro (obrigatório)

Antes de sintetizar, leia `.claude/skills/ig-contexto/SKILL.md`. A síntese é
feita pela **régua do Reels** (gancho, retenção, tom casual/oral, gatilhos,
loop) — não pela régua de um texto formal. O que "soaria estranho num texto"
mas é assinatura do criador no Reels **entra no perfil como regra**, não como
defeito a corrigir.

## Passo 1 — Entenda o input (dois caminhos)

A entrada vem no próprio prompt e pode chegar de dois jeitos:

- **Caminho A — análises já prontas.** O usuário colou (ou apontou) as saídas
  das Skills de análise. Vá **direto para a síntese** (Passo 3).
- **Caminho B — só transcrições brutas.** O usuário mandou as transcrições (texto
  colado ou uma pasta de `.txt`) e **não** as análises. Então **produza as
  análises primeiro** (Passo 2) e só depois sintetize — assim a Skill funciona
  **sozinha, de ponta a ponta**.

Se vier uma mistura (algumas dimensões prontas, transcrições para o resto), use o
que está pronto e gere só as dimensões que faltam.

## Passo 2 — (Só no Caminho B) Gere as análises que faltam

Rode as quatro dimensões sobre as transcrições, cada uma com sua Skill:

- `ig-analise-ganchos` — aberturas / primeiros segundos.
- `ig-analise-vocabulario` — gírias, bordões, formas de tratamento, tom.
- `ig-analise-storytelling` — arco, exemplos concretos, loops e payoffs.
- `ig-analise-retencao` — pattern interrupts, curiosity gaps, gatilhos, fechamento.

> **Consistência define o perfil.** Com várias transcrições, o que importa é o
> que **se repete entre vídeos**. Um traço que aparece **uma vez é acidente**; o
> que **reaparece é assinatura**. Priorize o recorrente; trate o pontual como
> pontual (ou descarte). Marque, sempre que der, **quão consistente** é cada
> traço (aparece em quase todo vídeo? em metade? só num?).

## Passo 3 — Sintetize (juntar é mais que empilhar)

Não cole as quatro análises uma embaixo da outra. **Funda** num retrato único:

1. **Resolva sobreposições.** O mesmo traço costuma aparecer em mais de uma
   dimensão (um bordão é vocabulário, mas também é gancho; um cliffhanger é
   retenção, mas também é storytelling). **Cite cada traço uma vez só**, no lugar
   **mais forte** — e remova as repetições.
2. **Priorize a assinatura.** Destaque o que **diferencia** a voz desse criador
   de qualquer outro — o que tornaria um texto reconhecível como "dele". O genérico
   (vale pra qualquer criador de Reels) fica em segundo plano; a assinatura vem na
   frente.
3. **Ancore tudo em citações literais.** Toda regra nasce de **trechos reais** das
   transcrições/análises. Sem âncora literal, a regra é palpite — corte ou
   marque como hipótese.
4. **Defina o que evitar.** Tão importante quanto o que fazer: os **anti-padrões**
   — registro errado (formal demais, corporativo), palavras que **não** combinam
   com a voz, ritmo que **quebra** o estilo. Quem aplica o perfil precisa de
   guard-rails.

## Passo 4 — Escreva o arquivo (template fixo)

Salve um **arquivo Markdown**. O nome vem do prompt; se o usuário não der um,
use `perfil-comunicacao-<criador>.md` no **diretório atual** e **informe ao
usuário onde salvou**.

O arquivo segue **este template fixo**. Toda seção de análise traz **exemplos
literais como âncoras de calibração** — eles são o que faz a IA acertar o tom.
Escreva as regras na **segunda pessoa imperativa** ("abra com…", "evite…"),
porque o leitor final do arquivo é quem vai **executar**.

```markdown
# Perfil de comunicação — <Criador>

> Como usar: cole este arquivo numa conversa nova junto com uma copy. A IA deve
> reescrever a copy seguindo as regras abaixo, na voz de <Criador>. Este perfil é
> autossuficiente — não precisa das transcrições originais.

## 1. Resumo da voz
Descrição curta (3–6 frases) de como esse criador soa. Alguém que ler isso já
consegue "ouvir" a voz. Diga qual é a **assinatura** — o que torna a voz
reconhecível.

## 2. Princípios da voz
Regras curtas e acionáveis, cada uma com **o seu porquê**. Formato:
- **<Regra imperativa>.** Por quê: <o efeito no Reels / na voz>.
(5–10 princípios. São o coração prescritivo do perfil.)

## 3. Gancho / abertura
- Como abrir um texto na voz dele (os tipos de gancho que ele repete, em ordem
  de preferência).
- O que **nunca** fazer na abertura (saudação, contexto antes da fisgada, etc.).
- **Exemplos literais de abertura** (âncoras): "<trecho>", "<trecho>"…

## 4. Vocabulário e tom
- Formas de tratamento (como ele chama o público) — use sempre estas.
- **Bordões / assinaturas verbais** — lista com exemplos literais; quando e como
  usar (não force; respeite a frequência natural).
- Gírias, palavrões, referências culturais — o quê, e com que intensidade.
- Complexidade de frase e ritmo da escrita (curta/quebrada? longa?).
- **Evitar:** palavras, registro e construções que **não** são da voz dele
  (lista explícita de anti-padrões de vocabulário).
- **Exemplos literais** (âncoras): trechos que capturam o tom.

## 5. Estrutura narrativa
- O(s) arco(s) que ele usa pra organizar uma ideia (problema→solução, lista,
  jornada pessoal, mito vs. verdade…).
- Uso de concreto vs. abstrato — regra de como aterrissar em exemplos.
- Loops abertos e payoffs — como abrir e fechar promessas.
- **Exemplos literais** (âncoras).

## 6. Retenção e ritmo
- Mecanismos que ele usa pra segurar até o fim (pattern interrupts, curiosity
  gaps encadeados, cliffhangers, re-gancho no meio).
- Padrão de fechamento: CTA, gancho pro próximo, loop de re-watch.
- Gatilhos de engajamento típicos (comentário, compartilhamento, salvamento).
- **Evitar:** quebras de ritmo que destoam da voz.
- **Exemplos literais** (âncoras).

## 7. Banco de exemplos literais
Coletânea de trechos reais, variados, que servem de **calibração geral** de tom.
Quanto mais representativos, melhor a IA reproduz a voz. (Inclua aberturas,
bordões, fechamentos, frases-assinatura.)

## 8. Como aplicar a uma copy
Passo a passo objetivo para reescrever uma copy na voz de <Criador>:
1. <passo>
2. <passo>
…

**Checklist de conformidade** (a copy reescrita só está pronta se marcar todos):
- [ ] Abre com um gancho do tipo dele (sem saudação / sem contexto antes da fisgada)
- [ ] Usa as formas de tratamento corretas
- [ ] Inclui bordão(ões)-assinatura onde couber (sem forçar)
- [ ] Mantém o ritmo/comprimento de frase característico
- [ ] Aterrissa no concreto onde ele aterrissaria
- [ ] Tem o padrão de fechamento dele (CTA / loop)
- [ ] **Não** contém nenhum item da lista "evitar"
```

## Regras finais (qualidade do artefato)

- **Prescritivo sempre.** Se um item está descrito ("ele faz X"), reescreva como
  ordem ("faça X — porque Y").
- **Autossuficiência é teste.** Antes de entregar, pergunte: *"colado numa
  conversa sem nada deste projeto, esse arquivo é suficiente pra escrever na voz
  dele?"* Se faltar exemplo ou regra, complete.
- **Âncoras literais não são opcionais.** Toda seção de análise (3 a 7) precisa
  de pelo menos um trecho real. Sem âncora, a IA não calibra o tom.
- **Assinatura na frente, genérico atrás.** O que diferencia a voz vem primeiro;
  o que vale pra qualquer Reels é secundário.
- **O que evitar é parte do perfil.** Um perfil sem anti-padrões deixa a IA
  derrapar pro registro errado. Sempre defina os guard-rails.
- Ao terminar, **diga ao usuário o caminho do arquivo salvo**.
