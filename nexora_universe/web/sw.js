/* NEXORA Universe service worker - offline-ready PWA shell + on-demand lesson cache */
const VERSION = 'nexora-universe-v0.3.2';
const CACHE = VERSION;
const MEDIA_CACHE = 'nexora-universe-media-v0.3.2';
const CORE = [
  './',
  './index.html',
  './css/style.css',
  './js/nexora-ui.js',
  './js/diagrams.js',
  './js/app.js',
  './js/learn.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './og-image.png',
  './data/catalog.json',
  './data/youtube.json',
  './NEXORA-120-concepts-video-list.txt'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE && k !== MEDIA_CACHE).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const path = url.pathname;
  const isMedia = /\.(mp4|png|vtt|txt)$/.test(path) || path.includes('/data/concepts/') || path.includes('/api/concept/');
  if (isMedia) {
    // Cache lesson videos / packs on demand so they work offline after first view.
    e.respondWith(
      caches.open(MEDIA_CACHE).then(cache => cache.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        if (res.ok) cache.put(e.request, res.clone()).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'))))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(cached => {
      const fetchPromise = fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
