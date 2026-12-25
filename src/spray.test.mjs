import assert from 'node:assert/strict';
import test from 'node:test';
import { cobrirLetra, criarTinta } from './spray.mjs';

test('uma repintura completa só aos 70% da nova tinta, sem contar a mesma área duas vezes', () => {
  const amostras = Array.from({ length: 10 }, (_, x) => ({ x, y: 0 }));
  const antiga = cobrirLetra(amostras, undefined, 'lima', 4.5, 0, 5);
  assert.equal(antiga.completa, true);
  assert.equal(cobrirLetra(amostras, antiga, 'neon', 25, 0, 3), antiga);
  let nova = cobrirLetra(amostras, antiga, 'neon', 2.5, 0, 2.5);
  assert.equal(nova.restantes.length, 4);
  nova = cobrirLetra(amostras, nova, 'neon', 2.5, 0, 2.5);
  assert.equal(nova.restantes.length, 4);
  assert.equal(nova.completa, false);
  nova = cobrirLetra(amostras, nova, 'neon', 6, 0, 0.5);
  assert.equal(nova.restantes.length, 3);
  assert.equal(nova.completa, true);
});

test('o degradê usa as cores inicial, intermediária e final escolhidas', () => {
  const tinta = criarTinta(['#ff0000', '#00ff00', '#0000ff']);
  assert.deepEqual([-0.5, 0.25, 0.5, 0.75, 1.5].map(tinta.amostrar),
    ['#ff0000', '#808000', '#00ff00', '#008080', '#0000ff']);
});
