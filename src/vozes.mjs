const trechos = [
  {
    artista: 'Traço Público',
    musica: 'Frase original',
    texto: 'O dado é de todo mundo. A pergunta também.',
  },
  {
    artista: 'Traço Público',
    musica: 'Frase original',
    texto: 'Sem dado não quer dizer sem problema.',
  },
  {
    artista: 'Traço Público',
    musica: 'Frase original',
    texto: 'O mapa mostra o território. Não substitui a vida.',
  },
  {
    artista: 'Traço Público',
    musica: 'Frase original',
    texto: 'Compartilhar também é abrir os dados.',
  },
];

export const frasesOriginais = trechos.map(({ texto }) => texto);

// Inclua apenas trechos para os quais existe licença ou autorização de uso.
// Formato: { texto, artista, musica, minuto: 'm:ss', link }
export const citacoesAutorizadas = [
  {
    artista: 'Djonga',
    musica: 'Hoje Não',
    texto: 'Boné Nike tampando o olho, que é pra não enxergarem as feridas da nossa alma.',
  },
  {
    artista: 'Fabio Brazza',
    musica: 'Meritocracia',
    texto: `É um problema de princípio, não um problema político
Vai culpar o pobre por ser pobre e ter o mínimo
E achar que o privilégio de alguns poucos é legítimo
E o rico fica ainda mais rico
E o pobre continua ao ciclo.`,
  },
  {
    artista: "Racionais MC's",
    musica: 'Vida Loka, Pt. 2',
    texto: `O seu enterro foi dramático como um blues antigo
Mas de estilo, me perdoe, de bandido
Tempo pra pensar, quer parar? Que cê quer?
Viver pouco como um rei ou muito como um zé?`,
  },
  {
    artista: 'Emicida',
    musica: 'Cê Lá Faz Ideia?',
    texto: `Nossas crianças sonham que quando crescer vai ter cabelo liso
Sem debater, fato
Que a fama da minha cor fecha mais portas que zelador de orfanato
Cê sabe o quanto é comum, dizer que preto é ladrão
Antes memo de a gente saber o que é um
`,
  },
];

const limiteCitacao = 240;

export function validarCitacao(citacao) {
  const erros = [];
  if (!citacao?.texto?.trim()) erros.push('texto vazio');
  else if (Array.from(citacao.texto).length > limiteCitacao) erros.push(`texto acima de ${limiteCitacao} caracteres`);
  if (!citacao?.artista?.trim()) erros.push('artista ausente');
  if (!citacao?.musica?.trim()) erros.push('música ausente');
  if (citacao?.minuto != null && !/^\d{1,2}:[0-5]\d$/u.test(citacao.minuto)) erros.push('minuto deve ser m:ss');
  if (citacao?.link != null && !/^https:\/\//u.test(citacao.link)) erros.push('link deve usar https');
  return erros;
}

export function montarVozes(citacoes = citacoesAutorizadas) {
  if (!citacoes.length) return trechos;
  citacoes.forEach((citacao, index) => {
    const erros = validarCitacao(citacao);
    if (erros.length) throw new Error(`Citação ${index + 1} inválida: ${erros.join(', ')}`);
  });
  return citacoes;
}

export const vozes = montarVozes();

export function palavrasDaVoz({ texto }) {
  return texto.trim().split(/\s+/u);
}

function sequenciar(lista) {
  return lista.flatMap((voz, frase) => palavrasDaVoz(voz).map((_, palavra) => ({ frase, palavra })));
}

const sequencia = sequenciar(vozes);

export function palavraEmDestaque(progresso, lista = vozes) {
  const passos = lista === vozes ? sequencia : sequenciar(lista);
  const indice = Math.floor(Math.max(0, progresso) * passos.length);
  return passos[Math.min(indice, passos.length - 1)];
}
