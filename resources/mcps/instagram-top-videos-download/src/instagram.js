// Resolução e download de vídeos do Instagram a partir do shortcode, usando
// apenas o GraphQL público (web) — sem login, cookies ou tokens.
//
// Estratégia: GET em https://www.instagram.com/graphql/query com
// doc_id=10015901848480474 e variables={"shortcode":"<shortcode>"}, enviando
// headers de navegador (inclui x-ig-app-id). A URL do arquivo .mp4 está em
// data.xdt_shortcode_media.video_url.

import { promises as fs, createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const GRAPHQL_URL = 'https://www.instagram.com/graphql/query';
const DOC_ID = '10015901848480474';
const IG_APP_ID = '936619743392459';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/** Headers de navegador para as requisições. */
function headersNavegador(extra = {}) {
  return {
    'User-Agent': USER_AGENT,
    'x-ig-app-id': IG_APP_ID,
    Accept: '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Sec-Fetch-Site': 'same-origin',
    ...extra,
  };
}

/**
 * Consulta o GraphQL público e devolve a video_url do shortcode.
 * Lança erro se a resposta não trouxer um vídeo.
 */
export async function resolverVideoUrl(shortcode) {
  const params = new URLSearchParams({
    doc_id: DOC_ID,
    variables: JSON.stringify({ shortcode }),
  });
  const url = `${GRAPHQL_URL}?${params.toString()}`;

  const resp = await fetch(url, {
    method: 'GET',
    headers: headersNavegador({ Referer: 'https://www.instagram.com/' }),
  });

  if (!resp.ok) {
    throw new Error(`GraphQL respondeu HTTP ${resp.status}`);
  }

  const json = await resp.json();
  const media = json?.data?.xdt_shortcode_media;
  if (!media) {
    throw new Error('Resposta sem xdt_shortcode_media (vídeo indisponível?)');
  }
  const videoUrl = media.video_url;
  if (!videoUrl) {
    throw new Error('Mídia sem video_url (provavelmente não é um vídeo)');
  }
  return videoUrl;
}

/** Baixa a URL para o caminho de destino, gravando em disco via stream. */
export async function baixarArquivo(videoUrl, destino) {
  const resp = await fetch(videoUrl, {
    method: 'GET',
    headers: headersNavegador({ Referer: 'https://www.instagram.com/' }),
  });

  if (!resp.ok || !resp.body) {
    throw new Error(`Download respondeu HTTP ${resp.status}`);
  }

  await pipeline(Readable.fromWeb(resp.body), createWriteStream(destino));

  // Sanidade: arquivo não pode estar vazio.
  const { size } = await fs.stat(destino);
  if (size === 0) {
    await fs.rm(destino, { force: true });
    throw new Error('Arquivo baixado ficou vazio');
  }
  return size;
}

/** Resolve e baixa um vídeo a partir do shortcode. Retorna o tamanho em bytes. */
export async function resolverEBaixar(shortcode, destino) {
  const videoUrl = await resolverVideoUrl(shortcode);
  return baixarArquivo(videoUrl, destino);
}
