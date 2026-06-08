# instagram-top-videos-download

MCP (Model Context Protocol) em Node.js que lê o CSV de vídeos de uma conta do
Instagram — o arquivo gerado pelo MCP
[`instagram-lista-videos`](../instagram-lista-videos) — ordena os vídeos pelas
**curtidas** (do mais curtido para o menos, ignorando as visualizações) e
**baixa os N vídeos mais curtidos**.

A URL direta do arquivo `.mp4` **não** está no CSV: ela é resolvida online a
partir do `shortcode` de cada vídeo, usando o **GraphQL público (web) do
Instagram**, sem nenhuma autenticação (sem login, cookies ou tokens).

## Como funciona

1. Lê o CSV no caminho informado (flexível — qualquer pasta).
2. Identifica a **conta** pela pasta que contém o CSV
   (ex.: `.../videos/skti.z/lista.csv` → conta `skti.z`).
3. Ordena as linhas pela coluna de curtidas (`curtidas`, com fallback para
   `likes`), do maior para o menor.
4. Para cada um dos N primeiros, resolve a `video_url` e baixa o arquivo.
5. Salva na **pasta da conta** (a mesma do CSV) com o nome
   `<ordem>_<shortcode>.mp4` — o mais curtido recebe `1`, o próximo `2`, etc.
6. Se um vídeo falhar (acesso/download), ele é **ignorado** e o processo
   continua com os demais.

### Resolução da URL do vídeo (GraphQL público)

- `GET https://www.instagram.com/graphql/query`
  - `doc_id=10015901848480474`
  - `variables={"shortcode":"<shortcode>"}` (URL-encoded)
- Headers de navegador, incluindo:
  - `x-ig-app-id: 936619743392459`
  - `User-Agent` de browser
- A URL fica em `data.xdt_shortcode_media.video_url`.

## Ferramenta MCP

**`baixar_top_videos_instagram`**

| Parâmetro      | Tipo    | Obrigatório | Descrição                                                        |
| -------------- | ------- | ----------- | ---------------------------------------------------------------- |
| `caminhoCsv`   | string  | sim         | Caminho do CSV (absoluto ou relativo).                          |
| `quantidade`   | inteiro | sim         | Quantos vídeos baixar, começando pelos mais curtidos.          |
| `sobrescrever` | boolean | não         | Rebaixar mesmo se o arquivo já existir (padrão `false`).        |

Retorna um resumo em texto e um `structuredContent` com a conta, a pasta, os
vídeos baixados (`ordem`, `shortcode`, `curtidas`, `arquivo`, `bytes`) e a lista
de erros tolerados.

## Uso via CLI (para testes)

```bash
# Baixa os 3 vídeos mais curtidos da conta cujo CSV está em ...
node cli.js ../../videos/skti.z/lista.csv 3
```

## Instalação

```bash
cd resources/mcps/instagram-top-videos-download
npm install
```

O MCP já está registrado em `.mcp.json`, na raiz do projeto.

## Requisitos

- Node.js >= 18 (usa `fetch` global e Web Streams).
- Acesso à internet. Vídeos de contas privadas ou removidos não são baixáveis
  por esta via pública — eles são simplesmente ignorados.
