# MCP `instagram-lista-videos`

MCP (Model Context Protocol) que coleta **todos os vídeos** de uma conta do
Instagram e, para cada um, suas **informações básicas** junto com o **número de
visualizações** e o **número de curtidas**.

É o MCP #1 do pipeline do projeto (lista de vídeos → top 5 → transcrição →
junção → análise de perfil).

## Dois métodos de coleta

O Instagram bloqueia agressivamente acesso anônimo (HTTP 429), por isso o MCP
tem dois métodos e escolhe sozinho (`auto`):

- **`browser`** (padrão quando há `sessionid`) — abre o perfil em um **Chromium
  logado** (Playwright) com a **sua sessão**, rola a página e **intercepta as
  respostas JSON** do próprio app, que já trazem views/likes/data. É o método
  **robusto**: como é o navegador real fazendo as chamadas, não quebra quando o
  Instagram troca os `doc_id`/tokens das queries. **Requer um `sessionid`** (ver
  abaixo).
- **`http`** (fallback sem dependências) — requisições diretas à API web. Não
  precisa de navegador, mas **costuma ser barrado por 429** em IPs marcados.

> Por que o navegador? Os endpoints de dados recusam requisições "cruas" mesmo
> autenticadas. Dentro de um Chromium real, o app web faz as chamadas corretas e
> nós apenas lemos as respostas. Foi a única via que funcionou de forma estável.

## O que ele faz

1. Acessa o perfil e coleta as mídias (rolando a página, no método `browser`;
   ou paginando via GraphQL, no método `http`).
2. Filtra apenas os **vídeos** (reels, IGTV e vídeos de feed).
3. Para cada vídeo guarda: `shortcode`, `tipo`, `url`, `data_publicacao`,
   `timestamp`, `visualizacoes`, `curtidas`, `duracao_seg` e `legenda`.
4. **Tolera erros**: falhas são registradas e **o que já foi baixado é mantido**.
5. Salva em `resources/videos/<conta>/lista.csv`, **do vídeo mais novo para o
   mais antigo**.
6. **Re-execuções são incrementais**: mescla por `shortcode` (atualiza
   views/likes dos existentes, insere os novos) e reordena por data — então os
   mais recentes ficam naturalmente no início.

## Estrutura

```
instagram-lista-videos/
├── index.js               # servidor MCP (stdio) — expõe a ferramenta
├── cli.js                 # executor standalone p/ testar no terminal
├── diagnostico.js         # checa o acesso ao Instagram a partir do seu IP
├── auth/sessionid.txt     # (você cria) a sua sessão — está no .gitignore
├── src/
│   ├── comum.js           # constantes + helpers (normalizarConta, nodeParaVideo)
│   ├── sessao.js          # resolução do sessionid (fonte única)
│   ├── csv.js             # leitura/escrita/mesclagem do CSV (escaping correto)
│   ├── coletar.js         # escolhe o método, mescla e grava o arquivo
│   └── coleta/
│       ├── navegador.js   # método browser (Playwright) — interceptação + scroll
│       └── http.js        # método http (API web) — fallback
├── package.json
└── README.md
```

## Instalação

```bash
cd resources/mcps/instagram-lista-videos
npm install
npx playwright install chromium   # baixa o Chromium p/ o método browser
```

Requer Node.js >= 18. Testado com Node 22.

## Uso como MCP

Ferramenta exposta: **`listar_videos_instagram`**

Parâmetros:

| nome         | tipo    | obrigatório | descrição                                                     |
|--------------|---------|-------------|---------------------------------------------------------------|
| `conta`      | string  | sim         | nome de usuário (o `@` é opcional)                            |
| `metodo`     | enum    | não         | `auto` (padrão), `browser` ou `http`                          |
| `delayMs`    | número  | não         | pausa entre rolagens/páginas (padrão `1500`)                  |
| `maxPaginas` | número  | não         | limite de páginas no método `http` (padrão `1000`)           |

Exemplo de configuração em um cliente MCP (ex.: `claude_desktop_config.json` /
`.mcp.json`) — passe o `sessionid` por variável de ambiente:

```json
{
  "mcpServers": {
    "instagram-lista-videos": {
      "command": "node",
      "args": ["resources/mcps/instagram-lista-videos/index.js"],
      "env": { "IG_SESSIONID": "<valor_do_cookie_sessionid>" }
    }
  }
}
```

## Uso pelo terminal (sem MCP)

Útil para testar a coleta diretamente:

```bash
node cli.js <conta> [--metodo=auto|browser|http] [--delay=1500] [--no-headless]

# exemplos
node cli.js skti.z                          # auto (browser se houver sessionid)
node cli.js skti.z --metodo=browser --no-headless   # vê o navegador rolando
node cli.js @natgeo   --metodo=http   --delay=2000
```

A saída vai para `resources/videos/<conta>/lista.csv`. Use `--no-headless` para
**assistir** o Chromium trabalhar (útil para depurar). Há também um diagnóstico
de acesso: `node diagnostico.js <conta>`.

## Formato do CSV

Colunas (separador `,`, campos com aspas quando necessário, RFC 4180):

```
shortcode,tipo,url,data_publicacao,timestamp,visualizacoes,curtidas,duracao_seg,legenda
```

- `data_publicacao`: ISO 8601 (UTC).
- `timestamp`: epoch em segundos (usado para ordenar de forma estável).
- `visualizacoes` / `curtidas`: ficam vazias quando o Instagram não expõe o
  número para aquela mídia.

## Importante: bloqueio do Instagram (HTTP 429) e por que usamos o navegador

A API web do Instagram **bloqueia agressivamente** requisições "cruas" (HTTP
direto), respondendo `429 Too Many Requests` mesmo **autenticado** e mesmo de
IPs residenciais/4G. Foi exatamente o que medimos: o método `http` é barrado, e
até o `web_profile_info` autenticado retorna 429.

A saída que **funcionou de forma estável** foi o método `browser`: dentro de um
Chromium real e logado, o próprio app do Instagram faz as chamadas GraphQL
corretas (com os `doc_id`/tokens atuais) e nós só **interceptamos as respostas
JSON**. Por isso o `browser` é o padrão quando há `sessionid`.

O método `http` continua disponível como fallback e, para reduzir o 429, ele faz
bootstrap de sessão anônima (cookies `csrftoken`/`mid`), envia os headers do
cliente web (`x-csrftoken`, `x-asbd-id`, `x-ig-www-claim`, `Sec-Fetch-*`) e
backoff exponencial — mas em IPs marcados ainda assim costuma falhar.

Em qualquer método, o MCP **registra o erro, não quebra e preserva** o CSV
existente (nada é sobrescrito quando nada novo é baixado).

## Usando a sua sessão (`sessionid`) — necessário para o método `browser`

O método `browser` injeta o cookie `sessionid` da **sua própria conta logada**
no Chromium. Isso é tecnicamente um login (a coleta 100% anônima provou-se
inviável no ambiente testado).

Forneça o `sessionid` de uma destas formas (procuradas nesta ordem):

- variável de ambiente **`IG_SESSIONID`**, ou
- arquivo **`auth/sessionid.txt`** dentro da pasta do MCP (está no `.gitignore`).

Como obter o cookie (navegador já logado em instagram.com): DevTools (F12) →
aba *Application*/*Storage* → *Cookies* → `https://www.instagram.com` → copie o
valor de **`sessionid`**. Veja `auth/sessionid.txt.example`.

```powershell
# Windows PowerShell — via variável de ambiente
$env:IG_SESSIONID = "<valor_do_cookie>"
node cli.js skti.z
```

```bash
# ou via arquivo (não precisa setar toda vez)
#   crie  auth/sessionid.txt  com o valor do cookie
node cli.js skti.z
```

No cliente MCP, basta passar a env var na configuração do servidor:

```json
{
  "mcpServers": {
    "instagram-lista-videos": {
      "command": "node",
      "args": ["resources/mcps/instagram-lista-videos/index.js"],
      "env": { "IG_SESSIONID": "<valor_do_cookie>" }
    }
  }
}
```

> ⚠️ **Segurança**: o `sessionid` equivale à sua senha de sessão. O código nunca
> o grava nem o exibe; o arquivo `auth/sessionid.txt` é ignorado pelo git. Para
> revogar, faça logout no navegador. Use de preferência uma conta secundária e
> respeite os Termos de Uso do Instagram.

## Diagnóstico

Se algo não coletar, rode:

```bash
node diagnostico.js skti.z
```

Ele mostra o IP, se o `sessionid` está presente e o status de cada endpoint, com
um veredito (IP bloqueado × sessão inválida × tudo ok).

## Notas de implementação

- **Robustez do método `browser`**: como quem faz as chamadas é o app do
  Instagram dentro do Chromium, não dependemos de `doc_id`/`query_hash` fixos
  (que rotacionam). Apenas interceptamos as respostas e varremos o JSON
  recursivamente atrás de nós de mídia (funciona com os formatos antigo e novo).
- **Paginação por scroll**: o coletor rola o perfil até parar de aparecer mídia
  nova por algumas rolagens seguidas (`maxScrollsSemNovidade`) ou estourar o
  tempo (`maxMs`, padrão 5 min). Para perfis muito grandes, aumente o `maxMs`.
- **Segurança do `sessionid`**: equivale à sua senha de sessão. O código nunca o
  grava nem o exibe; `auth/sessionid.txt` está no `.gitignore`. Para revogar,
  faça logout no navegador. Prefira uma conta secundária e respeite os Termos do
  Instagram.
- A deduplicação é por `shortcode`, garantindo que re-execuções não dupliquem
  linhas e que `views`/`likes` sejam atualizados.
- Vídeos dentro de carrosséis (posts com múltiplas mídias) não são contabilizados
  individualmente — o foco são as publicações de vídeo (reels/IGTV/vídeo de feed),
  que são as que expõem contagem de visualizações.
- O método `http` (`src/coleta/http.js`) continua como fallback; se quiser revisá-lo,
  os pontos sensíveis são `TIMELINE_QUERY_HASH` e o endpoint `web_profile_info`.
