import React, { lazy, startTransition, Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { animate, AnimatePresence, domAnimation, LazyMotion, m as motion, MotionConfig, useIsPresent, useMotionTemplate, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowDown, ArrowDownToLine, ArrowLeftRight, ArrowUp, ArrowUpRight, BusFront, ChevronDown, CircleDollarSign, CircleHelp, Crosshair, Droplets, GraduationCap, Info, MapPin, Minus, Plus, Share2, TreePine, Wallet, X } from 'lucide-react';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-900-italic.css';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/space-mono/latin-700.css';
import { fiscalYears, layers, getValue, formatValue, rankCities, sources, describe, fraseDe, periodsFor, universo } from './indicadores.mjs';
import { cameraPara, height, mediana, ordemRegioes, regioes, viewportMapa, width } from './mapa.mjs';
import { paths, indice, destaques, resumo, carregar, carregarMapa } from 'virtual:mapa-projetado';
import { consultarMunicipio, normalizar } from './aovivo.mjs';
import { Busca } from './busca.jsx';
import { LataSpray, LetreiroGrafite, letreiroCentros, letreiroTotal, Nevoa, NomeGrafite, PalavraGrafite, PinturaTransicao } from './grafite.jsx';
import { lerNome, limiteNome, limitarNome, normalizarNome, salvarNome, useNome } from './nome.mjs';
import { TituloGrafite } from './muro.jsx';
import { coroaTraco, lerRecorte, linkRecorte } from './cartao-dados.mjs';
import { linhaPixo } from './pixo.mjs';
import { palavraEmDestaque, palavrasDaVoz, vozes } from './vozes.mjs';
import { desbloquearAudio, duracaoChacoalho, tocarAbertura } from './som.mjs';
import './style.css';

const startCity = 3550308;
const Consulta = lazy(() => import('./consulta.jsx'));
const Compartilhar = lazy(() => import('./compartilhar.jsx'));
const CaixaSom = lazy(() => import('./caixa-som.jsx'));
const Apoio = lazy(() => import('./apoio.jsx'));
const layerKeys = Object.keys(layers);
const layerIcons = { fiscal: CircleDollarSign, tempo: BusFront, basico: Droplets, futuro: GraduationCap, rua: TreePine, renda: Wallet };
const sprayColors = { fiscal: '#b8ef3c', tempo: '#ff83ac', basico: '#36d6f0', futuro: '#ffb360', rua: '#5de5ad', renda: '#caa1ff' };
const splatColors = ['#dbfa42', '#ff83ac', '#36d6f0', '#fff4e8'];
const letterStep = 0.32;
const duracaoPintura = letterStep * (letreiroTotal - 0.32);
const fimAbertura = duracaoChacoalho + letterStep * letreiroTotal + 1.35;
const rotaAbertura = letreiroCentros.flatMap(([x, y], i) => [
  { transform: `translate(${100 * x / 680}%, ${100 * (y + 3) / 246}%)`, offset: i / (letreiroTotal - 0.32) },
  { transform: `translate(${100 * (x + 7) / 680}%, ${100 * (y - 3) / 246}%)`, offset: (i + 0.68) / (letreiroTotal - 0.32) },
]);
const progressoNativo = CSS.supports('animation-timeline: scroll()');
let boundsByScope, cities, porId, points, contagens;
const markerOffsets = {
  3106200: [23, -10], 3304557: [28, 8], 3550308: [-13, 0],
  4106902: [-13, 12], 5208707: [-11, 5],
};
const numero = (valor) => formatValue(valor, 'number');

function prepararMapa({ indice: itens, destaques: ids }) {
  boundsByScope = new Map(paths.map(({ sigla, bounds }) => [sigla, bounds]));
  for (const regiao of ordemRegioes) {
    const bounds = paths.filter((estado) => estado.regiao === regiao).map((estado) => estado.bounds);
    boundsByScope.set(regiao, [
      [Math.min(...bounds.map((b) => b[0][0])), Math.min(...bounds.map((b) => b[0][1]))],
      [Math.max(...bounds.map((b) => b[1][0])), Math.max(...bounds.map((b) => b[1][1]))],
    ]);
  }
  cities = itens.map(([id, name, uf, populacao, x, y], index) => {
    const [dx, dy] = markerOffsets[id] ?? [0, 0];
    return { id, name, uf, populacao, x, y, dx, dy, index, chave: normalizar(name) };
  });
  porId = new Map(cities.map((city) => [city.id, city]));
  points = ids.map((id) => porId.get(id));
  contagens = { BR: cities.length };
  for (const { uf } of cities) {
    for (const local of [uf, regioes[uf]]) contagens[local] = (contagens[local] ?? 0) + 1;
  }
}

function referencia(local, layer, metric, period) {
  if (layer !== 'fiscal') return getValue(resumo.territorios[local], layer, metric, period);
  const grupo = resumo.grupos[local]?.[`${layer}/${metric.id}/${period}`];
  return grupo && grupo[1] >= .95 * contagens[local] ? grupo[0] : null;
}

function StreetArt() {
  return <svg className="street-art" viewBox="0 0 310 184" aria-hidden="true">
    <path className="crown" d={coroaTraco} />
    <path className="chalk" d="M22 117l30-6m-20-15 13 27m192-23 42-16m-29-6 10 27m-13 31 16 6m-12-15 7 22M40 143l-8 12"/>
    <path className="chalk sweep" d="M43 166c56 4 131-2 225-30-32 19-64 26-90 31"/>
    <path className="drips" d="M74 130c5 12 3 19 8 25s5-4 3-10m119-11c2 11-2 20 2 25s7-2 7-11m-51-26c0 11 2 21 5 19"/>
    <circle cx="40" cy="58" r="3"/><circle cx="232" cy="31" r="3"/><circle cx="282" cy="116" r="4"/><circle cx="55" cy="153" r="2"/><circle cx="233" cy="154" r="3"/>
  </svg>;
}

function Abertura({ onDone }) {
  const presente = useIsPresent();
  const cena = useRef(null);
  const rota = useRef(null);
  const pedido = useRef(null);
  const [preparando, setPreparando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [relogio, setRelogio] = useState(null);
  const sair = useCallback(() => {
    pedido.current?.abort();
    onDone();
  }, [onDone]);

  async function iniciarComSom() {
    if (pedido.current) return;
    const controle = new AbortController();
    pedido.current = controle;
    setPreparando(true);
    setFalhou(false);
    try {
      const tempo = await tocarAbertura(duracaoPintura, controle.signal);
      if (!controle.signal.aborted) setRelogio({ tempo });
    } catch (erro) {
      if (controle.signal.aborted) return;
      console.warn('Não foi possível iniciar a abertura com som.', erro);
      pedido.current = null;
      setPreparando(false);
      setFalhou(true);
    }
  }

  // Inline style on <html> only restyles the root; a :has(.boot) rule invalidated the whole tree on exit.
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.style.overflow = 'hidden';
    return () => raiz.style.removeProperty('overflow');
  }, []);
  useLayoutEffect(() => {
    if (presente) return () => pedido.current?.abort();
  }, [presente]);
  useLayoutEffect(() => {
    if (!presente || !relogio) return;
    const palco = cena.current;
    const percurso = rota.current.animate(rotaAbertura, {
      delay: duracaoChacoalho * 1000, duration: duracaoPintura * 1000, fill: 'both',
    });
    percurso.pause();
    const animacoes = palco.getAnimations({ subtree: true });
    let quadro;
    function atualizar() {
      const tempo = relogio.tempo();
      const fase = tempo < 0 ? 'espera' : tempo < duracaoChacoalho ? 'chacoalho'
        : tempo < duracaoChacoalho + duracaoPintura ? 'spray' : 'assinatura';
      if (palco.dataset.fase !== fase) palco.dataset.fase = fase;
      // Sample all visual tracks from the audio output clock, not independent timers.
      for (const animacao of animacoes) animacao.currentTime = Math.max(0, tempo) * 1000;
      if (tempo >= fimAbertura) sair();
      else quadro = requestAnimationFrame(atualizar);
    }
    atualizar();
    return () => { cancelAnimationFrame(quadro); percurso.cancel(); };
  }, [presente, relogio, sair]);
  useEffect(() => {
    if (!presente) return;
    const skip = (event) => { if (event.key === 'Escape') sair(); };
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [presente, sair]);
  return <motion.div className="boot" role="region" aria-label="Abertura em grafite" inert={!presente} exit={{ y: '-100%' }} transition={{ duration: 0.45, ease: [0.7, 0, 0.3, 1] }}>
    <div className="boot-wall" aria-hidden="true"/>
    <div ref={cena} className="boot-cena" data-fase="espera" aria-hidden="true" style={{
      '--passo': `${letterStep}s`, '--inicio': `${duracaoChacoalho}s`,
      '--assinatura': `${duracaoChacoalho + letterStep * letreiroTotal + 0.15}s`,
    }}>
      <div className="boot-stage">
        <LetreiroGrafite pintar/>
        <div ref={rota} className="boot-rota">
          <div className="boot-can"><Nevoa cor="#ffb5d8"/><LataSpray cor="#ff78b6"/></div>
        </div>
      </div>
      <div className="boot-sign">
        <span className="brand-mark">//</span><PalavraGrafite text="Traço Público" variant="marcador" className="boot-tag"/>
      </div>
    </div>
    {!relogio && <div className="boot-controles">
      <button type="button" className="text-button" onClick={iniciarComSom} disabled={preparando}>
        {falhou ? 'Tentar com som novamente' : 'Grafitar com som'}
      </button>
      {falhou && <button type="button" className="text-button" onClick={() => {
        const inicio = performance.now();
        setRelogio({ tempo: () => (performance.now() - inicio) / 1000 });
      }}>Grafitar sem som</button>}
      <span role="status">{preparando ? 'Preparando o som…' : falhou ? 'Não foi possível iniciar o áudio.' : ''}</span>
    </div>}
    <button type="button" className="text-button boot-hint" onClick={sair}>Pular abertura (Esc)</button>
  </motion.div>;
}

function Respingos() {
  const reduced = useReducedMotion();
  const [splats, setSplats] = useState([]);
  useEffect(() => {
    if (reduced) return undefined;
    let next = 0;
    function paint(event) {
      if (event.target.closest?.('.oficina, .muro-aba, .muro-livre')) return;
      if (!event.target.closest?.('button, a, select, summary, [role="button"], input')) return;
      const id = next++;
      setSplats((current) => [...current.slice(-6), { id, x: event.clientX, y: event.clientY, color: splatColors[id % splatColors.length], turn: (id * 67) % 360 }]);
      setTimeout(() => setSplats((current) => current.filter((item) => item.id !== id)), 700);
    }
    document.addEventListener('pointerdown', paint);
    return () => document.removeEventListener('pointerdown', paint);
  }, [reduced]);
  return <div className="respingos" aria-hidden="true">
    {splats.map((splat) => <motion.svg key={splat.id} viewBox="-30 -30 60 60" style={{ left: splat.x, top: splat.y, color: splat.color, rotate: splat.turn }}
      initial={{ scale: 0.2, opacity: 1 }} animate={{ scale: 1.15, opacity: 0 }} transition={{ duration: 0.65, ease: 'easeOut' }}>
      <path d="M0-14 5-7 15-11 10-1 19 6 7 7 4 18-3 8-14 14-9 2-19-4-7-6-9-17Z"/>
      <circle cx="21" cy="-15" r="2.4"/><circle cx="-20" cy="15" r="1.8"/><circle cx="14" cy="20" r="1.4"/><circle cx="-22" cy="-12" r="1.2"/>
    </motion.svg>)}
  </div>;
}

function Assinatura() {
  const nome = useNome();
  if (!nome) return null;
  return <p className="assinatura">
    <NomeGrafite key={nome} nome={nome}/>
    <span className="sr-only">O site é nosso, {nome}.</span>
  </p>;
}

const consultaVozLateral = '(min-width: 1800px) and (min-height: 700px)';
const vozesDesenhadas = vozes.map((voz) => {
  const glifos = palavrasDaVoz(voz).map((palavra) => linhaPixo(palavra));
  const largura = glifos.reduce((soma, glifo) => soma + glifo.largura + 8, 0);
  // A área do texto varia com o quadrado da escala. Preserve um piso de leitura nos trechos longos.
  const escala = Math.min(1, Math.max(0.74, Math.sqrt(1450 / largura)));
  return { ...voz, glifos, escala };
});

const TrechoVoz = React.memo(function TrechoVoz({ voz, palavra }) {
  const { texto, glifos, escala, artista, musica, minuto, link } = voz;
  const visivel = palavra !== null;
  const credito = <><strong>{artista}</strong> — <cite>{musica}</cite>{minuto && ` · ${minuto}`}</>;
  return <figure className="voz-item" data-visivel={visivel} inert={!visivel} style={{ '--escala-voz': escala }}>
    <blockquote className="voz-frase" cite={link}>
      <span className="sr-only">{texto}</span>
      <span className="voz-palavras" aria-hidden="true">
        {glifos.map((glifo, index) => {
          const largura = glifo.largura + 8;
          const destaque = index === palavra;
          return <svg key={index} className="voz-palavra" data-atual={destaque || undefined}
            viewBox={`-3 -13 ${largura} 49`} style={{ '--largura-palavra': `${largura}px` }}>
            <path d={glifo.d}/>
          </svg>;
        })}
      </span>
    </blockquote>
    <figcaption className="voz-credito">{link ? <a href={link} target="_blank" rel="noopener noreferrer">{credito}</a> : credito}</figcaption>
  </figure>;
});

function VozesDaRua() {
  const painel = useRef(null);
  const { scrollY, scrollYProgress: progressoPagina } = useScroll();
  const { scrollYProgress: entradaPainel } = useScroll({ target: painel, offset: ['start end', 'start start'] });
  const progressoPainel = useTransform(() => {
    const entrada = entradaPainel.get();
    const y = scrollY.get();
    if (entrada <= 0 || entrada >= 1) return entrada;
    // Keep the first passage until the panel fits on screen, even on short phones.
    const restante = (1 - entrada) * window.innerHeight;
    const visivel = Math.max(window.innerHeight / 2, window.innerHeight - painel.current.offsetHeight);
    return Math.max(0, 1 - restante / Math.min(visivel, y + restante));
  });
  const [lateral, setLateral] = useState(() => window.matchMedia(consultaVozLateral).matches);
  useEffect(() => {
    const consulta = window.matchMedia(consultaVozLateral);
    const atualizar = () => setLateral(consulta.matches);
    atualizar();
    consulta.addEventListener('change', atualizar);
    return () => consulta.removeEventListener('change', atualizar);
  }, []);

  const progresso = lateral ? progressoPagina : progressoPainel;
  const [ativo, setAtivo] = useState(() => palavraEmDestaque(progresso.get()));
  const atualizarDestaque = useCallback((progresso) => setAtivo(palavraEmDestaque(progresso)), []);
  useMotionValueEvent(progresso, 'change', atualizarDestaque);
  useEffect(() => atualizarDestaque(progresso.get()), [atualizarDestaque, progresso]);

  return <aside ref={painel} className="voz-rolagem" aria-label="Vozes da cidade"
    data-frase={ativo.frase} data-palavra={ativo.palavra}>
    <span className="voz-barra" aria-hidden="true"><motion.span style={{ scaleY: progresso }}/></span>
    <span className="voz-kicker">VOZES DA CIDADE <i>//</i> {String(ativo.frase + 1).padStart(2, '0')} / {String(vozes.length).padStart(2, '0')}</span>
    <div className="voz-frases">
      {vozesDesenhadas.map((voz, frase) => <TrechoVoz key={frase} voz={voz} palavra={frase === ativo.frase ? ativo.palavra : null}/>)}
    </div>
  </aside>;
}

function PedirNome({ onDone }) {
  const caixa = useRef(null);
  const [rascunho, setRascunho] = useState('');
  useEffect(() => {
    // Wait a frame so the Esc/Enter that skipped the opening does not also dismiss this dialog.
    const quadro = requestAnimationFrame(() => caixa.current?.showModal());
    return () => cancelAnimationFrame(quadro);
  }, []);
  return <dialog ref={caixa} className="dialog-nome" aria-labelledby="nome-titulo" onClose={onDone}
    onCancel={() => salvarNome('')}>
    <div className="dialog-head"><span>ASSINE O MURO</span></div>
    <h2 id="nome-titulo">Como você se chama?</h2>
    <p>Seu nome vai ser pichado ao lado da coroa. Pode ser nome completo ou apelido, até {limiteNome} caracteres. Fica só neste navegador: não enviamos nem guardamos em servidor.</p>
    <form method="dialog" onSubmit={() => salvarNome(rascunho)}>
      <label>Seu nome <small aria-live="polite">{Array.from(rascunho).length}/{limiteNome}</small>
        <input autoFocus value={rascunho} autoComplete="name" placeholder="Ex.: Gabriel"
          onChange={(event) => setRascunho(limitarNome(event.target.value))}/></label>
      <div className="dialog-nome-acoes">
        <button type="submit" className="compartilhar-cta" disabled={!normalizarNome(rascunho)}>Pichar meu nome</button>
        <button type="button" className="text-button" onClick={() => { salvarNome(''); caixa.current.close(); }}>Agora não</button>
      </div>
    </form>
  </dialog>;
}

function Hero({ parede }) {
  const reduced = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 100, damping: 20 });
  const y = useSpring(useMotionValue(0), { stiffness: 100, damping: 20 });
  function move(event) {
    if (reduced || event.pointerType !== 'mouse' || event.target.closest?.('.pintavel')) return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - box.left - box.width / 2) * 0.045);
    y.set((event.clientY - box.top - box.height / 2) * 0.11);
  }
  return <section className="hero wrap" onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }}>
    <motion.div className="hero-heading" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
      <div className="eyebrow"><span className="tiny-dot" /> ATLAS CÍVICO INDEPENDENTE <span className="slash">//</span> BRASIL</div>
      <TituloGrafite parede={parede}/>
    </motion.div>
    <div className="hero-mark">
      <motion.div className="hero-art" style={reduced ? undefined : { x, y }}><StreetArt /></motion.div>
      <Assinatura/>
    </div>
    <div className="hero-foot">
      <span className="edition">EDIÇÃO 01 <span>//</span> DADOS ABERTOS</span>
      <a className="explore" href="#explorar">EXPLORAR O MAPA <ArrowDown size={16}/></a>
    </div>
    <p className="intro">O Brasil que os números escancaram.<br /><strong>Dinheiro público, tempo, água, escola, ruas e renda. Procure sua cidade e compartilhe os dados com a fonte.</strong></p>
  </section>;
}

function ProgressoFallback() {
  const { scrollYProgress } = useScroll();
  return <motion.i className="barra-progresso" style={{ scaleX: scrollYProgress }}/>;
}

function BarraTopo({ carga }) {
  return <div className="barra-topo" aria-hidden="true">
    {progressoNativo ? <i className="barra-progresso progresso-nativo"/> : <ProgressoFallback/>}
    <motion.b key={carga} className="barra-carga" initial={{ scaleX: 0, opacity: 1 }} animate={{ scaleX: [0, 0.75, 1], opacity: [1, 1, 0] }}
      transition={{ duration: 0.8, times: [0, 0.6, 1], ease: 'easeOut' }}/>
  </div>;
}

function SubirTopo() {
  const [visivel, setVisivel] = useState(false);
  const [voando, setVoando] = useState(false);
  useEffect(() => {
    let mostrou = false;
    function atualizar() {
      const mostrar = window.scrollY > 480;
      if (mostrar === mostrou) return;
      mostrou = mostrar;
      setVisivel(mostrar);
    }
    atualizar();
    window.addEventListener('scroll', atualizar, { passive: true });
    return () => window.removeEventListener('scroll', atualizar);
  }, []);
  function subir() {
    setVoando(true);
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setTimeout(() => setVoando(false), 900);
  }
  return <AnimatePresence>
    {visivel && <motion.button type="button" className="subir-topo" onClick={subir} aria-label="Voltar ao topo da página"
      initial={{ y: 90, rotate: 20, opacity: 0 }} animate={voando ? { y: -900, rotate: -8, opacity: 0 } : { y: 0, rotate: -6, opacity: 1 }}
      exit={{ y: 90, opacity: 0 }} transition={voando ? { duration: 0.7, ease: [0.6, 0, 0.9, 0.4] } : { type: 'spring', stiffness: 380, damping: 20 }}
      whileHover={{ scale: 1.12, rotate: 0, y: -6 }} whileTap={{ scale: 0.9 }}>
      <span className="subir-rastro"/>
      <LataSpray cor="var(--bar-a)"/>
      <span className="subir-texto"><ArrowUp size={13}/> TOPO</span>
    </motion.button>}
  </AnimatePresence>;
}

function Cartao({ rotulo, valor, numero, format, sub, dica, onClick, destaque }) {
  const caixa = useRef(null);
  const reduced = useReducedMotion();
  function inclinar(event) {
    if (reduced || event.pointerType !== 'mouse' || !caixa.current) return;
    const { left, top, width: w, height: h } = caixa.current.getBoundingClientRect();
    const px = (event.clientX - left) / w;
    const py = (event.clientY - top) / h;
    event.currentTarget.style.setProperty('--rx', `${(0.5 - py) * 14}deg`);
    event.currentTarget.style.setProperty('--ry', `${(px - 0.5) * 18}deg`);
    event.currentTarget.style.setProperty('--mx', `${(px - 0.5) * 42}%`);
    event.currentTarget.style.setProperty('--my', `${(py - 0.5) * 42}%`);
  }
  return <motion.div ref={caixa} className="cartao-casca" variants={{ fora: { opacity: 0, y: 26, rotate: -2 }, dentro: { opacity: 1, y: 0, rotate: 0 } }}>
    <button type="button" className={`cartao ${destaque ? 'destaque' : ''}`} onClick={onClick} onPointerMove={inclinar}
      onPointerLeave={(event) => { event.currentTarget.style.setProperty('--rx', '0deg'); event.currentTarget.style.setProperty('--ry', '0deg'); }}>
      <span className="cartao-rotulo">{rotulo}</span>
      <strong className="cartao-valor">{format ? format(numero) : valor}</strong>
      <span className="cartao-sub">{sub}</span>
      <span className="cartao-dica">{dica}</span>
    </button>
  </motion.div>;
}

function Barras({ itens, maximum, format, atual }) {
  return <div className="barras">
    {itens.map((item) => <div className={`barra ${item.chave === atual ? 'current' : ''}`} key={item.chave}>
      <span className="barra-nome">{item.nome}{item.extra && <small>{item.extra}</small>}</span>
      <span className="track" aria-hidden="true">{item.valor != null && <i style={{ width: `${100 * Math.max(0, item.valor) / maximum}%` }}/>}</span>
      <span className="chart-value">{format(item.valor)}</span>
    </div>)}
  </div>;
}

function Panorama({ layer, metric, rows, city, serie, period, format, select, maximum, comparar }) {
  const top = rows[0];
  const bottom = rows.at(-1);
  const meio = mediana(rows.map((row) => row.value));
  const faltam = cities.length - rows.length;
  const share = metric.unit === 'share';
  const distancia = !top || !bottom || top === bottom ? '—'
    : share ? `${((top.value - bottom.value) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} p.p.`
      : bottom.value > 0 ? `${(top.value / bottom.value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}×` : '—';
  const sentido = 'Maior valor observado. Em caso de empate, mostramos um dos municípios.';
  const regiao = ordemRegioes.map((nome) => {
    const n = resumo.grupos[nome][`${layer}/${metric.id}/${period}`]?.[1] ?? 0;
    return { chave: nome, nome, valor: referencia(nome, layer, metric, period), extra: layer === 'fiscal' ? `${n}/${contagens[nome]} cidades` : null };
  });
  const periodos = [...periodsFor(layer, metric)].reverse();
  const evolucao = periodos.map((p) => ({
    chave: p, nome: String(p), valor: serie[`${metric.id}/${p}`][city.index],
  }));
  const maxEvolucao = share ? Math.max(1, ...evolucao.map((item) => item.valor ?? 0)) : Math.max(1e-9, ...evolucao.map((item) => item.valor ?? 0));
  const [penultimo, ultimo] = evolucao.slice(-2);
  const variacao = ultimo?.valor != null && penultimo?.valor != null && penultimo.valor !== 0
    ? (share ? `${ultimo.valor >= penultimo.valor ? '+' : ''}${((ultimo.valor - penultimo.valor) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} p.p.`
      : `${ultimo.valor >= penultimo.valor ? '+' : ''}${((ultimo.valor / penultimo.valor - 1) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`) : null;
  return <motion.section className="wrap panorama" aria-labelledby="panorama-titulo" initial="fora" whileInView="dentro" viewport={{ once: true, amount: 0.15 }}
    variants={{ fora: { opacity: 0, y: 24 }, dentro: { opacity: 1, y: 0, transition: { duration: 0.42, staggerChildren: 0.06 } } }}>
    <div className="atlas-kicker"><span>02 / PANORAMA DO INDICADOR</span><span>{metric.title.toUpperCase()} <b>//</b> {period}</span></div>
    <div className="panorama-cabeca">
      <h2 id="panorama-titulo"><span className="sr-only">Panorama</span><PalavraGrafite text="Panorama" variant="angular" className="panorama-palavra"/></h2>
      <p>{numero(rows.length)} dos {numero(cities.length)} municípios têm valor neste recorte. A mediana mostra o município do meio, não a realidade de toda a população. Os extremos podem incluir empates.</p>
    </div>
    <div className="cartoes">
      <Cartao rotulo="Maior valor" numero={top?.value} format={format} sub={top ? `${top.name} · ${top.uf}` : 'sem dados'} dica={sentido} onClick={() => top && select(top.id)} destaque/>
      <Cartao rotulo="Menor valor" numero={bottom?.value} format={format} sub={bottom ? `${bottom.name} · ${bottom.uf}` : 'sem dados'}
        dica="O valor mais baixo entre as cidades com dados." onClick={() => bottom && select(bottom.id)}/>
      <Cartao rotulo="Mediana" numero={meio} format={format} sub={`o meio de ${numero(rows.length)} cidades`} dica="É a posição central dos municípios com dados. Cada município tem o mesmo peso."/>
      <Cartao rotulo="Distância" valor={distancia} sub={share ? 'entre o maior e o menor' : 'o maior dividido pelo menor'}
        dica={share ? 'Diferença em pontos percentuais: de 40% para 90% são 50 p.p.' : 'Quantas vezes o maior valor cabe no menor. Mostra o tamanho da desigualdade no recorte.'}/>
    </div>
    <div className="panorama-grade">
      <motion.div className="bloco" variants={{ fora: { opacity: 0, y: 24 }, dentro: { opacity: 1, y: 0 } }}>
        <h3>10 MAIORES VALORES E SUA CIDADE</h3>
        <p className="bloco-ajuda">Ordem do maior para o menor. Clique para ver a cidade no mapa.</p>
        <Chart rows={rows} selected={city.id} select={select} maximum={maximum} format={format} limit={10}/>
        <button className="text-button details" onClick={comparar}>Comparar todos os municípios <ArrowUpRight size={14}/></button>
        {faltam > 0 && <p className="sem-dado">Sem dados: {numero(faltam)}. Ausências ficam fora dos cálculos.</p>}
      </motion.div>
      <motion.div className="bloco" variants={{ fora: { opacity: 0, y: 24 }, dentro: { opacity: 1, y: 0 } }}>
        <h3>POR REGIÃO</h3>
        <p className="bloco-ajuda">{layer === 'fiscal' ? 'Mediana municipal, não gasto regional. Exibida apenas com cobertura de pelo menos 95%.' : `Agregados regionais da própria fonte: ${metric.source}, ${period}.`}</p>
        <Barras itens={regiao} maximum={Math.max(1e-9, ...regiao.map((r) => r.valor ?? 0))} format={format} atual={regioes[city.uf]}/>
        {evolucao.length > 1 ? <>
          <h3 className="bloco-segundo">{city.name.toUpperCase()} AO LONGO DOS ANOS</h3>
          <p className="bloco-ajuda">{variacao && `De ${penultimo.nome} para ${ultimo.nome}: ${variacao} · `}Valores nominais, sem ajuste de inflação.</p>
          <Barras itens={evolucao} maximum={maxEvolucao} format={format} atual={period}/>
        </> : <>
          <h3 className="bloco-segundo">QUEM ENTRA NA CONTA?</h3>
          <p className="bloco-ajuda">{universo(layer, metric)} {metric.note}</p>
        </>}
      </motion.div>
    </div>
  </motion.section>;
}

function MapPaint({ layer }) {
  const [visible, setVisible] = useState(true);
  return visible ? <PinturaTransicao cor={sprayColors[layer]} titulo={layers[layer].name} onDone={() => setVisible(false)}/> : null;
}

function MapView({ chosen, select, values, maximum, format, layer, paint, metric, period, rows, verUf, territorio }) {
  const reduced = useReducedMotion();
  const clip = `mapa-${useId().replace(/\W/g, '')}`;
  const [hover, setHover] = useState(null);
  const [hoverUf, setHoverUf] = useState(null);
  const [scope, setScope] = useState('brasil');
  const [regiaoEscolhida, setRegiaoEscolhida] = useState(null);
  const [custom, setCustom] = useState(null);
  const [dica, setDica] = useState(false);
  const svg = useRef(null);
  const drag = useRef(null);
  const arrastou = useRef(false);
  const ativo = useRef(false);
  const estado = useRef(null);
  const cameraX = useMotionValue(0);
  const cameraY = useMotionValue(0);
  const cameraScale = useMotionValue(1);
  const cameraTransform = useMotionTemplate`translate(${cameraX}px, ${cameraY}px) scale(${cameraScale})`;
  const markerTransform = useTransform(cameraScale, (scale) => `scale(${1 / scale})`);
  const target = porId.get(chosen);
  const focused = porId.get(hover);
  const state = paths.find((item) => item.sigla === target.uf);
  const region = regiaoEscolhida ?? regioes[target.uf];
  const area = scope === 'estado' || scope === 'cidade' ? target.uf : region;
  const base = scope === 'brasil' ? { x: width / 2, y: height / 2, zoom: 1 }
    : scope === 'cidade' && target.x != null ? { x: target.x, y: target.y, zoom: 3 }
      : cameraPara(boundsByScope.get(area));
  const camera = custom?.chosen === chosen ? custom : base;
  const { zoom } = camera;
  const foco = camera.uf ?? null;
  const { left, top, w, h } = viewportMapa(camera.x, camera.y, zoom);
  const instant = reduced || camera.immediate;
  const duracao = camera.rapido ? 0.24 : 0.75;
  useEffect(() => {
    const destinations = [[cameraX, -left * zoom], [cameraY, -top * zoom], [cameraScale, zoom]];
    const animations = destinations.flatMap(([value, next]) => {
      if (instant || value.get() === next) {
        value.set(next);
        return [];
      }
      return animate(value, next, { duration: duracao, ease: [0.22, 1, 0.36, 1] });
    });
    return () => animations.forEach((animation) => animation.stop());
  }, [cameraScale, cameraX, cameraY, duracao, instant, left, top, zoom]);
  const { posicao, meioGeral, minimo, topo, porUf } = useMemo(() => {
    const porUf = new Map(paths.map(({ sigla }) => [sigla, referencia(sigla, layer, metric, period)]));
    const estados = [...porUf.values()].filter((valor) => valor != null);
    const posicao = new Map();
    let rank;
    rows.forEach((item, i) => {
      if (!i || rows[i - 1].value !== item.value) rank = i + 1;
      posicao.set(item.id, rank);
    });
    return { porUf, posicao, meioGeral: mediana(rows.map((row) => row.value)),
      minimo: estados.length ? Math.min(...estados) : null, topo: estados.length ? Math.max(...estados) : null };
  }, [layer, metric, period, rows]);
  const tipo = layer === 'fiscal' ? 'Mediana municipal' : 'Agregado oficial';
  const ufFocada = paths.find((item) => item.sigla === hoverUf);
  const dadosUf = ufFocada && porUf.get(ufFocada.sigla);
  const label = foco ? paths.find((item) => item.sigla === foco).nome
    : scope === 'brasil' && territorio === 'uf' ? state.nome
    : { brasil: 'Brasil', regiao: region, estado: state.nome, cidade: target.name }[scope];
  const local = foco ?? (scope === 'estado' || (scope === 'brasil' && territorio === 'uf') ? target.uf : scope === 'regiao' ? region : 'BR');
  const localValor = referencia(local, layer, metric, period);
  estado.current = { left, top, zoom, chosen, foco };
  function pan(x, y, escala = zoom) {
    setCustom({ x, y, zoom: escala, chosen, uf: foco, immediate: true });
  }
  function changeScope(next) {
    setCustom(null);
    setHover(null);
    setHoverUf(null);
    if (next !== 'regiao') setRegiaoEscolhida(null);
    setScope(next);
  }
  function changeZoom(next) {
    if (next === 1) changeScope('brasil');
    else setCustom({ x: zoom === 1 ? target.x : left + w / 2, y: zoom === 1 ? target.y : top + h / 2, zoom: next, chosen, uf: foco });
  }
  function enterCity(id) {
    select(id);
    changeScope('cidade');
    const ponto = porId.get(id);
    setCustom({ x: ponto.x, y: ponto.y, zoom: Math.max(3, zoom), chosen: id });
  }
  function enterUf(sigla) {
    if (arrastou.current) return;
    const id = layer === 'fiscal' ? chosen : (target.uf === sigla ? chosen : points.find((ponto) => ponto.uf === sigla).id);
    if (layer !== 'fiscal') verUf(id);
    setCustom({ ...cameraPara(boundsByScope.get(sigla)), chosen: id, uf: sigla });
  }
  const zoomNoPonto = useCallback((clientX, clientY, fator) => {
    const elemento = svg.current;
    const matriz = elemento?.getScreenCTM();
    if (!matriz) return;
    const atual = estado.current;
    const ponto = new DOMPoint(clientX, clientY).matrixTransform(matriz.inverse());
    const escalaVisivel = cameraScale.get();
    const mapaX = (ponto.x - cameraX.get()) / escalaVisivel;
    const mapaY = (ponto.y - cameraY.get()) / escalaVisivel;
    const proximo = Math.min(6, Math.max(1, atual.zoom * fator));
    if (proximo === atual.zoom) return;
    setCustom({ x: mapaX - ponto.x / proximo + width / (2 * proximo), y: mapaY - ponto.y / proximo + height / (2 * proximo),
      zoom: proximo, chosen: atual.chosen, uf: proximo === 1 ? null : atual.foco, rapido: true });
  }, [cameraScale, cameraX, cameraY]);
  useEffect(() => {
    const elemento = svg.current;
    let timer;
    function roda(event) {
      if (!(event.ctrlKey || event.metaKey || ativo.current)) {
        setDica(true);
        clearTimeout(timer);
        timer = setTimeout(() => setDica(false), 1600);
        return;
      }
      event.preventDefault();
      zoomNoPonto(event.clientX, event.clientY, Math.exp(-Math.max(-60, Math.min(60, event.deltaY)) * 0.006));
    }
    elemento.addEventListener('wheel', roda, { passive: false });
    return () => { elemento.removeEventListener('wheel', roda); clearTimeout(timer); };
  }, [zoomNoPonto]);
  const dicaTexto = zoom > 1 ? 'ARRASTE, RODA OU SETAS' : 'CLIQUE NUM ESTADO PARA ENTRAR';
  return <div className="map-view">
    <div className="map-top"><label className="picker map-scope"><span className="sr-only">Recorte do mapa</span>
      <select value={foco ? 'uf-livre' : scope} onChange={(event) => changeScope(event.target.value)}>
        <option value="brasil">Brasil</option><option value="regiao">Região · {region}</option>
        <option value="estado">UF · {state.nome}</option><option value="cidade">Cidade · {target.name}</option>
        {foco && <option value="uf-livre" disabled>Explorando · {label}</option>}
      </select><ChevronDown size={13}/>
    </label><motion.span key={Math.round(zoom * 10)} className="map-zoom" initial={{ scale: 1.4, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }}>
      {zoom > 1 ? `${Number(zoom.toFixed(1)).toLocaleString('pt-BR')}×` : 'IBGE'}</motion.span></div>
    <nav className="map-regioes" aria-label="Voar para uma região">
      {ordemRegioes.map((nome) => {
        const ativa = !foco && scope === 'regiao' && region === nome;
        return <motion.button key={nome} whileHover={{ y: -2, rotate: -2 }} whileTap={{ scale: 0.9 }}
          className={ativa ? 'on' : undefined} aria-pressed={ativa}
          title={`${tipo}: ${format(referencia(nome, layer, metric, period))}`}
          onClick={() => { changeScope('regiao'); setRegiaoEscolhida(nome); }}>{nome}</motion.button>;
      })}
    </nav>
    <svg ref={svg} className={`brazil-map ${zoom > 1 ? 'zoomed' : ''}`} role="group" tabIndex={0}
      viewBox={`0 0 ${width} ${height}`}
      aria-label="Mapa do Brasil: clique num estado para aproximar, use a roda do mouse ou os botões para zoom"
      onPointerLeave={() => { ativo.current = false; setHoverUf(null); }}
      onDoubleClick={(event) => {
        if (event.target.closest('.marker')) return;
        zoomNoPonto(event.clientX, event.clientY, event.shiftKey ? 0.5 : 2);
      }}
      onPointerDown={(event) => {
        ativo.current = true;
        arrastou.current = false;
        if (zoom === 1 || event.button !== 0 || event.target.closest('.marker, .site:has(.pintando-site)')) return;
        const pixels = event.currentTarget.getScreenCTM()?.a;
        if (!pixels) return;
        const scale = cameraScale.get();
        drag.current = { clientX: event.clientX, clientY: event.clientY, x: (width / 2 - cameraX.get()) / scale,
          y: (height / 2 - cameraY.get()) / scale, pixels: pixels * scale, zoom: scale, pointer: event.pointerId, preso: false };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (start?.pointer !== event.pointerId) return;
        if (!start.preso) {
          if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 5) return;
          start.preso = true;
          arrastou.current = true;
          cameraX.stop();
          cameraY.stop();
          cameraScale.stop();
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        const next = viewportMapa(start.x - (event.clientX - start.clientX) / start.pixels,
          start.y - (event.clientY - start.clientY) / start.pixels, start.zoom);
        cameraX.set(-next.left * start.zoom);
        cameraY.set(-next.top * start.zoom);
      }}
      onPointerUp={() => { if (!drag.current?.preso) drag.current = null; }}
      onLostPointerCapture={() => {
        const start = drag.current;
        if (!start) return;
        drag.current = null;
        pan((width / 2 - cameraX.get()) / start.zoom, (height / 2 - cameraY.get()) / start.zoom, start.zoom);
      }}
      onKeyDown={(event) => {
        if (event.key === '+' || event.key === '=') { changeZoom(Math.min(6, zoom * 1.5)); return; }
        if (event.key === '-') { changeZoom(zoom / 1.5 < 1.1 ? 1 : zoom / 1.5); return; }
        const movement = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[event.key];
        if (zoom === 1 || !movement) return;
        event.preventDefault();
        pan(left + w / 2 + movement[0] / zoom * 1.5, top + h / 2 + movement[1] / zoom * 1.5);
        if (event.target !== event.currentTarget) event.currentTarget.focus();
      }}>
      <defs>
        <clipPath id={clip}><rect width={width} height={height}/></clipPath>
        <pattern id={`${clip}-hachura`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#262822"/><line y2="6" stroke="#3b3e33" strokeWidth="2"/>
        </pattern>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <motion.g className="map-camera" style={{ transform: cameraTransform, transformBox: 'view-box', originX: 0, originY: 0 }}>
          <g className={`state-shapes${foco || scope !== 'brasil' ? ' com-foco' : ''}`}>
            {paths.map(({ id, d, sigla, nome, regiao }) => {
              const dado = porUf.get(sigla);
              const t = dado == null ? null : Math.max(0, (dado - minimo) / (topo - minimo || 1));
              const dentro = foco ? sigla === foco : (scope === 'regiao' && regiao === region) || ((scope === 'estado' || scope === 'cidade' || territorio === 'uf') && sigla === target.uf);
              return <path key={id} d={d} role="button" tabIndex={0} aria-label={`${nome}: ${tipo} ${format(dado)}`}
                onKeyDown={(event) => { if (['Enter', ' '].includes(event.key)) { event.preventDefault(); enterUf(sigla); } }}
                className={[dentro && 'in-scope', dado == null && 'sem-amostra', hoverUf === sigla && 'hover'].filter(Boolean).join(' ') || undefined}
                style={dado == null ? { fill: `url(#${clip}-hachura)` } : { '--t': `${Math.round(14 + 86 * t)}%` }}
                onPointerEnter={() => setHoverUf(sigla)} onPointerLeave={() => setHoverUf((atual) => atual === sigla ? null : atual)}
                onClick={() => enterUf(sigla)}/>;
            })}
          </g>
          {zoom >= 1.5 && <motion.g className="uf-labels" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {paths.map(({ id, sigla, centro }) => <g key={id} transform={`translate(${centro[0]},${centro[1]})`}>
              <motion.g style={{ transform: markerTransform, transformBox: 'view-box', originX: 0, originY: 0 }}><text>{sigla}</text></motion.g>
            </g>)}
          </motion.g>}
          {[...points.filter((city) => city.id !== chosen), target].filter((city) => city.x != null).map((city) => {
            const value = values.get(city.id);
            const active = territorio === 'cidade' && city.id === chosen;
            const markerX = city.x + city.dx / zoom;
            const markerY = city.y + city.dy / zoom;
            const inView = markerX >= left && markerX <= left + w && markerY >= top && markerY <= top + h;
            const radius = value == null ? 4 : 4 + 6 * Math.sqrt(Math.max(0, value) / maximum);
            const rank = posicao.get(city.id);
            const fora = foco ? city.uf !== foco : scope === 'regiao' && regioes[city.uf] !== region;
            return <g className={`marker ${active ? 'active' : ''} ${value == null ? 'unavailable' : ''} ${fora ? 'fora' : ''}`} key={city.id}
              role="button" tabIndex={inView ? 0 : -1} aria-hidden={!inView || undefined} aria-pressed={active} aria-label={`${city.name}: ${format(value)}`}
              onPointerEnter={() => setHover(city.id)} onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(city.id)} onBlur={() => setHover(null)}
              onClick={() => enterCity(city.id)} onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); enterCity(city.id); }
              }} transform={`translate(${city.x},${city.y})`}>
              <motion.g style={{ transform: markerTransform, transformBox: 'view-box', originX: 0, originY: 0 }} className="map-marker-scale">
                <g transform={`translate(${city.dx},${city.dy})`}>
                  {(city.dx !== 0 || city.dy !== 0) && <line className="leader" x2={-city.dx} y2={-city.dy}/>}
                  <circle className="hit" r={Math.max(radius + 3, 11)} />
                  {active && <circle className="marker-pulse" r={radius + 4} />}
                  {active && <circle className="marker-ring" r={radius + 7} />}
                  <circle className="marker-dot" r={radius} />
                  {active && <circle className="marker-center" r={2.2} />}
                  {(zoom >= 1.8 || active) && inView && <text className="marker-label" x={radius + 5} y={zoom >= 2.6 ? -2 : 3}>
                    {rank ? `#${rank} ` : ''}{city.name}</text>}
                  {zoom >= 2.6 && inView && <text className="marker-value" x={radius + 5} y={10}>{format(value)}</text>}
                </g>
              </motion.g>
            </g>;
          })}
        </motion.g>
      </g>
    </svg>
    <div className="map-controls" aria-label="Controles do mapa">
      <motion.button whileTap={{ scale: 0.8 }} onClick={() => changeZoom(Math.min(6, zoom * 1.5))} disabled={zoom >= 6} aria-label="Aproximar"><Plus size={19}/></motion.button>
      <motion.button whileTap={{ scale: 0.8 }} onClick={() => changeZoom(zoom / 1.5 < 1.1 ? 1 : zoom / 1.5)} disabled={zoom <= 1} aria-label="Afastar"><Minus size={19}/></motion.button>
      <motion.button whileTap={{ rotate: 90 }} onClick={() => changeZoom(1)} aria-label="Voltar à vista do Brasil"><Crosshair size={17}/></motion.button>
    </div>
    <div className="map-bottom">
      <div className="legend">
        {minimo != null && <span className="legend-grad"><em>{format(minimo)}</em><i/><em>{format(topo)}</em></span>}
        <span className="legend-sem"><i/> Sem referência</span>
        <span><i/> Sem dado local</span>
      </div>
      <span className="map-credit">{dicaTexto}</span>
    </div>
    <AnimatePresence>{dica && <motion.div className="map-dica" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
      Clique no mapa ou segure <kbd>Ctrl</kbd> para dar zoom com a roda</motion.div>}</AnimatePresence>
    {paint && !reduced && <MapPaint key={paint} layer={layer}/>}
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={focused ? `c${focused.id}` : ufFocada ? `u${ufFocada.sigla}` : `r${label}`} className="map-tooltip" aria-live="polite"
        initial={{ opacity: 0, y: 6, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
        {focused ? <MapaCartaoCidade cidade={focused} valor={values.get(focused.id)} rank={posicao.get(focused.id)} total={rows.length}
          meio={meioGeral} maximum={maximum} format={format}/>
          : ufFocada ? <div className="cartao-mapa">
            <b><MapPin size={13}/>{ufFocada.nome} · {ufFocada.regiao}</b>
            <span>{tipo}: <strong>{format(dadosUf)}</strong> · {period}</span>
            <small>{layer === 'fiscal' ? 'Mediana com ≥95% de cobertura. Não é orçamento estadual.' : 'Clique para explorar o dado da UF.'}</small>
          </div>
            : <div className="cartao-mapa linha"><MapPin size={14}/>{label} · {scope === 'cidade' && !foco ? format(values.get(chosen)) : `${tipo}: ${format(localValor)}`}</div>}
      </motion.div>
    </AnimatePresence>
  </div>;
}

function MapaCartaoCidade({ cidade, valor, rank, total, meio, maximum, format }) {
  const diferenca = valor != null && meio ? valor / meio - 1 : null;
  return <div className="cartao-mapa">
    <b><MapPin size={13}/>{cidade.name} · {cidade.uf} · {regioes[cidade.uf]}</b>
    {valor == null ? <small>Sem dado para este indicador. Isso não é zero: a fonte não publicou.</small> : <>
      <span><strong>{format(valor)}</strong> · {rank}º de {total}</span>
      <i className="cartao-barra"><motion.i initial={{ width: 0 }} animate={{ width: `${Math.max(3, 100 * Math.max(0, valor) / maximum)}%` }}/>
        {meio != null && <u style={{ left: `${Math.min(100, 100 * meio / maximum)}%` }} title="Mediana"/>}</i>
      {diferenca != null && <small>{Math.abs(diferenca) < 0.005 ? 'Na mediana das cidades' : `${Math.abs(diferenca * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}% ${diferenca > 0 ? 'acima' : 'abaixo'} da mediana (${format(meio)})`}</small>}
    </>}
  </div>;
}

function Chart({ rows, selected, select, maximum, format, limit }) {
  const top = rows.slice(0, limit);
  const current = rows.find((row) => row.id === selected);
  if (current && !top.includes(current)) top.push(current);
  return <div className="chart" aria-label="Comparação de municípios">
    {top.length === 0 && <p>Não há dados comparáveis neste recorte.</p>}
    {top.map((row) => <button className={`chart-row ${row.id === selected ? 'current' : ''}`} key={row.id}
      onClick={() => select(row.id)} aria-pressed={row.id === selected}>
      <span className="chart-name">{row.name} · {row.uf}</span>
      <span className="track" aria-hidden="true">{row.value != null && <i style={{ width: `${100 * Math.max(0, row.value) / maximum}%` }}/>}</span>
      <span className="chart-value">{format(row.value)}</span>
    </button>)}
  </div>;
}

function Ranking({ rows, selected, maximum, format, select }) {
  const [sort, setSort] = useState('desc');
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('');
  const [limit, setLimit] = useState(40);
  const visible = useMemo(() => rankCities(region ? rows.filter((item) => regioes[item.uf] === region) : rows, sort, search), [region, rows, sort, search]);
  return <>
    <div className="ranking-controls" onChange={() => setLimit(40)}>
      <label>Filtrar por cidade ou UF<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ex.: Belém ou PA"/></label>
      <label>Região<select value={region} onChange={(event) => setRegion(event.target.value)}>
        <option value="">Todas as regiões</option>{ordemRegioes.map((item) => <option key={item}>{item}</option>)}
      </select></label>
      <label>Ordenar<select value={sort} onChange={(event) => setSort(event.target.value)}>
        <option value="desc">Maior valor</option><option value="asc">Menor valor</option><option value="name">Cidade de A a Z</option>
      </select></label>
    </div>
    {visible.length ? <Chart rows={visible.slice(0, limit)} selected={selected} select={select} maximum={maximum} format={format} limit={limit}/>
      : <p>Nenhuma cidade encontrada para esse filtro.</p>}
    {limit < visible.length && <button className="text-button" onClick={() => setLimit(limit + 40)}>Mostrar mais municípios</button>}
    <p aria-live="polite">{visible.length} {visible.length === 1 ? 'município' : 'municípios'} · {visible.filter((item) => item.value == null).length} sem dados</p>
  </>;
}

function CityBreakdown({ city, layer, jump }) {
  const periods = [...new Set(layers[layer].metrics.flatMap((item) => periodsFor(layer, item)))];
  return <div className="breakdown" tabIndex={0} role="region" aria-label="Tabela de indicadores por período">
    <table>
      <caption>Todos os indicadores de {city.name}. Selecione um valor para mostrá-lo no mapa.</caption>
      <thead><tr><th scope="col">Indicador</th>{periods.map((period) => <th key={period} scope="col">{period}</th>)}</tr></thead>
      <tbody>{layers[layer].metrics.map((item, index) => <tr key={item.id}>
        <th scope="row">{item.label}</th>
        {periods.map((period) => {
          if (!periodsFor(layer, item).includes(period)) return <td key={period}>—</td>;
          const value = getValue(city, layer, item, period);
          if (value == null) return <td key={period}>Sem dados</td>;
          return <td key={period}><button onClick={() => jump(index, period)}
            aria-label={`${item.title}, ${period}: ${formatValue(value, item.unit)}`}>{formatValue(value, item.unit)}</button></td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>;
}

function LeituraRapida({ facts }) {
  return facts.length > 0 && <div className="explain-box">
    <ul className="quick-read" aria-label="Leitura rápida">
      {facts.map((fact, index) => <motion.li key={fact} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + index * 0.07 }}>{fact}</motion.li>)}
    </ul>
  </div>;
}

function ConsultaDiferida({ itens, abrir }) {
  const sentinela = useRef(null);
  const [carregar, setCarregar] = useState(false);
  useEffect(() => {
    if (carregar) return undefined;
    const elemento = sentinela.current;
    if (!elemento || !('IntersectionObserver' in window)) {
      setCarregar(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      setCarregar(true);
      observer.disconnect();
    }, { rootMargin: '800px 0px' });
    observer.observe(elemento);
    return () => observer.disconnect();
  }, [carregar]);
  return <div ref={sentinela} className={carregar ? undefined : 'consulta-reserva'}>
    {carregar && <Suspense fallback={<div className="consulta-reserva" role="status">Preparando a busca de municípios…</div>}>
      <Consulta itens={itens} abrir={abrir}/>
    </Suspense>}
  </div>;
}

function Method() {
  return <div className="method">
    <p>Base de {new Date(resumo.gerado).toLocaleDateString('pt-BR')}. Ranking e CSV incluem {numero(cities.length)} municípios. Apenas valores válidos do mesmo ano entram nas comparações. Dados ausentes ou inconsistentes não viram zero.</p>
    <p>Os pontos destacam as capitais, Santarém, Juazeiro e sua cidade, quando há coordenadas. A cor das UFs usa dados estaduais publicados pelo IBGE ou INEP, não os pontos do mapa. Na camada fiscal usamos a mediana dos municípios com dados, somente com cobertura de pelo menos 95%. Não é o orçamento do estado.</p>
    <p>Boa Esperança do Norte (MT) não aparecia separadamente no Censo 2022. Deslocamento e renda são estimativas da amostra. Pequenas diferenças não provam superioridade nem relação de causa e efeito.</p>
    <p>No Tesouro, receitas brutas (DCA I-C) e despesas liquidadas (I-E) são diferentes. O FPM já faz parte dos repasses correntes. A liquidação reconhece o direito do credor, não confirma pagamento. As funções excluem despesas intraorçamentárias. Valores nominais; a população é a do demonstrativo.</p>
    <p>Uma receita corrente que cai mais de 99,9% ante o ano anterior enquanto a despesa liquidada supera cem vezes essa receita é marcada para revisão e retirada dos percentuais. Também sinalizamos repasses maiores que a receita declarada e transferências de capital negativas. São alertas de consistência dos registros, não provas de erro ou irregularidade.</p>
    {layerKeys.map((key) => <section key={key}>
      <h3>{layers[key].number} / {layers[key].name}</h3>
      {layers[key].metrics.map((item) => <details key={item.id}>
        <summary>{item.label} · {periodsFor(key, item).join(', ')}</summary>
        <p>{item.note} {universo(key, item)}</p>
        <a href={item.link} target="_blank" rel="noreferrer">{item.source} <ArrowUpRight size={14}/></a>
      </details>)}
    </section>)}
    <a href={sources.geometry} target="_blank" rel="noreferrer">Malha estadual do IBGE <ArrowUpRight size={14}/></a>
  </div>;
}

function Inicializacao() {
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState(false);
  const [tentativa, repetir] = useState(0);
  useEffect(() => {
    let ativo = true;
    carregarMapa().then((dados) => {
      prepararMapa(dados);
      if (ativo) setPronto(true);
    }).catch((falha) => {
      console.error('Não foi possível preparar os dados do mapa.', falha);
      if (ativo) setErro(true);
    });
    return () => { ativo = false; };
  }, [tentativa]);
  if (erro) return <main className="boot-erro" role="alert">
    <h1>O mapa não carregou</h1>
    <p>Confira sua conexão e tente de novo. Os dados não foram alterados.</p>
    <button type="button" className="compartilhar-cta" onClick={() => { setErro(false); repetir((atual) => atual + 1); }}>
      Tentar carregar novamente
    </button>
  </main>;
  return pronto ? <App/> : <div className="boot-placa" role="status">CARREGANDO O MAPA PÚBLICO…</div>;
}

function App() {
  const reduced = useReducedMotion();
  const [entrada] = useState(() => lerRecorte(location.search, cities));
  const [loading, setLoading] = useState(() => !entrada && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const opening = loading && !reduced;
  const [layer, setLayer] = useState(entrada?.camada ?? 'basico');
  const [paint, setPaint] = useState(null);
  const [metricIndex, setMetricIndex] = useState(entrada?.indice ?? 0);
  const [year, setYear] = useState(entrada?.camada === 'fiscal' ? entrada.periodo : fiscalYears[0]);
  const [territorio, setTerritorio] = useState(entrada?.territorio ?? 'cidade');
  const [series, setSeries] = useState({});
  const [erro, setErro] = useState(null);
  const [tentativa, repetir] = useState(0);
  const [selected, setSelected] = useState(entrada?.municipio ?? startCity);
  const [compartilhando, setCompartilhando] = useState(false);
  const [pedirNome, setPedirNome] = useState(() => !entrada && lerNome() === null);
  const [modal, setModal] = useState(null);
  const [ficha, setFicha] = useState(null);
  const [fichaErro, setFichaErro] = useState(false);
  const [fichaTentativa, tentarFicha] = useState(0);
  const [graficoVisivel, setGraficoVisivel] = useState(false);
  const dialog = useRef(null);
  const parede = useRef(null);
  const config = layers[layer];
  const metric = config.metrics[metricIndex];
  const fiscal = layer === 'fiscal';
  const periods = periodsFor(layer, metric);
  const period = metric.year ?? year;
  const city = porId.get(selected);
  const uf = paths.find((item) => item.sigla === city.uf);
  const local = territorio === 'cidade' ? `${city.name} · ${city.uf}` : territorio === 'uf' ? `${uf.nome} · UF` : 'Brasil';
  const aggregateKey = territorio === 'uf' ? city.uf : 'BR';
  const serieKey = `${layer}/${metric.id}`;
  const serie = series[serieKey];
  useEffect(() => {
    if (serie) return;
    let ativo = true;
    carregar[layer][metric.id]().then(({ default: dados }) => {
      if (ativo) setSeries((anteriores) => ({ ...anteriores, [serieKey]: dados }));
    }, () => {
      if (ativo) { setErro(layer); setCompartilhando(false); }
    });
    return () => { ativo = false; };
  }, [layer, metric.id, serie, serieKey, tentativa]);
  const { values, rows, allRows } = useMemo(() => {
    const coluna = serie?.[`${metric.id}/${period}`];
    const allRows = coluna ? cities.map((item) => ({ ...item, value: coluna[item.index] })) : [];
    const rows = allRows.filter((item) => item.value != null).sort((a, b) => b.value - a.value);
    return { allRows, rows, values: new Map(allRows.map((item) => [item.id, item.value])) };
  }, [serie, metric, period]);
  const maximum = metric.unit === 'share' ? Math.max(1, rows[0]?.value ?? 0) : rows[0]?.value || 1;
  const value = territorio === 'cidade' ? values.get(selected) : referencia(territorio === 'uf' ? city.uf : 'BR', layer, metric, period);
  const fiscalAggregate = fiscal && territorio !== 'cidade' ? resumo.grupos[aggregateKey]?.[`${layer}/${metric.id}/${period}`] : null;
  const format = (number) => formatValue(number, metric.unit);
  const avisoFiscal = fiscal && territorio === 'cidade' ? resumo.avisosFiscal?.[selected]?.[period] : null;
  const alertaFiscal = avisoFiscal?.detalhe;
  const agregado = resumo.territorios[territorio === 'uf' ? city.uf : 'BR'];
  const bases = territorio === 'cidade' ? {
    agua: serie?.agua?.[city.index], rede: serie?.rede?.[city.index], tempo: serie?.tempo?.[city.index],
    pessoas1h: serie?.[`pessoas1h/${period}`]?.[city.index],
  } : { ...agregado.bases, pessoas1h: agregado.tempo.pessoas1h };
  const frase = fraseDe(metric, value, bases);
  const facts = territorio === 'cidade' ? describe(value, rows, metric) : [];
  const note = `${metric.note} ${universo(layer, metric)}${alertaFiscal ? ` ${alertaFiscal}` : ''}`;
  const recorte = useRef(Boolean(entrada));
  const endBoot = useCallback(() => setLoading(false), []);
  // The site is hidden behind the opening; render it in an interruptible transition so the intro keeps its frame rate.
  const [montado, setMontado] = useState(!opening);
  useEffect(() => { if (!montado) startTransition(() => setMontado(true)); }, [montado]);
  useEffect(() => { document.documentElement.dataset.camada = layer; }, [layer]);
  useEffect(() => {
    if (modal !== 'detail') return;
    let ativo = true;
    setFicha(null);
    setFichaErro(false);
    consultarMunicipio(city.id, city.uf, resumo.gerado).then((dados) => {
      if (ativo) setFicha(dados);
    }, () => {
      if (ativo) setFichaErro(true);
    });
    return () => { ativo = false; };
  }, [modal, city.id, city.uf, fichaTentativa]);
  useEffect(() => {
    const graficos = document.querySelectorAll('.data-side .chart, .panorama .chart, .consulta-ficha');
    if (!graficos.length || !('IntersectionObserver' in window)) {
      setGraficoVisivel(false);
      return undefined;
    }
    const visiveis = new Set();
    const observer = new IntersectionObserver((entradas) => {
      for (const entrada of entradas) {
        if (entrada.isIntersecting) visiveis.add(entrada.target);
        else visiveis.delete(entrada.target);
      }
      setGraficoVisivel(visiveis.size > 0);
    }, { threshold: 0.01 });
    graficos.forEach((grafico) => observer.observe(grafico));
    return () => observer.disconnect();
  }, [layer, serie, modal, ficha]);
  useEffect(() => {
    if (opening) return;
    const opcoes = { once: true, capture: true };
    window.addEventListener('pointerdown', desbloquearAudio, opcoes);
    window.addEventListener('keydown', desbloquearAudio, opcoes);
    return () => { window.removeEventListener('pointerdown', desbloquearAudio, opcoes); window.removeEventListener('keydown', desbloquearAudio, opcoes); };
  }, [opening]);
  useEffect(() => {
    if (recorte.current && serie) {
      recorte.current = false;
      document.getElementById('dado')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  }, [serie]);

  function changeLayer(next) {
    if (next === layer) return;
    setLayer(next);
    setMetricIndex(0);
    if (next === 'fiscal') setTerritorio('cidade');
    setCompartilhando(false);
    setErro(null);
    setPaint(`${next}-${Date.now()}`);
  }

  function escolherCidade(id) {
    setSelected(id);
    setTerritorio('cidade');
  }

  function irParaCidade(id) {
    escolherCidade(id);
    document.getElementById('dado')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'center' });
  }

  function abrirFicha(item, camada, indice, ano, share = false) {
    escolherCidade(item.id);
    if (camada) {
      changeLayer(camada);
      setMetricIndex(indice);
      if (camada === 'fiscal') setYear(ano);
    }
    setCompartilhando(share);
    if (!share) document.getElementById('explorar').scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
  }

  function openModal(next) {
    setModal(next);
    dialog.current.showModal();
  }

  function baixarCsv() {
    const lines = [
      'codigo_ibge;municipio;uf;camada;indicador;ano;valor;unidade;fonte;url;universo;alerta_qualidade',
      ...cities.map((item) => [
        item.id, item.name, item.uf, config.name, metric.title, period,
        String(values.get(item.id) ?? '').replace('.', ','),
        { number: 'pessoas', currency: layer === 'renda' ? 'BRL/pessoa/mês' : 'BRL/habitante', total: 'BRL', share: 'proporção de 0 a 1', ratio: 'razão' }[metric.unit],
        metric.source, metric.link, universo(layer, metric), layer === 'fiscal' ? resumo.avisosFiscal?.[item.id]?.[period]?.detalhe ?? '' : '',
      ].map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(';')),
    ];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `traco-publico-municipios-${metric.id}-${period}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  return <div className={`site ${layer} ${graficoVisivel ? 'grafico-visivel' : ''}`}>
    <div className="parede-site" ref={parede} aria-hidden="true"/>
    <a className="skip" href="#explorar" inert={opening}>Pular para o mapa</a>
    <AnimatePresence>{opening && <Abertura onDone={endBoot}/>}</AnimatePresence>
    {pedirNome && !opening && <PedirNome onDone={() => setPedirNome(false)}/>}
    <Respingos/>
    <BarraTopo carga={`${layer}/${metric.id}/${period}/${territorio}/${selected}`}/>
    <SubirTopo/>
    {montado && !opening && <Suspense fallback={null}><CaixaSom/></Suspense>}
    {montado && <>
    <header className="header" inert={opening}><div className="wrap header-inner">
      <a className="brand" href="#" aria-label="Traço Público, início"><span className="brand-mark">//</span><PalavraGrafite text="Traço Público" variant="marcador" className="brand-tag"/></a>
      <button className="text-button header-method" onClick={() => openModal('method')}><Info size={15}/> COMO LER <ArrowUpRight size={14}/></button>
    </div></header>
    <main inert={opening}>
      <Hero parede={parede}/>
      <VozesDaRua/>
      <section id="explorar" className="wrap atlas" aria-label="Explore as camadas do mapa" tabIndex={-1}>
        <div className="atlas-kicker"><span>01 / EXPLORE AS CAMADAS</span><span>BRASIL <b>//</b> ATLAS DE DADOS</span></div>
        <div className="layer-switch" role="group" aria-label="Camada de dados">
          {layerKeys.map((key) => {
            const Icon = layerIcons[key];
            return <motion.button key={key} className={`layer-button ${key}`} onClick={() => changeLayer(key)} aria-pressed={layer === key}
              whileHover={{ rotate: [0, -1.2, 1, 0], transition: { duration: 0.35 } }} whileTap={{ scale: 0.96 }}>
              <span className="layer-number">{layers[key].number}</span><Icon className="layer-icon" size={20}/>
              <span className="sr-only">{layers[key].name}</span>
              <PalavraGrafite text={layers[key].name} variant="angular"/>
              <ArrowUpRight className="layer-arrow" size={16}/>
            </motion.button>;
          })}
        </div>
        <Busca itens={cities} rotulo="Buscar cidade no mapa" escolher={(item) => irParaCidade(item.id)}/>
        {!serie ? <div className="aguarda-serie" role="status">
          {erro === layer ? <>Não foi possível abrir este tema. <button className="text-button" onClick={() => { setErro(null); repetir(tentativa + 1); }}>Tentar novamente</button></>
            : 'Carregando os dados do tema…'}
        </div> : <div className="workspace">
          <div className="map-side">
            <div className="filters">
              <div className="metric-switch" role="group" aria-label="Indicador">
                {config.metrics.slice(0, 3).map((option, index) => <span className="metric-item" key={option.id}>
                  <button aria-pressed={index === metricIndex} onClick={() => setMetricIndex(index)} aria-describedby={`dica-${option.id}`}>{option.label}</button>
                  <span className="metric-tip" role="tooltip" id={`dica-${option.id}`}>{option.explain.what}</span>
                </span>)}
                <label className="picker extra-picker" data-active={metricIndex >= 3}>
                  <span className="sr-only">Mais indicadores</span>
                  <select value={metricIndex >= 3 ? metricIndex : ''} onChange={(event) => setMetricIndex(Number(event.target.value))}>
                    <option value="" disabled>Mais dados</option>
                    {config.metrics.slice(3).map((option, index) => <option key={option.id} value={index + 3}>{option.label}</option>)}
                  </select><ChevronDown size={13}/>
                </label>
              </div>
              <label className="picker period-picker"><span className="sr-only">Ano de referência dos dados</span>
                <select value={period} disabled={periods.length === 1} onChange={(event) => setYear(Number(event.target.value))}>
                  {periods.map((option) => <option key={option} value={option}>{option}</option>)}
                </select><ChevronDown size={14}/>
              </label>
            </div>
            <div className="mapa-orientacao">
              <p className="mapa-leitura">Cor da UF: {fiscal ? 'mediana municipal (cobertura ≥ 95%), não orçamento estadual' : 'dado estadual oficial'}. Pontos: cidades em destaque e sua busca.</p>
              <button type="button" className="explain-toggle mapa-explicacao" aria-haspopup="dialog" aria-controls="data-explanation-modal" onClick={() => openModal('explain')}>
                <CircleHelp size={15}/> O que significa pra noiz?
              </button>
            </div>
            <MapView chosen={selected} select={escolherCidade} values={values} maximum={maximum} format={format} layer={layer} paint={paint}
              rows={rows} metric={metric} period={period} territorio={territorio} verUf={(id) => { setSelected(id); setTerritorio('uf'); }}/>
          </div>
          <aside className="data-side" id="dado" aria-label="Dados do recorte">
            <div className="panel-kicker"><span className="tiny-dot" /> {config.question}</div>
            <label className="picker city-picker"><MapPin size={17}/><span className="sr-only">Município</span>
              <select value={selected} onChange={(event) => escolherCidade(Number(event.target.value))}>
                {!destaques.includes(selected) && <option value={selected}>{city.name} · {city.uf}</option>}
                {ordemRegioes.map((region) => <optgroup key={region} label={region}>
                  {points.filter((item) => regioes[item.uf] === region).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                    .map((item) => <option key={item.id} value={item.id}>{item.name} · {item.uf}</option>)}
                </optgroup>)}
              </select><ChevronDown size={14}/>
            </label>
            {!fiscal && <div className="territorios" role="group" aria-label="Território do dado">
              {[['cidade', 'Cidade', values.get(selected)], ['uf', city.uf, referencia(city.uf, layer, metric, period)], ['brasil', 'Brasil', referencia('BR', layer, metric, period)]].map(([id, nome, valor]) =>
                <button key={id} aria-pressed={territorio === id} onClick={() => setTerritorio(id)}>{nome}<strong>{format(valor)}</strong></button>)}
            </div>}
            <div className="dado-manifesto" aria-live="polite">
              <motion.div key={`${layer}/${metric.id}/${period}/${territorio}/${city.id}`} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
                <p className="dado-local">{local} · {period}</p>
                <h2>{metric.title}</h2>
                <p className={`big-value ${value == null ? 'no-value' : ''}`}>{format(value)}</p>
                <p className="frase-dado">{frase}</p>
                <p className="data-note">{value == null ? 'Sem observação válida nesta base para o local e ano selecionados. Isso não significa valor zero.' : `${metric.note} ${universo(layer, metric)}`}</p>
                {alertaFiscal && <p className="alerta-dado" role="note">{alertaFiscal}</p>}
              </motion.div>
            </div>
            <a className="panel-source" href={metric.link} target="_blank" rel="noreferrer">{metric.source} <span>//</span> {period} <ArrowUpRight size={12}/></a>
            <button type="button" className="compartilhar-cta" disabled={value == null} onClick={() => setCompartilhando(true)}><Share2 size={17}/> Recortar e compartilhar</button>
            <LeituraRapida key={`${layer}/${metric.id}`} facts={facts}/>
            <p className="cobertura">Cobertura: {numero(rows.length)} de {numero(cities.length)} municípios{rows.length < cities.length * .95 && ' · parcial'}</p>
            <div className="chart-heading"><h3>MAIORES VALORES MUNICIPAIS</h3><button className="text-button" onClick={() => openModal('compare')}><ArrowLeftRight size={14}/> Ranking</button></div>
            <Chart rows={rows} selected={selected} select={escolherCidade} maximum={maximum} format={format} limit={3}/>
            <button className="details text-button" onClick={() => openModal('detail')}>Ver ficha de {city.name} <ArrowUpRight size={16}/></button>
          </aside>
        </div>}
        <div className="atlas-footer"><span className="sr-only">Sem dados não quer dizer zero.</span>
          <PalavraGrafite text="Sem dados ≠ zero" variant="marcador" className="data-tag"/><button className="text-button" disabled={!serie} onClick={baixarCsv}><ArrowDownToLine size={15}/> CSV · {numero(cities.length)} municípios</button></div>
      </section>
      {serie && <Panorama layer={layer} metric={metric} rows={rows} city={city} serie={serie} period={period}
        format={format} select={irParaCidade} maximum={maximum} comparar={() => openModal('compare')}/>}
      <ConsultaDiferida itens={cities} abrir={abrirFicha}/>
    </main>
    <footer className="footer wrap" inert={opening}>
      <Suspense fallback={<div className="apoio-reserva"/>}><Apoio/></Suspense>
      <div className="footer-creditos">
        <div><strong>Traço Público · projeto independente</strong><p>Ajude a manter o projeto vivo: compartilhe um dado e apresente o mapa a mais gente.</p>
          <p className="footer-autoria">Desenvolvido por <b>Gabriel Gomes</b> · Construído com <b>Cérebro Studio</b></p></div>
        <button className="text-button" onClick={() => openModal('method')}>Fontes e metodologia <ArrowUpRight size={14}/></button>
      </div>
    </footer>
    </>}
    {compartilhando && serie && value != null && <Suspense fallback={<div className="sr-only" role="status">Abrindo editor de imagem…</div>}>
      <Compartilhar onClose={() => setCompartilhando(false)} dado={{
        cor: sprayColors[layer], camada: config.name, paths, bounds: boundsByScope, cidade: city, local, territorio,
        ano: String(period), valor: format(value), indicador: metric.title, frase, fonte: metric.source, urlFonte: metric.link, universo: universo(layer, metric),
        alerta: alertaFiscal, alertaCartao: avisoFiscal?.cartao,
      }}
        link={linkRecorte(location.href, { camada: layer, indicador: metric.id, municipio: selected, periodo: period, territorio })}/>
    </Suspense>}
    <dialog id="data-explanation-modal" ref={dialog} className={modal === 'detail' ? 'wide-dialog' : modal === 'explain' ? 'explain-dialog' : undefined} onClose={() => setModal(null)} aria-labelledby="modal-title" onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); dialog.current.close(); }
    }}>
      <div className="dialog-head"><span>TRAÇO PÚBLICO // {config.number}</span><button autoFocus aria-label="Fechar janela" onClick={() => dialog.current.close()}><X size={23}/></button></div>
      {modal === 'method' && <><h2 id="modal-title">Fontes e metodologia</h2><Method/></>}
      {modal === 'explain' && <>
        <h2 id="modal-title">O que significa pra noiz?</h2>
        <p className="explain-modal-metric">{metric.label}</p>
        <p className="dialog-value">{formatValue(value, metric.unit, true)}</p>
        <p className="explain-modal-context">{local} · {period}</p>
        <div className="explain-lead"><strong>Na real</strong><p>{metric.explain.simple}</p></div>
        {value == null && <p className="explain-warning" role="note">Não há valor válido para este local e ano. Sem dado não quer dizer zero.</p>}
        <dl className="explain-static">
          <dt>Como entender esse número</dt><dd>{metric.explain.read}</dd>
          <dt>Por que isso importa na vida da gente</dt><dd>{metric.explain.why}</dd>
          <dt>Quem tá nessa conta</dt><dd>{universo(layer, metric)}</dd>
        </dl>
        {territorio === 'cidade' && <p className="explain-coverage">
          {serie
            ? <>Na comparação do mapa, {numero(rows.length)} de {numero(cities.length)} municípios têm dado válido. Os outros ficam fora; falta de informação não conta como zero.</>
            : 'A cobertura deste indicador ainda está sendo carregada.'}
        </p>}
        {territorio !== 'cidade' && fiscal && <p className="explain-coverage">
          {fiscalAggregate && fiscalAggregate[1] >= 0.95 * contagens[aggregateKey]
            ? <>Esse valor fica no meio dos dados de {numero(fiscalAggregate[1])} municípios, de {numero(contagens[aggregateKey])} no território. Só aparece quando pelo menos 95% das cidades têm informação; não é o orçamento total.</>
            : <>Não mostramos o valor do meio porque só {numero(fiscalAggregate?.[1] ?? 0)} de {numero(contagens[aggregateKey])} municípios têm dado, abaixo do mínimo de 95%. Falta de informação não quer dizer gasto zero.</>}
        </p>}
        {territorio !== 'cidade' && !fiscal && <p className="explain-coverage">
          Esse número vem de uma tabela oficial para {local}; não é uma média das cidades em destaque no mapa.
        </p>}
        <div className="dialog-links">
          <a href={metric.link} target="_blank" rel="noreferrer">Fonte: {metric.source} · {period} <ArrowUpRight size={14}/></a>
          <button className="text-button" onClick={() => setModal('method')}>Ver fontes e metodologia <ArrowUpRight size={14}/></button>
        </div>
      </>}
      {modal === 'compare' && <><h2 id="modal-title">Compare os municípios</h2>
        <p>{metric.title} · {period}. Selecione uma cidade para localizá-la no mapa.</p>
        <Ranking rows={allRows} selected={selected} select={(id) => { irParaCidade(id); dialog.current.close(); }} maximum={maximum} format={format}/>
      </>}
      {modal === 'detail' && <><h2 id="modal-title">{city.name}: {metric.title}</h2>
        <p className="dialog-value">{formatValue(values.get(selected), metric.unit, true)}</p><p>{period} · {note}</p>
        {facts.length > 0 && <ul className="quick-read">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>}
        <dl className="explain-static">
          <dt>Em palavras simples</dt><dd>{metric.explain.simple}</dd>
          <dt>Como ler</dt><dd>{metric.explain.read}</dd>
          <dt>Por que importa</dt><dd>{metric.explain.why}</dd>
        </dl>
        {values.get(selected) == null && <p>Sem observação válida neste recorte. O valor não entra na comparação.</p>}
        {fichaErro ? <p role="alert">Não foi possível carregar a ficha completa. <button className="text-button" onClick={() => tentarFicha(fichaTentativa + 1)}>Tentar novamente</button></p>
          : ficha ? <CityBreakdown city={ficha} layer={layer} jump={(index, period) => {
            setTerritorio('cidade');
            setMetricIndex(index);
            if (fiscal) setYear(period);
            dialog.current.close();
          }}/> : <p role="status">Carregando os demais indicadores de {city.name}…</p>}
        <div className="dialog-links"><a href={metric.link} target="_blank" rel="noreferrer">{metric.source}<ArrowUpRight size={14}/></a><button className="text-button" onClick={() => setModal('method')}>Ver metodologia completa <ArrowUpRight size={14}/></button></div>
      </>}
    </dialog>
  </div>;
}

createRoot(document.getElementById('root')).render(<MotionConfig reducedMotion="user"><LazyMotion features={domAnimation}><Inicializacao/></LazyMotion></MotionConfig>);
