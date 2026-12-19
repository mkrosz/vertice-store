/**
 * Ajustes por modelo do Sketchfab, para padronizar todos no mesmo espaço.
 * Calibrados na bancada de desenvolvimento `site/modelos.html`.
 *
 * rot   : rotação em graus [x, y, z] (ordem YXZ) para deixar biqueira em +X e cano para cima
 * half  : pares num só objeto: fica só com o pé daquele lado ('z+', 'x-'…)
 * clipY : remove triângulos abaixo dessa fração da altura (bases de vitrine)
 * islands: remove pedaços soltos menores que essa fração da maior parte da malha (cuidado: painéis soltos também somem)
 * cut   : remove triângulos dentro das caixas (mat = só daquele material)
 * hide  : nós ou materiais a esconder (pedestais, chão, fontes de marca)
 * roles : nós ou materiais com papel especial: cadarço, sola, ou manter a cor original
 * sole  : altura da sola em fração da altura total (divide as duas cores quando não há máscara)
 * soleCurve: altura da sola ao longo do pé (pontos de calcanhar → biqueira), guia para a linha da sola
 * mask  : usa a linha da sola medida em mascaras.html
 * soleDetail: relevo da textura na sola (menor = sola mais limpa)
 * erase : caixas que apagam marcas de terceiros (x -1..1, y 0..1, z -1..1)
 * logo  : posição do símbolo Vértice nas laterais (x -1..1, y 0..1, tamanho em fração do comprimento)
 */
export type Role = 'upper' | 'sole' | 'laces' | 'keep';
export type Box = { min: [number, number, number]; max: [number, number, number] };
export type ModelCfg = {
  id: string;
  file: string;
  rot?: [number, number, number];
  /** segunda rotação, aplicada depois de rot */
  rotPost?: [number, number, number];
  /** remove triângulos dentro dessas caixas (frações, depois de padronizar) */
  cut?: (Box & { mat?: string })[];
  half?: 'x+' | 'x-' | 'z+' | 'z-';
  clipY?: number;
  hide?: string[];
  roles?: Record<string, Role>;
  sole?: number;
  /** altura da sola ao longo do pé (pontos do calcanhar à biqueira); prioridade sobre sole. Sem linha medida, o shader usa só os 4 primeiros */
  soleCurve?: number[];
  /** usa a linha da sola medida em mascaras.html (public/models/sketchfab/soles/<id>.json) */
  mask?: boolean;
  /** ajustes da linha da sola: lo/hi = faixa de dúvida (× curva padrão), prior = peso da curva padrão (alto = segue a curva), k = grupos de cor, smooth = raio, maxF = teto (× curva) */
  maskOpt?: { lo?: number; hi?: number; prior?: number; k?: number; smooth?: number; maxF?: number };
  /** relevo da textura na sola (menor = sola mais limpa) */
  soleDetail?: number;
  detail?: number;
  scale?: number;
  islands?: number;
  erase?: Box[];
  logo?: { x: number; y: number; size: number; rot?: number };
};

/** palmilha: onde costuma estar o nome da marca */
const INSOLE: Box = { min: [-0.88, 0, -0.55], max: [0.12, 0.45, 0.55] };

const list: ModelCfg[] = [
  { id: 'm01', mask: true, file: '01-13db3525.glb', rot: [0, -90, 0], soleCurve: [0.36, 0.3, 0.26, 0.27, 0.25], maskOpt: { prior: 3 } },
  { id: 'm02', mask: true, file: '02-c4914cf4.glb' },
  { id: 'm03', mask: true, file: '03-5674b812.glb', soleCurve: [0.22, 0.24, 0.2, 0.13, 0.17], maskOpt: { prior: 3 } },
  { id: 'm04', mask: true, file: '04-d33d0f73.glb', rot: [0, 180, 0] },
  { id: 'm05', mask: true, file: '05-f214e01d.glb', rot: [0, 90, 0] },
  { id: 'm06', mask: true, file: '06-00fd99e7.glb', rot: [0, -90, 0], erase: [{ min: [-0.98, 0.18, 0.4], max: [0.22, 0.74, 1.2] }, { min: [-0.98, 0.18, -1.2], max: [0.22, 0.74, -0.4] }, { min: [-0.92, 0.1, -0.6], max: [-0.05, 0.75, 0.6] }] },
  { id: 'm07', mask: true, file: '07-23d9528f.glb', rot: [0, -55, 0] },
  { id: 'm08', mask: true, file: '08-713571ef.glb', rot: [0, 167, 0] },
  { id: 'm09', mask: true, file: '09-a94e92b2.glb', rot: [0, 90, 0], soleCurve: [0.49, 0.42, 0.38, 0.4], logo: { x: -0.42, y: 0.66, size: 0.18 } },
  { id: 'm10', mask: true, file: '10-510c12d0.glb', hide: ['Dior_font'], roles: { Rubber_mat: 'sole' }, erase: [{ min: [-0.9, 0, -0.6], max: [0.15, 0.62, 0.6] }] },
  { id: 'm11', mask: true, file: '11-86b2bae3.glb', rot: [0, 90, 0], soleCurve: [0.32, 0.31, 0.315, 0.36, 0.45], maskOpt: { prior: 20 } },
  { id: 'm12', mask: true, file: '12-f57538fb.glb', clipY: 0.115, islands: 0.25, erase: [{ min: [-0.42, 0.26, 0.45], max: [0.35, 0.64, 1.2] }, { min: [-0.2, 0.26, -1.2], max: [0.56, 0.64, -0.45] }, { min: [-1.05, 0.45, -1.2], max: [-0.82, 1.05, 1.2] }, INSOLE], soleCurve: [0.33, 0.32, 0.32, 0.32, 0.33], maskOpt: { prior: 20 } },
  { id: 'm13', mask: true, file: '13-a71caa1e.glb', rot: [-40, -27, 34], rotPost: [90, 0, -90], erase: [INSOLE] },
  { id: 'm14', mask: true, file: '14-1738693e.glb', rot: [0, 180, 0], erase: [INSOLE], soleCurve: [0.27, 0.25, 0.26, 0.32, 0.48], maskOpt: { prior: 20 } },
  { id: 'm15', mask: true, file: '15-e5bd0afc.glb', rot: [0, -90, 0], half: 'z+', hide: ['Circle_', 'PaletteMaterial002'], cut: [{ min: [-1.3, -0.1, -3], max: [-0.4, 1.2, -0.72] }] },
  { id: 'm16', mask: true, file: '16-0316f0e1.glb', erase: [INSOLE], soleCurve: [0.31, 0.28, 0.28, 0.31, 0.42], maskOpt: { prior: 8 } },
  { id: 'm17', mask: true, file: '17-1d6ed730.glb', soleCurve: [0.27, 0.22, 0.17, 0.16, 0.24], maskOpt: { prior: 8 } },
  { id: 'm18', mask: true, file: '18-d796cf87.glb', rot: [0, 90, 0], soleCurve: [0.31, 0.305, 0.228, 0.24] },
  { id: 'm19', mask: true, file: '19-8bd01d4d.glb', rot: [0, 90, 0], half: 'z+', islands: 0.05, soleDetail: 0.2 },
  { id: 'm20', mask: true, file: '20-cb68a8bb.glb', rot: [0, 90, 0], half: 'z+' },
  { id: 'm21', mask: true, file: '21-94544249.glb', rot: [0, 180, 0], soleCurve: [0.45, 0.38, 0.34, 0.34, 0.4], maskOpt: { prior: 8 } },
  { id: 'm22', mask: true, file: '22-cbb2d1bd.glb', rot: [0, 90, 0], erase: [{ min: [-0.15, 0.6, -1.2], max: [0.6, 1.05, 1.2] }, INSOLE], soleDetail: 0.35 },
  { id: 'm23', mask: true, file: '23-5ad02ecf.glb', rot: [0, -90, 0], soleCurve: [0.26, 0.23, 0.24, 0.3, 0.4], maskOpt: { prior: 8 }, soleDetail: 0.4 },
  { id: 'm24', mask: true, file: '24-af005252.glb', rot: [0, -35, 0], erase: [{ min: [-0.36, 0.38, -1.2], max: [-0.06, 0.7, 1.2] }, { min: [-0.8, 0, -0.5], max: [-0.15, 0.6, 0.5] }], logo: { x: -0.1, y: 0.5, size: 0.17 } },
  { id: 'm25', mask: true, file: '25-15a0b459.glb' },
];

export const MODELS: Record<string, ModelCfg> = Object.fromEntries(list.map((m) => [m.id, m]));
export const MODEL_IDS = list.map((m) => m.id);
