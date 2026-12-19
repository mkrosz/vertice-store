/**
 * Vértice Ápice 01 — tênis procedural.
 *
 * Eixos: X = comprimento (calcanhar -L/2 → biqueira +L/2), Y = altura, Z = largura (+Z = lado externo).
 * Camadas separadas para a vista explodida: outsole, midsole, plate, insole, upper.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const L = 2.8;
const TAN15 = Math.tan(THREE.MathUtils.degToRad(15));

export type Colorway = {
  id: string;
  name: string;
  upper: string;
  midsole: string;
  accent: string;
  outsole: string;
  laces: string;
};

export const COLORWAYS: Colorway[] = [
  { id: 'brasa', name: 'Asfalto / Brasa', upper: '#1c1c1f', midsole: '#FF4A1C', accent: '#D7FF3A', outsole: '#0E0E0F', laces: '#0E0E0F' },
  { id: 'giz', name: 'Giz / Lima', upper: '#E9E6DF', midsole: '#D7FF3A', accent: '#FF4A1C', outsole: '#2A2A2C', laces: '#F2F0EB' },
  { id: 'noite', name: 'Noite total', upper: '#0E0E0F', midsole: '#1C1C1F', accent: '#FF4A1C', outsole: '#0A0A0B', laces: '#0E0E0F' },
  { id: 'pista', name: 'Edição Pista', upper: '#FF4A1C', midsole: '#F2F0EB', accent: '#0E0E0F', outsole: '#FF4A1C', laces: '#F2F0EB' },
];

/* ---------------------------------------------------------------- perfis */

const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function catmull(points: [number, number][], s: number) {
  // interpolação Catmull-Rom 1D em pontos (s, valor) ordenados
  const n = points.length;
  let i = 0;
  while (i < n - 2 && s > points[i + 1][0]) i++;
  const p0 = points[Math.max(i - 1, 0)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(i + 2, n - 1)];
  const t = THREE.MathUtils.clamp((s - p1[0]) / (p2[0] - p1[0]), 0, 1);
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
}

/** meia-largura da planta do pé (s: 0 calcanhar → 1 biqueira) */
export function halfWidth(s: number) {
  const base = catmull([[0, 0.152], [0.12, 0.162], [0.3, 0.15], [0.45, 0.14], [0.62, 0.172], [0.76, 0.178], [0.88, 0.158], [1, 0.12]], s) * L;
  const heelCap = s < 0.07 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - s / 0.07, 2))) : 1;
  const toeCap = s > 0.86 ? Math.sqrt(Math.max(0, 1 - Math.pow((s - 0.86) / 0.14, 2))) : 1;
  return base * heelCap * toeCap;
}
/** desvio medial do eixo do pé (curvatura leve) */
const centerZ = (s: number) => -0.035 * L * Math.sin(Math.PI * s) * smooth(0.2, 0.8, s);
/** curva da sola por baixo (rocker): sobe no calcanhar e na biqueira */
export const rocker = (s: number) => 0.13 * Math.pow(1 - smooth(0, 0.22, s), 2) + 0.42 * Math.pow(smooth(0.55, 1, s), 1.8);
/** altura da entressola (stack): mais alta no calcanhar */
export const stack = (s: number) => THREE.MathUtils.lerp(0.4, 0.21, smooth(0.12, 0.8, s)) * (1 - 0.45 * smooth(0.8, 1, s));
export const midTop = (s: number) => rocker(s) + stack(s);
/** altura do cabedal acima da entressola */
const upperH = (s: number) => catmull([[0, 0.5], [0.06, 0.68], [0.16, 0.66], [0.3, 0.57], [0.42, 0.6], [0.55, 0.5], [0.7, 0.38], [0.82, 0.31], [0.92, 0.23], [0.98, 0.12], [1, 0.04]], s);

const xOf = (s: number) => -L / 2 + s * L;
const sOf = (x: number) => (x + L / 2) / L;

/* ------------------------------------------------------------ geometrias */

function outlineShape(scale = 1, samples = 160) {
  const shape = new THREE.Shape();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= samples; i++) {
    const s = i / samples;
    pts.push(new THREE.Vector2(xOf(s), -(centerZ(s) + halfWidth(s) * scale)));
  }
  for (let i = samples; i >= 0; i--) {
    const s = i / samples;
    pts.push(new THREE.Vector2(xOf(s), -(centerZ(s) - halfWidth(s) * scale)));
  }
  shape.setFromPoints(pts);
  return shape;
}

/**
 * Extruda a planta do pé e remapeia: z da extrusão vira altura.
 * bottom(s) e height(s) definem a forma; flare(t) alarga a base.
 */
function slab(opts: {
  scale?: number;
  bottom: (s: number) => number;
  height: (s: number) => number;
  steps?: number;
  bevel?: number;
  flare?: (t: number) => number;
  groove?: boolean;
}) {
  const depth = 1;
  const geo = new THREE.ExtrudeGeometry(outlineShape(opts.scale ?? 1), {
    depth,
    steps: opts.steps ?? 8,
    bevelEnabled: (opts.bevel ?? 0) > 0,
    bevelThickness: opts.bevel ?? 0,
    bevelSize: (opts.bevel ?? 0) * 0.6,
    bevelSegments: 4,
    curveSegments: 1,
  });
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const s = THREE.MathUtils.clamp(sOf(v.x), 0, 1);
    const t = v.z / depth; // 0 base, 1 topo (o bisel passa um pouco)
    const h = opts.height(s);
    const y = opts.bottom(s) + t * h;
    // (x, y, z) -> (x, z, -y) é uma rotação: mantém o sentido das faces
    let zOff = -v.y - centerZ(s);
    const fl = opts.flare ? opts.flare(THREE.MathUtils.clamp(t, 0, 1)) : 1;
    zOff *= fl;
    if (opts.groove) {
      // corte diagonal de 15° na lateral da entressola: o vinco "puxa" a parede para dentro
      const xg = -0.12 + (t - 0.5) * h * TAN15 * 2.2;
      const d = Math.abs(v.x - xg);
      const k = 1 - smooth(0.0, 0.07, d);
      zOff *= 1 - 0.09 * k * smooth(0.05, 0.25, t) * (1 - smooth(0.85, 1.05, t));
    }
    pos.setXYZ(i, v.x, y, centerZ(s) + zOff);
  }
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  const merged = mergeVertices(geo, 1e-4);
  merged.computeVertexNormals();
  return merged;
}

/** superfície do cabedal: anel em U ao longo do comprimento */
function upperSurface(us = 140, vs = 64) {
  const n = 2.1; // superelipse: quase elipse
  const point = (s: number, v: number, target: THREE.Vector3) => {
    const th = Math.PI * v; // 0 = lado medial embaixo, π = lado externo embaixo
    const c = Math.cos(th), sn = Math.sin(th);
    const hw = halfWidth(s) * 0.985;
    const bulge = 1 + 0.07 * Math.pow(sn, 1.5) * smooth(0.1, 0.4, s);
    const z = -Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * hw * bulge;
    const y = midTop(s) - 0.025 + Math.pow(sn, 2 / n) * upperH(s);
    return target.set(xOf(s), y, centerZ(s) + z);
  };
  const geo = new THREE.BufferGeometry();
  const P: number[] = [], UV: number[] = [], I: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= us; i++) {
    // concentra amostras nas pontas (que são arredondadas)
    const a = i / us;
    const s = 0.5 - 0.5 * Math.cos(Math.PI * a);
    for (let j = 0; j <= vs; j++) {
      const v = j / vs;
      point(s, v, p);
      P.push(p.x, p.y, p.z);
      UV.push(s, v);
    }
  }
  for (let i = 0; i < us; i++)
    for (let j = 0; j < vs; j++) {
      const a = i * (vs + 1) + j, b = a + vs + 1;
      I.push(a, b, a + 1, b, b + 1, a + 1);
    }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  geo.setIndex(I);
  geo.computeVertexNormals();
  return { geo, point };
}

/** abertura do colarinho (elipse no espaço s,v) */
const COLLAR = { s: 0.205, v: 0.5, rs: 0.17, rv: 0.27 };

/* ------------------------------------------------------------- materiais */

const loader = new THREE.TextureLoader();
function tex(url: string, repeat: [number, number], color = false) {
  const t = loader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}


/** malha técnica (engineered mesh) gerada por código: mapa de normal + mapa de cor */
function engineeredMesh(size = 512) {
  const H = new Float32Array(size * size);
  const cells = 16; // furos por tile
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x / size) * cells, v = (y / size) * cells * 1.6;
      const row = Math.floor(v);
      const ox = row % 2 ? 0.5 : 0;
      const fx = ((u + ox) % 1) - 0.5, fy = (v % 1) - 0.5;
      const d = Math.sqrt((fx * fx) / 0.16 + (fy * fy) / 0.09); // furo elíptico
      let h = THREE.MathUtils.smoothstep(d, 0.55, 0.95); // 0 no furo, 1 na trama
      h += 0.08 * Math.sin(v * Math.PI * 2 * 3); // nervuras finas
      H[y * size + x] = h;
    }
  const nc = document.createElement('canvas'), cc = document.createElement('canvas');
  nc.width = nc.height = cc.width = cc.height = size;
  const nctx = nc.getContext('2d')!, cctx = cc.getContext('2d')!;
  const nImg = nctx.createImageData(size, size), cImg = cctx.createImageData(size, size);
  const at = (x: number, y: number) => H[((y + size) % size) * size + ((x + size) % size)];
  const strength = 2.2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const n = new THREE.Vector3(-dx, dy, 1).normalize();
      const i = (y * size + x) * 4;
      nImg.data[i] = (n.x * 0.5 + 0.5) * 255;
      nImg.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      nImg.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      nImg.data[i + 3] = 255;
      const c = 90 + 165 * THREE.MathUtils.clamp(at(x, y), 0, 1);
      cImg.data[i] = cImg.data[i + 1] = cImg.data[i + 2] = c;
      cImg.data[i + 3] = 255;
    }
  nctx.putImageData(nImg, 0, 0);
  cctx.putImageData(cImg, 0, 0);
  const mk = (c: HTMLCanvasElement, color: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(7, 2.2);
    t.anisotropy = 8;
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { normal: mk(nc, false), color: mk(cc, true) };
}

function carbonTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#111';
  g.fillRect(0, 0, 256, 256);
  const cell = 16;
  for (let y = 0; y < 256; y += cell)
    for (let x = 0; x < 256; x += cell) {
      const even = ((x + y) / cell) % 2 === 0;
      const grd = even ? g.createLinearGradient(x, y, x + cell, y) : g.createLinearGradient(x, y, x, y + cell);
      grd.addColorStop(0, '#1b1b1d');
      grd.addColorStop(0.5, '#3a3a3e');
      grd.addColorStop(1, '#1b1b1d');
      g.fillStyle = grd;
      g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ----------------------------------------------------------------- modelo */

export class Shoe {
  group = new THREE.Group();
  layers: Record<'outsole' | 'midsole' | 'plate' | 'insole' | 'upper', THREE.Group> = {
    outsole: new THREE.Group(),
    midsole: new THREE.Group(),
    plate: new THREE.Group(),
    insole: new THREE.Group(),
    upper: new THREE.Group(),
  };
  mats: {
    upper: THREE.MeshPhysicalMaterial;
    collar: THREE.MeshPhysicalMaterial;
    midsole: THREE.MeshPhysicalMaterial;
    outsole: THREE.MeshStandardMaterial;
    plate: THREE.MeshPhysicalMaterial;
    insole: THREE.MeshStandardMaterial;
    laces: THREE.MeshStandardMaterial;
    accent: THREE.MeshStandardMaterial;
    logo: THREE.MeshStandardMaterial;
  };
  /** uniforms compartilhados com os shaders customizados */
  uniforms = {
    uGlow: { value: 0 },
    uXray: { value: 0 },
    uGrooveColor: { value: new THREE.Color('#7a1d06') },
  };
  /** separação das camadas (0 = montado, 1 = explodido) */
  private explodeT = 0;

  constructor(base = '/') {
    const T = (f: string) => `${base}textures/${f}`;
    const knitN = tex(T('knitted_fleece_nor.jpg'), [22, 7]);
    const knitR = tex(T('knitted_fleece_rough.jpg'), [22, 7]);
    const rubN = tex(T('rubberized_track_nor.jpg'), [6, 2]);
    const mesh = engineeredMesh();

    this.mats = {
      upper: new THREE.MeshPhysicalMaterial({
        color: '#1c1c1f', map: mesh.color, roughness: 0.92, normalMap: mesh.normal, normalScale: new THREE.Vector2(1.1, 1.1),
        sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color('#5a5a60'), side: THREE.DoubleSide, transparent: true,
      }),
      collar: new THREE.MeshPhysicalMaterial({
        color: '#1c1c1f', roughness: 1, roughnessMap: knitR, normalMap: knitN, normalScale: new THREE.Vector2(2, 2), sheen: 1, sheenRoughness: 0.5,
      }),
      midsole: new THREE.MeshPhysicalMaterial({ color: '#FF4A1C', roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.6, transparent: true }),
      outsole: new THREE.MeshStandardMaterial({ color: '#0E0E0F', roughness: 0.92, normalMap: rubN, normalScale: new THREE.Vector2(1.4, 1.4) }),
      plate: new THREE.MeshPhysicalMaterial({ map: carbonTexture(), metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }),
      insole: new THREE.MeshStandardMaterial({ color: '#2A2A2C', roughness: 0.95 }),
      laces: new THREE.MeshStandardMaterial({ color: '#0E0E0F', roughness: 0.75 }),
      accent: new THREE.MeshStandardMaterial({ color: '#D7FF3A', roughness: 0.55 }),
      logo: new THREE.MeshStandardMaterial({ color: '#4a4a4e', roughness: 0.25, metalness: 0.8 }),
    };
    this.patchUpper();
    this.patchMidsole();
    this.build();
    this.group.add(...Object.values(this.layers));
    // centraliza a altura do conjunto
    this.group.position.y = -0.55;
  }

  /* -------- shaders customizados */

  private patchUpper() {
    const u = this.uniforms;
    this.mats.upper.onBeforeCompile = (sh) => {
      sh.uniforms.uXray = u.uXray;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSV;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvSV = uv;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec2 vSV;
uniform float uXray;`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float e = pow((vSV.x - ${COLLAR.s.toFixed(3)}) / ${COLLAR.rs.toFixed(3)}, 2.0) + pow((vSV.y - ${COLLAR.v.toFixed(3)}) / ${COLLAR.rv.toFixed(3)}, 2.0);
if (e < 1.0) discard;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
// faixa dos ilhoses: tecido mais fechado e escuro
float lace = step(0.40, vSV.x) * step(vSV.x, 0.70) * smoothstep(0.08, 0.1, abs(vSV.y - 0.5)) * (1.0 - smoothstep(0.155, 0.175, abs(vSV.y - 0.5)));
diffuseColor.rgb *= 1.0 - 0.35 * lace;
// forro interno
if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.05);`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
gl_FragColor.a *= 1.0 - 0.86 * uXray;
gl_FragColor.rgb += vec3(1.0, 0.29, 0.11) * uXray * 0.25 * pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 2.0);`);
    };
  }

  private patchMidsole() {
    const u = this.uniforms;
    this.mats.midsole.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = u.uGlow;
      sh.uniforms.uGrooveColor = u.uGrooveColor;
      sh.uniforms.uXray = u.uXray;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vObj;
uniform float uGlow;
uniform float uXray;
uniform vec3 uGrooveColor;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
// sombra do vinco diagonal de 15°
float yb = vObj.y;
float xg = -0.12 + (yb - 0.19) * ${(TAN15 * 2.2).toFixed(4)};
float g = 1.0 - smoothstep(0.0, 0.045, abs(vObj.x - xg));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uGrooveColor * 1.6, g * 0.75);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * uGlow * 0.55;`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
gl_FragColor.a *= 1.0 - 0.55 * uXray;`);
    };
  }

  /* -------- geometria */

  private build() {
    const { layers, mats } = this;

    // solado de borracha
    const outsole = new THREE.Mesh(
      slab({ bottom: (s) => rocker(s) - 0.045, height: () => 0.05, steps: 1, bevel: 0.012, scale: 0.995, flare: () => 1.03 }),
      mats.outsole,
    );
    outsole.castShadow = true;
    layers.outsole.add(outsole);

    // entressola com o vinco de 15°
    const midsole = new THREE.Mesh(
      slab({
        bottom: rocker,
        height: stack,
        steps: 16,
        bevel: 0.035,
        flare: (t) => 1.04 - 0.06 * t + 0.03 * Math.sin(Math.PI * t),
        groove: true,
      }),
      mats.midsole,
    );
    midsole.castShadow = true;
    layers.midsole.add(midsole);

    // placa de carbono (fica dentro da entressola)
    const plate = new THREE.Mesh(
      slab({ bottom: (s) => rocker(s) + stack(s) * 0.48, height: () => 0.018, steps: 1, scale: 0.86 }),
      mats.plate,
    );
    layers.plate.add(plate);

    // palmilha
    const insole = new THREE.Mesh(
      slab({ bottom: (s) => midTop(s) - 0.005, height: () => 0.035, steps: 1, bevel: 0.01, scale: 0.9 }),
      mats.insole,
    );
    layers.insole.add(insole);

    // cabedal
    const { geo, point } = upperSurface();
    const upper = new THREE.Mesh(geo, mats.upper);
    upper.castShadow = true;
    upper.renderOrder = 2;
    layers.upper.add(upper);

    // acolchoado do colarinho: tubo ao longo da borda da abertura
    const rim: THREE.Vector3[] = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const s = COLLAR.s + Math.cos(a) * COLLAR.rs * 1.01;
      const v = COLLAR.v + Math.sin(a) * COLLAR.rv * 1.01;
      rim.push(point(s, v, new THREE.Vector3()));
    }
    const collar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 160, 0.034, 12, true), mats.collar);
    layers.upper.add(collar);

    // lingueta: sobe da frente do colarinho
    {
      const segA = 20, segB = 12;
      const P: number[] = [], I: number[] = [];
      const tmp = new THREE.Vector3();
      for (let i = 0; i <= segA; i++) {
        const a = i / segA; // 0 = base (no peito do pé), 1 = ponta
        const s = THREE.MathUtils.lerp(0.47, 0.355, a);
        for (let j = 0; j <= segB; j++) {
          const v = THREE.MathUtils.lerp(0.4, 0.6, j / segB);
          point(s, v, tmp);
          tmp.y += 0.02 + 0.09 * Math.pow(a, 1.8);
          tmp.x -= 0.03 * a;
          P.push(tmp.x, tmp.y, tmp.z);
        }
      }
      for (let i = 0; i < segA; i++)
        for (let j = 0; j < segB; j++) {
          const q = i * (segB + 1) + j, r = q + segB + 1;
          I.push(q, r, q + 1, r, r + 1, q + 1);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      const tongue = new THREE.Mesh(g, this.mats.collar);
      layers.upper.add(tongue);
    }

    // normal aproximada da superfície em (s, v)
    const normalAt = (s: number, v: number) => {
      const e = 0.002;
      const p0 = point(s, v, new THREE.Vector3());
      const ps = point(s + e, v, new THREE.Vector3()).sub(p0);
      const pv = point(s, v + e, new THREE.Vector3()).sub(p0);
      return new THREE.Vector3().crossVectors(pv, ps).normalize();
    };

    // cadarços: 6 passadas cruzando o peito do pé
    const laceRows = 6;
    for (let k = 0; k < laceRows; k++) {
      const s = 0.43 + k * 0.048;
      const pts: THREE.Vector3[] = [];
      for (let j = 0; j <= 10; j++) {
        const v = 0.37 + (j / 10) * 0.26;
        const p = point(s + (j / 10 - 0.5) * 0.012, v, new THREE.Vector3());
        p.addScaledVector(normalAt(s, v), 0.022);
        pts.push(p);
      }
      const lace = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.016, 8), mats.laces);
      layers.upper.add(lace);
      // ilhoses
      for (const v of [0.365, 0.635]) {
        const eye = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 16), mats.logo);
        eye.position.copy(point(s, v, new THREE.Vector3())).addScaledVector(normalAt(s, v), 0.006);
        eye.lookAt(eye.position.clone().add(normalAt(s, v)));
        layers.upper.add(eye);
      }
    }

    // alça do calcanhar (Lima)
    const top = point(0.015, 0.5, new THREE.Vector3());
    const tab = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 10, 24, Math.PI), mats.accent);
    tab.position.set(top.x - 0.02, top.y - 0.02, top.z);
    tab.rotation.set(0, Math.PI / 2, 0);
    layers.upper.add(tab);

    // símbolo discreto no calcanhar, nos dois lados
    const sym = new THREE.Shape();
    const symShape = (pts: [number, number][]) => {
      const sh = new THREE.Shape();
      pts.forEach(([x, y], i) => (i ? sh.lineTo(x / 100 - 0.5, 0.5 - y / 100) : sh.moveTo(x / 100 - 0.5, 0.5 - y / 100)));
      return sh;
    };
    void sym;
    const symGeo = new THREE.ShapeGeometry([
      symShape([[52, 4], [70, 4], [96, 96], [76, 96]]),
      symShape([[4, 74], [46, 46], [50, 62], [30, 74]]),
    ]);
    for (const v of [0.1, 0.9]) {
      const s = 0.1;
      const logo = new THREE.Mesh(symGeo, mats.logo);
      const n = normalAt(s, v);
      logo.position.copy(point(s, v, new THREE.Vector3())).addScaledVector(n, 0.004);
      logo.scale.setScalar(0.16);
      logo.lookAt(logo.position.clone().add(n));
      if (v < 0.5) logo.scale.x *= -1; // lado medial espelhado para "correr" para frente
      layers.upper.add(logo);
    }
  }

  /* -------- API */

  setColorway(cw: Colorway, duration = 0.8, tween?: (target: object, vars: Record<string, unknown>) => void) {
    const pairs: [THREE.Color, string][] = [
      [this.mats.upper.color, cw.upper],
      [this.mats.collar.color, cw.upper],
      [this.mats.midsole.color, cw.midsole],
      [this.mats.accent.color, cw.accent],
      [this.mats.outsole.color, cw.outsole],
      [this.mats.laces.color, cw.laces],
    ];
    const light = new THREE.Color(cw.upper).getHSL({ h: 0, s: 0, l: 0 }).l > 0.5;
    const sheen = light ? '#ffffff' : '#5a5a60';
    for (const [c, hex] of pairs) {
      const to = new THREE.Color(hex);
      if (tween && duration > 0) tween(c, { r: to.r, g: to.g, b: to.b, duration, ease: 'power2.inOut' });
      else c.copy(to);
    }
    this.mats.upper.sheenColor.set(sheen);
    const groove = new THREE.Color(cw.midsole).multiplyScalar(0.45);
    this.uniforms.uGrooveColor.value.copy(groove.r + groove.g + groove.b < 0.15 ? new THREE.Color('#333') : new THREE.Color('#5a1a08'));
  }

  /** 0 = montado, 1 = camadas separadas na vertical */
  set explode(t: number) {
    this.explodeT = t;
    const gap = 0.55;
    this.layers.outsole.position.y = -gap * 1.2 * t;
    this.layers.midsole.position.y = 0;
    this.layers.plate.position.y = gap * 0.9 * t;
    this.layers.insole.position.y = gap * 1.8 * t;
    this.layers.upper.position.y = gap * 2.7 * t;
  }
  get explode() {
    return this.explodeT;
  }

  set xray(t: number) {
    this.uniforms.uXray.value = t;
    this.mats.upper.depthWrite = t < 0.05;
    this.mats.midsole.depthWrite = t < 0.05;
  }
  set glow(t: number) {
    this.uniforms.uGlow.value = t;
  }
  get glow() {
    return this.uniforms.uGlow.value;
  }
}
