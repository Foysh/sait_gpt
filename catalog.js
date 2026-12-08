/* Каталог: поиск, фильтры, карточка товара, заявка (localStorage).
   Данные берутся из products.js, общие помощники (timg, badge) — из app.js. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PAGE = 24, KEY = 'kh';
  const byId = new Map(P.map(p => [p.id, p]));
  const params = new URLSearchParams(location.search);
  const isCat = c => c === 'all' || c === 'ltd' || Object.hasOwn(CATS, c);
  const state = { cat: isCat(params.get('c')) ? params.get('c') : 'all', shown: PAGE };
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const IMG = 'loading="lazy" decoding="async" referrerpolicy="no-referrer"';

  /* ---------- заявка: чтение с проверкой, чтобы мусор в localStorage ничего не ломал ---------- */
  function readCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}'), out = {};
      for (const [id, n] of Object.entries(raw)) {
        const q = Math.min(99, Math.floor(+n));
        if (byId.has(id) && q > 0) out[id] = q;
      }
      return out;
    } catch { return {}; }
  }
  function writeCart(c) {
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* приватный режим */ }
    badge();
  }

  /* ---------- слои (окно товара и панель заявки): фокус, Esc, блокировка прокрутки ---------- */
  const scrim = document.createElement('div'); scrim.className = 'scrim'; document.body.appendChild(scrim);
  let lastFocus = null;
  const focusables = el => [...el.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')].filter(e => !e.disabled && e.offsetParent !== null);
  function openLayer(el, first) {
    if (!el.classList.contains('on')) lastFocus = document.activeElement;
    el.classList.add('on');
    if (el.id === 'cart') scrim.classList.add('on');
    document.documentElement.classList.add('lock');
    const f = el.querySelector(first); if (f) f.focus();
  }
  function closeLayer(el) {
    if (!el.classList.contains('on')) return;
    el.classList.remove('on');
    if (el.id === 'cart') scrim.classList.remove('on');
    if (!document.querySelector('.modal.on,.cart.on')) {
      document.documentElement.classList.remove('lock');
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
      lastFocus = null;
    }
  }
  const closeAll = () => { closeLayer($('#modal')); closeLayer($('#cart')); };

  /* ---------- отрисовка каталога ---------- */
  function syncUrl(q, sc) {
    const u = new URLSearchParams();
    if (state.cat !== 'all') u.set('c', state.cat);
    if (q) u.set('q', q);
    if (sc) u.set('sc', sc);
    try { history.replaceState(null, '', location.pathname + ([...u].length ? '?' + u : '')); } catch { /* file:// */ }
  }
  function render(mode = 'none') {
    const q = $('#q').value.trim(), ql = q.toLowerCase(), sc = $('#sc').value, so = $('#so').value, order = Object.keys(CATS);
    let list = P.filter(p =>
      (state.cat === 'all' || (state.cat === 'ltd' ? /Limited/.test(p.n) : p.c === state.cat)) &&
      (!sc || p.s === sc) && (!ql || (p.n + p.id + p.s).toLowerCase().includes(ql)));
    list.sort((a, b) => so === 'i' ? a.id - b.id : so === 'n' ? a.n.localeCompare(b.n) : order.indexOf(a.c) - order.indexOf(b.c) || a.n.localeCompare(b.n));
    document.querySelectorAll('.chip').forEach(b => { const on = b.dataset.c === state.cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#cnt').textContent = `Найдено позиций: ${list.length}`;
    const more = list.length > state.shown;
    list = list.slice(0, state.shown);
    $('#more').innerHTML = (more ? '<button type="button" class="btn s" data-more>Показать ещё</button> ' : '') +
      (ql || sc || state.cat !== 'all' ? '<button type="button" class="btn s ghost" data-rs>Сбросить фильтры</button>' : '');
    const from = mode === 'all' ? 0 : mode === 'new' ? state.shown - PAGE : Infinity;
    $('#grid').innerHTML = list.map((p, i) => `<div class="card prod${i >= from ? ' fresh' : ''}" style="--i:${(i - from) % 8}"><div class="im" data-o="${p.id}" role="button" tabindex="0" aria-label="Открыть: ${esc(p.n)}"><span class="pill">${esc(PILL(p))}</span><img ${IMG} data-id="${p.id}" src="${timg(p.id)}" alt="${esc(p.n)}"></div><div class="bd"><h3>${esc(p.n)}</h3><div class="meta">${SHORT[p.c]} · №&nbsp;${p.id}</div><div class="row"><button type="button" class="btn s" data-a="${p.id}">В заявку</button></div></div></div>`).join('')
      || '<div class="empty"><b>京</b><h3>Ничего не нашлось</h3><p>Попробуйте другое название, номер или масштаб — или сбросьте фильтры.</p></div>';
    syncUrl(q, sc);
  }
  function openModal(id) {
    const p = byId.get(id); if (!p) return;
    $('#modal').innerHTML = `<div class="mb" role="dialog" aria-modal="true" aria-label="${esc(p.n)}"><div class="im"><img referrerpolicy="no-referrer" data-id="${id}" src="${timg(id)}" alt="${esc(p.n)}"></div><div class="bd"><span class="tag">${CATS[p.c]}</span><h2 style="font-size:26px">${esc(p.n)}</h2><p class="meta">Масштаб: <b>${p.s}</b><br>Артикул Tamiya: <b>${id}</b></p><div class="row"><button type="button" class="btn s" data-a="${id}">В заявку</button><a class="btn s ghost" target="_blank" rel="noopener" href="https://www.tamiya.com/english/products/${id}/index.html">На сайте Tamiya</a></div></div><button type="button" class="ibtn x" data-x aria-label="Закрыть">${X}</button></div>`;
    openLayer($('#modal'), '[data-a]');
  }
  let cartText = '';
  function renderCart() {
    const c = readCart(), ids = Object.keys(c);
    cartText = ids.map(id => `${byId.get(id).n} (№ ${id}) — ${c[id]} шт.`).join('\n');
    $('#cart').innerHTML = '<div class="hd"><h3>Заявка</h3><button type="button" class="ibtn" data-cl aria-label="Закрыть заявку">' + X + '</button></div>' +
      (ids.length
        ? ids.map(id => { const p = byId.get(id); return `<div class="ci"><span>${esc(p.n)}<br><small>№ ${id} · ${p.s}</small></span><span class="row"><button type="button" data-m="${id}" aria-label="Убрать одну штуку">−</button>${c[id]}<button type="button" data-a="${id}" aria-label="Добавить ещё">+</button></span></div>`; }).join('') +
          '<div class="acts"><a class="btn s" id="snd" href="#">Отправить на почту</a><button type="button" class="btn s ghost" data-cp>Копировать</button><button type="button" class="btn s ghost" data-ec>Очистить</button></div>'
        : '<p style="margin-top:16px">Список пуст. Добавьте модели из каталога.</p>');
    const a = $('#snd');
    if (a) a.href = 'mailto:info@kyoto-hobby.ru?subject=' + encodeURIComponent('Заявка на модели') + '&body=' + encodeURIComponent('Здравствуйте! Интересуют модели:\n' + cartText);
  }

  /* ---------- события ---------- */
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-more],[data-rs],[data-c],[data-a],[data-m],[data-o],[data-x],[data-cl],[data-cp],[data-ec]');
    if (!d) {
      if (e.target.id === 'modal') closeLayer($('#modal'));
      if (!e.target.closest('#cart,.cartlnk,.toast')) closeLayer($('#cart'));
      return;
    }
    const D = d.dataset;
    if (D.c) { state.cat = D.c; state.shown = PAGE; render('all'); d.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }
    if (D.more !== undefined) { state.shown += PAGE; render('new'); }
    if (D.rs !== undefined) { state.cat = 'all'; state.shown = PAGE; $('#q').value = ''; $('#sc').value = ''; render('all'); }
    if (D.o) openModal(D.o);
    if (D.x !== undefined) closeLayer($('#modal'));
    if (D.a) {
      const c = readCart(); c[D.a] = Math.min(99, (c[D.a] || 0) + 1);
      writeCart(c); renderCart();
      if (!d.closest('#cart')) {                         // из каталога — не перекрываем экран панелью, а мягко сообщаем
        closeLayer($('#modal'));
        toast(`${byId.get(D.a).n} — в заявке (${c[D.a]})`, 'Открыть', () => { renderCart(); openLayer($('#cart'), '[data-cl]'); });
      }
    }
    if (D.m) { const c = readCart(); if (--c[D.m] < 1) delete c[D.m]; writeCart(c); renderCart(); }
    if (D.ec !== undefined) { writeCart({}); renderCart(); }
    if (D.cl !== undefined) closeLayer($('#cart'));
    if (D.cp !== undefined) {
      const done = () => { d.textContent = 'Скопировано ✓'; };
      (navigator.clipboard ? navigator.clipboard.writeText(cartText) : Promise.reject()).then(done, () => { d.textContent = 'Выделите и скопируйте вручную'; });
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAll();
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && !document.querySelector('.modal.on,.cart.on')) { e.preventDefault(); $('#q').focus(); $('#q').select(); }
    if (e.key === 'Escape' && document.activeElement === $('#q') && $('#q').value) { $('#q').value = ''; state.shown = PAGE; render(); }
    const open = document.querySelector('.modal.on .mb,.cart.on');
    if (e.key === 'Tab' && open) {                      // «ловушка» фокуса внутри открытого слоя
      const f = focusables(open); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.im[data-o]')) { e.preventDefault(); openModal(e.target.dataset.o); }
  });
  ['q', 'sc', 'so'].forEach(i => $('#' + i).addEventListener('input', () => { state.shown = PAGE; render(); }));

  addEventListener('storage', e => { if (e.key === 'kh') renderCart(); });

  /* ---------- старт ---------- */
  $('#chips').innerHTML = [['all', 'Все'], ...Object.entries(SHORT), ['ltd', 'Лимитированные']].map(([k, v]) => `<button type="button" class="chip" data-c="${k}" aria-pressed="false">${v}<span class="cn">${k === 'all' ? P.length : k === 'ltd' ? P.filter(p => /Limited/.test(p.n)).length : P.filter(p => p.c === k).length}</span></button>`).join('');
  $('#sc').innerHTML = '<option value="">Все масштабы</option>' + [...new Set(P.map(p => p.s).filter(s => s !== '—'))].map(s => `<option>${s}</option>`).join('');
  if (params.get('q')) $('#q').value = params.get('q').slice(0, 60);
  if ([...$('#sc').options].some(o => o.value === params.get('sc'))) $('#sc').value = params.get('sc');
  writeCart(readCart());                                  // чистим устаревшие позиции
  render('all'); renderCart();
  $('.cartlnk').addEventListener('click', e => { e.preventDefault(); renderCart(); openLayer($('#cart'), '[data-cl]'); });
  if (params.get('cart')) openLayer($('#cart'), '[data-cl]');
})();
