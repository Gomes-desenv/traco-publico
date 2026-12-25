import { useSyncExternalStore } from 'react';

const chave = 'traco-publico:nome';
const ouvintes = new Set();
let memoria;

export const limiteNome = 100;

// While typing: any text, spaces included, up to 100 characters (code points); line breaks and control chars are dropped.
export function limitarNome(texto) {
  return Array.from(String(texto ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, ' ')).slice(0, limiteNome).join('');
}

// On save: same limit, without spaces at the ends or repeated spaces.
export function normalizarNome(texto) {
  return limitarNome(limitarNome(texto).trim().replace(/\s+/gu, ' '));
}

// null = never answered; '' = chose to skip.
export function lerNome() {
  if (memoria !== undefined) return memoria;
  try {
    const salvo = localStorage.getItem(chave);
    memoria = salvo == null ? null : normalizarNome(salvo);
  } catch {
    memoria = null;
  }
  return memoria;
}

export function salvarNome(texto) {
  memoria = normalizarNome(texto);
  try {
    localStorage.setItem(chave, memoria);
  } catch {
    // Private mode or blocked storage: keep the name for this visit only.
  }
  ouvintes.forEach((ouvir) => ouvir());
  return memoria;
}

function assinar(ouvir) {
  ouvintes.add(ouvir);
  return () => ouvintes.delete(ouvir);
}

export function useNome() {
  return useSyncExternalStore(assinar, lerNome, () => null);
}
