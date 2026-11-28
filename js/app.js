/* =========================================================
   Ahorro+ · app.js — interfaz (todas las acciones usan la API)
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const D = window.AHORRO_DATA;
  const money = (n) => '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const catName = (id) => (D.categories.find((c) => c.id === id) || {}).name || '';
  const localISO = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fmtDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  const photo = (name, id, w) => 'src="assets/img/fotos/' + name + '.jpg" data-remote="https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=' + (w || 900) + '&q=78" onerror="imgFallback(this)"';

  /* ---------- Toast ---------- */
  let tt;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800); }
  async function safe(fn) { try { return await fn(); } catch (e) { toast('⚠️ ' + e.message); throw e; } }

  /* ---------- Encabezado: puntos y carrito ---------- */
  let cache = { cart: null, rewards: null };
  async function refreshHeader() {
    const [cart, rw] = await Promise.all([API.get('/api/cart'), API.get('/api/rewards')]);
    cache.cart = cart; cache.rewards = rw;
    $('#cartCount').textContent = cart.count; $('#cartCount').classList.toggle('show', cart.count > 0);
    $('#hdrPoints').textContent = rw.points.toLocaleString('es-MX');
    $('#homePoints').textContent = rw.points.toLocaleString('es-MX');
    const pct = rw.nextTier ? Math.min(100, (rw.lifetime - rw.tier.min) / (rw.nextTier.min - rw.tier.min) * 100) : 100;
    $('#homeTierBar').style.width = pct + '%';
    $('#homeTierTxt').textContent = 'Nivel ' + rw.tier.name + (rw.nextTier ? ' · ' + (rw.nextTier.min - rw.lifetime) + ' pts para ' + rw.nextTier.name : '');
    $('#apiStatus').textContent = 'API: ' + (API.mode === 'demo' ? 'modo demo (navegador)' : 'servidor ' + API.base);
  }

  /* ---------- Tarjeta de producto ---------- */
  function card(p) {
    return '<article class="pc">' +
      '<div class="pc-img" data-product="' + p.id + '" role="button" tabindex="0" aria-label="Ver ' + esc(p.name) + '"><img src="' + p.img + '" alt="' + esc(p.name + ' ' + p.presentation) + '" loading="lazy">' +
      (p.off ? '<span class="tag">−' + p.off + '%</span>' : '') + (p.rx ? '<span class="tag rx">Receta</span>' : '') + '</div>' +
      '<div class="pc-body"><span class="pc-cat">' + esc(catName(p.cat)) + '</span>' +
      '<h3 class="pc-name" data-product="' + p.id + '">' + esc(p.name) + '</h3><span class="pc-pres">' + esc(p.presentation) + '</span>' +
      '<div class="pc-price"><span class="price">' + money(p.price) + '</span>' + (p.old ? '<span class="old">' + money(p.old) + '</span><span class="save">Ahorras ' + money(p.old - p.price) + '</span>' : '') + '</div>' +
      '<div class="pc-actions"><button class="btn btn-red btn-sm" data-add="' + p.id + '">Agregar</button><button class="btn btn-ghost btn-sm" data-product="' + p.id + '" aria-label="Detalles de ' + esc(p.name) + '">Ver</button></div></div></article>';
  }
  async function addToCart(id, qty) {
    const p = D.products.find((x) => x.id === id);
    await safe(() => API.post('/api/cart/items', { productId: id, qty: qty || 1 }));
    await refreshHeader();
    const b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    toast('🛒 ' + p.name + ' agregado' + (p.rx ? ' · requiere receta' : ''));
    if ($('#cart').classList.contains('open')) renderCart();
  }

  /* ---------- Modal genérico ---------- */
  let lastFocus = null, modalTimer = null;
  function openModal(html, small) {
    lastFocus = document.activeElement;
    const m = $('#modal'), box = $('#modalBox');
    box.className = 'modal-box' + (small ? ' sm' : '');
    box.innerHTML = '<button class="icon-btn modal-x" data-close-modal aria-label="Cerrar">✕</button>' + html;
    m.hidden = false; document.body.style.overflow = 'hidden';
    setTimeout(() => box.focus(), 30);
  }
  function closeModal() {
    clearInterval(modalTimer);
    $('#modal').hidden = true; document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  /* ---------- Detalle de producto ---------- */
  async function openProduct(id) {
    const p = await safe(() => API.get('/api/products/' + id));
    let qty = 1;
    const related = D.products.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 3);
    openModal('<div class="pd"><div class="pd-img"><img src="' + p.img + '" alt="' + esc(p.name) + '"></div><div class="pd-info">' +
      '<span class="pc-cat">' + esc(catName(p.cat)) + '</span><h2 id="modalTitle">' + esc(p.name) + '</h2><span class="pc-pres">' + esc(p.presentation) + '</span>' +
      '<div class="pc-price"><span class="price">' + money(p.price) + '</span>' + (p.old ? '<span class="old">' + money(p.old) + '</span><span class="save">−' + p.off + '%</span>' : '') + '</div>' +
      '<p>' + esc(p.desc) + '</p>' +
      (p.rx ? '<div class="rx-box">⚠️ <b>Requiere receta médica.</b> Se verificará al entregar o recoger tu pedido.</div>' : '') +
      '<div class="pd-actions"><div class="qty" aria-label="Cantidad"><button data-q="-1" aria-label="Menos">−</button><span id="pdQty">1</span><button data-q="1" aria-label="Más">+</button></div>' +
      '<button class="btn btn-red" id="pdAdd" style="flex:1">Agregar al carrito</button></div>' +
      '<p class="disc">🛵 Entrega express en 45–60 min · ⭐ Ganas ' + Math.floor(p.price / 10) + ' puntos · Precio simulado</p>' +
      (related.length ? '<p class="disc" style="margin-top:10px"><b>También te puede interesar:</b> ' + related.map((r) => '<a href="#" class="link" data-product="' + r.id + '">' + esc(r.name) + '</a>').join(' · ') + '</p>' : '') +
      '</div></div>');
    $$('#modalBox [data-q]').forEach((b) => b.addEventListener('click', () => { qty = Math.max(1, Math.min(10, qty + +b.dataset.q)); $('#pdQty').textContent = qty; }));
    $('#pdAdd').addEventListener('click', async () => { await addToCart(p.id, qty); closeModal(); });
  }

  /* ---------- Router ---------- */
  const VIEWS = ['inicio', 'tienda', 'citas', 'promociones', 'recompensas', 'perfil', 'aviso', 'terminos'];
  async function route() {
    const h = (location.hash || '#inicio').slice(1);
    const [view, sub] = h.split('/');
    const v = VIEWS.includes(view) ? view : 'inicio';
    $$('.view').forEach((s) => { s.hidden = s.dataset.view !== v; });
    $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === v));
    $('#nav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false');
    document.title = { inicio: 'Ahorro+ · Tu bienestar, todo en un solo lugar', tienda: 'Tienda · Ahorro+', citas: 'Citas médicas · Ahorro+', promociones: 'Promociones · Ahorro+', recompensas: 'Recompensas · Ahorro+', perfil: 'Mi perfil · Ahorro+', aviso: 'Aviso de privacidad · Ahorro+', terminos: 'Términos de uso · Ahorro+' }[v];
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    if (v === 'inicio') renderHome();
    if (v === 'tienda') { if (sub === 'ofertas') { shop.offers = true; shop.cat = ''; } else if (sub && sub.startsWith('q=')) { shop.q = decodeURIComponent(sub.slice(2)); shop.cat = ''; } else { shop.cat = sub && D.categories.find((c) => c.id === sub) ? sub : ''; } renderShop(); }
    if (v === 'citas') { if (sub && D.services.find((s) => s.id === sub)) { appt = { step: 1, serviceId: sub }; if (sub === 'teleconsulta') { appt.branchId = 'online'; appt.step = 2; } } renderAppt(); }
    if (v === 'promociones') renderPromos();
    if (v === 'recompensas') renderRewards();
    if (v === 'perfil') renderProfile(sub || 'datos');
  }

  /* ---------- Inicio ---------- */
  let promoIdx = 0, promoTimer = null;
  function promoAction(a) {
    if (a.type === 'category') location.hash = '#tienda/' + a.value;
    if (a.type === 'service') location.hash = '#citas/' + a.value;
    if (a.type === 'coupon') { copyCode(a.value); }
  }
  function renderHome() {
    const promos = D.promotions;
    $('#promoTrack').innerHTML = promos.map((p, i) => '<div class="slide" style="background:linear-gradient(120deg,' + p.color + ',' + p.color + 'dd)" role="group" aria-label="' + (i + 1) + ' de ' + promos.length + '"><div><small>Promoción</small><h3>' + esc(p.title) + '</h3><p>' + esc(p.subtitle) + '</p><button class="btn btn-white" data-promo="' + p.id + '">' + (p.action.type === 'coupon' ? 'Copiar cupón ' + p.action.value : p.action.type === 'service' ? 'Agendar ahora' : 'Ver productos') + '</button></div><img src="' + p.img + '" alt=""></div>').join('');
    $('#promoDots').innerHTML = promos.map((p, i) => '<button aria-label="Ir a promoción ' + (i + 1) + '" data-dot="' + i + '"></button>').join('');
    goPromo(promoIdx);
    clearInterval(promoTimer); promoTimer = setInterval(() => { if (!document.hidden && !$('[data-view="inicio"]').hidden) goPromo(promoIdx + 1); }, 6000);
    $('#homeCats').innerHTML = D.categories.map((c) => '<a class="cat" href="#tienda/' + c.id + '"><span>' + c.icon + '</span><b>' + esc(c.name) + '</b><small>' + D.products.filter((p) => p.cat === c.id).length + ' productos</small></a>').join('');
    API.get('/api/products?offers=1&sort=discount').then((r) => { $('#homeFeatured').innerHTML = r.products.slice(0, 8).map(card).join(''); });
    $('#homeServices').innerHTML = D.services.map((s) => '<a href="#citas/' + s.id + '"><span>' + s.icon + '</span><div><b>' + esc(s.name) + '</b><small>' + (s.price ? money(s.price) : 'Gratis') + ' · ' + s.mode + '</small></div></a>').join('');
  }
  function goPromo(i) {
    const n = D.promotions.length; promoIdx = (i + n) % n;
    $('#promoTrack').style.transform = 'translateX(' + (-promoIdx * 100) + '%)';
    $$('#promoDots button').forEach((b, k) => b.classList.toggle('on', k === promoIdx));
  }
  $('#promoPrev').addEventListener('click', () => goPromo(promoIdx - 1));
  $('#promoNext').addEventListener('click', () => goPromo(promoIdx + 1));
  $('#promoDots').addEventListener('click', (e) => { const b = e.target.closest('[data-dot]'); if (b) goPromo(+b.dataset.dot); });

  /* ---------- Tienda ---------- */
  const shop = { cat: '', q: '', sort: '', offers: false, norx: false };
  async function renderShop() {
    const c = D.categories.find((x) => x.id === shop.cat);
    $('#shopTitle').textContent = shop.q ? 'Resultados para “' + shop.q + '”' : c ? c.name : shop.offers ? 'Ofertas' : 'Tienda';
    $('#shopDesc').textContent = c ? c.desc : 'Todo para tu salud y bienestar. Precios simulados.';
    $('#crumbCat').textContent = c ? c.name : 'Tienda';
    const catsHTML = (cls) => ['<button data-cat="" class="' + (!shop.cat ? 'on' : '') + '">Todo <small>' + D.products.length + '</small></button>']
      .concat(D.categories.map((x) => '<button data-cat="' + x.id + '" class="' + (shop.cat === x.id ? 'on' : '') + '">' + x.icon + ' ' + esc(x.name) + ' <small>' + D.products.filter((p) => p.cat === x.id).length + '</small></button>')).join('');
    $('#fCats').innerHTML = catsHTML(); $('#catPills').innerHTML = catsHTML();
    $('#fOffers').checked = shop.offers; $('#fNoRx').checked = shop.norx; $('#shopSort').value = shop.sort;
    const qs = new URLSearchParams();
    if (shop.cat) qs.set('category', shop.cat); if (shop.q) qs.set('q', shop.q); if (shop.sort) qs.set('sort', shop.sort);
    if (shop.offers) qs.set('offers', '1'); if (shop.norx) qs.set('rx', '0');
    const r = await API.get('/api/products?' + qs.toString());
    $('#shopCount').textContent = r.total + (r.total === 1 ? ' producto' : ' productos') + (shop.q ? ' · ' : '');
    if (shop.q) $('#shopCount').insertAdjacentHTML('beforeend', '<button class="link" id="clearQ">Quitar búsqueda ✕</button>');
    $('#shopGrid').innerHTML = r.total ? r.products.map(card).join('') : '<div class="empty"><span>🔎</span><p>No encontramos productos con esos filtros.</p><button class="btn btn-ghost btn-sm" id="resetShop">Ver todo</button></div>';
  }
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-cat]');
    if (c && c.closest('.view[data-view="tienda"]')) { shop.cat = c.dataset.cat; shop.q = ''; location.hash = shop.cat ? '#tienda/' + shop.cat : '#tienda'; if (location.hash === '#tienda' || location.hash === '#tienda/' + shop.cat) renderShop(); }
    if (e.target.id === 'clearQ' || e.target.id === 'resetShop') { shop.q = ''; shop.cat = ''; shop.offers = false; shop.norx = false; $('#searchInput').value = ''; location.hash = '#tienda'; renderShop(); }
  });
  $('#fOffers').addEventListener('change', (e) => { shop.offers = e.target.checked; renderShop(); });
  $('#fNoRx').addEventListener('change', (e) => { shop.norx = e.target.checked; renderShop(); });
  $('#shopSort').addEventListener('change', (e) => { shop.sort = e.target.value; renderShop(); });

  /* ---------- Buscador con sugerencias ---------- */
  let sugIdx = -1;
  $('#searchInput').addEventListener('input', async (e) => {
    const q = e.target.value.trim(); const box = $('#suggest');
    if (q.length < 2) { box.classList.remove('show'); return; }
    const r = await API.get('/api/products?q=' + encodeURIComponent(q));
    sugIdx = -1;
    box.innerHTML = r.products.slice(0, 5).map((p) => '<button type="button" data-product="' + p.id + '"><img src="' + p.img + '" alt=""><div><b>' + esc(p.name) + '</b><small>' + esc(p.presentation) + ' · ' + money(p.price) + '</small></div></button>').join('') || '<p style="padding:12px 14px;color:var(--muted)">Sin resultados. Pregúntale a Ahorri 🤖</p>';
    box.classList.add('show');
  });
  $('#searchInput').addEventListener('keydown', (e) => {
    const items = $$('#suggest button');
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((b, i) => b.classList.toggle('on', i === sugIdx)); }
    if (e.key === 'Enter' && sugIdx >= 0) { e.preventDefault(); items[sugIdx].click(); }
    if (e.key === 'Escape') $('#suggest').classList.remove('show');
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) $('#suggest').classList.remove('show'); });
  $('#searchForm').addEventListener('submit', (e) => {
    e.preventDefault(); const q = $('#searchInput').value.trim(); $('#suggest').classList.remove('show');
    if (!q) return; shop.q = q; shop.cat = ''; shop.offers = false;
    if (location.hash === '#tienda') renderShop(); else location.hash = '#tienda';
  });

  /* ---------- Carrito ---------- */
  let cartCoupon = '';
  async function renderCart() {
    const c = await API.get('/api/cart'); cache.cart = c;
    if (!c.count) {
      $('#cartBody').innerHTML = '<div class="empty"><span>🛒</span><p>Tu carrito está vacío.</p><a href="#tienda" class="btn btn-red btn-sm" data-close>Ir a la tienda</a></div>';
      $('#cartFoot').innerHTML = ''; return;
    }
    const q = await API.post('/api/checkout/quote', { deliveryId: 'express', coupon: cartCoupon || undefined });
    const freeLeft = 399 - c.subtotal;
    $('#cartBody').innerHTML = '<div class="ship-hint" style="--w:' + Math.min(100, c.subtotal / 399 * 100) + '%">' + (freeLeft > 0 ? 'Te faltan <b>' + money(freeLeft) + '</b> para envío programado gratis' : '🎉 Tienes envío programado <b>gratis</b>') + '<i></i></div>' +
      c.items.map((i) => '<div class="ci"><img src="' + i.product.img + '" alt="" data-product="' + i.productId + '" style="cursor:pointer"><div><b>' + esc(i.product.name) + '</b><small>' + esc(i.product.presentation) + (i.product.rx ? ' · <b style="color:var(--navy)">Requiere receta</b>' : '') + '</small>' +
        '<div class="qty"><button data-cq="' + i.productId + '" data-d="-1" aria-label="Menos">−</button><span>' + i.qty + '</span><button data-cq="' + i.productId + '" data-d="1" aria-label="Más">+</button></div><button class="rm" data-rm="' + i.productId + '">Quitar</button></div>' +
        '<div class="ci-p">' + money(i.line) + (i.saved ? '<s>' + money(i.line + i.saved) + '</s>' : '') + '</div></div>').join('');
    $('#cartFoot').innerHTML = '<form class="coupon-row" id="cartCouponForm" style="display:flex;gap:8px;margin-bottom:8px"><label for="cartCoupon" class="sr-only">Cupón</label><input class="input" id="cartCoupon" placeholder="Cupón (ej. BIENVENIDA15)" value="' + esc(cartCoupon) + '" style="text-transform:uppercase"><button class="btn btn-ghost btn-sm">Aplicar</button></form>' +
      (q.coupon && !q.coupon.valid && cartCoupon ? '<p class="err">' + esc(q.coupon.message) + '</p>' : q.coupon && q.coupon.valid ? '<p class="fine" style="color:var(--green);font-weight:700">✓ ' + esc(q.coupon.label) + '</p>' : '') +
      '<div class="totals"><div><span>Subtotal</span><b>' + money(q.subtotal) + '</b></div>' + (c.savings ? '<div class="g"><span>Ahorro en ofertas</span><span>−' + money(c.savings) + '</span></div>' : '') +
      (q.discount ? '<div class="g"><span>Cupón</span><span>−' + money(q.discount) + '</span></div>' : '') + '<div><span>Envío express</span><span>' + (q.shipping ? money(q.shipping) : 'Gratis') + '</span></div>' +
      '<div class="t"><span>Total estimado</span><span>' + money(q.total) + '</span></div><p class="fine">Ganas ' + q.pointsToEarn + ' puntos · Puedes cambiar el tipo de entrega al pagar.</p></div>' +
      '<button class="btn btn-red btn-block btn-lg" id="goCheckout" style="margin-top:12px">Continuar con el pedido</button>';
  }
  function openCart() { $('#cart').classList.add('open'); $('#cart').setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; renderCart(); setTimeout(() => $('#cart').focus(), 50); }
  function closeCart() { $('#cart').classList.remove('open'); $('#cart').setAttribute('aria-hidden', 'true'); $('#scrim').hidden = true; }
  $('#cartBtn').addEventListener('click', openCart);
  $('#scrim').addEventListener('click', closeCart);
  $('#cart').addEventListener('click', async (e) => {
    if (e.target.closest('[data-close]')) return closeCart();
    const q = e.target.closest('[data-cq]'), r = e.target.closest('[data-rm]');
    if (q) { const line = cache.cart.items.find((i) => i.productId === q.dataset.cq); await API.patch('/api/cart/items/' + q.dataset.cq, { qty: line.qty + +q.dataset.d }); await renderCart(); refreshHeader(); }
    if (r) { await API.del('/api/cart/items/' + r.dataset.rm); toast('Producto eliminado'); await renderCart(); refreshHeader(); }
    if (e.target.id === 'goCheckout') { closeCart(); openCheckout(); }
  });
  $('#cart').addEventListener('submit', (e) => { if (e.target.id === 'cartCouponForm') { e.preventDefault(); cartCoupon = $('#cartCoupon').value.trim().toUpperCase(); renderCart(); } });

  /* ---------- Checkout (pedido a domicilio simulado) ---------- */
  let co = {};
  async function openCheckout() {
    const [cart, profile, rw] = await Promise.all([API.get('/api/cart'), API.get('/api/profile'), API.get('/api/rewards')]);
    if (!cart.count) return toast('Tu carrito está vacío');
    co = { step: 1, deliveryId: 'express', paymentId: 'efectivo', branchId: D.branches[0].id, coupon: cartCoupon, rxConfirm: false, saveAddress: true,
      address: { name: profile.name, street: profile.address.street, zip: profile.address.zip, city: profile.address.city, phone: profile.phone, notes: '' }, cart, wallet: rw.wallet.filter((w) => !w.used && w.kind !== 'service') };
    renderCheckout();
  }
  async function renderCheckout(errMsg) {
    const q = await API.post('/api/checkout/quote', { deliveryId: co.deliveryId, coupon: co.coupon || undefined });
    const a = co.address;
    let body = '';
    if (co.step === 1) {
      body = '<h2 id="modalTitle">¿Cómo quieres recibirlo?</h2><p>Paso 1 de 2 · Entrega</p><div class="opts">' +
        D.delivery.map((d) => '<button class="opt' + (co.deliveryId === d.id ? ' on' : '') + '" data-del="' + d.id + '"><span>' + d.icon + '</span><div><b>' + d.name + '</b><small>' + d.eta + '</small><small class="p">' + (d.price ? money(d.price) : 'Gratis') + (d.freeFrom ? ' · gratis desde ' + money(d.freeFrom) : '') + '</small></div></button>').join('') + '</div>' +
        (co.deliveryId === 'sucursal'
          ? '<div class="field" style="margin-top:16px"><label for="coBranch">Sucursal</label><select id="coBranch">' + D.branches.map((b) => '<option value="' + b.id + '"' + (b.id === co.branchId ? ' selected' : '') + '>' + esc(b.name) + ' — ' + esc(b.hours) + '</option>').join('') + '</select></div>'
          : '<div class="form" style="margin-top:16px">' +
            '<div class="field"><label for="coName">Nombre completo</label><input class="input" id="coName" value="' + esc(a.name) + '" autocomplete="name" required></div>' +
            '<div class="field"><label for="coPhone">Teléfono (10 dígitos)</label><input class="input" id="coPhone" value="' + esc(a.phone) + '" inputmode="numeric" autocomplete="tel" maxlength="14" required></div>' +
            '<div class="field full"><label for="coStreet">Calle y número</label><input class="input" id="coStreet" value="' + esc(a.street) + '" autocomplete="street-address" required></div>' +
            '<div class="field"><label for="coZip">Código postal</label><input class="input" id="coZip" value="' + esc(a.zip) + '" inputmode="numeric" maxlength="5" autocomplete="postal-code" required></div>' +
            '<div class="field"><label for="coCity">Alcaldía / municipio</label><input class="input" id="coCity" value="' + esc(a.city) + '"></div>' +
            '<div class="field full"><label for="coNotes">Indicaciones (opcional)</label><input class="input" id="coNotes" value="' + esc(a.notes) + '" placeholder="Ej.: tocar el timbre 2"></div>' +
            (co.deliveryId === 'programado' ? '<div class="field full"><label for="coSlot">Horario de entrega</label><select id="coSlot">' + ['13:00–15:00', '15:00–17:00', '17:00–19:00', '19:00–21:00'].map((s) => '<option' + (co.slot === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>' : '') +
            '<label class="check full"><input type="checkbox" id="coSave"' + (co.saveAddress ? ' checked' : '') + '> Guardar esta dirección en mi perfil</label></div>') +
        '<p class="err" id="coErr">' + (errMsg ? esc(errMsg) : '') + '</p><div class="step-foot"><button class="btn btn-ghost" data-close-modal>Cancelar</button><button class="btn btn-red" id="coNext">Continuar a pago →</button></div>';
    } else {
      body = '<h2 id="modalTitle">Pago y confirmación</h2><p>Paso 2 de 2 · Este prototipo no solicita ni guarda datos de tarjeta.</p>' +
        '<div class="opts">' + D.payments.filter((p) => co.deliveryId === 'sucursal' || p.id !== 'sucursal').map((p) => '<button class="opt' + (co.paymentId === p.id ? ' on' : '') + '" data-pay="' + p.id + '"><span>' + (p.id === 'efectivo' ? '💵' : p.id === 'terminal' ? '💳' : '🏪') + '</span><div><b>' + p.name + '</b><small>Simulado</small></div></button>').join('') + '</div>' +
        '<div class="field" style="margin-top:16px"><label for="coCoupon">Cupón o recompensa</label><div style="display:flex;gap:8px"><input class="input" id="coCoupon" value="' + esc(co.coupon || '') + '" placeholder="BIENVENIDA15, AHORRO10, ENVIOGRATIS…" style="text-transform:uppercase"><button class="btn btn-ghost btn-sm" id="coApply">Aplicar</button></div>' +
        (co.wallet.length ? '<small>De tu monedero: ' + co.wallet.map((w) => '<button class="link" data-wallet="' + w.code + '">' + esc(w.name) + '</button>').join(' · ') + '</small>' : '') +
        (q.coupon && co.coupon ? (q.coupon.valid ? '<p class="fine" style="color:var(--green);font-weight:700">✓ ' + esc(q.coupon.label) + '</p>' : '<p class="err">' + esc(q.coupon.message) + '</p>') : '') + '</div>' +
        (co.cart.rxRequired ? '<label class="check rx-box" style="margin-top:14px"><input type="checkbox" id="coRx"' + (co.rxConfirm ? ' checked' : '') + '> Confirmo que cuento con <b>receta médica vigente</b> y la mostraré al recibir.</label>' : '') +
        '<div class="summary"><div><span>Productos (' + q.count + ')</span><span>' + money(q.subtotal) + '</span></div>' + (q.discount ? '<div style="color:var(--green)"><span>Descuento</span><span>−' + money(q.discount) + '</span></div>' : '') +
        '<div><span>' + esc(q.delivery.name) + '</span><span>' + (q.shipping ? money(q.shipping) : 'Gratis') + '</span></div><div class="t"><span>Total</span><span>' + money(q.total) + '</span></div>' +
        '<div style="color:#8a6200"><span>Puntos que ganarás</span><span>+' + q.pointsToEarn + '</span></div></div>' +
        '<p class="err" id="coErr">' + (errMsg ? esc(errMsg) : '') + '</p><div class="step-foot"><button class="btn btn-ghost" id="coBack">← Atrás</button><button class="btn btn-red btn-lg" id="coPlace">Confirmar pedido · ' + money(q.total) + '</button></div>';
    }
    openModal('<div class="mpad">' + body + '</div>', true);
    wireCheckout();
  }
  function readAddress() {
    if (!$('#coName')) return;
    co.address = { name: $('#coName').value.trim(), phone: $('#coPhone').value.replace(/\D/g, ''), street: $('#coStreet').value.trim(), zip: $('#coZip').value.trim(), city: $('#coCity').value.trim(), notes: $('#coNotes').value.trim() };
    co.saveAddress = $('#coSave').checked;
    if ($('#coSlot')) co.slot = $('#coSlot').value;
  }
  function wireCheckout() {
    $$('#modalBox [data-del]').forEach((b) => b.addEventListener('click', () => { readAddress(); co.deliveryId = b.dataset.del; if (co.deliveryId !== 'sucursal' && co.paymentId === 'sucursal') co.paymentId = 'efectivo'; renderCheckout(); }));
    $$('#modalBox [data-pay]').forEach((b) => b.addEventListener('click', () => { co.paymentId = b.dataset.pay; renderCheckout(); }));
    $$('#modalBox [data-wallet]').forEach((b) => b.addEventListener('click', () => { co.coupon = b.dataset.wallet; renderCheckout(); }));
    if ($('#coBranch')) $('#coBranch').addEventListener('change', (e) => { co.branchId = e.target.value; });
    if ($('#coRx')) $('#coRx').addEventListener('change', (e) => { co.rxConfirm = e.target.checked; });
    if ($('#coApply')) $('#coApply').addEventListener('click', () => { co.coupon = $('#coCoupon').value.trim().toUpperCase(); renderCheckout(); });
    if ($('#coNext')) $('#coNext').addEventListener('click', () => {
      readAddress();
      if (co.deliveryId !== 'sucursal') {
        const a = co.address;
        if (a.name.length < 3) return renderCheckout('Escribe tu nombre completo.');
        if (!/^\d{10}$/.test(a.phone)) return renderCheckout('El teléfono debe tener 10 dígitos.');
        if (a.street.length < 4) return renderCheckout('Escribe calle y número.');
        if (!/^\d{5}$/.test(a.zip)) return renderCheckout('El código postal debe tener 5 dígitos.');
      }
      co.step = 2; renderCheckout();
    });
    if ($('#coBack')) $('#coBack').addEventListener('click', () => { co.step = 1; renderCheckout(); });
    if ($('#coPlace')) $('#coPlace').addEventListener('click', async (e) => {
      if ($('#coCoupon')) co.coupon = $('#coCoupon').value.trim().toUpperCase();
      e.target.disabled = true; e.target.textContent = 'Procesando…';
      try {
        const o = await API.post('/api/orders', { deliveryId: co.deliveryId, paymentId: co.paymentId, branchId: co.branchId, slot: co.slot, coupon: co.coupon || undefined, rxConfirm: co.rxConfirm, address: co.address, saveAddress: co.saveAddress });
        cartCoupon = ''; await refreshHeader(); track(o.id, true);
      } catch (err) { renderCheckout(err.message); }
    });
  }

  /* ---------- Seguimiento de pedido ---------- */
  async function track(id, fresh) {
    const draw = async () => {
      const o = await API.get('/api/orders/' + id);
      const html = '<div class="mpad">' + (fresh ? '<div class="ok-ic">✓</div><h2 id="modalTitle">¡Pedido confirmado!</h2><p>Folio <b>' + o.id + '</b> · ganaste <b>+' + o.pointsEarned + ' puntos</b> ⭐</p>' : '<h2 id="modalTitle">Pedido ' + o.id + '</h2><p>' + new Date(o.createdAt).toLocaleString('es-MX') + '</p>') +
        '<ol class="track">' + o.steps.map((s, i) => '<li class="' + (i < o.stepIndex ? 'done' : i === o.stepIndex ? (o.stepIndex === 3 ? 'done' : 'now') : '') + '"><span>' + s.icon + '</span>' + s.label + '</li>').join('') + '</ol>' +
        '<div class="summary">' + o.items.map((i) => '<div><span>' + esc(i.name) + ' ×' + i.qty + '</span><span>' + money(i.line) + '</span></div>').join('') +
        (o.discount ? '<div style="color:var(--green)"><span>Descuento ' + esc(o.coupon || '') + '</span><span>−' + money(o.discount) + '</span></div>' : '') + '<div><span>' + esc(o.deliveryName) + '</span><span>' + (o.shipping ? money(o.shipping) : 'Gratis') + '</span></div>' +
        '<div class="t"><span>Total · ' + esc(o.paymentName) + '</span><span>' + money(o.total) + '</span></div></div>' +
        '<p class="fine">' + (o.address ? '📍 ' + esc(o.address.street) + ', C.P. ' + esc(o.address.zip) : '🏪 Recoger en ' + esc((D.branches.find((b) => b.id === o.branchId) || {}).name || 'sucursal')) + (o.rxRequired ? ' · Recuerda tener tu receta a la mano.' : '') + '<br>Simulación: el estado avanza automáticamente cada pocos segundos.</p>' +
        '<div class="step-foot"><a href="#perfil/pedidos" class="btn btn-ghost" data-close-modal>Ver mis pedidos</a><button class="btn btn-red" data-close-modal>Listo</button></div></div>';
      if ($('#modal').hidden) openModal(html, true); else { $('#modalBox').innerHTML = '<button class="icon-btn modal-x" data-close-modal aria-label="Cerrar">✕</button>' + html; }
      if (o.stepIndex === 3) clearInterval(modalTimer);
    };
    clearInterval(modalTimer);
    if (!$('#modal').hidden) closeModal();
    await draw();
    modalTimer = setInterval(() => { if ($('#modal').hidden) return clearInterval(modalTimer); draw(); }, 3000);
  }

  /* ---------- Citas ---------- */
  let appt = { step: 1 };
  async function renderAppt(errMsg) {
    $$('#apptStepper li').forEach((li, i) => { li.className = i + 1 < appt.step ? 'done' : i + 1 === appt.step ? 'on' : ''; });
    const svc = D.services.find((s) => s.id === appt.serviceId);
    let html = '';
    if (appt.step === 1) {
      html = '<h2 class="h3">¿Qué servicio necesitas?</h2><div class="opts">' + D.services.map((s) => '<button class="opt' + (appt.serviceId === s.id ? ' on' : '') + '" data-svc="' + s.id + '"><span>' + s.icon + '</span><div><b>' + esc(s.name) + '</b><small>' + esc(s.desc) + '</small><small class="p">' + (s.price ? money(s.price) : 'Gratis') + ' · ' + s.minutes + ' min · ' + s.mode + '</small></div></button>').join('') + '</div>';
    } else if (appt.step === 2) {
      html = '<h2 class="h3">Elige la sucursal</h2><p class="fine" style="margin-bottom:12px">' + esc(svc.name) + '</p><div class="opts">' + D.branches.map((b) => '<button class="opt' + (appt.branchId === b.id ? ' on' : '') + '" data-br="' + b.id + '"><span>🏪</span><div><b>' + esc(b.name) + '</b><small>' + esc(b.city) + '</small><small>' + esc(b.hours) + '</small></div></button>').join('') + '</div>' +
        '<div class="step-foot"><button class="btn btn-ghost" data-back>← Atrás</button></div>';
    } else if (appt.step === 3) {
      const days = []; for (let i = 0; i < 10; i++) { const d = new Date(); d.setDate(d.getDate() + i); days.push(d); }
      appt.date = appt.date || localISO(days[0]);
      const r = await API.get('/api/appointments/slots?serviceId=' + appt.serviceId + '&branchId=' + appt.branchId + '&date=' + appt.date);
      const brName = appt.branchId === 'online' ? 'En línea (videollamada)' : D.branches.find((b) => b.id === appt.branchId).name;
      html = '<h2 class="h3">Elige fecha y hora</h2><p class="fine" style="margin-bottom:12px">' + esc(svc.name) + ' · ' + esc(brName) + '</p>' +
        '<div class="days" role="listbox" aria-label="Días">' + days.map((d) => { const iso = localISO(d); return '<button data-day="' + iso + '" class="' + (iso === appt.date ? 'on' : '') + '" aria-selected="' + (iso === appt.date) + '"><small>' + d.toLocaleDateString('es-MX', { weekday: 'short' }) + '</small><b>' + d.getDate() + '</b><small>' + d.toLocaleDateString('es-MX', { month: 'short' }) + '</small></button>'; }).join('') + '</div>' +
        (r.slots.some((s) => s.available) ? '<div class="slots">' + r.slots.map((s) => '<button data-time="' + s.time + '"' + (s.available ? '' : ' disabled aria-label="' + s.time + ' no disponible"') + ' class="' + (appt.time === s.time ? 'on' : '') + '">' + s.time + '</button>').join('') + '</div>' : '<div class="empty"><span>📅</span><p>No hay horarios disponibles este día. Elige otro.</p></div>') +
        '<div class="step-foot"><button class="btn btn-ghost" data-back>← Atrás</button><button class="btn btn-red" id="apNext"' + (appt.time ? '' : ' disabled') + '>Continuar →</button></div>';
    } else {
      const [profile, rw] = await Promise.all([API.get('/api/profile'), API.get('/api/rewards')]);
      const freeCodes = rw.wallet.filter((w) => !w.used && w.kind === 'service' && w.value === appt.serviceId);
      const brName = appt.branchId === 'online' ? 'En línea (videollamada)' : D.branches.find((b) => b.id === appt.branchId).name;
      html = '<h2 class="h3">Datos del paciente</h2><div class="form">' +
        '<div class="field"><label for="apName">Nombre del paciente</label><input class="input" id="apName" value="' + esc(appt.name || profile.name) + '" autocomplete="name" required></div>' +
        '<div class="field"><label for="apPhone">Teléfono (10 dígitos)</label><input class="input" id="apPhone" value="' + esc(appt.phone || profile.phone) + '" inputmode="numeric" maxlength="14"></div>' +
        '<div class="field full"><label for="apReason">Motivo de la consulta (opcional)</label><input class="input" id="apReason" maxlength="200" value="' + esc(appt.reason || '') + '" placeholder="Solo si quieres compartirlo"><small>Es un dato sensible: solo se usa para tu cita y puedes borrarlo cuando quieras.</small></div>' +
        (freeCodes.length ? '<label class="check full"><input type="checkbox" id="apFree"> Usar mi recompensa: <b>' + esc(freeCodes[0].name) + '</b></label>' : '') + '</div>' +
        '<div class="summary"><div><span>Servicio</span><b>' + esc(svc.name) + '</b></div><div><span>Lugar</span><span>' + esc(brName) + '</span></div><div><span>Fecha</span><span style="text-transform:capitalize">' + fmtDate(appt.date) + ' · ' + appt.time + '</span></div><div class="t"><span>Costo (simulado)</span><span>' + (svc.price ? money(svc.price) : 'Gratis') + '</span></div></div>' +
        '<p class="err">' + (errMsg ? esc(errMsg) : '') + '</p><div class="step-foot"><button class="btn btn-ghost" data-back>← Atrás</button><button class="btn btn-red btn-lg" id="apConfirm">Confirmar cita</button></div>';
      appt.freeCode = freeCodes[0] && freeCodes[0].code;
    }
    $('#apptStep').innerHTML = html;
    renderUpcoming();
  }
  async function renderUpcoming() {
    const r = await API.get('/api/appointments');
    const list = r.appointments.filter((a) => a.status === 'confirmada');
    $('#apptUpcoming').innerHTML = list.length ? list.slice(0, 4).map(apptItem).join('') : '<p class="fine">Aún no tienes citas agendadas.</p>';
  }
  function apptItem(a) {
    const s = D.services.find((x) => x.id === a.serviceId) || {};
    return '<div class="appt-item"><div class="ic">' + (s.icon || '📅') + '</div><div><b>' + esc(a.serviceName) + '</b><small style="text-transform:capitalize">' + fmtDate(a.date) + ' · ' + a.time + '</small><small>' + esc(a.branchName) + ' · ' + a.id + '</small>' +
      '<span class="status' + (a.status === 'confirmada' ? '' : ' off') + '">' + a.status + '</span></div>' + (a.status === 'confirmada' ? '<button class="btn btn-danger btn-sm" data-cancel-appt="' + a.id + '">Cancelar</button>' : '') + '</div>';
  }
  $('#apptStep').addEventListener('click', async (e) => {
    const s = e.target.closest('[data-svc]'), b = e.target.closest('[data-br]'), d = e.target.closest('[data-day]'), t = e.target.closest('[data-time]');
    if (s) { appt = { step: s.dataset.svc === 'teleconsulta' ? 3 : 2, serviceId: s.dataset.svc, branchId: s.dataset.svc === 'teleconsulta' ? 'online' : null }; return renderAppt(); }
    if (b) { appt.branchId = b.dataset.br; appt.step = 3; appt.time = null; return renderAppt(); }
    if (d) { appt.date = d.dataset.day; appt.time = null; return renderAppt(); }
    if (t && !t.disabled) { appt.time = t.dataset.time; $$('#apptStep [data-time]').forEach((x) => x.classList.toggle('on', x === t)); $('#apNext').disabled = false; return; }
    if (e.target.closest('[data-back]')) { appt.step = appt.step === 3 && appt.branchId === 'online' ? 1 : appt.step - 1; return renderAppt(); }
    if (e.target.id === 'apNext') { appt.step = 4; return renderAppt(); }
    if (e.target.id === 'apConfirm') {
      appt.name = $('#apName').value.trim(); appt.phone = $('#apPhone').value.replace(/\D/g, ''); appt.reason = $('#apReason').value.trim();
      if (appt.name.length < 3) return renderAppt('Escribe el nombre del paciente.');
      if (appt.phone && !/^\d{10}$/.test(appt.phone)) return renderAppt('El teléfono debe tener 10 dígitos.');
      e.target.disabled = true;
      try {
        const a = await API.post('/api/appointments', { serviceId: appt.serviceId, branchId: appt.branchId, date: appt.date, time: appt.time, patient: { name: appt.name, phone: appt.phone }, reason: appt.reason, walletCode: $('#apFree') && $('#apFree').checked ? appt.freeCode : undefined });
        await refreshHeader();
        openModal('<div class="mpad"><div class="ok-ic">✓</div><h2 id="modalTitle">¡Cita confirmada!</h2><p>Folio <b>' + a.id + '</b> · ganaste <b>+20 puntos</b> ⭐</p><div class="summary"><div><span>Servicio</span><b>' + esc(a.serviceName) + '</b></div><div><span>Lugar</span><span>' + esc(a.branchName) + '</span></div><div><span>Fecha</span><span style="text-transform:capitalize">' + fmtDate(a.date) + ' · ' + a.time + '</span></div><div class="t"><span>Costo</span><span>' + (a.price ? money(a.price) : 'Gratis') + '</span></div></div><p class="fine">Llega 10 minutos antes. Si no puedes asistir, cancélala desde Mi perfil. Cita simulada.</p><div class="step-foot"><a href="#perfil/citas" class="btn btn-ghost" data-close-modal>Ver mis citas</a><button class="btn btn-red" data-close-modal>Listo</button></div></div>', true);
        appt = { step: 1 }; renderAppt();
      } catch (err) { e.target.disabled = false; if (err.status === 409) { appt.step = 3; appt.time = null; } renderAppt(err.message); }
    }
  });
  document.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-cancel-appt]');
    if (!c) return;
    if (!confirm('¿Cancelar esta cita?')) return;
    await API.del('/api/appointments/' + c.dataset.cancelAppt);
    toast('Cita cancelada'); renderUpcoming();
    if (!$('[data-view="perfil"]').hidden) renderProfile('citas');
  });

  /* ---------- Promociones ---------- */
  function copyCode(code) {
    const done = () => toast('📋 Cupón ' + code + ' copiado. Aplícalo en tu carrito.');
    cartCoupon = code;
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code).then(done, done); else done();
  }
  async function renderPromos() {
    const r = await API.get('/api/promotions');
    $('#promoGrid').innerHTML = r.promotions.map((p) => '<div class="promo-card" style="background:linear-gradient(120deg,' + p.color + ',' + p.color + 'cc)"><div><h3>' + esc(p.title) + '</h3><p>' + esc(p.subtitle) + '</p><button class="btn btn-white btn-sm" data-promo="' + p.id + '">' + (p.action.type === 'coupon' ? 'Copiar ' + p.action.value : p.action.type === 'service' ? 'Agendar' : 'Ver productos') + '</button></div><img src="' + p.img + '" alt=""></div>').join('');
    $('#couponList').innerHTML = r.coupons.map((c) => '<div class="coupon"><code>' + c.code + '</code><p>' + esc(c.desc) + (c.min ? ' Mínimo ' + money(c.min) + '.' : '') + '</p><div class="row"><button class="btn btn-ghost btn-sm" data-copy="' + c.code + '">Copiar</button><button class="btn btn-red btn-sm" data-apply="' + c.code + '">Usar en mi carrito</button></div></div>').join('');
    const o = await API.get('/api/products?offers=1&sort=discount');
    $('#offerGrid').innerHTML = o.products.map(card).join('');
  }
  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-promo]'); if (p) { promoAction(D.promotions.find((x) => x.id === p.dataset.promo).action); return; }
    const c = e.target.closest('[data-copy]'); if (c) { copyCode(c.dataset.copy); return; }
    const a = e.target.closest('[data-apply]'); if (a) { cartCoupon = a.dataset.apply; openCart(); toast('Cupón ' + cartCoupon + ' listo en tu carrito'); }
  });

  /* ---------- Recompensas ---------- */
  async function renderRewards() {
    const r = await API.get('/api/rewards');
    $('#rwPoints').textContent = r.points.toLocaleString('es-MX');
    $('#rwTier').textContent = r.tier.name; $('#rwPerk').textContent = r.tier.perk;
    const pct = r.nextTier ? Math.min(100, (r.lifetime - r.tier.min) / (r.nextTier.min - r.tier.min) * 100) : 100;
    setTimeout(() => { $('#rwBar').style.width = pct + '%'; }, 50);
    $('#rwNext').textContent = r.nextTier ? 'Llevas ' + r.lifetime + ' puntos acumulados. Te faltan ' + (r.nextTier.min - r.lifetime) + ' para el nivel ' + r.nextTier.name + '.' : '¡Estás en el nivel máximo!';
    $('#rwList').innerHTML = r.rewards.map((x) => '<div class="rw"><span>' + x.icon + '</span><b>' + esc(x.name) + '</b><small>' + esc(x.desc) + '</small><span class="cost">' + x.cost + ' puntos</span><button class="btn ' + (r.points >= x.cost ? 'btn-red' : 'btn-ghost') + ' btn-sm" data-redeem="' + x.id + '"' + (r.points >= x.cost ? '' : ' disabled') + '>' + (r.points >= x.cost ? 'Canjear' : 'Te faltan ' + (x.cost - r.points)) + '</button></div>').join('');
    $('#rwWallet').innerHTML = r.wallet.length ? r.wallet.map((w) => '<div class="wallet-item"><div><b>' + esc(w.name) + '</b><br><code>' + w.code + '</code></div><span class="status' + (w.used ? ' off' : '') + '">' + (w.used ? 'usado' : 'disponible') + '</span></div>').join('') : '<p class="fine">Aún no has canjeado recompensas.</p>';
    $('#rwHistory').innerHTML = r.history.map((h) => '<div class="hist-item"><span>' + esc(h.text) + '<br><small class="fine">' + (h.at ? new Date(h.at).toLocaleDateString('es-MX') : '') + '</small></span><b class="' + (h.pts >= 0 ? 'plus' : 'minus') + '">' + (h.pts >= 0 ? '+' : '') + h.pts + '</b></div>').join('');
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-redeem]'); if (!b) return;
    const rw = D.rewards.find((x) => x.id === b.dataset.redeem);
    if (!confirm('¿Canjear ' + rw.cost + ' puntos por "' + rw.name + '"?')) return;
    const w = await safe(() => API.post('/api/rewards/' + rw.id + '/redeem'));
    toast('🎁 ¡Canjeado! Código ' + w.code + (rw.kind === 'service' ? ' (úsalo al agendar)' : ' (úsalo al pagar)'));
    await refreshHeader(); renderRewards();
  });

  /* ---------- Perfil ---------- */
  async function renderProfile(tab) {
    $$('.tabs a').forEach((a) => { const on = a.dataset.tab === tab; a.classList.toggle('on', on); a.setAttribute('aria-selected', on); });
    const p = await API.get('/api/profile');
    $('#profileHello').textContent = p.name ? 'Hola, ' + p.name.split(' ')[0] + ' 👋' : 'Mi perfil';
    const panel = $('#tabPanel');
    if (tab === 'datos') {
      panel.innerHTML = '<h2>Mis datos</h2><p>Solo pedimos lo necesario para tus pedidos y citas.</p><form id="profForm" class="form" novalidate>' +
        '<div class="field"><label for="pfName">Nombre completo</label><input class="input" id="pfName" value="' + esc(p.name) + '" autocomplete="name"></div>' +
        '<div class="field"><label for="pfEmail">Correo electrónico</label><input class="input" id="pfEmail" type="email" value="' + esc(p.email) + '" autocomplete="email"></div>' +
        '<div class="field"><label for="pfPhone">Teléfono (10 dígitos)</label><input class="input" id="pfPhone" value="' + esc(p.phone) + '" inputmode="numeric" maxlength="14" autocomplete="tel"></div>' +
        '<div class="field"><label for="pfZip">Código postal</label><input class="input" id="pfZip" value="' + esc(p.address.zip) + '" maxlength="5" inputmode="numeric"></div>' +
        '<div class="field full"><label for="pfStreet">Dirección de entrega</label><input class="input" id="pfStreet" value="' + esc(p.address.street) + '" autocomplete="street-address"></div>' +
        '<div class="field full"><label for="pfCity">Alcaldía / municipio</label><input class="input" id="pfCity" value="' + esc(p.address.city) + '"></div>' +
        '<div class="full"><p class="err" id="pfErr"></p><button class="btn btn-red">Guardar cambios</button></div></form>';
      $('#profForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await API.put('/api/profile', { name: $('#pfName').value.trim(), email: $('#pfEmail').value.trim(), phone: $('#pfPhone').value, address: { street: $('#pfStreet').value.trim(), zip: $('#pfZip').value.trim(), city: $('#pfCity').value.trim() } });
          toast('✓ Datos guardados'); renderProfile('datos');
        } catch (err) { $('#pfErr').textContent = err.message; }
      });
    }
    if (tab === 'pedidos') {
      const r = await API.get('/api/orders');
      panel.innerHTML = '<h2>Mis pedidos</h2><p>Historial y seguimiento de tus pedidos simulados.</p>' + (r.orders.length ? r.orders.map((o) => '<div class="order"><div class="order-head"><div><b>' + o.id + '</b><br><small>' + new Date(o.createdAt).toLocaleString('es-MX') + ' · ' + o.items.reduce((a, i) => a + i.qty, 0) + ' artículos · ' + esc(o.deliveryName) + '</small></div><span class="status' + (o.stepIndex === 3 ? '' : ' off') + '">' + o.statusIcon + ' ' + o.statusLabel + '</span><b>' + money(o.total) + '</b><button class="btn btn-ghost btn-sm" data-track="' + o.id + '">Ver seguimiento</button></div></div>').join('') : '<div class="empty"><span>📦</span><p>Aún no tienes pedidos.</p><a href="#tienda" class="btn btn-red btn-sm">Ir a la tienda</a></div>');
    }
    if (tab === 'citas') {
      const r = await API.get('/api/appointments');
      panel.innerHTML = '<h2>Mis citas</h2><p>Consulta o cancela tus citas.</p>' + (r.appointments.length ? r.appointments.map(apptItem).join('') : '<div class="empty"><span>📅</span><p>No tienes citas.</p><a href="#citas" class="btn btn-red btn-sm">Agendar cita</a></div>');
    }
    if (tab === 'privacidad') {
      const r = await API.get('/api/privacy');
      const T = [['personalization', 'Recomendaciones personalizadas', 'Ahorri y la tienda sugieren productos según tus compras.'], ['promotions', 'Promociones por correo o SMS', 'Recibir ofertas. Desactivado por defecto.'], ['reminders', 'Recordatorios de citas', 'Avisos antes de tu cita.'], ['analytics', 'Análisis de uso anónimo', 'Ayuda a mejorar la app. Desactivado por defecto.']];
      panel.innerHTML = '<h2>Centro de privacidad</h2><p>Tú controlas tus datos. Almacenamiento actual: <b>' + esc(r.storage) + '</b>.</p>' +
        '<div class="data-sum"><div><b>' + r.summary.profileFields + '</b><small>datos de perfil</small></div><div><b>' + r.summary.orders + '</b><small>pedidos</small></div><div><b>' + r.summary.appointments + '</b><small>citas</small></div><div><b>' + r.summary.rewardsRedeemed + '</b><small>canjes</small></div></div>' +
        '<h3 class="h3">Permisos</h3>' + T.map((t) => '<label class="toggle"><input type="checkbox" data-consent="' + t[0] + '"' + (r.consents[t[0]] ? ' checked' : '') + '><span class="sw"></span><div><b>' + t[1] + '</b><small>' + t[2] + '</small></div></label>').join('') +
        '<h3 class="h3" style="margin-top:20px">Tus derechos ARCO</h3><p class="fine" style="margin-bottom:12px">Acceder, Rectificar, Cancelar u Oponerte al uso de tus datos.</p>' +
        '<div class="btn-row"><button class="btn btn-blue" id="pvExport">⬇️ Descargar mis datos (JSON)</button><a href="#perfil/datos" class="btn btn-ghost">✏️ Rectificar mis datos</a><button class="btn btn-danger" id="pvDelete">🗑️ Borrar todos mis datos</button><a href="#aviso" class="btn btn-ghost">📄 Aviso de privacidad</a></div>' +
        '<p class="fine" style="margin-top:16px">🤖 Uso responsable de IA: Ahorri funciona con reglas transparentes, no toma decisiones médicas y siempre te remite a un profesional de la salud.</p>';
      $$('[data-consent]').forEach((c) => c.addEventListener('change', async () => { const b = {}; b[c.dataset.consent] = c.checked; await API.put('/api/privacy/consents', b); toast(c.checked ? '✓ Permiso activado' : '✕ Permiso desactivado'); }));
      $('#pvExport').addEventListener('click', async () => {
        const d = await API.get('/api/privacy/export');
        const url = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
        const a = document.createElement('a'); a.href = url; a.download = 'mis-datos-ahorro-plus.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
        toast('⬇️ Datos descargados');
      });
      $('#pvDelete').addEventListener('click', async () => {
        if (!confirm('Se borrarán tu perfil, carrito, pedidos, citas y puntos de este prototipo. ¿Continuar?')) return;
        await API.del('/api/privacy/data'); cartCoupon = ''; await refreshHeader(); toast('🗑️ Tus datos fueron borrados'); renderProfile('privacidad');
      });
    }
    if (tab === 'api') {
      panel.innerHTML = '<h2>API REST de Ahorro+</h2><p>Todos los servicios del sitio (tienda, carrito, pedidos, citas, puntos, perfil, privacidad y Ahorri) se comunican mediante esta API.</p>' +
        '<div class="api-mode"><b>Modo:</b> <span class="mono">' + (API.mode === 'demo' ? 'demo — la API corre en tu navegador (compatible con GitHub Pages)' : 'servidor — ' + esc(API.base)) + '</span>' +
        '<input class="input" id="apiUrl" placeholder="http://localhost:3000" value="' + esc(API.base || '') + '"><button class="btn btn-blue btn-sm" id="apiUse">Conectar servidor</button><button class="btn btn-ghost btn-sm" id="apiDemo">Usar modo demo</button></div>' +
        '<div class="api-console"><div><h3 class="h3">Endpoints (' + API.routes.length + ')</h3><div class="endpoints">' + API.routes.map((r) => '<button data-ep="' + r.method + ' ' + r.path + '"><span class="m ' + r.method + '">' + r.method + '</span><span><span class="mono">' + r.path + '</span><br><small class="fine">' + esc(r.description) + '</small></span></button>').join('') + '</div></div>' +
        '<div><h3 class="h3">Probar</h3><div style="display:flex;gap:8px;margin-bottom:10px"><select id="apiMethod" style="width:110px"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select><input class="input mono" id="apiPath" value="/api/products?category=vitaminas"></div>' +
        '<textarea class="input mono" id="apiBody" rows="3" placeholder=\'Cuerpo JSON, ej. {"productId":"paracetamol","qty":1}\'></textarea><button class="btn btn-red btn-sm" id="apiSend" style="margin:10px 0">Enviar petición</button><pre class="json" id="apiOut">Elige un endpoint o escribe una ruta y presiona “Enviar”.</pre></div></div>' +
        '<h3 class="h3" style="margin-top:20px">Últimas llamadas</h3><div class="mono fine" id="apiLog">' + API.log.slice(0, 10).map((l) => l.at + '  ' + l.method + ' ' + esc(l.path) + ' → ' + l.status + ' (' + l.ms + ' ms)').join('<br>') + '</div>';
      $$('[data-ep]').forEach((b) => b.addEventListener('click', () => { const [m, p] = b.dataset.ep.split(' '); $('#apiMethod').value = m; $('#apiPath').value = p.replace(':id', m === 'GET' ? 'paracetamol' : 'ID').replace('/api/appointments/slots', '/api/appointments/slots?serviceId=consulta&branchId=roma&date=' + localISO(new Date(Date.now() + 864e5))); }));
      $('#apiSend').addEventListener('click', async () => {
        let body; const raw = $('#apiBody').value.trim();
        if (raw) { try { body = JSON.parse(raw); } catch (e) { $('#apiOut').textContent = 'JSON no válido: ' + e.message; return; } }
        try { const r = await API.request($('#apiMethod').value, $('#apiPath').value.trim(), body); $('#apiOut').textContent = JSON.stringify(r, null, 2); }
        catch (e) { $('#apiOut').textContent = 'Error ' + (e.status || '') + ': ' + JSON.stringify(e.data || e.message, null, 2); }
        refreshHeader();
      });
      $('#apiUse').addEventListener('click', async () => { const u = $('#apiUrl').value.trim(); if (!/^https?:\/\//.test(u)) return toast('Escribe una URL como http://localhost:3000'); API.useServer(u); try { await API.get('/api/health'); toast('✓ Conectado'); } catch (e) {} renderProfile('api'); refreshHeader(); });
      $('#apiDemo').addEventListener('click', () => { API.useDemo(); toast('Modo demo activado'); renderProfile('api'); refreshHeader(); });
    }
  }
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-track]'); if (t) track(t.dataset.track); });

  /* ---------- Eventos globales ---------- */
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]'); if (add) { e.preventDefault(); addToCart(add.dataset.add); return; }
    const pr = e.target.closest('[data-product]'); if (pr) { e.preventDefault(); $('#suggest').classList.remove('show'); if (!$('#modal').hidden) closeModal(); openProduct(pr.dataset.product); return; }
    if (e.target.closest('[data-close-modal]') || e.target.id === 'modal') { const a = e.target.closest('a[href]'); closeModal(); if (a) location.hash = a.getAttribute('href'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if ($('#cart').classList.contains('open')) closeCart(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.pc-img[data-product]')) { e.preventDefault(); openProduct(e.target.dataset.product); }
  });
  $('#burger').addEventListener('click', () => { const o = $('#nav').classList.toggle('open'); $('#burger').setAttribute('aria-expanded', o); });

  // Accesibilidad
  const A11Y = 'ahorroplus_a11y';
  let a11y = {}; try { a11y = JSON.parse(localStorage.getItem(A11Y)) || {}; } catch (e) {}
  function applyA11y() {
    document.documentElement.classList.toggle('big', !!a11y.big); document.documentElement.classList.toggle('contrast', !!a11y.contrast);
    $('#a11yText').setAttribute('aria-pressed', !!a11y.big); $('#a11yContrast').setAttribute('aria-pressed', !!a11y.contrast);
    try { localStorage.setItem(A11Y, JSON.stringify(a11y)); } catch (e) {}
  }
  $('#a11yText').addEventListener('click', () => { a11y.big = !a11y.big; applyA11y(); toast(a11y.big ? 'Texto grande activado' : 'Texto normal'); });
  $('#a11yContrast').addEventListener('click', () => { a11y.contrast = !a11y.contrast; applyA11y(); toast(a11y.contrast ? 'Alto contraste activado' : 'Contraste normal'); });
  applyA11y();

  API.onModeChange(() => refreshHeader());
  window.addEventListener('hashchange', route);
  window.App = { openCart, openProduct, track, refreshHeader, addToCart, toast, money, esc, renderCart };
  refreshHeader(); route();
})();
