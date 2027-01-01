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
const PAL = { gold: ['#ffcf2e', '#7a2c06', '#fff1b0'], blue: ['#ffffff', '#12408f', '#7fc4ff'], calm: ['#dfe7f5', '#3a4560', '#93a3c2'], sun: ['#fffaf0', '#b02a4e', '#ffb3c8'], leaf: ['#fffdf0', '#1f6a3c', '#a8e07a'], dusk: ['#fff6ea', '#a8431a', '#ffbf7a'], night: ['#fff3c4', '#2c2a7a', '#a99cf0'] };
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
// ---- 技の伝授の小物(56-monsuc-teach.jsx) ----
const tcyl = (a, b, h, n = 56) => new T.CylinderGeometry(a, b, h, n);
// 木目(縦の筋)の模様
const grain = (a, b, n = 26) => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 512, 512); x.strokeStyle = b; for (let i = 0; i < n; i++) { const px = (i + 0.5) * 512 / n + 7 * Math.sin(i * 9.1); x.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(i * 3.7)); x.lineWidth = 2 + 5 * Math.abs(Math.sin(i * 5.3)); x.beginPath(); x.moveTo(px, 0); for (let y = 0; y <= 512; y += 32) x.lineTo(px + 5 * Math.sin(y * 0.02 + i), y); x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
// けいこの的: 太い丸太の柱・巻いた縄・赤と白の丸い的・横木の先の綿入り・重い台
const post = () => { const g = new T.Group(), bark = mt('#ffffff', 0.75, { clearcoat: 0.1, map: grain('#b5753c', '#6b3c18') }), cut = mt('#e9c088', 0.7), rope = mt('#e2c27a', 0.85, { clearcoat: 0 }), iron = met('#8c93a3', 0.4), pad = mt('#d8343f', 0.5, { clearcoat: 0.4 }), wh = mt('#fff6e4', 0.55);
  g.add(me(tcyl(0.62, 0.68, 3.5), bark, 0, 0.1, 0), me(tcyl(0.63, 0.6, 0.1), cut, 0, 1.88, 0)); [0.44, 0.27, 0.11].forEach((r) => g.add(me(new T.TorusGeometry(r, 0.014, 8, 48), mt('#9a6430', 0.8), 0, 1.935, 0, 1, [Math.PI / 2, 0, 0])));
  for (const [y0, n] of [[1.35, 4], [-1.02, 4]]) for (let i = 0; i < n; i++) g.add(me(new T.TorusGeometry(0.67, 0.075, 14, 64), rope, 0, y0 - i * 0.14, 0, 1, [Math.PI / 2 + 0.03, 0, 0]));
  const bar = me(tcyl(0.17, 0.17, 2.9), bark, 0, 0.95, -0.1, 1, [0, 0, Math.PI / 2]); g.add(bar); for (const d of [-1, 1]) g.add(me(new T.SphereGeometry(0.36, 40, 28), pad, d * 1.42, 0.95, -0.1, [1.05, 1, 1]), me(new T.TorusGeometry(0.21, 0.06, 12, 40), rope, d * 1.06, 0.95, -0.1, 1, [0, Math.PI / 2, 0]));
  const disc = (r, z, m) => me(tcyl(r, r, 0.12, 72), m, 0, 0.18, z, 1, [Math.PI / 2, 0, 0]); g.add(disc(0.82, 0.66, wh), disc(0.62, 0.71, pad), disc(0.4, 0.76, wh), disc(0.2, 0.81, pad), me(new T.TorusGeometry(0.83, 0.07, 14, 72), rope, 0, 0.18, 0.7));
  g.add(me(tcyl(1.05, 1.2, 0.34), mt('#ffffff', 0.7, { map: grain('#8a5228', '#4c280f') }), 0, -1.78, 0), me(new T.TorusGeometry(1.1, 0.06, 12, 72), iron, 0, -1.66, 0, 1, [Math.PI / 2, 0, 0])); return g; };
// 技の名前をのせる巻物: 左右の軸と、少し波うつ紙・金の縁の線
const scroll = () => { const g = new T.Group(), c = document.createElement('canvas'); c.width = 2048; c.height = 640; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#f3dca6'); gr.addColorStop(0.5, '#fff3d2'); gr.addColorStop(1, '#ecce92'); x.fillStyle = gr; x.fillRect(0, 0, 2048, 640); x.globalAlpha = 0.1; x.fillStyle = '#8a5a20'; for (let i = 0; i < 900; i++) { const u = Math.sin(i * 12.98) * 43758.5, v = Math.sin(i * 78.2) * 12543.1; x.fillRect((u - Math.floor(u)) * 2048, (v - Math.floor(v)) * 640, 26, 2); } x.globalAlpha = 1; x.strokeStyle = '#c8912e'; x.lineWidth = 12; x.strokeRect(70, 46, 1908, 548); x.lineWidth = 4; x.strokeRect(92, 68, 1864, 504); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const P = new T.PlaneGeometry(7.4, 2.2, 90, 4), q = P.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) / 3.7; q.setZ(i, 0.34 * Math.abs(u) ** 7 + 0.05 * Math.sin(u * 7)); } P.computeVertexNormals(); g.add(me(P, mt('#ffffff', 0.85, { clearcoat: 0, map: t, side: T.DoubleSide })));
  for (const d of [-1, 1]) { const r = new T.Group(); r.add(me(tcyl(0.29, 0.29, 2.24), mt('#f0d49a', 0.8, { clearcoat: 0 })), me(tcyl(0.13, 0.13, 3.1), mt('#7a2f18', 0.4, { clearcoat: 0.8 }))); for (const e of [-1, 1]) r.add(me(tcyl(0.33, 0.33, 0.14), met('#ffc23a', 0.25), 0, e * 1.17, 0), me(new T.SphereGeometry(0.23, 32, 24), met('#ffc23a', 0.22), 0, e * 1.56, 0)); r.position.set(d * 3.78, 0, 0.2); g.add(r); } return g; };
window.draw = (kind, id, arg) => {
  if (kind === 'post') return shoot(post(), 800, 900, { rot: [0.1, -0.24, 0], pad: 1.04 });
  if (kind === 'scroll') return shoot(scroll(), 1600, 700, { rot: [0.04, 0, 0], pad: 1.02, fov: 14 });
  if (kind === 'podium') return shoot(podium(), 1400, 700, { rot: [0.13, 0, 0], pad: 1.02, look: 0.12, fov: 18 });
  if (kind === 'title') return shoot(title(arg, id), 1400, 760, { rot: [-0.06, 0, 0], fov: 14 });
  return null;
};
window.READY = true;
