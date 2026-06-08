// Orquestra a coleta completa: busca os vídeos, mescla com o CSV existente,
// ordena (mais novo -> mais antigo) e grava em resources/videos/<conta>/lista.csv.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizarConta } from './comum.js';
import { usandoSessionId } from './sessao.js';
import { coletarVideosHttp } from './coleta/http.js';
import { coletarVideosBrowser } from './coleta/navegador.js';
import { lerCsv, mesclar, salvarCsv } from './csv.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// src -> instagram-lista-videos -> mcps -> resources -> raiz do projeto
const RAIZ_PROJETO = path.resolve(__dirname, '..', '..', '..', '..');

/** Caminho do CSV de saída para uma conta. */
export function caminhoSaida(conta) {
  const username = normalizarConta(conta);
  const base = process.env.INSTAGRAM_MCP_OUTPUT_DIR
    ? path.resolve(process.env.INSTAGRAM_MCP_OUTPUT_DIR)
    : path.join(RAIZ_PROJETO, 'resources', 'videos');
  return path.join(base, username, 'lista.csv');
}

/**
 * Executa a coleta e atualiza o CSV.
 *
 * @param {string} conta
 * @param {object} [opts]
 * @param {(msg:string)=>void} [opts.log]
 * @param {number} [opts.delayMs]
 * @param {number} [opts.maxPaginas]
 * @param {'auto'|'browser'|'http'} [opts.metodo] - como coletar (padrão 'auto')
 * @returns {Promise<{conta:string, arquivo:string, novos:number, totalNoArquivo:number, totalMidias:number, erros:string[], metodo:string}>}
 */
export async function coletarESalvar(conta, opts = {}) {
  const { log = () => {} } = opts;
  const username = normalizarConta(conta);
  if (!username) {
    throw new Error('Informe o nome da conta do Instagram.');
  }

  const arquivo = caminhoSaida(username);

  // Escolha do método:
  //   'browser' -> Chromium logado (robusto; requer sessionid)
  //   'http'    -> requisições diretas (sem dependência; costuma cair em 429)
  //   'auto'    -> browser se houver sessionid, senão http
  let metodo = opts.metodo || 'auto';
  if (metodo === 'auto') metodo = usandoSessionId() ? 'browser' : 'http';

  log(`Método de coleta: ${metodo}.`);
  const { videos, erros, totalMidias } =
    metodo === 'browser'
      ? await coletarVideosBrowser(username, opts)
      : await coletarVideosHttp(username, opts);

  const existentes = await lerCsv(arquivo);
  const conhecidos = new Set(existentes.map((v) => v.shortcode));
  const novos = videos.filter((v) => !conhecidos.has(v.shortcode)).length;

  const mesclados = mesclar(existentes, videos);
  await salvarCsv(arquivo, mesclados);

  log(
    `Salvo: ${arquivo} (${mesclados.length} vídeos no total, ${novos} novos nesta execução).`
  );

  return {
    conta: username,
    arquivo,
    novos,
    totalNoArquivo: mesclados.length,
    totalMidias,
    erros,
    metodo,
  };
}
