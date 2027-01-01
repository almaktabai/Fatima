// Offline copy of the app. Online, always fetch the newest version; offline, use the copy.
const CACHE = 'fatima-v4';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['app', 'ui', 'store', 'lessons', 'ai', 'audio', 'recorder-worklet', 'avatar', 'talk', 'translate', 'activities', 'install', 'progress', 'tutors', 'picker'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fatima-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('.ics')) return;
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  const net = fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(url.origin + url.pathname, copy)); } return r; });
  const slow = new Promise(r => setTimeout(r, 2500)).then(cached); // weak signal: do not make her wait
  e.respondWith(Promise.race([net, slow.then(r => r || net)]).catch(() => cached()).then(r => r || Response.error()));
});
