# Traço Público — O mapa do que chega

Atlas interativo de seis temas e 41 indicadores públicos: dinheiro municipal, deslocamento, serviços básicos, educação, infraestrutura urbana e renda. O índice reúne os 5.571 municípios, mas a cobertura varia de um indicador para outro; valores ausentes não são preenchidos com zero e não entram nos rankings. Cada dado informa fonte, ano e cobertura. O mapa mostra municípios e agregados territoriais, não a localização de linhas ou serviços.

A arte usa três estilos de grafite vetorial: letras arredondadas na abertura, letreiros angulares nas camadas e tags de marcador na marca e no aviso sobre dados ausentes. Indicadores e legendas mantêm tipografia de leitura.

## Direitos autorais e licença

Este repositório é público para visualização, mas o projeto continua proprietário. A visibilidade pública não transforma o código em código aberto nem concede permissão para copiar, modificar, redistribuir ou explorar comercialmente o código original, a identidade visual, o design ou a documentação. Esses direitos ficam reservados a **Gomes-desenv**; a declaração completa está em [`LICENSE`](./LICENSE).

Essa reserva não substitui nem altera as licenças e os termos de terceiros. Fontes, bibliotecas, músicas, trechos de letras, efeitos sonoros, imagens e dados de origem pública continuam sujeitos às condições de seus respectivos titulares e fontes.

## Navegação

- [Implantação e configuração](#implantação-para-um-site-único)
- [Rodar localmente](#rodar-localmente)
- [Publicação no GitHub Pages](#publicação-no-github-pages)
- [Indicadores e fontes](#indicadores-e-fontes)
- [Atualização das bases](#atualização-das-bases-manutenção-do-projeto)
- [Som](#som)
- [Avaliação de UX/EX no celular](#avaliação-de-uxex-no-celular)
- [Desempenho do cliente](#desempenho-do-cliente)

## Implantação para um site único

O código-fonte fica visível no GitHub, mas continua proprietário e é destinado a uma única implantação do Traço Público. O campo `"private": true` em `package.json` impede a publicação acidental do pacote no npm. A pasta `dist/` é a saída de produção do site, não deve ser usada como fonte de configuração.

- `.env`, `.env.*`, `node_modules/`, `dist/` e `.cache/` ficam ignorados pelo Git. Mantenha essa regra especialmente em um repositório público: ela evita enviar chaves e configurações locais junto com o código. `.env.example` é o modelo sem valores pessoais.
- Para rodar localmente, copie `.env.example` para `.env.local`. `DADOS_GOV_BR_TOKEN` é opcional e serve somente ao comando de manutenção do catálogo; o site não precisa desse token.
- O Pix do site é configurado em variáveis `VITE_PIX_*`. O Vite incorpora esses valores ao JavaScript compilado, então a chave Pix aparece para quem visita o site — use somente o identificador que deseja divulgar. Não use variáveis `VITE_*` para senhas ou credenciais de acesso.
- O nome digitado e os desenhos do muro ficam no armazenamento local do navegador, sem envio ao servidor. Os arquivos em `public/dados/` são os dados públicos usados pelo site; o cache de manutenção em `.cache/` não é necessário na implantação.
- Mantenha os créditos e respeite as licenças das músicas, efeitos, imagens e demais materiais de terceiros. A implantação em um site privado ou único não altera os direitos desses materiais.

Ao abrir, aparece um muro preto de tijolos. Em **Grafitar com som**, a lata primeiro chacoalha, depois aperta o bico e pinta o título letra por letra. A rolagem fica travada até o fim; use **Pular abertura** ou Esc para ir direto ao site. Ao passar o mouse sobre o título, as letras próximas da mesma linha se afastam suavemente. O efeito fica desativado durante a pintura. Ao trocar de camada, faixas de tinta mostram o nome do tema e revelam o mapa. Botões e controles respingam tinta ao clique. Com movimento reduzido ativado no sistema, a abertura e os efeitos são dispensados.

Cada indicador traz a fonte, o ano, quem entra na conta e a cobertura. O botão **O que significa pra noiz?** abre uma explicação em palavras simples, mostra como ler o número, por que ele importa e quais limites respeitar. Também informa a cobertura do ranking, o recorte territorial e a fonte original. No recorte municipal, a leitura contextualiza a posição entre os municípios com dado; a ficha completa traz os demais indicadores da cidade. Para água e deslocamento, o cartão também mostra quantidades absolutas e denominadores.

Na primeira visita, o site pede o seu nome: texto livre, várias palavras, até 100 caracteres (espaços contam), com contador. Ele aparece pichado em branco ao lado da coroa, em três partes (“O site / é nosso / NOME”), com letras altas, retas, com chifres e escorridos, mas legíveis; nomes longos quebram em linhas e o bloco encolhe para caber. Em telas largas, título e conjunto coroa-assinatura dividem a composição do hero; em tablets e celulares, o conjunto passa para uma faixa abaixo do título, sem separar a assinatura da coroa. O nome fica só no `localStorage` deste navegador e pode ser trocado na paleta.

### Oficina do muro

Abra a bolsa de sprays. Arraste a alça superior para ajustar a altura ou use as setas com a alça em foco. No computador, a borda direita também ajusta a largura. No celular, a oficina se recolhe ao escolher a tinta; toque na amostra para voltar às cores.

- **Cores:** dez tintas sólidas e cinco degradês: Brasil, Chamas de fogo, Orgulho LGBTQIA+, Pane neon e Brasa cósmica. Em **Criar cor**, toque nos tons para editar, combine até sete, inverta a ordem, sorteie uma mistura ou remixe um degradê. As oito últimas criações usadas ficam em **Minhas tintas** neste navegador.
- **Pintar o site:** ajuste o raio de 5 a 48 px para pintar ou apagar no título, nome e fundo. Cada letra se completa e escorre ao atingir 70% de cobertura estimada. Para repintar uma letra pronta, aplique outra tinta: a nova cobertura começa do zero. Após as 16 letras, use **Continuar pintando** para manter a arte. **Parar** libera a rolagem no celular. **Nome e muro** permite editar o nome e limpar letras ou fundo. A pintura da página dura até recarregar.
- **Muro livre:** ao clicar, aparece só a parede se montando da esquerda para a direita, tijolo a tijolo. O desenho salvo e as ferramentas aparecem automaticamente no fim. Para adiantar sem pintar, toque na parede ou use **Pular construção** pelo teclado. Ao reabrir, a animação é mais rápida. Com movimento reduzido, a montagem é imediata. Use spray, pincel, borracha e grade de apoio. Em **Assinar**, escolha Pixo, Tag, Bomb ou Bloco, ajuste o tamanho, posicione a prévia por toque, arraste ou setas e confirme em **Fixar assinatura**. É possível desfazer e refazer até 40 ações durante a visita, inclusive a limpeza.

O desenho do **Muro livre** é salvo automaticamente como imagem no IndexedDB deste navegador, sem envio ao servidor. Espere **Salvo neste aparelho** antes de recarregar. Se o armazenamento estiver bloqueado, um aviso informa que o desenho está disponível apenas durante a visita. Fechar o muro retorna à oficina sem apagar a arte.

As barras do mapa e dos gráficos representam os valores publicados; a rolagem nunca interpola nem altera os números. O Panorama mostra os dez maiores valores e a cidade selecionada, os extremos e a mediana municipal, comparações regionais e, quando há mais de um exercício comparável, a série histórica. A ficha e o ranking permitem abrir qualquer um dos 5.571 municípios. A barra de progresso acompanha a camada ativa, e um botão de spray leva de volta ao topo.

Em **Recortar e compartilhar**, escolha celular ou computador, rede e formato. Há Instagram, TikTok, WhatsApp, Facebook, X, LinkedIn e e-mail; cada opção explica a prévia e como concluir o envio. O enquadramento do mapa pode mudar, mas não o território do dado. Cartões e legendas incluem período, universo e fonte oficial. O botão de copiar link mantém município, tema, indicador, ano e recorte Cidade/UF/Brasil; links locais não são apresentados como links públicos. Se o navegador não compartilhar o arquivo, baixe o JPEG e anexe manualmente.

Em **Vozes da cidade**, quatro trechos de músicas aparecem com autorização e crédito ao artista e à faixa: Djonga, Fabio Brazza, Racionais MC's e Emicida. Em telas de pelo menos 1800 × 700 px, eles aparecem em pixação à esquerda do conteúdo e acompanham a rolagem da página inteira. Nas demais, a faixa fica abaixo do título, sem cobrir o mapa. A letra se ajusta ao comprimento do trecho e o painel mantém a mesma altura durante as trocas. Cada palavra recebe a mesma fração da rolagem. A licença dos áudios não substitui a autorização para usar as letras; guarde a autorização e os créditos de cada trecho.

Uma barra lateral enche conforme a rolagem e acompanha a cor da camada ativa. Para adicionar ou atualizar citações autorizadas, preencha `citacoesAutorizadas` em `src/vozes.mjs` com `{ texto, artista, musica, minuto: "m:ss", link }`. O texto, artista e faixa são obrigatórios; minuto e link são opcionais. Quando informado, o minuto deve seguir `m:ss`, o link deve usar HTTPS e o trecho pode ter até 240 caracteres.

## Rodar localmente

Com Node.js 20+ e npm:

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 8000 --strictPort
```

O site fica em http://127.0.0.1:8000/.

`npm run build` gera o site estático em `dist/`; `npm test` valida as fórmulas, a base publicada, a geometria do mapa, os recortes e a oficina. A busca e o atlas público usam somente os arquivos incluídos no próprio site; quem visita não precisa instalar Node, executar comandos nem consultar uma API do IBGE ou do Tesouro. O componente de busca carrega do mesmo domínio a ficha estática da UF escolhida. Usa React, Vite, Motion, D3 Geo e ícones Lucide. A arte vetorial é desenhada no próprio projeto. O spray manual usa canvas: o fundo aloca telas somente nas áreas pintadas, sem criar um nó SVG para cada gota.

Para manter a abertura fluida no celular, a projeção do mapa (D3 Geo) roda no build, pelo módulo virtual `virtual:mapa-projetado` em `vite.config.js`, e não no navegador. O restante do site é montado em segundo plano enquanto a abertura toca. Depois de alterar `vite.config.js`, reinicie o `npm run dev`. Meça o desempenho no build de produção, com o Lighthouse, pois a nota varia entre execuções.

## Publicação no GitHub Pages

O código-fonte fica no repositório público [Gomes-desenv/traco-publico](https://github.com/Gomes-desenv/traco-publico) sob direitos reservados, e a página publicada também é pública: https://gomes-desenv.github.io/traco-publico/. O Pages serve o conteúdo estático da branch `gh-pages`; ela contém os arquivos compilados, não o código-fonte. Para gerar o site com o caminho correto, rode `npm run build:pages`; a saída fica em `dist/`. Publique o conteúdo dessa pasta na raiz da branch `gh-pages`. A execução local continua usando `/`.

O build publicado não usa `.env.local`; assim, valores Pix locais não são incluídos no site. Só configure `VITE_PIX_*` para uma publicação se a chave e os dados associados puderem ser divulgados: o Vite os incorpora aos arquivos que qualquer visitante pode baixar.

## Indicadores e fontes

- **01 / Cadê a grana?** — receitas brutas realizadas do DCA Anexo I-C do [SICONFI / Tesouro Nacional](https://apidatalake.tesouro.gov.br/docs/siconfi/), 2023–2025: repasses correntes da União, FPM, transferências de capital e suas participações. O FPM já está incluído no total das transferências correntes. Valores nominais.
  - O DCA Anexo I-E acrescenta despesas municipais **liquidadas em 2025**: total por habitante e proporção destinada a Legislativo, educação, saúde e saneamento. Liquidação reconhece o direito do credor; não é sinônimo de pagamento. A cobertura segue parcial; ausências não são zero e não entram no ranking. Uma queda superior a 99,9% na receita corrente frente a 2024, junto de despesa liquidada acima de 100 vezes essa receita, é sinalizada para revisão e retirada dos percentuais. Esse critério de qualidade não prova erro, fraude ou irregularidade.
- **02 / Tempo é vida** — [Censo 2022, SIDRA 10330](https://sidra.ibge.gov.br/tabela/10330): tempo habitual só de ida ao trabalho, deslocamento acima de uma e duas horas, meio coletivo e trabalho em outro município. Universo: pessoas ocupadas de 10 anos ou mais, que trabalhavam fora de casa e voltavam ao domicílio ao menos três dias por semana. A pesquisa não soma a volta; não é uma estimativa de linhas de ônibus nem do tempo total diário.
- **03 / O básico é luxo?** — [Censo 2022, SIDRA 9397](https://sidra.ibge.gov.br/tabela/9397), [6894](https://sidra.ibge.gov.br/tabela/6894) e [9541](https://sidra.ibge.gov.br/tabela/9541): esgotamento, fonte principal de água, destino do lixo, moradores sem banheiro e pessoas cujo esgoto vai a vala ou corpo d’água. “Usar a rede como fonte principal” não atesta potabilidade ou regularidade; “não usar a rede” não significa não ter água. A medida de esgotamento não é uma taxa de tratamento.
- **04 / Futuro interrompido** — taxas de rendimento de 2025 do [INEP](https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/indicadores-educacionais/taxas-de-rendimento-escolar), mais alfabetização no Censo 2022, [SIDRA 9542](https://sidra.ibge.gov.br/tabela/9542). Abandono corresponde a matrículas e escolas localizadas no município, não à proporção de todos os jovens residentes que está fora da escola.
- **05 / A rua é de quem?** — pesquisa do entorno do Censo 2022, [SIDRA 10053](https://sidra.ibge.gov.br/tabela/10053): moradores em trechos pesquisados sem calçada, árvore, rampa, bueiro, iluminação ou pavimentação. O universo não equivale a todas as ruas ou a todos os moradores do município. Favelas e comunidades urbanas usam [outra tabela do IBGE](https://sidra.ibge.gov.br/tabela/9884), disponível para uma parcela dos municípios; localidades sem observação permanecem sem dado, nunca com zero imputado.
- **06 / A conta não fecha** — renda domiciliar per capita do Censo 2022, [SIDRA 10295](https://sidra.ibge.gov.br/tabela/10295) e [10296](https://sidra.ibge.gov.br/tabela/10296): mediana, média, faixas até meio e até um quarto do salário mínimo de 2022, inclusive sem rendimento, e razão entre médias de pessoas brancas e pretas/pardas. O corte editorial mínimo para grupos raciais não é um intervalo de confiança oficial.

### Confiabilidade e cobertura real

No snapshot gerado em **25/12/2026**, os 5.571 municípios aparecem no índice e nos 27 arquivos estaduais. Isso não significa que os 41 indicadores tenham dado para todos. A tabela resume quantos municípios têm um valor válido; a cobertura é recalculada quando as bases são atualizadas.

| Dados | Municípios com valor no snapshot | Como interpretar a ausência |
| --- | ---: | --- |
| Transferências correntes e FPM do SICONFI, 2023–2025 | 5.512–5.554 (98,9%–99,7%, conforme indicador e ano) | Declaração ausente ou inválida não vira zero. |
| Transferências de capital do SICONFI, 2023–2025 | 4.889–5.040 (87,8%–90,5%) | Convênios variam por ano e a falta de registro não comprova que não houve obra. |
| Despesas totais, Câmara, educação e saúde do SICONFI, 2025 | 4.848–4.937 (87,0%–88,6%) | Parte dos municípios ainda não tem demonstrativo completo ou válido. |
| Saneamento na despesa municipal do SICONFI, 2025 | 2.943 (52,8%) | Cobertura baixa; além das ausências, água e esgoto podem estar no orçamento de companhias que não são da prefeitura. |
| Censo 2022: deslocamento, serviços básicos, alfabetização, renda e entorno das ruas | 5.570 (99,98%) | Boa Esperança do Norte (MT) foi criada depois da data de referência do Censo; não se inventa um valor para ela. |
| Abandono escolar do INEP, 2025 | 5.564 na taxa do ensino médio e da 1ª série; 5.571 nos anos finais | “Sem dado” pode significar que não havia matrícula para calcular a taxa; não quer dizer abandono zero. |
| Moradores em favelas e comunidades urbanas mapeadas pelo IBGE | 656 (11,8%) | A tabela não traz uma observação para cada município. Ausência não quer dizer população zero. |
| Diferença de renda por raça/cor | 3.502 (62,9%) | Só é calculada quando há pelo menos 500 pessoas estimadas em cada grupo comparado; os demais casos ficam sem valor. |

Os dados do Censo são buscados para município, UF, região e Brasil. As partes que devem somar são conferidas entre esses níveis, com pequena tolerância para arredondamento e pesquisa por amostra; médias e medianas usam o valor oficial publicado para cada território. O INEP fornece taxas municipais e agregadas próprias. No SICONFI, despesas por função só são publicadas quando as partes fecham com o total declarado; função omitida não vira gasto zero. Receitas com queda extrema e incompatibilidade simultânea com a despesa são retiradas dos percentuais e recebem aviso para revisão — isso não prova erro ou irregularidade.

Nos recortes de UF, região e Brasil, os dados sociais usam o valor oficial publicado para aquele território. Os dados fiscais são medianas dos municípios que declararam a informação, nunca o orçamento total do estado ou do país; só são mostradas quando pelo menos 95% dos municípios daquele recorte têm valor. Por isso, despesas de 2025 e transferências de capital podem ficar sem agregado. O projeto oferece dados oficiais rastreáveis e validações do processamento, mas não audita cada declaração na origem nem prova, por si só, a qualidade de um serviço ou a causa de um problema.

O mapa tem 27 UFs, mas seus marcadores destacam as capitais, Santarém e Juazeiro — não uma amostra usada para calcular os indicadores. As cores estaduais sociais vêm de totais publicados para a própria UF, região ou Brasil. Para as métricas fiscais, que são municipais, mostramos a mediana dos municípios declarantes apenas quando pelo menos 95% da UF/região tem dado e identificamos essa mediana como tal. O ranking e o CSV abrangem os 5.571 municípios; valores censitários de 2022 não existem separadamente para Boa Esperança do Norte (MT), município criado depois da data de referência.

A ficha mostra o último ano disponível para cada métrica. Períodos, unidades, universo, denominador, fonte e cobertura acompanham os cartões e o CSV. Uma ausência, um valor excluído por validação e um zero observado são situações distintas. Os dados e comparações descrevem o indicador; não provam, isoladamente, causa, qualidade de serviço ou responsabilidade de uma autoridade.

## Atualização das bases (manutenção do projeto)

Os comandos desta seção são para quem mantém e publica o site, não para o visitante. A busca normal não chama o IBGE, o Tesouro ou um proxy: os arquivos das 27 UFs, o índice nacional e os agregados fazem parte do build.

- `npm run dados` atualiza a população e geografia municipal, os recortes do Censo, INEP, receitas do Tesouro e despesas liquidadas de 2025. As respostas oficiais ficam em `.cache/` e são reaproveitadas em novas execuções.
- Se a API do Tesouro estiver limitando as consultas, `npm run dados -- --cache` reutiliza as respostas fiscais já guardadas em `.cache/`. Não consulta declarações de despesa ainda ausentes; a cobertura parcial aparece no atlas e não vira zero. O comando ainda atualiza o cadastro geográfico/populacional do IBGE.
- `npm run catalogo` é opcional; a navegação e os dados públicos não dependem de uma chave ou de metadados do Portal dados.gov.br.

O índice `public/dados/municipios.json`, os agregados oficiais/medianas em `medianas.json` e `public/dados/uf/*.json` devem ter o mesmo identificador de geração. O plugin de build valida isso e cria uma série numérica lazy por tema. O site funciona sem o endpoint legado `api/siconfi.js`.

### Catálogo dados.gov.br (opcional)

O catálogo exibe metadados do [Portal Brasileiro de Dados Abertos](https://dados.gov.br/dados/conjuntos-dados); não fornece nem atualiza as séries do atlas. `npm run catalogo` é uma tarefa administrativa opcional que requer `DADOS_GOV_BR_TOKEN` no ambiente ou em `.env.local` (ignorado pelo Git). Sem esse catálogo, a busca e os dados publicados continuam funcionando normalmente.

## Som

A caixa de som 3D no canto inferior esquerdo troca de música, pausa e ajusta o volume. No computador, mova o ponteiro sobre ela; no celular, arraste o dedo pela alça, pelo painel azul ou pelos alto-falantes para incliná-la. A rolagem vertical continua funcionando. O botão de abertura libera o áudio mesmo na primeira visita: a pintura só começa depois que os dois efeitos estiverem prontos, e os movimentos seguem o relógio de saída do áudio. Se não for possível preparar o som, é possível tentar novamente, grafitar sem som ou pular. Ao pintar à mão, mover o mouse com força chacoalha a lata. Os áudios incluídos são creditados a alex_jauk, freesound_community, Gr0za, AudioDollar, BombinSound e Vaitsez, sob os termos de origem do [Pixabay](https://pixabay.com/). A licença dos áudios é independente da autorização para usar os trechos das letras; mantenha os créditos e as autorizações pertinentes.

## Avaliação de UX/EX no celular

Avaliação heurística feita em 25/12/2026, não uma pesquisa com usuários. O teste automatizado usou Chrome 128 com toque emulado nos tamanhos 320×568, 360×780, 390×844, 430×932 e paisagem 844×390. Não substitui testes em aparelhos iOS/Android, com leitor de tela ou em rede móvel real.

| Critério | Nota atual (0–100) | Evidência e motivo |
| --- | ---: | --- |
| Layout em telas diferentes | 90 | Nenhuma rolagem horizontal nos cinco tamanhos testados; mapa, painéis e oficina se reorganizam para telas estreitas. |
| Entendimento dos dados | 80 | Indicadores têm explicações simples, fonte e avisos sobre ausência; falta confirmar a clareza com pessoas de diferentes idades e níveis de familiaridade com dados. |
| Facilidade das tarefas principais | 80 | Trocar camada/indicador/região, aproximar o mapa, abrir explicação e compartilhar funcionaram no teste de toque. |
| Alvos de toque | 70 | Botões e seletores principais no celular agora têm pelo menos 44 px de altura. Marcadores e estados desenhados no mapa e os pequenos controles visuais da caixa de som continuam mais difíceis de acertar; busca e seletores oferecem caminhos alternativos. |
| Modais e painéis | 80 | Explicação, compartilhamento, oficina e muro abrem dentro da tela; conteúdo longo rola por dentro do modal/painel. |
| Movimento e animações | 80 | Com “reduzir movimento” ativo, a abertura é dispensada e não restam animações longas em execução no teste. Ainda é preciso avaliar conforto e desempenho em aparelhos reais. |
| **Resultado heurístico** | **80/100** | Média simples dos seis critérios; indicador para orientar melhorias, não uma nota de satisfação de usuários. |

### Metas para a próxima validação

- **Layout:** manter zero rolagem horizontal a partir de 320 px de largura, em retrato e paisagem.
- **Toque:** pelo menos 90% dos controles de uso frequente com área mínima de 44×44 px. Controles gráficos menores devem ter alternativa textual equivalente; acompanhar separadamente mapa e caixa de som.
- **Tarefas:** concluir busca de cidade, troca de tema e indicador, leitura da explicação e abertura do compartilhamento sem zoom manual nem ações escondidas por hover.
- **Compreensão:** testar as explicações dos 41 indicadores com pelo menos cinco pessoas, incluindo alguém que não costuma usar mapas de dados. Meta: 4 de 5 explicam corretamente, com suas palavras, o que o indicador mede e o que a ausência de dado significa.
- **Diálogos:** em 320×568, manter o botão de fechar visível e permitir alcançar o último controle por rolagem interna, sem perder o contexto da página.
- **Movimento:** respeitar a preferência de movimento reduzido em toda animação não essencial; oferecer saída da abertura sem esperar a animação ou ativar áudio.
- **Desempenho:** metas de Core Web Vitals em aparelho real: LCP ≤ 2,5 s, INP ≤ 200 ms e CLS ≤ 0,1. A medição de laboratório abaixo não substitui dados de campo.

## Desempenho do cliente

Medição de laboratório em 25/12/2026, no build de produção servido por `vite preview`, com Chrome 128 headless, viewport de 390×844, CPU 4× mais lenta e rede limitada a 150 KiB/s, com 150 ms de latência. É uma execução automatizada, não um teste em aparelho Android real, Lighthouse ou medição de campo. As notas são avaliações por tópico, não uma nota Lighthouse nem uma média geral.

| Tópico | Nota atual (0–100) | Evidência e limite |
| --- | ---: | --- |
| Carregamento percebido | 92 | LCP de 2,04 s e DOMContentLoaded de 2,01 s nessa execução; LCP ficou abaixo da meta de laboratório de 2,5 s. Uma única execução não comprova o percentil 75 nem o resultado em aparelho real. |
| JavaScript inicial | 88 | A entrada principal tem 55 KB comprimidos, ante cerca de 200 KB antes da divisão (redução de aproximadamente 72%). React e Motion ainda somam cerca de 104 KB comprimidos; oito tarefas longas foram observadas em 16 s no perfil com CPU limitada, então ainda há trabalho a reduzir. |
| Resposta à interação simulada | 92 | O clique de ponteiro simulado em “Pular abertura” levou 88 ms no Event Timing sob o mesmo perfil. É uma interação isolada; não é INP nem uma amostra representativa de usuários. |
| Estabilidade visual | 100 | CLS de 0 nesta execução; precisa ser confirmado em várias sessões e aparelhos. |
| Recuperação de falha | 95 | Ao bloquear o JSON inicial, o site mostrou a mensagem de erro; depois de liberar o arquivo e acionar “Tentar carregar novamente”, o mapa abriu. Foi verificado um caminho de falha e recuperação. |

No build medido, o JSON inicial do mapa tem 422 KB sem compressão e cerca de 145 KB comprimidos, é solicitado em paralelo por um `preload` e apareceu uma vez na lista de recursos do navegador. A projeção geográfica é gerada no build, não no celular. A busca municipal não estava carregada antes de chegar perto da seção; foi carregada ao rolar até ela, e o autocomplete encontrou Curitiba ao digitar o nome. Isso reduz o JavaScript necessário na abertura, mas não elimina a transferência dos dados do mapa.

### Meta para chegar a 98

98 é uma meta de produto, não a nota atual. Antes de atribuí-la por tópico, repetir as medições de laboratório em pelo menos cinco execuções limpas e em Android intermediário real; comprovar LCP de campo ≤ 1,8 s, INP ≤ 150 ms e CLS ≤ 0,05 no percentil 75 com uma amostra real representativa; manter a entrada JavaScript ≤ 60 KiB comprimidos; eliminar tarefas longas depois da abertura; e validar busca, explicações, controles de toque e movimento reduzido com pessoas e leitor de tela. Até essa validação, a avaliação heurística móvel permanece em 80/100 e os resultados sintéticos acima não devem ser apresentados como experiência comprovada de usuários.
