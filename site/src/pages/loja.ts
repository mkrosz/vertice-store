import '../styles/loja.css';
import { initLayout, setupReveals, gsap, Flip, reduceMotion } from '../main';
import { PRODUCTS, SECTIONS, inSection, type SectionId } from '../data/products';
import { MODEL_CREDITS } from '../data/credits';
import { cardHTML, wireCard } from '../components/pcard';

initLayout();

const grid = document.querySelector<HTMLElement>('[data-grid]')!;
const filters = document.querySelector<HTMLElement>('[data-filters]')!;
const title = document.querySelector<HTMLElement>('[data-title]')!;
const count = document.querySelector<HTMLElement>('[data-count]')!;
const empty = document.querySelector<HTMLElement>('[data-empty]')!;

// grade completa uma vez; o filtro só esconde e mostra (com Flip)
grid.innerHTML = PRODUCTS.map((p, i) => cardHTML(p, { lazy: i > 7 })).join('');
const cards = [...grid.querySelectorAll<HTMLElement>('.pcard')];
cards.forEach((c, i) => wireCard(c, PRODUCTS[i]));

const valid = (s: string | null): s is SectionId => !!s && SECTIONS.some((x) => x.id === s);
const all = [{ id: '', name: 'Todos' }, ...SECTIONS];
filters.innerHTML = all
  .map((s) => {
    const n = s.id ? PRODUCTS.filter((p) => inSection(p, s.id as SectionId)).length : PRODUCTS.length;
    return `<a href="/loja/${s.id ? `?secao=${s.id}` : ''}" data-s="${s.id}">${s.name}<small>${n}</small></a>`;
  })
  .join('');

// celular: seção num único seletor
const select = document.querySelector<HTMLSelectElement>('[data-select]')!;
select.innerHTML = all
  .map((s) => {
    const n = s.id ? PRODUCTS.filter((p) => inSection(p, s.id as SectionId)).length : PRODUCTS.length;
    return `<option value="${s.id}">${s.name} (${n})</option>`;
  })
  .join('');
select.addEventListener('change', () => {
  history.pushState(null, '', `/loja/${select.value ? `?secao=${select.value}` : ''}`);
  apply(fromUrl(), true);
});

// celular: 1 ou 2 colunas (duas por padrão), lembrado no navegador
const COLS_KEY = 'vertice-loja-cols';
const viewBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-cols]')];
function setCols(n: number, animate: boolean) {
  const state = animate && !reduceMotion ? Flip.getState(cards.filter((c) => !c.hidden)) : null;
  grid.classList.toggle('is-one', n === 1);
  viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.cols! === n)));
  localStorage.setItem(COLS_KEY, String(n));
  if (state) Flip.from(state, { duration: 0.5, ease: 'power3.inOut' });
}
viewBtns.forEach((b) => b.addEventListener('click', () => setCols(+b.dataset.cols!, true)));
setCols(localStorage.getItem(COLS_KEY) === '1' ? 1 : 2, false);

function apply(sec: SectionId | null, animate: boolean) {
  const state = animate && !reduceMotion ? Flip.getState(cards) : null;
  let n = 0;
  cards.forEach((c, i) => {
    const show = !sec || inSection(PRODUCTS[i], sec);
    c.hidden = !show;
    if (show) n++;
  });
  filters.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', String((a.dataset.s || null) === sec)));
  select.value = sec ?? '';
  const s = SECTIONS.find((x) => x.id === sec);
  title.textContent = s ? s.name : 'Todos os pares';
  count.textContent = `${n} ${n === 1 ? 'modelo' : 'modelos'}`;
  empty.hidden = n > 0;
  document.title = `${s ? s.name : 'Loja'} — Vértice`;
  if (state)
    Flip.from(state, {
      duration: 0.6,
      ease: 'power3.inOut',
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.5, delay: 0.15 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.3 }),
    });
}

const fromUrl = () => {
  const s = new URLSearchParams(location.search).get('secao');
  return valid(s) ? s : null;
};
apply(fromUrl(), false);
filters.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('a');
  if (!a) return;
  e.preventDefault();
  history.pushState(null, '', a.href);
  apply(fromUrl(), true);
});
addEventListener('popstate', () => apply(fromUrl(), true));

// créditos (CC BY pede crédito visível)
document.querySelector<HTMLElement>('[data-credits]')!.innerHTML = MODEL_CREDITS.map(
  (c) => `<li><a href="${c.url}" target="_blank" rel="noopener">${c.titulo}</a> — ${c.autor} · ${c.licenca}</li>`,
).join('');

setupReveals();
