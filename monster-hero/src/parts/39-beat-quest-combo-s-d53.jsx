// 一振りごとに水面が一度だけ応える。花と水鏡の花は同時には当てない。
const BEAT_QUEST_PETAL_BEATS = [2790, 3320, 3860, 4390, 4930, 5460];
const BEAT_QUEST_SCENE_D53 = Object.freeze({
  flow: [[0, 560, 0], [560, 1160, 1], [1160, 1730, 2], 'N', [1730, 6880], [6880, 7320, 3]],
  again: [1730, 7320],
  key: [3830, 5800],
  hits: BEAT_QUEST_PETAL_BEATS,
  num: (t, wide) => [wide ? 0.849 : 0.5, t < 5900 ? (wide ? 0.154 : 0.118) : -2, 0.64],
  se: [
    [30, 'mb-p-water-in', -4],
    [680, 'mb-p-petals', -4],
    [1150, 'mb-p-ripple', -3],
    [1750, 'mb-p-glint', -4],
    ...BEAT_QUEST_PETAL_BEATS.flatMap((v, i) => [
      [v - 365, i % 2 ? 'mb-p-ripple' : 'mb-p-swing-xl', -4],
      [v, i === 5 ? 'bt2-b-strike' : i % 2 ? 'bt2-h-slash' : 'bt2-b-slash', i === 5 ? 2 : -1],
    ]),
    [5468, 'low-3', 1],
    [5720, 'mb-p-wave', -3],
    [6260, 'mb-p-sparkle', -2],
    [6650, 'mb-p-bell', -3],
  ],
  stage: beatQuestLakeCutStage(
    {
      ...beatQuestLakeStage(true),
      warm: (_, A) => [
        () => {
          if (A.team[0].art) beatQuestWaterParts(A.team[0].art.im, BEAT_QUEST_RIG_UNDINE);
        },
        () => {
          if (A.team[1].art) beatQuestEikiParts(A.team[1].art.im);
        },
      ],
    },
    ['S', 'B'],
    ['water', 'light', 'floriel'],
    'B',
    true,
  ),
  pose: ({ g, cap, H, W, wide }, x, y, h) => {
    const z = Math.min(h, wide ? H * 0.54 : W * 0.5),
      f = y - (wide ? z * 0.23 : 0);
    beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_UNDINE, x - 0.41 * z, f, 0.9 * z, { arms: [0.25, -0.61] });
    beatQuestEikiPose(g, cap[1].art, x + z * 0.18, f, z, 0.03, 0.59);
  },
  draw: (K, t) => {
    const { A, cap, g, wide, T, out, seg, rnd, mon, mix } = K;
    const B = beatQuestLakeFrame(K),
      { at, alpha, lin, oval, rect, path, glow, gleam, star, burst, rip, drop, line } = B;
    const pi = Math.PI,
      TAU = 2 * pi,
      cos = Math.cos,
      sin = Math.sin;
    function petal(x, y, z, a) {
      at(x, y, a, z, () => {
        path(
          'M-.78 0 Q-.44 -.61 .47 -.36L.68 -.24L.42 0L.72 .15Q.61 .4 .2 .39Q-.37 .5 -.78 0',
          lin(-0.8, 0.25, 0.64, -0.41, '#de256a', '#ff91bc', '#fff0ed'),
          '#ffdce7',
          0.035,
        );
        path('M-.73 0Q0 -.17 .58 -.2Q.07 -.2 -.73 0', '#fffaf1');
      });
    }
    function bloom(x, y, z, a) {
      at(x, y, a, z, () => {
        for (let i = 0; i < 5; i++) {
          let t = (i * TAU) / 5;
          petal(0.5 * cos(t), 0.5 * sin(t), 0.82, t);
        }
        oval(0, 0, 0.13, 0.13, '#fffeb1');
      });
    }
    const u = (a, b) => seg(t, a, b),
      e = (a, b) => out(u(a, b)),
      b = sin(T / 270),
      f = cos(T / 390);
    const w = wide ? 844 : 390,
      h = wide ? 390 : 844,
      base = wide ? 271 : 634;

    const { camera, P, C, K: S, fx, wave, mist } = beatQuestLakeFilm(K, t, ['S', 'B']);
    const settle = e(0, 1540);
    const draw = () => {
      const flowerRain = (x, y, r, v, blue = false, n = 13) => {
        for (let i = 0; i < n; i++) {
          const a = 2.4 * i + v * (i % 2 ? 0.56 : -0.42),
            d = r * (0.41 + rnd(i + 7) * 0.68) * out(v);
          const px = x + cos(a) * d,
            py = y + sin(a) * d + v * v * r * 0.39,
            size = (21 + 39 * rnd(i * 3 + 1)) * (1 - v ** 3);
          if (blue && i % 2 === 0) fx('water', 'wh3', px, py, size * 1.56, a, 0.8, 'lighter');
          else fx('floriel', i % 2 ? 'leaf9' : 'leaf11', px, py, size, a + v * 4, 0.97);
        }
      };
      // 二体の顔を順に見せる。水が静まって初めて鏡の剣が映る。
      if (t >= 1730 && t < 2350) {
        const q = u(1730, 2350);
        const half = (i) => ({
          at: [wide ? (i ? 0.67 : 0.32) : 0.5, i ? 0.774 : 0.256],
          h: i ? (wide ? 2.54 : 1.82) : wide ? 2.18 : 1.63,
          draw: ({ x, y, h: z, beat }) => {
            if (i) {
              beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_UNDINE, x, y + z * 0.79, z, {
                rot: 0.08 + 0.18 * beat,
                arms: [0.6, -0.85 - 0.65 * q],
                fin: 0.12 * b,
              });
              fx('water', 'wh3', x - z * 0.28, y, z * 0.56, -q, 0.94, 'lighter');
            } else {
              beatQuestEikiPose(g, cap[1].art, x, y + z * 0.799, z, -0.1 + 0.16 * beat, 0.74 + 0.75 * q);
              flowerRain(x, y, z * 0.55, 0.22 + 0.38 * q);
            }
          },
        });
        beatQuestCutKit(S, t - 1730, ['S', 'B']).open({ up: half(0), dn: half(1), end: 620, hit: 314 });
        return;
      }
      if (t >= 2350 && t < 5920) {
        // 各拍の次の構えに入るまで同じ画角。上は振り下ろし、次の拍では剣の映りから水が立ち上がる。
        const beats = BEAT_QUEST_PETAL_BEATS;
        const index = beats.reduce((i, time, j) => (t >= time - 276 ? j : i), 0);
        const time = beats[index],
          d = t - time,
          down = index % 2 === 0,
          last = index === 5;
        const recoil = P.after(d),
          v = K.cl(recoil / (last ? 348 : 197)),
          k = sin(pi * v),
          charge = e(time - 390, time - 165),
          travel = u(time - 245, time);
        const sign = down ? 1 : -1,
          slope = down ? 0.81 : -0.94;
        const x = w * (wide ? 0.572 : 0.483),
          y = h * (wide ? 0.514 : 0.38),
          z = wide ? 220 : 182;
        const ex = w * (wide ? 0.241 : 0.297),
          floor = h * (wide ? 0.792 : 0.812),
          eh = wide ? 241 : 224;
        C.cover(down ? 'bgS' : 'bgB', 1.23, 0, 0, 0.91);
        P.hush(d + 240, 0.29, '#13082b', 122, 148);
        P.quake(d, last ? 0.094 : 0.046);
        const zoom = (last ? 1.08 : 1) + 0.054 * charge + 0.07 * k;
        camera(x, y, zoom, sign * (0.037 - 0.067 * travel), x, y);
        C.lines(slope, 12, 0.31, 1.77, index);
        // 水面には当たる前の刀身まで映す。
        rect(-150, floor, w + 300, h, lin(0, floor, 0, h, '#66559ecc', '#2b1158', '#160b37'));
        for (let j = 0; j < 42; j++) {
          const a = w * rnd(j),
            c = floor + (h - floor) * rnd(j * 7 + 1);
          line(a, c, a + 49 * rnd(j * 4 + 1), c, '#b0ddff70', 1.3);
        }
        const lift = down ? 1 - e(time - 322, time - 46) : e(time - 150, time + 234);
        const move = down ? charge : 1 - lift;
        const px = ex + move * (wide ? 37 : 18),
          r = -0.083 + 0.24 * move + 0.025 * b,
          a = 0.06 + 1.29 * lift;
        const swing = (foot) => beatQuestEikiPose(g, cap[1].art, px, foot, eh, r, a);
        alpha(0.56, () => at(0, floor, 0, 1, () => swing(0), -0.47));
        wave(px, floor, eh * 1.11, d + 277, 0.71);
        if (!down) fx('water', 'wb1', px + 86, floor, eh * 1.12, -1.47 * charge, 0.94);
        const tip = swing(floor);
        if (d < 0 && down) {
          fx('acts', 'x-swoosh', px + eh * 0.43, floor - eh * 0.53, eh * 1.12, -1.1 + charge * 1.61, 0.91, 'lighter');
          fx('floriel', 'gust3', ...tip, 261, -0.43 + charge, 0.88, 'lighter');
          gleam(...tip, 0.46, 75);
        }
        const knock = last ? out(v) : k;
        const ax = x + (wide ? 64 : 48) * knock,
          ay = y + sign * (wide ? 48 : 49) * knock;
        P.flare(x, y, d, { c: 'B', r: last ? 0.97 : 0.54, s: index, rot: slope });
        S.limp(A.foe, ax, ay + z * 0.5, z, {
          rot: sign * (0.06 + knock * (last ? 0.76 : 0.51)),
          bend: -0.13 * knock,
          white: d >= 0 && d < 70 ? 0.72 : 0,
        });
        if (d < 0) {
          const srcX = down ? tip[0] : px + eh * 0.55,
            srcY = down ? tip[1] : floor + (floor - tip[1]) * 0.47;
          const point = (q) => [
            mix(srcX, x, q),
            Math.max(wide ? 39 : 166, mix(srcY, y, q) - (down ? (wide ? 122 : 242) : wide ? -54 : -88) * sin(pi * q)),
          ];
          for (let j = 7; j >= 0; j--) {
            const q = travel - j * 0.058;
            if (q < 0) continue;
            const [tx, ty] = point(q);
            fx(
              down ? 'floriel' : 'water',
              down ? 'leaf11' : 'wh3',
              tx,
              ty,
              (down ? 79 : 133) - j * 8,
              slope + q * 4,
              0.94,
              down ? 'source-over' : 'lighter',
            );
          }
          const [tx, ty] = point(travel);
          if (down) {
            S.pic('fxBurstS', tx, ty, 164, 0, { rot: d * 0.004, op: 'lighter' });
            bloom(tx, ty, 32, travel * 3);
          } else {
            fx('water', 'wb0', tx, ty, 231, 0.63, 0.92);
            fx('floriel', 'flower', tx, ty, 103, travel * 2);
          }
        } else {
          // 停止80msの後、敵が向きに合わせて沈む／浮く。六発目のみ鏡を割って画面外へ押し返す。
          const fade = 1 - v;
          if (down) {
            S.pic('fxBurstS', x, y, 498, 0, { rot: slope, a: fade });
            fx('floriel', 'ribbon', x, y, 366 + 132 * v, slope + v * 1.6, fade);
            fx('acts', 'x-cut', x, y, 411, slope, fade, 'lighter');
            bloom(x, y, 73 * fade, 0.21 + v);
          } else {
            fx('water', 'wh0', x, y, 410 + 62 * v, 0.21, fade);
            fx('floriel', 'flower', x, y, (last ? 293 : 211) * fade, -0.38 - v);
            if (last) P.ball(x, y, 139, d, { an: -1.19, gy: floor });
          }
          if (!last) gleam(x, y, slope, (wide ? 330 : 249) * fade);
          flowerRain(x, y, last ? 364 : 241, v, !down, last ? 21 : 13);
        }
        return;
      }
      const power = e(6210, 6870),
        finish = t >= 5920;
      const ux = wide ? 241 : 90,
        uy = base - 4 + 6 * b,
        uh = wide ? 223 : 196;
      const ex = wide ? 473 : 205,
        eh = wide ? 249 : 197;
      const r = 0.044 * b - 0.067 * power,
        a = 0.37 + power * 0.53;
      const handPose = { arms: [0.36, -0.64 - 0.44 * settle - 0.15 * power], fin: 0.17 * b, tail: 0.15 * f };
      camera(w * 0.5, base - (wide ? 89 : 168), wide ? 1.07 : 1, -0.014);
      // 近景に桜の枝と月光を映す。水の反射も同じ腕と剣を、足から下へ返して描く。
      rect(-40, base, w + 80, h, lin(0, base, 0, h, '#833f82', '#492166', '#160935'));
      for (let i = 0; i < 46; i++) {
        const y = base + 1 + rnd(i + 5) * (h - base);
        const x = rnd(i + 1) * w;
        line(x, y, x + 9 + 36 * rnd(i + 8), y, '#ffdcee6c', 0.9);
      }
      path('M-20 71Q53 22 197 -5', null, '#431942', 10);
      for (let i = 0; i < 19; i++) bloom(159 * rnd(i + 5), 53 - rnd(i + 5) * 49 + rnd(i + 3) * 26 - 15, 6 + rnd(i + 2) * 10, i + 0.2 * b);
      for (let i = 0; i < 23; i++) petal(rnd(i + 7) * w + b * 23, (T * 0.031 + rnd(i) * 830) % h, 5 + rnd(i + 12) * 7, i + T / 590);
      const mirrorPos = () =>
        at(
          0,
          base,
          0,
          1,
          () => {
            beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_UNDINE, ux, uy - base, uh, handPose);
            beatQuestEikiPose(g, cap[1].art, ex, 0, eh, r, a);
          },
          -0.475,
        );
      alpha(0.44 * settle, () => mirrorPos());

      rip(ux, base, 84, '#edb3e3');
      rip(ex, base, wide ? 141 : 84, '#ffd9ed');
      for (const [x, y, z] of [
        [ux, uy, uh],
        [ex, base, eh],
      ]) {
        if (finish) {
          fx('floriel', 'ring', x, y - z * 0.46, z * 1.33, power * 1.69, 0.67 * power, 'lighter');
          fx('light', 'yh3', x, y - z * 0.51, z * 1.32, -power, 0.76 * power, 'lighter');
          wave(x, y, z, t - 6190);
        }
      }
      const hand = beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_UNDINE, ux, uy, uh, handPose)[1];
      const tip = beatQuestEikiPose(g, cap[1].art, ex, base, eh, r, a);
      if (t < 2050) {
        const [x, y] = hand;
        for (let i = 0; i < 8; i++) {
          const p = (t - 110 - 170 * i) / 630;
          if (p > 0 && p < 1) drop(x + 19 * sin((pi * p) / 2), mix(y, base, p * p), 5);
        }
        rip(x + 19, base, 58 * settle);
        bloom(ex + (wide ? 108 : 85), base - 46 - 81 * settle, 17 * (1 - e(1700, 2050)), 0.4 * b);
      }

      if (finish) {
        const q = e(5920, 6610);
        for (const [j, [x, y]] of [hand, tip].entries()) {
          const dx = mix(w * 0.57, x, q),
            dy = mix(base - 36, y, q) - sin(q * pi) * 97;
          fx(j ? 'floriel' : 'water', j ? 'ribbon' : 'wb1', dx, dy, 137 + 76 * (1 - q), q * 1.7, 0.87, 'lighter');
          glow(dx, dy, 71, '#ffabc8b9');
          gleam(dx, dy, j ? -0.57 : 0.43, 88 * power);
          bloom(dx, dy, 22 - 10 * power, j);
        }
        flowerRain(w * 0.5, base - 82, 431, u(5930, 7180), false, 22);
      }
    };
    draw();
    g.restore();
  },
});
