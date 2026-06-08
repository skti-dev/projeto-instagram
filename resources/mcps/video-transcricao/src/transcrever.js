// Lógica central da transcrição.
//
// Recebe um caminho (vídeo único ou pasta) e, para cada vídeo:
//   1. Pula se já houver transcrição (.txt) — a menos que `forcar` seja true.
//   2. Extrai o áudio (mono 16 kHz, otimizado para fala) num arquivo temporário.
//   3. Se o áudio passar do limite da API, divide em pedaços por tempo.
//   4. Transcreve (cada pedaço) via OpenAI e junta o texto.
//   5. Salva o texto limpo em um .txt ao lado do vídeo (sem cabeçalho/metadados).
//   6. Limpa os arquivos temporários.
//
// Erro em um vídeo específico é registrado e IGNORADO; os demais continuam.

import { promises as fs } from 'node:fs';
import { obterConfig } from './config.js';
import { criarCliente, transcreverAudio } from './openai.js';
import {
  criarPastaTemp,
  limparPastaTemp,
  extrairAudio,
  dividirSeNecessario,
} from './audio.js';
import {
  descobrirVideos,
  caminhoTranscricao,
  jaTranscrito,
} from './videos.js';

/**
 * @param {string} alvo  Caminho do vídeo ou da pasta de vídeos.
 * @param {object} [opts]
 * @param {boolean} [opts.recursivo]  Varrer subpastas quando `alvo` é pasta.
 * @param {boolean} [opts.forcar]     Refazer mesmo se já houver transcrição.
 * @param {string}  [opts.idioma]     Código de idioma (ex.: "pt"), opcional.
 * @param {(msg: string) => void} [opts.log]  Log (vai para stderr).
 */
export async function transcrever(alvo, opts = {}) {
  const log = opts.log || (() => {});

  // Valida a chave da OpenAI logo no início (mensagem clara se faltar).
  const { apiKey, modelo } = obterConfig();
  const cliente = criarCliente(apiKey);

  const { pasta, raiz, videos } = await descobrirVideos(alvo, {
    recursivo: opts.recursivo,
  });

  if (!videos.length) {
    log(`Nenhum vídeo encontrado em: ${raiz}`);
    return {
      alvo: raiz,
      pasta,
      modelo,
      total: 0,
      transcritos: [],
      pulados: [],
      erros: [],
    };
  }

  log(
    `${videos.length} vídeo(s) ${pasta ? `na pasta ${raiz}` : 'para transcrever'}` +
      ` — modelo ${modelo}.`
  );

  const transcritos = [];
  const pulados = [];
  const erros = [];

  for (let i = 0; i < videos.length; i++) {
    const video = videos[i];
    const rotulo = `[${i + 1}/${videos.length}] ${nomeCurto(video)}`;
    const destinoTxt = caminhoTranscricao(video);

    try {
      if (!opts.forcar && (await jaTranscrito(video))) {
        log(`${rotulo}: já transcrito, pulando.`);
        pulados.push({ video, transcricao: destinoTxt });
        continue;
      }

      log(`${rotulo}: extraindo áudio...`);
      const texto = await transcreverUmVideo(cliente, video, {
        modelo,
        idioma: opts.idioma,
        log: (m) => log(`${rotulo}: ${m}`),
      });

      await fs.writeFile(destinoTxt, texto + '\n', 'utf8');
      log(`${rotulo}: OK -> ${nomeCurto(destinoTxt)} (${texto.length} caracteres).`);
      transcritos.push({ video, transcricao: destinoTxt, caracteres: texto.length });
    } catch (err) {
      // Falha em um vídeo não trava o processo: registra e segue.
      log(`${rotulo}: FALHOU (${err.message}) — ignorando.`);
      erros.push({ video, erro: err.message });
    }
  }

  return {
    alvo: raiz,
    pasta,
    modelo,
    total: videos.length,
    transcritos,
    pulados,
    erros,
  };
}

/** Faz todo o ciclo de áudio + transcrição de um único vídeo. */
async function transcreverUmVideo(cliente, video, opts) {
  const log = opts.log || (() => {});
  const pastaTemp = await criarPastaTemp();
  try {
    const audio = await extrairAudio(video, pastaTemp);
    const pedacos = await dividirSeNecessario(audio, pastaTemp);

    if (pedacos.length > 1) {
      log(`áudio grande — dividido em ${pedacos.length} pedaço(s).`);
    }

    const partes = [];
    for (let p = 0; p < pedacos.length; p++) {
      if (pedacos.length > 1) log(`transcrevendo pedaço ${p + 1}/${pedacos.length}...`);
      const trecho = await transcreverAudio(cliente, pedacos[p], {
        modelo: opts.modelo,
        idioma: opts.idioma,
      });
      if (trecho) partes.push(trecho);
    }

    return partes.join(' ').replace(/\s+\n/g, '\n').trim();
  } finally {
    await limparPastaTemp(pastaTemp);
  }
}

function nomeCurto(caminho) {
  const partes = caminho.split(/[\\/]/);
  return partes.slice(-2).join('/');
}
