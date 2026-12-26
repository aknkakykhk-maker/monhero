// 雪の畑。手が背に触れるまで雪だるまを動かさない。
const BEAT_QUEST_SCENE_D59 = Object.freeze({
  flow: [[0, 530, 0], [530, 1180, 1], [1180, 1750, 2], 'N', [1750, 6750], [6750, 7240, 3]],
  again: [1840, 6860],
  key: [3910, 5890],
  hits: [5410],
  num: (t, wide) => [wide ? 0.35 : 0.5, t < 6270 ? (wide ? 0.185 : 0.12) : -2],
  se: [
    [40, 'mb-p-frost-wind', -6],
    [590, 'mb-p-thud', -5],
    [1070, 'mb-p-drip', -5],
    [1530, 'mb-p-glint', -4],
    [2140, 'mb-p-petals', -4],
    [2490, 'mb-p-stream', -4],
    [2930, 'mb-p-ice-in', -3],
    [3370, 'mb-p-ice-spike', -1],
    [3890, 'mb-p-windup', -4],
    [4220, 'mb-p-thud', -3],
    [4490, 'mb-p-wave', -2],
    [5050, 'mb-p-windup', -3],
    [5410, 'bt2-b-strike', 2],
    [5418, 'low-3', 1],
    [5480, 'mb-p-ice-break', -2],
    [5990, 'mb-p-ripple', -4],
    [6390, 'mb-p-bell', -5],
  ],
  stage: {
    tex: ['Spooky-im'],
    team: [[], []],
    foe: [],
    make: (Q) => (Q.team[1].art ? beatQuestFloatArt(Q, 1, 'Spooky', ['im']) : { 'Spooky-im': () => null }),
    warm: (_, A) => [
      () => {
        if (A.team[0].art) beatQuestWaterParts(A.team[0].art.im, BEAT_QUEST_RIG_SNEGUROCHKA);
      },
    ],
  },
  pose: ({ mon, cap, H, W, wide }, x, y, h) => {
    const z = Math.min(h, wide ? H * 0.55 : W * 0.67),
      f = y - (wide ? z * 0.23 : 0);
    mon(cap[0].art, x - z * 0.29, f, z);
    mon(cap[1].art, x + z * 0.25, f, z * 0.86);
  },
  draw: (K, t) => {
    const { A, g, cap, T, wide, rnd, seg, mix, out, mon } = K;
    const B = beatQuestMeadow(K, '#211054af', '#2354aeca'),
      { oval, at, alpha, star, lin, rect, glow, path, line, rad, burst, gleam } = B;
    const { float, hat } = beatQuestFloatKit({ ...K, X: A.stage });
    const w = wide ? 844 : 390,
      h = wide ? 390 : 844;
    const u = (a, b) => seg(t, a, b),
      e = (a, b) => out(u(a, b)),
      f = Math.sin(T / 330),
      b = Math.cos(T / 246);
    const build = e(510, 1100),
      dress = e(1520, 2210),
      reveal = e(2220, 2840),
      freeze = e(2870, 3440),
      reach = e(3660, 4200),
      push = e(4210, 4600),
      release = e(4630, 5180);
    const slide = u(4410, 5380),
      hit = e(5410, 5630),
      settle = e(5810, 6700),
      rush = slide * slide * (3 - 2 * slide),
      power = e(5060, 5410) - settle;
    const snowline = wide ? 245 : 491;
    rect(0, snowline, w, h - snowline, lin(0, snowline, 0, h, '#efffff', '#859cdb', '#e6fcff'));
    for (let i = 0; i < 14; i++) {
      const x = (i - 5) * 96;
      path('M' + (w / 2 + x * 0.34) + ' ' + snowline + ' L' + (w / 2 + x) + ' ' + h + ' l28 0Z', '#334eab37');
    }
    for (let i = 0; i < w / 44 + 1; i++) {
      const x = i * 44;
      rect(x, snowline - 35, 11, 41, lin(x, 0, x + 11, 0, '#885357', '#39264b'));
      oval(x + 5, snowline - 35, 7, 4, '#fff');
    }
    rect(0, snowline - 21, w, 11, '#583849');
    rect(0, snowline - 21, w, 4, '#f0ffff');
    for (let i = 0; i < 82; i++) {
      const r = 1 + rnd(i + 7) * 2;
      oval(rnd(i + 8) * w + f * 6, (rnd(i + 1) * h + T * (0.016 + 0.011 * r)) % h, r, r, '#ffffffcb');
    }
    function snowball(x, y, z) {
      glow(x, y, z * 1.22, '#b3faffb0');
      oval(x, y, z, z, rad(x - z * 0.34, y - z * 0.48, z * 1.46, '#fff', '#f7ffff', '#b8e2ff', '#627ecb'), '#ccfaff', 1.6);
      for (let i = 0; i < 21; i++) {
        const a = i * 2.4,
          l = z * rnd(i + 99) * 0.94;
        oval(x + l * Math.cos(a), y + l * Math.sin(a), 1, 1.3, i % 3 ? '#ffffffa6' : '#8ac9fa70');
      }
    }
    function scarf(x, y, a, z) {
      at(x, y, a, z, () => {
        const band = lin(0, -14, 3, 44, '#9a092d', '#ff2c35', '#e51129', '#8d0737');
        path('M-40 2Q-80 -20 -123 -3 T-202 -12L-214 8Q-182 43 -129 25 T-49 24Z', band, '#820e37', 1.4);
        path('M-186 -4q-4 8 -11 23l-5 -3q9 -12 10 -23Z M-177 -2q-4 13 -10 24l-5 -2q10 -19 9 -23Z', '#ffdc64');
        for (let i = 0; i < 8; i++) line(-202 - i * 1.6, -12 + i * 3, -215 - i * 1.2, -19 + i * 3, i % 2 ? '#ff3223' : '#ae0023', 2);
        path('M-65 0Q-71 -12 -58 -11Q0 11 55 -10Q69 -11 63 2L60 15Q-1 41 -63 13Z', band, '#7c1740', 1.5);
        path('M-49 -5Q-2 12 51 -5M-58 10 Q-12 28 13 20', null, '#ff8a68', 2);
        for (let i = -4; i < 5; i++) path('M' + i * 13 + ' ' + (12 - i * i * 0.52) + 'l3 -4l3 4l-3 4Z', '#ffd76a');
      });
    }
    // 縦は敵を奥、雪だるまを手前に置き、斜め上へ飛び出す。
    const foeX = (wide ? 700 : 200) + hit * (wide ? 30 : 10) - settle * 12,
      foeY = (wide ? 334 : 379) - hit * 17 + settle * 14,
      foeH = wide ? 218 : 181;
    const sy = wide ? 336 : 724,
      sh = wide ? 211 : 173;
    const sp0 = wide ? 339 - 119 * reveal : 139 - 35 * reveal;
    const spx = sp0 + reach * 18 + push * 19 - release * 19,
      spy = sy + f * (1 - reach) * 4;
    const z = wide ? 0.86 : 0.68,
      startX = sp0 + 18 + sh * 0.25 + z * 82 + 9,
      startY = sy - sh * 0.425 - z * 30;
    const sx = wide ? 142 - 56 * reveal : 62,
      sy0 = wide ? 318 : 516 + 27 * reveal - 181 * e(3800, 4960) + 130 * settle;
    const mx = mix(startX + (push - release * 0.1) * 22, wide ? 524 : 172, rush) - hit * 21 + settle * (wide ? 4 : 98);
    const my = mix(startY, wide ? 218 : 424, rush) - Math.sin(rush * Math.PI) * 28 + settle * (wide ? 3 : 122);
    const hand = beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_SNEGUROCHKA, sx, sy0 + b * 4, wide ? 246 : 176, {
      rot: 0.06,
      arms: [0.09, -0.38 - 0.76 * build + 0.14 * f + 0.72 * settle],
      tail: 0.12 * f,
      fin: 0.14 * b,
    })[1];
    if (reveal > 0)
      alpha(reveal, () => {
        oval(foeX, foeY, 102, 13, '#1733776b');
        mon(A.foe, foeX, foeY, foeH, { rot: 0.08 * freeze + 0.27 * hit - 0.2 * settle });
        for (let i = -4; i <= 4; i++) beatQuestLakeIce(B, foeX + 20 * i, foeY + 8, 38, (47 + 41 * rnd(i + 6)) * freeze, i * 0.12);
      });
    if (t > 600 && t < 3520)
      for (let i = 0; i < 36; i++) {
        const dst = t < 2230 ? [mx, my - 78] : [foeX, foeY],
          q = (t - (t < 2230 ? 610 : 2230) - i * 19) / 775;
        if (q < 0 || q > 1) continue;
        star(
          mix(hand[0], dst[0], q),
          mix(hand[1], dst[1], q) - q * (1 - q) * 311 + 7 * Math.sin(i * 2),
          3 + rnd(i + 9) * 7,
          '#e5ffff',
          q * 3,
        );
      }
    oval(spx, sy + 5, sh * 0.31, 9, '#39267552');
    // 手は肩の周りの弧をたどる。押すぶんは体ごと踏み込む。
    const a = 1.11 - 1.12 * reach + 1.02 * release;
    const R = [612 + 159 * Math.cos(a), 588 + 134 * Math.sin(a), 0.23 * reach];
    if (slide > 0 && t < 5650)
      alpha(1 - hit, () => {
        for (let i = 0; i < 17; i++) {
          const p = slide * rnd(i + 11),
            x = mix(startX, mx, p),
            y = mix(startY, my, p) + 53 * rnd(i);
          gleam(x, y, wide ? -0.075 : -1.62, 25 + 62 * rnd(i + 3), '#c7fcff');
        }
      });
    if (build > 0) {
      oval(mx, sy + 2, 76 * build, 10, '#24539b65');
      const rot = wide ? 0.17 * rush - 0.12 * settle : -0.2 * rush + 0.17 * settle;
      at(mx, my + (1 - build) * 77, rot, z * build, () => {
        snowball(0, 30, 82);
        const brim = () => hat('Spooky', 0, -88 - (1 - e(990, 1530)) * 62, 225, { rot: -0.06 + 0.08 * b, a: e(990, 1240) });
        if (cap[1].art) brim();
        snowball(0, -59, 64);
        for (let i = -1; i <= 1; i += 2) {
          oval(i * 25, -53, 10, 15, '#0a383d');
          oval(i * 25 - 2, -57, 3, 5, '#e4ffff');
          oval(i * 40, -39, 7, 3, '#ffa8a3');
        }
        path('M-16 -34Q-9 -24 0 -34Q8 -23 16 -34', null, '#163040', 3.5);
        for (let i = 0; i < 3; i++) oval(3, 32 + i * 23, 6, 6, rad(0, 27 + i * 23, 8, '#5290ac', '#113342'));
        if (cap[1].art) {
          g.save();
          g.clip(new Path2D('M-140 -215H140V-98L59 -92Q0 -105 -62 -86L-140 -94Z'));
          brim();
          g.restore();
        }
        if (dress > 0) alpha(dress, () => scarf(0, -15 - 42 * (1 - dress), -0.07 + 0.08 * f, 0.88));
        // 雪のこぶしは枝の先につけたまま振る。
        at(57, 38, 0.84 - (wide ? 1.22 : 2.27) * power, 1, () => {
          line(0, 0, 87, 0, '#593236', 12);
          line(0, -2, 87, -2, '#b07455', 5);
          snowball(87, 0, 27 + 20 * power);
        });
        snowball(-28 - 37 * release, 82 - 39 * release, 23);
      });
    }
    if (cap[1].art)
      float('Spooky', spx, spy, sh, { R, L: [243 - 32 * reach, 710 - 72 * push + 30 * f, -0.2], nod: 0.028 * b, tail: 0, hatQ: 0 });
    if (t > 4150 && t < 4590) star(spx + sh * 0.29, sy - sh * 0.425, 13 * Math.sin(Math.PI * u(4150, 4590)), '#fff898');
    if (t >= 5410 && t < 6370) {
      const q = u(5410, 6370),
        x = wide ? 655 : 205,
        y = wide ? 242 : 349;
      alpha(1 - q, () => {
        burst(x, y, 89 + 92 * q, '#ff7820', '#fff585');
        gleam(x, y, -0.19, 141, '#ffffff');
        for (let i = 0; i < 31; i++) {
          const a = i * 2.4,
            d = 30 + q * (133 + rnd(i) * 86);
          oval(x + Math.cos(a) * d, y + Math.sin(a) * d + q * q * 61, 3 + (i % 5), 3 + (i % 5), '#ecffff', '#a9d9ff');
        }
      });
    }
    g.restore();
  },
});
