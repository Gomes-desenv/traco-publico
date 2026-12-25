import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { criarRitmo, json } from './municipios.mjs';
import { fiscalYears, sources, spendingFunctions } from '../src/indicadores.mjs';

const cache = new URL('../.cache/siconfi-ie/', import.meta.url);
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });

export function adicionarAlertaFiscal(dados, detalhe, cartao) {
  dados.alerta = [dados.alerta, detalhe].filter(Boolean).join(' ');
  dados.alertaCartao = [dados.alertaCartao, cartao].filter(Boolean).join(' ');
}

export function auditarReceitas(cidades) {
  const alertas = [];
  for (const cidade of cidades) {
    const atual = cidade.fiscal?.[2025];
    const anterior = cidade.fiscal?.[2024]?.currentRevenue;
    const receita = atual?.currentRevenue;
    const despesa = atual?.gasto?.total;
    if (!(receita > 0 && anterior > 0 && receita < anterior * 0.001 && despesa > receita * 100)) continue;
    atual.currentRevenue = null;
    const alerta = `Revisão: receita corrente de 2025 (${moeda.format(receita)}) caiu mais de 99,9% ante 2024 (${moeda.format(anterior)}); foi retirada das participações.`;
    adicionarAlertaFiscal(atual, alerta, 'Aviso: receita corrente atípica; retirada dos percentuais.');
    alertas.push(`${cidade.name ?? cidade.id}/${cidade.uf ?? ''}: receita 2025 ${moeda.format(receita)}; despesa liquidada ${moeda.format(despesa)}.`);
  }
  return alertas;
}

// DCA Anexo I-E lists liquidated spending per government function. Only the lines before
// "Despesas Intraorçamentárias" are kept: intra-budget payments would count the same money twice.
export function resumirFuncoes(linhas) {
  const liquidadas = linhas.filter((linha) => linha.coluna === 'Despesas Liquidadas');
  const inicio = liquidadas.findIndex((linha) => linha.conta === 'Despesas Exceto Intraorçamentárias');
  if (inicio < 0) return null;
  const fim = liquidadas.findIndex((linha, indice) => indice > inicio && linha.conta === 'Despesas Intraorçamentárias');
  const trecho = liquidadas.slice(inicio + 1, fim < 0 ? undefined : fim);
  const total = Number(liquidadas[inicio].valor);
  if (!Number.isFinite(total) || total <= 0) return null;
  const funcoes = {};
  for (const linha of trecho) {
    const codigo = /^(\d{2}) - /.exec(linha.conta)?.[1];
    if (!codigo) continue;
    if (codigo in funcoes || linha.valor == null || !Number.isFinite(Number(linha.valor)) || Number(linha.valor) < 0) return null;
    funcoes[codigo] = Number(linha.valor);
  }
  const soma = Object.values(funcoes).reduce((acc, valor) => acc + valor, 0);
  // Some declarations leave functions out; a breakdown that does not add up would make every share wrong.
  if (Math.abs(soma - total) > 0.01) return { total, incompleto: true };
  return {
    total, populacao: Number(liquidadas[inicio].populacao) || null, explicito: true,
    ...Object.fromEntries(Object.entries(spendingFunctions).map(([chave, codigo]) => [chave, funcoes[codigo] ?? null])),
  };
}

async function funcoesMunicipio(id, ano, ritmo, somenteCache) {
  const arquivo = new URL(`${ano}/${id}.json`, cache);
  try {
    return JSON.parse(await readFile(arquivo, 'utf8'));
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
    if (somenteCache) return undefined;
  }
  const url = new URL(sources.fiscalApi);
  url.search = new URLSearchParams({ an_exercicio: ano, no_anexo: 'DCA-Anexo I-E', id_ente: id });
  const linhas = [];
  for (let proxima = url.href; proxima;) {
    await ritmo.vez();
    const pagina = await json(proxima, 6, ritmo.limitado);
    ritmo.sucesso();
    linhas.push(...pagina.items);
    proxima = pagina.hasMore ? pagina.links.find((link) => link.rel === 'next').href : null;
  }
  const dado = resumirFuncoes(linhas);
  await mkdir(new URL(`${ano}/`, cache), { recursive: true });
  await writeFile(arquivo, JSON.stringify(dado));
  return dado;
}

// Spending by function for every municipality and year; cached like the transfers so reruns resume.
export async function gastosTodos(cidades, { paralelo = 4, somenteCache = false } = {}) {
  const ritmo = criarRitmo();
  const fila = cidades.map((cidade) => [cidade, fiscalYears[0]]);
  const total = fila.length;
  let feitos = 0;
  let falhas = 0;
  await Promise.all(Array.from({ length: paralelo }, async () => {
    while (fila.length) {
      const [cidade, ano] = fila.shift();
      try {
        const dado = await funcoesMunicipio(cidade.id, ano, ritmo, somenteCache);
        if (dado === undefined) falhas += 1;
        if (cidade.fiscal && dado && !dado.incompleto) {
          const gasto = { total: dado.total, populacao: dado.populacao };
          for (const chave of ['legislativo', 'educacao', 'saude', 'saneamento']) {
            // Legacy cache used zero for omitted functions. Do not publish an inferred zero.
            gasto[chave] = (dado[chave] > 0 || (dado.explicito && dado[chave] === 0)) && dado[chave] <= dado.total ? dado[chave] : null;
          }
          cidade.fiscal[ano].gasto = gasto;
        }
      } catch (erro) {
        falhas += 1;
        console.warn(`SICONFI (funções) falhou para ${cidade.name ?? cidade.id} ${ano}: ${erro.message}`);
      }
      feitos += 1;
      if (feitos % 500 === 0 || feitos === total) console.log(`SICONFI funções: ${feitos}/${total} consultas (intervalo ${Math.round(ritmo.intervalo)} ms)`);
    }
  }));
  if (somenteCache && falhas) console.warn(`SICONFI I-E: ${falhas} municípios ainda sem consulta; cobertura parcial.`);
  else if (falhas > total * 0.02) throw new Error(`Falhas demais no SICONFI (${falhas}/${total}). Rode de novo: o cache aproveita o que já veio.`);
}

// `node scripts/gastos.mjs` warms the cache on its own, so the long download can run before `npm run dados`.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lista = await json(sources.ibgeMunicipios);
  await gastosTodos(lista.map((item) => ({ id: Number(item['municipio-id']), name: `${item['municipio-nome']}/${item['UF-sigla']}` })), { paralelo: Number(process.env.PARALELO) || 4 });
}
