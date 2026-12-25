import assert from 'node:assert/strict';
import test from 'node:test';
import { arteCartao } from './arte-cartao.mjs';
import { canais, legendaDado, lerRecorte, linkRecorte } from './cartao-dados.mjs';

const dado = {
  cidade: { name: 'Cidade & <teste>', uf: 'SP', x: 427, y: 313 },
  ano: '2019 · até 30 min',
  camada: 'Mobilidade',
  valor: 'Sem dados',
  semDado: true,
  indicador: 'Com acesso a uma unidade de saúde',
  frase: 'Sem dado não é zero. É uma pergunta sem resposta.',
  fonte: 'Fonte & dados',
  cor: '#ff83ac',
  paths: [
    { sigla: 'SP', regiao: 'Sudeste', d: 'M420 305H435V320Z' },
    { sigla: 'RJ', regiao: 'Sudeste', d: 'M440 305H450V315Z' },
    { sigla: 'BA', regiao: 'Nordeste', d: 'M470 240H485V280Z' },
  ],
  bounds: new Map([['Sudeste', [[420, 305], [450, 320]]]]),
};
const formato = canais.instagram.formatos.find(({ id }) => id === 'stories');
const svg = (recorte, opcoes = {}) => decodeURIComponent(arteCartao(dado, formato, {
  recorte, zoom: 1, horizontal: 0, vertical: 0, ...opcoes,
}).split(',')[1]);

test('links preservam a cidade fora da amostra, o nível territorial e o ano correto do indicador', () => {
  const cidades = [{ id: 4113700 }];
  const recorte = { municipio: 4113700, indicador: 'naoAlfa', periodo: 2022, camada: 'futuro', territorio: 'uf' };
  const url = new URL(linkRecorte('https://exemplo.org/atlas/', recorte));
  assert.equal(url.pathname, '/atlas/');
  assert.equal(lerRecorte(url.search, cidades).territorio, 'uf');
  assert.equal(lerRecorte(url.search.replace('2022', '2025'), cidades), null);
  assert.equal(lerRecorte(url.search, []), null);
});

test('texto e cartão estaduais identificam a UF e a fonte sem um ponto municipal', () => {
  const uf = { ...dado, territorio: 'uf', local: 'Paraná · UF', cidade: { ...dado.cidade, uf: 'PR' },
    valor: '88,7%', ano: '2022', semDado: false, indicador: 'Água da rede', universo: 'Moradores pesquisados',
    fonte: 'IBGE · SIDRA 6894', urlFonte: 'https://sidra.ibge.gov.br/tabela/6894' };
  const arte = decodeURIComponent(arteCartao(uf, formato, { recorte: 'brasil', zoom: 1, horizontal: 0, vertical: 0 }));
  for (const texto of ['Paraná · UF', '88,7%', '2022', uf.fonte, uf.universo]) {
    assert.ok(arte.includes(texto));
    assert.ok(legendaDado(uf).includes(texto));
  }
  assert.ok(legendaDado(uf).includes(uf.urlFonte));
  assert.doesNotMatch(arte, /<circle cx="427"/);
});

test('legenda e cartão assinalam a validação de qualidade de uma série fiscal', () => {
  const dadoFiscal = { ...dado, territorio: 'cidade', local: 'Epitaciolândia · AC', ano: '2025', valor: 'R$ 238',
    universo: 'Despesas liquidadas.', alerta: 'Receita corrente atípica; retirada das participações.' };
  const legenda = legendaDado(dadoFiscal);
  assert.ok(legenda.includes(dadoFiscal.alerta));
  const imagem = decodeURIComponent(arteCartao(dadoFiscal, formato, { recorte: 'brasil', zoom: 1, horizontal: 0, vertical: 0 }).split(',')[1]);
  assert.ok(imagem.includes(dadoFiscal.alerta));
});

test('a imagem preserva ausência, período e fonte e escapa textos com marcação', () => {
  const imagem = svg('brasil');
  assert.match(imagem, /Cidade &amp; &lt;teste&gt; · SP/);
  assert.match(imagem, />Sem dados<\/text>/);
  assert.match(imagem, /2019 · até 30 min/);
  assert.match(imagem, /Fonte: Fonte &amp; dados/);
  assert.match(imagem, /TRAÇO PÚBLICO · PROJETO INDEPENDENTE/);
  assert.doesNotMatch(imagem, /<teste>|NaN/);
});

test('o recorte regional muda o viewport, destaca a região certa e mantém a cidade real', () => {
  const brasil = svg('brasil');
  const regiao = svg('regiao', { horizontal: 14 });
  const viewport = (imagem) => /<svg x="[^"]+"[^>]*viewBox="([^"]+)"/.exec(imagem)[1];
  assert.notEqual(viewport(brasil), viewport(regiao));
  assert.match(brasil, /M440 305H450V315Z" fill="#383b34"/);
  assert.match(regiao, /M440 305H450V315Z" fill="#ff83ac"/);
  assert.match(regiao, /M470 240H485V280Z" fill="#383b34"/);
  assert.match(regiao, /<circle cx="427" cy="313"/);
});

test('todo formato oferecido gera a arte no tamanho prometido e com instrução', () => {
  for (const [id, canal] of Object.entries(canais)) {
    assert.ok(canal.dica, id);
    for (const item of canal.formatos) {
      const imagem = decodeURIComponent(arteCartao(dado, item, { recorte: 'regiao', zoom: 1, horizontal: 0, vertical: 0 }).split(',')[1]);
      assert.match(imagem, new RegExp(`width="${item.largura}" height="${item.altura}"`), `${id}/${item.id}`);
      assert.match(imagem, /TRAÇO PÚBLICO · PROJETO INDEPENDENTE/, `${id}/${item.id} mantém a referência do site`);
      assert.doesNotMatch(imagem, /NaN|undefined/, `${id}/${item.id}`);
      assert.ok(item.info, `${id}/${item.id}`);
    }
  }
});
