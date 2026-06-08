// Carrega a configuração do MCP a partir de um arquivo .env.
//
// Procuramos o .env em dois lugares (determinísticos a partir da localização
// deste arquivo), nesta ordem de prioridade:
//   1. A pasta do próprio MCP (resources/mcps/video-transcricao/.env)
//   2. A raiz do projeto (onde fica o .mcp.json)
//
// O primeiro que existir define as variáveis; o ambiente já definido nunca é
// sobrescrito. A chave da OpenAI é obrigatória; se faltar, devolvemos um erro
// com uma mensagem clara explicando exatamente o que fazer.

import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// src -> video-transcricao (pasta do MCP) -> ... -> RAIZ do projeto.
export const PASTA_MCP = path.resolve(__dirname, '..');
export const RAIZ_PROJETO = path.resolve(__dirname, '..', '..', '..', '..');

// Locais onde procuramos o .env, em ordem de prioridade.
const LOCAIS_ENV = [
  path.join(PASTA_MCP, '.env'),
  path.join(RAIZ_PROJETO, '.env'),
];

// O primeiro .env existente é o usado (para mensagens de erro também).
export const CAMINHO_ENV = LOCAIS_ENV.find((p) => existsSync(p)) || LOCAIS_ENV[0];

// Carrega cada .env encontrado (não sobrescreve variáveis já no ambiente,
// então o primeiro da lista — pasta do MCP — tem prioridade).
for (const local of LOCAIS_ENV) {
  if (existsSync(local)) dotenv.config({ path: local });
}

/**
 * Lê e valida a configuração necessária para a transcrição.
 *
 * @returns {{ apiKey: string, modelo: string }}
 * @throws {Error} mensagem clara caso a chave da OpenAI não esteja configurada.
 */
export function obterConfig() {
  // Aceita OPENAI_API_KEY (padrão) ou OPENAI_KEY (alternativo).
  const apiKey = (process.env.OPENAI_API_KEY || process.env.OPENAI_KEY || '').trim();

  if (!apiKey) {
    throw new Error(
      'A chave da OpenAI não está configurada.\n\n' +
        `Crie (ou edite) o arquivo .env:\n  ${CAMINHO_ENV}\n\n` +
        'e adicione a linha:\n  OPENAI_API_KEY=sk-suachaveaqui\n' +
        '(o nome OPENAI_KEY também é aceito)\n\n' +
        'Depois rode a transcrição novamente.'
    );
  }

  // Modelo de transcrição (configurável). Padrão: whisper-1 (amplo suporte e
  // limite de 25 MB por arquivo). Aceita também gpt-4o-transcribe etc.
  const modelo = (process.env.OPENAI_TRANSCRICAO_MODELO || 'whisper-1').trim();

  return { apiKey, modelo };
}
