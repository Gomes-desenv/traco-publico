const ladoPincel = 64;
const ladoLadrilho = 512;
const pinceis = new Map();
const granulos = Array.from({ length: 32 }, () => {
  const angulo = Math.random() * Math.PI * 2;
  const distancia = Math.sqrt(Math.random()) * (ladoPincel / 2) * 0.86;
  return [Math.cos(angulo) * distancia, Math.sin(angulo) * distancia, 0.6 + Math.random() * 1.8, 0.25 + 0.6 * Math.random()];
});

export function criarTinta(tons) {
  const rgb = tons.map((tom) => tom.slice(1).match(/../g).map((canal) => parseInt(canal, 16)));
  const rampa = tons.length === 1 ? tons : Array.from({ length: 1 + 12 * (tons.length - 1) }, (_, i) => {
    const faixa = Math.min(Math.floor(i / 12), rgb.length - 2);
    const mistura = (i - faixa * 12) / 12;
    return `#${rgb[faixa].map((canal, c) => Math.round(canal + (rgb[faixa + 1][c] - canal) * mistura)
      .toString(16).padStart(2, '0')).join('')}`;
  });
  return {
    tons,
    chave: tons.join('/'),
    amostrar: (fracao) => rampa[Math.round(Math.max(0, Math.min(1, fracao)) * (rampa.length - 1))],
  };
}

export function cobrirLetra(pontos, anterior, chave, x, y, raio) {
  const dentro = (ponto) => (ponto.x - x) ** 2 + (ponto.y - y) ** 2 <= raio ** 2;
  const mesmaPassada = anterior?.chave === chave;
  if (!mesmaPassada && !pontos.some(dentro)) return anterior;
  const restantes = mesmaPassada ? anterior.restantes : pontos.slice();
  for (let i = restantes.length - 1; i >= 0; i -= 1) {
    if (!dentro(restantes[i])) continue;
    restantes[i] = restantes.at(-1);
    restantes.pop();
  }
  return { chave, restantes, completa: pontos.length - restantes.length >= Math.ceil(pontos.length * 0.7) };
}

export function telaSpray(largura, altura) {
  const tela = document.createElement('canvas');
  tela.width = Math.ceil(largura);
  tela.height = Math.ceil(altura);
  const contexto = tela.getContext('2d');
  if (!contexto) throw new Error('O navegador não disponibilizou o canvas de grafite.');
  return { tela, contexto };
}

function pincel(cor) {
  if (pinceis.has(cor)) return pinceis.get(cor);
  const { tela, contexto } = telaSpray(ladoPincel, ladoPincel);
  const centro = ladoPincel / 2;
  const nevoa = contexto.createRadialGradient(centro, centro, 0, centro, centro, centro);
  nevoa.addColorStop(0, cor);
  nevoa.addColorStop(0.65, cor);
  nevoa.addColorStop(1, `${cor}00`);
  contexto.fillStyle = nevoa;
  contexto.globalAlpha = 0.18;
  contexto.fillRect(0, 0, ladoPincel, ladoPincel);
  contexto.fillStyle = cor;
  for (const [dx, dy, raio, opacidade] of granulos) {
    contexto.globalAlpha = opacidade;
    contexto.beginPath();
    contexto.arc(centro + dx, centro + dy, raio, 0, Math.PI * 2);
    contexto.fill();
  }
  if (pinceis.size >= 96) pinceis.delete(pinceis.keys().next().value);
  pinceis.set(cor, tela);
  return tela;
}

export function estampar(contexto, x, y, raio, cor) {
  if (cor === null) {
    contexto.save();
    contexto.globalCompositeOperation = 'destination-out';
    contexto.beginPath();
    contexto.arc(x, y, raio, 0, Math.PI * 2);
    contexto.fill();
    contexto.restore();
    return;
  }
  contexto.drawImage(pincel(cor), x - raio, y - raio, raio * 2, raio * 2);
}

function corParede(tinta, y) {
  const ciclo = ((y % 320) + 320) % 320;
  return tinta ? tinta.amostrar(1 - Math.abs(1 - ciclo / 160)) : null;
}

export function paredeSpray(elemento) {
  const ladrilhos = new Map();
  const historico = [];

  function iniciar(tinta) {
    return { tinta, ladrilhos: new Set() };
  }

  function pintar(traco, x, y, raio) {
    const cor = corParede(traco.tinta, y);
    for (let i = Math.max(0, Math.floor((x - raio) / ladoLadrilho)); i <= Math.floor((x + raio) / ladoLadrilho); i += 1) {
      for (let j = Math.max(0, Math.floor((y - raio) / ladoLadrilho)); j <= Math.floor((y + raio) / ladoLadrilho); j += 1) {
        const chave = `${i}/${j}`;
        let ladrilho = ladrilhos.get(chave);
        if (!ladrilho) {
          if (!traco.tinta) continue;
          const { tela, contexto } = telaSpray(ladoLadrilho, ladoLadrilho);
          const left = i * ladoLadrilho;
          const top = j * ladoLadrilho;
          tela.style.left = `${left}px`;
          tela.style.top = `${top}px`;
          elemento.appendChild(tela);
          ladrilho = { chave, tela, contexto, left, top, operacoes: [] };
          ladrilhos.set(chave, ladrilho);
        }
        if (!traco.ladrilhos.size) historico.push(traco);
        traco.ladrilhos.add(ladrilho);
        let operacao = ladrilho.operacoes.at(-1);
        if (operacao?.traco !== traco) {
          operacao = { traco, pontos: [] };
          ladrilho.operacoes.push(operacao);
        }
        const localX = x - ladrilho.left;
        const localY = y - ladrilho.top;
        operacao.pontos.push(localX, localY, raio);
        estampar(ladrilho.contexto, localX, localY, raio, cor);
      }
    }
  }

  function desfazer() {
    const traco = historico.pop();
    if (!traco) return;
    // Recompõe só as áreas tocadas, sem salvar uma cópia do fundo a cada traço.
    for (const ladrilho of traco.ladrilhos) {
      const { chave, tela, contexto, operacoes, top } = ladrilho;
      operacoes.pop();
      if (!operacoes.length) {
        tela.remove();
        ladrilhos.delete(chave);
      } else {
        contexto.clearRect(0, 0, tela.width, tela.height);
        for (const { traco: anterior, pontos } of operacoes) {
          for (let i = 0; i < pontos.length; i += 3) {
            estampar(contexto, pontos[i], pontos[i + 1], pontos[i + 2], corParede(anterior.tinta, pontos[i + 1] + top));
          }
        }
      }
    }
  }

  function limpar(animar) {
    for (const { tela } of ladrilhos.values()) {
      if (animar && tela.animate) {
        const lavar = tela.animate([{ opacity: 0, transform: 'translateY(18px)' }], { duration: 320, easing: 'ease-in' });
        lavar.onfinish = lavar.oncancel = () => tela.remove();
      } else tela.remove();
    }
    ladrilhos.clear();
    historico.length = 0;
  }

  return { iniciar, pintar, desfazer, limpar, get total() { return historico.length; } };
}
