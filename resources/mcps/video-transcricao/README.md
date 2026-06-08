# video-transcricao

MCP (Model Context Protocol) em Node.js que recebe **vídeos** e gera a
**transcrição do texto falado** de cada um, usando a **API da OpenAI**.

Você pode transcrever **um vídeo específico** ou uma **pasta inteira** de vídeos
de uma vez. A transcrição é salva como um arquivo `.txt` **limpo** (apenas o
texto falado — sem cabeçalho, sem metadados) **ao lado do próprio vídeo**, na
mesma pasta e com o mesmo nome (ex.: `aula.mp4` → `aula.txt`).

## Como funciona

1. Recebe um **caminho** que pode ser um arquivo de vídeo ou uma pasta.
2. Para cada vídeo:
   - **Extrai o áudio** com o `ffmpeg` **embutido** (binário estático via npm —
     não precisa instalar nada no seu sistema; funciona em Windows, macOS e
     Linux). O áudio sai **mono, 16 kHz, Opus 16 kbps** (otimizado para voz):
     o menor tamanho possível sem perder a clareza da fala. Se o build não tiver
     Opus, cai para **MP3 mono** automaticamente.
   - Se o áudio passar do **limite de 25 MB** da API, ele é **dividido em
     pedaços** por tempo e cada pedaço é transcrito; o texto é juntado no final.
   - **Transcreve** via OpenAI e salva o `.txt` ao lado do vídeo.
3. **Pula** vídeos que já têm transcrição (`.txt` presente e não vazio) — a não
   ser que você use `forcar` para refazer.
4. Se um vídeo **falhar**, ele é **ignorado** e os demais continuam (o processo
   não trava).

## Configuração da chave da OpenAI

A chave vem de um arquivo **`.env`**. O MCP procura, nesta ordem:

1. a **pasta do próprio MCP** (`resources/mcps/video-transcricao/.env`);
2. a **raiz do projeto** (`.env`).

O primeiro que existir é usado. Conteúdo:

```
OPENAI_API_KEY=sk-suachaveaqui
```

Opcional — escolher o modelo de transcrição (padrão `whisper-1`):

```
OPENAI_TRANSCRICAO_MODELO=whisper-1
```

Se a chave não estiver configurada, o MCP **avisa de forma clara** explicando
exatamente o que fazer.

## Ferramenta MCP

**`transcrever_videos`**

| Parâmetro   | Tipo    | Obrigatório | Descrição                                                                 |
| ----------- | ------- | ----------- | ------------------------------------------------------------------------- |
| `caminho`   | string  | sim         | Arquivo de vídeo **ou** pasta de vídeos (absoluto ou relativo).           |
| `recursivo` | boolean | não         | Quando `caminho` é pasta, varre também as subpastas (padrão `false`).     |
| `forcar`    | boolean | não         | Refaz a transcrição mesmo que o `.txt` já exista (padrão `false`).        |
| `idioma`    | string  | não         | Código ISO-639-1 do idioma (ex.: `pt`). Se omitido, a API detecta sozinha.|

Retorna um resumo legível e um `structuredContent` com as listas de vídeos
`transcritos`, `pulados` e `erros`.

## Uso pela linha de comando (sem MCP)

```bash
# um vídeo
node cli.js ../../videos/skti.z/1_Cg-lENmIXXC.mp4 --idioma pt

# uma pasta inteira
node cli.js ../../videos/skti.z

# pasta com subpastas, refazendo tudo
node cli.js ../../videos --recursivo --forcar
```

## Instalação

```bash
npm install
```

Isso baixa o SDK do MCP, o cliente da OpenAI e os binários **portáveis** do
`ffmpeg`/`ffprobe`.

## Formatos de vídeo reconhecidos

`.mp4 .mov .mkv .avi .webm .m4v .flv .wmv .mpeg .mpg .m2ts .ts .3gp`
