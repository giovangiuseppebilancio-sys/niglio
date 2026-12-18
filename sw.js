// Service worker di «Officina chiusa».
// Quando pubblicate una nuova versione dell'app, cambiate il numero qui sotto:
// i telefoni scaricheranno i file aggiornati alla prossima apertura.
const VERSIONE = 'officina-v1.16';
const FONT = 'officina-font';
const FILE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});

// Cancella solo le vecchie copie di questa app: altre app sullo stesso sito restano intatte.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('officina-') && n !== VERSIONE && n !== FONT).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Caratteri di Google Fonts: salvati alla prima apertura con internet, poi usati anche offline.
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }

  if (url.origin !== location.origin) return;

  // Pagina: prima la rete (per avere sempre l'ultima versione), senza rete la copia salvata.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const k = r.clone(); caches.open(VERSIONE).then(c => c.put('./index.html', k)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }

  // Altri file (icone, manifest): prima la copia salvata.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
