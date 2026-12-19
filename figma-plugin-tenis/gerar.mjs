// Gera o plugin "Vértice — Catálogo de tênis" a partir de site/src/data/products.ts
// e das miniaturas em site/public/thumbs/ (geradas por site/miniaturas.html).
// Uso (na raiz do projeto): node --experimental-strip-types figma-plugin-tenis/gerar.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, '..', 'site');
const data = await import(pathToFileURL(join(site, 'src/data/products.ts')).href);

const products = data.PRODUCTS.map((p) => ({
  id: p.id, name: p.name, tagline: p.tagline, category: p.category, gender: p.gender, model: p.model,
  price: p.price, oldPrice: p.oldPrice, badges: p.badges, hero: !!p.hero,
  specs: p.specs,
  colorways: p.colorways.map((c) => ({ id: c.id, name: c.name, upper: c.upper, midsole: c.midsole, accent: c.accent, limited: !!c.limited, original: !!c.original })),
}));
const sections = data.SECTIONS.filter((s) => ['corrida', 'casual', 'trilha'].includes(s.id));

const imgs = {};
const missing = [];
for (const p of products) for (const c of p.colorways) {
  const key = `${p.id}--${c.id}`;
  const file = join(site, 'public/thumbs', key + '.webp');
  if (!existsSync(file)) { missing.push(key); continue; }
  imgs[key] = readFileSync(file).toString('base64');
}
if (missing.length) console.warn('Sem miniatura:', missing.join(', '));

const tpl = readFileSync(join(here, 'code.template.js'), 'utf8');
writeFileSync(join(here, 'code.js'), tpl.replace('/*__DATA__*/null', JSON.stringify({ products, sections, limitedPairs: data.LIMITED_PAIRS })));

writeFileSync(join(here, 'ui.html'), `<!doctype html><meta charset="utf-8"><script>
const IMGS = ${JSON.stringify(imgs)};
(async () => {
  const keys = Object.keys(IMGS);
  const c = document.createElement('canvas'); c.width = 720; c.height = 512;
  const g = c.getContext('2d');
  for (const key of keys) {
    const im = new Image(); im.src = 'data:image/webp;base64,' + IMGS[key];
    await im.decode();
    g.clearRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    parent.postMessage({ pluginMessage: { type: 'img', key, bytes } }, '*');
  }
  parent.postMessage({ pluginMessage: { type: 'done', total: keys.length } }, '*');
})().catch((e) => parent.postMessage({ pluginMessage: { type: 'error', message: String(e && e.message || e) } }, '*'));
</script>`);

console.log(`Plugin gerado: ${products.length} produtos, ${Object.keys(imgs).length} imagens.`);
