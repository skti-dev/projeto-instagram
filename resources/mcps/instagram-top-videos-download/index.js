#!/usr/bin/env node
// Servidor MCP (Model Context Protocol) - transporte stdio.
//
// Expõe uma ferramenta que lê o CSV de vídeos de uma conta do Instagram (gerado
// pelo MCP instagram-lista-videos), ordena os vídeos pelas curtidas (do mais
// curtido para o menos) e baixa os N mais curtidos, resolvendo a URL do .mp4 via
// GraphQL público (sem login). Os arquivos vão para a pasta da conta com nome
// "<ordem>_<shortcode>.mp4".

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { baixarTopVideos } from './src/baixar.js';

const server = new McpServer({
  name: 'instagram-top-videos-download',
  version: '1.0.0',
});

server.registerTool(
  'baixar_top_videos_instagram',
  {
    title: 'Baixar vídeos mais curtidos do Instagram',
    description:
      'Lê o CSV de vídeos de uma conta do Instagram (informado por um caminho ' +
      'flexível), ordena pelos mais curtidos (coluna de curtidas, ignorando ' +
      'visualizações) e baixa os N vídeos com mais curtidas. Cada vídeo é ' +
      'identificado pelo shortcode; a URL do .mp4 é resolvida online via ' +
      'GraphQL público do Instagram (sem login). Os arquivos são salvos na ' +
      'pasta da conta (a pasta que contém o CSV) com o nome ' +
      '"<ordem>_<shortcode>.mp4" (o mais curtido recebe 1). Vídeos que falharem ' +
      'no acesso/download são ignorados; os demais prosseguem.',
    inputSchema: {
      caminhoCsv: z
        .string()
        .describe(
          'Caminho do arquivo CSV com a lista de vídeos da conta. Pode ser ' +
            'absoluto ou relativo; a conta é identificada pela pasta que o contém.'
        ),
      quantidade: z
        .number()
        .int()
        .min(1)
        .describe('Quantos vídeos baixar, começando pelos mais curtidos.'),
      sobrescrever: z
        .boolean()
        .optional()
        .describe(
          'Se verdadeiro, rebaixa mesmo que o arquivo já exista (padrão: false).'
        ),
    },
  },
  async ({ caminhoCsv, quantidade, sobrescrever }) => {
    const logs = [];
    try {
      const resultado = await baixarTopVideos(caminhoCsv, quantidade, {
        sobrescrever,
        log: (m) => logs.push(m),
      });

      const ok = resultado.baixados.length;
      const falhas = resultado.erros.length;
      const resumo =
        `Conta @${resultado.conta}: ${ok} vídeo(s) disponível(is) na pasta ` +
        `(${falhas} falha(s) ignorada(s)).\n` +
        `Pasta: ${resultado.pasta}\n`;

      return {
        content: [{ type: 'text', text: resumo + '\n' + logs.join('\n') }],
        structuredContent: resultado,
      };
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text:
              `Falha ao baixar vídeos a partir de ${caminhoCsv}: ${err.message}\n\n` +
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
  // Não escrever em stdout: o stdio é o canal do protocolo. Logs vão para stderr.
  console.error('[instagram-top-videos-download] MCP server pronto (stdio).');
}

main().catch((err) => {
  console.error('[instagram-top-videos-download] erro fatal:', err);
  process.exit(1);
});
