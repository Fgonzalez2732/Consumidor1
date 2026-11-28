# Ahorro+ · API REST

La API de Ahorro+ tiene **una sola lógica** (`js/api-core.js`) que corre en dos modos:

| Modo | Dónde corre | Cuándo se usa |
|---|---|---|
| **Demo** | En el navegador, guarda en `localStorage` | Por defecto (GitHub Pages, abrir `index.html`) |
| **Servidor** | `node api/server.js` (Node.js, sin instalar nada) | Para demostrar una API real por HTTP |

## Correr el servidor
```bash
node api/server.js
```
- Sitio conectado a la API: http://localhost:3000/?api=server
- Lista de endpoints: http://localhost:3000/api/docs
- Los datos se guardan en `api/db.json`.

También puedes conectar el sitio desde **Mi perfil → API → Conectar servidor**.

## Ejemplos
```bash
curl http://localhost:3000/api/products?category=vitaminas&sort=price_asc
curl -X POST http://localhost:3000/api/cart/items -H "Content-Type: application/json" -d '{"productId":"paracetamol","qty":2}'
curl -X POST http://localhost:3000/api/chat -H "Content-Type: application/json" -d '{"message":"¿cuánto cuesta el omeprazol?"}'
```

La especificación completa está en `openapi.yaml`. Todas las operaciones son **simuladas**.
