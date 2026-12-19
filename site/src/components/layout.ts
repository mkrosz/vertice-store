import { getCart, onCartChange, cartCount, removeFromCart, setQty } from '../lib/cart';
import { productById, brl, colorwayOf, SECTIONS } from '../data/products';
import { thumbUrl } from '../three/thumbs';

export const SYMBOL = `<svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor"><polygon points="52,4 70,4 96,96 76,96"/><polygon points="4,74 46,46 50,62 30,74"/></svg>`;

const LINKS = [
  { href: '/loja/', label: 'Loja' },
  { href: '/apice/', label: 'Ápice 01' },
  { href: '/loja/?secao=feminino', label: 'Feminino' },
  { href: '/loja/?secao=masculino', label: 'Masculino' },
  { href: '/loja/?secao=infantil', label: 'Infantil' },
  { href: '/marca/', label: 'Marca' },
];

const ICON_BAG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`;
const ICON_MENU = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 8h16M4 16h11"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6l12 12M18 6 6 18"/></svg>`;

export function renderNav() {
  const here = location.pathname;
  const nav = document.createElement('header');
  nav.className = 'nav';
  nav.innerHTML = `
    <div class="wrap">
      <a class="nav__logo" href="/" aria-label="Vértice — início">
        <img class="nav__sig" src="/brand/assinatura-horizontal-brasa-giz.svg" alt="" width="4566" height="1125">
      </a>
      <nav class="nav__links" aria-label="Principal">
        ${LINKS.map((l) => `<a href="${l.href}" ${here === l.href.split('?')[0] && !l.href.includes('?') ? 'aria-current="page"' : ''}>${l.label}</a>`).join('')}
      </nav>
      <div class="nav__actions">
        <button class="icon-btn" data-cart-open aria-label="Abrir sacola" data-cursor="link">${ICON_BAG}<span class="cart-count" data-cart-count>0</span></button>
        <button class="icon-btn nav__menu" data-menu aria-label="Menu" aria-expanded="false">${ICON_MENU}</button>
      </div>
    </div>`;
  document.body.prepend(nav);

  // pular a navegação: leva o foco direto ao conteúdo
  const main = document.querySelector('main');
  if (main) {
    main.id ||= 'conteudo';
    main.tabIndex = -1;
    const skip = document.createElement('a');
    skip.className = 'skip';
    skip.href = `#${main.id}`;
    skip.textContent = 'Pular para o conteúdo';
    skip.addEventListener('click', (e) => {
      e.preventDefault();
      main.focus({ preventScroll: true });
      main.scrollIntoView();
    });
    document.body.prepend(skip);
  }

  const menuBtn = nav.querySelector<HTMLButtonElement>('[data-menu]')!;
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.innerHTML = open ? ICON_CLOSE : ICON_MENU;
  });

  // esconde ao descer, mostra ao subir; fica sólido depois do topo
  let last = 0;
  addEventListener(
    'scroll',
    () => {
      const y = scrollY;
      nav.classList.toggle('is-solid', y > 40);
      nav.classList.toggle('is-hidden', y > last && y > 300 && !nav.classList.contains('menu-open'));
      last = y;
    },
    { passive: true },
  );
  return nav;
}

export function renderFooter() {
  const f = document.createElement('footer');
  f.className = 'footer';
  f.innerHTML = `
    <div class="wrap">
      <div class="footer__grid">
        <div>
          <p class="d" style="font-size:44px;color:var(--vt-giz)">Vá ao vértice.</p>
          <p style="margin-top:14px;max-width:26em;line-height:1.6">Tênis de corrida para quem trata cada limite como ponto de partida.</p>
        </div>
        <div><h2>Loja</h2><ul>${SECTIONS.map((s) => `<li><a href="/loja/?secao=${s.id}">${s.name}</a></li>`).join('')}</ul></div>
        <div><h2>Vértice</h2><ul><li><a href="/apice/">Ápice 01</a></li><li><a href="/marca/">Manifesto</a></li><li><a href="/marca/#loja">Loja conceito</a></li></ul></div>
        <div><h2>Ajuda</h2><ul><li><a href="/carrinho/">Sacola</a></li><li><a href="/produto/?id=apice-01#medidas">Guia de tamanhos</a></li><li><a href="/loja/#creditos">Créditos 3D</a></li></ul></div>
      </div>
      <div class="footer__big" aria-hidden="true"><img src="/brand/assinatura-horizontal-brasa-giz.svg" alt="" width="4566" height="1125" loading="lazy"></div>
      <div class="footer__legal"><span>Vértice® é uma marca fictícia criada para portfólio. Nenhum produto é vendido de verdade.</span><span>© 2026</span></div>
    </div>`;
  document.body.append(f);
}

/* ---------------------------------------------------------------- sacola */

export function renderDrawer() {
  const d = document.createElement('div');
  d.className = 'drawer';
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `
    <div class="drawer__scrim" data-cart-close></div>
    <aside class="drawer__panel" data-lenis-prevent role="dialog" aria-label="Sacola" aria-modal="true">
      <div class="drawer__head"><span class="d">Sacola</span><button class="icon-btn" data-cart-close aria-label="Fechar sacola">${ICON_CLOSE}</button></div>
      <div class="drawer__items" data-cart-items></div>
      <div class="drawer__foot">
        <div class="drawer__total"><span>Total</span><span data-cart-total>R$ 0,00</span></div>
        <a class="btn" href="/carrinho/">Ver sacola <span class="arrow">→</span></a>
      </div>
    </aside>`;
  document.body.append(d);

  const panel = d.querySelector<HTMLElement>('.drawer__panel')!;
  d.inert = true; // fechada, nada dentro dela recebe foco
  let returnTo: HTMLElement | null = null;
  const open = () => {
    if (d.classList.contains('is-open')) return;
    returnTo = document.activeElement as HTMLElement | null;
    d.classList.add('is-open');
    d.setAttribute('aria-hidden', 'false');
    d.inert = false;
    document.documentElement.classList.add('drawer-open');
    dispatchEvent(new CustomEvent('vt:drawer', { detail: true }));
    d.querySelector<HTMLButtonElement>('.drawer__head button')?.focus();
  };
  const close = () => {
    if (!d.classList.contains('is-open')) return;
    d.classList.remove('is-open');
    d.setAttribute('aria-hidden', 'true');
    d.inert = true;
    document.documentElement.classList.remove('drawer-open');
    dispatchEvent(new CustomEvent('vt:drawer', { detail: false }));
    returnTo?.focus(); // devolve o foco a quem abriu
  };
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-cart-open]')) open();
    if (t.closest('[data-cart-close]')) close();
  });
  addEventListener('keydown', (e) => {
    if (!d.classList.contains('is-open')) return;
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    // prende o Tab dentro da sacola
    const f = [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
    else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
  });

  const paint = async () => {
    const items = getCart();
    const list = d.querySelector<HTMLElement>('[data-cart-items]')!;
    document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((el) => {
      el.textContent = String(cartCount());
      el.classList.toggle('has-items', cartCount() > 0);
    });
    let total = 0;
    if (!items.length) {
      list.innerHTML = `<p class="drawer__empty">Sua sacola está vazia. Bora escolher um par.</p>`;
    } else {
      list.innerHTML = items
        .map((it, i) => {
          const p = productById(it.id);
          if (!p) return '';
          total += p.price * it.qty;
          const cw = colorwayOf(p, it.colorway);
          return `<div class="drawer__item">
            <img src="${thumbUrl(p.id, cw.id)}" alt="${p.name}, ${cw.name}">
            <div><strong>${p.name}</strong><br><small>${cw.name}${cw.limited ? ' · Limitado' : ''} · Tam. ${it.size}</small><br><span>${brl(p.price * it.qty)}</span>
              <div class="drawer__qty" role="group" aria-label="Quantidade de ${p.name}">
                <button data-qty="-1" data-i="${i}" aria-label="Tirar um" ${it.qty <= 1 ? 'disabled' : ''}>−</button>
                <output aria-live="polite">${it.qty}</output>
                <button data-qty="1" data-i="${i}" aria-label="Pôr mais um" ${it.qty >= 9 ? 'disabled' : ''}>+</button>
              </div>
            </div>
            <button class="icon-btn" data-remove="${i}" aria-label="Remover ${p.name}">${ICON_CLOSE}</button>
          </div>`;
        })
        .join('');
      list.querySelectorAll<HTMLButtonElement>('[data-remove]').forEach((b) =>
        b.addEventListener('click', () => {
          removeFromCart(+b.dataset.remove!);
          d.querySelector<HTMLButtonElement>('.drawer__head button')?.focus(); // o botão sumiu: o foco não se perde
        }),
      );
      list.querySelectorAll<HTMLButtonElement>('[data-qty]').forEach((b) =>
        b.addEventListener('click', () => {
          const i = +b.dataset.i!, dq = +b.dataset.qty!;
          setQty(i, Math.min(9, getCart()[i].qty + dq));
          // a lista é redesenhada: devolve o foco ao mesmo botão (ou ao vizinho, se ele travou)
          const again = list.querySelector<HTMLButtonElement>(`[data-i="${i}"][data-qty="${dq}"]`);
          (again && !again.disabled ? again : list.querySelector<HTMLButtonElement>(`[data-i="${i}"][data-qty="${-dq}"]`))?.focus();
        }),
      );
    }
    d.querySelector('[data-cart-total]')!.textContent = brl(total);
  };
  paint();
  onCartChange(paint);
  return { open, close };
}
