// Vértice — Gerar site no Figma
// Plugin de desenvolvimento: monta a biblioteca de componentes (página "Design System")
// e as 6 telas desktop do site (página "Site — Desktop"), usando as variáveis,
// estilos de texto e imagens que já estão no arquivo "Vértice Store — Site".
// Rodar de novo apaga e refaz o conteúdo dessas duas páginas (a página Assets fica).

const IMG = {
  brasa: '936d3c68feb8ac0ccc3c5a02ec5cae95c522aa4d',
  giz: 'e3cb5aee836350f24da47831daef72455b814754',
  noite: '986f25ae7e767f62250e92739c9a525f53b7a8ed',
  pista: '8c060a2d573d8a256cc39349e5e98d667b1ac976',
  perfil: '274c6a3f61928160b2f4bd18d4de747b28172232',
  expl: '9b1bc93cc6dc480f8cb52cbd9311beca85bd5d5a',
  xray: '2458ae1443f91ae1dfebd9acf4de4a5318587bcd',
  giz2: 'd4ee9f7df5d2f55e46e1f0492deb424c7e8813ce',
  pista2: '12e681a65c89ff686283d7858187499f8ddfe35d',
  hero: 'e4a1fc1ae6b5d3323daf7e23488cfc0aec4712cd',
  camp: '012a57909158633d6042fe251d8e06d5739e0469',
  loja: '85e67e4b446f046550742dc69d8d1e06cbdf6b70',
  emb: '0c16424689e64b72eca615e2ca873de49e1d41c3',
  vista: 'f267533e8cd758f4f59e97f748a5f493f4cb5f69',
};
const HEX = { asfalto: '#0E0E0F', grafite: '#232325', concreto: '#8C8B87', giz: '#F2F0EB', brasa: '#FF4A1C', lima: '#D7FF3A' };

const VV = {};
const ST = {};
let RAIO = null;

const rgb = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const rgba = (h, a) => Object.assign(rgb(h), { a });
function paint(k) {
  const base = { type: 'SOLID', color: { r: 0, g: 0, b: 0 } };
  return VV[k] ? figma.variables.setBoundVariableForPaint(base, 'color', VV[k]) : { type: 'SOLID', color: rgb(HEX[k]) };
}
const solid = (h, opacity) => ({ type: 'SOLID', color: rgb(h), opacity: opacity === undefined ? 1 : opacity });
const imgPaint = (k, mode) => ({ type: 'IMAGE', imageHash: IMG[k], scaleMode: mode || 'FILL' });
// gradientes: direção vertical (topo → base) e radial centrado
const vgrad = (stops) => ({ type: 'GRADIENT_LINEAR', gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: stops });
const hgrad = (stops) => ({ type: 'GRADIENT_LINEAR', gradientTransform: [[1, 0, 0], [0, 1, 0]], gradientStops: stops });
const rgrad = (stops, cx, cy, s) => ({ type: 'GRADIENT_RADIAL', gradientTransform: [[s || 1, 0, (cx === undefined ? 0.5 : cx) - (s || 1) / 2], [0, s || 1, (cy === undefined ? 0.5 : cy) - (s || 1) / 2]], gradientStops: stops });
const stop = (p, h, a) => ({ position: p, color: rgba(h, a === undefined ? 1 : a) });

async function T(parent, str, style, color, o) {
  o = o || {};
  const t = figma.createText();
  if (ST[style]) await t.setTextStyleIdAsync(ST[style]);
  t.characters = str;
  t.fills = [paint(color || 'giz')];
  if (o.name) t.name = o.name;
  if (o.size) t.fontSize = o.size;
  if (o.align) t.textAlignHorizontal = o.align;
  if (parent) parent.appendChild(t);
  if (o.w) { t.resize(o.w, t.height); t.textAutoResize = 'HEIGHT'; }
  if (o.fill) { t.layoutSizingHorizontal = 'FILL'; t.textAutoResize = 'HEIGHT'; }
  if (o.medium) t.fontName = { family: 'Inter', style: 'Medium' };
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
function fillW(n) { n.layoutSizingHorizontal = 'FILL'; return n; }
function box(parent, w, h, name) { const f = figma.createFrame(); f.name = name || 'Bloco'; f.resize(w, h); f.fills = []; f.clipsContent = true; if (parent) parent.appendChild(f); return f; }
function rect(parent, w, h, fills, name) { const r = figma.createRectangle(); r.resize(w, h); r.fills = fills; r.name = name || 'Imagem'; if (parent) parent.appendChild(r); return r; }
function abs(n, x, y) { n.layoutPositioning = 'ABSOLUTE'; n.x = x; n.y = y; return n; }
function radius(n) { if (RAIO) for (const k of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) n.setBoundVariable(k, RAIO); else n.cornerRadius = 4; }
function setP(inst, map) {
  const props = inst.componentProperties; const out = {};
  for (const k of Object.keys(map)) {
    const key = Object.keys(props).find((p) => p === k || p.split('#')[0] === k);
    if (key) out[key] = map[k];
  }
  inst.setProperties(out);
  return inst;
}
function svgNode(s, color, w, h) {
  const n = figma.createNodeFromSvg(s); if (w) n.resize(w, h || w); n.fills = [];
  for (const v of n.findAll((x) => x.type === 'VECTOR')) {
    if (v.fills.length) v.fills = [paint(color)];
    if (v.strokes.length) v.strokes = [paint(color)];
  }
  return n;
}
const ICON = {
  bag: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 8h14l-1 13H6L5 8Z" stroke="#000" stroke-width="1.8"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="#000" stroke-width="1.8"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6.5" stroke="#000" stroke-width="1.8"/><path d="m16 16 4.5 4.5" stroke="#000" stroke-width="1.8"/></svg>',
  arrow: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 12h15m-6-6 6 6-6 6" stroke="#000" stroke-width="2"/></svg>',
  heart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" stroke="#000" stroke-width="1.8"/></svg>',
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#000" stroke-width="2"/></svg>',
  minus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 12h14" stroke="#000" stroke-width="2"/></svg>',
  close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="m6 6 12 12M18 6 6 18" stroke="#000" stroke-width="2"/></svg>',
};
const PARALLEL = '<svg width="100" height="24" viewBox="0 0 100 24" fill="none"><polygon points="6.4,0 100,0 93.6,24 0,24" fill="#fff"/></svg>';

const C = {}; // componentes

/* ================================================================ BIBLIOTECA */
async function buildLibrary(ds, assets) {
  let X = 0;
  const section = (name, x, y, w, h) => { const s = figma.createSection(); s.name = name; ds.appendChild(s); s.x = x; s.y = y; s.resizeWithoutConstraints(w || 400, h || 200); return s; };

  // Logos (a partir dos SVG oficiais enviados para a página Assets)
  const ass = await figma.getNodeByIdAsync('2:59');
  const sim = await figma.getNodeByIdAsync('2:65');
  const s1 = section('Logo', 0, 0, 400, 260);
  const cA = figma.createComponent(); cA.name = 'Logo/Assinatura'; cA.fills = [];
  const a2 = ass.clone(); a2.rescale(28 / a2.height); cA.resize(a2.width, a2.height); cA.appendChild(a2); a2.x = 0; a2.y = 0;
  for (const v of a2.findAll((x) => x.type === 'VECTOR')) if (v.fills.length && v.fills[0].type === 'SOLID') { const c = v.fills[0].color; v.fills = [paint(c.r > 0.9 && c.g < 0.5 ? 'brasa' : 'giz')]; }
  const cS = figma.createComponent(); cS.name = 'Logo/Símbolo'; cS.fills = [];
  const b2 = sim.clone(); b2.rescale(40 / b2.height); cS.resize(b2.width, b2.height); cS.appendChild(b2); b2.x = 0; b2.y = 0;
  for (const v of b2.findAll((x) => x.type === 'VECTOR')) if (v.fills.length) v.fills = [paint('brasa')];
  s1.appendChild(cA); s1.appendChild(cS); cA.x = 40; cA.y = 60; cS.x = 40; cS.y = 140;
  s1.resizeWithoutConstraints(Math.max(cA.width + 80, 400), 240);
  C.assinatura = cA; C.simbolo = cS; X += s1.width + 80;

  // Ícones
  const s2 = section('Ícones', X, 0); C.icon = {}; let ix = 40;
  for (const k of Object.keys(ICON)) {
    const c = figma.createComponent(); c.name = 'Ícone/' + k; c.fills = []; c.resize(20, 20);
    const n = svgNode(ICON[k], 'giz', 20, 20); c.appendChild(n); n.x = 0; n.y = 0; n.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    s2.appendChild(c); c.x = ix; c.y = 60; ix += 56; C.icon[k] = c;
  }
  s2.resizeWithoutConstraints(ix + 24, 140); X += s2.width + 80;

  // Botão
  const s3 = section('Botão', X, 0);
  const btns = [];
  for (const d of [['Primário', 'brasa', 'asfalto', null], ['Lima', 'lima', 'asfalto', null], ['Contorno', null, 'giz', 'giz'], ['Escuro', 'asfalto', 'giz', null]]) {
    const c = figma.createComponent(); c.name = 'Variante=' + d[0];
    c.layoutMode = 'HORIZONTAL'; c.primaryAxisSizingMode = 'AUTO'; c.counterAxisSizingMode = 'AUTO'; c.counterAxisAlignItems = 'CENTER'; c.primaryAxisAlignItems = 'CENTER';
    pad(c, 28, 18); c.itemSpacing = 12; c.fills = d[1] ? [paint(d[1])] : []; if (d[3]) { c.strokes = [paint(d[3])]; c.strokeWeight = 1.5; }
    radius(c);
    await T(c, 'Comprar agora', 'Texto/M Forte', d[2], { name: 'Rótulo' });
    const ic = C.icon.arrow.createInstance(); ic.name = 'Seta'; c.appendChild(ic);
    for (const n of ic.findAll((x) => x.type === 'VECTOR')) n.strokes = [paint(d[2])];
    s3.appendChild(c); btns.push(c);
  }
  const bs = figma.combineAsVariants(btns, s3); bs.name = 'Botão';
  bs.layoutMode = 'HORIZONTAL'; bs.primaryAxisSizingMode = 'AUTO'; bs.counterAxisSizingMode = 'AUTO'; bs.itemSpacing = 24; pad(bs, 32); bs.fills = [paint('grafite')];
  const kR = bs.addComponentProperty('Rótulo', 'TEXT', 'Comprar agora');
  const kS = bs.addComponentProperty('Mostrar seta', 'BOOLEAN', true);
  for (const c of bs.children) { c.findOne((n) => n.name === 'Rótulo').componentPropertyReferences = { characters: kR }; c.findOne((n) => n.name === 'Seta').componentPropertyReferences = { visible: kS }; }
  bs.x = 40; bs.y = 60; s3.resizeWithoutConstraints(bs.width + 80, bs.height + 100); C.botao = bs; X += s3.width + 80;

  // Selo inclinado 15°
  const s4 = section('Selo', X, 0);
  const chips = [];
  for (const d of [['Lima', 'lima', 'asfalto'], ['Brasa', 'brasa', 'asfalto'], ['Giz', 'giz', 'asfalto'], ['Contorno', null, 'giz']]) {
    const c = figma.createComponent(); c.name = 'Tom=' + d[0];
    c.layoutMode = 'HORIZONTAL'; c.primaryAxisSizingMode = 'AUTO'; c.counterAxisSizingMode = 'AUTO'; pad(c, 14, 6); c.fills = [];
    const bg = figma.createNodeFromSvg(PARALLEL); bg.name = 'Fundo 15°'; bg.fills = []; c.appendChild(bg); bg.layoutPositioning = 'ABSOLUTE';
    for (const v of bg.findAll((x) => x.type === 'VECTOR')) { v.constraints = { horizontal: 'SCALE', vertical: 'SCALE' }; if (d[1]) v.fills = [paint(d[1])]; else { v.fills = []; v.strokes = [paint('giz')]; v.strokeWeight = 1; } }
    await T(c, 'Novo', 'Rótulo', d[2], { name: 'Texto' });
    s4.appendChild(c); chips.push(c);
  }
  const cs = figma.combineAsVariants(chips, s4); cs.name = 'Selo';
  cs.layoutMode = 'HORIZONTAL'; cs.primaryAxisSizingMode = 'AUTO'; cs.counterAxisSizingMode = 'AUTO'; cs.itemSpacing = 16; pad(cs, 24); cs.fills = [paint('grafite')];
  const kT = cs.addComponentProperty('Texto', 'TEXT', 'Novo');
  for (const c of cs.children) {
    c.findOne((n) => n.name === 'Texto').componentPropertyReferences = { characters: kT };
    const bg = c.findOne((n) => n.name === 'Fundo 15°'); bg.x = 0; bg.y = 0; bg.resize(c.width, c.height); bg.constraints = { horizontal: 'STRETCH', vertical: 'STRETCH' };
  }
  cs.x = 40; cs.y = 60; s4.resizeWithoutConstraints(cs.width + 80, cs.height + 100); C.selo = cs; X += s4.width + 80;

  // Rótulo de seção
  const s5 = section('Rótulo de seção', X, 0);
  const lab = figma.createComponent(); lab.name = 'Rótulo de seção';
  lab.layoutMode = 'HORIZONTAL'; lab.primaryAxisSizingMode = 'AUTO'; lab.counterAxisSizingMode = 'AUTO'; lab.itemSpacing = 12; lab.counterAxisAlignItems = 'CENTER'; lab.fills = [];
  const ln = await T(lab, '01', 'Rótulo', 'brasa', { name: 'Número' });
  const bar = figma.createRectangle(); bar.resize(32, 1.5); bar.fills = [paint('brasa')]; lab.appendChild(bar);
  const lt = await T(lab, 'Ápice 01', 'Rótulo', 'concreto', { name: 'Título' });
  ln.componentPropertyReferences = { characters: lab.addComponentProperty('Número', 'TEXT', '01') };
  lt.componentPropertyReferences = { characters: lab.addComponentProperty('Título', 'TEXT', 'Ápice 01') };
  s5.appendChild(lab); lab.x = 40; lab.y = 60; s5.resizeWithoutConstraints(lab.width + 80, 140); C.rotulo = lab;

  // Navegação
  const s6 = section('Navegação', 0, 380, 1520, 220);
  const nav = figma.createComponent(); nav.name = 'Navegação';
  nav.layoutMode = 'HORIZONTAL'; nav.resize(1440, 84); nav.primaryAxisSizingMode = 'FIXED'; nav.counterAxisSizingMode = 'FIXED';
  nav.counterAxisAlignItems = 'CENTER'; nav.primaryAxisAlignItems = 'SPACE_BETWEEN'; nav.paddingLeft = nav.paddingRight = 48; nav.fills = [paint('asfalto')];
  nav.strokes = [paint('linha')]; nav.strokeTopWeight = 0; nav.strokeLeftWeight = 0; nav.strokeRightWeight = 0; nav.strokeBottomWeight = 1;
  const lg = cA.createInstance(); nav.appendChild(lg); lg.rescale(24 / 28);
  const links = F(nav, 'HORIZONTAL', { itemSpacing: 40, name: 'Links' });
  for (const l of ['Loja', 'Ápice 01', 'Coleções', 'Marca']) await T(links, l, 'Texto/S', 'giz', { medium: true });
  const act = F(nav, 'HORIZONTAL', { itemSpacing: 24, name: 'Ações', counterAxisAlignItems: 'CENTER' });
  act.appendChild(C.icon.search.createInstance()); act.appendChild(C.icon.heart.createInstance());
  const bag = F(act, 'HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER', name: 'Sacola' });
  bag.appendChild(C.icon.bag.createInstance()); await T(bag, 'Sacola', 'Texto/S', 'giz', { medium: true });
  const cnt = F(bag, 'HORIZONTAL', { name: 'Contador', primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' });
  cnt.resize(22, 22); cnt.primaryAxisSizingMode = 'FIXED'; cnt.counterAxisSizingMode = 'FIXED'; cnt.cornerRadius = 11; cnt.fills = [paint('brasa')];
  const ct = await T(cnt, '2', 'Rótulo', 'asfalto'); ct.letterSpacing = { unit: 'PERCENT', value: 0 };
  ct.componentPropertyReferences = { characters: nav.addComponentProperty('Itens na sacola', 'TEXT', '2') };
  s6.appendChild(nav); nav.x = 40; nav.y = 60; C.nav = nav;

  // Card de produto
  const s7 = section('Card de produto, campos e seletores', 0, 680, 1000, 600);
  const card = figma.createComponent(); card.name = 'Card de produto';
  card.layoutMode = 'VERTICAL'; card.resize(310, 100); card.primaryAxisSizingMode = 'AUTO'; card.counterAxisSizingMode = 'FIXED'; card.itemSpacing = 16; card.fills = [];
  const media = F(card, 'VERTICAL', { name: 'Mídia', paddingLeft: 16, paddingTop: 16, paddingRight: 16, clipsContent: true });
  media.resize(310, 340); media.primaryAxisSizingMode = 'FIXED'; fillW(media); media.fills = [paint('grafite')]; radius(media);
  const im = rect(media, 300, 138, [imgPaint('brasa', 'FIT')], 'Imagem do produto'); abs(im, 5, 101); im.constraints = { horizontal: 'SCALE', vertical: 'CENTER' };
  const badges = F(media, 'HORIZONTAL', { name: 'Selos', itemSpacing: 6 });
  const sl1 = cs.children.find((c) => c.name === 'Tom=Lima').createInstance(); sl1.name = 'Selo 1'; badges.appendChild(sl1);
  const sl2 = cs.children.find((c) => c.name === 'Tom=Brasa').createInstance(); sl2.name = 'Selo 2'; badges.appendChild(sl2); setP(sl2, { Texto: 'Carbono' });
  const info = F(card, 'HORIZONTAL', { name: 'Info', primaryAxisAlignItems: 'SPACE_BETWEEN', itemSpacing: 12 }); fillW(info);
  const col = F(info, 'VERTICAL', { itemSpacing: 4, name: 'Texto' }); fillW(col);
  const tn = await T(col, 'Ápice 01', 'Display/XS', 'giz', { name: 'Nome' });
  const tt = await T(col, 'Placa de carbono. 82% de retorno.', 'Texto/S', 'concreto', { name: 'Tagline', fill: true });
  const tp = await T(info, 'R$ 1.199,90', 'Texto/M Forte', 'giz', { name: 'Preço' });
  const dots = F(card, 'HORIZONTAL', { name: 'Cores', itemSpacing: 8 });
  for (const c of ['brasa', 'giz', 'asfalto', 'lima']) { const e = figma.createEllipse(); e.resize(14, 14); e.fills = [paint(c)]; e.strokes = [paint('linha')]; e.strokeWeight = 1; dots.appendChild(e); }
  tn.componentPropertyReferences = { characters: card.addComponentProperty('Nome', 'TEXT', 'Ápice 01') };
  tt.componentPropertyReferences = { characters: card.addComponentProperty('Tagline', 'TEXT', 'Placa de carbono. 82% de retorno.') };
  tp.componentPropertyReferences = { characters: card.addComponentProperty('Preço', 'TEXT', 'R$ 1.199,90') };
  sl2.componentPropertyReferences = { visible: card.addComponentProperty('Segundo selo', 'BOOLEAN', true) };
  card.description = 'Card do catálogo. Troque o preenchimento de "Imagem do produto" pela miniatura da cor.';
  s7.appendChild(card); card.x = 40; card.y = 60; C.card = card;

  // Campo
  const fld = figma.createComponent(); fld.name = 'Campo';
  fld.layoutMode = 'VERTICAL'; fld.resize(360, 10); fld.primaryAxisSizingMode = 'AUTO'; fld.counterAxisSizingMode = 'FIXED'; fld.itemSpacing = 8; fld.fills = [];
  const fl = await T(fld, 'E-mail', 'Rótulo', 'concreto', { name: 'Rótulo' });
  const fb = F(fld, 'HORIZONTAL', { name: 'Caixa', paddingLeft: 16, paddingRight: 16, counterAxisAlignItems: 'CENTER' });
  fb.resize(360, 52); fb.counterAxisSizingMode = 'FIXED'; fillW(fb); fb.strokes = [paint('linha')]; fb.strokeWeight = 1; fb.fills = [paint('grafite')]; radius(fb);
  const fv = await T(fb, 'voce@exemplo.com', 'Texto/M', 'concreto', { name: 'Valor' });
  fl.componentPropertyReferences = { characters: fld.addComponentProperty('Rótulo', 'TEXT', 'E-mail') };
  fv.componentPropertyReferences = { characters: fld.addComponentProperty('Valor', 'TEXT', 'voce@exemplo.com') };
  s7.appendChild(fld); fld.x = 400; fld.y = 60; C.campo = fld;

  // Tamanho
  const sz = [];
  for (const d of [['Padrão', null, 'giz', 'linha'], ['Selecionado', 'giz', 'asfalto', null], ['Esgotado', null, 'concreto', 'linha']]) {
    const c = figma.createComponent(); c.name = 'Estado=' + d[0];
    c.layoutMode = 'HORIZONTAL'; c.resize(64, 48); c.primaryAxisSizingMode = 'FIXED'; c.counterAxisSizingMode = 'FIXED'; c.primaryAxisAlignItems = 'CENTER'; c.counterAxisAlignItems = 'CENTER';
    c.fills = d[1] ? [paint(d[1])] : []; if (d[3]) { c.strokes = [paint(d[3])]; c.strokeWeight = 1; } radius(c);
    const t = await T(c, '41', 'Texto/M Forte', d[2], { name: 'Número' }); if (d[0] === 'Esgotado') t.textDecoration = 'STRIKETHROUGH';
    s7.appendChild(c); sz.push(c);
  }
  const ss = figma.combineAsVariants(sz, s7); ss.name = 'Tamanho';
  ss.layoutMode = 'HORIZONTAL'; ss.primaryAxisSizingMode = 'AUTO'; ss.counterAxisSizingMode = 'AUTO'; ss.itemSpacing = 12; pad(ss, 20); ss.fills = [paint('grafite')];
  const kz = ss.addComponentProperty('Número', 'TEXT', '41');
  for (const c of ss.children) c.findOne((n) => n.name === 'Número').componentPropertyReferences = { characters: kz };
  ss.x = 400; ss.y = 200; C.tamanho = ss;

  // Amostra de cor
  const sw = [];
  for (const v of ['Não', 'Sim']) {
    const c = figma.createComponent(); c.name = 'Selecionada=' + v; c.resize(44, 44); c.fills = []; c.cornerRadius = 22;
    if (v === 'Sim') { c.strokes = [paint('giz')]; c.strokeWeight = 2; } else { c.strokes = [paint('linha')]; c.strokeWeight = 1; }
    const e = figma.createEllipse(); e.name = 'Cor'; e.resize(32, 32); c.appendChild(e); e.x = 6; e.y = 6; e.fills = [paint('brasa')]; e.constraints = { horizontal: 'CENTER', vertical: 'CENTER' };
    s7.appendChild(c); sw.push(c);
  }
  const sws = figma.combineAsVariants(sw, s7); sws.name = 'Amostra de cor';
  sws.layoutMode = 'HORIZONTAL'; sws.primaryAxisSizingMode = 'AUTO'; sws.counterAxisSizingMode = 'AUTO'; sws.itemSpacing = 12; pad(sws, 20); sws.fills = [paint('grafite')];
  sws.x = 400; sws.y = 320; C.cor = sws;
  s7.resizeWithoutConstraints(900, 560);

  // Rodapé
  const s8 = section('Rodapé', 0, 1340, 1520, 800);
  const ft = figma.createComponent(); ft.name = 'Rodapé';
  ft.layoutMode = 'VERTICAL'; ft.resize(1440, 10); ft.primaryAxisSizingMode = 'AUTO'; ft.counterAxisSizingMode = 'FIXED';
  ft.paddingLeft = ft.paddingRight = 48; ft.paddingTop = 96; ft.paddingBottom = 32; ft.itemSpacing = 64; ft.fills = [paint('asfalto')];
  ft.strokes = [paint('linha')]; ft.strokeTopWeight = 1; ft.strokeBottomWeight = 0; ft.strokeLeftWeight = 0; ft.strokeRightWeight = 0;
  const grid = F(ft, 'HORIZONTAL', { itemSpacing: 48, name: 'Colunas' }); fillW(grid);
  const c0 = F(grid, 'VERTICAL', { itemSpacing: 20, name: 'Marca' }); fillW(c0);
  c0.appendChild(cA.createInstance());
  await T(c0, 'Tênis de corrida para quem procura o ponto mais alto. Projetado em São Paulo.', 'Texto/S', 'concreto', { w: 320 });
  for (const d of [['Loja', ['Lançamentos', 'Estrada', 'Pista', 'Trilha', 'Dia a dia', 'Acessórios']], ['Vértice', ['Ápice 01', 'Manifesto', 'Loja conceito', 'Campanha']], ['Ajuda', ['Trocas em 30 dias', 'Guia de tamanhos', 'Frete', 'Contato']]]) {
    const c = F(grid, 'VERTICAL', { itemSpacing: 12, name: d[0] }); c.resize(200, 10); c.primaryAxisSizingMode = 'AUTO'; c.counterAxisSizingMode = 'FIXED';
    await T(c, d[0], 'Rótulo', 'brasa');
    for (const i of d[1]) await T(c, i, 'Texto/S', 'giz');
  }
  const big = F(ft, 'HORIZONTAL', { itemSpacing: 28, counterAxisAlignItems: 'CENTER', name: 'Assinatura gigante' });
  const bsi = cS.createInstance(); big.appendChild(bsi); bsi.rescale(4.6);
  await T(big, 'Vértice', 'Display/XXL', 'giz');
  const legal = F(ft, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', name: 'Legal' }); fillW(legal);
  await T(legal, 'Vértice® é uma marca fictícia criada para portfólio. Nenhum produto é vendido de verdade.', 'Texto/S', 'concreto');
  await T(legal, '© 2026', 'Texto/S', 'concreto');
  s8.appendChild(ft); ft.x = 40; ft.y = 60; s8.resizeWithoutConstraints(1520, ft.height + 120); C.rodape = ft;

  // Fundamentos: cores e tipografia
  const s9 = section('Fundamentos', 1600, 380, 900, 900);
  const fund = F(s9, 'VERTICAL', { itemSpacing: 40, name: 'Fundamentos' }); pad(fund, 40); fund.fills = [paint('asfalto')]; fund.x = 40; fund.y = 60;
  const cores = F(fund, 'HORIZONTAL', { itemSpacing: 16, name: 'Cores' });
  for (const d of [['asfalto', '60%'], ['grafite', 'superfícies'], ['concreto', 'texto 2º'], ['giz', '25%'], ['brasa', 'ação · 10%'], ['lima', 'destaque · ≤5%']]) {
    const c = F(cores, 'VERTICAL', { itemSpacing: 8 });
    const r = rect(c, 120, 120, [paint(d[0])], d[0]); r.strokes = [paint('linha')]; r.strokeWeight = 1; radius(r);
    await T(c, d[0], 'Texto/M Forte', 'giz'); await T(c, HEX[d[0]] + ' · ' + d[1], 'Texto/S', 'concreto');
  }
  for (const k of ['Display/XL', 'Display/L', 'Display/M', 'Display/S', 'Texto/L', 'Texto/M', 'Rótulo']) {
    const row = F(fund, 'HORIZONTAL', { itemSpacing: 24, counterAxisAlignItems: 'BASELINE' });
    const l = await T(row, k, 'Texto/S', 'concreto'); l.resize(120, l.height);
    await T(row, k.indexOf('Display') === 0 ? 'Vá ao vértice' : 'Corra mais longe com menos esforço.', k, 'giz');
  }
  s9.resizeWithoutConstraints(fund.width + 80, fund.height + 120);
}

/* ================================================================ AJUDANTES DE TELA */
function page(sitePage, name, x) {
  const w = figma.createFrame(); w.name = name; sitePage.appendChild(w);
  w.layoutMode = 'VERTICAL'; w.resize(1440, 100); w.counterAxisSizingMode = 'FIXED'; w.primaryAxisSizingMode = 'AUTO';
  w.fills = [paint('asfalto')]; w.clipsContent = true; w.x = x; w.y = 0;
  return w;
}
function navOn(w, transparent, count) {
  const n = C.nav.createInstance(); w.appendChild(n); abs(n, 0, 0); n.constraints = { horizontal: 'STRETCH', vertical: 'MIN' };
  if (transparent) n.fills = [];
  if (count) setP(n, { 'Itens na sacola': count });
  return n;
}
function S(w, name, o) {
  const s = F(w, 'VERTICAL', Object.assign({ name, paddingLeft: 48, paddingRight: 48, paddingTop: 128, paddingBottom: 128, itemSpacing: 48 }, o || {}));
  fillW(s); return s;
}
function btn(parent, variante, label, seta) {
  const b = C.botao.children.find((c) => c.name === 'Variante=' + variante).createInstance(); parent.appendChild(b);
  setP(b, { Rótulo: label, 'Mostrar seta': seta !== false }); return b;
}
function selo(parent, tom, txt) { const s = C.selo.children.find((c) => c.name === 'Tom=' + tom).createInstance(); parent.appendChild(s); setP(s, { Texto: txt }); return s; }
function rot(parent, n, t) { const r = C.rotulo.createInstance(); parent.appendChild(r); setP(r, { 'Número': n, 'Título': t }); return r; }
function size(parent, n, st) { const s = C.tamanho.children.find((c) => c.name === 'Estado=' + (st || 'Padrão')).createInstance(); parent.appendChild(s); setP(s, { 'Número': String(n) }); return s; }
function swatch(parent, cor, sel) {
  const s = C.cor.children.find((c) => c.name === 'Selecionada=' + (sel ? 'Sim' : 'Não')).createInstance(); parent.appendChild(s);
  const e = s.findOne((n) => n.name === 'Cor');
  if (Array.isArray(cor)) e.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[1, 1, -0.5], [-1, 1, 0.5]], gradientStops: [stop(0.5, cor[0]), stop(0.5, cor[1])] }];
  else e.fills = [paint(cor)];
  return s;
}
function campo(parent, r, v, w) { const c = C.campo.createInstance(); parent.appendChild(c); setP(c, { 'Rótulo': r, Valor: v }); if (w === 'fill') fillW(c); else if (w) c.resize(w, c.height); return c; }
const PRODUCTS = [
  { nome: 'Ápice 01', tag: 'Placa de carbono. 82% de retorno.', preco: 'R$ 1.199,90', img: 'brasa', s1: ['Lima', 'Novo'], s2: 'Carbono', cores: ['brasa', 'giz', 'asfalto', 'lima'] },
  { nome: 'Pico 02', tag: 'Amortecimento alto para rodar longe.', preco: 'R$ 799,90', img: 'noite', s1: ['Giz', 'Mais vendido'] },
  { nome: 'Arranque', tag: 'Feito para os últimos 400 metros.', preco: 'R$ 999,90', img: 'pista2', s1: ['Lima', 'Pista'] },
  { nome: 'Cume Trail', tag: 'Tração em qualquer chão.', preco: 'R$ 899,90', img: 'giz2', s1: ['Brasa', '−15%'] },
  { nome: 'Base', tag: 'O primeiro tênis de quem começa a correr.', preco: 'R$ 549,90', img: 'giz', s1: ['Contorno', 'Dia a dia'] },
  { nome: 'Base Pro', tag: 'Rodagem diária com espuma de prova.', preco: 'R$ 699,90', img: 'pista', s1: ['Lima', 'Novo'] },
];
function card(parent, p, w) {
  const c = C.card.createInstance(); parent.appendChild(c);
  setP(c, { Nome: p.nome, Tagline: p.tag, 'Preço': p.preco, 'Segundo selo': !!p.s2 });
  c.findOne((n) => n.name === 'Imagem do produto').fills = [imgPaint(p.img, 'FIT')];
  const s1 = c.findOne((n) => n.name === 'Selo 1');
  setP(s1, { Tom: p.s1[0], Texto: p.s1[1] });
  if (p.s2) setP(c.findOne((n) => n.name === 'Selo 2'), { Texto: p.s2 });
  if (w) { c.resize(w, c.height); try { c.layoutSizingVertical = 'HUG'; } catch (e) {} }
  return c;
}
function slash(parent, w, h, color, corner) {
  // corte inclinado de 15° num canto
  const d = Math.round(h * 0.268);
  const pts = corner === 'tl' ? `0,0 ${d},0 0,${h}` : `${w},0 ${w},${h} ${w - d},${h}`;
  const n = figma.createNodeFromSvg(`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><polygon points="${pts}" fill="#000"/></svg>`);
  n.name = 'Corte 15°'; n.fills = []; parent.appendChild(n);
  for (const v of n.findAll((x) => x.type === 'VECTOR')) v.fills = [paint(color)];
  return n;
}

/* ================================================================ HOME */
async function buildHome(sp, x) {
  const w = page(sp, 'Home', x);

  // Hero
  const hero = box(w, 1440, 1000, 'Hero 3D');
  hero.fills = [paint('asfalto'), rgrad([stop(0, '#FF4A1C', 0.55), stop(0.55, '#232325', 0.35), stop(1, '#0E0E0F', 0)], 0.62, 0.42, 1.3)];
  const word = await T(hero, 'Ápice', 'Display/XXL', 'grafite', { size: 460, name: 'Palavra gigante' });
  word.x = (1440 - word.width) / 2; word.y = 90; word.opacity = 0.9;
  const shoe = rect(hero, 1060, 488, [imgPaint('brasa', 'FIT')], 'Tênis 3D (Ápice 01)'); shoe.x = 210; shoe.y = 170; shoe.rotation = 4;
  const left = F(hero, 'VERTICAL', { itemSpacing: 20, name: 'Título' }); left.x = 48; left.y = 690;
  const chips = F(left, 'HORIZONTAL', { itemSpacing: 8 }); selo(chips, 'Lima', 'Novo'); selo(chips, 'Contorno', 'Placa de carbono');
  await T(left, 'Vá ao vértice.', 'Display/XL', 'giz');
  await T(left, 'Ápice 01. 198 g, 82% de retorno de energia e uma placa de carbono que transforma impacto em impulso.', 'Texto/L', 'concreto', { w: 520 });
  const right = F(hero, 'VERTICAL', { itemSpacing: 20, counterAxisAlignItems: 'MAX', name: 'Compra rápida' });
  const sws = F(right, 'HORIZONTAL', { itemSpacing: 4, counterAxisAlignItems: 'CENTER' });
  await T(sws, 'Asfalto / Brasa', 'Texto/S', 'concreto'); const sp1 = F(sws, 'HORIZONTAL', { itemSpacing: 0 }); sp1.resize(12, 1);
  swatch(sws, ['#1c1c1f', '#FF4A1C'], true); swatch(sws, ['#E9E6DF', '#D7FF3A']); swatch(sws, ['#0E0E0F', '#1C1C1F']); swatch(sws, ['#FF4A1C', '#F2F0EB']);
  await T(right, 'R$ 1.199,90', 'Display/S', 'giz');
  const bts = F(right, 'HORIZONTAL', { itemSpacing: 12 }); btn(bts, 'Primário', 'Conhecer o Ápice'); btn(bts, 'Contorno', 'Comprar', false);
  right.x = 1440 - 48 - right.width; right.y = 1000 - 80 - right.height;
  const role = F(hero, 'VERTICAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER', name: 'Role' });
  await T(role, 'Role', 'Rótulo', 'concreto'); const ln = rect(role, 1.5, 40, [paint('brasa')], 'Linha'); role.x = 710; role.y = 920;
  const hint = F(hero, 'HORIZONTAL', { itemSpacing: 8, name: 'Dica' }); pad(hint, 14, 8); hint.cornerRadius = 40; hint.strokes = [paint('linha')]; hint.strokeWeight = 1;
  await T(hint, 'Arraste para girar 360°', 'Rótulo', 'giz'); hint.x = 1120; hint.y = 200;

  // Faixa
  const strip = box(w, 1440, 150, 'Faixa em marquee'); strip.fills = [paint('asfalto')];
  const band = F(strip, 'HORIZONTAL', { itemSpacing: 36, counterAxisAlignItems: 'CENTER', name: 'Faixa Brasa' }); pad(band, 40, 18); band.fills = [paint('brasa')];
  for (let i = 0; i < 3; i++) for (const s of ['Vá ao vértice', '✕', '198 g', '✕', '82% de retorno', '✕', 'Placa de carbono', '✕']) await T(band, s, 'Display/S', 'asfalto');
  band.x = -60; band.y = 30; band.rotation = -2.5;

  // Teaser Ápice
  const t = S(w, '01 Ápice 01', { layoutMode: 'HORIZONTAL', itemSpacing: 64, counterAxisAlignItems: 'CENTER' });
  const tl = F(t, 'VERTICAL', { itemSpacing: 28 }); fillW(tl);
  rot(tl, '01', 'Ápice 01');
  await T(tl, '82% de retorno. Sente aí.', 'Display/L', 'giz', { w: 560 });
  await T(tl, 'Por dentro do Ápice 01 tem uma espuma que devolve a energia de cada pisada e uma placa de carbono que empurra você para frente. O resto a gente mostra na página dele.', 'Texto/L', 'concreto', { w: 540 });
  const stats = F(tl, 'HORIZONTAL', { itemSpacing: 48, name: 'Números' });
  for (const d of [['198', 'gramas'], ['82%', 'retorno de energia'], ['8 mm', 'de drop']]) { const s = F(stats, 'VERTICAL', { itemSpacing: 6 }); await T(s, d[0], 'Display/L', 'lima'); await T(s, d[1], 'Rótulo', 'concreto'); }
  btn(tl, 'Lima', 'Entre na experiência');
  const tr = box(t, 680, 600, 'Pontilhado + perfil'); tr.fills = [paint('grafite'), rgrad([stop(0, '#D7FF3A', 0.22), stop(1, '#232325', 0)], 0.5, 0.55, 1.1)]; radius(tr);
  for (let yy = 24; yy < 600; yy += 24) for (let xx = 24; xx < 680; xx += 24) { const e = figma.createEllipse(); e.resize(2, 2); e.x = xx; e.y = yy; e.fills = [solid('#F2F0EB', 0.08)]; tr.appendChild(e); }
  const dotsGroup = figma.group(tr.children.slice(), tr); dotsGroup.name = 'Pontilhado (Paper Shaders)';
  const pf = rect(tr, 640, 252, [imgPaint('perfil', 'FIT')], 'Ápice 01 de perfil'); pf.x = 20; pf.y = 170;

  // Lançamentos
  const l = S(w, '02 Lançamentos', { paddingRight: 0 });
  const lh = F(l, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX', paddingRight: 48 }); fillW(lh);
  const lht = F(lh, 'VERTICAL', { itemSpacing: 20 }); rot(lht, '02', 'Lançamentos'); await T(lht, 'Escolha seu par', 'Display/L', 'giz');
  btn(lh, 'Contorno', 'Ver a loja');
  const rail = F(l, 'HORIZONTAL', { itemSpacing: 24, name: 'Trilho horizontal', clipsContent: true }); fillW(rail);
  for (const p of PRODUCTS.slice(0, 5)) card(rail, p, 340);
  const prog = F(l, 'HORIZONTAL', { itemSpacing: 0, name: 'Progresso' }); prog.resize(1344, 2); prog.primaryAxisSizingMode = 'FIXED'; prog.counterAxisSizingMode = 'FIXED'; prog.fills = [paint('linha')];
  rect(prog, 420, 2, [paint('brasa')], 'Progresso');

  // Coleções
  const co = S(w, '03 Coleções', { paddingTop: 64 });
  const coh = F(co, 'VERTICAL', { itemSpacing: 20 }); rot(coh, '03', 'Coleções'); await T(coh, 'Cada chão pede um tênis', 'Display/L', 'giz');
  const tiles = F(co, 'HORIZONTAL', { itemSpacing: 16, name: 'Coleções' }); fillW(tiles);
  const cols = [
    ['Estrada', 'Asfalto, longas distâncias e recordes pessoais.', [stop(0, '#FF4A1C'), stop(1, '#0E0E0F')], 'giz'],
    ['Pista', 'Leveza máxima para tiros e provas curtas.', [stop(0, '#D7FF3A'), stop(1, '#232325')], 'asfalto'],
    ['Trilha', 'Tração e proteção para terra, pedra e lama.', [stop(0, '#8C8B87'), stop(1, '#0E0E0F')], 'giz'],
    ['Dia a dia', 'Conforto para rodar todos os dias.', [stop(0, '#F2F0EB'), stop(1, '#8C8B87')], 'asfalto'],
  ];
  for (const d of cols) {
    const tile = F(tiles, 'VERTICAL', { itemSpacing: 12, primaryAxisAlignItems: 'MAX', name: d[0], clipsContent: true }); pad(tile, 28);
    tile.resize(324, 480); tile.primaryAxisSizingMode = 'FIXED'; fillW(tile);
    tile.fills = [vgrad(d[2]), rgrad([stop(0, '#F2F0EB', 0.15), stop(1, '#F2F0EB', 0)], 0.8, 0.2, 0.9)]; radius(tile);
    const ar = await T(tile, '↗', 'Display/S', d[3]); abs(ar, 324 - 56, 24); ar.constraints = { horizontal: 'MAX', vertical: 'MIN' };
    await T(tile, d[0], 'Display/M', d[3]); await T(tile, d[1], 'Texto/S', d[3], { fill: true });
    const cut = slash(tile, 129, 480, 'asfalto', 'tl'); abs(cut, 0, 0);
  }

  // Manifesto
  const m = S(w, '04 Manifesto', { counterAxisAlignItems: 'CENTER', paddingTop: 160, paddingBottom: 160 });
  rot(m, '04', 'Manifesto');
  const mt = await T(m, 'Todo limite tem um ponto mais alto. A gente corre até ele. Depois, procura o próximo.', 'Display/L', 'concreto', { w: 1100, align: 'CENTER' });
  mt.setRangeFills(0, 58, [paint('giz')]);
  mt.setRangeFills(19, 34, [paint('brasa')]);

  // Campanha
  const camp = box(w, 1440, 860, 'Campanha — Sem linha de chegada');
  camp.fills = [imgPaint('camp'), vgrad([stop(0, '#0E0E0F', 0.1), stop(0.55, '#0E0E0F', 0.2), stop(1, '#0E0E0F', 0.95)])];
  const ct = F(camp, 'VERTICAL', { itemSpacing: 28 }); ct.x = 48;
  selo(ct, 'Giz', 'Campanha 2026');
  await T(ct, 'Sem linha de chegada.', 'Display/XL', 'giz', { w: 900 });
  btn(ct, 'Contorno', 'Ver a campanha');
  ct.y = 860 - 96 - ct.height;

  // Loja conceito
  const lc = S(w, '05 Loja conceito', { layoutMode: 'HORIZONTAL', itemSpacing: 64, counterAxisAlignItems: 'CENTER' });
  const li = rect(lc, 760, 520, [imgPaint('loja')], 'Átrio de metal perfurado'); radius(li);
  const lt = F(lc, 'VERTICAL', { itemSpacing: 24 }); fillW(lt);
  rot(lt, '05', 'Loja conceito'); await T(lt, 'Vértice Paulista', 'Display/L', 'giz', { fill: true });
  await T(lt, 'Um átrio de metal perfurado sob uma cúpula de vidro. Teste o Ápice 01 na esteira, analise sua pisada e saia correndo.', 'Texto/L', 'concreto', { fill: true });
  btn(lt, 'Contorno', 'Conhecer a loja');

  // Newsletter
  const nl = S(w, 'Newsletter', { layoutMode: 'HORIZONTAL', primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX', paddingTop: 96, paddingBottom: 96 });
  nl.fills = [paint('lima')];
  const nll = F(nl, 'VERTICAL', { itemSpacing: 16 });
  await T(nll, 'Largue na frente.', 'Display/XL', 'asfalto');
  await T(nll, 'Lançamentos e treinos no seu e-mail. Este é um site de portfólio: nada é enviado.', 'Texto/L', 'asfalto', { w: 560 });
  const nlr = F(nl, 'HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'MAX' });
  const cf = campo(nlr, 'Seu e-mail', 'voce@exemplo.com', 380);
  for (const n of cf.findAll((x) => x.type === 'TEXT' && x.name === 'Rótulo')) n.fills = [paint('asfalto')];
  btn(nlr, 'Escuro', 'Quero receber');

  w.appendChild(C.rodape.createInstance());
  navOn(w, true);
  return w;
}

/* ================================================================ LOJA */
async function buildLoja(sp, x) {
  const w = page(sp, 'Loja', x);
  const head = box(w, 1440, 460, 'Cabeçalho (pontilhado)');
  head.fills = [paint('asfalto'), rgrad([stop(0, '#FF4A1C', 0.35), stop(1, '#0E0E0F', 0)], 0.85, 0.1, 1.2)];
  for (let yy = 100; yy < 460; yy += 14) for (let xx = 760; xx < 1440; xx += 14) {
    const dd = Math.hypot(xx - 1300, yy - 120); const r = Math.max(0, 5 - dd / 110);
    if (r > 0.6) { const e = figma.createEllipse(); e.resize(r, r); e.x = xx; e.y = yy; e.fills = [paint('brasa')]; head.appendChild(e); }
  }
  const dg = figma.group(head.children.slice(), head); dg.name = 'Pontilhado (dithering)';
  const hl = F(head, 'VERTICAL', { itemSpacing: 16 }); hl.x = 48; hl.y = 170;
  await T(hl, 'Início  /  Loja', 'Rótulo', 'concreto');
  await T(hl, 'Loja', 'Display/XXL', 'giz');
  await T(hl, '6 tênis. 4 chãos. Escolha o seu.', 'Texto/L', 'concreto');

  // barra de filtros
  const bar = F(w, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', name: 'Filtros rápidos' }); fillW(bar); pad(bar, 48, 20);
  bar.strokes = [paint('linha')]; bar.strokeTopWeight = 1; bar.strokeBottomWeight = 1; bar.strokeLeftWeight = 0; bar.strokeRightWeight = 0;
  const pills = F(bar, 'HORIZONTAL', { itemSpacing: 8 });
  for (const [i, c] of ['Todos', 'Estrada', 'Pista', 'Trilha', 'Dia a dia', 'Acessórios'].entries()) {
    const p = F(pills, 'HORIZONTAL', {}); pad(p, 18, 10); p.cornerRadius = 40;
    if (i === 0) p.fills = [paint('giz')]; else { p.strokes = [paint('linha')]; p.strokeWeight = 1; }
    await T(p, c, 'Texto/S', i === 0 ? 'asfalto' : 'giz', { medium: true });
  }
  const sr = F(bar, 'HORIZONTAL', { itemSpacing: 24, counterAxisAlignItems: 'CENTER' });
  await T(sr, '6 produtos', 'Texto/S', 'concreto'); await T(sr, 'Ordenar: Lançamentos  ▾', 'Texto/S', 'giz', { medium: true });

  // corpo
  const body = F(w, 'HORIZONTAL', { itemSpacing: 48, name: 'Catálogo' }); fillW(body); pad(body, 48, 48); body.paddingBottom = 128;
  const side = F(body, 'VERTICAL', { itemSpacing: 40, name: 'Filtros' }); side.resize(260, 10); side.counterAxisSizingMode = 'FIXED';
  const g1 = F(side, 'VERTICAL', { itemSpacing: 16 }); fillW(g1); await T(g1, 'Tamanho', 'Rótulo', 'concreto');
  const sg = F(g1, 'HORIZONTAL', { itemSpacing: 8, layoutWrap: 'WRAP', counterAxisSpacing: 8 }); fillW(sg);
  [38, 39, 40, 41, 42, 43, 44, 45].forEach((n) => size(sg, n, n === 41 ? 'Selecionado' : n === 45 ? 'Esgotado' : 'Padrão'));
  const g2 = F(side, 'VERTICAL', { itemSpacing: 16 }); await T(g2, 'Cor', 'Rótulo', 'concreto');
  const cg = F(g2, 'HORIZONTAL', { itemSpacing: 8 }); swatch(cg, 'brasa', true); swatch(cg, 'giz'); swatch(cg, 'asfalto'); swatch(cg, 'lima');
  const g3 = F(side, 'VERTICAL', { itemSpacing: 16 }); fillW(g3); await T(g3, 'Preço', 'Rótulo', 'concreto');
  const track = box(g3, 260, 20, 'Faixa de preço'); track.clipsContent = false;
  rect(track, 260, 2, [paint('linha')], 'Trilho').y = 9; const on = rect(track, 170, 2, [paint('brasa')], 'Faixa'); on.x = 30; on.y = 9;
  for (const xx of [30, 200]) { const k = figma.createEllipse(); k.resize(16, 16); k.x = xx - 8; k.y = 2; k.fills = [paint('giz')]; track.appendChild(k); }
  const pr = F(g3, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); fillW(pr); await T(pr, 'R$ 499', 'Texto/S', 'giz'); await T(pr, 'R$ 1.299', 'Texto/S', 'giz');
  const g4 = F(side, 'VERTICAL', { itemSpacing: 12 }); await T(g4, 'Tecnologia', 'Rótulo', 'concreto');
  for (const [i, s] of ['Placa de carbono', 'Espuma de retorno', 'Cravos de trilha'].entries()) {
    const r = F(g4, 'HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER' }); const cb = box(r, 18, 18, 'Caixa'); cb.cornerRadius = 3;
    if (i === 0) cb.fills = [paint('brasa')]; else { cb.strokes = [paint('concreto')]; cb.strokeWeight = 1; }
    await T(r, s, 'Texto/S', 'giz');
  }
  btn(side, 'Contorno', 'Limpar filtros', false);
  const grid = F(body, 'HORIZONTAL', { itemSpacing: 24, layoutWrap: 'WRAP', counterAxisSpacing: 56, name: 'Grade' }); fillW(grid);
  const cw = Math.floor((1440 - 96 - 260 - 48 - 48) / 3);
  for (const p of PRODUCTS) card(grid, p, cw);
  // banner do herói ocupando a largura da grade
  const ban = F(grid, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', name: 'Banner Ápice 01', clipsContent: true });
  fillW(ban); pad(ban, 40); ban.fills = [paint('brasa')]; radius(ban);
  const bl = F(ban, 'VERTICAL', { itemSpacing: 12 }); selo(bl, 'Giz', 'Experiência'); await T(bl, 'Ápice 01: veja por dentro.', 'Display/M', 'asfalto'); btn(bl, 'Escuro', 'Entrar na página');
  rect(ban, 480, 220, [imgPaint('expl', 'FIT')], 'Vista explodida');

  w.appendChild(C.rodape.createInstance());
  navOn(w, false);
  return w;
}

/* ================================================================ PRODUTO */
async function buildProduto(sp, x) {
  const w = page(sp, 'Produto — Pico 02', x);
  const top = F(w, 'VERTICAL', { itemSpacing: 24, name: 'Produto' }); fillW(top); top.paddingLeft = top.paddingRight = 48; top.paddingTop = 120; top.paddingBottom = 96;
  await T(top, 'Loja  /  Estrada  /  Pico 02', 'Rótulo', 'concreto');
  const row = F(top, 'HORIZONTAL', { itemSpacing: 56, name: 'Colunas' }); fillW(row);
  const gal = F(row, 'VERTICAL', { itemSpacing: 16, name: 'Visualizador 3D + galeria' }); fillW(gal);
  const viewer = box(gal, 820, 640, 'Visualizador 3D'); fillW(viewer); viewer.fills = [paint('grafite'), rgrad([stop(0, '#F2F0EB', 0.1), stop(1, '#232325', 0)], 0.5, 0.5, 1)]; radius(viewer);
  const vi = rect(viewer, 760, 349, [imgPaint('noite', 'FIT')], 'Tênis 3D'); vi.x = 34; vi.y = 140;
  const vh = F(viewer, 'HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER' }); pad(vh, 14, 8); vh.cornerRadius = 40; vh.strokes = [paint('linha')]; vh.strokeWeight = 1;
  await T(vh, 'Arraste para girar · role para zoom', 'Rótulo', 'giz'); vh.x = 24; vh.y = 588;
  const zb = F(viewer, 'VERTICAL', { itemSpacing: 8 }); zb.x = 848 - 24 - 44; zb.y = 24;
  for (const ic of ['plus', 'minus']) { const b = F(zb, 'HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }); b.resize(44, 44); b.primaryAxisSizingMode = 'FIXED'; b.counterAxisSizingMode = 'FIXED'; b.cornerRadius = 22; b.strokes = [paint('linha')]; b.strokeWeight = 1; b.appendChild(C.icon[ic].createInstance()); }
  const th = F(gal, 'HORIZONTAL', { itemSpacing: 16, name: 'Miniaturas' }); fillW(th);
  for (const [i, k] of ['noite', 'perfil', 'brasa', 'giz'].entries()) {
    const t = box(th, 190, 140, 'Miniatura'); fillW(t); t.fills = [paint('grafite')]; radius(t);
    if (i === 0) { t.strokes = [paint('giz')]; t.strokeWeight = 1.5; }
    const im = rect(t, 170, 78, [imgPaint(k, 'FIT')], 'Imagem'); im.x = 10; im.y = 31; im.constraints = { horizontal: 'SCALE', vertical: 'CENTER' };
  }
  const info = F(row, 'VERTICAL', { itemSpacing: 28, name: 'Compra' }); info.resize(440, 10); info.counterAxisSizingMode = 'FIXED';
  const ch = F(info, 'HORIZONTAL', { itemSpacing: 8 }); selo(ch, 'Giz', 'Mais vendido'); selo(ch, 'Contorno', 'Estrada');
  const tt = F(info, 'VERTICAL', { itemSpacing: 12 }); fillW(tt);
  await T(tt, 'Pico 02', 'Display/XL', 'giz'); await T(tt, 'Amortecimento alto para rodar longe.', 'Texto/L', 'concreto', { fill: true });
  const pr = F(info, 'HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'BASELINE' }); await T(pr, 'R$ 799,90', 'Display/S', 'giz'); await T(pr, 'ou 10× de R$ 79,99', 'Texto/S', 'concreto');
  const cr = F(info, 'VERTICAL', { itemSpacing: 12 }); await T(cr, 'Cor: Noite total', 'Rótulo', 'concreto');
  const cs = F(cr, 'HORIZONTAL', { itemSpacing: 8 }); swatch(cs, ['#0E0E0F', '#1C1C1F'], true); swatch(cs, ['#1c1c1f', '#FF4A1C']); swatch(cs, ['#E9E6DF', '#D7FF3A']);
  const szw = F(info, 'VERTICAL', { itemSpacing: 12 }); fillW(szw);
  const szh = F(szw, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); fillW(szh); await T(szh, 'Tamanho (BR)', 'Rótulo', 'concreto'); await T(szh, 'Guia de tamanhos', 'Texto/S', 'giz', { medium: true });
  const sg = F(szw, 'HORIZONTAL', { itemSpacing: 8, layoutWrap: 'WRAP', counterAxisSpacing: 8 }); fillW(sg);
  [37, 38, 39, 40, 41, 42, 43, 44, 45, 46].forEach((n) => size(sg, n, n === 42 ? 'Selecionado' : (n === 37 || n === 46) ? 'Esgotado' : 'Padrão'));
  const ba = F(info, 'HORIZONTAL', { itemSpacing: 12 }); fillW(ba);
  const add = btn(ba, 'Primário', 'Adicionar à sacola'); fillW(add);
  const fav = F(ba, 'HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', name: 'Favoritar' }); fav.resize(60, 60); fav.primaryAxisSizingMode = 'FIXED'; fav.counterAxisSizingMode = 'FIXED'; fav.strokes = [paint('giz')]; fav.strokeWeight = 1.5; radius(fav); fav.appendChild(C.icon.heart.createInstance());
  const ben = F(info, 'VERTICAL', { itemSpacing: 0, name: 'Benefícios' }); fillW(ben);
  for (const s of ['Frete grátis acima de R$ 499', 'Trocas em 30 dias, sem pergunta', 'Retire na loja conceito, na Paulista']) {
    const r = F(ben, 'HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER' }); fillW(r); pad(r, 0, 14);
    r.strokes = [paint('linha')]; r.strokeTopWeight = 1; r.strokeBottomWeight = 0; r.strokeLeftWeight = 0; r.strokeRightWeight = 0;
    rect(r, 8, 8, [paint('lima')], 'Marcador'); await T(r, s, 'Texto/S', 'giz');
  }

  // especificações
  const sp2 = S(w, 'Especificações', { paddingTop: 96, paddingBottom: 96 }); sp2.fills = [paint('grafite')];
  rot(sp2, '01', 'Especificações');
  const nums = F(sp2, 'HORIZONTAL', { itemSpacing: 24 }); fillW(nums);
  for (const d of [['245 g', 'Peso (tam. 42)'], ['10 mm', 'Drop'], ['71%', 'Retorno de energia'], ['38 mm', 'Altura do calcanhar']]) {
    const c = F(nums, 'VERTICAL', { itemSpacing: 10 }); fillW(c); pad(c, 0, 24);
    c.strokes = [paint('linha')]; c.strokeTopWeight = 1; c.strokeBottomWeight = 0; c.strokeLeftWeight = 0; c.strokeRightWeight = 0;
    await T(c, d[0], 'Display/L', 'giz'); await T(c, d[1], 'Rótulo', 'concreto');
  }

  // avaliações
  const av = S(w, 'Avaliações (exemplo)', { paddingTop: 96, paddingBottom: 96 });
  const avh = F(av, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX' }); fillW(avh);
  const avl = F(avh, 'VERTICAL', { itemSpacing: 16 }); rot(avl, '02', 'Avaliações'); await T(avl, '4,7 de 5', 'Display/L', 'giz');
  await T(avh, 'Avaliações fictícias, criadas como exemplo para este portfólio.', 'Texto/S', 'concreto');
  const rv = F(av, 'HORIZONTAL', { itemSpacing: 24 }); fillW(rv);
  for (const d of [['Rodei 21 km no primeiro dia', '“Macio sem ser mole. No km 18 a perna ainda estava inteira.”', 'Ana, 34 · São Paulo'], ['Treino diário resolvido', '“Uso de segunda a sábado. A espuma não cansou depois de 300 km.”', 'Rafa, 28 · Curitiba'], ['Calça um número a mais', '“Forma justa no meio do pé. Para pé largo, suba meio número.”', 'Bia, 41 · Recife']]) {
    const c = F(rv, 'VERTICAL', { itemSpacing: 16 }); fillW(c); pad(c, 28); c.fills = [paint('grafite')]; radius(c);
    selo(c, 'Contorno', 'Exemplo'); await T(c, '★★★★★', 'Texto/M Forte', 'lima'); await T(c, d[0], 'Display/XS', 'giz', { fill: true });
    await T(c, d[1], 'Texto/M', 'concreto', { fill: true }); await T(c, d[2], 'Rótulo', 'concreto');
  }

  // complete o visual
  const cv = S(w, 'Você também vai gostar', { paddingTop: 64 });
  const cvh = F(cv, 'VERTICAL', { itemSpacing: 16 }); rot(cvh, '03', 'Complete o visual'); await T(cvh, 'Você também vai gostar', 'Display/L', 'giz');
  const cr2 = F(cv, 'HORIZONTAL', { itemSpacing: 24 }); fillW(cr2);
  for (const p of [PRODUCTS[0], PRODUCTS[5], PRODUCTS[2], PRODUCTS[4]]) card(cr2, p, 318);

  w.appendChild(C.rodape.createInstance());
  navOn(w, false);
  return w;
}

/* ================================================================ ÁPICE 01 */
async function chapter(w, n, nome, h, fills) {
  const c = box(w, 1440, h, 'Capítulo ' + n + ' — ' + nome); c.fills = fills || [paint('asfalto')];
  const tag = F(c, 'HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER', name: 'Marcador de capítulo' });
  await T(tag, n, 'Rótulo', 'brasa'); rect(tag, 32, 1.5, [paint('brasa')], 'Linha'); await T(tag, nome, 'Rótulo', 'concreto');
  tag.x = 48; tag.y = 120;
  return c;
}
async function buildApice(sp, x) {
  const w = page(sp, 'Ápice 01 — experiência', x);

  // 1 Abertura
  const c1 = await chapter(w, '01', 'Abertura', 900, [paint('asfalto'), rgrad([stop(0, '#F2F0EB', 0.12), stop(0.4, '#F2F0EB', 0), stop(1, '#0E0E0F', 0)], 0.5, 0.35, 0.9)]);
  const beam = rect(c1, 520, 900, [vgrad([stop(0, '#F2F0EB', 0.16), stop(1, '#F2F0EB', 0)])], 'Feixe de luz'); beam.x = 460; beam.y = 0;
  const sym = C.simbolo.createInstance(); c1.appendChild(sym); sym.rescale(5); sym.x = (1440 - sym.width) / 2; sym.y = 150;
  const ap = await T(c1, 'Ápice 01', 'Display/XXL', 'giz', { size: 300 }); ap.x = (1440 - ap.width) / 2; ap.y = 430;
  const sc = await T(c1, 'Role para entrar', 'Rótulo', 'concreto'); sc.x = (1440 - sc.width) / 2; sc.y = 820;

  // 2 Giro
  const c2 = await chapter(w, '02', 'Giro de apresentação', 900, [paint('asfalto'), rgrad([stop(0, '#FF4A1C', 0.4), stop(1, '#0E0E0F', 0)], 0.5, 0.55, 1)]);
  const s2 = rect(c2, 1100, 506, [imgPaint('brasa', 'FIT')], 'Tênis orbitando'); s2.x = 170; s2.y = 210;
  const orbit = figma.createEllipse(); orbit.resize(1200, 260); orbit.x = 120; orbit.y = 560; orbit.fills = []; orbit.strokes = [paint('linha')]; orbit.strokeWeight = 1; orbit.dashPattern = [6, 8]; c2.appendChild(orbit); orbit.name = 'Órbita da câmera';
  const l2 = F(c2, 'VERTICAL', { itemSpacing: 8 }); await T(l2, '198 g', 'Display/L', 'giz'); await T(l2, 'mais leve que uma maçã', 'Texto/M', 'concreto'); l2.x = 48; l2.y = 260;
  const r2 = F(c2, 'VERTICAL', { itemSpacing: 8, counterAxisAlignItems: 'MAX' }); await T(r2, 'Feito para', 'Texto/M', 'concreto'); await T(r2, 'Recordes', 'Display/L', 'giz'); r2.x = 1440 - 48 - r2.width; r2.y = 620;

  // 3 Anatomia
  const c3 = await chapter(w, '03', 'Anatomia', 1100);
  const ex = rect(c3, 760, 650, [imgPaint('expl', 'FIT')], 'Vista explodida'); ex.x = 80; ex.y = 260;
  const h3 = await T(c3, 'Cinco camadas. Nenhuma sobrando.', 'Display/L', 'giz', { w: 620 }); h3.x = 48; h3.y = 160;
  const parts = [['Cabedal', 'Malha técnica de peça única', '1 peça', 330], ['Palmilha', 'Espuma moldada', '4 mm', 470], ['Placa', 'Fibra de carbono, curva de 15°', '100% carbono', 580], ['Entressola', 'Espuma de retorno', '82%', 670], ['Solado', 'Borracha de tração', '1,5 mm', 840]];
  for (const p of parts) {
    const ln = rect(c3, 200, 1, [paint('linha')], 'Guia'); ln.x = 760; ln.y = p[3];
    const dot = figma.createEllipse(); dot.resize(9, 9); dot.x = 756; dot.y = p[3] - 4; dot.fills = [paint('brasa')]; c3.appendChild(dot);
    const lab = F(c3, 'HORIZONTAL', { itemSpacing: 24, counterAxisAlignItems: 'CENTER' });
    const a = F(lab, 'VERTICAL', { itemSpacing: 4 }); a.resize(250, 10); a.counterAxisSizingMode = 'FIXED';
    await T(a, p[0], 'Display/XS', 'giz'); await T(a, p[1], 'Texto/S', 'concreto');
    await T(lab, p[2], 'Display/M', 'lima');
    lab.x = 980; lab.y = p[3] - lab.height / 2;
  }

  // 4 Espuma
  const c4 = await chapter(w, '04', 'A espuma', 900, [paint('asfalto'), rgrad([stop(0, '#FF4A1C', 0.7), stop(0.6, '#FF4A1C', 0.1), stop(1, '#0E0E0F', 0)], 0.72, 0.55, 1)]);
  const big = await T(c4, '82%', 'Display/XXL', 'lima', { size: 380 }); big.x = 48; big.y = 230;
  const t4 = F(c4, 'VERTICAL', { itemSpacing: 16 }); await T(t4, 'Pisou, voltou.', 'Display/L', 'giz'); await T(t4, 'A espuma comprime na pisada e devolve 82% da energia no impulso. Você gasta menos para ir mais longe.', 'Texto/L', 'concreto', { w: 480 }); t4.x = 48; t4.y = 640;
  const graph = box(c4, 560, 360, 'Curva de compressão'); graph.x = 820; graph.y = 300; graph.clipsContent = false;
  const curve = figma.createNodeFromSvg('<svg width="560" height="360" viewBox="0 0 560 360" fill="none"><path d="M0 60 C120 60 160 300 280 300 C400 300 440 80 560 80" stroke="#fff" stroke-width="3"/><path d="M0 330H560" stroke="#fff" stroke-opacity=".15"/></svg>');
  curve.fills = []; graph.appendChild(curve); for (const v of curve.findAll((x) => x.type === 'VECTOR')) v.strokes = [paint('giz')];
  const gl = F(graph, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); gl.resize(560, 20); gl.primaryAxisSizingMode = 'FIXED'; gl.y = 340;
  for (const s of ['Contato', 'Compressão', 'Impulso']) await T(gl, s, 'Rótulo', 'concreto');

  // 5 Placa (raio-X)
  const c5 = await chapter(w, '05', 'Placa de carbono', 900, [paint('asfalto'), rgrad([stop(0, '#D7FF3A', 0.12), stop(1, '#0E0E0F', 0)], 0.5, 0.55, 1)]);
  const xr = rect(c5, 1060, 470, [imgPaint('xray', 'FIT')], 'Raio-X'); xr.x = 190; xr.y = 230;
  const t5 = F(c5, 'VERTICAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER' });
  await T(t5, 'A placa empurra. Você só corre.', 'Display/L', 'giz', { align: 'CENTER' });
  await T(t5, 'Fibra de carbono com a mesma curva de 15° do símbolo. Rígida na ponta, flexível no meio.', 'Texto/L', 'concreto', { w: 640, align: 'CENTER' });
  t5.x = (1440 - t5.width) / 2; t5.y = 690;

  // 6 Configurador
  const c6 = await chapter(w, '06', 'Configurador', 960, [paint('grafite')]);
  const prev = rect(c6, 820, 377, [imgPaint('giz', 'FIT')], 'Prévia ao vivo'); prev.x = 40; prev.y = 300;
  const h6 = await T(c6, 'Monte o seu.', 'Display/L', 'giz'); h6.x = 48; h6.y = 160;
  const panel = F(c6, 'VERTICAL', { itemSpacing: 32, name: 'Painel' }); pad(panel, 32); panel.fills = [paint('asfalto')]; radius(panel); panel.resize(480, 10); panel.counterAxisSizingMode = 'FIXED';
  for (const d of [['Cabedal', 'Giz', ['giz', 'asfalto', 'brasa', 'concreto'], 0], ['Entressola', 'Lima', ['lima', 'brasa', 'giz', 'grafite'], 0], ['Detalhe', 'Brasa', ['brasa', 'lima', 'asfalto', 'giz'], 0]]) {
    const g = F(panel, 'VERTICAL', { itemSpacing: 12 }); fillW(g);
    const gh = F(g, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); fillW(gh); await T(gh, d[0], 'Rótulo', 'concreto'); await T(gh, d[1], 'Texto/S', 'giz', { medium: true });
    const gs = F(g, 'HORIZONTAL', { itemSpacing: 8 }); d[2].forEach((c, i) => swatch(gs, c, i === d[3]));
  }
  const sum = F(panel, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER' }); fillW(sum); pad(sum, 0, 16);
  sum.strokes = [paint('linha')]; sum.strokeTopWeight = 1; sum.strokeBottomWeight = 0; sum.strokeLeftWeight = 0; sum.strokeRightWeight = 0;
  await T(sum, 'Sua combinação: Giz / Lima', 'Texto/M Forte', 'giz'); await T(sum, 'R$ 1.199,90', 'Texto/M Forte', 'giz');
  const b6 = btn(panel, 'Primário', 'Levar para a sacola'); fillW(b6);
  panel.x = 1440 - 48 - 480; panel.y = 200;

  // 7 Corrida noturna
  const c7 = await chapter(w, '07', 'Corrida noturna', 900, [imgPaint('hero'), vgrad([stop(0, '#0E0E0F', 0.5), stop(1, '#0E0E0F', 0.9)])]);
  const streak = rect(c7, 1440, 6, [hgrad([stop(0, '#FF4A1C', 0), stop(0.5, '#FF4A1C', 1), stop(1, '#D7FF3A', 0)])], 'Esteira de luz'); streak.x = 0; streak.y = 640;
  try { streak.effects = [{ type: 'LAYER_BLUR', radius: 4, visible: true, blurType: 'NORMAL' }]; } catch (e) { streak.effects = [{ type: 'LAYER_BLUR', radius: 4, visible: true }]; }
  const t7 = F(c7, 'VERTICAL', { itemSpacing: 16 }); await T(t7, 'A cidade dorme. Você não.', 'Display/XL', 'giz', { w: 1000 }); await T(t7, 'Refletivos 360° no cabedal e no calcanhar. Visível a 150 m no farol.', 'Texto/L', 'concreto', { w: 560 }); t7.x = 48; t7.y = 900 - 96 - t7.height;

  // 8 Comparativo
  const c8 = await chapter(w, '08', 'Comparativo', 900);
  const h8 = await T(c8, 'Ápice 01 contra a média do mercado.', 'Display/L', 'giz', { w: 800 }); h8.x = 48; h8.y = 170;
  const bars = F(c8, 'VERTICAL', { itemSpacing: 48, name: 'Barras' }); bars.resize(1344, 10); bars.counterAxisSizingMode = 'FIXED'; bars.x = 48; bars.y = 400;
  for (const d of [['Retorno de energia', '82%', 0.82, '68%', 0.68], ['Leveza (quanto menor o peso, maior a barra)', '198 g', 0.9, '245 g', 0.7], ['Rigidez da placa', '9/10', 0.9, '6/10', 0.6]]) {
    const g = F(bars, 'VERTICAL', { itemSpacing: 12 }); fillW(g); await T(g, d[0], 'Rótulo', 'concreto');
    for (const [k, v, f, col] of [['Ápice 01', d[1], d[2], 'brasa'], ['Média', d[3], d[4], 'grafite']]) {
      const r = F(g, 'HORIZONTAL', { itemSpacing: 16, counterAxisAlignItems: 'CENTER' }); fillW(r);
      const n = await T(r, k, 'Texto/S', 'giz', { medium: true }); n.resize(100, n.height);
      const bb = F(r, 'HORIZONTAL', {}); bb.resize(Math.round(1080 * f), 28); bb.primaryAxisSizingMode = 'FIXED'; bb.counterAxisSizingMode = 'FIXED'; bb.fills = [paint(col)];
      await T(r, v, 'Display/XS', col === 'brasa' ? 'giz' : 'concreto');
    }
  }

  // 9 Compra
  const c9 = await chapter(w, '09', 'Compra', 900, [paint('brasa')]);
  for (const n of c9.findAll((x) => x.type === 'TEXT' || x.type === 'RECTANGLE')) n.fills = [paint('asfalto')];
  const s9 = rect(c9, 760, 349, [imgPaint('noite', 'FIT')], 'Ápice 01'); s9.x = 40; s9.y = 280;
  const buy = F(c9, 'VERTICAL', { itemSpacing: 24 }); buy.resize(520, 10); buy.counterAxisSizingMode = 'FIXED';
  await T(buy, 'Ápice 01', 'Display/XL', 'asfalto'); await T(buy, 'R$ 1.199,90', 'Display/M', 'asfalto');
  const bsg = F(buy, 'HORIZONTAL', { itemSpacing: 8, layoutWrap: 'WRAP', counterAxisSpacing: 8 }); fillW(bsg);
  [38, 39, 40, 41, 42, 43, 44].forEach((n) => { const s = size(bsg, n, n === 41 ? 'Selecionado' : 'Padrão'); if (n !== 41) { s.strokes = [paint('asfalto')]; for (const t of s.findAll((x) => x.type === 'TEXT')) t.fills = [paint('asfalto')]; } else { s.fills = [paint('asfalto')]; for (const t of s.findAll((x) => x.type === 'TEXT')) t.fills = [paint('giz')]; } });
  const bb9 = btn(buy, 'Escuro', 'Comprar agora'); fillW(bb9);
  await T(buy, 'Botão magnético: segue o cursor num raio de 80 px.', 'Texto/S', 'asfalto');
  buy.x = 1440 - 48 - 520; buy.y = 200;

  w.appendChild(C.rodape.createInstance());
  navOn(w, true);
  return w;
}

/* ================================================================ MARCA */
async function buildMarca(sp, x) {
  const w = page(sp, 'Marca', x);
  const hero = box(w, 1440, 900, 'Manifesto (metal perfurado)');
  hero.fills = [imgPaint('loja'), { type: 'SOLID', color: rgb('#0E0E0F'), opacity: 0.72 }];
  for (let yy = 0; yy < 900; yy += 24) for (let xx = (yy / 24) % 2 ? 12 : 0; xx < 1440; xx += 24) { const e = figma.createEllipse(); e.resize(5, 5); e.x = xx; e.y = yy; e.fills = [solid('#0E0E0F', 0.55)]; hero.appendChild(e); }
  const mg = figma.group(hero.children.slice(), hero); mg.name = 'Metal perfurado (Paper Shaders)';
  const ht = F(hero, 'VERTICAL', { itemSpacing: 24 }); ht.x = 48;
  rot(ht, '00', 'Manifesto');
  await T(ht, 'Todo limite tem um ponto mais alto.', 'Display/XL', 'giz', { w: 1100 });
  await T(ht, 'A gente corre até ele. Depois, procura o próximo.', 'Texto/L', 'concreto');
  ht.y = 900 - 96 - ht.height;

  const sim = S(w, 'O Arranque', { layoutMode: 'HORIZONTAL', itemSpacing: 96, counterAxisAlignItems: 'CENTER' });
  const sb = box(sim, 560, 560, 'Símbolo'); sb.fills = [paint('grafite')]; radius(sb);
  const si = C.simbolo.createInstance(); sb.appendChild(si); si.rescale(9); si.x = (560 - si.width) / 2; si.y = (560 - si.height) / 2;
  const ang = await T(sb, '15°', 'Display/S', 'lima'); ang.x = 40; ang.y = 40;
  const st = F(sim, 'VERTICAL', { itemSpacing: 24 }); fillW(st);
  rot(st, '01', 'O símbolo'); await T(st, 'O Arranque.', 'Display/L', 'giz');
  await T(st, 'Um Λ partido: o pé que sai do bloco de largada. A haste longa é a perna de trás, o corte curto é o primeiro passo. A inclinação de 15° é o ângulo do corpo no arranque, e aparece em tudo: selos, cortes, a placa de carbono.', 'Texto/L', 'concreto', { fill: true });

  const pal = S(w, 'Cores', { paddingTop: 0 });
  rot(pal, '02', 'Cores');
  const pr = F(pal, 'HORIZONTAL', { itemSpacing: 0 }); fillW(pr);
  for (const d of [['Asfalto', 'asfalto', 'giz', 6], ['Grafite', 'grafite', 'giz', 3], ['Concreto', 'concreto', 'asfalto', 2], ['Giz', 'giz', 'asfalto', 4], ['Brasa', 'brasa', 'asfalto', 2], ['Lima', 'lima', 'asfalto', 1]]) {
    const c = F(pr, 'VERTICAL', { itemSpacing: 8, primaryAxisAlignItems: 'MAX' }); pad(c, 20); c.resize(Math.round(1344 / 18 * d[3]), 320); c.primaryAxisSizingMode = 'FIXED'; c.counterAxisSizingMode = 'FIXED'; c.fills = [paint(d[1])];
    if (d[1] === 'asfalto') { c.strokes = [paint('linha')]; c.strokeWeight = 1; }
    await T(c, d[0], 'Display/XS', d[2]); await T(c, HEX[d[1]], 'Rótulo', d[2]);
  }

  const lj = S(w, 'Loja conceito', { layoutMode: 'HORIZONTAL', itemSpacing: 64, counterAxisAlignItems: 'CENTER' }); lj.fills = [paint('grafite')];
  const ljt = F(lj, 'VERTICAL', { itemSpacing: 24 }); ljt.resize(480, 10); ljt.counterAxisSizingMode = 'FIXED';
  rot(ljt, '03', 'Loja conceito'); await T(ljt, 'Vértice Paulista', 'Display/L', 'giz', { fill: true });
  await T(ljt, 'Um átrio de metal perfurado sob uma cúpula de vidro. Esteira com análise de pisada, laboratório de espuma e uma pista de 60 m no subsolo.', 'Texto/L', 'concreto', { fill: true });
  const lstats = F(ljt, 'HORIZONTAL', { itemSpacing: 40 });
  for (const d of [['60 m', 'de pista'], ['1.200', 'furos por m²']]) { const s = F(lstats, 'VERTICAL', { itemSpacing: 4 }); await T(s, d[0], 'Display/M', 'lima'); await T(s, d[1], 'Rótulo', 'concreto'); }
  const lji = rect(lj, 800, 560, [imgPaint('loja')], 'Átrio'); fillW(lji); radius(lji);

  const cp = S(w, 'Campanha e embalagem');
  const cph = F(cp, 'VERTICAL', { itemSpacing: 16 }); rot(cph, '04', 'Campanha'); await T(cph, 'Sem linha de chegada.', 'Display/L', 'giz');
  const cpr = F(cp, 'HORIZONTAL', { itemSpacing: 24 }); fillW(cpr);
  const i1 = rect(cpr, 560, 720, [imgPaint('camp')], 'Corredora (campanha noturna)'); radius(i1);
  const cpc = F(cpr, 'VERTICAL', { itemSpacing: 24 }); fillW(cpc);
  const i2 = rect(cpc, 760, 348, [imgPaint('hero')], 'Ápice 01 (hero)'); fillW(i2); radius(i2);
  const i3 = rect(cpc, 760, 348, [imgPaint('emb')], 'Embalagem'); fillW(i3); radius(i3);

  const nm = S(w, 'Números', { layoutMode: 'HORIZONTAL', itemSpacing: 24, paddingTop: 64 });
  for (const d of [['2026', 'ano de fundação'], ['15°', 'a inclinação de tudo'], ['5', 'tênis, 4 chãos'], ['0', 'linhas de chegada']]) {
    const c = F(nm, 'VERTICAL', { itemSpacing: 8 }); fillW(c); pad(c, 0, 24);
    c.strokes = [paint('linha')]; c.strokeTopWeight = 1; c.strokeBottomWeight = 0; c.strokeLeftWeight = 0; c.strokeRightWeight = 0;
    await T(c, d[0], 'Display/XL', d[0] === '15°' ? 'brasa' : 'giz'); await T(c, d[1], 'Rótulo', 'concreto');
  }

  w.appendChild(C.rodape.createInstance());
  navOn(w, true);
  return w;
}

/* ================================================================ SACOLA + CHECKOUT */
async function itemRow(parent, p, cor, tam, qtd, compact) {
  const r = F(parent, 'HORIZONTAL', { itemSpacing: compact ? 16 : 24, counterAxisAlignItems: 'CENTER', name: 'Item — ' + p.nome }); fillW(r); pad(r, 0, 24);
  r.strokes = [paint('linha')]; r.strokeBottomWeight = 1; r.strokeTopWeight = 0; r.strokeLeftWeight = 0; r.strokeRightWeight = 0;
  const th = box(r, compact ? 110 : 180, compact ? 90 : 140, 'Miniatura'); th.fills = [paint('grafite')]; radius(th);
  const im = rect(th, compact ? 100 : 170, compact ? 46 : 78, [imgPaint(p.img, 'FIT')], 'Imagem'); im.x = 5; im.y = compact ? 22 : 31;
  const c = F(r, 'VERTICAL', { itemSpacing: 6 }); fillW(c);
  await T(c, p.nome, 'Display/XS', 'giz'); await T(c, cor + ' · Tam. ' + tam, 'Texto/S', 'concreto');
  const q = F(c, 'HORIZONTAL', { itemSpacing: 14, counterAxisAlignItems: 'CENTER', name: 'Quantidade' }); pad(q, 10, 6); q.strokes = [paint('linha')]; q.strokeWeight = 1; radius(q);
  q.appendChild(C.icon.minus.createInstance()); await T(q, String(qtd), 'Texto/M Forte', 'giz'); q.appendChild(C.icon.plus.createInstance());
  const pr = F(r, 'VERTICAL', { itemSpacing: 8, counterAxisAlignItems: 'MAX' });
  await T(pr, p.preco, 'Texto/M Forte', 'giz'); await T(pr, 'Remover', 'Texto/S', 'concreto');
  return r;
}
async function buildSacola(sp, x) {
  const w = page(sp, 'Sacola + checkout simulado', x);
  const top = F(w, 'VERTICAL', { itemSpacing: 40 }); fillW(top); top.paddingLeft = top.paddingRight = 48; top.paddingTop = 140; top.paddingBottom = 96;
  const tt = F(top, 'HORIZONTAL', { itemSpacing: 16, counterAxisAlignItems: 'BASELINE' }); await T(tt, 'Sua sacola', 'Display/XL', 'giz'); await T(tt, '(2)', 'Display/M', 'brasa');
  const row = F(top, 'HORIZONTAL', { itemSpacing: 56 }); fillW(row);
  const items = F(row, 'VERTICAL', { itemSpacing: 0, name: 'Itens' }); fillW(items);
  items.strokes = [paint('linha')]; items.strokeTopWeight = 1; items.strokeBottomWeight = 0; items.strokeLeftWeight = 0; items.strokeRightWeight = 0;
  await itemRow(items, PRODUCTS[0], 'Giz / Lima (configurado)', 41, 1);
  await itemRow(items, PRODUCTS[1], 'Noite total', 42, 1);
  const ad = F(items, 'HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER' }); pad(ad, 0, 24);
  rect(ad, 8, 8, [paint('lima')], 'Marcador'); await T(ad, 'Faltam R$ 0,00 para frete grátis. Você já ganhou.', 'Texto/S', 'giz');

  const sum = F(row, 'VERTICAL', { itemSpacing: 20, name: 'Resumo' }); pad(sum, 32); sum.resize(440, 10); sum.counterAxisSizingMode = 'FIXED'; sum.fills = [paint('grafite')]; radius(sum);
  await T(sum, 'Resumo', 'Display/S', 'giz');
  for (const d of [['Subtotal', 'R$ 1.999,80'], ['Frete', 'Grátis'], ['Desconto (cupom VERTICE10)', '− R$ 199,98']]) {
    const r = F(sum, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); fillW(r); await T(r, d[0], 'Texto/M', 'concreto'); await T(r, d[1], 'Texto/M', d[1] === 'Grátis' ? 'lima' : 'giz');
  }
  const tot = F(sum, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'BASELINE' }); fillW(tot); pad(tot, 0, 20);
  tot.strokes = [paint('linha')]; tot.strokeTopWeight = 1; tot.strokeBottomWeight = 0; tot.strokeLeftWeight = 0; tot.strokeRightWeight = 0;
  await T(tot, 'Total', 'Display/XS', 'giz'); await T(tot, 'R$ 1.799,82', 'Display/S', 'giz');
  const fb = btn(sum, 'Primário', 'Finalizar compra'); fillW(fb);
  await T(sum, 'Checkout simulado: nenhum pagamento é processado.', 'Texto/S', 'concreto', { fill: true });

  // checkout
  const ck = S(w, 'Checkout simulado', { paddingTop: 96 }); ck.fills = [paint('grafite')];
  const warn = F(ck, 'HORIZONTAL', { itemSpacing: 16, counterAxisAlignItems: 'CENTER', name: 'Aviso de portfólio' }); fillW(warn); pad(warn, 24, 18); warn.fills = [paint('lima')]; radius(warn);
  selo(warn, 'Contorno', 'Aviso');
  for (const n of warn.findAll((x) => x.type === 'TEXT')) n.fills = [paint('asfalto')];
  await T(warn, 'Projeto de portfólio: este checkout não coleta dados reais e não processa pagamento. Use dados de exemplo.', 'Texto/M Forte', 'asfalto', { fill: true });
  const steps = F(ck, 'HORIZONTAL', { itemSpacing: 40, name: 'Etapas' });
  for (const [i, s] of ['Entrega', 'Pagamento', 'Revisão'].entries()) {
    const st = F(steps, 'HORIZONTAL', { itemSpacing: 12, counterAxisAlignItems: 'CENTER' });
    const n = F(st, 'HORIZONTAL', { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER' }); n.resize(32, 32); n.primaryAxisSizingMode = 'FIXED'; n.counterAxisSizingMode = 'FIXED'; n.cornerRadius = 16;
    if (i === 0) n.fills = [paint('brasa')]; else { n.strokes = [paint('concreto')]; n.strokeWeight = 1; }
    await T(n, String(i + 1), 'Texto/S', i === 0 ? 'asfalto' : 'concreto', { medium: true }); await T(st, s, 'Texto/M Forte', i === 0 ? 'giz' : 'concreto');
  }
  const form = F(ck, 'HORIZONTAL', { itemSpacing: 56 }); fillW(form);
  const f1 = F(form, 'VERTICAL', { itemSpacing: 24, name: 'Entrega' }); fillW(f1);
  await T(f1, 'Entrega', 'Display/S', 'giz');
  const r1 = F(f1, 'HORIZONTAL', { itemSpacing: 16 }); fillW(r1); campo(r1, 'Nome', 'Corredora Exemplo', 'fill'); campo(r1, 'E-mail', 'exemplo@vertice.test', 'fill');
  const r2 = F(f1, 'HORIZONTAL', { itemSpacing: 16 }); fillW(r2); campo(r2, 'CEP', '00000-000', 200); campo(r2, 'Endereço', 'Av. Exemplo, 1000', 'fill');
  const r3 = F(f1, 'HORIZONTAL', { itemSpacing: 16 }); fillW(r3); campo(r3, 'Cidade', 'São Paulo', 'fill'); campo(r3, 'Estado', 'SP', 120);
  const f2 = F(form, 'VERTICAL', { itemSpacing: 16, name: 'Pagamento' }); f2.resize(440, 10); f2.counterAxisSizingMode = 'FIXED';
  await T(f2, 'Pagamento (simulado)', 'Display/S', 'giz');
  for (const [i, s] of [['Pix de mentirinha', 'Gera um QR fictício. Nada é cobrado.'], ['Cartão de teste', 'Nenhum dado de cartão é pedido.']].entries()) {
    const o = F(f2, 'HORIZONTAL', { itemSpacing: 16, counterAxisAlignItems: 'CENTER' }); fillW(o); pad(o, 20); radius(o);
    o.strokes = [paint(i === 0 ? 'giz' : 'linha')]; o.strokeWeight = i === 0 ? 1.5 : 1;
    const rd = figma.createEllipse(); rd.resize(18, 18); rd.strokes = [paint('giz')]; rd.strokeWeight = i === 0 ? 5 : 1; rd.fills = [paint('asfalto')]; o.appendChild(rd);
    const oc = F(o, 'VERTICAL', { itemSpacing: 4 }); fillW(oc); await T(oc, s[0], 'Texto/M Forte', 'giz'); await T(oc, s[1], 'Texto/S', 'concreto', { fill: true });
  }
  const pb = btn(f2, 'Lima', 'Simular pedido'); fillW(pb);

  w.appendChild(C.rodape.createInstance());
  navOn(w, false, '2');

  // Sacola lateral (drawer)
  const dr = figma.createFrame(); dr.name = 'Sacola lateral (drawer)'; sp.appendChild(dr);
  dr.layoutMode = 'VERTICAL'; dr.resize(480, 900); dr.primaryAxisSizingMode = 'FIXED'; dr.counterAxisSizingMode = 'FIXED'; dr.fills = [paint('asfalto')]; pad(dr, 32); dr.itemSpacing = 8;
  dr.strokes = [paint('linha')]; dr.strokeLeftWeight = 1; dr.strokeTopWeight = 0; dr.strokeRightWeight = 0; dr.strokeBottomWeight = 0;
  const dh = F(dr, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER' }); fillW(dh); dh.paddingBottom = 16;
  await T(dh, 'Sacola (2)', 'Display/S', 'giz'); dh.appendChild(C.icon.close.createInstance());
  await itemRow(dr, PRODUCTS[0], 'Giz / Lima', 41, 1, true);
  await itemRow(dr, PRODUCTS[1], 'Noite total', 42, 1, true);
  const spacer = F(dr, 'VERTICAL', {}); fillW(spacer); spacer.layoutGrow = 1;
  const dt = F(dr, 'HORIZONTAL', { primaryAxisAlignItems: 'SPACE_BETWEEN' }); fillW(dt); pad(dt, 0, 16); await T(dt, 'Subtotal', 'Texto/M', 'concreto'); await T(dt, 'R$ 1.999,80', 'Texto/M Forte', 'giz');
  const d1 = btn(dr, 'Primário', 'Finalizar compra'); fillW(d1);
  const d2 = btn(dr, 'Contorno', 'Ver sacola completa', false); fillW(d2);
  dr.x = x + 1440 + 120; dr.y = 0;
  return w;
}

/* ================================================================ MAIN */
async function main() {
  const pages = figma.root.children;
  const ds = pages.find((p) => p.name === 'Design System');
  const sp = pages.find((p) => p.name === 'Site — Desktop');
  const assets = pages.find((p) => p.name === 'Assets');
  if (!ds || !sp || !assets) throw new Error('Abra o arquivo "Vértice Store — Site" (faltam as páginas Design System / Site — Desktop / Assets).');
  await ds.loadAsync(); await sp.loadAsync(); await assets.loadAsync();

  for (const v of await figma.variables.getLocalVariablesAsync()) {
    const k = v.name.split('/');
    if (k[0] === 'cor') VV[k[1]] = v;
    if (v.name === 'raio/padrao') RAIO = v;
  }
  for (const s of await figma.getLocalTextStylesAsync()) ST[s.name] = s.id;
  await Promise.all([
    figma.loadFontAsync({ family: 'Archivo', style: 'Black' }),
    figma.loadFontAsync({ family: 'Inter', style: 'Regular' }),
    figma.loadFontAsync({ family: 'Inter', style: 'Medium' }),
    figma.loadFontAsync({ family: 'Inter', style: 'Semi Bold' }),
  ]);
  for (const s of await figma.getLocalTextStylesAsync()) await figma.loadFontAsync(s.fontName);

  for (const n of ds.children.slice()) n.remove();
  for (const n of sp.children.slice()) n.remove();

  figma.notify('Vértice: montando componentes…', { timeout: 3000 });
  await figma.setCurrentPageAsync(ds);
  await buildLibrary(ds, assets);

  await figma.setCurrentPageAsync(sp);
  const steps = [['Home', buildHome], ['Loja', buildLoja], ['Produto', buildProduto], ['Ápice 01', buildApice], ['Marca', buildMarca], ['Sacola', buildSacola]];
  let x = 0; const errors = [];
  for (const [name, fn] of steps) {
    figma.notify('Vértice: montando ' + name + '…', { timeout: 2500 });
    try { await fn(sp, x); } catch (e) { errors.push(name + ': ' + (e && e.message ? e.message : e)); console.error(name, e); }
    x += 1440 + (name === 'Sacola' ? 0 : 200);
    if (name === 'Produto' || name === 'Marca') x += 0;
  }
  // a sacola lateral fica à direita da última tela
  figma.viewport.scrollAndZoomIntoView(sp.children);
  return errors;
}

main().then((errors) => {
  if (errors.length) { console.error(errors); figma.closePlugin('Pronto, com erros em: ' + errors.join(' | ')); }
  else figma.closePlugin('Pronto: componentes + 6 telas do site da Vértice.');
}).catch((e) => { console.error(e); figma.closePlugin('Erro: ' + (e && e.message ? e.message : e)); });
