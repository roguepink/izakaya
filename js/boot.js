'use strict';
/* いちばん先に読む小さなファイル(ページに直書きしていた命令を ここへ。守りの設定で 直書きは動かないため 2026-12-29) */
window.addEventListener('error', function (e) {   // 3D のファイルが読めなかったら 代わりを出す
  if (e.target && e.target.tagName === 'SCRIPT' && /scene3d\.js/.test(e.target.src || '')) window.IZ3D_FAIL = 1;
}, true);
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
}
