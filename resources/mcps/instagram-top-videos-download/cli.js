#!/usr/bin/env node
// CLI de conveniência para testar o download fora do protocolo MCP.
//
// Uso:
//   node cli.js <caminhoCsv> <quantidade> [--sobrescrever]
//
// Exemplo:
//   node cli.js ../../videos/skti.z/lista.csv 3

import { baixarTopVideos } from './src/baixar.js';

async function main() {
  const args = process.argv.slice(2);
  const caminhoCsv = args[0];
  const quantidade = Number(args[1]);
  const sobrescrever = args.includes('--sobrescrever');

  if (!caminhoCsv || !Number.isFinite(quantidade) || quantidade < 1) {
    console.error('Uso: node cli.js <caminhoCsv> <quantidade> [--sobrescrever]');
    process.exit(2);
  }

  const resultado = await baixarTopVideos(caminhoCsv, quantidade, {
    sobrescrever,
    log: (m) => console.error(m),
  });

  console.error(
    `\nConcluído: ${resultado.baixados.length} disponível(is), ` +
      `${resultado.erros.length} falha(s) ignorada(s). Pasta: ${resultado.pasta}`
  );
  console.log(JSON.stringify(resultado, null, 2));
}

main().catch((err) => {
  console.error('Erro:', err.message);
  process.exit(1);
});
