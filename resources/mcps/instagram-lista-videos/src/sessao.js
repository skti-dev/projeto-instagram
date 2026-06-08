// Resolução do sessionid — fonte única usada pelos dois métodos e pelo diagnóstico.
//
// O sessionid (opcional para o método http, obrigatório para o método browser)
// é lido, nesta ordem, de:
//   1. variável de ambiente IG_SESSIONID
//   2. arquivo local  auth/sessionid.txt  (na pasta do MCP; está no .gitignore)
//
// O valor nunca é logado nem gravado em lugar nenhum pelo código.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ARQUIVO_SESSAO = path.join(__dirname, '..', 'auth', 'sessionid.txt');

let _cache;

/** Retorna o sessionid resolvido (string) ou null se não houver. */
export function obterSessionId() {
  if (_cache !== undefined) return _cache;
  let valor = (process.env.IG_SESSIONID || '').trim();
  if (!valor) {
    try {
      valor = readFileSync(ARQUIVO_SESSAO, 'utf8').trim();
    } catch {
      valor = '';
    }
  }
  // Aceita tanto "sessionid=XYZ" quanto só "XYZ".
  const m = valor.match(/sessionid=([^;]+)/i);
  if (m) valor = m[1].trim();
  _cache = valor || null;
  return _cache;
}

/** Indica se há uma sessão autenticada (sessionid) disponível. */
export function usandoSessionId() {
  return Boolean(obterSessionId());
}
