import { geoMercator, geoPath } from 'd3-geo';

export const width = 620;
export const height = 455;

export const ordemRegioes = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];
// IBGE UF code → [sigla, nome, região]
export const ufs = {
  11: ['RO', 'Rondônia', 'Norte'], 12: ['AC', 'Acre', 'Norte'], 13: ['AM', 'Amazonas', 'Norte'], 14: ['RR', 'Roraima', 'Norte'],
  15: ['PA', 'Pará', 'Norte'], 16: ['AP', 'Amapá', 'Norte'], 17: ['TO', 'Tocantins', 'Norte'],
  21: ['MA', 'Maranhão', 'Nordeste'], 22: ['PI', 'Piauí', 'Nordeste'], 23: ['CE', 'Ceará', 'Nordeste'], 24: ['RN', 'Rio Grande do Norte', 'Nordeste'],
  25: ['PB', 'Paraíba', 'Nordeste'], 26: ['PE', 'Pernambuco', 'Nordeste'], 27: ['AL', 'Alagoas', 'Nordeste'], 28: ['SE', 'Sergipe', 'Nordeste'],
  29: ['BA', 'Bahia', 'Nordeste'], 31: ['MG', 'Minas Gerais', 'Sudeste'], 32: ['ES', 'Espírito Santo', 'Sudeste'], 33: ['RJ', 'Rio de Janeiro', 'Sudeste'],
  35: ['SP', 'São Paulo', 'Sudeste'], 41: ['PR', 'Paraná', 'Sul'], 42: ['SC', 'Santa Catarina', 'Sul'], 43: ['RS', 'Rio Grande do Sul', 'Sul'],
  50: ['MS', 'Mato Grosso do Sul', 'Centro-Oeste'], 51: ['MT', 'Mato Grosso', 'Centro-Oeste'], 52: ['GO', 'Goiás', 'Centro-Oeste'], 53: ['DF', 'Distrito Federal', 'Centro-Oeste'],
};
export const regioes = Object.fromEntries(Object.values(ufs).map(([sigla, , regiao]) => [sigla, regiao]));

export function cameraPara(bounds) {
  const [[left, top], [right, bottom]] = bounds;
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    zoom: Math.min(4, Math.max(1, Math.min(width / (right - left + 36), height / (bottom - top + 36)))),
  };
}

export function viewportMapa(x, y, zoom) {
  const w = width / zoom;
  const h = height / zoom;
  return {
    left: Math.min(width - w, Math.max(0, x - w / 2)),
    top: Math.min(height - h, Math.max(0, y - h / 2)),
    w, h,
  };
}

export function mediana(lista) {
  const ordem = [...lista].sort((a, b) => a - b);
  const meio = ordem.length >> 1;
  if (!ordem.length) return null;
  return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2;
}

export function projectBrazil(borders) {
  // IBGE follows GeoJSON winding; D3 expects the opposite for spherical polygons.
  const reversePolygon = (polygon) => polygon.map((ring) => ring.toReversed());
  const features = borders.features.map((feature) => {
    const { type, coordinates } = feature.geometry;
    return {
      ...feature,
      geometry: { type, coordinates: type === 'Polygon' ? reversePolygon(coordinates) : coordinates.map(reversePolygon) },
    };
  });
  const projection = geoMercator().fitExtent([[30, 13], [width - 30, height - 19]], { ...borders, features });
  const path = geoPath(projection).digits(1);
  return {
    projection,
    paths: features.map((feature) => {
      const id = feature.properties.codarea;
      const [sigla, nome, regiao] = ufs[id] ?? [id, id, ''];
      return { id, sigla, nome, regiao, d: path(feature), bounds: path.bounds(feature), centro: path.centroid(feature) };
    }),
  };
}
