import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { chave, configurado, copiaECola, qr } from 'virtual:pix';

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const campo = Object.assign(document.createElement('textarea'), { value: texto });
    document.body.append(campo);
    campo.select();
    document.execCommand('copy');
    campo.remove();
  }
}

export default function Apoio() {
  const [copiado, setCopiado] = useState(null);
  if (!configurado) return null;

  async function copiarItem(qual, texto) {
    await copiar(texto);
    setCopiado(qual);
    setTimeout(() => setCopiado((atual) => (atual === qual ? null : atual)), 2500);
  }
  const botao = (qual, rotulo, texto) => <button className="apoio-copiar" onClick={() => copiarItem(qual, texto)}>
    {copiado === qual ? <Check size={14}/> : <Copy size={14}/>} {copiado === qual ? 'Copiado!' : rotulo}
  </button>;
  return <section className="apoio" aria-labelledby="apoio-titulo">
    <img src={qr} width="132" height="132" alt="QR Code Pix para apoiar o Traço Público"/>
    <div>
      <h2 id="apoio-titulo">Apoie com Pix</h2>
      <p>O Traço Público é gratuito. Qualquer valor ajuda a pagar domínio e hospedagem e a criar novos projetos gratuitos com dados abertos.</p>
      <p className="apoio-chave">Chave (e-mail): <strong>{chave}</strong></p>
      <div className="apoio-acoes">{botao('chave', 'Copiar chave', chave)}{botao('codigo', 'Pix copia e cola', copiaECola)}</div>
      <span className="sr-only" role="status">{copiado ? 'Copiado para a área de transferência.' : ''}</span>
    </div>
  </section>;
}
