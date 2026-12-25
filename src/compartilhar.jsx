import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, BarChart2, Bookmark, Camera, CheckCheck, Copy, Ellipsis, Globe, Heart, Info, Maximize2, MessageCircle, Mic, Minimize2, Monitor, Paperclip, Phone, Repeat2, Send, Share, Share2, Smartphone, Smile, ThumbsUp, Users, Video, X, ZoomIn, ZoomOut } from 'lucide-react';
import { arteCartao } from './arte-cartao.mjs';
import { canais, coroaTraco, legendaDado } from './cartao-dados.mjs';
import { regioes } from './mapa.mjs';
import './compartilhar.css';

async function gerarJpeg(src, formato, nome) {
  const imagem = new Image();
  imagem.src = src;
  await imagem.decode();
  const canvas = document.createElement('canvas');
  canvas.width = formato.largura;
  canvas.height = formato.altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('O navegador não disponibilizou o canvas.');
  ctx.drawImage(imagem, 0, 0);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (blob?.type !== 'image/jpeg') throw new Error('O navegador não conseguiu gerar o JPEG.');
  return new File([blob], nome, { type: blob.type });
}

function baixar(arquivo) {
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = url;
  link.download = arquivo.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function Avatar() {
  return <svg className="post-avatar" viewBox="25 9 216 160" aria-hidden="true">
    <path d={coroaTraco} fill="none" stroke="currentColor" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round"/>
  </svg>;
}

const perfis = {
  instagram: 'tracopublico', tiktok: '@tracopublico', whatsapp: 'Meu status', facebook: 'Traço Público', x: 'Traço Público', linkedin: 'Traço Público', email: 'Traço Público',
};

function PreviaRede({ formato, src, titulo, dado, canal, nome }) {
  const imagem = <img src={src} alt={`${titulo}: ${dado.valor}. ${dado.ano}. Fonte: ${dado.fonte}.`}
    width={formato.largura} height={formato.altura} draggable="false"/>;
  const perfil = perfis[canal];
  if (formato.id === 'tiktok' || formato.id === 'stories') {
    return <div className={`share-post post-${formato.id} rede-${canal}`} aria-label={`Simulação de ${canais[canal].nome} · ${formato.nome}`}>
      <div className="post-vertical">
        {imagem}
        {formato.id === 'stories' ? <>
          <div className="post-topo" aria-hidden="true"><i/><span><Avatar/>{perfil} <small>agora</small> <X size={14}/></span></div>
          <div className="post-resposta" aria-hidden="true"><span>{canal === 'whatsapp' ? 'Responder' : 'Enviar mensagem'}</span><Heart size={13}/><Send size={13}/></div>
        </> : <>
          <div className="post-abas" aria-hidden="true">Seguindo <b>Para você</b></div>
          <div className="post-acoes-vertical" aria-hidden="true"><Avatar/><Heart/><small>12,4 mil</small><MessageCircle/><small>318</small><Bookmark/><Share2/></div>
          <div className="post-legenda-vertical" aria-hidden="true"><strong>@tracopublico</strong><br/>{dado.frase} #dadosabertos</div>
        </>}
      </div>
    </div>;
  }
  return <div className={`share-post post-${formato.id} rede-${canal}`} aria-label={`Simulação de ${canais[canal].nome} · ${formato.nome}`}>
    {canal === 'whatsapp' ? <>
      <div className="post-zap-cab" aria-hidden="true"><ArrowLeft size={13}/><span className="post-avatar zap"><Users size={12}/></span>
        <span><strong>Família</strong><small>Ana, Bia, Caio, você</small></span><Video size={13}/><Phone size={12}/></div>
      <div className="post-zap-conversa">
        <div className="post-zap-recebida" aria-hidden="true">Alguém sabe como tá a nossa cidade?</div>
        <div className="post-zap-balao">{imagem}<span>{dado.frase}</span><small aria-hidden="true">12:00 <CheckCheck size={11}/></small></div>
      </div>
      <div className="post-resposta zap" aria-hidden="true"><Smile size={13}/><span>Mensagem</span><Camera size={13}/><Mic size={13}/></div>
    </> : canal === 'email' ? <>
      <div className="post-email-cab">
        <strong>Nova mensagem</strong>
        <div>Para: <span>Destinatário</span></div>
        <div>Assunto: <b>{titulo}</b></div>
      </div>
      <div className="post-texto">{dado.frase}</div>
      <div className="post-midia">{imagem}</div>
      <div className="post-anexo"><Paperclip size={13} aria-hidden="true"/><span>{nome}</span></div>
    </> : <>
      <div className="post-perfil">
        <Avatar/>
        <span><strong>{perfil}</strong>
          {canal === 'facebook' && <small>Agora · <Globe size={10} aria-label="Público"/></small>}
          {canal === 'x' && <small>@tracopublico · agora</small>}
          {canal === 'linkedin' && <small>Atlas cívico de dados abertos · Agora · <Globe size={10} aria-label="Público"/></small>}
        </span>
        {canal === 'linkedin' ? <b className="post-seguir">+ Seguir</b> : <Ellipsis size={15} aria-hidden="true"/>}
      </div>
      {canal !== 'instagram' && <div className="post-texto">{dado.frase} {canal === 'x' && <span className="post-tag">#DadosAbertos</span>}</div>}
      <div className="post-midia">{imagem}</div>
      {canal === 'facebook' || canal === 'linkedin' ? <div className="post-acoes" aria-hidden="true">
        <span><ThumbsUp size={12}/> {canal === 'facebook' ? 'Curtir' : 'Gostei'}</span><span><MessageCircle size={12}/> Comentar</span>
        <span><Repeat2 size={12}/> Compartilhar</span>{canal === 'linkedin' && <span><Send size={12}/> Enviar</span>}
      </div> : canal === 'x' ? <div className="post-acoes" aria-hidden="true">
        <span><MessageCircle size={13}/> 24</span><span><Repeat2 size={13}/> 112</span><span><Heart size={13}/> 1,2 mil</span><span><BarChart2 size={13}/> 18 mil</span><Share size={13}/>
      </div> : <>
        <div className="post-acoes" aria-hidden="true"><Heart size={16}/><MessageCircle size={16}/><Send size={16}/><Bookmark size={16}/></div>
        <div className="post-texto"><strong>tracopublico</strong> {dado.frase}</div>
      </>}
    </>}
  </div>;
}

const teclas = ['1 .,?', '2 abc', '3 def', '4 ghi', '5 jkl', '6 mno', '7 pqrs', '8 tuv', '9 wxyz', '* +', '0 ␣', '# ⇧'];
const hosts = {
  instagram: 'https://www.instagram.com', tiktok: 'https://www.tiktok.com', whatsapp: 'https://web.whatsapp.com', facebook: 'https://www.facebook.com',
  x: 'https://x.com', linkedin: 'https://www.linkedin.com', email: 'mailto:',
};

export default function Compartilhar({ onClose, dado, link }) {
  const dialog = useRef(null);
  const [dispositivo, setDispositivo] = useState('celular');
  const [canal, setCanal] = useState('instagram');
  const [tipo, setTipo] = useState(0);
  const [recorte, setRecorte] = useState(dado.territorio === 'uf' ? 'estado' : 'brasil');
  const [zoom, setZoom] = useState(1);
  const [horizontal, setHorizontal] = useState(0);
  const [vertical, setVertical] = useState(0);
  const [imagem, setImagem] = useState(null);
  const [estado, setEstado] = useState('');
  const [confirmado, setConfirmado] = useState(0);
  const formato = canais[canal].formatos[tipo];
  const nome = `traco-publico-${dado.territorio === 'cidade' ? dado.cidade.id : dado.territorio === 'uf' ? dado.cidade.uf : 'BR'}-${dado.ano}-${canal}-${formato.largura}x${formato.altura}.jpg`;
  const src = useMemo(() => arteCartao(dado, formato, { recorte, zoom, horizontal, vertical }), [dado, formato, recorte, zoom, horizontal, vertical]);
  const imagemAtual = imagem?.src === src && imagem.nome === nome ? imagem : null;
  const arquivo = imagemAtual?.arquivo;
  const publico = !/^(localhost|127\.|\[::1\])/.test(new URL(link).hostname);
  const titulo = `${dado.local} · ${dado.indicador}`;
  const legenda = legendaDado(dado);
  const mensagem = `${legenda}${publico ? `\n${link}` : ''}`;
  const redes = useMemo(() => {
    const url = encodeURIComponent(link);
    const texto = encodeURIComponent(legenda);
    return {
      email: `mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(mensagem)}`,
      facebook: publico ? `https://www.facebook.com/sharer/sharer.php?u=${url}` : 'https://www.facebook.com/',
      instagram: 'https://www.instagram.com/',
      tiktok: 'https://www.tiktok.com/upload',
      whatsapp: `https://wa.me/?text=${encodeURIComponent(mensagem)}`,
      x: `https://x.com/intent/post?text=${texto}${publico ? `&url=${url}` : ''}`,
      linkedin: publico ? `https://www.linkedin.com/sharing/share-offsite/?url=${url}` : 'https://www.linkedin.com/feed/',
    };
  }, [link, legenda, mensagem, publico, titulo]);
  const palco = useRef(null);
  const [lupa, setLupa] = useState(1);
  const [ampliado, setAmpliado] = useState(false);
  const arraste = useRef(null);

  function mirar(x, y) {
    const caixa = palco.current.getBoundingClientRect();
    palco.current.style.setProperty('--ox', `${Math.min(100, Math.max(0, 100 * (x - caixa.left) / caixa.width))}%`);
    palco.current.style.setProperty('--oy', `${Math.min(100, Math.max(0, 100 * (y - caixa.top) / caixa.height))}%`);
  }

  function mover(event) {
    if (lupa === 1 || (event.pointerType !== 'mouse' && !arraste.current)) return;
    if (arraste.current) {
      const { x, y, ox, oy } = arraste.current;
      const caixa = palco.current.getBoundingClientRect();
      // Dragging moves the content with the finger, so the origin goes the opposite way.
      palco.current.style.setProperty('--ox', `${Math.min(100, Math.max(0, ox - 100 * (event.clientX - x) / caixa.width / (lupa - 1)))}%`);
      palco.current.style.setProperty('--oy', `${Math.min(100, Math.max(0, oy - 100 * (event.clientY - y) / caixa.height / (lupa - 1)))}%`);
    } else mirar(event.clientX, event.clientY);
  }

  function pegar(event) {
    if (lupa === 1 || event.pointerType === 'mouse') return;
    const estilo = palco.current.style;
    arraste.current = { x: event.clientX, y: event.clientY, ox: parseFloat(estilo.getPropertyValue('--ox')) || 50, oy: parseFloat(estilo.getPropertyValue('--oy')) || 50 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function teclaLupa(event) {
    const passo = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[event.key];
    if (event.key === '+' || event.key === '=') setLupa((atual) => Math.min(3, atual + 0.5));
    else if (event.key === '-') setLupa((atual) => Math.max(1, atual - 0.5));
    else if (passo && lupa > 1) {
      const estilo = palco.current.style;
      estilo.setProperty('--ox', `${Math.min(100, Math.max(0, (parseFloat(estilo.getPropertyValue('--ox')) || 50) + passo[0]))}%`);
      estilo.setProperty('--oy', `${Math.min(100, Math.max(0, (parseFloat(estilo.getPropertyValue('--oy')) || 50) + passo[1]))}%`);
    } else return;
    event.preventDefault();
  }

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  useEffect(() => {
    let ativa = true;
    const timer = setTimeout(async () => {
      try {
        const arquivo = await gerarJpeg(src, formato, nome);
        if (ativa) setImagem({ src, nome, arquivo });
      } catch (erro) {
        if (ativa) setImagem({ src, nome, erro: erro.message });
      }
    }, 140);
    return () => { ativa = false; clearTimeout(timer); };
  }, [src, formato, nome]);

  function confirmar() {
    setConfirmado((atual) => atual + 1);
    if (dispositivo === 'celular') navigator.vibrate?.(60);
    const conteudo = { files: [arquivo], title: titulo, text: legenda, ...(publico ? { url: link } : {}) };
    if (dispositivo === 'celular' && navigator.share && navigator.canShare?.({ files: [arquivo] })) {
      navigator.share(conteudo).then(() => setEstado('Imagem enviada ao compartilhamento do aparelho.'), (erro) => {
        setEstado(erro.name === 'AbortError' ? 'Compartilhamento cancelado. O cartão ainda pode ser baixado.'
          : 'Não foi possível abrir o compartilhamento do aparelho. Use Baixar JPEG e Abrir rede.');
      });
      return;
    }
    baixar(arquivo);
    if (canal === 'email') location.href = redes.email;
    else window.open(redes[canal], '_blank', 'noopener,noreferrer');
    setEstado('JPEG baixado. Anexe a imagem manualmente na rede escolhida.');
  }

  async function copiar(texto, sucesso) {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado(sucesso);
    } catch (erro) {
      setEstado(`Não foi possível copiar automaticamente (${erro.name}). Selecione o texto no campo.`);
    }
  }

  return <dialog ref={dialog} className="dialog-compartilhar" aria-labelledby="share-title" onClose={onClose}
    onCancel={(event) => { if (ampliado) { event.preventDefault(); setAmpliado(false); } }}>
    <div className="dialog-head"><span>ESTÚDIO // TRAÇO PÚBLICO</span><button aria-label="Fechar compartilhamento" onClick={() => dialog.current.close()}><X size={23}/></button></div>
    <h2 id="share-title">O dado é público. Espalhe.</h2>
    <p className="share-status" role="status">{imagemAtual?.erro || (!arquivo ? 'Preparando JPEG…' : estado || 'A prévia não publica nada. No celular, o aparelho oferece os destinos disponíveis.')}</p>
    <div className="share-rapido">
      <strong>{dado.local} · {dado.ano} · {dado.valor}</strong>
      <span>{dado.indicador}</span>
      <a href={dado.urlFonte} target="_blank" rel="noreferrer">Conferir fonte: {dado.fonte}</a>
      <div className="share-acoes">
        <button type="button" className="compartilhar-cta" onClick={() => copiar(mensagem, 'Texto e fonte copiados.')}><Copy size={15}/> Copiar texto com fonte</button>
        <a className="text-button" href={redes.whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={16}/> WhatsApp</a>
        <button type="button" className="text-button" onClick={() => copiar(link, publico ? 'Link copiado. Ele abre o mesmo recorte.' : 'Link local copiado. Ele não funciona fora deste servidor.')}><Copy size={15}/> Copiar link</button>
      </div>
      <details><summary>Ver legenda e link</summary>
        <textarea readOnly aria-label="Legenda com fonte" value={mensagem} onFocus={(event) => event.target.select()}/>
        <label className="share-link">Link do mesmo recorte<input readOnly value={link} onFocus={(event) => event.target.select()}/></label>
      </details>
    </div>
    <div className="share-grade">
      <div className="share-controles">
        <fieldset><legend>1. Celular ou computador?</legend>
          <label><input type="radio" name="dispositivo" value="celular" checked={dispositivo === 'celular'} onChange={() => setDispositivo('celular')}/><Smartphone size={16}/> Celular</label>
          <label><input type="radio" name="dispositivo" value="computador" checked={dispositivo === 'computador'} onChange={() => setDispositivo('computador')}/><Monitor size={16}/> Computador</label>
        </fieldset>
        <fieldset className="share-redes"><legend>2. Onde vai compartilhar?</legend>
          {Object.entries(canais).map(([id, item]) => <label key={id} className={`rede-chip rede-${id}`}>
            <input type="radio" name="rede" value={id} checked={canal === id} onChange={() => { setCanal(id); setTipo(0); setEstado(''); }}/>{item.nome}
          </label>)}
        </fieldset>
        <fieldset className="share-formatos"><legend>Formato da imagem</legend>
          {canais[canal].formatos.map((item, index) => <label key={item.id}>
            <input type="radio" name="formato" value={index} checked={tipo === index} onChange={() => { setTipo(index); setEstado(''); }}/>
            <i style={{ aspectRatio: `${item.largura} / ${item.altura}` }} aria-hidden="true"/>
            <span>{item.nome}<small>{item.largura} × {item.altura}</small></span>
          </label>)}
        </fieldset>
        <div className="share-info" aria-live="polite">
          <p><Info size={14} aria-hidden="true"/> <b>Como aparece:</b> {formato.info}</p>
          <p><b>Ao confirmar:</b> {canais[canal].dica}</p>
        </div>
        {dado.territorio !== 'brasil' && <><label>3. Enquadramento do mapa (não muda o dado)<select value={recorte} onChange={(event) => { setRecorte(event.target.value); setZoom(1); setHorizontal(0); setVertical(0); }}>
          <option value="brasil">Brasil</option><option value="regiao">Região {regioes[dado.cidade.uf]}</option>
          <option value="estado">UF · {dado.cidade.uf}</option>
          {dado.territorio === 'cidade' && dado.cidade.x != null && <option value="cidade">Cidade · {dado.cidade.name}</option>}
        </select></label>
        <label>Aproximação<input type="range" min="1" max="2.5" step=".1" value={zoom} onChange={(event) => setZoom(Number(event.target.value))}/></label>
        <label>Posição horizontal<input type="range" min="-50" max="50" value={horizontal} onChange={(event) => setHorizontal(Number(event.target.value))}/></label>
        <label>Posição vertical<input type="range" min="-50" max="50" value={vertical} onChange={(event) => setVertical(Number(event.target.value))}/></label></>}
      </div>
      <figure className={`share-device ${dispositivo} ${ampliado ? 'ampliado' : ''}`}>
        <div className="share-lupa" role="group" aria-label="Zoom da prévia">
          <button type="button" aria-label="Afastar" disabled={lupa === 1} onClick={() => setLupa((atual) => Math.max(1, atual - 0.5))}><ZoomOut size={15}/></button>
          <output aria-live="polite">{lupa.toLocaleString('pt-BR')}×</output>
          <button type="button" aria-label="Aproximar" disabled={lupa === 3} onClick={() => setLupa((atual) => Math.min(3, atual + 0.5))}><ZoomIn size={15}/></button>
          <button type="button" aria-pressed={ampliado} onClick={() => setAmpliado(!ampliado)}>
            {ampliado ? <><Minimize2 size={15}/> Sair da tela cheia</> : <><Maximize2 size={15}/> Tela cheia</>}</button>
        </div>
        <div ref={palco} className="share-palco" data-lupa={lupa > 1} style={{ '--lupa': lupa }} tabIndex={0}
          aria-label="Prévia ampliável: use + e − para o zoom e as setas para olhar de perto"
          onPointerMove={mover} onPointerDown={pegar} onPointerUp={() => { arraste.current = null; }} onPointerCancel={() => { arraste.current = null; }}
          onDoubleClick={(event) => { mirar(event.clientX, event.clientY); setLupa((atual) => (atual === 1 ? 2.5 : 1)); }} onKeyDown={teclaLupa}>
          <div className="share-hardware" key={`${dispositivo}/${confirmado}`} data-confirmado={confirmado > 0}>
            {dispositivo === 'celular' ? <>
              <div className="share-hardware-topo" aria-hidden="true"><i/><b>TRAÇO</b></div>
              <div className="nokia-moldura">
                <div className="lcd-faixa" aria-hidden="true"><span className="lcd-sinal"><i/><i/><i/><i/></span><b>{canais[canal].nome.split(' ')[0]}</b><span className="lcd-bateria"><i/><i/><i/></span></div>
                <div className="share-tela"><PreviaRede formato={formato} src={src} titulo={titulo} dado={dado} canal={canal} nome={nome}/></div>
                <div className="lcd-faixa lcd-soft" aria-hidden="true"><span>Opções</span><b>Enviar</b><span>Voltar</span></div>
              </div>
              <div className="nokia-nav" aria-hidden="true"><span className="nokia-c">C</span><span className="nokia-navi"/><span className="nokia-seta">▲<br/>▼</span></div>
              <div className="share-teclado" aria-hidden="true">{teclas.map((tecla) => <span key={tecla}><b>{tecla[0]}</b>{tecla.slice(2)}</span>)}</div>
            </> : <>
              <div className="crt-vidro">
                <div className="win-janela">
                  <div className="win-titulo" aria-hidden="true"><span><Globe size={10}/> {canais[canal].nome} - Navegador</span><span className="win-botoes"><i>_</i><i>□</i><i>×</i></span></div>
                  <div className="win-endereco" aria-hidden="true">Endereço <span>{hosts[canal]}</span></div>
                  <div className="share-tela"><PreviaRede formato={formato} src={src} titulo={titulo} dado={dado} canal={canal} nome={nome}/></div>
                </div>
                <div className="win-tarefas" aria-hidden="true"><b>Iniciar</b><span className="win-aba">{canais[canal].nome}</span><span>12:00</span></div>
              </div>
              <div className="crt-base" aria-hidden="true"><b>TRAÇO 95</b><span className="crt-grade"/><i className="crt-led"/><i className="crt-power"/></div>
            </>}
          </div>
          {dispositivo === 'computador' && <i className="crt-pe" aria-hidden="true"/>}
        </div>
        <figcaption>Simulação · {canais[canal].nome} · {formato.nome} · {formato.largura} × {formato.altura} px · JPEG
          <br/>Dê dois cliques ou use a lupa para ver de perto.</figcaption>
      </figure>
    </div>
    <div className="share-acoes">
      <button type="button" className="compartilhar-cta" disabled={!arquivo} onClick={confirmar}><Share2 size={16}/> Confirmar compartilhamento</button>
      <button type="button" className="text-button" disabled={!arquivo} onClick={() => { baixar(arquivo); setEstado('Download do JPEG iniciado.'); }}><ArrowDownToLine size={16}/> Baixar JPEG</button>
      <a className="text-button" href={redes[canal]} target={canal === 'email' ? undefined : '_blank'} rel="noreferrer">Abrir rede</a>
    </div>
    {!publico && <p>Este link é local. Para outras pessoas abrirem o recorte, compartilhe a partir de uma versão pública do site.</p>}
  </dialog>;
}
