/* =====================================================================
   ミニゲーム「初夢だこ」(ノブさん 2026-12-31「年末年始用のゲーム。簡単にできて 点数を競える。3D で」)
   初日の出の空を、たこで飛ぶ。指を すべらせると たこが動く。
   富士 +30 / 鷹 +20 / なすび +10。3つ そろうたびに「一富士二鷹三茄子」+50。かみなり雲は −30。40秒。
   出てくる並びは お店の みんなで 同じ(seed)。
   3D の道具は games/_3d.js、スタート画面・点数・おしまい画面は js/game-kit.js。
   ===================================================================== */
(function () {
  'use strict';
  var SEC = 40, SPD = 15, KZ = -5.2, PT = { f: 30, t: 20, n: 10, k: -30 }, BONUS = 50;
  var st = null, S = null, o = null;
  /* 並び: 道(なめらかな線)にそって 良い物、道から外れた所や 道のとなりに かみなり雲 */
  function plan(seed) {
    var r = window.IZGAME._rngOf('tako:' + seed), L = [], t = 1.6, x = 0, y = 0;
    while (t < SEC - 1.2) {
      var p = t / SEC, tx = r() * 2 - 1, ty = r() * 2 - 1, n = 3 + Math.floor(r() * 3), gap = 0.36 - p * 0.09, kind = r() < 0.5 ? 'n' : r() < 0.6 ? 't' : 'f';
      if (Math.abs(tx - x) < 0.5) tx = x > 0 ? x - 0.9 : x + 0.9;
      for (var i = 0; i < n; i++) { var u = (i + 1) / n; L.push({ t: t, x: x + (tx - x) * u, y: y + (ty - y) * u, k: i === n - 1 ? kind : (r() < 0.72 ? 'n' : 't') }); if (r() < 0.12 + p * 0.42) { var s = r() < 0.5 ? -1 : 1, bx = x + (tx - x) * u + s * (0.85 + r() * 0.3); if (Math.abs(bx) > 1.1) bx = x + (tx - x) * u - s * 0.9; L.push({ t: t, x: bx, y: Math.max(-1, Math.min(1, y + (ty - y) * u + (r() - 0.5) * 0.7)), k: 'k' }); } t += gap; }
      if (p > 0.2 && r() < 0.35 + p * 0.3) { var side = r() < 0.5 ? -1 : 1; for (var j = 0; j < 3; j++) L.push({ t: t + 0.35, x: side * (0.1 + j * 0.45), y: (r() - 0.5) * 1.5, k: 'k' }); t += 0.3; }   // 雲の かべ(片がわは あいている)
      x = tx; y = ty; t += 0.62 - p * 0.22;
    }
    return L;
  }
  function build(k) {
    var G = window.IZG3, T = G.T, PI = Math.PI; S = G.stage(k, 54); o = { sx: 1, sy: 1 };
    var sc = S.scene, R = window.IZGAME._rngOf('sora'), i, a, m = new T.Matrix4();
    sc.fog = new T.Fog('#f2a98c', 26, 95); S.light('#fff2e6', '#9a7ab0', 1.7, '#ffd9a0', 1.9, [2, 5, 3]);
    /* 遠くの 大きな富士山 */
    var fg = new T.ConeGeometry(34, 24, 40, 14, true), P = fg.attributes.position; for (i = 0; i < P.count; i++) { var y = (P.getY(i) + 12) / 24, q = Math.pow(1 - y, 1.55) + 0.075, an = Math.atan2(P.getZ(i), P.getX(i)), b0 = 1 + Math.sin(an * 11) * 0.03 * (1 - y); P.setX(i, Math.cos(an) * 34 * q * b0); P.setZ(i, Math.sin(an) * 34 * q * b0); }
    fg.computeVertexNormals(); var fc = new Float32Array(P.count * 3), c = new T.Color(); for (i = 0; i < P.count; i++) { var yy = (P.getY(i) + 12) / 24, zig = 0.6 + Math.sin(Math.atan2(P.getZ(i), P.getX(i)) * 11) * 0.09; c.set(yy > zig ? '#fff4ee' : '#5a6cae').lerp(new T.Color('#e79a98'), yy > zig ? 0.1 : Math.max(0, 0.55 - yy)); fc[i * 3] = c.r; fc[i * 3 + 1] = c.g; fc[i * 3 + 2] = c.b; } fg.setAttribute('color', new T.BufferAttribute(fc, 3));
    var fuji = new T.Mesh(fg, new T.MeshLambertMaterial({ vertexColors: true, fog: false })); fuji.position.set(-3, 1.2, -88); sc.add(fuji);
    var gt = G.glowTex(), glow = function (col, s, op) { var g = new T.Sprite(new T.SpriteMaterial({ map: gt, color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false })); g.scale.setScalar(s); sc.add(g); return g; };
    o.sun = new T.Mesh(new T.CircleGeometry(4.6, 40), new T.MeshBasicMaterial({ color: '#fff0c0', fog: false })); o.sun.renderOrder = -50; sc.add(o.sun); o.sg = glow('#ffb45a', 44, 0.85); o.sg.renderOrder = -51;
    /* 雲の海 */
    var cg = G.bag(); [[0, 0, 0, 1], [1.1, -0.1, 0.2, 0.75], [-1.1, -0.1, 0.1, 0.8], [0.4, 0.25, -0.3, 0.75], [-0.4, 0.2, 0.4, 0.7]].forEach(function (q) { cg(new T.SphereGeometry(q[3], 10, 7), '#ffffff', [q[0], q[1], q[2]], null, [1.2, 0.55, 1], '#d79ab4'); });
    o.cN = 80; o.cloud = new T.InstancedMesh(cg.geo(), new T.MeshLambertMaterial({ vertexColors: true }), o.cN); o.cloud.frustumCulled = false; sc.add(o.cloud); o.cl = []; for (i = 0; i < o.cN; i++) o.cl.push([(R() - 0.5) * 62, -6.4 - R() * 1.8, -R() * 90, 1.6 + R() * 2.4]);
    /* たこ */
    o.kite = new T.Group(); o.kite.scale.setScalar(0.62); sc.add(o.kite);
    var face = G.tex(256, 320, function (g, w, h) {
      g.fillStyle = '#fff8e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8281e'; g.fillRect(0, 0, w, 46); g.fillRect(0, h - 46, w, 46); g.fillStyle = '#1f3a8a'; g.fillRect(0, 46, w, 10); g.fillRect(0, h - 56, w, 10);
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w / 2, h / 2, 92, 0, 6.3); g.fill(); g.fillStyle = '#d8281e'; g.beginPath(); g.arc(w / 2, h / 2, 82, 0, 6.3); g.fill(); g.fillStyle = '#fff8e8'; g.font = '900 124px "Hiragino Mincho ProN","Yu Mincho",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', w / 2, h / 2 + 6);
      g.strokeStyle = '#2a1712'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); });
    var kg = new T.PlaneGeometry(1.0, 1.25, 8, 1), kp = kg.attributes.position; for (i = 0; i < kp.count; i++) kp.setZ(i, -Math.pow(kp.getX(i) * 2, 2) * 0.13); kg.computeVertexNormals(); o.kite.add(new T.Mesh(kg, new T.MeshLambertMaterial({ map: face, side: T.DoubleSide, emissive: '#5a4038' })));
    o.tails = [-0.36, 0.36].map(function (x) { var g = new T.PlaneGeometry(0.13, 1.9, 1, 14), t = new T.Mesh(g, new T.MeshLambertMaterial({ map: G.tex(16, 128, function (g) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#e23a2a'; g.fillRect(0, i * 16, 16, 16); } }), side: T.DoubleSide, emissive: '#4a3030' })); t.position.set(x, -0.62, 0); t.userData.b = Float32Array.from(g.attributes.position.array); o.kite.add(t); return t; });
    var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(16 * 3), 3)); o.line = new T.Line(lg, new T.LineBasicMaterial({ color: '#fff6e0', transparent: true, opacity: 0.8 })); o.line.frustumCulled = false; sc.add(o.line);
    /* 集める物(同じ形を 使い回す) */
    var g = G.bag(); g(G.lathe([[0, -0.5], [0.2, -0.46], [0.31, -0.3], [0.32, -0.12], [0.24, 0.1], [0.17, 0.28], [0.13, 0.36], [0, 0.4]], 18), '#7a3fc0', null, [0, 0, -0.35], 1.0, '#4a1a86'); g(new T.ConeGeometry(0.2, 0.16, 6), '#3f9a4a', [0.13, 0.34, 0], [0, 0, -0.35]); g(new T.CylinderGeometry(0.035, 0.045, 0.2, 6), '#2f7a3a', [0.19, 0.48, 0], [0, 0, -0.5]); g(new T.SphereGeometry(0.06, 8, 6), '#e6d4ff', [-0.1, 0.0, 0.26], null, [0.7, 1.7, 0.5]);
    var gn = g.geo(); g = G.bag(); g(new T.SphereGeometry(0.2, 12, 9), '#8a5226', null, null, [0.85, 0.9, 1.5]); g(new T.SphereGeometry(0.15, 12, 9), '#fff2dc', [0, 0.14, 0.27]); g(new T.ConeGeometry(0.06, 0.17, 8), '#ffb21e', [0, 0.1, 0.44], [1.8, 0, 0]); [-1, 1].forEach(function (d) { g(new T.SphereGeometry(0.028, 6, 5), '#1a120c', [d * 0.07, 0.18, 0.39]); g(new T.BoxGeometry(0.62, 0.05, 0.32), '#a8682e', [d * 0.42, 0.13, 0], [0, d * 0.12, d * 0.3]); g(new T.BoxGeometry(0.36, 0.04, 0.22), '#fff2dc', [d * 0.82, 0.26, -0.05], [0, d * 0.4, d * 0.14]); }); g(new T.BoxGeometry(0.3, 0.04, 0.26), '#fff2dc', [0, 0, -0.36]);
    var gth = g.geo(); g = G.bag(); g(new T.CylinderGeometry(0.14, 0.52, 0.62, 18), '#3f6fd8', [0, -0.05, 0], null, null, '#2a4aa8'); g(new T.CylinderGeometry(0.13, 0.3, 0.28, 18), '#ffffff', [0, 0.14, 0]); for (i = 0; i < 9; i++) { a = i / 9 * PI * 2; g(new T.ConeGeometry(0.07, 0.17, 5), '#ffffff', [Math.cos(a) * 0.29, -0.06, Math.sin(a) * 0.29], [PI, 0, 0]); }
    var gf = g.geo(); g = G.bag(); [[0, 0, 0, 0.36], [0.34, -0.04, 0, 0.27], [-0.34, -0.04, 0, 0.28], [0.14, 0.2, 0, 0.26], [-0.16, 0.18, 0.05, 0.24]].forEach(function (q) { g(new T.SphereGeometry(q[3], 11, 8), '#5a5470', [q[0], q[1] + 0.1, q[2]], null, 1, '#241f38'); }); [[0, -0.27, 0.35], [-0.05, -0.47, -0.45], [0, -0.66, 0.35]].forEach(function (q) { g(new T.BoxGeometry(0.09, 0.26, 0.06), '#ffe22e', [q[0], q[1], 0.12], [0, 0, q[2]]); }); [-1, 1].forEach(function (d) { g(new T.SphereGeometry(0.055, 7, 5), '#ffffff', [d * 0.13, 0.1, 0.34]); g(new T.SphereGeometry(0.028, 6, 5), '#000000', [d * 0.12, 0.09, 0.39]); g(new T.BoxGeometry(0.15, 0.035, 0.03), '#120e1e', [d * 0.13, 0.18, 0.36], [0, 0, d * 0.45]); });
    var gk = g.geo(); g = null;
    var mats = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: '#444444', emissive: '#2c2220' }), ringG = new T.TorusGeometry(0.62, 0.035, 7, 30), mk = function (geo, ring, n) { var A = []; for (var i = 0; i < n; i++) { var q = new T.Group(); q.add(new T.Mesh(geo, mats)); if (ring) q.add(new T.Mesh(ringG, ring)); q.visible = false; sc.add(q); A.push(q); } return A; }, bm = function (c) { return new T.MeshBasicMaterial({ color: c, fog: false }); };
    o.pool = { n: mk(gn, bm('#ffffff'), 16), t: mk(gth, bm('#ffd23f'), 12), f: mk(gf, bm('#ff5a3a'), 8), k: mk(gk, null, 14) };
    /* きらきら */
    var n = 70; o.pp = []; for (i = 0; i < n; i++) o.pp.push({ t: 9, v: [0, 0, 0] }); var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(999), 3)); o.pt = new T.Points(pg, new T.PointsMaterial({ map: gt, size: 0.34, color: '#ffe48a', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); o.pt.frustumCulled = false; sc.add(o.pt); o.pi = 0;
    S.onResize = function () { var h = Math.tan(S.camera.fov * PI / 360) * -KZ; o.hw = h * S.aspect; o.hh = h; o.sx = Math.min(1.75, o.hw - 0.52); o.sy = Math.min(1.25, h * 0.46); }; S.onResize();
  }
  function reset(seed) { st = { L: plan(seed).map(function (x) { return { t: x.t, x: x.x, y: x.y, k: x.k, done: false, m: null }; }), x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, n: 0, tk: 0, f: 0, set: 0, k: 0, ow: 9, m: 0 }; ['n', 't', 'f', 'k'].forEach(function (q) { o.pool[q].forEach(function (m) { m.visible = false; }); }); o.pp.forEach(function (p) { p.t = 9; }); }
  function burst(x, y, n, sp) { for (var i = 0; i < n; i++) { var p = o.pp[o.pi], a = o.pt.geometry.attributes.position.array, th = Math.random() * 6.3, v = sp * (0.4 + Math.random()); a[o.pi * 3] = x; a[o.pi * 3 + 1] = y; a[o.pi * 3 + 2] = KZ + 0.2; p.t = 0; p.v = [Math.cos(th) * v, Math.sin(th) * v, 1.5]; o.pi = (o.pi + 1) % o.pp.length; } }
  function mark(k) { var d = st.set; k.combo((st.f > d ? '🗻' : '・') + (st.tk > d ? '🦅' : '・') + (st.n > d ? '🍆' : '・') + (d ? ' ×' + d : '')); }
  function take(k, it, wx, wy) {
    var p = S.proj({ x: wx, y: wy, z: KZ }, k), fx = p[0] / k.W, fy = Math.max(0.1, p[1] / k.H - 0.06); k.add(PT[it.k]);
    if (it.k === 'k') { st.k++; st.ow = 0; k.flash('255,235,90', 1.6); k.shake(2); k.fx(fx, fy, 'ビリビリ! −30', '#ff6a4a', 1); return; }
    st[it.k === 't' ? 'tk' : it.k]++; burst(wx, wy, it.k === 'f' ? 16 : 8, it.k === 'f' ? 3 : 2); k.fx(fx, fy, '+' + PT[it.k], it.k === 'f' ? '#ff9a7a' : it.k === 't' ? '#ffe05a' : '#ffffff', it.k === 'f' ? 1 : 0);
    if (Math.min(st.n, st.tk, st.f) > st.set) { st.set++; k.add(BONUS); k.fx(0.5, 0.2, '一富士 二鷹 三茄子!', '#ffe05a', 1); k.fx(0.5, 0.26, '+50', '#ffffff', 1); k.flash('255,200,110', 1); burst(wx, wy, 26, 4.2); }
    mark(k);
  }
  window.IZGAME.register({
    id: 'tako', title: '🪁 初夢だこ', sec: SEC,
    maxScore: function (seed) { var c = { n: 0, t: 0, f: 0 }, s = 0; plan(seed).forEach(function (x) { if (x.k !== 'k') { c[x.k]++; s += PT[x.k]; } }); return s + Math.min(c.n, c.t, c.f) * BONUS; },
    intro: function () { return '<p>初日の出の空へ! <br>指を <b>すべらせて</b> たこを動かそう。</p><div class="izg-leg"><div class="g"><span>🗻 <b>+30</b>　🦅 <b>+20</b>　🍆 <b>+10</b><br>3つ そろうたびに <b style="color:#ffe05a">+50</b></span></div><div class="b"><span>⛈ <b>かみなり雲 −30</b> … よける!</span></div></div><p>40秒。</p>'; },
    init: function (k) { build(k); reset('0'); pose(0, 0.9); },
    resize: function (k) { if (S) S.resize(k); },
    start: function (k, seed) { reset(seed); mark(k); if (window.__izgDebug) window.__izgDebug.tako = st; },
    update: function (k, dt) {
      var ox = st.x, oy = st.y, e = 1 - Math.exp(-dt * 11); st.x += (st.tx - st.x) * e; st.y += (st.ty - st.y) * e;
      if (dt > 0) { st.vx += ((st.x - ox) / dt - st.vx) * 0.25; st.vy += ((st.y - oy) / dt - st.vy) * 0.25; } st.ow += dt;
      for (var i = 0; i < st.L.length; i++) { var it = st.L[i]; if (it.done || it.t > k.t) continue; it.done = true; var wx = it.x * o.sx, wy = it.y * o.sy, r = it.k === 'k' ? 0.42 : 0.6; if (Math.abs(wx - st.x) < r && Math.abs(wy - st.y) < r + 0.1) { it.hit = true; take(k, it, wx, wy); } }
      pose(dt, k.t);
    },
    draw: function (k, g, W, H) {
      g.clearRect(-20, -20, W + 40, H + 40); if (!S) return; var s = k._shake * 0.06; S.camera.position.set(st.x * 0.12 + Math.sin(k.t * 80) * s, 0.25 + st.y * 0.1 + Math.cos(k.t * 67) * s, 0); S.camera.lookAt(st.x * 0.05, 0.25, -20); S.render();
      if (k.phase === 'play' && k.t < 2.4) { g.textAlign = 'center'; g.font = 'bold 19px sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText('👆 指を すべらせて 動かす', W / 2, H * 0.885); g.fillStyle = '#fff'; g.fillText('👆 指を すべらせて 動かす', W / 2, H * 0.885); }
    },
    pointer: function (k, p, type) { if (k.phase !== 'play' || (type !== 'down' && type !== 'move')) return; st.tx = Math.max(-o.sx - 0.1, Math.min(o.sx + 0.1, (p.x * 2 - 1) * o.hw)); st.ty = Math.max(-o.sy - 0.1, Math.min(o.sy + 0.15, (1 - p.y * 2) * o.hh + 0.62)); },   // たこは 指の 少し上(指で かくれない)
    key: function (k, key) { var d = 0.45; if (key === 'ArrowLeft') st.tx -= d; if (key === 'ArrowRight') st.tx += d; if (key === 'ArrowUp') st.ty += d; if (key === 'ArrowDown') st.ty -= d; st.tx = Math.max(-o.sx, Math.min(o.sx, st.tx)); st.ty = Math.max(-o.sy, Math.min(o.sy, st.ty)); },
    stop: function () { if (S) S.stop(); S = o = null; },
    result: function (k) { return (st.set >= 6 ? '🏆 さいこうの 初夢!' : st.set >= 4 ? 'えんぎのいい 一年に!' : st.set >= 2 ? 'いい夢 見られそう!' : 'つぎは 富士を ねらって!') + '<br>🗻 ' + st.f + '　🦅 ' + st.tk + '　🍆 ' + st.n + '<br>3つそろい ' + st.set + '回 ・ かみなり ' + st.k + '回'; }
  });
  var D0 = ['#1c2464', '#8a5a9e', '#f08a6a'], D1 = ['#3f86dc', '#ffc98a', '#ffe9c0'], M = null;
  function pose(dt, t) {
    var T = S.T, i, p = Math.min(1, t / SEC); M = M || new T.Matrix4(); S.sky(D0, D1, p); S.scene.fog.color.set('#c97a8c').lerp(new T.Color('#ffdcb0'), p); S.hemi.intensity = 1.35 + p * 0.7;
    var sy = 2.2 + p * 15; o.sun.position.set(15, sy, -100); o.sg.position.set(15, sy, -99); o.sg.scale.setScalar(38 + p * 16);
    for (i = 0; i < o.cN; i++) { var c = o.cl[i]; c[2] += SPD * dt; if (c[2] > 4) c[2] -= 92; M.makeScale(c[3], c[3] * 0.8, c[3]); M.setPosition(c[0], c[1], c[2]); o.cloud.setMatrixAt(i, M); } o.cloud.instanceMatrix.needsUpdate = true;
    var K = o.kite, jol = Math.max(0, 1 - st.ow * 1.4); K.position.set(st.x + Math.sin(t * 60) * 0.07 * jol, st.y + Math.sin(t * 2.3) * 0.04, KZ); K.rotation.set(-0.28 - st.vy * 0.05, st.vx * 0.05, -st.vx * 0.09 + Math.sin(t * 1.9) * 0.04 + jol * Math.sin(t * 40) * 0.3);
    o.tails.forEach(function (q, n) { var a = q.geometry.attributes.position, b = q.userData.b; for (var j = 0; j < a.count; j++) { var d = 0.95 - b[j * 3 + 1]; a.setXYZ(j, b[j * 3] - st.vx * d * d * 0.09 + Math.sin(t * 7 - d * 4 + n) * 0.09 * d, -d + Math.max(-0.5, Math.min(0.5, -st.vy * d * 0.05)), Math.cos(t * 6 - d * 3 + n) * 0.12 * d); } a.needsUpdate = true; });
    var L = o.line.geometry.attributes.position; for (i = 0; i < 16; i++) { var u = i / 15; L.setXYZ(i, K.position.x * (1 - u) + 0.1 * u, K.position.y * (1 - u) - o.hh * 1.25 * u - Math.sin(u * 3.14) * 0.35, KZ - 0.02 + u * 2.2); } L.needsUpdate = true;
    var used = { n: 0, t: 0, f: 0, k: 0 };
    for (i = 0; i < st.L.length; i++) { var it = st.L[i], z = KZ - (it.t - t) * SPD; if (z < -78 || z > 0.6 || it.hit) continue; var pl = o.pool[it.k], m = pl[used[it.k]]; if (!m) continue; used[it.k]++; m.visible = true; m.position.set(it.x * o.sx, it.y * o.sy, z); var b = m.children[0]; if (it.k === 'k') { b.rotation.z = Math.sin(t * 5 + i) * 0.12; m.scale.setScalar(1.12 + Math.sin(t * 14 + i) * 0.05); } else { b.rotation.y = it.k === 't' ? Math.sin(t * 2 + i) * 0.3 : t * 1.8 + i; b.rotation.z = it.k === 't' ? Math.sin(t * 9 + i) * 0.14 : 0; } }
    ['n', 't', 'f', 'k'].forEach(function (q) { for (var j = used[q]; j < o.pool[q].length; j++) o.pool[q][j].visible = false; });
    var A = o.pt.geometry.attributes.position; o.pp.forEach(function (q, j) { if (q.t > 0.8) { A.setX(j, 999); return; } q.t += dt; A.setXYZ(j, A.getX(j) + q.v[0] * dt, A.getY(j) + q.v[1] * dt, A.getZ(j) + q.v[2] * dt); }); A.needsUpdate = true;
  }
})();
