// Keeps a copy on the phone so it works offline. Uses the newest version whenever there is signal.
const C = 'unfurl-5', F = ['./', 'index.html', 'style.css', 'figures.js', 'data.js', 'extras.js', 'app.js', 'font.woff2', 'manifest.webmanifest', 'logo-192.png', 'logo-512.png'];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('unfurl-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.includes('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { } e.waitUntil(registration.showNotification(d.title || 'Time to stretch', { body: d.body || '', icon: 'logo-192.png', badge: 'badge-96.png', tag: 'reminder' })); });
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : clients.openWindow('./'))); });
