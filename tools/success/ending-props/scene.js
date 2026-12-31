// モンヒロサクセスの試合の終わり・優勝・育成の終わりの、立体の題字と表彰台(自作の形だけ・外の絵は使わない)。render.js がブラウザで動かして絵にする
import * as T from 'three';
const R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; document.body.appendChild(R.domElement);
// 映りこみ: 夜の空の青と、窓の灯りの暖かい色
const env = (() => {
  const s = new T.Scene(), c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  [[0, '#dfe9ff'], [0.35, '#a9b7dc'], [0.55, '#7d7f9c'], [0.75, '#c9a98c'], [1, '#6d5a5a']].forEach(([k, v]) => g.addColorStop(k, v)); x.fillStyle = g; x.fillRect(0, 0, 8, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ map: t, side: T.BackSide })));
  const lamp = (w, h, px, py, pz, k, col = '#ffffff') => { const q = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); q.position.set(px, py, pz); q.lookAt(0, 0, 0); s.add(q); };
  lamp(4, 10, -9, 6, 8, 7); lamp(2, 12, 9, 2, 7, 5, '#ffd9a0'); lamp(8, 3, 0, 12, 2, 5);
  return new T.PMREMGenerator(R).fromScene(s, 0.03).texture;
})();
const mt = (c, r = 0.42, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.55, ...o });
const met = (c, r = 0.24) => new T.MeshStandardMaterial({ color: c, metalness: 1, roughness: r, envMapIntensity: 1.25 });
const lit = (c, k = 1.6) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.3 });
const me = (g, m, x = 0, y = 0, z = 0, s = 1, r) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); Array.isArray(s) ? q.scale.set(...s) : q.scale.setScalar(s); if (r) q.rotation.set(...r); q.castShadow = q.receiveShadow = true; return q; };
const sh = (f) => { const s = new T.Shape(); f(s); return s; };
const poly = (P) => sh((s) => { P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); });
const star = (n, a, b, o = Math.PI / 2) => poly(Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a, t = o + i * Math.PI / n; return [Math.cos(t) * r, Math.sin(t) * r]; }));
const ext = (s, d = 0.2, b = 0.08, seg = 6) => { const G = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: seg, curveSegments: 32 }); G.translate(0, 0, -d / 2); return G; };
// ---- 明かりと写し方 ----
const lights = (sc, warm = 1) => {
  const L = (c, i, x, y, z, shadow) => { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -4, right: 4, top: 5, bottom: -5, near: 0.1, far: 30 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 6; } sc.add(l); };
  L('#fff1d8', 2.3, -3.2, 5.5, 6, true); L('#ffb066', 1.2 * warm, 5, 1.2, 3); L('#8fb4ff', 1.5, 4, 5, -5); L('#7fa2ff', 0.8, -6, 1, -2); sc.add(new T.HemisphereLight('#c7d6ff', '#7a5a4a', 0.55));
};
// 画の大きさを決めて写す。box を渡すとその範囲で写す(ふたと箱を同じ場所に重ねるため)
const shoot = (g, w, h, { rot = [0, 0, 0], fov = 22, pad = 1.06, box = null, look = 0 } = {}) => {
  const sc = new T.Scene(); sc.environment = env; g.rotation.set(...rot); sc.add(g); lights(sc); sc.updateMatrixWorld(true);
  const bx = box || new T.Box3().setFromObject(g), c = bx.getCenter(new T.Vector3()), z = bx.getSize(new T.Vector3());
  const cam = new T.PerspectiveCamera(fov, w / h, 0.1, 80), t = Math.tan(fov * Math.PI / 360), d = Math.max(z.y / 2 / t, z.x / 2 / t / (w / h)) * pad + z.z / 2;
  cam.position.set(c.x, c.y + look * d, c.z + d); cam.lookAt(c); cam.updateMatrixWorld(true); R.setSize(w, h); R.render(sc, cam); shoot.cam = cam; return R.domElement.toDataURL('image/png');
};

// ---- 題字(字の輪かくは render.js が字体から取り出して渡す) ----
// pal … 色の組(面・ふち・段)
const PAL = { gold: ['#ffcf2e', '#7a2c06', '#fff1b0'], blue: ['#ffffff', '#12408f', '#7fc4ff'], calm: ['#dfe7f5', '#3a4560', '#93a3c2'] };
const title = (lines, pal) => {
  const g = new T.Group(), Q = PAL[pal];
  lines.forEach((ln, li) => ln.forEach((ch, ci) => {
    const path = new T.ShapePath(); for (const c of ch.cmds) { const [a, b, x, y, u, w] = [c.x, -c.y, c.x1, -c.y1, c.x2, -c.y2]; if (c.type === 'M') path.moveTo(a, b); else if (c.type === 'L') path.lineTo(a, b); else if (c.type === 'Q') path.quadraticCurveTo(x, y, a, b); else if (c.type === 'C') path.bezierCurveTo(x, y, u, w, a, b); }
    const shapes = path.toShapes(false), q = new T.Group();
    const face = mt(Q[0], 0.2, { clearcoat: 1, emissive: Q[0], emissiveIntensity: 0.12 });
    shapes.forEach((s) => { const mk = (d, bt, bs, z, m) => { const G = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 6, curveSegments: 14 }); q.add(me(G, m, 0, 0, z)); }; mk(0.16, 0.06, 0.13, -0.24, mt(Q[1], 0.5)); mk(0.14, 0.05, 0.075, -0.06, mt(Q[2], 0.25, { clearcoat: 1, metalness: 0.3 })); mk(0.1, 0.05, 0.012, 0.13, face); });
    q.position.set(ch.x, ch.y + 0.07 * Math.sin(ci * 2.1 + li), 0); q.rotation.z = 0.05 * Math.sin(ci * 1.9 + li * 2 + 0.6); g.add(q);
  }));
  return g;
};
// 優勝の表彰台(白い石の3段・金の縁・赤いじゅうたん・まん中に金の星)
const podium = () => {
  const g = new T.Group(), stone = (c = '#f6ecd8') => mt(c, 0.5, { clearcoat: 0.25 }), gold = met('#ffc23a', 0.22), red = mt('#c81f38', 0.75, { clearcoat: 0, sheen: 1, sheenColor: new T.Color('#ff8a9a'), sheenRoughness: 0.5 });
  const slab = (w, h, d, x, y, z, m) => { const s = sh((q) => { const r = 0.14, a = w / 2, b = d / 2; q.moveTo(-a + r, -b); q.lineTo(a - r, -b); q.quadraticCurveTo(a, -b, a, -b + r); q.lineTo(a, b - r); q.quadraticCurveTo(a, b, a - r, b); q.lineTo(-a + r, b); q.quadraticCurveTo(-a, b, -a, b - r); q.lineTo(-a, -b + r); q.quadraticCurveTo(-a, -b, -a + r, -b); }), G = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 5, curveSegments: 16 }); G.rotateX(-Math.PI / 2); return me(G, m, x, y, z); };
  for (const [w, h, d, x, z] of [[2.5, 1.5, 2.0, 0, 0], [2.1, 0.92, 1.8, -2.25, 0.02], [2.1, 0.66, 1.8, 2.25, 0.02]]) { g.add(slab(w, h, d, x, 0, z, stone()), slab(w + 0.12, 0.14, d + 0.12, x, h - 0.04, z, gold), slab(w + 0.14, 0.16, d + 0.14, x, -0.06, z, gold)); }
  g.add(slab(1.7, 0.07, 1.96, 0, 1.63, 0.12, red), me(new T.BoxGeometry(1.7, 1.62, 0.06), red, 0, 0.86, 1.1), ...[-0.85, 0.85].map((x) => me(new T.BoxGeometry(0.07, 1.66, 0.075), gold, x, 0.86, 1.1)));
  g.add(me(ext(star(5, 0.5, 0.24), 0.08, 0.09), gold, 0, 0.82, 1.2), me(ext(star(5, 0.27, 0.13), 0.06, 0.07), met('#dfe6f2', 0.25), -2.25, 0.44, 1.02), me(ext(star(5, 0.22, 0.105), 0.06, 0.07), met('#d08a4c', 0.3), 2.25, 0.32, 1.02));
  return g;
};
const sph = (r = 1, a = 48, b = 32) => new T.SphereGeometry(r, a, b), cyl = (a, b, h, n = 56) => new T.CylinderGeometry(a, b, h, n);
const lathe = (P, m, n = 64) => me(new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), n), m);
const heart = (k) => sh((q) => { q.moveTo(0, -0.95 * k); q.bezierCurveTo(-0.55 * k, -0.5 * k, -1.05 * k, -0.1 * k, -1.05 * k, 0.38 * k); q.bezierCurveTo(-1.05 * k, k, -0.25 * k, 1.08 * k, 0, 0.5 * k); q.bezierCurveTo(0.25 * k, 1.08 * k, 1.05 * k, k, 1.05 * k, 0.38 * k); q.bezierCurveTo(1.05 * k, -0.1 * k, 0.55 * k, -0.5 * k, 0, -0.95 * k); });
// ---- 休む・遊ぶ・通院の小物(56-monsuc-care.jsx) ----
// 遊びのボール: 6色の布をぬい合わせた玉。ぬい目は少しへこませる
const ball = () => { const g = new T.Group(), C = ['#ff4d5e', '#fff6e4', '#ffc62e', '#3f9bff', '#fff6e4', '#42c77a']; C.forEach((c, i) => { const G = new T.SphereGeometry(1, 24, 48, i * Math.PI / 3, Math.PI / 3), P = G.attributes.position; for (let j = 0; j < P.count; j++) { const x = P.getX(j), y = P.getY(j), z = P.getZ(j), u = G.attributes.uv.getX(j), k = 1 + 0.045 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.5; P.setXYZ(j, x * k, y * (0.99 + 0.02 * Math.sin(u * Math.PI)), z * k); } G.computeVertexNormals(); g.add(me(G, mt(c, 0.5, { clearcoat: 0.45 }))); }); for (const y of [-1, 1]) g.add(me(cyl(0.2, 0.2, 0.08), mt('#fff6e4', 0.4), 0, y * 0.985, 0)); return g; };
// 診察かばん: 革のかばん・金の口金・持ち手・ハートの印
const bag = () => { const g = new T.Group(), lea = mt('#a8552a', 0.5, { clearcoat: 0.5 }), dk = mt('#6b2f14', 0.6), gold = met('#ffc23a', 0.22), side = sh((q) => { q.moveTo(-1.35, -0.85); q.quadraticCurveTo(-1.5, -0.85, -1.48, -0.6); q.lineTo(-1.2, 0.45); q.quadraticCurveTo(-1.1, 0.75, -0.8, 0.75); q.lineTo(0.8, 0.75); q.quadraticCurveTo(1.1, 0.75, 1.2, 0.45); q.lineTo(1.48, -0.6); q.quadraticCurveTo(1.5, -0.85, 1.35, -0.85); });
  g.add(me(ext(side, 1.0, 0.16, 8), lea), me(new T.BoxGeometry(2.0, 0.16, 0.5), gold, 0, 0.86, 0), me(cyl(0.12, 0.12, 0.24), gold, 0, 0.94, 0.26, 1, [Math.PI / 2, 0, 0]), me(new T.BoxGeometry(2.95, 0.18, 1.2), dk, 0, -0.93, 0)); const h = new T.CatmullRomCurve3([[-0.62, 0.9, 0], [-0.55, 1.32, 0], [0, 1.48, 0], [0.55, 1.32, 0], [0.62, 0.9, 0]].map((v) => new T.Vector3(...v))); g.add(me(new T.TubeGeometry(h, 40, 0.095, 14), dk)); g.add(me(cyl(0.52, 0.52, 0.1), mt('#fff6e4', 0.4), 0, -0.1, 0.72, 1, [Math.PI / 2, 0, 0]), me(ext(heart(0.32), 0.08, 0.05), mt('#ff4d6a', 0.25, { clearcoat: 1 }), 0, -0.08, 0.82)); for (const x of [-0.95, 0.95]) g.add(me(new T.BoxGeometry(0.2, 1.62, 0.05), dk, x, -0.08, 0.68)); return g; };
// 飲み薬: 緑の薬の入ったびん・コルクの栓・葉の札
const med = () => { const g = new T.Group(); g.add(lathe([[0, -1.2], [0.74, -1.2], [0.84, -1.08], [0.84, 0.3], [0.62, 0.66], [0.32, 0.8], [0.32, 1.1], [0.4, 1.14], [0.4, 1.24], [0, 1.24]], mt('#5fd48a', 0.12, { clearcoat: 1, emissive: '#2aa35a', emissiveIntensity: 0.28 })), me(cyl(0.3, 0.27, 0.42), mt('#c08a4e', 0.8), 0, 1.4, 0), me(new T.CylinderGeometry(0.86, 0.86, 0.86, 48, 1, true, -0.95, 1.9), mt('#fff6e4', 0.6, { side: T.DoubleSide }), 0, -0.42, 0)); const leaf = sh((q) => { q.moveTo(0, -0.34); q.bezierCurveTo(-0.34, -0.1, -0.24, 0.24, 0, 0.36); q.bezierCurveTo(0.24, 0.24, 0.34, -0.1, 0, -0.34); }); g.add(me(ext(leaf, 0.05, 0.03), mt('#2fa85a', 0.3), 0, -0.42, 0.9, 0.9, [0, 0, -0.5]), me(sph(0.06), mt('#ffffff', 0.1), -0.42, 0.18, 0.72)); return g; };
window.draw = (kind, id, arg) => {
  if (kind === 'ball') return shoot(ball(), 512, 512, { rot: [0.5, 0.35, -0.35], pad: 1.04 });
  if (kind === 'bag') return shoot(bag(), 640, 640, { rot: [0.14, -0.32, 0], pad: 1.04 });
  if (kind === 'med') return shoot(med(), 512, 640, { rot: [0.08, -0.2, 0.06], pad: 1.04 });
  if (kind === 'podium') return shoot(podium(), 1400, 700, { rot: [0.13, 0, 0], pad: 1.02, look: 0.12, fov: 18 });
  if (kind === 'title') return shoot(title(arg, id), 1400, 760, { rot: [-0.06, 0, 0], fov: 14 });
  return null;
};
window.READY = true;
