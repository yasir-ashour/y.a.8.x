/* sw.js — موزع عاشور (Offline-First Service Worker v1.0.0) */
const APP_VERSION = '1.0.0';
const CACHE_NAME = `ashour-dist-v${APP_VERSION}`;

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './db.js',
  './wa-engine.js',
  './firebase-sync.js',
  './app.js',
  './manifest.json',
  './icon.svg'
];

const BYPASS_HOSTS = /firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|firebaseinstallations\.googleapis\.com|graph\.facebook\.com|wa\.me|api\.whatsapp\.com/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        CORE_ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {}))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (!req.url.startsWith('http')) return;
  if (BYPASS_HOSTS.test(req.url)) return;

  const isNavigation = req.mode === 'navigate';

  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached && !isNavigation) {
      // تحديث صامت في الخلفية عند توفر الشبكة
      fetch(req).then((res) => {
        if (res && res.ok) {
          caches.open(CACHE_NAME).then((c) => c.put(req, res.clone())).catch(() => {});
        }
      }).catch(() => {});
      return cached;
    }

    try {
      const controller = new AbortController();
      const timer = isNavigation ? setTimeout(() => controller.abort(), 3500) : null;
      const res = await fetch(req, isNavigation ? { signal: controller.signal } : undefined);
      if (timer) clearTimeout(timer);
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
      }
      return res;
    } catch (_) {
      if (cached) return cached;
      if (isNavigation) {
        const shell = await caches.match('./index.html');
        if (shell) return shell;
      }
      return new Response('العمل في وضع عدم الاتصال', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
