/**
 * 404: um par do catálogo, sorteado a cada visita, flutua perdido atrás do "404" gigante.
 * Mesmos ingredientes da Home: grão do Paper Shaders, pontilhado, palavra com ondas onde o
 * mouse ou o dedo passa (wordFx) e o tênis 3D. Arrastar gira o par com inércia; tocar nele dá um giro.
 */
import '../styles/notfound.css';
import * as THREE from 'three';
import { initLayout, gsap, SplitText, reduceMotion, isTouch } from '../main';
import { Stage } from '../three/stage';
import { GlbShoe } from '../three/glbshoe';
import { grainGradient, dithering } from '../shaders/paper';
import { PRODUCTS } from '../data/products';
import { wordFx } from '../components/wordfx';

initLayout({ footer: false });

/* ------------------------------------------------------------ fundo */
grainGradient(document.getElementById('lost-bg')!, { colors: ['#0E0E0F', '#3a1206', '#FF4A1C'], shape: 'ripple', softness: 0.85, intensity: 0.3, noise: 0.45, speed: 0.3, scale: 1.4 });
dithering(document.getElementById('lost-dots')!, { back: '#0E0E0F', front: '#FF4A1C', shape: 'sphere', type: '4x4', px: 3, speed: 0.25, scale: 1.1 });

/* ---------------------------------------------- endereço que não existe */
const path = decodeURIComponent(location.pathname + location.search);
if (!/^\/404(\.html)?$/.test(location.pathname)) {
  const el = document.querySelector<HTMLElement>('[data-path]')!;
  el.innerHTML = '<b>404</b> ';
  el.append(document.createTextNode(path.length > 60 ? path.slice(0, 57) + '…' : path));
  el.hidden = false;
}

/* --------------------------------------------- par perdido (sorteado) */
const product = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
const regular = product.colorways.filter((c) => !c.limited);
const cw = regular[Math.floor(Math.random() * regular.length)] ?? product.colorways[0];
const found = document.querySelector<HTMLElement>('[data-found]')!;
const href = product.hero ? '/apice/' : `/produto/?id=${product.id}`;
found.innerHTML = `Par perdido: <a href="${href}">${product.name} · ${cw.name}</a>`;
found.hidden = false;

/* ---------------------------------------------------------- palco 3D */
const stageEl = document.getElementById('lost-stage')!;
const stage = new Stage({ container: stageEl });
const shoe = new GlbShoe(product.model, cw);
const pivot = new THREE.Group(); // posição na tela
const drift = new THREE.Group(); // deriva sem gravidade
const spin = new THREE.Group(); // giro (arraste + inércia)
spin.add(shoe.group);
drift.add(spin);
pivot.add(drift);
stage.root.add(pivot);
// solto no espaço: a sombra de contato fica só como um brilho fraco lá embaixo
(stage.shadow.material as THREE.MeshBasicMaterial).opacity = 0.18;

const MOBILE = innerWidth <= 900;
pivot.scale.setScalar(MOBILE ? 0.95 : 0.9);
/** põe o tênis no meio do espaço livre: no celular entre o 404 e os textos; no desktop um pouco acima do centro */
function place() {
  const cam = stage.camera;
  const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
  const hero = document.querySelector<HTMLElement>('.lost')!.getBoundingClientRect();
  let f = 0.42; // fração da altura (0 = topo)
  if (innerWidth <= 900) {
    const word = document.querySelector<HTMLElement>('.lost__word-line')!.getBoundingClientRect();
    const meta = document.querySelector<HTMLElement>('.lost__meta')!.getBoundingClientRect();
    if (hero.height && meta.height) f = ((word.bottom - word.height * 0.25 + meta.top) / 2 - hero.top) / hero.height;
  }
  pivot.position.y = cam.position.y + halfH * (1 - 2 * f) + 0.2;
  stage.shadow.position.y = pivot.position.y - 1.3;
}
place();
document.fonts.ready.then(place);
addEventListener('resize', place);

/* ------------------------------------------- arrastar gira com inércia */
const ang = new THREE.Vector2(0, 0); // velocidade de giro (y, x) em rad/s
let held = false, lastX = 0, lastY = 0, lastT = 0, moved = 0;
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const hitsShoe = (e: PointerEvent) => {
  const r = stageEl.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, stage.camera);
  return ray.intersectObject(shoe.group, true).length > 0;
};
stageEl.addEventListener('pointerdown', (e) => {
  // no toque, só pega se o dedo cair no tênis (senão a página rola normalmente)
  if (e.pointerType !== 'mouse' && !hitsShoe(e)) return;
  held = true;
  moved = 0;
  lastX = e.clientX;
  lastY = e.clientY;
  lastT = performance.now();
  stageEl.setPointerCapture(e.pointerId);
  stageEl.classList.add('is-held');
  gsap.to(shoe, { glow: 1, duration: 0.3 });
});
stageEl.addEventListener('pointermove', (e) => {
  if (!held) return;
  const now = performance.now();
  const dt = Math.max((now - lastT) / 1000, 1 / 120);
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  moved += Math.abs(dx) + Math.abs(dy);
  spin.rotation.y += dx * 0.01;
  spin.rotation.x += dy * 0.006;
  ang.set((dx * 0.01) / dt, (dy * 0.006) / dt).clampLength(0, 14);
  lastX = e.clientX;
  lastY = e.clientY;
  lastT = now;
});
const release = (e: PointerEvent) => {
  if (!held) return;
  held = false;
  stageEl.classList.remove('is-held');
  gsap.to(shoe, { glow: 0, duration: 0.8 });
  // toque sem arrastar no tênis: um giro inteiro
  if (moved < 6 && hitsShoe(e)) ang.x += 9;
};
stageEl.addEventListener('pointerup', release);
stageEl.addEventListener('pointercancel', release);

// paralaxe do mouse
const pointer = new THREE.Vector2();
addEventListener('pointermove', (e) => pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));

spin.rotation.set(0.25, -0.6, 0.12);
stage.onTick((dt, t) => {
  dt = Math.min(dt, 1 / 30);
  const m = reduceMotion ? 0 : 1;
  // deriva: um 8 lento, balançando nos três eixos, como um par solto em órbita
  drift.position.set(Math.sin(t * 0.31) * 0.35 * m, Math.sin(t * 0.62) * 0.12 * m, Math.cos(t * 0.31) * 0.2 * m);
  drift.rotation.set(Math.sin(t * 0.4) * 0.18 * m, 0, Math.sin(t * 0.27) * 0.22 * m);
  if (!held) {
    spin.rotation.y += (ang.x + 0.18 * m) * dt; // giro ocioso bem lento
    spin.rotation.x += ang.y * dt;
    ang.multiplyScalar(Math.pow(0.965, dt * 60)); // atrito
    // volta devagar a ficar quase de pé
    spin.rotation.x += (0.25 - spin.rotation.x) * 0.02;
  }
  if (!isTouch) {
    stage.root.rotation.x += (-pointer.y * 0.08 - stage.root.rotation.x) * 0.05;
    stage.root.rotation.z += (pointer.x * 0.04 - stage.root.rotation.z) * 0.05;
  }
  stage.shadow.position.x = drift.position.x;
  stage.shadow.scale.setScalar(0.8 - drift.position.y * 0.6);
});

/* ------------------------------------------------------------ entrada */
const split = SplitText.create('.lost__word-line', { type: 'chars' });
const fx = !reduceMotion ? wordFx(document.querySelector('.lost__word')!, document.querySelector('.lost__word-line')!, { radius: MOBILE ? 80 : 170 }) : null;
if (reduceMotion) fx?.setEnabled(false);
else {
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.from(split.chars, { yPercent: 115, skewX: -15, duration: 1.3, stagger: 0.08 })
    .from(pivot.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 1.4, ease: 'expo.out' }, 0.35)
    .from(spin.rotation, { y: '-=' + Math.PI * 2, duration: 2, ease: 'expo.out' }, 0.35)
    .from('.lost__intro > *, .lost__side > *, .lost__hint', { y: 30, opacity: 0, duration: 0.9, stagger: 0.07 }, 0.6)
    .add(() => fx?.setEnabled(true));
}
