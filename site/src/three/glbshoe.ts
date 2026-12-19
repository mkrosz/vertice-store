/**
 * Tênis a partir dos GLBs do Sketchfab (ver src/three/models.ts e src/data/credits.ts).
 *
 * Cada modelo é padronizado no mesmo espaço do antigo tênis procedural:
 * X = comprimento (calcanhar -L/2 → biqueira +L/2), Y = altura (sola em 0), Z = largura.
 * A cor é trocada no shader: a textura original vira só relevo (luminância) e recebe a cor
 * do cabedal ou da sola. Áreas com marca de terceiros são apagadas por caixas (erase) e a
 * logo Vértice entra como decalque 3D nas duas laterais.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MODELS, type Box, type ModelCfg, type Role } from './models';

export const L = 2.8;

export type Colorway = {
  id: string;
  name: string;
  /** cabedal */
  upper: string;
  /** sola / entressola */
  midsole: string;
  /** logo e detalhes */
  accent: string;
  laces?: string;
  /** usa as cores originais da textura (só troca a logo) */
  original?: boolean;
  /** edição limitada da campanha */
  limited?: boolean;
};

export type ShoeOptions = {
  /** faixa de altura desenhada, em múltiplos da linha da sola (vista explodida) */
  band?: [number, number];
  /** logo nas laterais (padrão: sim) */
  decals?: boolean;
  /** material pronto para o raio-X (transparente) */
  xray?: boolean;
};

type Part = { geometry: THREE.BufferGeometry; material: THREE.Material; role: Role };
export type Prepared = {
  cfg: ModelCfg;
  parts: Part[];
  height: number;
  width: number;
  /** médias (linear) para normalizar o relevo e preencher as áreas apagadas */
  avgUpper: THREE.Color;
  avgSole: THREE.Color;
  /** cor do entorno de cada caixa de apagar */
  eraseColors: THREE.Color[];
  decals: { geometry: THREE.BufferGeometry; mirrored: boolean }[];
  /** linha da sola em volta do pé (fração da altura por fatia de ângulo), de mascaras.html */
  soleLine: Float32Array | null;
};

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<Prepared>>();
const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/* ------------------------------------------------------------ logo */
let logoTex: [THREE.Texture, THREE.Texture] | null = null;
function logoTextures(): [THREE.Texture, THREE.Texture] {
  if (logoTex) return logoTex;
  const make = (mirror: boolean) => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    g.scale(2.56, 2.56);
    if (mirror) {
      g.translate(100, 0);
      g.scale(-1, 1);
    }
    g.fillStyle = '#fff';
    for (const pts of [
      [52, 4, 70, 4, 96, 96, 76, 96],
      [4, 74, 46, 46, 50, 62, 30, 74],
    ]) {
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.closePath();
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  logoTex = [make(false), make(true)];
  return logoTex;
}

/* ------------------------------------------------------- geometria */
function toIndexed(g: THREE.BufferGeometry) {
  if (!g.index) {
    const n = g.attributes.position.count;
    const idx = new (n > 65535 ? Uint32Array : Uint16Array)(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  return g;
}

/** atributos quantizados (meshopt) viram float antes de qualquer transformação */
function toFloat(g: THREE.BufferGeometry) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name);
    if (a instanceof THREE.BufferAttribute && a.array instanceof Float32Array && !a.normalized) continue;
    const n = a.count, s = a.itemSize, arr = new Float32Array(n * s);
    const get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) arr[i * s + k] = get[k].call(a, i);
    g.setAttribute(name, new THREE.BufferAttribute(arr, s));
  }
  return g;
}

/** mantém só os triângulos aprovados pelo filtro (centroide em espaço já rotacionado) */
function filterTris(g: THREE.BufferGeometry, keep: (c: THREE.Vector3, minY: number, v: THREE.Vector3[]) => boolean) {
  toIndexed(g);
  const idx = g.index!.array;
  const pos = g.attributes.position;
  const out: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(pos, idx[i]);
    b.fromBufferAttribute(pos, idx[i + 1]);
    c.fromBufferAttribute(pos, idx[i + 2]);
    const minY = Math.min(a.y, b.y, c.y);
    const cen = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
    if (keep(cen, minY, [a, b, c])) out.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(out);
  return g;
}

/** centro de cada triângulo trocado pelo centro da peça solta (ilha) a que ele pertence */
function islandCenters(g: THREE.BufferGeometry) {
  toIndexed(g);
  const pos = g.attributes.position, idx = g.index!.array;
  const box = new THREE.Box3().setFromBufferAttribute(pos as THREE.BufferAttribute);
  const q = box.getSize(new THREE.Vector3()).length() / 4000;
  const key = new Map<string, number>(), weld = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) / q)},${Math.round(pos.getY(i) / q)},${Math.round(pos.getZ(i) / q)}`;
    let w = key.get(k);
    if (w === undefined) key.set(k, (w = key.size));
    weld[i] = w;
  }
  const parent = new Int32Array(key.size).map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let i = 0; i < idx.length; i += 3) {
    const a = find(weld[idx[i]]);
    parent[find(weld[idx[i + 1]])] = a;
    parent[find(weld[idx[i + 2]])] = a;
  }
  const sum = new Map<number, number[]>();
  for (let i = 0; i < idx.length; i++) {
    const r = find(weld[idx[i]]);
    const s = sum.get(r) ?? [0, 0, 0, 0];
    s[0] += pos.getX(idx[i]); s[1] += pos.getY(idx[i]); s[2] += pos.getZ(idx[i]); s[3]++;
    sum.set(r, s);
  }
  return (tri: number) => {
    const s = sum.get(find(weld[idx[tri * 3]]))!;
    return new THREE.Vector3(s[0] / s[3], s[1] / s[3], s[2] / s[3]);
  };
}

/** remove pedaços soltos (sobras de escaneamento): fica com as ilhas maiores que frac × a maior */
function keepIslands(g: THREE.BufferGeometry, frac: number) {
  const pos = g.attributes.position, idx = g.index!.array;
  const box = new THREE.Box3().setFromBufferAttribute(pos as THREE.BufferAttribute);
  const q = box.getSize(new THREE.Vector3()).length() / 4000;
  // solda por posição (as costuras de UV duplicam vértices)
  const key = new Map<string, number>(), weld = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) / q)},${Math.round(pos.getY(i) / q)},${Math.round(pos.getZ(i) / q)}`;
    let w = key.get(k);
    if (w === undefined) key.set(k, (w = key.size));
    weld[i] = w;
  }
  const parent = new Int32Array(key.size).map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let i = 0; i < idx.length; i += 3) {
    const a = find(weld[idx[i]]), b = find(weld[idx[i + 1]]), c = find(weld[idx[i + 2]]);
    parent[b] = a;
    parent[find(c)] = a;
  }
  const count = new Map<number, number>();
  for (let i = 0; i < idx.length; i += 3) {
    const r = find(weld[idx[i]]);
    count.set(r, (count.get(r) ?? 0) + 1);
  }
  const max = Math.max(...count.values());
  const out: number[] = [];
  for (let i = 0; i < idx.length; i += 3) if (count.get(find(weld[idx[i]]))! >= frac * max) out.push(idx[i], idx[i + 1], idx[i + 2]);
  g.setIndex(out);
}

/** altura da sola (fração da altura) em x de -1 (calcanhar) a 1 (biqueira) */
export function soleAt(cfg: ModelCfg, xf: number) {
  const c = cfg.soleCurve;
  if (!c?.length) return cfg.sole ?? 0.22;
  const t = Math.min(1, Math.max(0, (xf + 1) / 2)) * (c.length - 1);
  const i = Math.min(c.length - 2, Math.floor(t));
  return c[i] + (c[i + 1] - c[i]) * (t - i);
}

/** fatias de ângulo da linha da sola (atan2(z, x) de -π a π; biqueira no meio) */
export const SOLE_BINS = 120;
function lineAt(line: Float32Array, x: number, z: number, halfW: number) {
  const f = ((Math.atan2(z / halfW, x / (L / 2)) + Math.PI) / (2 * Math.PI)) * SOLE_BINS - 0.5;
  const i = Math.floor(f), t = f - i, n = SOLE_BINS;
  return line[((i % n) + n) % n] * (1 - t) + line[(((i + 1) % n) + n) % n] * t;
}

function sampler(tex: THREE.Texture | null) {
  const img = tex?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!img || !img.width) return null;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, S, S);
  const data = g.getImageData(0, 0, S, S).data;
  const flipY = tex!.flipY;
  return (u: number, v: number, out: THREE.Color) => {
    u = ((u % 1) + 1) % 1;
    v = ((v % 1) + 1) % 1;
    const x = Math.min(S - 1, Math.floor(u * S));
    const y = Math.min(S - 1, Math.floor((flipY ? 1 - v : v) * S));
    const k = (y * S + x) * 4;
    return out.setRGB(data[k] / 255, data[k + 1] / 255, data[k + 2] / 255, THREE.SRGBColorSpace);
  };
}

function prepare(cfg: ModelCfg): Promise<Prepared> {
  if (cache.has(cfg.id)) return cache.get(cfg.id)!;
  const p = loader.loadAsync(`/models/sketchfab/${cfg.file}`).then(async (gltf) => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const eul = (r?: [number, number, number]) =>
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...((r ?? [0, 0, 0]).map((d) => THREE.MathUtils.degToRad(d)) as [number, number, number]), 'YXZ'));
    const R = eul(cfg.rotPost).multiply(eul(cfg.rot));
    const hidden = (s: string) => (cfg.hide ?? []).some((h) => h !== '#noname' && s.includes(h));
    let parts: Part[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
      if (hidden(m.name) || hidden(mat.name ?? '') || (m.name === '' && cfg.hide?.includes('#noname'))) return;
      let role: Role = 'upper';
      for (const [k, r] of Object.entries(cfg.roles ?? {})) if (m.name.includes(k) || (mat.name ?? '').includes(k)) role = r;
      // instâncias (ilhoses repetidos viram EXT_mesh_gpu_instancing na compressão)
      const inst = m as THREE.InstancedMesh;
      const mats = inst.isInstancedMesh
        ? Array.from({ length: inst.count }, (_, i) => {
            const im = new THREE.Matrix4();
            inst.getMatrixAt(i, im);
            return m.matrixWorld.clone().multiply(im);
          })
        : [m.matrixWorld];
      const geos = mats.map((mw) => toIndexed(toFloat(m.geometry.clone())).applyMatrix4(mw).applyMatrix4(R));
      const g = geos.length > 1 ? mergeGeometries(geos, false)! : geos[0];
      parts.push({ geometry: g, material: mat, role });
    });

    // pares: fica só com um pé
    if (cfg.half || cfg.clipY) {
      const box = new THREE.Box3();
      parts.forEach((pt) => box.union(new THREE.Box3().setFromBufferAttribute(pt.geometry.attributes.position as THREE.BufferAttribute)));
      const mid = box.getCenter(new THREE.Vector3());
      const h = box.max.y - box.min.y;
      parts.forEach((pt) => {
        // o lado de cada triângulo é decidido pelo centro da peça inteira (pares em ângulo não são cortados ao meio)
        const center = cfg.half ? islandCenters(pt.geometry) : null;
        let tri = -1;
        filterTris(pt.geometry, (c, minY) => {
          tri++;
          if (cfg.half) {
            const ax = cfg.half[0] as 'x' | 'z';
            const pos = cfg.half[1] === '+';
            const ic = center!(tri);
            if (pos ? ic[ax] < mid[ax] : ic[ax] > mid[ax]) return false;
          }
          if (cfg.clipY && minY < box.min.y + cfg.clipY * h && c.y < box.min.y + cfg.clipY * h) return false;
          return true;
        });
      });
      parts = parts.filter((pt) => pt.geometry.index!.count > 0);
    }
    if (cfg.islands) parts.forEach((pt) => keepIslands(pt.geometry, cfg.islands!));
    parts = parts.filter((pt) => pt.geometry.index!.count > 0);

    // escala e posição padrão (duas passadas quando há cortes)
    const normalize = () => {
      const box = new THREE.Box3(), v = new THREE.Vector3();
      parts.forEach((pt) => {
        const idx = pt.geometry.index!.array, pos = pt.geometry.attributes.position;
        for (let i = 0; i < idx.length; i++) box.expandByPoint(v.fromBufferAttribute(pos, idx[i]));
      });
      const size = box.getSize(new THREE.Vector3());
      const s = (L * (cfg.scale ?? 1)) / size.x;
      const T = new THREE.Matrix4()
        .makeScale(s, s, s)
        .multiply(new THREE.Matrix4().makeTranslation(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2));
      parts.forEach((pt) => {
        pt.geometry.applyMatrix4(T);
        pt.geometry.computeBoundingBox();
        pt.geometry.computeBoundingSphere();
      });
      return { height: size.y * s, width: size.z * s };
    };
    let { height, width } = normalize();
    if (cfg.cut?.length) {
      const inBox = (c: THREE.Vector3, b: Box) => {
        const f = [c.x / (L / 2), c.y / height, c.z / (width / 2)];
        return f.every((v, k) => v >= b.min[k] && v <= b.max[k]);
      };
      parts.forEach((pt) => {
        const boxes = cfg.cut!.filter((b) => !b.mat || (pt.material.name ?? '').includes(b.mat));
        if (boxes.length) filterTris(pt.geometry, (_c, _y, vs) => !boxes.some((b) => vs.some((v) => inBox(v, b))));
      });
      parts = parts.filter((pt) => pt.geometry.index!.count > 0);
      ({ height, width } = normalize());
    }

    // linha da sola medida em mascaras.html
    const soleLine = cfg.mask
      ? await fetch(`/models/sketchfab/soles/${cfg.id}.json`)
          .then((r) => (r.ok ? r.json() : null))
          .then((a: number[] | null) => (Array.isArray(a) ? Float32Array.from(a) : null))
          .catch(() => null)
      : null;

    // médias de cor por região (amostradas nos vértices)
    const soleY = (x: number, z: number) => (soleLine ? lineAt(soleLine, x, z, width / 2) : soleAt(cfg, x / (L / 2))) * height;
    const sumU = new THREE.Color(0, 0, 0), sumS = new THREE.Color(0, 0, 0), tmp = new THREE.Color();
    let nU = 0, nS = 0;
    for (const pt of parts) {
      if (pt.role === 'keep' || pt.role === 'laces') continue;
      const mat = pt.material as THREE.MeshStandardMaterial;
      const sample = sampler(mat.map);
      const uv = pt.geometry.attributes.uv, pos = pt.geometry.attributes.position;
      const step = Math.max(1, Math.floor(pos.count / 6000));
      for (let i = 0; i < pos.count; i += step) {
        if (sample && uv) sample(uv.getX(i), uv.getY(i), tmp).multiply(mat.color);
        else tmp.copy(mat.color);
        const isSole = pos.getY(i) < soleY(pos.getX(i), pos.getZ(i));
        if (pt.role === 'sole' || isSole) (sumS.add(tmp), nS++);
        else (sumU.add(tmp), nU++);
      }
    }
    const avgUpper = nU ? sumU.multiplyScalar(1 / nU) : new THREE.Color(0.5, 0.5, 0.5);
    const avgSole = nS ? sumS.multiplyScalar(1 / nS) : avgUpper.clone();

    // cor de preenchimento de cada caixa: média de uma moldura logo em volta dela
    const frac = (v: THREE.Vector3) => [v.x / (L / 2), v.y / height, v.z / (width / 2)];
    const inside = (f: number[], b: Box, pad: number) => f.every((x, k) => x >= b.min[k] - pad && x <= b.max[k] + pad);
    const eraseColors = (cfg.erase ?? []).map((b) => {
      const sum = new THREE.Color(0, 0, 0), v = new THREE.Vector3();
      let n = 0;
      for (const pt of parts) {
        if (pt.role !== 'upper') continue;
        const mat = pt.material as THREE.MeshStandardMaterial;
        const sample = sampler(mat.map);
        const uv = pt.geometry.attributes.uv, pos = pt.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 2) {
          const f = frac(v.fromBufferAttribute(pos, i));
          if (!inside(f, b, 0.12) || inside(f, b, 0.01)) continue;
          if (sample && uv) sample(uv.getX(i), uv.getY(i), tmp).multiply(mat.color);
          else tmp.copy(mat.color);
          sum.add(tmp);
          n++;
        }
      }
      return n > 20 ? sum.multiplyScalar(1 / n) : avgUpper.clone();
    });

    // decalques da logo nas duas laterais
    const decals: Prepared['decals'] = [];
    const targets = parts.filter((p) => p.role === 'upper').map((p) => new THREE.Mesh(p.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    const lg = cfg.logo ?? { x: -0.45, y: 0.5, size: 0.2 };
    const ray = new THREE.Raycaster();
    for (const side of [1, -1]) {
      const origin = new THREE.Vector3((lg.x * L) / 2, lg.y * height, side * 10);
      ray.set(origin, new THREE.Vector3(0, 0, -side));
      const hit = ray.intersectObjects(targets, false)[0];
      if (!hit) continue;
      const rot = THREE.MathUtils.degToRad(lg.rot ?? 0);
      const orient = new THREE.Euler(0, side > 0 ? 0 : Math.PI, side > 0 ? rot : -rot);
      const sz = lg.size * L;
      const geometry = new DecalGeometry(hit.object as THREE.Mesh, hit.point, orient, new THREE.Vector3(sz, sz, sz * 0.7));
      // afasta o adesivo da superfície para não brigar com ela na profundidade
      if (!geometry.attributes.position?.count) continue;
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      const dp = geometry.attributes.position, dn = geometry.attributes.normal;
      for (let i = 0; i < dp.count; i++) dp.setXYZ(i, dp.getX(i) + dn.getX(i) * 0.006, dp.getY(i) + dn.getY(i) * 0.006, dp.getZ(i) + dn.getZ(i) * 0.006);
      decals.push({ geometry, mirrored: side < 0 });
    }
    targets.forEach((t) => (t.material as THREE.Material).dispose());

    return { cfg, parts, height, width, avgUpper, avgSole, eraseColors, decals, soleLine };
  });
  cache.set(cfg.id, p);
  return p;
}
/** para as bancadas de desenvolvimento */
export const prepareModel = (id: string) => prepare(MODELS[id]);

/* --------------------------------------------------------- shader */
/** linha da sola pela curva padrão (vértice e fragmento) */
const SOLE_CURVE = `
float vtSoleYv(float x){
  float t = clamp((x / uHalfL + 1.0) * 0.5, 0.0, 1.0) * max(uSoleCurveN - 1.0, 0.0);
  float a = uSoleCurve.x, b = uSoleCurve.y;
  if (t >= 1.0) { a = uSoleCurve.y; b = uSoleCurve.z; t -= 1.0; }
  if (t >= 1.0) { a = uSoleCurve.z; b = uSoleCurve.w; t -= 1.0; }
  return uSoleCurveN < 2.0 ? uSoleY : mix(a, b, clamp(t, 0.0, 1.0));
}
`;
const VERT_HEAD = `
varying vec3 vObj;
uniform vec4 uSoleCurve; uniform float uSoleCurveN; uniform float uHalfL; uniform float uSoleY;
uniform float uSquash; uniform float uStrike;
${SOLE_CURVE}
`;
/** pisada: a entressola afunda onde o pé apoia (uStrike de -1 calcanhar a 1 biqueira) e o resto desce junto */
const VERT_SQUASH = `
if (uSquash > 0.0) {
  float sy = vtSoleYv(position.x);
  float lo = sy * 0.45;
  float bump = exp(-pow((position.x / uHalfL - uStrike) / 0.38, 2.0));
  float c = uSquash * bump * (sy - lo) * 0.42;
  float k = clamp((position.y - lo) / max(sy - lo, 0.001), 0.0, 1.0);
  transformed.y -= c * k;
  transformed.z *= 1.0 + uSquash * bump * 0.07 * k * (1.0 - k) * 4.0;
}
`;
const FRAG_HEAD = `
varying vec3 vObj;
uniform vec3 uUpper; uniform vec3 uSole; uniform vec3 uLaces;
uniform vec3 uAvgUpper; uniform vec3 uAvgSole;
uniform float uMix; uniform float uSoleY; uniform float uDetail; uniform float uSoleDetail; uniform float uGlow;
uniform vec4 uSoleCurve; uniform float uSoleCurveN; uniform float uHalfL;
uniform vec2 uBand; uniform float uXray; uniform vec3 uXrayColor;
uniform sampler2D uLine; uniform float uHasLine; uniform float uHalfW; uniform float uHeight;
uniform vec3 uRole; // x laces, y sola, z manter original
uniform vec3 uEraseMin[4]; uniform vec3 uEraseMax[4]; uniform vec3 uEraseCol[4]; uniform float uEraseN;
float vtLum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
${SOLE_CURVE}
float vtSoleY(float x){
  // um único return: o compilador do ANGLE (D3D) acusa variável "não inicializada" com retornos antecipados
  float r = vtSoleYv(x);
  if (uHasLine > 0.5) {
    float ang = atan(vObj.z / uHalfW, x / uHalfL);
    r = texture2D(uLine, vec2((ang + 3.14159265) / 6.2831853, 0.5)).r * uHeight;
  }
  return r;
}
float vtSole = 0.0;
`;
/** raio-X: vira um vidro com borda acesa (fresnel) */
const FRAG_XRAY = `
// o material original do modelo 1 vem como BLEND, com partes do cabedal semitransparentes na textura:
// o tênis é sempre sólido; só o raio-X deixa ver através
diffuseColor.a = 1.0;
// materiais sem luz (MeshBasic, ex.: peças do Poça Kids) não têm vViewPosition/normal: sem raio-X neles
#ifdef STANDARD
if (uXray > 0.001) {
  float vtF = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.0);
  outgoingLight = mix(outgoingLight, uXrayColor * (0.18 + vtF * 1.7), uXray);
  diffuseColor.a = mix(diffuseColor.a, 0.03 + vtF * 0.8, uXray);
}
#endif
#include <opaque_fragment>
`;
const FRAG_BODY = `
{
  vec3 orig = diffuseColor.rgb;
  float sy = vtSoleY(vObj.x);
  // camadas da vista explodida: cada cópia do tênis só desenha a sua faixa de altura
  if (vObj.y < sy * uBand.x || vObj.y > sy * uBand.y) discard;
  float sole = 1.0 - smoothstep(sy - 0.02, sy + 0.02, vObj.y);
  sole = max(sole, uRole.y);
  vtSole = sole;
  vec3 avgC = mix(uAvgUpper, uAvgSole, sole);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uEraseN) break;
    vec3 lo = uEraseMin[i], hi = uEraseMax[i];
    vec3 a = smoothstep(lo, lo + 0.04, vObj) * (1.0 - smoothstep(hi - 0.04, hi, vObj));
    float er = a.x * a.y * a.z * (1.0 - uRole.z);
    // preenche com a cor do entorno, guardando só um pouco do relevo
    float fl = vtLum(orig) / max(vtLum(uEraseCol[i]), 0.02);
    orig = mix(orig, uEraseCol[i] * mix(1.0, clamp(fl, 0.7, 1.3), 0.25), er);
  }
  float l = vtLum(orig);
  float d = pow(clamp(l / max(vtLum(avgC), 0.02), 0.0, 3.0), mix(uDetail, uSoleDetail, sole));
  vec3 tgt = mix(mix(uUpper, uSole, sole), uLaces, uRole.x) * d;
  // cor base nunca passa de 1: em tons claros (giz) o excesso virava pontos coloridos
  diffuseColor.rgb = clamp(mix(orig, tgt, uMix * (1.0 - uRole.z)), 0.0, 1.0);
}
`;

function patch(mat: THREE.Material, u: Record<string, THREE.IUniform>, role: Role) {
  const m = mat.clone() as THREE.MeshStandardMaterial;
  // sólido por padrão (o raio-X liga o transparent depois, quando pedido)
  m.transparent = false;
  m.opacity = 1;
  m.depthWrite = true;
  const roleVec = new THREE.Vector3(role === 'laces' ? 1 : 0, role === 'sole' ? 1 : 0, role === 'keep' ? 1 : 0);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uRole: { value: roleVec } });
    sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;\n' + VERT_SQUASH);
    sh.fragmentShader = (FRAG_HEAD + sh.fragmentShader)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + FRAG_BODY)
      .replace('#include <opaque_fragment>', FRAG_XRAY)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uSole * uGlow * 0.55 * vtSole;');
  };
  m.customProgramCacheKey = () => 'vt-glbshoe-' + m.type;
  return m;
}

/* ------------------------------------------------------------ API */
export class GlbShoe {
  group = new THREE.Group();
  ready: Promise<void>;
  cfg: ModelCfg;
  height = 1;
  private logoMats: THREE.MeshStandardMaterial[] = [];
  private mats: THREE.MeshStandardMaterial[] = [];
  private opts: ShoeOptions;
  uniforms: Record<string, THREE.IUniform> = {
    uUpper: { value: new THREE.Color() },
    uSole: { value: new THREE.Color() },
    uLaces: { value: new THREE.Color() },
    uAvgUpper: { value: new THREE.Color() },
    uAvgSole: { value: new THREE.Color() },
    uMix: { value: 0 },
    uSoleY: { value: 0.2 },
    uDetail: { value: 0.8 },
    uSoleDetail: { value: 0.8 },
    uSoleCurve: { value: new THREE.Vector4() },
    uSoleCurveN: { value: 0 },
    uHalfL: { value: L / 2 },
    uLine: { value: null as THREE.Texture | null },
    uHasLine: { value: 0 },
    uHalfW: { value: 0.5 },
    uHeight: { value: 1 },
    uGlow: { value: 0 },
    uEraseMin: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uEraseMax: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uEraseCol: { value: [0, 1, 2, 3].map(() => new THREE.Color()) },
    uEraseN: { value: 0 },
    uBand: { value: new THREE.Vector2(-1e3, 1e3) },
    uXray: { value: 0 },
    uXrayColor: { value: new THREE.Color('#FF4A1C') },
    uSquash: { value: 0 },
    uStrike: { value: 0 },
  };

  constructor(modelId: string, colorway?: Colorway, opts: ShoeOptions = {}) {
    this.opts = opts;
    if (opts.band) this.uniforms.uBand.value.set(...opts.band);
    const cfg = MODELS[modelId];
    if (!cfg) throw new Error(`modelo desconhecido: ${modelId}`);
    this.cfg = cfg;
    this.group.position.y = -0.55;
    this.ready = prepare(cfg).then((p) => this.build(p, colorway));
  }

  private build(p: Prepared, colorway?: Colorway) {
    const u = this.uniforms;
    this.height = p.height;
    u.uAvgUpper.value.copy(p.avgUpper);
    u.uAvgSole.value.copy(p.avgSole);
    u.uSoleY.value = (p.cfg.sole ?? 0.22) * p.height;
    u.uDetail.value = p.cfg.detail ?? 0.8;
    u.uSoleDetail.value = p.cfg.soleDetail ?? u.uDetail.value;
    const sc = (p.cfg.soleCurve ?? []).slice(0, 4).map((f) => f * p.height);
    u.uSoleCurve.value.set(sc[0] ?? 0, sc[1] ?? 0, sc[2] ?? 0, sc[3] ?? 0);
    u.uSoleCurveN.value = sc.length;
    u.uHalfW.value = p.width / 2;
    u.uHeight.value = p.height;
    if (p.soleLine) {
      const data = new Uint16Array(p.soleLine.length);
      p.soleLine.forEach((v, i) => (data[i] = THREE.DataUtils.toHalfFloat(v)));
      const t = new THREE.DataTexture(data, p.soleLine.length, 1, THREE.RedFormat, THREE.HalfFloatType);
      t.wrapS = THREE.RepeatWrapping;
      t.magFilter = t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      u.uLine.value = t;
      u.uHasLine.value = 1;
    }
    const er = p.cfg.erase ?? [];
    er.slice(0, 4).forEach((b, i) => {
      // caixas em frações: x de -1 (calcanhar) a 1 (biqueira), y de 0 a 1 da altura, z de -1 a 1 da largura
      u.uEraseMin.value[i].set((b.min[0] * L) / 2, b.min[1] * p.height, (b.min[2] * p.width) / 2);
      u.uEraseMax.value[i].set((b.max[0] * L) / 2, b.max[1] * p.height, (b.max[2] * p.width) / 2);
      u.uEraseCol.value[i].copy(p.eraseColors[i]);
    });
    u.uEraseN.value = Math.min(er.length, 4);
    for (const pt of p.parts) {
      const mat = patch(pt.material, u, pt.role);
      if (this.opts.xray) mat.transparent = true;
      this.mats.push(mat);
      const mesh = new THREE.Mesh(pt.geometry, mat);
      mesh.castShadow = false;
      this.group.add(mesh);
    }
    const [tex, texM] = logoTextures();
    for (const d of this.opts.decals === false ? [] : p.decals) {
      const mat = new THREE.MeshStandardMaterial({
        map: d.mirrored ? texM : tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        roughness: 0.45,
        metalness: 0.1,
      });
      this.logoMats.push(mat);
      const decal = new THREE.Mesh(d.geometry, mat);
      // o tênis também é transparente e o three ordena os transparentes pelo centro de cada malha:
      // de 3/4 o centro do tênis fica mais perto da câmera que o adesivo e o cobria. Adesivo sempre depois.
      decal.renderOrder = 2;
      this.group.add(decal);
    }
    this.setColorway(colorway ?? { id: 'x', name: '', upper: '#fff', midsole: '#fff', accent: '#FF4A1C', original: true }, 0);
  }

  setColorway(cw: Colorway, duration = 0.8, tween?: (target: object, vars: Record<string, unknown>) => void) {
    const u = this.uniforms;
    const pairs: [THREE.Color, string][] = [
      [u.uUpper.value, cw.upper],
      [u.uSole.value, cw.midsole],
      [u.uLaces.value, cw.laces ?? cw.upper],
      ...this.logoMats.map((m) => [m.color, cw.accent] as [THREE.Color, string]),
    ];
    for (const [c, hex] of pairs) {
      const to = new THREE.Color(hex);
      if (tween && duration > 0) tween(c, { r: to.r, g: to.g, b: to.b, duration, ease: 'power2.inOut' });
      else c.copy(to);
    }
    const mix = cw.original ? 0 : 1;
    if (tween && duration > 0) tween(u.uMix, { value: mix, duration, ease: 'power2.inOut' });
    else u.uMix.value = mix;
  }

  /** 0 = normal, 1 = vidro (precisa de opts.xray) */
  set xray(t: number) {
    this.uniforms.uXray.value = t;
    const glass = t > 0.35;
    for (const m of this.mats) m.depthWrite = !glass;
    for (const m of this.logoMats) m.opacity = 1 - Math.min(1, t * 1.6);
  }
  get xray() {
    return this.uniforms.uXray.value;
  }

  set glow(t: number) {
    this.uniforms.uGlow.value = t;
  }
  get glow() {
    return this.uniforms.uGlow.value;
  }
}
