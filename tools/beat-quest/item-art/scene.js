// 映り込み・照明・撮影の角度は cup-trophies の料理に合わせる
import * as T from 'three';
import recovery from './recovery.js';
import foods from './foods.js';
import gear from './gear.js';
import keys from './keys.js';
import treasures from './treasures.js';

const S = 512,
  R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
R.setSize(S, S);
R.toneMapping = T.NeutralToneMapping;
R.toneMappingExposure = 0.95;
document.body.appendChild(R.domElement);
// 映りこみ: 上が明るく下が暖かく暗い部屋に、細長い明かりを3本(縦の照りが出る)
const env = (() => {
  const s = new T.Scene(),
    c = document.createElement('canvas');
  c.width = 8;
  c.height = 256;
  const x = c.getContext('2d'),
    g = x.createLinearGradient(0, 0, 0, 256);
  [
    [0, '#ffffff'],
    [0.3, '#d9d4cc'],
    [0.5, '#a39a90'],
    [0.6, '#7d6f62'],
    [0.78, '#c4b6a4'],
    [1, '#6a5848'],
  ].forEach(([a, b]) => g.addColorStop(a, b));
  x.fillStyle = g;
  x.fillRect(0, 0, 8, 256);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  s.add(new T.Mesh(new T.SphereGeometry(20, 32, 32), new T.MeshBasicMaterial({ map: t, side: T.BackSide })));
  const box = (w, h, px, py, pz, k, col = '#ffffff') => {
    const m = new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide }),
      q = new T.Mesh(new T.PlaneGeometry(w, h), m);
    q.position.set(px, py, pz);
    q.lookAt(0, 0, 0);
    s.add(q);
  };
  box(3, 22, -9, -2, 8, 9);
  box(1.2, 18, 3, -7, 9, 5);
  box(1.4, 12, 8, 3, 9, 6);
  box(4, 10, 12, 1, -6, 5, '#ffc890');
  box(9, 5, 1, 14, 5, 5);
  return new T.PMREMGenerator(R).fromScene(s, 0.015).texture;
})();

const ITEM = { ...recovery, ...foods, ...gear, ...keys, ...treasures };
window.drawItem = ({ id, turn = -0.1, tilt = 0.22 }) => {
  const sc = new T.Scene();
  sc.environment = env;
  const g = new T.Group();
  ITEM[id](g);
  g.rotation.set(tilt, turn, 0);
  sc.add(g);
  const L = (c, i, x, y, z) => {
    const l = new T.DirectionalLight(c, i);
    l.position.set(x, y, z);
    sc.add(l);
  };
  L('#fff3da', 2.2, -3, 5, 6);
  L('#ffb066', 1.4, 5, 1, -2);
  L('#ffe9cc', 0.7, -1, -4, 6);
  const cam = new T.PerspectiveCamera(24, 1, 0.1, 50),
    bx = new T.Box3().setFromObject(g, true),
    c = bx.getCenter(new T.Vector3()),
    z = bx.getSize(new T.Vector3());
  cam.position.set(c.x, c.y, c.z + (Math.max(z.x, z.y) / 2 / Math.tan((Math.PI * 12) / 180)) * 1.12 + z.z / 2);
  cam.lookAt(c);
  R.render(sc, cam);
  sc.traverse((q) => {
    if (q.isMesh) {
      q.geometry.dispose();
      q.material.dispose();
    }
  });
  return R.domElement.toDataURL('image/png');
};
window.ITEMS = Object.keys(ITEM);
window.READY = true;
