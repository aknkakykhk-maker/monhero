// 回復に使う草花・果物・薬などの立体を組み立てる。
import {
  T,
  mt,
  me,
  sph,
  sh,
  poly,
  star,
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
} from './shapes.js';

const cream = '#fff2cc',
  red = '#eb3443',
  teal = '#179879',
  stem = '#784628';
const gloss = (c) => mt(c, 0.26, { clearcoat: 0.65 });
const drop = sh((s) => {
  s.moveTo(0, 0.53);
  s.bezierCurveTo(-0.08, 0.26, -0.36, 0.04, -0.36, -0.15);
  s.bezierCurveTo(-0.36, -0.62, 0.36, -0.62, 0.36, -0.15);
  s.bezierCurveTo(0.36, 0.04, 0.08, 0.26, 0, 0.53);
});
const bolt = poly([
  [0.05, 0.6],
  [-0.4, -0.07],
  [-0.05, -0.07],
  [-0.2, -0.58],
  [0.42, 0.14],
  [0.08, 0.14],
  [0.32, 0.6],
]);
function flower(g, pos, n, radius, c, center) {
  const f = group(g, pos);
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    const p = group(f, [0, 0, 0], [0, 0, a]);
    ball(p, c, [0, radius * 0.61, 0], [(radius * 1.7) / n, radius * 0.46, 0.09]);
  }
  ball(f, center, [0, 0, 0.075], [radius * 0.44, radius * 0.44, 0.12]);
}
function sprig(g, x, y, z) {
  tube(
    g,
    stem,
    [
      [x, y, z],
      [x + 0.03, y + 0.23, z],
      [x + 0.18, y + 0.45, z],
    ],
    0.055,
  );
  leaf(g, '#429f37', [x + 0.04, y + 0.23, z], 0.84, -1.15);
}
function peach(g, white) {
  // 球面を左右に膨らませ、先端と縫合線を一続きの曲面で作る
  const geom = sph(1, 128, 96),
    p = geom.attributes.position;
  const colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const groove = Math.exp(-60 * (x - 0.085 * z) ** 2);
    const top = Math.max(0, y);
    p.setXYZ(
      i,
      x * (white ? 1.12 - 0.09 * y : 1.01 - 0.23 * y),
      0.9 * y + (white ? 0.13 : 0.35) * top ** 14 - 0.13 * Math.max(0, -y) ** 12,
      z * (0.94 - 0.16 * y - 0.095 * groove),
    );
    const c = new T.Color(white ? '#99b0d9' : '#ed7412').lerp(new T.Color(white ? '#fffaff' : '#ffe56a'), 0.5 + 0.45 * y);
    colors.push(c.r, c.g, c.b);
  }
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  g.add(me(geom, mt('#ffffff', 0.29, { metalness: 0.42, vertexColors: true })));
  for (const d of [-1, 1]) {
    leaf(g, white ? '#228880' : '#4b9d21', [0, -0.97, 0.46], d === 1 ? 1.39 : 1.2, -d * 1.08, 0.8);
  }
  if (white) flower(g, [-0.47, -0.61, 0.79], 5, 0.34, '#f8faff', silver);
  else badge(g, gold, star(5, 0.3, 0.15), [0.46, -0.37, 0.87], 1, [0.18, 0.28, 0]);
}
function flask(g, color, profile, neck, cap) {
  g.add(lathe(profile, gloss(color)));
  g.add(ring(neck, 0.065, profile.at(-1)[1] - 0.065, gold));
  const y = profile.at(-1)[1];
  rod(g, cap, [0, y - 0.02, 0], [0, y + 0.29, 0], neck, neck + 0.05);
}
export default {
  oily(g) {
    // 油差しの持ち手と細い注ぎ口
    flask(
      g,
      '#f6950b',
      [
        [0, -1],
        [0.58, -1],
        [0.72, -0.94],
        [0.8, -0.68],
        [0.8, -0.2],
        [0.73, 0.05],
        [0.32, 0.49],
        [0.26, 0.55],
        [0.26, 0.82],
      ],
      0.26,
      '#be7032',
    );
    tube(
      g,
      '#e6830e',
      [
        [0.24, 0.54, 0],
        [0.92, 0.41, 0],
        [1.04, 0.04, 0],
        [0.7, -0.45, 0],
      ],
      0.1,
    );
    rod(g, gold, [-0.54, -0.19, 0], [-1.08, 0.65, 0], 0.24, 0.12);
    ball(g, gold, [-1.08, 0.65, 0], [0.17, 0.1, 0.17], [0, 0, 0.6]);
    ball(g, cream, [0, -0.39, 0.74], [0.52, 0.47, 0.09]);
    badge(g, teal, drop, [0, -0.38, 0.81], 0.7);
  },
  natsumi(g) {
    for (const d of [-1, 1]) {
      leaf(g, '#3ca642', [0, -0.85, 0], 1.43, d * 0.95);
      leaf(g, '#81cb27', [0, -0.91, 0.13], 1.12, d * 0.53, 0.88);
    }
    rod(g, teal, [0, -1, 0], [0, 0.6, 0], 0.085);
    flower(g, [0, 0.59, 0.12], 10, 0.67, '#ffbd05', '#a6471b');
    g.add(ring(0.18, 0.095, -0.76, mt(red)));
  },
  fuyumi(g) {
    for (let i = -2; i <= 2; i++) {
      leaf(g, i % 2 ? '#2da783' : '#146886', [0, -1, 0.13 * Math.abs(i)], 2.1 - Math.abs(i) * 0.41, i * 0.57, 0.65);
    }
    for (const x of [-0.59, 0, 0.59]) {
      const y = x ? 0.23 : 0.88;
      flower(g, [x, y, 0.28], 6, 0.34, '#e8fbff', '#49abfc');
    }
    box(g, '#4596f4', [0, -0.86, 0.15], [0.69, 0.36, 0.57], 0.14);
  },
  peach_g(g) {
    peach(g, false);
  },
  peach_s(g) {
    peach(g, true);
  },
  banana(g) {
    for (let i = -1; i <= 1; i++) {
      const h = group(g, [-0.7, 0.64, 0], [0.15 * i, 0.44 * i, 0.35 * i]);
      const path = [
        [0, 0, 0],
        [0.03, -0.36, 0],
        [0.44, -0.94, 0],
        [1.1, -1.07, 0],
        [1.63, -0.94, 0],
      ];
      const peel = ['#ffc308', '#ffe227', '#ffad09'][i + 1];
      tube(h, peel, path, 0.23);
      ball(h, peel, path[4], 0.23);
      rod(h, peel, path[4], [1.85, -0.81, 0], 0.23, 0.09);
      ball(h, stem, [1.85, -0.81, 0], 0.095);
    }
    rod(g, '#a6b927', [-0.7, 0.53, 0], [-0.83, 1.02, 0], 0.32, 0.16);
    rod(g, stem, [-0.822, 0.992, 0], [-0.86, 1.11, 0], 0.165, 0.19);
  },
  prune(g) {
    ball(g, gloss('#6323b5'), [0, 0, 0], [0.87, 1.03, 0.87], [0, 0, -0.25]);
    sprig(g, 0.16, 0.91, 0);
    badge(g, '#ffcc17', star(5, 0.54, 0.27), [0, 0.06, 0.8], 1, [0, 0, -0.18]);
  },
  gummy(g) {
    for (const [x, y, z, c, a] of [
      [0, 0.49, 0, '#4bc536', 0.08],
      [-0.58, -0.38, 0.13, '#ff314f', 0.42],
      [0.54, -0.42, 0.26, '#ff970b', -0.36],
    ]) {
      const h = group(g, [x, y, z], [0.25, 0.08, a]);
      badge(h, gloss(c), star(6, 0.56, 0.36), [0, 0, -0.18], 1, undefined, 0.36, 0.145);
      ball(h, '#fff4b3', [0, 0, 0.32], [0.14, 0.14, 0.045]);
    }
  },
  hokkai(g) {
    // 北の海の巻き貝に、珊瑚色の身
    const h = group(g, [0, 0, 0], [0, 0, -0.62]);
    for (let i = 0; i < 5; i++) {
      const r = 0.91 - i * 0.185;
      ball(h, i % 2 ? '#ec9656' : '#ffd693', [0, 0.65 - r * r * 1.68 + i * 0.05, 0], [r, r * 0.85, r * 0.85]);
    }
    rod(h, cream, [0, 0.78, 0], [0, 1.26, 0], 0.21, 0.025);
    ball(h, cream, [0, -0.77, 0.49], [0.71, 0.65, 0.4]);
    ball(h, '#b52c33', [0, -0.76, 0.67], [0.55, 0.49, 0.32]);
    ball(h, '#ff7956', [0, -0.93, 0.87], [0.46, 0.29, 0.21]);
  },
  torokachin(g) {
    flask(
      g,
      '#d32f41',
      [
        [0, -1],
        [0.65, -1],
        [0.74, -0.91],
        [0.74, 0.02],
        [0.7, 0.22],
        [0.38, 0.52],
        [0.38, 0.76],
      ],
      0.38,
      '#ffd155',
    );
    ball(g, cream, [0, -0.32, 0.68], [0.56, 0.55, 0.14]);
    badge(g, red, bolt, [0, -0.32, 0.81], 0.63);
  },
  torokachin_ex(g) {
    flask(
      g,
      '#7230c8',
      [
        [0, -0.9],
        [0.59, -0.9],
        [0.99, -0.38],
        [1, -0.2],
        [0.94, 0.03],
        [0.34, 0.57],
        [0.34, 0.8],
      ],
      0.34,
      gold,
    );
    g.add(ring(0.62, 0.075, -0.86, gold));
    for (const d of [-1, 1]) {
      badge(g, '#ffe332', bolt, [d * 0.32, -0.11, 0.94], 0.72, [0, d * 0.2, 0]);
      for (let i = 0; i < 2; i++) {
        leaf(g, gold, [d * 0.62, -0.32 + i * 0.27, 0], 0.95, -d * (1.26 - 0.36 * i), 0.75);
      }
    }
  },
  rarox(g) {
    // 角の取れた岩塩を思わせる、割れ目のある四角い錠菓
    for (const [p, a, c] of [
      [[-0.42, -0.32, 0], -0.42, '#348bdd'],
      [[0.42, 0.4, -0.4], 0.45, '#57dbca'],
    ]) {
      const h = group(g, p, [0.17, -0.16, a]);
      box(h, c, [0, 0, 0], [1.35, 1.35, 0.65], 0.25);
      box(h, '#e3fbff', [0, 0, 0.31], [1.14, 0.115, 0.055], 0.02);
    }
  },
  tororon(g) {
    const h = group(g, [0, 0, 0], [0.06, 0, 0.16]);
    h.add(
      lathe(
        [
          [0, -1],
          [0.5, -1],
          [0.66, -0.88],
          [0.91, 0.32],
          [0.91, 0.45],
          [0, 0.45],
        ],
        mt('#ffe6b8'),
      ),
    );
    h.add(ring(0.91, 0.08, 0.41, mt('#ff7a23')));
    ball(h, gloss('#ffa813'), [0, 0.45, 0], [0.88, 0.2, 0.88]);
    for (const [x, r, l] of [
      [-0.4, 0.14, 0.51],
      [0, 0.23, 0.8],
      [0.42, 0.13, 0.35],
    ]) {
      ball(h, gloss('#ffa813'), [x, 0.52 - l / 2, 0.918 - x * x * 0.55], [r, l * 0.6, r], [0.14, 0, 0]);
    }
    rod(h, stem, [0, 0.41, 0], [0.55, 1.12, 0], 0.07);
    ball(h, '#c97d36', [0.61, 1.21, 0], [0.22, 0.35, 0.1], [0, 0, -0.62]);
  },
  paradoxin(g) {
    flask(
      g,
      '#243377',
      [
        [0, -1],
        [0.9, -1],
        [1, -0.86],
        [1, -0.79],
        [0.29, 0.39],
        [0.25, 0.49],
        [0.25, 0.94],
      ],
      0.25,
      '#d48947',
    );
    g.add(ring(0.9, 0.065, -0.92, mt('#73ead2')));
    const h = group(g, [0, -0.39, 0.865], [-0.53, 0, 0]);
    const points = Array.from({ length: 48 }, (_, i) => {
      const a = (i * Math.PI) / 24;
      return [0.55 * Math.sin(a), 0.26 * Math.sin(2 * a), 0.096 * Math.cos(a)];
    });
    tube(h, '#52ffe9', points, 0.09, true);
  },
};
