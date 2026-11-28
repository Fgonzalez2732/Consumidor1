/* =========================================================
   Ahorro+ · api-core.js — API REST (lógica compartida)
   La MISMA lógica corre en:
     • el navegador (modo demo, GitHub Pages) con localStorage
     • Node.js (api/server.js) con un archivo JSON
   ========================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data.js'), require('./ahorri-engine.js'));
  else root.AhorroCore = factory(root.AHORRO_DATA, root.AhorriEngine);
})(typeof self !== 'undefined' ? self : this, function (DATA, BOT) {
  'use strict';

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const round2 = (n) => Math.round(n * 100) / 100;
  const byId = (arr, id) => arr.find((x) => x.id === id);
  const uid = (p) => p + '-' + Date.now().toString(36).slice(-5).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  const ok = (body, status) => ({ status: status || 200, body });
  const err = (status, msg, extra) => ({ status, body: Object.assign({ error: msg }, extra || {}) });

  const DEFAULT_STATE = () => ({
    cart: [], orders: [], appointments: [], favorites: [],
    profile: { name: '', email: '', phone: '', address: { street: '', zip: '', city: '' } },
    consents: { personalization: true, promotions: false, reminders: true, analytics: false },
    points: 200, lifetime: 200, wallet: [], history: [{ at: null, text: 'Bono de bienvenida', pts: 200 }],
    chat: { flow: null }
  });

  function createApi(store, opts) {
    opts = opts || {};
    const now = opts.now || (() => Date.now());
    const mode = opts.mode || 'demo';
    const ORDER_SPEED = opts.orderSpeed || 1; // 1 = demo rápida (segundos)

    function state() { const s = store.get('state'); if (s) return s; const d = DEFAULT_STATE(); d.history[0].at = new Date(now()).toISOString(); store.set('state', d); return d; }
    function save(s) { store.set('state', s); }

    /* ---------- Utilidades de negocio ---------- */
    function tierFor(lifetime) { let t = DATA.tiers[0]; DATA.tiers.forEach((x) => { if (lifetime >= x.min) t = x; }); return t; }
    function cartView(s) {
      const items = s.cart.map((l) => { const p = byId(DATA.products, l.productId); return p ? { productId: p.id, qty: l.qty, product: p, line: round2(p.price * l.qty), saved: p.old ? round2((p.old - p.price) * l.qty) : 0 } : null; }).filter(Boolean);
      const subtotal = round2(items.reduce((a, i) => a + i.line, 0));
      return { items, count: items.reduce((a, i) => a + i.qty, 0), subtotal, savings: round2(items.reduce((a, i) => a + i.saved, 0)), rxRequired: items.some((i) => i.product.rx) };
    }
    function validateCoupon(s, code, subtotal) {
      if (!code) return { valid: false };
      code = String(code).trim().toUpperCase();
      const c = DATA.coupons.find((x) => x.code === code);
      const w = s.wallet.find((x) => x.code === code && !x.used);
      if (!c && !w) return { valid: false, message: 'Cupón no válido.' };
      if (c) {
        if (c.firstOnly && s.orders.length) return { valid: false, message: 'BIENVENIDA15 solo aplica en tu primer pedido.' };
        if (subtotal < c.min) return { valid: false, message: 'Este cupón aplica en compras desde $' + c.min + '.' };
        return { valid: true, code, type: c.type, value: c.value, label: c.desc };
      }
      if (w.kind === 'service') return { valid: false, message: 'Este cupón se usa al agendar una consulta.' };
      if (w.kind === 'fixed' && subtotal < w.min) return { valid: false, message: 'Este cupón aplica en compras desde $' + w.min + '.' };
      return { valid: true, code, type: w.kind === 'shipping' ? 'shipping' : 'fixed', value: w.value || 0, label: w.name, wallet: true };
    }
    function quote(s, body) {
      const c = cartView(s);
      const d = byId(DATA.delivery, body.deliveryId || 'express') || DATA.delivery[0];
      let shipping = d.freeFrom && c.subtotal >= d.freeFrom ? 0 : d.price;
      let discount = 0, couponInfo = null;
      if (body.coupon) {
        couponInfo = validateCoupon(s, body.coupon, c.subtotal);
        if (couponInfo.valid) {
          if (couponInfo.type === 'percent') discount = round2(c.subtotal * couponInfo.value / 100);
          if (couponInfo.type === 'fixed') discount = Math.min(couponInfo.value, c.subtotal);
          if (couponInfo.type === 'shipping') shipping = 0;
        }
      }
      const total = round2(Math.max(0, c.subtotal - discount + shipping));
      const mult = tierFor(s.lifetime).id === 'premium' ? 1.5 : tierFor(s.lifetime).id === 'plus' ? 1.25 : 1;
      return { subtotal: c.subtotal, savings: c.savings, discount, shipping, total, delivery: d, coupon: couponInfo, pointsToEarn: Math.floor(total / 10 * mult), count: c.count, rxRequired: c.rxRequired };
    }
    const STEPS = [
      { id: 'recibido', label: 'Pedido recibido', icon: '🧾' },
      { id: 'preparando', label: 'Preparando tu pedido', icon: '💊' },
      { id: 'en_camino', label: 'En camino', icon: '🛵' },
      { id: 'entregado', label: 'Entregado', icon: '✅' }
    ];
    function orderView(o) {
      const el = (now() - new Date(o.createdAt).getTime()) / 1000 * ORDER_SPEED;
      const pickup = o.deliveryId === 'sucursal';
      let idx = el > 90 ? 3 : el > 45 ? 2 : el > 15 ? 1 : 0;
      const steps = STEPS.map((x) => Object.assign({}, x, pickup && x.id === 'en_camino' ? { label: 'Listo para recoger', icon: '🏪' } : {}, pickup && x.id === 'entregado' ? { label: 'Recogido', icon: '✅' } : {}));
      return Object.assign({}, o, { status: steps[idx].id, statusLabel: steps[idx].label, statusIcon: steps[idx].icon, steps, stepIndex: idx });
    }
    function slotsFor(s, serviceId, branchId, date) {
      const out = [];
      const today = new Date(now());
      const isToday = date === (today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0'));
      let h = 9, m = 0;
      while (h < 19) {
        const t = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
        // ocupación simulada determinista
        const seed = (serviceId + branchId + date + t).split('').reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
        let available = seed % 4 !== 0;
        if (isToday && (h < today.getHours() + 1)) available = false;
        if (s.appointments.find((a) => a.status === 'confirmada' && a.branchId === branchId && a.date === date && a.time === t)) available = false;
        out.push({ time: t, available });
        m += 30; if (m === 60) { m = 0; h++; }
      }
      return out;
    }

    /* ---------- Rutas ---------- */
    const routes = [];
    const route = (method, path, desc, fn) => routes.push({ method, path, desc, fn, re: new RegExp('^' + path.replace(/:(\w+)/g, '([^/]+)') + '$'), keys: (path.match(/:(\w+)/g) || []).map((k) => k.slice(1)) });

    route('GET', '/api/health', 'Estado de la API', () => ok({ ok: true, service: 'Ahorro+ API', mode, version: DATA.meta.version, time: new Date(now()).toISOString() }));
    route('GET', '/api/docs', 'Lista de endpoints', () => ok({ endpoints: routes.map((r) => ({ method: r.method, path: r.path, description: r.desc })) }));
    route('GET', '/api/categories', 'Categorías del catálogo', () => ok({ categories: DATA.categories.map((c) => Object.assign({}, c, { count: DATA.products.filter((p) => p.cat === c.id).length })) }));
    route('GET', '/api/products', 'Productos (q, category, sort, offers, rx)', (p, q) => {
      let list = DATA.products.slice();
      if (q.category) list = list.filter((x) => x.cat === q.category);
      if (q.offers === '1') list = list.filter((x) => x.off > 0);
      if (q.rx === '0') list = list.filter((x) => !x.rx);
      if (q.q) { const found = BOT.searchProducts(DATA, q.q, 50).map((x) => x.id); list = list.filter((x) => found.includes(x.id)).sort((a, b) => found.indexOf(a.id) - found.indexOf(b.id)); }
      if (q.sort === 'price_asc') list.sort((a, b) => a.price - b.price);
      if (q.sort === 'price_desc') list.sort((a, b) => b.price - a.price);
      if (q.sort === 'discount') list.sort((a, b) => b.off - a.off);
      if (q.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
      return ok({ total: list.length, products: list });
    });
    route('GET', '/api/products/:id', 'Detalle de producto', (p) => { const x = byId(DATA.products, p.id); return x ? ok(x) : err(404, 'Producto no encontrado'); });
    route('GET', '/api/promotions', 'Promociones y cupones', () => ok({ promotions: DATA.promotions, coupons: DATA.coupons }));
    route('POST', '/api/coupons/validate', 'Validar cupón {code}', (p, q, b) => { const s = state(); return ok(validateCoupon(s, b.code, cartView(s).subtotal)); });

    route('GET', '/api/cart', 'Ver carrito', () => ok(cartView(state())));
    route('POST', '/api/cart/items', 'Agregar al carrito {productId, qty}', (p, q, b) => {
      const s = state(), prod = byId(DATA.products, b.productId);
      if (!prod) return err(404, 'Producto no encontrado');
      const qty = Math.max(1, Math.min(10, parseInt(b.qty || 1, 10)));
      const line = s.cart.find((l) => l.productId === prod.id);
      if (line) line.qty = Math.min(10, line.qty + qty); else s.cart.push({ productId: prod.id, qty });
      save(s); return ok(cartView(s), 201);
    });
    route('PATCH', '/api/cart/items/:id', 'Cambiar cantidad {qty}', (p, q, b) => {
      const s = state(), line = s.cart.find((l) => l.productId === p.id);
      if (!line) return err(404, 'No está en el carrito');
      const qty = parseInt(b.qty, 10);
      if (!qty || qty < 1) s.cart = s.cart.filter((l) => l !== line); else line.qty = Math.min(10, qty);
      save(s); return ok(cartView(s));
    });
    route('DELETE', '/api/cart/items/:id', 'Quitar del carrito', (p) => { const s = state(); s.cart = s.cart.filter((l) => l.productId !== p.id); save(s); return ok(cartView(s)); });
    route('DELETE', '/api/cart', 'Vaciar carrito', () => { const s = state(); s.cart = []; save(s); return ok(cartView(s)); });

    route('GET', '/api/delivery-options', 'Opciones de entrega y pago', () => ok({ delivery: DATA.delivery, payments: DATA.payments }));
    route('POST', '/api/checkout/quote', 'Cotizar total {deliveryId, coupon}', (p, q, b) => ok(quote(state(), b)));
    route('POST', '/api/orders', 'Crear pedido simulado', (p, q, b) => {
      const s = state(), c = cartView(s);
      if (!c.count) return err(400, 'Tu carrito está vacío.');
      const d = byId(DATA.delivery, b.deliveryId);
      if (!d) return err(400, 'Elige un método de entrega.');
      if (!byId(DATA.payments, b.paymentId)) return err(400, 'Elige un método de pago.');
      if (d.id !== 'sucursal') {
        const a = b.address || {};
        if (!a.name || !a.street || !/^\d{5}$/.test(String(a.zip || '')) || !/^\d{10}$/.test(String(a.phone || '').replace(/\D/g, ''))) return err(400, 'Completa nombre, calle, código postal (5 dígitos) y teléfono (10 dígitos).');
      } else if (!byId(DATA.branches, b.branchId)) return err(400, 'Elige la sucursal donde recogerás.');
      if (c.rxRequired && !b.rxConfirm) return err(400, 'Tu pedido incluye un medicamento con receta. Confirma que cuentas con receta médica vigente.');
      const qt = quote(s, b);
      if (b.coupon && !(qt.coupon && qt.coupon.valid)) return err(400, (qt.coupon && qt.coupon.message) || 'Cupón no válido.');
      const order = {
        id: uid('AH'), createdAt: new Date(now()).toISOString(),
        items: c.items.map((i) => ({ productId: i.productId, name: i.product.name, qty: i.qty, price: i.product.price, line: i.line })),
        subtotal: qt.subtotal, discount: qt.discount, shipping: qt.shipping, total: qt.total, coupon: qt.coupon && qt.coupon.valid ? qt.coupon.code : null,
        deliveryId: d.id, deliveryName: d.name, eta: d.eta, slot: b.slot || null, branchId: b.branchId || null,
        paymentId: b.paymentId, paymentName: byId(DATA.payments, b.paymentId).name,
        address: d.id === 'sucursal' ? null : { name: b.address.name, street: b.address.street, zip: b.address.zip, city: b.address.city || '', phone: String(b.address.phone).replace(/\D/g, ''), notes: b.address.notes || '' },
        rxRequired: c.rxRequired, pointsEarned: qt.pointsToEarn, simulated: true
      };
      if (qt.coupon && qt.coupon.wallet) { const w = s.wallet.find((x) => x.code === qt.coupon.code); if (w) w.used = true; }
      s.orders.unshift(order); s.cart = [];
      s.points += order.pointsEarned; s.lifetime += order.pointsEarned;
      s.history.unshift({ at: order.createdAt, text: 'Compra ' + order.id, pts: order.pointsEarned });
      if (b.saveAddress && order.address) s.profile.address = { street: order.address.street, zip: order.address.zip, city: order.address.city };
      if (b.saveAddress && order.address && !s.profile.name) s.profile.name = order.address.name;
      if (b.saveAddress && order.address && !s.profile.phone) s.profile.phone = order.address.phone;
      save(s); return ok(orderView(order), 201);
    });
    route('GET', '/api/orders', 'Mis pedidos', () => ok({ orders: state().orders.map(orderView) }));
    route('GET', '/api/orders/:id', 'Seguimiento de pedido', (p) => { const o = state().orders.find((x) => x.id === p.id); return o ? ok(orderView(o)) : err(404, 'Pedido no encontrado'); });

    route('GET', '/api/services', 'Servicios de salud', () => ok({ services: DATA.services }));
    route('GET', '/api/branches', 'Sucursales', () => ok({ branches: DATA.branches }));
    route('GET', '/api/appointments/slots', 'Horarios (serviceId, branchId, date)', (p, q) => {
      if (!byId(DATA.services, q.serviceId)) return err(400, 'Servicio no válido');
      if (q.branchId !== 'online' && !byId(DATA.branches, q.branchId)) return err(400, 'Sucursal no válida');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(q.date || '')) return err(400, 'Fecha no válida (AAAA-MM-DD)');
      return ok({ date: q.date, slots: slotsFor(state(), q.serviceId, q.branchId, q.date) });
    });
    route('GET', '/api/appointments', 'Mis citas', () => ok({ appointments: state().appointments }));
    route('POST', '/api/appointments', 'Agendar cita', (p, q, b) => {
      const s = state(), svc = byId(DATA.services, b.serviceId);
      if (!svc) return err(400, 'Elige un servicio.');
      const online = svc.id === 'teleconsulta';
      const br = online ? { id: 'online', name: 'En línea (videollamada)' } : byId(DATA.branches, b.branchId);
      if (!br) return err(400, 'Elige una sucursal.');
      const slot = slotsFor(s, svc.id, br.id, b.date || '').find((x) => x.time === b.time);
      if (!slot || !slot.available) return err(409, 'Ese horario ya no está disponible.');
      const name = (b.patient && b.patient.name || '').trim();
      if (name.length < 2) return err(400, 'Escribe el nombre del paciente.');
      let price = svc.price, walletUsed = null;
      if (b.walletCode) {
        const w = s.wallet.find((x) => x.code === b.walletCode && !x.used && x.kind === 'service' && x.value === svc.id);
        if (!w) return err(400, 'El cupón no aplica a este servicio.');
        w.used = true; price = 0; walletUsed = w.code;
      }
      const a = { id: uid('CT'), serviceId: svc.id, serviceName: svc.name, branchId: br.id, branchName: br.name, date: b.date, time: b.time, price, walletUsed,
        patient: { name, phone: String(b.patient.phone || '').replace(/\D/g, '') }, reason: String(b.reason || '').slice(0, 200), status: 'confirmada', createdAt: new Date(now()).toISOString(), simulated: true };
      s.appointments.unshift(a);
      s.points += 20; s.lifetime += 20; s.history.unshift({ at: a.createdAt, text: 'Cita agendada ' + a.id, pts: 20 });
      save(s); return ok(a, 201);
    });
    route('DELETE', '/api/appointments/:id', 'Cancelar cita', (p) => {
      const s = state(), a = s.appointments.find((x) => x.id === p.id);
      if (!a) return err(404, 'Cita no encontrada');
      a.status = 'cancelada'; save(s); return ok(a);
    });

    route('GET', '/api/rewards', 'Puntos, nivel y recompensas', () => {
      const s = state(), t = tierFor(s.lifetime), i = DATA.tiers.indexOf(t);
      return ok({ points: s.points, lifetime: s.lifetime, tier: t, nextTier: DATA.tiers[i + 1] || null, tiers: DATA.tiers, rewards: DATA.rewards, wallet: s.wallet, history: s.history.slice(0, 30) });
    });
    route('POST', '/api/rewards/:id/redeem', 'Canjear recompensa', (p) => {
      const s = state(), r = byId(DATA.rewards, p.id);
      if (!r) return err(404, 'Recompensa no encontrada');
      if (s.points < r.cost) return err(400, 'Te faltan ' + (r.cost - s.points) + ' puntos.');
      s.points -= r.cost;
      const w = { code: 'R' + uid('').replace('-', ''), rewardId: r.id, name: r.name, kind: r.kind, value: r.value || null, min: r.kind === 'fixed' ? r.value * 5 : 0, used: false, createdAt: new Date(now()).toISOString() };
      s.wallet.unshift(w); s.history.unshift({ at: w.createdAt, text: 'Canje: ' + r.name, pts: -r.cost });
      save(s); return ok(w, 201);
    });

    route('GET', '/api/profile', 'Perfil', () => ok(state().profile));
    route('PUT', '/api/profile', 'Actualizar perfil', (p, q, b) => {
      const s = state(); b = b || {};
      if (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email)) return err(400, 'Correo no válido.');
      if (b.phone && !/^\d{10}$/.test(String(b.phone).replace(/\D/g, ''))) return err(400, 'El teléfono debe tener 10 dígitos.');
      s.profile = { name: String(b.name || '').slice(0, 80), email: String(b.email || '').slice(0, 120), phone: String(b.phone || '').replace(/\D/g, ''),
        address: { street: String((b.address || {}).street || '').slice(0, 120), zip: String((b.address || {}).zip || '').slice(0, 5), city: String((b.address || {}).city || '').slice(0, 60) } };
      save(s); return ok(s.profile);
    });
    route('GET', '/api/privacy', 'Permisos y resumen de datos', () => {
      const s = state();
      return ok({ consents: s.consents, summary: { profileFields: Object.values(s.profile).filter((v) => v && (typeof v !== 'object' || Object.values(v).some(Boolean))).length, orders: s.orders.length, appointments: s.appointments.length, cartItems: s.cart.length, rewardsRedeemed: s.wallet.length }, storage: mode === 'demo' ? 'Solo en este navegador (localStorage)' : 'Servidor local de demostración' });
    });
    route('PUT', '/api/privacy/consents', 'Actualizar permisos', (p, q, b) => {
      const s = state();
      Object.keys(s.consents).forEach((k) => { if (typeof b[k] === 'boolean') s.consents[k] = b[k]; });
      save(s); return ok(s.consents);
    });
    route('GET', '/api/privacy/export', 'Descargar mis datos (JSON)', () => { const s = clone(state()); delete s.chat; return ok({ exportedAt: new Date(now()).toISOString(), data: s }); });
    route('DELETE', '/api/privacy/data', 'Borrar todos mis datos', () => { store.set('state', null); return ok({ deleted: true }); });

    route('POST', '/api/chat', 'Ahorri: chatbot {message}', (p, q, b) => {
      const s = state();
      const chat = s.chat || { flow: null };
      const ctx = { data: DATA, chat, now: now(), call: (m, path, body) => handle(m, path, body) };
      const r = BOT.reply(b.message, ctx);
      const s2 = state(); s2.chat = chat; save(s2);
      if (r.products) r.productsData = r.products.map((id) => byId(DATA.products, id)).filter(Boolean);
      return ok(Object.assign({ chips: [] }, r));
    });

    /* ---------- Despachador ---------- */
    function handle(method, url, body) {
      try {
        const [path, qs] = String(url).split('?');
        const q = {};
        (qs || '').split('&').filter(Boolean).forEach((kv) => { const [k, v] = kv.split('='); q[decodeURIComponent(k)] = decodeURIComponent((v || '').replace(/\+/g, ' ')); });
        for (const r of routes) {
          if (r.method !== method.toUpperCase()) continue;
          const m = path.match(r.re);
          if (!m) continue;
          const params = {}; r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
          const res = r.fn(params, q, body || {});
          return { status: res.status, body: clone(res.body) };
        }
        const exists = routes.some((r) => path.match(r.re));
        return exists ? err(405, 'Método no permitido') : err(404, 'Ruta no encontrada: ' + path);
      } catch (e) { return err(500, 'Error interno: ' + e.message); }
    }
    return { handle, routes: routes.map((r) => ({ method: r.method, path: r.path, description: r.desc })) };
  }

  return { createApi, DATA };
});
