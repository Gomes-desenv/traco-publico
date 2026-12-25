import assert from 'node:assert/strict';
import test from 'node:test';
import { encaixarAltura, lembrarTinta, misturas, sortearTons, tonsValidos } from './oficina.mjs';
import { aleatorio } from './tijolos.mjs';

test('a alça da oficina encaixa na altura mais próxima e um peteleco pula para a próxima', () => {
  const paradas = [140, 420, 760];
  assert.equal(encaixarAltura(300, paradas), 420);
  assert.equal(encaixarAltura(250, paradas), 140);
  assert.equal(encaixarAltura(150, paradas, -0.9), 420);
  assert.equal(encaixarAltura(700, paradas, 0.9), 420);
  assert.equal(encaixarAltura(770, paradas, -0.9), 760);
});

test('minhas tintas guardam a mais recente primeiro, sem repetir e com limite', () => {
  let lista = lembrarTinta([], ['#ff0000']);
  lista = lembrarTinta(lista, ['#00ff00', '#0000ff']);
  lista = lembrarTinta(lista, ['#ff0000']);
  assert.deepEqual(lista, [['#ff0000'], ['#00ff00', '#0000ff']]);
  assert.equal(Array.from({ length: 12 }, (_, i) => [`#0000${String(i).padStart(2, '0')}`]).reduce((l, t) => lembrarTinta(l, t, 8), []).length, 8);
});

test('a paleta ignora cores inválidas no cache sem descartar as misturas válidas', () => {
  const salvas = [null, [], [['#123456']], ['#cc99ff', '#fff'], ['#00ff55', '#dd2288'], Array(8).fill('#aabbcc')];
  assert.deepEqual(salvas.filter(tonsValidos), [['#00ff55', '#dd2288']]);
});

test('sortear cria de 2 a 4 tons hexadecimais e é reproduzível com a mesma sorte', () => {
  for (let semente = 1; semente < 40; semente += 1) {
    const tons = sortearTons(aleatorio(semente));
    assert.ok(tons.length >= 2 && tons.length <= 4, tons.join());
    tons.forEach((tom) => assert.match(tom, /^#[0-9a-f]{6}$/));
    assert.deepEqual(sortearTons(aleatorio(semente)), tons);
  }
});

test('Brasil mantém faixas verde, amarela e azul; as chamas sobem do vermelho para o miolo claro', () => {
  const brasil = misturas.find(([nome]) => nome === 'Brasil')[1];
  assert.equal(brasil.amostrar(0.05), '#009c3b');
  assert.equal(brasil.amostrar(0.42), '#ffdf00');
  assert.equal(brasil.amostrar(0.75), '#002776');
  const chamas = misturas.find(([nome]) => nome === 'Chamas de fogo')[1];
  assert.equal(chamas.amostrar(0), '#5c0600');
  assert.equal(chamas.amostrar(1), '#fffbe0');
});
