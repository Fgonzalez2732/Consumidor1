/* =========================================================
   Ahorro+ · api.js — cliente REST
   • Modo DEMO (por defecto, GitHub Pages): las llamadas /api/*
     se resuelven en el navegador con la misma lógica del servidor
     (api-core.js) y se guardan en localStorage.
   • Modo SERVIDOR: abre el sitio con ?api=server (si lo sirve
     api/server.js) o ?api=http://localhost:3000 para usar la API real.
   ========================================================= */
(function () {
  'use strict';
  const KEY = 'ahorroplus_v1';
  const params = new URLSearchParams(location.search);
  let base = params.get('api');
  if (base === 'demo') { try { localStorage.removeItem('ahorroplus_api'); } catch (e) {} base = null; }
  else if (base) { if (base === 'server') base = location.origin; try { localStorage.setItem('ahorroplus_api', base); } catch (e) {} }
  else { try { base = localStorage.getItem('ahorroplus_api'); } catch (e) {} }
  if (location.protocol === 'file:' && base === location.origin) base = null;

  // Almacenamiento del modo demo
  let memory = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(KEY + ':' + k); return v ? JSON.parse(v) : null; } catch (e) { return memory[k] ? JSON.parse(memory[k]) : null; } },
    set(k, v) { const s = v == null ? null : JSON.stringify(v); try { s == null ? localStorage.removeItem(KEY + ':' + k) : localStorage.setItem(KEY + ':' + k, s); } catch (e) { memory[k] = s; } }
  };
  const core = window.AhorroCore.createApi(store, { mode: 'demo' });
  const log = [];
  const listeners = [];

  async function request(method, path, body) {
    const t0 = performance.now();
    let status, data;
    if (base) {
      try {
        const res = await fetch(base.replace(/\/$/, '') + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
        status = res.status; data = await res.json();
      } catch (e) {
        // Si el servidor no responde, se usa el modo demo automáticamente
        console.warn('API remota no disponible, usando modo demo:', e.message);
        base = null; try { localStorage.removeItem('ahorroplus_api'); } catch (x) {}
        listeners.forEach((fn) => fn());
        return request(method, path, body);
      }
    } else {
      await new Promise((r) => setTimeout(r, 90 + Math.random() * 160)); // latencia simulada
      const r = core.handle(method, path, body);
      status = r.status; data = r.body;
    }
    log.unshift({ method, path, status, ms: Math.round(performance.now() - t0), at: new Date().toLocaleTimeString('es-MX') });
    if (log.length > 40) log.pop();
    if (status >= 400) { const e = new Error(data && data.error || 'Error ' + status); e.status = status; e.data = data; throw e; }
    return data;
  }

  window.API = {
    request,
    get: (p) => request('GET', p),
    post: (p, b) => request('POST', p, b || {}),
    put: (p, b) => request('PUT', p, b || {}),
    patch: (p, b) => request('PATCH', p, b || {}),
    del: (p) => request('DELETE', p),
    get mode() { return base ? 'servidor' : 'demo'; },
    get base() { return base; },
    log, routes: core.routes,
    onModeChange: (fn) => listeners.push(fn),
    useDemo() { base = null; try { localStorage.removeItem('ahorroplus_api'); } catch (e) {} listeners.forEach((fn) => fn()); },
    useServer(url) { base = url; try { localStorage.setItem('ahorroplus_api', url); } catch (e) {} listeners.forEach((fn) => fn()); }
  };
})();
