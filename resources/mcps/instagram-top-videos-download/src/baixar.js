// Lógica central: a partir do caminho de um CSV de vídeos de uma conta,
// ordena pelos mais curtidos e baixa os N vídeos mais curtidos.
//
// O caminho do CSV é flexível (qualquer pasta). A conta é identificada pela
// pasta que contém o CSV (ex.: .../videos/<conta>/lista.csv -> conta "<conta>").
// Os vídeos baixados são salvos nessa mesma pasta da conta, com nome
// "<ordem>_<shortcode>.mp4" (o mais curtido recebe 1).

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { lerCsv, curtidasDe, shortcodeDe, tipoDe } from './csv.js';
import { resolverEBaixar } from './instagram.js';

// Apenas Reels/Clips contam: anúncios (ad), feed e igtv são ignorados na
// ordenação e no download.
const TIPOS_PERMITIDOS = new Set(['clips', 'reels']);

/** Descobre o nome da conta a partir da pasta que contém o CSV. */
export function contaDoCsv(caminhoCsv) {
  return path.basename(path.dirname(path.resolve(caminhoCsv)));
}

/**
 * Baixa os vídeos mais curtidos descritos no CSV.
 *
 * @param {string} caminhoCsv  Caminho (flexível) do CSV com a lista de vídeos.
 * @param {number} quantidade  Quantos vídeos baixar (a partir do mais curtido).
 * @param {object} [opts]
 * @param {(msg: string) => void} [opts.log]  Função de log (vai para stderr).
 * @param {boolean} [opts.sobrescrever]  Rebaixar mesmo se o arquivo já existir.
 */
export async function baixarTopVideos(caminhoCsv, quantidade, opts = {}) {
  const log = opts.log || (() => {});
  const csvAbs = path.resolve(caminhoCsv);

  const linhas = await lerCsv(csvAbs);
  if (!linhas.length) {
    throw new Error(`CSV vazio ou sem linhas de dados: ${csvAbs}`);
  }

  const conta = contaDoCsv(csvAbs);
  const pastaConta = path.dirname(csvAbs);
  await fs.mkdir(pastaConta, { recursive: true });

  // Considera apenas Reels/Clips; ordena por curtidas (desc), ignorando views.
  const ordenados = linhas
    .map((linha) => ({
      shortcode: shortcodeDe(linha),
      curtidas: curtidasDe(linha),
      tipo: tipoDe(linha),
    }))
    .filter((v) => v.shortcode && TIPOS_PERMITIDOS.has(v.tipo))
    .sort((a, b) => b.curtidas - a.curtidas);

  const alvo = Math.max(0, Math.floor(Number(quantidade) || 0));
  const selecionados = ordenados.slice(0, alvo);

  log(
    `Conta @${conta}: ${ordenados.length} vídeos no CSV; ` +
      `baixando os ${selecionados.length} mais curtidos.`
  );

  const baixados = [];
  const erros = [];

  for (let i = 0; i < selecionados.length; i++) {
    const ordem = i + 1; // 1 = mais curtido
    const { shortcode, curtidas } = selecionados[i];
    const nomeArquivo = `${ordem}_${shortcode}.mp4`;
    const destino = path.join(pastaConta, nomeArquivo);

    try {
      if (!opts.sobrescrever) {
        const existente = await fs.stat(destino).catch(() => null);
        if (existente && existente.size > 0) {
          log(`[${ordem}] ${shortcode}: já existe, pulando.`);
          baixados.push({ ordem, shortcode, curtidas, arquivo: destino, bytes: existente.size, pulado: true });
          continue;
        }
      }

      log(`[${ordem}] ${shortcode} (${curtidas} curtidas): resolvendo e baixando...`);
      const bytes = await resolverEBaixar(shortcode, destino);
      log(`[${ordem}] ${shortcode}: OK (${(bytes / 1024 / 1024).toFixed(2)} MB) -> ${nomeArquivo}`);
      baixados.push({ ordem, shortcode, curtidas, arquivo: destino, bytes });
    } catch (err) {
      // Erro de acesso/download: ignora e prossegue.
      log(`[${ordem}] ${shortcode}: FALHOU (${err.message}) — ignorando.`);
      erros.push({ ordem, shortcode, erro: err.message });
    }
  }

  return {
    conta,
    csv: csvAbs,
    pasta: pastaConta,
    solicitados: alvo,
    totalNoCsv: ordenados.length,
    baixados,
    erros,
  };
}
