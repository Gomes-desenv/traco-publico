export const fiscalYears = [2025, 2024, 2023];
export const censoYear = 2022;
export const salarioMinimo2022 = 1212;
export const fiscalAccounts = {
  union: 'RO1.7.1.0.00.0.0', fpm: 'RO1.7.1.1.51.0.0',
  capital: 'RO2.4.1.0.00.0.0', currentRevenue: 'RO1.0.0.0.00.0.0',
};
// DCA Anexo I-E function codes (Portaria MOG 42/1999).
export const spendingFunctions = {
  legislativo: '01', administracao: '04', seguranca: '06', assistencia: '08', previdencia: '09', saude: '10',
  educacao: '12', cultura: '13', urbanismo: '15', habitacao: '16', saneamento: '17', ambiental: '18',
  transporte: '26', desporto: '27', encargos: '28',
};
const inepBase = 'https://download.inep.gov.br/informacoes_estatisticas/indicadores_educacionais';
export const inepYear = 2025;
export const inepColumns = { abandonoMedio: '3_CAT_MED', abandono1a: '3_CAT_MED_01', abandonoFinais: '3_CAT_FUN_AF' };
const sidra = 'https://sidra.ibge.gov.br/tabela';
export const sources = {
  fiscal: 'https://apidatalake.tesouro.gov.br/docs/siconfi/',
  fiscalApi: 'https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca',
  censo: 'https://www.ibge.gov.br/estatisticas/sociais/populacao/22827-censo-demografico-2022.html',
  tempo: `${sidra}/10330`,
  basico: `${sidra}/9397`,
  futuro: 'https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/indicadores-educacionais/taxas-de-rendimento-escolar',
  rua: `${sidra}/10053`,
  renda: `${sidra}/10295`,
  geometry: 'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF',
  siconfiEntes: 'https://apidatalake.tesouro.gov.br/ords/siconfi/tt/entes',
  ibgeMunicipios: 'https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado',
  ibgeCentroides: 'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR/metadados?intrarregiao=municipio',
  ibgePopulacao: 'https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/-1/variaveis/9324?localidades=N6[all]',
  ibgePopulacaoDocs: 'https://sidra.ibge.gov.br/tabela/6579',
  catalogo: 'https://dados.gov.br/dados/conjuntos-dados',
  inepMunicipios: `${inepBase}/${inepYear}/tx_rend_municipios_${inepYear}.zip`,
  inepUfs: `${inepBase}/${inepYear}/tx_rend_brasil_regioes_ufs_${inepYear}.zip`,
};
const locale = 'pt-BR';
const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const centavos = new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL' });
const total = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 2 });
const share = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
function percentual(valor) {
  if (valor > 0 && valor < 0.0005) return '<0,05%';
  if (valor < 1 && valor >= 0.9995) return '>99,95%';
  return share.format(valor);
}
const count = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
const times = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// "1 em cada 9" reads faster than 11,1%; above 30% tenths read better ("4 em cada 10").
export function emCada(valor) {
  if (!(valor > 0) || valor >= 0.95) return null;
  if (valor >= 0.3) return `${Math.round(valor * 10)} em cada 10`;
  const n = Math.round(1 / valor);
  return n <= 1000 ? `1 em cada ${count.format(n)}` : null;
}
// Subject + verb with agreement: "1 em cada 9 trabalhadores leva", "4 em cada 10 moradores vivem", "0,4% dos alunos abandonaram".
function quem(valor, grupo, singular, plural) {
  const parte = emCada(valor);
  if (parte) return `Cerca de ${parte} ${grupo} ${parte.startsWith('1 em') ? singular : plural}`;
  return `${percentual(valor)} ${grupo.startsWith('pessoas') ? 'das' : 'dos'} ${grupo} ${plural}`;
}
const reais = (valor) => valor > 0 && valor < 0.01 ? '< R$ 0,01' : (valor < 1 ? centavos : currency).format(valor);
const pessoas = (valor) => `${count.format(valor)} ${valor === 1 ? 'pessoa' : 'pessoas'}`;
const deCada100 = (valor) => `${valor > 0 && valor < 0.0001 ? 'menos de R$ 0,01' : `R$ ${times.format(valor * 100)}`} de cada R$ 100`;

const censo = { source: 'IBGE · Censo 2022', year: censoYear };
const inep = { source: `INEP · Taxas de rendimento ${inepYear}`, year: inepYear, link: sources.futuro };

export const layers = {
  fiscal: {
    number: '01', name: 'Cadê a grana?', source: 'Tesouro Nacional · SICONFI', question: 'Pra onde vai o dinheiro da prefeitura?',
    metrics: [
      { id: 'perCapita', label: 'Repasse da União', title: 'Transferências correntes da União por habitante', unit: 'currency',
        note: 'Total de transferências correntes da União (DCA Anexo I-C) dividido pela população do município. Não é um pagamento individual.',
        frase: (v) => `A União repassou o equivalente a ${reais(v)} por morador ao município.`,
        explain: { simple: "Na prática, mostra quanto do repasse federal pra manter os serviços caberia a cada morador, se a gente dividisse o total por igual. Não é dinheiro que cada pessoa recebeu.", what: 'Quanto dinheiro federal para custeio a prefeitura recebeu para cada morador no ano.', read: 'Cidades menores podem ter um valor por morador maior: um fundo federal é dividido por faixas de população.', why: 'Ajuda a entender o quanto a prefeitura depende de dinheiro federal para manter os serviços.' } },
      { id: 'gastoPc', label: 'Gasto por morador', title: 'Despesa municipal liquidada por habitante', unit: 'currency',
        note: 'Despesas liquidadas no ano (DCA Anexo I-E), sem as intraorçamentárias, divididas pela população declarada pelo município.',
        frase: (v) => `O município reconheceu despesas de ${reais(v)} por morador no ano.`,
        explain: { simple: "A prefeitura anotou contas que tinha que pagar naquele ano. O valor é dividido pelo número de moradores só para comparar cidades; não é dinheiro que cada pessoa recebeu, e a conta pode ainda não ter sido paga.", what: 'Na liquidação, o município verifica o direito do credor a receber. O pagamento pode ocorrer depois.', read: 'Não é dinheiro entregue ao morador nem uma medida da qualidade dos serviços.', why: 'Permite comparar os orçamentos de cidades de tamanhos diferentes.' } },
      { id: 'camaraPc', label: 'Legislativo por pessoa', title: 'Despesa liquidada do Legislativo por habitante', unit: 'currency',
        note: 'Despesa liquidada na função 01 – Legislativo (Câmara e, onde existe, Tribunal de Contas do Município) dividida pela população.',
        frase: (v) => `O Legislativo municipal registrou ${reais(v)} por morador no ano.`,
        explain: { simple: "Mostra quanto foi registrado pra manter a Câmara de Vereadores, dividido pelo número de moradores só pra comparar cidades. Ninguém recebe esse dinheiro.", what: 'Quanto custa manter a Câmara de Vereadores para cada morador: salários de vereadores e assessores, prédio e verbas de gabinete.', read: "Compare com cidades parecidas. Em São Paulo e no Rio, também entram os gastos do órgão que fiscaliza as contas da prefeitura.", why: 'Ajuda a comparar o custo da Câmara entre cidades de tamanhos diferentes.' } },
      { id: 'educacaoShare', label: '% em educação', title: 'Educação na despesa municipal liquidada', unit: 'share',
        note: 'Função 12 – Educação sobre a despesa total liquidada. Não é o cálculo do piso constitucional de 25%, que usa só impostos e transferências.',
        frase: (v) => `${deCada100(v)} da despesa liquidada foram classificados na função educação.`,
        explain: { simple: "Pensa em cada R$ 100 de despesas que a prefeitura registrou: aqui vemos quanto foi pra educação. Isso, sozinho, não diz se a escola recebeu o que precisa.", what: 'A parcela da despesa liquidada classificada na função Educação.', read: "A lei manda a prefeitura gastar um mínimo com educação, mas usa outro cálculo. Esse número não mostra se a regra foi cumprida.", why: 'Ajuda a ver que parte das despesas registradas foi para educação; não diz se as escolas receberam o suficiente.' } },
      { id: 'saudeShare', label: '% em saúde', title: 'Saúde na despesa municipal liquidada', unit: 'share',
        note: 'Função 10 – Saúde sobre a despesa total liquidada. Não é o cálculo do piso constitucional de 15%, que usa só impostos e transferências.',
        frase: (v) => `${deCada100(v)} da despesa liquidada foram classificados na função saúde.`,
        explain: { simple: "De cada R$ 100 em despesas registradas pela prefeitura, mostra quanto foi pra saúde. Não diz se o atendimento é bom ou ruim.", what: 'A parcela da despesa liquidada classificada na função Saúde.', read: "O dinheiro pode vir de vários lugares. Esse número não mostra quantas pessoas conseguiram atendimento nem se foram bem atendidas.", why: 'Ajuda a ver que parte das despesas da prefeitura foi registrada como saúde; não mostra se o atendimento melhorou.' } },
      { id: 'saneamentoShare', label: '% em saneamento', title: 'Saneamento na despesa municipal liquidada', unit: 'share',
        note: 'Função 17 – Saneamento sobre a despesa total liquidada. Perto de zero é comum quando água e esgoto são de uma companhia estadual, que não entra no orçamento da prefeitura.',
        frase: (v) => `${deCada100(v)} da despesa liquidada foram classificados na função saneamento.`,
        explain: { simple: "De cada R$ 100 que a prefeitura registrou como gasto, mostra quanto foi pra água e esgoto. Se uma companhia do estado ou particular cuida disso, a conta pode não aparecer aqui.", what: 'A parcela da despesa liquidada classificada na função Saneamento.', read: 'Gastos com água e esgoto pagos por uma companhia estadual ou privada podem não aparecer na conta da prefeitura.', why: 'Ajuda a ver o que a prefeitura registrou como saneamento, mas não mostra todos os gastos com água e esgoto na cidade.' } },
      { id: 'unionShare', label: 'Peso da União', title: 'Transferências da União na receita corrente', unit: 'share',
        note: 'De cada R$ 100 da receita corrente bruta municipal, quantos vieram de transferências correntes da União.',
        frase: (v) => `${deCada100(v)} da receita corrente municipal vieram da União.`,
        explain: { simple: "A cada R$ 100 que a prefeitura declarou pra manter os serviços do dia a dia, mostra quanto veio do governo federal.", what: 'De toda a receita corrente declarada, quanto veio de transferências da União.', read: 'Não mostra quanto a prefeitura arrecada com os próprios impostos nem se consegue manter os serviços sem ajuda federal.', why: 'Ajuda a entender o peso dos repasses federais no dinheiro da prefeitura.' } },
      { id: 'union', label: 'Total da União', title: 'Transferências correntes da União', unit: 'total',
        note: 'Receita bruta de transferências correntes da União declarada pelo município ao Tesouro.',
        frase: (v) => `A União transferiu ${formatValue(v, 'total')} para o custeio da prefeitura.`,
        explain: { simple: "É o total que a prefeitura declarou ter recebido do governo federal pra manter os serviços do dia a dia. Não é valor por morador.", what: 'A soma declarada das transferências correntes da União recebidas pelo município.', read: 'Cidades grandes costumam receber mais no total. Para comparar cidades de tamanhos diferentes, escolha “Repasse da União”, que divide pelo número de moradores.', why: 'Mostra o tamanho do repasse federal recebido pela prefeitura naquele ano.' } },
      { id: 'fpm', label: 'Só o FPM', title: 'Fundo de Participação dos Municípios', unit: 'total',
        note: 'Parcela do total federal que veio pelo Fundo de Participação dos Municípios.',
        frase: (v) => `O FPM levou ${formatValue(v, 'total')} para a prefeitura.`,
        explain: { simple: "Mostra quanto do dinheiro federal veio pelo Fundo de Participação dos Municípios (FPM). Esse valor já está dentro de Total da União; não é dinheiro extra.", what: 'Transferência constitucional da União repartida entre os municípios.', read: 'A lei divide esse dinheiro por regras que levam em conta a população; capitais têm uma regra própria.', why: 'Ajuda a entender quanto do repasse federal veio por esse fundo.' } },
      { id: 'capital', label: 'Investimento federal', title: 'Transferências de capital da União', unit: 'total',
        note: 'Receitas de capital transferidas pela União e suas entidades. Não estão em “Total da União”, que mostra só transferências correntes.',
        frase: (v) => `${formatValue(v, 'total')} vieram da União para obras e equipamentos.`,
        explain: { simple: "É a grana que a prefeitura recebeu do governo federal pra investir em obras ou equipamentos. Não é a verba que mantém os serviços funcionando todo dia.", what: 'Dinheiro federal para investimento: obras, equipamentos e convênios.', read: 'Muda bastante de um ano para outro. Um valor baixo pode apenas significar que a prefeitura não recebeu repasse para obra ou equipamento naquele ano.', why: 'Mostra quanto dinheiro federal chegou para investimento naquele ano.' } },
      { id: 'fpmShare', label: 'Peso do FPM', title: 'Participação do FPM nas transferências correntes da União', unit: 'share',
        note: 'De cada R$ 100 em transferências correntes da União, quantos vieram do FPM.',
        frase: (v) => `${deCada100(v)} dos repasses correntes da União vieram pelo FPM.`,
        explain: { simple: "De cada R$ 100 que a União mandou pra a prefeitura manter serviços, mostra quanto veio do FPM (Fundo de Participação dos Municípios). É parte do total, não dinheiro extra.", what: 'Dos repasses federais correntes, quanto veio pelo FPM.', read: "Se a parte do FPM é alta, mais grana vem de um fundo dividido por regras. Se é baixa, pode vir mais dinheiro de programas que só podem ser usados em áreas como saúde.", why: 'Ajuda a entender se o repasse vem de uma divisão geral ou de programas com uso definido.' } },
    ],
  },
  tempo: {
    number: '02', name: 'Tempo é vida', ...censo, question: 'Quanto da sua vida fica no trajeto?',
    metrics: [
      { id: 'mais1h', label: '+1h até o trabalho', title: 'Levam mais de 1 hora para chegar ao trabalho', unit: 'share', lowerIsBetter: true,
        note: 'Tempo habitual só de ida ao trabalho principal. O percentual usa o total pesquisado, não só quem declarou a duração.',
        frase: (v) => `${quem(v, 'trabalhadores', 'leva', 'levam')} mais de 1 hora só para chegar ao trabalho.`,
        explain: { simple: "Mostra que parte das pessoas pesquisadas leva mais de 1 hora só no caminho de ida pra o trabalho. A volta não entra nessa conta.", what: 'Quanto dos trabalhadores pesquisados gasta mais de uma hora só para ir de casa ao trabalho.', read: "Aqui só conta o caminho de ida. A volta fica de fora.", why: 'Tempo no trajeto é tempo fora de casa, do estudo, do descanso e dos filhos.' } },
      { id: 'mais2h', label: '+2h até o trabalho', title: 'Levam mais de 2 horas para chegar ao trabalho', unit: 'share', lowerIsBetter: true,
        note: 'Tempo habitual na ida ao trabalho principal. Não mede o tempo de volta.',
        frase: (v) => `${quem(v, 'trabalhadores', 'passa', 'passam')} mais de 2 horas só na ida para o trabalho.`,
        explain: { simple: "Mostra que parte das pessoas pesquisadas leva mais de 2 horas só na ida pra o trabalho. O caminho de volta pode demorar diferente.", what: 'A parcela que enfrenta mais de duas horas só no caminho de ida.', read: 'A duração da volta pode ser diferente.', why: 'Mostra o peso do deslocamento na rotina de quem trabalha longe de casa.' } },
      { id: 'coletivo', label: 'Transporte coletivo', title: 'Vão ao trabalho de ônibus, van, BRT, trem ou metrô', unit: 'share',
        note: 'Meio principal do trajeto: ônibus, van ou similar, BRT, trem ou metrô. Inclui transporte privado coletivo.',
        frase: (v) => `${quem(v, 'trabalhadores', 'usa', 'usam')} transporte coletivo para trabalhar.`,
        explain: { simple: "Mostra que parte das pessoas pesquisadas vai principalmente de ônibus, van, ônibus rápido (BRT), trem ou metrô para o trabalho. Não diz se o serviço é bom ou ruim.", what: 'Quanto dos trabalhadores usa principalmente transporte coletivo para chegar ao trabalho.', read: 'Não é bom nem ruim por si: depende da qualidade e da oferta do serviço.', why: 'Mostra quantas pessoas sentem na pele cada corte de linha ou aumento de tarifa.' } },
      { id: 'pessoas1h', label: 'Pessoas +1h', title: 'Pessoas que levam mais de 1 hora para chegar ao trabalho', unit: 'number', lowerIsBetter: true,
        note: 'Contagem estimada pela amostra do Censo: trabalhadores que gastam mais de 1 hora só na ida.',
        frase: (v) => `${pessoas(v)} passam mais de 1 hora só na ida para o trabalho.`,
        explain: { simple: "É uma estimativa de quantas pessoas levam mais de 1 hora só pra ir ao trabalho. Cidade grande pode ter mais gente nessa situação mesmo com uma porcentagem menor.", what: 'O número de pessoas, não o percentual, que gastam mais de uma hora na ida.', read: 'Cidades grandes somam mais gente. Para comparar, use “+1h até o trabalho”.', why: 'Transforma o percentual em gente: é o tamanho real do problema.' } },
      { id: 'outraCidade', label: 'Trabalham fora', title: 'Trabalham em outro município', unit: 'share',
        note: 'Trabalhadores cujo local de trabalho fica em outro município brasileiro.',
        frase: (v) => `${quem(v, 'trabalhadores', 'cruza', 'cruzam')} o limite municipal para trabalhar.`,
        explain: { simple: "Mostra que parte das pessoas que trabalham mora numa cidade e trabalha em outra. Em cidades vizinhas, isso pode fazer parte da rotina.", what: 'Quanto dos moradores que trabalham têm local de trabalho em outro município.', read: 'Um percentual alto também pode acontecer quando cidades próximas dividem empregos, escolas e serviços.', why: 'Mostra onde moradores cruzam limites municipais para chegar ao trabalho.' } },
    ],
  },
  basico: {
    number: '03', name: 'O básico é luxo?', ...censo, source: 'IBGE · Censo 2022', question: 'O básico chega na sua casa?',
    metrics: [
      { id: 'aguaRede', label: 'Água da rede', title: 'Moradores que usam a rede geral como principal fonte de água', unit: 'share',
        note: 'Mede a fonte principal no domicílio, não a potabilidade nem a regularidade do serviço. Outras fontes incluem poços e nascentes.',
        frase: (v) => `${percentual(v)} dos moradores usam principalmente a rede geral de água.`,
        explain: { simple: "Mostra que parte das pessoas usa água encanada da rede pública como principal fonte em casa. Não garante que a água esteja boa pra beber ou chegue todo dia.", what: 'Moradores que declararam ligação à rede e uso dela como fonte principal de água.', read: "Ter cano ligado não quer dizer que a casa use essa água como principal. E usar outra fonte não quer dizer que a pessoa esteja sem água.", why: 'Distingue o uso real da rede de outras formas de abastecimento.' } },
      { id: 'esgotoPrecario', label: 'Esgoto precário', title: 'Moradores sem rede de esgoto ou pluvial nem fossa séptica ou filtro', unit: 'share', lowerIsBetter: true,
        note: 'Soma fossa rudimentar, vala, corpo d’água, outras formas e ausência de banheiro e sanitário. Não mede tratamento de esgoto.',
        frase: (v) => `${quem(v, 'moradores', 'vive', 'vivem')} sem essas formas de esgotamento em casa.`,
        explain: { simple: "Mostra que parte das pessoas mora em casa onde o esgoto não vai para a rede pública nem para um sistema da própria casa, como uma fossa que ajuda a tratar o esgoto. Indica para onde vai, não se foi tratado.", what: 'A parcela das pessoas cujo esgoto não vai para a rede nem para fossa séptica.', read: "Menos pessoas nessa situação é melhor. O dado veio do que os moradores responderam no Censo, não de uma visita para conferir cada casa.", why: "Esgoto jogado na rua ou no rio suja a água e pode espalhar doenças, principalmente para as crianças." } },
      { id: 'semRede', label: 'Outra fonte de água', title: 'Moradores cuja fonte principal de água não é a rede geral', unit: 'share', neutral: true,
        note: 'Forma principal de abastecimento diferente da rede geral: poço, nascente, cisterna, carro-pipa, rio ou açude. Em área rural, poço pode ser solução adequada.',
        frase: (v) => `${quem(v, 'moradores', 'não tem', 'não têm')} a rede pública como fonte principal de água.`,
        explain: { simple: "Mostra que parte das pessoas usa poço, nascente, cisterna ou carro-pipa em vez da rede pública. Isso não quer dizer, por si só, que falte água ou que ela não seja segura.", what: 'Quantas pessoas não usam a rede geral como fonte principal de água.', read: 'Inclui quem tem ligação, mas usa principalmente outra fonte.', why: "Ajuda a mostrar outras maneiras de conseguir água, sem dizer que ela é boa ou ruim." } },
      { id: 'lixo', label: 'Lixo sem coleta', title: 'Moradores em domicílios sem coleta de lixo', unit: 'share', lowerIsBetter: true,
        note: 'Destino do lixo: queimado ou enterrado na propriedade, jogado em terreno baldio, encosta ou área pública, ou outro destino sem coleta.',
        frase: (v) => `${quem(v, 'moradores', 'vive', 'vivem')} em domicílios sem coleta de lixo.`,
        explain: { simple: "Mostra que parte das pessoas mora em casa sem coleta de lixo. Onde há coleta, esse número não diz quantas vezes ela passa nem se o serviço funciona bem.", what: 'A parcela das pessoas em domicílios cujo lixo não é recolhido por serviço de coleta.', read: "Conta os diferentes jeitos que o lixo fica sem coleta, conforme as pessoas responderam no Censo.", why: "Ajuda a ver onde falta o serviço de coleta de lixo." } },
      { id: 'valaRio', label: 'Esgoto no rio', title: 'Pessoas com esgoto jogado em vala, rio, lago ou mar', unit: 'number', lowerIsBetter: true,
        note: 'Moradores de domicílios cujo esgoto vai para vala ou direto para rio, lago, córrego ou mar.',
        frase: (v) => `${pessoas(v)} ${v === 1 ? 'vive' : 'vivem'} com esgoto destinado a valas ou corpos d’água.`,
        explain: { simple: "Conta quantas pessoas moram em casas onde o esgoto vai pra vala ou direto pra rio, lago, córrego ou mar. É quantidade de gente, não porcentagem.", what: 'Quantas pessoas vivem em casas cujo esgoto corre a céu aberto ou cai direto em rios.', read: 'Contagem de pessoas: cidades grandes somam mais. Aqui, quanto menor, melhor.', why: 'É o esgoto que chega à praia, ao rio onde se pesca e à rua onde as crianças brincam.' } },
      { id: 'semBanheiro', label: 'Sem banheiro', title: 'Pessoas em casas sem banheiro nem sanitário', unit: 'number', lowerIsBetter: true,
        note: 'Moradores de domicílios sem banheiro de uso exclusivo e sem sanitário ou buraco para dejeções.',
        frase: (v) => `${pessoas(v)} ${v === 1 ? 'vive' : 'vivem'} em casas sem banheiro nem sanitário.`,
        explain: { simple: "Conta quantas pessoas vivem em casas sem banheiro nem sanitário. É número de pessoas; cidades maiores podem ter mais.", what: 'Quantas pessoas não têm nenhum banheiro ou sanitário em casa.', read: 'Contagem de pessoas. Aqui, quanto menor, melhor.', why: 'É o retrato mais cru da falta do básico em pleno século 21.' } },
      { id: 'aguaRio', label: 'Água de rio', title: 'Pessoas que tiram água de rio, açude, lago ou igarapé', unit: 'number', lowerIsBetter: true,
        note: 'Moradores cuja forma principal de abastecimento é rio, açude, córrego, lago ou igarapé.',
        frase: (v) => `${pessoas(v)} ${v === 1 ? 'usa' : 'usam'} principalmente água de rio, açude, córrego, lago ou igarapé.`,
        explain: { simple: "Conta quantas pessoas usam principalmente água tirada direto de rio, açude, lago, córrego ou igarapé. O dado não diz se a água é tratada.", what: 'Quantas pessoas pegam a água de casa direto de rios, açudes ou igarapés.', read: 'Contagem de pessoas. Aqui, quanto menor, melhor.', why: 'Água sem tratamento é porta de entrada para doenças, e a seca leva embora a única fonte.' } },
    ],
  },
  futuro: {
    number: '04', name: 'Futuro interrompido', ...inep, question: 'Quem fica pelo caminho na escola?',
    metrics: [
      { id: 'abandonoMedio', label: 'Abandono no médio', title: 'Taxa de abandono no ensino médio', unit: 'share', lowerIsBetter: true,
        note: `Alunos do ensino médio (redes pública e privada) que deixaram de frequentar a escola durante o ano letivo de ${inepYear}.`,
        frase: (v) => `${quem(v, 'alunos do ensino médio', 'deixou', 'deixaram')} a escola durante o ano letivo.`,
        explain: { simple: "Mostra que parte dos alunos do ensino médio parou de frequentar a escola naquele ano. Não conta todos os jovens que moram na cidade.", what: 'A parcela dos estudantes do ensino médio que abandonou a escola antes do fim do ano.', read: 'Abandono não é reprovação nem a quantidade de jovens que está fora da escola.', why: 'Mostra em que locais é preciso investigar as dificuldades de permanecer na escola.' } },
      { id: 'abandono1a', label: '1ª série do médio', title: 'Abandono na 1ª série do ensino médio', unit: 'share', lowerIsBetter: true,
        note: `Alunos da 1ª série do ensino médio que deixaram de frequentar a escola durante o ano letivo de ${inepYear}. Em cidades pequenas, poucas turmas fazem o número oscilar.`,
        frase: (v) => `${quem(v, 'alunos da 1ª série do médio', 'abandonou', 'abandonaram')} a escola durante o ano.`,
        explain: { simple: "Mostra que parte dos alunos da 1ª série do ensino médio parou de frequentar a escola naquele ano. Com poucas turmas, a porcentagem pode oscilar bastante.", what: 'O abandono no primeiro ano do ensino médio, a série onde ele costuma ser maior.', read: 'Aqui, quanto menor, melhor. Cidades com poucas turmas podem ter números extremos.', why: 'É a passagem mais frágil da vida escolar: muda a escola, chega o primeiro emprego.' } },
      { id: 'naoAlfa', label: 'Não alfabetizados', title: 'Pessoas de 15 anos ou mais que não sabem ler e escrever', unit: 'share', lowerIsBetter: true, year: censoYear, source: 'IBGE · Censo 2022', link: `${sidra}/9542`,
        note: 'Pessoas de 15 anos ou mais que declararam não saber ler e escrever um bilhete simples.',
        frase: (v) => `${quem(v, 'pessoas com 15 anos ou mais', 'não sabe', 'não sabem')} ler nem escrever.`,
        explain: { simple: "Mostra que parte dos moradores com 15 anos ou mais respondeu na entrevista do Censo que não sabia ler e escrever um bilhete simples. Foi uma resposta da pessoa, não uma prova.", what: 'A parcela dos jovens e adultos que não sabe ler e escrever um bilhete simples.', read: 'A pergunta do Censo foi se a pessoa sabia ler e escrever um bilhete simples; não foi aplicada uma prova.', why: 'Saber ler ajuda a procurar trabalho, entender um remédio e cuidar da própria vida.' } },
      { id: 'abandonoFinais', label: 'Abandono 6º ao 9º', title: 'Abandono nos anos finais do ensino fundamental', unit: 'share', lowerIsBetter: true,
        note: `Alunos do 6º ao 9º ano que deixaram de frequentar a escola durante o ano letivo de ${inepYear}.`,
        frase: (v) => `${quem(v, 'alunos do 6º ao 9º ano', 'abandonou', 'abandonaram')} a escola durante o ano.`,
        explain: { simple: "Mostra que parte dos alunos do 6º ao 9º ano parou de frequentar a escola naquele ano. Não representa todos os jovens da cidade que estão fora da escola.", what: 'O abandono entre o 6º e o 9º ano, ainda na idade da escola obrigatória.', read: 'Aqui, quanto menor, melhor. O dado conta matrículas em escolas do município, não todos os jovens que moram nele.', why: 'Entender onde isso acontece ajuda a apoiar os alunos antes que parem de estudar.' } },
      { id: 'naoAlfaN', label: 'Pessoas sem ler', title: 'Pessoas de 15 anos ou mais não alfabetizadas', unit: 'number', lowerIsBetter: true, year: censoYear, source: 'IBGE · Censo 2022', link: `${sidra}/9542`,
        note: 'Contagem de pessoas de 15 anos ou mais que declararam não saber ler e escrever.',
        frase: (v) => `${pessoas(v)} com 15 anos ou mais não sabem ler nem escrever.`,
        explain: { simple: "Conta quantas pessoas com 15 anos ou mais disseram na entrevista do Censo que não sabem ler e escrever. Cidade maior pode ter mais pessoas nessa situação.", what: 'O número de jovens e adultos que não sabe ler e escrever.', read: 'Contagem de pessoas: cidades grandes somam mais. Aqui, quanto menor, melhor.', why: 'Mostra quantas pessoas podem precisar de aulas para aprender a ler e escrever.' } },
    ],
  },
  rua: {
    number: '05', name: 'A rua é de quem?', ...censo, question: 'Como é a rua de quem mora aqui?',
    metrics: [
      { id: 'semCalcada', label: 'Sem calçada', title: 'Moradores em ruas sem calçada', unit: 'share', lowerIsBetter: true,
        note: 'Pesquisa do entorno dos domicílios do Censo 2022, feita nas áreas urbanas com quadras: moradores cuja face de quadra não tem calçada.',
        frase: (v) => `${percentual(v)} dos moradores dos setores pesquisados vivem em trechos sem calçada.`,
        explain: { simple: "Mostra que parte dos moradores pesquisados vive em trecho de rua sem calçada. O Censo olhou o entorno das casas em áreas urbanas, não todas as ruas da cidade.", what: 'A parcela das pessoas que mora em trechos de rua sem calçada.', read: "O número vale só para áreas urbanas pesquisadas perto das casas; não quer dizer que essa parte de todas as ruas esteja sem calçada.", why: 'Ajuda a mapear diferenças no acesso a calçadas.' } },
      { id: 'semArvore', label: 'Sem árvore', title: 'Moradores em ruas sem nenhuma árvore', unit: 'share', lowerIsBetter: true,
        note: 'Moradores cuja face de quadra não tem nenhuma árvore, segundo a pesquisa do entorno do Censo 2022.',
        frase: (v) => `${quem(v, 'moradores', 'mora', 'moram')} numa rua sem nenhuma árvore.`,
        explain: { simple: "Mostra que parte dos moradores pesquisados vive em trecho de rua sem árvore. Não mede a sombra dentro de casa nem todas as árvores da cidade.", what: 'A parcela das pessoas que mora em trechos pesquisados sem nenhuma árvore.', read: 'O levantamento observa o trecho da rua; não mede temperatura nem sombra dentro das casas.', why: 'Ajuda a ver quais ruas têm menos árvores.' } },
      { id: 'semRampa', label: 'Sem rampa', title: 'Moradores em ruas sem rampa para cadeira de rodas', unit: 'share', lowerIsBetter: true,
        note: 'Moradores cuja face de quadra não tem rampa de acessibilidade, segundo a pesquisa do entorno do Censo 2022.',
        frase: (v) => `${percentual(v)} dos moradores pesquisados vivem em trechos sem rampa.`,
        explain: { simple: "Mostra que parte dos moradores pesquisados vive em trecho sem rampa na calçada pra cadeira de rodas. O dado olha a rua, não as necessidades de cada pessoa.", what: 'A parcela das pessoas que mora em trechos pesquisados sem rampa de acessibilidade.', read: 'O levantamento observa o trecho da rua; não avalia a condição individual dos moradores.', why: 'Ajuda a encontrar ruas que dificultam a passagem de quem usa cadeira de rodas ou tem dificuldade para caminhar.' } },
      { id: 'semBueiro', label: 'Sem bueiro', title: 'Moradores em ruas sem bueiro ou boca de lobo', unit: 'share', lowerIsBetter: true,
        note: 'Moradores cuja face de quadra não tem bueiro ou boca de lobo, segundo a pesquisa do entorno do Censo 2022.',
        frase: (v) => `${percentual(v)} dos moradores dos setores pesquisados vivem em trechos sem bueiro.`,
        explain: { simple: "Mostra que parte dos moradores pesquisados vive em trecho sem bueiro ou boca de lobo. Não mede toda a drenagem nem prevê enchente.", what: 'Moradores em trechos sem bueiro ou boca de lobo.', read: 'Não mede toda a rede de drenagem nem o risco de enchente.', why: "Ajuda a encontrar trechos sem bueiro, por onde a água da chuva entra para escoar." } },
      { id: 'semIluminacao', label: 'Sem iluminação', title: 'Moradores em ruas sem iluminação pública', unit: 'share', lowerIsBetter: true,
        note: 'Moradores cuja face de quadra não tem iluminação pública, segundo a pesquisa do entorno do Censo 2022.',
        frase: (v) => `${percentual(v)} dos moradores pesquisados vivem em trechos sem iluminação pública.`,
        explain: { simple: "Mostra que parte dos moradores pesquisados vive em trecho sem iluminação pública. Não mede criminalidade nem sensação de segurança.", what: 'A parcela das pessoas que mora em trechos pesquisados sem iluminação pública.', read: 'O indicador não mede criminalidade nem a percepção de segurança.', why: "Ajuda a ver quais ruas ficam sem iluminação pública." } },
      { id: 'semPavimento', label: 'Sem pavimentação', title: 'Moradores em ruas sem pavimentação', unit: 'share', lowerIsBetter: true,
        note: 'Moradores cuja face de quadra não tem nenhum tipo de pavimentação, segundo a pesquisa do entorno do Censo 2022.',
        frase: (v) => `${percentual(v)} dos moradores pesquisados vivem em trechos sem pavimentação.`,
        explain: { simple: "Mostra que parte dos moradores pesquisados vive em trecho sem calçamento, asfalto ou outro piso firme. O levantamento não olha todas as ruas.", what: 'A parcela das pessoas que mora em trechos pesquisados sem pavimentação.', read: "O levantamento olha só o pedaço da rua perto das casas. Não diz se carros, ônibus ou ambulâncias conseguem passar.", why: "Ajuda a comparar os trechos pesquisados que têm piso firme com os que não têm." } },
      { id: 'favela', label: 'Em favelas', title: 'Moradores de favelas e comunidades urbanas', unit: 'share',
        note: 'População em Favelas e Comunidades Urbanas delimitadas pelo IBGE sobre a população recenseada. Ausência na tabela não vira zero.',
        frase: (v) => `${quem(v, 'moradores', 'vive', 'vivem')} em favelas e comunidades urbanas.`,
        explain: { simple: "Mostra que parte da população mora nas áreas que o IBGE, órgão que faz o Censo, mapeou como favelas e comunidades urbanas. Esse nome identifica as áreas do levantamento, não julga quem mora nelas. Sem dado não quer dizer zero.", what: 'Quantas pessoas moram em áreas que o IBGE classifica como Favelas e Comunidades Urbanas.', read: 'O IBGE usa esse nome para as áreas mapeadas; não é um julgamento sobre quem mora lá. Se não há dado, isso não quer dizer que não exista população.', why: 'Conta quantas pessoas vivem nessas áreas, mas não diz como é a moradia de cada pessoa.' } },
      { id: 'favelaN', label: 'Pessoas em favelas', title: 'Pessoas vivendo em favelas e comunidades urbanas', unit: 'number',
        note: 'Contagem da população recenseada em Favelas e Comunidades Urbanas.',
        frase: (v) => `${pessoas(v)} vivem em favelas e comunidades urbanas.`,
        explain: { simple: "Conta quantas pessoas vivem nas áreas que o IBGE, órgão que faz o Censo, mapeou como favelas e comunidades urbanas. Não descreve cada casa nem a condição de cada morador.", what: 'O número de pessoas recenseadas em Favelas e Comunidades Urbanas delimitadas pelo IBGE.', read: "Se falta informação na tabela, isso não quer dizer que não more ninguém nessas áreas.", why: 'Dimensiona a população mapeada nessas áreas; não descreve condições individuais de moradia.' } },
    ],
  },
  renda: {
    number: '06', name: 'A conta não fecha', ...censo, question: 'Quanto sobra no fim do mês?',
    metrics: [
      { id: 'ateMeio', label: 'Até ½ salário', title: 'Vivem com até meio salário mínimo por pessoa', unit: 'share', lowerIsBetter: true,
        note: `Rendimento domiciliar per capita de até ½ salário mínimo de 2022 (R$ ${salarioMinimo2022 / 2}), contando quem não tem rendimento.`,
        frase: (v) => `${quem(v, 'moradores', 'vive', 'vivem')} com até R$ ${salarioMinimo2022 / 2} por mês (meio salário mínimo de 2022).`,
        explain: { simple: "Mostra que parte das pessoas mora em casa onde o dinheiro do mês, dividido entre todos, dá no máximo meio salário mínimo de 2022 por pessoa. Quem não teve renda também entra.", what: 'A parcela das pessoas em casas onde a renda, dividida por todos os moradores, não passa de meio salário mínimo.', read: 'O limite usa o salário mínimo de 2022, o mesmo ano dos dados; quem não teve renda também entra.', why: 'Com meio salário por pessoa, a conta de luz, o gás e a comida disputam o mesmo dinheiro.' } },
      { id: 'mediana', label: 'Renda do meio', title: 'Renda domiciliar per capita mediana', unit: 'currency',
        note: 'Pelo menos metade das pessoas vive com até este valor por mês, por pessoa (reais de 2022).',
        frase: (v) => `Metade dos moradores vive com até ${reais(v)} por pessoa por mês.`,
        explain: { simple: "É a renda que fica no meio: metade das pessoas recebe até esse valor por mês, por pessoa, e a outra metade recebe pelo menos isso. Não é a média.", what: 'O valor central da distribuição da renda mensal por pessoa.', read: 'Ao contrário da média, esse valor não sobe tanto quando poucas pessoas têm rendas muito altas.', why: 'Ajuda a entender quanto cabe a cada pessoa na metade de menor renda.' } },
      { id: 'gapRaca', label: 'Brancos × negros', title: 'Renda média de brancos ÷ renda média de pretos e pardos', unit: 'ratio',
        note: 'Média per capita das pessoas brancas dividida pela média ponderada das pretas e pardas. Só exibimos com pelo menos 500 pessoas estimadas em cada uma das três categorias.',
        frase: (v) => `Para cada R$ 1 de renda média de pretos e pardos, a média de brancos é ${centavos.format(v)}.`,
        explain: { simple: "Compara a renda média por pessoa de brancos com a de pretos e pardos na mesma cidade. Se der 2, a média dos brancos é o dobro. Sozinho, o número não explica a causa.", what: 'Quantas vezes a renda média das pessoas brancas é maior que a das pessoas pretas e pardas na mesma cidade.', read: '1,00× quer dizer que as médias são iguais; 2,00× quer dizer que a média de pessoas brancas é o dobro. O número não mostra a causa da diferença.', why: 'Mostra que a desigualdade de renda no Brasil também tem cor.' } },
      { id: 'ateQuarto', label: 'Até ¼ de salário', title: 'Vivem com até ¼ de salário mínimo por pessoa', unit: 'share', lowerIsBetter: true,
        note: `Rendimento domiciliar per capita de até ¼ do salário mínimo de 2022 (R$ ${salarioMinimo2022 / 4}), contando quem não tem rendimento.`,
        frase: (v) => `${quem(v, 'moradores', 'vive', 'vivem')} com até R$ ${salarioMinimo2022 / 4} por mês.`,
        explain: { simple: "Mostra que parte das pessoas vive em casa onde o dinheiro do mês, dividido entre todos, dá no máximo um quarto do salário mínimo de 2022 por pessoa. Quem não teve renda também entra.", what: 'A parcela das pessoas com até um quarto de salário mínimo por pessoa da casa.', read: 'O limite usa o salário mínimo de 2022, o mesmo ano dos dados; quem não teve renda também entra.', why: 'Com R$ 10 por dia, uma refeição completa já estoura o orçamento.' } },
      { id: 'media', label: 'Renda média', title: 'Renda domiciliar per capita média', unit: 'currency',
        note: 'Soma de todos os rendimentos dividida por todos os moradores (reais de 2022). É puxada para cima pelos mais ricos.',
        frase: (v) => `A renda média é de ${reais(v)} por pessoa por mês.`,
        explain: { simple: "Soma a renda que as famílias declararam e divide pelo número de moradores, como se todo mundo recebesse partes iguais. Quem ganha muito pode puxar a média pra cima; compare com a renda do meio.", what: 'A renda total da cidade dividida igualmente entre todos os moradores.', read: "Compare com a renda do meio. Se a média fica bem acima, algumas pessoas com renda alta podem estar puxando o número para cima.", why: 'Ajuda a perceber se poucas rendas altas estão puxando o resultado para cima.' } },
    ],
  },
};

// Spending, transfers, transit mode and favelas are not good or bad in themselves, so their rankings stay neutral.
for (const item of layers.fiscal.metrics) item.neutral = true;
for (const id of ['coletivo', 'outraCidade']) layers.tempo.metrics.find((item) => item.id === id).neutral = true;
for (const id of ['favela', 'favelaN']) layers.rua.metrics.find((item) => item.id === id).neutral = true;
layers.renda.metrics.find((item) => item.id === 'gapRaca').neutral = true;
const tabelas = {
  aguaRede: 6894, semRede: 6894, aguaRio: 6894, lixo: 9541, favela: 9884, favelaN: 9884, ateMeio: 10296, ateQuarto: 10296,
};
const despesas = new Set(['gastoPc', 'camaraPc', 'educacaoShare', 'saudeShare', 'saneamentoShare']);
for (const [key, config] of Object.entries(layers)) {
  for (const item of config.metrics) {
    item.source ??= config.source;
    item.link ??= tabelas[item.id] ? `${sidra}/${tabelas[item.id]}` : config.link ?? sources[key];
    if (key === 'fiscal') {
      item.source = `Tesouro · SICONFI · DCA ${despesas.has(item.id) ? 'I-E' : 'I-C'}`;
      if (despesas.has(item.id)) item.year = fiscalYears[0];
    }
    if (item.link.startsWith(sidra)) item.source = `IBGE · Censo · SIDRA ${item.link.split('/').at(-1)}`;
    if (item.id === 'favela') item.source += ' / 9514';
    if (key !== 'fiscal') item.year ??= config.year;
  }
}

export const periodsFor = (layer, metric) => layer === 'fiscal' && !metric.year ? fiscalYears : [metric.year];

export function universo(layer, metric) {
  if (layer === 'fiscal') return despesas.has(metric.id)
    ? 'Contas que a prefeitura registrou como devidas naquele ano. Não entram repasses entre órgãos da própria prefeitura, e a conta pode ainda não ter sido paga.'
    : 'Dinheiro que a prefeitura declarou ter recebido naquele ano.';
  if (layer === 'tempo') return 'Pessoas com 10 anos ou mais que trabalhavam fora de casa e voltavam pelo menos 3 dias por semana. O tempo é só de ida.';
  if (layer === 'basico') return 'Pessoas que moravam em casas ocupadas no Censo de 2022.';
  if (layer === 'futuro') return metric.year === censoYear
    ? 'Pessoas com 15 anos ou mais, conforme responderam no Censo de 2022.'
    : 'Alunos de escolas públicas e particulares registradas na cidade, não só quem mora nela.';
  if (layer === 'rua') return metric.id.startsWith('favela')
    ? 'Pessoas que o IBGE contou nas áreas que mapeou como favelas e comunidades urbanas.'
    : 'Moradores das ruas pesquisadas perto das casas. O Censo não passou por todas as ruas; quem não respondeu continua no total.';
  return 'Renda mensal da casa dividida pelo número de moradores, em valores de 2022.';
}

const fiscalCalc = {
  gastoPc: (d) => ratio(d?.gasto?.total, d?.gasto?.populacao),
  camaraPc: (d) => ratio(d?.gasto?.legislativo, d?.gasto?.populacao),
  educacaoShare: (d) => ratio(d?.gasto?.educacao, d?.gasto?.total),
  saudeShare: (d) => ratio(d?.gasto?.saude, d?.gasto?.total),
  saneamentoShare: (d) => ratio(d?.gasto?.saneamento, d?.gasto?.total),
  perCapita: (d) => ratio(d?.union, d?.population),
  fpmShare: (d) => ratio(d?.fpm, d?.union),
  unionShare: (d) => ratio(d?.union, d?.currentRevenue),
};

// Works the same for a municipality, a UF, a region or Brazil: all share one shape.
export function getValue(place, layer, metric, year) {
  if (metric.year && year != null && year !== metric.year) return null;
  let value;
  if (layer === 'fiscal') {
    const data = place?.fiscal?.[year];
    value = Object.hasOwn(fiscalCalc, metric.id) ? fiscalCalc[metric.id](data) : data?.[metric.id];
  } else value = place?.[layer]?.[metric.id];
  return Number.isFinite(value) && value >= 0 && (metric.unit !== 'share' || value <= 1) ? value : null;
}

function ratio(numerator, denominator) {
  return Number.isFinite(numerator) && Number.isFinite(denominator) && denominator > 0 ? numerator / denominator : null;
}

export function fraseDe(metric, value, bases) {
  if (value == null) return 'Sem dado não é zero. É uma pergunta sem resposta.';
  if (bases?.agua && ['aguaRede', 'semRede'].includes(metric.id)) {
    const grupo = metric.id === 'aguaRede' ? bases.rede : bases.agua - bases.rede;
    return `${numeroGrupo(grupo, bases.agua)} ${metric.id === 'aguaRede' ? 'usam principalmente a rede geral de água' : 'usam outra fonte principal de água'}.`;
  }
  if (metric.id === 'mais1h' && bases?.tempo > 0 && Number.isFinite(bases.pessoas1h)) {
    return `${numeroGrupo(bases.pessoas1h, bases.tempo)} levam mais de uma hora só na ida ao trabalho.`;
  }
  return metric.frase(value);
}

const numeroGrupo = (n, total) => `${count.format(n)} de ${count.format(total)} pessoas`;

export function rankCities(cities, sort, search) {
  const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');
  const query = normalize(search.trim());
  const uf = /^[a-z]{2}$/.test(query) && cities.some((item) => item.uf.toLowerCase() === query);
  return cities.filter((city) => uf ? city.uf.toLowerCase() === query : normalize(`${city.name} ${city.uf}`).includes(query)).sort((a, b) => {
    const alphabetical = a.name.localeCompare(b.name, 'pt-BR');
    if (sort === 'name') return alphabetical;
    if (a.value == null || b.value == null) return Number(a.value == null) - Number(b.value == null) || alphabetical;
    return (sort === 'asc' ? a.value - b.value : b.value - a.value) || alphabetical;
  });
}

export function formatValue(value, unit, exact = false) {
  if (value == null) return 'Sem dados';
  if (unit === 'total') return exact || value < 1 ? centavos.format(value) : `R$ ${total.format(value)}`;
  if (unit === 'currency') return exact ? centavos.format(value) : reais(value);
  if (unit === 'ratio') return `${times.format(value)}×`;
  return unit === 'share' ? percentual(value) : count.format(value);
}

const maracana = 78838;
export function describe(value, rows, metric) {
  if (value == null) return [];
  const ranked = rows.filter((row) => row.value != null).map((row) => row.value).sort((a, b) => b - a);
  const position = ranked.findIndex((item) => item === value) + 1;
  const middle = ranked.length % 2 ? ranked[(ranked.length - 1) / 2] : (ranked[ranked.length / 2 - 1] + ranked[ranked.length / 2]) / 2;
  const facts = [];
  if (ranked.length > 1) {
    if (position) facts.push(`${count.format(position)}º maior valor entre ${count.format(ranked.length)} cidades com dado`);
    const gap = middle ? value / middle - 1 : value;
    if (middle ? Math.abs(gap) < 0.03 : value === 0) facts.push('praticamente na mediana do recorte');
    else facts.push(`${gap > 0 ? 'acima' : 'abaixo'} da mediana do recorte (${formatValue(middle, metric.unit)})`);
  }
  if (metric.unit === 'share' && !metric.neutral && emCada(value)) facts.push(`≈ ${emCada(value)}`);
  if (metric.unit === 'number' && value >= maracana / 2) facts.push(`≈ ${total.format(value / maracana)} Maracanãs lotados`);
  return facts;
}
