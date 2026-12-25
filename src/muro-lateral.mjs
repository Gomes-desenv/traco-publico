import { cubicBezier } from 'motion/react';
import { estampar } from './spray.mjs';
import { linhaPixo } from './pixo.mjs';
import { aleatorio, layoutTijolos } from './tijolos.mjs';

// Clay tones (hue, saturation, lightness): fired, pale and burnt bricks mixed like a real wall.
const barro = [[13, 56, 34], [11, 50, 29], [16, 46, 39], [9, 44, 25], [18, 52, 43], [7, 38, 21], [20, 30, 33]];
const limiteHistorico = 40;
const encaixe = cubicBezier(0.2, 0.78, 0.32, 1.12);

export function escalaTela() {
  return Math.min(2, window.devicePixelRatio || 1);
}

function preparar(tela, largura, altura, escala) {
  tela.width = Math.round(largura * escala);
  tela.height = Math.round(altura * escala);
  tela.style.width = `${largura}px`;
  tela.style.height = `${altura}px`;
  const contexto = tela.getContext('2d');
  contexto.setTransform(escala, 0, 0, escala, 0, 0);
  return contexto;
}

function argamassa(contexto, largura, altura) {
  const sorte = aleatorio(5);
  // Fill whole backing pixels so a fractional edge never accumulates opacity on replay.
  contexto.save();
  contexto.resetTransform();
  contexto.fillStyle = '#6a6359';
  contexto.fillRect(0, 0, contexto.canvas.width, contexto.canvas.height);
  contexto.restore();
  const graos = Math.round((largura * altura) / 320);
  for (const cor of ['rgba(20,16,12,.3)', 'rgba(230,220,200,.17)']) {
    contexto.fillStyle = cor;
    for (let i = 0; i < graos; i += 1) contexto.fillRect(sorte() * largura, sorte() * altura, 1 + sorte() * 1.5, 1 + sorte());
  }
}

function tijolo(contexto, t) {
  const sorte = aleatorio(t.sorte);
  const [matiz, saturacao, luz] = barro[Math.floor(t.tom * barro.length)];
  const { x, y, w, h } = t;
  contexto.fillStyle = 'rgba(15,10,8,.5)';
  contexto.fillRect(x + 1, y + 2, w, h);
  contexto.fillStyle = `hsl(${matiz + (sorte() - 0.5) * 6} ${saturacao + (sorte() - 0.5) * 10}% ${luz + (sorte() - 0.5) * 8}%)`;
  contexto.beginPath();
  if (contexto.roundRect) contexto.roundRect(x, y, w, h, 2.5);
  else contexto.rect(x, y, w, h);
  contexto.fill();
  const volume = contexto.createLinearGradient(0, y, 0, y + h);
  volume.addColorStop(0, 'rgba(255,225,200,.2)');
  volume.addColorStop(0.22, 'rgba(255,225,200,0)');
  volume.addColorStop(0.72, 'rgba(0,0,0,0)');
  volume.addColorStop(1, 'rgba(0,0,0,.32)');
  contexto.fillStyle = volume;
  contexto.fill();
  for (let i = 0; i < 18; i += 1) {
    contexto.fillStyle = i % 2 ? 'rgba(25,10,5,.32)' : 'rgba(255,215,180,.15)';
    contexto.fillRect(x + sorte() * w, y + sorte() * h, 0.8 + sorte() * 1.8, 0.8 + sorte() * 1.2);
  }
  contexto.fillStyle = '#ffd4a535';
  contexto.fillRect(x + 3, y + 1, w - 6, 1);
  contexto.fillStyle = '#180f0a66';
  contexto.fillRect(x + 2, y + h - 1, w - 4, 1.5);
  if (t.lasca >= 0) {
    // Chipped corner showing the mortar behind.
    const canto = Math.floor(t.lasca * 4);
    const cx = canto % 2 ? x + w : x;
    const cy = canto > 1 ? y + h : y;
    const sx = canto % 2 ? -1 : 1;
    const sy = canto > 1 ? -1 : 1;
    contexto.fillStyle = '#5d564d';
    contexto.beginPath();
    contexto.moveTo(cx, cy);
    contexto.lineTo(cx + sx * (5 + t.lasca * 7), cy);
    contexto.lineTo(cx + sx * 2, cy + sy * (3 + t.lasca * 4));
    contexto.lineTo(cx, cy + sy * (6 + t.lasca * 5));
    contexto.fill();
  }
}

// A small, repeatable patch of porous clay adds relief without a full-screen filter.
function textura(contexto) {
  const sorte = aleatorio(101);
  const amostra = document.createElement('canvas');
  amostra.width = amostra.height = 192;
  const ctx = amostra.getContext('2d');
  const graos = ctx.createImageData(192, 192);
  for (let i = 0; i < graos.data.length; i += 4) {
    const tom = sorte() < 0.55 ? 0 : 255;
    graos.data[i] = graos.data[i + 1] = graos.data[i + 2] = tom;
    graos.data[i + 3] = 55 * sorte() ** 3;
  }
  ctx.putImageData(graos, 0, 0);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 3 ? '#23131218' : '#ffe0bd15';
    ctx.fillRect(sorte() * 192, sorte() * 192, sorte() * 22, 0.5 + sorte());
  }
  return contexto.createPattern(amostra, 'repeat');
}

function recorte(t, folga, largura, altura) {
  const x = Math.max(0, t.x - folga);
  const y = Math.max(0, t.y - folga);
  const w = Math.min(largura, t.x + t.w + folga) - x;
  const h = Math.min(altura, t.y + t.h + folga) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

function copiar(destino, origem, r, escala, dx = 0, dy = 0) {
  destino.drawImage(origem, r.x * escala, r.y * escala, r.w * escala, r.h * escala, r.x + dx, r.y + dy, r.w, r.h);
}

// Lays the wall brick by brick. Finished bricks are rendered once into an offscreen wall and copied;
// only the few bricks still falling are redrawn each frame, on a separate overlay canvas.
export function construirMuro({ telaTijolos, telaObra, largura, altura, duracao, reutilizar = false, aoProgresso, aoFim }) {
  const escala = escalaTela();
  const { tijolos, junta, queda } = layoutTijolos(largura, altura, { duracao: Math.max(1, duracao) });
  const pronta = document.createElement('canvas');
  const contextoPronto = preparar(pronta, largura, altura, escala);
  if (reutilizar) {
    contextoPronto.resetTransform();
    contextoPronto.drawImage(telaTijolos, 0, 0, pronta.width, pronta.height);
  } else {
    argamassa(contextoPronto, largura, altura);
  }
  const barroPoroso = reutilizar ? null : textura(contextoPronto);
  const fundo = preparar(telaTijolos, largura, altura, escala);
  function assentar(t) {
    if (reutilizar) return;
    tijolo(contextoPronto, t);
    contextoPronto.fillStyle = barroPoroso;
    contextoPronto.fillRect(t.x, t.y, t.w, t.h);
  }
  let obra = null;
  let proximo = 0;
  let voando = [];
  let quadro = 0;
  let inicio = 0;
  let acabou = false;

  function terminar() {
    if (acabou) return;
    acabou = true;
    cancelAnimationFrame(quadro);
    while (proximo < tijolos.length) assentar(tijolos[proximo++]);
    fundo.setTransform(1, 0, 0, 1, 0, 0);
    fundo.drawImage(pronta, 0, 0);
    fundo.setTransform(escala, 0, 0, escala, 0, 0);
    if (obra) telaObra.width = telaObra.height = 0;
    pronta.width = pronta.height = 0;
    aoProgresso?.(1);
    aoFim?.();
  }

  if (!duracao) {
    terminar();
    return { pular() {}, parar() {} };
  }
  obra = preparar(telaObra, largura, altura, escala);
  function passo(agora) {
    inicio ||= agora;
    const t = agora - inicio;
    while (proximo < tijolos.length && tijolos[proximo].inicio <= t) {
      assentar(tijolos[proximo]);
      voando.push(tijolos[proximo]);
      proximo += 1;
    }
    obra.clearRect(0, 0, largura, altura);
    voando = voando.filter((t2) => {
      const p = (t - t2.inicio) / queda;
      if (p >= 1) {
        const r = recorte(t2, junta / 2 + 1, largura, altura);
        if (r) copiar(fundo, pronta, r, escala);
        return false;
      }
      const r = recorte(t2, 0, largura, altura);
      if (!r) return true;
      const restante = 1 - encaixe(p);
      const opacidade = Math.min(1, p * 2);
      obra.globalAlpha = opacidade ** 2 * (3 - 2 * opacidade);
      copiar(obra, pronta, r, escala, -t2.w * 0.55 * restante, -12 * restante);
      return true;
    });
    obra.globalAlpha = 1;
    aoProgresso?.(proximo / tijolos.length);
    if (proximo >= tijolos.length && !voando.length) terminar();
    else quadro = requestAnimationFrame(passo);
  }
  quadro = requestAnimationFrame(passo);
  return { pular: terminar, parar() { acabou = true; cancelAnimationFrame(quadro); } };
}

function pintar(contexto, { x, y, raio, cor }) {
  contexto.fillStyle = cor;
  contexto.beginPath();
  contexto.arc(x, y, raio, 0, Math.PI * 2);
  contexto.fill();
}

export function desenharAssinatura(ctx, { texto, estilo, tinta, tamanho, x, y, glifos }, largura, altura) {
  if (!texto) return;
  ctx.save();
  const pixo = estilo === 'Pixo' || estilo === 'Tag';
  const tag = estilo === 'Tag';
  const linha = pixo && linhaPixo(texto, { escorrer: true });
  ctx.font = '800 44px "Barlow Condensed", sans-serif';
  const comprimento = pixo ? linha.largura : glifos ? glifos[0].total : ctx.measureText(texto).width;
  const escala = Math.min(largura * tamanho / 100 / (comprimento + 28), altura * 0.68 / 64);
  const margemX = (comprimento / 2 + 14) * escala;
  const margemY = 32 * escala;
  ctx.translate(Math.max(margemX, Math.min(largura - margemX, x * largura)),
    Math.max(margemY, Math.min(altura - margemY, y * altura)));
  ctx.scale(escala, escala);
  ctx.translate(-comprimento / 2, -15);
  const cor = ctx.createLinearGradient(0, 0, 0, 31);
  tinta.tons.forEach((tom, i) => cor.addColorStop(i / Math.max(1, tinta.tons.length - 1), tom));
  ctx.lineJoin = tag || !pixo ? 'round' : 'bevel';
  ctx.lineCap = tag ? 'round' : 'square';
  ctx.strokeStyle = '#171318';
  if (pixo) {
    if (tag) ctx.transform(1, 0, -0.28, 1, 5, 0);
    const traco = new Path2D(linha.d);
    if (tag) {
      traco.moveTo(-1, 41);
      traco.quadraticCurveTo(comprimento / 2, 35, comprimento + 5, 37);
    }
    ctx.lineWidth = tag ? 8 : 5;
    ctx.stroke(traco);
    ctx.lineWidth = tag ? 4.4 : 2.4;
    ctx.strokeStyle = cor;
    ctx.stroke(traco);
  } else if (glifos) {
    const forma = new Path2D();
    const marcas = new Path2D();
    for (const glifo of glifos) {
      const matriz = new DOMMatrix().translate(glifo.x, glifo.index % 2 ? 1 : -1);
      forma.addPath(new Path2D(glifo.forma), matriz);
      if (glifo.marca) marcas.addPath(new Path2D(glifo.marca), matriz);
    }
    ctx.translate(2, 4);
    ctx.lineWidth = 5;
    ctx.stroke(forma);
    ctx.translate(-2, -4);
    ctx.stroke(forma);
    ctx.fillStyle = cor;
    ctx.fill(forma, 'evenodd');
    ctx.strokeStyle = cor;
    ctx.lineWidth = 3;
    ctx.stroke(marcas);
  } else {
    const bloco = estilo === 'Bloco';
    ctx.lineJoin = bloco ? 'bevel' : 'round';
    ctx.lineWidth = bloco ? 8 : 13;
    ctx.strokeText(texto, bloco ? 3 : 0, 34);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#181419';
    ctx.strokeText(texto, 0, 30);
    ctx.strokeStyle = ctx.fillStyle = cor;
    ctx.lineWidth = bloco ? 1 : 4;
    ctx.strokeText(texto, 0, 30);
    ctx.fillText(texto, 0, 30);
    if (!bloco) {
      ctx.strokeStyle = '#fffa';
      ctx.lineWidth = 0.8;
      ctx.strokeText(texto, 0, 29);
    }
  }
  ctx.restore();
}

function aplicar(contexto, traco, largura, altura) {
  if (traco.assinatura) {
    desenharAssinatura(contexto, traco.assinatura, largura, altura);
    return;
  }
  if (traco.limpar) {
    contexto.clearRect(0, 0, largura, altura);
    return;
  }
  for (const op of traco.ops) {
    if (Array.isArray(op)) estampar(contexto, op[0], op[1], op[2], op[3]);
    else pintar(contexto, op);
  }
}

function clonar(tela) {
  const copia = document.createElement('canvas');
  copia.width = tela.width;
  copia.height = tela.height;
  copia.getContext('2d').drawImage(tela, 0, 0);
  return copia;
}

// Paint layer with stroke-based undo: the last strokes are replayed, older ones are flattened into `base`.
export function criarMotor(tela) {
  // The backing size is already scaled and persisted, independent of the display's pixel ratio.
  const escala = 1;
  const contexto = tela.getContext('2d');
  const tracos = [];
  const desfeitos = [];
  let largura = 0;
  let altura = 0;
  let base = null;
  let contextoBase = null;

  function garantirBase() {
    if (base) return;
    base = document.createElement('canvas');
    contextoBase = preparar(base, largura, altura, escala);
  }

  function crescer(novaLargura, novaAltura) {
    const l = Math.max(largura, Math.ceil(novaLargura));
    const a = Math.max(altura, Math.ceil(novaAltura));
    if (l === largura && a === altura) return;
    const antes = largura ? clonar(tela) : null;
    const baseAntes = base ? clonar(base) : null;
    largura = l;
    altura = a;
    preparar(tela, l, a, escala);
    if (antes) copiar(contexto, antes, { x: 0, y: 0, w: antes.width / escala, h: antes.height / escala }, escala);
    if (base) {
      contextoBase = preparar(base, l, a, escala);
      copiar(contextoBase, baseAntes, { x: 0, y: 0, w: baseAntes.width / escala, h: baseAntes.height / escala }, escala);
    }
  }

  function redesenhar() {
    contexto.clearRect(0, 0, largura, altura);
    if (base) copiar(contexto, base, { x: 0, y: 0, w: largura, h: altura }, escala);
    for (const traco of tracos) aplicar(contexto, traco, largura, altura);
  }

  function guardar(traco) {
    desfeitos.length = 0;
    tracos.push(traco);
    if (tracos.length <= limiteHistorico) return;
    garantirBase();
    aplicar(contextoBase, tracos.shift(), largura, altura);
  }

  return {
    crescer,
    get largura() { return largura; },
    get altura() { return altura; },
    get historico() { return tracos.length; },
    get desfeitos() { return desfeitos.length; },
    iniciar: (tinta) => ({ tinta, ops: [] }),
    estampar(traco, x, y, raio, cor) {
      traco.ops.push([x, y, raio, cor]);
      estampar(contexto, x, y, raio, cor);
    },
    pintar(traco, x, y, raio, cor) {
      const op = { x, y, raio, cor };
      traco.ops.push(op);
      pintar(contexto, op);
    },
    fechar(traco) {
      if (!traco.ops.length) return false;
      guardar(traco);
      return true;
    },
    assinar(assinatura) {
      const traco = { assinatura };
      guardar(traco);
      aplicar(contexto, traco, largura, altura);
    },
    limpar() {
      const traco = { limpar: true };
      guardar(traco);
      aplicar(contexto, traco, largura, altura);
    },
    desfazer() {
      if (!tracos.length) return false;
      desfeitos.push(tracos.pop());
      redesenhar();
      return true;
    },
    refazer() {
      if (!desfeitos.length) return;
      const traco = desfeitos.pop();
      tracos.push(traco);
      aplicar(contexto, traco, largura, altura);
    },
    restaurar(imagem, l, a) {
      crescer(l, a);
      garantirBase();
      contextoBase.drawImage(imagem, 0, 0, l, a);
      redesenhar();
    },
    blob: () => new Promise((resolver, falhar) => tela.toBlob((imagem) => {
      if (imagem) resolver(imagem);
      else falhar(new Error('Não foi possível gerar a imagem do muro.'));
    }, 'image/png')),
  };
}

const loja = 'muros';
function transacao(modo, fazer) {
  return new Promise((resolver, falhar) => {
    if (!('indexedDB' in window)) { falhar(new Error('Sem IndexedDB')); return; }
    const pedido = indexedDB.open('traco-publico', 1);
    pedido.onblocked = () => falhar(new Error('O armazenamento está em uso em outra aba.'));
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(loja);
    pedido.onerror = () => falhar(pedido.error);
    pedido.onsuccess = () => {
      const banco = pedido.result;
      const tx = banco.transaction(loja, modo);
      const resultado = fazer(tx.objectStore(loja));
      tx.oncomplete = () => { banco.close(); resolver(resultado.result); };
      tx.onerror = tx.onabort = () => { banco.close(); falhar(tx.error); };
    };
  });
}

export const lerMuro = () => transacao('readonly', (dados) => dados.get('lateral'));
export const gravarMuro = (valor) => transacao('readwrite', (dados) => dados.put(valor, 'lateral'));
