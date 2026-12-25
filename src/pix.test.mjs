import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brCode, crc16 } from './pix.mjs';

test('CRC16-CCITT bate com o vetor de referência', () => {
  assert.equal(crc16('123456789'), '29B1');
});

test('BR Code usa os dados fornecidos, normaliza acentos e fecha com CRC válido', () => {
  const codigo = brCode({
    chave: 'chave-teste-0001',
    nome: 'Projeto de Dados Públicos e Cidadania',
    cidade: 'Brasília',
    identificador: 'TESTE',
  });
  assert.ok(codigo.startsWith('000201'));
  assert.ok(codigo.includes('chave-teste-0001'));
  assert.ok(codigo.includes('5925PROJETO DE DADOS PUBLICOS6008BRASILIA'));
  assert.equal(codigo.slice(-4), crc16(codigo.slice(0, -4)));
  const ids = [];
  for (let i = 0; i < codigo.length; i += 4 + Number(codigo.slice(i + 2, i + 4))) ids.push(codigo.slice(i, i + 2));
  assert.deepEqual(ids, ['00', '26', '52', '53', '58', '59', '60', '62', '63'], 'sem campo 54: quem apoia escolhe o valor');
});
