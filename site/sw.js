// Keeps a complete copy on the phone, so it opens at once and works offline.
// Change the number whenever anything in the app changes: that is what tells phones to fetch the new version.
const C = 'unfurl-11', F = ['./', 'index.html', 'style.css', 'figures.js', 'data.js', 'extras.js', 'app.js', 'font.woff2', 'manifest.webmanifest', 'logo-192.png', 'logo-512.png'];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('unfurl-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { } e.waitUntil(registration.showNotification(d.title || 'Time to stretch', { body: d.body || '', icon: 'logo-192.png', badge: 'badge-96.png', tag: 'reminder' })); });
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : clients.openWindow('./'))); });
