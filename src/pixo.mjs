// Pixação: tall, straight strokes with spikes and crossbars that overshoot,
// but every letter keeps its skeleton so it stays legible.
const formas = {
  A: '0,30 6,0 12,30|-2,19 14,16', B: '1,31 1,-1 10,2 11,11 2,15 12,18 12,28 1,30', C: '12,1 1,0 1,30 12,29',
  D: '1,30 1,0 9,2 12,10 12,22 8,29 1,30|1,0 -1,-3', E: '12,0 1,1 1,30 12,29|1,15 10,13', F: '12,0 1,1 1,32|1,15 10,13',
  G: '12,1 1,0 1,30 12,29 12,17 6,17', H: '1,0 1,30|11,-3 11,30|1,16 11,14', I: '2,0 10,-1|6,-1 6,30|2,30 10,30',
  J: '4,0 12,-1 12,26 7,30 1,26', K: '1,-2 1,30|12,0 1,17 12,31', L: '1,-3 1,30 13,28', M: '0,30 1,0 6,17 11,0 12,30',
  N: '1,30 1,0 11,30 11,-3', O: '3,0 11,0 11,30 1,30 1,3 3,0', P: '1,32 1,0 11,1 11,14 1,16',
  Q: '3,0 11,0 11,30 1,30 1,3 3,0|7,24 13,33', R: '1,31 1,0 11,1 11,13 3,16 12,31', S: '12,1 1,0 1,14 11,16 11,30 0,29',
  T: '-1,1 13,-1|6,0 6,31', U: '1,-2 1,30 11,30 11,-2', V: '0,-1 6,30 12,-1', W: '0,-1 2,30 6,14 10,30 12,-1',
  X: '0,0 12,30|12,-1 0,31', Y: '0,-1 6,15 12,-1|6,15 6,31', Z: '0,1 12,0 0,30 13,29',
  0: '3,0 11,0 11,30 1,30 1,3 3,0|11,0 1,30', 1: '2,6 7,0 7,30|3,30 11,30', 2: '1,4 4,0 11,1 11,12 1,30 12,29',
  3: '1,1 11,0 5,13 11,16 11,30 1,29', 4: '9,31 9,-1 0,20 13,19', 5: '12,0 2,1 1,13 11,14 11,30 1,29',
  6: '11,0 1,1 1,30 11,30 11,15 1,15', 7: '0,1 12,0 4,31', 8: '1,0 11,0 11,30 1,30 1,0|1,15 11,15', 9: '11,15 1,15 1,0 11,0 11,30 1,30',
  '.': '2,28 3,30', ',': '3,27 1,33', '!': '3,-1 3,20|3,27 3,30', '?': '1,3 5,0 11,2 11,11 6,16 6,21|6,27 6,30',
  '-': '1,16 10,14', "'": '3,0 2,8', '"': '2,0 1,8|6,0 5,8', ':': '3,10 3,12|3,26 3,28', '/': '0,31 10,-1',
  '(': '6,-1 1,8 1,22 6,31', ')': '0,-1 5,8 5,22 0,31', '+': '1,15 11,15|6,9 6,21',
};
const larguras = { '.': 5, ',': 5, '!': 6, '-': 11, "'": 5, '"': 8, ':': 5, '/': 10, '(': 7, ')': 7 };
const reserva = '1,0 11,0 11,30 1,30 1,0|1,30 11,0';
const passo = 4;
const espaco = 9;
const pulo = [0, -1, 1, 0, -2, 1];

function pontos(forma) {
  return forma.split('|').map((traco) => traco.split(' ').map((par) => par.split(',').map(Number)));
}

function acentoPixo(marca, w) {
  const m = w / 2;
  return { '\u0301': `${m + 1},-3 ${m + 6},-10`, '\u0300': `${m + 2},-4 ${m - 3},-9`, '\u0302': `${m - 4},-4 ${m},-8 ${m + 4},-4`,
    '\u0303': `${m - 5},-5 ${m - 2},-8 ${m + 2},-5 ${m + 5},-8`, '\u0308': `${m - 3},-7 ${m - 3},-5|${m + 3},-7 ${m + 3},-5`,
    '\u0327': `${m},30 ${m + 3},34 ${m - 2},36`, '\u030A': `${m - 2},-5 ${m},-8 ${m + 2},-5 ${m - 2},-5` }[marca];
}

const r = (n) => Math.round(n * 10) / 10;

const inclina = [-0.07, 0.09, 0, -0.04, 0.06];
const estica = [1, 1.14, 0.94, 1.07, 0.98];

export function linhaPixo(texto, { escorrer = false } = {}) {
  let x = 0;
  const partes = [];
  Array.from(texto.toLocaleUpperCase('pt-BR')).forEach((letra, index) => {
    if (/\s/u.test(letra)) { x += espaco; return; }
    const [base, ...marcas] = Object.hasOwn(formas, letra) ? [letra] : letra.normalize('NFD');
    const w = larguras[base] ?? 12;
    const dy = pulo[index % pulo.length];
    const k = inclina[index % inclina.length];
    const e = estica[(index + 2) % estica.length];
    const tracos = pontos(formas[base] ?? reserva);
    // Pixo horn: a spike off the first stem, the mark of the hand tag.
    const [hx, hy] = tracos[0][0];
    if (w >= 10 && index % 3 === 0 && hy <= 1 && !marcas.length && !'OQ0CGSJIT1'.includes(base)) tracos.push([[hx, hy], [hx - 3, hy - 6]]);
    if (escorrer && w >= 10 && index % 4 === 2) tracos.push([[w * 0.5, 31], [w * 0.5 + 0.6, 36 + (index % 3) * 3]]);
    tracos.push(...marcas.map((marca) => acentoPixo(marca, w)).filter(Boolean).flatMap(pontos));
    const ponto = ([px, py]) => { const sobe = 30 - py; return `${r(x + px + sobe * k)} ${r(30 - sobe * e + dy)}`; };
    partes.push(tracos.map((traco) => `M${traco.map(ponto).join('L')}`).join(''));
    x += w + passo;
  });
  return { d: partes.join(''), largura: Math.max(0, x - passo) };
}

// Greedy word wrap by characters; words longer than a line are split.
export function quebrarLinhas(texto, colunas) {
  const linhas = [];
  let atual = [];
  for (const palavra of texto.split(' ').filter(Boolean)) {
    let letras = Array.from(palavra);
    while (letras.length) {
      const livre = atual.length ? colunas - atual.length - 1 : colunas;
      if (letras.length <= livre) {
        atual = atual.length ? [...atual, ' ', ...letras] : letras;
        letras = [];
      } else if (atual.length) {
        linhas.push(atual.join(''));
        atual = [];
      } else {
        linhas.push(letras.slice(0, colunas).join(''));
        letras = letras.slice(colunas);
      }
    }
  }
  if (atual.length) linhas.push(atual.join(''));
  return linhas;
}

const escalaTopo = 0.66;
const recuo = 16;
const alturaNome = 44;

// "O site / é nosso / NAME" in the user's requested shape; the name wraps so 100 characters still fit a small block.
export function layoutAssinatura(nome) {
  const total = Array.from(nome).length;
  const maior = Math.max(0, ...nome.split(' ').map((palavra) => Array.from(palavra).length));
  const colunas = Math.min(26, Math.max(8, Math.min(maior, 14), Math.ceil(total / 4)));
  const nomes = quebrarLinhas(nome, colunas).map((texto) => ({ ...linhaPixo(texto, { escorrer: true }), texto }));
  // The header grows with long names so "O site é nosso" never shrinks into noise.
  const maisLarga = Math.max(0, ...nomes.map(({ largura: w }) => w));
  const escala = Math.min(1.5, Math.max(escalaTopo, (maisLarga * 0.45) / 110));
  const topo = ['O site', 'é nosso'].map((texto, index) => ({ ...linhaPixo(texto), x: 0, y: index * 48 * escala, escala }));
  const inicio = 96 * escala + 8;
  const linhasNome = nomes.map((linha, index) => ({ ...linha, x: recuo, y: inicio + index * alturaNome, escala: 1 }));
  const ultima = linhasNome.at(-1);
  if (ultima) ultima.d += `M-4 40L${r(ultima.largura + 4)} 36M${r(ultima.largura - 4)} 31L${r(ultima.largura + 6)} 41`;
  const linhas = [...topo, ...linhasNome];
  const largura = Math.max(...linhas.map(({ x, largura: w, escala }) => x + (w + 8) * escala));
  const altura = (ultima ? ultima.y + 44 : 50) + 12;
  return { linhas, largura: r(largura + 12), altura, colunas };
}
