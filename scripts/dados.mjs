import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { capitais, fiscalTodos, json, medianas, municipiosIbge } from './municipios.mjs';
import { censo } from './censo.mjs';
import { inep } from './inep.mjs';
import { adicionarAlertaFiscal, auditarReceitas, gastosTodos } from './gastos.mjs';
import { censoYear, fiscalYears, getValue, inepYear, layers, periodsFor, sources } from '../src/indicadores.mjs';
import { ufs } from '../src/mapa.mjs';

const sedes = {
  1302603: [-60.02, -3.12], 1501402: [-48.49, -1.46], 1506807: [-54.71, -2.44], 2304400: [-38.53, -3.73],
  2611606: [-34.88, -8.05], 2918407: [-40.50, -9.41], 2927408: [-38.50, -12.98], 5103403: [-56.10, -15.60],
  5208707: [-49.25, -16.68], 3106200: [-43.94, -19.92], 3304557: [-43.20, -22.91], 3550308: [-46.63, -23.55],
  4106902: [-49.27, -25.43], 4314902: [-51.23, -30.03],
};
const somenteCache = process.argv.includes('--cache');
const [{ municipios, anoPopulacao }, capitaisIbge, malha, ibge, escolas] = await Promise.all([
  municipiosIbge(), somenteCache
    ? readFile(new URL('../src/data/cidades.json', import.meta.url), 'utf8').then((texto) => JSON.parse(texto).map((item) => item.id))
    : capitais(), json(sources.geometry), censo(), inep(),
]);
const ids = new Set(municipios.map((item) => item.id));
if (ids.size !== municipios.length || ids.size !== escolas.municipios.size || ibge.municipios.size !== 5570 ||
    malha.features?.length !== 27 || escolas.ano !== inepYear) throw new Error('Cadastros territoriais ou anos incompatíveis.');
const cidades = municipios.map(({ id, name, uf, coords, populacao }) => {
  const dados = ibge.municipios.get(id);
  if ((!dados && id !== 5101837) || !escolas.municipios.has(id) || ufs[String(id).slice(0, 2)][0] !== uf) {
    throw new Error(`Município sem correspondência: ${id} ${name}/${uf}.`);
  }
  return {
    id, name, uf, coords: sedes[id] ?? coords?.map((valor) => Math.round(valor * 100) / 100) ?? null,
    populacao, fiscal: {}, ...dados, futuro: { ...dados?.futuro, ...escolas.municipios.get(id) },
  };
});
await fiscalTodos(cidades);
await gastosTodos(cidades, { somenteCache });

const territorios = { BR: ibge.brasil, ...ibge.regioes };
for (const [id, dados] of Object.entries(ibge.ufs)) territorios[ufs[id][0]] = dados;
for (const [local, dados] of Object.entries(territorios)) {
  if (!escolas.agregados[local]) throw new Error(`Falta o agregado do INEP: ${local}`);
  Object.assign(dados.futuro, escolas.agregados[local]);
}

for (const cidade of cidades) {
  for (const dados of Object.values(cidade.fiscal)) {
    if (dados.capital < 0) {
      console.warn(`Transferência negativa não publicada: ${cidade.name}/${cidade.uf} (${dados.capital})`);
      dados.capital = null;
      adicionarAlertaFiscal(dados, 'Revisão: transferência de capital negativa retirada do indicador.', 'Aviso: transferência negativa retirada do indicador.');
    }
    if (dados.currentRevenue != null && dados.union > dados.currentRevenue) {
      console.warn(`Receita corrente inferior aos repasses: ${cidade.name}/${cidade.uf}. Proporção não publicada.`);
      dados.currentRevenue = null;
      adicionarAlertaFiscal(dados, 'Revisão: repasses correntes superam a receita corrente declarada; participação não publicada.', 'Aviso: repasses superam receita declarada; percentual omitido.');
    }
  }
}
for (const alerta of auditarReceitas(cidades)) console.warn(`Receita corrente atípica; participação não publicada: ${alerta}`);
for (const [camada, config] of Object.entries(layers)) {
  for (const item of config.metrics) for (const ano of periodsFor(camada, item)) {
    const cobertura = cidades.filter((cidade) => getValue(cidade, camada, item, ano) != null).length;
    console.log(`${camada}/${item.id}/${ano}: ${cobertura}/${ids.size}`);
    if (item === config.metrics[0] && cobertura < ids.size * .95) throw new Error(`Cobertura insuficiente: ${item.id}/${ano}`);
    if (!cobertura) throw new Error(`Indicador vazio: ${item.id}/${ano}`);
  }
}

const destaques = new Set([...capitaisIbge, 5300108, 1506807, 2918407]);
const amostra = cidades.filter((cidade) => destaques.has(cidade.id));
const porUf = Object.groupBy(cidades, (cidade) => cidade.uf);
if (amostra.length !== 29 || Object.keys(porUf).length !== 27) throw new Error('Geografia incompleta.');
const gerado = new Date().toISOString();
const publico = new URL('../public/dados/', import.meta.url);
const salvar = (arquivo, valor) => writeFile(new URL(arquivo, publico), `${JSON.stringify(valor)}\n`);
await mkdir(new URL('uf/', publico), { recursive: true });
await Promise.all([
  salvar('../../src/data/cidades.json', amostra),
  salvar('../../src/data/brasil.json', malha),
  salvar('municipios.json', {
    gerado, anos: { fiscal: fiscalYears, censo: censoYear, inep: inepYear, populacao: anoPopulacao },
    itens: cidades.map((cidade) => [cidade.id, cidade.name, cidade.uf, ...(cidade.coords ?? [null, null]), cidade.populacao]),
  }),
  salvar('medianas.json', {
    gerado,
    grupos: medianas(cidades),
    territorios,
    avisosFiscal: Object.fromEntries(cidades.filter((cidade) => Object.values(cidade.fiscal).some((ano) => ano.alerta))
      .map((cidade) => [cidade.id, Object.fromEntries(Object.entries(cidade.fiscal).filter(([, ano]) => ano.alerta)
        .map(([ano, dados]) => [ano, { detalhe: dados.alerta, cartao: dados.alertaCartao }]))])),
  }),
  ...Object.entries(porUf).map(([uf, lista]) => salvar(`uf/${uf}.json`, { gerado, cidades: lista })),
]);
console.log(`Atlas: ${cidades.length} municípios, ${Object.keys(territorios).length} agregados.`);
