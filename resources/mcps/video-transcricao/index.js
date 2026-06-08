#!/usr/bin/env node
// Servidor MCP (Model Context Protocol) - transporte stdio.
//
// Expõe uma ferramenta que recebe um caminho (um arquivo de vídeo OU uma pasta
// inteira de vídeos) e gera, para cada vídeo, a transcrição do texto falado.
// A transcrição é salva num .txt limpo (só o texto, sem cabeçalho/metadados)
// ao lado do próprio vídeo. Usa a API da OpenAI; o áudio é extraído antes do
// envio com o ffmpeg embutido (portável, sem instalar nada na máquina).

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { transcrever } from './src/transcrever.js';

const server = new McpServer({
  name: 'video-transcricao',
  version: '1.0.0',
});

server.registerTool(
  'transcrever_videos',
  {
    title: 'Transcrever vídeo(s) para texto',
    description:
      'Gera a transcrição do texto falado de vídeos usando a API da OpenAI. ' +
      'O parâmetro "caminho" pode apontar para UM arquivo de vídeo ou para uma ' +
      'PASTA inteira (todos os vídeos contidos nela). Para cada vídeo, o áudio ' +
      'é extraído de forma portável (ffmpeg embutido, mono 16 kHz otimizado ' +
      'para fala) antes do envio; se o áudio passar do limite da API, ele é ' +
      'dividido em pedaços automaticamente. A transcrição é salva como um .txt ' +
      'limpo (só o texto falado, sem cabeçalho nem metadados) ao lado do vídeo. ' +
      'Vídeos já transcritos são pulados (use "forcar" para refazer). Se um ' +
      'vídeo falhar, ele é ignorado e os demais continuam. A chave da OpenAI ' +
      'deve estar no arquivo .env na raiz do projeto (OPENAI_API_KEY).',
    inputSchema: {
      caminho: z
        .string()
        .describe(
          'Caminho de um arquivo de vídeo OU de uma pasta com vídeos. ' +
            'Pode ser absoluto ou relativo.'
        ),
      recursivo: z
        .boolean()
        .optional()
        .describe(
          'Quando "caminho" é uma pasta, varrer também as subpastas ' +
            '(padrão: false).'
        ),
      forcar: z
        .boolean()
        .optional()
        .describe(
          'Refazer a transcrição mesmo que o .txt já exista (padrão: false).'
        ),
      idioma: z
        .string()
        .optional()
        .describe(
          'Código ISO-639-1 do idioma falado (ex.: "pt", "en"). Opcional — ' +
            'se omitido, a API detecta automaticamente.'
        ),
    },
  },
  async ({ caminho, recursivo, forcar, idioma }) => {
    const logs = [];
    try {
      const resultado = await transcrever(caminho, {
        recursivo,
        forcar,
        idioma,
        log: (m) => logs.push(m),
      });

      const resumo =
        `Transcrição concluída em: ${resultado.alvo}\n` +
        `Vídeos: ${resultado.total} | ` +
        `transcritos: ${resultado.transcritos.length} | ` +
        `pulados: ${resultado.pulados.length} | ` +
        `erros: ${resultado.erros.length} | ` +
        `modelo: ${resultado.modelo}\n`;

      return {
        content: [{ type: 'text', text: resumo + '\n' + logs.join('\n') }],
        structuredContent: resultado,
      };
    } catch (err) {
      // Erros globais (ex.: chave da OpenAI ausente, caminho inexistente).
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text:
              `Falha ao transcrever "${caminho}": ${err.message}\n\n` +
              logs.join('\n'),
          },
        ],
      };
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Não escrever em stdout: o stdio é o canal do protocolo. Logs vão p/ stderr.
  console.error('[video-transcricao] MCP server pronto (stdio).');
}

main().catch((err) => {
  console.error('[video-transcricao] erro fatal:', err);
  process.exit(1);
});
