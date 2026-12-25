// SICONFI (Tesouro Nacional) does not send CORS headers, so the browser reaches it through this proxy.
// Only the DCA Anexo I-C query used by the site is allowed: this is not an open proxy.
const origem = 'https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca';
const anexos = new Set(['DCA-Anexo I-C']);

export function validarConsulta(params) {
  const ano = Number(params.get('an_exercicio'));
  const ente = params.get('id_ente') ?? '';
  const anexo = params.get('no_anexo') ?? '';
  if (!Number.isInteger(ano) || ano < 2015 || ano > new Date().getUTCFullYear()) return 'an_exercicio inválido';
  if (!/^\d{7}$/.test(ente)) return 'id_ente precisa ser o código IBGE de 7 dígitos do município';
  if (!anexos.has(anexo)) return 'no_anexo não permitido';
  const offset = params.get('offset');
  if (offset != null && !/^\d{1,6}$/.test(offset)) return 'offset inválido';
  return null;
}

export async function proxySiconfi(request) {
  if (request.method !== 'GET') return new Response('Método não permitido', { status: 405, headers: { allow: 'GET' } });
  const params = new URL(request.url).searchParams;
  const erro = validarConsulta(params);
  if (erro) return Response.json({ erro }, { status: 400 });
  const destino = new URL(origem);
  for (const chave of ['an_exercicio', 'no_anexo', 'id_ente', 'offset']) {
    if (params.has(chave)) destino.searchParams.set(chave, params.get(chave));
  }
  try {
    const resposta = await fetch(destino, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
    if (!resposta.ok) return Response.json({ erro: `SICONFI respondeu ${resposta.status}` }, { status: 502 });
    const { items = [], hasMore = false } = await resposta.json();
    return Response.json({ items, hasMore }, {
      // Annual statements change rarely; let CDNs and browsers reuse them for a few hours.
      headers: { 'cache-control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400' },
    });
  } catch (falha) {
    return Response.json({ erro: `SICONFI indisponível: ${falha.message}` }, { status: 504 });
  }
}

// Vercel / Netlify-style function entry points (Web Request → Response).
export const GET = proxySiconfi;
export default proxySiconfi;
