#!/usr/bin/env node
// Executor standalone (sem MCP), útil para testar a coleta direto no terminal.
//
//   node cli.js <conta> [--metodo=auto|browser|http] [--delay=1500] [--no-headless]
//
// Exemplo:
//   node cli.js skti.z                 (auto: usa o navegador se houver sessionid)
//   node cli.js skti.z --metodo=browser --no-headless
//   node cli.js @skti.z --metodo=http  --delay=2000

import { coletarESalvar } from './src/coletar.js';

function parseArgs(argv) {
  const opts = {};
  let conta;
  for (const arg of argv) {
    if (arg.startsWith('--delay=')) opts.delayMs = Number(arg.split('=')[1]);
    else if (arg.startsWith('--max-paginas=')) opts.maxPaginas = Number(arg.split('=')[1]);
    else if (arg.startsWith('--metodo=')) opts.metodo = arg.split('=')[1];
    else if (arg === '--no-headless') opts.headless = false;
    else if (!arg.startsWith('-')) conta = arg;
  }
  return { conta, opts };
}

async function main() {
  const { conta, opts } = parseArgs(process.argv.slice(2));
  if (!conta) {
    console.error('Uso: node cli.js <conta> [--metodo=auto|browser|http] [--delay=ms] [--no-headless]');
    process.exit(1);
  }

  const resultado = await coletarESalvar(conta, {
    ...opts,
    log: (m) => console.error(m),
  });

  console.error('\n=== Resumo ===');
  console.error(`Conta:            @${resultado.conta}`);
  console.error(`Método:           ${resultado.metodo}`);
  console.error(`Vídeos no arquivo: ${resultado.totalNoArquivo}`);
  console.error(`Novos nesta exec.: ${resultado.novos}`);
  console.error(`Mídias percorridas:${resultado.totalMidias}`);
  console.error(`Arquivo:          ${resultado.arquivo}`);
  if (resultado.erros.length) {
    console.error(`Erros tolerados:  ${resultado.erros.length}`);
    resultado.erros.forEach((e) => console.error('  - ' + e));
  }
}

main().catch((err) => {
  console.error('Erro:', err.message);
  process.exit(1);
});
