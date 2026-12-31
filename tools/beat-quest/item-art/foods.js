// 食べ物と、育成に使う果実・おやつ
import {
  T,
  mt,
  me,
  sph,
  sh,
  poly,
  star,
  circ,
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

const ivory = '#fff6dc',
  mint = '#4eaf32',
  lime = '#8bd436',
  cocoa = '#66291e';
const turn = 2 * Math.PI;
const glaze = (color) => mt(color, 0.22, { clearcoat: 0.8 });
const pairs = [-1, 1];

// 球をふくらませて実や肉の丸みを作り、場所に合わせて表皮の色を変える。
function skin(g, light, dark, shape, roughness = 0.32) {
  const geo = sph(1, 80, 56),
    pos = geo.attributes.position;
  const a = new T.Color(light),
    b = new T.Color(dark),
    tint = new T.Color();
  const rgb = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const [u, v, w, shade] = shape(x, y, z, Math.atan2(x, z));
    pos.setXYZ(i, u, v, w);
    tint
      .copy(a)
      .lerp(b, T.MathUtils.clamp(shade, 0, 1))
      .toArray(rgb, i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  g.add(me(geo, mt('#ffffff', roughness, { vertexColors: true })));
}

function plate(g, color) {
  g.add(
    lathe(
      [
        [0, -0.18],
        [0.8, -0.18],
        [1.4, -0.06],
        [1.43, 0],
        [1.38, 0.02],
        [0.88, -0.09],
        [0, -0.09],
      ],
      mt(color, 0.3),
    ),
    ring(1.4, 0.026, 0.01, gold),
  );
}

function garoe(g, p, size) {
  const q = group(g, p, undefined, size);
  skin(q, '#ff743c', '#bd1237', (x, y, z, t) => {
    const r = (0.89 + 0.16 * y) * (1 - 0.058 * Math.cos(t * 7));
    return [x * r, y, z * r, 0.5 - 0.8 * y];
  });
  for (const d of pairs) {
    leaf(q, mint, [0, 0.7, 0], 0.97, d * 0.9, 0.86);
    leaf(q, lime, [0, 0.77, 0.04], 0.77, d * 1.46);
  }
  leaf(q, '#208548', [0, 0.82, -0.06], 0.91, -0.06, 0.94);
  for (const [x, y] of [
    [0, 0.34],
    [-0.46, 0.03],
    [0.46, 0.03],
    [0, -0.3],
  ]) {
    const z = x ? 0.8 : Math.sqrt(1 - y * y) * (0.89 + 0.16 * y) * 0.94;
    ball(q, '#ffcf56', [x, y, z], [0.066, 0.123, 0.058], [y, 0, x * 0.42]);
  }
}

function cream(g, x, y, z, s) {
  const q = group(g, [x, y, z], undefined, s);
  skin(q, '#ffffff', '#ffe5c3', (u, v, w, t) => {
    const r = (1 - 0.52 * v) * (0.84 + 0.11 * Math.cos(t * 6 + v * 3.2));
    return [u * r + 0.43 * Math.max(v, 0) ** 3, v * 0.85, w * r, 0.3 - v * 0.5];
  });
}

export default {
  nikumodoki(g) {
    const q = group(g, [0, 0, 0], [0, 0, -0.78]);
    rod(q, ivory, [0, 0.62, 0], [0, 1.7, 0], 0.19, 0.15);
    for (const d of pairs) ball(q, ivory, [0.155 * d, 1.7, 0], [0.23, 0.235, 0.23]);
    const roast = group(q, [0, -0.22, 0]);
    skin(roast, '#ef8630', '#94271e', (x, y, z) => {
      const r = 0.82 - 0.37 * y;
      return [x * r, y * 1.2, z * r, 0.55 - 0.4 * y + x * 0.4];
    });
    for (const v of [-0.41, -0.09, 0.23]) {
      const points = [];
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.096,
          y = v + 0.3 * x,
          r = 0.82 - 0.37 * y;
        points.push([x * r, 1.2 * y, Math.sqrt(1 - y * y - x * x) * r - 0.024]);
      }
      tube(roast, '#782b15', points, 0.055);
    }
  },

  sakana(g) {
    const q = group(g, [0, 0, 0], [-0.18, 0.07, 0.34]);
    skin(q, '#e0ffff', '#1683cd', (x, y, z) => [1.23 * x, y * (0.68 - 0.19 * x), z * (0.48 - 0.11 * x), 0.66 + y * 1.15]);
    badge(
      q,
      '#1683cd',
      sh((s) => {
        s.moveTo(0.8, 0);
        s.quadraticCurveTo(1.3, 0.59, 1.74, 0.61);
        s.quadraticCurveTo(1.42, 0, 1.74, -0.61);
        s.quadraticCurveTo(1.3, -0.59, 0.8, 0);
      }),
      [0, 0, -0.05],
      1,
      undefined,
      0.1,
      0.085,
    );
    badge(
      q,
      '#20549e',
      poly([
        [-0.59, 0.46],
        [-0.19, 0.92],
        [0.45, 0.97],
        [0.29, 0.42],
      ]),
      [0, 0, -0.06],
      1,
      undefined,
      0.12,
      0.06,
    );
    ball(q, ivory, [-0.78, 0.12, 0.4], [0.22, 0.22, 0.095]);
    ball(q, '#18233b', [-0.8, 0.12, 0.477], [0.141, 0.141, 0.062]);
    ball(q, '#fff', [-0.84, 0.166, 0.534], 0.042);
    ball(q, '#ffaf28', [0.1, -0.09, 0.46], [0.37, 0.175, 0.095], [0, 0.17, -0.37]);
    tube(
      q,
      '#1d6da3',
      [
        [-0.44, -0.4, 0.428],
        [-0.34, -0.07, 0.487],
        [-0.38, 0.23, 0.475],
        [-0.5, 0.43, 0.375],
      ],
      0.033,
    );
    for (const [x, y] of [
      [0.08, 0.32],
      [0.4, 0.24],
      [0.61, 0.04],
    ]) {
      const z = (0.48 - x * 0.09) * Math.sqrt(1 - (x / 1.23) ** 2 - (y / (0.68 - x * 0.154)) ** 2);
      ball(q, '#7edfef', [x, y, z], [0.08, 0.068, 0.038], [0.45, 0.15, 0]);
    }
  },

  jaga(g) {
    // 皮のくぼみと、割ってバターを落とした断面
    const q = group(g, [-0.27, 0.19, -0.598], [-0.08, 0.07, 0.42]);
    skin(
      q,
      '#efba6b',
      '#a86024',
      (x, y, z, t) => {
        const k = 1 + 0.043 * Math.sin(4 * t + 2 * y) * (1 - y * y);
        return [1.16 * x * k, y * 0.8 + 0.08 * Math.sin(x * 5), 0.77 * z * k, 0.43 - y * 0.5];
      },
      0.64,
    );
    for (const [x, y, r] of [
      [-0.78, 0.31, 0.11],
      [-0.36, -0.26, 0.076],
      [-0.05, 0.35, 0.103],
      [0.28, 0.2, 0.06],
      [0.73, 0.33, 0.1],
      [-0.93, -0.07, 0.055],
    ]) {
      const a = x / 1.16,
        b = (y - 0.08 * Math.sin(a * 5)) / 0.8;
      const z = 0.77 * Math.sqrt(1 - a * a - b * b);
      ball(q, '#935223', [x, y, z - 0.047], [r, 0.69 * r, 0.104]);
    }
    const cut = group(g, [0.51, -0.43, 0.49], [0.59, -0.02, -0.35]);
    cut.add(
      lathe(
        [
          [0, -0.63],
          [0.23, -0.61],
          [0.42, -0.53],
          [0.56, -0.4],
          [0.68, -0.16],
          [0.68, 0],
          [0.65, 0.035],
          [0, 0.035],
        ],
        mt('#c47a30', 0.62),
      ),
    );
    ball(cut, '#ffdf81', [0, 0.034, 0], [0.615, 0.067, 0.615]);
    box(cut, '#fff2a1', [0, 0.16, 0], [0.46, 0.15, 0.38], 0.045, [0, 0.38, 0]);
  },

  jelly(g) {
    const q = group(g, [0, 0, 0], [0.06, 0, 0]);
    plate(q, '#70e3da');
    const jelly = lathe(
      [
        [0, -0.11],
        [1, -0.11],
        [1.06, -0.02],
        [1.05, 0.1],
        [0.84, 0.93],
        [0.8, 1],
        [0.72, 1.04],
        [0, 1.04],
      ],
      glaze('#ec2963'),
    );
    const pos = jelly.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        k = 1 + 0.061 * Math.cos(Math.atan2(x, z) * 10);
      pos.setX(i, x * k);
      pos.setZ(i, z * k);
    }
    jelly.geometry.computeVertexNormals();
    q.add(jelly);
    cream(q, -0.09, 1.17, 0, 0.45);
    ball(q, glaze('#d41327'), [0.12, 1.45, 0.08], 0.26);
    tube(
      q,
      '#663127',
      [
        [0.11, 1.61, 0.06],
        [0.19, 1.89, 0],
        [0.49, 2, 0],
      ],
      0.031,
    );
    leaf(q, mint, [0.13, 1.69, 0.02], 0.48, 1.04);
  },

  vitamin(g) {
    // みかんの輪切りと、ゼリー状のビタミン粒
    const q = group(g, [-0.38, 0.23, -0.22], [-0.22, -0.15, 0]);
    for (const [r, z, c] of [
      [0.98, 0.1, '#f7970a'],
      [0.88, 0.15, ivory],
    ]) {
      rod(q, c, [0, 0, -z], [0, 0, z], r);
    }
    for (let i = 0; i < 8; i++) {
      const seg = group(q, [0, 0, 0.14], [0, 0, (i * turn) / 8]);
      badge(
        seg,
        i % 2 ? '#ffae18' : '#ff8f0e',
        sh((s) => {
          s.moveTo(0.121, 0);
          s.lineTo(0.67, 0.24);
          s.quadraticCurveTo(0.84, 0, 0.67, -0.24);
          s.closePath();
        }),
        [0, 0, 0],
        1,
        undefined,
        0.033,
        0.054,
      );
    }
    for (const [x, y, z, r, c] of [
      [0.84, 0.12, 0.26, -0.37, '#22b9ad'],
      [0.15, -0.73, 0.65, -1.194, '#e42452'],
    ]) {
      const pill = group(g, [x, y, z], [0, 0, r]);
      for (const d of pairs) {
        const m = glaze(d > 0 ? c : ivory);
        rod(pill, m, [0, 0, 0], [0, d * 0.385, 0], 0.298);
        ball(pill, m, [0, d * 0.385, 0], 0.298);
      }
    }
  },

  garoe(g) {
    garoe(g, [0, 0, 0], 1);
  },

  senbei(g) {
    for (const [x, y, z, r] of [
      [-0.39, 0.32, -0.44, 0.24],
      [0.23, -0.13, 0.23, -0.21],
    ]) {
      const q = group(g, [x, y, z], [-0.1, 0, r]);
      badge(q, '#d17b26', circ(0, 0, 0.94), [0, 0, -0.09], 1, undefined, 0.18, 0.107);
      badge(q, '#f5ab43', circ(0, 0, 0.904), [0, 0, 0.18], 1, undefined, 0.022, 0.032);
      for (let i = 0; i < 11; i++) {
        const t = (i * turn) / 11;
        ball(q, '#b9641b', [0.81 * Math.sin(t), 0.81 * Math.cos(t), 0.222], [0.083, 0.05, 0.034], [0, 0, t]);
      }
      box(q, '#21392c', [0, -0.719, 0.238], [0.95, 0.55, 0.08], 0.034);
      if (x > 0) garoe(q, [0, 0.025, 0.24], 0.387);
    }
  },

  niku_big(g) {
    const q = group(g, [0, 0, 0], [0.14, 0, 0]);
    plate(q, '#f7cb86');
    // 塊の肉を骨ごと交互に積み、切り口に脂身を巻く
    for (const [x, y, z, r, k] of [
      [0, 0.31, -0.52, 0.1, 0.96],
      [-0.45, 0.35, 0.35, -0.18, 0.93],
      [0.61, 0.34, 0.35, 0.33, 0.83],
      [0.04, 1, -0.02, 0.06, 1.07],
    ]) {
      const steak = group(q, [x, y, z], [0, r, -0.15], k);
      ball(steak, '#9a3724', [0, 0, 0], [0.61, 0.41, 0.55]);
      ball(steak, '#ffbf82', [0, 0, 0.36], [0.547, 0.367, 0.221]);
      ball(steak, glaze('#e0432c'), [0, 0, 0.428], [0.461, 0.289, 0.184]);
      rod(steak, ivory, [0.17, 0.04, 0.47], [0.17, 0.04, 0.69], 0.106);
      ball(steak, '#ce8055', [0.17, 0.04, 0.687], [0.054, 0.054, 0.012]);
      for (const i of [-1, 0, 1]) {
        tube(
          steak,
          cocoa,
          [
            [-0.39, 0.25, i * 0.22],
            [-0.11, 0.397 - i * i * 0.034, i * 0.22],
            [0.36, 0.297 - i * i * 0.06, i * 0.22],
          ],
          0.039,
        );
      }
    }
    for (const d of pairs) {
      leaf(q, mint, [d * 0.58, 0.64, 0], 0.86, -d * 0.98);
      leaf(q, lime, [d * 0.54, 0.6, 0], 0.74, -d * 1.38);
    }
  },

  candy_rock(g) {
    const q = group(g, [0, 0, 0], [0, 0, -0.55]);
    rod(q, ivory, [0, -1.64, 0], [0, 0.42, 0], 0.084);
    for (const [x, y, z, k, c] of [
      [0, 0.59, -0.25, 0.8, '#9e5bdb'],
      [-0.47, 0.38, 0.03, 0.51, '#17cadd'],
      [0.4, 0.26, 0.14, 0.54, '#db4b97'],
      [0.38, 0.84, 0, 0.53, '#ef9cf9'],
      [-0.17, 0.49, 0.39, 0.57, '#9141e7'],
      [-0.43, 0.94, 0.21, 0.39, '#5fabf7'],
    ]) {
      const m = mt(c, 0.11, { flatShading: true, clearcoat: 1, envMapIntensity: 0.86 });
      q.add(me(new T.DodecahedronGeometry(k), m, x, y, z, 1, [y, x, z]));
    }
    for (const d of pairs) {
      const loop = group(q, [0, -0.39, 0.06], [0, 0, d * 0.21]);
      badge(
        loop,
        '#f74668',
        poly([
          [0, 0],
          [0.5 * d, 0.15],
          [0.49 * d, -0.19],
        ]),
        [0, 0, 0],
        1,
        undefined,
        0.115,
        0.067,
      );
    }
    ball(q, '#ffc022', [0, -0.39, 0.17], 0.154);
  },

  mango(g) {
    const whole = group(g, [-0.34, 0.23, -0.28], [0, 0.03, -0.48]);
    skin(whole, '#f52d23', '#ffc314', (x, y, z) => [0.79 * x - 0.24 * y * y, 1.12 * y, 0.78 * z, 0.55 - 0.97 * y + x * 0.24]);
    rod(whole, '#8d5423', [-0.18, 1.02, 0], [-0.3, 1.26, 0], 0.066);
    leaf(whole, mint, [-0.26, 1.16, 0], 1.11, -2.1, 0.76);
    const half = group(g, [0.52, -0.33, 0.44], [0.66, -0.16, -0.57]);
    ball(half, '#e65e09', [0, 0, 0], [0.77, 0.29, 0.942]);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const k = i && j ? 0.85 : 1;
        const piece = group(half, [i * 0.431, 0.243 - 0.065 * (i * i + j * j), j * 0.515], [j * 0.29, 0, -i * 0.31]);
        box(piece, glaze('#ffb115'), [0, 0.051, 0], [0.437 * k, 0.425, 0.514 * k], 0.075);
      }
  },

  alta_cake(g) {
    const q = group(g, [0, 0, 0], [0.04, 0, 0]);
    plate(q, '#55cabc');
    for (const [y, r] of [
      [-0.09, 1.12],
      [0.63, 0.724],
    ]) {
      rod(q, cocoa, [0, y, 0], [0, y + 0.7, 0], r);
      rod(q, '#e9a771', [0, y + 0.21, 0], [0, y + 0.35, 0], r + 0.01);
      const icing = glaze('#5b2019');
      rod(q, icing, [0, y + 0.55, 0], [0, y + 0.727, 0], r + 0.046);
      for (let i = 0; i < 15; i++) {
        const t = (i * turn) / 15;
        ball(q, icing, [Math.sin(t) * r, y + 0.522, Math.cos(t) * r], [0.095, 0.128 + (i % 3) * 0.036, 0.068], [0, t, 0]);
      }
      for (let i = 0; i < 10; i++) {
        const t = (i * turn) / 10,
          x = (r - 0.084) * Math.sin(t),
          z = (r - 0.084) * Math.cos(t);
        ball(q, i % 2 ? '#e12a42' : ivory, [x, y + 0.788, z], 0.117);
      }
    }
    badge(q, '#ffcc27', star(5, 0.539, 0.258), [0, 1.739, -0.069], 1, [0, 0, 0.12], 0.153, 0.069);
  },

  colt_cake(g) {
    const q = group(g, [0, 0, 0], [0.113, -0.37, 0]);
    const slice = sh((s) => {
      s.moveTo(-1.38, 0);
      s.lineTo(0.66, -0.985);
      s.quadraticCurveTo(1.13, 0, 0.66, 0.985);
      s.closePath();
    });
    for (const [y, dy, c] of [
      [0, 0.32, '#f1b562'],
      [0.32, 0.326, ivory],
      [0.646, 0.32, '#f1b562'],
      [0.966, 0.126, ivory],
    ]) {
      badge(q, c, slice, [0, y, 0], 1, [-Math.PI / 2, 0, 0], dy, 0.036);
    }
    for (let i = 0; i < 4; i++) {
      const x = -0.904 + i * 0.423;
      ball(q, '#ff4559', [x, 0.47, (x + 1.38) * 0.485], [0.162, 0.136, 0.061], [0, -0.446, 0]);
    }
    for (const [x, z, s] of [
      [-0.78, 0, 0.237],
      [0.44, -0.5, 0.267],
      [0.606, 0.39, 0.265],
      [0.6, -0.1, 0.281],
    ]) {
      cream(q, x, 1.211, z, s);
    }
    const berry = group(q, [-0.13, 1.477, 0.16], [0, 0, -0.14]);
    skin(berry, '#fb3849', '#b7061f', (x, y, z) => [x * (0.363 - 0.109 * y), y * 0.477, z * (0.363 - 0.109 * y), 0.31 - y]);
    for (const [x, y] of [
      [-0.2, -0.18],
      [0, -0.18],
      [0.2, -0.18],
      [-0.105, 0.064],
      [0.105, 0.064],
      [0, 0.267],
    ]) {
      const r = 0.363 - (0.109 * y) / 0.477;
      const z = Math.sqrt((1 - (y / 0.477) ** 2) * r * r - x * x);
      ball(berry, '#ffcf65', [x, y, z], [0.024, 0.044, 0.024]);
    }
    leaf(q, mint, [0.32, 1.15, -0.29], 0.71, -0.59);
    leaf(q, lime, [0.33, 1.14, -0.33], 0.58, 0.45);
  },

  dango(g) {
    const q = group(g, [0, 0, 0], [-0.16, 0.08, -0.67]);
    rod(q, '#b96e2e', [0, -1.84, 0], [0, 1.73, 0], 0.068);
    for (const [i, c] of ['#80c943', '#fff1ce', '#ff749d'].entries()) {
      const y = i * 0.86 - 0.53;
      ball(q, c, [0, y, 0], [0.478, 0.455, 0.478]);
    }
    for (const d of pairs) leaf(q, d < 0 ? mint : lime, [0, 0.793, 0.283], 0.59, d * 1.25);
    tube(
      q,
      '#db3e71',
      [
        [0, 1.57, 0.212],
        [-0.075, 1.45, 0.379],
        [-0.086, 1.23, 0.469],
      ],
      0.022,
    );
  },

  juice(g) {
    const q = group(g, [0, 0, 0], [0.07, 0, 0.23]);
    q.add(
      lathe(
        [
          [0, -1.1],
          [0.58, -1.1],
          [0.737, -0.94],
          [0.737, 0.96],
          [0.64, 1.07],
          [0, 1.07],
        ],
        glaze('#ff6a21'),
      ),
    );
    for (const d of pairs) {
      q.add(ring(0.614, 0.051, d * 1.075, silver));
      rod(q, mint, [0, 0.643 * d, 0], [0, 0.936 * d, 0], 0.746);
      rod(q, lime, [0, 0.53 * d, 0], [0, 0.601 * d, 0], 0.746);
    }
    rod(q, silver, [0, 1.064, 0], [0, 1.091, 0], 0.609);
    ball(q, '#38545f', [0.238, 1.09, 0], [0.207, 0.013, 0.17]);
    const tab = group(q, [-0.215, 1.14, 0], [0, 0, 0.03], [1.41, 1, 1]);
    tab.add(ring(0.137, 0.05, 0, silver));
    tube(
      q,
      '#138365',
      [
        [0.233, 1.04, 0],
        [0.234, 1.52, 0],
        [0.295, 1.635, 0],
        [0.874, 1.735, 0],
      ],
      0.088,
    );
    rod(q, '#084739', [0.86, 1.733, 0], [0.877, 1.735, 0], 0.073);
    badge(q, ivory, circ(0, 0, 0.551), [0, 0, 0.654], 1, undefined, 0.083, 0.055);
    garoe(q, [0, -0.107, 0.857], 0.358);
  },

  intelringo(g) {
    skin(g, '#b7e53c', '#62b625', (x, y, z, t) => {
      const r = (1 + 0.15 * y) * (1 + 0.041 * Math.cos(5 * t));
      const dip = Math.exp(-8 * (x * x + z * z));
      return [r * x, y * 0.965 - dip * (y > 0 ? 0.303 : -0.097), r * z, 0.4 - y * 0.58];
    });
    tube(
      g,
      '#703f20',
      [
        [0, 0.53, 0],
        [0.026, 1.016, 0],
        [0.235, 1.33, 0],
      ],
      0.074,
    );
    leaf(g, mint, [0.074, 1.117, 0.04], 0.844, 1.134);
    const frame = '#3e2338';
    for (const d of pairs) {
      const lens = group(g, [d * 0.428, 0.087, 0.962], [0, d * 0.18, 0]);
      lens.add(me(new T.TorusGeometry(0.34, 0.062, 16, 48), mt(frame)));
      ball(
        lens,
        mt('#b6f4ff', 0.095, { clearcoat: 1, transparent: true, opacity: 0.51 }),
        [0, 0, 0.012],
        [0.31, 0.31, 0.082],
      );
      tube(
        g,
        frame,
        [
          [d * 0.753, 0.084, 0.903],
          [d * 0.937, 0.123, 0.63],
          [d * 0.974, 0.137, 0.073],
        ],
        0.044,
      );
    }
    tube(
      g,
      frame,
      [
        [-0.1, 0.114, 0.977],
        [0, 0.176, 1.042],
        [0.1, 0.114, 0.977],
      ],
      0.042,
    );
  },

  powerfruit(g) {
    // 力こぶが並ぶ実に、稲妻の印
    skin(g, '#ff5420', '#b60d2e', (x, y, z, t) => {
      const r = 1 - 0.083 * Math.cos(t * 8);
      return [x * r, y * 0.96, z * r, 0.34 - y * 0.79];
    });
    for (const d of pairs) {
      leaf(g, mint, [0, 0.817, 0.013], 0.786, d * 1.293);
      const arm = group(g, [d * 0.939, 0.106, 0], [0, 0, -d * 0.645]);
      ball(arm, '#e32221', [0, 0.119, 0], [0.371, 0.519, 0.441]);
      ball(arm, '#fb3522', [0, 0.513, 0], [0.327, 0.348, 0.381]);
      ball(arm, '#ff5122', [-d * 0.207, 0.54, 0.18], [0.206, 0.177, 0.217]);
    }
    tube(
      g,
      '#77401d',
      [
        [0, 0.79, 0],
        [0, 1.082, 0],
        [-0.125, 1.34, 0.01],
      ],
      0.096,
    );
    const bolt = poly([
      [0.368, 0.71],
      [-0.132, 0.71],
      [-0.523, -0.04],
      [-0.072, -0.04],
      [-0.242, -0.637],
      [0.52, 0.211],
      [0.045, 0.211],
    ]);
    badge(g, '#ffde19', bolt, [0, 0, 0.911], 0.876, undefined, 0.149, 0.042);
  },

  mindjam(g) {
    const q = group(g, [0, 0, 0], [0.02, 0, -0.076]);
    q.add(
      lathe(
        [
          [0, -1],
          [0.72, -1],
          [0.847, -0.963],
          [0.917, -0.861],
          [0.917, 0.24],
          [0.889, 0.38],
          [0.766, 0.524],
          [0.766, 0.84],
          [0, 0.84],
        ],
        glaze('#762697'),
      ),
    );
    q.add(ring(0.826, 0.049, -0.935, mt('#c388d3', 0.229)));
    const cloth = lathe(
      [
        [0.991, 0.449],
        [0.905, 0.669],
        [0.841, 0.76],
        [0.841, 0.936],
        [0.805, 1.02],
        [0, 1.02],
      ],
      mt('#ff8bb9', 0.53, { side: T.DoubleSide }),
    );
    const pos = cloth.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      const wave = Math.cos(Math.atan2(x, z) * 12) * Math.max(0, 0.82 - y);
      pos.setXYZ(i, x * (1 + 0.139 * wave), y + 0.131 * wave, z * (1 + 0.139 * wave));
    }
    cloth.geometry.computeVertexNormals();
    q.add(cloth, ring(0.865, 0.054, 0.751, gold));
    for (const d of pairs) {
      tube(
        q,
        ivory,
        [
          [0, 0.773, 0.921],
          [0.266 * d, 0.994, 0.911],
          [0.391 * d, 0.761, 0.923],
          [0, 0.75, 0.938],
        ],
        0.046,
      );
      rod(q, ivory, [0, 0.77, 0.913], [0.226 * d, 0.406, 1.023], 0.051);
    }
    ball(q, '#fbbb34', [0, 0.764, 0.944], 0.098);
    badge(q, ivory, circ(0, 0, 0.524), [0, -0.259, 0.804], 1, undefined, 0.119, 0.047);
    badge(
      q,
      '#ee3362',
      sh((s) => {
        s.moveTo(0, -0.368);
        s.bezierCurveTo(0.103, -0.256, 0.389, -0.088, 0.389, 0.139);
        s.bezierCurveTo(0.389, 0.358, 0.146, 0.39, 0, 0.2);
        s.bezierCurveTo(-0.146, 0.39, -0.389, 0.358, -0.389, 0.139);
        s.bezierCurveTo(-0.389, -0.088, -0.103, -0.256, 0, -0.368);
      }),
      [0, -0.248, 0.946],
    );
  },
};
