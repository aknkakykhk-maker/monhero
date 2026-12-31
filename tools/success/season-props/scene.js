// モンヒロサクセスの季節の行事の、立体の小物(自作の形だけ・外の絵は使わない)。render.js がブラウザで動かして絵にする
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
const snowM = () => mt('#f4f8ff', 0.85, { clearcoat: 0, emissive: '#9fb6e8', emissiveIntensity: 0.12 });
const satin = (c) => mt(c, 0.34, { sheen: 1, sheenColor: new T.Color('#ffffff'), sheenRoughness: 0.4, side: T.DoubleSide });
const me = (g, m, x = 0, y = 0, z = 0, s = 1, r) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); Array.isArray(s) ? q.scale.set(...s) : q.scale.setScalar(s); if (r) q.rotation.set(...r); q.castShadow = q.receiveShadow = true; return q; };
const sph = (r = 1, a = 40, b = 28) => new T.SphereGeometry(r, a, b), cyl = (a, b, h, n = 56) => new T.CylinderGeometry(a, b, h, n);
const lathe = (P, m, n = 64) => me(new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), n), m);
const sh = (f) => { const s = new T.Shape(); f(s); return s; };
const poly = (P) => sh((s) => { P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); });
const star = (n, a, b, o = Math.PI / 2) => poly(Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a, t = o + i * Math.PI / n; return [Math.cos(t) * r, Math.sin(t) * r]; }));
const ext = (s, d = 0.2, b = 0.08, seg = 6) => { const G = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: seg, curveSegments: 32 }); G.translate(0, 0, -d / 2); return G; };
const tube = (pts, k, m, n = 60, closed = false) => me(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), n, k, 14, closed), m);
const rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
const grp = (...a) => { const g = new T.Group(); a.flat().forEach((x) => x && g.add(x)); return g; };
const heartS = () => sh((s) => { s.moveTo(0, -0.95); s.bezierCurveTo(-0.55, -0.5, -1.05, -0.1, -1.05, 0.38); s.bezierCurveTo(-1.05, 1.0, -0.25, 1.08, 0, 0.5); s.bezierCurveTo(0.25, 1.08, 1.05, 1.0, 1.05, 0.38); s.bezierCurveTo(1.05, -0.1, 0.55, -0.5, 0, -0.95); });
const shieldS = (k) => sh((s) => { s.moveTo(0, 1.05 * k); s.quadraticCurveTo(-0.5 * k, 0.78 * k, -0.9 * k, 0.78 * k); s.quadraticCurveTo(-0.95 * k, -0.5 * k, 0, -1.08 * k); s.quadraticCurveTo(0.95 * k, -0.5 * k, 0.9 * k, 0.78 * k); s.quadraticCurveTo(0.5 * k, 0.78 * k, 0, 1.05 * k); });
const flakeG = (k = 1) => grp([0, 1, 2].map((i) => { const m = met('#ffd65c', 0.25), g = new T.Group(); g.add(me(new T.CapsuleGeometry(0.055, 1.7, 6, 14), m)); for (const d of [-1, 1]) for (const e of [-1, 1]) for (const [y, l] of [[0.42, 0.3], [0.66, 0.2]]) { g.add(me(new T.CapsuleGeometry(0.045, l, 6, 12), m, d * l * 0.36, e * (y + l * 0.34), 0, 1, [0, 0, -d * e * 0.85])); } g.rotation.z = i * Math.PI / 3; g.scale.setScalar(k); return g; }));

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

// ---- 包み紙の模様 ----
const paper = (kind, a, b) => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 512, 512); x.fillStyle = x.strokeStyle = b;
  if (kind === 'dot') for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { x.beginPath(); const px = i * 102 + (j % 2 ? 51 : 0) + 25, py = j * 102 + 51; for (let k = 0; k < 10; k++) { const r = k % 2 ? 11 : 26, t = -Math.PI / 2 + k * Math.PI / 5; x[k ? 'lineTo' : 'moveTo'](px + Math.cos(t) * r, py + Math.sin(t) * r); } x.fill(); }
  if (kind === 'flake') { x.lineWidth = 6; x.lineCap = 'round'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const px = i * 128 + (j % 2 ? 96 : 32), py = j * 128 + 64, r = (i + j) % 2 ? 34 : 24; for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(t) * r, py + Math.sin(t) * r); for (const d of [-0.6, 0.6]) { x.moveTo(px + Math.cos(t) * r * 0.55, py + Math.sin(t) * r * 0.55); x.lineTo(px + Math.cos(t) * r * 0.55 + Math.cos(t + d) * r * 0.35, py + Math.sin(t) * r * 0.55 + Math.sin(t + d) * r * 0.35); } x.stroke(); } } }
  if (kind === 'stripe') { x.lineWidth = 34; for (let i = -6; i < 12; i++) { x.beginPath(); x.moveTo(i * 102.4, -20); x.lineTo(i * 102.4 + 552, 532); x.stroke(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
};
// 結び目: 左右の輪・小さい輪・たれた帯
const loop = (w, h, m, wide = 0.34) => {
  const N = 48, P = [], U = [], I = [], pt = (t) => { const a = t * Math.PI * 2, r = Math.sin(a / 2); return [r * r * w * (1 - 0.12 * Math.cos(a)), Math.sin(a) * h * r + r * r * h * 0.55]; };
  for (let i = 0; i <= N; i++) { const [x, y] = pt(i / N), k = wide * (0.32 + 0.68 * Math.sin(Math.PI * i / N) ** 0.6); for (const d of [-1, 0, 1]) { P.push(x, y + (d ? 0 : 0.03), d * k); U.push(i / N, d); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); return me(G, m);
};
const bow = (m, s = 1) => {
  const g = new T.Group(); for (const [a, w, h, t] of [[0.35, 1.0, 0.52, 0.1], [Math.PI - 0.35, 1.0, 0.52, 0.1], [1.25, 0.78, 0.5, 0.38], [Math.PI + 1.0, 0.78, 0.5, 0.38], [-0.9, 0.82, 0.46, 0.2], [Math.PI - 1.35, 0.7, 0.5, 0.5]]) { const q = loop(w, h, m), k = new T.Group(); q.rotation.z = t; k.add(q); k.rotation.y = a; g.add(k); }
  g.add(me(sph(0.24), m, 0, 0.2, 0, [1.1, 0.85, 1.1])); g.scale.setScalar(s); return g;
};
const drift = (pts, r) => grp(pts.map(([x, y, z, k]) => me(sph(r * k, 24, 16), snowM(), x, y, z, [1.25, 0.42, 1.1])));
// 開いた箱の中: 光る底と、うす紙
const inside = (w, y, round) => grp(me(round ? cyl(w, w, 0.04) : new T.BoxGeometry(w * 2, 0.04, w * 2), lit('#ffc64a', 1.5), 0, y), Array.from({ length: 16 }, (_, i) => { const t = i * Math.PI / 8, k = w * 0.8; return me(new T.ConeGeometry(0.2, 0.62 + rnd(i) * 0.25, 5), mt('#fff6dd', 0.7, { emissive: '#ffcf70', emissiveIntensity: 0.55, flatShading: true }), Math.cos(t) * k, y + 0.3, Math.sin(t) * k, 1, [Math.sin(t) * 0.35, rnd(i + 4) * 3, -Math.cos(t) * 0.35]); }));
const BOX = {
  // 赤い真四角の箱・金の星
  red: () => {
    const p = mt('#ffffff', 0.42, { map: paper('dot', '#cf1830', '#ff9a4a') }), rb = satin('#ffc23a'), S = 1.15, H = 1.05;
    const wall = (x, z, w, d) => me(new T.BoxGeometry(w, H * 2, d), p, x, 0, z);
    const body = grp(wall(0, S, S * 2, 0.08), wall(0, -S, S * 2, 0.08), wall(S, 0, 0.08, S * 2), wall(-S, 0, 0.08, S * 2), me(new T.BoxGeometry(S * 2, 0.08, S * 2), p, 0, -H), inside(S * 0.94, H * 0.45), me(new T.BoxGeometry(0.46, H * 2 + 0.02, 0.05), rb, 0, 0, S + 0.06), me(new T.BoxGeometry(0.05, H * 2 + 0.02, 0.46), rb, S + 0.06), me(new T.BoxGeometry(0.05, H * 2 + 0.02, 0.46), rb, -S - 0.06));
    const L = S + 0.13, lid = grp(me(new T.BoxGeometry(L * 2, 0.42, L * 2), mt('#ffffff', 0.4, { map: paper('dot', '#e5203a', '#ffb25a') }), 0, 0.2), me(new T.BoxGeometry(0.48, 0.45, L * 2 + 0.06), rb, 0, 0.21), me(new T.BoxGeometry(L * 2 + 0.06, 0.45, 0.48), rb, 0, 0.21)); const b = bow(rb, 1.12); b.position.y = 0.42; lid.add(b, drift([[-0.95, 0.42, 0.8, 1], [-0.62, 0.42, 1.0, 0.7], [0.95, 0.42, -0.7, 1]], 0.34)); lid.position.y = H + 0.02;
    return { body, lid, turn: 0.52 };
  },
  // 青い背の高い丸い箱・銀の雪
  blue: () => {
    const map = paper('flake', '#1d56c9', '#e8f3ff'); map.repeat.set(3, 1.1); const p = mt('#ffffff', 0.38, { map, side: T.DoubleSide }), rb = satin('#eef4ff'), r = 1.12, H = 1.38;
    const body = grp(me(new T.CylinderGeometry(r, r, H * 2, 72, 1, true), p), me(cyl(r, r, 0.06), p, 0, -H), inside(r * 0.93, H * 0.52, true), me(new T.TorusGeometry(r, 0.045, 12, 72), met('#dfe8ff'), 0, -H + 0.05, 0, 1, [Math.PI / 2, 0, 0]), [0.55, 0.55 + Math.PI / 2, 0.55 - Math.PI / 2].map((t) => me(new T.CylinderGeometry(r + 0.03, r + 0.03, H * 2, 12, 1, true, t - 0.2, 0.4), rb)));
    const L = r + 0.12, lm = paper('flake', '#2f74ea', '#ffffff'); lm.repeat.set(3, 0.4); const lid = grp(me(cyl(L, L, 0.4, 72), [mt('#fff', 0.35, { map: lm }), mt('#2f74ea', 0.35), mt('#2f74ea', 0.35)], 0, 0.2), me(new T.TorusGeometry(L, 0.05, 12, 72), met('#dfe8ff'), 0, 0.02, 0, 1, [Math.PI / 2, 0, 0]), me(new T.TorusGeometry(L, 0.04, 12, 72), met('#dfe8ff'), 0, 0.4, 0, 1, [Math.PI / 2, 0, 0])); const b = bow(rb, 1.0); b.position.y = 0.42; b.rotation.y = 0.5; lid.add(b, drift([[-0.75, 0.42, 0.5, 1], [0.7, 0.42, 0.62, 0.85], [-0.4, 0.42, 0.88, 0.6]], 0.32)); lid.position.y = H + 0.02;
    return { body, lid, turn: 0.15 };
  },
  // 緑の六角の平たい箱・ななめの縞・赤いリボン
  green: () => {
    const p = mt('#ffffff', 0.4, { map: paper('stripe', '#0f7a48', '#8fe08a'), side: T.DoubleSide, flatShading: true }), rb = satin('#f0364f'), r = 1.42, H = 0.82, hex = (a, h, open) => new T.CylinderGeometry(a, a, h, 6, 1, open);
    const body = grp(me(hex(r, H * 2, true), p), me(hex(r, 0.06), p, 0, -H), inside(r * 0.84, H * 0.35, true), [0, 2, 4].flatMap((i) => { const t = (i + 0.5) * Math.PI / 3, a = r * 0.875; return me(new T.BoxGeometry(0.42, H * 2, 0.05), rb, Math.sin(t) * a, 0, Math.cos(t) * a, 1, [0, t, 0]); }));
    const L = r + 0.13, lid = grp(me(hex(L, 0.4), mt('#ffffff', 0.38, { map: paper('stripe', '#17985a', '#b4f0a4'), flatShading: true }), 0, 0.2), [0.5, 1.5, 2.5].map((i) => me(new T.BoxGeometry(0.44, 0.43, L * 1.77), rb, 0, 0.21, 0, 1, [0, i * Math.PI / 3, 0]))); const b = bow(rb, 1.18); b.position.y = 0.42; b.rotation.y = -0.3; lid.add(b, me(ext(star(5, 0.34, 0.16), 0.08, 0.07), met('#ffc83d'), 0, 0.74, 0.34, 1, [-0.5, 0, 0.1]), drift([[1.0, 0.42, 0.45, 1], [-1.05, 0.42, 0.35, 0.9], [-0.7, 0.42, 0.85, 0.6]], 0.34)); lid.position.y = H + 0.02;
    return { body, lid, turn: 0.12 };
  },
};
// ---- 箱の中のおもちゃ(能力6つ) ----
const TOY = {
  life: () => grp(me(ext(heartS(), 0.3, 0.34, 12), mt('#ff3d63', 0.18, { clearcoat: 1 })), me(ext(star(5, 0.36, 0.17), 0.06, 0.06), met('#ffd45a'), 0, 0.12, 0.55)),
  pow: () => { const m = mt('#f0301f', 0.24, { clearcoat: 1 }); return grp(me(sph(0.92, 56, 40), m, 0.02, 0.35, 0, [1, 0.92, 0.82]), me(sph(0.62), m, 0.18, -0.12, 0.1, [1.15, 1, 1]), me(sph(0.42), mt('#ff4a35', 0.22, { clearcoat: 1 }), -0.62, 0.0, 0.42, [0.78, 1.35, 0.85], [0, 0, -0.35]), me(cyl(0.6, 0.7, 0.62), mt('#fff4e2', 0.5), 0.16, -0.86, 0), me(new T.TorusGeometry(0.62, 0.09, 14, 48), met('#ffc23a'), 0.16, -0.6, 0, 1, [Math.PI / 2, 0, 0]), me(new T.TorusGeometry(0.7, 0.08, 14, 48), met('#ffc23a'), 0.16, -1.16, 0, 1, [Math.PI / 2, 0, 0])); },
  wise: () => { const c = mt('#1fa35c', 0.3, { clearcoat: 0.8 }), pg = mt('#fff8e6', 0.8); return grp(me(new T.BoxGeometry(1.7, 2.1, 0.12), c, 0, 0, 0.3), me(new T.BoxGeometry(1.7, 2.1, 0.12), c, 0, 0, -0.3), me(new T.CylinderGeometry(0.36, 0.36, 2.1, 32, 1, false, Math.PI, Math.PI), c, -0.85, 0, 0), me(new T.BoxGeometry(1.56, 1.94, 0.5), pg, -0.02), me(ext(star(5, 0.5, 0.23), 0.05, 0.06), met('#ffd45a'), 0.05, 0.1, 0.4), [[-0.72, 0.95], [0.72, 0.95], [-0.72, -0.95], [0.72, -0.95]].map(([x, y]) => me(sph(0.14), met('#ffc23a'), x, y, 0.33, [1, 1, 0.5])), me(new T.BoxGeometry(0.2, 0.7, 0.03), satin('#f0364f'), 0.45, -1.25, 0.05)); },
  hit: () => grp([[1.2, '#f03050', 0.3], [0.92, '#fff6ea', 0.38], [0.64, '#f03050', 0.46], [0.36, '#fff6ea', 0.54], [0.17, '#ffc23a', 0.66]].map(([r, c, d]) => me(cyl(r, r, d, 72), mt(c, 0.28, { clearcoat: 0.8 }), 0, 0, 0, 1, [Math.PI / 2, 0, 0])), me(new T.TorusGeometry(1.2, 0.1, 16, 72), met('#ffc23a')), (() => { const a = grp(me(cyl(0.055, 0.055, 1.7, 14), mt('#a8672e', 0.6)), me(new T.ConeGeometry(0.13, 0.3, 14), met('#dfe8ff'), 0, -0.9, 0, 1, [Math.PI, 0, 0]), [0, 1, 2].map((i) => me(new T.BoxGeometry(0.34, 0.42, 0.03), mt('#2f7df0', 0.4), 0, 0.72, 0, 1, [0, i * Math.PI / 3, 0]))); a.position.set(0.42, 0.42, 0.86); a.rotation.set(0.95, 0, -0.75); return a; })()),
  eva: () => { const m = mt('#2fa8ff', 0.2, { clearcoat: 1 }), w = mt('#ffffff', 0.35), wing = grp([0, 1, 2].map((i) => me(ext(sh((s) => { s.moveTo(0, -0.1); s.quadraticCurveTo(0.5, -0.12, 1.15 - i * 0.24, 0.42); s.quadraticCurveTo(0.5, 0.34, 0, 0.22); }), 0.06, 0.07), i === 1 ? mt('#dff1ff', 0.3) : w, 0, 0.3 - i * 0.26, 0.06 * (2 - i)))); wing.position.set(0.42, 0.28, 0.5); wing.rotation.set(0, 0.25, 0.45);
    return grp(me(sph(0.6), m, -0.62, -0.62, 0, [1.25, 0.72, 0.88]), me(sph(0.62), m, 0.22, -0.52, 0, [1.05, 0.82, 0.86]), me(cyl(0.56, 0.6, 1.2), m, 0.26, 0.12), me(new T.TorusGeometry(0.56, 0.16, 18, 48), snowM(), 0.26, 0.74, 0, 1, [Math.PI / 2, 0, 0]), me(new T.BoxGeometry(1.95, 0.18, 0.95), mt('#7a4420', 0.6), -0.32, -1.08), me(new T.BoxGeometry(0.6, 0.24, 0.85), mt('#7a4420', 0.6), 0.42, -1.2), me(new T.TorusGeometry(0.6, 0.08, 14, 48), met('#ffc23a'), 0.25, -0.18, 0, 1, [Math.PI / 2, 0, 0]), wing); },
  tough: () => grp(me(ext(shieldS(1.12), 0.16, 0.12), met('#ffc23a', 0.28)), me(ext(shieldS(0.92), 0.3, 0.12), mt('#2f6fe8', 0.22, { clearcoat: 1 })), me(ext(star(5, 0.48, 0.22), 0.1, 0.09), met('#ffe08a'), 0, 0.06, 0.36), [[-0.82, 0.78], [0.82, 0.78], [0, -1.0]].map(([x, y]) => me(sph(0.11), met('#ffe08a'), x, y, 0.2))),
};
// ---- クリスマスツリー ----
const tree = () => {
  const g = new T.Group(), tiers = [[2.0, 0.0, 1.5], [1.72, 0.76, 1.4], [1.42, 1.48, 1.28], [1.12, 2.14, 1.16], [0.82, 2.74, 1.02], [0.5, 3.28, 0.95]], N = 8600, D = new T.Object3D();
  const G = new T.ConeGeometry(0.075, 0.42, 5); G.translate(0, 0.16, 0); const im = new T.InstancedMesh(G, new T.MeshStandardMaterial({ roughness: 0.75, envMapIntensity: 0.35 }), N), sn = new T.InstancedMesh(new T.SphereGeometry(0.105, 10, 8), snowM(), 900); let k = 0, q = 0; const col = new T.Color(), up = new T.Vector3(0, 1, 0), v = new T.Vector3();
  const wt = tiers.map(([r]) => r * r), W = wt.reduce((a, b) => a + b, 0);
  tiers.forEach(([r, y, h], ti) => { const n = Math.round(N * wt[ti] / W); for (let i = 0; i < n && k < N; i++) { const u = Math.sqrt(rnd(k * 1.7 + 11)), t = rnd(k * 3.1 + 5) * Math.PI * 2, sc = 1 + 0.09 * Math.sin(t * 9 + ti * 2), rr = r * u * sc; const py = y + h * (1 - u) * 0.92 - 0.1 * u * (0.5 + 0.5 * Math.sin(t * 9 + ti * 2)); v.set(Math.cos(t), -0.35 - 0.45 * u, Math.sin(t)).normalize(); D.position.set(Math.cos(t) * rr, py, Math.sin(t) * rr); D.quaternion.setFromUnitVectors(up, v); D.scale.setScalar(0.8 + rnd(k + 2) * 0.55); D.updateMatrix(); im.setMatrixAt(k, D.matrix); col.setHSL(0.4 + rnd(k + 7) * 0.035, 0.78, 0.045 + 0.095 * u * u + rnd(k + 3) * 0.03); im.setColorAt(k, col); k++; if (u > 0.72 && q < 900 && rnd(k + 90) > 0.5 && Math.sin(t * 4 + ti * 1.7) > 0.25) { D.position.set(Math.cos(t) * rr * 0.98, py + 0.075, Math.sin(t) * rr * 0.98); D.scale.set(1.1, 0.8, 1.1); D.rotation.set(0, 0, 0); D.updateMatrix(); sn.setMatrixAt(q++, D.matrix); } } });
  im.count = k; sn.count = q; im.castShadow = im.receiveShadow = true; sn.receiveShadow = true; g.add(im, sn);
  for (const [r, y, h] of tiers) g.add(me(new T.ConeGeometry(r * 0.86, h * 0.94, 24), new T.MeshStandardMaterial({ color: '#0a3a26', roughness: 1 }), 0, y + h * 0.42));
  g.add(me(cyl(0.24, 0.3, 0.9), mt('#5d3a1e', 0.9), 0, -0.42), lathe([[0, -1.42], [0.62, -1.42], [0.8, -0.68], [0.86, -0.66], [0.86, -0.54], [0.7, -0.54]], mt('#c4283a', 0.3, { clearcoat: 0.7 })), me(new T.TorusGeometry(0.75, 0.07, 14, 60), met('#ffc23a'), 0, -0.88, 0, 1, [Math.PI / 2, 0, 0]), me(sph(0.72), snowM(), 0, -0.6, 0, [1.05, 0.22, 1.05]));
  // 金の飾りひも
  const sp = Array.from({ length: 150 }, (_, i) => { const f = i / 149, y = 0.22 + f * 3.3, r = 1.9 * (1 - f * 0.82), t = f * Math.PI * 9; return [Math.cos(t) * r, y + 0.09 * Math.sin(t * 6), Math.sin(t) * r]; }); g.add(tube(sp, 0.035, met('#ffcf4a', 0.3), 700));
  // 玉と灯り(灯りの場所は、画面できらめかせるので写した先の場所も返す)
  const bulbs = [], C = ['#ff2f4a', '#ffc23a', '#2f8dff', '#ff5fa0', '#e9f2ff'];
  tiers.forEach(([r, y], ti) => { const n = [9, 8, 7, 6, 5, 3][ti]; for (let i = 0; i < n; i++) { const t = (i + 0.5 * (ti % 2)) / n * Math.PI * 2 + 0.3, x = Math.cos(t) * r * 1.07, z = Math.sin(t) * r * 1.07, s = 0.215 - ti * 0.014; g.add(me(sph(s, 32, 24), mt(C[(i + ti) % 5], 0.1, { clearcoat: 1, metalness: 0.35, envMapIntensity: 1.2 }), x, y - 0.13, z), me(cyl(0.045, 0.045, 0.07, 14), met('#ffd45a'), x, y - 0.13 + s, z)); const t2 = t + Math.PI / n, r2 = r * 0.86, p = [Math.cos(t2) * r2, y + 0.33, Math.sin(t2) * r2]; g.add(me(sph(0.095, 18, 12), lit(['#ffd98a', '#ff9c8c', '#8fd4ff'][(i + ti) % 3], 2.4), ...p)); if (p[2] > -0.1) bulbs.push(p); } });
  const st = me(ext(star(5, 0.66, 0.31), 0.14, 0.15), new T.MeshStandardMaterial({ color: '#ffd23a', metalness: 0.55, roughness: 0.22, emissive: '#ffb81f', emissiveIntensity: 0.75 }), 0, 4.55, 0.05); g.add(st); bulbs.push([0, 4.55, 0.2]);
  return { g, bulbs };
};
const BULB = { red: '#ff3048', gold: '#ffc02e', blue: '#38a0ff', green: '#35d873' };
const bulb = (c, on) => grp(lathe(new T.SplineCurve([[0, -1.25], [0.26, -1.1], [0.6, -0.5], [0.69, 0.05], [0.52, 0.52], [0.36, 0.72]].map(([x, y]) => new T.Vector2(x, y))).getPoints(40).map((v) => [Math.max(0, v.x), v.y]), on ? new T.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 1.35, roughness: 0.12, clearcoat: 1 }) : new T.MeshPhysicalMaterial({ color: new T.Color(c).multiplyScalar(0.36), roughness: 0.14, clearcoat: 1, envMapIntensity: 0.9 })), on ? me(sph(0.26), lit('#ffffff', 2.4), 0, -0.2, 0.56, [0.9, 1.5, 0.4]) : null, me(cyl(0.36, 0.42, 0.52), mt('#20503a', 0.5), 0, 0.9), me(new T.TorusGeometry(0.4, 0.05, 10, 32), met('#d9b14a'), 0, 0.7, 0, 1, [Math.PI / 2, 0, 0]));
const goal = (on) => grp(me(ext(star(5, 1.25, 0.62), 0.24, 0.22, 8), on ? new T.MeshStandardMaterial({ color: '#ffd23a', emissive: '#ffa51f', emissiveIntensity: 0.95, metalness: 0.45, roughness: 0.2 }) : met('#a9741e', 0.38)), me(ext(star(5, 0.72, 0.35), 0.1, 0.12, 6), on ? lit('#fff3b8', 1.2) : met('#d29b34', 0.3), 0, 0, 0.32));
// 記念の品: 雪の結晶の入ったオーナメント
const ornament = () => { const f = flakeG(0.66); f.position.z = 1.0; const g = grp(me(sph(1.05, 72, 48), mt('#c9102e', 0.1, { clearcoat: 1, metalness: 0.4, envMapIntensity: 1.3 })), f, [-0.62, 0.62].map((y) => me(new T.TorusGeometry(Math.sqrt(1.05 ** 2 - y * y) + 0.01, 0.04, 12, 72), met('#ffd45a'), 0, y, 0, 1, [Math.PI / 2, 0, 0])), me(cyl(0.24, 0.3, 0.26), met('#ffc23a'), 0, 1.12), me(new T.TorusGeometry(0.17, 0.045, 12, 32), met('#ffc23a'), 0, 1.36)); const b = bow(satin('#1c9a58'), 0.5); b.rotation.x = 0.9; b.position.set(0, 1.18, 0.22); g.add(b, drift([[-0.35, 0.98, 0.35, 0.8], [0.3, 1.0, 0.25, 0.7]], 0.3)); return g; };
// ---- 題字(字の輪かくは render.js が字体から取り出して渡す) ----
// pal … 判定の字(1色)。null なら題字(赤・白・緑の飾りと雪)
const PAL = { gold: ['#ffcf2e', '#7a2c06', '#fff1b0'], blue: ['#ffffff', '#12408f', '#7fc4ff'], calm: ['#dfe7f5', '#3a4560', '#93a3c2'] };
const title = (lines, pal) => {
  const g = new T.Group(), COL = ['#ff3b52', '#ffffff', '#23b56a', '#ffffff'], Q = pal ? PAL[pal] : null;
  lines.forEach((ln, li) => ln.forEach((ch, ci) => {
    const path = new T.ShapePath(); for (const c of ch.cmds) { const [a, b, x, y, u, w] = [c.x, -c.y, c.x1, -c.y1, c.x2, -c.y2]; if (c.type === 'M') path.moveTo(a, b); else if (c.type === 'L') path.lineTo(a, b); else if (c.type === 'Q') path.quadraticCurveTo(x, y, a, b); else if (c.type === 'C') path.bezierCurveTo(x, y, u, w, a, b); }
    const shapes = path.toShapes(false), q = new T.Group(), white = ci % 2 === 1;
    const face = Q ? mt(Q[0], 0.2, { clearcoat: 1, emissive: Q[0], emissiveIntensity: 0.12 }) : mt(white ? '#fff8ec' : COL[(ci + li * 4) % 4], 0.24, { clearcoat: 1 });
    shapes.forEach((s) => { const mk = (d, bt, bs, z, m) => { const G = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 6, curveSegments: 14 }); q.add(me(G, m, 0, 0, z)); }; mk(0.16, 0.06, 0.13, -0.24, mt(Q ? Q[1] : '#4a1410', 0.5)); mk(0.14, 0.05, 0.075, -0.06, Q ? mt(Q[2], 0.25, { clearcoat: 1, metalness: 0.3 }) : met('#ffc23a', 0.24)); mk(0.1, 0.05, 0.012, 0.13, face); });
    // 上を向いた所に雪を積もらせる
    if (!Q) { const sky = {}, pts = shapes.map((s) => s.getSpacedPoints(Math.max(60, Math.round(s.getLength() * 26)))); pts.flat().forEach((v) => { const b = Math.round(v.x * 24); sky[b] = Math.max(sky[b] ?? -9, v.y); });
    pts.forEach((P) => { const A = T.ShapeUtils.area(P) > 0 ? 1 : -1; for (let i = 1; i < P.length; i++) { const dx = P[i].x - P[i - 1].x, dy = P[i].y - P[i - 1].y, l = Math.hypot(dx, dy) || 1, ny = -A * dx / l; if (ny > 0.72 && P[i].y > 0.42 && P[i].y > sky[Math.round(P[i].x * 24)] - 0.04) { const r = 0.062 + 0.03 * rnd(i + ci * 31 + li * 77); q.add(me(sph(r, 12, 8), snowM(), P[i].x, P[i].y + 0.045, 0.1 + (rnd(i * 3) - 0.5) * 0.16, [1.2, 0.95, 1.6])); } } }); }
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
window.draw = (kind, id, arg) => {
  if (kind === 'podium') return { url: shoot(podium(), 1400, 700, { rot: [0.13, 0, 0], pad: 1.02, look: 0.12, fov: 18 }) };
  if (kind === 'box') { const { body, lid, turn } = BOX[id](), g = grp(body, lid); g.rotation.set(0.34, turn, 0); g.updateMatrixWorld(true); const box = new T.Box3().setFromObject(g); (arg === 'body' ? lid : body).visible = false; return { url: shoot(g, 640, 640, { rot: [0.34, turn, 0], box, pad: 1.04 }) }; }
  if (kind === 'toy') return { url: shoot(TOY[id](), 512, 512, { rot: { life: [0.05, -0.3, 0.08], pow: [0.1, -0.35, 0.15], wise: [0.12, 0.55, -0.1], hit: [0.05, -0.42, 0], eva: [0.12, 0.25, 0.06], tough: [0.05, -0.38, 0.05] }[id] }) };
  if (kind === 'tree') { const { g, bulbs } = tree(), w = 900, h = 1300, url = shoot(g, w, h, { rot: [0.1, 0.35, 0], pad: 1.02 }); g.updateMatrixWorld(true); return { url, pts: bulbs.map((p) => { const v = new T.Vector3(...p).applyMatrix4(g.matrixWorld), z = v.z; v.project(shoot.cam); return [(v.x + 1) / 2, (1 - v.y) / 2, z]; }).filter((p) => p[2] > -0.3).map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]) }; }
  if (kind === 'bulb') return { url: shoot(bulb(BULB[id], arg === 'on'), 256, 256, { rot: [0.05, -0.2, 0], pad: 1.1 }) };
  if (kind === 'goal') return { url: shoot(goal(arg === 'on'), 320, 320, { rot: [0, -0.18, 0], pad: 1.1 }) };
  if (kind === 'ornament') return { url: shoot(ornament(), 512, 640, { rot: [0.05, -0.12, 0] }) };
  if (kind === 'title') return { url: shoot(title(arg, id), 1400, 760, { rot: [-0.06, 0, 0], fov: 14 }) };
  return null;
};
window.READY = true;
