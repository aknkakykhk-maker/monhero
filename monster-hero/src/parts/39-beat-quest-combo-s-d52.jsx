// 野原の遠景は戦いの背景。上に朝日、または雨雲の色を重ねる。
const beatQuestMeadow = (K, sky, ground) => {
  const { g, W, H, wide } = K,
    w = wide ? 844 : 390,
    h = wide ? 390 : 844;
  K.bg(0, 0, 1.08);
  const B = beatQuestLakeBrush(g);
  B.rect(0, 0, W, H, B.lin(0, 0, 0, H, sky, ground));
  g.save();
  g.translate(W / 2, H / 2);
  const z = Math.min(W / w, H / h);
  g.scale(z, z);
  g.translate(-w / 2, -h / 2);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  return B;
};

// 発動記録に他の仲間がいればその姿。二体の記録ではハムが回復を受ける役を演じる。
const beatQuestDewGuests = new WeakMap();
const BEAT_QUEST_SCENE_D52 = Object.freeze({
  flow: [[0, 580, 0], [580, 1160, 1], [1160, 1700, 2], 'N', [1700, 7110], [7110, 7520, 3]],
  again: [1700, 7180],
  key: [3980, 5980],
  hits: [4540],
  se: [
    [80, 'mb-p-water-in', -6],
    [670, 'mb-p-drip', -5],
    [1590, 'mb-p-stream', -5],
    [2280, 'mb-p-ripple', -5],
    [2600, 'mb-p-bell', -8],
    [3190, 'mb-p-glint', -5],
    [3490, 'mb-p-drip', -2],
    [3970, 'mb-p-sparkle', -3],
    [4540, 'mb-p-water-in', -1],
    [4620, 'mb-p-bell', -1],
    [5240, 'mb-p-ripple', -5],
    [5700, 'mb-p-glint', -3],
    [6100, 'mb-p-ripple', -4],
    [6560, 'mb-p-sparkle', -3],
    [7000, 'mb-p-bell', -4],
  ],
  stage: beatQuestLakeCutStage(
    {
      make: () => ({}),
      tex: [],
      team: [[], []],
      foe: [],
      warm: (X, A) => [
        () => {
          const extra = A.mons.find((q) => !A.team.includes(q) && q.art);
          if (extra) beatQuestDewGuests.set(A.team, extra.art);
          else
            beatQuestExArt.mon({ sp: 'Ham' }).then((o) => {
              if (o) beatQuestDewGuests.set(A.team, o);
            });
        },
        () => {
          if (A.team[1].art) beatQuestOboroParts(A.team[1].art.im);
        },
        () => {
          if (A.team[0].art) beatQuestWaterParts(A.team[0].art.im, BEAT_QUEST_RIG_UNDINE);
        },
      ],
    },
    ['B', 'G'],
    ['water', 'light', 'foe', 'floriel'],
  ),
  pose: ({ g, cap, T, wide, W, H }, x, y, h) => {
    const z = Math.min(h, wide ? H * 0.53 : W * 0.63),
      f = y - (wide ? z * 0.23 : 0),
      b = Math.sin(T / 230);
    beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_UNDINE, x - z * 0.38, f, z, { arms: [0.3, -0.98], tail: b * 0.1 });
    beatQuestOboroPose(g, cap[1].art, x + z * 0.32, f - 6, z * 0.8, -0.06, [b * 0.13, -0.12, b * 0.09]);
  },
  draw: (K, t) => {
    const { g, A, cap, T, wide, seg, rnd, mix, out, mon } = K;
    const B = beatQuestMeadow(K, '#ffeb8d4a', '#103f34b8'),
      { glow, at, alpha, drop, rip, heal, star, gleam, oval, path, lin } = B;
    const u = (a, b) => seg(t, a, b),
      e = (a, b) => out(u(a, b));
    const { C, W, H, fx, blessing, wave, camera, mist, K: shot } = beatQuestLakeFilm(K, t, ['B', 'G']);
    const b = Math.sin(T / 260),
      f = Math.cos(T / 320),
      sx = wide ? 329 : 175,
      sy = wide ? 0 : 160;
    const frame = () => {
      const guestArt = beatQuestDewGuests.get(A.team) || cap[0].art;
      const flower = (x, y, h, tilt) => beatQuestOboroPose(g, cap[1].art, x, y, h, 0.09 * b, [-0.12 * f, tilt, 0.15 * b]);
      const pearl = (x, y, r, turn) => {
        glow(x, y, 2.13 * r, '#fff589b0');
        drop(x, y, r, turn, true);
        fx('acts', 'x-bubble', x, y + r * 0.12, r * 1.42, turn, 0.73, 'lighter');
        gleam(x - r * 0.39, y - r * 0.27, -0.59, 0.66 * r);
      };
      if (t < 1700) {
        const q = e(420, 1500);
        camera(wide ? 365 : 198, wide ? 153 : 450, wide ? 1.19 + 0.1 * q : 1.02 + 0.07 * q, -0.034);
      }
      glow(sx, sy, 354, '#fff791c0');
      for (let i = 0; i < 9; i++) at(sx, -60, rnd(i + 9) - 0.46 + b * 0.035, 1, () => path('M0 0L-48 780H31Z', '#ffffbc1c'));
      for (let i = 0; i < 33; i++)
        glow(rnd(i + 3) * (wide ? 844 : 390), (rnd(i) * 900 + 900 - ((T * 0.017) % 900)) % 900, 4 + rnd(i + 8) * 11, '#fffba69a');
      const reveal = e(1950, 2650),
        pour = e(350, 1730) - e(2350, 2870),
        bow = e(2480, 3230) - e(3230, 3580),
        bounce = e(3230, 3570) - e(3580, 4300),
        arrive = e(4540, 4940);
      const ux = wide ? 235 - 92 * reveal : 90,
        uy = (wide ? 316 + 18 * reveal : 571 + 133 * reveal) + f * 4,
        uh = wide ? 258 : 210;
      const ox = wide ? 539 - 157 * reveal : 278,
        oy = (wide ? 302 + 19 * reveal : 571 + 110 * reveal) + b * 6 + bow * 25 - bounce * 20,
        oh = wide ? 224 : 181;
      const guest = beatQuestDewGuests.get(A.team);
      const gx = guest ? (wide ? 685 : 185) : ux,
        gy = guest ? (wide ? 325 : 391) : uy,
        gh = guest ? (wide ? 211 : 173) : uh;
      // 由来から渡す先まで、同じひと粒を手・花・空・胸で追う。
      if (t >= 1700 && t < 2570) {
        const q = u(1700, 2570),
          k = e(1770, 2140);
        C.cover('bgB', 1.21, -W * 0.08 * q, 0, 0.88);
        const x = W * ((wide ? 0.36 : 0.29) - 0.15 * (1 - k)),
          y = H * (wide ? 1.18 : 0.82) + 42 * (1 - k),
          h = wide ? 436 : 416;
        fx('floriel', 'ribbon', x, y - h * 0.44, h * 1.45, q * 1.87, 0.91);
        wave(x, y - h * 0.14, h, t - 1680);
        const [ax, ay] = beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_UNDINE, x, y, h, {
          rot: 0.05 + 0.27 * k,
          arms: [0.6, -0.32 - k * 1.15],
          tail: 0.27 * b,
          fin: 0.3 * f,
        })[1];
        fx('water', 'wh3', ax, ay, 290, k, 0.9, 'lighter');
        for (let i = 0; i < 6; i++) {
          const v = e(2010 + i * 48, 2540 + i * 48),
            r = 1 - i * 0.13;
          pearl(ax + v * W * (wide ? 0.39 : 0.29), ay - Math.sin(v * 2.35) * H * 0.29, 32 * r * k, v);
        }
        mist(ax, ay, 263, t - 1810, false, 11);
        return;
      }
      if (t >= 2570 && t < 3560) {
        // 花に寄る。最初は水を受けてしなり、茎が起きる勢いで朝露が離れる。
        const q = u(2570, 3560),
          press = e(2670, 3160) - e(3190, 3490),
          h = wide ? 448 : 373;
        C.cover('bgG', 1.14 + 0.14 * q, -21 * q, 28 * q, 0.94);
        const x = W * (0.45 + 0.08 * q),
          y = H * (wide ? 0.37 : 0.38) + h + 48 * press - 41 * e(3240, 3540);
        shot.light('gL', x, y - h, 314, 0.57);
        fx('floriel', 'ring', x, y - h * 0.78, wide ? 494 : 374, q * 1.2, 0.69, 'lighter');
        const [a, c] = flower(x, y, h, -0.38 * press + 0.24 * e(3260, 3500));
        const v = 1 - e(2560, 2860),
          j = e(3470, 3690);
        fx('water', 'wh0', a, c + 24, 235 * e(2640, 2950), 0.07, 0.76 * (1 - e(2850, 3220)), 'lighter');
        pearl(a - W * 0.55 * v + 91 * j, c - 36 - 137 * v - 125 * j, 31 + 24 * e(2710, 3310), 0.35 * b);
        if (t > 3110) gleam(a, c - 42, q, 110 * Math.sin(u(3110, 3550) * Math.PI));
        return;
      }
      if (t >= 3560 && t < 4250) {
        const q = u(3560, 4250),
          x = W * (0.34 + 0.32 * q),
          y = H * (0.58 - 0.16 * Math.sin(q * Math.PI));
        C.cover('bgG', 1.48, (0.21 - 0.42 * q) * W, 0);
        C.lines(0.05, 19, 0.42, 2);
        fx('floriel', 'gust1', x - 146, y + 44, 520, -0.22, 0.88, 'lighter');
        fx('floriel', 'ring', x, y, 259 + 55 * q, 2 * q, 0.77, 'lighter');
        for (let i = 0; i < 20; i++) {
          const k = (q * 1.6 + rnd(i)) % 1;
          const dx = x - k * W * 0.78,
            dy = y + Math.sin(k * 6 + i * 2) * k * 154;
          fx('floriel', i % 2 ? 'leaf9' : 'leaf11', dx, dy, 13 + 30 * k, k * 7 + i, 1 - k);
          star(dx + 16, dy + 25, 9 * (1 - k), '#fff994', k);
        }
        pearl(x, y, 77 + 13 * Math.sin(q * 3), 0.92 - 0.88 * q);
        return;
      }
      if (t >= 4250 && t < 5160 && guestArt) {
        const x = W * (wide ? 0.56 : 0.5),
          h = wide ? 291 : 282,
          y = H * 0.5 + h * 0.46;
        const q = e(4250, 4540),
          v = u(4540, 5160),
          jump = Math.sin(v * Math.PI);
        C.cover('bgG', 1.21, 31, 18, 0.95);
        glow(x, y - h * 0.4, 355, '#fff8bc94');
        fx('floriel', 'ring', x, y - h * 0.5, h * (1.2 + v * 0.64), v, 0.48 + 0.48 * jump, 'lighter');
        wave(x, y, h * 1.39, t - 4520);
        fx('water', 'wh0', x, y - h * 0.08, h * 1.36, -0.07, jump, 'lighter');
        mon(guestArt, x, y - jump * 28, h, { flip: true, rot: 0.22 * (1 - q) - 0.09 * jump });
        const cy = y - h * 0.33;
        pearl(x - W * 0.68 * (1 - q), cy - h * 0.54 * (1 - q), 44 * (1 - e(4530, 4720)), -0.22);
        if (v) gleam(x, cy, v, 196 * (1 - v));
        blessing(x, y - 25 * jump, h, t - 4520);
        mist(x, cy, 246, t - 4540, false, 12);
        return;
      }
      if (t >= 5160) {
        const q = e(5160, 5970),
          gold = e(5960, 6990);
        camera(mix(gx, W * 0.5, q), mix(gy - gh * 0.54, H * 0.5, q), 1.39 - 0.4 * q, -0.05 * (1 - q));
        C.cover('bgG', 1.23, 0, 0, 0.73 - 0.49 * gold);
        for (let i = 0; i < 8; i++) {
          const x = i % 2 ? W - rnd(i + 3) * W * 0.24 : rnd(i + 2) * W * 0.2,
            y = H + 110 - ((T * 0.12 + i * 167) % (H + 215));
          fx('floriel', i % 3 ? 'leaf11' : 'leaf9', x, y, 26 + rnd(i) * 39, i + T * 0.003, 0.94);
        }
      }
      const actors = [[gx, gy, gh, 4540], [ox, oy, oh, 5320], ...(guest ? [[ux, uy, uh, 5790]] : [])];
      for (const [x, y, h, start] of actors) {
        const r = e(start, start + 520);
        if (guest && start === 4540 && !reveal) continue;
        oval(x, y + 8, h * 0.43, h * 0.065, '#0b251d59');
        if (r > 0) {
          const k = t - start;
          fx('floriel', 'ring', x, y - h * 0.5, h * 1.3 * r, k * 0.0014, 0.65, 'lighter');
          wave(x, y, h * 1.3, k);
          fx('foe', 'x-riseG', x, y - h * 0.48, h * 1.43, 0, 0.76 * r, 'lighter');
          glow(x, y - h * 0.35, h * 0.81 * r, '#caff75c9');
          rip(x, y + 6, Math.min(h * 0.54, wide ? 122 : 75) * r, '#f0ff95');
        }
      }
      rip(ux, uy + 2, 84 + 5 * f);
      const hand = beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_UNDINE, ux, uy - 36 * Math.sin(e(5750, 6420) * Math.PI), uh, {
        rot: 0.11 * pour,
        arms: [0.33, -0.48 - pour * 0.85 - 0.31 * arrive],
        tail: 0.13 * b,
        fin: 0.19 * f,
      })[1];
      const tip = beatQuestOboroPose(g, cap[1].art, ox, oy - 21 * Math.sin(e(5310, 5900) * Math.PI), oh, -0.07 * pour + 0.07 * f, [
        0.085 * b - 0.13 * pour,
        -0.35 * bow + 0.35 * bounce + 0.09 * f,
        0.09 * f + 0.07 * bow,
      ]);
      if (guest && reveal > 0)
        alpha(reveal, () =>
          mon(guest, gx, gy + (1 - reveal) * 55 - 22 * Math.sin(arrive * Math.PI) + 3 * b, gh, { flip: true, rot: 0.12 * (1 - arrive) }),
        );
      // 水は手から中央の花へ。最後のひと粒だけが花弁の先に残る。
      for (let i = 0; i < 13; i++) {
        const p = (t - 630 - i * 118) / 720;
        if (p < 0 || p > 1) continue;
        const x = mix(hand[0], tip[0], p),
          y = mix(hand[1], tip[1], p) - p * (1 - p) * 245;
        drop(x, y, 5 + 4 * Math.sin(p * Math.PI), -1.4 + p * 2.3);
      }

      if (t >= 1320 && t < 1700) pearl(tip[0], tip[1] - 9, 13 * e(1320, 1630), 0.18 * f);
      if (t >= 5160) {
        for (const [x, y, h, start] of actors) {
          const ms = t - start;
          if (ms < 0) continue;
          blessing(x, y + 0.09 * h, h * 0.91, ms);
          const r = e(start, start + 450),
            k = e(6010, 6610);
          at(x, y - h * 0.052, -0.1, 1, () => fx('water', 'wb1', 0, 0, h * 1.31 * r, t * 0.004, 0.61, 'lighter'), 0.25);
          if (k > 0) {
            at(
              x,
              y - h * (start === 5320 ? 0.47 : 0.31),
              -0.17,
              1,
              () => fx('light', 'yb1', 0, 0, h * 1.36 * k, t * 0.002, 0.82, 'lighter'),
              0.3,
            );
            for (let i = 0; i < 5; i++) {
              const v = (T / 1160 + i / 5) % 1;
              const dx = x + (i % 2 ? 1 : -1) * (0.42 + 0.1 * Math.cos(v * 4 + i)) * h;
              const dy = y - v * h * 1.07;
              fx('foe', 'x-plus', dx, dy, 20 * Math.sin(v * Math.PI) * k);
              star(dx - 12, dy + 16, 7 * Math.sin(v * Math.PI) * k, '#fff8a6', v);
            }
          }
        }
      }
    };
    frame();
    g.restore();
  },
});
