import { layers, periodsFor } from './indicadores.mjs';

export const coroaTraco = 'M75 132 46 61l62 32 28-68 30 55 58-43-14 80-135 15m5 10 126-15m-119 26c40-10 73-16 116-17';

const stories = { id: 'stories', nome: 'Stories / Status', largura: 1080, altura: 1920, info: 'Tela cheia 9:16. Topo e base ficam livres para a barra de progresso e o campo de resposta.' };
const retrato = { id: 'feed', nome: 'Feed vertical 4:5', largura: 1080, altura: 1350, info: 'Ocupa mais altura na rolagem do feed: o formato que mais chama atenção.' };
const quadrado = { id: 'quadrado', nome: 'Quadrado 1:1', largura: 1080, altura: 1080, info: 'Aparece inteiro na grade do perfil e em conversas, sem cortes.' };

export const canais = {
  instagram: { nome: 'Instagram', dica: 'O Instagram não aceita publicação pelo navegador: no celular, escolha o app na folha de compartilhamento; no computador, o JPEG é baixado para você anexar.',
    formatos: [retrato, quadrado, stories] },
  tiktok: { nome: 'TikTok', dica: 'Vira um post de foto. No computador, o JPEG é baixado e a página de envio do TikTok é aberta.',
    formatos: [{ id: 'tiktok', nome: 'Post de foto 9:16', largura: 1080, altura: 1920, info: 'A coluna de curtidas à direita e a legenda embaixo não cobrem o número.' }] },
  whatsapp: { nome: 'WhatsApp', dica: 'No celular, abre a folha de compartilhamento com a imagem. No computador, baixa o JPEG e abre o WhatsApp com a frase pronta.',
    formatos: [{ ...quadrado, nome: 'Conversa 1:1', info: 'Na conversa, a imagem quadrada aparece inteira no balão.' }, { ...stories, nome: 'Status 9:16' }] },
  facebook: { nome: 'Facebook', dica: 'No computador, abre a caixa de compartilhar do Facebook com o link (em site público) e baixa o JPEG para anexar.',
    formatos: [{ id: 'facebook', nome: 'Feed em paisagem', largura: 1200, altura: 630, info: 'Mesma proporção da prévia de links: bom para quem compartilha pelo computador.' }, retrato, stories] },
  x: { nome: 'X (Twitter)', dica: 'Abre a janela de post com texto e link prontos. Anexe o JPEG baixado para a imagem aparecer.',
    formatos: [{ id: 'x', nome: 'Post 16:9', largura: 1600, altura: 900, info: 'A linha do tempo mostra 16:9 inteiro, sem recorte.' }] },
  linkedin: { nome: 'LinkedIn', dica: 'Abre o LinkedIn para compartilhar o link (em site público). Anexe o JPEG baixado ao post.',
    formatos: [{ id: 'linkedin', nome: 'Feed em paisagem', largura: 1200, altura: 627, info: 'Proporção padrão de imagens com link no feed.' }, retrato] },
  email: { nome: 'E-mail', dica: 'Abre seu programa de e-mail com assunto e texto. O navegador não anexa arquivos sozinho: anexe o JPEG baixado.',
    formatos: [{ id: 'email', nome: 'Anexo em paisagem', largura: 1200, altura: 675, info: 'Cabe na largura de leitura do e-mail sem rolagem lateral.' }] },
};

export function lerRecorte(search, cidades) {
  const query = new URLSearchParams(search);
  const camada = query.get('camada');
  if (!Object.hasOwn(layers, camada)) return null;
  const indice = layers[camada].metrics.findIndex(({ id }) => id === query.get('indicador'));
  const municipio = Number(query.get('municipio'));
  const periodo = Number(query.get('periodo'));
  const territorio = query.get('territorio') ?? 'cidade';
  if (indice < 0 || !cidades.some(({ id }) => id === municipio) || !periodsFor(camada, layers[camada].metrics[indice]).includes(periodo)) return null;
  if (!['cidade', 'uf', 'brasil'].includes(territorio) || (camada === 'fiscal' && territorio !== 'cidade')) return null;
  return { camada, indice, municipio, periodo, territorio };
}

export function linkRecorte(endereco, { camada, indicador, municipio, periodo, territorio = 'cidade' }) {
  const url = new URL(endereco);
  url.search = new URLSearchParams({ camada, indicador, municipio: String(municipio), periodo: String(periodo) });
  if (territorio !== 'cidade') url.searchParams.set('territorio', territorio);
  url.hash = 'dado';
  return url.href;
}

export function legendaDado(dado) {
  const local = dado.local ?? `${dado.cidade.name} · ${dado.cidade.uf}`;
  return `${local} · ${dado.ano}\n${dado.indicador}: ${dado.valor}\n${dado.frase}${dado.alerta ? `\n${dado.alerta}` : ''}\n${dado.universo}\nFonte: ${dado.fonte} — ${dado.urlFonte}\nTraço Público · projeto independente`;
}
