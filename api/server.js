/* =========================================================
   Ahorro+ · Servidor API REST (Node.js, sin dependencias)
   Uso:  node api/server.js      → http://localhost:3000
   - Sirve la API en /api/* (misma lógica que el modo demo)
   - Sirve el sitio web estático en /
   - Guarda los datos en api/db.json
   ========================================================= */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { createApi } = require('../js/api-core.js');

const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, '..');
const DB = path.join(__dirname, 'db.json');

let db = {};
try { db = JSON.parse(fs.readFileSync(DB, 'utf8')); } catch (e) { db = {}; }
const store = {
  get: (k) => (db[k] == null ? null : JSON.parse(JSON.stringify(db[k]))),
  set: (k, v) => { if (v == null) delete db[k]; else db[k] = v; fs.writeFile(DB, JSON.stringify(db, null, 2), () => {}); }
};
const api = createApi(store, { mode: 'server' });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.yaml': 'text/yaml; charset=utf-8' };

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
  res.end(body);
}

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  if (req.url.startsWith('/api/')) {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => {
      let body = {};
      if (raw) { try { body = JSON.parse(raw); } catch (e) { return send(res, 400, JSON.stringify({ error: 'JSON no válido' })); } }
      const r = api.handle(req.method, req.url, body);
      console.log(new Date().toISOString().slice(11, 19), req.method, req.url, '→', r.status);
      send(res, r.status, JSON.stringify(r.body));
    });
    return;
  }
  // Archivos estáticos
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) return send(res, 403, 'Prohibido', 'text/plain');
  fs.readFile(file, (e, data) => {
    if (e) return send(res, 404, 'No encontrado', 'text/plain');
    send(res, 200, data, MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
}).listen(PORT, () => {
  console.log('\n  Ahorro+ API lista en  http://localhost:' + PORT);
  console.log('  Sitio web:            http://localhost:' + PORT + '/?api=server');
  console.log('  Endpoints:            http://localhost:' + PORT + '/api/docs\n');
});
