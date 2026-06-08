// Método de coleta "navegador" (Playwright) usando a sua sessão logada.
//
// Por que navegador? Os endpoints de dados do Instagram recusam requisições
// "cruas" mesmo autenticadas (429/302). Já o app web, dentro de um Chromium
// real, faz as chamadas GraphQL corretas (com doc_id/lsd/fb_dtsg atuais, que
// rotacionam toda semana). Aqui deixamos o próprio Instagram fazer essas
// chamadas e apenas INTERCEPTAMOS as respostas JSON, que já trazem
// visualizações, curtidas, data e legenda. A paginação é feita rolando a
// página (scroll), como um usuário faria.
//
// Requer um sessionid válido (IG_SESSIONID ou auth/sessionid.txt). Ver README.

import { chromium } from 'playwright';
import { USER_AGENT, normalizarConta, nodeParaVideo } from '../comum.js';
import { obterSessionId } from '../sessao.js';

// URLs cujas respostas costumam conter mídias do perfil.
const URLS_DADOS =
  /graphql\/query|\/api\/v1\/feed\/|\/api\/v1\/clips\/|web_profile_info|PolarisProfile/i;

/**
 * Percorre recursivamente um JSON e coleta objetos que "parecem" uma mídia
 * (têm code/shortcode + um timestamp de publicação). Funciona tanto para o
 * formato GraphQL antigo quanto para o novo (xdt/REST).
 */
function coletarNodesMidia(raiz, out, profundidade = 0) {
  if (!raiz || typeof raiz !== 'object' || profundidade > 12) return;
  if (Array.isArray(raiz)) {
    for (const item of raiz) coletarNodesMidia(item, out, profundidade + 1);
    return;
  }
  const temCodigo = typeof (raiz.code || raiz.shortcode) === 'string';
  const temData = raiz.taken_at || raiz.taken_at_timestamp;
  if (temCodigo && temData) out.push(raiz);
  for (const chave of Object.keys(raiz)) {
    coletarNodesMidia(raiz[chave], out, profundidade + 1);
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Coleta todos os vídeos de uma conta abrindo o perfil em um Chromium logado.
 *
 * @param {string} conta
 * @param {object} opts
 * @param {(m:string)=>void} [opts.log]
 * @param {number} [opts.delayMs]  - pausa entre rolagens (padrão 1500)
 * @param {number} [opts.maxScrollsSemNovidade] - quando parar (padrão 6)
 * @param {number} [opts.maxMs] - tempo máximo total (padrão 5 min)
 * @param {boolean} [opts.headless] - padrão true (IG_HEADLESS=0 desliga)
 * @returns {Promise<{conta:string, videos:object[], erros:string[], totalMidias:number}>}
 */
export async function coletarVideosBrowser(conta, opts = {}) {
  const {
    log = () => {},
    delayMs = 1500,
    maxScrollsSemNovidade = 6,
    maxMs = 5 * 60 * 1000,
    headless = process.env.IG_HEADLESS !== '0',
  } = opts;

  const username = normalizarConta(conta);
  const sid = obterSessionId();
  const erros = [];
  if (!sid) {
    throw new Error(
      'Coleta via navegador requer um sessionid. Defina IG_SESSIONID ou crie auth/sessionid.txt (ver README).'
    );
  }

  const midias = new Map(); // shortcode -> node bruto (mantém o mais informativo)
  let respostasVistas = 0;

  log('Abrindo navegador (Chromium)...');
  const browser = await chromium.launch({ headless });
  try {
    const context = await browser.newContext({
      userAgent: USER_AGENT,
      viewport: { width: 1280, height: 900 },
      locale: 'en-US',
    });
    // injeta a sessão logada
    await context.addCookies([
      {
        name: 'sessionid',
        value: sid,
        domain: '.instagram.com',
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'Lax',
      },
    ]);

    const page = await context.newPage();

    // Intercepta TODAS as respostas de dados e extrai mídias.
    page.on('response', async (res) => {
      const url = res.url();
      if (!URLS_DADOS.test(url)) return;
      const ct = res.headers()['content-type'] || '';
      if (!/json/i.test(ct)) return;
      try {
        const json = await res.json();
        const nodes = [];
        coletarNodesMidia(json, nodes);
        if (nodes.length) respostasVistas++;
        for (const n of nodes) {
          const code = n.code || n.shortcode;
          if (!code) continue;
          // mantém o node com mais campos (ex.: o que tem play_count/like_count)
          const anterior = midias.get(code);
          if (!anterior || Object.keys(n).length > Object.keys(anterior).length) {
            midias.set(code, n);
          }
        }
      } catch {
        // resposta não-JSON ou já consumida: ignora
      }
    });

    log(`Navegando para @${username}...`);
    await page.goto(`https://www.instagram.com/${username}/`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    // Detecta perfil inexistente / indisponível.
    await sleep(2500);
    const corpo = (await page.content()).toLowerCase();
    if (
      corpo.includes("sorry, this page isn't available") ||
      corpo.includes('a página não está disponível') ||
      corpo.includes('página não disponível')
    ) {
      throw new Error('Perfil não encontrado ou indisponível.');
    }
    if (corpo.includes('log in') && corpo.includes('password') && midias.size === 0) {
      // pode ser parede de login -> sessão inválida
      log('Aviso: a página pediu login; o sessionid pode ter expirado.');
    }

    // Rola até parar de aparecer mídia nova (ou estourar o tempo).
    const inicio = Date.now();
    let semNovidade = 0;
    let anterior = 0;
    while (semNovidade < maxScrollsSemNovidade && Date.now() - inicio < maxMs) {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await sleep(delayMs);
      // dá um empurrãozinho extra para disparar o carregamento
      await page.evaluate(() => window.scrollBy(0, -300));
      await sleep(250);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

      const atual = midias.size;
      if (atual === anterior) {
        semNovidade++;
      } else {
        semNovidade = 0;
        anterior = atual;
        log(`Coletando... ${atual} mídias até agora.`);
      }
    }
    log(`Rolagem concluída: ${midias.size} mídias capturadas em ${respostasVistas} respostas.`);
  } catch (err) {
    erros.push(`Falha durante a coleta no navegador: ${err.message}`);
    log(erros[erros.length - 1]);
  } finally {
    await browser.close();
  }

  // Converte os nodes em vídeos (descarta fotos), deduplica por shortcode.
  const videos = [];
  const vistos = new Set();
  for (const node of midias.values()) {
    const v = nodeParaVideo(node);
    if (v && v.shortcode && !vistos.has(v.shortcode)) {
      vistos.add(v.shortcode);
      videos.push(v);
    }
  }

  return { conta: username, videos, erros, totalMidias: midias.size };
}
