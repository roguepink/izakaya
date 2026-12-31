'use strict';
/* =====================================================================
   つなぐ係 —— みんなのスマホで、同じお店の様子(席・会話・料理・曲)を分け合う。
   2つのやり方があり、使う側(app.js)からは同じように見える:
     ・おためしモード(LocalNet): 同じスマホ/パソコンの中だけ。タブを2つ開くと2人になる
     ・本番(CloudNet): お店の「つなぐ係」(Cloudflare・無料の枠)と 部品なしで直接つなぐ。つなぐ係の中身は 非公開の izakaya-naibu/server
   お店のデータの形(1つのお店 = 1つの木):
     meta / state(営業・曲) / queue(リクエスト) / members(入っている人) / seats(席)
     chat(会話) / orders(注文) / tables(席に出ている料理) / events(乾杯などの合図) / reservations(予約)
   ===================================================================== */
var Net = (function () {

  function clone(v) { return v == null ? null : JSON.parse(JSON.stringify(v)); }
  function parts(path) { return String(path || '').split('/').filter(Boolean); }
  function getAt(tree, path) {
    var p = parts(path), cur = tree;
    for (var i = 0; i < p.length; i++) { if (cur == null || typeof cur !== 'object') return null; cur = cur[p[i]]; }
    return cur == null ? null : cur;
  }
  function prune(obj) {   // 中身が空になった枝を消す
    if (!obj || typeof obj !== 'object') return obj;
    Object.keys(obj).forEach(function (k) {
      var v = prune(obj[k]);
      if (v == null || (typeof v === 'object' && Object.keys(v).length === 0)) delete obj[k]; else obj[k] = v;
    });
    return obj;
  }
  function setAt(tree, path, value) {
    var p = parts(path);
    if (!p.length) return value == null ? {} : clone(value);
    var cur = tree;
    for (var i = 0; i < p.length - 1; i++) {
      if (!cur[p[i]] || typeof cur[p[i]] !== 'object') cur[p[i]] = {};
      cur = cur[p[i]];
    }
    if (value == null) delete cur[p[p.length - 1]]; else cur[p[p.length - 1]] = clone(value);
    return prune(tree);
  }
  var PUSH_CHARS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
  var lastPush = 0, lastRand = [];
  function pushId(now) {   // 時間の順に並ぶ名前
    var dup = now === lastPush; lastPush = now;
    var s = '', t = now, i;
    for (i = 7; i >= 0; i--) { s = PUSH_CHARS.charAt(t % 64) + s; t = Math.floor(t / 64); }
    if (!dup) { for (i = 0; i < 12; i++) lastRand[i] = Math.floor(Math.random() * 64); }
    else { for (i = 11; i >= 0 && lastRand[i] === 63; i--) lastRand[i] = 0; lastRand[i]++; }
    for (i = 0; i < 12; i++) s += PUSH_CHARS.charAt(lastRand[i]);
    return s;
  }
  function resolveServer(v, now) {   // {".sv":"timestamp"} を時刻に置きかえる
    if (v && typeof v === 'object') {
      if (v['.sv'] === 'timestamp') return now;
      var o = Array.isArray(v) ? [] : {};
      Object.keys(v).forEach(function (k) { o[k] = resolveServer(v[k], now); });
      return o;
    }
    return v;
  }

  /* ---------- 共通: 木を持って、変わったら知らせる ---------- */
  function Base() { this.tree = {}; this.subs = []; this.offset = 0; this.mode = ''; this.ready = false; }
  Base.prototype.now = function () { return Date.now() + this.offset; };
  Base.prototype.TS = { '.sv': 'timestamp' };
  Base.prototype.get = function (path) { return clone(getAt(this.tree, path)); };
  Base.prototype.on = function (fn) { this.subs.push(fn); if (this.ready) fn(this.tree, ['*']); };
  Base.prototype._emit = function (changed) {
    var t = this.tree; this.subs.forEach(function (fn) { try { fn(t, changed); } catch (e) { console.error(e); } });
  };
  Base.prototype.newKey = function () { return pushId(this.now()); };

  /* ---------- おためしモード ---------- */
  function LocalNet(room) {
    Base.call(this);
    this.mode = 'local';
    this.key = 'iz-local-' + room;
    var self = this;
    this._load();
    try {
      this.ch = new BroadcastChannel(this.key);
      this.ch.onmessage = function () { self._load(); self._emit(['*']); };
    } catch (e) {
      window.addEventListener('storage', function (ev) { if (ev.key === self.key) { self._load(); self._emit(['*']); } });
    }
    this.ready = true;
    setTimeout(function () { self._emit(['*']); }, 0);
  }
  LocalNet.prototype = Object.create(Base.prototype);
  LocalNet.prototype._load = function () {
    try { this.tree = JSON.parse(localStorage.getItem(this.key) || '{}') || {}; } catch (e) { this.tree = this.tree || {}; }
  };
  LocalNet.prototype._save = function (path) {
    try { localStorage.setItem(this.key, JSON.stringify(this.tree)); } catch (e) {}
    try { if (this.ch) this.ch.postMessage(1); } catch (e) {}
    this._emit([parts(path)[0] || '*']);
  };
  LocalNet.prototype.set = function (path, value) {
    this._load(); this.tree = setAt(this.tree, path, resolveServer(value, this.now())); this._save(path);
    return Promise.resolve();
  };
  LocalNet.prototype.update = function (path, obj) {
    this._load(); var self = this, now = this.now();
    Object.keys(obj).forEach(function (k) { self.tree = setAt(self.tree, path + '/' + k, resolveServer(obj[k], now)); });
    this._save(path); return Promise.resolve();
  };
  LocalNet.prototype.push = function (path, value) {
    var k = this.newKey(); this.set(path + '/' + k, value); return Promise.resolve(k);
  };
  LocalNet.prototype.remove = function (path) { return this.set(path, null); };
  LocalNet.prototype.claim = function (path, value, okFn) {   // 空いているときだけ書く(席の取りあい 11-24)
    this._load(); var cur = getAt(this.tree, path);
    if (cur != null && cur !== value && !(okFn && okFn(cur))) return Promise.resolve(false);
    return this.set(path, value).then(function () { return true; });
  };
  LocalNet.prototype.leaveBeacon = function (path) { this.set(path, null); };
  LocalNet.prototype.patchBeacon = function (path, obj) { this.update(path, obj); };

  /* ---------- 本番: つなぐ係(Cloudflare)と WebSocket で話す(部品なし 2026-12-31) ----------
     守り(だれが何を書けるか・だれに会話を見せるか)は 全部 つなぐ係の側にある */
  function deviceKey() {   // この端末だけが知っている鍵(本人のしるし)。大将用とお客さん用で同じもの
    var k = ''; try { k = localStorage.getItem('iz-key') || ''; } catch (e) {}
    if (!/^[0-9a-f]{48}$/.test(k)) {
      k = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(24)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      try { localStorage.setItem('iz-key', k); } catch (e) {}
    }
    return k;
  }
  function CloudNet(server, room, uid) {
    Base.call(this);
    this.mode = 'cloud'; this.server = server.replace(/\/+$/, ''); this.room = room; this.uid = uid; this.key = deviceKey();
    this.role = ''; this.ownerSet = true; this.joined = false; this.seq = 0; this.wait = {}; this.line = []; this.up = false; this.retry = 500; this.onLink = null;
    var self = this;
    this._open();
    setInterval(function () { self._beat(); }, 5000);
    var back = function () { if (document.visibilityState !== 'hidden') self._wake(); };
    document.addEventListener('visibilitychange', back); window.addEventListener('pageshow', back); window.addEventListener('online', back);
  }
  CloudNet.prototype = Object.create(Base.prototype);
  CloudNet.prototype._open = function () {
    var self = this, ws; clearTimeout(this.timer);
    try { ws = this.ws = new WebSocket(this.server.replace(/^http/, 'ws') + '/ws/' + this.room); } catch (e) { this._down(null); return; }
    this.heard = Date.now(); this.opened = Date.now();
    ws.onopen = function () {
      if (self.ws !== ws) return;
      self.heard = Date.now(); var t0 = Date.now();
      self._send({ op: 'hello', uid: self.uid, key: self.key, joined: self.joined }, true).then(function (r) {
        self.offset = r.now - (t0 + Date.now()) / 2; self.role = r.role || ''; self.ownerSet = !!r.ownerSet;
        if (self.joined && !r.joined) self.joined = false;
        self.up = true; self.retry = 500; if (self.onLink) self.onLink(true);
        var L = self.line; self.line = []; L.forEach(function (x) { self._go(x); });
      }, function () { try { ws.close(); } catch (e) {} });
    };
    ws.onmessage = function (ev) {
      if (self.ws !== ws) return;
      self.heard = Date.now(); if (ev.data === 'pong') return;
      var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.id && self.wait[m.id]) { var w = self.wait[m.id]; delete self.wait[m.id]; clearTimeout(w.t); if (m.err) { if (w.path) console.warn('書けませんでした', m.err, m.at || w.path); w.no(new Error(m.err)); } else w.yes(m); return; }
      if (m.e === 'all') { self.tree = m.d || {}; self.ready = true; self._emit(['*']); }
      else if (m.e === 'set') { var ch = {}; (m.d || []).forEach(function (x) { self.tree = setAt(self.tree, x[0], x[1]); ch[parts(x[0])[0] || '*'] = 1; }); self._emit(Object.keys(ch)); }
    };
    ws.onclose = function () { if (self.ws === ws) self._down(ws); };
  };
  CloudNet.prototype._down = function (ws) {   // 切れた → 少し待って つなぎなおす。返事待ちの書きこみは もう一度 送る
    var self = this; this.ws = null; if (this.up && this.onLink) this.onLink(false); this.up = false;
    Object.keys(this.wait).forEach(function (id) { var w = self.wait[id]; delete self.wait[id]; clearTimeout(w.t); if (w.msg) self.line.push(w); else w.no(new Error('down')); });
    clearTimeout(this.timer); this.timer = setTimeout(function () { self._open(); }, this.retry + Math.random() * 300); this.retry = Math.min(this.retry * 2, 15000);
  };
  CloudNet.prototype._beat = function () {
    var n = Date.now(), self = this;
    this.line = this.line.filter(function (x) { if (n - x.at > 15000) { x.no(new Error('down')); return false; } return true; });
    if (!this.ws || document.visibilityState === 'hidden') return;
    if (n - this.heard > 32000 || (!this.up && n - this.opened > 12000)) { var w = this.ws; this._down(w); try { w.close(); } catch (e) {} return; }
    if (this.up && n - this.heard > 14000) { try { this.ws.send('ping'); } catch (e) {} }
  };
  CloudNet.prototype._wake = function () {   // 画面にもどった: 本当につながっているか すぐ確かめる
    var self = this, ws = this.ws; this.retry = 500;
    if (!ws) { this._open(); return; }
    if (!this.up) return;
    var h = this.heard; try { ws.send('ping'); } catch (e) {}
    setTimeout(function () { if (self.ws === ws && self.heard === h) { self._down(ws); try { ws.close(); } catch (e) {} } }, 3500);
  };
  CloudNet.prototype._send = function (msg, now) {
    var self = this;
    return new Promise(function (yes, no) {
      var x = { msg: now ? null : msg, yes: yes, no: no, at: Date.now(), path: msg.path };
      if (now) { x.raw = msg; self._go(x); } else if (self.up) self._go(x); else self.line.push(x);
    });
  };
  CloudNet.prototype._go = function (x) {
    var id = ++this.seq, self = this, m = Object.assign({ id: id }, x.msg || x.raw);
    this.wait[id] = x; x.t = setTimeout(function () { if (self.wait[id]) { delete self.wait[id]; x.no(new Error('slow')); } }, 15000);
    try { this.ws.send(JSON.stringify(m)); } catch (e) { clearTimeout(x.t); delete this.wait[id]; if (x.msg) this.line.push(x); else x.no(e); }
  };
  CloudNet.prototype.set = function (path, value) { return this._send({ op: 'put', path: path, data: value }); };
  CloudNet.prototype.update = function (path, obj) { return this._send({ op: 'patch', path: path, data: obj }); };
  CloudNet.prototype.push = function (path, value) { var k = this.newKey(); return this.set(path + '/' + k, value).then(function () { return k; }); };
  CloudNet.prototype.remove = function (path) { return this.set(path, null); };
  CloudNet.prototype.claim = function (path, value) { return this._send({ op: 'claim', path: path, data: value }).then(function (r) { return !!r.ok; }, function (e) { if (e.message === 'taken') return false; throw e; }); };
  CloudNet.prototype.join = function () { var self = this; return this._send({ op: 'join' }).then(function () { self.joined = true; }); };   // 店に入る: ここから 会話が届く
  CloudNet.prototype.part = function () { this.joined = false; this._send({ op: 'part' }).catch(function () {}); };
  CloudNet.prototype.owner = function (pass) { var self = this; return this._send({ op: 'owner', pass: pass }).then(function (r) { self.role = r.role; self.ownerSet = true; return r; }); };
  /* 画面を閉じるときの 最後の一言(閉じる途中でも送れる sendBeacon で) */
  CloudNet.prototype._bye = function (op) {
    var body = JSON.stringify({ uid: this.uid, key: this.key, ops: [op] }), u = this.server + '/bye/' + this.room;
    try { if (navigator.sendBeacon && navigator.sendBeacon(u, new Blob([body], { type: 'text/plain' }))) return; } catch (e) {}
    try { fetch(u, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }); } catch (e) {}
  };
  CloudNet.prototype.leaveBeacon = function (path) { this._bye({ op: 'put', path: path, data: null }); };
  CloudNet.prototype.patchBeacon = function (path, obj) { this._bye({ op: 'patch', path: path, data: obj }); };

  /* ---------- 合言葉 → 指紋 ---------- */
  function sha256(text) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.reject(new Error('no crypto'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  function connect(room, uid) {
    if (SHOP.SERVER && !/[#&](local|demo)\b/.test(location.hash)) return new CloudNet(SHOP.SERVER, (/[#&]heya=(test\d{1,3})\b/.exec(location.hash) || [])[1] || room, uid);   // 見本(#demo)は 本物に書かない。#heya=test1 は 試しの部屋
    return new LocalNet(room);
  }

  return { connect: connect, sha256: sha256, _pushId: pushId, _setAt: setAt };
})();
