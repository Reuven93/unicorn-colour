// Offline cache: the game works without internet after the first visit.
const V = 'unicorn-v1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/colour.js', 'js/pictures.js', 'js/shapes.js', 'js/audio.js', 'js/store.js', 'js/play.js', 'js/vendor/three.module.min.js',
  'voice/big-love-heart.mp3', 'voice/birthday-party.mp3', 'voice/blossom.mp3', 'voice/bubbles.mp3', 'voice/candy-land.mp3', 'voice/cloud-land.mp3', 'voice/confetti.mp3', 'voice/crayon.mp3', 'voice/cupcake.mp3', 'voice/daisy.mp3', 'voice/find-the-stars.mp3', 'voice/flower-garden.mp3', 'voice/flying-in-the-clouds.mp3', 'voice/glitter.mp3', 'voice/honey.mp3', 'voice/hooray-you-found-all-the-stars.mp3', 'voice/let-s-colour.mp3', 'voice/lolly.mp3', 'voice/lovely.mp3', 'voice/magic-fill.mp3', 'voice/magic.mp3', 'voice/mommy-and-baby.mp3', 'voice/moonbeam.mp3', 'voice/my-unicorns.mp3', 'voice/pearl.mp3', 'voice/pick-a-colour-then-tap.mp3', 'voice/princess-castle.mp3', 'voice/princess.mp3', 'voice/rainbow-meadow.mp3', 'voice/rainbow.mp3', 'voice/rubber.mp3', 'voice/shimmer.mp3', 'voice/snowflake.mp3', 'voice/sparkle.mp3', 'voice/stardust.mp3', 'voice/starlight.mp3', 'voice/starry-night.mp3', 'voice/stickers.mp3', 'voice/sugar.mp3', 'voice/twinkle.mp3', 'voice/under-the-sea.mp3', 'voice/unicorn.mp3', 'voice/wow-what-a-beautiful-unicorn-what-is-her-name.mp3', 'voice/you-did-it-tap-done.mp3'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// network first (so updates arrive), cache when offline
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
