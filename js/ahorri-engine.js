/* =========================================================
   Ahorro+ · ahorri-engine.js — motor del chatbot Ahorri
   - Reconoce intenciones en español (sin servicios externos).
   - Consulta y opera la API (productos, carrito, citas, puntos).
   - Reglas de seguridad: NO diagnostica, NO receta, NO da dosis.
   Funciona en navegador (window.AhorriEngine) y Node (require).
   ========================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AhorriEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!.,;:()"']/g, ' ').replace(/\s+/g, ' ').trim();
  const has = (s, words) => words.some((w) => (' ' + s + ' ').includes(' ' + w + ' ') || (w.length > 5 && s.includes(w)));
  const money = (n) => '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  /* ---------- Seguridad ---------- */
  const EMERGENCY = ['dolor de pecho', 'dolor en el pecho', 'no puedo respirar', 'me falta el aire', 'desmayo', 'me desmaye', 'se desmayo', 'convulsion', 'convulsiona',
    'sangrado abundante', 'sangra mucho', 'sobredosis', 'envenenamiento', 'me envenene', 'infarto', 'derrame', 'perdio el conocimiento', 'emergencia', 'urgencia', 'labios morados'];
  const CRISIS = ['suicid', 'quitarme la vida', 'matarme', 'no quiero vivir', 'hacerme dano', 'lastimarme', 'acabar con todo', 'ya no quiero estar'];
  const MEDICAL = ['dosis', 'cuantas pastillas', 'cuantas tabletas', 'cuantos mg', 'cada cuanto', 'cada cuantas horas', 'puedo tomar', 'puedo mezclar', 'puedo combinar', 'que me tomo',
    'que tomo para', 'que me recomiendas para', 'que medicamento', 'que pastilla', 'me duele', 'tengo fiebre', 'tengo gripa', 'tengo tos', 'tengo diarrea', 'sintoma', 'sintomas',
    'diagnostic', 'que tengo', 'es grave', 'estoy embarazada', 'embarazo', 'lactancia', 'antibiotico', 'para mi hijo', 'para mi bebe', 'para un nino', 'efectos secundarios',
    'contraindicacion', 'me receta', 'recetame', 'que me sirve para', 'cura para', 'como curo', 'como quito'];

  /* ---------- Intenciones ---------- */
  const INTENTS = [
    ['saludo', ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'que tal', 'hey', 'que onda']],
    ['gracias', ['gracias', 'muchas gracias', 'genial', 'perfecto', 'excelente']],
    ['adios', ['adios', 'bye', 'hasta luego', 'nos vemos']],
    ['mis_citas', ['mis citas', 'mi cita', 'cancelar cita', 'cancelar mi cita', 'citas agendadas']],
    ['citas', ['cita', 'citas', 'agendar', 'agenda', 'consulta', 'consultorio', 'doctor', 'doctora', 'medico', 'nutriolog', 'nutricion', 'vacuna', 'vacunarme', 'presion arterial', 'tomar la presion', 'glucosa', 'teleconsulta', 'videoconsulta']],
    ['pedido', ['mi pedido', 'mis pedidos', 'donde esta', 'rastrear', 'rastreo', 'estado de mi pedido', 'seguimiento']],
    ['carrito', ['carrito', 'mi carrito', 'mi bolsa', 'pagar', 'finalizar compra', 'checkout']],
    ['agregar', ['agrega', 'agregar', 'agregame', 'anade', 'anadir', 'pon en el carrito', 'meteme', 'lo quiero']],
    ['promos', ['promo', 'promocion', 'promociones', 'oferta', 'ofertas', 'descuento', 'descuentos', 'cupon', 'cupones', 'codigo']],
    ['puntos', ['puntos', 'recompensa', 'recompensas', 'nivel', 'canjear', 'monedero']],
    ['envio', ['envio', 'envios', 'domicilio', 'entrega', 'cuanto tarda', 'costo de envio', 'repartidor']],
    ['sucursal', ['sucursal', 'sucursales', 'horario', 'horarios', 'abierto', 'abren', 'cierran', '24 horas', 'donde estan', 'ubicacion']],
    ['receta', ['receta', 'requiere receta', 'necesito receta', 'medicamento controlado']],
    ['privacidad', ['privacidad', 'mis datos', 'datos personales', 'borrar mis datos', 'arco', 'aviso de privacidad', 'eliminar cuenta']],
    ['pago', ['metodo de pago', 'metodos de pago', 'formas de pago', 'pago con tarjeta', 'efectivo', 'tarjeta']],
    ['servicios', ['servicios', 'que servicios', 'que ofrecen']],
    ['que_es', ['que es ahorro', 'ahorro+', 'ahorro plus', 'quien eres', 'que haces', 'que puedes hacer', 'ayuda', 'como funciona']],
    ['buscar', ['precio', 'precios', 'cuanto cuesta', 'cuanto vale', 'tienen', 'venden', 'busco', 'buscar', 'hay', 'manejan', 'quiero comprar', 'comprar']]
  ];

  const DEFAULT_CHIPS = ['🛒 Ver ofertas', '📅 Agendar cita', '⭐ Mis puntos', '🚚 Envíos', '🏪 Sucursales'];

  function searchProducts(data, text, limit) {
    const s = norm(text);
    const stop = ['precio', 'precios', 'cuanto', 'cuesta', 'vale', 'tienen', 'venden', 'busco', 'buscar', 'hay', 'quiero', 'comprar', 'agrega', 'agregar', 'agregame', 'carrito',
      'para', 'unos', 'unas', 'una', 'uno', 'del', 'las', 'los', 'con', 'que', 'mas', 'por', 'favor', 'me', 'el', 'la', 'al', 'de', 'y', 'en', 'mi', 'manejan', 'anade', 'pon', 'lo'];
    const words = s.split(' ').filter((w) => w.length > 2 && !stop.includes(w));
    if (!words.length) return [];
    const scored = data.products.map((p) => {
      const name = norm(p.name), hay = norm(p.name + ' ' + p.tags.join(' ') + ' ' + p.cat + ' ' + p.presentation);
      let sc = 0;
      words.forEach((w) => { if (name.includes(w)) sc += 3; else if (hay.includes(w)) sc += 1; else if (w.length > 4 && hay.includes(w.slice(0, -1))) sc += 1; });
      return { p, sc };
    }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);
    if (!scored.length) return [];
    const top = scored[0].sc;
    return scored.filter((x) => x.sc >= Math.max(1, top - 1)).slice(0, limit || 4).map((x) => x.p);
  }

  /* ---------- Flujo de citas dentro del chat ---------- */
  function nextDays(n, now) {
    const out = [], d = new Date(now);
    for (let i = 0; i < n; i++) {
      const x = new Date(d); x.setDate(d.getDate() + i);
      out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'));
    }
    return out;
  }
  const dayLabel = (iso, now) => {
    const d = new Date(iso + 'T12:00:00'), t = new Date(now); t.setHours(12, 0, 0, 0);
    const diff = Math.round((d - t) / 86400000);
    const names = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
    return diff === 0 ? 'Hoy' : diff === 1 ? 'Mañana' : names[d.getDay()] + ' ' + d.getDate();
  };

  function apptFlow(ctx, s, raw) {
    const { data, call, chat, now } = ctx;
    const f = chat.flow || { step: 'service', a: {} };
    chat.flow = f;
    const a = f.a;
    // Detectar datos en el texto
    if (!a.serviceId) {
      const sv = data.services.find((x) => s.includes(norm(x.name)) || s.includes(x.id) ||
        (x.id === 'consulta' && /consulta (general|medica)|medico general|doctor/.test(s)) || (x.id === 'presion' && /presion/.test(s)) ||
        (x.id === 'nutricion' && /nutri/.test(s)) || (x.id === 'vacuna' && /vacun|influenza/.test(s)) || (x.id === 'glucosa' && /glucosa/.test(s)) ||
        (x.id === 'teleconsulta' && /tele|video|en linea/.test(s)));
      if (sv) a.serviceId = sv.id;
    }
    if (a.serviceId && !a.branchId) {
      const svc = data.services.find((x) => x.id === a.serviceId);
      if (svc.id === 'teleconsulta') a.branchId = 'online';
      else { const br = data.branches.find((b) => s.includes(norm(b.name)) || s.includes(b.id)); if (br) a.branchId = br.id; }
    }
    if (a.branchId && !a.date) {
      const days = nextDays(6, now);
      const hit = days.find((d) => s.includes(norm(dayLabel(d, now))) || s.includes(d));
      if (hit) a.date = hit; else if (/\bhoy\b/.test(s)) a.date = days[0]; else if (/manana/.test(s)) a.date = days[1];
    }
    if (a.date && !a.time) { const m = raw.match(/\b(\d{1,2}):(\d{2})\b/); if (m) a.time = m[1].padStart(2, '0') + ':' + m[2]; }

    if (!a.serviceId) return { reply: '¡Con gusto te ayudo a agendar! 📅 ¿Qué servicio necesitas?', chips: data.services.map((x) => x.icon + ' ' + x.name) };
    const svc = data.services.find((x) => x.id === a.serviceId);
    if (!a.branchId) return { reply: '<b>' + svc.name + '</b> (' + (svc.price ? money(svc.price) : 'gratis') + '). ¿En qué sucursal?', chips: data.branches.map((b) => b.name) };
    if (!a.date) return { reply: '¿Qué día te acomoda?', chips: nextDays(6, now).map((d) => dayLabel(d, now)) };
    const slots = call('GET', '/api/appointments/slots?serviceId=' + a.serviceId + '&branchId=' + a.branchId + '&date=' + a.date).body.slots.filter((x) => x.available);
    if (!a.time || !slots.find((x) => x.time === a.time)) {
      a.time = null;
      if (!slots.length) { a.date = null; return { reply: 'Ya no hay horarios disponibles ese día 😕. Elige otro día:', chips: nextDays(6, now).slice(1).map((d) => dayLabel(d, now)) }; }
      return { reply: 'Horarios disponibles para <b>' + dayLabel(a.date, now) + '</b>:', chips: slots.slice(0, 8).map((x) => x.time) };
    }
    if (!f.confirm) {
      f.confirm = true;
      const br = a.branchId === 'online' ? 'En línea (videollamada)' : data.branches.find((b) => b.id === a.branchId).name;
      return { reply: 'Confirma tu cita:<ul><li><b>' + svc.name + '</b></li><li>' + br + '</li><li>' + dayLabel(a.date, now) + ' a las ' + a.time + '</li><li>Costo: ' + (svc.price ? money(svc.price) : 'gratis') + ' (simulado)</li></ul>¿La agendo?', chips: ['✅ Sí, agendar', '❌ Cancelar'] };
    }
    if (/^(si|sí|confirmo|agendar|si agendar|ok|va|dale)/.test(s) || s.includes('si agendar')) {
      const profile = call('GET', '/api/profile').body;
      const r = call('POST', '/api/appointments', { serviceId: a.serviceId, branchId: a.branchId, date: a.date, time: a.time, patient: { name: profile.name || 'Paciente demo', phone: profile.phone || '' } });
      chat.flow = null;
      if (r.status >= 400) return { reply: 'No pude agendar: ' + r.body.error, chips: ['📅 Agendar cita'] };
      return { reply: '¡Listo! ✅ Tu cita quedó agendada. Folio <b>' + r.body.id + '</b>. Te sumé <b>+20 puntos</b>. Puedes verla o cancelarla en <b>Mi perfil → Citas</b>.', chips: ['📋 Mis citas', '🛒 Ver ofertas'], actions: [{ type: 'refresh' }] };
    }
    chat.flow = null;
    return { reply: 'Cancelé el proceso. Si quieres, empezamos de nuevo. 🙂', chips: ['📅 Agendar cita'] };
  }

  /* ---------- Respuesta principal ---------- */
  function reply(message, ctx) {
    const { data, call, chat } = ctx;
    const raw = String(message || '').slice(0, 500);
    const s = norm(raw);
    if (!s) return { reply: '¿En qué te puedo ayudar? 🙂', chips: DEFAULT_CHIPS };

    // 1) Seguridad primero
    if (has(s, CRISIS)) {
      chat.flow = null;
      return { reply: 'Lamento mucho que te sientas así 💙. No estás solo(a). Si estás en peligro, llama al <b>911</b>. También puedes hablar gratis y en confianza con la <b>Línea de la Vida: 800 911 2000</b> (24 horas). Si puedes, busca a alguien de confianza para que te acompañe ahora.', chips: [], safety: 'crisis' };
    }
    if (has(s, EMERGENCY)) {
      chat.flow = null;
      return { reply: '⚠️ Esto puede ser una <b>emergencia</b>. Llama al <b>911</b> o acude al servicio de urgencias más cercano de inmediato. Yo no puedo valorar emergencias.', chips: [], safety: 'emergency' };
    }

    // 2) Flujo de cita en curso
    if (chat.flow) {
      if (/^(cancelar|salir|olvidalo|no gracias)/.test(s) || s.includes('cancelar')) { chat.flow = null; return { reply: 'Listo, cancelé el proceso de la cita.', chips: DEFAULT_CHIPS }; }
      return apptFlow(ctx, s, raw);
    }

    // 3) Consejo médico → no diagnóstico ni receta
    if (has(s, MEDICAL)) {
      return { reply: 'Entiendo tu preocupación 💙, pero <b>no puedo dar diagnósticos, recetar ni indicar dosis</b>. Lo más seguro es que lo valore un profesional de la salud. Puedo agendarte una <b>consulta médica</b> o <b>teleconsulta</b> ahora mismo. Si tienes un producto, sigue las indicaciones del empaque y pregunta a tu médico o farmacéutico. Si los síntomas son graves, llama al <b>911</b>.',
        chips: ['📅 Agendar consulta', '💻 Teleconsulta', '🏪 Sucursales'], safety: 'medical' };
    }

    // 4) Atajos de chips
    if (/ver ofertas/.test(s)) return R.promos(ctx);
    if (/^(agendar cita|agendar consulta|teleconsulta)$/.test(s.replace(/^\W+/, '')) || /agendar (cita|consulta)|^teleconsulta/.test(s)) {
      chat.flow = { step: 'service', a: {} };
      if (/teleconsulta/.test(s)) chat.flow.a.serviceId = 'teleconsulta';
      if (/consulta/.test(s) && !/tele/.test(s)) chat.flow.a.serviceId = 'consulta';
      return apptFlow(ctx, s, raw);
    }
    const svcChip = data.services.find((x) => s.endsWith(norm(x.name)));
    if (svcChip) { chat.flow = { step: 'service', a: { serviceId: svcChip.id } }; return apptFlow(ctx, s, raw); }

    // 5) Intenciones
    let intent = null;
    for (const [name, words] of INTENTS) if (has(s, words)) { intent = name; break; }
    if (intent === 'citas') { chat.flow = { step: 'service', a: {} }; return apptFlow(ctx, s, raw); }
    if (intent && R[intent]) return R[intent](ctx, s, raw);

    // 6) ¿Mencionó un producto?
    const found = searchProducts(data, s, 4);
    if (found.length) return R.buscar(ctx, s, raw);
    return { reply: 'Mmm, no estoy segura de haber entendido 🤔. Puedo ayudarte con <b>productos y precios</b>, <b>promociones</b>, <b>citas</b>, <b>envíos</b>, <b>sucursales</b> y tus <b>puntos</b>.', chips: DEFAULT_CHIPS };
  }

  const R = {
    saludo: () => ({ reply: pick(['¡Hola! 👋 Soy <b>Ahorri</b>, tu asistente de Ahorro+. ¿Qué necesitas hoy?', '¡Hola! 😊 ¿Buscas algún producto, quieres agendar una cita o ver promociones?']), chips: DEFAULT_CHIPS }),
    gracias: () => ({ reply: pick(['¡Con gusto! 💙 Cuídate mucho.', '¡Para eso estoy! ¿Algo más?']), chips: DEFAULT_CHIPS }),
    adios: () => ({ reply: '¡Hasta pronto! Tu bienestar, todo en un solo lugar. 💙', chips: [] }),
    que_es: () => ({ reply: 'Soy <b>Ahorri</b> 🤖, la asistente virtual de <b>Ahorro+</b> (prototipo académico). Puedo buscar productos y precios, agregarlos a tu carrito, mostrarte promociones, agendar citas y consultar tus puntos. <br><small>No doy diagnósticos ni recetas: para eso te conecto con un profesional.</small>', chips: DEFAULT_CHIPS }),
    servicios: ({ data }) => ({ reply: 'Servicios disponibles (simulados):<ul>' + data.services.map((x) => '<li>' + x.icon + ' <b>' + x.name + '</b> — ' + (x.price ? money(x.price) : 'gratis') + '</li>').join('') + '</ul>', chips: ['📅 Agendar cita', '🏪 Sucursales'] }),
    buscar: ({ data }, s) => {
      const found = searchProducts(data, s, 4);
      if (!found.length) return { reply: 'No encontré ese producto en el catálogo de Ahorro+ 😕. Prueba con otro nombre o revisa la <b>Tienda</b>.', chips: ['🛒 Ver ofertas'], actions: [{ type: 'navigate', to: '#tienda' }] };
      const p = found[0];
      const txt = found.length === 1 ? '<b>' + p.name + '</b> (' + p.presentation + ') cuesta <b>' + money(p.price) + '</b>' + (p.old ? ' <s>' + money(p.old) + '</s> (−' + p.off + '%)' : '') + '.' + (p.rx ? ' <br>⚠️ <b>Requiere receta médica.</b>' : '')
        : 'Encontré estas opciones:';
      return { reply: txt, products: found.map((x) => x.id), chips: ['🛒 Ver carrito', '🛒 Ver ofertas'] };
    },
    agregar: (ctx, s) => {
      const found = searchProducts(ctx.data, s, 3);
      if (!found.length) return { reply: '¿Qué producto quieres agregar? Escribe su nombre, por ejemplo: <i>"agrega paracetamol"</i>.', chips: ['🛒 Ver ofertas'] };
      const p = found[0];
      const qty = (s.match(/\b(\d{1,2})\b/) || [])[1];
      const r = ctx.call('POST', '/api/cart/items', { productId: p.id, qty: qty ? Math.min(10, +qty) : 1 });
      if (r.status >= 400) return { reply: 'No pude agregarlo: ' + r.body.error };
      const cart = ctx.call('GET', '/api/cart').body;
      return { reply: '✅ Agregué <b>' + p.name + '</b> a tu carrito.' + (p.rx ? ' <br>⚠️ Requiere receta: se verificará al entregar.' : '') + '<br>Llevas <b>' + cart.count + '</b> artículo(s) · subtotal <b>' + money(cart.subtotal) + '</b>.',
        products: found.slice(1).map((x) => x.id), chips: ['🛒 Ver carrito', '🛒 Ver ofertas'], actions: [{ type: 'refresh' }] };
    },
    carrito: ({ call }) => {
      const c = call('GET', '/api/cart').body;
      if (!c.count) return { reply: 'Tu carrito está vacío 🛒. ¿Te muestro las ofertas?', chips: ['🛒 Ver ofertas'] };
      return { reply: 'Tu carrito:<ul>' + c.items.map((i) => '<li>' + i.product.name + ' ×' + i.qty + ' — ' + money(i.line) + '</li>').join('') + '</ul>Subtotal: <b>' + money(c.subtotal) + '</b>' + (c.savings ? ' · ahorras ' + money(c.savings) : ''), chips: ['💳 Finalizar compra', '🛒 Ver ofertas'], actions: [{ type: 'openCart' }] };
    },
    pedido: ({ call }) => {
      const o = call('GET', '/api/orders').body.orders;
      if (!o.length) return { reply: 'Aún no tienes pedidos. ¿Te ayudo a hacer el primero? Usa <b>BIENVENIDA15</b> para 15% de descuento. 🎉', chips: ['🛒 Ver ofertas'] };
      const last = o[0];
      return { reply: 'Tu último pedido <b>' + last.id + '</b> está: <b>' + last.statusLabel + '</b> ' + last.statusIcon + '<br>Total: ' + money(last.total) + ' · ' + last.deliveryName + '.', chips: ['📦 Ver seguimiento'], actions: [{ type: 'track', id: last.id }] };
    },
    promos: ({ data }) => {
      const offers = data.products.filter((p) => p.off).sort((a, b) => b.off - a.off).slice(0, 4);
      return { reply: '🔥 Promociones activas (simuladas):<ul>' + data.coupons.map((c) => '<li><b>' + c.code + '</b> — ' + c.desc + '</li>').join('') + '</ul>Y estos productos tienen descuento:', products: offers.map((p) => p.id), chips: ['🛒 Ver carrito', '📅 Agendar cita'] };
    },
    puntos: ({ call }) => {
      const r = call('GET', '/api/rewards').body;
      return { reply: 'Tienes <b>' + r.points + ' puntos</b> ⭐ · Nivel <b>' + r.tier.name + '</b>.' + (r.nextTier ? ' Te faltan ' + (r.nextTier.min - r.lifetime) + ' puntos acumulados para <b>' + r.nextTier.name + '</b>.' : '') +
        '<br>Ganas 1 punto por cada $10 de compra y 20 puntos por cita. Puedes canjearlos por envíos gratis, descuentos o una consulta.', chips: ['🎁 Ver recompensas', '🛒 Ver ofertas'], actions: [{ type: 'navigate', to: '#recompensas' }] };
    },
    envio: ({ data }) => ({ reply: '🚚 Opciones de entrega (simuladas):<ul>' + data.delivery.map((d) => '<li>' + d.icon + ' <b>' + d.name + '</b> — ' + d.eta + ' · ' + (d.price ? money(d.price) : 'gratis') + (d.freeFrom ? ' (gratis desde ' + money(d.freeFrom) + ')' : '') + '</li>').join('') + '</ul>Cupón <b>ENVIOGRATIS</b>: envío sin costo desde $199.', chips: ['🛒 Ver carrito'] }),
    sucursal: ({ data }) => ({ reply: '🏪 Sucursales Ahorro+ (simuladas):<ul>' + data.branches.map((b) => '<li><b>' + b.name + '</b> — ' + b.city + '<br><small>' + b.hours + '</small></li>').join('') + '</ul>', chips: ['📅 Agendar cita'] }),
    receta: ({ data }) => ({ reply: 'Algunos medicamentos <b>requieren receta médica</b> (por ejemplo ' + data.products.filter((p) => p.rx).map((p) => p.name).join(', ') + '). En Ahorro+ se marcan con la etiqueta <b>RECETA</b> y la receta se verifica al entregar o recoger. Si no tienes receta, puedo agendarte una consulta. 🩺', chips: ['📅 Agendar consulta'] }),
    privacidad: () => ({ reply: '🔒 Tus datos son tuyos. En <b>Mi perfil → Privacidad</b> puedes ver qué datos guardamos, cambiar tus permisos, <b>descargar</b> tus datos o <b>borrarlos</b> (derechos ARCO). En este prototipo todo se guarda solo en tu navegador.', chips: ['📄 Aviso de privacidad'], actions: [{ type: 'navigate', to: '#perfil/privacidad' }] }),
    pago: ({ data }) => ({ reply: '💳 Métodos de pago (simulados): ' + data.payments.map((p) => '<b>' + p.name + '</b>').join(', ') + '. Este prototipo no solicita ni guarda datos de tarjetas.', chips: ['🛒 Ver carrito'] }),
    mis_citas: ({ call }) => {
      const a = call('GET', '/api/appointments').body.appointments.filter((x) => x.status === 'confirmada');
      if (!a.length) return { reply: 'No tienes citas próximas. ¿Agendamos una?', chips: ['📅 Agendar cita'] };
      return { reply: 'Tus citas:<ul>' + a.map((x) => '<li><b>' + x.serviceName + '</b> — ' + x.date + ' ' + x.time + '<br><small>' + x.branchName + ' · folio ' + x.id + '</small></li>').join('') + '</ul>Puedes cancelarlas en <b>Mi perfil → Citas</b>.', chips: ['📅 Agendar cita'], actions: [{ type: 'navigate', to: '#perfil/citas' }] };
    }
  };

  return { reply, norm, searchProducts };
});
