// Transcrição via API da OpenAI.
//
// Envia um arquivo de áudio e devolve apenas o texto falado (response_format
// "text" -> o SDK retorna a string crua, sem metadados).

import { createReadStream } from 'node:fs';
import OpenAI from 'openai';

/** Cria o cliente da OpenAI a partir da chave. */
export function criarCliente(apiKey) {
  return new OpenAI({ apiKey });
}

/**
 * Transcreve um único arquivo de áudio.
 *
 * @param {OpenAI} cliente
 * @param {string} caminhoAudio
 * @param {object} [opts]
 * @param {string} [opts.modelo]   Modelo de transcrição (padrão whisper-1).
 * @param {string} [opts.idioma]   Código ISO-639-1 (ex.: "pt"), opcional.
 * @returns {Promise<string>} texto transcrito (limpo).
 */
export async function transcreverAudio(cliente, caminhoAudio, opts = {}) {
  const params = {
    file: createReadStream(caminhoAudio),
    model: opts.modelo || 'whisper-1',
    response_format: 'text',
  };
  if (opts.idioma) params.language = opts.idioma;

  const resposta = await cliente.audio.transcriptions.create(params);

  // Com response_format "text", a resposta já é a string. Por segurança,
  // tratamos também o caso de vir um objeto { text }.
  const texto = typeof resposta === 'string' ? resposta : resposta?.text ?? '';
  return String(texto).trim();
}
