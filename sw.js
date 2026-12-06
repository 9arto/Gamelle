// Service worker Gamelle & Panier : fonctionne hors-ligne (magasin, sous-sol…)
const VERSION = 'v80';
// Empreinte de recipes.js : le catalogue (1,3 Mo) n'est retéléchargé que s'il change.
// Valeur imposée par tests/recipes.test.js (sinon le test donne la bonne valeur à recopier).
const CATALOG_VERSION = 'b7d861146d';
const APP_CACHE = `gamelle-app-${VERSION}`;
const CATALOG_CACHE = `gamelle-catalog-${CATALOG_VERSION}`;
const PHOTO_CACHE = 'gamelle-photos-v1'; // photos du catalogue hébergées sur le site (img/recettes/), noms immuables
const IMG_CACHE = 'gamelle-images-v1';   // photos externes (recettes maison)
const IMG_MAX = 250;
const VENDOR_CACHE = 'gamelle-vendor-v1'; // lecteurs de codes-barres / tickets : gros fichiers, conservés d'une version à l'autre
const ASSETS = [
  './', './index.html', './styles.css', './tailwind.css', './app.js', './logic.js', './nutrition.js', './theme.js', './groceries.js', './sync.js', './receipt.js', './ticket.js', './extras.js', './cooking.js',
  './manifest.json', './logo.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(APP_CACHE).then((c) => c.addAll(ASSETS)),
    caches.open(CATALOG_CACHE).then(async (c) => { if (!(await c.match('./recipes.js', { ignoreSearch: true }))) await c.add(new Request('./recipes.js', { cache: 'reload' })); })
  ]));
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (e.data && e.data.type === 'GET_VERSION' && e.ports && e.ports[0]) e.ports[0].postMessage({ version: VERSION });
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![APP_CACHE, CATALOG_CACHE, PHOTO_CACHE, IMG_CACHE, VENDOR_CACHE].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function cacheFirst(name, req) {
  const cache = await caches.open(name);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    return (await caches.match(req, { ignoreSearch: true })) || Response.error();
  }
}

async function trimImages() {
  const cache = await caches.open(IMG_CACHE);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - IMG_MAX; i++) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Photos de recettes : cache d'abord, puis réseau (mémorisées pour le hors-ligne)
  if (req.destination === 'image' && url.origin !== location.origin) {
    e.respondWith(
      caches.open(IMG_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res && (res.ok || res.type === 'opaque')) { cache.put(req, res.clone()); trimImages(); }
          return res;
        } catch (err) {
          return Response.error();
        }
      })
    );
    return;
  }

  if (url.origin !== location.origin) return; // synchro ntfy, QR : réseau uniquement

  // Catalogue de recettes : cache d'abord (le cache change de nom quand recipes.js change)
  if (url.pathname.endsWith('/recipes.js')) {
    e.respondWith(cacheFirst(CATALOG_CACHE, req));
    return;
  }

  // Photos du catalogue (img/recettes/) : cache d'abord, gardées d'une version à l'autre
  if (url.pathname.includes('/img/recettes/')) {
    e.respondWith(cacheFirst(PHOTO_CACHE, req));
    return;
  }

  // Bibliothèques embarquées (vendor/) : cache d'abord, téléchargées une seule fois
  if (url.pathname.includes('/vendor/')) {
    e.respondWith(
      caches.open(VENDOR_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // Pages : réseau d'abord (toujours à jour), cache en secours hors-ligne
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Fichiers de l'app : cache d'abord, mise à jour discrète en arrière-plan
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) caches.open(APP_CACHE).then((c) => c.put(req, res.clone()));
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
