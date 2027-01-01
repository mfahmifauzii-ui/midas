// Midas Offline Service Worker (Fase 6 — mirrors Bleed's versioned SW caching strategy).
// Precaches the app shell and lazily caches fonts/WASM; never caches API, MCP, WS or auth paths.

const SW_VERSION = 'midas-sw-v1';
const APP_CACHE = `midas-app-${SW_VERSION}`;
const RUNTIME_CACHE = 'midas-runtime-v1';
const BYPASS_PREFIXES = ['/api/', '/mcp', '/ws', '/auth', '/health'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(APP_CACHE).then((cache) => cache.addAll(['/'])).catch(() => undefined)
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k.startsWith('midas-app-') && k !== APP_CACHE).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (BYPASS_PREFIXES.some((p) => url.pathname.startsWith(p))) return;

    event.respondWith(
        caches.match(req).then((cached) => {
            if (cached) return cached;
            return fetch(req).then((res) => {
                if (res && res.ok && res.type === 'basic') {
                    const copy = res.clone();
                    caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, copy)).catch(() => undefined);
                }
                return res;
            });
        })
    );
});
