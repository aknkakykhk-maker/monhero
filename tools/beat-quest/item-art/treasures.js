// 集める物と育成用の小物。飾りの位置は各部品の中心から測る。
import {
  T,
  mt,
  met,
  me,
  sh,
  star,
  poly,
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

const tau = Math.PI * 2;
const sample = (n, f) => Array.from({ length: n }, (_, i) => f((tau * i) / n, i));
const round = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)];
const faceRing = (g, c, p, r, w) => g.add(me(new T.TorusGeometry(r, w, 16, 64), c, ...p));

// 隣り合う輪を三角形でつなぐ。宝石のカットごとに面の向きと色を変える。
function facets(g, rows, palette) {
  const vertices = [],
    colors = [];
  function triangle(a, b, c, color) {
    vertices.push(...a, ...b, ...c);
    for (let j = 0; j < 3; j++) colors.push(...new T.Color(color).toArray());
  }
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i];
    const tones = palette[i - 1];
    const n = Math.max(a.length, b.length);
    for (let j = 0; j < n; j++) {
      const j1 = (j + 1) % n;
      if (a.length > 1) triangle(a[j], a[j1], b[j % b.length], tones[(2 * j) % tones.length]);
      if (b.length > 1) triangle(b[j1], b[j], a[j1 % a.length], tones[(2 * j + 1) % tones.length]);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  g.add(me(geo, mt('#ffffff', 0.16, { clearcoat: 0.95, vertexColors: true, side: T.DoubleSide })));
}

export default {
  kedama(g) {
    const q = group(g, [0, 0, 0], [-0.14, 0, -0.45]);
    const colors = ['#e33169', '#ff812c', '#ffcc25', '#52ca55', '#21cbea', '#3566dc', '#983bd6'];
    // 上下の巻き終わりを小さく絞って、毛糸の束を球の形に巻きつける。
    ball(q, '#714696', [0, 0, 0], 0.88);
    const threads = [4, 3, 2, 3, 2, 3, 4].flatMap((n, i) => Array(n).fill(colors[i]));
    for (let i = 0; i < threads.length; i++) {
      const a = ((i + 0.5) * Math.PI) / threads.length;
      q.add(ring(0.923 * Math.sin(a), 0.082, 0.923 * Math.cos(a), mt(threads[i], 0.61)));
    }
    const end = [1.42, -0.98, 0.47];
    tube(
      g,
      colors[6],
      [[-0.48, -0.8, 0.1], [-0.35, -0.93, 0.53], [0.38, -0.96, 0.72], [0.9, -0.95, 0.13], [1.15, -0.95, 0.14], end],
      0.065,
    );
    ball(g, colors[6], end, 0.065);
  },

  kagayaki(g) {
    const q = group(g, [0, 0, 0], [-0.12, 0.34, 0.05]);
    const edge = [
      [0.95, 0.25],
      [0.48, 0.96],
      [-0.32, 0.9],
      [-0.99, 0.38],
      [-0.84, -0.49],
      [-0.23, -0.94],
      [0.63, -0.79],
      [1, -0.28],
    ];
    const layer = (s, z) => edge.map(([x, y]) => [x * s, y * s, z]);
    facets(
      q,
      [[[0, 0, -0.52]], layer(1, 0), layer(0.78, 0.41), [[0, 0, 0.41]]],
      [['#4229a1'], ['#b48aff', '#6756f8', '#987aff', '#7958db'], ['#5140c9']],
    );
    for (const [x, y, r] of [
      [-0.09, 0.02, 0.54],
      [0.35, 0.39, 0.15],
      [0.4, -0.33, 0.11],
    ]) {
      badge(q, r > 0.5 ? gold : '#fff1c0', star(4, r, 0.32 * r), [x, y, 0.407], 1, undefined, 0.045, 0.025);
    }
    badge(q, '#fff1a7', star(4, 0.34, 0.1), [-0.09, 0.02, 0.47], 1, undefined, 0.02, 0.02);
  },

  papas(g) {
    const q = group(g, [0, 0, 0], [0.35, 0.88, 0]);
    rod(q, '#9e4820', [0, 0, -1.18], [0, 0, 1.18], 0.63, 0.68, 16);
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14,
        r = 0.63,
        s = Math.cos(a),
        t = Math.sin(a);
      rod(q, ['#bc6228', '#793915', '#c4793b'][i % 3], [r * s, r * t, -1.15], [0.66 * s, 0.66 * t, 1.15], 0.052, 0.073, 8);
    }
    rod(q, '#ffc676', [0, 0, 1.16], [0, 0, 1.2], 0.585);
    for (const r of [0.17, 0.325, 0.49]) faceRing(q, mt('#d58642'), [0, 0, 1.2], r, 0.017);
    rod(q, '#bd662d', [-0.12, 0.45, -0.25], [-0.39, 0.93, -0.52], 0.25, 0.174);
    rod(q, '#ffce84', [-0.39, 0.93, -0.52], [-0.4, 0.95, -0.53], 0.145);
    for (const d of [-1, 1]) leaf(q, d < 0 ? '#428834' : '#6fb937', [-0.52, 0.345, -0.37], 0.6, d * 0.74, 0.8);
  },

  gold(g) {
    for (const [x, y, z, r] of [
      [-0.26, 0, -0.08, 1],
      [0.6, -0.25, 0.16, 0.64],
      [0.06, -0.55, 0.73, 0.43],
      [-0.71, -0.49, 0.49, 0.4],
    ]) {
      const geo = new T.DodecahedronGeometry(r, 1),
        pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const p = new T.Vector3().fromBufferAttribute(pos, i);
        p.multiplyScalar(1 + 0.095 * Math.sin(p.x * 6 + p.y * 9) * Math.cos(p.z * 5));
        pos.setXYZ(i, ...p.toArray());
      }
      geo.computeVertexNormals();
      g.add(me(geo, met('#ffb31b', 0.28), x, y, z, [1, 0.94, 0.84], [r, x, z]));
    }
  },

  silver(g) {
    const q = group(g, [0, 0, 0], [0.25, -0.5, 0]);
    for (const [y, z] of [
      [0, -0.55],
      [0, 0.55],
      [0.56, 0],
    ]) {
      const geo = box(q, silver, [0, y, z], [2.02, 0.56, 1.07], 0.07).geometry;
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const factor = 0.5 + pos.getY(i) / 0.56;
        pos.setX(i, pos.getX(i) * (1 - factor * 0.14));
        pos.setZ(i, pos.getZ(i) * (1 - factor * 0.24));
      }
      geo.computeVertexNormals();
    }
    badge(q, met('#7f96b4'), star(4, 0.28, 0.11), [0, 0.835, 0], 1, [-Math.PI / 2, 0, 0], 0.018, 0.014);
  },

  diamond(g) {
    const q = group(g, [0, 0, 0], [-0.06, 0.13, 0.14]);
    const layer = (r, y, offset = 0) => sample(10, (a) => round(r, y, a + offset));
    facets(
      q,
      [[[0, 0.72, 0]], layer(0.65, 0.72), layer(1.13, 0.24, Math.PI / 10), layer(1.13, 0.14, Math.PI / 10), [[0, -1.01, 0]]],
      [['#d4f9ff'], ['#75c9ff', '#f4fcff', '#48b6ff', '#bdefff'], ['#8ce7ff'], ['#6ddfff', '#3580da', '#abefff']],
    );
  },

  emerald(g) {
    const q = group(g, [0, 0, 0], [-0.02, -0.17, -0.49]);
    const edge = [
      [0.75, 0.62],
      [0.38, 1.1],
      [-0.38, 1.1],
      [-0.75, 0.62],
      [-0.75, -0.62],
      [-0.38, -1.1],
      [0.38, -1.1],
      [0.75, -0.62],
    ];
    const layer = (s, z) => edge.map(([x, y]) => [x * s, y * s, z]);
    facets(
      q,
      [[[0, 0, -0.52]], layer(1, 0), layer(0.81, 0.17), layer(0.61, 0.28), [[0, 0, 0.28]]],
      [['#006e58'], ['#009863', '#00ba78', '#0bc899', '#1ae4a9'], ['#00935d', '#008756', '#81ffcc', '#57e39c'], ['#0dc980']],
    );
  },

  orgel(g) {
    const q = group(g, [0, 0, 0], [0.19, -0.26, 0]);
    const red = '#b91d59',
      pink = '#f84f87';
    box(q, red, [0, -0.54, 0], [1.95, 0.74, 1.38], 0.13);
    for (const y of [-0.84, -0.21]) box(q, gold, [0, y, 0], [2, 0.1, 1.41], 0.05);
    box(q, '#5b1b47', [0, -0.17, 0], [1.79, 0.12, 1.2]);
    box(q, gold, [0, -0.39, 0.7], [0.38, 0.34, 0.09]);
    ball(q, red, [0, -0.39, 0.76], [0.114, 0.114, 0.055]);
    // 鏡付きのふたと、ふたを持ち上げる軸
    rod(q, gold, [-0.89, -0.12, -0.58], [0.89, -0.12, -0.58], 0.115);
    const lid = group(q, [0, -0.12, -0.58], [-0.29, 0, 0]);
    box(lid, pink, [0, 0.68, 0], [1.97, 1.39, 0.21], 0.1);
    box(lid, gold, [0, 0.7, 0.09], [1.79, 1.22, 0.12]);
    box(lid, '#ffdfeb', [0, 0.7, 0.13], [1.68, 1.11, 0.09]);
    // 回る台座に載せた八分音符
    rod(q, gold, [0, -0.14, 0.1], [0, 0.01, 0.1], 0.52);
    rod(q, pink, [0, 0, 0.1], [0, 0.055, 0.1], 0.43);
    const note = group(q, [0, 0.26, 0.1], [0, 0, -0.08]);
    ball(note, '#be1658', [-0.11, 0, 0], [0.302, 0.235, 0.207], [0, 0, 0.35]);
    rod(note, '#be1658', [0.096, 0, 0], [0.096, 0.8, 0], 0.083);
    badge(
      note,
      '#be1658',
      sh((s) => {
        s.moveTo(0.096, 0.79);
        s.bezierCurveTo(0.24, 0.68, 0.62, 0.58, 0.44, 0.26);
        s.quadraticCurveTo(0.37, 0.47, 0.096, 0.44);
        s.closePath();
      }),
      [0, 0, -0.04],
    );
    // 小さな巻き鍵
    rod(q, gold, [0.91, -0.54, 0], [1.29, -0.54, 0], 0.072);
    for (const d of [-1, 1]) faceRing(q, gold, [1.3, -0.54 + d * 0.132, 0], 0.136, 0.049);
  },

  chikuonki(g) {
    const q = group(g, [0, 0, 0], [0.14, -0.03, 0]);
    box(q, '#87311b', [0, -0.62, 0], [1.94, 0.59, 1.52]);
    for (const y of [-0.89, -0.35]) box(q, '#ba5b2b', [0, y, 0], [2.13, 0.16, 1.72], 0.08);
    box(q, gold, [0, -0.62, 0.765], [0.78, 0.19, 0.065]);
    rod(q, '#241833', [-0.14, -0.3, 0], [-0.14, -0.19, 0], 0.708);
    rod(q, '#df3558', [-0.14, -0.21, 0], [-0.14, -0.175, 0], 0.28);
    rod(q, gold, [-0.14, -0.18, 0], [-0.14, -0.1, 0], 0.075);
    tube(
      q,
      gold,
      [
        [0.74, -0.28, -0.48],
        [0.74, -0.02, -0.48],
        [0.79, 0.58, -0.48],
        [0.64, 0.83, -0.36],
      ],
      0.128,
    );
    tube(
      q,
      silver,
      [
        [0.74, -0.05, -0.48],
        [0.74, 0.04, 0.12],
        [0.33, -0.045, 0.31],
      ],
      0.052,
    );
    ball(q, gold, [0.33, -0.083, 0.31], [0.14, 0.12, 0.09]);
    // ラッパの縁は朝顔のように波打たせる
    const horn = group(q, [0.7, 0.76, -0.395]);
    horn.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-0.58, 0.58, 0.62).normalize());
    const bell = lathe(
      [
        [0.086, -0.06],
        [0.152, 0.18],
        [0.193, 0.42],
        [0.246, 0.65],
        [0.35, 0.87],
        [0.49, 1.05],
        [0.71, 1.205],
        [0.98, 1.35],
      ],
      met('#ffb63e', 0.32),
    );
    bell.material.side = T.DoubleSide;
    const pos = bell.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getX(i), pos.getZ(i));
      const k = 1 + 0.047 * Math.cos(8 * a) * Math.pow(pos.getY(i) / 1.35, 3);
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i), pos.getZ(i) * k);
    }
    bell.geometry.computeVertexNormals();
    horn.add(bell);
    tube(
      horn,
      met('#ffd568'),
      sample(64, (a) => round(0.98 * (1 + 0.047 * Math.cos(8 * a)), 1.35, a)),
      0.046,
      true,
    );
    rod(horn, '#6c3010', [0, 0.13, 0], [0, 0.2, 0], 0.154);
  },

  kakusei(g) {
    const q = group(g, [0, 0, 0], [0, 0, -0.17]);
    ball(q, mt('#ef185d', 0.35), [0, 0, 0], [0.93, 1, 0.93]);
    // 覚醒して開いた金のがくと、外に反り返った三段のうろこ
    for (let i = 0; i < 5; i++) {
      const top = group(q, [0, 0.84, 0], [0, (i * tau) / 5, 0]);
      leaf(top, i % 2 ? '#ffa510' : '#ffda3d', [0, 0, 0], 0.78, 0).rotation.x = 0.8;
    }
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 0.51;
      for (let j = 0; j < 7; j++) {
        const bud = group(q, [0, 0, 0], [0, (tau * (j + (i % 2) / 2)) / 7, 0]);
        const scale = leaf(
          bud,
          ['#ff6732', '#ffac25', '#ffe340'][i],
          [0, Math.sin(a) - 0.14, 0.725 * Math.cos(a)],
          0.57,
          0,
          1.18,
        );
        scale.rotation.x = 0.53 - a;
      }
    }
  },

  uketsugi(g) {
    const q = group(g, [0, 0, 0], [-0.16, 0, 0]);
    tube(
      q,
      '#258b51',
      [
        [-0.09, -1.19, 0],
        [-0.24, -0.53, 0],
        [0.15, 0.18, 0],
        [0.24, 0.83, 0],
      ],
      0.075,
    );
    tube(
      q,
      '#77c933',
      [
        [-0.21, -0.62, -0.04],
        [-0.3, 0.04, -0.04],
        [-0.55, 0.48, -0.04],
        [-0.54, 0.78, -0.04],
        [-0.23, 0.83, -0.04],
        [-0.17, 0.59, -0.04],
        [-0.29, 0.52, -0.04],
      ],
      0.061,
    );
    ball(q, '#ffbf1f', [-0.29, 0.52, -0.04], 0.12);
    for (const [x, y, a, length, color, depth = 0.044] of [
      [-0.2, -0.72, 1.06, 1.1, '#258b51'],
      [-0.2, -0.52, -0.9, 1.24, '#50b63e'],
      [-0.32, 0.05, 1.04, 0.86, '#63bb32', 0.01],
      [0.2, 0.47, -0.91, 1.01, '#91d928'],
      [0.24, 0.79, 0.15, 0.71, '#b2e73c'],
    ]) {
      const bud = group(q, [x, y, depth], [0, 0, a], length);
      leaf(bud, color, [0, 0, 0], 1, 0, 1.05);
      rod(bud, '#ceeb71', [0, 0, 0.06], [0, 0.85, 0.06], 0.038, 0.004);
    }
  },

  guide(g) {
    const q = group(g, [0, 0, 0], [0.18, -0.37, -0.22]);
    const cover = '#1255a0';
    box(q, '#fff0ca', [0.01, 0, 0], [1.66, 2.03, 0.42], 0.053);
    for (const z of [-0.25, 0.25]) box(q, cover, [0, 0, z], [1.81, 2.18, 0.132]);
    box(q, '#143776', [-0.82, 0, 0], [0.26, 2.19, 0.625], 0.12);
    for (const y of [-0.82, 0.82]) box(q, gold, [-0.82, y, 0], [0.274, 0.11, 0.652], 0.05);
    for (const d of [-1, 1]) {
      badge(
        q,
        gold,
        poly([
          [0.83, d * 1],
          [0.83, d * 0.62],
          [0.45, d * 1],
        ]),
        [0, 0, 0.31],
        1,
        undefined,
        0.02,
        0.034,
      );
    }
    faceRing(q, gold, [0.07, 0, 0.31], 0.485, 0.044);
    badge(q, gold, star(4, 0.64, 0.18), [0.07, 0, 0.319], 1, undefined, 0.041);
    ball(q, '#e63040', [0.07, 0, 0.4], [0.131, 0.131, 0.069]);
    badge(
      q,
      '#f6464b',
      poly([
        [-0.135, 0.1],
        [0.135, 0.1],
        [0.135, -0.51],
        [0, -0.4],
        [-0.135, -0.51],
      ]),
      [0.41, -1, 0],
      1,
      undefined,
      0.03,
      0.02,
    );
  },

  loupe(g) {
    const q = group(g, [0, 0, 0], [-0.09, 0.35, 0.69]);
    rod(q, gold, [0, -0.63, 0], [0, -1.19, 0], 0.133);
    rod(q, '#763317', [0, -0.99, 0], [0, -2.24, 0], 0.185, 0.23);
    for (const [y, r] of [
      [-1.06, 0.215],
      [-2.22, 0.25],
    ])
      rod(q, gold, [0, y, 0], [0, y + 0.14, 0], r);
    ball(q, '#a44f27', [0, -2.2, 0], [0.23, 0.165, 0.23]);
    faceRing(q, gold, [0, 0, 0], 0.77, 0.123);
    faceRing(q, met('#bf722d'), [0, 0, 0.04], 0.653, 0.043);
    ball(q, mt('#67ceff', 0.2, { clearcoat: 1 }), [0, 0, 0], [0.69, 0.69, 0.143]);
    for (const [x, y, w, h] of [
      [-0.29, 0.26, 0.071, 0.209],
      [-0.08, 0.423, 0.044, 0.053],
    ]) {
      ball(q, '#e8fcff', [x, y, 0.118], [w, h, 0.021], [0, 0, -0.75]);
    }
  },

  hachimaki(g) {
    const q = group(g, [0, 0, 0], [0.26, -0.29, 0.19]);
    const red = '#e42637';
    q.add(
      lathe(
        [
          [0.96, -0.25],
          [1, -0.215],
          [1, 0.22],
          [0.96, 0.25],
          [0.884, 0.22],
          [0.884, -0.22],
          [0.96, -0.25],
        ],
        mt(red),
      ),
    );
    for (const y of [-0.17, 0.17]) q.add(ring(0.998, 0.019, y, mt('#ffd584')));
    const knot = group(q, [0.93, 0, 0], [0, 0, -0.06]);
    for (const [y, a] of [
      [0.02, 0.25],
      [-0.09, -0.43],
    ]) {
      badge(
        knot,
        red,
        sh((s) => {
          s.moveTo(0, 0.16);
          s.bezierCurveTo(0.36, 0.29, 0.68, -0.09, 1.16, 0.14);
          s.lineTo(1.05, -0.1);
          s.lineTo(1.26, -0.28);
          s.bezierCurveTo(0.64, -0.53, 0.44, -0.07, 0, -0.16);
          s.closePath();
        }),
        [0, y, 0],
        1,
        [0, 0, a],
      );
    }
    box(knot, '#d21a31', [0.07, 0, 0.07], [0.41, 0.52, 0.48], 0.16, [0, 0, -0.34]);
    for (const x of [-0.2, 0, 0.2]) rod(q, '#fff7db', [x - 0.052, -0.119, 1], [x + 0.052, 0.119, 1], 0.042);
  },

  misanga(g) {
    const q = group(g, [0, 0, 0], [0.52, -0.34, 0.19]);
    // 各色の糸が順に上へ出るよう、輪のまわりにねじりながら巻く
    const colors = ['#00bdbb', '#ef374a', '#ffce32'];
    colors.forEach((c, i) => {
      tube(
        q,
        c,
        sample(160, (a) => {
          const twist = a * 13 + (i * tau) / 3;
          return round(0.95 + 0.081 * Math.cos(twist), 0.081 * Math.sin(twist), a);
        }),
        0.092,
        true,
      );
      for (const d of [-1, 1]) {
        const x = 0.31 + (i - 1) * 0.115,
          z = d * (0.41 + (i - 1) * 0.105);
        const end = [0.95 + (d > 0 ? 0.64 - x : x), -0.43 - 0.057 * i, z];
        tube(q, c, [[0.92, 0, 0], [1.08, -0.07, z * 0.46], [1.21, -0.21, z * 0.75], end], 0.065);
        ball(q, c, end, 0.065);
      }
    });
    ball(q, gold, [0.95, 0, 0], 0.236);
  },

  omamori(g) {
    const q = group(g, [0, 0, 0], [-0.09, -0.06, -0.18]);
    const pouch = poly([
      [-0.68, -1],
      [0.68, -1],
      [0.68, 0.5],
      [0.33, 0.81],
      [-0.33, 0.81],
      [-0.68, 0.5],
    ]);
    badge(q, '#cc1a55', pouch, [0, 0, -0.14], 1, undefined, 0.28, 0.12);
    badge(q, '#ff87a8', pouch, [0, 0, 0.237], 0.87, undefined, 0.02, 0.044);
    const heart = sh((s) => {
      s.moveTo(0, -0.46);
      s.bezierCurveTo(0.9, 0.06, 0.31, 0.65, 0, 0.21);
      s.bezierCurveTo(-0.31, 0.65, -0.9, 0.06, 0, -0.46);
      s.closePath();
    });
    badge(q, '#b91553', heart, [0, -0.33, 0.296], 1);
    badge(q, '#ffefba', heart, [0, -0.33, 0.402], 0.69);
    const cord = mt('#ffca56', 0.36);
    tube(
      q,
      cord,
      [
        [0, 0.58, 0.01],
        [-0.31, 1.16, 0],
        [0, 1.53, 0],
        [0.31, 1.16, 0],
      ],
      0.056,
      true,
    );
    for (const d of [-1, 1]) {
      tube(
        q,
        cord,
        [
          [0, 0.38, 0.32],
          [0.41 * d, 0.58, 0.31],
          [0.53 * d, 0.41, 0.31],
          [0.35 * d, 0.275, 0.31],
        ],
        0.055,
        true,
      );
      const end = [0.41 * d, 0.09, 0.39];
      tube(q, cord, [[0, 0.38, 0.32], [0.19 * d, 0.17, 0.4], end], 0.05);
      ball(q, cord, end, 0.05);
    }
    ball(q, gold, [0, 0.38, 0.34], 0.137);
  },
};
