/** Cartão de produto (trilho da Home e grade da Loja): miniatura estática + troca de cor. */
import { gsap } from '../main';
import { brl, type Product, type Colorway } from '../data/products';
import { thumbUrl } from '../three/thumbs';

/** cor de interface das cores limitadas da campanha */
export const CAMPAIGN_UI: Record<string, string> = { azul: '#2B4BFF', magenta: '#E5177E' };
const dot = (c: Colorway) => (c.limited ? CAMPAIGN_UI[c.id] : c.upper);

export function cardHTML(p: Product, opts: { lazy?: boolean } = {}) {
  const c0 = p.colorways[0];
  const limited = p.colorways.some((c) => c.limited);
  const badges = [...p.badges, ...(limited ? [{ label: 'Cores limitadas', tone: 'azul' as const }] : [])];
  return `
  <article class="pcard" data-cursor="Ver" data-id="${p.id}" style="--glow:${c0.midsole === '#F2F0EB' ? dot(c0) : c0.midsole}">
    <a href="${p.hero ? '/apice/' : `/produto/?id=${p.id}`}" class="pcard__media" aria-label="${p.name}">
      <div class="pcard__badges">${badges.map((b) => `<span class="chip ${b.tone ?? ''}"><span>${b.label}</span></span>`).join('')}</div>
      <img alt="${p.name}, ${c0.name}" src="${thumbUrl(p.id, c0.id)}" ${opts.lazy === false ? '' : 'loading="lazy"'} decoding="async" width="900" height="640">
    </a>
    <div class="pcard__info">
      <div><h3 class="d pcard__name">${p.name}</h3><p class="pcard__tag">${p.tagline}</p></div>
      <p class="pcard__price">${p.oldPrice ? `<s>${brl(p.oldPrice)}</s>` : ''}${brl(p.price)}</p>
    </div>
    <div class="pcard__dots">${p.colorways
      .map((c, i) => `<button aria-label="${c.name}${c.limited ? ', edição limitada' : ''}" aria-pressed="${i === 0}" data-cw="${c.id}" ${c.limited ? 'data-limited' : ''} style="background:linear-gradient(160deg, ${dot(c)} 55%, ${c.midsole} 55%)"></button>`)
      .join('')}</div>
  </article>`;
}

/** liga as bolinhas de cor: troca a miniatura com um deslize curto */
export function wireCard(card: HTMLElement, p: Product) {
  const img = card.querySelector('img')!;
  card.querySelectorAll<HTMLButtonElement>('[data-cw]').forEach((b) =>
    b.addEventListener('click', () => {
      const c = p.colorways.find((c) => c.id === b.dataset.cw)!;
      card.querySelectorAll('[data-cw]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      card.style.setProperty('--glow', c.midsole === '#F2F0EB' ? dot(c) : c.midsole);
      const next = new Image();
      next.src = thumbUrl(p.id, c.id);
      gsap.to(img, {
        opacity: 0,
        x: -20,
        duration: 0.2,
        onComplete: () =>
          void next.decode().catch(() => {}).then(() => {
            img.src = next.src;
            img.alt = `${p.name}, ${c.name}`;
            gsap.to(img, { opacity: 1, x: 0, duration: 0.4 });
          }),
      });
    }),
  );
}
