/**
 * Miniaturas de produto: imagens WebP estáticas renderizadas a partir dos modelos 3D
 * (recoloridos e com a logo) pela bancada dev `miniaturas.html`, que grava em public/thumbs/.
 * Assim a Loja não precisa baixar 25 modelos para mostrar a grade.
 *
 * As combinações do configurador do Ápice 01 ("custom-…") não têm arquivo: a página
 * tira uma foto do 3D e guarda no navegador (só as últimas 6).
 */
const CUSTOM_KEY = 'vertice-custom-thumbs';

function customThumbs(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveCustomThumb(colorwayId: string, dataUrl: string) {
  const all = customThumbs();
  delete all[colorwayId];
  all[colorwayId] = dataUrl;
  const keys = Object.keys(all);
  for (const k of keys.slice(0, Math.max(0, keys.length - 6))) delete all[k];
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(all));
  } catch {
    /* sem espaço: fica a miniatura padrão */
  }
}

export const thumbUrl = (productId: string, colorwayId: string) =>
  colorwayId.startsWith('custom-')
    ? (customThumbs()[colorwayId] ?? `/thumbs/${productId}--original.webp`)
    : `/thumbs/${productId}--${colorwayId}.webp`;
