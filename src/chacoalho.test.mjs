import assert from 'node:assert/strict';
import test from 'node:test';
import { criarDetector, registrarMovimento } from './chacoalho.mjs';

test('vaivém rápido chacoalha a lata; movimento contínuo ou lento não', () => {
  const rapido = criarDetector();
  const resultados = [0, 30, 0, 30, 0].map((x, i) => registrarMovimento(rapido, x, i * 80));
  assert.deepEqual(resultados, [false, false, false, false, true]);

  const reto = criarDetector();
  assert.ok([0, 30, 60, 90, 120, 150].every((x, i) => !registrarMovimento(reto, x, i * 80)));

  const lento = criarDetector();
  assert.ok([0, 30, 0, 30, 0].every((x, i) => !registrarMovimento(lento, x, i * 400)));

  const tremido = criarDetector();
  assert.ok([0, 2, 0, 2, 0, 2].every((x, i) => !registrarMovimento(tremido, x, i * 40)));
});
