// 水さし・像・石・バッチ・しっぽ・楽器の立体を組み立てる。
import { T, mt, me, poly, sh, star, ring, lathe, group, ball, rod, box, tube, badge, leaf, gold, silver } from './shapes.js';

const ivory = '#fff1cd',
  ocean = '#1573b7',
  green = '#13bb97',
  red = '#e93237';
const sides = [-1, 1];
function wings(g, color) {
  for (const d of sides) {
    for (let i = 0; i < 3; i++) {
      leaf(g, color, [0.36 * d, 0.12 - i * 0.2, -0.06], 1.05 - i * 0.21, -d * (0.92 + i * 0.23), 0.76);
    }
  }
}
function stone(g, c, size, position, rot) {
  g.add(me(new T.DodecahedronGeometry(1), mt(c, 0.32, { flatShading: true }), ...position, size, rot));
}
export default {
  jug_twin(g) {
    for (const d of sides) {
      const h = group(g, [d * 0.63, 0, 0], [0, d * 0.28, 0], 0.82);
      h.add(
        lathe(
          [
            [0, -1],
            [0.5, -1],
            [0.67, -0.81],
            [0.75, -0.3],
            [0.72, 0],
            [0.36, 0.6],
            [0.36, 0.85],
            [0.51, 1],
            [0.4, 1],
            [0.3, 0.84],
            [0.29, 0.58],
            [0, 0.42],
          ],
          mt(ivory),
        ),
      );
      h.add(ring(0.49, 0.067, 1, gold), ring(0.36, 0.068, 0.66, mt(ocean)), ring(0.7, 0.045, -0.65, mt(ocean)));
      rod(h, ocean, [0, 0.72, 0], [0, 0.76, 0], 0.305);
      tube(
        h,
        ocean,
        [
          [d * 0.32, 0.72, 0],
          [d * 1, 0.64, 0],
          [d * 1.07, 0.22, 0],
          [d * 0.68, -0.32, 0],
        ],
        0.12,
      );
      leaf(h, ocean, [0, -0.54, 0.74], 0.76, d * 0.19, 1.25);
    }
  },
  artemis(g) {
    // 月を戴き、金の弓を手にした小さな象牙の立像
    const robe = mt('#f6e9cd'),
      hair = mt('#a97e57');
    rod(g, gold, [0, -1.28, 0], [0, -1.1, 0], 0.89, 0.8);
    rod(g, robe, [0, -1.1, 0], [0, 0.12, 0], 0.7, 0.24);
    g.add(ring(0.34, 0.07, -0.19, gold));
    ball(g, robe, [0, 0.025, 0.04], [0.25, 0.28, 0.26]);
    ball(g, hair, [0, 0.28, -0.22], [0.68, 0.81, 0.5]);
    ball(g, robe, [0, 0.46, 0.1], [0.51, 0.54, 0.48]);
    for (const d of sides) {
      ball(g, hair, [0.28 * d, 0.84, 0.34], [0.38, 0.21, 0.18], [0, 0, -d * 0.47]);
      ball(g, '#644536', [0.18 * d, 0.48, 0.55], [0.044, 0.075, 0.04]);
      rod(g, robe, [0, 0, 0], [d * 0.68, -0.26, 0.22], 0.22, 0.12);
      ball(g, robe, [d * 0.68, -0.26, 0.22], 0.15);
    }
    const moon = sh((s) => {
      s.moveTo(-0.37, 0.25);
      s.bezierCurveTo(-0.54, -0.52, 0.54, -0.52, 0.37, 0.25);
      s.bezierCurveTo(0.25, -0.17, -0.25, -0.17, -0.37, 0.25);
    });
    badge(g, gold, moon, [0, 1.15, 0.31]);
    tube(
      g,
      gold,
      [
        [0.67, -1, 0.3],
        [0.98, -0.78, 0.32],
        [1.11, -0.22, 0.3],
        [0.99, 0.28, 0.3],
        [0.67, 0.55, 0.3],
      ],
      0.07,
    );
    rod(g, '#8b5c29', [0.67, -1, 0.3], [0.67, 0.55, 0.3], 0.027);
  },
  danro(g) {
    stone(g, '#753e3b', [1.09, 0.93, 0.81], [0, 0, 0], [0.2, 0.2, 0.08]);
    const fire = sh((s) => {
      s.moveTo(0, 0.93);
      s.bezierCurveTo(0.1, 0.44, 0.82, 0.06, 0.54, -0.48);
      s.bezierCurveTo(0.29, -1, -0.6, -0.76, -0.61, -0.26);
      s.quadraticCurveTo(-0.63, -0.07, -0.51, 0.35);
      s.lineTo(-0.28, 0.12);
      s.bezierCurveTo(-0.22, 0.42, -0.05, 0.42, 0, 0.93);
    });
    badge(g, '#ff4a16', fire, [0.075, 0.15, 0.8], 0.74);
    badge(g, '#ffcf27', fire, [0.075, -0.04, 0.94], 0.4);
  },
  hikari(g) {
    stone(g, '#ffb315', [0.89, 1.15, 0.76], [0, 0, 0], [-0.17, 0.22, 0.15]);
    badge(g, '#fffad1', star(8, 0.6, 0.26), [0.09, 0.15, 0.77]);
    ball(g, '#fff297', [0.09, 0.15, 0.89], [0.29, 0.29, 0.09]);
  },
  ice(g) {
    const h = group(g, [0, 0, 0], [0.26, -0.47, 0.13]);
    box(h, mt('#54caff', 0.13, { clearcoat: 1 }), [0, 0, 0], [1.8, 1.8, 1.8], 0.22);
    for (const [x, y, r] of [
      [-0.43, 0.4, 0.21],
      [-0.14, 0.15, 0.11],
      [0.37, -0.46, 0.15],
    ]) {
      ball(h, '#d2fbff', [x, y, 0.89], [r, r, 0.045]);
    }
    for (const z of [-0.29, 0.04]) {
      box(h, '#a2edff', [0.9, 0, z], [0.04, 1.26, 0.12], 0.02, [0.31, 0, 0]);
    }
  },
  hero_badge(g) {
    wings(g, gold);
    const shield = sh((s) => {
      s.moveTo(0, 0.88);
      s.lineTo(0.74, 0.63);
      s.quadraticCurveTo(0.84, -0.49, 0, -0.97);
      s.quadraticCurveTo(-0.84, -0.49, -0.74, 0.63);
      s.closePath();
    });
    badge(g, gold, shield, [0, 0, 0]);
    badge(g, red, shield, [0, 0, 0.14], 0.8);
    badge(g, '#ffea68', star(5, 0.46, 0.22), [0, 0, 0.24]);
  },
  heal_badge(g) {
    wings(g, '#5bdcbe');
    const heart = sh((s) => {
      s.moveTo(0, 0.52);
      s.bezierCurveTo(0.43, 1.12, 1.24, 0.48, 0.77, -0.18);
      s.quadraticCurveTo(0.55, -0.49, 0, -0.89);
      s.quadraticCurveTo(-0.55, -0.49, -0.77, -0.18);
      s.bezierCurveTo(-1.24, 0.48, -0.43, 1.12, 0, 0.52);
    });
    badge(g, silver, heart, [0, 0, 0]);
    badge(g, green, heart, [0, 0, 0.15], 0.86);
    badge(
      g,
      ivory,
      poly([
        [-0.14, 0.42],
        [0.14, 0.42],
        [0.14, 0.14],
        [0.42, 0.14],
        [0.42, -0.14],
        [0.14, -0.14],
        [0.14, -0.42],
        [-0.14, -0.42],
        [-0.14, -0.14],
        [-0.42, -0.14],
        [-0.42, 0.14],
        [-0.14, 0.14],
      ]),
      [0, 0, 0.26],
    );
  },
  dino(g) {
    const path = new T.CatmullRomCurve3(
      [
        [-0.96, -0.08, 0],
        [-0.48, -0.31, 0],
        [0.18, -0.47, 0],
        [0.84, -0.24, 0],
        [1.07, 0.44, 0],
        [0.94, 0.94, 0],
      ].map((p) => new T.Vector3(...p)),
    );
    const geom = new T.TubeGeometry(path, 80, 1, 48);
    const pos = geom.attributes.position;
    // 太い根元から先まで同じ曲面を細くしていく
    const radius = (t) => 0.65 * (1 - t) + 0.025;
    for (let i = 0; i <= 80; i++) {
      const t = i / 80,
        p = path.getPointAt(t);
      for (let j = 0; j <= 48; j++) {
        const k = i * 49 + j;
        const q = new T.Vector3().fromBufferAttribute(pos, k).lerp(p, 1 - radius(t));
        pos.setXYZ(k, q.x, q.y, q.z);
      }
    }
    geom.computeVertexNormals();
    g.add(me(geom, mt('#41a849')));
    ball(g, '#41a849', [-0.96, -0.08, 0], [0.47, 0.68, 0.68], [0, 0, -0.44]);
    ball(g, '#41a849', [0.94, 0.94, 0], 0.027);
    for (const t of [0.04, 0.22, 0.4, 0.57, 0.73, 0.86]) {
      const p = path.getPointAt(t),
        v = path.getTangentAt(t);
      const n = new T.Vector3(-v.y, v.x, 0);
      rod(
        g,
        '#ff8b13',
        p
          .clone()
          .addScaledVector(n, radius(t) * 0.7)
          .toArray(),
        p
          .clone()
          .addScaledVector(n, radius(t) + 0.45 - 0.27 * t)
          .toArray(),
        0.23 - 0.14 * t,
        0.02,
        6,
      );
      ball(g, '#a9de46', [p.x, p.y, radius(t) * 0.96], 0.15 - 0.12 * t);
    }
  },
  kaze_fue(g) {
    const h = group(g, [0, 0, 0], [0, 0, -0.81]);
    rod(h, green, [0, -1.38, 0], [0, 1.4, 0], 0.26, 0.23);
    rod(h, ocean, [0, 1.4, 0], [0, 1.73, 0], 0.23, 0.15);
    rod(h, gold, [0, -1.24, 0], [0, -1.62, 0], 0.26, 0.39);
    for (const y of [-1.21, -0.94, 0.89, 1.32]) h.add(ring(0.25, 0.052, y, gold));
    for (const y of [-0.59, -0.21, 0.17, 0.55]) ball(h, '#103c56', [0, y, 0.235], [0.111, 0.115, 0.035]);
    tube(
      h,
      red,
      [
        [0, -0.95, 0.22],
        [0.51, -0.46, 0.22],
        [0.77, -0.31, 0.21],
      ],
      0.05,
    );
    rod(h, red, [0.72, -0.34, 0.22], [1.32, 0.13, 0.22], 0.08, 0.22);
    ball(h, gold, [0.77, -0.31, 0.22], 0.145);
  },
  kaze_taiko(g) {
    const h = group(g, [0, 0, 0], [0.48, -0.25, 0.27]);
    h.add(
      lathe(
        [
          [0, -0.72],
          [0.88, -0.72],
          [1, -0.36],
          [1.04, 0],
          [1, 0.36],
          [0.88, 0.72],
          [0, 0.72],
        ],
        mt(red),
      ),
    );
    for (const d of sides) {
      rod(h, ivory, [0, 0.67 * d, 0], [0, 0.8 * d, 0], 0.94);
      h.add(ring(0.95, 0.07, d * 0.63, mt('#5b2820')));
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ball(h, gold, [0.99 * Math.sin(a), 0.43, 0.99 * Math.cos(a)], 0.085);
    }
    for (const d of sides) {
      const wave = [
        [-0.7, 0.37],
        [-0.26, 0.37],
        [0.24, 0.37],
        [0.45, 0.22],
        [0.36, 0.09],
        [0.2, 0.15],
      ];
      const line = wave.map(([x, z]) => [x * d, 0.8, z * d]);
      tube(h, green, line, 0.069);
      ball(h, green, line[0], 0.069);
      ball(h, green, line.at(-1), 0.069);
    }
    for (const d of sides) {
      rod(g, '#cc7d32', [0.47 * d, -1.04, 1.26 + d * 0.09], [-0.88 * d, 0.3, 1.26 + d * 0.09], 0.072, 0.09);
      ball(g, ivory, [-0.88 * d, 0.3, 1.26 + d * 0.09], 0.16);
    }
  },
};
