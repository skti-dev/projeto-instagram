#!/usr/bin/env node
// CLI de conveniência para usar/testar a transcrição fora do protocolo MCP.
//
// Uso:
//   node cli.js <caminhoVideoOuPasta> [--recursivo] [--forcar] [--idioma pt]
//
// Exemplos:
//   node cli.js ../../videos/skti.z/1_Cg-lENmIXXC.mp4
//   node cli.js ../../videos/skti.z --idioma pt
//   node cli.js ../../videos --recursivo --forcar

import { transcrever } from './src/transcrever.js';

function lerArg(args, nome) {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const caminho = args[0];

  if (!caminho || caminho.startsWith('--')) {
    console.error(
      'Uso: node cli.js <caminhoVideoOuPasta> [--recursivo] [--forcar] [--idioma pt]'
    );
    process.exit(2);
  }

  const resultado = await transcrever(caminho, {
    recursivo: args.includes('--recursivo'),
    forcar: args.includes('--forcar'),
    idioma: lerArg(args, '--idioma'),
    log: (m) => console.error(m),
  });

  console.error(
    `\nConcluído: ${resultado.transcritos.length} transcrito(s), ` +
      `${resultado.pulados.length} pulado(s), ` +
      `${resultado.erros.length} erro(s).`
  );
  console.log(JSON.stringify(resultado, null, 2));
}

main().catch((err) => {
  console.error('Erro:', err.message);
  process.exit(1);
});
