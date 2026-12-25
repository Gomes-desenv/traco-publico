import React, { useEffect, useRef } from 'react';
import { Minus, Pause, Play, Plus, SkipBack, SkipForward, X } from 'lucide-react';
import { definirAberta, definirVolume, faixas, nivelGrave, passoVolume, tocarOuPausar, trocarFaixa, useSom } from './som.mjs';
import './caixa-som.css';

const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function AltoFalante({ grande = false }) {
  return <span className={`alto-falante${grande ? ' grande' : ''}`} aria-hidden="true"><span className="cone"><i/></span></span>;
}

function Mini({ tocando, abrir }) {
  return <button type="button" className="caixa-mini" onClick={abrir} aria-label="Abrir caixa de som" data-tocando={tocando || undefined}>
    <svg viewBox="0 0 64 44" aria-hidden="true">
      <path className="mini-alca" d="M16 12V7q0-4 4-4h24q4 0 4 4v5"/>
      <rect className="mini-topo" x="3" y="12" width="58" height="11"/>
      <rect className="mini-corpo" x="3" y="23" width="58" height="18"/>
      <circle className="mini-aro" cx="15" cy="30" r="8"/><circle className="mini-cone" cx="15" cy="30" r="4"/>
      <circle className="mini-aro" cx="49" cy="30" r="8"/><circle className="mini-cone" cx="49" cy="30" r="4"/>
      <rect className="mini-visor" x="24" y="15" width="16" height="5"/>
    </svg>
    <span className="mini-eq" aria-hidden="true"><i/><i/><i/></span>
  </button>;
}

export default function CaixaSom() {
  const som = useSom();
  const cena = useRef(null);
  const aberta = som.aberta ?? matchMedia('(min-width: 1600px)').matches;
  const faixa = faixas[som.faixa];

  // Lets the footer reserve room so the fixed box never covers the Pix QR at the end of the page.
  useEffect(() => {
    document.documentElement.dataset.caixa = aberta ? 'aberta' : 'mini';
    return () => { delete document.documentElement.dataset.caixa; };
  }, [aberta]);

  useEffect(() => {
    if (!aberta || !som.tocando || reduzido()) {
      cena.current?.style.setProperty('--grave', '0');
      return undefined;
    }
    let quadro = 0;
    let anterior = -1;
    function pulsar() {
      const nivel = Math.round(nivelGrave() * 50) / 50;
      if (nivel !== anterior) cena.current?.style.setProperty('--grave', String(nivel));
      anterior = nivel;
      quadro = requestAnimationFrame(pulsar);
    }
    quadro = requestAnimationFrame(pulsar);
    return () => cancelAnimationFrame(quadro);
  }, [aberta, som.tocando]);

  function inclinar(event) {
    if (reduzido()) return;
    if (event.target.closest?.('.teclas, .fader')) return;
    const caixa = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - caixa.left) / caixa.width - 0.5;
    const py = (event.clientY - caixa.top) / caixa.height - 0.5;
    event.currentTarget.style.setProperty('--ry', `${(-14 + px * 36).toFixed(1)}deg`);
    event.currentTarget.style.setProperty('--rx', `${(7 - py * 18).toFixed(1)}deg`);
  }

  function endireitar(event) {
    event.currentTarget.style.removeProperty('--ry');
    event.currentTarget.style.removeProperty('--rx');
  }

  if (!aberta) return <div className="caixa-som"><Mini tocando={som.tocando} abrir={() => definirAberta(true)}/></div>;

  const rotulo = som.carregando ? 'CARREGANDO…' : `${String(som.faixa + 1).padStart(2, '0')}/${String(faixas.length).padStart(2, '0')} ${faixa.titulo} — ${faixa.autor}`;
  return <section className="caixa-som" aria-label="Caixa de som">
    <button type="button" className="caixa-fechar" onClick={() => definirAberta(false)} aria-label="Minimizar caixa de som"><X size={14}/></button>
    <div ref={cena} className="caixa-cena" onPointerMove={inclinar} onPointerLeave={endireitar} onPointerUp={endireitar} onPointerCancel={endireitar}
      data-tocando={som.tocando || undefined}>
      <div className="caixa-3d">
        <svg className="caixa-alca" viewBox="0 0 220 64" aria-hidden="true">
          <path className="alca-contorno" d="M14 64V34Q14 8 44 8H176Q206 8 206 34V64"/>
          <path className="alca-tubo" d="M14 64V34Q14 8 44 8H176Q206 8 206 34V64"/>
          <path className="alca-contorno pega" d="M60 8H160"/>
          <path className="alca-pega" d="M60 8H160"/>
        </svg>
        <div className="face topo" aria-hidden="true"/>
        <div className="face base" aria-hidden="true"/>
        <div className="face lado esquerdo" aria-hidden="true"><span/></div>
        <div className="face lado direito" aria-hidden="true"><span/></div>
        <div className="face tras" aria-hidden="true"/>
        <div className="face frente">
          <div className="faixa-azul">
            <span className="aba" aria-hidden="true"/>
            <span className="grade" aria-hidden="true"/>
            <div className="visor">
              <span className="visor-texto" role="status"><span>{rotulo}</span></span>
              <span className="visor-volume" aria-hidden="true">
                VOL {Array.from({ length: 10 }, (_, i) => <i key={i} data-on={i < Math.round(som.volume * 10) || undefined}/>)}
              </span>
            </div>
            <span className="grade" aria-hidden="true"/>
          </div>
          <div className="corpo-rosa">
            <AltoFalante grande/>
            <div className="centro">
              <div className="deck" aria-hidden="true">
                <AltoFalante/>
                <span className="fita"><i/><i/></span>
                <AltoFalante/>
              </div>
              <div className="teclas">
                <button type="button" onClick={() => trocarFaixa(-1)} aria-label="Música anterior"><SkipBack size={13}/></button>
                <button type="button" className="tecla-play" onClick={tocarOuPausar} aria-label={som.tocando ? 'Pausar música' : 'Tocar música'}
                  aria-pressed={som.tocando}>{som.tocando ? <Pause size={14}/> : <Play size={14}/>}</button>
                <button type="button" onClick={() => trocarFaixa(1)} aria-label="Próxima música"><SkipForward size={13}/></button>
                <button type="button" onClick={() => definirVolume(som.volume - passoVolume)} aria-label="Abaixar volume" disabled={som.volume <= 0}><Minus size={13}/></button>
                <button type="button" onClick={() => definirVolume(som.volume + passoVolume)} aria-label="Aumentar volume" disabled={som.volume >= 1}><Plus size={13}/></button>
              </div>
              <label className="fader"><span className="sr-only">Volume</span>
                <input type="range" min="0" max="1" step={passoVolume} value={som.volume}
                  onChange={(event) => definirVolume(Number(event.target.value))}
                  aria-valuetext={`${Math.round(som.volume * 100)}%`}/>
              </label>
            </div>
            <AltoFalante grande/>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
