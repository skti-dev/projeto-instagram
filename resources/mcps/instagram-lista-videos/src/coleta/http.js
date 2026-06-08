// Método de coleta "http": requisições diretas à API web do Instagram.
//
// É o fallback sem navegador. Não usa login por padrão; faz um "bootstrap" de
// sessão anônima (carrega instagram.com como um navegador para obter os cookies
// csrftoken/mid) e envia os headers do cliente web. Em IPs marcados, o Instagram
// costuma responder 429 mesmo assim — por isso o método padrão é o "navegador".
//
// Se houver sessionid (ver src/sessao.js), ele é anexado para tentar destravar.
//
// Tolerância a erros: falhas de página são registradas e a coleta retorna o que
// já foi baixado (ver ../coletar.js).

import { APP_ID, ASBD_ID, USER_AGENT, normalizarConta, nodeParaVideo } from '../comum.js';
import { obterSessionId, usandoSessionId } from '../sessao.js';

// query_hash público da timeline de mídias do perfil (edge_owner_to_timeline_media).
const TIMELINE_QUERY_HASH = 'e769aa130647d2354c40ea6a439bfc08';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// --- Cookie jar em memória + bootstrap de sessão anônima ---

const cookies = new Map(); // nome -> valor
let sessaoPronta = false;

function guardarSetCookies(res) {
  const lista =
    typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  for (const linha of lista) {
    const par = linha.split(';', 1)[0]; // "nome=valor"
    const idx = par.indexOf('=');
    if (idx > 0) {
      const nome = par.slice(0, idx).trim();
      const valor = par.slice(idx + 1).trim();
      if (nome) cookies.set(nome, valor);
    }
  }
}

function cabecalhoCookie() {
  const pares = [...cookies.entries()].map(([n, v]) => `${n}=${v}`);
  const sid = obterSessionId();
  if (sid && !cookies.has('sessionid')) pares.push(`sessionid=${sid}`);
  return pares.join('; ');
}

function apiHeaders() {
  const h = {
    'User-Agent': USER_AGENT,
    'x-ig-app-id': APP_ID,
    'x-asbd-id': ASBD_ID,
    'x-ig-www-claim': '0',
    'X-Requested-With': 'XMLHttpRequest',
    Accept: '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    Referer: 'https://www.instagram.com/',
    Origin: 'https://www.instagram.com',
    'Sec-Fetch-Site': 'same-origin',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Dest': 'empty',
  };
  const csrf = cookies.get('csrftoken');
  if (csrf) h['x-csrftoken'] = csrf;
  const cookie = cabecalhoCookie();
  if (cookie) h.Cookie = cookie;
  return h;
}

/** Carrega a home como navegador para obter cookies anônimos. Idempotente. */
async function garantirSessao({ log = () => {}, tentativas = 3 } = {}) {
  if (sessaoPronta && cookies.has('csrftoken')) return;
  if (usandoSessionId()) {
    log('Usando sessão autenticada (sessionid). O bootstrap anônimo serve só para obter o csrftoken.');
  }
  for (let i = 0; i < tentativas; i++) {
    try {
      const res = await fetch('https://www.instagram.com/', {
        headers: {
          'User-Agent': USER_AGENT,
          Accept:
            'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Dest': 'document',
          'Upgrade-Insecure-Requests': '1',
        },
      });
      guardarSetCookies(res);
      await res.arrayBuffer(); // drena o corpo
      if (cookies.has('csrftoken')) {
        sessaoPronta = true;
        log(`Sessão anônima estabelecida (${cookies.size} cookies).`);
        return;
      }
    } catch (err) {
      log(`Bootstrap de sessão falhou (tentativa ${i + 1}): ${err.message}`);
    }
    await sleep(1500 * (i + 1));
  }
  log('Aviso: não foi possível obter cookies anônimos; seguindo sem eles.');
}

/** GET de um JSON com tentativas e backoff exponencial no 429. */
async function getJson(url, { tentativas = 4, timeoutMs = 20000, log = () => {} } = {}) {
  await garantirSessao({ log });
  let ultimoErro;
  for (let i = 0; i < tentativas; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { headers: apiHeaders(), signal: controller.signal });
      guardarSetCookies(res); // o IG rotaciona cookies a cada resposta
      if (res.status === 404) throw new Error('Conta não encontrada (404).');
      if (res.status === 401 || res.status === 403) {
        throw new Error(
          `Acesso negado (${res.status}). A conta pode ser privada, ou o IP/sessão foi bloqueado pelo Instagram.`
        );
      }
      if (res.status === 429) throw new Error('429');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const texto = await res.text();
      try {
        return JSON.parse(texto);
      } catch {
        const dica = usandoSessionId()
          ? 'O sessionid pode ter expirado/sido invalidado — pegue um novo cookie do navegador logado.'
          : 'Provavelmente um desafio de login/checkpoint do Instagram (tente um IP limpo ou use IG_SESSIONID).';
        throw new Error('Resposta não-JSON. ' + dica);
      }
    } catch (err) {
      ultimoErro = err;
      if (/404|privada|negado|não encontrada|expirado|invalidado/i.test(err.message)) break;
      if (err.message === '429') {
        const espera = 5000 * Math.pow(2, i); // 5s, 10s, 20s, 40s
        log(`429 recebido; aguardando ${Math.round(espera / 1000)}s antes de tentar de novo.`);
        await sleep(espera);
      } else {
        await sleep(1000 * (i + 1));
      }
    } finally {
      clearTimeout(timer);
    }
  }
  if (ultimoErro && ultimoErro.message === '429') {
    throw new Error('Limite de requisições atingido (429) após várias tentativas.');
  }
  throw ultimoErro;
}

/** Resolve o perfil público (id + 1ª página de mídias). */
async function obterPerfil(conta, { log } = {}) {
  const username = normalizarConta(conta);
  const url = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(
    username
  )}`;
  const json = await getJson(url, { log });
  const user = json?.data?.user;
  if (!user) throw new Error('Perfil sem dados (resposta inesperada da API).');
  return user;
}

/** Busca uma página de mídias via GraphQL a partir de um cursor. */
async function obterPaginaMidias(userId, after, { first = 50, log } = {}) {
  const variables = JSON.stringify({ id: String(userId), first, after });
  const url = `https://www.instagram.com/graphql/query/?query_hash=${TIMELINE_QUERY_HASH}&variables=${encodeURIComponent(
    variables
  )}`;
  const json = await getJson(url, { log });
  const media = json?.data?.user?.edge_owner_to_timeline_media;
  if (!media) throw new Error('Página de mídias sem dados.');
  return media;
}

/**
 * Coleta TODOS os vídeos de uma conta percorrendo o máximo de páginas possível.
 *
 * @returns {Promise<{conta:string, videos:object[], erros:string[], totalMidias:number}>}
 */
export async function coletarVideosHttp(conta, opts = {}) {
  const { log = () => {}, delayMs = 1200, maxPaginas = 1000 } = opts;
  const username = normalizarConta(conta);
  const erros = [];

  log(`Resolvendo perfil @${username}...`);
  const user = await obterPerfil(username, { log }); // sem perfil não há o que coletar

  const userId = user.id;
  log(`Perfil @${username} (id ${userId}). Coletando mídias...`);

  const videos = [];
  const vistos = new Set();
  let totalMidias = 0;

  function ingerir(edges) {
    for (const edge of edges || []) {
      const node = edge?.node ?? edge;
      totalMidias++;
      const video = nodeParaVideo(node);
      if (video && video.shortcode && !vistos.has(video.shortcode)) {
        vistos.add(video.shortcode);
        videos.push(video);
      }
    }
  }

  let media = user.edge_owner_to_timeline_media || { edges: [], page_info: {} };
  ingerir(media.edges);
  let pageInfo = media.page_info || {};
  let pagina = 1;

  while (pageInfo.has_next_page && pageInfo.end_cursor && pagina < maxPaginas) {
    await sleep(delayMs);
    try {
      const proxima = await obterPaginaMidias(userId, pageInfo.end_cursor, { log });
      ingerir(proxima.edges);
      pageInfo = proxima.page_info || {};
      pagina++;
      log(`Página ${pagina}: ${videos.length} vídeos acumulados (${totalMidias} mídias vistas).`);
    } catch (err) {
      // Sem o cursor da página com erro não dá para avançar: paramos e
      // guardamos o que já foi baixado, conforme solicitado.
      const msg = `Falha na página ${pagina + 1}: ${err.message}. Encerrando paginação e mantendo o que já foi coletado.`;
      log(msg);
      erros.push(msg);
      break;
    }
  }

  return { conta: username, videos, erros, totalMidias };
}
