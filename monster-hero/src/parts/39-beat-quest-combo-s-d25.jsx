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
const BEAT_QUEST_SCENE_D25 = Object.freeze({
  flow: [[0, 550, 0], [550, 1100, 1], [1100, 1700, 2], 'N', [1700, 7050], [7050, 7530, 3]],
  again: [1700, 7180],
  key: [3610, 5550],
  hits: [4470],
  num: (t, wide) => [wide ? 0.49 : 0.5, t < 5250 ? (wide ? 0.19 : 0.123) : -2],
  se: [
    [25, 'mb-p-water-in', -6],
    [610, 'mb-p-drip', -3],
    [1360, 'mb-p-glint', -6],
    [1760, 'mb-p-stream', -4],
    [2310, 'mb-p-wave', -2],
    [2700, 'mb-x-und-wall', -3],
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
  stage: beatQuestLakeStage(),
  pose: ({ g, cap, T, wide, H, W }, x, y, h) => {
    const z = Math.min(h, wide ? H * 0.54 : W * 0.78),
      f = y - (wide ? z * 0.23 : 0);
    beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_SNEGUROCHKA, x - z * 0.16, f, z, { arms: [0.43, -0.28], fin: 0.11 * Math.sin(T / 240) });
    beatQuestWaterPose(g, cap[1].art, BEAT_QUEST_RIG_UNDINE, x + z * 0.15, f, z * 0.92, {
      arms: [0.34, -0.87],
      fin: 0.16 * Math.cos(T / 260),
    });
  },
  draw: (K, t) => {
    const { g, A, cap, wide, T, seg, out, cl, mix, rnd, mon } = K;
    const B = beatQuestLakeFrame(K),
      { at, alpha, rip, drop, star, glow, gleam, burst, lin, path, heal } = B;
    const u = (a, b) => seg(t, a, b),
      e = (a, b) => out(u(a, b));
    const b = Math.sin(T / 310),
      f = Math.sin(T / 210),
      rise = e(1880, 2920),
      stop = u(3240, 3900),
      hit = e(4440, 4680),
      fade = u(5040, 5450);
    const icy = Math.min(t, 3680);
    for (let i = 0; i < 30; i++)
      star(rnd(i + 9) * (wide ? 844 : 390), (rnd(i * 7) * 850 + icy * 0.037) % 850, 1 + rnd(i + 3) * 3, '#edffff', i);
    // 水が指をすり抜ける。手の位置から弟子の手を先生の手に合わせる。
    if (t < 2350) {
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
      g.restore();
      return;
    }
    const ex = wide ? 622 : 197,
      ey = wide ? 320 : 435,
      eh = wide ? 197 : 162;
    const lift = rise * 41 + hit * 51,
      shock = u(4470, 5170);
    // 師弟は縦では敵の手前に。水の橋は敵の足もとから弟子の手へ戻す。
    const fy = wide ? 344 : 748,
      fx = wide ? 118 : 99,
      ux = wide ? 267 : 257,
      size = wide ? 266 : 236;
    const take = e(5300, 6240),
      recover = u(6140, 6970);
    rip(fx, fy, 77);
    rip(ux, fy, 92);
    beatQuestWaterPose(g, cap[0].art, BEAT_QUEST_RIG_SNEGUROCHKA, fx, fy + 4 * b, size, {
      rot: 0.09,
      arms: [0.3 + 0.12 * b, -1.11 + 0.74 * take],
      fin: 0.14 * b,
      tail: 0.12 * f,
    });
    const palm = beatQuestWaterPose(g, cap[1].art, BEAT_QUEST_RIG_UNDINE, ux, fy - 3 * f, size * 0.91, {
      rot: 0.13 - 0.12 * take,
      arms: [0.36 + 0.32 * take, -0.6 - 0.62 * rise - 0.35 * hit + 1.05 * take],
      fin: 0.19 * f,
      tail: -0.11 * b,
    })[1];
    const base = ey - 15,
      wh = (wide ? 206 : 162) * rise;
    rip(ex, ey, wide ? 187 : 145);
    // 波を持ち上げて背後に回す。凍った後も顔と両腕を氷の上に出す。
    at(ex, base, 0, wh / 200, () => {
      path(
        'M-185 23 Q-125 -8 -118 -110 C-106 -260 103 -276 144 -102 Q63 -170 20 -112 Q15 -55 173 21 Q10 54 -185 23',
        lin(-75, -205, 0, 35, '#ecffff', '#34d9ffbb', '#1266ce', '#1a409e66'),
        '#bff9ff',
        3,
      );
      for (let i = 0; i < 5; i++) path('M-174 10 C-74 -26 -170 -282 100 -167', null, '#d5ffff7f', 2 + i * 0.6), g.translate(7, 4);
    });
    for (let i = 0; i < 25; i++) {
      const v = (rnd(i + 3) + icy / 970) % 1;
      drop(ex + Math.cos(i * 7) * wh * 0.8, base - wh * (0.7 + v * 0.61), rise * 6 * (1 - v), i);
    }
    const power = hit * (1 - fade * 0.57);
    for (let i = -3; i <= 3; i++) beatQuestLakeIce(B, ex + i * 31, base, 54, (76 + rnd(i + 4) * 96) * (stop * 0.61 + power), i * 0.2);
    const cy = ey - eh / 2 - lift + fade * 62;
    at(ex, cy, 0.46 * rise + 0.23 * power, 1, () => mon(A.foe, 0, eh / 2, eh));
    for (let i = -3; i <= 3; i++) beatQuestLakeIce(B, ex + i * 30, ey + 9, 53, (40 + Math.abs(i) * 18) * (stop * 0.63 + power), i * 0.23);
    if (t < 5150) {
      const [x, y] = palm;
      const z = u(2350, 2670);
      at(x, y, 0, z, () => {
        const dx = ex - x,
          dy = base - y;
        path(
          'M0 0 Q' + dx * 0.51 + ' ' + (dy * 0.6 - 95) + ' ' + dx + ' ' + dy + ' Q' + dx * 0.56 + ' ' + (dy * 0.5 - 44) + ' 0 0',
          lin(0, 0, dx, dy, '#fffff8', '#53eeffbb', '#1665e5b5'),
          '#befcff',
          1.7,
        );
      });
      glow(x, y, 39, '#bcfcff');
      star(x, y, 14);
    }
    if (t >= 4470 && t < 5170)
      alpha(1 - shock, () => {
        burst(ex - 28, cy + eh * 0.34, 136 * (0.48 + shock), '#2395ff', '#e9ffff');
        gleam(ex - 28, cy + eh * 0.34, -0.32, 155);
        for (let i = 0; i < 23; i++) {
          const a = i * 2.4,
            d = 55 + shock * 139;
          beatQuestLakeIce(B, ex + Math.cos(a) * d, cy + Math.sin(a) * d + shock * 63, 7, 12 + rnd(i) * 24, a);
        }
      });
    if (t > 5220) {
      const [dx, dy] = palm;
      const bx = ex - 56,
        by = ey + 6;
      at(bx, by, 0, e(5220, 5850), () => {
        const x = dx - bx,
          y = dy - by;
        path(
          'M0 0 Q' + x * 0.57 + ' ' + (y / 2 - 117) + ' ' + x + ' ' + y + ' Q' + x * 0.5 + ' ' + (y / 2 - 60) + ' 0 16Z',
          lin(0, 0, x, y, '#2d91f8bb', '#c7ffffd2', '#ffffff58'),
          '#aaffff',
          2,
        );
      });
      const x = mix(bx, dx, take),
        y = mix(by, dy, take) - take * (1 - take) * 208;
      glow(x, y, 65, '#86ffc3');
      drop(x, y, 18 * (1 - recover), 0, true);
      if (recover)
        for (let i = 0; i < 6; i++) heal(ux + Math.sin(i * 4) * 60, fy - 42 - recover * 130 + i * 5, Math.sin(recover * Math.PI) * 10);
    }
    g.restore();
  },
});
