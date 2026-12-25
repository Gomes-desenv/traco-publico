import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import { projectBrazil } from './src/mapa.mjs';
import { getValue, layers, periodsFor } from './src/indicadores.mjs';
import QRCode from 'qrcode';
import { proxySiconfi } from './api/siconfi.js';
import { brCode } from './src/pix.mjs';

const lerJson = (arquivo) => JSON.parse(readFileSync(new URL(arquivo, import.meta.url)));

// Projecting the IBGE borders costs ~400 ms on a throttled phone; do it once at build time instead.
function mapaProjetado() {
  const id = 'virtual:mapa-projetado';
  const prefixo = 'virtual:serie-';
  const camadas = Object.keys(layers);
  const cache = new Map();
  const compactar = (valor) => `JSON.parse(${JSON.stringify(JSON.stringify(valor))})`;
  let comando = 'serve';
  let base = '/';
  const metricModule = (fonte) => {
    if (!fonte.startsWith(prefixo)) return null;
    const [camada, metrica] = fonte.slice(prefixo.length).split('-', 2);
    return layers[camada]?.metrics.some((item) => item.id === metrica) ? { camada, metrica } : null;
  };
  return {
    name: 'mapa-projetado',
    configResolved(config) {
      comando = config.command;
      base = config.base;
    },
    resolveId(fonte) {
      return fonte === id || metricModule(fonte) ? `\0${fonte}` : null;
    },
    load(modulo) {
      if (modulo !== `\0${id}` && !metricModule(modulo.slice(1))) return null;
      const ler = (arquivo) => {
        const path = new URL(arquivo, import.meta.url).pathname;
        this.addWatchFile(path);
        if (!cache.has(path)) cache.set(path, lerJson(arquivo));
        return cache.get(path);
      };
      const indice = ler('./public/dados/municipios.json');
      if (modulo !== `\0${id}`) {
        // Each metric is its own lazy national series, so a phone only fetches the data it displays.
        const { camada, metrica } = metricModule(modulo.slice(1));
        const metric = layers[camada].metrics.find((item) => item.id === metrica);
        const cidades = new Map();
        for (const uf of new Set(indice.itens.map((item) => item[2]))) {
          const dados = ler(`./public/dados/uf/${uf}.json`);
          if (dados.gerado !== indice.gerado) throw new Error(`Versões diferentes para ${uf} e o índice.`);
          for (const cidade of dados.cidades) {
            if (cidade.uf !== uf || cidades.has(cidade.id)) throw new Error(`Cadastro inválido: ${cidade.id}`);
            cidades.set(cidade.id, cidade);
          }
        }
        const lista = indice.itens.map(([codigo, nome, uf]) => {
          const cidade = cidades.get(codigo);
          if (cidade?.name !== nome || cidade.uf !== uf) throw new Error(`Município sem ficha: ${codigo}`);
          return cidade;
        });
        const colunas = Object.fromEntries(periodsFor(camada, metric).map((ano) =>
          [`${metric.id}/${ano}`, lista.map((cidade) => getValue(cidade, camada, metric, ano))]));
        if (camada === 'basico' && ['aguaRede', 'semRede'].includes(metric.id)) {
          colunas.agua = lista.map((cidade) => cidade.bases?.agua);
          colunas.rede = lista.map((cidade) => cidade.bases?.rede);
        }
        if (camada === 'tempo' && metric.id === 'mais1h') {
          colunas.tempo = lista.map((cidade) => cidade.bases?.tempo);
          colunas['pessoas1h/2022'] = lista.map((cidade) => cidade.tempo?.pessoas1h);
        }
        return `export default ${compactar(colunas)};`;
      }
      const resumo = ler('./public/dados/medianas.json');
      if (!resumo.territorios || resumo.gerado !== indice.gerado) throw new Error('Base territorial incompatível.');
      const { projection, paths } = projectBrazil(ler('./src/data/brasil.json'));
      const itens = indice.itens.map(([codigo, nome, uf, lon, lat, pop]) => [
        codigo, nome, uf, pop, ...(lon == null ? [null, null] : projection([lon, lat]).map((valor) => Math.round(valor * 10) / 10)),
      ]);
      const catalogo = './public/dados/catalogo.json';
      const dados = {
        paths,
        indice: itens,
        destaques: ler('./src/data/cidades.json').map((cidade) => cidade.id),
        anoPopulacao: indice.anos.populacao,
        resumo,
        catalogo: existsSync(new URL(catalogo, import.meta.url)) ? ler(catalogo) : null,
      };
      const carregamento = `export const carregar = {${camadas.map((key) => `${key}: {${layers[key].metrics.map(({ id: metrica }) =>
          `${metrica}: () => import('${prefixo}${key}-${metrica}')`).join(',')}}`).join(',')}};`;
      if (comando === 'build') {
        const arquivo = this.emitFile({ type: 'asset', name: 'mapa-inicial.json', source: JSON.stringify(dados) });
        return `export let paths, indice, destaques, anoPopulacao, resumo, catalogo;
          ${carregamento}
          export async function carregarMapa() {
            const resposta = await fetch(import.meta.ROLLUP_FILE_URL_${arquivo});
            if (!resposta.ok) throw new Error(\`Não foi possível carregar os dados iniciais (HTTP \${resposta.status}).\`);
            const dados = await resposta.json();
            ({ paths, indice, destaques, anoPopulacao, resumo, catalogo } = dados);
            return dados;
          }`;
      }
      return `const dados = ${compactar(dados)};
        export const { paths, indice, destaques, anoPopulacao, resumo, catalogo } = dados;
        export async function carregarMapa() { return dados; }
        ${carregamento}`;
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        if (comando !== 'build') return;
        const dados = Object.values(bundle).find((item) => item.type === 'asset' && item.name === 'mapa-inicial.json');
        if (!dados) throw new Error('O arquivo inicial do mapa não foi gerado.');
        const preload = `<link rel="preload" href="${base}${dados.fileName}" as="fetch" crossorigin>`;
        const paginas = Object.values(bundle).filter((item) => item.type === 'asset' && item.fileName.endsWith('.html'));
        if (!paginas.length) throw new Error('Não foi possível adicionar o preload dos dados à página inicial.');
        for (const pagina of paginas) {
          const html = String(pagina.source);
          pagina.source = html.includes(dados.fileName) ? html : html.replace('</head>', `  ${preload}\n  </head>`);
        }
      },
    },
    handleHotUpdate({ file }) {
      if (file.startsWith(`${new URL('./public/dados/', import.meta.url).pathname}`) ||
          file.startsWith(`${new URL('./src/data/', import.meta.url).pathname}`)) cache.clear();
    },
  };
}

// The Pix QR is fixed, so it is drawn once at build time and the qrcode library never reaches the browser.
function pixQr(pix) {
  const id = 'virtual:pix';
  return {
    name: 'pix-qr',
    resolveId: (fonte) => (fonte === id ? `\0${id}` : null),
    async load(modulo) {
      if (modulo !== `\0${id}`) return null;
      this.addWatchFile(new URL('./src/pix.mjs', import.meta.url).pathname);
      const obrigatorios = ['chave', 'nome', 'cidade'];
      if (!obrigatorios.some((campo) => pix[campo])) {
        return 'export const configurado = false;\nexport const chave = "";\nexport const copiaECola = "";\nexport const qr = "";\n';
      }
      const faltantes = obrigatorios.filter((campo) => !pix[campo]);
      if (faltantes.length) {
        const nomes = faltantes.map((campo) => `VITE_PIX_${campo.toUpperCase()}`).join(', ');
        throw new Error(`Configuração Pix incompleta; preencha ${nomes}.`);
      }
      const copiaECola = brCode(pix);
      const svg = await QRCode.toString(copiaECola, { type: 'svg', errorCorrectionLevel: 'M', margin: 2, color: { dark: '#111111', light: '#ffffff' } });
      return `export const configurado = true;\nexport const chave = ${JSON.stringify(pix.chave)};\nexport const copiaECola = ${JSON.stringify(copiaECola)};\nexport const qr = ${JSON.stringify(`data:image/svg+xml,${encodeURIComponent(svg)}`)};\n`;
    },
  };
}

// Serves the same /api/siconfi function used in production during `vite dev` and `vite preview`.
function apiSiconfi() {
  async function middleware(req, res, next) {
    if (!req.url.startsWith('/api/siconfi')) return next();
    const resposta = await proxySiconfi(new Request(new URL(req.url, 'http://localhost'), { method: req.method }));
    res.statusCode = resposta.status;
    resposta.headers.forEach((valor, chave) => res.setHeader(chave, valor));
    res.end(Buffer.from(await resposta.arrayBuffer()));
  }
  return {
    name: 'api-siconfi',
    configureServer: (server) => { server.middlewares.use(middleware); },
    configurePreviewServer: (server) => { server.middlewares.use(middleware); },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const pix = {
    chave: env.VITE_PIX_CHAVE?.trim() ?? '',
    nome: env.VITE_PIX_NOME?.trim() ?? '',
    cidade: env.VITE_PIX_CIDADE?.trim() ?? '',
    identificador: env.VITE_PIX_IDENTIFICADOR?.trim() || 'TRACOPUBLICO',
  };
  return {
    base: process.env.GITHUB_ACTIONS === 'true' ? '/traco-publico/' : '/',
    plugins: [mapaProjetado(), pixQr(pix), apiSiconfi()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
            if (id.includes('/node_modules/motion/')) return 'motion';
          },
        },
      },
    },
  };
});
