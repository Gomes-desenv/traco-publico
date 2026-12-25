import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fiscalAccounts, fiscalYears, getValue, layers, periodsFor, sources } from '../src/indicadores.mjs';
import { mediana, regioes } from '../src/mapa.mjs';
import { resumirDca } from '../src/siconfi.mjs';

const cache = new URL('../.cache/siconfi/', import.meta.url);

export class LimiteRequisicoes extends Error {}

export async function json(url, tentativas = 4, aoLimitar = null) {
  for (let tentativa = 1; ; tentativa += 1) {
    try {
      const resposta = await fetch(url, { signal: AbortSignal.timeout(120_000) });
      if (resposta.status === 429) throw new LimiteRequisicoes(`HTTP 429 (${resposta.headers.get('retry-after') ?? 's/ retry-after'})`);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      return await resposta.json();
    } catch (erro) {
      if (tentativa >= tentativas) throw new Error(`${erro.message}: ${url}`);
      if (erro instanceof LimiteRequisicoes) await aoLimitar?.();
      await new Promise((ok) => setTimeout(ok, erro instanceof LimiteRequisicoes ? 15_000 * tentativa : 1500 * 2 ** tentativa));
    }
  }
}

// SICONFI answers 429 when hammered: space requests out and back off whenever it complains.
export function criarRitmo({ minimo = 150, maximo = 3000 } = {}) {
  let intervalo = minimo;
  let proxima = 0;
  return {
    async vez() {
      const agora = Date.now();
      const espera = Math.max(0, proxima - agora);
      proxima = Math.max(agora, proxima) + intervalo;
      if (espera) await new Promise((ok) => setTimeout(ok, espera));
    },
    sucesso() { intervalo = Math.max(minimo, intervalo * 0.99); },
    limitado() { intervalo = Math.min(maximo, intervalo * 1.6); },
    get intervalo() { return intervalo; },
  };
}

// IBGE: names + UF (localidades), centroids (malhas/metadados) and the latest population estimate (SIDRA 6579).
export async function municipiosIbge() {
  const [lista, metadados, populacao] = await Promise.all([
    json(sources.ibgeMunicipios), json(sources.ibgeCentroides), json(sources.ibgePopulacao),
  ]);
  const centros = new Map(metadados.map((item) => [Number(item.id), [item.centroide.longitude, item.centroide.latitude]]));
  const serie = populacao[0].resultados[0].series;
  const anoPopulacao = Number(Object.keys(serie[0].serie)[0]);
  const pessoas = new Map(serie.map(({ localidade, serie: valores }) => [Number(localidade.id), Number(valores[anoPopulacao]) || null]));
  const municipios = lista.map((item) => {
    const id = Number(item['municipio-id']);
    return { id, name: item['municipio-nome'], uf: item['UF-sigla'], coords: centros.get(id) ?? null, populacao: pessoas.get(id) ?? null };
  });
  const semCentro = municipios.filter((item) => !item.coords);
  if (municipios.length < 5500 || semCentro.length > 5) throw new Error(`Lista do IBGE incompleta (${municipios.length}; ${semCentro.length} sem centroide).`);
  return { municipios, anoPopulacao };
}

export async function capitais() {
  const { items } = await json(sources.siconfiEntes);
  return new Set(items.filter((item) => item.esfera === 'M' && item.capital.trim() === '1').map((item) => item.cod_ibge));
}

async function dcaMunicipio(id, ano, ritmo) {
  const arquivo = new URL(`${ano}/${id}.json`, cache);
  try {
    return JSON.parse(await readFile(arquivo, 'utf8'));
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
  }
  const url = new URL(sources.fiscalApi);
  url.search = new URLSearchParams({ an_exercicio: ano, no_anexo: 'DCA-Anexo I-C', id_ente: id });
  const linhas = [];
  for (let proxima = url.href; proxima;) {
    await ritmo.vez();
    const pagina = await json(proxima, 6, ritmo.limitado);
    ritmo.sucesso();
    linhas.push(...pagina.items);
    proxima = pagina.hasMore ? pagina.links.find((link) => link.rel === 'next').href : null;
  }
  const dado = resumirDca(linhas);
  await mkdir(new URL(`${ano}/`, cache), { recursive: true });
  await writeFile(arquivo, JSON.stringify(dado));
  return dado;
}

// ~5.570 municipalities × years; results are cached in .cache/siconfi so an interrupted run resumes where it stopped.
export async function fiscalTodos(cidades, { paralelo = 4 } = {}) {
  const ritmo = criarRitmo();
  const fila = cidades.flatMap((cidade) => fiscalYears.map((ano) => [cidade, ano]));
  const total = fila.length;
  let feitos = 0;
  let falhas = 0;
  await Promise.all(Array.from({ length: paralelo }, async () => {
    while (fila.length) {
      const [cidade, ano] = fila.shift();
      try {
        cidade.fiscal[ano] = await dcaMunicipio(cidade.id, ano, ritmo) ?? emptyFiscal();
      } catch (erro) {
        falhas += 1;
        cidade.fiscal[ano] = emptyFiscal();
        console.warn(`SICONFI falhou para ${cidade.name}/${cidade.uf} ${ano}: ${erro.message}`);
      }
      feitos += 1;
      if (feitos % 500 === 0 || feitos === total) console.log(`SICONFI: ${feitos}/${total} consultas (intervalo ${Math.round(ritmo.intervalo)} ms)`);
    }
  }));
  if (falhas > total * 0.02) throw new Error(`Falhas demais no SICONFI (${falhas}/${total}). Rode de novo: o cache aproveita o que já veio.`);
}

const emptyFiscal = () => ({ population: null, ...Object.fromEntries(Object.keys(fiscalAccounts).map((chave) => [chave, null])) });

// Medians describe municipalities, not residents. Keep the number of observations with each value.
export function medianas(cidades) {
  const chaves = [];
  for (const [camada, { metrics }] of Object.entries(layers)) {
    for (const metric of metrics) {
      for (const periodo of periodsFor(camada, metric)) {
        chaves.push([`${camada}/${metric.id}/${periodo}`, (cidade) => getValue(cidade, camada, metric, periodo)]);
      }
    }
  }
  const grupos = { BR: cidades };
  for (const cidade of cidades) {
    (grupos[cidade.uf] ??= []).push(cidade);
    (grupos[regioes[cidade.uf]] ??= []).push(cidade);
  }
  return Object.fromEntries(Object.entries(grupos).map(([grupo, lista]) => [grupo, Object.fromEntries(chaves.map(([chave, ler]) => {
    const valores = lista.map(ler).filter((valor) => valor != null);
    return [chave, valores.length ? [arredondar(mediana(valores)), valores.length] : null];
  }).filter(([, valor]) => valor))]));
}

const arredondar = (valor) => Math.abs(valor) >= 100 ? Math.round(valor * 100) / 100 : Number(valor.toPrecision(6));

