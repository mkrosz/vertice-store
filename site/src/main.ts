/**
 * Inicialização comum a todas as páginas: rolagem suave (Lenis) ligada ao GSAP,
 * navegação, sacola, cursor e transição de página com a cortina inclinada.
 */
import './styles/base.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';
import { renderNav, renderFooter, renderDrawer } from './components/layout';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip);

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;

export let lenis: Lenis | null = null;

function setupScroll() {
  if (reduceMotion) return;
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // com a sacola aberta, a página por trás não rola
  addEventListener('vt:drawer', (e) => ((e as CustomEvent<boolean>).detail ? lenis!.stop() : lenis!.start()));
}

function setupCursor() {
  if (isTouch) return;
  const c = document.createElement('div');
  c.className = 'cursor';
  c.innerHTML = '<span></span>';
  document.body.append(c);
  const label = c.querySelector('span')!;
  const x = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' });
  const y = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', (e) => {
    x(e.clientX);
    y(e.clientY);
  });
  document.addEventListener('pointerover', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor], a, button');
    c.classList.remove('is-label', 'is-link');
    if (!t) return;
    const kind = t.dataset.cursor;
    if (kind && kind !== 'link') {
      c.classList.add('is-label');
      label.textContent = kind;
    } else c.classList.add('is-link');
  });
}

/* --------------------------------------------- transição entre páginas */
function setupTransitions() {
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  document.body.append(curtain);
  // o GSAP passa a cuidar de todo o transform (senão ele soma o translate do CSS ao xPercent)
  gsap.set(curtain, { x: 0, y: 0, skewX: -15, xPercent: -130 });

  // entrada: se viemos de outra página do site, a cortina sai pela direita.
  // A faixa escura (::after) vem colada atrás dela: a cortina precisa andar mais de 2 larguras
  // para a faixa sair também (com 130% ela parava cobrindo metade da página).
  const OUT = 240;
  const hide = () => gsap.set(curtain, { xPercent: -130 });
  if (sessionStorage.getItem('vt-transition') === '1') {
    sessionStorage.removeItem('vt-transition');
    gsap.set(curtain, { xPercent: 0 });
    // a cortina de verdade já cobre a tela: tira a capa provisória do <head> (vite.config.ts)
    requestAnimationFrame(() => document.documentElement.classList.remove('vt-enter'));
    gsap.to(curtain, { xPercent: OUT, duration: 1.2, ease: 'power3.inOut', delay: 0.05, onComplete: hide });
    // rede de segurança: se a aba ficou em segundo plano e o quadro não rodou, some do mesmo jeito
    setTimeout(() => !gsap.isTweening(curtain) && hide(), 2500);
  }

  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    if (url.href === location.href) return;
    e.preventDefault();
    if (reduceMotion) return void (location.href = url.href);
    sessionStorage.setItem('vt-transition', '1');
    gsap.fromTo(curtain, { xPercent: -130 }, { xPercent: 0, duration: 0.7, ease: 'power4.in', onComplete: () => void (location.href = url.href) });
  });
  // ao voltar pelo histórico (bfcache), garante que a cortina saia da frente
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    hide();
    document.documentElement.classList.remove('vt-enter');
  });
  // sem transição (movimento reduzido ou chegada direta): a capa nunca pode ficar
  if (!gsap.isTweening(curtain)) document.documentElement.classList.remove('vt-enter');
}

/** revela elementos [data-reveal] ao entrar na tela */
export function setupReveals(root: ParentNode = document) {
  if (reduceMotion) return; // sem movimento: tudo já aparece no lugar
  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 60,
      opacity: 0,
      duration: 1.1,
      ease: 'power4.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });
  root.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
    const split = SplitText.create(el, { type: 'lines,words', mask: 'lines' });
    gsap.from(split.words, {
      yPercent: 110,
      skewX: -15,
      duration: 1,
      ease: 'power4.out',
      stagger: 0.04,
      scrollTrigger: { trigger: el, start: 'top 85%' },
    });
  });
}

/** grupos de opção (role=radiogroup): setas trocam a escolha e só a marcada entra no Tab */
function setupRadioGroups() {
  const radios = (g: Element) => [...g.querySelectorAll<HTMLElement>('[role=radio]')].filter((r) => !(r as HTMLButtonElement).disabled);
  const rove = () =>
    document.querySelectorAll('[role=radiogroup]').forEach((g) => {
      const rs = radios(g);
      const on = rs.find((r) => r.getAttribute('aria-checked') === 'true') ?? rs[0];
      g.querySelectorAll<HTMLElement>('[role=radio]').forEach((r) => (r.tabIndex = r === on ? 0 : -1));
    });
  document.addEventListener('keydown', (e) => {
    const r = (e.target as HTMLElement).closest?.('[role=radio]');
    const g = r?.closest('[role=radiogroup]');
    if (!r || !g) return;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const rs = radios(g);
    const next = rs[(rs.indexOf(r as HTMLElement) + d + rs.length) % rs.length];
    next.focus();
    next.click();
  });
  new MutationObserver(rove).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-checked'] });
  rove();
}

export function initLayout(opts: { footer?: boolean } = {}) {
  setupRadioGroups();
  setupScroll();
  renderNav();
  renderDrawer();
  if (opts.footer !== false) renderFooter();
  setupCursor();
  setupTransitions();
}

export { gsap, ScrollTrigger, SplitText, Flip };
