// Service worker : l'application fonctionne sans réseau. Les données restent sur le téléphone ;
// seule l'analyse photo, quand tu la lances, envoie ses photos à api.anthropic.com (autre origine, jamais mise en cache ici).
const CACHE = 'resellq-1.2.1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/store.js', 'js/calc.js', 'js/rules.js', 'js/ai.js', 'js/claude-app.js', 'js/vendor/anthropic-sdk.js',
  'fonts/inter-latin-wght-normal.woff2', 'fonts/inter-latin-ext-wght-normal.woff2',
  'icons/logo-mark.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png'];

self.addEventListener('install', (e) => {
  // cache: 'reload' : on prend les fichiers sur le serveur, jamais une vieille copie du cache du navigateur
  // (GitHub Pages autorise 10 min de cache : sans ça, une mise à jour pouvait garder l'ancienne version).
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Cache d'abord (ouverture instantanée, même sans réseau), mise à jour en arrière-plan pour la prochaine ouverture.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const cached = await c.match(req, { ignoreSearch: true });
    const net = fetch(req.url, { cache: 'no-cache' }).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    return (await net) || (await c.match('index.html')) || Response.error();
  }));
});
