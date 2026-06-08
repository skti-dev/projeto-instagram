// Constantes e helpers compartilhados pelos dois métodos de coleta.
// Fonte única para evitar duplicação entre http.js, navegador.js e diagnostico.js.

export const APP_ID = '936619743392459'; // app id público do site instagram.com (não é credencial de usuário)
export const ASBD_ID = '129477'; // header público enviado pelo cliente web

export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36';

/** Normaliza o nome da conta: remove @, espaços e barras, e passa para minúsculas. */
export function normalizarConta(conta) {
  return String(conta || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

/**
 * Converte um "node" de mídia do Instagram em uma linha de vídeo, ou null se a
 * mídia não for um vídeo. Captura visualizações, curtidas e infos básicas.
 * Funciona com os formatos GraphQL antigo (shortcode/taken_at_timestamp/
 * edge_media_preview_like) e novo/REST (code/taken_at/like_count/play_count).
 */
export function nodeParaVideo(node) {
  if (!node) return null;

  const ehVideo =
    node.is_video === true ||
    node.media_type === 2 ||
    node.product_type === 'clips' ||
    node.product_type === 'igtv' ||
    Array.isArray(node.video_versions) ||
    node.video_duration != null ||
    node.play_count != null ||
    node.ig_play_count != null ||
    node.video_view_count != null;
  if (!ehVideo) return null;

  const shortcode = node.shortcode || node.code || '';
  const timestamp = node.taken_at_timestamp ?? node.taken_at ?? null;

  const visualizacoes =
    node.video_view_count ??
    node.video_play_count ??
    node.play_count ??
    node.ig_play_count ??
    node.view_count ??
    '';

  const curtidas =
    node.edge_media_preview_like?.count ??
    node.edge_liked_by?.count ??
    node.like_count ??
    '';

  const legenda =
    node.edge_media_to_caption?.edges?.[0]?.node?.text ??
    node.caption?.text ??
    '';

  const tipo = node.product_type || 'video';
  const segmento = tipo === 'clips' ? 'reel' : tipo === 'igtv' ? 'tv' : 'p';

  return {
    shortcode,
    tipo,
    url: shortcode ? `https://www.instagram.com/${segmento}/${shortcode}/` : '',
    timestamp,
    data_publicacao: timestamp ? new Date(timestamp * 1000).toISOString() : '',
    visualizacoes,
    curtidas,
    duracao_seg: node.video_duration ?? '',
    legenda: legenda.replace(/\r?\n/g, ' ').trim(),
  };
}
