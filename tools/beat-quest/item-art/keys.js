// 合体のカギ。道具の向きは、握る所を左下、主な形を右上にそろえる。
import {
  T,
  mt,
  met,
  me,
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

const bronze = met('#d58335', 0.32);
const milk = '#fff3d4';
const gloss = (c) => mt(c, 0.23, { clearcoat: 0.8 });
const drop = sh((s) => {
  s.moveTo(0, 0.62);
  s.bezierCurveTo(-0.1, 0.36, -0.45, 0.09, -0.45, -0.18);
  s.bezierCurveTo(-0.45, -0.73, 0.45, -0.73, 0.45, -0.18);
  s.bezierCurveTo(0.45, 0.09, 0.1, 0.36, 0, 0.62);
});

function eyes(g, x, y, z) {
  for (const d of [-1, 1]) {
    ball(g, gloss('#321f32'), [x * d, y, z], [0.083, 0.115, 0.07]);
    ball(g, '#fff', [x * d - 0.018, y + 0.04, z + 0.058], 0.023);
  }
}

export default {
  disc_piece(root) {
    // 円盤の穴と同心円を残し、二つの割れ口に別々の鋸歯を刻む。
    const g = group(root, [0, 0, 0], [0.3, -0.08, -0.36]);
    const arc = sh((s) => {
      s.absarc(0, 0, 1.45, 0, Math.PI, false);
      for (const p of [
        [-1.23, 0.14],
        [-1.03, -0.07],
        [-0.93, 0.07],
        [-0.66, 0.01],
        [-0.58, 0.15],
        [-0.37, 0],
      ])
        s.lineTo(...p);
      s.absarc(0, 0, 0.37, Math.PI, 0, true);
      for (const p of [
        [0.51, 0.13],
        [0.77, -0.08],
        [0.84, 0.04],
        [1.16, -0.1],
        [1.31, 0.09],
      ])
        s.lineTo(...p);
    });
    badge(g, '#567ead', arc, [0, 0, -0.24], 1, undefined, 0.27, 0.045);
    for (const r of [0.53, 0.73, 1.22, 1.32]) {
      const end = r === 0.53 ? 0.35 : 0.18;
      g.add(
        me(
          new T.TorusGeometry(r, r === 0.53 ? 0.049 : 0.029, 12, 64, Math.PI - 2 * end),
          r === 0.73 || r === 1.32 ? mt('#244373') : gold,
          0,
          0,
          0.073,
          1,
          [0, 0, end],
        ),
      );
    }
    for (let i = 1; i < 8; i++) {
      const t = (i * Math.PI) / 8;
      badge(
        g,
        i % 2 ? '#abeffe' : gold,
        star(4, 0.149, 0.073),
        [0.97 * Math.cos(t), 0.97 * Math.sin(t), 0.06],
        1,
        [0, 0, t],
        0.032,
        0.017,
      );
    }
  },

  dragon_fang(root) {
    const g = group(root, [0, 0, 0], [0, 0, -0.1]);
    // 根元から先に向かって断面を細くしながら、牙の芯を曲げる。
    const rows = [
      [0, -1.16],
      [0.32, -1.16],
      [0.42, -1.03],
      [0.47, -0.78],
      [0.5, -0.6],
    ];
    for (let i = 1; i <= 40; i++) {
      const t = i / 40;
      rows.push([0.5 * (1 - t ** 1.7), -0.6 + 1.67 * t]);
    }
    const fang = lathe(rows, mt(milk, 0.35));
    const pos = fang.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = Math.max(0, (pos.getY(i) + 0.6) / 1.67);
      pos.setX(i, pos.getX(i) + 0.94 * t ** 2.55);
    }
    fang.geometry.computeVertexNormals();
    g.add(fang, ring(0.455, 0.069, -0.94, gold), ring(0.505, 0.061, -0.6, gold));
    rod(g, '#80283c', [0, -0.94, 0], [0, -0.6, 0], 0.471, 0.523);
    badge(g, gold, star(4, 0.27, 0.14), [0, -0.77, 0.497], 1, [0.15, 0, 0], 0.054, 0.047);
    ball(g, gloss('#f62242'), [0, -0.77, 0.603], [0.107, 0.13, 0.071]);
  },

  old_mirror(root) {
    const g = group(root, [0, 0, 0], [-0.14, -0.1, -0.39]);
    const frame = group(g, [0, 0.47, 0]);
    frame.scale.y = 1.19;
    rod(frame, bronze, [0, 0, -0.09], [0, 0, 0.07], 0.77);
    rod(frame, mt('#6bc6ef', 0.13, { metalness: 0.28 }), [0, 0, 0.06], [0, 0, 0.115], 0.68);
    for (const [r, w, c] of [
      [0.756, 0.052, bronze],
      [0.633, 0.035, gold],
    ]) {
      frame.add(me(new T.TorusGeometry(r, w, 14, 64), c, 0, 0, 0.09));
    }
    for (let i = 0; i < 16; i++) {
      const t = (i * Math.PI) / 8;
      ball(frame, i % 4 ? gold : '#0ba391', [0.7 * Math.cos(t), 0.7 * Math.sin(t), 0.09], i % 4 ? 0.034 : 0.075);
    }
    const shine = group(frame, [0, 0, 0.114], [0, 0, -0.28]);
    for (const [x, w] of [
      [-0.21, 0.145],
      [0.005, 0.072],
    ]) {
      box(shine, '#eaffff', [x, 0, 0], [w, x > 0 ? 0.98 : 0.86, 0.016], 0.008);
    }
    rod(g, bronze, [0, -1.38, 0], [0, -0.4, 0], 0.135, 0.108);
    for (const y of [-0.57, -1.26]) g.add(ring(0.135, 0.052, y, gold));
    ball(g, bronze, [0, -1.42, 0], 0.198);
    ball(g, gloss('#0ba391'), [0, -1.42, 0.148], 0.106);
    for (const d of [-1, 1]) {
      tube(
        g,
        bronze,
        [
          [0, -0.74, 0],
          [d * 0.23, -0.51, 0],
          [d * 0.38, -0.32, 0],
        ],
        0.055,
      );
    }
  },

  magic_pot(g) {
    const amethyst = gloss('#6a33ba');
    g.add(
      lathe(
        [
          [0, -0.92],
          [0.6, -0.92],
          [0.73, -0.8],
          [0.73, -0.72],
          [0.62, -0.69],
          [0.85, -0.44],
          [0.97, -0.19],
          [0.99, 0.04],
          [0.92, 0.23],
          [0.78, 0.4],
          [0.53, 0.52],
          [0.54, 0.68],
          [0.75, 0.74],
          [0.55, 0.8],
          [0, 0.8],
        ],
        amethyst,
      ),
    );
    for (const d of [-1, 1]) {
      tube(
        g,
        gold,
        [
          [d * 0.5, 0.56, 0],
          [d * 1.08, 0.57, 0],
          [d * 1.18, 0.23, 0],
          [d * 0.91, -0.16, 0],
        ],
        0.089,
      );
    }
    g.add(ring(0.681, 0.067, -0.82, gold), ring(0.61, 0.056, 0.495, gold), ring(0.71, 0.085, 0.74, gold));
    ball(g, amethyst, [0, 0.774, 0], [0.68, 0.276, 0.68]);
    ball(g, gold, [0, 1.115, 0], [0.185, 0.147, 0.185]);
    badge(g, gold, star(5, 0.5, 0.26), [0, -0.04, 0.9], 1, undefined, 0.08, 0.058);
    ball(g, gloss('#31edcd'), [0, -0.04, 1.015], [0.175, 0.175, 0.096]);
    for (const d of [-1, 1]) {
      badge(g, '#eca4ff', star(4, 0.21, 0.08), [d * 0.656, -0.067, 0.702], 1, [0, d * 0.72, 0], 0.065, 0.03);
    }
  },

  flame_feather(root) {
    const g = group(root, [0, 0, 0], [0, 0.04, -0.55]);
    // 左右でずらした切れ込みの先を曲げ、輪郭そのものを炎にする。
    const plume = sh((s) => {
      s.moveTo(-0.13, -0.91);
      s.quadraticCurveTo(-0.75, -0.8, -0.66, -0.04);
      s.lineTo(-0.39, -0.33);
      s.quadraticCurveTo(-0.68, 0.22, -0.49, 0.68);
      s.lineTo(-0.35, 0.42);
      s.bezierCurveTo(-0.27, 0.94, 0.11, 1.01, 0.37, 1.46);
      s.quadraticCurveTo(0.59, 1.05, 0.27, 0.68);
      s.lineTo(0.58, 0.93);
      s.quadraticCurveTo(0.68, 0.48, 0.34, 0.06);
      s.lineTo(0.59, 0.24);
      s.quadraticCurveTo(0.72, -0.23, 0.26, -0.49);
      s.lineTo(0.47, -0.47);
      s.quadraticCurveTo(0.38, -0.89, -0.13, -0.91);
    });
    badge(g, '#f72b16', plume, [0, 0, -0.06], 1, undefined, 0.08, 0.065);
    badge(g, '#ff940e', plume, [-0.02, -0.18, 0.082], [0.65, 0.76, 0.65], undefined, 0.05, 0.062);
    const stem = [
      [-0.34, -1.37, 0.12],
      [-0.14, -0.87, 0.148],
      [-0.064, -0.48, 0.154],
      [0, 0.2, 0.157],
      [0.17, 0.74, 0.144],
    ];
    tube(g, '#ffed86', stem, 0.057);
    for (const p of [stem[0], stem[4]]) ball(g, '#ffed86', p, 0.057);
  },

  water_tablet(root) {
    const g = group(root, [0, 0, 0], [-0.14, -0.24, -0.085]);
    const slab = sh((s) => {
      s.moveTo(-0.88, -1.1);
      s.lineTo(-0.88, 0.35);
      s.absarc(0, 0.35, 0.88, Math.PI, 0, true);
      s.lineTo(0.88, -0.17);
      s.lineTo(0.7, -0.31);
      s.lineTo(0.88, -0.4);
      s.lineTo(0.88, -0.89);
      s.lineTo(0.67, -1.1);
    });
    badge(g, '#296393', slab, [0, 0, -0.178], 1, undefined, 0.29, 0.103);
    badge(g, '#83dfda', slab, [0, 0.015, 0.19], 0.855, undefined, 0.053, 0.043);
    badge(g, '#286ec3', drop, [0, 0.347, 0.264], 0.93);
    badge(g, gloss('#23cfed'), drop, [0, 0.306, 0.36], 0.635);
    ball(g, milk, [-0.093, 0.19, 0.435], [0.056, 0.091, 0.022], [0, 0, -0.18]);
    for (const y of [-0.418, -0.672]) {
      const points = Array.from({ length: 17 }, (_, i) => [(i - 8) * 0.075, y + 0.067 * Math.sin(i * 0.685), 0.288]);
      tube(g, '#1466b4', points, 0.059);
      for (const p of [points[0], points[16]]) ball(g, '#1466b4', p, 0.059);
    }
  },

  gods_tablet(root) {
    const g = group(root, [0, 0, 0], [-0.14, 0.34, 0.12]);
    const slab = poly([
      [-1, -0.91],
      [-1, 0.79],
      [-0.39, 1.19],
      [0.39, 1.19],
      [1, 0.79],
      [1, -0.91],
      [0.79, -1.12],
      [-0.79, -1.12],
    ]);
    badge(g, '#8d4830', slab, [0, 0, -0.19], 1, undefined, 0.34, 0.086);
    badge(g, '#f6c36a', slab, [0, 0, 0.215], 0.95);
    badge(g, '#733857', slab, [0, 0, 0.31], 0.84);
    badge(g, gold, star(8, 0.691, 0.405), [0, 0.228, 0.395]);
    rod(g, gloss('#fa7231'), [0, 0.228, 0.484], [0, 0.228, 0.571], 0.344, 0.306);
    ball(g, '#ffe67f', [0, 0.228, 0.563], [0.227, 0.227, 0.063]);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.283;
      if (i % 2) badge(g, '#ffc65e', star(4, 0.13, 0.06), [x, -0.666, 0.417], 1, undefined, 0.052, 0.02);
      else box(g, '#ffc65e', [x, -0.666, 0.45], [0.098, 0.24, 0.071], 0.034);
    }
  },

  double_sword(root) {
    const g = group(root, [0, 0, 0], [-0.18, -0.16, -0.718]);
    const blade = poly([
      [-0.222, -0.554],
      [-0.261, 0.922],
      [0, 1.52],
      [0.261, 0.922],
      [0.222, -0.554],
    ]);
    badge(g, silver, blade, [0, 0, -0.04], 1, undefined, 0.08, 0.053);
    badge(
      g,
      '#6ea2d0',
      poly([
        [0, 1.245],
        [0.118, 0.886],
        [0.065, -0.5],
        [-0.065, -0.5],
        [-0.118, 0.886],
      ]),
      [0, 0, 0.089],
      1,
      undefined,
      0.017,
      0.026,
    );
    rod(g, '#305291', [0, -1.42, 0], [0, -0.47, 0], 0.134);
    for (let i = 0; i < 4; i++) g.add(ring(0.135, 0.024, -0.727 - 0.161 * i, bronze));
    const guard = poly([
      [-0.69, -0.48],
      [-0.74, -0.208],
      [-0.49, -0.323],
      [0, -0.366],
      [0.49, -0.323],
      [0.74, -0.208],
      [0.69, -0.48],
      [0.44, -0.572],
      [-0.44, -0.572],
    ]);
    badge(g, gold, guard, [0, 0, -0.124], 1, undefined, 0.249, 0.065);
    ball(g, gold, [0, -0.437, 0.113], [0.286, 0.293, 0.194]);
    ball(g, gloss('#eb1743'), [0, -0.437, 0.248], [0.187, 0.19, 0.134]);
    ball(g, gold, [0, -1.393, 0], [0.206, 0.168, 0.206]);
  },

  old_sheath(root) {
    const g = group(root, [0, 0, 0], [0.573, 0.023, -0.74]);
    const leather = mt('#914028', 0.61);
    const body = group(g);
    body.scale.z = 0.712;
    body.add(
      lathe(
        [
          [0, -1.417],
          [0.105, -1.353],
          [0.188, -1.13],
          [0.291, 1.14],
          [0, 1.14],
        ],
        leather,
      ),
    );
    body.add(
      lathe(
        [
          [0, -1.567],
          [0.127, -1.508],
          [0.195, -1.305],
          [0.22, -0.916],
          [0, -0.916],
        ],
        bronze,
      ),
    );
    body.add(
      lathe(
        [
          [0.288, 0.876],
          [0.351, 1.021],
          [0.351, 1.254],
          [0.24, 1.254],
          [0.24, 1.08],
          [0.288, 0.876],
        ],
        bronze,
      ),
    );
    rod(body, '#301b2a', [0, 1.135, 0], [0, 1.244, 0], 0.256);
    body.add(ring(0.34, 0.045, 1.258, gold), ring(0.22, 0.047, -0.906, gold));
    for (let i = 0; i < 4; i++) body.add(ring(0.267 + i * 0.006, 0.046, 0.494 + 0.102 * i, mt('#ecb777')));
    // 使い込んで白っぽくなった縫い目と、帯に通す革ひも。
    for (let i = 0; i < 6; i++)
      box(g, '#ef9a59', [-0.102, -0.733 + i * 0.2, 0.128 + i * 0.008], [0.097, 0.035, 0.038], 0.013, [0, 0, 0.38]);
    tube(
      g,
      '#5c2719',
      [
        [0.23, 0.79, 0],
        [0.55, 0.74, 0],
        [0.65, 0.14, 0],
        [0.499, -0.11, 0],
        [0.206, 0.579, 0],
      ],
      0.064,
    );
    ball(g, bronze, [0.26, 0.66, 0.053], 0.115);
  },

  crab_claw(root) {
    const g = group(root, [0, 0, 0], [0, -0.014, -0.48]);
    const shell = gloss('#f13d22');
    ball(g, '#c73122', [0, -1.034, 0], [0.464, 0.279, 0.39]);
    ball(g, shell, [-0.06, -0.475, 0], [0.812, 0.711, 0.557]);
    // 大きい爪と小さい爪でかみ合わせをずらす。
    const jaw = sh((s) => {
      s.moveTo(-0.746, -0.51);
      s.bezierCurveTo(-1.049, 0.166, -0.806, 1.154, -0.14, 1.42);
      s.quadraticCurveTo(-0.442, 0.873, -0.277, 0.71);
      s.lineTo(-0.204, 0.569);
      s.lineTo(-0.335, 0.477);
      s.lineTo(-0.132, 0.302);
      s.lineTo(-0.249, 0.129);
      s.lineTo(-0.044, -0.533);
    });
    badge(g, shell, jaw, [0, 0, -0.104], 1, undefined, 0.2, 0.13);
    badge(g, '#ff6542', jaw, [0.077, -0.034, -0.102], [-0.926, 0.805, 0.958], undefined, 0.2, 0.117);
    for (const [x, y, r] of [
      [-0.459, -0.483, 0.079],
      [-0.243, -0.284, 0.059],
      [-0.334, -0.603, 0.05],
    ]) {
      const z = 0.557 * Math.sqrt(1 - ((x + 0.06) / 0.812) ** 2 - ((y + 0.475) / 0.711) ** 2);
      ball(g, '#ffc383', [x, y, z], [r, r, 0.036]);
    }
  },

  gaa_doll(root) {
    // アヒルの鳴き声から。大きなくちばしと水兵帽のおもちゃ。
    const g = group(root, [0, 0, 0], [-0.115, -0.16, 0.04]);
    const down = '#ffca11',
      blue = '#297cd9',
      orange = '#f47114';
    ball(g, down, [0, -0.438, 0], [0.699, 0.64, 0.598]);
    ball(g, milk, [0, -0.514, 0.363], [0.52, 0.474, 0.262]);
    for (const d of [-1, 1]) {
      ball(g, down, [d * 0.632, -0.391, -0.02], [0.231, 0.406, 0.335], [0, 0, d * 0.458]);
      ball(g, orange, [d * 0.374, -0.994, 0.239], [0.314, 0.15, 0.469], [0, d * 0.306, 0]);
    }
    g.add(ring(0.482, 0.099, -0.092, mt(blue)));
    ball(g, down, [0, 0.479, 0], [0.813, 0.717, 0.715]);
    eyes(g, 0.36, 0.545, 0.623);
    ball(g, '#c54512', [0, 0.212, 0.716], [0.38, 0.099, 0.315]);
    ball(g, orange, [0, 0.317, 0.726], [0.436, 0.146, 0.353]);
    const cap = group(g, [0.095, 1.105, -0.016], [0, 0, -0.173]);
    rod(cap, blue, [0, -0.06, 0], [0, 0.096, 0], 0.434, 0.444);
    ball(cap, milk, [0, 0.134, 0], [0.554, 0.181, 0.527]);
    ball(cap, blue, [0, 0.292, 0], [0.135, 0.074, 0.135]);
  },

  nyan_doll(root) {
    const g = group(root, [0, 0, 0], [-0.148, 0.08, -0.036]);
    const fur = '#ff9145',
      red = '#df1742',
      stripe = '#a24428';
    tube(
      g,
      fur,
      [
        [0.18, -0.84, -0.142],
        [0.873, -0.763, -0.127],
        [1.039, -0.421, -0.02],
        [0.944, -0.23, 0],
      ],
      0.127,
    );
    ball(g, milk, [0.944, -0.23, 0], 0.139);
    ball(g, fur, [0, -0.529, 0], [0.659, 0.654, 0.58]);
    ball(g, milk, [0, -0.682, 0.398], [0.394, 0.429, 0.237]);
    ball(g, fur, [0, 0.467, 0], [0.94, 0.709, 0.676]);
    for (const d of [-1, 1]) {
      const ear = poly([
        [d * 0.257, 0.956],
        [d * 0.784, 1.288],
        [d * 0.821, 0.533],
      ]);
      badge(g, fur, ear, [0, 0, -0.176], 1, undefined, 0.379, 0.096);
      badge(g, '#ff807e', ear, [d * 0.345, 0.43, 0.286], 0.495, undefined, 0.054, 0.048);
      ball(g, milk, [d * 0.374, -1.017, 0.346], [0.279, 0.212, 0.313]);
      ball(g, fur, [d * 0.481, -0.485, 0.386], [0.187, 0.31, 0.182], [-0.25, 0, d * -0.396]);
      ball(g, milk, [d * 0.382, -0.697, 0.498], [0.175, 0.182, 0.179]);
      ball(g, milk, [d * 0.119, 0.256, 0.629], [0.172, 0.143, 0.095]);
      for (const y of [0.28, 0.443]) {
        ball(g, stripe, [d * 0.772, y, 0.339], [0.166, 0.049, 0.055], [0, d * 0.808, 0.08 * d]);
      }
    }
    for (const i of [-1, 0, 1]) {
      ball(g, stripe, [0.184 * i, 0.991, 0.396], [0.065, i ? 0.156 : 0.241, 0.067], [-0.76, 0, i * -0.198]);
    }
    eyes(g, 0.421, 0.478, 0.59);
    ball(g, '#7c342d', [0, 0.319, 0.725], [0.082, 0.056, 0.054]);
    g.add(ring(0.456, 0.087, -0.138, mt(red)));
    ball(g, gold, [0, -0.271, 0.569], 0.171);
    ball(g, '#694129', [0, -0.303, 0.729], 0.046);
  },

  glue(root) {
    const g = group(root, [0, 0, 0], [-0.16, 0.138, -0.531]);
    // 押し出すチューブ。口元は丸く、反対側は平たくかしめる。
    const body = lathe(
      [
        [0, -1.155],
        [0.493, -1.155],
        [0.479, -0.31],
        [0.447, 0.579],
        [0.234, 0.742],
        [0, 0.742],
      ],
      mt(milk),
    );
    const pos = body.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < -1) {
        pos.setZ(i, 0.105 * pos.getZ(i));
        pos.setX(i, 1.183 * pos.getX(i));
      }
    }
    body.geometry.computeVertexNormals();
    g.add(body);
    box(g, '#2a76d0', [0, -1.131, 0], [1.271, 0.145, 0.113], 0.038);
    rod(g, '#2699e7', [0, -0.354, 0], [0, 0.48, 0], 0.49, 0.463);
    badge(g, '#fffdf2', drop, [0, 0.086, 0.442], 0.532, [0.039, 0, 0]);
    const red = mt('#ff432a');
    rod(g, red, [0, 0.704, 0], [0, 0.998, 0], 0.302);
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9;
      box(g, red, [0.299 * Math.sin(a), 0.856, 0.299 * Math.cos(a)], [0.043, 0.246, 0.055], 0.017, [0, a, 0]);
    }
    rod(g, red, [0, 0.98, 0], [0, 1.47, 0], 0.168, 0.064);
    rod(g, '#942426', [0, 1.47, 0], [0, 1.474, 0], 0.034);
  },

  big_boots(root) {
    const pair = group(root, [0, 0, 0], [0.201, -0.684, 0]);
    const rubber = gloss('#e41c3f');
    const sole = mt('#242e51');
    for (const d of [-1, 1]) {
      const g = group(pair, [d * 0.58, 0, d * 0.075], [0, 0.046 * d, 0]);
      g.add(
        lathe(
          [
            [0, -0.718],
            [0.379, -0.718],
            [0.37, -0.338],
            [0.439, 1.083],
            [0.343, 1.083],
            [0.32, 0.706],
            [0, 0.706],
          ],
          rubber,
        ),
      );
      g.add(ring(0.413, 0.083, 1.106, mt('#ffbf16')), ring(0.423, 0.036, 0.91, mt('#ffbf16')));
      rod(g, sole, [0, 0.71, 0], [0, 1.095, 0], 0.342);
      ball(g, rubber, [0, -0.616, 0.353], [0.426, 0.372, 0.805]);
      ball(g, rubber, [0, -0.545, 0.118], [0.422, 0.467, 0.544]);
      box(g, sole, [0, -0.91, 0.337], [0.874, 0.218, 1.641], 0.109);
      for (const z of [-0.333, -0.064, 0.429, 0.703, 0.973]) box(g, sole, [0, -1.017, z], [0.824, 0.146, 0.238], 0.056);
      ball(g, '#ffbf16', [0.401, 0.422, 0], [0.044, 0.208, 0.208]);
    }
  },

  fushigi(root) {
    // 「不思議だね」を、殻の渦巻きから双葉を伸ばす大きな種に見立てた。
    const g = group(root, [0, 0, 0], [-0.12, 0, 0.143]);
    const curve = new T.SplineCurve(
      [
        [0, -1.01],
        [0.413, -0.951],
        [0.664, -0.796],
        [0.834, -0.562],
        [0.88, -0.292],
        [0.822, -0.014],
        [0.633, 0.229],
        [0.321, 0.478],
        [0.057, 0.791],
        [0, 0.81],
      ].map((p) => new T.Vector2(...p)),
    );
    const seed = lathe(
      curve.getPoints(64).map((p) => p.toArray()),
      gloss('#086c81'),
    );
    g.add(seed);
    const spiral = [];
    for (let i = 0; i <= 72; i++) {
      const t = i / 72,
        a = t * 8.9 - 2.36,
        r = 0.073 + 0.528 * t;
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r * 0.945;
      // 殻の曲面から一定の高さを保つ。
      const ray = new T.Raycaster(new T.Vector3(x, y - 0.242, 2), new T.Vector3(0, 0, -1));
      spiral.push([x, y - 0.242, ray.intersectObject(seed)[0].point.z + 0.018]);
    }
    tube(g, '#ffe15c', spiral, 0.076);
    for (const p of [spiral[0], spiral[72]]) ball(g, '#ffe15c', p, 0.076);
    tube(
      g,
      '#43ae30',
      [
        [0, 0.626, 0],
        [0.123, 0.883, 0],
        [0.109, 0.916, 0],
      ],
      0.076,
    );
    ball(g, '#43ae30', [0.109, 0.916, 0], 0.076);
    leaf(g, '#8cde39', [0.102, 0.86, 0], 0.819, -0.897, 1.173);
    leaf(g, '#57c53a', [0.098, 0.89, 0], 0.692, 1.196, 1.338);
  },

  crystal(root) {
    const g = group(root, [0, 0, 0], [-0.04, -0.22, 0]);
    // 柱と先端を同じ六角形につなぎ、石ごとに面の向きを変える。
    for (const [x, z, rot, width, height, color] of [
      [0, -0.16, -0.092, 0.524, 2.5, '#8b5ef2'],
      [-0.251, 0.01, 0.593, 0.348, 1.757, '#4275dc'],
      [0.172, 0.133, -0.663, 0.357, 1.558, '#c767ee'],
      [-0.062, 0.391, 0.212, 0.296, 1.24, '#47d5ff'],
    ]) {
      const q = group(g, [x, -1.14, z], [0, x * 2.91, rot]);
      const m = mt(color, 0.164, { flatShading: true, clearcoat: 0.815, envMapIntensity: 1.09 });
      rod(q, m, [0, 0, 0], [0, height * 0.727, 0], width * 0.879, width, 6);
      rod(q, m, [0, height * 0.727, 0], [0, height, 0], width, 0, 6);
    }
  },
};
