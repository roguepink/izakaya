#!/usr/bin/env python3
"""お品書きの写真を作る(js/food3d.js の 3D の料理を そのまま撮る。お金はかからない)。
使い方: python3 tools/make-menu-photos.py   → img/menu.webp と js/menu-pics.js
MENU(js/config.js)に 品を足したり、料理の形を直したりしたら もう一度走らせる。写真が無い品は 絵文字が出る。"""
import base64, functools, http.server, io, json, pathlib, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
S, COLS = 132, 8   # 1品の大きさ(画面では 66px まで)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = """async (S) => {
  const THREE = await import('/vendor/three/build/three.module.js'), F = (await import('/js/food3d.js')).makeFood(THREE);
  const R = 3, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(S * R, S * R, false);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.22; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight('#fff6e6', '#b08a5c', 2.1));
  const k = new THREE.DirectionalLight('#fff0d8', 3.0); k.position.set(-0.5, 1.0, 0.45); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -0.25, right: 0.25, top: 0.25, bottom: -0.25, near: 0.1, far: 3 }); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.002; k.shadow.radius = 5; s.add(k);
  const b2 = new THREE.DirectionalLight('#ffd9a0', 1.1); b2.position.set(0.7, 0.5, -0.8); s.add(b2);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: '#573c28', roughness: 0.85 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
  const out = {};
  for (const m of SHOP.MENU) {
    const g = F.build(m, false, false); if (!g) continue; g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); s.add(g);
    const bx = new THREE.Box3().setFromObject(g), c = bx.getCenter(new THREE.Vector3()), z = bx.getSize(new THREE.Vector3()), tall = z.y > Math.max(z.x, z.z) * 0.8;
    const cam = new THREE.PerspectiveCamera(22, 1, 0.01, 10), d = new THREE.Vector3(0.28, tall ? 0.42 : 0.86, 1).normalize();
    let lo = 0.1, hi = 4; const P = []; for (const x of [bx.min.x, bx.max.x]) for (const y of [bx.min.y, bx.max.y]) for (const w of [bx.min.z, bx.max.z]) P.push(new THREE.Vector3(x, y, w));
    for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2; cam.position.copy(c).addScaledVector(d, t); cam.lookAt(c); cam.updateMatrixWorld(); const ok = P.every((p) => { const q = p.clone().project(cam); return Math.abs(q.x) < 0.8 && Math.abs(q.y) < 0.8 && q.z < 1; }); if (ok) hi = t; else lo = t; }
    cam.position.copy(c).addScaledVector(d, hi); cam.lookAt(c); fl.visible = false; r.render(s, cam); const a = r.domElement.toDataURL('image/png'); fl.visible = true; r.render(s, cam); out[m.id] = [a, r.domElement.toDataURL('image/png')]; s.remove(g);
  }
  return out;
}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--mute-audio']); pg = b.new_page()
    U = f'http://127.0.0.1:{srv.server_address[1]}/'; pg.route('**/_blank', lambda r: r.fulfill(body='<!doctype html><title>_</title>', content_type='text/html')); pg.goto(U + '_blank')
    pg.add_script_tag(url='/js/config.js'); pics = pg.evaluate(JS, S); n = pg.evaluate('SHOP.MENU.length'); b.close()
ids = list(pics); rows = -(-len(ids) // COLS); sheet = Image.new('RGB', (S * COLS, S * rows), (122, 78, 42))
for i, k in enumerate(ids):
    A, im = [Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGBA') for x in pics[k]]; bb = A.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox(); im = im.convert('RGB')
    w, h = bb[2] - bb[0], bb[3] - bb[1]; e = round(max(w, h) * 1.1); cx, cy = (bb[0] + bb[2]) // 2, (bb[1] + bb[3]) // 2
    e = min(e, im.width); x0, y0 = [max(0, min(im.width - e, v - e // 2)) for v in (cx, cy)]; im = im.crop((x0, y0, x0 + e, y0 + e)).resize((S, S), Image.LANCZOS); sheet.paste(im, (i % COLS * S, i // COLS * S))
sheet.save(ROOT / 'img/menu.webp', quality=80, method=6)
(ROOT / 'js/menu-pics.js').write_text('/* tools/make-menu-photos.py が作る。お品書きの写真(img/menu.webp)の 何番目か */\nwindow.MENU_PICS = { cols: %d, rows: %d, at: %s };\n' % (COLS, rows, json.dumps({k: i for i, k in enumerate(ids)})), encoding='utf-8')
print(f'{len(ids)}/{n} 品 → img/menu.webp {(ROOT / "img/menu.webp").stat().st_size // 1024}KB')
