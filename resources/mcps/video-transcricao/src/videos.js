// Descoberta de vídeos e regras de arquivo de transcrição.
//
// - Reconhece os arquivos de vídeo por extensão.
// - O arquivo de transcrição de um vídeo é o MESMO caminho, trocando a
//   extensão por ".txt" (fica ao lado do vídeo, na mesma pasta).
// - "Já transcrito" = existe o .txt correspondente e ele não está vazio.

import { promises as fs } from 'node:fs';
import path from 'node:path';

// Extensões de vídeo reconhecidas (minúsculas, com ponto).
export const EXTENSOES_VIDEO = new Set([
  '.mp4',
  '.mov',
  '.mkv',
  '.avi',
  '.webm',
  '.m4v',
  '.flv',
  '.wmv',
  '.mpeg',
  '.mpg',
  '.m2ts',
  '.ts',
  '.3gp',
]);

/** Indica se um caminho aparenta ser um arquivo de vídeo (pela extensão). */
export function ehVideo(caminho) {
  return EXTENSOES_VIDEO.has(path.extname(caminho).toLowerCase());
}

/** Caminho do arquivo de transcrição (.txt) ao lado do vídeo. */
export function caminhoTranscricao(caminhoVideo) {
  const ext = path.extname(caminhoVideo);
  return caminhoVideo.slice(0, caminhoVideo.length - ext.length) + '.txt';
}

/** Já existe transcrição válida (arquivo .txt presente e não vazio)? */
export async function jaTranscrito(caminhoVideo) {
  const txt = caminhoTranscricao(caminhoVideo);
  const info = await fs.stat(txt).catch(() => null);
  return Boolean(info && info.isFile() && info.size > 0);
}

/**
 * Resolve a lista de vídeos a partir de um caminho que pode ser:
 *  - um arquivo de vídeo único; ou
 *  - uma pasta (lista os vídeos contidos nela).
 *
 * @param {string} alvo  Caminho do vídeo ou da pasta.
 * @param {object} [opts]
 * @param {boolean} [opts.recursivo]  Ao apontar para pasta, varre subpastas.
 * @returns {Promise<{ pasta: boolean, raiz: string, videos: string[] }>}
 */
export async function descobrirVideos(alvo, opts = {}) {
  const abs = path.resolve(alvo);
  const info = await fs.stat(abs).catch(() => null);

  if (!info) {
    throw new Error(`Caminho não encontrado: ${abs}`);
  }

  if (info.isFile()) {
    if (!ehVideo(abs)) {
      throw new Error(
        `O arquivo não parece ser um vídeo suportado: ${abs}\n` +
          `Extensões aceitas: ${[...EXTENSOES_VIDEO].join(', ')}`
      );
    }
    return { pasta: false, raiz: path.dirname(abs), videos: [abs] };
  }

  // É uma pasta: lista os vídeos existentes nela (e subpastas, se recursivo).
  const videos = await listarVideosDaPasta(abs, Boolean(opts.recursivo));
  videos.sort((a, b) => a.localeCompare(b, 'pt'));
  return { pasta: true, raiz: abs, videos };
}

async function listarVideosDaPasta(pasta, recursivo) {
  const encontrados = [];
  const entradas = await fs.readdir(pasta, { withFileTypes: true });

  for (const entrada of entradas) {
    const completo = path.join(pasta, entrada.name);
    if (entrada.isDirectory()) {
      if (recursivo) {
        encontrados.push(...(await listarVideosDaPasta(completo, true)));
      }
    } else if (entrada.isFile() && ehVideo(completo)) {
      encontrados.push(completo);
    }
  }

  return encontrados;
}
