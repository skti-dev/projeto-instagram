#!/usr/bin/env node
// Diagnóstico de acesso ao Instagram a partir desta máquina/IP.
//
//   node diagnostico.js [conta]
//
// Mostra, sem rodar a coleta, se o problema é bloqueio de IP ou de sessão.

import { USER_AGENT as UA } from './src/comum.js';
import { obterSessionId } from './src/sessao.js';

const conta = (process.argv[2] || 'instagram').replace(/^@/, '').toLowerCase();

async function ipPublico() {
  try {
    const r = await fetch('https://api.ipify.org?format=json');
    const j = await r.json();
    return j.ip;
  } catch {
    return '(não foi possível obter)';
  }
}

async function status(url, headers) {
  try {
    const r = await fetch(url, { headers });
    return { code: r.status, text: await r.text() };
  } catch (e) {
    return { code: 0, text: '', erro: e.message };
  }
}

async function main() {
  const sid = obterSessionId();
  console.log('=== Diagnóstico de acesso ao Instagram ===\n');
  console.log('IP público desta máquina:', await ipPublico());
  console.log('sessionid fornecido:', sid ? `sim (${sid.length} chars)` : 'não');
  console.log('');

  // 1) Home
  const home = await status('https://www.instagram.com/', { 'User-Agent': UA });
  console.log(`1) Home (instagram.com) ............ HTTP ${home.code}`);

  // 2) HTML do perfil -> pageID revela página de erro/bloqueio
  const html = await status(`https://www.instagram.com/${conta}/`, { 'User-Agent': UA });
  const pageId = (html.text.match(/"pageID":"([^"]+)"/) || [])[1] || '(desconhecido)';
  console.log(`2) Perfil HTML (/${conta}/) ........ HTTP ${html.code}  pageID="${pageId}"`);

  // 3) web_profile_info ANÔNIMO
  const anon = await status(
    `https://www.instagram.com/api/v1/users/web_profile_info/?username=${conta}`,
    { 'User-Agent': UA, 'x-ig-app-id': '936619743392459' }
  );
  console.log(`3) web_profile_info (anônimo) ..... HTTP ${anon.code}`);

  // 4) web_profile_info COM sessionid (se houver)
  let auth = null;
  if (sid) {
    auth = await status(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${conta}`,
      {
        'User-Agent': UA,
        'x-ig-app-id': '936619743392459',
        Cookie: `sessionid=${sid}`,
      }
    );
    console.log(`4) web_profile_info (sessionid) ... HTTP ${auth.code}`);
  } else {
    console.log('4) web_profile_info (sessionid) ... (pulado: sem sessionid)');
  }

  // Veredito
  console.log('\n=== Veredito ===');
  const ipBloqueado =
    pageId === 'httpErrorPage' || anon.code === 429 || anon.code === 401;

  if (auth && auth.code === 200) {
    console.log('✅ Acesso OK com sessionid. Pode rodar: node cli.js ' + conta);
  } else if (auth && (auth.code === 429 || auth.code === 401)) {
    console.log(
      '❌ Mesmo COM sessionid deu ' + auth.code + '. O IP está fortemente bloqueado.\n' +
        '   -> A única saída prática é TROCAR DE IP (roteamento do celular 4G/5G,\n' +
        '      outra rede, ou um proxy/VPN residencial). Não é problema de código.'
    );
  } else if (!sid && ipBloqueado) {
    console.log(
      '❌ IP bloqueado para acesso anônimo (pageID=' + pageId + ', web_profile_info=' + anon.code + ').\n' +
        '   -> Tente: (a) fornecer um sessionid válido, ou (b) trocar de IP.'
    );
  } else if (anon.code === 200) {
    console.log('✅ Acesso anônimo OK! Pode rodar sem sessionid: node cli.js ' + conta);
  } else {
    console.log('⚠️  Resultado inconclusivo. Veja os códigos acima.');
  }

  console.log('\nDica: rode este diagnóstico de novo em outra rede (ex.: hotspot do');
  console.log('celular) para comparar. Se lá der 200, está 100% confirmado que é o IP.');
}

main();
