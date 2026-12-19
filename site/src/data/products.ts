import type { Colorway } from '../three/glbshoe';

export type { Colorway };
export type Category = 'corrida' | 'casual' | 'trilha';
export type Gender = 'feminino' | 'masculino' | 'unissex' | 'infantil';
export type SectionId = Category | Exclude<Gender, 'unissex'>;

export type Product = {
  id: string;
  name: string;
  tagline: string;
  category: Category;
  gender: Gender;
  /** modelo 3D em src/three/models.ts */
  model: string;
  price: number;
  oldPrice?: number;
  badges: { label: string; tone?: 'lima' | 'brasa' | 'giz' | 'azul' | 'magenta' }[];
  colorways: Colorway[];
  specs: { label: string; value: string }[];
  /** produto herói tem página especial */
  hero?: boolean;
};

/* ------------------------------------------------------------- cores */
// cores próprias da marca; "original" mantém a textura do modelo e só aplica a logo
const PALETA = {
  asfalto: { id: 'asfalto', name: 'Asfalto / Brasa', upper: '#26262A', midsole: '#FF4A1C', accent: '#D7FF3A', laces: '#1C1C1F' },
  giz: { id: 'giz', name: 'Giz / Lima', upper: '#E9E6DF', midsole: '#F2F0EB', accent: '#FF4A1C', laces: '#F2F0EB' },
  noite: { id: 'noite', name: 'Noite total', upper: '#2A2A2E', midsole: '#1C1C1F', accent: '#FF4A1C', laces: '#1C1C1F' },
  brasa: { id: 'brasa', name: 'Brasa', upper: '#FF4A1C', midsole: '#F2F0EB', accent: '#0E0E0F', laces: '#F2F0EB' },
  lima: { id: 'lima', name: 'Lima', upper: '#D7FF3A', midsole: '#26262A', accent: '#0E0E0F', laces: '#26262A' },
  concreto: { id: 'concreto', name: 'Concreto', upper: '#8C8B87', midsole: '#F2F0EB', accent: '#FF4A1C', laces: '#F2F0EB' },
} satisfies Record<string, Colorway>;

/** edição limitada da campanha: só no Ápice 01 */
export const CAMPANHA = {
  azul: { id: 'azul', name: 'Azul Campanha', upper: '#1238FF', midsole: '#F2F0EB', accent: '#F2F0EB', laces: '#F2F0EB', limited: true },
  magenta: { id: 'magenta', name: 'Magenta Campanha', upper: '#E0007A', midsole: '#1C1C1F', accent: '#F2F0EB', laces: '#1C1C1F', limited: true },
} satisfies Record<string, Colorway>;
/** pares por cor limitada */
export const LIMITED_PAIRS = 500;

const original = (name: string, upper: string, midsole: string): Colorway => ({ id: 'original', name, upper, midsole, accent: '#FF4A1C', original: true });
const cores = (orig: Colorway, ...ids: (keyof typeof PALETA)[]) => [orig, ...ids.map((id) => PALETA[id])];

/* ----------------------------------------------------------- seções */
export const SECTIONS: { id: SectionId; name: string; desc: string }[] = [
  { id: 'corrida', name: 'Corrida', desc: 'Asfalto, pista e recordes pessoais.' },
  { id: 'casual', name: 'Casual', desc: 'Para rodar a cidade o dia inteiro.' },
  { id: 'trilha', name: 'Trilha', desc: 'Tração para terra, pedra e lama.' },
  { id: 'feminino', name: 'Feminino', desc: 'Forma feminina, do 33 ao 40.' },
  { id: 'masculino', name: 'Masculino', desc: 'Forma masculina, do 38 ao 46.' },
  { id: 'infantil', name: 'Infantil', desc: 'Do 24 ao 35. Aguenta o recreio.' },
];

/** produto entra na seção pela categoria ou pelo público (unissex entra em feminino e masculino) */
export function inSection(p: Product, s: SectionId) {
  if (s === 'corrida' || s === 'casual' || s === 'trilha') return p.category === s;
  if (s === 'infantil') return p.gender === 'infantil';
  return p.gender === s || p.gender === 'unissex';
}

/* ---------------------------------------------------------- produtos */
const peso = (g: number) => ({ label: 'Peso', value: `${g} g` });
const drop = (mm: number) => ({ label: 'Drop', value: `${mm} mm` });

export const PRODUCTS: Product[] = [
  // ------------------------------------------------------------ corrida
  {
    id: 'apice-01',
    name: 'Ápice 01',
    tagline: 'Placa de carbono. 82% de retorno de energia.',
    category: 'corrida',
    gender: 'unissex',
    model: 'm01',
    price: 1199.9,
    badges: [{ label: 'Novo' }, { label: 'Carbono', tone: 'brasa' }],
    colorways: [original('Brasa original', '#FF4A1C', '#F2F0EB'), PALETA.giz, PALETA.noite, CAMPANHA.azul, CAMPANHA.magenta],
    specs: [peso(198), drop(8), { label: 'Retorno', value: '82%' }, { label: 'Placa', value: 'Carbono' }],
    hero: true,
  },
  {
    id: 'arranque',
    name: 'Arranque',
    tagline: 'Feito para os últimos 400 metros.',
    category: 'corrida',
    gender: 'masculino',
    model: 'm03',
    price: 999.9,
    badges: [{ label: 'Pista', tone: 'lima' }],
    colorways: cores(original('Azul elétrico', '#2B4BFF', '#F2F0EB'), 'asfalto', 'giz'),
    specs: [peso(215), drop(6), { label: 'Retorno', value: '79%' }],
  },
  {
    id: 'pico-02',
    name: 'Pico 02',
    tagline: 'Amortecimento alto para rodar longe.',
    category: 'corrida',
    gender: 'feminino',
    model: 'm04',
    price: 799.9,
    badges: [{ label: 'Mais vendido', tone: 'giz' }],
    colorways: cores(original('Ultravioleta', '#4B3BD9', '#F2F0EB'), 'noite', 'giz'),
    specs: [peso(232), drop(10), { label: 'Retorno', value: '71%' }],
  },
  {
    id: 'ritmo',
    name: 'Ritmo',
    tagline: 'Treino de tempo sem perder o passo.',
    category: 'corrida',
    gender: 'feminino',
    model: 'm06',
    price: 649.9,
    badges: [],
    colorways: cores(original('Cinza mescla', '#8C8B87', '#F2F0EB'), 'brasa', 'noite'),
    specs: [peso(240), drop(10)],
  },
  {
    id: 'folego',
    name: 'Fôlego',
    tagline: 'Malha que respira em 30 °C.',
    category: 'corrida',
    gender: 'feminino',
    model: 'm07',
    price: 599.9,
    badges: [{ label: 'Novo' }],
    colorways: cores(original('Céu', '#2E7BEA', '#F2F0EB'), 'giz', 'lima'),
    specs: [peso(221), drop(8)],
  },
  {
    id: 'base',
    name: 'Base',
    tagline: 'O primeiro tênis de quem começa a correr.',
    category: 'corrida',
    gender: 'feminino',
    model: 'm09',
    price: 549.9,
    badges: [],
    colorways: cores(original('Branco total', '#F2F0EB', '#F2F0EB'), 'asfalto', 'brasa', 'concreto'),
    specs: [peso(260), drop(10)],
  },
  // ------------------------------------------------------------- trilha
  {
    id: 'cume-trail',
    name: 'Cume Trail',
    tagline: 'Tração em qualquer chão.',
    category: 'trilha',
    gender: 'masculino',
    model: 'm02',
    price: 899.9,
    oldPrice: 1049.9,
    badges: [{ label: '−15%', tone: 'giz' }],
    colorways: cores(original('Terra', '#5A1E24', '#26262A'), 'noite', 'concreto'),
    specs: [peso(290), drop(6), { label: 'Cravos', value: '5 mm' }],
  },
  {
    id: 'crista',
    name: 'Crista',
    tagline: 'Proteção de pedra e sola que não escorrega.',
    category: 'trilha',
    gender: 'masculino',
    model: 'm05',
    price: 849.9,
    badges: [],
    colorways: cores(original('Carvão / Brasa', '#1C1C1F', '#C42B1F'), 'concreto', 'lima'),
    specs: [peso(305), drop(6), { label: 'Cravos', value: '4 mm' }],
  },
  // ------------------------------------------------------------- casual
  {
    id: 'encosta',
    name: 'Encosta',
    tagline: 'Retrô de camadas, sola de 40 mm.',
    category: 'casual',
    gender: 'feminino',
    model: 'm08',
    price: 579.9,
    badges: [],
    colorways: cores(original('Mosaico', '#2E8BA0', '#EDE6D2'), 'giz', 'noite'),
    specs: [peso(310), { label: 'Sola', value: '40 mm' }],
  },
  {
    id: 'aresta',
    name: 'Aresta',
    tagline: 'Lona estampada e biqueira de borracha.',
    category: 'casual',
    gender: 'feminino',
    model: 'm10',
    price: 499.9,
    badges: [],
    colorways: cores(original('Branco relevo', '#EFEDE8', '#F2F0EB'), 'brasa', 'noite'),
    specs: [peso(280), { label: 'Cabedal', value: 'Lona' }],
  },
  {
    id: 'mirante',
    name: 'Mirante',
    tagline: 'Cano alto. Visão de cima.',
    category: 'casual',
    gender: 'feminino',
    model: 'm11',
    price: 529.9,
    badges: [{ label: 'Novo' }],
    colorways: cores(original('Sálvia', '#B9C2A8', '#F2F0EB'), 'giz', 'asfalto'),
    specs: [peso(340), { label: 'Cano', value: 'Alto' }],
  },
  {
    id: 'plataforma',
    name: 'Plataforma',
    tagline: 'Couro e 5 cm a mais de altura.',
    category: 'casual',
    gender: 'feminino',
    model: 'm12',
    price: 589.9,
    badges: [],
    colorways: cores(original('Areia', '#D6CDB8', '#C9C0AA'), 'giz', 'noite'),
    specs: [peso(390), { label: 'Plataforma', value: '50 mm' }],
  },
  {
    id: 'brilho',
    name: 'Brilho',
    tagline: 'Verniz que reflete a cidade à noite.',
    category: 'casual',
    gender: 'feminino',
    model: 'm17',
    price: 559.9,
    badges: [],
    colorways: cores(original('Marinho verniz', '#1A2B57', '#F2F0EB'), 'brasa', 'giz'),
    specs: [peso(270), { label: 'Cabedal', value: 'Verniz' }],
  },
  {
    id: 'rampa',
    name: 'Rampa',
    tagline: 'Camurça para andar de skate ou de ônibus.',
    category: 'casual',
    gender: 'feminino',
    model: 'm19',
    price: 429.9,
    badges: [],
    // sola branca como a do original: a textura da sola é suja e no escuro parecia encardida
    colorways: [original('Vinho', '#7A1F45', '#F2F0EB'), { ...PALETA.noite, name: 'Noite / Giz', midsole: '#F2F0EB' }, PALETA.concreto],
    specs: [peso(300), { label: 'Cabedal', value: 'Camurça' }],
  },
  {
    id: 'duna',
    name: 'Duna',
    tagline: 'Salto interno de 4 cm, passo de tênis.',
    category: 'casual',
    gender: 'feminino',
    model: 'm25',
    price: 619.9,
    badges: [],
    colorways: cores(original('Caramelo', '#C9A27A', '#EDE6D2'), 'giz', 'noite'),
    specs: [peso(320), { label: 'Salto', value: '40 mm' }],
  },
  {
    id: 'ladeira',
    name: 'Ladeira',
    tagline: 'Couro e camurça para subir o centro.',
    category: 'casual',
    gender: 'masculino',
    model: 'm13',
    price: 619.9,
    badges: [],
    colorways: cores(original('Marinho / Couro', '#2B3550', '#F2F0EB'), 'noite', 'concreto'),
    specs: [peso(330), { label: 'Cabedal', value: 'Couro' }],
  },
  {
    id: 'faixa',
    name: 'Faixa',
    tagline: 'Três faixas de couro, nenhuma regra.',
    category: 'casual',
    gender: 'masculino',
    model: 'm14',
    price: 449.9,
    badges: [],
    colorways: cores(original('Marinho', '#1F2A44', '#F2F0EB'), 'giz', 'brasa'),
    specs: [peso(310), { label: 'Cabedal', value: 'Couro' }],
  },
  {
    id: 'calcada',
    name: 'Calçada',
    tagline: 'Couro conhaque, costura aparente.',
    category: 'casual',
    gender: 'masculino',
    model: 'm15',
    price: 479.9,
    badges: [],
    colorways: cores(original('Conhaque', '#A8642F', '#F2F0EB'), 'noite', 'giz'),
    specs: [peso(350), { label: 'Cabedal', value: 'Couro' }],
  },
  {
    id: 'quadra',
    name: 'Quadra',
    tagline: 'Lona leve para o fim de semana.',
    category: 'casual',
    gender: 'masculino',
    model: 'm16',
    price: 399.9,
    oldPrice: 469.9,
    badges: [{ label: '−15%', tone: 'giz' }],
    colorways: cores(original('Marinho lona', '#24314F', '#F2F0EB'), 'asfalto', 'concreto'),
    specs: [peso(260), { label: 'Cabedal', value: 'Lona' }],
  },
  {
    id: 'contorno',
    name: 'Contorno',
    tagline: 'Camurça preta e sola de borracha crua.',
    category: 'casual',
    gender: 'masculino',
    model: 'm20',
    price: 469.9,
    badges: [],
    colorways: cores(original('Preto / Crua', '#1C1C1F', '#D9A56B'), 'giz', 'brasa'),
    specs: [peso(320), { label: 'Sola', value: 'Borracha crua' }],
  },
  {
    id: 'nuvem',
    name: 'Nuvem',
    tagline: 'Bolha de ar no calcanhar. Pisa macio.',
    category: 'casual',
    gender: 'unissex',
    model: 'm18',
    price: 499.9,
    badges: [],
    colorways: cores(original('Branco total', '#F2F0EB', '#F2F0EB'), 'noite', 'brasa', 'lima'),
    specs: [peso(300), drop(10)],
  },
  // ----------------------------------------------------------- infantil
  {
    id: 'pique-kids',
    name: 'Pique Kids',
    tagline: 'Velcro e sola que acende o passo.',
    category: 'corrida',
    gender: 'infantil',
    model: 'm21',
    price: 349.9,
    badges: [{ label: 'Kids', tone: 'lima' }],
    colorways: cores(original('Marinho', '#1F2D55', '#F2F0EB'), 'brasa', 'lima'),
    specs: [peso(180), { label: 'Fecho', value: 'Velcro' }],
  },
  {
    id: 'rabisco-kids',
    name: 'Rabisco Kids',
    tagline: 'Já vem rabiscado. Pode rabiscar mais.',
    category: 'casual',
    gender: 'infantil',
    model: 'm22',
    price: 299.9,
    badges: [{ label: 'Kids', tone: 'lima' }],
    colorways: cores(original('Rabisco', '#F2F0EB', '#F2F0EB'), 'brasa', 'noite'),
    specs: [peso(170), { label: 'Fecho', value: 'Velcro' }],
  },
  {
    id: 'recreio-kids',
    name: 'Recreio Kids',
    tagline: 'Calça em 2 segundos, aguenta o intervalo todo.',
    category: 'casual',
    gender: 'infantil',
    model: 'm23',
    price: 279.9,
    badges: [{ label: 'Kids', tone: 'lima' }],
    colorways: cores(original('Marinho floral', '#1F2D55', '#E8E2D6'), 'brasa', 'giz'),
    specs: [peso(150), { label: 'Fecho', value: 'Velcro' }],
  },
  {
    id: 'poca-kids',
    name: 'Poça Kids',
    tagline: 'Pula na poça. Lava na torneira.',
    category: 'casual',
    gender: 'infantil',
    model: 'm24',
    price: 199.9,
    badges: [{ label: 'Kids', tone: 'lima' }],
    colorways: cores(original('Tie-dye', '#8C7BD6', '#F2F0EB'), 'brasa', 'lima'),
    specs: [peso(120), { label: 'Material', value: 'EVA' }],
  },
];

export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const colorwayOf = (p: Product, id: string) => p.colorways.find((c) => c.id === id) ?? (p.hero ? parseCustom(id) : null) ?? p.colorways[0];

/** combinação do configurador do Ápice 01: "custom-<cabedal>-<entressola>-<detalhe>" em hex */
export const customId = (upper: string, midsole: string, accent: string) =>
  `custom-${[upper, midsole, accent].map((h) => h.replace('#', '').toLowerCase()).join('-')}`;
export function parseCustom(id: string): Colorway | null {
  const m = /^custom-([0-9a-f]{6})-([0-9a-f]{6})-([0-9a-f]{6})$/.exec(id);
  if (!m) return null;
  return { id, name: 'Sua combinação', upper: `#${m[1]}`, midsole: `#${m[2]}`, accent: `#${m[3]}`, laces: `#${m[3]}` };
}
/** cores livres do configurador (as da campanha ficam só nas edições limitadas) */
export const CONFIG_COLORS = [
  { name: 'Asfalto', hex: '#26262A' },
  { name: 'Giz', hex: '#E9E6DF' },
  { name: 'Concreto', hex: '#8C8B87' },
  { name: 'Brasa', hex: '#FF4A1C' },
  { name: 'Lima', hex: '#D7FF3A' },
  { name: 'Grafite', hex: '#3A3A3F' },
];
export const HERO = PRODUCTS.find((p) => p.hero)!;
/** destaque do trilho da Home */
export const FEATURED = ['apice-01', 'arranque', 'pico-02', 'cume-trail', 'folego', 'nuvem', 'mirante', 'pique-kids'].map((id) => productById(id)!);

/** numeração (BR) por público, como nas seções da loja */
const SIZE_RANGE: Record<Gender, [number, number]> = { feminino: [33, 40], masculino: [38, 46], unissex: [34, 45], infantil: [24, 35] };
export function sizesOf(p: Product) {
  const [a, b] = SIZE_RANGE[p.gender];
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}
/** tamanhos esgotados, fixos por produto (para a página não mudar a cada visita) */
export function soldOut(p: Product) {
  let h = 0;
  for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const s = sizesOf(p);
  return new Set([s[h % s.length], s[(h >> 5) % s.length]]);
}
/** "complete o visual": mesma categoria primeiro, depois o mesmo público */
export function relatedTo(p: Product, n = 4) {
  const score = (q: Product) => (q.category === p.category ? 2 : 0) + (q.gender === p.gender ? 1 : 0);
  return PRODUCTS.filter((q) => q.id !== p.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, n);
}
/** link da página do produto (o herói tem página própria) */
export const productUrl = (p: Product, cw?: string) => (p.hero ? '/apice/' : `/produto/?id=${p.id}${cw ? `&cor=${cw}` : ''}`);
