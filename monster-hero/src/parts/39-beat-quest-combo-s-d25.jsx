// d25 師弟が重ねた手から波を起こす。敵を横からすくい上げ、凍った冠から橋へ。
// この組と、水・雪を使う続きの組の描画。座標は横844×390、縦390×844。
const beatQuestLakeBrush = (g) => {
  const TAU = Math.PI * 2;
  let s = 135;
  function r() {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  }
  function at(x, y, a, z, cb, b = z) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(z, b);
    cb();
    g.restore();
  }
  function alpha(a, cb) {
    g.save();
    g.globalAlpha *= a;
    cb();
    g.restore();
  }
  function grad(q, c) {
    c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v));
    return q;
  }
  function lin(x, y, u, v, ...c) {
    return grad(g.createLinearGradient(x, y, u, v), c);
  }
  function rad(x, y, R, ...c) {
    return grad(g.createRadialGradient(x, y, 0, x, y, R), c);
  }
  function paint(path, f, l, w = 1) {
    if (f) {
      g.fillStyle = f;
      g.fill(path);
    }
    if (l) {
      g.strokeStyle = l;
      g.lineWidth = w;
      g.stroke(path);
    }
  }
  function path(d, ...rest) {
    paint(new Path2D(d), ...rest);
  }
  function line(x, y, u, v, c, w) {
    path('M' + x + ' ' + y + 'L' + u + ' ' + v, null, c, w);
  }
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function oval(x, y, w, h, ...rest) {
    let p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, TAU);
    paint(p, ...rest);
  }
  function glow(x, y, R, c, q = 1) {
    at(x, y, 0, R, () => rect(-1, -1, 2, 2, rad(0, 0, 1, c, c.slice(0, 7) + '00')), R * q);
  }
  function star(x, y, z, c = '#fffecd', a = 0) {
    glow(x, y, z * 1.8, c + '66');
    at(x, y, a, z, () => path('M0 -1 Q.06 -.07 .75 0 Q.07 .06 0 1 Q-.06 .07 -.75 0 Q-.07 -.06 0 -1', c));
  }
  function gleam(x, y, a, z, c = '#fffdc4') {
    at(x, y, a, z, () => {
      path('M-1 0Q-.01 -.027 1 0Q.01 .028 -1 0', c);
      star(0, 0, 0.1);
    });
  }
  function burst(x, y, R, c = '#ff922a', b = '#fff9a0', n = 14) {
    glow(x, y, R, c + 'ba');
    at(x, y, 0.2, R, () => {
      for (let i = 0; i < n; i++)
        at(0, 0, ((i + r() * 0.45) * TAU) / n, 0.52 + r() * 0.68, () => {
          path('M0 -.03L1 0L.28 .044L.21 .14L0 .1Z', c);
          path('M0 -.016L.8 .002L.17 .065L.11 .14L0 .09Z', b);
        });
      glow(0, 0, 0.44, '#ffffff');
      star(0, 0, 0.42, '#ffffff', 0.25);
    });
  }
  function rip(x, y, w, c = '#b1ffff') {
    at(x, y, 0, w, () => {
      for (let i = 0; i < 4; i++) {
        let t = 0.45 + i * 0.21;
        let p = new Path2D();
        p.ellipse(0, 0, t, t * 0.17, 0, i * 1.3, i * 1.3 + 4.8);
        paint(p, null, c, 0.016 - i * 0.003);
      }
    });
  }
  function drop(x, y, z, a = 0, green = false) {
    at(x, y, a, z, () => {
      const d = 'M0 -1.24 C-.15 -.54 -1.14 .1 -.65 .8 C-.3 1.28 .48 1.12 .68 .73 C1.04 .1 .18 -.52 0 -1.24Z';
      path(
        d,
        rad(-0.12, 0.6, 1.6, ...(green ? ['#ffffcc', '#42ffce', '#048ac5', '#6eeeff'] : ['#dfffff', '#24dfff', '#006fd2', '#d0ffff'])),
        '#deffff',
        0.046,
      );
      path('M-.54 .27 Q-.48 -.05 -.12 -.42 Q-.31 .13 -.35 .26 Q-.51 .49 -.54 .27', '#fff');
      oval(0.45, 0.55, 0.08, 0.1, '#fff');
      path('M-.47 .72 Q-.15 1 .35 .81Q-.16 1.18 -.47 .72', '#fff');
    });
  }
  function heal(x, y, z) {
    at(x, y, 0, z, () => {
      glow(0, 0, 2.8, '#68ff8bbd');
      path('M-.32 -1H.32V-.32H1V.32H.32V1H-.32V.32H-1V-.32H-.32Z', lin(0, -1, 0, 1, '#ffffed', '#beff6e', '#41fca3'), '#ffffff', 0.09);
    });
  }
  return { at, alpha, lin, rad, path, line, rect, oval, glow, star, gleam, burst, rip, drop, heal };
};

// 遠景と水面は先に焼いておく。降る雪と波紋は手前だけ動かす。
const beatQuestLakeStage = (night = false) => ({
  tex: ['lake'],
  team: [[], []],
  foe: [],
  warm: (X, A) =>
    A.team.flatMap(({ sp, art }) => {
      const rig = sp === 'Undine' ? BEAT_QUEST_RIG_UNDINE : sp === 'Snegurochka' ? BEAT_QUEST_RIG_SNEGUROCHKA : null;
      return art && rig ? [() => beatQuestWaterParts(art.im, rig)] : [];
    }),
  make: ({ make, hs }) => ({
    lake: () =>
      make(1280, 1040, (g, w, h) => {
        const { rect, lin, path, glow, line, oval, star } = beatQuestLakeBrush(g);
        rect(0, 0, w, h, lin(0, 0, 0, 620, ...(night ? ['#140937', '#47247d', '#ec8bb1'] : ['#102660', '#358bdf', '#e7faff'])));
        glow(692, 452, 282, night ? '#ffacb791' : '#bffaff');
        oval(692, 442, 80, 80, lin(0, 362, 0, 522, '#fffefa', night ? '#ffced0' : '#c7f7ff'));
        for (let j = 0; j < 3; j++) {
          let d = 'M0 640';
          for (let i = 0; i <= 160; i++) {
            const y = 432 + j * 54 + 50 * Math.sin(i * 0.08 + j * 2) + 32 * Math.sin(i * 0.18) + 18 * hs(i + j * 45);
            d += 'L' + i * 8 + ' ' + y;
          }
          path(
            d + 'L1280 640Z',
            lin(
              0,
              343,
              0,
              622,
              night ? ['#9f5f9c', '#594680', '#342360'][j] : ['#7cb5e6', '#4282b6', '#285d9c'][j],
              night ? '#614071' : '#96d4dd',
            ),
          );
        }
        rect(0, 619, w, 421, lin(0, 619, 0, h, ...(night ? ['#ba6e9e', '#602b74', '#120d44'] : ['#71ddff', '#065fab', '#0b1755'])));
        for (let i = 1; i < 670; i++) {
          const x = w * hs(i),
            y = 620 + hs(i * 7) * 420;
          line(x, y, x + 5 + hs(i * 5) * 64, y, Math.abs(x - 684) < 87 ? '#fffbdc94' : '#b9edff47', 0.6 + hs(i * 3) * 2.2);
          if (i < 89) star(x, hs(i * 4) * 435, 1 + hs(i + 6) * 4);
        }
      }),
  }),
});
const beatQuestLakeFrame = (K) => {
  const { g, W, H, wide, A } = K,
    w = wide ? 844 : 390,
    h = wide ? 390 : 844;
  g.save();
  g.translate(W / 2, H / 2);
  const z = Math.min(W / w, H / h);
  g.scale(z, z);
  g.translate(-w / 2, -h / 2);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const bg = A.stage.tex('lake'),
    k = Math.max(1, W / z / 1280, H / z / 1040);
  if (bg) g.drawImage(bg, w / 2 - 640 * k, h / 2 - 520 * k, 1280 * k, 1040 * k);
  return beatQuestLakeBrush(g);
};

// ひびを通った光を、後ろの景色が透ける氷の中に反射させる。
const beatQuestLakeIce = (B, x, y, w, h, angle) => {
  if (h < 1) return;
  const { at, path, line, lin, star } = B;
  at(x, y, angle, 1, () => {
    const d = 'M' + -w * 0.46 + ' 2 Q' + -w * 0.6 + ' ' + -h * 0.62 + ' 0 ' + -h + ' Q' + w * 0.63 + ' ' + -h * 0.6 + ' ' + w * 0.4 + ' 0Z';
    path(d, lin(-w * 0.46, -h, w * 0.28, 0, '#ffffffee', '#85eaff8a', '#077bd49f', '#0631adbc'), '#baffff', 1.6);
    at(
      0,
      0,
      0,
      w,
      () => {
        path('M0 -1L-.19 -.55L.36 -.22Q.28 -.63 0 -1', '#ddffff80');
        path('M0 -1Q-.38 -.58 -.38 -.21L-.17 -.52Z', '#e9ffff99');
        path('M-.38 -.11L-.05 -.45L.31 -.26L-.09 -.29Z', '#73ddff93');
        path('M-.2 -.72L-.1 -.55L-.22 -.48L.06 -.32L-.12 -.48L.02 -.55Z', '#fff');
        path('M-.17 -.55L.23 -.64L.03 -.56L.28 -.46Z', '#cbffff');
        path('M.29 -.38L.2 -.23L.34 -.18L.04 -.07L.29 -.18L.15 -.23Z', '#f0ffff');
      },
      h,
    );
    line(-w * 0.2, -h * 0.65, -w * 0.37, -h * 0.22, '#ecffffbf', 1.7);
    star(-w * 0.21, -h * 0.63, Math.min(w * 0.12, h * 0.09), '#eaffff');
  });
};
// この5組のカットで実際に使う絵だけを先読みする。
const beatQuestLakeCutStage = (stage, inks, sheets, color = 'B', glass = false) => {
  const what = glass ? ['star', 'glass'] : ['star'];
  const names = inks.flatMap((c) => ['fxPan' + c, 'fxBurst' + c, 'fxFlame' + c, 'bg' + c]);
  return {
    ...stage,
    sheets: [...new Set([...(stage.sheets || []), 'fire', ...sheets, ...beatQuestPowerSheets([color], what)])],
    tex: [...new Set([...stage.tex, ...names, 'gW', 'gC', 'gL', 'streak', ...beatQuestPowerTex([color], what)])],
    foe: ['im', 'frozen'],
    lit: { frozen: ['#5bafff', '#c0fbff', -7, -6, 1] },
    make: (Q) => ({ ...beatQuestCutArt(Q, inks), ...beatQuestPowerCut(Q, [color]), ...stage.make(Q) }),
  };
};
// 画面の大きさに関係なく、手の座標・水の着点・身体に当たる光は同じ座標で描く。
const beatQuestLakeFilm = (raw, t, inks) => {
  const { wide, g, A, rnd, T, seg, out, mix, cl } = raw,
    W = wide ? 844 : 390,
    H = wide ? 390 : 844,
    K = beatQuestStageKit({ ...raw, W, H, cx: W / 2, U: wide ? 242 : 390 }),
    C = beatQuestCutKit(K, t, inks),
    P = beatQuestPowerKit(K),
    B = beatQuestLakeBrush(g);
  const u = (a, b) => seg(t, a, b),
    e = (a, b) => out(u(a, b));
  const fx = (set, k, x, y, r, an = 0, a = 1, op = 'source-over') => {
    if (r > 0 && a > 0.001) K.sp(set, k, x, y, r, an, a, op);
  };
  const mist = (x, y, r, ms, ice = false, n = 17) => {
    if (ms < 0) return;
    for (let i = 0; i < n; i++) {
      const v = cl((ms - (i % 4) * 19) / (490 + 420 * rnd(43 + i)));
      if (!v || v === 1) continue;
      const a = -0.23 - rnd(23 + i) * 2.68,
        k = r * (0.58 + 0.77 * rnd(i * 2 + 8)),
        near = i % 5 === 0;
      const px = x + Math.cos(a) * k * out(v),
        py = y + Math.sin(a) * k * v * 2 + r * v * v * 1.45;
      const size = r * (near ? (ice ? 0.23 : 0.086) : 0.032 + rnd(i) * 0.053) * Math.sin(v * Math.PI) ** 0.45;
      fx(ice ? 'ice' : 'acts', ice ? 'is' + (i % 4) : 'x-bubble', px, py, size, i * 4 + v * 6, cl(4 - v * 4));
    }
  };
  const wave = (x, foot, r, ms, a = 1) => {
    if (ms < 0 || a <= 0) return;
    for (let i = 0; i < 3; i++) {
      const k = cl((ms - 95 * i) / 570);
      if (k > 0 && k < 1) B.at(x, foot, -0.035, 1, () => fx('water', 'wb1', 0, 0, r * (0.42 + out(k)), k * 2 + i, a * (1 - k * k)), 0.24);
    }
  };
  // 暖色の縁が足から上がる。受け取った時を起点に十字が外へ出る。
  const blessing = (x, y, r, ms) => {
    if (ms < 0 || ms >= 1140) return;
    const q = cl(ms / 1140),
      k = Math.sin(q * Math.PI) ** 0.65;
    fx('foe', 'x-riseG', x, y - r * (0.26 + 0.34 * q), r * 1.35, 0, k);
    B.at(x, y - r * (0.12 + q * 0.63), -0.24, 1, () => fx('light', 'yb1', 0, 0, r * 1.26, -q * 3, k, 'lighter'), 0.41);
    fx('light', 'yh3', x, y - r * 0.44, r * (0.66 + q * 0.8), q, k, 'lighter');
    for (let i = 0; i < 7; i++) {
      const v = cl((ms - 42 * i) / 850),
        a = i * 2.4 + v * 1.55;
      fx(
        'foe',
        'x-plus',
        x + Math.sin(a) * r * (0.3 + 0.22 * v),
        y - r * (0.09 + 0.84 * v + 0.07 * Math.cos(a)),
        28 * Math.sin(Math.PI * v) ** 0.6,
        0,
        0.98 * cl(3.5 - 3.5 * v),
      );
    }
  };
  const cold = (x, y, h, amount, rot, white = 0) => {
    const opt = { rot, bend: 0.08 * Math.sin(rot * 3), white };
    K.limp(A.foe, x, y, h, opt);
    if (amount <= 0) return;
    g.save();
    g.beginPath();
    g.moveTo(x - h, y + h);
    for (let i = 0; i <= 20; i++) g.lineTo(x + h * (i / 10 - 1), y - h * (amount + (rnd(i) - 0.5) * 0.13));
    g.lineTo(x + h, y + h);
    g.clip();
    K.limp(A.foe, x, y, h, { ...opt, skin: 'frozen', white: Math.max(0.14, white) });
    g.restore();
    if (amount < 0.86) K.light('gC', x, y - h * amount, h * 0.58, 0.75, 0.18);
  };
  const camera = (x, y, z, tilt = 0, ax = W / 2, ay = H / 2) => {
    g.translate(ax, ay);
    g.rotate(tilt);
    g.scale(z, z);
    g.translate(-x, -y);
  };
  return { K, C, P, B, W, H, u, e, fx, mist, wave, blessing, cold, camera };
};

const BEAT_QUEST_SCENE_D25 = Object.freeze({
  flow: [[0, 550, 0], [550, 1100, 1], [1100, 1700, 2], 'N', [1700, 7050], [7050, 7530, 3]],
  again: [1700, 7180],
  key: [3610, 5550],
  hits: [4470],
  num: (t, wide) => [wide ? 0.81 : 0.5, t < 5190 ? (wide ? 0.19 : 0.123) : -2],
  se: [
    [25, 'mb-p-water-in', -6],
    [610, 'mb-p-drip', -3],
    [1360, 'mb-p-glint', -6],
    [1760, 'mb-p-stream', -4],
    [2420, 'mb-p-wave', -2],
    [3000, 'mb-x-und-wall', -3],
    [3330, 'mb-p-frost-wind', -6],
    [3650, 'mb-p-ice-in', -3],
    [4130, 'mb-p-tick', -3],
    [4430, 'mb-p-ice-spike', -1],
    [4470, 'bt2-b-ice', 1],
    [4474, 'low-3', 0],
    [4690, 'mb-p-ice-break', -3],
    [5390, 'mb-p-ripple', -3],
    [6210, 'mb-p-bell', -6],
    [6620, 'mb-p-sparkle', -5],
  ],
  stage: beatQuestLakeCutStage(beatQuestLakeStage(), ['I', 'B'], ['water', 'ice', 'foe', 'light'], 'B', true),
  pose: ({ g, cap, T, wide, H, W }, x, y, h) => {
    const z = Math.min(h, wide ? H * 0.54 : W * 0.78),
      f = y - (wide ? z * 0.23 : 0);
    beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_SNEGUROCHKA, x - z * 0.16, f, z, { arms: [0.43, -0.28], fin: 0.11 * Math.sin(T / 240) });
    beatQuestWaterPose(g, cap[1].art, BEAT_QUEST_RIG_UNDINE, x + z * 0.15, f, z * 0.92, {
      arms: [0.34, -0.87],
      fin: 0.16 * Math.cos(T / 260),
    });
  },
  draw: (raw, t) => {
    const { wide, g, T, A, rnd, mix, cap, cl, out } = raw;
    const { K, C, P, B, W, H, u, e, fx, mist, wave, blessing, cold, camera } = beatQuestLakeFilm(raw, t, ['I', 'B']);
    const { at, alpha, drop, rip, glow, star, gleam } = B;
    const b = Math.sin(T / 310),
      f = Math.sin(T / 210);
    const pose = (i, x, y, h, o) =>
      beatQuestWaterPose(g, cap[i].art, i ? BEAT_QUEST_RIG_UNDINE : BEAT_QUEST_RIG_SNEGUROCHKA, x, y, h, {
        tail: 0.21 * b,
        fin: 0.24 * f,
        ...o,
      });
    beatQuestLakeFrame(raw);
    const shoot = () => {
      if (t < 1700) {
        const meet = e(1030, 1570);
        camera(wide ? mix(435, 373, meet) : 195, wide ? mix(182, 155, meet) : 463, wide ? 1.25 + 0.28 * meet : 1 + 0.35 * meet, -0.025);
        C.cover('bgI', 1.24, 0, 0, 0.59);
        const h = wide ? 271 : 300,
          y = (wide ? 319 : 622) + b * 4,
          x = wide ? 275 : 100,
          join = e(1030, 1570);
        const s = beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_SNEGUROCHKA, x, y, h, {
          rot: 0.09 * join,
          arms: [0.15, -0.2 - join * 0.96],
          tail: 0.15 * b,
          fin: 0.21 * f,
        });
        const z = h * 0.93,
          a = 0.3 + join * 0.79;
        const dx = ((258 - 325 + (165 - 258) * Math.cos(a) - (543 - 327) * Math.sin(a)) * z) / 995;
        const dy = ((327 - 1004 + (165 - 258) * Math.sin(a) + (543 - 327) * Math.cos(a)) * z) / 995;
        const tx = mix(wide ? 559 : 270, s[1][0] - dx, join),
          ty = mix(y + 5, s[1][1] - dy, join);
        const hand = beatQuestWaterPose(g, cap[1].art, BEAT_QUEST_RIG_UNDINE, tx, ty, z, {
          arms: [a, -0.29],
          tail: -0.12 * f,
          fin: 0.12 * b,
        })[0];
        for (let i = 0; i < 6; i++) {
          const q = (T / 760 + i / 6) % 1;
          drop(hand[0] + 6 * Math.sin(i), hand[1] + q * q * 114, (1 - join) * (1 - q) * 11);
        }
        const lift = e(1710, 2350);
        glow(...hand, 48 * join, '#fffec8d9');
        drop(hand[0], hand[1] - lift * 75, join * (13 + lift * 28));
        rip(hand[0], y + 10, 80 + 8 * b);
        if (join > 0) {
          K.light('gW', ...hand, 42, join);
          fx('water', 'wh3', ...hand, 100, 0.27 * f, join, 'lighter');
          gleam(...hand, -0.34, 37 * join);
        }
        return;
      }
      // 先生が手を添え、弟子が水を引く。技名の後、二人が同時に踏み出す。
      if (t < 2420) {
        const cut = beatQuestCutKit(K, t - 1700, ['I', 'B']);
        const half = (i) => ({
          at: [wide ? (i ? 0.68 : 0.3) : 0.5, i ? 0.77 : 0.27],
          h: wide ? 2.36 : 1.76,
          draw: ({ x, y, h, beat, on }) => {
            pose(i, x, y + h * (0.797 + 0.035 * beat), h, {
              rot: (i ? 1 : -1) * (0.14 + 0.15 * beat),
              arms: [0.6 + beat * 0.32, -0.76 - (on ? 0.62 : 0)],
              flip: !i,
            });
            fx(i ? 'water' : 'ice', i ? 'wh3' : 'ih3', x + (i ? -1 : 1) * h * 0.39, y, h * 0.66, 0.001 * t, 0.87, 'lighter');
          },
        });
        cut.open({ up: half(0), dn: half(1), hit: 338, end: 720 });
        return;
      }
      // 手の先から一段ずつせり上がる水。追いつく前に泡が画面を横切る。
      if (t < 3060) {
        const q = u(2420, 3060),
          start = e(2420, 2670),
          v = e(2630, 2990);
        C.cover('bgB', 1.38, W * (0.16 - q * 0.32), 0);
        C.lines(-0.23, 23, 0.63, 1.8);
        const x = W * mix(-0.08, wide ? 0.43 : 0.32, start) + W * 0.16 * q ** 4,
          y = H * (wide ? 1.04 : 0.79) + 40 - 84 * q,
          h = wide ? 389 : 440;
        fx('water', 'wb1', x - 0.27 * h, y - h * 0.29, h * 1.38, -q * 1.7, 0.96);
        wave(x, y - 9, h * 1.65, t - 2420);
        const hand = pose(1, x, y, h, { rot: 0.12 + 0.58 * v, arms: [0.09, -0.25 - 1.22 * start], tail: 0.32 * f, fin: -0.36 })[1];
        const [a, c] = hand;
        fx('water', 'wb0', a + 36, c + 36, 312 * start, 0.38 - 0.64 * q);
        K.light('gC', a, c, 121, 0.85);
        fx('water', 'wh0', a + (wide ? 118 : 46) * v, c - 42 * v, 505 * v, -0.96 + q * 0.5);
        mist(a, c, 345, t - 2520);
        C.lines(-0.24, 8, 0.7, 3, 30);
        return;
      }
      if (t < 3670) {
        const q = e(3060, 3470),
          x = W * (0.43 + 0.11 * q),
          foot = H * (wide ? 0.98 : 0.71),
          h = wide ? 258 : 245;
        C.cover('bgB', 1.18 + 0.12 * q, -q * 40, q * 28);
        C.lines(-1.49, 17, 0.75, 1.42, 4);
        wave(x, foot, 550, t - 2990);
        const a = e(3060, 3300);
        fx('water', 'wb2', x - 96 + 86 * q, foot - 190 * q, 674 * a, -0.52 + 0.54 * q);
        fx('water', 'wb1', x - 65, foot - 195 * q, 540 * q, -1.36 * q, 0.96);
        cold(x, foot - 92 * q - 14 * f, h, 0, 0.54 * q);
        fx('water', 'wh1', x, foot - 8 - 28 * q, 455 * a, -0.16, 0.94);
        fx('water', 'wh2', x, foot - 38, 543 * e(3230, 3600), 0.33, 0.63, 'lighter');
        mist(x, foot - 98, 464, t - 3090);
        P.quake(t - 3150, 0.044);
        return;
      }
      if (t < 4180) {
        const q = u(3670, 4180),
          k = e(3800, 4110);
        C.cover('fxPanI', 1.11, 0, 0);
        C.lines(-0.13, 15, 0.64, 2);
        const x = W * (wide ? 0.34 : 0.39),
          h = wide ? 615 : 535,
          foot = H * (wide ? 1.47 : 0.87) - 71 * q;
        fx('ice', 'ih3', x, foot - h * 0.62, h * 1.06, q * 1.3, 0.93, 'lighter');
        const hand = pose(0, x, foot, h, { rot: 0.28 * k - 0.08, arms: [0.76, -0.23 - 1.16 * k], tail: -0.12 })[1];
        K.light('gC', ...hand, 120, 0.78);
        fx('acts', 'x-flake', ...hand, 32 + 63 * k, q * 2);
        gleam(...hand, q * 2, 146 * k);
        mist(...hand, 360, t - 3880, true);
        return;
      }
      // 先に足元の水だけが凍る。割れ目を走らせてから冠で一度だけ突き上げる。
      if (t < 5350) {
        const ms = t - 4470,
          z = P.after(ms),
          hold = e(4180, 4400),
          kick = out(cl(z / 246)),
          fall = u(4850, 5320),
          v = kick - fall * 0.65;
        const x = W * (wide ? 0.427 : 0.43),
          foot = H * (wide ? 0.9 : 0.7),
          h = wide ? 233 : 215,
          y = foot - 24 - (wide ? 78 : 94) * v;
        C.cover('bgI', 1.32, 0, -50 * v);
        P.hush(ms + 135, 0.69, '#050731', 220, 441);
        P.quake(ms, 0.069);
        camera(x, foot - h * 0.57, 1.04 + 0.13 * hold - 0.19 * kick, 0.06 - 0.12 * kick, W * (wide ? 0.423 : 0.437), H * (wide ? 0.595 : 0.545));
        fx('water', 'wb2', x - 12, foot - 150, 551, 0.11, 0.95 - 0.83 * kick);
        const amt = hold * 0.77 + kick * 0.66;
        for (let i = -2; i <= 2; i++) {
          const R = (186 + 78 * rnd(i + 13)) * amt;
          fx('ice', i % 2 ? 'ib0' : 'ib2', x + 90 * i, foot - 0.41 * R, R * 1.33, i * 0.28);
        }
        P.flare(x, foot - 88, ms, { c: 'B', r: 0.95, rot: -0.34 });
        cold(x, y, h, 0.52 * hold + 0.22 * v, 0.34 + 0.24 * v, ms >= 0 && ms < 86 ? 0.79 : 0);
        fx('ice', 'ih1', x, foot + 8, 269 * hold + 95 * v, -0.08, 0.98);
        if (ms < 0 && ms > -196) P.crack(x, foot - 94, 132, Math.floor((ms + 196) / 70));
        if (ms >= 0) {
          P.ball(x, foot - 94, 135, ms, { an: -1.62, gy: foot + 15 });
          mist(x, foot - 79, 396, ms - 80, true, 15);
        }
        return;
      }
      // 氷が足元に残り、一本の橋へつながる。しずくを追って水の手元へ寄る。
      const q = u(5360, 6220),
        recv = e(6120, 6810);
      const x = wide ? 287 : 235,
        y = wide ? 355 : 705,
        h = wide ? 269 : 301;
      const a = wide ? 635 : 215,
        c = wide ? 311 : 302;
      C.cover('bgI', 1.17, 0, 0, 0.62);
      camera(mix(W * 0.5, x - 36, recv), mix(H * 0.5, y - h * 0.58, recv), 1 + recv * (wide ? 0.31 : 0.11), 0);
      if (t < 6810) {
        alpha(1 - recv, () => {
          cold(a, c - 26, 171, 0.49, 0.32);
          fx('ice', 'ih1', a, c, 199, 0.09);
        });
      }
      wave(x, y - 10, 294, t - 6100);
      pose(0, x - 139, y - 10 + f * 6, h * 1.03, { rot: 0.16 - 0.16 * recv, arms: [0.37, -1.11 + 0.68 * recv] });
      const [hx, hy] = pose(1, x, y - 3 * b, h, { rot: 0.15 - 0.19 * q, arms: [0.21 + 0.53 * recv, -1.26 + 0.66 * recv] })[1];
      const bridge = (v) => [mix(a, hx, v), mix(c - 35, hy, v) - Math.sin(v * Math.PI) * 68];
      if (t < 6490) {
        for (let i = 0; i < 19; i++) {
          const v = i / 18;
          if (v > q + 0.01) break;
          const [dx, dy] = bridge(v);
          fx('ice', 'is' + (i % 4), dx, dy + 21, 51 + i * 0.58, wide ? 1.2 : 0.08, (1 - u(6110, 6450)) * 0.88);
        }
        const [dx, dy] = bridge(q);
        glow(dx, dy, 84, '#65ffad');
        drop(dx, dy - 9, 27 * (1 - recv), 0, true);
        gleam(dx, dy, -q, 46 * (1 - recv));
      }
      blessing(x, y, h * 0.94, t - 6130);
    };
    shoot();
    g.restore();
  },
});
