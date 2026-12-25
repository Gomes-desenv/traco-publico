import React, { lazy, startTransition, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m as motion, useMotionValue } from 'motion/react';
import { Eraser, RotateCcw, X } from 'lucide-react';
import { LataSpray, LetreiroGrafite, letreiroTotal, Nevoa, PalavraGrafite } from './grafite.jsx';
import { cobrirLetra, estampar, paredeSpray, telaSpray } from './spray.mjs';
import { sugestoes } from './oficina.mjs';
import { useNome } from './nome.mjs';
import { chacoalhar, iniciarSpray, pararSpray } from './som.mjs';
import { criarDetector, registrarMovimento } from './chacoalho.mjs';

const Oficina = lazy(() => import('./oficina.jsx'));
const Letreiro = React.memo(LetreiroGrafite);
const NS = 'http://www.w3.org/2000/svg';
const grade = 28;
const vazio = () => Array(letreiroTotal).fill(false);
// While painting, only the palette stays interactive; everything else on the page is wall.
const controles = '.oficina, .muro-aba, dialog';

function prepararLetra(grupo) {
  const forma = grupo.parentElement.querySelector('.tinta');
  const nome = grupo.dataset.spray === 'nome';
  const b = forma.getBBox();
  // Os traços do pixo ultrapassam a caixa geométrica.
  const caixa = nome ? { x: b.x - 6, y: b.y - 6, width: b.width + 12, height: b.height + 12 } : b;
  const w = caixa.width / grade;
  const h = caixa.height / grade;
  const amostras = [];
  if (!nome) for (let i = 0; i < grade; i += 1) for (let j = 0; j < grade; j += 1) {
    const ponto = new DOMPoint(caixa.x + (i + 0.5) * w, caixa.y + (j + 0.5) * h);
    if (forma.isPointInFill(ponto)) amostras.push(ponto);
  }
  return { caixa, amostras, n: nome ? -1 : Number(grupo.dataset.spray) };
}

function criarCamada(grupo, letra) {
  const { caixa } = letra;
  const esquerda = Math.floor(caixa.x);
  const topo = Math.floor(caixa.y);
  const { tela, contexto } = telaSpray(caixa.x + caixa.width - esquerda, caixa.y + caixa.height - topo);
  const janela = document.createElementNS(NS, 'foreignObject');
  janela.setAttribute('x', esquerda);
  janela.setAttribute('y', topo);
  janela.setAttribute('width', tela.width);
  janela.setAttribute('height', tela.height);
  janela.appendChild(tela);
  grupo.appendChild(janela);
  Object.assign(letra, { contexto, esquerda, topo });
}

function Bolsa({ aberta, onClick }) {
  return <motion.button type="button" className={`bolsa ${aberta ? 'aberta' : ''}`} onClick={onClick} aria-expanded={aberta}
    aria-label="Abrir bolsa de sprays" initial="parada" animate={aberta ? 'aberta' : 'parada'} whileHover="aberta" whileTap={{ scale: 0.92 }}>
    <svg viewBox="0 0 120 120" aria-hidden="true">
      {sugestoes.slice(0, 5).map(([, { chave: cor }], index) => <motion.g key={cor}
        variants={{ parada: { y: 6 + (index % 2) * 5, rotate: (index - 2) * 3 }, aberta: { y: -16 - (index % 2) * 10, rotate: (index - 2) * 11 } }}
        transition={{ type: 'spring', stiffness: 420, damping: 14, delay: index * 0.03 }} style={{ originX: '50%', originY: '100%' }}>
        <rect x={25 + index * 15} y="22" width="13" height="38" rx="3" fill="#e9e4d4" stroke="#141413" strokeWidth="2.5"/>
        <rect x={25 + index * 15} y="31" width="13" height="13" fill={cor} stroke="#141413" strokeWidth="2.5"/>
        <rect x={28.5 + index * 15} y="15" width="6" height="7" rx="1.5" fill="#141413"/>
      </motion.g>)}
      <path d="M12 52Q10 44 20 44H100Q110 44 108 52L102 106Q101 114 92 114H28Q19 114 18 106Z" fill="#ff4fa0" stroke="#141413" strokeWidth="3.5"/>
      <path d="M16 60Q60 76 104 60L100 104Q99 110 92 110H28Q21 110 20 104Z" fill="#c23379"/>
      <path d="M14 56Q60 70 106 56" fill="none" stroke="#141413" strokeWidth="3.5"/>
      <path d="M24 48Q60 58 96 48" fill="none" stroke="#fff4e8" strokeWidth="2" strokeDasharray="4 4" opacity=".7"/>
      <path d="M30 44Q34 22 60 22Q86 22 90 44" fill="none" stroke="#141413" strokeWidth="6" strokeLinecap="round" opacity=".001"/>
      <path className="bolsa-tag" d="M30 84 48 76 41 94 60 80 57 98 84 78"/>
      <circle cx="94" cy="96" r="4" fill="#ff4fa0"/><circle cx="25" cy="70" r="2.5" fill="#36d6f0"/>
      <path d="M40 104q1 7-1 11M74 106q2 5 0 8" stroke="#dbfa42" strokeWidth="3" strokeLinecap="round"/>
    </svg>
    <span className="bolsa-dica">{aberta ? 'BOLSA ABERTA' : 'CLIQUE E PINTE!'}</span>
  </motion.button>;
}

function Cursor({ tinta, raio, x, y, apertado, chacoalhando }) {
  const cor = tinta?.tons[0] ?? '#fff4e8';
  return createPortal(<motion.div className={`cursor-spray${apertado ? ' apertado' : ''}${!tinta ? ' apagando' : ''}${chacoalhando && !apertado ? ' chacoalhando' : ''}`}
    style={{ x, y, '--cor': cor, '--diametro': `${raio * 2}px` }} aria-hidden="true">
    <span className="cursor-alvo"/>
    <div className="cursor-lata">{tinta ? <>{apertado && <Nevoa cor={`${cor}cc`}/>}<LataSpray cor={cor}/></> : <Eraser size={24}/>}</div>
  </motion.div>, document.body);
}

export function TituloGrafite({ parede }) {
  const nome = useNome();
  const [modo, setModo] = useState('livre');
  const [lateral, setLateral] = useState('inicial');
  const [MuroLateral, setMuroLateral] = useState(null);
  const [falhaMuro, setFalhaMuro] = useState(false);
  const [tinta, setTinta] = useState(sugestoes[1][1]);
  const [apagando, setApagando] = useState(false);
  const [raio, setRaio] = useState(19);
  const [pintadas, setPintadas] = useState(vazio);
  const [riscos, setRiscos] = useState(0);
  const [marcasLetras, setMarcasLetras] = useState(false);
  const [apertado, setApertado] = useState(false);
  const [chacoalhando, setChacoalhando] = useState(false);
  const titulo = useRef(null);
  const svg = useRef(null);
  const celulas = useRef(new WeakMap());
  const fundo = useRef(null);
  const ferramenta = useRef(null);
  const celebrou = useRef(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const noMuro = lateral === 'aberto';
  const pintando = modo === 'pintando' && !noMuro;
  const feitas = pintadas.filter(Boolean).length;
  ferramenta.current = { tinta: apagando ? null : tinta, raio };

  const marcar = useCallback((n, feita) => {
    setPintadas((atual) => atual[n] === feita ? atual : atual.map((item, index) => index === n ? feita : item));
  }, []);

  const completar = useCallback((letra, tinta) => {
    const { caixa, contexto, topo, n } = letra;
    const { width, height } = contexto.canvas;
    const inicio = caixa.y - topo;
    let preenchimento = tinta.tons[0];
    if (tinta.tons.length > 1) {
      preenchimento = contexto.createLinearGradient(0, inicio, 0, inicio + caixa.height);
      tinta.tons.forEach((tom, index) => preenchimento.addColorStop(index / (tinta.tons.length - 1), tom));
    }
    contexto.clearRect(0, 0, width, height);
    contexto.fillStyle = preenchimento;
    contexto.fillRect(0, 0, width, height);
    const grupo = svg.current.querySelector(`[data-escorre="${n}"]`);
    grupo.replaceChildren();
    [0.28, 0.62, 0.82].forEach((pos, index) => {
      const gota = document.createElementNS(NS, 'path');
      const gx = caixa.x + caixa.width * pos;
      const gy = caixa.y + caixa.height * (0.82 + index * 0.03);
      gota.setAttribute('d', `M${gx} ${gy}q1.6 ${8 + index * 5} 0 ${14 + index * 7}`);
      gota.setAttribute('pathLength', '1');
      gota.setAttribute('stroke', tinta.amostrar(0.82 + index * 0.03));
      gota.style.setProperty('--atraso', `${index * 0.12}s`);
      grupo.appendChild(gota);
    });
    marcar(n, true);
  }, [marcar]);

  const borrifar = useCallback((pontos, { tinta, raio: raioTela }) => {
    const grupos = [...svg.current.querySelectorAll('.spray-dots'), ...document.querySelectorAll('.nome-grafite .spray-dots')];
    for (const grupo of grupos) {
      const matriz = grupo.getScreenCTM();
      if (!matriz) continue;
      const inversa = matriz.inverse();
      if (!celulas.current.has(grupo)) celulas.current.set(grupo, prepararLetra(grupo));
      const letra = celulas.current.get(grupo);
      const { caixa, n, amostras } = letra;
      if ((!tinta && !letra.contexto) || (tinta && letra.cobertura?.completa && letra.cobertura.chave === tinta.chave)) continue;
      const raio = raioTela * Math.hypot(inversa.a, inversa.b);
      for (const [telaX, telaY] of pontos) {
        const x = inversa.a * telaX + inversa.c * telaY + inversa.e;
        const y = inversa.b * telaX + inversa.d * telaY + inversa.f;
        if (x < caixa.x - raio || x > caixa.x + caixa.width + raio || y < caixa.y - raio || y > caixa.y + caixa.height + raio) continue;
        if (n >= 0) {
          if (!tinta && amostras.some((ponto) => (ponto.x - x) ** 2 + (ponto.y - y) ** 2 <= raio ** 2)) {
            letra.cobertura = undefined;
            svg.current.querySelector(`[data-escorre="${n}"]`).replaceChildren();
            marcar(n, false);
          } else if (tinta) {
            const anterior = letra.cobertura;
            letra.cobertura = cobrirLetra(amostras, anterior, tinta.chave, x, y, raio * 0.9);
            if (letra.cobertura === anterior) continue;
            if (anterior?.completa) marcar(n, false);
          }
        }
        if (!letra.contexto) {
          criarCamada(grupo, letra);
          setMarcasLetras(true);
        }
        if (tinta && letra.cobertura?.completa) {
          completar(letra, tinta);
          break;
        }
        estampar(letra.contexto, x - letra.esquerda, y - letra.topo, raio, tinta ? tinta.amostrar((y - caixa.y) / caixa.height) : null);
      }
    }
  }, [completar, marcar]);

  const limpar = useCallback(() => {
    svg.current?.querySelectorAll('.spray-dots, .escorridos').forEach((grupo) => grupo.replaceChildren());
    document.querySelectorAll('.nome-grafite .spray-dots').forEach((grupo) => grupo.replaceChildren());
    celulas.current = new WeakMap();
    celebrou.current = false;
    setMarcasLetras(false);
    setPintadas(vazio());
  }, []);

  const fechar = useCallback(() => {
    setModo('livre');
    setApertado(false);
    titulo.current.querySelector('.bolsa').focus({ preventScroll: true });
  }, []);

  function escolher(nova) {
    if (nova) setTinta(nova);
    setApagando(!nova);
    setModo('pintando');
  }

  useEffect(() => {
    if (feitas === letreiroTotal && pintando && !celebrou.current) {
      celebrou.current = true;
      setModo('feito');
      setApertado(false);
    }
  }, [feitas, pintando]);

  useEffect(() => {
    if (modo === 'livre' || modo === 'feito' || noMuro) return undefined;
    const tecla = (event) => { if (event.key === 'Escape' && !event.defaultPrevented) fechar(); };
    const fora = (event) => {
      if (!pintando && !titulo.current.contains(event.target) && !event.target.closest?.(controles)) fechar();
    };
    window.addEventListener('keydown', tecla);
    window.addEventListener('pointerdown', fora);
    return () => {
      window.removeEventListener('keydown', tecla);
      window.removeEventListener('pointerdown', fora);
    };
  }, [fechar, modo, pintando, noMuro]);

  useEffect(() => {
    if (!pintando) return undefined;
    const raiz = document.documentElement;
    raiz.classList.add('grafitando');
    // CSS disables pointer events on page controls; this also swallows any click that still reaches them.
    const bloquear = (event) => {
      if (parede.current?.parentElement.contains(event.target) && !event.target.closest?.(controles)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('click', bloquear, true);
    return () => {
      raiz.classList.remove('grafitando');
      window.removeEventListener('click', bloquear, true);
    };
  }, [pintando, parede]);

  useEffect(() => {
    if (!pintando) return undefined;
    const canvas = parede.current;
    if (!fundo.current) fundo.current = paredeSpray(canvas);
    const superficie = canvas.parentElement;
    let pressao = null;
    let quadro = 0;
    let timer = 0;
    let pontos = [];
    let fimChacoalho = 0;
    const detector = criarDetector();
    function desenhar() {
      if (!pontos.length) return;
      // One spray: the same stroke fills the title letters, the visitor's name and the wall behind.
      borrifar(pontos, pressao.ferramenta);
      const { left, top } = canvas.getBoundingClientRect();
      for (const [x, y] of pontos) fundo.current.pintar(pressao.traco, x - left, y - top, pressao.ferramenta.raio);
      setRiscos(fundo.current.total);
      pontos = [];
    }
    function agendar(x, y) {
      pontos.push([x, y]);
      if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; desenhar(); });
    }
    function descansar() {
      clearTimeout(timer);
      let nevoa = 3;
      function pulso() {
        agendar(pressao.x, pressao.y);
        if (--nevoa) timer = setTimeout(pulso, 75);
      }
      timer = setTimeout(pulso, 75);
    }
    const mover = (event) => {
      if (pressao && pressao.id !== event.pointerId) return;
      const sobreControle = !pressao && event.target.closest?.(controles);
      const visivel = pressao || (superficie.contains(event.target) && !sobreControle);
      x.set(visivel ? event.clientX : -100);
      y.set(visivel ? event.clientY : -100);
      if (!pressao) {
        if (visivel && ferramenta.current.tinta && registrarMovimento(detector, event.clientX, event.timeStamp) && chacoalhar()) {
          setChacoalhando(true);
          clearTimeout(fimChacoalho);
          fimChacoalho = setTimeout(() => setChacoalhando(false), 1000);
        }
        return;
      }
      const dx = event.clientX - pressao.x;
      const dy = event.clientY - pressao.y;
      const distancia = Math.hypot(dx, dy);
      if (!distancia) return;
      let passo = pressao.passo;
      for (; passo <= distancia; passo += pressao.espaco) agendar(pressao.x + dx * passo / distancia, pressao.y + dy * passo / distancia);
      pressao.passo = passo - distancia;
      pressao.x = event.clientX;
      pressao.y = event.clientY;
      if (pressao.ferramenta.tinta) descansar();
    };
    const descer = (event) => {
      if (event.button !== 0 || pressao || !superficie.contains(event.target)
        || event.target.closest?.(controles)) return;
      event.preventDefault();
      const ativa = ferramenta.current;
      const espaco = Math.max(2, ativa.raio * 0.45);
      pressao = { id: event.pointerId, x: event.clientX, y: event.clientY, passo: espaco, espaco, ferramenta: ativa };
      pressao.traco = fundo.current.iniciar(ativa.tinta);
      superficie.setPointerCapture(event.pointerId);
      setApertado(true);
      if (ativa.tinta) iniciarSpray();
      mover(event);
      agendar(event.clientX, event.clientY);
      if (ativa.tinta) descansar();
    };
    const subir = (event) => {
      if (!pressao || (event.type !== 'blur' && pressao.id !== event.pointerId)) return;
      const { id } = pressao;
      clearTimeout(timer);
      desenhar();
      pressao = null;
      pararSpray();
      if (superficie.hasPointerCapture(id)) superficie.releasePointerCapture(id);
      setApertado(false);
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerdown', descer);
    window.addEventListener('pointerup', subir);
    window.addEventListener('pointercancel', subir);
    window.addEventListener('blur', subir);
    superficie.addEventListener('lostpointercapture', subir);
    return () => {
      clearTimeout(timer);
      clearTimeout(fimChacoalho);
      setChacoalhando(false);
      // Leaving paint mode (Esc, or the title being fully painted) always silences the can.
      pararSpray();
      cancelAnimationFrame(quadro);
      if (pressao && superficie.hasPointerCapture(pressao.id)) superficie.releasePointerCapture(pressao.id);
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerdown', descer);
      window.removeEventListener('pointerup', subir);
      window.removeEventListener('pointercancel', subir);
      window.removeEventListener('blur', subir);
      superficie.removeEventListener('lostpointercapture', subir);
    };
  }, [pintando, borrifar, parede, x, y]);

  const aberta = ['paleta', 'pintando'].includes(modo);
  useEffect(() => {
    if (!aberta || MuroLateral) return;
    // Warm the chunk, not the wall: no canvas, animation or database access before the click.
    import('./muro-lateral.jsx').then((modulo) => setMuroLateral(() => modulo.default)).catch((erro) => {
      console.error('Falha ao carregar o muro.', erro);
      setFalhaMuro(true);
    });
  }, [aberta, MuroLateral]);
  return <div ref={titulo} className={`titulo-grafite modo-${modo}${pintando ? ' pintando-site' : ''}`}>
    <h1><span className="sr-only">O mapa do que chega.</span>
      <Letreiro interativo refSvg={svg} pintadas={pintadas} recuar={!pintando}
        className={pintando ? 'pintavel' : ''}/>
    </h1>
    <Bolsa aberta={aberta} onClick={() => aberta ? fechar() : startTransition(() => setModo('paleta'))}/>
    <Suspense fallback={<span role="status">Abrindo oficina…</span>}>
      {aberta && <Oficina tinta={apagando ? null : tinta} escolher={escolher} raio={raio} setRaio={setRaio}
        modo={modo} nome={nome} pintar={() => escolher(tinta)} parar={() => setModo('paleta')} muroAberto={noMuro}
        feitas={feitas} total={letreiroTotal} riscos={riscos} marcasLetras={marcasLetras}
        limparLetras={limpar} fechar={fechar} abrirMuro={() => setLateral('aberto')}
        desfazer={() => { fundo.current.desfazer(); setRiscos(fundo.current.total); }}
        limparFundo={() => { fundo.current.limpar(!window.matchMedia('(prefers-reduced-motion: reduce)').matches); setRiscos(0); }}
      />}
      {noMuro && !MuroLateral && createPortal(<button type="button" className="muro-carregando" onClick={() => setLateral('inicial')}>
        {falhaMuro ? 'Não foi possível abrir o muro. Voltar à oficina' : 'Abrindo muro… Cancelar'}
      </button>, document.body)}
      {MuroLateral && lateral !== 'inicial' && createPortal(<MuroLateral aberto={noMuro} fechar={() => setLateral('fechado')}
        tinta={tinta} setTinta={setTinta}/>, document.body)}
    </Suspense>
    <AnimatePresence>
      {modo === 'feito' && <motion.div className="muro-feito" role="status" initial={{ scale: 1.8, rotate: -14, opacity: 0 }}
        animate={{ scale: 1, rotate: -6, opacity: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: 'spring', stiffness: 300, damping: 13 }}>
        <span className="sr-only">Muro pintado! Todas as letras foram grafitadas.</span>
        <PalavraGrafite text="Muro pintado" variant="angular" pintar/>
        <div className="muro-feito-acoes">
          <button type="button" className="text-button" onClick={() => setModo('pintando')}><RotateCcw size={13}/> Continuar pintando</button>
          <button type="button" className="text-button" onClick={fechar}><X size={13}/> Fechar</button>
        </div>
      </motion.div>}
    </AnimatePresence>
    {pintando && <Cursor tinta={apagando ? null : tinta} raio={raio} x={x} y={y} apertado={apertado} chacoalhando={chacoalhando}/>}
  </div>;
}
