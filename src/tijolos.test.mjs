import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutTijolos } from './tijolos.mjs';

test('a obra avança da esquerda para a direita em todas as fiadas, tijolo por tijolo', () => {
  for (const [largura, altura, tempo] of [[900, 600], [320, 360], [640, 480, 1200]]) {
    const { tijolos, queda, junta, duracao } = layoutTijolos(largura, altura, { duracao: tempo });
    assert.equal(tijolos[0].inicio, 0);
    assert.equal(tijolos.at(-1).inicio + queda, duracao);
    const anteriores = new Map();
    const metade = (duracao - queda) / 2;
    for (const [i, t] of tijolos.entries()) {
      if (i) assert.ok(t.inicio > tijolos[i - 1].inicio);
      const anterior = anteriores.get(t.linha);
      if (anterior) assert.equal(t.x, anterior.x + anterior.w + junta);
      else assert.ok(t.x <= junta / 2);
      anteriores.set(t.linha, t);
      if (t.x < largura / 4) assert.ok(t.inicio < metade, 'a esquerda já começou');
      if (t.x > largura * 0.75) assert.ok(t.inicio > metade, 'a direita ainda não começou');
    }
    for (const t of anteriores.values()) assert.ok(t.x + t.w + junta >= largura);
    assert.ok(Math.min(...tijolos.map((t) => t.y)) <= junta / 2);
  }
});

test('a mesma semente monta o mesmo muro, com fiadas em amarração meia-vez', () => {
  const a = layoutTijolos(500, 300);
  const b = layoutTijolos(500, 300);
  assert.deepEqual(a, b);
  const par = a.tijolos.find((t) => t.linha === 0);
  const impar = a.tijolos.find((t) => t.linha === 1);
  assert.equal(par.x - impar.x, par.w / 2);
});
