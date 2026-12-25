import { useSyncExternalStore } from 'react';
import sprayUrl from './data/audios/alex_jauk-spray-can-sound-447648.mp3';
import chacoalharUrl from './data/audios/freesound_community-spray-paint-can-shaking-95501.mp3';
import beatGr0za from './data/audios/gr0za-rap-rap-beat-610255.mp3';
import beatAudiodollar from './data/audios/audiodollar-rap-rap-beat-instrumental-495946.mp3';
import beatBombin from './data/audios/bombinsound-rap-rap-beat-beats-music-491121.mp3';
import beatVaitsez from './data/audios/vaitsez-rap-underground-rap-beat-578965.mp3';

export const faixas = [
  { titulo: 'Underground Rap Beat', autor: 'Vaitsez', url: beatVaitsez },
  { titulo: 'Rap Beat', autor: 'Gr0za', url: beatGr0za },
  { titulo: 'Rap Beat Instrumental', autor: 'AudioDollar', url: beatAudiodollar },
  { titulo: 'Rap Beat Beats Music', autor: 'BombinSound', url: beatBombin },
];

export const intervaloChacoalhar = 1500;
export const duracaoChacoalho = 1;
export const passoVolume = 0.1;
const chave = 'traco-publico:som';
// The spray file has a hiss attack and tail; loop only its steady middle.
const laco = { inicio: 0.35, fim: 2.4 };
const inicioChacoalho = 0.09;

export function limitarVolume(valor) {
  return Math.round(Math.min(1, Math.max(0, valor)) * 10) / 10;
}

export function proximaFaixa(atual, passo, total = faixas.length) {
  return (((atual + passo) % total) + total) % total;
}

function lerSalvo() {
  try {
    const salvo = JSON.parse(localStorage.getItem(chave));
    return {
      volume: Number.isFinite(salvo?.volume) ? limitarVolume(salvo.volume) : 0.6,
      faixa: Number.isInteger(salvo?.faixa) && salvo.faixa >= 0 && salvo.faixa < faixas.length ? salvo.faixa : 0,
      aberta: typeof salvo?.aberta === 'boolean' ? salvo.aberta : null,
    };
  } catch {
    return { volume: 0.6, faixa: 0, aberta: null };
  }
}

let estado = { ...lerSalvo(), tocando: false, carregando: false };
const ouvintes = new Set();

function mudar(parcial) {
  estado = { ...estado, ...parcial };
  try {
    localStorage.setItem(chave, JSON.stringify({ volume: estado.volume, faixa: estado.faixa, aberta: estado.aberta }));
  } catch { /* private mode: keep the in-memory state */ }
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function useSom() {
  return useSyncExternalStore((ouvinte) => { ouvintes.add(ouvinte); return () => ouvintes.delete(ouvinte); }, () => estado);
}

let ctx = null;
let mestre = null;
let analisador = null;
let amostras = null;
let audio = null;
const buffers = new Map();

function contexto() {
  if (ctx) return ctx;
  const Contexto = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Contexto) return null;
  ctx = new Contexto();
  mestre = ctx.createGain();
  mestre.gain.value = estado.volume;
  mestre.connect(ctx.destination);
  return ctx;
}

function pronto() {
  const c = contexto();
  if (!c) return null;
  if (c.state === 'suspended') c.resume().catch(() => {});
  return c.state === 'running' ? c : null;
}

function carregar(url) {
  if (!buffers.has(url)) {
    const c = contexto();
    if (!c) return Promise.resolve(null);
    buffers.set(url, fetch(url).then((resposta) => {
      if (!resposta.ok) throw new Error(`Falha ao carregar o efeito sonoro (HTTP ${resposta.status}).`);
      return resposta.arrayBuffer();
    }).then((dados) => c.decodeAudioData(dados)).catch((erro) => {
      buffers.delete(url);
      console.warn('Efeito sonoro indisponível.', erro);
      return null;
    }));
  }
  return buffers.get(url);
}

export function desbloquearAudio() {
  const c = contexto();
  if (!c) return;
  c.resume().catch(() => {});
  carregar(sprayUrl);
  carregar(chacoalharUrl);
}

let spray = null;

function fonteSpray(c, buffer, inicio) {
  const ganho = c.createGain();
  ganho.gain.setValueAtTime(0, inicio);
  ganho.gain.linearRampToValueAtTime(0.7, inicio + 0.05);
  const fonte = c.createBufferSource();
  fonte.buffer = buffer;
  fonte.loop = true;
  fonte.loopStart = laco.inicio;
  fonte.loopEnd = Math.min(laco.fim, buffer.duration);
  fonte.connect(ganho).connect(mestre);
  fonte.start(inicio, 0.08);
  return { fonte, ganho };
}

export function iniciarSpray() {
  if (spray) return;
  const c = pronto();
  if (!c) return;
  const atual = {};
  spray = atual;
  carregar(sprayUrl).then((buffer) => {
    if (!buffer || spray !== atual) return;
    Object.assign(atual, fonteSpray(c, buffer, c.currentTime));
  });
}

export function pararSpray() {
  const atual = spray;
  spray = null;
  if (!atual?.fonte) return;
  const agora = ctx.currentTime;
  atual.ganho.gain.cancelScheduledValues(agora);
  atual.ganho.gain.setValueAtTime(atual.ganho.gain.value, agora);
  atual.ganho.gain.linearRampToValueAtTime(0, agora + 0.12);
  atual.fonte.stop(agora + 0.15);
}

let ultimoChacoalho = -Infinity;

function fonteChacoalho(c, buffer, inicio) {
  const ganho = c.createGain();
  const fim = inicio + duracaoChacoalho;
  ganho.gain.setValueAtTime(0.9, inicio);
  ganho.gain.setValueAtTime(0.9, fim - 0.15);
  ganho.gain.linearRampToValueAtTime(0, fim);
  const fonte = c.createBufferSource();
  fonte.buffer = buffer;
  fonte.connect(ganho).connect(mestre);
  fonte.start(inicio, inicioChacoalho, duracaoChacoalho);
  return fonte;
}

// One second of can rattle, at most once every 1.5 s however much the pointer shakes.
export function chacoalhar() {
  const agora = performance.now();
  if (agora - ultimoChacoalho < intervaloChacoalhar) return false;
  const c = pronto();
  if (!c) return false;
  ultimoChacoalho = agora;
  carregar(chacoalharUrl).then((buffer) => {
    if (buffer) fonteChacoalho(c, buffer, c.currentTime);
  });
  return true;
}

export async function tocarAbertura(duracaoSpray, sinal) {
  const c = contexto();
  if (!c) throw new Error('O navegador não disponibilizou Web Audio.');
  let limite;
  const expirou = new Promise((_, rejeitar) => {
    limite = setTimeout(() => rejeitar(new Error('Tempo esgotado ao preparar o áudio da abertura.')), 8000);
  });
  let ruidoso, tinta;
  try {
    const [, chacoalho, borrifo] = await Promise.race([
      Promise.all([c.resume(), carregar(chacoalharUrl), carregar(sprayUrl)]),
      expirou,
    ]);
    sinal.throwIfAborted();
    if (c.state !== 'running' || !chacoalho || !borrifo) throw new Error('O áudio da abertura não está pronto.');
    const inicio = c.currentTime + 0.08;
    const pintura = inicio + duracaoChacoalho;
    const fim = pintura + duracaoSpray;
    ruidoso = fonteChacoalho(c, chacoalho, inicio);
    const { fonte, ganho } = fonteSpray(c, borrifo, pintura);
    tinta = fonte;
    ganho.gain.setValueAtTime(0.7, fim - 0.05);
    ganho.gain.linearRampToValueAtTime(0, fim);
    tinta.stop(fim);
    sinal.addEventListener('abort', () => {
      ruidoso.disconnect();
      tinta.disconnect();
      ruidoso.stop();
      tinta.stop();
    }, { once: true });
    return () => {
      const saida = c.getOutputTimestamp?.().contextTime;
      return (saida > 0 ? saida : c.currentTime - (c.baseLatency ?? 0)) - inicio;
    };
  } catch (erro) {
    ruidoso?.stop();
    tinta?.stop();
    throw erro;
  } finally {
    clearTimeout(limite);
  }
}

function tocador() {
  if (audio) return audio;
  const c = contexto();
  audio = new Audio();
  audio.preload = 'none';
  audio.src = faixas[estado.faixa].url;
  audio.addEventListener('playing', () => mudar({ tocando: true, carregando: false }));
  audio.addEventListener('waiting', () => mudar({ carregando: true }));
  audio.addEventListener('pause', () => mudar({ tocando: false, carregando: false }));
  audio.addEventListener('ended', () => trocarFaixa(1, true));
  audio.addEventListener('error', () => mudar({ tocando: false, carregando: false }));
  if (c) {
    analisador = c.createAnalyser();
    analisador.fftSize = 64;
    analisador.smoothingTimeConstant = 0.75;
    amostras = new Uint8Array(analisador.frequencyBinCount);
    c.createMediaElementSource(audio).connect(analisador).connect(mestre);
  } else {
    audio.volume = estado.volume;
  }
  return audio;
}

export function tocarOuPausar() {
  contexto()?.resume().catch(() => {});
  const player = tocador();
  if (player.paused) {
    mudar({ carregando: true });
    player.play().catch(() => mudar({ tocando: false, carregando: false }));
  } else {
    player.pause();
  }
}

export function trocarFaixa(passo, continuar = estado.tocando) {
  const faixa = proximaFaixa(estado.faixa, passo);
  mudar({ faixa });
  if (!audio) return;
  audio.src = faixas[faixa].url;
  if (continuar) {
    mudar({ carregando: true });
    audio.play().catch(() => mudar({ tocando: false, carregando: false }));
  }
}

export function definirVolume(valor) {
  const volume = limitarVolume(valor);
  mudar({ volume });
  if (mestre) mestre.gain.setTargetAtTime(volume, ctx.currentTime, 0.03);
  else if (audio) audio.volume = volume;
}

export function definirAberta(aberta) {
  mudar({ aberta });
}

// Bass energy (0..1) of the playing track, for the speaker cones.
export function nivelGrave() {
  if (!analisador || !estado.tocando) return 0;
  analisador.getByteFrequencyData(amostras);
  return (amostras[1] + amostras[2] + amostras[3]) / 765;
}
