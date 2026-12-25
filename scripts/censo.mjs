import { jsonEmCache } from './baixar.mjs';

const base = 'https://servicodados.ibge.gov.br/api/v3/agregados';
export const censoAno = 2022;

// Each query fixes one SIDRA table/variable set; classifications with several categories become part of the key.
export const consultas = {
  tempo: { tabela: 10330, variaveis: [13376], cls: { 537: [31609, 19429, 79189, 79190, 19431, 19432, 79191, 79192] } },
  meio: { tabela: 10330, variaveis: [13376], cls: { 2088: 'all' } },
  local: { tabela: 10330, variaveis: [13376], cls: { 469: [79176, 12169, 12188, 12189] } },
  esgoto: { tabela: 9397, variaveis: [382], cls: { 11558: 'all' } },
  // SIDRA rejects answers above ~100 mil values, so wide classifications are split in two queries.
  agua: { tabela: 6894, variaveis: [382], cls: { 1821: [72129, 72144, 72145, 72153, 72154, 72155, 72156, 72157, 72158, 72159, 72160] } },
  aguaLigada: { tabela: 6894, variaveis: [382], cls: { 1821: [72145, 72146, 72147, 72148, 72149, 72150, 72151, 72152] } },
  lixo: { tabela: 9541, variaveis: [382], cls: { 67: 'all' } },
  entornoVia: { tabela: 10053, variaveis: [9598], cls: { 11558: [46292], 14: [200, 72246, 72247, 72248, 72250, 72251, 72252, 72254, 72255, 72256, 72258, 72259, 72260] } },
  entornoCalcada: { tabela: 10053, variaveis: [9598], cls: { 11558: [46292], 14: [200, 72266, 72267, 72268, 72274, 72275, 72276, 72278, 72279, 72280, 72281, 72282] } },
  alfa: { tabela: 9542, variaveis: [950], cls: { 59: 'all' } },
  renda: { tabela: 10295, variaveis: [13604, 13431, 13534], cls: { 86: [95251, 2776, 2777, 2779] } },
  classes: { tabela: 10296, variaveis: [13604], cls: { 386: 'all' } },
  favela: { tabela: 9884, variaveis: [9612] },
  populacao: { tabela: 9514, variaveis: [93] },
};

function url({ tabela, variaveis, cls = {} }, nivel) {
  const classificacao = Object.entries(cls).map(([id, cats]) => `${id}[${cats === 'all' ? 'all' : cats.join(',')}]`).join('|');
  return `${base}/${tabela}/periodos/${censoAno}/variaveis/${variaveis.join('|')}?localidades=${nivel}[all]${classificacao ? `&classificacao=${classificacao}` : ''}`;
}

// SIDRA marks: "-" is a true zero; "..", "...", "X" mean not applicable, not available or suppressed.
export function numero(valor) {
  if (valor === '-') return 0;
  if (valor == null || !/^-?\d+(\.\d+)?$/.test(valor)) return null;
  return Number(valor);
}

// Returns Map(localidade → { "variável/categoria[/categoria]": número }).
export async function consultar(consulta, nivel) {
  const resposta = await jsonEmCache(url(consulta, nivel));
  if (!Array.isArray(resposta) || !resposta.length) throw new Error(`IBGE ${consulta.tabela}: resposta vazia em ${nivel}.`);
  const multiplas = Object.entries(consulta.cls ?? {}).filter(([, cats]) => cats === 'all' || cats.length > 1).map(([id]) => id);
  const mapa = new Map();
  for (const variavel of resposta) {
    for (const resultado of variavel.resultados) {
      const cats = multiplas.map((id) => Object.keys(resultado.classificacoes.find((cls) => cls.id === id).categoria)[0]);
      const chave = [variavel.id, ...cats].join('/');
      for (const { localidade, serie } of resultado.series) {
        const id = localidade.id;
        if (!mapa.has(id)) mapa.set(id, {});
        if (chave in mapa.get(id)) throw new Error(`SIDRA ${consulta.tabela}: duplicata ${id}/${chave}`);
        mapa.get(id)[chave] = numero(serie[censoAno]);
      }
    }
  }
  return mapa;
}

const categoriasTempo = ['19429', '79189', '79190', '19431', '19432', '79191', '79192'];
const categoriasMeio = ['79193', '79194', '79195', '79196', '79197', '79198', '79207', '79208', '79209', '79210', '79211', '79212', '79213', '79214'];
const categoriasLocal = ['12169', '12188', '12189'];
// Commuting comes from the Census sample: expanded categories leave out people who did not declare.
const amostra = new Set(['tempo', 'meio', 'local']);

// Exclusive categories must add up to their total. A mismatch means the categories were misread.
const regras = {
  tempo: [['13376/31609', categoriasTempo.map((c) => `13376/${c}`)]],
  meio: [['13376/79488', categoriasMeio.map((c) => `13376/${c}`)]],
  local: [['13376/79176', categoriasLocal.map((c) => `13376/${c}`)]],
  esgoto: [
    ['382/46292', ['46290', '72112', '72113', '92858', '72114', '72115', '92861'].map((c) => `382/${c}`)],
    ['382/46290', ['72110', '72111'].map((c) => `382/${c}`)],
  ],
  agua: [
    ['382/72129', ['72144', '72145', '72153'].map((c) => `382/${c}`)],
    ['382/72153', ['72154', '72155', '72156', '72157', '72158', '72159', '72160'].map((c) => `382/${c}`)],
  ],
  aguaLigada: [['382/72145', ['72146', '72147', '72148', '72149', '72150', '72151', '72152'].map((c) => `382/${c}`)]],
  lixo: [
    ['382/10972', ['2520', '72122', '72123', '72124', '1091'].map((c) => `382/${c}`)],
    ['382/2520', ['72120', '72121'].map((c) => `382/${c}`)],
  ],
  entornoVia: [['72246', '72247', '72248'], ['72250', '72251', '72252'], ['72254', '72255', '72256'], ['72258', '72259', '72260']]
    .map((trio) => ['9598/200', trio.map((c) => `9598/${c}`)]),
  entornoCalcada: [['72266', '72267', '72268'], ['72274', '72275', '72276'], ['72278', '72279', '72280', '72281', '72282']]
    .map((trio) => ['9598/200', trio.map((c) => `9598/${c}`)]),
  alfa: [['950/93024', ['1023', '1024'].map((c) => `950/${c}`)]],
  classes: [['13604/9680', ['9681', '9682', '9683', '9684', '9685', '9686', '9687', '9688', '9689', '9690', '9692'].map((c) => `13604/${c}`)]],
};

// Totals that must match across levels (sum of municipalities = state = Brazil).
const somaveis = {
  tempo: ['13376/31609'], meio: ['13376/79488'], local: ['13376/79176'], esgoto: ['382/46292', '382/92861'], agua: ['382/72129', '382/72144', '382/72153'], aguaLigada: ['382/72145'],
  lixo: ['382/10972'], entornoVia: ['9598/200', '9598/72247'], entornoCalcada: ['9598/200', '9598/72267'], alfa: ['950/93024', '950/1024'], classes: ['13604/9680'],
  favela: ['9612'], populacao: ['93'],
};

function conferirSomas(nome, mapa, nivel, problemas) {
  for (const [id, valores] of mapa) {
    for (const [total, partes] of regras[nome] ?? []) {
      const lidos = [valores[total], ...partes.map((parte) => valores[parte])];
      if (lidos.some((valor) => valor == null)) {
        problemas.push(`${nome} ${id}: categoria sem valor`);
        continue;
      }
      const soma = partes.reduce((acc, parte) => acc + valores[parte], 0);
      // Unreported commutes can reduce, but never inflate, the sum except for rounding.
      const folga = amostra.has(nome) && soma < valores[total] ? valores[total] * (nivel === 'N6' ? 1 : 0.03) : 5;
      if (Math.abs(soma - valores[total]) > folga) problemas.push(`${nome} ${id}: ${total} = ${valores[total]}, soma das partes = ${soma}`);
    }
  }
}

function conferirNiveis(nome, n6, n3, n2, n1, problemas) {
  // Expanded sample weights and disclosure-control rounding make sums differ by a handful of people.
  const folga = (valor) => amostra.has(nome) ? Math.max(30, Math.abs(valor) * 1e-4) : Math.max(5, Math.abs(valor) * 1e-5);
  for (const chave of somaveis[nome] ?? []) {
    const porUf = new Map();
    for (const [id, valores] of n6) porUf.set(id.slice(0, 2), (porUf.get(id.slice(0, 2)) ?? 0) + (valores[chave] ?? 0));
    for (const [uf, valores] of n3) {
      if (Math.abs((porUf.get(uf) ?? 0) - (valores[chave] ?? 0)) > folga(valores[chave] ?? 0)) problemas.push(`${nome} ${chave}: municípios de ${uf} somam ${porUf.get(uf)}, UF publica ${valores[chave]}`);
    }
    // The first digit of a UF code is its region (1 Norte … 5 Centro-Oeste).
    const porRegiao = new Map();
    for (const [uf, valores] of n3) porRegiao.set(uf[0], (porRegiao.get(uf[0]) ?? 0) + (valores[chave] ?? 0));
    for (const [regiao, valores] of n2) {
      if (Math.abs((porRegiao.get(regiao) ?? 0) - (valores[chave] ?? 0)) > folga(valores[chave] ?? 0)) problemas.push(`${nome} ${chave}: UFs da região ${regiao} somam ${porRegiao.get(regiao)}, região publica ${valores[chave]}`);
    }
    const brasil = [...n3.values()].reduce((acc, valores) => acc + (valores[chave] ?? 0), 0);
    const publicado = n1.get('1')?.[chave];
    if (!(Math.abs(brasil - publicado) <= folga(publicado))) problemas.push(`${nome} ${chave}: UFs somam ${brasil}, Brasil publica ${publicado}`);
  }
}

const parte = (num, den) => num == null || !(den > 0) ? null : num / den;
const soma = (...valores) => valores.some((valor) => valor == null) ? null : valores.reduce((acc, valor) => acc + valor, 0);
const reais = (valor) => valor == null ? null : Math.round(valor * 100) / 100;

// One function computes every indicator, so municipalities, states and Brazil use exactly the same formula.
export function indicadores(d) {
  const g = (nome, chave) => d[nome]?.[chave] ?? null;
  const t = (c) => g('tempo', `13376/${c}`);
  const m = (c) => g('meio', `13376/${c}`);
  const l = (c) => g('local', `13376/${c}`);
  const e = (c) => g('esgoto', `382/${c}`);
  const a = (c) => g('agua', `382/${c}`);
  const x = (c) => g('lixo', `382/${c}`);
  const en = (c) => g('entornoVia', `9598/${c}`) ?? g('entornoCalcada', `9598/${c}`);
  const al = (c) => g('alfa', `950/${c}`);
  const r = (v, c) => g('renda', `${v}/${c}`);
  const k = (c) => g('classes', `13604/${c}`);
  const baseTempo = t(31609);
  const baseMeio = m(79488);
  const baseLocal = l(79176);
  const mais1h = soma(t(19432), t(79191), t(79192));
  const mediaPor = (cats) => {
    const pessoas = cats.map((c) => r(13604, c));
    const medias = cats.map((c) => r(13431, c));
    if (pessoas.some((p) => !(p >= 500)) || medias.some((valor) => valor == null)) return null;
    return pessoas.reduce((acc, p, i) => acc + p * medias[i], 0) / pessoas.reduce((acc, p) => acc + p, 0);
  };
  const branca = mediaPor([2776]);
  const negra = mediaPor([2777, 2779]);
  const favela = g('favela', '9612');
  const populacao = g('populacao', '93');
  return {
    bases: { agua: a(72129), rede: a(72144), tempo: baseTempo, entorno: en(200) },
    tempo: {
      mais1h: parte(mais1h, baseTempo),
      pessoas1h: baseTempo == null ? null : mais1h,
      mais2h: parte(soma(t(79191), t(79192)), baseTempo),
      coletivo: parte(soma(m(79207), m(79208), m(79209), m(79210)), baseMeio),
      outraCidade: parte(l(12188), baseLocal),
    },
    basico: {
      esgotoPrecario: parte(soma(e(72113), e(92858), e(72114), e(72115), e(92861)), e(46292)),
      valaRio: soma(e(92858), e(72114)),
      semBanheiro: e(92861),
      aguaRede: parte(a(72144), a(72129)),
      semRede: parte(soma(a(72145), a(72153)), a(72129)),
      aguaRio: soma(g('aguaLigada', '382/72151'), a(72159)),
      lixo: parte(soma(x(72122), x(72123), x(72124), x(1091)), x(10972)),
    },
    futuro: {
      naoAlfa: parte(al(1024), al(93024)),
      naoAlfaN: al(1024),
    },
    rua: {
      semCalcada: parte(en(72267), en(200)),
      semRampa: parte(en(72275), en(200)),
      semBueiro: parte(en(72251), en(200)),
      semIluminacao: parte(en(72255), en(200)),
      semPavimento: parte(en(72247), en(200)),
      semArvore: parte(en(72278), en(200)),
      favela: populacao > 0 && favela != null ? parte(favela, populacao) : null,
      favelaN: populacao > 0 ? favela : null,
    },
    renda: {
      mediana: reais(r(13534, 95251)),
      ateMeio: parte(soma(k(9681), k(9682), k(9692)), k(9680)),
      ateQuarto: parte(soma(k(9681), k(9692)), k(9680)),
      gapRaca: branca && negra ? Math.round((branca / negra) * 1000) / 1000 : null,
      media: reais(r(13431, 95251)),
    },
  };
}

const nomesRegioes = { 1: 'Norte', 2: 'Nordeste', 3: 'Sudeste', 4: 'Sul', 5: 'Centro-Oeste' };

// Downloads every table at municipality (N6), state (N3), region (N2) and national (N1) level and validates them.
export async function censo() {
  const niveis = { N6: {}, N3: {}, N2: {}, N1: {} };
  const problemas = [];
  for (const [nome, consulta] of Object.entries(consultas)) {
    for (const nivel of Object.keys(niveis)) niveis[nivel][nome] = await consultar(consulta, nivel);
    for (const nivel of Object.keys(niveis)) conferirSomas(nome, niveis[nivel][nome], nivel, problemas);
    conferirNiveis(nome, niveis.N6[nome], niveis.N3[nome], niveis.N2[nome], niveis.N1[nome], problemas);
  }
  if (problemas.length) {
    const porTabela = Object.groupBy(problemas, (texto) => texto.split(' ')[0]);
    throw new Error(`Censo inconsistente (${problemas.length}):\n${Object.values(porTabela).flatMap((lista) => lista.slice(0, 4)).join('\n')}`);
  }
  for (const [nivel, tabelas] of Object.entries(niveis)) {
    for (const [nome, tabela] of Object.entries(tabelas)) {
      if (nivel === 'N6' && nome === 'favela') continue;
      if (tabela.size !== tabelas.populacao.size || [...tabelas.populacao.keys()].some((id) => !tabela.has(id))) {
        throw new Error(`IBGE: códigos incompletos em ${nome}/${nivel}.`);
      }
    }
  }
  const juntar = (nivel, id) => Object.fromEntries(Object.keys(consultas).map((nome) => [nome, niveis[nivel][nome].get(id)]));
  const municipios = new Map();
  for (const id of niveis.N6.populacao.keys()) municipios.set(Number(id), indicadores(juntar('N6', id)));
  const ufs = Object.fromEntries([...niveis.N3.populacao.keys()].map((id) => [id, indicadores(juntar('N3', id))]));
  const regioes = Object.fromEntries([...niveis.N2.populacao.keys()].map((id) => [nomesRegioes[id], indicadores(juntar('N2', id))]));
  if (Object.keys(regioes).length !== 5 || Object.keys(ufs).length !== 27) throw new Error('Censo: esperava 27 UFs e 5 regiões.');
  return { municipios, ufs, regioes, brasil: indicadores(juntar('N1', '1')) };
}
