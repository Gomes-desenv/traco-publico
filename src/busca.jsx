import React, { useId, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { buscarMunicipios } from './aovivo.mjs';
import { formatValue } from './indicadores.mjs';
import './consulta.css';

const numero = (valor) => formatValue(valor, 'number');

export function Busca({ itens, escolher, rotulo }) {
  const [termo, setTermo] = useState('');
  const [ativo, setAtivo] = useState(0);
  const [aberta, setAberta] = useState(false);
  const id = useId();
  const resultados = useMemo(() => buscarMunicipios(itens, termo), [itens, termo]);
  const mostrar = aberta && !!termo.trim();
  function selecionar(item) {
    escolher(item);
    setAberta(false);
    setTermo('');
    setAtivo(0);
  }
  return <div className="consulta-busca">
    <Search size={18} aria-hidden="true"/>
    <input type="search" role="combobox" aria-label={rotulo} autoComplete="off" placeholder="Busque sua cidade"
      aria-expanded={mostrar && resultados.length > 0} aria-controls={mostrar && resultados.length ? id : undefined} aria-autocomplete="list"
      aria-activedescendant={mostrar && resultados.length ? `${id}-${ativo}` : undefined}
      value={termo} onFocus={() => setAberta(true)} onBlur={() => setAberta(false)}
      onChange={(event) => { setTermo(event.target.value); setAtivo(0); setAberta(true); }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setAberta(false);
        if (!resultados.length) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          setAberta(true);
          setAtivo((ativo + (event.key === 'ArrowDown' ? 1 : -1) + resultados.length) % resultados.length);
        } else if (mostrar && event.key === 'Enter') {
          event.preventDefault();
          selecionar(resultados[ativo]);
        }
      }}/>
    {mostrar && (resultados.length ? <ul id={id} role="listbox" className="consulta-lista" aria-label="Municípios encontrados">
      {resultados.map((item, i) => <li key={item.id} id={`${id}-${i}`} role="option" aria-selected={i === ativo}
        onMouseDown={(event) => event.preventDefault()} onClick={() => selecionar(item)} onMouseEnter={() => setAtivo(i)}>
        <b>{item.name}</b> <span>{item.uf}</span> <small>{item.populacao ? `${numero(item.populacao)} hab.` : ''}</small>
      </li>)}
    </ul> : <span className="consulta-lista" role="status">Nenhum município encontrado. Tente só o nome.</span>)}
  </div>;
}
