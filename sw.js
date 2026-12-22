/* SF Joyería – Service Worker: app instalable + funciona sin conexión */
const CACHE_VERSION = 'sf-joyeria-v10';
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

// Shell crítico (los ?v= deben coincidir con index.html)
const SHELL = [
  './',
  'index.html',
  'styles.css?v=20261221-1',
  'script.js?v=20261221-1',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'logo.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => undefined))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => !k.startsWith(CACHE_VERSION)).map((k) => caches.delete(k))
      ))
      // Quita del shell las URLs de versiones anteriores (?v= viejos)
      .then(() => caches.open(SHELL_CACHE))
      .then((shell) => shell.keys().then((keys) => {
        const current = new Set(SHELL.map((s) => new URL(s, self.location.href).href));
        return Promise.all(keys.filter((r) => !current.has(r.url)).map((r) => shell.delete(r)));
      }))
      .then(() => self.clients.claim())
  );
});

async function pruneRuntime() {
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    const keys = await cache.keys();
    if (keys.length <= 240) return;
    await Promise.all(keys.slice(0, keys.length - 240).map((k) => cache.delete(k)));
  } catch (_) {}
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== location.origin) return;                 // solo recursos del sitio
  if (url.pathname.startsWith('/api/')) return;               // siempre en vivo
  if (url.pathname.includes('/_vercel/')) return;

  // Navegaciones: red primero, con respaldo en caché si no hay internet
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE)
            .then((c) => c.put('index.html', copy))
            .catch(() => undefined);
          return res;
        })
        .catch(() => caches.match('index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  const isStatic = request.destination === 'style'
    || request.destination === 'script'
    || request.destination === 'manifest'
    || url.pathname.endsWith('.webmanifest');

  // CSS/JS/manifest: sirve de caché al instante y actualiza en segundo plano
  if (isStatic) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(RUNTIME_CACHE)
                .then((c) => c.put(request, copy))
                .catch(() => undefined);
            }
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // Imágenes y fuentes: caché primero (con poda de la caché)
  const isAsset = request.destination === 'image'
    || request.destination === 'font'
    || /\.(png|jpe?g|webp|gif|svg|ico|woff2?|ttf|otf)$/i.test(url.pathname);

  if (isAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(RUNTIME_CACHE)
              .then((c) => c.put(request, copy))
              .then(pruneRuntime)
              .catch(() => undefined);
          }
          return res;
        });
      })
    );
  }
});
