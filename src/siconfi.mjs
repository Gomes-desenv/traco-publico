import { fiscalAccounts } from './indicadores.mjs';

// Reduces the DCA Anexo I-C rows of one municipality/year to the fields the site uses.
export function resumirDca(linhas) {
  const brutas = linhas.filter((linha) => linha.coluna === 'Receitas Brutas Realizadas' && linha.rotulo === 'Padrão');
  if (!brutas.length) return null;
  return {
    population: brutas[0].populacao ?? null,
    ...Object.fromEntries(Object.entries(fiscalAccounts).map(([chave, conta]) => [chave, brutas.find((linha) => linha.cod_conta === conta)?.valor ?? null])),
  };
}
