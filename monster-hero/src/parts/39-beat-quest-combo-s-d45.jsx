// 傘になる葉のしなりを、葉脈・輪郭・その上の露に同じ量ずつ掛ける。
const beatQuestCanopy = (B, x, y, len, w, a, bend, dew) => {
  const { at, path, lin, oval, drop } = B;
  const pt = (u, v = 0) => [u * len, v * w + bend * u * u];
  at(x, y, a, 1, () => {
    const p = (u, v) => pt(u, v).join(' ');
    const d = 'M0 0 C' + p(0.17, -0.56) + ' ' + p(0.54, -0.61) + ' ' + p(1, 0) + ' C' + p(0.73, 0.43) + ' ' + p(0.26, 0.62) + ' 0 0Z';
    path(d, lin(0, -w * 0.38, 0, w * 0.4, '#f5ff73', '#bade0b', '#56a507', '#0d5421'), '#235314', 1.25);
    for (let i = 0; i < 6; i++) {
      const q = 0.055 + 0.121 * i;
      for (const sign of [-1, 1])
        path(
          'M' + p(q, 0) + ' Q' + p(q + 0.06, sign * 0.19) + ' ' + p(q + 0.19, sign * 0.35 * Math.sin(Math.PI * (q + 0.19))),
          null,
          sign < 0 ? '#fcffb5c4' : '#cced8a9a',
          0.011 * w,
        );
    }
    path('M0 0 Q' + p(0.5, -0.018 - (bend * 0.25) / w) + ' ' + p(1, 0) + ' Q' + p(0.5, -0.078 - (bend * 0.25) / w) + ' 0 0', '#fcffb0');
    oval(...pt(0.34, -0.31), w * 0.059, w * 0.026, '#ffffd9aa');
    if (dew)
      for (let i = 0; i < 5; i++) drop(...pt(0.25 + i * 0.14, -0.28 * (1 - i * 0.08)), dew * (0.04 + (i % 2) * 0.03) * w, -a + 0.17 * i);
  });
  return [x + len * Math.cos(a) - bend * Math.sin(a), y + len * Math.sin(a) + bend * Math.cos(a)];
};
const BEAT_QUEST_SCENE_D45 = Object.freeze({
  flow: [[0, 540, 0], [540, 1130, 1], [1130, 1740, 2], 'N', [1740, 6860], [6860, 7320, 3]],
  again: [1740, 7290],
  key: [3590, 5560],
  hits: [5180],
  num: (t, wide) => [wide ? 0.8 : 0.5, t < 5920 ? (wide ? 0.19 : 0.115) : -2],
  se: [
    [30, 'mb-p-drip', -7],
    [640, 'mb-p-water-in', -6],
    [1310, 'mb-p-petals', -4],
    [1810, 'mb-p-stream', -3],
    [2400, 'mb-p-glint', -4],
    [2940, 'mb-p-petals', -3],
    [3320, 'mb-p-windup', -1],
    [3820, 'mb-p-thud-l', 1],
    [3830, 'mb-p-hit-rock', -2],
    [4210, 'mb-p-ripple', -3],
    [4600, 'mb-p-wave', -3],
    [4760, 'mb-p-petals', 0],
    [5180, 'bt2-b-strike', 2],
    [5195, 'low-3', 0],
    [5440, 'mb-p-water-in', -4],
    [6190, 'mb-p-bell', -4],
  ],
  stage: beatQuestLakeCutStage(
    {
      make: () => ({}),
      tex: [],
      team: [[], ['im']],
      foe: [],
      rigs: { Yggdrasil: BEAT_QUEST_RIG_YGGDRASIL },
      warm: (_, A) => [
        () => {
          if (A.team[0].art) beatQuestOboroParts(A.team[0].art.im);
        },
      ],
    },
    ['G', 'B'],
    ['water', 'floriel', 'light'],
  ),
  pose: (K, x, y, h) => {
    const { g, cap, T, wide, W, H, mon } = K,
      z = Math.min(h, wide ? H * 0.52 : W * 0.59),
      f = y - (wide ? z * 0.24 : 0);
    mon(cap[1].art, x + z * 0.26, f, z);
    beatQuestOboroPose(g, cap[0].art, x - z * 0.33, f - 10, z * 0.69, -0.1, [0.05, 0.12 * Math.cos(T / 220), -0.08]);
  },
  draw: (K, t) => {
    const { g, A, cap, T, wide, seg, out, rnd, mix, mon } = K;
    const B = beatQuestMeadow(K, '#080d47ca', '#06223ddc'),
      { star, glow, alpha, at, line, rip, drop, burst, gleam, oval } = B;
    const { K: S, C, P, camera, fx, wave, mist } = beatQuestLakeFilm(K, t, ['G', 'B']);
    const { body } = S;
    const w = wide ? 844 : 390,
      h = wide ? 390 : 844;
    const u = (a, b) => seg(t, a, b),
      e = (a, b) => out(u(a, b)),
      b = Math.sin(T / 315),
      f = Math.cos(T / 260);
    const invite = e(220, 1300),
      grow = e(1940, 2870),
      rush = u(3330, 3820),
      recoil = e(4140, 4780);
    const strain = e(3820, 4060) - e(4340, 4570),
      snap = e(4400, 4670) - e(4670, 5360),
      strike = e(5180, 5480),
      rest = e(5700, 6580);
    const move = rush * rush - recoil,
      wet = grow * (1 - e(4590, 4860)),
      zy = wide ? 343 : 716,
      zh = wide ? 245 : 215;
    const zx = wide ? 435 - 112 * grow : 271,
      ox = (wide ? 110 : 81) + (wide ? 89 : 32) * invite - (wide ? 73 : 20) * grow,
      oy = zy - 9 + 7 * f + strain * 9,
      oh = wide ? 179 : 156;
    const ex = wide ? 709 - 124 * move + 26 * strike - 21 * rest : 198 + 35 * move,
      ey = wide ? 328 - 46 * move - 23 * strike + 26 * rest : 316 + 68 * move - 26 * strike + 29 * rest,
      eh = wide ? 208 : 176;
    // 葉が広がるにつれ、木かげには雨が届かなくなる。
    const rootX = zx - zh * 0.134,
      rootY = zy - 0.967 * zh + strain * 4;
    const draw = () => {
      const launch = (a, c, r, q) => {
        fx('water', 'wb0', a, c, r, wide ? 1.28 : -0.17, 0.95);
        fx('floriel', 'gust2', a, c, r * 1.32, wide ? -0.09 : -1.37, 0.91, 'lighter');
        for (let i = 0; i < 16; i++) {
          const v = (q + i * 0.233) % 1,
            dx = (0.52 - v) * r,
            dy = Math.sin(v * 6.28 + i) * (16 + v * 65);
          const x = a + (wide ? dx : dy),
            y = c + (wide ? dy : -dx);
          if (i % 3) beatQuestCanopy(B, x, y, 49 + 42 * rnd(i + 4), 23 + 19 * rnd(i), v * 3 + i, 5, 0.77);
          else fx('acts', 'x-bubble', x, y, 31, i, 0.91, 'lighter');
        }
      };
      // 返った水と若葉を横から追う。縦では頭上へ切り返す。
      if (t >= 4630 && t < 5090) {
        const q = u(4630, 5090);
        C.cover('bgG', 1.4, w * (wide ? 0.16 - q * 0.32 : 0), h * (wide ? 0 : q * 0.26 - 0.12));
        C.lines(wide ? -0.14 : 1.51, 27, 0.85, 2.4);
        launch(w * (wide ? 0.09 + 0.8 * q : 0.5), h * (wide ? 0.58 - 0.18 * q : 0.79 - 0.56 * q), wide ? 512 : 414, q * 1.6);
        return;
      }
      if (t >= 5090 && t < 5990) {
        const ms = t - 5180,
          progress = P.after(ms),
          q = out(K.cl(progress / 335)),
          x = w * (wide ? 0.376 + 0.134 * q : 0.52),
          y = h * (wide ? 0.936 - 0.04 * q : 0.71 - 0.14 * q),
          z = wide ? 268 : 252;
        C.cover('bgB', 1.18 + 0.09 * q, -41 * q, 38 * q);
        P.quake(ms, 0.077);
        P.hush(ms, 0.58, '#06102d', 110, 370);
        const dx = w * (wide ? 0.405 : 0.48),
          dy = h * (wide ? 0.52 : 0.55);
        fx('water', 'wb1', dx, dy, z * (0.9 + q * 0.84), q * 2.5, 0.95);
        P.flare(dx, dy, ms, { c: 'B', r: 0.92 });
        S.limp(A.foe, x, y, z, { rot: (wide ? 0.46 : -0.49) * q, bend: -0.17 * (1 - q), white: ms > 0 && ms < 90 ? 0.75 : 0 });
        const k = 1 - e(5180, 5450);
        if (k > 0) launch(dx - (wide ? 184 : 0) * k, dy + (wide ? 0 : 180) * k, 291 * k, 1 - k);
        if (ms >= 0) {
          const v = u(5180, 5970);
          fx('water', 'wh2', dx, dy, 340 + v * 355, v, 1 - v, 'lighter');
          fx('light', 'yh1', dx, dy, 391 + q * 180, 1.4 * v, 1 - q, 'lighter');
          mist(dx, dy, 358, ms - 57);
          for (let i = 0; i < 16; i++) {
            const a = i * 2.4,
              dist = out(v) * (0.64 + rnd(i) * 0.66) * 410;
            beatQuestCanopy(
              B,
              dx + dist * Math.cos(a),
              dy + dist * Math.sin(a) + 172 * v * v,
              (51 + i * 4) * (1 - v),
              34 * (1 - v),
              a + v * 6,
              9,
              0,
            );
          }
        }
        return;
      }
      // 攻める側の踏み込みから、受ける葉の先に寄る。根元は杖と離さない。
      const stop = t - 3820;
      if (t >= 3120 && t < 3570) {
        const q = u(3120, 3570),
          r = q * q;
        C.cover('bgB', 1.31, 48 * q, -14 * q);
        C.lines(wide ? Math.PI - 0.07 : -1.57, 24, 0.57, 1.76);
        const x = w * (wide ? 0.67 - r * 0.37 : 0.52),
          y = h * (wide ? 0.91 : 0.54 + r * 0.25),
          z = wide ? 315 : 339;
        fx('water', 'wh1', x + (wide ? 181 : -16), y - (wide ? 44 : 372), z * 1.47, wide ? 0.21 : -1.45, 0.91, 'lighter');
        S.limp(A.foe, x, y, z, { rot: wide ? -0.64 * q : 0.14 * q, bend: 0.09 * q });
        mist(x, y, z, t - 3160);
        return;
      }
      if (t >= 3570 && t < 4630) {
        C.cover('bgB', 1.16, 0, 0, 0.85);
        P.quake(stop, 0.063);
        P.hush(stop, 0.5, '#07062f', 70, 310);
        camera(wide ? 497 : 221, wide ? 170 : 401, (wide ? 1.35 : 1.52) + 0.25 * strain - 0.35 * snap, -0.07 + 0.13 * strain);
      } else if (t < 1740) {
        camera(wide ? 315 : 183, wide ? 208 : 574, wide ? 1.39 : 1.12, -0.036);
      } else if (t < 3120) {
        const k = e(1820, 2800);
        C.cover('bgG', 1.26, 0, 0, 0.86);
        camera(mix(rootX, wide ? 253 : 192, k), mix(rootY, wide ? 178 : 531, k), 1.71 - 0.58 * k, 0.06 - 0.08 * k);
        fx('floriel', 'gust1', rootX, rootY, 216 + 251 * k, k, 0.79, 'lighter');
        fx('water', 'wh3', rootX, rootY, 315, k, 0.88, 'lighter');
      } else {
        C.cover('bgG', 1.09, 0, 0, 0.68);
        camera(wide ? 274 : 189, wide ? 193 : 536, wide ? 1.18 + 0.1 * rest : 1.06, -0.025);
        fx('floriel', 'gust3', rootX, zy - 113, 420, rest, 0.68, 'lighter');
      }
      glow(rootX, zy - 116, wide ? 280 : 200, '#d6fb70a1');
      for (let i = 0; i < 119; i++) {
        const y = ((T * (0.41 + rnd(i + 11) * 0.22) + rnd(i) * 904) % (h + 60)) - 32,
          x = (rnd(i + 4) * 990 + w - y * 0.29) % (w + 30);
        if (grow && y > rootY && x > rootX - 251 * grow && x < rootX + 193 * grow) continue;
        line(x, y, x - 7, y + 23, '#c3ecff85', 0.4 + rnd(i + 7) * 1.2);
      }
      for (let i = 0; i < 8; i++) rip(w * rnd(i + 42), zy - 17 + rnd(i + 9) * 56, 15 + 18 * rnd(i), '#9fdfff77');
      for (const [x, y, z] of [
        [zx, zy, zh],
        [ox, oy, oh],
      ])
        oval(x, y + 4, z * 0.45, z * 0.062, '#03122591');
      // 敵は体ごと踏み込み、その勢いを押し返される。
      if (t >= 3570 && t < 4630) at(ex, ey - eh / 2, -0.48 * move + 0.28 * (strike - rest), 1, () => mon(A.foe, 0, eh / 2, eh));
      const tip = beatQuestOboroPose(g, cap[0].art, ox, oy, oh, 0.08 * b - 0.14 * strain, [
        0.1 * f,
        0.12 * b + 0.24 * grow - 0.32 * strain,
        -0.07 * f,
      ]);
      body(cap[1].art, 'Yggdrasil', zx, zy, zh, { pose: { leaf: [-0.14 * invite + 0.07 * f + 0.15 * strain] } });
      // 花にたまった水が、杖の先に移る。
      for (let i = 0; i < 15; i++) {
        const q = (t - 1310 - i * 90) / 720;
        if (q > 0 && q < 1) drop(mix(tip[0], rootX, q), mix(tip[1], rootY, q) - q * (1 - q) * 146, 4 + (i % 4), 1.1 + q);
      }
      if (t > 1610 && t < 3020) {
        const k = e(1610, 2060);
        fx('water', 'wh0', rootX, rootY - 54, 142 * k, 0.05, 0.8 * (1 - u(2130, 2730)), 'lighter');
        mist(rootX, rootY, 193, t - 1940);
      }
      if (t < 1920) drop(tip[0], tip[1] - 6, 11 * invite * (1 - e(1330, 1840)), b * 0.2);
      const sprout = 0.17 * invite + 0.83 * grow;
      if (sprout > 0) {
        const leaf = (len, wd, a, flex) => beatQuestCanopy(B, rootX, rootY, sprout * len, sprout * wd, a, flex * sprout, wet);
        leaf(wide ? 260 : 206, 94, -2.99 - 0.08 * b, -23 - strain * 23);
        leaf(wide ? 211 : 167, 78, -2.84, 0.03 * b + 13);
        leaf(wide ? 193 : 118, 79, wide ? -0.16 : -0.51, 14 + strain * 31);
        const angle = (wide ? 0.19 : -1.37) + (wide ? 0.11 : -0.17) * strain - (wide ? 0.25 : -0.24) * snap;
        const guard = leaf(wide ? 229 : 153, 74, angle, (wide ? 21 : -11) + (wide ? 31 : -26) * strain - (wide ? 33 : -17) * snap);
        const [gx, gy] = guard;

        if (stop >= 0 && t < 4510) {
          // 初撃のために葉が沈む。水滴が押しつぶされ、反撃の直前に光をためる。
          const q = u(3820, 4440);
          P.flare(gx, gy, stop, { c: 'B', r: 0.49 });
          fx('water', 'wh2', gx, gy, 207 + 178 * q, q, 1 - q, 'lighter');
          fx('light', 'yh3', gx, gy, 301 + q * 212, -q, 1 - q, 'lighter');
          mist(gx, gy, 203, stop, false, 13);
          gleam(gx, gy, -0.62, 98 * strain);
        }
        if (t > 4270 && t < 4630) {
          const q = e(4270, 4630);
          S.light('gL', gx, gy, 111 * q, 1);
          fx('water', 'wb1', gx, gy, 204 * q, -q * 2, 0.81, 'lighter');
          for (let i = 0; i < 6; i++)
            beatQuestCanopy(B, gx + 67 * Math.cos(i + q), gy + 42 * Math.sin(i + q), 56 * q, 21 * q, i * 1.3 + q * 2, 2, 1);
        }
        if (t > 5990) {
          const r = u(5990, 6900);
          for (let i = 0; i < 13; i++) {
            const v = (T / 1980 + i * 0.71) % 1;
            const x = rootX + (i % 2 ? 1 : -1) * (0.29 + v * 0.46) * zh;
            const y = rootY - 11 + v * zh;
            star(x, y, (6 + 3 * Math.sin(i + T * 0.008)) * Math.sin(Math.PI * v), '#fcffb4', v);
            if (i % 3 === 0) beatQuestCanopy(B, x, y, 47, 21, Math.sin(v * 5) + i, 3, 0);
          }
          wave(zx, zy, 216, t - 6050);
          if (r > 0) gleam(rootX, rootY, -0.23, 91 * Math.sin(r * Math.PI));
        }
      }
    };
    draw();
    g.restore();
  },
});
