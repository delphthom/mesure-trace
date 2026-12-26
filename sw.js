// Garde l'application (pas les fonds de carte) disponible hors connexion.
// Changer VERSION si la liste FICHIERS ou l'un des fichiers statiques change.
const VERSION = 'mesure-trace-v1';
const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';
const FICHIERS = [
  './', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png',
  LEAFLET + 'leaflet.css', LEAFLET + 'leaflet.js',
  LEAFLET + 'images/layers.png', LEAFLET + 'images/layers-2x.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms
      .filter(n => n.startsWith('mesure-trace-') && n !== VERSION).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') {
    // Page : version en ligne d'abord, copie locale si le réseau manque.
    e.respondWith(fetch(request).then(r => {
      if (!r.ok) return r;
      const copie = r.clone();
      e.waitUntil(caches.open(VERSION).then(c => c.put('./', copie)));
      return r;
    }).catch(() => caches.match('./')));
  } else if (request.url.startsWith(self.registration.scope) || request.url.startsWith(LEAFLET)) {
    e.respondWith(caches.match(request).then(r => r || fetch(request)));
  }
});
