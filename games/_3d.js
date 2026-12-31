/* =====================================================================
   立体のゲームの 共通の道具(ノブさん 2026-12-31「重さが変わらないのであれば 3D で」)
   ・3D の部品(three.js)は お店が もう読みこんでいる物を そのまま使う。新しくは 読みこまない。
     (お店の外の ためしのページでは、同じファイルを ここから読みこむ)
   ・遊んでいる間は お店の 3D が休む(app.js の restSync)。だから 描くのは いつも1つだけ。
   ・ゲームを閉じたら 全部 かたづける(dispose)。
   config.js の SHOP.GAMES に three: true と書いたゲームは、js/game-kit.js が 先に このファイルを読む。
   ===================================================================== */
(function () {
  'use strict';
  var T = null, wait = null;
  function ready() {
    if (T) return Promise.resolve(T);
    if (window.IZ3D && window.IZ3D.THREE) { T = window.IZ3D.THREE; return Promise.resolve(T); }
    return wait || (wait = import('../vendor/three/build/three.module.js').then(function (m) { T = m; return T; }, function (e) { wait = null; throw navigator.onLine === false ? e : no3d(); }));
  }
  function no3d() { var e = new Error('3D が使えない'); e.no3d = true; return e; }

  /* 色つきの形を ためて、最後に1つにまとめる(描く回数が 1回になる)。put(形, 色, 場所, 向き, 大きさ, 下の色) */
  function bag() {
    var L = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    function put(geo, col, p, r, s, col2) {
      var g = geo.index ? geo.toNonIndexed() : geo.clone(), P = g.attributes.position, n = P.count, c = new Float32Array(n * 3), a = new T.Color(col), b = col2 ? new T.Color(col2) : null, t = new T.Color(), i, y0 = 1e9, y1 = -1e9;
      if (b) for (i = 0; i < n; i++) { y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
      for (i = 0; i < n; i++) { t.copy(a); if (b) t.lerp(b, 1 - (P.getY(i) - y0) / ((y1 - y0) || 1)); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; }
      p = p || [0, 0, 0]; r = r || [0, 0, 0]; s = s == null ? 1 : s;
      M.compose(new T.Vector3(p[0], p[1], p[2]), Q.setFromEuler(E.set(r[0], r[1], r[2])), s.length ? new T.Vector3(s[0], s[1], s[2]) : new T.Vector3(s, s, s));
      g.applyMatrix4(M); L.push([g.attributes.position.array, g.attributes.normal.array, c]); g.dispose(); geo.dispose(); return put;
    }
    put.geo = function () {
      var n = 0, k = 0, out = [0, 1, 2].map(function () { return null; });
      L.forEach(function (x) { n += x[0].length; });
      out = out.map(function () { return new Float32Array(n); });
      L.forEach(function (x) { for (var j = 0; j < 3; j++) out[j].set(x[j], k); k += x[0].length; });
      var g = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach(function (nm, j) { g.setAttribute(nm, new T.BufferAttribute(out[j], 3)); }); L = []; return g;
    };
    put.mesh = function (opt) { return new T.Mesh(put.geo(), opt && opt.shine ? new T.MeshPhongMaterial({ vertexColors: true, shininess: opt.shine, specular: opt.spec || '#555555' }) : new T.MeshLambertMaterial({ vertexColors: true })); };
    return put;
  }
  function tex(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  function glowTex() {   // 丸い光。平らな画面で描くと うすい所に 色の点々が出た(12-31)ので、数字で 直接作る
    var N = 64, d = new Uint8Array(N * N * 4), i, r; for (i = 0; i < N * N; i++) { r = Math.min(1, Math.hypot(i % N - 31.5, (i / N | 0) - 31.5) / 31); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = 255 * (r < 0.35 ? 1 - r / 0.35 * 0.55 : 0.45 * (1 - r) / 0.65); }
    var t = new T.DataTexture(d, N, N); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
  }
  function lathe(pts, n) { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), n || 28); }

  /* 舞台(3D の画面)を1つ作る。文字や輪は 上に重なる 平らな画面(k.canvas)に描く */
  function stage(k, fov) {
    var c = document.createElement('canvas'), R;
    c.style.cssText = 'position:absolute;left:0;z-index:-1;flex:none;pointer-events:none';   // うしろに置く(前の 平らな画面と 重ねる)
    try { R = new T.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' }); } catch (e) { throw no3d(); }
    k.root.insertBefore(c, k.canvas);
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    var S = { T: T, scene: new T.Scene(), camera: new T.PerspectiveCamera(fov || 45, 1, 0.1, 400), renderer: R, aspect: 1 }, pr = Math.min(window.devicePixelRatio || 1, 2), slow = 0, last = 0, v = new T.Vector3();
    R.setPixelRatio(pr);
    /* 空(上・まん中・下の3色)。画面いっぱいに 先に塗る */
    var sm = new T.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, d: { value: new T.Color() }, m: { value: 0.45 } },
      vertexShader: 'varying float y;void main(){y=position.y*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: 'uniform vec3 a;uniform vec3 b;uniform vec3 d;uniform float m;varying float y;void main(){vec3 c=y>m?mix(b,a,(y-m)/(1.-m)):mix(d,b,y/m);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
    var sky = new T.Mesh(new T.PlaneGeometry(2, 2), sm); sky.frustumCulled = false; sky.renderOrder = -100; S.scene.add(sky);
    var ca = new T.Color(), cb = new T.Color();
    function mix(u, A, B, t) { u.value.copy(ca.set(A)).lerp(cb.set(B), t); }
    S.sky = function (A, B, t) { B = B || A; t = t || 0; mix(sm.uniforms.a, A[0], B[0], t); mix(sm.uniforms.b, A[1], B[1], t); mix(sm.uniforms.d, A[2], B[2], t); };
    S.light = function (up, down, pow, sun, spow, pos) { var h = new T.HemisphereLight(up, down, pow), d = new T.DirectionalLight(sun, spow); d.position.set(pos[0], pos[1], pos[2]); S.scene.add(h, d); S.hemi = h; S.sun = d; };
    S.resize = function (k) { var w = k.canvas.clientWidth || 1, h = k.canvas.clientHeight || 1; c.style.top = k.canvas.offsetTop + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px'; R.setSize(w, h, false); S.aspect = S.camera.aspect = w / h; S.camera.updateProjectionMatrix(); if (S.onResize) S.onResize(); };
    S.fit = function (wide, tall) { var t = Math.tan(S.camera.fov * Math.PI / 360); return Math.max(tall / 2 / t, wide / 2 / t / S.aspect); };   // 横 wide・縦 tall が 全部入る カメラまでの きょり
    S.proj = function (p, k) { v.set(p.x, p.y, p.z).project(S.camera); return [(v.x * 0.5 + 0.5) * k.W, (0.5 - v.y * 0.5) * k.H]; };
    S.render = function () {
      var n = performance.now(), d = n - last; last = n;
      if (d > 26 && d < 200) slow++; else if (slow > 0) slow -= 0.5;   // 重いスマホでは 自分で 粗くする
      if (slow > 40 && pr > 1) { pr = Math.max(1, pr - 0.5); slow = 0; R.setPixelRatio(pr); }
      R.render(S.scene, S.camera);
    };
    S.stop = function () {
      S.scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); var m = o.material; if (m) (m.length ? m : [m]).forEach(function (x) { if (x.map) x.map.dispose(); x.dispose(); }); if (o.isInstancedMesh) o.dispose(); });
      R.dispose(); try { R.forceContextLoss(); } catch (e) {} c.remove();
    };
    S.resize(k);
    return S;
  }
  window.IZG3 = { ready: ready, stage: stage, bag: bag, tex: tex, glowTex: glowTex, lathe: lathe, get T() { return T; } };
})();
