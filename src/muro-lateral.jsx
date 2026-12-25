import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BrickWall, Check, ChevronDown, CircleHelp, Eraser, Grid3X3, Paintbrush, PenLine, Redo2, SprayCan, Trash2, Undo2, X } from 'lucide-react';
import { glifosAngulares } from './grafite.jsx';
import { limitarNome, normalizarNome, useNome } from './nome.mjs';
import { Abas, ControleRaio, Laboratorio, SeletorTintas, useMidia } from './oficina.jsx';
import { amostraVisual, nomeTinta } from './oficina.mjs';
import { construirMuro, criarMotor, desenharAssinatura, gravarMuro, lerMuro } from './muro-lateral.mjs';
import { iniciarSpray, pararSpray } from './som.mjs';
import './muro-lateral.css';

const estilos = ['Pixo', 'Tag', 'Bomb', 'Bloco'];
const ferramentas = [['Spray', SprayCan], ['Pincel', Paintbrush], ['Borracha', Eraser], ['Assinar', PenLine]];
const abas = [['cores', 'Cores'], ['criar', 'Criar cor']];
const painelInferior = '(max-width: 760px) and (orientation: portrait), (max-width: 560px)';

function Icone({ nome, children, ...props }) {
  return <button type="button" className="botao-icone" title={nome} aria-label={nome} {...props}>{children}</button>;
}

function assinatura(nome, estilo, tinta, tamanho, posicao) {
  const texto = normalizarNome(nome).toLocaleUpperCase('pt-BR');
  const glifos = estilo === 'Bloco' && /^[A-ZÀ-Ÿ ]+$/.test(texto) ? glifosAngulares(texto) : null;
  return { texto, estilo, tinta, tamanho, glifos, ...posicao };
}

function Modelo({ estilo, tinta }) {
  const tela = useRef(null);
  useLayoutEffect(() => {
    const ctx = tela.current.getContext('2d');
    ctx.clearRect(0, 0, 160, 72);
    desenharAssinatura(ctx, assinatura('Arte', estilo, tinta, 100, { x: 0.5, y: 0.5 }), 160, 72);
  }, [estilo, tinta]);
  return <canvas ref={tela} width="160" height="72" aria-hidden="true"/>;
}

export default function MuroLateral({ aberto, fechar, tinta, setTinta }) {
  const celular = useMidia(painelInferior);
  const nomeSite = useNome();
  const [rascunho, setRascunho] = useState(null);
  const nome = rascunho ?? nomeSite ?? '';
  const [estilo, setEstilo] = useState('Pixo');
  const [tamanho, setTamanho] = useState(75);
  const [ferramenta, setFerramenta] = useState('Spray');
  const [raio, setRaio] = useState(14);
  const [grade, setGrade] = useState(false);
  const [cores, setCores] = useState(false);
  const [aba, setAba] = useState('cores');
  const [ajuda, setAjuda] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [status, setStatus] = useState('Abrindo…');
  const [pronto, setPronto] = useState(false);
  const [fase, setFase] = useState('obra');
  const construindo = fase === 'obra';
  const [historico, setHistorico] = useState([0, 0]);
  const dialogo = useRef(null);
  const area = useRef(null);
  const tijolos = useRef(null);
  const obra = useRef(null);
  const tela = useRef(null);
  const previa = useRef(null);
  const motor = useRef(null);
  const animacao = useRef(null);
  const pressao = useRef(null);
  const posicao = useRef({ x: 0.5, y: 0.5 });
  const gravando = useRef(false);
  const pendente = useRef(false);
  const assinando = ferramenta === 'Assinar';

  useLayoutEffect(() => {
    if (aberto && dialogo.current.open && document.activeElement === document.body) {
      dialogo.current.focus({ preventScroll: true });
    }
  });

  useLayoutEffect(() => {
    if (!aberto) return;
    const caixa = dialogo.current;
    const origem = document.activeElement;
    // Native showModal restyles the entire atlas as inert. Keep the focus boundary local to this drawer.
    caixa.show();
    caixa.focus({ preventScroll: true });
    const reterFoco = (event) => {
      if (!caixa.contains(event.target)) caixa.focus({ preventScroll: true });
    };
    document.addEventListener('focusin', reterFoco);
    window.addEventListener('blur', terminarTraco);
    return () => {
      document.removeEventListener('focusin', reterFoco);
      window.removeEventListener('blur', terminarTraco);
      caixa.close();
      origem.focus({ preventScroll: true });
    };
  }, [aberto]);

  useEffect(() => {
    const { clientWidth, clientHeight } = area.current;
    const desenho = criarMotor(tela.current);
    motor.current = desenho;
    let cancelado = false;
    async function iniciar() {
      let imagem;
      let medidas;
      try {
        medidas = await lerMuro();
        if (medidas) imagem = await createImageBitmap(medidas.blob);
        setStatus(imagem ? 'Salvo neste aparelho' : 'Salvamento automático');
      } catch (erro) {
        console.warn('Não foi possível recuperar o muro.', erro);
        setStatus('Não foi possível ler o muro salvo');
      }
      if (cancelado) { imagem?.close(); return; }
      if (imagem) {
        desenho.restaurar(imagem, medidas.largura, medidas.altura);
        imagem.close();
      } else {
        const fator = Math.min(2, 1280 / Math.max(clientWidth, clientHeight));
        desenho.crescer(clientWidth * fator, clientHeight * fator);
      }
      const { largura, altura } = desenho;
      tela.current.parentNode.style.setProperty('--proporcao', largura / altura);
      previa.current.width = largura;
      previa.current.height = altura;
      setPronto(true);
    }
    iniciar();
    return () => { cancelado = true; animacao.current?.parar(); pararSpray(); };
  }, []);

  useLayoutEffect(() => {
    if (!aberto || !pronto) return;
    const reutilizar = animacao.current !== null;
    const animar = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reutilizar && !animar) {
      setFase('pronto');
      return;
    }
    if (animar) {
      // Center the wall without resizing the drawing surface or changing its saved coordinates.
      const caixa = dialogo.current;
      const palco = area.current;
      const parede = tela.current.parentNode;
      const x = (caixa.clientWidth - palco.clientWidth) / 2 - palco.offsetLeft;
      const y = (caixa.clientHeight - palco.clientHeight) / 2 - palco.offsetTop;
      const escala = Math.min(caixa.clientWidth / parede.offsetWidth, caixa.clientHeight / parede.offsetHeight);
      parede.style.setProperty('--enquadramento', `translate(${x}px, ${y}px) scale(${escala})`);
    }
    const { largura, altura } = motor.current;
    animacao.current = construirMuro({
      telaTijolos: tijolos.current, telaObra: obra.current, largura: largura / 2, altura: altura / 2,
      reutilizar, duracao: !animar ? 0 : reutilizar ? 1200 : 1850,
      aoFim: () => setFase(animar ? 'revelar' : 'pronto'),
    });
  }, [aberto, pronto]);

  // Serialize PNG writes and coalesce strokes made while the last snapshot is encoding.
  async function salvar() {
    const desenho = motor.current;
    setHistorico([desenho.historico, desenho.desfeitos]);
    setStatus('Salvando…');
    pendente.current = true;
    if (gravando.current) return;
    gravando.current = true;
    try {
      while (pendente.current) {
        pendente.current = false;
        const blob = await desenho.blob();
        await gravarMuro({ largura: desenho.largura, altura: desenho.altura, blob });
      }
      setStatus('Salvo neste aparelho');
    } catch (erro) {
      console.warn('Não foi possível salvar o muro.', erro);
      setStatus('Sem espaço ou acesso · não salvo');
    } finally {
      gravando.current = false;
    }
  }

  function mostrarAssinatura() {
    const { width, height } = previa.current;
    const ctx = previa.current.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    if (assinando) desenharAssinatura(ctx, assinatura(nome, estilo, tinta, tamanho, posicao.current), width, height);
  }
  useLayoutEffect(() => {
    if (pronto) mostrarAssinatura();
  }, [pronto, assinando, nome, estilo, tamanho, tinta]);

  function ponto(event, inicial) {
    const toque = pressao.current;
    if (toque?.id !== event.pointerId) return;
    const { largura, altura } = motor.current;
    const { left, top, width } = tela.current.getBoundingClientRect();
    const escala = largura / width;
    const x = (event.clientX - left) * escala;
    const y = (event.clientY - top) * escala;
    if (toque.tipo === 'Assinar') {
      posicao.current = { x: x / largura, y: y / altura };
      mostrarAssinatura();
      return;
    }
    const r = toque.raio * escala;
    const dx = inicial ? 0 : x - toque.x;
    const dy = inicial ? 0 : y - toque.y;
    const distancia = Math.hypot(dx, dy);
    const passo = Math.max(1, r * 0.36);
    const pintar = (px, py) => {
      const cor = toque.tipo === 'Borracha' ? null : toque.traco.tinta.amostrar(py / altura);
      if (toque.tipo === 'Pincel') motor.current.pintar(toque.traco, px, py, r, cor);
      else motor.current.estampar(toque.traco, px, py, r, cor);
    };
    if (inicial) pintar(x, y);
    else if (distancia) {
      let i = toque.proximo;
      for (; i <= distancia; i += passo) pintar(toque.x + dx * i / distancia, toque.y + dy * i / distancia);
      toque.proximo = i - distancia;
    }
    toque.proximo ??= passo;
    toque.x = x;
    toque.y = y;
  }

  function iniciarTraco(event) {
    if (construindo || pressao.current || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setCores(false);
    setAjuda(false);
    setConfirmar(false);
    pressao.current = { id: event.pointerId, tipo: ferramenta, raio, traco: motor.current.iniciar(tinta) };
    if (ferramenta === 'Spray') iniciarSpray();
    ponto(event, true);
  }

  function terminarTraco(event) {
    const toque = pressao.current;
    if (!toque || (event?.pointerId != null && toque.id !== event.pointerId)) return;
    pressao.current = null;
    pararSpray();
    if (motor.current.fechar(toque.traco)) salvar();
  }

  function sair() {
    terminarTraco();
    animacao.current?.pular();
    setFase('obra');
    setConfirmar(false);
    setAjuda(false);
    setCores(false);
    fechar();
  }

  function teclado(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (ajuda) setAjuda(false);
      else if (confirmar) setConfirmar(false);
      else if (cores) setCores(false);
      else sair();
    }
    if (event.key !== 'Tab') return;
    const itens = [...dialogo.current.querySelectorAll('button:enabled, input:enabled, [tabindex="0"]')]
      .filter((item) => item.tabIndex >= 0 && !item.closest('[inert]') && item.getClientRects().length);
    const primeiro = itens[0];
    const ultimo = itens.at(-1);
    if (event.target === dialogo.current || event.target === (event.shiftKey ? primeiro : ultimo)) {
      event.preventDefault();
      (event.shiftKey ? ultimo : primeiro)?.focus();
    }
  }

  function selecionar(nova) {
    setFerramenta(nova);
    setCores(false);
    setConfirmar(false);
    setAjuda(false);
  }

  function escolher(nova) {
    setTinta(nova);
    if (ferramenta === 'Borracha') setFerramenta('Spray');
    setCores(false);
    setAba('cores');
  }

  function assinar() {
    motor.current.assinar(assinatura(nome, estilo, tinta, tamanho, posicao.current));
    salvar();
    selecionar('Spray');
  }

  function moverNome(e) {
    if (!assinando) return;
    const sentido = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!sentido) return;
    e.preventDefault();
    const origem = posicao.current;
    origem.x = Math.min(1, Math.max(0, origem.x + sentido[0] * 0.03));
    origem.y = Math.min(1, Math.max(0, origem.y + sentido[1] * 0.03));
    mostrarAssinatura();
  }

  return <>
    {aberto && <div className="muro-fundo" onClick={sair} aria-hidden="true"/>}
    <dialog className="muro-livre" ref={dialogo} data-fase={fase} aria-labelledby="muro-titulo" aria-modal="true"
      onKeyDown={teclado} onPointerMove={(event) => event.stopPropagation()}>
    {construindo && <button type="button" className="muro-pular" disabled={!pronto}
      onClick={() => { animacao.current.pular(); setFase('pronto'); }}>
      <span className="botao-oficina">Pular construção</span>
    </button>}
    <header className="muro-cabeca" inert={construindo}>
      <BrickWall className="muro-selo" size={30}/>
      <div><h2 id="muro-titulo">Muro livre</h2><small role="status">{status}</small></div>
      <Icone nome="Ajuda do muro" aria-expanded={ajuda} onClick={() => setAjuda(!ajuda)}><CircleHelp/></Icone>
      <Icone nome="Fechar muro" onClick={sair}><X/></Icone>
    </header>
    <div className="muro-area" ref={area}>
      <div className={`muro-tela${grade && !construindo ? ' com-grade' : ''}`} inert={construindo}>
        <canvas ref={tijolos} aria-hidden="true"/>
        <canvas ref={obra} aria-hidden="true"/>
        <canvas className="muro-desenho" ref={tela} tabIndex={assinando ? 0 : -1}
          aria-label={assinando ? 'Posição da assinatura. Arraste ou use as setas.' : 'Desenho livre sobre os tijolos'}
          onKeyDown={moverNome} onPointerDown={iniciarTraco} onPointerMove={(e) => ponto(e, false)}
          onPointerUp={terminarTraco} onPointerCancel={terminarTraco} onLostPointerCapture={terminarTraco}/>
        <canvas ref={previa} aria-hidden="true" className="muro-previa"/>
      </div>
      {ajuda && <aside className="muro-ajuda">
        <strong>Treine o traço</strong>
        <p>Arraste o spray para criar névoa. Volte sobre a mesma área para intensificar. O pincel faz linhas cheias.</p>
        <p>Ative a grade para alinhar as letras. Em Assinar, escolha o estilo e arraste o nome ou use as setas no muro.</p>
        <p>A grade e a prévia não são gravadas. O desenho fica neste navegador, sem envio ao servidor.</p>
        <button className="oficina-primario" onClick={() => setAjuda(false)}>Entendi</button>
      </aside>}
    </div>
    <div className="muro-historico" inert={construindo}>
      <Icone nome="Desfazer traço" disabled={!historico[0]} onClick={() => { motor.current.desfazer(); salvar(); }}><Undo2/></Icone>
      <Icone nome="Refazer traço" disabled={!historico[1]} onClick={() => { motor.current.refazer(); salvar(); }}><Redo2/></Icone>
      <Icone nome="Grade de apoio" aria-pressed={grade} onClick={() => setGrade(!grade)}><Grid3X3/></Icone>
      <Icone nome="Limpar muro" disabled={!pronto} aria-expanded={confirmar} onClick={() => setConfirmar(!confirmar)}><Trash2/></Icone>
      {confirmar && <div className="muro-confirmar">
        Limpar o desenho?
        <button className="botao-oficina" onClick={() => setConfirmar(false)}>Cancelar</button>
        <button className="oficina-primario" onClick={() => { motor.current.limpar(); salvar(); setConfirmar(false); }}>Limpar</button>
      </div>}
    </div>
    <section className="muro-kit" aria-label="Ferramentas do muro" inert={construindo}>
      <div className="muro-ferramentas">
        {ferramentas.map(([nome, Icon]) => <button type="button" key={nome} className="botao-oficina" aria-pressed={ferramenta === nome}
          onClick={() => selecionar(nome)}><Icon size={19}/>{nome}</button>)}
        <button type="button" className="botao-oficina muro-cor" onClick={() => setCores(!cores)}
          aria-expanded={cores} aria-label={`Cores: ${nomeTinta(tinta)}`}><i style={{ background: amostraVisual(tinta) }}/>Cores</button>
      </div>
      {!assinando && <ControleRaio raio={raio} setRaio={setRaio} tinta={ferramenta === 'Borracha' ? null : tinta}/>}
      {assinando && <div className="muro-assinar">
        <label className="muro-nome">Nome ou apelido
          <input placeholder="Escreva sua assinatura" value={nome} onChange={(e) => setRascunho(limitarNome(e.target.value))}/>
        </label>
        <div className="muro-estilos">
          {estilos.map((opcao) => <button className="botao-oficina" type="button" key={opcao} aria-pressed={estilo === opcao}
            onClick={() => setEstilo(opcao)}><Modelo estilo={opcao} tinta={tinta}/>{opcao}</button>)}
        </div>
        <label className="muro-tamanho">Tamanho <input type="range" min="15" max="100" value={tamanho}
          onChange={(event) => setTamanho(event.target.valueAsNumber)}/>{tamanho}%</label>
        <button className="oficina-primario" disabled={!pronto || !normalizarNome(nome)} onClick={assinar}><Check size={18}/> Fixar assinatura</button>
        <small>Arraste a prévia ou toque no muro para posicionar.</small>
      </div>}
      {(!celular || cores) && <div className="muro-tintas">
        <div className="muro-abas">
          <Abas aba={aba} setAba={setAba} rotulo="Tintas do muro" itens={abas}/>
          <Icone nome="Recolher cores" onClick={() => setCores(false)}><ChevronDown/></Icone>
        </div>
        <div key={aba} className="muro-painel" role="tabpanel" aria-label={aba === 'cores' ? 'Cores' : 'Criar cor'}>
          {aba === 'cores' ? <SeletorTintas tinta={tinta} escolher={escolher}/> : <Laboratorio escolher={escolher} rotulo="Usar no muro"/>}
        </div>
      </div>}
    </section>
    </dialog>
  </>;
}
