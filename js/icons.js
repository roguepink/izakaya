/* ボタンの絵柄(線の絵・1色)。絵文字は 機種で形も色も ばらばらなので、よく使うボタンは これにそろえる(2026-12-29)。
   字の色(currentColor)で描く。a = 差し色(--ic2)の所 */
window.ICON = (function () {
  'use strict';
  var P = {
    view: '<path d="M2.6 12s3.4-6.2 9.4-6.2S21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle class="a" cx="12" cy="12" r="2.9"/>',
    music: '<path d="M9 17.6V5.4l10-2v11.8"/><ellipse class="a" cx="6.4" cy="17.6" rx="2.7" ry="2.2"/><ellipse class="a" cx="16.4" cy="15.2" rx="2.7" ry="2.2"/>',
    beer: '<path class="a" d="M5.2 9.6h10v9a1.9 1.9 0 0 1-1.9 1.9H7.1a1.9 1.9 0 0 1-1.9-1.9z"/><path d="M15.2 11h2.3a2 2 0 0 1 2 2v2.6a2 2 0 0 1-2 2h-2.3"/><path d="M5.6 9.8a2.6 2.6 0 0 1-.4-5 3 3 0 0 1 5-1.2 2.9 2.9 0 0 1 4.7 1.6 2.4 2.4 0 0 1 .2 4.6"/><path d="M8.5 13v4M11.9 13v4"/>',
    camera: '<path d="M3 8.7a2 2 0 0 1 2-2h2.2l1.5-2.2h6.6l1.5 2.2H19a2 2 0 0 1 2 2v8.6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle class="a" cx="12" cy="12.8" r="3.6"/>',
    more: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
    game: '<path d="M7.4 7.2h9.2a5 5 0 0 1 4.9 4.1l.6 3.6a2.6 2.6 0 0 1-4.6 2.1l-1.4-1.8H7.9L6.5 17a2.6 2.6 0 0 1-4.6-2.1l.6-3.6a5 5 0 0 1 4.9-4.1z"/><path d="M8.3 9.7v3.4M6.6 11.4H10"/><circle class="a" cx="15" cy="10.4" r="1"/><circle class="a" cx="17.2" cy="12.5" r="1"/>',
    shirt: '<path class="a" d="M8.5 3.8 3.2 6.6l1.7 4.2 2.4-.9v10h9.4v-10l2.4.9 1.7-4.2-5.3-2.8a3.6 3.6 0 0 1-7 0z"/>',
    orders: '<rect x="5" y="4.6" width="14" height="16" rx="2"/><path class="a" d="M9 3h6v3.4H9z"/><path d="M8.6 11h6.8M8.6 14.6h6.8"/>',
    ai: '<path class="a" d="M4.6 18.5c-1.1-9 1.6-14.8 7.4-14.8s8.5 5.8 7.4 14.8c-1.6.4-2.7.1-3.3-.6H7.9c-.6.7-1.7 1-3.3.6z"/><path d="M7.6 12.2c2.7-.3 4.7-1.4 6-3.3.6 1.7 1.5 2.8 2.8 3.3v1.5a4.4 4.4 0 0 1-8.8 0z"/>',
    lantern: '<path d="M9 3.4h6M9 20.6h6M12 1.8v1.6"/><path class="a" d="M9 5.2h6c2.6 1.6 4 4 4 6.8s-1.4 5.2-4 6.8H9c-2.6-1.6-4-4-4-6.8s1.4-5.2 4-6.8z"/><path d="M5.6 9.2h12.8M5.6 14.8h12.8"/>',
    book: '<path d="M12 6.2C10 4.7 7.2 4.2 3.4 4.4v13.8c3.8-.2 6.6.3 8.6 1.8 2-1.5 4.8-2 8.6-1.8V4.4C16.8 4.2 14 4.7 12 6.2z"/><path d="M12 6.2V20"/>',
    gear: '<path d="M10.4 3h3.2l.5 2.5 1.7.8 2.2-1.3 2.2 2.3-1.3 2.1.7 1.7 2.4.5v3.1l-2.4.5-.7 1.7 1.3 2.1-2.2 2.3-2.2-1.3-1.7.7-.5 2.5h-3.2l-.5-2.5-1.7-.7L6 21.3 3.8 19l1.3-2.1-.7-1.7-2.4-.5v-3.1l2.4-.5.7-1.7L3.8 7.3 6 5l2.2 1.3 1.7-.8z" transform="translate(1.2 1) scale(.9)"/><circle class="a" cx="12" cy="12" r="2.9"/>',
    bot: '<circle class="a" cx="9.6" cy="8" r="3.9"/><path d="M2.8 20c.5-4 3.1-6 6.8-6s6.3 2 6.8 6"/><path d="M18.8 6.5v6M15.8 9.5h6"/>',
    door: '<path d="M5 20.5V4.4a1.2 1.2 0 0 1 1.2-1.2h8.6A1.2 1.2 0 0 1 16 4.4v3M16 16.6v3.9H3.6"/><path class="a" d="M10.4 12h10.8m0 0-3.2-3.2m3.2 3.2L18 15.2"/>',
    face: '<circle cx="12" cy="12" r="8.6"/><path d="M8.4 14.2c.9 1.5 2.1 2.2 3.6 2.2s2.7-.7 3.6-2.2"/><path d="M9 9.6v.6M15 9.6v.6"/>',
    dice: '<rect class="a" x="4" y="4" width="16" height="16" rx="3.6"/><path d="M8.6 8.6h.01M15.4 8.6h.01M12 12h.01M8.6 15.4h.01M15.4 15.4h.01" stroke-width="2.6"/>',
    undo: '<path d="M8.6 5 4 9.5 8.6 14"/><path d="M4.4 9.5h9.2a5.2 5.2 0 0 1 0 10.4H9"/>',
    calendar: '<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.2"/><path d="M3.6 10h16.8M8 2.8v4M16 2.8v4"/><path class="a" d="M7.6 13.2h3.4v3.4H7.6z"/>'
  }, ID = { bMore: 'more', bView: 'view', bMusic: 'music', bMenu: 'beer', bPhoto: 'camera', bGame: 'game', bCos: 'shirt', bOrders: 'orders', bAi: 'ai', bOwner: 'lantern', bBot: 'bot', bLeave: 'door', bHelp: 'book', set: 'gear' };
  function svg(n) { return P[n] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + P[n] + '</svg>' : ''; }
  return { svg: svg, of: function (id, alt) { return ID[id] ? svg(ID[id]) : alt || ''; } };
})();
