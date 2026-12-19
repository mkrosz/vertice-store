/**
 * Produto padrão (/produto/?id=&cor=): visualizador 3D do GLB (girar e aproximar),
 * cor ao vivo, tamanho, sacola com o tênis voando até o ícone, medidas, avaliações de
 * exemplo e "complete o visual".
 */
import '../styles/produto.css';
import * as THREE from 'three';
import { initLayout, setupReveals, gsap, reduceMotion, isTouch } from '../main';
import { Stage } from '../three/stage';
import { GlbShoe } from '../three/glbshoe';
import { thumbUrl } from '../three/thumbs';
import { productById, colorwayOf, brl, sizesOf, soldOut, relatedTo, SECTIONS, inSection, LIMITED_PAIRS, type Colorway, type Product } from '../data/products';
import { MODEL_CREDITS } from '../data/credits';
import { addToCart } from '../lib/cart';
import { cardHTML, wireCard, CAMPAIGN_UI } from '../components/pcard';

initLayout();

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const params = new URLSearchParams(location.search);
const product = productById(params.get('id') ?? '');

if (!product) notFound();
else render(product);

function notFound() {
  document.title = 'Par não encontrado — Vértice';
  $('main').innerHTML = `
    <section class="pdp-404 wrap">
      <p class="eyebrow"><b>404</b> Produto</p>
      <h1 class="d">Esse par saiu correndo.</h1>
      <p class="lead">O link pode estar errado ou o modelo saiu de linha. Veja os 25 pares da loja.</p>
      <a class="btn" href="/loja/">Ir para a loja <span class="arrow">→</span></a>
    </section>`;
}

function render(p: Product) {
  let cw: Colorway = colorwayOf(p, params.get('cor') ?? '');
  let size: number | null = null;
  const section = SECTIONS.find((s) => s.id === p.category) ?? SECTIONS.find((s) => inSection(p, s.id))!;
  const dot = (c: Colorway) => (c.limited ? CAMPAIGN_UI[c.id] : c.upper);

  document.title = `${p.name} — Vértice`;
  $('[data-crumbs]').innerHTML = `<a href="/loja/">Loja</a><span aria-hidden="true">/</span><a href="/loja/?secao=${section.id}">${section.name}</a><span aria-hidden="true">/</span><b aria-current="page">${p.name}</b>`;
  const limited = p.colorways.some((c) => c.limited);
  $('[data-badges]').innerHTML = [...p.badges, ...(limited ? [{ label: 'Cores limitadas', tone: 'azul' as const }] : [])]
    .map((b) => `<span class="chip ${b.tone ?? ''}"><span>${b.label}</span></span>`)
    .join('');
  $('[data-name]').textContent = p.name;
  $('[data-tag]').textContent = p.tagline;
  const [int, cents] = brl(p.price).split(',');
  $('[data-price]').innerHTML = `${p.oldPrice ? `<s>${brl(p.oldPrice)}</s>` : ''}<span class="d">${int}</span><small>,${cents}</small><em>ou 10× de ${brl(p.price / 10)} sem juros</em>`;
  $('[data-specs]').innerHTML = [...p.specs, { label: 'Numeração', value: `${sizesOf(p)[0]} ao ${sizesOf(p).at(-1)}` }]
    .map((s) => `<div><dt>${s.label}</dt><dd class="d">${s.value}</dd></div>`)
    .join('');
  $('[data-hero-link]').hidden = !p.hero;

  /* ------------------------------------------------------- visualizador */
  const stageEl = $('[data-stage]');
  const poster = $<HTMLImageElement>('[data-poster]');
  poster.src = thumbUrl(p.id, cw.id);
  poster.alt = `${p.name}, ${cw.name}`;

  const stage = new Stage({ container: stageEl, maxDpr: 1.5 });
  const shoe = new GlbShoe(p.model, cw);
  const zoomG = new THREE.Group(); // aproximação
  const pitch = new THREE.Group(); // inclinação (arraste vertical)
  const spin = new THREE.Group(); // giro (arraste horizontal)
  spin.add(shoe.group);
  pitch.add(spin);
  zoomG.add(pitch);
  stage.root.add(zoomG);
  zoomG.position.y = 0.15;
  const BASE = { yaw: -0.5, pitch: 0.16, zoom: 1.05 };
  const view = { yaw: BASE.yaw, pitch: BASE.pitch, zoom: BASE.zoom };
  spin.rotation.y = view.yaw;
  pitch.rotation.x = view.pitch;
  zoomG.scale.setScalar(view.zoom);
  stage.rim.color.set(cw.limited ? CAMPAIGN_UI[cw.id] : '#FF4A1C');

  Promise.all([stage.ready, shoe.ready]).then(() => {
    $('[data-loading]').remove();
    stageEl.classList.add('is-ready');
    if (!reduceMotion) gsap.from(spin.rotation, { y: view.yaw - Math.PI, duration: 1.6, ease: 'expo.out' });
  });

  // arraste com inércia; no toque, só o arraste horizontal gira (a página continua rolando)
  const pointers = new Map<number, { x: number; y: number }>();
  let vel = 0, lastX = 0, lastY = 0, pinch0 = 0, zoom0 = 1, idleAt = 0;
  const clampZoom = (z: number) => Math.min(1.9, Math.max(0.7, z));
  stageEl.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    stageEl.setPointerCapture(e.pointerId);
    lastX = e.clientX;
    lastY = e.clientY;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
      zoom0 = view.zoom;
    }
    stageEl.classList.add('is-dragging');
  });
  stageEl.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      view.zoom = clampZoom(zoom0 * (Math.hypot(a.x - b.x, a.y - b.y) / pinch0));
      return;
    }
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    vel = dx * 0.008;
    view.yaw += vel;
    if (!isTouch) view.pitch = Math.min(0.9, Math.max(-0.35, view.pitch + dy * 0.005));
    idleAt = performance.now() + 5000;
  });
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) stageEl.classList.remove('is-dragging');
  };
  stageEl.addEventListener('pointerup', up);
  stageEl.addEventListener('pointercancel', up);
  // aproximar: pinça do trackpad (ctrl + roda) e Ctrl + roda do mouse; a roda sozinha rola a página
  stageEl.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      view.zoom = clampZoom(view.zoom * Math.exp(-e.deltaY * 0.01));
    },
    { passive: false },
  );
  // teclado: setas giram e inclinam, + e − aproximam
  stageEl.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight') view.yaw += k === 'ArrowLeft' ? -0.35 : 0.35;
    else if (k === 'ArrowUp' || k === 'ArrowDown') view.pitch = Math.min(0.9, Math.max(-0.35, view.pitch + (k === 'ArrowUp' ? -0.15 : 0.15)));
    else if (k === '+' || k === '=') view.zoom = clampZoom(view.zoom * 1.25);
    else if (k === '-') view.zoom = clampZoom(view.zoom * 0.8);
    else return;
    e.preventDefault();
    idleAt = performance.now() + 5000;
  });
  stageEl.addEventListener('dblclick', () => (view.zoom = view.zoom > 1.2 ? BASE.zoom : 1.6));
  document.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach((b) =>
    b.addEventListener('click', () => (view.zoom = clampZoom(view.zoom * (+b.dataset.zoom! > 0 ? 1.25 : 0.8)))),
  );
  $('[data-reset]').addEventListener('click', () => {
    Object.assign(view, { pitch: BASE.pitch, zoom: BASE.zoom });
    view.yaw = BASE.yaw + Math.round((view.yaw - BASE.yaw) / (Math.PI * 2)) * Math.PI * 2;
  });

  stage.onTick((_, t) => {
    if (!pointers.size) {
      vel *= 0.94;
      view.yaw += vel;
      // parado há um tempo: gira devagar, como numa vitrine
      if (performance.now() > idleAt && !reduceMotion) view.yaw += 0.0025;
    }
    spin.rotation.y += (view.yaw - spin.rotation.y) * 0.12;
    pitch.rotation.x += (view.pitch - pitch.rotation.x) * 0.12;
    const z = zoomG.scale.x + (view.zoom - zoomG.scale.x) * 0.12;
    zoomG.scale.setScalar(z);
    spin.position.y = reduceMotion ? 0 : Math.sin(t * 1.1) * 0.03;
    (stage.shadow.material as THREE.MeshBasicMaterial).opacity = 0.8 - Math.abs(pitch.rotation.x) * 0.5;
    stage.shadow.scale.setScalar(z);
  });

  /* --------------------------------------------------------------- cores */
  const swatches = $('[data-swatches]');
  const gallery = $('[data-gallery]');
  const cwName = $('[data-cw-name]');
  const cwLabel = (c: Colorway) => (c.limited ? `${c.name}<em style="--c:${CAMPAIGN_UI[c.id]}">Limitado · ${LIMITED_PAIRS} pares</em>` : c.name);
  cwName.innerHTML = cwLabel(cw);
  p.colorways.forEach((c) => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.dataset.cw = c.id;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(c.id === cw.id));
    b.setAttribute('aria-label', c.limited ? `${c.name}, edição limitada` : c.name);
    b.style.setProperty('--a', dot(c));
    b.style.setProperty('--b', c.midsole);
    b.addEventListener('click', () => pick(c));
    if (c.limited) {
      const wrap = document.createElement('span');
      wrap.className = 'swatch-wrap';
      wrap.style.setProperty('--c', CAMPAIGN_UI[c.id]);
      wrap.innerHTML = '<i aria-hidden="true"></i>';
      wrap.prepend(b);
      swatches.append(wrap);
    } else swatches.append(b);

    const li = document.createElement('li');
    li.innerHTML = `<button data-cw="${c.id}" aria-pressed="${c.id === cw.id}" aria-label="Ver ${c.name}"><img src="${thumbUrl(p.id, c.id)}" alt="" loading="lazy" decoding="async"></button>`;
    li.querySelector('button')!.addEventListener('click', () => pick(c));
    gallery.append(li);
  });

  function pick(c: Colorway) {
    if (c.id === cw.id) return;
    cw = c;
    document.querySelectorAll<HTMLElement>('[data-swatches] [data-cw]').forEach((s) => s.setAttribute('aria-checked', String(s.dataset.cw === c.id)));
    gallery.querySelectorAll<HTMLElement>('[data-cw]').forEach((s) => s.setAttribute('aria-pressed', String(s.dataset.cw === c.id)));
    shoe.setColorway(c, reduceMotion ? 0 : 0.9, (target, vars) => gsap.to(target, vars));
    stage.rim.color.set(c.limited ? CAMPAIGN_UI[c.id] : '#FF4A1C');
    poster.src = thumbUrl(p.id, c.id);
    poster.alt = `${p.name}, ${c.name}`;
    if (!reduceMotion) {
      view.yaw += Math.PI * 2;
      idleAt = performance.now() + 2500;
      gsap.fromTo(cwName, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', onStart: () => void (cwName.innerHTML = cwLabel(c)) });
    } else cwName.innerHTML = cwLabel(c);
    const url = new URL(location.href);
    url.searchParams.set('cor', c.id);
    history.replaceState(null, '', url);
  }

  /* ------------------------------------------------------------- tamanhos */
  const sizesEl = $('[data-sizes]');
  const out = soldOut(p);
  const sizeName = $('[data-size-name]');
  const sizeErr = $('[data-size-error]');
  sizesEl.innerHTML = sizesOf(p)
    .map((s) => `<button role="radio" aria-checked="false" data-size="${s}" ${out.has(s) ? 'disabled aria-label="' + s + ', esgotado"' : ''}>${s}</button>`)
    .join('');
  sizesEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-size]');
    if (!b || b.disabled) return;
    size = +b.dataset.size!;
    sizesEl.querySelectorAll('[data-size]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    sizeName.textContent = String(size);
    sizeErr.hidden = true;
  });

  /* -------------------------------------------------------------- sacola */
  const addBtn = $<HTMLButtonElement>('[data-add]');
  addBtn.addEventListener('click', () => {
    if (size === null) {
      sizeErr.hidden = false;
      if (!reduceMotion) gsap.fromTo(sizesEl, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      sizesEl.querySelector<HTMLButtonElement>('[data-size]:not([disabled])')?.focus();
      return;
    }
    addToCart({ id: p.id, colorway: cw.id, size });
    flyToBag();
    addBtn.innerHTML = 'Na sacola ✓';
    gsap.delayedCall(2, () => (addBtn.innerHTML = 'Pôr na sacola <span class="arrow">→</span>'));
  });

  /** uma cópia da miniatura sai do visualizador e pousa no ícone da sacola */
  function flyToBag() {
    const nav = document.querySelector('.nav');
    nav?.classList.remove('is-hidden');
    const bag = document.querySelector<HTMLElement>('.nav [data-cart-open]');
    if (!bag || reduceMotion) return;
    const from = stageEl.getBoundingClientRect();
    const to = bag.getBoundingClientRect();
    const img = new Image();
    img.src = thumbUrl(p.id, cw.id);
    img.className = 'pdp-fly';
    const w = Math.min(from.width * 0.6, 420);
    Object.assign(img.style, { width: `${w}px`, left: `${from.left + from.width / 2 - w / 2}px`, top: `${from.top + from.height / 2 - w * 0.35}px` });
    document.body.append(img);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    gsap
      .timeline({ onComplete: () => img.remove() })
      .to(img, { x: dx, duration: 0.8, ease: 'power2.in' }, 0)
      .to(img, { y: dy, duration: 0.8, ease: 'back.in(1.4)' }, 0)
      .to(img, { scale: 0.08, rotate: -30, duration: 0.8, ease: 'power3.in' }, 0)
      .to(img, { opacity: 0, duration: 0.15 }, 0.7)
      .fromTo(bag, { scale: 1 }, { scale: 1.3, duration: 0.15, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.75);
  }

  /* --------------------------------------------------------------- medidas */
  const cm = (br: number) => ((br * 2) / 3 - 0.2).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  $('[data-size-table]').innerHTML = `<thead><tr><th scope="col">BR</th><th scope="col">Pé (cm)</th></tr></thead><tbody>${sizesOf(p)
    .map((s) => `<tr><td>${s}</td><td>${cm(s)}</td></tr>`)
    .join('')}</tbody>`;

  /* ----------------------------------------------------------- avaliações */
  const REVIEWS = [
    { who: 'Marina, 34', stars: 5, t: 'Fiz 21 km no domingo e o pé chegou inteiro. A entressola volta rápido.' },
    { who: 'Caio, 27', stars: 5, t: 'Veste no número. Peguei o meu de sempre e ficou firme no calcanhar.' },
    { who: 'Júlia, 41', stars: 4, t: 'Bonito ao vivo, a cor é mais viva que na foto. O cadarço podia ser 5 cm maior.' },
    { who: 'Rafael, 30', stars: 5, t: 'Segundo par. Uso um para treino e outro para o dia a dia.' },
    { who: 'Bia, 23', stars: 4, t: 'Leve e respira bem. Nos primeiros 2 dias achei a lingueta dura, depois amaciou.' },
    { who: 'Tiago, 38', stars: 5, t: 'Chegou em 3 dias úteis. Caixa bem feita, tênis sem nenhum defeito.' },
  ];
  let h = 0;
  for (const ch of p.id) h = (h * 17 + ch.charCodeAt(0)) >>> 0;
  const picks = [0, 1, 2].map((i) => REVIEWS[(h + i * 2) % REVIEWS.length]);
  const avg = 4.5 + (h % 5) / 10;
  const total = 40 + (h % 260);
  $('[data-rating]').innerHTML = `${avg.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} <small>de 5 · ${total} avaliações</small>`;
  const stars = (n: number) => `<span class="pdp-stars" role="img" aria-label="${n} de 5 estrelas">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
  $('[data-reviews]').innerHTML = picks.map((r) => `<li>${stars(r.stars)}<p>${r.t}</p><small>${r.who} · exemplo</small></li>`).join('');

  /* --------------------------------------------------- complete o visual */
  const related = relatedTo(p);
  const grid = $('[data-related]');
  grid.innerHTML = related.map((q) => cardHTML(q)).join('');
  grid.querySelectorAll<HTMLElement>('.pcard').forEach((c, i) => wireCard(c, related[i]));

  // crédito do modelo 3D (CC BY pede crédito visível)
  const credit = MODEL_CREDITS.find((c) => c.file.startsWith(p.model.slice(1) + '-'));
  if (credit)
    $('[data-credit]').innerHTML = `Modelo 3D a partir de <a href="${credit.url}" target="_blank" rel="noopener">${credit.titulo}</a>, de ${credit.autor} (${credit.licenca}). Recolorido e sem a marca original. <a href="/loja/#creditos">Todos os créditos</a>`;

  setupReveals();
}
