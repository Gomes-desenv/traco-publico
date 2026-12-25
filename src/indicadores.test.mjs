import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, formatValue, fraseDe, getValue, layers, periodsFor, rankCities, universo } from './indicadores.mjs';
import { indicadores, numero } from '../scripts/censo.mjs';
import { auditarReceitas, resumirFuncoes } from '../scripts/gastos.mjs';
import { cameraPara, height, projectBrazil, viewportMapa, width } from './mapa.mjs';

const cities = JSON.parse(await readFile(new URL('./data/cidades.json', import.meta.url), 'utf8'));
const metric = (layer, id) => layers[layer].metrics.find((item) => item.id === id);

test('todos os indicadores têm explicação simples e fonte rastreável', () => {
  const allMetrics = Object.entries(layers).flatMap(([layer, config]) => config.metrics.map((item) => [layer, item]));
  assert.equal(allMetrics.length, 41);
  for (const [layer, item] of allMetrics) {
    assert.ok(item.explain.simple?.trim(), `${layer}/${item.id}: falta explicação simples`);
    assert.ok(item.explain.read?.trim() && item.explain.why?.trim(), `${layer}/${item.id}: falta orientação de leitura`);
    assert.ok(item.note?.trim() && universo(layer, item).trim(), `${layer}/${item.id}: falta universo e nota`);
    assert.ok(item.source?.trim() && /^https:\/\//.test(item.link), `${layer}/${item.id}: falta fonte rastreável`);
  }
});

test('transferências por habitante usam a população do mesmo exercício', () => {
  const city = cities.find((item) => item.id === 3550308);
  assert.equal(getValue(city, 'fiscal', metric('fiscal', 'union'), 2024), 4908754932.71);
  assert.equal(getValue(city, 'fiscal', metric('fiscal', 'perCapita'), 2024), 4908754932.71 / 12200180);
  assert.notEqual(getValue(city, 'fiscal', metric('fiscal', 'perCapita'), 2023), 4908754932.71 / 12200180);
});

test('zero registrado e indicador indisponível não são equivalentes', () => {
  const city = { fiscal: { 2024: { union: 0, population: 10 } }, tempo: null };
  assert.equal(getValue(city, 'fiscal', metric('fiscal', 'perCapita'), 2024), 0);
  assert.equal(getValue(city, 'fiscal', metric('fiscal', 'perCapita'), 2023), null);
  assert.equal(getValue(city, 'tempo', metric('tempo', 'coletivo'), 2022), null);
  assert.equal(getValue({ basico: { aguaRede: 1.01 } }, 'basico', metric('basico', 'aguaRede'), 2022), null);
  assert.equal(getValue({ basico: { aguaRede: -0.01 } }, 'basico', metric('basico', 'aguaRede'), 2022), null);
  assert.equal(formatValue(null, 'currency'), 'Sem dados');
  assert.notEqual(formatValue(0, 'currency'), 'Sem dados');
});

test('participações fiscais usam a conta de referência correta e não dividem por zero', () => {
  const city = { fiscal: { 2024: { fpm: 10, union: 20, currentRevenue: 80 }, 2023: { fpm: 0, union: 0 } } };
  assert.equal(getValue(city, 'fiscal', metric('fiscal', 'fpmShare'), 2024), .5);
  assert.equal(getValue(city, 'fiscal', metric('fiscal', 'unionShare'), 2024), .25);
  assert.equal(getValue(city, 'fiscal', metric('fiscal', 'fpmShare'), 2023), null);
});

test('ranking pesquisa sem acento, distingue zero de ausência e mantém ausências no final', () => {
  const inputs = [
    { name: 'Santarém', uf: 'PA', value: null },
    { name: 'Belém', uf: 'PA', value: 0 },
    { name: 'São Paulo', uf: 'SP', value: 5 },
  ];
  assert.deepEqual(rankCities(inputs, 'asc', '').map((city) => city.name), ['Belém', 'São Paulo', 'Santarém']);
  assert.deepEqual(rankCities(inputs, 'desc', '').map((city) => city.name), ['São Paulo', 'Belém', 'Santarém']);
  assert.deepEqual(rankCities(inputs, 'name', 'belem pa'), [inputs[1]]);
});

test('base pública: índice, arquivos estaduais, cobertura e anos são compatíveis', async () => {
  const abrir = async (arquivo) => JSON.parse(await readFile(new URL(`../public/dados/${arquivo}.json`, import.meta.url)));
  const { gerado, itens } = await abrir('municipios');
  const grupos = await abrir('medianas');
  assert.equal(gerado, grupos.gerado);
  const estados = await Promise.all([...new Set(itens.map((item) => item[2]))].map((uf) => abrir(`uf/${uf}`)));
  assert.equal(estados.length, 27);
  assert.ok(estados.every((uf) => uf.gerado === gerado));
  const lista = estados.flatMap((uf) => uf.cidades);
  assert.equal(new Set(lista.map((item) => item.id)).size, 5571);
  assert.deepEqual(lista.map((item) => item.id).sort(), itens.map(([id]) => id).sort());
  for (const [layer, { metrics }] of Object.entries(layers)) for (const item of metrics) {
    for (const year of periodsFor(layer, item)) {
      const values = lista.map((city) => getValue(city, layer, item, year)).filter((v) => v != null);
      assert.equal(values.length, grupos.grupos.BR[`${layer}/${item.id}/${year}`][1]);
      if (item === metrics[0]) assert.ok(values.length >= lista.length * .95, `${layer}/${item.id}`);
      if (item.unit === 'share') assert.ok(values.every((v) => v >= 0 && v <= 1));
    }
  }
  assert.equal(lista.filter((c) => c.basico?.aguaRede != null).length, 5570);
  assert.equal(lista.filter((c) => c.futuro.abandonoMedio != null).length, 5564);
  assert.equal(lista.find((c) => c.id === 5101837).basico, undefined);
  assert.equal(lista.find((c) => c.id === 2702801).futuro.abandonoMedio, null);
  assert.equal(lista.find((c) => c.name === 'Carmolândia').fiscal[2024].currentRevenue, null);
  assert.equal(lista.find((c) => c.name === 'São João do Carú').fiscal[2023].capital, null);
  const alertas = grupos.avisosFiscal;
  assert.match(alertas[lista.find((c) => c.name === 'Epitaciolândia').id]['2025'].detalhe, /99,9%/);
  assert.match(alertas[lista.find((c) => c.name === 'Epitaciolândia').id]['2025'].cartao, /atípica/);
  assert.match(alertas[lista.find((c) => c.name === 'São João do Carú').id]['2023'].detalhe, /transferência de capital negativa/);
});

test('a projeção é ajustada ao Brasil, não ao complemento de suas UFs', async () => {
  const borders = JSON.parse(await readFile(new URL('./data/brasil.json', import.meta.url), 'utf8'));
  const { projection, paths } = projectBrazil(borders);
  const north = projection(cities.find((city) => city.name === 'Belém').coords);
  const south = projection(cities.find((city) => city.name === 'Porto Alegre').coords);
  assert.ok(south[1] - north[1] > height * 0.6);
  assert.ok(paths.every(({ d }) => d && !d.includes('NaN')));
});

test('a câmera aproxima a UF inteira e limita o arraste às bordas do mapa', async () => {
  const borders = JSON.parse(await readFile(new URL('./data/brasil.json', import.meta.url), 'utf8'));
  const { paths } = projectBrazil(borders);
  for (const sigla of ['AC', 'RR', 'RN', 'RS']) {
    const { bounds: [[x1, y1], [x2, y2]] } = paths.find((path) => path.sigla === sigla);
    const { x, y, zoom } = cameraPara([[x1, y1], [x2, y2]]);
    const { left, top, w, h } = viewportMapa(x, y, zoom);
    assert.ok(zoom > 1 && x1 >= left && y1 >= top && x2 <= left + w && y2 <= top + h, sigla);
  }
  const northeast = viewportMapa(width * 2, -height, 3);
  assert.equal(northeast.left + northeast.w, width);
  assert.equal(northeast.top, 0);
});

test('água no Paraná usa o total estadual do SIDRA 6894 e não Curitiba ou uma mediana', async () => {
  const { territorios } = JSON.parse(await readFile(new URL('../public/dados/medianas.json', import.meta.url)));
  const agua = metric('basico', 'aguaRede');
  assert.equal(getValue(territorios.PR, 'basico', agua, 2022), 10106188 / 11390719);
  assert.equal(territorios.PR.basico.semRede, (348994 + 935537) / 11390719);
  assert.equal(territorios.BR.basico.aguaRede, 167511756 / 202083020);
  assert.equal(territorios.BR.tempo.mais1h, 7389443 / 67325501);
  assert.equal(territorios.BR.rua.semRampa, 119905169 / 174162485);
  assert.equal(formatValue(territorios.PR.basico.aguaRede, 'share'), '88,7%');
  assert.equal(formatValue(cities.find((c) => c.name === 'Curitiba').basico.aguaRede, 'share'), '97,8%');
  assert.equal(fraseDe(metric('basico', 'aguaRede'), territorios.PR.basico.aguaRede, territorios.PR.bases),
    '10.106.188 de 11.390.719 pessoas usam principalmente a rede geral de água.');
  assert.equal(fraseDe(metric('tempo', 'mais1h'), territorios.BR.tempo.mais1h,
    { tempo: territorios.BR.bases.tempo, pessoas1h: territorios.BR.tempo.pessoas1h }),
  '7.389.443 de 67.325.501 pessoas levam mais de uma hora só na ida ao trabalho.');
  assert.equal(getValue(territorios.PR, 'basico', agua, 2025), null);
});

test('SIDRA preserva sigilo e ausência de categoria, inclusive sem linha de favela', () => {
  assert.equal(numero('-'), 0);
  for (const marcador of ['...', '..', 'X', null, '']) assert.equal(numero(marcador), null);
  const dados = indicadores({ populacao: { 93: 456 }, agua: { '382/72129': 100, '382/72153': 12 } });
  assert.equal(dados.rua.favela, null);
  assert.equal(dados.basico.semRede, null);
  assert.equal(formatValue(.00001, 'share'), '<0,05%');
  assert.equal(formatValue(.99999, 'share'), '>99,95%');
  assert.equal(formatValue(.76, 'currency'), 'R$ 0,76');
  assert.equal(formatValue(.76, 'total'), 'R$ 0,76');
});

test('DCA exclui pagamentos, subfunções e despesas internas e rejeita partições inconsistentes', () => {
  const linha = (conta, valor, coluna = 'Despesas Liquidadas') => ({ coluna, conta, valor, populacao: 10 });
  const linhas = [linha('Despesas Exceto Intraorçamentárias', 100), linha('12 - Educação', 60), linha('12.361 - Ensino Fundamental', 60),
    linha('10 - Saúde', 10, 'Despesas Pagas'), linha('10 - Saúde', 40), linha('Despesas Intraorçamentárias', 30), linha('12 - Educação', 30)];
  const gasto = resumirFuncoes(linhas);
  assert.equal(gasto.saneamento, null);
  assert.equal(getValue({ fiscal: { 2025: { gasto } } }, 'fiscal', metric('fiscal', 'saudeShare'), 2025), .4);
  assert.equal(resumirFuncoes(linhas.slice(0, 3)).incompleto, true);
  assert.equal(getValue({ fiscal: { 2025: { union: 150, currentRevenue: 100 } } }, 'fiscal', metric('fiscal', 'unionShare'), 2025), null);
});

test('receitas anuais com queda extrema e despesa incompatível são sinalizadas, não viram percentuais', () => {
  const cidades = [
    { name: 'Epitaciolândia', uf: 'AC', fiscal: { 2024: { currentRevenue: 95561773.19 }, 2025: { currentRevenue: 132.01, gasto: { total: 4450338, populacao: 18697 } } } },
    { name: 'Confins', uf: 'MG', fiscal: { 2024: { currentRevenue: 81546970.8 }, 2025: { currentRevenue: 76110.4, gasto: { total: 83333864.79, populacao: 7428 } } } },
    { name: 'Queda explicável sem prova adicional', fiscal: { 2024: { currentRevenue: 100000 }, 2025: { currentRevenue: 50, gasto: { total: 100 } } } },
  ];
  assert.equal(auditarReceitas(cidades).length, 2);
  for (const cidade of cidades.slice(0, 2)) {
    assert.equal(cidade.fiscal[2025].currentRevenue, null);
    assert.match(cidade.fiscal[2025].alerta, /2025.*99,9%.*2024.*participações/);
    assert.match(cidade.fiscal[2025].alertaCartao, /receita corrente atípica/);
    assert.ok(getValue(cidade, 'fiscal', metric('fiscal', 'gastoPc'), 2025) > 0);
    assert.equal(getValue(cidade, 'fiscal', metric('fiscal', 'unionShare'), 2025), null);
  }
  assert.equal(cidades[2].fiscal[2025].currentRevenue, 50);
});

test('ranking não confunde maior com melhor e respeita empates e mediana zero', () => {
  const rows = [0, 0, 0, .3, .3, null].map((value) => ({ value }));
  const facts = describe(.3, rows, metric('basico', 'esgotoPrecario'));
  assert.match(facts[0], /1º maior valor entre 5/);
  assert.match(facts[1], /acima da mediana/);
  assert.deepEqual(describe(null, rows, metric('basico', 'esgotoPrecario')), []);
});
