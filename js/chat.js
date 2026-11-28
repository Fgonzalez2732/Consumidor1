/* =========================================================
   Ahorro+ · chat.js — interfaz de Ahorri (usa POST /api/chat)
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const chat = $('#chat'), body = $('#chatBody'), chips = $('#chatChips'), input = $('#chatInput');
  const { money, esc } = window.App;
  let started = false, busy = false;

  function open(prompt) {
    chat.classList.add('open'); chat.setAttribute('aria-hidden', 'false'); document.body.classList.add('chat-open');
    $('.fab-dot').classList.add('hide');
    if (!started) { started = true; welcome(); }
    if (prompt) setTimeout(() => send(prompt), 500);
    setTimeout(() => input.focus(), 250);
  }
  function close() { chat.classList.remove('open'); chat.setAttribute('aria-hidden', 'true'); document.body.classList.remove('chat-open'); }
  function add(html, who, cls) { const d = document.createElement('div'); d.className = 'msg ' + who + (cls ? ' ' + cls : ''); d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; }
  function setChips(list) { chips.innerHTML = (list || []).map((c) => '<button type="button">' + esc(c) + '</button>').join(''); }
  function welcome() {
    add('¡Hola! 👋 Soy <b>Ahorri</b>, la asistente virtual de <b>Ahorro+</b>. Puedo ayudarte con <b>productos y precios</b>, <b>promociones</b>, <b>citas</b>, <b>envíos</b> y tus <b>puntos</b>.', 'bot');
    add('<small>🔒 No doy diagnósticos, recetas ni dosis. En una emergencia llama al <b>911</b>.</small>', 'bot');
    setChips(['🛒 Ver ofertas', '📅 Agendar cita', '💊 Precio del paracetamol', '⭐ Mis puntos', '🚚 Envíos', '🏪 Sucursales']);
  }

  async function send(text) {
    text = String(text || '').trim();
    if (!text) return;
    if (busy) return setTimeout(() => send(text), 250);
    busy = true; input.value = ''; setChips([]);
    add(esc(text), 'user');
    // Atajos de interfaz
    if (/ver carrito$/i.test(text)) { window.App.openCart(); }
    const typing = add('<div class="typing"><i></i><i></i><i></i></div>', 'bot'); typing.style.padding = '0';
    try {
      const r = await API.post('/api/chat', { message: text });
      await new Promise((res) => setTimeout(res, 250 + Math.min(700, r.reply.length * 3)));
      typing.remove();
      add(r.reply, 'bot', r.safety ? 'safety' : '');
      if (r.productsData && r.productsData.length) {
        add(r.productsData.map((p) => '<div class="mini"><img src="' + p.img + '" alt="' + esc(p.name) + '" data-product="' + p.id + '"><div><b>' + esc(p.name) + '</b><span>' + money(p.price) + (p.old ? '<s>' + money(p.old) + '</s>' : '') + '</span>' + (p.rx ? ' <small style="color:var(--red);font-weight:700">· Receta</small>' : '') + '</div><button class="btn btn-red btn-sm" data-add="' + p.id + '">Agregar</button></div>').join(''), 'bot', 'wide');
      }
      (r.actions || []).forEach((a) => {
        if (a.type === 'refresh') window.App.refreshHeader();
        if (a.type === 'navigate') { if (window.innerWidth > 600) location.hash = a.to; }
        if (a.type === 'openCart') { /* el usuario decide con el botón */ }
        if (a.type === 'track') { /* chip disponible */ }
      });
      setChips(r.chips);
      chat.dataset.lastTrack = (r.actions || []).find((a) => a.type === 'track') ? r.actions.find((a) => a.type === 'track').id : '';
    } catch (e) {
      typing.remove(); add('Ups, tuve un problema para responder (' + esc(e.message) + '). Intenta de nuevo.', 'bot');
    }
    busy = false;
  }

  $('#chatForm').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const t = b.textContent;
    if (/Finalizar compra/.test(t)) { close(); window.App.openCart(); return; }
    if (/Ver seguimiento/.test(t) && chat.dataset.lastTrack) { window.App.track(chat.dataset.lastTrack); return; }
    send(t);
  });
  $('#chatFab').addEventListener('click', () => (chat.classList.contains('open') ? close() : open()));
  $('#chatClose').addEventListener('click', close);
  $('#chatReset').addEventListener('click', async () => { body.innerHTML = ''; await API.post('/api/chat', { message: 'cancelar' }); welcome(); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-open-chat]'); if (b) { e.preventDefault(); open(b.dataset.prompt); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && chat.classList.contains('open') && $('#modal').hidden) close(); });
  setTimeout(() => { if (!started) window.App.toast('🤖 Ahorri: “¿Te ayudo a encontrar algo?”'); }, 12000);
  window.Ahorri = { open, close, send };
})();
