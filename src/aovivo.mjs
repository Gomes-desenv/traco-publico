const base = import.meta.env?.BASE_URL ?? '/';
const memoria = new Map();

function lembrar(chave, carregar) {
  if (!memoria.has(chave)) memoria.set(chave, carregar().catch((erro) => { memoria.delete(chave); throw erro; }));
  return memoria.get(chave);
}

async function json(url, opcoes) {
  const resposta = await fetch(url, opcoes);
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  return resposta.json();
}

export const normalizar = (texto) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').replace(/[-'’]/g, ' ').trim();

// Name prefix matches first, then word starts, then anywhere; ties go to the most populous. "belem pa" also filters by UF.
export function buscarMunicipios(itens, termo, limite = 8) {
  const partes = normalizar(termo).split(/[\s,/-]+/).filter(Boolean);
  if (!partes.length) return [];
  const ufs = new Set(itens.map((item) => item.uf.toLowerCase()));
  const uf = partes.length > 1 && ufs.has(partes.at(-1)) ? partes.pop() : null;
  const consulta = partes.join(' ');
  const pontuados = [];
  for (const item of itens) {
    if (uf && item.uf.toLowerCase() !== uf) continue;
    const posicao = item.chave.indexOf(consulta);
    if (posicao < 0) continue;
    const nota = item.chave === consulta ? -1 : posicao === 0 ? 0 : item.chave[posicao - 1] === ' ' ? 1 : 2;
    pontuados.push([nota, item]);
  }
  return pontuados.sort(([a, x], [b, y]) => a - b || (y.populacao ?? 0) - (x.populacao ?? 0)).slice(0, limite).map(([, item]) => item);
}

export async function consultarMunicipio(id, uf, versao) {
  const dados = await lembrar(uf, async () => {
    const arquivo = await json(`${base}dados/uf/${uf}.json?v=${encodeURIComponent(versao)}`);
    if (arquivo.gerado !== versao || !Array.isArray(arquivo.cidades)) throw new Error('Base municipal incompatível.');
    return arquivo;
  });
  const cidade = dados.cidades.find((item) => item.id === id && item.uf === uf);
  if (!cidade) throw new Error('Município fora da base.');
  return cidade;
}
