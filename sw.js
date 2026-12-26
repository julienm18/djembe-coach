// Service worker : réseau d'abord (toujours la dernière version en ligne), cache en secours (hors ligne).
const CACHE = 'djembe-coach-v4';
const SHELL = ['./', 'index.html', 'style.css', 'js/01-core.js', 'js/02-audio.js', 'js/03-engine.js', 'js/04-summary.js', 'js/05-ui.js', 'js/06-editor.js', 'js/07-game.js', 'js/08-instruments.js', 'js/09-song.js', 'js/10-onboarding.js', 'js/11-progress.js', 'js/12-gestures.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
