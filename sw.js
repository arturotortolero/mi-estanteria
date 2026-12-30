// Red primero, para recibir las novedades; sin conexión, la última copia guardada.
const CACHE = 'estanteria-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'app.js?v=5', 'libros.js?v=3', 'sinopsis.js?v=2', 'manifest.webmanifest']))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), own = u.origin === location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.host);
  if (e.request.method !== 'GET' || !(own || font)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), old = await c.match(e.request);
    if (old && (font || u.pathname.includes('/covers/'))) return old;
    try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; }
    catch (err) { if (old) return old; throw err; }
  })());
});
