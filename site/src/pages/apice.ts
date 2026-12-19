/**
 * Ápice 01: a experiência do produto herói, toda guiada pela rolagem.
 *
 * Um único palco 3D fica fixo atrás da página. Cada capítulo tem pontos-chave de câmera e de
 * efeito (vista explodida, raio-X, pisada, corrida noturna); a posição da rolagem escolhe entre
 * quais pontos estamos e o estado é interpolado e suavizado a cada quadro.
 *
 * A vista explodida usa o próprio GLB em três cópias, cada uma desenhando só a sua faixa de
 * altura (solado, entressola e cabedal), mais a placa de carbono e a palmilha feitas em código.
 */
import '../styles/apice.css';
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { initLayout, gsap, ScrollTrigger, SplitText, setupReveals, reduceMotion, isTouch, lenis } from '../main';
import { Stage } from '../three/stage';
import { GlbShoe, L, soleAt, type Colorway } from '../three/glbshoe';
import { grainGradient, dithering } from '../shaders/paper';
import { HERO, CONFIG_COLORS, LIMITED_PAIRS, customId, colorwayOf, brl, sizesOf, soldOut } from '../data/products';
import { addToCart } from '../lib/cart';
import { saveCustomThumb, thumbUrl } from '../three/thumbs';
import { MODEL_CREDITS } from '../data/credits';

history.scrollRestoration = 'manual';
const startHash = location.hash.slice(1);
scrollTo(0, 0);
initLayout();

const $ = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];
const mobile = () => innerWidth <= 900;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/* ============================================================== cor */
const CFG_KEY = 'vertice-apice-config';
/** cor de interface de cada cor oficial (bolinha, selo, luz de recorte) */
const UI: Record<string, string> = { original: '#FF4A1C', giz: '#D7FF3A', noite: '#FF4A1C', azul: '#2B4BFF', magenta: '#E5177E' };
let cw: Colorway = colorwayOf(HERO, localStorage.getItem(CFG_KEY) ?? HERO.colorways[0].id);

/* ============================================================ palco */
const stageEl = $('[data-stage]');
const stage = new Stage({ container: stageEl, maxDpr: mobile() ? 1.5 : 1.75 });
const cam = stage.camera;
const rig = new THREE.Group(); // gira com a câmera parada no mundo
const gait = new THREE.Group(); // passada da corrida
rig.add(gait);
stage.root.add(rig);

const whole = new GlbShoe(HERO.model, cw);
const upper = new GlbShoe(HERO.model, cw, { band: [1, 1e3], xray: true });
const mid = new GlbShoe(HERO.model, cw, { band: [0.45, 1], decals: false, xray: true });
const outsole = new GlbShoe(HERO.model, cw, { band: [-1e3, 0.45], decals: false });
const shoes = [whole, upper, mid, outsole];
const layers = new THREE.Group();
layers.visible = false;
const plate = new THREE.Group();
const insole = new THREE.Group();
layers.add(upper.group, mid.group, outsole.group, plate, insole);
gait.add(whole.group, layers);
const BASE_Y = -0.55;

// um único feixe de luz de cima (abertura)
const beamLight = new THREE.SpotLight('#fff1e0', 0, 14, Math.PI / 9, 0.55, 1);
beamLight.position.set(0, 7, 0.6);
beamLight.target.position.set(0, BASE_Y, 0);
stage.scene.add(beamLight, beamLight.target);

/* ---------------------------------------- placa de carbono e palmilha */
function weaveTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const n = 16, s = 128 / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const on = (x + y * 2) % 4 < 2; // sarja 2×2
      const grd = on ? g.createLinearGradient(x * s, 0, x * s + s, 0) : g.createLinearGradient(0, y * s, 0, y * s + s);
      grd.addColorStop(0, '#141416');
      grd.addColorStop(0.5, on ? '#3a3a40' : '#2b2b30');
      grd.addColorStop(1, '#141416');
      g.fillStyle = grd;
      g.fillRect(x * s, y * s, s, s);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** contorno do pé: meia largura em cada fatia do comprimento, medida na malha até a altura da sola */
function footprint(shoe: GlbShoe) {
  const N = 48, hw = new Float32Array(N + 1);
  const h = shoe.height, v = new THREE.Vector3();
  shoe.group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry.index) return;
    const pos = m.geometry.attributes.position, idx = m.geometry.index.array;
    for (let i = 0; i < idx.length; i += 3) {
      v.fromBufferAttribute(pos, idx[i]);
      const xf = v.x / (L / 2);
      if (v.y > soleAt(shoe.cfg, xf) * h * 1.05) continue;
      const k = Math.round(((xf + 1) / 2) * N);
      if (k >= 0 && k <= N) hw[k] = Math.max(hw[k], Math.abs(v.z));
    }
  });
  // preenche fatias vazias e suaviza
  for (let k = 1; k <= N; k++) if (!hw[k]) hw[k] = hw[k - 1];
  const sm = hw.map((_, k) => (hw[Math.max(0, k - 1)] + hw[k] * 2 + hw[Math.min(N, k + 1)]) / 4);
  return (xf: number) => {
    const t = clamp01((xf + 1) / 2) * N, i = Math.min(N - 1, Math.floor(t));
    return sm[i] + (sm[i + 1] - sm[i]) * (t - i);
  };
}

/** placa fina que acompanha o contorno do pé e a curva da sola */
function outlineSlab(hw: (xf: number) => number, widthK: number, depth: number, yAt: (xf: number) => number, span = 0.93) {
  const shape = new THREE.Shape();
  const N = 40, pts: THREE.Vector2[] = [];
  for (let i = 0; i <= N; i++) {
    const xf = -span + (2 * span * i) / N;
    // pontas arredondadas: estreita perto do calcanhar e da biqueira
    const tip = Math.sin((Math.PI * i) / N) ** 0.35;
    pts.push(new THREE.Vector2((xf * L) / 2, hw(xf) * widthK * tip));
  }
  for (let i = N; i >= 0; i--) pts.push(new THREE.Vector2(pts[i].x, -pts[i].y));
  shape.setFromPoints(pts);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: depth * 0.3, bevelSegments: 2, steps: 1 });
  g.rotateX(Math.PI / 2); // forma no plano XZ, espessura para baixo
  g.translate(0, depth, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + yAt(p.getX(i) / (L / 2)));
  g.computeVertexNormals();
  return g;
}

const plateMat = new THREE.MeshPhysicalMaterial({
  color: '#ffffff',
  map: weaveTexture(),
  roughness: 0.32,
  metalness: 0.35,
  clearcoat: 1,
  clearcoatRoughness: 0.12,
  emissive: new THREE.Color('#FF4A1C'),
  emissiveIntensity: 0,
});
const insoleMat = new THREE.MeshStandardMaterial({ color: '#FF4A1C', roughness: 0.85 });

Promise.all(shoes.map((s) => s.ready)).then(() => {
  const h = whole.height, cfg = whole.cfg;
  const hw = footprint(whole);
  plate.add(new THREE.Mesh(outlineSlab(hw, 0.74, 0.022, (xf) => soleAt(cfg, xf) * h * 0.56), plateMat));
  insole.add(new THREE.Mesh(outlineSlab(hw, 0.84, 0.045, (xf) => soleAt(cfg, xf) * h * 0.97, 0.9), insoleMat));
  plate.position.y = insole.position.y = BASE_Y;
  buildLabels();
});

/* -------------------------------------------------- corrida noturna */
const nightG = new THREE.Group();
nightG.visible = false;
stage.scene.add(nightG);
const texLoader = new THREE.TextureLoader();
const tex = (n: string, srgb = false) => {
  const t = texLoader.load(`/textures/asphalt_02_${n}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
let mirror: Reflector | null = null;
const asphaltMat = new THREE.MeshStandardMaterial({ color: '#2a2f3c', roughness: 0.6, metalness: 0.1, transparent: true, opacity: 0.72, depthWrite: false });
/** borda do chão some no escuro (sem linha de horizonte) */
function fadeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, '#fff');
  grd.addColorStop(0.3, '#fff');
  grd.addColorStop(0.85, '#000');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
function buildNight() {
  if (mirror) return;
  const dpr = Math.min(devicePixelRatio, 1.5);
  mirror = new Reflector(new THREE.PlaneGeometry(26, 26), { textureWidth: innerWidth * dpr * 0.5, textureHeight: innerHeight * dpr * 0.5, color: 0x8a8f9c });
  const mm = mirror.material as THREE.ShaderMaterial;
  mm.transparent = true;
  mm.vertexShader = mm.vertexShader.replace('void main() {', 'varying vec2 vLocal;\nvoid main() {\nvLocal = position.xy;');
  mm.fragmentShader = mm.fragmentShader
    .replace('void main() {', 'varying vec2 vLocal;\nvoid main() {')
    .replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', 'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 - smoothstep( 3.5, 12.0, length( vLocal ) ) );');
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = BASE_Y - 0.004;
  asphaltMat.map = tex('diff', true);
  asphaltMat.normalMap = tex('nor');
  asphaltMat.roughnessMap = tex('rough');
  asphaltMat.alphaMap = fadeTexture();
  asphaltMat.needsUpdate = true;
  // a face de cima só: vista de baixo (pelo espelho) o asfalto some e não tampa o reflexo
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), asphaltMat);
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.y = BASE_Y - 0.002;
  nightG.add(mirror, asphalt);
}
// rastros de luz (o brilho já vem na textura: dispensa pós-processamento)
function streakTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 32;
  const g = c.getContext('2d')!;
  const gx = g.createLinearGradient(0, 0, 256, 0);
  gx.addColorStop(0, 'rgba(255,255,255,0)');
  gx.addColorStop(0.75, 'rgba(255,255,255,0.7)');
  gx.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = gx;
  g.fillRect(0, 0, 256, 32);
  g.globalCompositeOperation = 'destination-in';
  const gy = g.createLinearGradient(0, 0, 0, 32);
  gy.addColorStop(0, 'rgba(0,0,0,0)');
  gy.addColorStop(0.5, 'rgba(0,0,0,1)');
  gy.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gy;
  g.fillRect(0, 0, 256, 32);
  return new THREE.CanvasTexture(c);
}
const streakTex = streakTexture();
const STREAK_COLORS = ['#FF4A1C', '#D7FF3A', '#2B4BFF', '#F2F0EB', '#E5177E', '#FF4A1C'];
const streaks = Array.from({ length: 14 }, (_, i) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: streakTex, color: STREAK_COLORS[i % STREAK_COLORS.length], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }),
  );
  const back = i % 3 !== 0;
  m.scale.set(2.5 + Math.random() * 4, 0.035 + Math.random() * 0.05, 1);
  m.position.set(Math.random() * 16 - 8, BASE_Y + 0.05 + Math.random() * (back ? 1.6 : 0.4), back ? -1.2 - Math.random() * 2.5 : 1.2 + Math.random() * 1.2);
  m.userData.speed = 9 + Math.random() * 9;
  nightG.add(m);
  return m;
});
// luzes da cidade ao fundo, fora de foco
const bokeh = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const n = 60, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    pos.set([Math.random() * 30 - 15, BASE_Y + 0.2 + Math.random() * 3.5, -7 - Math.random() * 6], i * 3);
    cc.set(STREAK_COLORS[i % 5]).multiplyScalar(0.6 + Math.random() * 0.4);
    col.set([cc.r, cc.g, cc.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  nightG.add(pts);
  return pts;
})();

// ambientes: estúdio (do palco) e cidade à noite (carregado só quando chegar perto)
let studioEnv: THREE.Texture | null = null;
let nightEnv: THREE.Texture | null = null;
let nightEnvLoading = false;
stage.ready.then(() => (studioEnv = stage.scene.environment));
function loadNightEnv() {
  if (nightEnvLoading) return;
  nightEnvLoading = true;
  buildNight();
  new HDRLoader().loadAsync('/hdri/shanghai_bund.hdr').then((hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(stage.renderer);
    nightEnv = pm.fromEquirectangular(hdr).texture;
    pm.dispose();
    hdr.dispose();
  });
}
const skyEl = $('[data-sky]');
// o fundo (back) já é o azul da noite: a onda só desenha por cima. Antes o fundo era quase preto
// e, quando a onda saía da tela, o céu parecia sumir no meio da rolagem
const sky = grainGradient($('#sky-bg'), { colors: ['#1b2fa0', '#4a0628', '#04060d'], back: '#0a1145', shape: 'wave', softness: 0.9, intensity: 0.35, noise: 0.5, speed: 0.25, scale: 1.4 });

/* ===================================================== pontos-chave */
type S = {
  theta: number; // órbita da câmera (0 = perfil lateral)
  phi: number; // altura da câmera
  dist: number;
  tx: number; // alvo
  ty: number;
  sx: number; // deslocamento do tênis na tela (fração da largura)
  sy: number; // (fração da altura, positivo = para baixo)
  explode: number;
  xray: number;
  squash: number;
  night: number;
  run: number;
  beam: number;
  fade: number;
  idle: number; // balanço lento de vitrine
  fit: number; // celular: 1 = enquadra o tênis sozinho na faixa livre entre os textos
  bt: number; // topo da faixa livre (fração da altura da tela)
  bb: number; // base da faixa livre
};
const KEYS = Object.keys({ theta: 0, phi: 0, dist: 0, tx: 0, ty: 0, sx: 0, sy: 0, explode: 0, xray: 0, squash: 0, night: 0, run: 0, beam: 0, fade: 0, idle: 0, fit: 0, bt: 0, bb: 0 } satisfies S) as (keyof S)[];
const BASE: S = { theta: -0.55, phi: 0.1, dist: 7.4, tx: 0, ty: -0.05, sx: 0, sy: 0, explode: 0, xray: 0, squash: 0, night: 0, run: 0, beam: 0, fade: 1, idle: 0, fit: 0, bt: 0.1, bb: 0.9 };
const T = Math.PI * 2;

/** posição de rolagem: fração f do trecho preso de uma seção (0 = topo da seção no topo da tela) */
const sec = (id: string) => document.getElementById(id)!;
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
const at = (id: string, f: number) => () => {
  const el = sec(id);
  return Math.min(maxScroll(), el.offsetTop + f * Math.max(0, el.offsetHeight - innerHeight));
};
/** posição relativa ao topo da seção, em alturas de tela (seções sem trecho preso) */
const near = (id: string, vh: number) => () => Math.min(maxScroll(), Math.max(0, sec(id).offsetTop + vh * innerHeight));

/** posição de um bloco de texto dentro da tela presa do capítulo (sem os deslocamentos de animação) */
function inSticky(sel: string) {
  const el = document.querySelector<HTMLElement>(sel);
  const st = el?.closest<HTMLElement>('.ch__sticky');
  if (!el || !st) return { top: 0, bottom: 0 };
  let y = 0;
  for (let n: HTMLElement | null = el; n && n !== st; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return { top: y, bottom: y + el.offsetHeight };
}
/** celular: faixa livre para o tênis, entre o que está em cima e o texto de baixo */
function band(topPx: number, bottomPx: number): Partial<S> {
  if (!mobile()) return { fit: 0 };
  const h = innerHeight;
  return { fit: 1, bt: (topPx + 10) / h, bb: Math.max(topPx + 120, bottomPx - 14) / h };
}

function keyframes(): [() => number, Partial<S>][] {
  const m = mobile();
  const M = (d: number, mo: number) => (m ? mo : d);
  const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 76;
  const bAnat = band(inSticky('[data-anat-head]').bottom, inSticky('[data-anat-stats]').top);
  const bFoam = band(nav, inSticky('[data-foam-text]').top);
  const bPlate = band(nav, inSticky('[data-plate-text]').top);
  const bCfg = band(nav, inSticky('[data-cfg]').top);
  const bNight = band(nav, inSticky('[data-night-text]').top);
  return [
    // 1 · abertura: o tênis embaixo do título, sob o feixe
    [at('abertura', 0), { theta: -0.62, phi: 0.06, dist: M(7.6, 7.2), ty: 0.0, sy: M(0.17, 0.16), beam: 1 }],
    [at('abertura', 1), { theta: -0.25, phi: 0.12, dist: M(6.8, 7), ty: -0.05, sy: M(0.04, 0.02), beam: 0.15 }],
    // 2 · giro completo, a câmera passa por cima no meio
    [at('giro', 0.02), { theta: -0.25, phi: 0.12, beam: 0, sy: M(0, -0.06) }],
    [at('giro', 0.27), { theta: 1.3, phi: 0.3 }],
    [at('giro', 0.52), { theta: 2.9, phi: 0.55, dist: M(7.2, 7.6) }],
    [at('giro', 0.77), { theta: 4.45, phi: 0.3 }],
    [at('giro', 1), { theta: T - 0.25, phi: 0.16, dist: M(7, 7.2), fit: 0 }],
    // 3 · anatomia: as camadas se separam
    [at('anatomia', 0.12), { theta: T - 0.05, phi: 0.3, dist: M(9.6, 10.5), ty: 0.12, sx: M(0.06, 0), sy: M(0.04, -0.02), explode: 0, ...bAnat }],
    [at('anatomia', 0.45), { theta: T + 0.32, phi: 0.34, explode: 1 }],
    [at('anatomia', 0.85), { theta: T + 0.62, phi: 0.3, explode: 1 }],
    // 4 · a espuma: perto da entressola, de perfil, pisando
    [at('espuma', 0.1), { theta: T, phi: 0.03, dist: M(6.2, 7.4), tx: M(0.1, 0), ty: -0.3, sx: M(0.2, 0), sy: M(0, -0.14), explode: 0, squash: 0, ...bFoam }],
    [at('espuma', 0.25), { squash: 1 }],
    [at('espuma', 0.85), { theta: T + 0.12, squash: 1 }],
    // 5 · placa: raio-X visto de cima
    [at('placa', 0.05), { theta: T - 0.5, phi: 0.5, dist: M(7.4, 8.6), tx: 0, ty: -0.25, sx: M(-0.15, 0), sy: M(0, -0.12), squash: 0, xray: 0, ...bPlate }],
    [at('placa', 0.35), { xray: 1 }],
    [at('placa', 0.9), { theta: T - 0.15, phi: 0.38, xray: 1 }],
    // 6 · configurador: vitrine ao lado do painel
    [at('configurador', 0), { theta: T - 0.55, phi: 0.14, dist: M(7.2, 8.2), ty: -0.05, sx: M(0.2, 0), sy: M(0, -0.2), xray: 0, idle: 1, ...bCfg }],
    [at('configurador', 1), { theta: T - 0.45, phi: 0.16, idle: 1, night: 0 }],
    // 7 · corrida noturna
    [at('noite', 0.12), { theta: T + 0.12, phi: 0.07, dist: M(6.4, 8), ty: -0.15, sx: M(0.12, 0), sy: M(0.02, -0.08), idle: 0, night: 1, run: 0, ...bNight }],
    [at('noite', 0.3), { run: 1 }],
    [at('noite', 0.9), { theta: T - 0.12, phi: 0.04, run: 1, night: 1, fade: 1 }],
    // 8 · números: o palco some
    [near('numeros', -0.35), { night: 0, run: 0, fade: 0 }],
    [near('comprar', -0.6), { fade: 0, theta: T - 0.5, phi: 0.12, dist: M(9, 8.6), tx: 0, ty: -0.05, sx: M(-0.21, 0), sy: M(0.02, -0.25), idle: 1, fit: 0 }],
    // 9 · compra: o tênis volta ao lado do painel (no celular, a foto do par fica dentro da seção)
    [near('comprar', -0.15), { fade: M(1, 0) }],
  ];
}

let frames: { y: number; s: S }[] = [];
function layoutKeys() {
  let s = { ...BASE };
  frames = keyframes().map(([pos, part]) => {
    s = { ...s, ...part };
    return { y: pos(), s };
  });
  // garante ordem crescente (telas muito baixas podem embaralhar)
  for (let i = 1; i < frames.length; i++) frames[i].y = Math.max(frames[i].y, frames[i - 1].y + 1);
}

function target(y: number): S {
  if (!frames.length) return BASE;
  if (y <= frames[0].y) return frames[0].s;
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i], b = frames[i + 1];
    if (y < b.y) {
      // sem movimento contínuo: salta para o ponto-chave mais próximo (a explodida aparece no meio da anatomia)
      if (reduceMotion) return (y - a.y) / (b.y - a.y) < 0.5 ? a.s : b.s;
      const t = smooth((y - a.y) / (b.y - a.y));
      const o = {} as S;
      for (const k of KEYS) o[k] = a.s[k] + (b.s[k] - a.s[k]) * t;
      return o;
    }
  }
  return frames[frames.length - 1].s;
}

const cur: S = { ...BASE };
let snap = true;

/* ======================================================== rótulos */
type Label = { el: HTMLElement; obj: () => THREE.Object3D; at: THREE.Vector3; delay: number };
const labelsEl = $('[data-labels]');
const labels: Label[] = [];
function buildLabels() {
  const h = whole.height;
  const sy = (xf: number) => soleAt(whole.cfg, xf) * h;
  const defs: [string, string, () => THREE.Object3D, THREE.Vector3][] = [
    ['Cabedal', 'Malha Arco · 58 g', () => upper.group, new THREE.Vector3(L * 0.08, h * 0.78, 0)],
    ['Palmilha', 'Espuma moldada · 4 mm', () => insole, new THREE.Vector3(L * 0.3, sy(0.6) * 0.97, 0)],
    ['Entressola', 'Espuma Pulso · 82% de retorno', () => mid.group, new THREE.Vector3(L * 0.38, sy(0.76) * 0.75, 0.1)],
    ['Placa', 'Carbono · 1,2 mm', () => plate, new THREE.Vector3(L * 0.42, sy(0.84) * 0.56, 0)],
    ['Solado', 'Borracha Asfalto · 650 km', () => outsole.group, new THREE.Vector3(L * 0.36, sy(0.72) * 0.2, 0.2)],
  ];
  labelsEl.innerHTML = defs.map(([n, v]) => `<div class="lbl"><i></i><span><b>${n}</b>${v}</span></div>`).join('');
  $$('.lbl', labelsEl).forEach((el, i) => labels.push({ el, obj: defs[i][2], at: defs[i][3], delay: i * 0.1 }));
}
const v3 = new THREE.Vector3();
function drawLabels() {
  const e = cur.explode;
  labelsEl.style.visibility = e > 0.4 ? 'visible' : 'hidden';
  if (e <= 0.4) {
    // zera também a opacidade: a camada com desfoque às vezes fica "fantasma" num salto sem animação
    for (const l of labels) if (l.el.style.opacity !== '0') l.el.style.opacity = '0';
    return;
  }
  const w = innerWidth, hh = innerHeight;
  for (const l of labels) {
    v3.copy(l.at).applyMatrix4(l.obj().matrixWorld).project(cam);
    const x = (v3.x * 0.5 + 0.5) * w, y = (-v3.y * 0.5 + 0.5) * hh;
    const o = clamp01((e - 0.55 - l.delay * 0.6) * 5);
    const boxW = l.el.offsetWidth;
    l.el.style.opacity = String(o);
    l.el.style.transform = `translate(${Math.min(x, w - boxW - 12).toFixed(1)}px, ${y.toFixed(1)}px)`;
    l.el.classList.toggle('is-clamped', x > w - boxW - 12);
  }
}

/* ===================================================== enquadramento */
function placeCam(d: number) {
  const cp = Math.cos(cur.phi);
  cam.position.set(cur.tx + d * Math.sin(cur.theta) * cp, cur.ty + d * Math.sin(cur.phi), d * Math.cos(cur.theta) * cp);
  cam.lookAt(cur.tx, cur.ty, 0);
  cam.updateMatrixWorld();
}
/** caixa do tênis na tela (em px), já contando a separação das camadas; ignora a passada e o balanço */
const corner = new THREE.Vector3();
function screenBox(w: number, h: number) {
  const e = cur.explode, sh = whole.height || 1.25;
  const y0 = BASE_Y - 0.8 * e - 0.02, y1 = BASE_Y + sh + 1.2 * e;
  let x0 = Infinity, x1 = -Infinity, yy0 = Infinity, yy1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? L * 0.52 : -L * 0.52, i & 2 ? y1 : y0, i & 4 ? 0.55 : -0.55).project(cam);
    const x = (corner.x * 0.5 + 0.5) * w, y = (-corner.y * 0.5 + 0.5) * h;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    yy0 = Math.min(yy0, y); yy1 = Math.max(yy1, y);
  }
  return { x0, x1, y0: yy0, y1: yy1 };
}

/* ========================================================== quadro */
const meterVal = $('[data-squash-val]');
const meterBar = $('[data-squash-bar]');
let lastMeter = -1;
let lastFade = -1;

stage.onTick((dt, t) => {
  const tg = target(scrollY);
  const k = snap || reduceMotion ? 1 : 1 - Math.exp(-dt * 5);
  snap = false;
  for (const key of KEYS) cur[key] += (tg[key] - cur[key]) * k;

  // câmera em órbita, com o tênis deslocado na tela para dar lugar ao texto
  const fit = Math.min(2.1, Math.max(1, 1.2 / cam.aspect));
  const d = cur.dist * (mobile() ? fit * 0.82 : Math.max(1, fit * 0.9));
  const w = innerWidth, h = innerHeight;
  cam.clearViewOffset();
  placeCam(d);
  let sx = cur.sx, sy = cur.sy;
  if (cur.fit > 0.001) {
    // celular: o tênis (explodido ou não) precisa caber na faixa livre e ficar no meio dela
    let b = screenBox(w, h);
    const k = Math.max(1, (b.y1 - b.y0) / ((cur.bb - cur.bt) * h * 0.94), (b.x1 - b.x0) / (w * 0.92));
    const kk = 1 + (k - 1) * cur.fit;
    if (kk > 1.001) {
      placeCam(d * kk);
      b = screenBox(w, h);
    }
    sx += ((w / 2 - (b.x0 + b.x1) / 2) / w - sx) * cur.fit;
    sy += ((((cur.bt + cur.bb) / 2) * h - (b.y0 + b.y1) / 2) / h - sy) * cur.fit;
  }
  cam.setViewOffset(w, h, -sx * w, -sy * h, w, h);

  // vitrine: balanço lento
  rig.rotation.y = reduceMotion ? 0 : cur.idle * Math.sin(t * 0.4) * 0.35;

  // vista explodida
  const e = cur.explode, x = cur.xray;
  const split = e > 0.002 || x > 0.002;
  whole.group.visible = !split;
  layers.visible = split;
  upper.group.position.set(0.1 * e, BASE_Y + 1.15 * e, 0);
  upper.group.rotation.z = 0.05 * e;
  insole.position.set(0.05 * e, BASE_Y + 0.66 * e, 0);
  insole.visible = e > 0.01;
  mid.group.position.y = BASE_Y + 0.12 * e;
  plate.position.y = BASE_Y - 0.32 * e;
  outsole.group.position.set(-0.05 * e, BASE_Y - 0.76 * e, 0);
  outsole.group.rotation.z = -0.03 * e;

  // raio-X: cabedal e entressola viram vidro, a placa acende
  upper.xray = x;
  mid.xray = x;
  plateMat.emissiveIntensity = x * 0.22 + e * 0.03;

  // pisada: a espuma afunda do calcanhar à biqueira e devolve
  let press = 0, strike = 0;
  if (cur.squash > 0.01) {
    const ph = reduceMotion ? 0.35 : (t * 0.75) % 1;
    press = ph < 0.72 ? Math.sin((Math.PI * ph) / 0.72) : 0;
    strike = -0.75 + 1.5 * Math.min(1, ph / 0.72);
    press *= cur.squash;
  }
  for (const s of shoes) {
    s.uniforms.uSquash.value = press;
    s.uniforms.uStrike.value = strike;
    s.glow = press * 0.9;
  }
  const mv = Math.round(press * 38);
  if (mv !== lastMeter) {
    lastMeter = mv;
    meterVal.textContent = `${mv}%`;
    meterBar.style.transform = `scaleX(${press.toFixed(3)})`;
  }

  // corrida: passada
  const r = cur.run;
  if (r > 0.001 && !reduceMotion) {
    const ph = (t / 0.68) % 1;
    gait.position.y = r * Math.max(0, Math.sin(T * ph + 0.5)) * 0.28;
    gait.rotation.z = r * (Math.sin(T * ph) * 0.26 + 0.04);
  } else {
    gait.position.y = 0;
    gait.rotation.z = 0;
  }

  // cena da noite
  const n = cur.night;
  if (n > 0.02) loadNightEnv();
  nightG.visible = n > 0.01;
  if (nightG.visible) {
    asphaltMat.opacity = 0.72 * n;
    if (mirror) (mirror.material as THREE.ShaderMaterial).uniforms.color.value.setScalar(0.55 * n);
    for (const s of streaks) {
      (s.material as THREE.MeshBasicMaterial).opacity = n * (0.35 + r * 0.65);
      if (!reduceMotion) s.position.x -= dt * s.userData.speed * (0.15 + r);
      if (s.position.x < -10) s.position.x = 10 + Math.random() * 4;
    }
    (bokeh.material as THREE.PointsMaterial).opacity = n * 0.8;
    const off = reduceMotion ? 0 : dt * r * 1.1;
    [asphaltMat.map, asphaltMat.normalMap, asphaltMat.roughnessMap].forEach((tx) => tx && (tx.offset.x += off));
  }
  skyEl.style.opacity = n.toFixed(3);
  sky.setSpeed(n > 0.01 && !reduceMotion ? 0.25 : 0);
  const env = n > 0.5 && nightEnv ? nightEnv : studioEnv;
  if (env && stage.scene.environment !== env) stage.scene.environment = env;

  // luz: feixe único na abertura, cidade à noite
  const b = cur.beam;
  beamLight.intensity = b * 90;
  stage.scene.environmentIntensity = THREE.MathUtils.lerp(0.9, 0.12, b) * (1 - n) + 0.75 * n;
  stage.key.intensity = THREE.MathUtils.lerp(1.2, 0.08, b) * (1 - n * 0.7);
  stage.rim.intensity = 40 * (1 - b * 0.8) + n * 30;
  stage.shadow.position.y = BASE_Y - 0.01;
  stage.shadow.scale.setScalar(0.78);
  // câmera rente ao chão (espuma): a sombra vista de lado vira uma faixa escura, então some
  const low = THREE.MathUtils.smoothstep(cur.phi, 0.04, 0.12);
  (stage.shadow.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - e) * (1 - n) * (1 - gait.position.y * 2) * low;

  // palco some nos números
  const f = Math.round(cur.fade * 100) / 100;
  if (f !== lastFade) {
    lastFade = f;
    stageEl.style.opacity = String(f);
    stage.paused = f < 0.01;
  }
  $('[data-beam]').style.opacity = b.toFixed(3);
  drawLabels();
});

/* ================================================== textos por capítulo */
function chapterText() {
  if (reduceMotion) return;
  // entra no começo do trecho preso e sai no fim
  const fx = (section: string, targets: string, from: gsap.TweenVars, inEnd = 0.18, outStart = 0.82) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: `#${section}`, start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
    tl.fromTo(targets, { opacity: 0, ...from }, { opacity: 1, x: 0, y: 0, ease: 'power2.out', duration: inEnd, stagger: 0.03 }, 0)
      .to(targets, { opacity: 0, y: -40, ease: 'power2.in', duration: 1 - outStart }, outStart)
      .set({}, {}, 1);
  };
  // abertura: some ao rolar
  gsap.timeline({ scrollTrigger: { trigger: '#abertura', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
    .to('[data-open-title]', { yPercent: -30, opacity: 0, ease: 'none' }, 0.2)
    .to('[data-open-sub], [data-open-hint]', { opacity: 0, ease: 'none', duration: 0.3 }, 0.1);
  // giro: cada frase entra pelo seu lado
  const lines = $$('[data-orbit-line]');
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#giro', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
  lines.forEach((l, i) => {
    const dir = l.classList.contains('r') ? 1 : -1;
    const s = i / lines.length;
    tl.fromTo(l, { opacity: 0, x: dir * 160 }, { opacity: 1, x: 0, ease: 'power3.out', duration: 0.09 }, s + 0.02).to(
      l,
      { opacity: 0, x: -dir * 80, ease: 'power2.in', duration: 0.07 },
      s + 0.2,
    );
  });
  tl.set({}, {}, 1);
  fx('anatomia', '[data-anat-head] > *, [data-anat-stats] > div', { y: 50 }, 0.2, 0.86);
  fx('espuma', '[data-foam-text] > *, [data-foam-meter]', { x: -80 });
  fx('placa', '[data-plate-text] > *', { x: 80 });
  fx('noite', '[data-night-text] > *, [data-night-facts] > div', { y: 60 }, 0.2, 0.86);
  // pontilhado da espuma (camada fixa atrás do palco): uma linha do tempo só, para os dois trechos não brigarem
  gsap.timeline({ scrollTrigger: { trigger: '#espuma', start: 'top 60%', end: 'bottom 40%', scrub: true } })
    .fromTo('#foam-bg', { opacity: 0 }, { opacity: 0.5, ease: 'none', duration: 0.2 })
    .to('#foam-bg', { opacity: 0.5, duration: 0.6 })
    .to('#foam-bg', { opacity: 0, ease: 'none', duration: 0.2 });
  // configurador: o painel entra pela esquerda
  gsap.fromTo('[data-cfg] > *', { opacity: 0, x: -60 }, { opacity: 1, x: 0, stagger: 0.05, ease: 'power3.out', duration: 0.9, scrollTrigger: { trigger: '#configurador', start: 'top 55%' } });
}
dithering($('#foam-bg'), { back: '#0E0E0F', front: '#FF4A1C', shape: 'swirl', type: '4x4', px: 3, speed: 0.2, scale: 0.8 });

// números que contam
$$('[data-count-to]').forEach((el) => {
  const to = +el.dataset.countTo!;
  if (reduceMotion) return void (el.textContent = String(to));
  const o = { v: 0 };
  gsap.to(o, {
    v: to,
    duration: 1.6,
    ease: 'power3.out',
    scrollTrigger: { trigger: '#anatomia', start: () => `top+=${innerHeight * 0.6} top`, toggleActions: 'play none none reverse' },
    onUpdate: () => void (el.textContent = String(Math.round(o.v))),
  });
});

/* ===================================================== índice lateral */
const chapters = $$<HTMLElement>('[data-ch]');
const navEl = $('[data-chapters]');
navEl.innerHTML = chapters
  .map((c, i) => `<a href="#${c.id}" data-goto="${c.id}"><span>${String(i + 1).padStart(2, '0')}</span><em>${c.dataset.ch}</em></a>`)
  .join('');
chapters.forEach((c, i) =>
  ScrollTrigger.create({
    trigger: c,
    start: 'top 50%',
    end: 'bottom 50%',
    onToggle: (st) => st.isActive && $$('a', navEl).forEach((a, j) => a.classList.toggle('is-on', i === j)),
  }),
);
function goTo(id: string, immediate = false) {
  const el = sec(id);
  if (!el) return;
  // capítulos presos: vai para o meio do trecho, onde a cena está montada
  const pinned = el.classList.contains('ch');
  const y = el.offsetTop + (pinned ? Math.max(0, el.offsetHeight - innerHeight) * 0.5 : 0);
  if (lenis) lenis.scrollTo(y, { duration: immediate ? 0 : 1.8, immediate, force: true });
  else scrollTo({ top: y, behavior: immediate || reduceMotion ? 'auto' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>('[data-goto]');
  if (!a) return;
  e.preventDefault();
  goTo(a.dataset.goto!);
});

/* ===================================================== configurador */
const presetsEl = $('[data-presets]');
const partsEl = $('[data-parts]');
const cfgName = $('[data-cfg-name]');
const PARTS: { key: 'upper' | 'midsole' | 'accent'; name: string }[] = [
  { key: 'upper', name: 'Cabedal' },
  { key: 'midsole', name: 'Entressola' },
  { key: 'accent', name: 'Detalhe (logo e cadarço)' },
];
const cwLabel = (c: Colorway) =>
  c.limited ? `${c.name}<em class="cfg__ltd" style="--c:${UI[c.id]}">Limitado · ${LIMITED_PAIRS} pares</em>` : c.name;

HERO.colorways.forEach((c) => {
  const b = document.createElement('button');
  b.className = 'swatch';
  b.setAttribute('role', 'radio');
  b.dataset.preset = c.id;
  b.setAttribute('aria-label', c.limited ? `${c.name}, edição limitada` : c.name);
  b.style.setProperty('--a', c.limited ? UI[c.id] : c.upper);
  b.style.setProperty('--b', c.midsole);
  b.addEventListener('click', () => setColorway(c));
  if (c.limited) {
    const wrap = document.createElement('span');
    wrap.className = 'swatch-wrap';
    wrap.style.setProperty('--c', UI[c.id]);
    wrap.innerHTML = '<i aria-hidden="true"></i>';
    wrap.prepend(b);
    presetsEl.append(wrap);
  } else presetsEl.append(b);
});
partsEl.innerHTML = PARTS.map(
  (p) => `<div class="cfg__part">
    <p class="cfg__label" id="part-${p.key}">${p.name}</p>
    <div class="cfg__colors" role="radiogroup" aria-labelledby="part-${p.key}">
      ${CONFIG_COLORS.map((c) => `<button class="cfg__dot" role="radio" aria-checked="false" data-part="${p.key}" data-hex="${c.hex}" style="--a:${c.hex}" aria-label="${c.name}" title="${c.name}"></button>`).join('')}
    </div>
  </div>`,
).join('');
partsEl.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-part]');
  if (!b) return;
  const next = { upper: cw.upper, midsole: cw.midsole, accent: cw.accent, [b.dataset.part!]: b.dataset.hex! };
  // cor oficial idêntica volta a ser a oficial
  const id = customId(next.upper, next.midsole, next.accent);
  const official = HERO.colorways.find((c) => !c.original && customId(c.upper, c.midsole, c.accent) === id);
  setColorway(official ?? colorwayOf(HERO, id));
});

function paintConfig() {
  $$('[data-preset]', presetsEl).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.preset === cw.id)));
  $$('[data-part]', partsEl).forEach((b) =>
    b.setAttribute('aria-checked', String(b.dataset.hex!.toLowerCase() === cw[b.dataset.part as 'upper' | 'midsole' | 'accent'].toLowerCase())),
  );
  cfgName.innerHTML = cwLabel(cw);
  $('[data-buy-cw]').innerHTML = cwLabel(cw);
}

function setColorway(c: Colorway) {
  if (c.id === cw.id) return;
  cw = c;
  localStorage.setItem(CFG_KEY, c.id);
  for (const s of shoes) s.setColorway(c, 0.8, (target, vars) => gsap.to(target, vars));
  stage.rim.color.set(UI[c.id] ?? '#FF4A1C');
  insoleMat.color.set(c.id.startsWith('custom-') ? c.accent : (UI[c.id] ?? '#FF4A1C'));
  paintConfig();
  buyImgFor = '';
  if (!reduceMotion) gsap.fromTo(cfgName, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
}
stage.rim.color.set(UI[cw.id] ?? '#FF4A1C');
insoleMat.color.set(cw.id.startsWith('custom-') ? cw.accent : (UI[cw.id] ?? '#FF4A1C'));
paintConfig();

/* ======================================================= comparativo */
const BARS = [
  { label: 'Retorno de energia', a: 82, m: 64, unit: '%', max: 100, more: true },
  { label: 'Peso no 42', a: 198, m: 252, unit: ' g', max: 300, more: false },
  { label: 'Espuma no calcanhar', a: 39, m: 33, unit: ' mm', max: 45, more: true },
  { label: 'Vida útil do solado', a: 650, m: 480, unit: ' km', max: 800, more: true },
];
$('[data-bars]').innerHTML = BARS.map((b) => {
  const diff = Math.round(((b.a - b.m) / b.m) * 100);
  return `<div class="bar">
    <p class="bar__label">${b.label}<span class="chip ${b.more === diff > 0 ? '' : 'brasa'}"><span>${diff > 0 ? '+' : '−'}${Math.abs(diff)}%</span></span></p>
    <div class="bar__row a"><i style="--w:${b.a / b.max}"></i><b class="d"><span data-bar-to="${b.a}">0</span>${b.unit}</b></div>
    <div class="bar__row m"><i style="--w:${b.m / b.max}"></i><b><span data-bar-to="${b.m}">0</span>${b.unit}</b></div>
  </div>`;
}).join('');
$$('.bar').forEach((bar) => {
  const st = { trigger: bar, start: 'top 85%' };
  if (reduceMotion) {
    $$('[data-bar-to]', bar).forEach((s) => (s.textContent = s.dataset.barTo!));
    return;
  }
  gsap.from($$('i', bar), { scaleX: 0, duration: 1.4, ease: 'power4.out', stagger: 0.12, scrollTrigger: st });
  $$('[data-bar-to]', bar).forEach((s) => {
    const o = { v: 0 };
    gsap.to(o, { v: +s.dataset.barTo!, duration: 1.4, ease: 'power4.out', scrollTrigger: st, onUpdate: () => void (s.textContent = String(Math.round(o.v))) });
  });
});

/* ============================================================ compra */
$('[data-buy-price]').textContent = brl(HERO.price);
$('[data-buy-install]').textContent = `ou 10× de ${brl(HERO.price / 10)} sem juros`;
const sizesEl = $('[data-sizes]');
const sizeName = $('[data-size-name]');
const sizeErr = $('[data-size-error]');
const out = soldOut(HERO);
let size: number | null = null;
sizesEl.innerHTML = sizesOf(HERO)
  .map((s) => `<button role="radio" aria-checked="false" data-size="${s}" ${out.has(s) ? 'disabled aria-label="' + s + ', esgotado"' : ''}>${s}</button>`)
  .join('');
const sizeSelect = $<HTMLSelectElement>('[data-size-select]');
sizeSelect.innerHTML =
  `<option value="">Escolha o tamanho</option>` +
  sizesOf(HERO)
    .map((s) => `<option value="${s}" ${out.has(s) ? 'disabled' : ''}>${s}${out.has(s) ? ' · esgotado' : ''}</option>`)
    .join('');
function pickSize(n: number) {
  size = n;
  $$('[data-size]', sizesEl).forEach((x) => x.setAttribute('aria-checked', String(+x.dataset.size! === n)));
  sizeSelect.value = String(n);
  sizeSelect.closest('label')!.classList.add('is-set');
  sizeName.textContent = String(n);
  sizeErr.hidden = true;
}
sizesEl.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-size]');
  if (!b || b.disabled) return;
  pickSize(+b.dataset.size!);
});
sizeSelect.addEventListener('change', () => sizeSelect.value && pickSize(+sizeSelect.value));

// celular: o palco 3D não acompanha a seção de compra; uma foto do par com a cor atual fica ali
const buyImg = $<HTMLImageElement>('[data-buy-img]');
let buyImgFor = '';
function paintBuyImg() {
  if (!mobile() || buyImgFor === cw.id) return;
  if (cw.id.startsWith('custom-')) {
    // combinação do configurador: tira uma foto do 3D (precisa do tênis carregado)
    if (!whole.height || whole.height === 1) return;
    const url = snapshot();
    saveCustomThumb(cw.id, url);
    buyImg.src = url;
  } else buyImg.src = thumbUrl(HERO.id, cw.id);
  buyImg.alt = `Ápice 01, ${cw.name}`;
  buyImgFor = cw.id;
}
new IntersectionObserver(([en]) => en.isIntersecting && paintBuyImg(), { rootMargin: '0px 0px 60% 0px' }).observe($('.ch-buy__media'));

/** foto do tênis com a cor atual, no mesmo enquadramento das miniaturas */
function snapshot() {
  const r = stage.renderer;
  const size0 = r.getSize(new THREE.Vector2()), dpr = r.getPixelRatio();
  const saved = { pos: cam.position.clone(), quat: cam.quaternion.clone(), aspect: cam.aspect, view: cam.view ? { ...cam.view } : null, rot: rig.rotation.y };
  const vis = { whole: whole.group.visible, layers: layers.visible, night: nightG.visible };
  whole.group.visible = true;
  layers.visible = false;
  nightG.visible = false;
  rig.rotation.y = -0.4;
  r.setPixelRatio(1);
  r.setSize(900, 640, false);
  cam.clearViewOffset();
  cam.aspect = 900 / 640;
  cam.position.set(0, 0.42, 5.2);
  cam.lookAt(0, -0.02, 0);
  cam.updateProjectionMatrix();
  r.render(stage.scene, cam);
  const url = r.domElement.toDataURL('image/webp', 0.85);
  // devolve tudo como estava
  r.setPixelRatio(dpr);
  r.setSize(size0.x, size0.y, false);
  cam.aspect = saved.aspect;
  cam.position.copy(saved.pos);
  cam.quaternion.copy(saved.quat);
  if (saved.view) cam.setViewOffset(saved.view.fullWidth, saved.view.fullHeight, saved.view.offsetX, saved.view.offsetY, saved.view.width, saved.view.height);
  cam.updateProjectionMatrix();
  rig.rotation.y = saved.rot;
  whole.group.visible = vis.whole;
  layers.visible = vis.layers;
  nightG.visible = vis.night;
  r.render(stage.scene, cam);
  return url;
}

function addCurrent() {
  if (size === null) {
    sizeErr.hidden = false;
    if (!reduceMotion) gsap.fromTo(sizesEl, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
    (mobile() ? sizeSelect : sizesEl.querySelector<HTMLButtonElement>('[data-size]:not([disabled])'))?.focus();
    return null;
  }
  let img = thumbUrl(HERO.id, cw.id);
  if (cw.id.startsWith('custom-')) {
    img = snapshot();
    saveCustomThumb(cw.id, img);
  }
  addToCart({ id: HERO.id, colorway: cw.id, size });
  return img;
}

/** a foto sai do palco e pousa no ícone da sacola */
function flyToBag(src: string, done?: () => void) {
  document.querySelector('.nav')?.classList.remove('is-hidden');
  const bag = document.querySelector<HTMLElement>('.nav [data-cart-open]');
  if (!bag || reduceMotion) return done?.();
  const box = $('.ch-buy__media').getBoundingClientRect();
  const from = box.width > 40 ? box : stageEl.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  const img = new Image();
  img.src = src;
  img.className = 'pdp-fly';
  const w = Math.min(from.width * 0.7, 420);
  Object.assign(img.style, { width: `${w}px`, left: `${from.left + from.width / 2 - w / 2}px`, top: `${from.top + from.height / 2 - w * 0.35}px` });
  document.body.append(img);
  gsap
    .timeline({ onComplete: () => (img.remove(), done?.()) })
    .to(img, { x: to.left + to.width / 2 - (from.left + from.width / 2), duration: 0.8, ease: 'power2.in' }, 0)
    .to(img, { y: to.top + to.height / 2 - (from.top + from.height / 2), duration: 0.8, ease: 'back.in(1.4)' }, 0)
    .to(img, { scale: 0.08, rotate: -30, duration: 0.8, ease: 'power3.in' }, 0)
    .to(img, { opacity: 0, duration: 0.15 }, 0.7)
    .fromTo(bag, { scale: 1 }, { scale: 1.3, duration: 0.15, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.75);
}

const addBtn = $<HTMLButtonElement>('[data-buy-add]');
addBtn.addEventListener('click', () => {
  const img = addCurrent();
  if (!img) return;
  flyToBag(img);
  addBtn.textContent = 'Na sacola ✓';
  gsap.delayedCall(2, () => (addBtn.textContent = 'Pôr na sacola'));
});
$('[data-buy-now]').addEventListener('click', () => {
  const img = addCurrent();
  if (!img) return;
  // vai para a sacola pelo link, para a cortina de transição entrar
  flyToBag(img, () => {
    const a = document.createElement('a');
    a.href = '/carrinho/';
    document.body.append(a);
    a.click();
  });
});

// botão magnético
const magnet = $('[data-magnet]');
if (!isTouch && !reduceMotion) {
  const btn = $('[data-buy-now]');
  const mx = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3' });
  const my = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3' });
  magnet.addEventListener('pointermove', (e) => {
    const r = magnet.getBoundingClientRect();
    mx((e.clientX - (r.left + r.width / 2)) * 0.35);
    my((e.clientY - (r.top + r.height / 2)) * 0.45);
  });
  magnet.addEventListener('pointerleave', () => (mx(0), my(0)));
}

const credit = MODEL_CREDITS.find((c) => c.file.startsWith(HERO.model.slice(1) + '-'));
if (credit)
  $('[data-credit]').innerHTML = `Modelo 3D a partir de <a href="${credit.url}" target="_blank" rel="noopener">${credit.titulo}</a>, de ${credit.autor} (${credit.licenca}). Recolorido e sem a marca original; vista explodida, placa e palmilha feitas em código. <a href="/loja/#creditos">Todos os créditos</a>`;

/* ========================================================= abertura */
const intro = $('[data-intro]');
const titleSplit = SplitText.create('[data-open-title] span', { type: 'chars', mask: 'chars' });

async function opening() {
  const count = $('[data-intro-count]');
  const loaded = Promise.all([stage.ready, ...shoes.map((s) => s.ready)]);
  if (reduceMotion || startHash) {
    await loaded;
    intro.remove();
    return;
  }
  lenis?.stop();
  const marks = $$<SVGPolygonElement & HTMLElement>('.apx-intro__mark polygon');
  marks.forEach((p) => p.setAttribute('pathLength', '1'));
  const draw = gsap
    .timeline()
    .fromTo(marks, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut', stagger: 0.25 })
    .to(marks, { fillOpacity: 1, duration: 0.35, ease: 'power1.in' });
  let target = 8;
  const pc = { v: 0 };
  THREE.DefaultLoadingManager.onProgress = (_u, l, t) => (target = Math.max(target, (l / t) * 92));
  const tick = () => {
    pc.v += (target - pc.v) * 0.08;
    count.textContent = `Carregando ${Math.round(pc.v)}%`;
  };
  gsap.ticker.add(tick);
  await Promise.all([loaded, draw.then()]);
  gsap.ticker.remove(tick);
  count.textContent = 'Carregando 100%';
  snap = true;
  // o símbolo se parte em dois e revela o tênis sob o feixe
  await gsap
    .timeline()
    .to(count, { opacity: 0, duration: 0.3 })
    .to(marks[0], { x: 60, y: -40, rotate: 8, opacity: 0, duration: 1.1, ease: 'power4.in', transformOrigin: '50% 50%' }, 0.1)
    .to(marks[1], { x: -60, y: 40, rotate: -8, opacity: 0, duration: 1.1, ease: 'power4.in', transformOrigin: '50% 50%' }, 0.1)
    .to(intro, { opacity: 0, duration: 0.8, ease: 'power2.inOut' }, 0.75)
    .then();
  intro.remove();
  lenis?.start();
}

function enter() {
  if (reduceMotion) return;
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.fromTo('[data-beam]', { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'steps(3)' }, 0)
    .from(titleSplit.chars, { yPercent: 115, skewX: -15, duration: 1.2, stagger: 0.05 }, 0.1)
    .from('[data-open-sub], [data-open-hint], .ch--open .eyebrow', { y: 30, opacity: 0, duration: 1, stagger: 0.1 }, 0.6)
    .from(stage.root.position, { y: 1.8, duration: 1.8, ease: 'expo.out' }, 0)
    .from(stage.root.rotation, { y: -Math.PI, duration: 2.2, ease: 'expo.out' }, 0)
    .from(navEl, { x: 30, opacity: 0, duration: 1 }, 0.8);
}

/* ============================================================ início */
layoutKeys();
addEventListener('resize', () => (layoutKeys(), ScrollTrigger.refresh()));
new ResizeObserver(() => layoutKeys()).observe(document.querySelector('main')!);
chapterText();
setupReveals();
opening().then(() => {
  layoutKeys();
  ScrollTrigger.refresh();
  if (startHash && document.getElementById(startHash)) goTo(startHash, true);
  else enter();
  snap = true;
});
