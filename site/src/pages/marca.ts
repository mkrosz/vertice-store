/**
 * Marca: chapa perfurada com luz que segue o mouse (sem mancha de fundo), manifesto revelado palavra a palavra,
 * o símbolo se desenhando e se partindo (cena presa), linha do tempo, loja conceito em
 * meio-tom que vira foto com a rolagem, campanha e fechamento.
 */
import '../styles/marca.css';
import { initLayout, gsap, SplitText, setupReveals, reduceMotion, isTouch } from '../main';
import { dithering, halftone } from '../shaders/paper';

initLayout();

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;

/* ========================================================== hero */
const hero = $('[data-mhero]');
const spot = $('[data-spot]');
const sx = gsap.quickTo(spot, 'x', { duration: 0.9, ease: 'power3' });
const sy = gsap.quickTo(spot, 'y', { duration: 0.9, ease: 'power3' });
const place = (x: number, y: number) => {
  const r = hero.getBoundingClientRect();
  sx(x - r.left);
  sy(y - r.top);
};
gsap.set(spot, { x: innerWidth * 0.68, y: innerHeight * 0.38 });
if (!reduceMotion) gsap.from('[data-hero-in], .mhero__scroll', { y: 30, opacity: 0, duration: 1.1, ease: 'power4.out', delay: 0.5, stagger: 0.1 });
if (!isTouch) hero.addEventListener('pointermove', (e) => place(e.clientX, e.clientY));
else if (!reduceMotion) {
  // no toque, a luz passeia sozinha atrás da chapa
  const o = { t: 0 };
  gsap.to(o, {
    t: Math.PI * 2,
    duration: 14,
    repeat: -1,
    ease: 'none',
    onUpdate: () => {
      const r = hero.getBoundingClientRect();
      place(r.left + r.width * (0.5 + 0.32 * Math.cos(o.t)), r.top + r.height * (0.4 + 0.18 * Math.sin(o.t * 2)));
    },
  });
}

/* ===================================================== manifesto */
const man = $('[data-manifesto]');
const manSplit = SplitText.create(man, { type: 'words', wordsClass: 'word' });
manSplit.words.forEach((w) => {
  if (/corre|próximo/i.test(w.textContent ?? '')) (w as HTMLElement).style.color = 'var(--vt-brasa)';
});
if (reduceMotion) gsap.set(manSplit.words, { opacity: 1 });
else
  gsap.to(manSplit.words, {
    opacity: 1,
    stagger: 0.1,
    ease: 'none',
    scrollTrigger: { trigger: man, start: 'top 80%', end: 'bottom 45%', scrub: true },
  });

/* ======================================================= símbolo */
{
  const long = $<HTMLElement>('[data-long]') as unknown as SVGPolygonElement;
  const short = $<HTMLElement>('[data-short]') as unknown as SVGPolygonElement;
  const guides = $('[data-guides]');
  const tags = document.querySelectorAll<HTMLElement>('[data-tag]');
  const steps = document.querySelectorAll<HTMLElement>('[data-step]');
  const setStep = (i: number) => steps.forEach((s, k) => s.classList.toggle('is-on', k === i));

  for (const p of [long, short]) {
    const len = p.getTotalLength();
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
  }

  if (reduceMotion) {
    gsap.set([long, short], { strokeDashoffset: 0, fillOpacity: 1 });
    gsap.set([guides, ...tags], { opacity: 1 });
    steps.forEach((s) => s.classList.add('is-on'));
  } else {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '[data-sym]',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: (st) => setStep(st.progress < 0.36 ? 0 : st.progress < 0.68 ? 1 : 2),
      },
    });
    tl.to([long, short], { strokeDashoffset: 0, duration: 3, stagger: 0.6 })
      .to([long, short], { fillOpacity: 1, strokeOpacity: 0, duration: 1.2 })
      // haste longa: o impulso (sobe na direção dos 15°)
      .to(long, { x: 2.5, y: -6, duration: 2 }, '+=0.4')
      .to(guides, { opacity: 1, duration: 1 }, '<')
      .to(tags[0], { opacity: 1, duration: 0.6 }, '<0.4')
      // haste curta: o passo sai do chão e abre o corte
      .to(short, { x: -5, y: -4, rotation: -6, svgOrigin: '4 74', duration: 2 }, '+=0.6')
      .to(tags[1], { opacity: 1, duration: 0.6 }, '<0.4')
      // volta ao desenho oficial: o corte continua aberto
      .to([long, short], { x: 0, y: 0, rotation: 0, duration: 1.6 }, '+=0.8')
      .to({}, { duration: 0.6 });
  }
}

/* ======================================================= história */
{
  const list = $('[data-hist]');
  if (!reduceMotion)
    gsap.to('[data-hist-line]', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 70%', end: 'bottom 70%', scrub: true } });
  else gsap.set('[data-hist-line]', { scaleY: 1 });

  list.querySelectorAll<HTMLElement>('.mhist__item').forEach((item) => {
    gsap.timeline({ scrollTrigger: { trigger: item, start: 'top 70%', onEnter: () => item.classList.add('is-on'), onLeaveBack: () => item.classList.remove('is-on') } });
    const el = item.querySelector<HTMLElement>('[data-count-to]')!;
    const to = +el.dataset.countTo!;
    if (reduceMotion) return void (el.textContent = to.toLocaleString('pt-BR'));
    const o = { v: 0 };
    gsap.to(o, {
      v: to,
      duration: 1.6,
      ease: 'power3.out',
      scrollTrigger: { trigger: item, start: 'top 75%' },
      onUpdate: () => void (el.textContent = Math.round(o.v).toLocaleString('pt-BR')),
    });
  });
}

/* ================================================= loja conceito */
{
  const img = $<HTMLImageElement>('[data-store-img]');
  const dotsEl = $('[data-store-dots]');
  const start = () => {
    // a foto vira meio-tom de furos hexagonais; com a rolagem os furos diminuem até sobrar a foto
    const dots = halftone(dotsEl, img, { size: 0.75, radius: 1.3, contrast: 0.45, type: 'classic', original: true });
    const st = { size: 0.75 };
    const apply = () => dots.setUniforms({ u_size: st.size });
    if (reduceMotion) {
      gsap.set(img, { opacity: 1 });
      gsap.set(dotsEl, { opacity: 0 });
      return;
    }
    gsap
      .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '[data-store]', start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
      .to(st, { size: 0.08, duration: 2, onUpdate: apply })
      .to(img, { opacity: 1, duration: 0.8 }, '-=0.6')
      .to(dotsEl, { opacity: 0, duration: 0.8 }, '<')
      .to({}, { duration: 0.6 });
  };
  if (img.complete && img.naturalWidth) start();
  else img.addEventListener('load', start, { once: true });

  gsap.from('.mstore__facts li', {
    y: 40,
    opacity: 0,
    stagger: 0.08,
    duration: 0.9,
    ease: 'power4.out',
    scrollTrigger: { trigger: '.mstore__facts', start: 'top 92%' },
  });
}

/* ====================================================== campanha */
document.querySelectorAll<HTMLElement>('[data-clip]').forEach((el) => {
  if (reduceMotion) return;
  // abre com o corte inclinado de 15°
  gsap.fromTo(
    el,
    { clipPath: 'polygon(0% 0%, 0% 0%, -27% 100%, -27% 100%)' },
    { clipPath: 'polygon(0% 0%, 127% 0%, 100% 100%, -27% 100%)', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } },
  );
});

/* ==================================================== fechamento */
dithering($('#mend-bg'), { back: '#0E0E0F', front: '#FF4A1C', shape: 'swirl', type: '4x4', px: 3, speed: 0.4, scale: 0.9 });
const magnet = $('[data-magnet]');
if (!isTouch && !reduceMotion) {
  const mx = gsap.quickTo(magnet, 'x', { duration: 0.5, ease: 'power3' });
  const my = gsap.quickTo(magnet, 'y', { duration: 0.5, ease: 'power3' });
  magnet.addEventListener('pointermove', (e) => {
    const r = magnet.getBoundingClientRect();
    mx((e.clientX - r.left - r.width / 2) * 0.3);
    my((e.clientY - r.top - r.height / 2) * 0.4);
  });
  magnet.addEventListener('pointerleave', () => (mx(0), my(0)));
}

setupReveals();
