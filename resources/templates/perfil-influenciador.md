# Template — Geração do Perfil de Comunicação de um Influenciador

> **Como usar este template:** copie o bloco "Tarefas" abaixo para um novo
> `.spec/<nome-do-spec>/spec.md`, substitua **`<conta>`** pelo handle do Instagram
> (sem o `@`) e ajuste a quantidade de vídeos se quiser. Cada item é uma etapa do
> pipeline: dados brutos → análise por dimensão → perfil final reutilizável.
>
> **Parâmetros do template:**
> - `<conta>` — handle da conta no Instagram, ex.: `skti.z` (vira `@skti.z`).
> - `<n-top>` — quantos vídeos mais curtidos baixar e transcrever (padrão: `3`).
> - `<pasta>` — pasta de trabalho da conta: `resources/videos/<conta>`.

---

## Visão geral do pipeline

```
Fase 1 — Dados                          Fase 2 — Análise & Síntese
┌─────────────────────────┐            ┌──────────────────────────────┐
│ lista de vídeos (CSV)    │            │ ganchos    ┐                  │
│ top <n-top> + download   │  ──────▶   │ retenção   │ 4 dimensões      │
│ transcrição (.txt)       │            │ storytelling│  →  PERFIL final │
└─────────────────────────┘            │ vocabulário┘  (autossuficiente)│
                                        └──────────────────────────────┘
```

Saída final: um arquivo Markdown **prescritivo e autossuficiente** que descreve a
voz do criador — depois é colado numa conversa nova, junto de uma copy qualquer,
para a IA reescrever o texto na voz daquele influenciador.

---

## Tarefas

### Fase 1: obtenção dos dados

- [ ] Obter a lista de vídeos da conta **@`<conta>`** usando o MCP
      `instagram-lista-videos` (ferramenta `listar_videos_instagram`).
      → salva em `resources/videos/<conta>/lista.csv`, do mais novo para o mais antigo.
- [ ] Baixar os **`<n-top>`** melhores vídeos (mais curtidos) da conta **@`<conta>`**
      usando o MCP `instagram-top-videos-download`
      (ferramenta `baixar_top_videos_instagram`), apontando para o CSV acima.
      → os vídeos são salvos em `resources/videos/<conta>/` como `1_<shortcode>.mp4`, `2_<shortcode>.mp4`…
- [ ] Transcrever os vídeos baixados usando o MCP `video-transcricao`
      (ferramenta `transcrever_videos`), apontando para a pasta `resources/videos/<conta>`.
      → cada transcrição é salva como `.txt` ao lado do vídeo (texto limpo, sem metadados).

### Fase 2: análise das transcrições

> Rode cada skill sobre a **pasta de transcrições** `resources/videos/<conta>`
> (a skill junta todos os `.txt` e busca os **padrões recorrentes** do criador —
> o que se repete entre vídeos é assinatura; o que aparece uma vez é acidente).
> Salve cada resultado **dentro da pasta da conta**.

- [ ] Executar a skill `ig-analise-ganchos` → salvar em `resources/videos/<conta>/ig_analise_ganchos.md`
- [ ] Executar a skill `ig-analise-retencao` → salvar em `resources/videos/<conta>/ig_analise_retencao.md`
- [ ] Executar a skill `ig-analise-storytelling` → salvar em `resources/videos/<conta>/ig_analise_storytelling.md`
- [ ] Executar a skill `ig-analise-vocabulario` → salvar em `resources/videos/<conta>/ig_analise_vocabulario.md`
- [ ] Gerar o **perfil de comunicação final** com a skill `ig-perfil-comunicacao`,
      a partir das 4 análises acima → salvar em
      `resources/videos/<conta>/perfil-comunicacao-<conta>.md`

---

## Referência — MCPs e Skills

### MCPs (Fase 1)

| Etapa        | MCP                            | Ferramenta                        | Saída                                  |
|--------------|--------------------------------|-----------------------------------|----------------------------------------|
| Listar       | `instagram-lista-videos`       | `listar_videos_instagram`         | `resources/videos/<conta>/lista.csv`   |
| Baixar top   | `instagram-top-videos-download`| `baixar_top_videos_instagram`     | `<n-top>` arquivos `N_<shortcode>.mp4` |
| Transcrever  | `video-transcricao`            | `transcrever_videos`              | um `.txt` por vídeo, na mesma pasta    |

### Skills (Fase 2)

- `ig-contexto` — **lente de base** (a régua do Reels). As skills de análise leem
  esta lente antes de julgar; não precisa rodar isoladamente.
- `ig-analise-ganchos` — aberturas / primeiros segundos.
- `ig-analise-retencao` — o que segura do começo ao fim (pattern interrupts,
  curiosity gaps, cliffhangers, CTA/loop de fechamento).
- `ig-analise-storytelling` — arco narrativo, exemplos concretos, loops e payoffs.
- `ig-analise-vocabulario` — gírias, bordões, formas de tratamento, tom.
- `ig-perfil-comunicacao` — **síntese final**: funde as 4 dimensões num perfil
  prescritivo e autossuficiente (aceita as análises prontas ou só as transcrições).

---

## Checklist de conclusão

- [ ] `lista.csv` gerado e ordenado (mais novo → mais antigo).
- [ ] `<n-top>` vídeos baixados (mais curtidos) com `.mp4`.
- [ ] Uma transcrição `.txt` por vídeo baixado.
- [ ] As 4 análises de dimensão salvas como `.md` na pasta da conta.
- [ ] Perfil final salvo, **prescritivo** (regras acionáveis) e **autossuficiente**
      (funciona colado numa conversa nova, com exemplos literais como âncoras de tom).
