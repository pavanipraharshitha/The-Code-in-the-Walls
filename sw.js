// sw.js — offline support for The Code in the Walls.
//
// * Install: downloads every file listed in precache-manifest.js into a versioned cache. This is all-or-
//   nothing: if any file fails, the install fails and the previous (working) version keeps running.
// * Fetch: same-origin GETs are served cache-first, so the game starts with no network. Anything not
//   cached falls back to the network; a failed navigation falls back to the cached index.html.
// * Update: a new version waits until the old one is no longer in use, then replaces it and deletes
//   the old app cache.
// * Optional language packs (later phases) will live in caches named "ditw-pack-*": they are never
//   deleted by an app update (they are large) and are managed by the page, not by this file.
importScripts('./precache-manifest.js');

const APP_PREFIX = 'ditw-app-';
const APP_CACHE = APP_PREFIX + self.PRECACHE_VERSION;
const scope = self.registration.scope;
const abs = (u) => new URL(u, scope).href;

// All-or-nothing download of every listed file. cache:'reload' bypasses the HTTP cache (no stale files).
async function precacheAll() {
    const cache = await caches.open(APP_CACHE);
    try {
        await cache.addAll(self.PRECACHE_URLS.map((u) => new Request(abs(u), { cache: 'reload' })));
    } catch (err) {
        if (!(await cache.keys()).length) await caches.delete(APP_CACHE);   // don't leave an empty cache behind
        throw err;
    }
}

self.addEventListener('install', (event) => {
    event.waitUntil(precacheAll());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter((n) => n.startsWith(APP_PREFIX) && n !== APP_CACHE).map((n) => caches.delete(n)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;             // never touch cross-origin requests

    event.respondWith((async () => {
        const cache = await caches.open(APP_CACHE);
        const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
        if (hit) return hit;
        try {
            return await fetch(req);
        } catch (err) {
            if (req.mode === 'navigate') {
                const shell = await cache.match(abs('index.html')) || await cache.match(abs('./'));
                if (shell) return shell;
            }
            return new Response('Offline and this file is not in the offline cache.', { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain' } });
        }
    })());
});

// The page can ask whether the offline cache is complete.
self.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'GET_STATUS' && event.ports && event.ports[0]) {
        event.waitUntil((async () => {
            const cache = await caches.open(APP_CACHE);
            const keys = await cache.keys();
            event.ports[0].postMessage({ version: self.PRECACHE_VERSION, cached: keys.length, expected: self.PRECACHE_URLS.length });
        })());
    } else if (data.type === 'REPAIR') {
        // The cache was emptied (e.g. the user cleared storage) while this worker stayed registered.
        event.waitUntil(precacheAll().catch(() => { /* still offline: try again next visit */ }));
    } else if (data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
