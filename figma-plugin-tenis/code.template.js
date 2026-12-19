// Vértice — Catálogo de tênis (plugin local de desenvolvimento)
// Monta a página "Tênis — Catálogo" com as miniaturas de todos os modelos e cores.
// Gerado por gerar.mjs: não edite code.js, edite code.template.js e rode o gerador.
// Rodar de novo apaga e refaz só a página "Tênis — Catálogo".

const DATA = /*__DATA__*/null;
const PAGE = 'Tênis — Catálogo';
const HEX = { asfalto: '#0E0E0F', grafite: '#232325', linha: '#2E2E31', concreto: '#8C8B87', giz: '#F2F0EB', brasa: '#FF4A1C', lima: '#D7FF3A', azul: '#2B4BFF', magenta: '#E5177E' };
const GENERO = { feminino: 'Feminino', masculino: 'Masculino', unissex: 'Unissex', infantil: 'Infantil' };
const CAT = { corrida: 'Corrida', casual: 'Casual', trilha: 'Trilha' };
const HASH = {};
const VV = {};
const ST = {};

const rgb = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
function paint(k) {
  if (VV[k]) return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', VV[k]);
  return { type: 'SOLID', color: rgb(HEX[k] || k) };
}
const brl = (v) => 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// estilo do arquivo quando existe; senão Inter no tamanho dado
const FALLBACK = { 'Display/L': 64, 'Display/S': 28, 'Texto/L': 18, 'Texto/M': 16, 'Texto/M Forte': 16, 'Texto/S': 14, 'Rótulo': 12, 'Preço': 18 };
async function T(parent, str, style, color, o) {
  o = o || {};
  const t = figma.createText();
  if (ST[style]) await t.setTextStyleIdAsync(ST[style]);
  else { t.fontName = { family: 'Inter', style: /Forte|Display|Preço/.test(style) ? 'Semi Bold' : 'Regular' }; t.fontSize = FALLBACK[style] || 14; }
  t.characters = str;
  t.fills = [paint(color || 'giz')];
  if (parent) parent.appendChild(t);
  if (o.w) { t.resize(o.w, t.height); t.textAutoResize = 'HEIGHT'; }
  return t;
}
function F(parent, dir, o) {
  const f = figma.createFrame();
  f.layoutMode = dir;
  f.primaryAxisSizingMode = 'AUTO';
  f.counterAxisSizingMode = 'AUTO';
  f.fills = [];
  f.clipsContent = false;
  if (o) Object.assign(f, o);
  if (parent) parent.appendChild(f);
  return f;
}
function pad(f, x, y) { f.paddingLeft = f.paddingRight = x; f.paddingTop = f.paddingBottom = y === undefined ? x : y; return f; }

async function chip(parent, label, tone) {
  const bg = { lima: 'lima', brasa: 'brasa', giz: 'giz', azul: 'azul', magenta: 'magenta' }[tone];
  const f = F(parent, 'HORIZONTAL', { name: 'Chip — ' + label, cornerRadius: 2 });
  pad(f, 8, 4);
  if (bg) f.fills = [paint(bg)];
  else { f.strokes = [paint('concreto')]; f.strokeWeight = 1; }
  const dark = tone === 'lima' || tone === 'giz';
  await T(f, label.toUpperCase(), 'Rótulo', bg ? (dark ? 'asfalto' : 'giz') : 'giz');
  return f;
}

function swatch(parent, c) {
  const s = F(parent, 'HORIZONTAL', { name: 'Amostra', itemSpacing: -6 });
  for (const h of [c.upper, c.midsole]) {
    const e = figma.createEllipse(); e.resize(16, 16);
    e.fills = [{ type: 'SOLID', color: rgb(h) }];
    e.strokes = [paint('linha')]; e.strokeWeight = 1;
    s.appendChild(e);
  }
  return s;
}

async function tile(parent, p, c, w) {
  const f = F(parent, 'VERTICAL', { name: p.name + ' — ' + c.name, itemSpacing: 12, cornerRadius: 4 });
  pad(f, 12, 12);
  f.fills = [paint('grafite')];
  if (c.limited) { f.strokes = [paint(c.id === 'magenta' ? 'magenta' : 'azul')]; f.strokeWeight = 2; }
  const h = Math.round(w * 512 / 720);
  const r = figma.createRectangle(); r.name = 'Render ' + p.id + '--' + c.id; r.resize(w, h);
  r.fills = HASH[p.id + '--' + c.id]
    ? [{ type: 'IMAGE', imageHash: HASH[p.id + '--' + c.id], scaleMode: 'FIT' }]
    : [paint('linha')];
  f.appendChild(r);
  const row = F(f, 'HORIZONTAL', { name: 'Cor', itemSpacing: 8, counterAxisAlignItems: 'CENTER' });
  swatch(row, c);
  await T(row, c.name, 'Texto/M Forte', 'giz');
  if (c.limited) await chip(f, 'Limitado · ' + DATA.limitedPairs + ' pares', c.id === 'magenta' ? 'magenta' : 'azul');
  else await T(f, c.original ? 'Cor original do modelo + logo' : 'Paleta Vértice', 'Rótulo', 'concreto');
  return f;
}

async function productRow(parent, p, tileW) {
  const row = F(parent, 'HORIZONTAL', { name: p.name, itemSpacing: 16 });
  const info = F(row, 'VERTICAL', { name: 'Info', itemSpacing: 10 });
  info.counterAxisSizingMode = 'FIXED'; info.resize(260, 10); info.primaryAxisSizingMode = 'AUTO';
  await T(info, p.name, 'Display/S', 'giz', { w: 260 });
  await T(info, p.tagline, 'Texto/S', 'concreto', { w: 260 });
  await T(info, (CAT[p.category] + ' · ' + GENERO[p.gender] + ' · modelo ' + p.model.slice(1)).toUpperCase(), 'Rótulo', 'concreto', { w: 260 });
  const pr = F(info, 'HORIZONTAL', { name: 'Preço', itemSpacing: 8, counterAxisAlignItems: 'BASELINE' });
  await T(pr, brl(p.price), 'Preço', 'giz');
  if (p.oldPrice) { const o = await T(pr, brl(p.oldPrice), 'Texto/S', 'concreto'); o.textDecoration = 'STRIKETHROUGH'; }
  if (p.specs && p.specs.length) await T(info, p.specs.map((s) => s.label + ' ' + s.value).join('  ·  '), 'Texto/S', 'concreto', { w: 260 });
  const cs = p.colorways.filter((c) => c.limited).length;
  if (p.badges.length || cs) {
    const b = F(info, 'HORIZONTAL', { name: 'Selos', itemSpacing: 6, layoutWrap: 'WRAP', counterAxisSpacing: 6 });
    b.counterAxisSizingMode = 'FIXED'; b.primaryAxisSizingMode = 'FIXED'; b.resize(260, 10); b.counterAxisSizingMode = 'AUTO';
    for (const x of p.badges) await chip(b, x.label, x.tone);
    if (cs) await chip(b, 'Cores limitadas', 'azul');
  }
  const tiles = F(row, 'HORIZONTAL', { name: 'Cores (' + p.colorways.length + ')', itemSpacing: 16 });
  for (const c of p.colorways) await tile(tiles, p, c, tileW);
  return row;
}

function board(page, name, w) {
  const f = F(page, 'VERTICAL', { name, itemSpacing: 48 });
  f.counterAxisSizingMode = 'FIXED'; f.resize(w, 100); f.primaryAxisSizingMode = 'AUTO';
  pad(f, 64, 64);
  f.fills = [paint('asfalto')];
  return f;
}
async function header(parent, kicker, title, desc) {
  const h = F(parent, 'VERTICAL', { name: 'Cabeçalho', itemSpacing: 8 });
  await T(h, kicker.toUpperCase(), 'Rótulo', 'brasa');
  await T(h, title, 'Display/L', 'giz');
  if (desc) await T(h, desc, 'Texto/L', 'concreto');
  return h;
}
function rule(parent) {
  const l = figma.createRectangle(); l.name = 'Linha'; l.resize(100, 1); l.fills = [paint('linha')];
  parent.appendChild(l); l.layoutSizingHorizontal = 'FILL';
}

async function build() {
  let page = figma.root.children.find((p) => p.name === PAGE);
  if (!page) { page = figma.createPage(); page.name = PAGE; }
  await page.loadAsync();
  for (const n of page.children.slice()) n.remove();
  await figma.setCurrentPageAsync(page);

  const W = 1960; let y = 0;
  const P = DATA.products;

  // 1. produto herói com as cores da campanha
  const hero = P.find((p) => p.hero);
  if (hero) {
    const b = board(page, hero.name + ' — Cores e edição de campanha', W);
    await header(b, 'Produto herói · ' + CAT[hero.category] + ' · ' + GENERO[hero.gender], hero.name,
      hero.tagline + '  ' + brl(hero.price) + '. Duas cores de campanha, ' + DATA.limitedPairs + ' pares cada.');
    const row = F(b, 'HORIZONTAL', { name: 'Cores', itemSpacing: 16 });
    for (const c of hero.colorways) await tile(row, hero, c, 336);
    b.x = 0; b.y = y; y += b.height + 120;
  }

  // 2. uma prancha por categoria
  for (const s of DATA.sections) {
    const list = P.filter((p) => p.category === s.id);
    figma.notify('Vértice: ' + s.name + '…', { timeout: 1500 });
    const b = board(page, s.name + ' (' + list.length + ')', W);
    const n = list.reduce((a, p) => a + p.colorways.length, 0);
    await header(b, 'Seção', s.name, s.desc + '  ' + list.length + ' modelos, ' + n + ' cores.');
    for (let i = 0; i < list.length; i++) {
      if (i) rule(b);
      await productRow(b, list[i], 300);
    }
    b.x = 0; b.y = y; y += b.height + 120;
  }
  figma.viewport.scrollAndZoomIntoView(page.children);
}

async function setup() {
  for (const v of await figma.variables.getLocalVariablesAsync()) {
    const k = v.name.split('/');
    if (k[0] === 'cor' && HEX[k[1]]) VV[k[1]] = v;
  }
  const styles = await figma.getLocalTextStylesAsync();
  for (const s of styles) ST[s.name] = s.id;
  await Promise.all(['Regular', 'Medium', 'Semi Bold'].map((style) => figma.loadFontAsync({ family: 'Inter', style })));
  for (const s of styles) { try { await figma.loadFontAsync(s.fontName); } catch (e) { delete ST[s.name]; } }
}

let got = 0;
figma.showUI(__html__, { visible: false });
figma.notify('Vértice: carregando miniaturas…', { timeout: 2000 });
figma.ui.onmessage = async (m) => {
  try {
    if (m.type === 'img') { HASH[m.key] = figma.createImage(m.bytes).hash; got++; }
    else if (m.type === 'error') figma.closePlugin('Erro nas imagens: ' + m.message);
    else if (m.type === 'done') {
      await setup();
      await build();
      figma.closePlugin('Pronto: ' + DATA.products.length + ' tênis, ' + got + ' imagens na página "' + PAGE + '".');
    }
  } catch (e) { console.error(e); figma.closePlugin('Erro: ' + (e && e.message ? e.message : e)); }
};
