#!/usr/bin/env node
// Servidor MCP (Model Context Protocol) - transporte stdio.
//
// Expõe uma ferramenta que coleta todos os vídeos públicos de uma conta do
// Instagram (com visualizações e curtidas) e salva em
// resources/videos/<conta>/lista.csv, ordenado do mais novo para o mais antigo.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { coletarESalvar } from './src/coletar.js';

const server = new McpServer({
  name: 'instagram-lista-videos',
  version: '1.0.0',
});

server.registerTool(
  'listar_videos_instagram',
  {
    title: 'Listar vídeos do Instagram',
    description:
      'Coleta todos os vídeos de uma conta do Instagram com informações ' +
      'básicas, número de visualizações e de curtidas. Por padrão usa um ' +
      'navegador logado (Chromium via Playwright) com a sua sessão para ' +
      'percorrer o perfil rolando a página; em caso de erro, mantém o que já ' +
      'foi baixado. Salva em resources/videos/<conta>/lista.csv, do vídeo mais ' +
      'novo para o mais antigo. Pode ser executada várias vezes: atualiza a ' +
      'lista inserindo os vídeos mais recentes no início.',
    inputSchema: {
      conta: z
        .string()
        .describe('Nome de usuário da conta do Instagram (o @ é opcional).'),
      delayMs: z
        .number()
        .int()
        .min(0)
        .optional()
        .describe('Pausa em milissegundos entre páginas (padrão 1200, anti rate-limit).'),
      maxPaginas: z
        .number()
        .int()
        .min(1)
        .optional()
        .describe('Limite de páginas a percorrer no método http (padrão 1000).'),
      metodo: z
        .enum(['auto', 'browser', 'http'])
        .optional()
        .describe(
          "Como coletar: 'browser' (Chromium logado, robusto, requer sessionid), " +
            "'http' (requisições diretas, costuma ser bloqueado), 'auto' (padrão: " +
            'browser se houver sessionid, senão http).'
        ),
    },
  },
  async ({ conta, delayMs, maxPaginas, metodo }) => {
    const logs = [];
    try {
      const resultado = await coletarESalvar(conta, {
        delayMs,
        maxPaginas,
        metodo,
        log: (m) => logs.push(m),
      });

      const resumo =
        `Conta @${resultado.conta} (método ${resultado.metodo}): ` +
        `${resultado.totalNoArquivo} vídeos no arquivo ` +
        `(${resultado.novos} novos nesta execução).\n` +
        `Arquivo: ${resultado.arquivo}\n` +
        (resultado.erros.length
          ? `Avisos/erros tolerados: ${resultado.erros.length}\n`
          : '');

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
              `Falha ao coletar vídeos de @${conta}: ${err.message}\n\n` +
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
  console.error('[instagram-lista-videos] MCP server pronto (stdio).');
}

main().catch((err) => {
  console.error('[instagram-lista-videos] erro fatal:', err);
  process.exit(1);
});
