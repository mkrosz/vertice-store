import '../styles/home.css';
import * as THREE from 'three';
import { initLayout, gsap, ScrollTrigger, SplitText, setupReveals, reduceMotion, isTouch, lenis } from '../main';
import { Stage } from '../three/stage';
import { GlbShoe } from '../three/glbshoe';
import { grainGradient, dithering, meshGradient, shaderColor } from '../shaders/paper';
import { HERO, FEATURED, SECTIONS, PRODUCTS, LIMITED_PAIRS, inSection, type Colorway } from '../data/products';
import { thumbUrl } from '../three/thumbs';
import { cardHTML, wireCard } from '../components/pcard';
import { SYMBOL } from '../components/layout';
import { wordFx } from '../components/wordfx';

history.scrollRestoration = 'manual';
scrollTo(0, 0);
initLayout();

/* ====================================================== fundo do hero */
// fundo de cada cor do Ápice 01; as limitadas usam as cores da campanha
const BG: Record<string, string[]> = {
  original: ['#0E0E0F', '#3a1206', '#FF4A1C'],
  giz: ['#0E0E0F', '#2f3410', '#D7FF3A'],
  noite: ['#0E0E0F', '#1c1c1f', '#4a1606'],
  azul: ['#0E0E0F', '#0b1650', '#2B4BFF'],
  magenta: ['#0E0E0F', '#4a0628', '#E5177E'],
};
/** cor de interface (bolinha, selo, luz de contorno) de cada cor do herói */
const UI: Record<string, string> = { original: '#FF4A1C', giz: '#D7FF3A', noite: '#FF4A1C', azul: '#2B4BFF', magenta: '#E5177E' };
const heroBg = grainGradient(document.getElementById('hero-bg')!, { colors: BG.original, shape: 'blob', softness: 0.85, intensity: 0.3, noise: 0.45, speed: 0.35, scale: 1.3 });
const bgState = BG.original.map((h) => new THREE.Color(h));
function tweenBg(id: string) {
  const to = BG[id].map((h) => new THREE.Color(h));
  const from = bgState.map((c) => c.clone());
  const p = { t: 0 };
  gsap.to(p, {
    t: 1,
    duration: 1,
    ease: 'power2.inOut',
    onUpdate: () => {
      bgState.forEach((c, i) => c.lerpColors(from[i], to[i], p.t));
      heroBg.setUniforms({ u_colors: bgState.map((c) => shaderColor(`#${c.getHexString()}`)) });
    },
  });
}

/* ========================================================= palco 3D */
const stageEl = document.getElementById('hero-stage')!;
const stage = new Stage({ container: stageEl });
const shoe = new GlbShoe(HERO.model, HERO.colorways[0]);
const pivot = new THREE.Group(); // recebe a rolagem
const spin = new THREE.Group(); // recebe arraste e giro ocioso
spin.add(shoe.group);
pivot.add(spin);
stage.root.add(pivot);
const BASE_YAW = -0.55;
const MOBILE = innerWidth <= 900;
pivot.position.y = MOBILE ? 1.05 : 0.32;
/** celular: põe o tênis no meio do espaço livre entre a palavra ÁPICE e os textos de baixo */
function placeMobileShoe() {
  if (innerWidth > 900) return;
  const hero = document.querySelector<HTMLElement>('.hero')!.getBoundingClientRect();
  const word = document.querySelector<HTMLElement>('.hero__word-line')!.getBoundingClientRect();
  const meta = document.querySelector<HTMLElement>('.hero__meta')!.getBoundingClientRect();
  if (!hero.height || !meta.height) return;
  // um pouco acima do meio: o tênis encosta na parte de baixo da palavra, como no desktop
  const center = (word.bottom - word.height * 0.2 + meta.top) / 2 - hero.top;
  const f = center / hero.height; // 0 = topo
  const cam = stage.camera;
  const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
  pivot.position.y = cam.position.y + halfH * (1 - 2 * f) - 0.08;
}
placeMobileShoe();
document.fonts.ready.then(placeMobileShoe);
pivot.scale.setScalar(MOBILE ? 1 : 0.86);
spin.rotation.set(0.14, BASE_YAW, 0);

/* ---------------------------------------------- pegar e soltar com física
 * idle: flutua. held: segue o cursor com atraso (o atraso é o peso).
 * falling: gravidade, quica uma vez no chão (a sombra). back: volta a flutuar. */
type Mode = 'idle' | 'held' | 'falling' | 'back';
let mode: Mode = 'idle';
let targetYaw = BASE_YAW, idle = true;
const phys = new THREE.Vector3(); // deslocamento do tênis no espaço do pivot
const vel = new THREE.Vector3();
const prev = new THREE.Vector3();
const grabTarget = new THREE.Vector3();
const grabOffset = new THREE.Vector3();
const GRAVITY = 26;
let floorY = -1, bounces = 0;
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const plane = new THREE.Plane();
const tmp = new THREE.Vector3();
const toNdc = (e: PointerEvent) => {
  const r = stageEl.getBoundingClientRect();
  return ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
};
/** ponto do cursor num plano de frente para a câmera, passando pelo tênis, em coordenadas do pivot */
function cursorOnPlane(e: PointerEvent) {
  ray.setFromCamera(toNdc(e), stage.camera);
  pivot.getWorldPosition(tmp);
  plane.setFromNormalAndCoplanarPoint(stage.camera.getWorldDirection(new THREE.Vector3()).negate(), tmp);
  if (!ray.ray.intersectPlane(plane, tmp)) return null;
  return pivot.worldToLocal(tmp.clone());
}
const hitsShoe = (e: PointerEvent) => {
  ray.setFromCamera(toNdc(e), stage.camera);
  return ray.intersectObject(shoe.group, true).length > 0;
};

stageEl.addEventListener('pointerdown', (e) => {
  // no toque, só pega se o dedo cair no tênis (senão a página rola normalmente)
  if (reduceMotion || (e.pointerType !== 'mouse' && !hitsShoe(e))) return;
  const hit = hitsShoe(e);
  const p = cursorOnPlane(e);
  if (!p) return;
  mode = 'held';
  idle = false;
  // pegou no tênis: segura por aquele ponto. Clicou fora: o tênis voa até o cursor pelo centro
  if (hit) grabOffset.subVectors(p, phys);
  else {
    new THREE.Box3().setFromObject(shoe.group).getCenter(grabOffset);
    pivot.worldToLocal(grabOffset).sub(phys);
  }
  grabTarget.copy(p).sub(grabOffset);
  prev.copy(phys);
  stageEl.setPointerCapture(e.pointerId);
  stageEl.classList.add('is-held');
  gsap.to(shoe, { glow: 1, duration: 0.3 });
});
stageEl.addEventListener('pointermove', (e) => {
  if (mode !== 'held') return;
  const p = cursorOnPlane(e);
  if (p) grabTarget.copy(p).sub(grabOffset);
});
const release = () => {
  if (mode !== 'held') return;
  mode = 'falling';
  bounces = 0;
  stageEl.classList.remove('is-held');
  // o chão é onde está a sombra: mede o pé do tênis agora
  const box = new THREE.Box3().setFromObject(shoe.group);
  floorY = phys.y + (stage.shadow.position.y - box.min.y) / pivot.scale.y;
  vel.clampLength(0, 9);
  gsap.to(shoe, { glow: 0, duration: 0.8 });
};
stageEl.addEventListener('pointerup', release);
stageEl.addEventListener('pointercancel', release);
stageEl.addEventListener('lostpointercapture', release);

function stepPhysics(dt: number) {
  dt = Math.min(dt, 1 / 30);
  if (mode === 'held') {
    // lerp independente do fps: ~0,1 por quadro a 60 fps
    phys.lerp(grabTarget, 1 - Math.pow(0.9, dt * 60));
    vel.subVectors(phys, prev).divideScalar(Math.max(dt, 1e-3));
    prev.copy(phys);
  } else if (mode === 'falling') {
    vel.y -= GRAVITY * dt;
    vel.x *= 0.985;
    vel.z *= 0.985;
    phys.addScaledVector(vel, dt);
    phys.x = THREE.MathUtils.clamp(phys.x, -3, 3);
    if (phys.y < floorY) {
      phys.y = floorY;
      if (bounces++ === 0 && Math.abs(vel.y) > 1.5) vel.y *= -0.4; // quica uma vez
      else ((mode = 'back'), vel.set(0, 0, 0));
    }
  } else if (mode === 'back') {
    phys.lerp(tmp.set(0, 0, 0), 1 - Math.pow(0.92, dt * 60));
    if (phys.lengthSq() < 1e-4) {
      phys.set(0, 0, 0);
      mode = 'idle';
      idle = true;
    }
  }
}

// paralaxe do mouse
const pointer = new THREE.Vector2();
addEventListener('pointermove', (e) => {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
});

// brilho da entressola ao passar o mouse sobre o tênis
let hovering = false;
stage.onTick((dt, t) => {
  stepPhysics(dt);
  if (idle) targetYaw += (BASE_YAW + Math.sin(t * 0.35) * 0.35 - targetYaw) * 0.02;
  spin.rotation.y += (targetYaw - spin.rotation.y) * 0.12;
  // balança com a velocidade enquanto está no ar (o peso puxando)
  const swing = mode === 'held' || mode === 'falling' ? vel : tmp.set(0, 0, 0);
  spin.rotation.z += (THREE.MathUtils.clamp(-swing.x * 0.06, -0.5, 0.5) - spin.rotation.z) * 0.1;
  spin.rotation.x += (0.14 + THREE.MathUtils.clamp(swing.y * 0.03, -0.35, 0.35) - spin.rotation.x) * 0.1;
  const float = mode === 'idle' ? Math.sin(t * 1.1) * 0.05 : 0;
  spin.position.set(phys.x, phys.y + float, phys.z);
  if (!isTouch && mode === 'idle') {
    stage.root.rotation.x += (-pointer.y * 0.08 - stage.root.rotation.x) * 0.05;
    stage.root.rotation.z += (pointer.x * 0.04 - stage.root.rotation.z) * 0.05;
    ray.setFromCamera(pointer, stage.camera);
    const hit = ray.intersectObject(shoe.group, true).length > 0;
    if (hit !== hovering) {
      hovering = hit;
      gsap.to(shoe, { glow: hit ? 0.7 : 0, duration: 0.6, ease: 'power2.out' });
    }
  }
  stage.shadow.position.y = -0.95 + pivot.position.y * 0.6 + stage.root.position.y;
  // a sombra acompanha o tênis no chão e some/encolhe quando ele sobe
  spin.getWorldPosition(tmp);
  stage.shadow.position.x = tmp.x;
  stage.shadow.position.z = tmp.z;
  const lift = Math.max(0, spin.position.y);
  stage.shadow.scale.setScalar(THREE.MathUtils.clamp(1 - lift * 0.25, 0.45, 1));
  (stage.shadow.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp(0.75 - lift * 0.6, 0.12, 0.85);
});

/* ======================================================= cores */
const swatchesEl = document.querySelector<HTMLElement>('[data-swatches]')!;
const cwName = document.querySelector<HTMLElement>('[data-cw-name]')!;
let current: Colorway = HERO.colorways[0];
const cwLabel = (cw: Colorway) => (cw.limited ? `${cw.name}<em style="--c:${UI[cw.id]}">Limitado · ${LIMITED_PAIRS} pares</em>` : cw.name);
cwName.innerHTML = cwLabel(current);
HERO.colorways.forEach((cw, i) => {
  const b = document.createElement('button');
  b.className = 'swatch';
  b.setAttribute('role', 'radio');
  b.setAttribute('aria-checked', String(i === 0));
  b.setAttribute('aria-label', cw.limited ? `${cw.name}, edição limitada` : cw.name);
  b.style.setProperty('--a', cw.limited ? UI[cw.id] : cw.upper);
  b.style.setProperty('--b', cw.midsole);
  b.addEventListener('click', () => pickColor(cw, b));
  if (cw.limited) {
    const wrap = document.createElement('span');
    wrap.className = 'swatch-wrap';
    wrap.style.setProperty('--c', UI[cw.id]);
    wrap.innerHTML = '<i aria-hidden="true"></i>';
    wrap.prepend(b);
    swatchesEl.append(wrap);
  } else swatchesEl.append(b);
});
function pickColor(cw: Colorway, btn: HTMLElement) {
  if (cw.id === current.id) return;
  current = cw;
  swatchesEl.querySelectorAll('.swatch').forEach((s) => s.setAttribute('aria-checked', String(s === btn)));
  shoe.setColorway(cw, 0.9, (target, vars) => gsap.to(target, vars));
  tweenBg(cw.id);
  // giro rápido de celebração
  idle = false;
  targetYaw += Math.PI * 2;
  gsap.delayedCall(1.6, () => (idle = true));
  gsap.fromTo(cwName, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out', onStart: () => void (cwName.innerHTML = cwLabel(cw)) });
  stage.rim.color.set(UI[cw.id] ?? '#FF4A1C');
}

/* ===================================================== intro + rolagem */
const wordSplit = SplitText.create('.hero__word-line', { type: 'chars' });
// ondas + pontilhado no ÁPICE onde o mouse ou o dedo passa (só com movimento liberado)
const fx = !reduceMotion ? wordFx(document.querySelector('.hero__word')!, document.querySelector('.hero__word-line')!, { radius: MOBILE ? 70 : 150 }) : null;

function intro() {
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.from(wordSplit.chars, { yPercent: 115, skewX: -15, duration: 1.3, stagger: 0.06 })
    .from(pivot.position, { y: 4.3, duration: 1.6, ease: 'expo.out' }, 0.15)
    .from(spin.rotation, { y: BASE_YAW - Math.PI * 1.5, duration: 2, ease: 'expo.out' }, 0.15)
    .from('.hero__meta > *', { y: 40, opacity: 0, duration: 1, stagger: 0.1 }, 0.7)
    .from('.hero__hint', { opacity: 0, duration: 1 }, 1.2);
  return tl;
}

if (!reduceMotion) {
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=110%', scrub: 1, pin: true, anticipatePin: 1 },
    });
    tl.to(pivot.rotation, { y: 0.55, ease: 'none' }, 0)
      .to(pivot.position, { x: 1.3, y: 0, ease: 'none' }, 0)
      .to(pivot.scale, { x: 0.72, y: 0.72, z: 0.72, ease: 'none' }, 0)
      .to('.hero__word', { yPercent: -18, opacity: 0.12, ease: 'none' }, 0)
      .to('.hero__meta', { y: -60, opacity: 0, ease: 'none' }, 0)
      .to('.hero__hint', { opacity: 0, duration: 0.2 }, 0);
  });
  mm.add('(max-width: 900px)', () => {
    // sobe o palco inteiro (a altura do tênis é medida na tela e pode mudar)
    gsap.to(stage.root.position, { y: 1.6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  });
}

/* ==================================================== preloader */
async function preload() {
  const pre = document.querySelector<HTMLElement>('.preloader')!;
  const first = !sessionStorage.getItem('vt-loaded');
  if (!first || reduceMotion) {
    pre.remove();
    await Promise.all([stage.ready, shoe.ready]);
    return;
  }
  lenis?.stop();
  const countEl = pre.querySelector<HTMLElement>('[data-count]')!;
  const bar = pre.querySelector<HTMLElement>('.preloader__bar')!;
  const counter = { v: 0 };
  const show = () => {
    countEl.textContent = String(Math.round(counter.v));
    bar.style.transform = `scaleX(${counter.v / 100})`;
  };
  gsap.from(pre.querySelectorAll('polygon'), { scale: 0, transformOrigin: '50% 50%', duration: 0.8, stagger: 0.15, ease: 'back.out(2)' });
  let target = 10;
  THREE.DefaultLoadingManager.onProgress = (_u, loaded, total) => (target = Math.max(target, (loaded / total) * 90));
  const ticker = () => {
    counter.v += (target - counter.v) * 0.08;
    show();
  };
  gsap.ticker.add(ticker);
  await Promise.all([stage.ready, shoe.ready, new Promise((r) => setTimeout(r, 1300))]);
  target = 100;
  await new Promise((r) => setTimeout(r, 450));
  gsap.ticker.remove(ticker);
  counter.v = 100;
  show();
  sessionStorage.setItem('vt-loaded', '1');
  await gsap
    .timeline()
    .to(pre.querySelector('.pl-b'), { x: -14, y: 10, duration: 0.4, ease: 'power3.in' })
    .to(pre, { clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 0)', duration: 0.9, ease: 'power4.inOut' }, '-=0.1')
    .then();
  pre.remove();
  lenis?.start();
}

preload().then(() => {
  // garante que a experiência comece do topo
  scrollTo(0, 0);
  lenis?.scrollTo(0, { immediate: true, force: true });
  if (!reduceMotion) intro().then(() => document.fonts.ready.then(() => fx?.setEnabled(true)));
  ScrollTrigger.refresh();
});

/* ======================================================= faixa */
document.querySelectorAll<HTMLElement>('[data-marquee]').forEach((track) => {
  const dir = +track.dataset.marquee!;
  const words =
    dir > 0
      ? ['Ápice 01', '82% de retorno', '198 g', 'Placa de carbono', 'Vá ao vértice']
      : [...SECTIONS.map((s) => s.name), 'Sem linha de chegada'];
  const html = words.map((w) => `<span>${w} ${SYMBOL}</span>`).join('');
  track.innerHTML = html + html + html + html;
  const tween = gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 38, ease: 'none', repeat: -1 });
  if (lenis) lenis.on('scroll', ({ velocity }: { velocity: number }) => gsap.to(tween, { timeScale: 1 + Math.min(Math.abs(velocity) * 0.25, 6), duration: 0.3, overwrite: true }));
});

/* ====================================================== teaser */
dithering(document.getElementById('teaser-bg')!, { back: '#0E0E0F', front: '#FF4A1C', shape: 'warp', type: '4x4', px: 3, speed: 0.35, scale: 0.9 });
document.querySelectorAll<HTMLElement>('[data-count-to]').forEach((el) => {
  const to = +el.dataset.countTo!;
  const suffix = el.dataset.suffix ?? '';
  const o = { v: 0 };
  gsap.to(o, {
    v: to,
    duration: 1.8,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 90%' },
    onUpdate: () => void (el.textContent = Math.round(o.v) + suffix),
  });
});

/* ======================================================= trilho */
const rail = document.querySelector<HTMLElement>('[data-rail]')!;
rail.innerHTML = FEATURED.map((p) => cardHTML(p)).join('');
rail.querySelectorAll<HTMLElement>('.pcard').forEach((card, i) => wireCard(card, FEATURED[i]));
if (!reduceMotion) {
  gsap.matchMedia().add('(min-width: 901px)', () => {
    const dist = () => rail.scrollWidth - innerWidth;
    gsap.to(rail, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: { trigger: '.rail', start: 'top top', end: () => `+=${dist()}`, scrub: 1, pin: true, invalidateOnRefresh: true },
    });
  });
}
// celular: o trilho rola de lado (CSS com scroll-snap). Com mouse, dá para arrastar também.
{
  const vp = document.querySelector<HTMLElement>('.rail__viewport')!;
  const hintBar = document.querySelector<HTMLElement>('.rail__hint b')!;
  const progress = () => {
    const max = vp.scrollWidth - vp.clientWidth;
    hintBar.style.setProperty('--p', String(max > 0 ? Math.max(0.12, (vp.scrollLeft + vp.clientWidth) / vp.scrollWidth) : 1));
  };
  vp.addEventListener('scroll', progress, { passive: true });
  progress();
  let down = false, moved = 0, startX = 0, startLeft = 0;
  vp.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || innerWidth > 900) return; // o toque já rola nativo
    down = true;
    moved = 0;
    startX = e.clientX;
    startLeft = vp.scrollLeft;
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 4) vp.classList.add('is-dragging');
    vp.scrollLeft = startLeft - dx;
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    vp.classList.remove('is-dragging');
    // solta no card mais próximo
    const cards = [...vp.querySelectorAll<HTMLElement>('.pcard')];
    const pad = cards[0]?.offsetLeft ?? 0;
    const near = cards.reduce((a, c) => (Math.abs(c.offsetLeft - pad - vp.scrollLeft) < Math.abs(a.offsetLeft - pad - vp.scrollLeft) ? c : a), cards[0]);
    if (near) vp.scrollTo({ left: near.offsetLeft - pad, behavior: 'smooth' });
  });
  // arrastou: o clique que vem junto não abre o produto
  vp.addEventListener('click', (e) => moved > 6 && (e.preventDefault(), e.stopPropagation(), (moved = 0)), true);
}

/* ===================================================== coleções */
const colGrid = document.querySelector<HTMLElement>('[data-collections]')!;
// produto e cor que representam cada seção
const COVER: Record<string, [string, string]> = {
  corrida: ['apice-01', 'azul'],
  casual: ['nuvem', 'original'],
  trilha: ['cume-trail', 'original'],
  feminino: ['duna', 'original'],
  masculino: ['contorno', 'original'],
  infantil: ['poca-kids', 'lima'],
};
colGrid.innerHTML = SECTIONS.map(
    (c) => `<a class="ctile" href="/loja/?secao=${c.id}" data-cursor="Ver">
      <div class="paper-bg"></div>
      <img alt="" src="${thumbUrl(...COVER[c.id])}" loading="lazy" decoding="async">
      <span class="arrow">↗</span>
      <h3 class="d">${c.name}</h3>
      <p>${c.desc} <b>${PRODUCTS.filter((p) => inSection(p, c.id)).length} modelos</b></p>
    </a>`,
  )
  .join('');
const tileShaders: ((el: HTMLElement) => void)[] = [
  (el) => grainGradient(el, { colors: ['#0E0E0F', '#FF4A1C', '#7a1d06'], shape: 'corners', softness: 0.6, intensity: 0.5, noise: 0.5, speed: 0.4 }),
  (el) => dithering(el, { back: '#0E0E0F', front: '#D7FF3A', shape: 'wave', type: '8x8', px: 3, speed: 0.5, scale: 0.6 }),
  (el) => grainGradient(el, { colors: ['#1c1c1f', '#8C8B87', '#232325'], shape: 'ripple', softness: 0.5, intensity: 0.6, noise: 0.6, speed: 0.3 }),
  (el) => meshGradient(el, { colors: ['#F2F0EB', '#FF4A1C', '#D7FF3A', '#232325'], distortion: 0.9, swirl: 0.4, speed: 0.25 }),
  (el) => grainGradient(el, { colors: ['#0E0E0F', '#232325', '#FF4A1C'], shape: 'wave', softness: 0.7, intensity: 0.4, noise: 0.5, speed: 0.3 }),
  (el) => dithering(el, { back: '#F2F0EB', front: '#FF4A1C', shape: 'dots', type: '4x4', px: 3, speed: 0.4, scale: 0.7 }),
];
colGrid.querySelectorAll<HTMLElement>('.ctile').forEach((tile, i) => {
  tileShaders[i](tile.querySelector('.paper-bg')!);
  if (i === 1 || i === 3 || i === 5) tile.classList.add('is-light');
});
if (!reduceMotion)
  gsap.from('.ctile', { y: 80, opacity: 0, duration: 1.1, ease: 'power4.out', stagger: 0.1, scrollTrigger: { trigger: '.collections__grid', start: 'top 85%' } });

/* ===================================================== manifesto */
const man = document.querySelector<HTMLElement>('[data-manifesto]')!;
const manSplit = SplitText.create(man, { type: 'words', wordsClass: 'word' });
gsap.to(manSplit.words, {
  opacity: 1,
  stagger: 0.1,
  ease: 'none',
  scrollTrigger: { trigger: man, start: 'top 80%', end: 'bottom 45%', scrub: true },
});
manSplit.words.forEach((w) => {
  if (/corre|próximo/i.test(w.textContent ?? '')) (w as HTMLElement).style.color = 'var(--vt-brasa)';
});

/* ====================================================== campanha */
if (!reduceMotion)
  gsap.fromTo('.campaign__media', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.campaign', start: 'top bottom', end: 'bottom top', scrub: true } });

/* ===================================================== newsletter */
grainGradient(document.getElementById('news-bg')!, { colors: ['#0E0E0F', '#FF4A1C', '#0E0E0F'], shape: 'wave', softness: 0.9, intensity: 0.25, noise: 0.5, speed: 0.3 });
document.querySelector<HTMLFormElement>('[data-news]')!.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement;
  form.reset(); // nada é enviado nem guardado
  const ok = document.querySelector<HTMLElement>('[data-news-ok]')!;
  ok.hidden = false;
  gsap.from(ok, { y: 10, opacity: 0, duration: 0.5 });
});

setupReveals();
