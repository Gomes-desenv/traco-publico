import { coroaTraco } from './cartao-dados.mjs';
import { cameraPara, height, regioes, viewportMapa, width } from './mapa.mjs';

const papel = '#fff4e8';
const rosa = '#ff83ac';
const lima = '#dbfa42';
const escapar = (texto) => String(texto).replace(/[&<>"']/g, (letra) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[letra]);

function linhas(texto, limite) {
  const lista = [];
  for (const palavra of texto.split(/\s+/)) {
    if (lista.length && lista.at(-1).length + palavra.length + 1 <= limite) lista[lista.length - 1] += ` ${palavra}`;
    else lista.push(palavra);
  }
  return lista;
}

function textoSvg(texto, x, y, { tamanho, largura, cor = papel, limite = Infinity, peso = 800, ancora = 'start', estilo = 'normal' }) {
  const lista = Number.isFinite(limite) ? linhas(texto, limite) : [texto];
  return lista.map((item, index) => {
    const ajustar = item.length * tamanho * 0.62 > largura;
    return `<text x="${x}" y="${y + index * tamanho * 1.12}" fill="${cor}" font-size="${tamanho}" font-weight="${peso}" font-style="${estilo}" text-anchor="${ancora}"${ajustar ? ` textLength="${largura}" lengthAdjust="spacingAndGlyphs"` : ''}>${escapar(item)}</text>`;
  }).join('');
}

export function arteCartao(dado, formato, { recorte, zoom, horizontal, vertical }) {
  const h = formato.altura * 1080 / formato.largura;
  const paisagem = h < 850;
  const tiktok = formato.id === 'tiktok';
  const telaCheia = tiktok || formato.id === 'stories';
  const margem = paisagem ? 56 : telaCheia ? 80 : 68;
  // Keep the content clear of the controls overlaid by Stories and the TikTok action rail.
  const direita = tiktok ? 874 : 1080 - margem;
  const topo = telaCheia ? 235 : paisagem ? 40 : 57;
  const rodape = h - (telaCheia ? 310 : paisagem ? 65 : 106);
  const largura = paisagem ? 500 : direita - margem;
  const mapaX = paisagem ? 578 : margem;
  const mapaY = topo + (paisagem ? 87 : 671);
  const mapaW = direita - mapaX;
  const mapaH = rodape - mapaY - (paisagem ? 20 : 37);
  const { cidade } = dado;
  const brasil = dado.territorio === 'brasil';
  const municipal = !dado.territorio || dado.territorio === 'cidade';
  const regiao = regioes[cidade.uf];
  const area = recorte === 'regiao' ? regiao : cidade.uf;
  const camera = recorte === 'brasil' ? { x: width / 2, y: height / 2, zoom: 1 }
    : recorte === 'cidade' ? { ...cidade, zoom: 3 } : cameraPara(dado.bounds.get(area));
  const escala = Math.min(7, camera.zoom * zoom);
  const { left, top, w, h: alturaMapa } = viewportMapa(camera.x + horizontal * width / escala / 100, camera.y + vertical * height / escala / 100, escala);
  const mapa = dado.paths.map((estado) => {
    const ativo = brasil || (municipal && recorte === 'regiao' ? estado.regiao === regiao : estado.sigla === cidade.uf);
    return `<path d="${estado.d}" fill="${ativo ? escapar(dado.cor) : '#383b34'}" stroke="${ativo ? papel : '#84877b'}" stroke-width="${ativo ? 1.8 : 1}" vector-effect="non-scaling-stroke"/>`;
  }).join('');
  const cor = escapar(dado.cor);
  const mapaNome = brasil ? 'Brasil' : !municipal ? dado.local
    : { brasil: `Brasil · ${cidade.uf} em destaque`, regiao: regiao, estado: cidade.uf, cidade: cidade.name }[recorte];
  const fatorPonto = Math.max(w / mapaW, alturaMapa / (mapaH - 42));
  const t = (texto, y, tamanho, opcoes) => textoSvg(texto, margem, topo + y, { tamanho, largura, ...opcoes });
  const direitaTexto = (texto, y, tamanho, cor) => textoSvg(texto, direita, y, { tamanho, cor, ancora: 'end', largura: direita - margem, peso: 750 });
  const fonte = textoSvg(`Fonte: ${dado.fonte}`, margem, rodape + (paisagem ? 49 : 43), { tamanho: paisagem ? 16 : 23, largura, cor: '#e5dfd1', peso: 650 });
  const local = dado.local ?? `${cidade.name} · ${cidade.uf}`;
  function bloco(texto, inicio, fim, tamanho, cor) {
    const limite = Math.floor(largura / (tamanho * .58));
    const altura = (fim - inicio) / (linhas(texto, limite).length * 1.12);
    const fonte = Math.min(altura, tamanho);
    return t(texto, inicio + fonte, fonte, { limite, cor, peso: 750 });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${formato.largura}" height="${formato.altura}" viewBox="0 0 1080 ${h}">
    <defs>
      <pattern id="tijolos" width="160" height="84" patternUnits="userSpaceOnUse"><path d="M0 0H160M0 42H160M0 0V42M80 42V84" stroke="#84776e" stroke-opacity=".22" fill="none" stroke-width="2"/></pattern>
      <pattern id="pontilhado" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#faf2db" opacity=".21"/></pattern>
      <pattern id="mapa-grade" width="35" height="35" patternUnits="userSpaceOnUse"><path d="M35 0H0V35" stroke="#8e9684" stroke-opacity=".23" fill="none"/></pattern>
    </defs>
    <path d="M0 0H1080V${h}H0Z" fill="#151613"/>
    <path d="M0 0H1080V${h}H0Z" fill="url(#tijolos)"/>
    <path d="M0 0H355L106 376 0 417ZM1080 ${h}H756l238-325 86-25Z" fill="url(#pontilhado)"/>
    <path d="M0 0H397l-29 12L198 21l44 8L0 61ZM1080 ${h}H710l81-24 229-23-23-8 83-16Z" fill="${rosa}"/>
    <path d="M0 ${h - 35}l101-30-26 20 57-6-88 30H0ZM1080 0h-126l-71 49 151-27-33 25 79-12Z" fill="${lima}"/>
    <g transform="translate(${margem - 12} ${topo - 6}) scale(${paisagem ? '.31' : '.37'})">
      <path d="${coroaTraco}" stroke="${rosa}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <path d="M${margem + 70} ${topo + 56}l${paisagem ? '279-5 41 6-314 7' : '373-9 58 8-422 9'}Z" fill="${rosa}"/>
    <rect x="${margem - 9}" y="${rodape}" width="${direita - margem + 18}" height="${paisagem ? 62 : 97}" fill="#151613"/>
    <path d="M${margem} ${rodape}H${direita}" stroke="${lima}" stroke-opacity=".66" stroke-width="2"/>
    <g>
      <rect x="${mapaX}" y="${mapaY}" width="${mapaW}" height="${mapaH}" fill="#242720" stroke="#8c8c75" stroke-width="2"/>
      <rect x="${mapaX}" y="${mapaY}" width="${mapaW}" height="${mapaH}" fill="url(#mapa-grade)"/>
      <svg x="${mapaX + 8}" y="${mapaY + 9}" width="${mapaW - 16}" height="${mapaH - 49}" viewBox="${left} ${top} ${w} ${alturaMapa}" overflow="hidden">
        ${mapa}${municipal && cidade.x != null ? `<circle cx="${cidade.x}" cy="${cidade.y}" r="${11 * fatorPonto}" fill="#151613" stroke="#fff4e8" stroke-width="2.7" vector-effect="non-scaling-stroke"/>
        <circle cx="${cidade.x}" cy="${cidade.y}" r="${4.3 * fatorPonto}" fill="${rosa}"/>` : ''}
      </svg>
      <path d="M${mapaX} ${mapaY + 29}v-29h29M${direita} ${mapaY + mapaH - 29}v29h-29" fill="none" stroke="${cor}" stroke-width="5"/>
      <rect x="${mapaX + 1}" y="${mapaY + mapaH - 34}" width="${mapaW - 2}" height="33" fill="#161613"/>
    </g>
    <g font-family="system-ui, sans-serif">
      ${textoSvg('TRAÇO PÚBLICO', margem + 70, topo + 45, { tamanho: paisagem ? 43 : 57, largura: largura - 70, estilo: 'italic', peso: 950 })}
      ${direitaTexto('ATLAS CÍVICO // BRASIL', topo + (tiktok ? 90 : 42), paisagem ? 20 : 24, lima)}
      ${t(dado.camada.toLocaleUpperCase('pt-BR'), paisagem ? 103 : 121, paisagem ? 19 : 27, { cor: cor, peso: 800 })}
      ${t(local, paisagem ? 148 : 187, paisagem ? 42 : 62)}
      ${t(dado.valor, paisagem ? 245 : 349, dado.semDado ? (paisagem ? 68 : 104) : (paisagem ? 96 : 158), { cor: cor, peso: 950 })}
      ${bloco(dado.indicador, paisagem ? 278 : 388, paisagem ? 350 : 460, paisagem ? 24 : 36, papel)}
      ${bloco(dado.frase, paisagem ? 358 : 478, paisagem ? 434 : 578, paisagem ? 21 : 32, rosa)}
      ${dado.universo || dado.alertaCartao || dado.alerta ? bloco([dado.universo, dado.alertaCartao ?? dado.alerta].filter(Boolean).join(' '),
        paisagem ? 441 : 583, paisagem ? 490 : 653, paisagem ? 14 : 21, '#e5dfd1') : ''}
      ${textoSvg('MAPA DE LOCALIZAÇÃO', mapaX + 12, mapaY + mapaH - 12, { tamanho: 14, largura: 188, cor: lima })}
      ${textoSvg(mapaNome, direita - 12, mapaY + mapaH - 11, { tamanho: 18, largura: mapaW - 215, ancora: 'end', peso: 650 })}
      ${fonte}
      ${direitaTexto(dado.ano, rodape + (paisagem ? 33 : 43), paisagem ? 19 : 23, papel)}
      ${paisagem ? direitaTexto('TRAÇO PÚBLICO · PROJETO INDEPENDENTE', rodape + 54, 15, lima) : t('TRAÇO PÚBLICO · PROJETO INDEPENDENTE', rodape - topo + 83, 21, { cor: lima, peso: 750 })}
    </g>
    ${paisagem ? `<path d="M${mapaX} ${topo + 55}h${mapaW}" stroke="${rosa}" stroke-opacity=".55" stroke-width="2"/>` : ''}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
