import { layoutAssinatura } from './pixo.mjs';
import React, { useEffect, useId, useRef } from 'react';
import { m as motion } from 'motion/react';

const letras = {
  O: ['M33 5C52 0 64 10 69 29C74 48 69 70 55 80C41 90 19 92 8 77C-3 63 0 39 5 25C10 13 19 8 33 5ZM35 29C27 31 24 42 25 52C24 63 31 68 38 63C45 59 47 47 45 38C44 31 41 28 35 29Z', 'M11 33Q17 15 33 14M50 72Q56 67 58 61'],
  M: ['M4 75L9 16Q11 4 24 6Q33 6 40 29L47 43L63 12Q69 0 80 5Q91 7 92 19L94 76Q94 91 80 90Q70 89 69 77L68 50L59 69Q53 80 46 79Q38 77 30 55L27 80Q24 91 12 88Q1 87 4 75Z', 'M15 42L18 22Q20 14 26 18M72 18Q76 12 81 15'],
  A: ['M1 71L23 14Q27 3 40 4Q51 4 58 18L79 72Q85 86 69 89Q59 91 54 80L51 71L25 72L20 83Q15 92 5 87Q-4 84 1 71ZM33 52L46 51L39 30Z', 'M14 54L28 21Q32 14 39 14M61 75L63 79'],
  P: ['M3 73L6 20Q7 7 19 6L46 4Q71 5 75 28Q79 55 55 62L29 64L28 76Q27 90 14 90Q0 90 3 73ZM30 27L29 43L43 42Q53 40 52 33Q51 25 43 26Z', 'M16 36L17 23Q18 16 28 16L42 15M62 28L63 33'],
  D: ['M5 72L10 19Q11 7 23 5L37 4Q70 4 77 32Q84 65 58 82Q43 91 17 89Q2 88 5 72ZM33 29L30 65Q51 64 53 48Q56 29 33 29Z', 'M20 31L22 20Q23 15 35 14M64 60Q60 69 53 73'],
  Q: ['M32 6Q59 0 68 24Q77 48 62 70L73 77Q85 84 77 93Q71 101 60 96L44 85Q16 95 5 73Q-4 57 3 32Q9 11 32 6ZM35 30Q26 31 24 47Q21 61 30 65L27 58Q27 51 34 49Q41 48 47 54Q51 44 45 34Q41 29 35 30Z', 'M12 38Q17 19 31 15M64 84L70 88'],
  U: ['M3 20Q4 5 17 5Q28 4 29 18L26 53Q25 66 34 66Q43 65 45 51L49 16Q51 3 64 4Q78 5 76 21L72 56Q69 88 38 91Q7 93 3 66Q0 52 3 20Z', 'M12 42L14 20Q14 15 19 15M54 63Q60 55 60 44'],
  E: ['M7 75L8 21Q8 8 19 6L58 4Q72 4 73 15Q74 25 63 27L33 30L33 39L52 37Q64 36 65 46Q66 55 55 58L33 60L32 66L61 65Q77 65 76 77Q75 89 62 89L19 90Q7 90 7 75Z', 'M17 33L17 23Q18 16 27 16L49 14M45 75L57 74'],
  C: ['M51 4Q68 5 74 18Q80 29 70 35Q62 39 55 34Q49 27 41 29Q27 33 27 49Q25 62 37 66Q46 69 57 60Q66 53 75 60Q84 68 76 77Q59 95 33 89Q6 83 3 58Q1 36 14 19Q28 2 51 4Z', 'M13 44Q17 23 37 16M50 77Q59 76 66 69'],
  H: ['M4 74L9 18Q10 4 24 5Q36 6 34 20L33 37L52 36L54 18Q56 3 69 4Q82 5 81 20L76 77Q75 92 62 91Q48 90 49 75L50 61L31 62L29 76Q27 91 14 89Q1 88 4 74Z', 'M14 44L17 21Q17 16 23 15M61 33L64 20'],
  G: ['M52 5Q69 7 75 17Q83 29 72 35Q64 40 54 33Q45 27 37 33Q26 40 26 53Q25 68 42 68Q49 68 54 62L47 62Q35 62 35 52Q35 43 47 41L67 39Q83 38 83 53Q83 71 67 83Q52 95 29 89Q4 82 2 58Q0 35 15 18Q31 3 52 5Z', 'M12 43Q19 23 36 17M55 77Q64 73 68 67'],
  '.': ['M15 63Q27 61 32 72Q37 84 25 90Q11 97 4 84Q-4 70 15 63Z', 'M9 74Q12 69 20 69'],
};

const topo = [
  ['O', 3, 5, -8], ['M', 92, 0, -2], ['A', 177, 2, 4], ['P', 245, 4, -5],
  ['A', 304, 5, 6], ['D', 405, 3, -5], ['O', 470, 0, 7],
];
const base = [
  ['Q', 0, 1, -6], ['U', 78, 4, -2], ['E', 145, 2, 3], ['C', 241, -1, -4],
  ['H', 310, 2, -2], ['E', 382, 6, 3], ['G', 445, -1, -3],
  ['A', 520, 3, 6], ['.', 593, 1, -6],
];
const alturaLinha = 102;

function Traço({ linha, efeito, inicio = 0, uid, pintadas }) {
  return linha.map(([letra, x, y, angle], index) => {
    const n = inicio + index;
    const [shape, brilho] = letras[letra];
    return <g key={index} data-letra={n} className={`letra${pintadas?.[n] ? ' pintada' : ''}`} style={{ '--i': n }}
      transform={`translate(${x} ${y}) rotate(${angle} 35 46)`}>
      <g className="letra-mov">
        <path d={shape} pathLength="1" fillRule="evenodd" className={letra === '.' ? `${efeito} ponto` : efeito}/>
        {efeito === 'tinta' && <>
          {uid && <g className="spray-dots" data-spray={n} clipPath={`url(#${uid}-c${n})`}/>}
          <path d={brilho} className="brilho"/>
          {uid && <g className="escorridos" data-escorre={n}/>}
        </>}
      </g>
    </g>;
  });
}

// Approximate centre of each letter in viewBox units, in painting order, used to steer the spray can.
export const letreiroCentros = [
  ...topo.map(([, x, y]) => [36 + x + 36, 14 + y + 46]),
  ...base.map(([, x, y]) => [36 + x + 36, 14 + alturaLinha + y + 46]),
];
export const letreiroTotal = topo.length + base.length;

const todasLetras = [...topo, ...base].map(([letra]) => letra);

function useRecuoLetras(linhas, habilitado) {
  useEffect(() => {
    if (!habilitado) return;
    const palco = linhas.current;
    const svg = palco.ownerSVGElement;
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
    const grupos = Array.from({ length: letreiroTotal }, () => []);
    palco.querySelectorAll('[data-letra]').forEach((grupo) => grupos[grupo.dataset.letra].push(grupo));
    const aplicados = new Map();
    let quadro = 0;
    let mouseX, mouseY;

    function deslocar(n, recuo) {
      if (aplicados.get(n) === recuo) return;
      for (const grupo of grupos[n]) {
        if (recuo) grupo.style.setProperty('--recuo', recuo);
        else grupo.style.removeProperty('--recuo');
      }
      if (recuo) aplicados.set(n, recuo);
      else aplicados.delete(n);
    }

    function voltar() {
      cancelAnimationFrame(quadro);
      quadro = 0;
      for (const n of aplicados.keys()) deslocar(n, undefined);
    }

    function atualizar() {
      quadro = 0;
      const matriz = palco.getScreenCTM();
      if (!matriz) { voltar(); return; }
      // Use o letreiro parado como referência, não a forma já deslocada sob o cursor.
      const { x, y } = new DOMPoint(mouseX, mouseY).matrixTransform(matriz.inverse());
      const superior = y < alturaLinha;
      const linha = superior ? topo : base;
      const inicio = superior ? 0 : topo.length;
      const yLocal = superior ? y : y - alturaLinha;
      for (const n of aplicados.keys()) {
        if ((n < topo.length) !== superior) deslocar(n, undefined);
      }
      linha.forEach(([letra, lx, ly], index) => {
        const dx = lx + (letra === '.' ? 17 : 36) - x;
        const dy = ly + (letra === '.' ? 77 : 46) - yLocal;
        const distancia = Math.hypot(dx, dy);
        const alcance = 1 - distancia / 92;
        const forca = alcance > 0 ? 21 * alcance ** 2 / Math.max(24, distancia) : 0;
        deslocar(inicio + index, forca ? `${(dx * forca).toFixed(2)}px ${(dy * forca).toFixed(2)}px` : undefined);
      });
    }

    function mover(event) {
      if (event.pointerType !== 'mouse' || reduzido.matches) return;
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!quadro) quadro = requestAnimationFrame(atualizar);
    }

    svg.addEventListener('pointermove', mover, { passive: true });
    svg.addEventListener('pointerleave', voltar);
    svg.addEventListener('pointercancel', voltar);
    reduzido.addEventListener('change', voltar);
    return () => {
      svg.removeEventListener('pointermove', mover);
      svg.removeEventListener('pointerleave', voltar);
      svg.removeEventListener('pointercancel', voltar);
      reduzido.removeEventListener('change', voltar);
      voltar();
    };
  }, [habilitado, linhas]);
}

// `interativo` adds a clipped spray layer per letter so the title can be painted by hand.
export function LetreiroGrafite({ pintar = false, interativo = false, pintadas, recuar = false, refSvg, className = '' }) {
  const id = useId();
  const linhas = useRef(null);
  const recuoAtivo = interativo && recuar;
  useRecuoLetras(linhas, recuoAtivo);
  const uid = `m${id.replace(/\W/g, '')}`;
  const props = { uid: interativo ? uid : undefined, pintadas };
  return <svg ref={refSvg} className={`letreiro ${pintar ? 'pintando' : ''} ${className}`} viewBox="0 0 680 246" aria-hidden="true" data-recuo={recuoAtivo ? '' : undefined}>
    <defs>
      {interativo && todasLetras.map((letra, n) => <clipPath key={n} id={`${uid}-c${n}`}><path d={letras[letra][0]} clipRule="evenodd"/></clipPath>)}
      <linearGradient id={`${uid}-clara`} x2=".36" y2="1">
        <stop stopColor="#fff5d5"/><stop offset=".54" stopColor="#fff4e8"/><stop offset=".57" stopColor="#ffd7cc"/><stop offset="1" stopColor="#ff8bc0"/>
      </linearGradient>
      <linearGradient id={`${uid}-lima`} x2=".25" y2="1">
        <stop stopColor="#f5ff92"/><stop offset=".52" stopColor="#dbfa42"/><stop offset=".55" stopColor="#b6f93b"/><stop offset="1" stopColor="#63b933"/>
      </linearGradient>
    </defs>
    <g className="grafite-respingos">
      <path d="M75 199 11 219 41 196 8 190 49 181 36 160ZM512 45 576 34 548 53 571 68 528 63ZM614 130 664 110 640 133 670 139 631 146ZM155 160 188 130 178 164Z"/>
      <circle cx="40" cy="111" r="4"/><circle cx="68" cy="107" r="2"/><circle cx="122" cy="102" r="6"/>
      <circle cx="563" cy="55" r="7"/><circle cx="580" cy="38" r="5"/><circle cx="592" cy="73" r="3"/>
      <circle cx="655" cy="95" r="4"/><circle cx="658" cy="161" r="8"/><circle cx="666" cy="179" r="3"/>
      <circle cx="9" cy="153" r="4"/><circle cx="26" cy="141" r="2"/><circle cx="54" cy="227" r="4"/>
      <path d="M103 191q24 25 13 45q-9 13-10-10t-13-24m257-7q13 13 11 33t-9 4q0-12-9-24m230-19q13 11 9 29t-8-4q0-10-8-19"/>
    </g>
    <g ref={linhas} transform="translate(36 14) rotate(-3 290 100)">
      <g className="grafite-top" style={{ '--fill': `url(#${uid}-clara)` }}>
        <Traço linha={topo} efeito="contorno" {...props}/>
        <g transform="translate(0 9)"><Traço linha={topo} efeito="sombra" {...props}/></g>
        <Traço linha={topo} efeito="tinta" {...props}/>
      </g>
      <g className="grafite-base" style={{ '--fill': `url(#${uid}-lima)` }} transform={`translate(0 ${alturaLinha})`}>
        <Traço linha={base} efeito="contorno" inicio={topo.length} {...props}/>
        <g transform="translate(0 10)"><Traço linha={base} efeito="sombra" inicio={topo.length} {...props}/></g>
        <Traço linha={base} efeito="tinta" inicio={topo.length} {...props}/>
      </g>
    </g>
    <path className="grafite-risco" d="M124 234Q259 226 331 220L280 234 443 216 397 231 501 218"/>
  </svg>;
}

const angulares = {
  A: [22, 'M0 29 10 2 21 0 24 28 16 31 16 22 9 23 7 30ZM12 16 16 15 15 9Z'],
  B: [22, 'M1 29 5 3 19 1 24 7 21 14 25 18 21 27 9 31ZM12 9 11 13 16 12 17 8ZM10 19 9 24 16 22 17 18Z'],
  C: [21, 'M20 1 25 9 17 13 14 9 9 13 8 22 13 24 19 19 24 24 17 30 5 31 0 24 2 11 9 4Z'],
  D: [24, 'M1 29 5 3 19 0 27 9 24 23 16 30ZM12 10 10 23 16 21 19 11 16 9Z'],
  E: [21, 'M3 5 24 1 22 9 12 11 11 15 20 12 20 20 10 22 9 25 23 22 19 30 0 31Z'],
  H: [23, 'M4 4 13 1 11 13 18 11 20 2 28 0 23 28 14 31 16 19 10 20 8 30 0 31Z'],
  I: [12, 'M0 6 16 0 15 8 11 10 9 23 13 22 12 29 0 32 0 25 3 24 5 12 0 14Z'],
  L: [18, 'M4 4 13 0 9 23 23 20 18 29 0 31Z'],
  M: [28, 'M0 30 4 4 12 2 17 13 22 2 31 0 32 28 23 31 23 15 17 23 12 23 10 17 8 29Z'],
  N: [24, 'M0 31 4 4 12 1 19 15 21 3 30 0 25 29 16 31 10 17 8 28Z'],
  O: [24, 'M1 13 10 3 22 0 27 8 25 21 17 30 6 31 0 24ZM9 15 8 22 13 24 18 20 20 10 16 9Z'],
  P: [22, 'M1 31 5 4 20 0 26 6 24 18 17 22 10 22 8 29ZM12 10 11 15 17 14 18 8Z'],
  R: [24, 'M0 30 4 4 20 1 27 8 24 17 19 19 27 26 21 32 10 22 8 29ZM12 10 11 16 18 14 19 9Z'],
  S: [23, 'M25 1 23 9 12 10 11 13 21 14 26 20 22 29 1 31 3 23 15 22 16 19 5 18 1 12 7 4Z'],
  T: [23, 'M0 6 28 0 26 9 17 11 13 29 4 32 8 13 0 15Z'],
  U: [24, 'M3 4 12 1 9 20 12 23 17 21 21 3 29 0 25 23 17 30 6 31 0 24Z'],
  F: [20, 'M3 5 24 1 22 9 12 11 11 15 20 13 19 21 10 22 8 30 0 31Z'],
  G: [24, 'M22 1 27 9 19 12 15 9 10 12 8 22 13 24 17 21 13 20 14 14 26 13 24 25 16 30 5 31 0 24 2 11 9 4Z'],
  J: [20, 'M9 3 25 0 22 22 15 30 4 31 0 24 4 19 9 22 13 21 15 10 8 11Z'],
  K: [24, 'M4 4 13 1 11 12 20 1 29 0 18 15 27 28 18 32 10 19 8 30 0 31Z'],
  Q: [25, 'M1 13 10 3 22 0 27 8 25 20 29 27 23 32 19 28 17 30 6 31 0 24ZM9 15 8 22 13 24 18 20 20 10 16 9Z'],
  V: [24, 'M0 3 9 1 12 19 20 2 29 0 16 30 8 31Z'],
  W: [32, 'M0 3 8 1 9 18 14 8 19 8 21 18 26 1 34 0 25 30 18 31 16 21 11 30 4 31Z'],
  X: [24, 'M0 2 9 0 14 10 20 1 29 0 19 15 27 30 18 32 13 22 7 31 0 30 8 16Z'],
  Y: [23, 'M0 3 9 1 13 10 19 1 28 0 17 17 14 30 6 31 9 17Z'],
  Z: [22, 'M2 3 26 0 25 8 12 22 24 21 21 30 0 31 1 24 14 10 3 11Z'],
  ',': [8, 'M2 20 9 19 7 29 1 34 2 28 0 27Z'],
  '?': [20, 'M1 8 7 1 19 0 24 7 21 15 14 18 13 22 6 23 7 14 15 10 15 7 10 7 8 11ZM6 26 13 25 12 31 5 32Z'],
};
const blocoAngular = [18, 'M1 4 18 1 16 29 0 31Z'];

function acento(marca, largura) {
  const meio = largura / 2;
  return { '\u0301': `M${meio - 1} -2l5-6`, '\u0300': `M${meio + 3} -2l-5-6`, '\u0302': `M${meio - 5} -2l5-5 5 5`,
    '\u0303': `M${meio - 6} -4q3-4 6-1t6-2`, '\u0308': `M${meio - 4} -5h1m6 0h1`, '\u0327': `M${meio} 24q4 4-2 6` }[marca] ?? '';
}

export function glifosAngulares(texto) {
  let x = 0;
  return Array.from(texto.toLocaleUpperCase('pt-BR')).flatMap((letra) => {
    if (letra === ' ') { x += 13; return []; }
    const [base, ...marcas] = Object.hasOwn(angulares, letra) ? [letra] : letra.normalize('NFD');
    const [avanco, forma] = angulares[base] ?? blocoAngular;
    const posicao = x;
    x += avanco + 2;
    return [{ forma, avanco, x: posicao, marca: marcas.map((marca) => acento(marca, avanco)).join('') }];
  }).map((glifo, index, lista) => ({ ...glifo, total: lista.length ? x : 0, index }));
}

const marcador = {
  A: [15, 'M0 24 12 2 14 24M4 16 13 13'],
  B: [15, 'M0 25 5 4Q20-1 16 8 14 12 5 14 21 10 16 20 12 24 0 25'],
  C: [15, 'M18 5Q17-2 8 5-3 15 2 23 6 28 17 18'],
  D: [16, 'M0 25 6 3Q24-1 17 13 13 23 0 25'],
  E: [13, 'M17 3 6 6 1 24 14 20M4 15 14 12'],
  I: [8, 'M2 5 11 2M8 3 3 24M0 25 8 22'],
  L: [13, 'M7 3 1 24 16 20'],
  M: [20, 'M0 24 7 3 11 16 23 1 19 24'],
  O: [16, 'M13 3Q3 6 1 17-1 27 9 23 18 19 18 8 18 2 13 3Z'],
  P: [15, 'M0 24 6 4Q23-2 17 9 14 14 4 15'],
  R: [16, 'M0 24 6 4Q23-1 17 9 14 14 4 14L16 23'],
  S: [14, 'M18 5Q16-1 7 5 1 10 9 13 18 16 10 22 3 27 0 22'],
  T: [15, 'M0 8Q10 3 20 2M12 5 6 25'],
  U: [17, 'M5 4Q-4 30 8 22 14 19 20 2L15 25'],
  Z: [15, 'M2 7 18 3 0 23 15 20'],
  '≠': [18, 'M1 11 18 8M0 17 17 14M13 4 5 22'],
};

export function PalavraGrafite({ text, variant, className = '', pintar = false }) {
  const ink = useId();
  const angular = variant === 'angular';
  const alphabet = angular ? angulares : marcador;
  let x = 0;
  const glyphs = Array.from(text.toLocaleUpperCase('pt-BR')).map((letter, index) => {
    if (letter === ' ') { x += angular ? 13 : 10; return null; }
    const [base, ...accents] = Object.hasOwn(alphabet, letter) ? [letter] : letter.normalize('NFD');
    const [advance, shape] = alphabet[base] ?? (angular ? blocoAngular : marcador['≠']);
    const position = x;
    x += advance + 2;
    const mark = accents.map((accent) => acento(accent, advance)).join('');
    return <g key={index} style={{ '--i': index }} transform={`translate(${position} ${[0, 1, -1, 2][index % 4]}) rotate(${[-4, 2, -2, 4][index % 4]} ${advance / 2} 14)`}>
      <path d={shape} pathLength="1" fillRule="evenodd"/>
      {mark && <path className="grafite-acento" d={mark}/>}
    </g>;
  });
  const width = x;
  return <svg className={`palavra-grafite grafite-${variant} ${pintar ? 'pintando' : ''} ${className}`} viewBox={`-7 -10 ${width + 20} ${angular ? 55 : 48}`}
    width={width + 20} height={angular ? 55 : 48} aria-hidden="true">
    {angular && <defs><linearGradient id={ink} x2=".28" y2="1">
      <stop stopColor="#fffbe4"/><stop offset=".54" stopColor="var(--spray-light)"/><stop offset=".56" stopColor="var(--spray)"/><stop offset="1" stopColor="var(--spray)"/>
    </linearGradient></defs>}
    {angular && <><path className="grafite-corte" d={`M-6 28 17 18 9 38ZM${width - 7} 11l22-8-10 15Z`}/>
      <g className="palavra-sombra" transform="translate(2 5)">{glyphs}</g></>}
    <g className="palavra-tinta" fill={angular ? `url(#${ink})` : 'none'}>{glyphs}</g>
    {!angular && <path className="grafite-sublinha" d={`M2 30Q${width * .53} 26 ${width - 2} 24L${width * .68} 32`}/>}
  </svg>;
}

// "O site / é nosso / NAME" in white pixação. Each line is a free-paint surface for the single spray:
// the spray layer is masked by the strokes themselves (data-spray="nome").
export function NomeGrafite({ nome }) {
  const id = useId().replace(/\W/g, '');
  const { linhas, largura, altura } = layoutAssinatura(nome);
  return <svg className="nome-grafite" viewBox={`-8 -14 ${largura} ${altura}`} width={largura} height={altura} aria-hidden="true">
    {linhas.map(({ d, x, y, escala }, index) => <g key={index} className="letra-nome" transform={`translate(${x} ${y}) scale(${escala})`}>
      <mask id={`${id}-m${index}`} maskUnits="userSpaceOnUse" x="-50" y="-50" width="2000" height="200">
        <path d={d} className="pixo-mascara"/>
      </mask>
      <path d={d} className="pixo-contorno"/>
      <path d={d} className="tinta"/>
      <g className="spray-dots" data-spray="nome" mask={`url(#${id}-m${index})`}/>
    </g>)}
  </svg>;
}

export function LataSpray({ cor = 'var(--acid)' }) {
  return <svg className="lata-spray" viewBox="0 0 60 90" aria-hidden="true">
    <rect x="14" y="22" width="32" height="62" rx="7" fill="#e9e4d4" stroke="#141413" strokeWidth="3"/>
    <rect x="14" y="40" width="32" height="24" fill={cor} stroke="#141413" strokeWidth="3"/>
    <path d="M18 22q12-12 24 0" fill="#bdb8a8" stroke="#141413" strokeWidth="3"/>
    <rect className="bico-spray" x="25" y="4" width="10" height="9" rx="2" fill="#141413"/>
    <path d="M30 13v6" stroke="#141413" strokeWidth="4"/>
    <path d="M21 72h18" stroke="#141413" strokeWidth="2" opacity=".5"/>
  </svg>;
}

const nuvem = [[-8, -4, 9], [-20, 3, 6], [-14, -12, 5], [-27, -6, 4], [-4, 7, 4], [-32, 6, 3]];
export function Nevoa({ cor }) {
  return <svg className="nevoa" viewBox="-40 -20 50 40" aria-hidden="true">
    {nuvem.map(([x, y, r], index) => <circle key={index} cx={x} cy={y} r={r} fill={cor} opacity={1 - index * 0.1}/>)}
  </svg>;
}

export function PinturaTransicao({ cor, titulo, onDone }) {
  return <div className="pintura-transicao" aria-hidden="true" style={{ '--tinta': cor }}
    onAnimationEnd={(event) => { if (event.target === event.currentTarget) onDone(); }}>
    <div className="pintura-faixas">
      {[0, 1, 2, 3, 4].map((index) => <i key={index} className="pintura-faixa" style={{ '--i': index }}/>)}
    </div>
    <motion.div className="pintura-titulo" initial={{ scale: 1.5, rotate: -9, opacity: 0 }} animate={{ scale: 1, rotate: -4, opacity: 1 }}
      transition={{ delay: .38, type: 'spring', stiffness: 380, damping: 17 }}>
      <PalavraGrafite text={titulo} variant="angular"/>
    </motion.div>
  </div>;
}
