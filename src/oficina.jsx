import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, BrickWall, ChevronLeft, ChevronsDown, ChevronsUp, Eraser, Paintbrush, Pipette, Plus, RotateCcw, Shuffle, Square, Trash2, Undo2, X } from 'lucide-react';
import { criarTinta, estampar } from './spray.mjs';
import {
  amostraVisual, encaixarAltura, gravarPreferencia, lembrarTinta, lerPreferencia, maximoTons, misturas, nomeTinta, sortearTons, sugestoes, tonsValidos,
} from './oficina.mjs';
import { limiteNome, limitarNome, normalizarNome, salvarNome } from './nome.mjs';
import './oficina.css';

const ouvintes = new Set();
let minhas = null;
function lerMinhas() {
  if (!minhas) {
    const salvas = lerPreferencia('tintas', []);
    minhas = Array.isArray(salvas) ? salvas.filter(tonsValidos) : [];
  }
  return minhas;
}
function avisar(lista) {
  minhas = lista;
  gravarPreferencia('tintas', lista);
  ouvintes.forEach((ouvir) => ouvir());
}
function assinarMinhas(ouvir) {
  ouvintes.add(ouvir);
  return () => ouvintes.delete(ouvir);
}
export function guardarTinta(tons) { avisar(lembrarTinta(lerMinhas(), tons)); }
function useMinhasTintas() {
  const lista = useSyncExternalStore(assinarMinhas, lerMinhas, () => []);
  return useMemo(() => lista.map((tons) => criarTinta(tons)), [lista]);
}

export function useMidia(consulta) {
  return useSyncExternalStore((ouvir) => {
    const lista = window.matchMedia(consulta);
    lista.addEventListener('change', ouvir);
    return () => lista.removeEventListener('change', ouvir);
  }, () => window.matchMedia(consulta).matches, () => false);
}

export function SeletorTintas({ tinta, escolher, marcar = true }) {
  const minhasTintas = useMinhasTintas();
  const id = useId();
  const pressionada = (opcao) => marcar && opcao.chave === tinta?.chave;
  return <div className="tintas">
    <p className="oficina-rotulo" id={`${id}-s`}>Sólidas</p>
    <div className="tampas" role="group" aria-labelledby={`${id}-s`}>
      {sugestoes.map(([nome, opcao]) => <button type="button" key={nome} className="tampa" style={{ '--cor': opcao.tons[0] }}
        title={nome} aria-label={`Spray ${nome}`} aria-pressed={pressionada(opcao)} onClick={() => escolher(opcao)}/>)}
    </div>
    <p className="oficina-rotulo" id={`${id}-d`}>Degradês</p>
    <div className="degrades" role="group" aria-labelledby={`${id}-d`}>
      {misturas.map(([nome, opcao]) => <button type="button" key={nome} className="degrade" aria-pressed={pressionada(opcao)} onClick={() => escolher(opcao)}>
        <span className="degrade-amostra" style={{ '--mistura': amostraVisual(opcao, 90) }}/>{nome}
      </button>)}
    </div>
    {minhasTintas.length > 0 && <>
      <p className="oficina-rotulo" id={`${id}-m`}>Minhas tintas
        <button type="button" className="texto-mini" onClick={() => avisar([])}>esquecer</button></p>
      <div className="tampas" role="group" aria-labelledby={`${id}-m`}>
        {minhasTintas.map((opcao, index) => <button type="button" key={opcao.chave} className="tampa" style={{ '--cor': amostraVisual(opcao) }}
          aria-label={`Minha tinta ${index + 1}: ${opcao.tons.join(', ')}`} aria-pressed={pressionada(opcao)} onClick={() => escolher(opcao)}/>)}
      </div>
    </>}
  </div>;
}

function testarTinta(tela, tinta) {
  const escala = Math.min(2, window.devicePixelRatio || 1);
  const largura = tela.clientWidth || 280;
  const altura = tela.clientHeight || 64;
  tela.width = Math.round(largura * escala);
  tela.height = Math.round(altura * escala);
  const contexto = tela.getContext('2d');
  contexto.setTransform(escala, 0, 0, escala, 0, 0);
  for (let x = 14; x <= largura - 14; x += 4) {
    const fracao = (x - 14) / Math.max(1, largura - 28);
    estampar(contexto, x, altura / 2 + Math.sin(fracao * Math.PI * 2.2) * altura * 0.22, 12, tinta.amostrar(fracao));
  }
}

export function Laboratorio({ escolher, rotulo = 'Pintar com esta tinta' }) {
  const [tons, setTons] = useState(() => {
    const salvo = lerPreferencia('rascunho-tinta', null);
    return tonsValidos(salvo) ? salvo : ['#ff4fa0'];
  });
  const tela = useRef(null);
  const tinta = useMemo(() => criarTinta(tons), [tons]);
  useEffect(() => {
    gravarPreferencia('rascunho-tinta', tons);
    const quadro = requestAnimationFrame(() => tela.current && testarTinta(tela.current, tinta));
    return () => cancelAnimationFrame(quadro);
  }, [tinta, tons]);
  const trocar = (index, tom) => setTons((atual) => atual.map((item, i) => i === index ? tom : item));
  return <div className="lab">
    <div className="lab-atalhos">
      <button type="button" className="botao-oficina" aria-pressed={tons.length === 1} onClick={() => setTons([tons[0]])}>Cor única</button>
      <button type="button" className="botao-oficina" aria-pressed={tons.length > 1}
        onClick={() => { if (tons.length === 1) setTons([tons[0], '#36d6f0']); }}>Degradê</button>
    </div>
    <div className="lab-teste" style={{ '--mistura': amostraVisual(tinta, 90) }}>
      <canvas ref={tela} aria-hidden="true"/>
      <span aria-live="polite">{tons.length === 1 ? 'Cor sólida' : `Degradê de ${tons.length} cores`}</span>
    </div>
    <small>Toque na cor para editar. Use + para misturar até {maximoTons} tons.</small>
    <ol className="lab-tons" aria-label="Cores da sua tinta, de cima para baixo">
      {tons.map((tom, index) => <li key={index}>
        <label className="lab-tom" style={{ '--cor': tom }}>
          <input type="color" value={tom} onChange={(event) => trocar(index, event.target.value)}/>
          <Pipette size={18} aria-hidden="true"/>
          <span className="sr-only">Cor {index + 1}</span>
        </label>
        {tons.length > 1 && <button type="button" className="lab-tirar" aria-label={`Tirar a cor ${index + 1}`}
          onClick={() => setTons((atual) => atual.filter((_, i) => i !== index))}><Trash2 size={14}/></button>}
      </li>)}
      {tons.length < maximoTons && <li><button type="button" className="lab-mais" aria-label="Adicionar cor ao degradê"
        onClick={() => setTons((atual) => [...atual, sortearTons()[0]])}><Plus size={18}/></button></li>}
    </ol>
    <button type="button" className="oficina-primario" onClick={() => { guardarTinta(tons); escolher(tinta); }}>
      <Paintbrush size={17}/> {rotulo}
    </button>
    <div className="lab-atalhos">
      <button type="button" className="botao-oficina" onClick={() => setTons(sortearTons())}><Shuffle size={15}/> Sortear combinação</button>
      {tons.length > 1 && <button type="button" className="botao-oficina" onClick={() => setTons((atual) => [...atual].reverse())}><ArrowLeftRight size={15}/> Inverter</button>}
    </div>
    <div className="lab-remix" role="group" aria-label="Partir de um degradê pronto">
      <span>Remixar</span>
      {misturas.map(([nome, opcao]) => <button type="button" key={nome} style={{ '--mistura': amostraVisual(opcao, 90) }}
        onClick={() => setTons(opcao.tons.slice(0, maximoTons))}>{nome}</button>)}
    </div>
  </div>;
}

export function ControleRaio({ raio, setRaio, tinta }) {
  return <label className="controle-raio">
    <span>Raio</span>
    <input type="range" aria-label="Raio do traço" aria-valuetext={`${raio} pixels`} min="5" max="48" value={raio} onChange={(event) => setRaio(event.target.valueAsNumber)}/>
    <span>{raio} px</span>
    <i className="raio-ponto" aria-hidden="true" style={{ '--d': `${8 + raio * 0.75}px`, '--cor': tinta ? amostraVisual(tinta) : 'transparent' }}/>
  </label>;
}

function EditarNome({ nome }) {
  const [rascunho, setRascunho] = useState(nome ?? '');
  useEffect(() => setRascunho(nome ?? ''), [nome]);
  return <form className="oficina-nome" onSubmit={(event) => { event.preventDefault(); salvarNome(rascunho); }}>
    <label>Seu nome ao lado da coroa <small aria-live="polite">{Array.from(rascunho).length}/{limiteNome}</small>
      <input value={rascunho} autoComplete="name" placeholder="Ex.: Gabriel" onChange={(event) => setRascunho(limitarNome(event.target.value))}/>
    </label>
    <button type="submit" className="botao-oficina" disabled={normalizarNome(rascunho) === (nome ?? '')}>Assinar</button>
  </form>;
}

const abas = [['cores', 'Cores'], ['criar', 'Criar cor'], ['muro', 'Nome e muro']];

export function Abas({ aba, setAba, rotulo, itens = abas }) {
  const id = useId();
  const lista = useRef(null);
  return <div className="oficina-abas" role="tablist" aria-label={rotulo} ref={lista} onKeyDown={(event) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!passo) return;
    event.preventDefault();
    const proxima = itens[(itens.findIndex(([chave]) => chave === aba) + passo + itens.length) % itens.length][0];
    setAba(proxima);
    requestAnimationFrame(() => lista.current?.querySelector(`[data-aba="${proxima}"]`)?.focus());
  }}>
    {itens.map(([chave, texto]) => <button type="button" role="tab" key={chave} data-aba={chave} id={`${id}-${chave}`}
      aria-selected={aba === chave} tabIndex={aba === chave ? 0 : -1} onClick={() => setAba(chave)}>{texto}</button>)}
  </div>;
}

export default function Oficina({
  modo, tinta, raio, setRaio, escolher, pintar, parar, fechar, feitas, total, riscos, marcasLetras, nome,
  desfazer, limparLetras, limparFundo, abrirMuro, muroAberto,
}) {
  const pintando = modo === 'pintando';
  const celular = useMidia('(max-width: 760px)');
  const painel = useRef(null);
  const cabeca = useRef(null);
  const barra = useRef(null);
  const [aba, setAba] = useState('cores');
  const [salvo] = useState(() => lerPreferencia('oficina', {}));
  const [altura, setAltura] = useState(() => Number(salvo.altura) || 0);
  const [largura, setLargura] = useState(() => Math.min(720, Math.max(330, Number(salvo.largura) || 410)));

  const mini = useCallback(() => (cabeca.current?.offsetHeight ?? 60) + (barra.current?.offsetHeight ?? 56)
    + (painel.current ? parseFloat(getComputedStyle(painel.current).paddingBottom) : 0) + 22, []);
  const paradas = useCallback(() => {
    const maxima = Math.round(window.innerHeight * 0.9);
    return [mini(), Math.min(maxima, mini() + 315), maxima];
  }, [mini]);
  const limitar = useCallback((valor) => Math.round(Math.min(window.innerHeight * (celular ? 0.9 : 0.86), Math.max(mini(), valor))), [celular, mini]);

  const definirAltura = useCallback((valor, guardar = !celular) => {
    const final = limitar(valor);
    painel.current?.style.setProperty('--altura', `${final}px`);
    setAltura(final);
    if (guardar) gravarPreferencia('oficina', { altura: final, largura });
  }, [celular, largura, limitar]);

  useLayoutEffect(() => {
    if (celular) definirAltura(pintando ? mini() : paradas()[1], false);
    else definirAltura(altura || 504, false);
    // Only the device type and the painting switch decide the automatic height.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celular, pintando]);

  useEffect(() => { painel.current.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const ajustar = () => definirAltura(celular ? (pintando ? mini() : paradas()[1]) : painel.current.offsetHeight, false);
    window.addEventListener('resize', ajustar);
    return () => window.removeEventListener('resize', ajustar);
  }, [celular, definirAltura, mini, paradas, pintando]);

  const minimizada = altura <= mini() + 8;
  const alternar = () => definirAltura(minimizada ? (celular ? paradas()[1] : Math.max(460, window.innerHeight * 0.6)) : mini());

  function abrirAba(chave) {
    setAba(chave);
    if (chave === 'criar') definirAltura(Math.max(altura, mini() + 480), false);
  }

  function aplicar(tom) {
    escolher(tom);
    if (celular) definirAltura(mini(), false);
  }

  function arrastar(event, eixo) {
    if (event.button !== 0) return;
    const alca = event.currentTarget;
    alca.setPointerCapture(event.pointerId);
    const inicio = eixo === 'y' ? event.clientY : event.clientX;
    const medidaInicial = eixo === 'y' ? painel.current.offsetHeight : painel.current.offsetWidth;
    let ultimo = { p: inicio, t: event.timeStamp };
    let velocidade = 0;
    let moveu = false;
    painel.current.classList.add('arrastando');
    const mover = (e) => {
      const p = eixo === 'y' ? e.clientY : e.clientX;
      if (Math.abs(p - inicio) > 4) moveu = true;
      const dt = e.timeStamp - ultimo.t;
      if (dt > 0) velocidade = (p - ultimo.p) / dt;
      ultimo = { p, t: e.timeStamp };
      if (eixo === 'y') painel.current.style.setProperty('--altura', `${limitar(medidaInicial - (p - inicio))}px`);
      else painel.current.style.setProperty('--largura', `${Math.round(Math.min(720, window.innerWidth - 32, Math.max(330, medidaInicial + p - inicio)))}px`);
    };
    const soltar = () => {
      alca.removeEventListener('pointermove', mover);
      alca.removeEventListener('pointerup', soltar);
      alca.removeEventListener('lostpointercapture', soltar);
      painel.current?.classList.remove('arrastando');
      if (!painel.current) return;
      if (eixo === 'x') {
        const nova = painel.current.offsetWidth;
        setLargura(nova);
        gravarPreferencia('oficina', { altura, largura: nova });
      } else if (!moveu) alternar();
      else definirAltura(celular ? encaixarAltura(painel.current.offsetHeight, paradas(), velocidade) : painel.current.offsetHeight);
    };
    alca.addEventListener('pointermove', mover);
    alca.addEventListener('pointerup', soltar);
    alca.addEventListener('lostpointercapture', soltar);
  }

  function teclar(event) {
    const lista = celular ? paradas() : null;
    const acoes = {
      ArrowUp: () => definirAltura(lista ? encaixarAltura(altura, lista, -1) : altura + 48),
      ArrowDown: () => definirAltura(lista ? encaixarAltura(altura, lista, 1) : altura - 48),
      Home: () => definirAltura(mini()),
      End: () => definirAltura(window.innerHeight),
      Enter: alternar,
      ' ': alternar,
    };
    if (!acoes[event.key]) return;
    event.preventDefault();
    acoes[event.key]();
  }

  const status = pintando
    ? `${feitas}/${total} letras · meta 70%`
    : 'Escolha uma tinta';
  const minAltura = mini();
  return createPortal(<>
    <section ref={painel} tabIndex={-1} className={`oficina${pintando ? ' pintando' : ''}${minimizada ? ' minimizada' : ''}`} aria-label="Oficina do muro"
      style={{ '--altura': `${altura}px`, '--largura': `${largura}px` }}>
      <div className="oficina-alca" role="separator" tabIndex={0} aria-orientation="horizontal" aria-label="Redimensionar a oficina: arraste, use as setas ou Enter"
        aria-valuemin={minAltura} aria-valuemax={Math.round(window.innerHeight * 0.9)} aria-valuenow={Math.max(minAltura, altura)}
        aria-valuetext={minimizada ? 'Oficina recolhida' : `Oficina com ${altura} pixels de altura`}
        onPointerDown={(event) => arrastar(event, 'y')} onKeyDown={teclar}><i/></div>
      {!celular && <div className="oficina-borda" role="separator" tabIndex={0} aria-orientation="vertical" aria-label="Largura da oficina"
        aria-valuemin={330} aria-valuemax={720} aria-valuenow={largura} onPointerDown={(event) => arrastar(event, 'x')}
        onKeyDown={(event) => {
          const passo = { ArrowRight: 40, ArrowLeft: -40 }[event.key];
          if (!passo) return;
          event.preventDefault();
          const nova = Math.min(720, window.innerWidth - 32, Math.max(330, largura + passo));
          setLargura(nova);
          gravarPreferencia('oficina', { altura, largura: nova });
        }}/>}
      <header className="oficina-cabeca" ref={cabeca}>
        <button type="button" className="oficina-lata" style={{ '--tinta': tinta ? amostraVisual(tinta) : '#d8d2c1' }}
          aria-label={`Tinta na mão: ${nomeTinta(tinta)}. Ver cores`} onClick={() => { setAba('cores'); if (minimizada) alternar(); }}>
          {!tinta && <Eraser size={18}/>}
        </button>
        <div className="oficina-titulo">
          <strong>Oficina do muro</strong>
          <small aria-live="polite">{status}</small>
        </div>
        <button type="button" className="botao-icone muro-atalho" onClick={abrirMuro} aria-haspopup="dialog" aria-expanded={muroAberto}><BrickWall size={18}/><span>Muro livre</span></button>
        <button type="button" className="botao-icone" onClick={alternar} aria-expanded={!minimizada} aria-label={minimizada ? 'Expandir oficina' : 'Recolher oficina'}>
          {minimizada ? <ChevronsUp size={19}/> : <ChevronsDown size={19}/>}
        </button>
        <button type="button" className="botao-icone" onClick={fechar} aria-label="Fechar a oficina (Esc)"><X size={20}/></button>
        {pintando && <div className="oficina-progresso" aria-hidden="true"><i style={{ transform: `scaleX(${feitas / total})`, background: tinta ? amostraVisual(tinta, 90) : '#141413' }}/></div>}
      </header>
      <div className="oficina-barra" ref={barra}>
        <ControleRaio raio={raio} setRaio={setRaio} tinta={tinta}/>
        <button type="button" className="botao-oficina" aria-pressed={!tinta} onClick={() => tinta ? aplicar(null) : pintar()}><Eraser size={16}/> Borracha</button>
        <button type="button" className="botao-oficina" disabled={!riscos} onClick={desfazer} aria-label="Desfazer no fundo" title="Desfaz o último traço no fundo"><Undo2 size={16}/> Desfazer</button>
        {pintando
          ? <button type="button" className="oficina-primario" onClick={parar}><Square size={15}/> Parar</button>
          : <button type="button" className="oficina-primario" onClick={pintar}><Paintbrush size={16}/> Pintar o site</button>}
      </div>
      <div className="oficina-corpo" inert={minimizada}>
        <Abas aba={aba} setAba={abrirAba} rotulo="Seções da oficina"/>
        <div key={aba} className="oficina-painel" role="tabpanel" aria-label={abas.find(([chave]) => chave === aba)[1]}>
          {aba === 'cores' && <SeletorTintas tinta={tinta} escolher={aplicar} marcar={pintando}/>}
          {aba === 'criar' && <Laboratorio escolher={(nova) => { aplicar(nova); setAba('cores'); }}/>}
          {aba === 'muro' && <div className="oficina-mais">
            <EditarNome nome={nome}/>
            <button type="button" className="muro-convite" onClick={abrirMuro}>
              <BrickWall size={22}/><span><strong>Muro livre</strong> Uma parede só sua para treinar seu nome em pixo, tag, bomb e outros estilos. Fica salva neste aparelho.</span>
            </button>
            <div className="oficina-limpeza">
              {marcasLetras && <button type="button" className="botao-oficina" onClick={limparLetras}><RotateCcw size={14}/> Limpar letras</button>}
              <button type="button" className="botao-oficina" disabled={!riscos} onClick={limparFundo}><Trash2 size={14}/> Limpar fundo</button>
            </div>
          </div>}
        </div>
      </div>
    </section>
    <button type="button" className="muro-aba" onClick={abrirMuro} aria-label="Abrir o muro lateral para desenhar livre" aria-haspopup="dialog">
      <ChevronLeft size={18} aria-hidden="true"/><span aria-hidden="true">Muro livre</span>
    </button>
  </>, document.body);
}
