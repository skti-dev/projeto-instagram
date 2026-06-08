# projeto-instagram — laboratório de SDD, Skills e MCPs

> **Repositório de estudos.** O objetivo aqui **não é o Instagram** — é usar um
> caso qualquer (analisar a comunicação de um influenciador) para demonstrar, na
> prática, três conceitos do desenvolvimento assistido por IA:
>
> - **SDD** — *Spec-Driven Development* (desenvolvimento guiado por especificação)
> - **Skills** — capacidades reutilizáveis que o agente carrega sob demanda
> - **MCPs** — *Model Context Protocol*, ferramentas externas que o agente chama
>
> Tudo foi construído conversando com o agente a partir dos prompts em
> [resources/prompts/](resources/prompts/) — eles são o "código-fonte" deste repo.

---

## A ideia em uma frase

Montar um **pipeline** que, a partir do handle de uma conta do Instagram, produz
um **perfil de comunicação** reutilizável daquele criador — um documento
prescritivo que depois é colado numa conversa nova, junto de uma copy qualquer,
para a IA **reescrever o texto na voz daquele influenciador**.

```
@conta ──▶ [MCP] lista de vídeos ──▶ [MCP] baixa top N ──▶ [MCP] transcreve
                                                                  │
                                                                  ▼
   perfil de comunicação  ◀── [Skill] síntese ◀── [Skills] análise por dimensão
   (.md reutilizável)                              (ganchos · retenção ·
                                                    storytelling · vocabulário)
```

A divisão é proposital e é o que torna o repo didático:

| Etapa                                         | Conceito        | Por quê                                                           |
| --------------------------------------------- | --------------- | ------------------------------------------------------------------ |
| Coletar / baixar / transcrever (dados brutos) | **MCP**   | trabalho determinístico, com I/O, rede e dependências → código |
| Analisar e sintetizar (julgamento, estilo)    | **Skill** | raciocínio sobre texto → instruções para o agente              |
| Orquestrar o passo a passo                    | **SDD**   | a spec é o plano verificável que amarra tudo                     |

> **Regra de bolso que o projeto ilustra:** o que é *determinístico* vira **MCP**;
> o que é *julgamento* vira **Skill**; o que *coordena as duas coisas* vira **spec (SDD)**.

---

## 1. SDD — Spec-Driven Development

Em vez de pedir "faz tudo", você escreve primeiro uma **spec**: uma lista de
tarefas verificável que o agente executa e **marca à medida que conclui**,
registrando a **evidência** de cada passo.

- Template do pipeline: [resources/templates/perfil-influenciador.md](resources/templates/perfil-influenciador.md)
- Spec já executada (exemplo real, conta `@skti.z`): [.spec/perfil-skti/spec.md](.spec/perfil-skti/spec.md)

Repare na spec executada: cada item está `[x]` com uma linha de **Evidência**
(data + onde o artefato foi salvo). Isso é o coração do SDD — o plano é também o
registro de execução, e qualquer pessoa consegue auditar o que aconteceu.

**Fluxo:** copiar o template → criar `.spec/<nome>/spec.md` → trocar `<conta>` →
mandar o agente executar a spec, marcando os itens conforme avança.

---

## 2. MCPs — as ferramentas (em [resources/mcps/](resources/mcps/))

Três servidores MCP em Node.js, registrados em [.mcp.json](.mcp.json). Cada um
expõe **uma ferramenta** que o agente pode chamar:

| MCP                               | Ferramenta                      | O que faz                                                     | README                                                    |
| --------------------------------- | ------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------- |
| `instagram-lista-videos`        | `listar_videos_instagram`     | varre o perfil e salva `lista.csv` (views/likes por vídeo) | [↗](resources/mcps/instagram-lista-videos/README.md)        |
| `instagram-top-videos-download` | `baixar_top_videos_instagram` | lê o CSV, ordena por curtidas e baixa os top N `.mp4`      | [↗](resources/mcps/instagram-top-videos-download/README.md) |
| `video-transcricao`             | `transcrever_videos`          | extrai o áudio e transcreve para `.txt` (API da OpenAI)    | [↗](resources/mcps/video-transcricao/README.md)             |

Cada MCP nasceu de um prompt específico — comparar o prompt com o README do MCP
mostra como uma descrição em linguagem natural vira uma ferramenta:

- [1-mcp-lista-instagram.txt](resources/prompts/1-mcp-lista-instagram.txt)
- [2-mcp-download-top-videos.txt](resources/prompts/2-mcp-download-top-videos.txt)
- [3-mcp-video-transcricao.txt](resources/prompts/3-mcp-video-transcricao.txt)

> Cada MCP também roda standalone pelo terminal (`cli.js`) para testar sem o
> agente. Detalhes de instalação, autenticação (`sessionid`) e uso ficam no
> README de cada um.

---

## 3. Skills — o julgamento (em [.claude/skills/](.claude/skills/))

Skills são pastas com um `SKILL.md` (frontmatter + instruções). O agente lê a
`description` e **carrega a skill sozinho** quando o pedido casa com os termos
dela ("analisa os ganchos", "como ele fala", etc.).

```
ig-contexto  ──(é a LENTE, lida primeiro por todas)──┐
                                                     ▼
ig-analise-ganchos ─┐
ig-analise-retencao ─┤
ig-analise-storytelling ─┤──▶ ig-perfil-comunicacao ──▶ perfil-comunicacao-<conta>.md
ig-analise-vocabulario ─┘         (síntese final)
```

| Skill                                                                       | Papel                                                                                                                                  |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [`ig-contexto`](.claude/skills/ig-contexto/SKILL.md)                         | **lente compartilhada** — a "régua do Reels". Não analisa nada; é lida antes pelas outras para julgarem pelo critério certo |
| [`ig-analise-ganchos`](.claude/skills/ig-analise-ganchos/SKILL.md)           | tipos de abertura / primeiros segundos                                                                                                 |
| [`ig-analise-retencao`](.claude/skills/ig-analise-retencao/SKILL.md)         | o que segura do início ao fim (pattern interrupts, cliffhangers, CTA/loop)                                                            |
| [`ig-analise-storytelling`](.claude/skills/ig-analise-storytelling/SKILL.md) | arco narrativo, exemplos concretos, loops e payoffs                                                                                    |
| [`ig-analise-vocabulario`](.claude/skills/ig-analise-vocabulario/SKILL.md)   | gírias, bordões, formas de tratamento, tom                                                                                           |
| [`ig-perfil-comunicacao`](.claude/skills/ig-perfil-comunicacao/SKILL.md)     | **síntese** — funde as 4 dimensões num perfil prescritivo e autossuficiente                                                   |

Conceitos de Skills que o repo demonstra:

- **Composição** — uma skill (`ig-contexto`) serve de base para as outras.
- **Disparo por descrição** — a `description` é escrita com as palavras que o
  usuário realmente usaria, para o agente acionar sozinho.
- **Independência** — dá para rodar só "ganchos" hoje e só "vocabulário" amanhã.
- **Artefato como saída** — a skill de síntese gera um `.md` que vira ferramenta.

Prompts que originaram as skills:
[4-skills-ig-analise.txt](resources/prompts/4-skills-ig-analise.txt) ·
[5-skill-ig-perfil.txt](resources/prompts/5-skill-ig-perfil.txt)

---

## Estrutura do repositório

```
projeto-instagram/
├── .mcp.json                      # registra os 3 MCPs para o agente
├── .claude/skills/                # as 6 Skills (SKILL.md cada)
├── .spec/perfil-skti/spec.md      # exemplo de SDD já executado (@skti.z)
└── resources/
    ├── prompts/                   # os prompts que geraram MCPs e Skills (o "fonte")
    ├── mcps/                      # os 3 servidores MCP em Node.js
    ├── templates/                 # template de spec do pipeline
    ├── docs/                      # diagramas (.excalidraw)
    └── videos/<conta>/            # saída de trabalho por conta (CSV, .mp4, .txt, análises)
```

> `.mp4` e `.csv` estão no [.gitignore](.gitignore) — os dados brutos de cada
> conta não são versionados; os artefatos de análise (`.md`) são.

---

## Como percorrer o repo (sugestão de leitura)

1. Leia este README e o template de spec para entender o pipeline.
2. Abra [.spec/perfil-skti/spec.md](.spec/perfil-skti/spec.md) — veja uma spec do início ao fim com evidências.
3. Compare um prompt em `resources/prompts/` com o que ele gerou (um MCP ou as Skills).
4. Veja a saída final de exemplo em [resources/videos/skti.z/](resources/videos/skti.z/) — as 4 análises e o `perfil-comunicacao-skti.md`.

---

*Projeto de estudos. Use uma conta secundária para qualquer coleta e respeite os
Termos de Uso do Instagram.*
