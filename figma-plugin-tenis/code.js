// Vértice — Catálogo de tênis (plugin local de desenvolvimento)
// Monta a página "Tênis — Catálogo" com as miniaturas de todos os modelos e cores.
// Gerado por gerar.mjs: não edite code.js, edite code.template.js e rode o gerador.
// Rodar de novo apaga e refaz só a página "Tênis — Catálogo".

const DATA = {"products":[{"id":"apice-01","name":"Ápice 01","tagline":"Placa de carbono. 82% de retorno de energia.","category":"corrida","gender":"unissex","model":"m01","price":1199.9,"badges":[{"label":"Novo"},{"label":"Carbono","tone":"brasa"}],"hero":true,"specs":[{"label":"Peso","value":"198 g"},{"label":"Drop","value":"8 mm"},{"label":"Retorno","value":"82%"},{"label":"Placa","value":"Carbono"}],"colorways":[{"id":"original","name":"Brasa original","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false},{"id":"azul","name":"Azul Campanha","upper":"#1238FF","midsole":"#F2F0EB","accent":"#F2F0EB","limited":true,"original":false},{"id":"magenta","name":"Magenta Campanha","upper":"#E0007A","midsole":"#1C1C1F","accent":"#F2F0EB","limited":true,"original":false}]},{"id":"arranque","name":"Arranque","tagline":"Feito para os últimos 400 metros.","category":"corrida","gender":"masculino","model":"m03","price":999.9,"badges":[{"label":"Pista","tone":"lima"}],"hero":false,"specs":[{"label":"Peso","value":"215 g"},{"label":"Drop","value":"6 mm"},{"label":"Retorno","value":"79%"}],"colorways":[{"id":"original","name":"Azul elétrico","upper":"#2B4BFF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"asfalto","name":"Asfalto / Brasa","upper":"#26262A","midsole":"#FF4A1C","accent":"#D7FF3A","limited":false,"original":false},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"pico-02","name":"Pico 02","tagline":"Amortecimento alto para rodar longe.","category":"corrida","gender":"feminino","model":"m04","price":799.9,"badges":[{"label":"Mais vendido","tone":"giz"}],"hero":false,"specs":[{"label":"Peso","value":"232 g"},{"label":"Drop","value":"10 mm"},{"label":"Retorno","value":"71%"}],"colorways":[{"id":"original","name":"Ultravioleta","upper":"#4B3BD9","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"ritmo","name":"Ritmo","tagline":"Treino de tempo sem perder o passo.","category":"corrida","gender":"feminino","model":"m06","price":649.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"240 g"},{"label":"Drop","value":"10 mm"}],"colorways":[{"id":"original","name":"Cinza mescla","upper":"#8C8B87","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"folego","name":"Fôlego","tagline":"Malha que respira em 30 °C.","category":"corrida","gender":"feminino","model":"m07","price":599.9,"badges":[{"label":"Novo"}],"hero":false,"specs":[{"label":"Peso","value":"221 g"},{"label":"Drop","value":"8 mm"}],"colorways":[{"id":"original","name":"Céu","upper":"#2E7BEA","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"lima","name":"Lima","upper":"#D7FF3A","midsole":"#26262A","accent":"#0E0E0F","limited":false,"original":false}]},{"id":"base","name":"Base","tagline":"O primeiro tênis de quem começa a correr.","category":"corrida","gender":"feminino","model":"m09","price":549.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"260 g"},{"label":"Drop","value":"10 mm"}],"colorways":[{"id":"original","name":"Branco total","upper":"#F2F0EB","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"asfalto","name":"Asfalto / Brasa","upper":"#26262A","midsole":"#FF4A1C","accent":"#D7FF3A","limited":false,"original":false},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"concreto","name":"Concreto","upper":"#8C8B87","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"cume-trail","name":"Cume Trail","tagline":"Tração em qualquer chão.","category":"trilha","gender":"masculino","model":"m02","price":899.9,"oldPrice":1049.9,"badges":[{"label":"−15%","tone":"giz"}],"hero":false,"specs":[{"label":"Peso","value":"290 g"},{"label":"Drop","value":"6 mm"},{"label":"Cravos","value":"5 mm"}],"colorways":[{"id":"original","name":"Terra","upper":"#5A1E24","midsole":"#26262A","accent":"#FF4A1C","limited":false,"original":true},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false},{"id":"concreto","name":"Concreto","upper":"#8C8B87","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"crista","name":"Crista","tagline":"Proteção de pedra e sola que não escorrega.","category":"trilha","gender":"masculino","model":"m05","price":849.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"305 g"},{"label":"Drop","value":"6 mm"},{"label":"Cravos","value":"4 mm"}],"colorways":[{"id":"original","name":"Carvão / Brasa","upper":"#1C1C1F","midsole":"#C42B1F","accent":"#FF4A1C","limited":false,"original":true},{"id":"concreto","name":"Concreto","upper":"#8C8B87","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"lima","name":"Lima","upper":"#D7FF3A","midsole":"#26262A","accent":"#0E0E0F","limited":false,"original":false}]},{"id":"encosta","name":"Encosta","tagline":"Retrô de camadas, sola de 40 mm.","category":"casual","gender":"feminino","model":"m08","price":579.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"310 g"},{"label":"Sola","value":"40 mm"}],"colorways":[{"id":"original","name":"Mosaico","upper":"#2E8BA0","midsole":"#EDE6D2","accent":"#FF4A1C","limited":false,"original":true},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"aresta","name":"Aresta","tagline":"Lona estampada e biqueira de borracha.","category":"casual","gender":"feminino","model":"m10","price":499.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"280 g"},{"label":"Cabedal","value":"Lona"}],"colorways":[{"id":"original","name":"Branco relevo","upper":"#EFEDE8","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"mirante","name":"Mirante","tagline":"Cano alto. Visão de cima.","category":"casual","gender":"feminino","model":"m11","price":529.9,"badges":[{"label":"Novo"}],"hero":false,"specs":[{"label":"Peso","value":"340 g"},{"label":"Cano","value":"Alto"}],"colorways":[{"id":"original","name":"Sálvia","upper":"#B9C2A8","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"asfalto","name":"Asfalto / Brasa","upper":"#26262A","midsole":"#FF4A1C","accent":"#D7FF3A","limited":false,"original":false}]},{"id":"plataforma","name":"Plataforma","tagline":"Couro e 5 cm a mais de altura.","category":"casual","gender":"feminino","model":"m12","price":589.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"390 g"},{"label":"Plataforma","value":"50 mm"}],"colorways":[{"id":"original","name":"Areia","upper":"#D6CDB8","midsole":"#C9C0AA","accent":"#FF4A1C","limited":false,"original":true},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"brilho","name":"Brilho","tagline":"Verniz que reflete a cidade à noite.","category":"casual","gender":"feminino","model":"m17","price":559.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"270 g"},{"label":"Cabedal","value":"Verniz"}],"colorways":[{"id":"original","name":"Marinho verniz","upper":"#1A2B57","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"rampa","name":"Rampa","tagline":"Camurça para andar de skate ou de ônibus.","category":"casual","gender":"feminino","model":"m19","price":429.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"300 g"},{"label":"Cabedal","value":"Camurça"}],"colorways":[{"id":"original","name":"Vinho","upper":"#7A1F45","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"noite","name":"Noite / Giz","upper":"#2A2A2E","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"concreto","name":"Concreto","upper":"#8C8B87","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"duna","name":"Duna","tagline":"Salto interno de 4 cm, passo de tênis.","category":"casual","gender":"feminino","model":"m25","price":619.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"320 g"},{"label":"Salto","value":"40 mm"}],"colorways":[{"id":"original","name":"Caramelo","upper":"#C9A27A","midsole":"#EDE6D2","accent":"#FF4A1C","limited":false,"original":true},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"ladeira","name":"Ladeira","tagline":"Couro e camurça para subir o centro.","category":"casual","gender":"masculino","model":"m13","price":619.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"330 g"},{"label":"Cabedal","value":"Couro"}],"colorways":[{"id":"original","name":"Marinho / Couro","upper":"#2B3550","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false},{"id":"concreto","name":"Concreto","upper":"#8C8B87","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"faixa","name":"Faixa","tagline":"Três faixas de couro, nenhuma regra.","category":"casual","gender":"masculino","model":"m14","price":449.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"310 g"},{"label":"Cabedal","value":"Couro"}],"colorways":[{"id":"original","name":"Marinho","upper":"#1F2A44","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false}]},{"id":"calcada","name":"Calçada","tagline":"Couro conhaque, costura aparente.","category":"casual","gender":"masculino","model":"m15","price":479.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"350 g"},{"label":"Cabedal","value":"Couro"}],"colorways":[{"id":"original","name":"Conhaque","upper":"#A8642F","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"quadra","name":"Quadra","tagline":"Lona leve para o fim de semana.","category":"casual","gender":"masculino","model":"m16","price":399.9,"oldPrice":469.9,"badges":[{"label":"−15%","tone":"giz"}],"hero":false,"specs":[{"label":"Peso","value":"260 g"},{"label":"Cabedal","value":"Lona"}],"colorways":[{"id":"original","name":"Marinho lona","upper":"#24314F","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"asfalto","name":"Asfalto / Brasa","upper":"#26262A","midsole":"#FF4A1C","accent":"#D7FF3A","limited":false,"original":false},{"id":"concreto","name":"Concreto","upper":"#8C8B87","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"contorno","name":"Contorno","tagline":"Camurça preta e sola de borracha crua.","category":"casual","gender":"masculino","model":"m20","price":469.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"320 g"},{"label":"Sola","value":"Borracha crua"}],"colorways":[{"id":"original","name":"Preto / Crua","upper":"#1C1C1F","midsole":"#D9A56B","accent":"#FF4A1C","limited":false,"original":true},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false}]},{"id":"nuvem","name":"Nuvem","tagline":"Bolha de ar no calcanhar. Pisa macio.","category":"casual","gender":"unissex","model":"m18","price":499.9,"badges":[],"hero":false,"specs":[{"label":"Peso","value":"300 g"},{"label":"Drop","value":"10 mm"}],"colorways":[{"id":"original","name":"Branco total","upper":"#F2F0EB","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"lima","name":"Lima","upper":"#D7FF3A","midsole":"#26262A","accent":"#0E0E0F","limited":false,"original":false}]},{"id":"pique-kids","name":"Pique Kids","tagline":"Velcro e sola que acende o passo.","category":"corrida","gender":"infantil","model":"m21","price":349.9,"badges":[{"label":"Kids","tone":"lima"}],"hero":false,"specs":[{"label":"Peso","value":"180 g"},{"label":"Fecho","value":"Velcro"}],"colorways":[{"id":"original","name":"Marinho","upper":"#1F2D55","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"lima","name":"Lima","upper":"#D7FF3A","midsole":"#26262A","accent":"#0E0E0F","limited":false,"original":false}]},{"id":"rabisco-kids","name":"Rabisco Kids","tagline":"Já vem rabiscado. Pode rabiscar mais.","category":"casual","gender":"infantil","model":"m22","price":299.9,"badges":[{"label":"Kids","tone":"lima"}],"hero":false,"specs":[{"label":"Peso","value":"170 g"},{"label":"Fecho","value":"Velcro"}],"colorways":[{"id":"original","name":"Rabisco","upper":"#F2F0EB","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"noite","name":"Noite total","upper":"#2A2A2E","midsole":"#1C1C1F","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"recreio-kids","name":"Recreio Kids","tagline":"Calça em 2 segundos, aguenta o intervalo todo.","category":"casual","gender":"infantil","model":"m23","price":279.9,"badges":[{"label":"Kids","tone":"lima"}],"hero":false,"specs":[{"label":"Peso","value":"150 g"},{"label":"Fecho","value":"Velcro"}],"colorways":[{"id":"original","name":"Marinho floral","upper":"#1F2D55","midsole":"#E8E2D6","accent":"#FF4A1C","limited":false,"original":true},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"giz","name":"Giz / Lima","upper":"#E9E6DF","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":false}]},{"id":"poca-kids","name":"Poça Kids","tagline":"Pula na poça. Lava na torneira.","category":"casual","gender":"infantil","model":"m24","price":199.9,"badges":[{"label":"Kids","tone":"lima"}],"hero":false,"specs":[{"label":"Peso","value":"120 g"},{"label":"Material","value":"EVA"}],"colorways":[{"id":"original","name":"Tie-dye","upper":"#8C7BD6","midsole":"#F2F0EB","accent":"#FF4A1C","limited":false,"original":true},{"id":"brasa","name":"Brasa","upper":"#FF4A1C","midsole":"#F2F0EB","accent":"#0E0E0F","limited":false,"original":false},{"id":"lima","name":"Lima","upper":"#D7FF3A","midsole":"#26262A","accent":"#0E0E0F","limited":false,"original":false}]}],"sections":[{"id":"corrida","name":"Corrida","desc":"Asfalto, pista e recordes pessoais."},{"id":"casual","name":"Casual","desc":"Para rodar a cidade o dia inteiro."},{"id":"trilha","name":"Trilha","desc":"Tração para terra, pedra e lama."}],"limitedPairs":500};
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
