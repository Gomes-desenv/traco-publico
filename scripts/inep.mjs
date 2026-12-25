import { execFile } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import ExcelJS from 'exceljs';
import { baixar } from './baixar.mjs';
import { inepColumns, inepYear, sources } from '../src/indicadores.mjs';
import { ordemRegioes, ufs } from '../src/mapa.mjs';

const run = promisify(execFile);
const texto = (valor) => {
  if (valor && typeof valor === 'object') valor = valor.result ?? valor.text ?? valor.richText?.map((parte) => parte.text).join('');
  return valor == null ? '' : String(valor).replace(/\s+/g, ' ').trim();
};
const simples = (valor) => texto(valor).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
// INEP publishes rates in percent with "--" when there was no enrolment to measure: that is "no data", never zero.
const taxa = (valor) => {
  const numero = typeof valor === 'number' ? valor : Number(texto(valor).replace(',', '.'));
  if (['', '--', '-'].includes(texto(valor))) return null;
  if (!Number.isFinite(numero) || numero < 0 || numero > 100) throw new Error(`Taxa inválida no INEP: ${valor}`);
  return Math.round(numero * 100) / 10000;
};

async function planilha(url) {
  const pasta = await mkdtemp(join(tmpdir(), 'inep-'));
  await run('unzip', ['-oq', await baixar(url), '*.xlsx', '-d', pasta]);
  // INEP zips ship read-only folders; without this the temporary copy cannot be removed.
  await run('chmod', ['-R', 'u+rwX', pasta]);
  const entradas = await readdir(pasta, { recursive: true, withFileTypes: true });
  const arquivo = entradas.find((entrada) => entrada.isFile() && entrada.name.endsWith('.xlsx'));
  if (!arquivo) throw new Error(`Planilha não encontrada em ${url}`);
  return { pasta, caminho: join(arquivo.parentPath ?? arquivo.path, arquivo.name) };
}

// The sheets carry four header rows; the last one holds stable column codes such as 3_CAT_MED.
async function linhas(url, consumir) {
  const { pasta, caminho } = await planilha(url);
  try {
    const leitor = new ExcelJS.stream.xlsx.WorkbookReader(caminho, { worksheets: 'emit', sharedStrings: 'cache', styles: 'ignore', hyperlinks: 'ignore' });
    for await (const folha of leitor) {
      let colunas = null;
      for await (const linha of folha) {
        const valores = linha.values;
        if (!colunas) {
          if (valores.some((valor) => texto(valor) === 'NU_ANO_CENSO')) colunas = new Map(Array.from(valores, (valor, indice) => [texto(valor), indice]));
          continue;
        }
        const ano = texto(valores[colunas.get('NU_ANO_CENSO')]);
        if (!/^\d{4}$/.test(ano)) continue;
        if (Number(ano) !== inepYear) throw new Error(`INEP: ano incorreto ${ano}.`);
        consumir((codigo) => valores[colunas.get(codigo)], colunas);
      }
      if (!colunas) throw new Error(`Cabeçalho NU_ANO_CENSO ausente em ${url}`);
      break;
    }
  } finally {
    await rm(pasta, { recursive: true, force: true });
  }
}

function leitura(ler) {
  return Object.fromEntries(Object.entries(inepColumns).map(([chave, codigo]) => [chave, taxa(ler(codigo))]));
}

// Dropout rates (taxa de abandono) for every municipality plus the official UF and Brazil rows.
export async function inep() {
  const municipios = new Map();
  let ano = null;
  await linhas(sources.inepMunicipios, (ler, colunas) => {
    for (const codigo of ['CO_MUNICIPIO', 'NO_CATEGORIA', 'NO_DEPENDENCIA', ...Object.values(inepColumns)]) {
      if (!colunas.has(codigo)) throw new Error(`Coluna ${codigo} ausente na planilha municipal do INEP.`);
    }
    if (simples(ler('NO_CATEGORIA')) !== 'total' || simples(ler('NO_DEPENDENCIA')) !== 'total') return;
    const id = Number(texto(ler('CO_MUNICIPIO')));
    if (!id) return;
    if (municipios.has(id)) throw new Error(`Município duplicado no INEP: ${id}`);
    ano ??= Number(texto(ler('NU_ANO_CENSO')));
    municipios.set(id, leitura(ler));
  });
  const nomes = new Map(Object.values(ufs).map(([sigla, nome]) => [simples(nome), sigla]));
  for (const regiao of ordemRegioes) nomes.set(simples(regiao), regiao);
  const agregados = {};
  await linhas(sources.inepUfs, (ler) => {
    if (simples(ler('NO_CATEGORIA')) !== 'total' || simples(ler('NO_DEPENDENCIA')) !== 'total') return;
    const nome = simples(ler('UNIDGEO'));
    const chave = nome === 'brasil' ? 'BR' : nomes.get(nome);
    if (chave && agregados[chave]) throw new Error(`INEP: duplicata ${chave}.`);
    if (chave) agregados[chave] = leitura(ler);
  });
  if (municipios.size < 5500) throw new Error(`INEP: só ${municipios.size} municípios.`);
  if (Object.keys(agregados).length !== 33) throw new Error(`INEP: esperava Brasil + 5 regiões + 27 UFs, veio ${Object.keys(agregados).join(', ')}.`);
  for (const [chave, valores] of [...municipios, ...Object.entries(agregados)]) {
    for (const [nome, valor] of Object.entries(valores)) {
      if (valor != null && (valor < 0 || valor > 1)) throw new Error(`INEP: ${nome} fora de 0–100% em ${chave}.`);
    }
  }
  return { ano, municipios, agregados };
}
