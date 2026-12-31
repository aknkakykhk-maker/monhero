// モンヒロサクセスの cup-trophies と同じ材質と面取り
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const met = (c, r = 0.24) => new T.MeshStandardMaterial({ color: c, metalness: 1, roughness: r, envMapIntensity: 1.0 });
const sh = (f) => {
  const s = new T.Shape();
  f(s);
  return s;
};
const poly = (P) =>
  sh((s) => {
    P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
  });
const star = (n, a, b, o = Math.PI / 2) =>
  poly(
    Array.from({ length: n * 2 }, (_, i) => {
      const r = i % 2 ? b : a,
        t = o + (i * Math.PI) / n;
      return [Math.cos(t) * r, Math.sin(t) * r];
    }),
  );
const circ = (x, y, r) => sh((s) => s.absarc(x, y, r, 0, Math.PI * 2, false));
const lathe = (P, m) =>
  new T.Mesh(
    new T.LatheGeometry(
      P.map(([r, y]) => new T.Vector2(r, y)),
      64,
    ),
    m,
  );
const ring = (r, k, y, m) => {
  const q = new T.Mesh(new T.TorusGeometry(r, k, 16, 64), m);
  q.rotation.x = Math.PI / 2;
  q.position.y = y;
  return q;
};
const mt = (c, r = 0.42, o = {}) =>
  new T.MeshPhysicalMaterial({
    color: c,
    roughness: r,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.5,
    ...o,
  });
const me = (g, m, x = 0, y = 0, z = 0, s = 1, r) => {
  const q = new T.Mesh(g, m);
  q.position.set(x, y, z);
  Array.isArray(s) ? q.scale.set(...s) : q.scale.setScalar(s);
  if (r) q.rotation.set(...r);
  return q;
};
const sph = (r = 1, a = 40, b = 28) => new T.SphereGeometry(r, a, b),
  cyl = (a, b, h, n = 48) => new T.CylinderGeometry(a, b, h, n),
  ext = (s, d = 0.2, b = 0.08) =>
    new T.ExtrudeGeometry(s, {
      depth: d,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b * 0.7,
      bevelSegments: 5,
      curveSegments: 28,
    });
const leafG = () =>
  ext(
    sh((s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.32, 0.18, 0.34, 0.62, 0, 1);
      s.bezierCurveTo(-0.34, 0.62, -0.32, 0.18, 0, 0);
    }),
    0.03,
    0.03,
  );

const gold = met('#ffb21f'),
  silver = met('#c9d3e4');
const material = (c) => (c.isMaterial ? c : mt(c));
function put(g, q) {
  g.add(q);
  return q;
}
function group(g, p = [0, 0, 0], rot, scale = 1) {
  const q = new T.Group();
  q.position.set(...p);
  if (rot) q.rotation.set(...rot);
  if (Array.isArray(scale)) q.scale.set(...scale);
  else q.scale.setScalar(scale);
  return put(g, q);
}
const ball = (g, c, p, scale = 1, rot) => put(g, me(sph(), material(c), ...p, scale, rot));
function rod(g, c, a, b, r, end = r, n = 48) {
  const v = new T.Vector3(...b).sub(new T.Vector3(...a));
  const mid = new T.Vector3(...a).addScaledVector(v, 0.5);
  const q = me(cyl(end, r, v.length(), n), material(c), ...mid.toArray());
  q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return put(g, q);
}
const box = (g, c, p, size, radius = 0.06, rot) =>
  put(g, me(new RoundedBoxGeometry(...size, 4, radius), material(c), ...p, 1, rot));
function tube(g, c, points, radius, closed = false) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => new T.Vector3(...p)),
    closed,
  );
  return put(g, me(new T.TubeGeometry(curve, Math.max(48, points.length * 6), radius, 16, closed), material(c)));
}
const badge = (g, c, shape, p, scale = 1, rot, depth = 0.08, bevel = 0.04) =>
  put(g, me(ext(shape, depth, bevel), material(c), ...p, scale, rot));
const leaf = (g, c, p, length, angle, width = 1) =>
  put(g, me(leafG(), material(c), ...p, [length * width, length, length], [0, 0, angle]));

export {
  T,
  mt,
  met,
  me,
  sph,
  cyl,
  ext,
  sh,
  poly,
  star,
  circ,
  leafG,
  ring,
  lathe,
  group,
  ball,
  rod,
  box,
  tube,
  badge,
  leaf,
  gold,
  silver,
};
