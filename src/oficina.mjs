import { criarTinta } from './spray.mjs';

export const coresSpray = [
  ['#dbfa42', 'Lima'], ['#ff4fa0', 'Rosa choque'], ['#36d6f0', 'Ciano'], ['#ff7a1a', 'Laranja'], ['#ffd21f', 'Amarelo'],
  ['#a66bff', 'Roxo'], ['#ff3b3b', 'Vermelho'], ['#3dff8b', 'Verde neon'], ['#fff4e8', 'Branco'], ['#2f6bff', 'Azul'],
];
export const sugestoes = coresSpray.map(([tom, nome]) => [nome, criarTinta([tom])]);
// Repeated stops keep flat bands, so the flag reads as green, yellow and blue instead of a muddy blend.
export const misturas = [
  ['Brasil', ['#009c3b', '#009c3b', '#ffdf00', '#ffdf00', '#002776', '#002776', '#f4f4f4']],
  ['Chamas de fogo', ['#5c0600', '#c81800', '#ff5a00', '#ff9d00', '#ffe14d', '#fffbe0']],
  ['Orgulho LGBTQIA+', ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787']],
  ['Pane neon', ['#ecff00', '#00ffbd', '#5445ff', '#ff18b8']],
  ['Brasa cósmica', ['#fff0aa', '#ff672d', '#a21570', '#291568']],
].map(([nome, tons]) => [nome, criarTinta(tons)]);

export const maximoTons = 7;
export const limiteTintas = 8;

export function amostraVisual(tinta, angulo = 180) {
  return tinta.tons.length === 1 ? tinta.tons[0] : `linear-gradient(${angulo}deg, ${tinta.tons.join(', ')})`;
}

export function tonsValidos(lista) {
  return Array.isArray(lista) && lista.length > 0 && lista.length <= maximoTons && lista.every((tom) => typeof tom === 'string' && /^#[0-9a-f]{6}$/i.test(tom));
}

export function nomeTinta(tinta) {
  if (!tinta) return 'Borracha';
  const pronta = [...sugestoes, ...misturas].find(([, opcao]) => opcao.chave === tinta.chave);
  if (pronta) return pronta[0];
  return tinta.tons.length === 1 ? 'Sua cor' : `Seu degradê (${tinta.tons.length} cores)`;
}

// A quick flick jumps to the next height in that direction; a slow drag settles on the closest one.
export function encaixarAltura(altura, paradas, velocidade = 0) {
  const ordenadas = [...paradas].sort((a, b) => a - b);
  if (Math.abs(velocidade) > 0.45) {
    const proxima = velocidade < 0 ? ordenadas.find((p) => p > altura + 4) : ordenadas.findLast((p) => p < altura - 4);
    if (proxima !== undefined) return proxima;
  }
  return ordenadas.reduce((melhor, p) => Math.abs(p - altura) < Math.abs(melhor - altura) ? p : melhor);
}

export function lembrarTinta(lista, tons, limite = limiteTintas) {
  const chave = tons.join('/');
  return [tons, ...lista.filter((outra) => outra.join('/') !== chave)].slice(0, limite);
}

function hex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const canal = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${canal(0)}${canal(8)}${canal(4)}`;
}

// Random but harmonious: analogous, complementary or triadic hues, always saturated enough for spray paint.
export function sortearTons(sorte = Math.random) {
  const base = sorte() * 360;
  const saltos = [[0, 28, 56], [0, 180, 30], [0, 120, 240], [0, -40, 150, 190]][Math.floor(sorte() * 4)];
  const quantos = Math.min(saltos.length, 2 + Math.floor(sorte() * 3));
  return saltos.slice(0, quantos).map((salto, index) => hex(((base + salto) % 360 + 360) % 360,
    0.78 + sorte() * 0.22, 0.42 + ((index % 2) ? 0.16 : 0) + sorte() * 0.08));
}

export function lerPreferencia(chave, padrao) {
  try {
    const valor = JSON.parse(localStorage.getItem(`traco-publico:${chave}`));
    return valor ?? padrao;
  } catch (erro) {
    console.warn('Preferência da oficina indisponível.', erro);
    return padrao;
  }
}

export function gravarPreferencia(chave, valor) {
  try {
    localStorage.setItem(`traco-publico:${chave}`, JSON.stringify(valor));
  } catch (erro) {
    console.warn('Preferência da oficina mantida apenas nesta visita.', erro);
  }
}
