// Extração de áudio portável usando o ffmpeg/ffprobe embutidos (binários
// estáticos vindos via npm — não dependem de nada instalado na máquina).
//
// Objetivo: gerar o MENOR áudio possível sem perder a clareza da fala.
//   - 1 canal (mono): voz não precisa de estéreo.
//   - 16 kHz: taxa suficiente para fala (modelos de transcrição usam ~16 kHz).
//   - Opus a 16 kbps (otimizado para voz): excelente inteligibilidade num
//     tamanho minúsculo. Se o build do ffmpeg não tiver libopus, caímos para
//     MP3 mono — ambos os formatos são aceitos pela API da OpenAI.
//
// Quando o áudio extraído ultrapassa o limite de tamanho da API, dividimos o
// áudio em pedaços por tempo (cada pedaço abaixo do limite) e transcrevemos
// cada pedaço, juntando o texto no final.

import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';

const ffprobePath = ffprobeStatic.path;

// Limite da API da OpenAI por arquivo (25 MB). Usamos uma margem de segurança
// para nunca chegar perto do limite.
export const LIMITE_API_BYTES = 25 * 1024 * 1024;
const LIMITE_SEGURO_BYTES = 24 * 1024 * 1024;

/** Executa um binário capturando stderr; rejeita com a saída em caso de erro. */
function executar(bin, args) {
  return new Promise((resolve, reject) => {
    if (!bin) {
      reject(new Error('Binário do ffmpeg/ffprobe não encontrado (dependência não instalada?).'));
      return;
    }
    const proc = spawn(bin, args, { windowsHide: true });
    let stderr = '';
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve(stderr);
      else reject(new Error(`${path.basename(bin)} saiu com código ${code}:\n${stderr.slice(-1500)}`));
    });
  });
}

/** Cria uma pasta temporária exclusiva para o trabalho de um vídeo. */
export async function criarPastaTemp() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'transcricao-'));
}

/** Remove uma pasta temporária e tudo dentro dela (silencioso). */
export async function limparPastaTemp(pasta) {
  if (!pasta) return;
  await fs.rm(pasta, { recursive: true, force: true }).catch(() => {});
}

/**
 * Extrai o áudio de um vídeo para um arquivo pequeno otimizado para fala.
 * Tenta Opus (menor) e cai para MP3 se o codec não estiver disponível.
 *
 * @returns {Promise<string>} caminho do arquivo de áudio gerado.
 */
export async function extrairAudio(caminhoVideo, pastaTemp) {
  const opus = path.join(pastaTemp, 'audio.ogg');
  try {
    await executar(ffmpegPath, [
      '-y',
      '-i', caminhoVideo,
      '-vn', // sem vídeo
      '-ac', '1', // mono
      '-ar', '16000', // 16 kHz
      '-c:a', 'libopus',
      '-b:a', '16k',
      '-application', 'voip', // perfil otimizado para voz
      opus,
    ]);
    return opus;
  } catch (err) {
    // Fallback: MP3 mono (libmp3lame está presente em praticamente todo build).
    const mp3 = path.join(pastaTemp, 'audio.mp3');
    await executar(ffmpegPath, [
      '-y',
      '-i', caminhoVideo,
      '-vn',
      '-ac', '1',
      '-ar', '16000',
      '-c:a', 'libmp3lame',
      '-b:a', '32k',
      mp3,
    ]);
    return mp3;
  }
}

/** Duração do áudio em segundos (via ffprobe). */
export async function duracaoSegundos(caminhoAudio) {
  const saida = await executar(ffprobePath, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    caminhoAudio,
  ]);
  const segundos = parseFloat(String(saida).trim());
  return Number.isFinite(segundos) ? segundos : 0;
}

/**
 * Garante que o áudio caiba no limite da API. Se já couber, devolve o próprio
 * arquivo. Caso contrário, divide em pedaços por tempo, cada um abaixo do
 * limite seguro, e devolve a lista de pedaços em ordem.
 *
 * @returns {Promise<string[]>} lista de caminhos de áudio (1 ou mais).
 */
export async function dividirSeNecessario(caminhoAudio, pastaTemp) {
  const info = await fs.stat(caminhoAudio);
  if (info.size <= LIMITE_SEGURO_BYTES) {
    return [caminhoAudio];
  }

  const duracao = await duracaoSegundos(caminhoAudio);
  if (!duracao) {
    // Sem duração confiável: tenta enviar inteiro (a API decidirá).
    return [caminhoAudio];
  }

  // bytes por segundo aproximado -> quantos segundos cabem no limite seguro.
  const bytesPorSegundo = info.size / duracao;
  let segPorPedaco = Math.floor(LIMITE_SEGURO_BYTES / bytesPorSegundo);
  // Pelo menos 30 s por pedaço para não fragmentar demais.
  segPorPedaco = Math.max(30, segPorPedaco);

  const ext = path.extname(caminhoAudio);
  const padrao = path.join(pastaTemp, `pedaco_%03d${ext}`);

  // Divide sem recodificar (-c copy): rápido e sem perda adicional.
  await executar(ffmpegPath, [
    '-y',
    '-i', caminhoAudio,
    '-f', 'segment',
    '-segment_time', String(segPorPedaco),
    '-c', 'copy',
    padrao,
  ]);

  const arquivos = (await fs.readdir(pastaTemp))
    .filter((n) => n.startsWith('pedaco_') && n.endsWith(ext))
    .sort()
    .map((n) => path.join(pastaTemp, n));

  return arquivos.length ? arquivos : [caminhoAudio];
}
