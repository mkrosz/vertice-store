/**
 * Palco 3D reutilizável: renderer transparente, HDRI do Poly Haven, luzes de recorte,
 * sombra de contato e loop. Cada página monta o seu e coloca o tênis dentro.
 */
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

export type StageOptions = {
  container: HTMLElement;
  hdri?: string;
  envIntensity?: number;
  fov?: number;
  maxDpr?: number;
};

const hdrCache = new Map<string, Promise<THREE.DataTexture>>();
function loadHDR(url: string) {
  if (!hdrCache.has(url)) hdrCache.set(url, new HDRLoader().loadAsync(url));
  return hdrCache.get(url)!;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.75)');
  grd.addColorStop(0.45, 'rgba(0,0,0,0.35)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  root = new THREE.Group();
  shadow: THREE.Mesh;
  rim: THREE.SpotLight;
  key: THREE.DirectionalLight;
  private callbacks: ((dt: number, t: number) => void)[] = [];
  private timer = new THREE.Timer();
  private visible = true;
  /** não desenha (palco escondido), mas os onTick continuam rodando */
  paused = false;
  private ro: ResizeObserver;
  ready: Promise<void>;

  constructor(private opts: StageOptions) {
    const { container } = opts;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.maxDpr ?? 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.classList.add('stage-canvas');

    this.camera = new THREE.PerspectiveCamera(opts.fov ?? 30, 1, 0.1, 100);
    this.camera.position.set(0, 0.35, 7.2);
    this.scene.add(this.root);

    // luzes: chave suave + recorte laranja por trás
    this.key = new THREE.DirectionalLight('#ffffff', 1.2);
    this.key.position.set(2, 4, 3);
    this.scene.add(this.key);
    this.rim = new THREE.SpotLight('#FF4A1C', 40, 12, Math.PI / 5, 0.6, 1.2);
    this.rim.position.set(-3, 2.5, -3.5);
    this.scene.add(this.rim);
    const fill = new THREE.DirectionalLight('#9fb4ff', 0.35);
    fill.position.set(-3, -1, 4);
    this.scene.add(fill);

    // sombra de contato
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.6),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.9 }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = -0.95;
    this.scene.add(this.shadow);

    this.ready = this.setEnvironment(opts.hdri ?? '/hdri/studio_small_09.hdr', opts.envIntensity ?? 0.9);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();

    new IntersectionObserver(([e]) => (this.visible = e.isIntersecting), { threshold: 0 }).observe(container);
    this.renderer.setAnimationLoop(() => this.tick());
  }

  async setEnvironment(url: string, intensity = 1) {
    const hdr = await loadHDR(url);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = pmrem.fromEquirectangular(hdr).texture;
    pmrem.dispose();
    this.scene.environment = env;
    this.scene.environmentIntensity = intensity;
  }

  onTick(fn: (dt: number, t: number) => void) {
    this.callbacks.push(fn);
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.opts.container;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // em telas estreitas, recua a câmera para o tênis caber
    const fit = Math.max(1, 1.25 / this.camera.aspect);
    this.camera.position.z = 7.2 * Math.min(fit, 2.1);
    this.camera.updateProjectionMatrix();
  }

  private tick() {
    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.05);
    if (!this.visible) return;
    const t = this.timer.getElapsed();
    for (const fn of this.callbacks) fn(dt, t);
    if (!this.paused) this.renderer.render(this.scene, this.camera);
  }

  /** gera uma imagem do que está no palco (usada para miniaturas de produto) */
  snapshot(type = 'image/webp', quality = 0.9) {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL(type, quality);
  }
}
