'use strict';
/* ホーム画面に入れたあと、すぐ開けるようにする(お店の中身は毎回ネットで最新を取りにいく)。
   FILES(覚えるファイル)を変えたときだけ VERSION を 1つ上げる。 */
const VERSION = 'izakaya-v125';
const FILES = ['./', 'install.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png',
  'css/style.css', 'js/boot.js', 'js/gate.js', 'js/config.js', 'js/owner-lib.js', 'js/menu-pics.js', 'js/icons.js', 'img/menu.webp', 'js/avatar-data.js', 'js/net.js', 'js/scene3d.js', 'js/food3d.js', 'js/decor3d.js', 'js/game-kit.js', 'js/app.js',
  'vendor/three/build/three.module.js', 'vendor/three/build/three.core.js', 'shots/1.jpg', 'shots/2.jpg', 'shots/3.jpg', 'guide.html'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;   // 曲・つなぎ先(Firebase)は さわらない
  if (new URL(req.url).pathname.indexOf('/music/') >= 0) return;                      // お店の曲(大きい・とびとびに読む)も さわらない
  const keep = !new URL(req.url).search;   // ?t=… の付いた お知らせなどは 覚えない(開くたびに 1件ずつ たまっていた 11-24)。大将のページは 開いたときに覚える
  /* 電波が弱いとき: 4秒で あきらめて 覚えた版を出す(前は 真っ白のまま 待っていた 2026-12-29)。ページ以外(JS・絵)が取れないときに 入口の HTML を返さない */
  e.respondWith((async () => {
    const net = fetch(req).then((res) => { if (keep && res.status === 200) { const c = res.clone(); caches.open(VERSION).then((x) => x.put(req, c)); } return res; });
    const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
    try { return await (hit ? Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]) : net); }
    catch (err) { net.catch(() => {}); if (hit) return hit; if (req.mode === 'navigate') { const top = await caches.match('./'); if (top) return top; } return Response.error(); }
  })());
});
