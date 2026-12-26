// 一振りごとに水面が一度だけ応える。花と水鏡の花は同時には当てない。
const BEAT_QUEST_PETAL_BEATS = [2790, 3320, 3860, 4390, 4930, 5460];
const BEAT_QUEST_SCENE_D53 = Object.freeze({
  flow: [[0, 560, 0], [560, 1160, 1], [1160, 1730, 2], 'N', [1730, 6880], [6880, 7320, 3]],
  again: [1730, 7320],
  key: [3830, 5800],
  hits: BEAT_QUEST_PETAL_BEATS,
  num: (t, wide) => [wide ? 0.666 : 0.5, t < 6230 ? (wide ? 0.177 : 0.118) : -2, 0.64],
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
  stage: {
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
  pose: ({ g, cap, H, W, wide }, x, y, h) => {
    const z = Math.min(h, wide ? H * 0.54 : W * 0.50),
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
    const settle = e(0, 1540),
      show = e(1700, 2300),
      hitTime = BEAT_QUEST_PETAL_BEATS.filter((v) => t >= v).pop();
    const recoil = hitTime ? 1 - e(hitTime, hitTime + 363) : 0;
    // 毎回肩を引いてから足を踏み込み、振り下ろす瞬間に剣先から桜を放つ。
    let raise = 0,
      step = 0;
    for (const time of [2790, 3860, 4930]) {
      raise += e(time - 920, time - 585) - e(time - 435, time - 104);
      step += e(time - 484, time - 202) - e(time + 7, time + 408);
    }
    const returnWave = e(5630, 6350),
      power = e(6150, 6720);
    const ux = wide ? 86 : 64,
      uy = base - 5 + 3 * b,
      uh = wide ? 203 : 172;
    const ex = (wide ? 277 : 181) + (wide ? 35 : 18) * step,
      eh = wide ? 222 : 202;
    const fx = (wide ? 723 : 189) + (wide ? 21 : 11) * recoil,
      fy = (wide ? 278 : 353) - recoil * 16,
      fh = wide ? 181 : 162;
    const r = 0.13 * step - 0.09 * raise + 0.035 * b,
      a = 0.2 + 1.2 * raise - 0.16 * step + 0.57 * power;
    const handPose = { arms: [0.21, -0.64 - 0.55 * settle - 0.38 * power], fin: 0.13 * b, tail: 0.1 * f };
    // 近景に桜の枝と月光を映す。水の反射も同じ腕と剣を、足から下へ返して描く。
    rect(0, base, w, h - base, lin(0, base, 0, h, '#833f82', '#492166', '#160935'));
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
    if (wide && show) alpha(0.32 * show, () => at(fx, fy, 0, 1, () => mon(A.foe, 0, 0, fh), -0.53));
    rip(ux, base, 67, '#edb3e3');
    rip(ex, base, wide ? 113 : 91, '#ffd9ed');
    if (show) {
      alpha(show, () => mon(A.foe, fx, fy, fh, { rot: 0.22 * recoil }));
      rip(fx, fy, 84, '#ffc7ec');
    }
    if (power)
      for (const [x, y, z] of [
        [ux, uy, uh],
        [ex, base, eh],
      ]) {
        glow(x, y - z * 0.48, z * 0.76, '#ff78bda5');
        rip(x, y, z * 0.49, '#ffefa9');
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
    if (raise > 0.5) star(...tip, 18 * raise, '#fff5bd', -0.1);
    // 片道ごとに一輪。上は桜色、下は水色の光をまとわせる。
    BEAT_QUEST_PETAL_BEATS.forEach((time, i) => {
      const reflected = i % 2 === 1,
        d = t - time;
      if (d < -421 || d > 376) return;
      const c = reflected ? '#68edff' : '#ff77ae',
        sign = reflected ? 1 : -1;
      const p = u(time - 421, time),
        q = u(time, time + 376),
        x0 = tip[0],
        y0 = reflected ? base + (base - tip[1]) * 0.475 : tip[1];
      const x1 = fx - (wide ? 43 : 32),
        y1 = fy - fh * 0.46;
      const point = (v) => {
        // 水鏡は足もとから、上段は頭上から。機種の縦横に合わせて花一輪ぶんの縁を空ける。
        const x = mix(x0, x1, v) + (wide ? 0 : reflected ? 49 : 12) * sin(v * pi);
        const start = reflected ? mix(y0, base + 25, Math.min(1, v * 4)) : mix(y0, wide ? 132 : 350, Math.min(1, v * 4));
        const y = mix(start, y1, v) + sign * (wide ? (reflected ? 87 : 61) : reflected ? 18 : 166) * sin(pi * v);
        return [Math.min(w - 32, x), Math.min(h - 31, Math.max(34, y))];
      };
      if (p < 1) {
        const [x, y] = point(p);
        for (let j = 1; j <= 15; j++) {
          const l = point(Math.max(0, p - j * 0.031)),
            m = point(Math.max(0, p - (j - 1) * 0.031));
          line(...l, ...m, c + 'b3', 10 - j * 0.58);
          line(...l, ...m, '#fff9df', 2.5 - j * 0.15);
        }
        glow(x, y, 53, c);
        bloom(x, y, 25, p * 4);
        star(x + 10, y - 9, 13);
        gleam(x0, y0, reflected ? 0.47 : -0.47, 36);
      } else
        alpha(1 - q, () => {
          burst(x1, y1, (i === 5 ? 128 : 81) * (0.6 + q), c, '#fff4bb', 11);
          gleam(x1, y1, sign * 0.66, i === 5 ? 148 : 106);
          for (let j = 0; j < 12; j++) {
            const a = j * 2.4,
              l = 33 + q * (48 + rnd(j) * 77);
            petal(x1 + cos(a) * l, y1 + sin(a) * l + q * q * 51, 5 + rnd(j) * 10, a + q * 3);
          }
        });
    });
    if (t > 5630) {
      const v = returnWave;
      for (const [x, y] of [hand, tip]) {
        const px = mix(fx, x, v),
          py = mix(fy, y, v) - v * (1 - v) * 206;
        glow(px, py, 43 + power * 36, '#ffb3cac2');
        bloom(px, py, 17 - 10 * power, b);
        gleam(px, py, -0.3, 67 * power);
      }
      if (power)
        for (const x of [ux, ex])
          for (let i = 0; i < 8; i++) {
            const p = (power + i / 8) % 1;
            star(x + (i % 2 ? 1 : -1) * (36 + rnd(i) * 27), base - p * 170, 3 + sin(p * pi) * 7, '#fff396', 0.01);
          }
    }
    g.restore();
  },
});
