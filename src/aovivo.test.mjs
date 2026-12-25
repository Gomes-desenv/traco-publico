import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarMunicipios, normalizar } from './aovivo.mjs';
import { validarConsulta } from '../api/siconfi.js';

const itens = [
  ['Juazeiro', 'BA', 237821], ['Juazeiro do Norte', 'CE', 286120], ['Juazeirinho', 'PB', 18000],
  ['Santa Maria', 'RS', 271735], ['Santa Maria', 'DF', 0], ['Itamaria', 'MG', 5000],
].map(([name, uf, populacao], id) => ({ id, name, uf, populacao, chave: normalizar(name) }));

test('busca ignora acento, prioriza início do nome e população', () => {
  assert.deepEqual(buscarMunicipios(itens, 'JUAZ').map((item) => item.name), ['Juazeiro do Norte', 'Juazeiro', 'Juazeirinho']);
  assert.deepEqual(buscarMunicipios(itens, 'maria').map((item) => item.name), ['Santa Maria', 'Santa Maria', 'Itamaria']);
});

test('busca aceita a UF no fim do termo', () => {
  assert.deepEqual(buscarMunicipios(itens, 'santa maria df').map((item) => item.uf), ['DF']);
  assert.deepEqual(buscarMunicipios(itens, 'juazeiro, ba').map((item) => item.uf), ['BA']);
});

test('busca mantém o nome composto, normaliza hífens e apóstrofos e filtra UF', () => {
  const cidades = [
    { id: 1, name: 'São José do Vale do Rio Preto', uf: 'RJ', chave: normalizar('São José do Vale do Rio Preto'), populacao: 1 },
    { id: 2, name: 'Olho d’Água das Flores', uf: 'AL', chave: normalizar('Olho d’Água das Flores'), populacao: 1 },
    { id: 3, name: 'Pau-d’Arco', uf: 'TO', chave: normalizar('Pau-d’Arco'), populacao: 1 },
  ];
  assert.deepEqual(buscarMunicipios(cidades, 'sao jose do vale rj').map((item) => item.id), [1]);
  assert.deepEqual(buscarMunicipios(cidades, 'olho d agua al').map((item) => item.id), [2]);
  assert.deepEqual(buscarMunicipios(cidades, 'pau d arco to').map((item) => item.id), [3]);
});

test('proxy do SICONFI só aceita a consulta DCA do site', () => {
  const consulta = (extra) => new URLSearchParams({ an_exercicio: '2024', no_anexo: 'DCA-Anexo I-C', id_ente: '3550308', ...extra });
  assert.equal(validarConsulta(consulta()), null);
  assert.match(validarConsulta(consulta({ id_ente: '35' })), /id_ente/);
  assert.match(validarConsulta(consulta({ no_anexo: 'RREO-Anexo 01' })), /no_anexo/);
  assert.match(validarConsulta(consulta({ an_exercicio: '2999' })), /an_exercicio/);
});
