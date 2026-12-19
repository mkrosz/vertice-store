/**
 * Sacola (/carrinho/): itens com quantidade, frete, total e checkout SIMULADO.
 * O formulário não guarda nem envia nada: só valida no navegador e mostra um pedido fictício.
 */
import '../styles/carrinho.css';
import { initLayout, setupReveals, gsap, reduceMotion, lenis } from '../main';
import { getCart, onCartChange, removeFromCart, setQty, clearCart, replaceItem, addToCart, type CartItem } from '../lib/cart';
import { productById, colorwayOf, brl, productUrl, sizesOf, soldOut, type Colorway } from '../data/products';
import { thumbUrl } from '../three/thumbs';
import { CAMPAIGN_UI } from '../components/pcard';

initLayout();

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const FREE_FROM = 499;
const FREIGHT = 29.9;
const PIX_OFF = 0.05;

const list = $('[data-bag-list]');
const body = $('[data-bag-body]');
const empty = $('[data-bag-empty]');
const checkout = $('[data-checkout]');
const form = $<HTMLFormElement>('[data-form]');

const lines = (items: CartItem[]) =>
  items.flatMap((it, i) => {
    const p = productById(it.id);
    return p ? [{ it, i, p, cw: colorwayOf(p, it.colorway) }] : [];
  });

function totals(items = getCart()) {
  const sub = lines(items).reduce((s, l) => s + l.p.price * l.it.qty, 0);
  const freight = sub === 0 || sub >= FREE_FROM ? 0 : FREIGHT;
  return { sub, freight, total: sub + freight };
}

/* ---------------------------------------------- trocar cor ou tamanho */
type Line = ReturnType<typeof lines>[number];
/** linha aberta para edição e a escolha ainda não confirmada */
let editing: number | null = null;
let draft = { colorway: '', size: 0 };
const dot = (c: Colorway) => (c.limited ? CAMPAIGN_UI[c.id] : c.upper);

function editorHTML({ it, p, cw }: Line) {
  // a combinação do configurador do Ápice não está na lista oficial: entra como primeira opção
  const cws = p.colorways.some((c) => c.id === cw.id) ? p.colorways : [cw, ...p.colorways];
  const out = soldOut(p);
  return `<div class="bag-edit" data-editor role="group" aria-label="Trocar cor ou tamanho de ${p.name}">
    <div class="bag-edit__row">
      <p class="bag-edit__label" id="ed-cw-l">Cor <b data-ed-cw-name>${cw.name}</b></p>
      <div class="bag-edit__colors" role="radiogroup" aria-labelledby="ed-cw-l">${cws
        .map((c) => `<button type="button" role="radio" aria-checked="${c.id === draft.colorway}" data-ed-cw="${c.id}" aria-label="${c.name}${c.limited ? ', edição limitada' : ''}" title="${c.name}" style="background:linear-gradient(160deg, ${dot(c)} 55%, ${c.midsole} 55%)"></button>`)
        .join('')}</div>
    </div>
    <div class="bag-edit__row">
      <p class="bag-edit__label" id="ed-size-l">Tamanho <b data-ed-size-name>${draft.size}</b></p>
      <div class="bag-edit__sizes" role="radiogroup" aria-labelledby="ed-size-l">${sizesOf(p)
        .map((n) => {
          const off = out.has(n) && n !== it.size;
          return `<button type="button" role="radio" aria-checked="${n === draft.size}" data-ed-size="${n}" ${off ? `disabled aria-label="${n}, esgotado"` : ''}>${n}</button>`;
        })
        .join('')}</div>
    </div>
    <p class="bag-edit__hint" data-ed-hint aria-live="polite"></p>
    <div class="bag-edit__actions">
      <button type="button" class="btn" data-ed-replace>Substituir este par</button>
      <button type="button" class="btn ghost" data-ed-add>Adicionar como novo</button>
      <button type="button" class="bag-edit__cancel" data-ed-cancel>Cancelar</button>
    </div>
  </div>`;
}

/** atualiza o editor aberto sem redesenhar a lista (a foto do item já mostra a cor nova) */
function syncEditor(row: HTMLElement) {
  const it = getCart()[editing!];
  const p = productById(it.id)!;
  const cw = colorwayOf(p, draft.colorway);
  row.querySelectorAll<HTMLElement>('[data-ed-cw]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.edCw === draft.colorway)));
  row.querySelectorAll<HTMLElement>('[data-ed-size]').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.edSize! === draft.size)));
  row.querySelector('[data-ed-cw-name]')!.textContent = cw.name;
  row.querySelector('[data-ed-size-name]')!.textContent = String(draft.size);
  const img = row.querySelector<HTMLImageElement>('.bag-item__media img')!;
  const src = thumbUrl(p.id, cw.id);
  if (!img.src.endsWith(src)) img.src = src;
  const same = draft.colorway === it.colorway && draft.size === it.size;
  row.querySelectorAll<HTMLButtonElement>('[data-ed-replace], [data-ed-add]').forEach((b) => (b.disabled = same));
  row.querySelector('[data-ed-hint]')!.textContent = same
    ? 'Escolha outra cor ou outro tamanho.'
    : `Novo: ${cw.name}, tamanho ${draft.size}. Substitua este par ou leve os dois.`;
}

function closeEditor() {
  const i = editing;
  editing = null;
  paint();
  if (i !== null) list.querySelector<HTMLElement>(`.bag-item[data-i="${i}"] [data-edit]`)?.focus();
}

function paint() {
  const items = getCart();
  const ls = lines(items);
  if (editing !== null && !items[editing]) editing = null;
  const pairs = ls.reduce((n, l) => n + l.it.qty, 0);
  $('[data-bag-count]').textContent = `${pairs} ${pairs === 1 ? 'par' : 'pares'}`;
  const isEmpty = ls.length === 0;
  body.hidden = isEmpty;
  empty.hidden = !isEmpty;
  if (isEmpty) checkout.hidden = true;

  list.innerHTML = ls
    .map(
      ({ it, i, p, cw }) => `
      <li class="bag-item" data-i="${i}">
        <a class="bag-item__media" href="${productUrl(p, cw.id)}" aria-label="${p.name}, ${cw.name}"><img src="${thumbUrl(p.id, cw.id)}" alt="" width="900" height="640"></a>
        <div class="bag-item__info">
          <h2 class="d bag-item__name"><a href="${productUrl(p, cw.id)}">${p.name}</a></h2>
          <p>${cw.name}${cw.limited ? ' <span class="chip ' + cw.id + '"><span>Limitado</span></span>' : ''}</p>
          <p>Tamanho ${it.size}</p>
          <div class="bag-item__qty" role="group" aria-label="Quantidade de ${p.name}">
            <button data-qty="-1" aria-label="Tirar um" ${it.qty <= 1 ? 'disabled' : ''}>−</button>
            <output aria-live="polite">${it.qty}</output>
            <button data-qty="1" aria-label="Pôr mais um" ${it.qty >= 9 ? 'disabled' : ''}>+</button>
          </div>
          <button class="bag-item__edit" data-edit aria-expanded="${editing === i}">${editing === i ? 'Fechar edição' : 'Trocar cor ou tamanho'}</button>
        </div>
        <div class="bag-item__end">
          <p class="bag-item__price">${brl(p.price * it.qty)}${it.qty > 1 ? `<small>${brl(p.price)} cada</small>` : ''}</p>
          <button class="bag-item__remove" data-remove>Remover</button>
        </div>
        ${editing === i ? editorHTML({ it, i, p, cw }) : ''}
      </li>`,
    )
    .join('');

  if (editing !== null) {
    const row = list.querySelector<HTMLElement>(`.bag-item[data-i="${editing}"]`);
    if (row) syncEditor(row);
  }

  const t = totals(items);
  $('[data-subtotal]').textContent = brl(t.sub);
  $('[data-freight]').textContent = t.freight ? brl(t.freight) : 'Grátis';
  $('[data-total]').textContent = brl(t.total);
  $('[data-install]').textContent = `ou 10× de ${brl(t.total / 10)} sem juros`;
  const missing = Math.max(0, FREE_FROM - t.sub);
  $('[data-ship-text]').innerHTML = missing ? `Faltam <b>${brl(missing)}</b> para o frete grátis.` : '<b>Frete grátis</b> liberado.';
  $('[data-ship-bar]').style.transform = `scaleX(${Math.min(1, t.sub / FREE_FROM)})`;
  payTotal();
}

list.addEventListener('click', (e) => {
  const el = e.target as HTMLElement;
  const row = el.closest<HTMLElement>('.bag-item');
  if (!row) return;
  const i = +row.dataset.i!;
  if (el.closest('[data-edit]')) {
    if (editing === i) return closeEditor();
    const it = getCart()[i];
    editing = i;
    draft = { colorway: it.colorway, size: it.size };
    paint();
    const opened = list.querySelector<HTMLElement>(`.bag-item[data-i="${i}"] [data-editor]`);
    if (opened && !reduceMotion) gsap.from(opened, { height: 0, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'height,opacity' });
    opened?.querySelector<HTMLElement>('[role=radio][aria-checked=true]')?.focus();
    return;
  }
  const cwBtn = el.closest<HTMLElement>('[data-ed-cw]');
  if (cwBtn) return ((draft.colorway = cwBtn.dataset.edCw!), syncEditor(row));
  const sizeBtn = el.closest<HTMLButtonElement>('[data-ed-size]');
  if (sizeBtn) return sizeBtn.disabled ? undefined : ((draft.size = +sizeBtn.dataset.edSize!), syncEditor(row));
  if (el.closest('[data-ed-cancel]')) return closeEditor();
  const next = { id: getCart()[i].id, colorway: draft.colorway, size: draft.size };
  if (el.closest('[data-ed-replace]')) {
    editing = null;
    replaceItem(i, next);
    return flash('Par trocado.');
  }
  if (el.closest('[data-ed-add]')) {
    editing = null;
    addToCart(next);
    return flash('Novo par adicionado à sacola.');
  }
  const q = el.closest<HTMLButtonElement>('[data-qty]');
  if (q) return setQty(i, Math.min(9, getCart()[i].qty + +q.dataset.qty!));
  if (el.closest('[data-remove]')) {
    if (reduceMotion) return removeFromCart(i);
    gsap.to(row, { opacity: 0, x: 40, height: 0, paddingBlock: 0, duration: 0.45, ease: 'power3.in', onComplete: () => removeFromCart(i) });
  }
});

// Esc fecha a edição
list.addEventListener('keydown', (e) => e.key === 'Escape' && editing !== null && closeEditor());

/** aviso curto depois de trocar ou adicionar */
function flash(msg: string) {
  const el = $('[data-bag-flash]');
  el.textContent = msg;
  el.hidden = false;
  gsap.killTweensOf(el);
  if (!reduceMotion) gsap.fromTo(el, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' });
  gsap.delayedCall(2.6, () => (el.hidden = true));
}

/* ---------------------------------------------------------------- checkout */
function payTotal() {
  const t = totals();
  const method = new FormData(form).get('pagamento');
  const value = method === 'pix' ? t.total * (1 - PIX_OFF) : t.total;
  $('[data-pay-total]').innerHTML = method === 'pix' ? `${brl(value)} <small>no Pix</small>` : brl(value);
  return value;
}
form.addEventListener('change', payTotal);

$('[data-go-checkout]').addEventListener('click', (e) => {
  e.preventDefault();
  const first = checkout.hidden;
  checkout.hidden = false;
  if (first && !reduceMotion) gsap.from(checkout, { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out' });
  lenis ? lenis.scrollTo(checkout, { offset: -60 }) : checkout.scrollIntoView();
  setTimeout(() => $<HTMLInputElement>('#f-nome').focus({ preventScroll: true }), reduceMotion ? 0 : 900);
});

// validação: mostra o erro ao sair do campo e some assim que o valor fica certo
const fields = [...form.querySelectorAll<HTMLInputElement>('input:not([type=radio])')];
const showErr = (inp: HTMLInputElement, on: boolean) => {
  const err = inp.parentElement!.querySelector<HTMLElement>('.field__err')!;
  err.hidden = !on;
  inp.setAttribute('aria-invalid', String(on));
  if (on) {
    err.id ||= `${inp.id}-err`;
    inp.setAttribute('aria-describedby', err.id);
  } else inp.removeAttribute('aria-describedby');
};
fields.forEach((inp) => {
  inp.addEventListener('blur', () => inp.value && showErr(inp, !inp.checkValidity()));
  inp.addEventListener('input', () => inp.getAttribute('aria-invalid') === 'true' && inp.checkValidity() && showErr(inp, false));
});
const cep = $<HTMLInputElement>('#f-cep');
cep.addEventListener('input', () => {
  const d = cep.value.replace(/\D/g, '').slice(0, 8);
  cep.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
});

$('[data-fill]').addEventListener('click', () => {
  const ex: Record<string, string> = { nome: 'Corredora Exemplo', email: 'exemplo@vertice.test', cep: '01310-100', endereco: 'Av. do Exemplo, 1000' };
  fields.forEach((inp) => {
    inp.value = ex[inp.name] ?? '';
    showErr(inp, false);
  });
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = fields.filter((inp) => !inp.checkValidity());
  fields.forEach((inp) => showErr(inp, bad.includes(inp)));
  if (bad.length) return bad[0].focus();

  // pedido fictício: nada é enviado nem guardado; o formulário é limpo
  const items = lines(getCart());
  const paid = payTotal();
  const method = { pix: 'Pix', cartao: 'Cartão', boleto: 'Boleto' }[String(new FormData(form).get('pagamento'))];
  form.reset();
  $('[data-order]').textContent = `Nº VT-${Math.floor(100000 + Math.random() * 900000)}`;
  $('[data-done-list]').innerHTML =
    items.map(({ it, p, cw }) => `<li><span>${it.qty}× ${p.name} · ${cw.name} · Tam. ${it.size}</span><span>${brl(p.price * it.qty)}</span></li>`).join('') +
    `<li class="done__sum"><span>Total simulado · ${method}</span><span>${brl(paid)}</span></li>`;
  clearCart();
  $('[data-bag]').hidden = true;
  checkout.hidden = true;
  const done = $('[data-done]');
  done.hidden = false;
  lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0);
  if (!reduceMotion) gsap.from(done.children, { y: 50, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power4.out' });
  done.querySelector<HTMLElement>('h1')!.setAttribute('tabindex', '-1');
  done.querySelector<HTMLElement>('h1')!.focus({ preventScroll: true });
});

paint();
onCartChange(paint);
setupReveals();
