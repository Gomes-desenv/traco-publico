// Reads the Portal Brasileiro de Dados Abertos (dados.gov.br) catalog for the datasets behind each layer,
// writes public/dados/catalogo.json (shown on the site) and warns when a newer edition than the one in use appears.
// The API key stays on this machine: set DADOS_GOV_BR_TOKEN or put it in .env.local (ignored by Git).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { censoYear, fiscalYears, inepYear } from '../src/indicadores.mjs';

const api = 'https://dados.gov.br/dados/api/publico/conjuntos-dados';
export const temas = [
  { camada: 'fiscal', busca: ['Siconfi', 'Finanças do Brasil'], anoEmUso: fiscalYears[0] },
  { camada: 'censo', busca: ['Censo Demográfico'], anoEmUso: censoYear },
  { camada: 'futuro', busca: ['Taxas de Rendimento Escolar'], anoEmUso: inepYear },
  { camada: 'populacao', busca: ['Estimativas de População'] },
];

async function chave() {
  if (process.env.DADOS_GOV_BR_TOKEN) return process.env.DADOS_GOV_BR_TOKEN.trim();
  try {
    const texto = await readFile(new URL('../.env.local', import.meta.url), 'utf8');
    return texto.match(/^DADOS_GOV_BR_TOKEN\s*=\s*"?([^"\n]+)"?/m)?.[1].trim() ?? null;
  } catch {
    return null;
  }
}

async function pedir(url, token) {
  const resposta = await fetch(url, { headers: { 'chave-api-dados-abertos': token, accept: 'application/json' }, signal: AbortSignal.timeout(30_000) });
  if (resposta.status === 401 || resposta.status === 403) throw new Error('Chave recusada pelo dados.gov.br. Gere outra em “Minha Conta” no portal.');
  if (!resposta.ok) throw new Error(`dados.gov.br respondeu ${resposta.status}: ${url}`);
  return resposta.json();
}

// Largest 4-digit year mentioned in titles, file names or links of the resources.
export function anoMaisRecente(recursos) {
  const anos = recursos.flatMap((recurso) => `${recurso.titulo ?? ''} ${recurso.nomeArquivo ?? ''} ${recurso.link ?? ''}`.match(/\b20[1-3]\d\b/g) ?? []).map(Number);
  return anos.length ? Math.max(...anos) : null;
}

export async function catalogo(token) {
  const conjuntos = [];
  for (const tema of temas) {
    const vistos = new Set();
    for (const termo of tema.busca) {
      const lista = await pedir(`${api}?${new URLSearchParams({ nomeConjuntoDados: termo, pagina: 1 })}`, token);
      for (const item of (Array.isArray(lista) ? lista : lista.registros ?? []).slice(0, 4)) {
        if (vistos.has(item.id)) continue;
        vistos.add(item.id);
        const detalhe = await pedir(`${api}/${item.id}`, token);
        const recursos = (detalhe.recursos ?? []).map(({ titulo, link, formato, nomeArquivo, dataUltimaAtualizacaoArquivo }) => ({ titulo, link, formato, nomeArquivo, atualizado: dataUltimaAtualizacaoArquivo }));
        conjuntos.push({
          camada: tema.camada,
          titulo: detalhe.titulo ?? item.title,
          organizacao: detalhe.organizacao?.titulo ?? detalhe.organizacao ?? item.nomeOrganizacao,
          atualizado: detalhe.dataUltimaAtualizacaoArquivo ?? item.ultimaAtualizacaoDados ?? null,
          periodicidade: detalhe.periodicidade ?? null,
          link: `https://dados.gov.br/dados/conjuntos-dados/${detalhe.nome ?? item.nome}`,
          anoMaisRecente: anoMaisRecente(recursos),
          recursos: recursos.slice(0, 6),
        });
      }
    }
  }
  return conjuntos;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = await chave();
  if (!token) {
    console.log('Catálogo opcional ignorado: sem DADOS_GOV_BR_TOKEN. Os dados do site vêm de APIs abertas e não precisam de chave.');
    process.exit(0);
  }
  const conjuntos = await catalogo(token);
  await mkdir(new URL('../public/dados/', import.meta.url), { recursive: true });
  await writeFile(new URL('../public/dados/catalogo.json', import.meta.url), JSON.stringify({ gerado: new Date().toISOString(), conjuntos }, null, 2));
  console.log(`Catálogo: ${conjuntos.length} conjuntos registrados.`);
  for (const tema of temas.filter((item) => item.anoEmUso)) {
    const novo = Math.max(0, ...conjuntos.filter((item) => item.camada === tema.camada).map((item) => item.anoMaisRecente ?? 0));
    if (novo > tema.anoEmUso) console.warn(`⚠ ${tema.camada}: o portal cita ${novo}, mas o site usa ${tema.anoEmUso}. Atualize src/indicadores.mjs e rode npm run dados.`);
  }
}
