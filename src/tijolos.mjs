// Deterministic brick wall: the same seed always lays the same bricks, so reopening never reshuffles the wall.
export function aleatorio(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function medidasTijolo(largura) {
  const comprimento = Math.round(Math.min(74, Math.max(46, largura / 15)));
  return { comprimento, alturaTijolo: Math.round(comprimento * 0.36), junta: comprimento > 60 ? 6 : 5 };
}

// Stagger the leading edge without changing the running bond or the seeded clay texture.
export function layoutTijolos(largura, altura, { semente = 11, duracao = 1850, queda = 360 } = {}) {
  const { comprimento, alturaTijolo, junta } = medidasTijolo(largura);
  const sorte = aleatorio(semente);
  const atraso = aleatorio(semente + 1);
  const passoY = alturaTijolo + junta;
  const linhas = Math.max(1, Math.ceil(altura / passoY));
  const tempoQueda = Math.min(queda, duracao * 0.4);
  const tijolos = [];
  for (let linha = 0; linha < linhas; linha += 1) {
    const y = altura - (linha + 1) * passoY + junta / 2;
    for (let x = (linha % 2 ? -comprimento / 2 : 0) + junta / 2; x < largura; x += comprimento + junta) {
      const inicio = x + comprimento * (linha / linhas + atraso() * 0.65);
      tijolos.push({ x, y, w: comprimento, h: alturaTijolo, linha, inicio, tom: sorte(), lasca: sorte() < 0.12 ? sorte() : -1, sorte: Math.floor(sorte() * 1e9) });
    }
  }
  tijolos.sort((a, b) => a.inicio - b.inicio);
  const ultimo = Math.max(1, tijolos.length - 1);
  tijolos.forEach((tijolo, index) => { tijolo.inicio = (index / ultimo) * (duracao - tempoQueda); });
  return { tijolos, junta, queda: tempoQueda, duracao };
}
