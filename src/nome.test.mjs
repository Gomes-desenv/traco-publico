import assert from 'node:assert/strict';
import test from 'node:test';
import { limitarNome, normalizarNome } from './nome.mjs';
import { layoutAssinatura, quebrarLinhas } from './pixo.mjs';

test('o nome aceita várias palavras e corta em 100 caracteres contando espaços', () => {
  assert.equal(normalizarNome('  João   Pedro da Silva '), 'João Pedro da Silva');
  assert.equal(limitarNome('Ana '), 'Ana ');
  assert.equal(normalizarNome('Zé!!\n<b>'), 'Zé!! <b>');
  assert.equal(Array.from(limitarNome('a b '.repeat(40))).length, 100);
  assert.equal(Array.from(limitarNome('😀'.repeat(120))).length, 100);
  assert.equal(normalizarNome(null), '');
});

test('a quebra respeita as colunas, mesmo com palavra gigante', () => {
  const linhas = quebrarLinhas('Gabriel de Souza Albuquerque Constantinopolitano', 14);
  assert.ok(linhas.every((linha) => Array.from(linha).length <= 14));
  assert.equal(linhas.join(' ').replace(/ /g, ''), 'GabrieldeSouzaAlbuquerqueConstantinopolitano');
});

test('assinatura de 100 caracteres fica com poucas linhas e sem NaN', () => {
  for (const nome of ['Gabriel', 'x'.repeat(100), normalizarNome('Maria Clara '.repeat(10)), 'Ñandú Çé 123 ?!']) {
    const { linhas, largura, altura } = layoutAssinatura(nome);
    assert.ok(linhas.length <= 7, `${nome}: ${linhas.length} linhas`);
    assert.ok(Number.isFinite(largura) && Number.isFinite(altura));
    assert.ok(linhas.every(({ d }) => d && !d.includes('NaN') && !d.includes('undefined')));
  }
});
