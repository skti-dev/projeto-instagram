// Leitura, escrita e mesclagem do CSV de vídeos.
//
// O CSV é ordenado do vídeo mais novo para o mais antigo (por timestamp de
// publicação). Em re-execuções, mesclamos por shortcode: vídeos já existentes
// têm seus números (views/likes) atualizados e os novos são inseridos; como a
// ordenação é refeita por data, os mais recentes ficam naturalmente no topo.

import { promises as fs } from 'node:fs';
import path from 'node:path';

// Ordem das colunas do arquivo.
export const COLUNAS = [
  'shortcode',
  'tipo',
  'url',
  'data_publicacao',
  'timestamp',
  'visualizacoes',
  'curtidas',
  'duracao_seg',
  'legenda',
];

/** Escapa um valor para CSV (RFC 4180): aspas duplas quando necessário. */
function escaparCampo(valor) {
  const s = valor === null || valor === undefined ? '' : String(valor);
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

/** Serializa uma lista de objetos em texto CSV. */
export function paraCsv(linhas) {
  const cabecalho = COLUNAS.join(',');
  const corpo = linhas.map((linha) =>
    COLUNAS.map((c) => escaparCampo(linha[c])).join(',')
  );
  return [cabecalho, ...corpo].join('\r\n') + '\r\n';
}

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
  // último campo/registro sem quebra final
  if (campo !== '' || campos.length) {
    campos.push(campo);
    registros.push(campos);
  }

  if (!registros.length) return [];
  const cabecalho = registros[0];
  return registros.slice(1).map((cols) => {
    const obj = {};
    cabecalho.forEach((nome, idx) => {
      obj[nome] = cols[idx] ?? '';
    });
    return obj;
  });
}

/** Lê o CSV existente, se houver. Retorna array (vazio se não existir). */
export async function lerCsv(caminho) {
  try {
    const texto = await fs.readFile(caminho, 'utf8');
    return parseCsv(texto);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

/**
 * Mescla vídeos novos com os já existentes no arquivo e ordena do mais novo
 * para o mais antigo. Os novos sobrescrevem os antigos (atualiza views/likes),
 * mas vídeos que só existem no arquivo antigo são preservados (caso alguma
 * página tenha falhado nesta execução).
 */
export function mesclar(existentes, novos) {
  const porShortcode = new Map();
  for (const v of existentes) {
    if (v.shortcode) porShortcode.set(v.shortcode, v);
  }
  for (const v of novos) {
    if (!v.shortcode) continue;
    const anterior = porShortcode.get(v.shortcode) || {};
    porShortcode.set(v.shortcode, { ...anterior, ...v });
  }

  const todos = [...porShortcode.values()];
  todos.sort((a, b) => {
    const ta = Number(a.timestamp) || 0;
    const tb = Number(b.timestamp) || 0;
    return tb - ta; // decrescente: mais novo primeiro
  });
  return todos;
}

/** Grava o CSV (cria a pasta se necessário). */
export async function salvarCsv(caminho, linhas) {
  await fs.mkdir(path.dirname(caminho), { recursive: true });
  await fs.writeFile(caminho, paraCsv(linhas), 'utf8');
}
