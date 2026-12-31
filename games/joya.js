/* =====================================================================
   ミニゲーム「除夜の鐘」(ノブさん 2026-12-31「年末年始用のゲーム。簡単にできて 点数を競える。3D で」)
   光の輪が 小さくなって、鐘の まるい所に ぴったり重なった時に タップ → ゴーン。
   12回つく。1回 いちばん良くて 9点 → 12回で 108点(煩悩の数)。
   輪の速さは 1回ごとに ちがう(お店の みんなで 同じ並び)。つくたびに 煩悩が1つ とんで行く。
   3D の道具は games/_3d.js、スタート画面・点数・おしまい画面は js/game-kit.js。
   ===================================================================== */
(function () {
  'use strict';
  var N = 12, SEC = 75, HIT = 0.13;   // HIT: 押してから 木が 鐘に当たるまで(秒)
  var BON = ['ねむい', '食べすぎ', 'あと5分だけ', '夜ふかし', '買いすぎ', '三日ぼうず', 'おかわり', 'やきもち', '言いわけ', 'めんどくさい', 'スマホ見すぎ', 'もう一杯'];
  var A = 1.0, DX = Math.cos(A), DZ = Math.sin(A), BY = 2.45;   // 木が来る方向と、鐘の高さ
  var st = null, S = null, o = null;

  function plan(seed) {
    var r = window.IZGAME._rngOf('joya:' + seed), L = [];
    for (var i = 0; i < N; i++) { var p = i / (N - 1); L.push({ dur: 1.75 - p * 0.75 + (r() - 0.5) * 0.45, trick: i > 3 && r() < 0.45 ? 0.35 + r() * 0.3 : 0 }); }
    return L;
  }
  function point(err) { err = Math.abs(err); return err < 0.034 ? 9 : err < 0.056 ? 8 : err < 0.082 ? 7 : err < 0.115 ? 5 : err < 0.16 ? 3 : err < 0.22 ? 1 : 0; }

  function build(k) {
    var G = window.IZG3, T = G.T, PI = Math.PI; S = G.stage(k, 46); o = {};
    var sc = S.scene, V = function (x, y, z) { return new T.Vector3(x, y, z); }, box = function (x, y, z) { return new T.BoxGeometry(x, y, z); }, cyl = function (a, b, h, n) { return new T.CylinderGeometry(a, b, h, n || 14); };
    sc.fog = new T.Fog('#1b2550', 9, 34);
    S.sky(['#070b22', '#16204a', '#33406e']); S.light('#a9bcff', '#3a3148', 1.5, '#dfe6ff', 1.5, [-3, 6, 5]);
    var fire = new T.PointLight('#ffa04a', 4, 9, 1.6); fire.position.set(-0.3, 1.75, 1.9); sc.add(fire); o.fire = fire;

    /* 雪の地面・石の台・四本柱・屋根 */
    var b = G.bag(), wood = '#6b3a22', dark = '#43241a', stone = '#8a8f9c', snow = '#eef3ff';
    b(new T.CircleGeometry(26, 40), '#c9d4ee', [0, 0, 0], [-PI / 2, 0, 0]);
    b(box(4.5, 0.34, 4.5), stone, [0, 0.17, 0], null, null, '#5d6170'); b(box(4.0, 0.3, 4.0), stone, [0, 0.48, 0], null, null, '#6a6e7c'); b(box(4.02, 0.05, 4.02), snow, [0, 0.645, 0]);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b(cyl(0.12, 0.14, 3.3, 12), wood, [q[0] * 1.55, 2.3, q[1] * 1.55], [q[1] * -0.035, 0, q[0] * 0.035], null, dark); b(cyl(0.21, 0.25, 0.14, 12), stone, [q[0] * 1.6, 0.72, q[1] * 1.6]); });
    [-1, 1].forEach(function (d) { b(box(3.7, 0.2, 0.15), wood, [0, 3.86, d * 1.5]); b(box(0.15, 0.2, 3.7), wood, [d * 1.5, 3.72, 0]); b(box(4.3, 0.12, 0.16), dark, [0, 4.02, d * 1.62]); b(box(0.16, 0.12, 4.3), dark, [d * 1.62, 4.02, 0]); });
    b(box(0.2, 0.24, 3.4), dark, [0, 3.95, 0]);
    for (var e = -9; e <= 9; e++) [-1, 1].forEach(function (d) { b(box(0.07, 0.08, 0.5), '#8a5230', [e * 0.235, 4.12, d * 2.0]); b(box(0.5, 0.08, 0.07), '#8a5230', [d * 2.0, 4.12, e * 0.235]); });   // たるき
    /* 屋根: 四角すいを そらせる */
    var roof = function (r0, h, n, lift) { var g = new T.ConeGeometry(r0, h, 4, n), P = g.attributes.position; for (var i = 0; i < P.count; i++) { var t = (P.getY(i) + h / 2) / h, x = P.getX(i), z = P.getZ(i), kd = Math.max(Math.abs(x + z), Math.abs(x - z)) / (Math.hypot(x, z) * 1.4143 || 1); P.setY(i, P.getY(i) - Math.sin(t * PI) * 0.26 + (1 - t) * (1 - t) * lift * (kd > 0.98 ? 1 : 0)); } g.computeVertexNormals(); return g; };
    b(roof(3.55, 1.7, 6, 0.24), '#39415e', [0, 5.0, 0], [0, PI / 4, 0], null, '#262c44'); b(roof(3.36, 1.62, 6, 0.24), snow, [0, 5.13, 0], [0, PI / 4, 0], [0.97, 1, 0.97], '#b9c8ec');
    b(cyl(0.13, 0.2, 0.3, 10), '#b98a3a', [0, 5.86, 0]); b(new T.SphereGeometry(0.15, 12, 9), '#e8b84e', [0, 6.08, 0]);
    /* うしろの 杉林(雪をかぶる) */
    var R = window.IZGAME._rngOf('ki'); for (var i = 0; i < 26; i++) { var x = (i / 25 - 0.5) * 19 + R() * 0.6, z = -6 - R() * 7, h = 3.4 + R() * 3.4; for (var j = 0; j < 3; j++) b(new T.ConeGeometry(0.95 - j * 0.24, h * 0.46, 7), j % 2 ? '#243a4a' : '#1d3140', [x, h * (0.3 + j * 0.24), z], null, null, '#5c7596'); }
    sc.add(b.mesh());

    /* 鐘(青緑の銅)+ 帯・いぼ・つく所 */
    o.bell = new T.Group(); o.bell.position.set(0, 3.72, 0); sc.add(o.bell);
    var c = G.bag(), y0 = BY - 3.72 - 0.78, cu = '#6fa08c', cu2 = '#3f6457';
    c(G.lathe([[0.6, 0], [0.7, 0], [0.71, 0.09], [0.665, 0.13], [0.64, 0.42], [0.615, 0.8], [0.575, 1.16], [0.5, 1.4], [0.33, 1.53], [0, 1.57]], 40), cu, [0, y0, 0], null, null, cu2);
    [[0.655, 0.3], [0.632, 0.62], [0.602, 1.0]].forEach(function (q) { c(new T.TorusGeometry(q[0] + 0.006, 0.016, 6, 40), '#9cc7ae', [0, y0 + q[1], 0], [PI / 2, 0, 0]); });
    for (var a = 0; a < 20; a++) for (var u = 0; u < 3; u++) { var an = a / 20 * PI * 2, rr = 0.597 - u * 0.018; c(new T.SphereGeometry(0.027, 7, 5), '#a9d2b8', [Math.cos(an) * rr, y0 + 1.07 + u * 0.085, Math.sin(an) * rr]); }
    c(new T.TorusGeometry(0.15, 0.045, 8, 18), cu2, [0, y0 + 1.66, 0], [0, 0.6, 0]);
    c(cyl(0.17, 0.17, 0.05, 24), '#e2b955', [DX * 0.65, y0 + 0.5, DZ * 0.65], [0, -A, PI / 2]); for (var f = 0; f < 8; f++) { var q = f / 8 * PI * 2, s2 = Math.cos(q) * 0.105, u2 = Math.sin(q) * 0.105; c(new T.SphereGeometry(0.036, 8, 6), '#fff0b0', [DX * 0.68 - DZ * s2, y0 + 0.5 + u2, DZ * 0.68 + DX * s2]); }
    o.bell.add(c.mesh({ shine: 46, spec: '#ffdf9a' }));
    o.hit = V(DX * 0.7, y0 + 0.5 + 3.72, DZ * 0.7);

    /* つく木(撞木)。なわで つってある */
    o.log = new T.Group(); sc.add(o.log);
    var l = G.bag(); l(cyl(0.115, 0.125, 1.9, 16), '#c08a52', [1.0, 0, 0], [0, 0, PI / 2], null, '#8a5a30'); l(cyl(0.128, 0.128, 0.12, 16), '#e8d2a0', [0.11, 0, 0], [0, 0, PI / 2]);
    [0.45, 1.55].forEach(function (x) { l(new T.TorusGeometry(0.135, 0.03, 7, 16), '#f3e3b8', [x, 0, 0], [0, PI / 2, 0]); l(cyl(0.02, 0.02, 1.5, 6), '#e3cf9c', [x, 0.86, 0]); });
    l(cyl(0.018, 0.018, 0.9, 6), '#e23a2a', [1.55, -0.5, 0]); l(cyl(0.06, 0.03, 0.2, 8), '#fff3dc', [1.55, -1.0, 0]);
    o.log.add(l.mesh()); o.log.rotation.y = -A;

    /* あんどん 12こ(つくたびに 1つ ともる) */
    var ag = G.bag(); ag(box(0.13, 0.19, 0.13), '#ffffff', [0, 0.15, 0]); var af = G.bag(); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { af(box(0.018, 0.27, 0.018), '#2a1712', [q[0] * 0.066, 0.13, q[1] * 0.066]); }); af(box(0.17, 0.02, 0.17), '#2a1712', [0, 0.25, 0]); af(box(0.17, 0.02, 0.17), '#2a1712', [0, 0.04, 0]);
    o.an = new T.InstancedMesh(ag.geo(), new T.MeshBasicMaterial(), N); var fr = new T.InstancedMesh(af.geo(), new T.MeshLambertMaterial({ vertexColors: true }), N), m = new T.Matrix4(); o.anP = [];
    for (i = 0; i < N; i++) { var ax = (i - (N - 1) / 2) * 0.2, az = 1.86; o.anP.push([ax, 0.8, az]); m.makeScale(1.02, 1.35, 1.02).setPosition(ax, 0.64, az); o.an.setMatrixAt(i, m); fr.setMatrixAt(i, m); o.an.setColorAt(i, new T.Color('#4a4f68')); }
    o.an.frustumCulled = fr.frustumCulled = false; sc.add(o.an, fr);

    /* 月・光・音の輪・雪 */
    var gt = G.glowTex(), glow = function (col, s, x, y, z, op) { var g = new T.Sprite(new T.SpriteMaterial({ map: gt, color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false })); g.scale.setScalar(s); g.position.set(x, y, z); sc.add(g); return g; };
    var moon = new T.Mesh(new T.CircleGeometry(1.0, 36), new T.MeshBasicMaterial({ color: '#fff6d8', fog: false })); moon.position.set(3.5, 10.9, -16); sc.add(moon); glow('#cfd8ff', 6.5, 3.5, 10.9, -16.2, 0.5);
    o.glow = glow('#ffc65a', 2.6, 0, BY, 0.4, 0); o.anG = []; for (i = 0; i < N; i++) o.anG.push(glow('#ffab4a', 0.62, o.anP[i][0], 0.86, o.anP[i][2] + 0.1, 0));
    o.waves = []; for (i = 0; i < 4; i++) { var w = new T.Mesh(new T.RingGeometry(0.93, 1, 56), new T.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false })); w.position.set(0, BY, 0); w.visible = false; sc.add(w); o.waves.push(w); }
    var n = 260, sp = new Float32Array(n * 3); o.sv = new Float32Array(n * 3); for (i = 0; i < n; i++) { sp[i * 3] = (R() - 0.5) * 8; sp[i * 3 + 1] = R() * 7; sp[i * 3 + 2] = (R() - 0.35) * 8; }
    var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); o.snow = new T.Points(sg, new T.PointsMaterial({ map: gt, size: 0.1, color: '#ffffff', transparent: true, depthWrite: false, opacity: 0.95 })); o.snow.frustumCulled = false; sc.add(o.snow);
    S.onResize = cam; cam();
  }
  function cam() { var d = S.fit(3.7, 6.7); S.camera.position.set(-0.25, 2.35, d); o.cz = d; S.camera.lookAt(0.2, 2.75, 0); }

  function next() { st.phase = 'ring'; st.t = 0; var R = st.list[st.i]; st.dur = R.dur; }
  function ringAt() {   // 輪の大きさ(1 = ぴったり)。とちゅうで 速さが変わる回もある(ぴったりの時刻は 同じ)
    var u = st.t / st.dur, R = st.list[st.i], v = 1 - u;
    if (R.trick && u < 1) v = v + Math.sin(u * Math.PI) * R.trick * 0.42;
    return u <= 1 ? 1 + v * 2.5 : Math.max(0, 1 - (u - 1) * st.dur * 2.2);
  }
  function strike(k, miss) {
    var err = st.t - st.dur, p = miss ? 0 : point(err); st.phase = 'swing'; st.t2 = 0; st.p = p; st.late = err > 0; st.from = o.logX;
  }
  function gong(k) {
    var p = st.p, i = st.i, T = S.T; st.phase = 'rest'; st.t = 0; k.add(p); st.res.push(p); st.pow = p / 9;
    o.an.setColorAt(i, new T.Color(p >= 8 ? '#ffe9a8' : p >= 5 ? '#ffbe6a' : p ? '#c9793f' : '#4a4f68')); o.an.instanceColor.needsUpdate = true; o.anG[i].material.opacity = p >= 8 ? 0.95 : p >= 5 ? 0.6 : p ? 0.25 : 0;
    st.streak = p >= 8 ? st.streak + 1 : 0; k.combo((st.streak > 1 ? '🔥' + st.streak + '　' : '') + Math.min(N, i + 2) + ' / ' + N);
    if (!p) { k.fx(0.5, 0.3, 'すかっ…', '#b9c4ea', 1); return; }
    st.bon.push({ s: BON[i], t: 0, x: i % 2 ? 1 : -1 });
    k.fx(0.5, 0.27, p === 9 ? 'ゴーーーン!!' : p >= 7 ? 'ゴーーン!' : p >= 3 ? 'ゴーン' : 'コン…', p === 9 ? '#ffe27a' : '#ffffff', p === 9 ? 2 : 1); k.fx(0.5, 0.34, '+' + p, '#ffd36a', p === 9 ? 1 : 0);
    k.shake(p === 9 ? 1.5 : 0.7); if (p === 9) k.flash('255,214,120', 1.3);
    st.wave = 0; st.swing = 0; var P = o.snow.geometry.attributes.position.array;
    for (var j = 0; j < o.sv.length; j += 3) { var x = P[j], y = P[j + 1] - BY, z = P[j + 2], d = Math.hypot(x, y, z) + 0.5, f = st.pow * 7 / d; o.sv[j] = x / d * f; o.sv[j + 1] = y / d * f; o.sv[j + 2] = z / d * f; }
  }

  window.IZGAME.register({
    id: 'joya', title: '🔔 除夜の鐘', sec: SEC,
    maxScore: function () { return N * 9; },
    intro: function () { return '<p>光の輪が <b>金の丸に ぴったり重なったら</b> タップ!<br>鐘を <b>12回</b> つきます。</p><p>1回 いちばん良くて 9点。<br>全部 決まると <b style="color:#ffe05a">108点</b>(煩悩の数)!</p>'; },
    init: function (k) { st = { list: plan('0'), i: 0, res: [], bon: [], phase: 'idle', t: 0, wave: 9, swing: 9, pow: 0, streak: 0 }; build(k); pose(0, 0); },
    resize: function (k) { if (S) S.resize(k); },
    start: function (k, seed) {
      st = { list: plan(seed), i: 0, res: [], bon: [], phase: 'wait', t: 0, wave: 9, swing: 9, pow: 0, streak: 0 };
      for (var i = 0; i < N; i++) { o.an.setColorAt(i, new S.T.Color('#4a4f68')); o.anG[i].material.opacity = 0; } o.an.instanceColor.needsUpdate = true; o.sv.fill(0);
      k.combo('1 / ' + N); if (window.__izgDebug) window.__izgDebug.joya = st;
    },
    update: function (k, dt) {
      st.t += dt; st.wave += dt; st.swing += dt;
      if (st.phase === 'wait' && st.t > 0.7) next();
      else if (st.phase === 'ring' && st.t > st.dur + 0.26) strike(k, true);
      else if (st.phase === 'swing') { st.t2 += dt; if (st.t2 >= HIT) gong(k); }
      else if (st.phase === 'rest' && st.t > (st.i === N - 1 ? 1.9 : 0.85)) { st.i++; if (st.i >= N) { st.i = N - 1; st.phase = 'end'; k.end(); return; } next(); }
      st.bon.forEach(function (x) { x.t += dt; }); st.bon = st.bon.filter(function (x) { return x.t < 1.5; });
      pose(dt, k.t);
    },
    draw: function (k, g, W, H) {
      g.clearRect(-20, -20, W + 40, H + 40); if (!S) return;
      var sh = k._shake * 0.05; S.camera.position.x = -0.25 + Math.sin(k.t * 80) * sh; S.camera.position.y = 2.35 + Math.cos(k.t * 67) * sh; S.render();
      var p = S.proj(o.hit, k), R = Math.max(26, Math.min(W * 0.105, H * 0.07));
      if (st.phase === 'ring' || st.phase === 'swing' || st.phase === 'wait') { g.strokeStyle = 'rgba(255,214,110,.95)'; g.lineWidth = 4; g.beginPath(); g.arc(p[0], p[1], R, 0, 6.3); g.stroke(); g.strokeStyle = 'rgba(40,16,0,.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], R + 3.5, 0, 6.3); g.stroke(); }
      if (st.phase === 'ring') {
        var q = ringAt(), near = Math.abs(st.t - st.dur) < 0.06; g.strokeStyle = near ? '#ffffff' : 'rgba(190,226,255,' + Math.min(1, 0.25 + st.t * 2.4) + ')'; g.lineWidth = near ? 8 : 5.5; g.beginPath(); g.arc(p[0], p[1], Math.max(2, R * q), 0, 6.3); g.stroke();
        if (st.i === 0) { g.textAlign = 'center'; g.font = 'bold 19px sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText('👆 重なったら タップ!', W / 2, H * 0.885); g.fillStyle = '#fff'; g.fillText('👆 重なったら タップ!', W / 2, H * 0.885); }
      }
      st.bon.forEach(function (x) { var u = x.t / 1.5; g.save(); g.globalAlpha = Math.min(1, (1 - u) * 2); g.translate(W * (0.42 + x.x * u * 0.24), H * (0.5 - u * 0.34)); g.rotate(x.x * u * 0.5); g.font = 'bold ' + Math.round(17 + u * 7) + 'px sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(60,20,80,.8)'; g.strokeText(x.s, 0, 0); g.fillStyle = '#e9c9ff'; g.fillText(x.s, 0, 0); g.restore(); });
    },
    pointer: function (k, p, type) { if (type === 'down' && k.phase === 'play' && st.phase === 'ring' && st.t > 0.25) strike(k); },
    key: function (k, key) { if ((key === ' ' || key === 'Enter') && st.phase === 'ring' && st.t > 0.25) strike(k); },
    stop: function () { if (S) S.stop(); S = o = null; },
    result: function (k) {
      var s = k.score, p = st.res.filter(function (x) { return x === 9; }).length, b = st.res.filter(Boolean).length;
      return (s >= 108 ? '🏆 108点満点! 煩悩が ぜんぶ消えました!' : s >= 90 ? 'お見事! 心まで すっきり!' : s >= 65 ? 'いい音! よい年になりそう!' : s >= 35 ? 'まずまず。煩悩は 少し のこりました' : '煩悩だらけ! それも人生!') + '<br>ゴーーーン!! ' + p + '回 ・ 消えた煩悩 ' + b + 'こ';
    }
  });

  function pose(dt, t) {   // 木・鐘・雪・音の輪を 動かす
    var x, back = 0.95;
    if (st.phase === 'ring') x = 0.22 + back * Math.min(1, st.t / st.dur * 1.15); else if (st.phase === 'swing') { var u = Math.min(1, st.t2 / HIT); x = st.p ? st.from * (1 - u * u) : st.from * (1 - u * 0.55); }
    else if (st.phase === 'rest') x = (st.p ? 0 : st.from * 0.45) + 0.24 * Math.min(1, st.t * 2.2) + Math.sin(st.t * 6) * 0.05 * Math.max(0, 1 - st.t); else x = 0.22 + Math.sin(t * 1.6) * 0.03;
    o.logX = x; o.log.position.set(o.hit.x + DX * x, o.hit.y + x * x * 0.1, o.hit.z + DZ * x);
    var w = st.swing, amp = 0.085 * st.pow * Math.exp(-w * 1.5) * Math.sin(w * 7.5); o.bell.rotation.set(-DZ * amp, 0, DX * amp);
    o.glow.material.opacity = 0.75 * st.pow * Math.exp(-st.wave * 2.4);
    o.waves.forEach(function (m, i) { var a = st.wave - i * 0.13; m.visible = a > 0 && a < 1.25 && st.pow > 0; if (!m.visible) return; m.scale.setScalar(0.7 + a * 4.4); m.lookAt(S.camera.position); m.material.opacity = (1 - a / 1.25) * 0.75 * st.pow; });
    var lit = st.res.filter(function (p) { return p >= 5; }).length; o.fire.intensity = 2.5 + lit * 0.75 + Math.sin(t * 11) * 0.3;
    var P = o.snow.geometry.attributes.position, a = P.array, v = o.sv, dk = Math.exp(-dt * 2.2);
    for (var j = 0; j < a.length; j += 3) { v[j] *= dk; v[j + 1] *= dk; v[j + 2] *= dk; a[j] += (v[j] + Math.sin(t + j) * 0.12) * dt; a[j + 1] += (v[j + 1] - 0.55) * dt; a[j + 2] += v[j + 2] * dt; if (a[j + 1] < 0) { a[j + 1] = 6.5; v[j] = v[j + 1] = v[j + 2] = 0; } if (a[j] > 4.5) a[j] -= 9; else if (a[j] < -4.5) a[j] += 9; if (a[j + 2] > 5.2) a[j + 2] -= 8; }
    P.needsUpdate = true;
  }
})();
