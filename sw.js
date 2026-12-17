'use strict';
// Service worker: lets Dirtdogs install as an app and open with no signal.
// - The page itself is fetched fresh whenever there's a connection, so a new
//   build shows up on the next launch. The cached copy is only for offline.
// - Scripts and styles carry ?v=<build> (added by the deploy), so a cached
//   copy always matches the page that asks for it: those come from cache first.
// - Each copy of the game (live at /Dirtdog/, staging at /Dirtdog/dev/) has its
//   own worker and its own caches, and the live worker leaves /dev/ alone.
// - Saves are not here: they live in Firestore and localStorage as before.
const SCOPE = new URL(self.registration.scope).pathname;
const PREFIX = 'dirtdogs-' + SCOPE + '-';
const CACHE = PREFIX + '__BUILD__'; // the deploy stamps the commit here

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(['./', 'manifest.webmanifest', 'icons/icon-192.png']))
      .catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

async function fromCacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
  return res;
}
async function fromNetworkFirst(req) {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request,
    u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(SCOPE)) return;
  if (!SCOPE.endsWith('/dev/') && u.pathname.startsWith(SCOPE + 'dev/')) return; // staging has its own worker
  e.respondWith(u.searchParams.has('v') ? fromCacheFirst(req) : fromNetworkFirst(req));
});
