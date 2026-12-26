// turingshop 서비스워커: 방문한 페이지를 저장해 두었다가 인터넷이 끊기면 보여 준다.
// - 페이지·CSS·JS·이미지: 인터넷 먼저 → 안 되면 저장해 둔 것 → 그것도 없으면 offline.html
// - Supabase(로그인·DB·결제 승인), 토스 결제는 절대 건드리지 않는다.
// - 결제 페이지(checkout/success/fail)는 저장하지 않는다. 오래된 결제 화면이 열리면 안 되기 때문.
const CACHE = 'turingshop-v1';

const PRECACHE = [
  'offline.html',
  'css/style.css',
  'js/supabase.js',
  'js/config.js',
  'js/pwa.js',
  'images/favicon.svg',
  'images/icons/icon-192.png',
  'images/bag.svg', 'images/keyring.svg', 'images/mug.svg',
  'images/poster.svg', 'images/sticker.svg', 'images/tshirt.svg',
];

const NO_CACHE_PAGES = ['checkout.html', 'success.html', 'fail.html'];
const CDN_HOST = 'cdn.jsdelivr.net';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 라이브러리(supabase-js): 저장해 둔 것 먼저, 뒤에서 새로 받아 갱신
  if (url.hostname === CDN_HOST) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }
  // 우리 사이트가 아닌 곳(Supabase, 토스 등)은 그대로 둔다
  if (url.origin !== self.location.origin) return;

  const page = url.pathname.split('/').pop() || 'index.html';
  const isPayment = NO_CACHE_PAGES.includes(page);

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, { save: !isPayment, fallbackToCache: !isPayment, offlinePage: true }));
  } else {
    event.respondWith(networkFirst(req, { save: true, fallbackToCache: true }));
  }
});

async function networkFirst(req, { save, fallbackToCache, offlinePage = false }) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (save && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    if (fallbackToCache) {
      const hit = await cache.match(req);
      if (hit) return hit;
    }
    if (offlinePage) {
      const off = await cache.match('offline.html');
      if (off) return off;
    }
    throw err;
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const update = fetch(req)
    .then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })
    .catch(() => null);
  return hit || (await update) || Response.error();
}
