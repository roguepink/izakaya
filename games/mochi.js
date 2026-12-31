/* =====================================================================
   ミニゲーム「鏡もちタワー」(ノブさん 2026-12-31「年末年始用のゲーム。簡単にできて 点数を競える。3D で」)
   左右に動く おもちを、タップで落として 積む。ずれた分だけ 次のおもちが 小さくなる。
   ぴったりは おまけ点。ぴったりが 3回つづくと おもちが 大きくもどる。外したら おしまい(最後に みかんが のる)。
   1段 10点 + ぴったり 5・10・15・20点(つづくほど 大きい)。
   高くなると 町 → 雲の上 → 星 → 月 と 景色が変わる。
   3D の道具は games/_3d.js、スタート画面・点数・おしまい画面は js/game-kit.js。
   ===================================================================== */
(function () {
  'use strict';
  var SEC = 180, H = 0.44, MAXN = 240, RANGE = 2.25, PERFECT = 0.085, SMALL = 0.13;
  var st = null, S = null, o = null, M, Q, V3, SC;
  var PLACE = [[10, 'お屋根より 高い!'], [20, '五重塔より 高い!'], [35, '雲の上!'], [55, '星に とどく!'], [80, '月まで 来た!'], [120, '宇宙いち!']];
  var SKY = [[0, ['#141b46', '#4a3f7e', '#e58a5e']], [12, ['#101a4c', '#33509a', '#8f8fd0']], [26, ['#1a3f8e', '#5aa0dc', '#dceefb']], [42, ['#0a1440', '#233f8a', '#6f8fd6']], [60, ['#04061c', '#0f1640', '#2c2f6c']], [90, ['#02020e', '#170f36', '#43225e']]];

  function build(k) {
    var G = window.IZG3, T = G.T, PI = Math.PI; S = G.stage(k, 34); o = { cy: 0, zoom: 1 }; M = new T.Matrix4(); Q = new T.Quaternion(); V3 = new T.Vector3(); SC = new T.Vector3();
    var sc = S.scene, box = function (x, y, z) { return new T.BoxGeometry(x, y, z); };
    S.light('#ffffff', '#8a7aa8', 1.75, '#fff0d8', 1.7, [3, 7, 4]);
    /* 三方(おそなえの台)と 赤いもうせんの台。おもちは 台の上だけ */
    var b = G.bag(), w = '#e0b27a', w2 = '#b57f48';
    b(box(4.6, 0.5, 4.6), '#c4281f', [0, -1.95, 0], null, null, '#7d1512'); b(box(4.75, 0.06, 4.75), '#e8463a', [0, -1.68, 0]); b(box(4.62, 0.07, 4.62), '#e8b84e', [0, -2.1, 0]);
    b(box(1.75, 1.05, 1.75), w, [0, -1.12, 0], null, null, w2); [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (q) { b(new T.CylinderGeometry(0.3, 0.3, 0.02, 24), '#6d4522', [q[0] * 0.88, -1.12, q[1] * 0.88], [q[1] ? PI / 2 : 0, 0, q[0] ? PI / 2 : 0]); });
    b(box(2.7, 0.1, 2.7), w, [0, -0.55, 0], null, null, w2); [[0, 1], [0, -1]].forEach(function (q) { b(box(2.7, 0.26, 0.08), '#edc592', [0, -0.42, q[1] * 1.31]); b(box(0.08, 0.26, 2.7), '#edc592', [q[1] * 1.31, -0.42, 0]); });
    b(box(2.5, 0.05, 2.5), '#ffffff', [0, -0.3, 0]); b(box(1.95, 0.04, 1.95), '#e23a2a', [0, -0.27, 0], [0, PI / 4, 0]); b(box(1.8, 0.05, 1.8), '#ffffff', [0, -0.255, 0], [0, PI / 4, 0]);
    /* 町の屋根 */
    var R = window.IZGAME._rngOf('machi'); for (var i = 0; i < 46; i++) { var a = PI * 0.93 + R() * PI * 0.66, d = 9 + R() * 19, x = Math.cos(a) * d, z = Math.sin(a) * d, hh = 1 + R() * 2.4, ww = 1.6 + R() * 1.6; b(box(ww, hh, ww), '#5a4a72', [x, hh / 2 - 6, z], [0, PI / 4, 0]); b(new T.ConeGeometry(ww * 0.98, 0.9, 4), i % 4 ? '#e9eefc' : '#cfd8f2', [x, hh - 5.55, z]); for (var j = 0; j < 2; j++) b(box(0.3, 0.34, 0.05), '#ffd98a', [x + ww * 0.36 + (j ? 0.34 : 0), hh * 0.55 - 6, z + ww * 0.36 - (j ? 0.34 : 0)], [0, PI / 4, 0]); }
    b(new T.CylinderGeometry(40, 40, 0.1, 30), '#8f9cc8', [0, -6.05, 0]); 
    for (i = 0; i < 5; i++) { b(new T.ConeGeometry(2.3 - i * 0.25, 0.85, 4), '#b8443a', [-9.6, -2.1 + i * 1.35, -7.5], null, null, '#6a2430'); b(box(1.9 - i * 0.2, 0.8, 1.9 - i * 0.2), '#e8d8c4', [-9.6, -2.85 + i * 1.35, -7.5], [0, PI / 4, 0]); } b(new T.CylinderGeometry(0.05, 0.08, 2, 6), '#e8b84e', [-9.6, 4.9, -7.5]);   // 五重塔
    sc.add(b.mesh());
    /* おもち: 下のふちを 少し暗くして 重なりが見えるように */
    var mg = G.bag(); mg(G.lathe([[0, 0.02], [0.72, 0.0], [0.9, 0.05], [0.985, 0.15], [1.0, 0.24], [0.955, 0.34], [0.82, 0.42], [0.55, 0.46], [0, 0.47]], 40), '#ffffff', null, null, null, '#b7a6b4');
    var geo = mg.geo(), mat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: '#554a50' });
    o.tower = new T.InstancedMesh(geo, mat, MAXN); o.tower.frustumCulled = false; o.tower.setColorAt(0, new T.Color('#fff')); sc.add(o.tower);
    o.now = new T.Mesh(geo, new T.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: '#554a50' })); sc.add(o.now);
    o.bits = new T.InstancedMesh(new T.SphereGeometry(1, 12, 9), new T.MeshLambertMaterial({ color: '#fff6ee' }), 24); o.bits.frustumCulled = false; sc.add(o.bits); o.bitL = [];
    o.shade = new T.Mesh(new T.RingGeometry(0.93, 1, 44), new T.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide })); o.shade.rotation.x = -PI / 2; sc.add(o.shade);   // 落ちる所の しるし
    o.ring = new T.Mesh(new T.RingGeometry(0.86, 1, 48), new T.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); o.ring.rotation.x = -PI / 2; sc.add(o.ring);
    var mk = G.bag(); mk(new T.SphereGeometry(0.36, 20, 14), '#ff9a1f', [0, 0.3, 0], null, [1, 0.86, 1], '#e06a10'); mk(new T.CylinderGeometry(0.03, 0.04, 0.1, 6), '#4a7a2a', [0, 0.63, 0]); mk(new T.SphereGeometry(0.17, 10, 6), '#4f9a3a', [0.16, 0.66, 0], [0, 0, 0.35], [1, 0.14, 0.5]); mk(new T.SphereGeometry(0.17, 10, 6), '#5fae45', [-0.15, 0.66, 0.04], [0, 0.5, -0.35], [1, 0.14, 0.5]); o.mikan = mk.mesh({ shine: 40 }); o.mikan.visible = false; sc.add(o.mikan);
    /* 雲・星・月 */
    var cg = G.bag(); [[0, 0, 0, 1], [0.95, -0.1, 0.1, 0.72], [-0.95, -0.12, 0, 0.78], [0.4, 0.35, -0.1, 0.7], [-0.45, 0.28, 0.1, 0.62], [1.6, -0.25, 0, 0.45], [-1.6, -0.26, 0, 0.45]].forEach(function (q) { cg(new T.SphereGeometry(q[3], 12, 9), '#ffffff', [q[0], q[1], q[2]], null, [1, 0.72, 0.8], '#b9cdf0'); });
    var cl = new T.InstancedMesh(cg.geo(), new T.MeshLambertMaterial({ vertexColors: true }), 18); for (i = 0; i < 18; i++) { a = PI * 0.95 + R() * PI * 0.6; d = 6.5 + R() * 9; M.compose(V3.set(Math.cos(a) * d, 10.5 + R() * 11 - d * 0.55, Math.sin(a) * d), Q.setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 4), SC.setScalar(0.8 + R() * 0.9)); cl.setMatrixAt(i, M); } cl.frustumCulled = false; sc.add(cl);
    var n = 340, sp = new Float32Array(n * 3); for (i = 0; i < n; i++) { a = PI * 0.8 + R() * PI * 0.9; d = 20 + R() * 12; sp[i * 3] = Math.cos(a) * d; sp[i * 3 + 1] = R() * 95 - d * 0.5; sp[i * 3 + 2] = Math.sin(a) * d; } var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); o.stars = new T.Points(sg, new T.PointsMaterial({ map: G.glowTex(), color: '#fff3c8', size: 0.55, transparent: true, opacity: 0, depthWrite: false })); sc.add(o.stars);
    var moon = new T.Mesh(new T.SphereGeometry(3.6, 30, 22), new T.MeshBasicMaterial({ map: G.tex(256, 128, function (g) { g.fillStyle = '#ffe9a6'; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(214,170,90,.45)'; for (var i = 0; i < 30; i++) { g.beginPath(); g.ellipse(R() * 256, 14 + R() * 100, 4 + R() * 13, 3 + R() * 9, 0, 0, 6.3); g.fill(); } }) })); moon.position.set(-13, 25, -13); sc.add(moon);
    S.onResize = function () { cam(0); }; blank();
  }
  function blank() { st = { n: 0, L: [], x: 0, z: 0, r: 1, phase: 'idle', t: 0, combo: 0, best: 0, perf: 0, jig: 9, ringT: 9, plus: 0 }; for (var i = 0; i < MAXN; i++) hide(o.tower, i); o.bitL = []; for (i = 0; i < 24; i++) hide(o.bits, i); o.bits.instanceMatrix.needsUpdate = true; o.mikan.visible = false; o.zoom = 1; o.cy = 0; put(0, 0, 1.12); put(0, 0, 1); st.r = 1; st.n = 0; fresh(); cam(0); }
  function hide(m, i) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); }
  function put(x, z, r) { var i = st.L.length; if (i >= MAXN) return; st.L.push({ x: x, z: z, r: r, y: -0.23 + i * H }); o.tower.setColorAt(i, new S.T.Color(i > 1 && (i - 1) % 10 === 0 ? '#ffd76a' : i % 5 === 4 ? '#ffb9c6' : i % 5 === 1 && i > 2 ? '#d3ecb4' : '#fffaf4')); o.tower.instanceColor.needsUpdate = true; }   // 紅・草もち・10段ごとに 金のおもち
  function top() { return st.L[st.L.length - 1]; }
  function fresh() { var i = st.n, t = top(); st.axis = i % 2; st.dir = i % 4 < 2 ? 1 : -1; st.per = Math.max(1.02, 2.7 - i * 0.052 + (i > 32 ? (i - 32) * 0.03 : 0)); st.t = 0; st.x = t.x; st.z = t.z; st.y = t.y + H + 0.5; st.phase = 'move'; move(); }
  function move() { var t = top(), u = (st.t / st.per + 0.0) % 1, w = u < 0.5 ? 1 - u * 4 : u * 4 - 3, s = st.dir * w * RANGE; if (st.axis) { st.x = t.x; st.z = t.z + s; } else { st.x = t.x + s; st.z = t.z; } }
  function bit(x, y, z, vx, vz, r) { if (o.bitL.length >= 24) o.bitL.shift(); o.bitL.push({ x: x, y: y, z: z, vx: vx, vy: 1.6 + Math.random() * 1.6, vz: vz, r: r, t: 0 }); }

  function drop(k) { st.phase = 'fall'; st.vy = 0; st.seen = true; }
  function land(k) {
    var t = top(), dx = st.x - t.x, dz = st.z - t.z, d = Math.abs(dx) + Math.abs(dz), r = st.r - d / 2, y = t.y + H, i;
    if (r < SMALL || d >= st.r * 1.7) { st.phase = 'miss'; st.t = 0; st.vx = Math.sign(dx) * 1.6; st.vz = Math.sign(dz) * 1.6; st.vy = 1.5; k.shake(1.2); k.fx(0.5, 0.3, 'おっとっと!', '#ffb0a0', 1); return; }
    st.n++; st.jig = 0;
    if (d < PERFECT) {
      st.combo++; st.perf++; st.best = Math.max(st.best, st.combo); r = st.r; var p = 5 * Math.min(4, st.combo); k.add(10 + p); if (st.combo % 3 === 0 && r < 1) { r = Math.min(1, r + 0.16); k.fx(0.5, 0.46, 'おもちが ふくらんだ!', '#ffd0dc'); }
      put(t.x, t.z, r); k.fx(0.5, 0.36, 'ぴったり!' + (st.combo > 1 ? ' ×' + st.combo : ''), '#ffe05a', 1); k.fx(0.5, 0.42, '+' + (10 + p), '#ffffff'); st.ringT = 0; o.ring.position.set(t.x, y + 0.08, t.z); o.ringR = r; if (st.combo >= 3) k.flash('255,220,110', 0.7);
    } else {
      st.combo = 0; k.add(10); put(t.x + dx / 2, t.z + dz / 2, r); k.fx(0.5, 0.42, '+10', '#ffe9b0');
      for (i = 0; i < Math.min(6, 2 + Math.round(d * 5)); i++) { var a = (Math.random() - 0.5) * 1.6, sx = st.axis ? Math.sin(a) : Math.sign(dx) * Math.cos(a), sz = st.axis ? Math.sign(dz) * Math.cos(a) : Math.sin(a); bit(t.x + dx / 2 + sx * st.r * 0.95, y + 0.2, t.z + dz / 2 + sz * st.r * 0.95, sx * (1.2 + Math.random()), sz * (1.2 + Math.random()), Math.min(0.24, 0.07 + d * 0.2) * (0.7 + Math.random() * 0.6)); }
    }
    st.r = r; k.combo('🍡 ' + st.n + '段'); PLACE.forEach(function (q) { if (q[0] === st.n) { k.fx(0.5, 0.24, q[1], '#bfe6ff', 1); k.flash('160,210,255', 1); } });
    if (st.L.length >= MAXN - 1) { finish(); return; } fresh();
  }
  function finish() { var t = top(); st.phase = 'mikan'; st.t = 0; o.mikan.visible = true; o.mikan.position.set(t.x, t.y + H + 5, t.z); o.mikan.scale.setScalar(Math.max(0.6, Math.min(1.25, st.r * 1.3))); }

  function cam(dt) {
    var t = top(), end = st.phase === 'mikan' || st.phase === 'end', tall = t.y + 2.2, want = t.y, z = 1;
    if (end) { var u = Math.min(1, Math.max(0, st.t - 0.15) / 1.3); u = u * u * (3 - 2 * u); z = 1 + u * Math.max(0, Math.min(5.5, tall / 9.2) - 0.45); want = t.y - u * Math.max(0, t.y / 2 - 0.4); }
    o.zoom = z; o.cy += (want - o.cy) * (dt ? Math.min(1, dt * (end ? 9 : 4.5)) : 1);
    var d = S.fit(4.5, 7.2) * z, c = S.camera, sh = o.sh || 0; c.position.set(d * 0.62 + sh, o.cy + 0.5 + d * 0.42, d * 0.62); c.lookAt(sh, o.cy + 0.1, 0);
    var h = st.n - (end ? 0 : 0), i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++; o.h = o.h == null ? 0 : o.h + (h - o.h) * (dt ? Math.min(1, dt * 1.5) : 1); h = o.h; i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++;
    S.sky(SKY[i][1], SKY[i + 1][1], Math.max(0, Math.min(1, (h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])))); o.stars.material.opacity = Math.max(0, Math.min(1, (h - 36) / 14)) + (h < 14 ? 0.35 * (1 - h / 14) : 0);
  }
  function pose(dt) {
    st.jig += dt; st.ringT += dt; var i, L = st.L, n = L.length, w = Math.exp(-st.jig * 5) * Math.sin(st.jig * 24);
    for (i = Math.max(0, n - 26); i < n; i++) { var q = L[i], e = w * 0.2 * Math.max(0, 1 - (n - 1 - i) / 9); M.makeScale(q.r * (1 + e), 1 - e * 1.3, q.r * (1 + e)); M.setPosition(q.x + w * 0.012 * (i % 2 ? 1 : -1), q.y, q.z); o.tower.setMatrixAt(i, M); }   // 上のほうだけ ぷるんと ゆれる(下は もう 動かない)
    if (n < 28) for (; i < n; i++); o.tower.count = n; o.tower.instanceMatrix.needsUpdate = true;
    o.now.visible = st.phase === 'move' || st.phase === 'fall' || st.phase === 'miss'; o.now.position.set(st.x, st.y, st.z); o.now.scale.set(st.r, st.phase === 'fall' ? 1.12 : 1, st.r); if (st.phase !== 'miss') o.now.rotation.set(0, 0, 0);
    var t = top(); o.shade.visible = st.phase === 'move'; o.shade.position.set(t.x, t.y + H + 0.05, t.z); o.shade.scale.setScalar(st.r);
    o.ring.material.opacity = Math.max(0, 1 - st.ringT * 1.9); o.ring.visible = st.ringT < 0.55; o.ring.scale.setScalar((o.ringR || 1) * (1 + st.ringT * 2.4));
    for (i = 0; i < 24; i++) { var p = o.bitL[i]; if (!p || p.t > 2) { hide(o.bits, i); continue; } p.t += dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; M.makeScale(p.r, p.r * 0.8, p.r); M.setPosition(p.x, p.y, p.z); o.bits.setMatrixAt(i, M); } o.bits.instanceMatrix.needsUpdate = true;
  }

  window.IZGAME.register({
    id: 'mochi', title: '🍡 鏡もちタワー', sec: SEC,
    maxScore: function () { return 9999; },
    intro: function () { return '<p>動く おもちを <b>タップで 落として</b> 積み上げよう!</p><p>ずれた分だけ おもちが 小さくなります。<br><b style="color:#ffe05a">ぴったり</b> は おまけ点。3回つづくと 大きくもどる!<br>外したら おしまい。</p>'; },
    init: function (k) { build(k); pose(0); },
    resize: function (k) { if (S) S.resize(k); },
    start: function (k) { o.h = 0; blank(); st.play = 1; pose(0); k.combo('🍡 0段'); if (window.__izgDebug) window.__izgDebug.mochi = st; },
    update: function (k, dt) {
      if (st.phase !== 'fall') st.t += dt;
      if (st.phase === 'move') move();
      else if (st.phase === 'fall') { st.vy += 34 * dt; st.y -= st.vy * dt; if (st.y <= top().y + H) { st.y = top().y + H; land(k); } }
      else if (st.phase === 'miss') { st.vy -= 14 * dt; st.x += st.vx * dt; st.z += st.vz * dt; st.y += st.vy * dt; o.now.rotation.x += st.vz * dt * 1.6; o.now.rotation.z -= st.vx * dt * 1.6; if (st.t > 0.75) finish(); }
      else if (st.phase === 'mikan') { var y = top().y + H - 0.03, u = Math.min(1, st.t / 0.55); o.mikan.position.y = y + (1 - u * u) * 5; if (u >= 1 && !st.done) { st.done = 1; st.jig = 0; k.shake(0.5); k.fx(0.5, 0.2, 'できあがり! ' + st.n + '段', '#ffe05a', 1); } if (st.t > 2.5) { st.phase = 'end'; k.end(); return; } }
      if (k.t > SEC - 4 && (st.phase === 'move' || st.phase === 'fall')) finish();
      o.sh = Math.sin(k.t * 80) * k._shake * 0.05; pose(dt); cam(dt);
    },
    draw: function (k, g, W, H2) {
      g.clearRect(-20, -20, W + 40, H2 + 40); if (!S) return; S.render();
      if (k.phase === 'play' && st.n < 2 && st.phase === 'move') { g.textAlign = 'center'; g.font = 'bold 19px sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText('👆 重なったら タップ!', W / 2, H2 * 0.885); g.fillStyle = '#fff'; g.fillText('👆 重なったら タップ!', W / 2, H2 * 0.885); }
    },
    pointer: function (k, p, type) { if (type === 'down' && k.phase === 'play' && st.phase === 'move' && st.t > 0.12) drop(k); },
    key: function (k, key) { if ((key === ' ' || key === 'Enter') && st.phase === 'move' && st.t > 0.12) drop(k); },
    stop: function () { if (S) S.stop(); S = o = null; },
    result: function () { var n = st.n; return (n >= 80 ? '🏆 月まで とどいた!' : n >= 55 ? '星に手がとどく 高さ!' : n >= 35 ? '雲の上! おみごと!' : n >= 20 ? '五重塔より 高い!' : n >= 10 ? 'お屋根より 高い!' : '小さくても りっぱな 鏡もち!') + '<br>' + n + '段 ・ ぴったり ' + st.perf + '回(さいこう ' + st.best + 'れんぞく)'; }
  });
})();
