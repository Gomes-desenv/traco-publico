import React, { useEffect, useState } from 'react';
import { ArrowUpRight, MapPin, Share2 } from 'lucide-react';
import { anoPopulacao, catalogo, resumo } from 'virtual:mapa-projetado';
import { consultarMunicipio } from './aovivo.mjs';
import { formatValue, getValue, layers, periodsFor, sources } from './indicadores.mjs';
import { regioes } from './mapa.mjs';
import { Busca } from './busca.jsx';
import './consulta.css';

const numero = (valor) => formatValue(valor, 'number');

function Ficha({ cidade, abrir }) {
  return <article className="consulta-ficha">
    <header className="consulta-ficha-cabeca">
      <div>
        <h3><MapPin size={18}/> {cidade.name} <span>· {cidade.uf} · {regioes[cidade.uf]}</span></h3>
        <p>{cidade.populacao ? `${numero(cidade.populacao)} habitantes (estimativa IBGE ${anoPopulacao})` : 'População indisponível'}</p>
      </div>
      <button className="text-button" onClick={() => abrir(cidade)}>Ver no mapa <ArrowUpRight size={14}/></button>
    </header>
    <div className="consulta-camadas">
      {Object.entries(layers).map(([camada, config]) => <section key={camada} className={`consulta-camada ${camada}`}>
        <h4><span>{config.number}</span> {config.name}</h4>
        <dl>{config.metrics.map((metrica, indice) => {
          const anos = periodsFor(camada, metrica);
          const ano = anos.find((p) => getValue(cidade, camada, metrica, p) != null) ?? anos[0];
          const valor = getValue(cidade, camada, metrica, ano);
          const chave = `${camada}/${metrica.id}/${ano}`;
          const uf = resumo.grupos[cidade.uf][chave]?.[0];
          const br = resumo.grupos.BR[chave]?.[0];
          const alerta = camada === 'fiscal' ? cidade.fiscal[ano]?.alerta : null;
          const format = (v) => formatValue(v, metrica.unit);
          return <div key={chave} className="consulta-item">
            <dt>{metrica.label} <em>{ano}</em></dt>
            <dd>
              <button className="text-button" onClick={() => abrir(cidade, camada, indice, ano)}
                aria-label={`Explorar ${metrica.title} em ${cidade.name}, ${ano}: ${format(valor)}`}>
                <strong>{format(valor)}</strong> <ArrowUpRight size={14}/>
              </button>
              {valor != null && <button className="consulta-share" aria-label={`Compartilhar ${metrica.label} de ${cidade.name}`}
                onClick={() => abrir(cidade, camada, indice, ano, true)}><Share2 size={16}/></button>}
              <small>Medianas · {cidade.uf}: {format(uf)} · BR: {format(br)}</small>
              {alerta && <small className="alerta-dado">{alerta}</small>}
            </dd>
          </div>;
        })}</dl>
      </section>)}
    </div>
    <p className="consulta-legenda">Medianas dos municípios com dado no mesmo ano, não totais da UF ou do Brasil. Sem dados não é zero.</p>
  </article>;
}

export default function Consulta({ itens, abrir }) {
  const [item, escolher] = useState(null);
  const [cidade, setCidade] = useState(null);
  const [erro, setErro] = useState(false);
  const [tentativa, repetir] = useState(0);
  useEffect(() => {
    if (!item) return;
    let atual = true;
    setErro(false);
    consultarMunicipio(item.id, item.uf, resumo.gerado).then((dados) => {
      if (atual) setCidade(dados);
    }, () => { if (atual) setErro(true); });
    return () => { atual = false; };
  }, [item, tentativa]);
  return <section className="wrap consulta" aria-labelledby="consulta-titulo">
    <div className="atlas-kicker"><span>03 / QUALQUER MUNICÍPIO</span><span>BASE DE {new Date(resumo.gerado).toLocaleDateString('pt-BR')}</span></div>
    <div className="consulta-cabeca">
      <h2 id="consulta-titulo">Procure sua cidade entre os {numero(itens.length)} municípios</h2>
      <p>Veja os seis temas lado a lado. Cada número traz o ano do último dado disponível. Toque no valor para entender a medida ou na seta de compartilhar para criar um cartão.</p>
    </div>
    <Busca itens={itens} escolher={escolher} rotulo="Nome do município"/>
    <div className="consulta-status" role="status">
      {erro ? <>Não foi possível abrir a ficha de {item.name}. <button className="text-button" onClick={() => repetir(tentativa + 1)}>Tentar novamente</button></>
        : item && (cidade?.id === item.id ? `Ficha de ${item.name} · ${item.uf}` : `Carregando a ficha de ${item.name}…`)}
    </div>
    {cidade && cidade.id === item?.id && <Ficha cidade={cidade} abrir={abrir}/>}
    {catalogo?.conjuntos?.length > 0 && <details className="consulta-catalogo"><summary>Portal Brasileiro de Dados Abertos</summary>
      <ul>{catalogo.conjuntos.map((registro) => <li key={registro.link}><a href={registro.link} target="_blank" rel="noreferrer">{registro.titulo}</a></li>)}</ul>
    </details>}
    <p className="consulta-fontes">Fontes: {['censo', 'ibgePopulacaoDocs', 'fiscal', 'futuro'].map((key, i) =>
      <a key={key} href={sources[key]} target="_blank" rel="noreferrer">{['IBGE · Censo', 'IBGE · População', 'Tesouro · SICONFI', 'INEP'][i]} <ArrowUpRight size={12}/></a>)}</p>
  </section>;
}
