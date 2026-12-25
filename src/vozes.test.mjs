import assert from 'node:assert/strict';
import test from 'node:test';
import { citacoesAutorizadas, frasesOriginais, montarVozes, palavraEmDestaque, validarCitacao, vozes } from './vozes.mjs';

test('os trechos autorizados voltam com os créditos originais', () => {
  assert.deepEqual(
    vozes.map(({ artista, musica }) => [artista, musica]),
    [
      ['Djonga', 'Hoje Não'],
      ['Fabio Brazza', 'Meritocracia'],
      ["Racionais MC's", 'Vida Loka, Pt. 2'],
      ['Emicida', 'Cê Lá Faz Ideia?'],
    ],
  );
  assert.deepEqual(montarVozes(), citacoesAutorizadas);
});

test('sem citações autorizadas, a seção usa frases originais creditadas ao projeto', () => {
  const lista = montarVozes([]);
  assert.deepEqual(lista.map(({ texto }) => texto), frasesOriginais);
  assert.ok(lista.every(({ artista, musica }) => artista === 'Traço Público' && musica === 'Frase original'));
});

test('a rolagem percorre os trechos até a última palavra visível', () => {
  const lista = montarVozes([]);
  assert.deepEqual(palavraEmDestaque(0), { frase: 0, palavra: 0 });
  const fim = palavraEmDestaque(1, lista);
  assert.equal(fim.frase, lista.length - 1);
  assert.equal(fim.palavra, frasesOriginais.at(-1).match(/\S+/gu).length - 1);
});

test('o espaço de rolagem é proporcional às palavras, sem contar espaços e quebras de linha', () => {
  const lista = [{ texto: '  Uma\n' }, { texto: '\n duas   três\nquatro  ' }];
  assert.deepEqual(palavraEmDestaque(-1, lista), { frase: 0, palavra: 0 });
  assert.deepEqual(palavraEmDestaque(0.25, lista), { frase: 1, palavra: 0 });
  assert.deepEqual(palavraEmDestaque(0.5, lista), { frase: 1, palavra: 1 });
  assert.deepEqual(palavraEmDestaque(1.1, lista), { frase: 1, palavra: 2 });
});

test('citações autorizadas exigem crédito, validam minuto opcional e limitam trechos', () => {
  const ok = { texto: 'Trecho curto', artista: 'Artista', musica: 'Música', minuto: '1:05', link: 'https://exemplo.com' };
  assert.deepEqual(validarCitacao(ok), []);
  assert.deepEqual(montarVozes([ok]), [ok]);
  assert.ok(validarCitacao({ ...ok, minuto: '65' }).length);
  assert.deepEqual(validarCitacao({ texto: 'Trecho curto', artista: 'Artista', musica: 'Música' }), []);
  assert.ok(validarCitacao({ ...ok, texto: 'x'.repeat(241) }).length);
  assert.throws(() => montarVozes([{ texto: 'sem crédito' }]), /Citação 1 inválida/);
});
