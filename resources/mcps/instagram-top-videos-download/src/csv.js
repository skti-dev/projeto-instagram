// Leitura do CSV de vídeos gerado pelo MCP `instagram-lista-videos`.
//
// O parser entende campos entre aspas (RFC 4180) e devolve uma lista de objetos
// cujas chaves são as colunas do cabeçalho. As colunas relevantes para este MCP
// são `shortcode` (o "ID" do vídeo) e `curtidas` (quantidade de curtidas).

import { promises as fs } from 'node:fs';

/** Faz o parse de um texto CSV (com campos entre aspas) em array de objetos. */
export function parseCsv(texto) {
  if (!texto || !texto.trim()) return [];

  const registros = [];
  let campos = [];
  let campo = '';
  let dentroAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (dentroAspas) {
      if (ch === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          dentroAspas = false;
        }
      } else {
        campo += ch;
      }
    } else if (ch === '"') {
      dentroAspas = true;
    } else if (ch === ',') {
      campos.push(campo);
      campo = '';
    } else if (ch === '\n') {
      campos.push(campo);
      registros.push(campos);
      campos = [];
      campo = '';
    } else if (ch === '\r') {
      // ignora; o \n trata a quebra
    } else {
      campo += ch;
    }
  }
  if (campo !== '' || campos.length) {
    campos.push(campo);
    registros.push(campos);
  }

  if (!registros.length) return [];
  const cabecalho = registros[0].map((c) => c.trim());
  return registros.slice(1).map((cols) => {
    const obj = {};
    cabecalho.forEach((nome, idx) => {
      obj[nome] = cols[idx] ?? '';
    });
    return obj;
  });
}

/** Lê e faz o parse do CSV no caminho informado. */
export async function lerCsv(caminho) {
  const texto = await fs.readFile(caminho, 'utf8');
  return parseCsv(texto);
}

/**
 * Extrai o número de curtidas de uma linha do CSV de forma tolerante a nomes de
 * coluna (`curtidas` em pt-BR, ou `likes`). Valores vazios viram 0.
 */
export function curtidasDe(linha) {
  const bruto =
    linha.curtidas ?? linha.likes ?? linha.Curtidas ?? linha.Likes ?? '';
  const n = Number(String(bruto).replace(/[^\d-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** Extrai o shortcode de uma linha do CSV. */
export function shortcodeDe(linha) {
  return String(linha.shortcode ?? linha.Shortcode ?? '').trim();
}

/** Extrai o tipo da mídia (ex.: clips, ad, feed, igtv) em minúsculas. */
export function tipoDe(linha) {
  return String(linha.tipo ?? linha.Tipo ?? '').trim().toLowerCase();
}
