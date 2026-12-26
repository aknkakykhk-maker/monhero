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
  stage: {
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
    const b = Math.sin(T / 260),
      f = Math.cos(T / 320),
      sx = wide ? 329 : 175,
      sy = wide ? 0 : 160;
    glow(sx, sy, 354, '#fff791c0');
    for (let i = 0; i < 9; i++) at(sx, -60, rnd(i + 9) - 0.46 + b * 0.035, 1, () => path('M0 0L-48 780H31Z', '#ffffbc1c'));
    for (let i = 0; i < 33; i++)
      glow(rnd(i + 3) * (wide ? 844 : 390), (rnd(i) * 900 + 900 - ((T * 0.017) % 900)) % 900, 4 + rnd(i + 8) * 11, '#fffba69a');
    const reveal = e(1950, 2650),
      pour = e(350, 1730) - e(2350, 2870),
      bow = e(2480, 3230) - e(3230, 3580),
      bounce = e(3230, 3570) - e(3580, 4300),
      send = u(3480, 4540),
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
    const actors = [[gx, gy, gh, 4540], [ox, oy, oh, 5320], ...(guest ? [[ux, uy, uh, 5790]] : [])];
    for (const [x, y, h, start] of actors) {
      const r = e(start, start + 520);
      if (guest && start === 4540 && !reveal) continue;
      oval(x, y + 8, h * 0.43, h * 0.065, '#0b251d59');
      if (r > 0) {
        glow(x, y - h * 0.35, h * 0.81 * r, '#caff75c9');
        rip(x, y + 6, Math.min(h * 0.54, wide ? 122 : 75) * r, '#f0ff95');
      }
    }
    rip(ux, uy + 2, 84 + 5 * f);
    const hand = beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_UNDINE, ux, uy, uh, {
      rot: 0.11 * pour,
      arms: [0.33, -0.48 - pour * 0.85 - 0.31 * arrive],
      tail: 0.13 * b,
      fin: 0.19 * f,
    })[1];
    const tip = beatQuestOboroPose(g, cap[1].art, ox, oy, oh, -0.07 * pour + 0.07 * f, [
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
    if (t >= 1350 && t < 4850) {
      const p = send,
        fade = 1 - e(4540, 4850),
        height = wide ? 48 : 52;
      const dst = [gx + (wide ? -22 : 18), gy - gh * 0.35],
        orig = [wide ? 437 : 298, wide ? 106 : 483];
      const lift = u(3480, 3670);
      const curve = (q) => [
        mix(mix(tip[0], orig[0], lift), dst[0], q),
        mix(mix(tip[1], orig[1], lift), dst[1], q) - 4 * q * (1 - q) * height,
      ];
      const [x, y] = curve(p),
        z = (9 + 14 * e(1390, 2860) + Math.sin(p * Math.PI) * 20 - 11 * e(4190, 4540)) * fade;
      if (send > 0)
        alpha(fade, () => {
          for (let i = 0; i < 25; i++) {
            const q = p - i * 0.016;
            if (q <= 0) break;
            const [a, b] = curve(q);
            glow(a, b, 24 - i * 0.75, '#c4ff9c6e');
            star(a, b + rnd(i + 4) * 23 - 9, 3 + rnd(i) * 6, '#ffffbb', q * 4);
          }
        });
      glow(x, y, z * 2, '#fffe9fd1');
      drop(x, y - z * 0.46, z, -0.32 + send * 0.35, true);
      star(x - z * 0.42, y - z * 0.48, z * 0.32);
    }
    if (t > 4540) {
      const q = u(4540, 5160);
      alpha(1 - q, () => gleam(gx, gy - gh * 0.35, 0.08, gh * (0.3 + q)));
      for (const [x, y, h, start] of actors) {
        if (t < start - 320) continue;
        const r = e(start, start + 580),
          z = Math.min(h * 0.49, wide ? 121 : 86) * r;
        if (start > 4540) {
          const q = u(start - 320, start + 380);
          star(mix(gx, x, q), mix(gy, y, q) - q * (1 - q) * 330, 19 * (1 - q));
        }
        if (t < start) continue;
        at(x, y - h * 0.27 + b * 4, 0, z, () =>
          path(
            'M-1 -.32 C-1 .27 .77 .38 1 -.12 Q.67 .45 -.69 .42 -1 -.32',
            lin(-1, 0, 1, 0, '#9aff74ac', '#faffc58c', '#a0ffc7ad'),
            '#ffffc8',
            0.016,
          ),
        );
        for (let i = 0; i < 5; i++) {
          const p = ((t - start) / 1230 + i / 5) % 1;
          const a = x + h * (i % 2 ? -0.39 : 0.4) + 10 * Math.sin(p * 5 + i);
          heal(a, y - p * h, h * 0.053 * r * Math.sin(p * Math.PI));
          if (t > 5700) drop(x + (rnd(i) * 0.7 - 0.35) * h, y - h * (1.34 - 0.55 * p), 7 * Math.sin(p * Math.PI), 0.1, true);
          if (t > 6200) glow(a, y - h * 0.14, h * 0.04, '#fff973ab', 5 + 4 * f);
        }
      }
    }
    g.restore();
  },
});
