// Service worker: app shell in cache (offline), font scaricati e messi in cache al primo uso.
const VERSION = 'muallim-v6';
const SHELL = ['./', 'index.html', 'css/style.css', 'js/morph.js', 'js/vocab.js', 'js/sentences.js', 'js/texts.js',
  'js/de/morph-de.js', 'js/de/vocab-de.js', 'js/de/sentences-de.js', 'js/de/texts-de.js', 'js/i18n.js', 'js/app.js',
  'manifest.webmanifest', 'img/sfondo.svg', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin) {
    // Rete prima (così gli aggiornamenti arrivano), cache se offline.
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  } else if (url.host.endsWith('fonts.googleapis.com') || url.host.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r;
    })));
  }
});
