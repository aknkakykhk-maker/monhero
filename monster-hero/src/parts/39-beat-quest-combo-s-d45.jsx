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
  num: (t, wide) => [0.5, wide ? 0.18 : 0.12],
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
  stage: {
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
    const { body } = beatQuestStageKit(K);
    const w = wide ? 844 : 390,
      h = wide ? 390 : 844;
    const u = (a, b) => seg(t, a, b),
      e = (a, b) => out(u(a, b)),
      b = Math.sin(T / 315),
      f = Math.cos(T / 260);
    const invite = e(220, 1300),
      grow = e(1530, 2870),
      rush = u(3120, 3840),
      recoil = e(3940, 4650);
    const strain = e(3780, 4140) - e(4340, 4700),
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
    glow(rootX, zy - 116, wide ? 280 : 200, '#d6fb70a1');
    for (let i = 0; i < 119; i++) {
      const y = ((T * (0.41 + rnd(i + 11) * 0.22) + rnd(i) * 904) % (h + 60)) - 32,
        x = (rnd(i + 4) * 990 + w - y * 0.29) % (w + 30);
      if (grow && y > rootY && x > rootX - 251 * grow && x < rootX + 193 * grow) continue;
      line(x, y, x - 7, y + 23, '#c3ecff85', 0.4 + rnd(i + 7) * 1.2);
    }
    for (let i = 0; i < 8; i++) rip(w * rnd(i + 42), zy - 17 + rnd(i + 9) * 56, 15 + 18 * rnd(i), '#9fdfff77');
    for (const [x, y, z] of [
      [ex, ey, eh],
      [zx, zy, zh],
      [ox, oy, oh],
    ])
      oval(x, y + 4, z * 0.45, z * 0.062, '#03122591');
    // 敵は体ごと踏み込み、その勢いを押し返される。
    at(ex, ey - eh / 2, -0.48 * move + 0.28 * (strike - rest), 1, () => mon(A.foe, 0, eh / 2, eh));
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
    if (t < 1920) drop(tip[0], tip[1] - 6, 11 * invite * (1 - e(1330, 1840)), b * 0.2);
    const sprout = 0.17 * invite + 0.83 * grow;
    if (sprout > 0) {
      const leaf = (len, wd, a, flex) => beatQuestCanopy(B, rootX, rootY, sprout * len, sprout * wd, a, flex * sprout, wet);
      leaf(wide ? 260 : 206, 94, -2.99 - 0.08 * b, -23 - strain * 23);
      leaf(wide ? 211 : 167, 78, -2.84, 0.03 * b + 13);
      leaf(wide ? 193 : 118, 79, wide ? -0.16 : -0.51, 14 + strain * 31);
      const angle = (wide ? 0.19 : -1.37) + (wide ? 0.11 : -0.17) * strain - (wide ? 0.3 : -0.24) * snap;
      const guard = leaf(wide ? 229 : 153, 74, angle, (wide ? 21 : -11) + (wide ? 31 : -26) * strain - (wide ? 33 : -17) * snap);
      const [gx, gy] = guard;
      if (t >= 3780 && t < 4420)
        alpha(1 - u(3780, 4420), () => {
          burst(gx, gy, 83 + 42 * strain, '#e1cc56', '#ffffce', 10);
          for (let i = 0; i < 12; i++) drop(gx + (rnd(i) - 0.52) * 118 * strain, gy - strain * rnd(i + 2) * 97, 3 + (i % 5), i);
        });
      // 枝が跳ね戻ってから、先端の水と若葉だけを飛ばす。
      if (t > 4550 && t < 5490)
        for (let i = 0; i < 16; i++) {
          const p = u(4550 + i * 12, 5180 + i * 12);
          if (p <= 0 || p >= 1) continue;
          const x = mix(gx, ex, p) + Math.sin(p * Math.PI) * (wide ? 0 : 72) + 13 * Math.cos(i * 5);
          const y = mix(gy, ey - 0.55 * eh, p) - Math.sin(p * Math.PI) * (wide ? 30 : 0) + 18 * Math.sin(i * 5);
          if (i % 3 === 0) beatQuestCanopy(B, x, y, 55 + i, 28, wide ? p - 0.26 : -1.86 - 0.3 * p, 3, 0);
          else {
            glow(x, y, 19, '#bfffc9');
            drop(x, y, 6 + (i % 5), wide ? -1.5 : -0.3);
          }
        }
      if (t > 5180 && t < 6100)
        alpha(1 - u(5180, 6100), () => {
          const cx = ex - 22,
            cy = ey - eh * 0.52;
          burst(cx, cy, 117 * (0.58 + strike), '#57c83c', '#fcffc1', 13);
          gleam(cx, cy, -0.43, 146);
          for (let i = 0; i < 16; i++) {
            const p = u(5180, 6100),
              a = i * 2.4,
              x = cx + Math.cos(a) * p * 154,
              y = cy + Math.sin(a) * p * 141 + p * p * 93;
            if (i % 2) drop(x, y, 8, a);
            else beatQuestCanopy(B, x, y, 32, 18, a + 3 * p, 2, 0);
          }
        });
      if (rest) for (let i = 0; i < 6; i++) star(rootX - 161 + i * 55, rootY - 34 + Math.sin(i + f) * 14, rest * (4 + 3 * b), '#fcffb4');
    }
    g.restore();
  },
});
