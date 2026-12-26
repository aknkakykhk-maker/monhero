// 森のかくれ鬼　ユグドラシルの葉を、向こうに回ったキュービが提灯で打ち返す。
const BEAT_QUEST_SCENE_D33 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 5, 'N', [0, 7350]], again: [0, 7350], key: [4680, 7050],
  hits: [3770, 4320, 4810, 5260, 6320],
  num: (t, wide) => [wide && t >= 6320 ? 0.83 : 0.5, wide ? 0.13 : 0.128, wide ? 0.7 : 0.64],
  se: [[50, 'k-foot-1', -6], [390, 'k-gust-1', -4], [860, 'mb-p-leaf', -2], [1350, 'mb-p-leap', -4],
    [1560, 'k-whip-1', -3], [1670, 'k-gust-2', -2], [1810, 'mb-p-stomp', -3], [1990, 'mb-p-gust', -4],
    [2380, 'mb-p-glint', -3], [2680, 'mb-p-leaf', -1], [3340, 'mb-p-bell', -4], [3450, 'mb-p-swing-m', -3],
    [3770, 'k-cut-1', -1], [4050, 'mb-p-whip', -4], [4320, 'k-cut-2', -1], [4550, 'mb-p-whip', -4],
    [4810, 'k-cut-1', -1], [5020, 'mb-p-whip', -4], [5260, 'k-cut-2', -1], [5360, 'mb-p-gather-l', -3],
    [5760, 'mb-p-bell', -1], [5950, 'mb-p-swing-xl', -1], [6320, 'bt2-b-slash', 0], [6330, 'low-3', 0], [7060, 'mb-p-glint', -5]],
  stage: {
    rigs: { Yggdrasil: BEAT_QUEST_RIG_YGGDRASIL },
    team: [['im'], ['im']], foe: ['im'],
    sheets: beatQuestPowerSheets(['Y'], ['hit']),
    tex: [...beatQuestPowerTex(['Y'], ['hit']), 'grove', 'decoy', 'leaf33', 'gold33', 'gW', 'gY', 'gC', 'gO', 'streak'],
    make: (Q) => {
      const state = {}, { make, team } = Q;
      // 葉の先は細く、根元に深い切れ込み。枝分かれする葉脈と光沢は飛ぶ前に描いておく。
      const blade = (gold) => make(300, 172, (x) => {
        x.scale(2, 2);
        const grad = x.createLinearGradient(35, 2, 68, 78);
        grad.addColorStop(0, gold ? '#fffde0' : '#eaff92');
        grad.addColorStop(0.48, gold ? '#ffdd39' : '#87ca25');
        grad.addColorStop(0.5, gold ? '#ef8713' : '#238039');
        grad.addColorStop(1, gold ? '#ffc841' : '#60b738');
        x.fillStyle = grad; x.strokeStyle = gold ? '#fff6b5' : '#184e2c'; x.lineWidth = 4;
        const leaf = new Path2D('M17 54 Q20 36 38 22 L35 29 Q44 15 68 10 L64 15 Q81 4 105 9 L99 12 Q123 14 147 7 Q137 26 112 46 L120 44 Q108 55 82 64 L88 65 Q69 75 47 69 L52 73 Q28 69 17 54Z');
        x.fill(leaf); x.stroke(leaf);
        x.strokeStyle = gold ? '#ffffde' : '#e4f696';
        x.stroke(new Path2D('M3 64 Q43 43 88 31 Q118 25 143 10'));
        x.save(); x.clip(leaf); x.lineWidth = 1.25;
        for (let j = 0; j < 8; j++) {
          const p = 28 + j * 12, q = 51 - j * 4.15;
          x.stroke(new Path2D(`M${p} ${q} q 6 -20 20 -29 M${p} ${q} q 14 14 37 12`));
        }
        x.restore();
        x.fillStyle = '#ffffffbf';
        x.fill(new Path2D('M35 35 Q47 21 76 16 L67 20 Q50 24 35 35Z M81 48 Q100 45 110 36 Q98 47 81 48Z'));
      });
      return {
        ...beatQuestPowerCut(Q, ['Y']),
        grove: () => state,
        'golem-im': () => state.foe && beatQuestGolemBake({ ...Q, team: [{ art: state.foe }] }, 0, 'im'),
        leaf33: () => blade(false), gold33: () => blade(true),
        decoy: () => make(240, 310, (x) => {
          const o = team[0].art; if (!o) return;
          x.translate(-80, -493);
          x.clip(new Path2D('M141 779 Q131 769 128 745 L126 749 C74 648 139 574 239 536 Q278 526 302 522 Q287 563 232 643 L224 667 L256 650 Q239 671 229 729 C195 751 165 743 141 779Z'));
          x.drawImage(o.im, ...o.r, 0, 0, 789, 916);
        }),
      };
    },
    warm: (X, A) => [() => {
      const s = X.tex('grove');
      beatQuestExArt.load('images/story-bg/bq3_bg_grove.jpg').then((im) => { s.bg = im; });
      beatQuestExArt.load('images/ui/beat-quest-fx/painted-strike.webp').then((im) => { s.brush = im; });
      beatQuestExArt.load('images/fx/battle/leaf-green.webp').then((im) => { s.leaves = im; });
      if (/\/golem\.png/i.test(A.foe?.im?.src || '')) { s.foe = A.foe; X.tex('golem-im'); }
    }, () => {
      const o = A.team[0].art;
      if (o) beatQuestKyubiPieces(o, X.skin(o, 'im'));
    }],
  },
  draw: (K0, time) => {
    // 交差する瞬間を83ms保ち、飛び出してから元の時刻に追い付く。
    const t = time < 6320 ? time : time < 6403 ? 6320 : Math.min(time, 6320 + (time - 6403) * 1.36);
    const K = beatQuestStageKit(K0), { g, A, X, W, H, U, wide, cap, mix, seg, out, cl, pic, light, shadow, rnd, needle } = K;
    const [ky, ygg] = cap.map((q) => q.art), fox = beatQuestKyubiKit(K), rock = beatQuestGolemKit(K);
    const grove = X.tex('grove'), golem = grove.foe && X.tex('golem-im'), hits = BEAT_QUEST_SCENE_D33.hits;
    const { sin, cos, PI } = Math, ease = (a, b) => 0.5 - 0.5 * cos(PI * seg(t, a, b)), hop = (a, b) => sin(PI * seg(t, a, b));
    const powerFX = beatQuestPowerKit(K);
    // 本編の筆の一撃は上から金・赤・風。葉の渦の一枚は112画素。
    const brush = (kind, frame, x, y, w, angle, a, flip = false) => {
      const leaves = kind === 2, im = leaves ? grove.leaves : grove.brush;
      if (!im || a <= 0.005) return;
      const n = leaves ? 112 : 120;
      const u = leaves ? frame : frame % 2, v = leaves ? 0 : kind * 4 + Math.floor(frame / 2);
      pic({ im, r: [u * n, v * n, n, n] }, x, y, w, w, { rot: angle, a, flip, op: 'lighter' });
    };
    const vanish = ease(380, 765), dodge = ease(1250, 1740), dash = ease(1320, 1680), peek = ease(2000, 2520);
    const charge = ease(5330, 5800) - ease(5990, 6310), final = ease(6320, 6840), bow = ease(6610, 7090);
    const send = [3450, 4050, 4550, 5020, 5950], leave = [2650, 3510, 4080, 4570, 5200], catchAt = [3320, 3970, 4480, 4950, 5740];
    let recoil = 0, tilt = 0, strike = 0, lift = 0;
    hits.forEach((at, i) => {
      const k = send[i];
      const jolt = i === 4 ? 0 : (out(seg(t, at, at + 112)) - ease(at + 115, at + 360));
      recoil += jolt;
      tilt += jolt * (i % 2 ? -1 : 1);
      strike += hop(k - 72, k + 229) - 0.63 * hop(k - 232, k - 72);
      lift += hop(leave[i] - 120, leave[i] + 220);
    });
    // 小道を正面に。飛んでいる葉と見分けるため、背景の明るさを落とす。
    if (grove.bg) {
      const size = Math.max(W * 2.45, H * 1.16) * (1 + 0.1 * dash + 0.25 * charge + 0.2 * (1 - ease(370, 800)) + 0.16 * hop(2410, 3030) - 0.065 * bow);
      g.drawImage(grove.bg, W * (0.53 - 0.04 * peek) - size * 0.778, H * 0.78 - size * (wide ? 0.48 : 0.705), size, size);
    } else K.bg();
    K.fill('#021c22', 0.22 + 0.25 * peek + 0.38 * charge - 0.26 * bow);
    const flutter = (x, y, n, p, r, gold) => {
      if (p <= 0 || p >= 1) return;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, reach = r * (0.36 + 0.64 * rnd(i + 7)) * out(p);
        pic(gold ? 'gold33' : 'leaf33', x + cos(a) * reach, y + sin(a) * reach * 0.76 + r * p * (p - 0.65),
          U * (0.043 + rnd(i + 9) * 0.065), 0, { rot: a + 5 * p, a: cl(2.3 - 2.3 * p) });
      }
    };
    // 先端の刃に向かって太くなる三層の軌跡。外側に色を残し、芯だけ白く光らせる。
    const trail = (at, from, to, width, colors, alpha) => {
      if (to <= from || alpha < 0.01) return;
      const samples = [];
      for (let j = 0; j <= 14; j++) {
        const u = j / 14, p = mix(from, to, u), [x, y] = at(p), [x2, y2] = at(p + 0.001);
        const scale = width * u * (1.4 - u * 0.63) / (Math.hypot(x2 - x, y2 - y) || 1);
        samples.push([x, y, (y - y2) * scale, (x2 - x) * scale]);
      }
      g.save(); g.globalAlpha *= alpha;
      const edge = ([x, y, dx, dy], d) => g.lineTo(x + dx * d, y + dy * d);
      for (let j = 0; j < 3; j++) {
        const d = [1.15, 0.54, 0.15][j];
        g.beginPath();
        for (const pt of samples) edge(pt, d);
        for (let k = samples.length - 1; k >= 0; k--) edge(samples[k], -d);
        g.fillStyle = colors[j]; g.fill();
      }
      g.restore();
    };
    const green = ['#17f29d49', '#80e425ca', '#faffb6'], gold = ['#ff69064f', '#ffb107eb', '#fffbd9'];
    const windLine = ['#c6fff525', '#fbfff975', '#fffde4'];
    const flare = (x, y, r, a) => {
      if (a <= 0) return;
      light('gY', x, y, r * 1.3, a * 0.57);
      for (let i = 0; i < 4; i++) needle(x, y, i * PI / 2 + 0.18, 0, r * (i % 2 ? 0.7 : 1.25), r * 0.16, a);
    };
    for (let i = 0; i < 12; i++) {
      const p = (rnd(i + 12) + t / (4200 + rnd(i) * 3700)) % 1;
      const x = (rnd(i * 2) + p * 0.4 + 1 - 0.32 * dodge + 0.07 * sin(p * 10 + i)) % 1;
      pic('leaf33', x * W, p * H, U * (0.023 + 0.033 * rnd(i + 5)), 0, { rot: i + p * 9, a: 0.42 * sin(p * PI) });
    }
    g.save();
    K.shake(U * (0.041 * recoil + 0.085 * hop(6320, 6540)));
    const miss = hop(1530, 2200), wind = hop(860, 1480), lean = ease(1350, 1660) - ease(1930, 2570);
    const eh = wide ? Math.min(H * 0.57, W * 0.277) : Math.min(W * 0.59, H * 0.34);
    const fy = H * (wide ? 0.89 : 0.845), ey = fy - eh * (0.29 * hop(1320, 1800) + 0.18 * recoil + (wide ? 0.31 : 0.78) * sin(final * PI) + 0.45 * final);
    const landing = W * (wide ? 0.53 : 0.65);
    const ex = mix(W * (wide ? 0.742 : 0.57), landing, dash) - W * (wide ? 0.038 : 0.15) * ease(1920, 2560) - eh * (0.175 * recoil + 0.1 * tilt + (wide ? 0.69 : 0.31) * final);
    const yh = (wide ? Math.min(H * 0.61, W * 0.28) : Math.min(W * 0.46, H * 0.25)) * (1 + (wide ? 0.31 : 0.26) * bow);
    const yx = W * (wide ? 0.21 - 0.058 * dodge : 0.29 - 0.045 * dodge) + yh * (0.058 * lift + (wide ? 0.47 : 0.005) * bow);
    const ground = H * (wide ? 0.893 + 0.04 * bow : 0.49 - 0.035 * dodge + 0.201 * bow);
    const yy = ground - yh * (0.2 * hop(1240, 1810) + 0.072 * lift + 0.035 * sin(t / 137) + 0.12 * hop(6750, 7200));
    const kh = (wide ? Math.min(H * 0.608, W * 0.273) : Math.min(W * 0.465, H * 0.25)) * (1 + (wide ? 0.31 : 0.22) * bow);
    const kx = W * (t < 1600 ? mix(wide ? 0.47 : 0.73, wide ? 0.285 : 0.42, vanish) : mix(0.57, wide ? 0.834 : 0.753, peek)) - kh * (0.11 * strike + (wide ? 0.43 : 0.012) * bow);
    const kfloor = H * (wide ? 0.885 + 0.045 * bow : 0.478 + 0.181 * bow), kyFoot = kfloor - kh * (0.15 * hop(0, 745) + 0.22 * hop(2010, 2640) + 0.05 * sin(t / 130) + 0.065 * strike + 0.076 * charge + 0.025 * hop(6710, 7220));
    const visible = 1 - ease(510, 756) + ease(2060, 2260);
    // かくれる瞬間はキュービを、枝からの一枚目はユグドラシルを追う。
    // 最後は提灯と顔を両方見せ、放つ動きで敵まで引く。
    const close = (weight, x, y, zoom, h) => {
      if (!weight) return;
      g.translate(mix(x, W * 0.5, weight), mix(y, H * h, weight));
      const scale = 1 + (zoom - 1) * weight;
      g.scale(scale, scale);
      g.translate(-x, -y);
    };
    close(1 - ease(362, 855), kx - kh * 0.074, kyFoot - kh * 0.72, wide ? 3.12 : 3.36, 0.535);
    close(ease(2360, 2550) - ease(2720, 3080), yx + yh * 0.075, yy - yh * 0.655, wide ? 3.35 : 3.65, 0.52);
    close(ease(5450, 5720) - ease(5960, 6260), kx - kh * 0.17, kyFoot - kh * 0.682, wide ? 2.53 : 2.46, 0.54);
    const drawFox = () => {
      shadow(kx, kh * 0.31, visible * 0.37, kfloor);
      return fox(ky, kx, kyFoot, kh, { a: visible, mid: 0.48, rot: 0.08 * sin(t / 145) - 0.31 * strike + 0.17 * charge - 0.26 * hop(1900, 2550),
        fan: sin(t / 113) + strike, sway: sin(t / 115) - 1.2 * strike + charge });
    };
    const arm = [0.2 - 0.54 * wind + 1.34 * lean, -0.88 * wind + 0.24 * miss, 1, 1, true];
    const [tx, ty] = golem ? rock.fistAt(landing, fy, eh, 1, [1.54, 0.19], 0.5) : [landing - eh * 0.35, fy - eh * 0.52];
    const tailX = tx, tailY = ty + eh * 0.075;
    if (t < 1600) drawFox();
    // 本物は茂みに隠れ、尾だけが元の場所に飛び出す。拳は尾をすり抜ける。
    if (t >= 426 && t < 1710) {
      const u = ease(426, 974), a = ease(426, 670) - ease(1610, 1710);
      const startX = W * (wide ? 0.425 : 0.644), startY = kfloor - kh * 0.56;
      const x = mix(startX, tailX, u), y = mix(startY, tailY, u) - kh * 0.21 * sin(u * PI);
      light('gY', x, y, eh * 0.36, (0.22 + 0.48 * hop(680, 1420)) * a);
      pic('decoy', x, y, eh * (0.36 + 0.15 * u), 0, { rot: 2.32 * u + sin(t / 89) * 0.21, a });
      flare(x - eh * 0.11, y - eh * 0.19, U * 0.1, hop(780, 1220));
    }
    if (t > 1690 && t < 2480) {
      // こぼれた葉の中を、提灯と同じ色の光が敵の背後に回る。
      const q = seg(t, 1690, 2280);
      const arc = v => [mix(tailX, W * (wide ? 0.764 : 0.63), v), mix(tailY, kfloor - kh * 0.61, v) - U * (wide ? 0.35 : 0.19) * sin(v * PI)];
      trail(arc, cl(q - 0.54), q, U * 0.027, gold, 1 - ease(2250, 2480));
      const [x, y] = arc(q);
      flare(x, y, U * 0.141, hop(1690, 2480));
      for (let i = 0; i < 5; i++) {
        const v = cl(q - i * 0.064);
        pic('leaf33', ...arc(v), U * 0.068, 0, {rot: v * PI * 3 + i, a: hop(1690, 2480)});
      }
    }
    shadow(yx, yh * 0.34, 0.36, ground);
    K.body(ygg, 'Yggdrasil', yx, yy, yh, { mid: 0.5, rot: 0.05 * sin(t / 153) - 0.21 * hop(1260, 1920) + 0.15 * lift,
      pose: { leaf: [0.07 * cos(t / 127) - 0.215 * lift], girl: [0.067 * sin(t / 150) + 0.054 * lift], top: [0, 0, 5 * sin(t / 89)] } });
    flutter(yx + yh * 0.29, yy - yh * 0.38, 18, seg(t, 460, 1130), U * 0.43, false);
    // 五発目は奥へ飛ばす。足を回転軸とするゴーレムは胸の中心に軸を移す。
    const fade = 1 - ease(6570, 6810);
    shadow(ex, eh * 0.4, 0.43 * fade, fy);
    const enemy = { a: fade, rot: -0.14 * lean - 0.19 * recoil - 0.32 * tilt - PI * 1.07 * final };
    if (final > 0 || recoil > 0) {
      const z = 1 - final * 0.72;
      g.save(); g.translate(ex, ey - eh * 0.5);
      g.rotate(enemy.rot); enemy.rot = 0;
      g.scale(z, z); g.translate(-ex, -ey + eh * 0.5);
    }
    if (golem) rock.golem(ex, ey, eh, { ...enemy, skin: 'im', L: arm, R: [0.08 + 0.58 * wind - 0.42 * lean + recoil * 0.56, -0.58 * wind],
      look: -0.85 + peek * 1.45 - 1.6 * ease(5300, 5900), nod: 0.12 * miss + 0.16 * recoil, twist: -0.078 * lean - 0.13 * ease(5300, 5900), crouch: 0.76 * wind + 0.59 * miss + 0.32 * bow });
    else K.limp(A.foe, ex, ey, eh, { ...enemy, bend: wind * 0.17 + lean * 0.13 + recoil * 0.1, white: 0.34 * recoil });
    if (final > 0 || recoil > 0) g.restore();
    if (t > 1370 && t < 1870) {
      const q = seg(t, 1370, 1730);
      const missArc = v => [tailX + (0.75 - 0.88 * v) * eh, tailY - eh * (0.49 * (1 - v) + 0.092 * sin(v * PI))];
      trail(missArc, cl(q - 0.76), q, U * 0.046, windLine, hop(1370, 1870));
    }
    if (t >= 1520 && t < 2140) {
      const p = seg(t, 1520, 2140);
      brush(2, Math.floor(10 * p), tailX, tailY, U * 0.81, -1.5 * p, 0.96);
      brush(1, Math.min(3, Math.floor(6 * p)), tailX, tailY, U * (0.32 + 0.52 * out(p)), 0.26 - p, 1 - p);
    }
    flutter(tailX, tailY, 26, seg(t, 1600, 2330), U * 0.51, false);
    if (t > 1760 && t < 2580) K.mark('!?', ex, ey - eh * 1.12, U * 0.129 * hop(1760, 2580), { c: '#ffef96' });
    const lamp = t >= 1600 && drawFox();
    flutter(kx, kyFoot - kh * 0.46, 12, seg(t, 2130, 2670), U * 0.38, false);
    if (lamp) {
      const [lx, ly] = lamp;
      light('gY', lx, ly, U * (0.128 + 0.13 * charge), peek * (0.44 + 0.33 * strike + 0.38 * charge));
      hits.forEach((at, i) => {
        const last = i === 4, k = send[i], start = leave[i], arrive = catchAt[i];
        if (t < start - 160 || t > at + (last ? 990 : 440)) return;
        const p = seg(t, start, arrive), hit = seg(t, at, at + (last ? 485 : 254));
        const sx = yx + yh * 0.186, sy = yy - yh * 0.904;
        const sign = i % 2 ? -1 : 1;
        const incoming = v => [
          mix(sx, lx, v),
          mix(sy, ly, v) + U * sin(v * PI) * (wide ? 0.45 : 0.128) * (1 + sign * 0.095)
        ];
        const power = last ? 1.35 : 1;
        // 枝先からは緑色の葉。地面近くを通って提灯に届いた時だけ金色に変わる。
        light('gC', sx, sy, U * 0.176 * power, hop(start - 160, start + 180) * 0.65);
        if (t < arrive + 125) {
          const linger = ease(arrive, arrive + 125);
          trail(incoming, cl(p - 0.55 + linger * 0.55), p, U * 0.045 * power, green, 1 - linger);
          const [x, y] = incoming(p), [u, v] = incoming(p - 0.017);
          if (t < arrive) {
            light('gY', x, y, U * 0.107 * power, 0.42);
            brush(1, Math.min(3, Math.floor(p * 4)), x, y, U * 0.52 * power, Math.atan2(y - v, x - u) + 1, 0.93);
            pic('leaf33', x, y, U * 0.305 * power, 0, { rot: Math.atan2(y - v, x - u) + 0.24, a: ease(start - 145, start + 70) });
          }
        }
        const catchGlow = hop(arrive - 56, k + 115);
        if (catchGlow > 0) {
          const phase = seg(t, arrive - 56, k + 115);
          g.save(); g.translate(lx, ly); g.globalAlpha *= catchGlow;
          for (let j = 0; j < 2; j++) {
            g.beginPath(); g.arc(0, 0, U * power * (0.14 - phase * 0.096), phase * 4 + j * PI, phase * 4 + (j + 0.74) * PI);
            g.strokeStyle = j ? '#f8ff9e' : '#ffec7b'; g.lineWidth = U * 0.009; g.stroke();
          }
          g.restore();
          flare(lx, ly, U * 0.154 * power, catchGlow);
        }
        if (t < arrive) return;
        // 提灯を振り抜く。五発目は敵の向きが変わり、葉が肩の後ろに食い込む。
        const q = seg(t, k, at), fast = 0.42 * q + 0.58 * q * q;
        const bx = (t >= at ? W * (wide ? 0.492 : 0.5) : ex) + eh * (last ? 0.155 : 0.119);
        const by = (t >= at ? fy : ey) - eh * [0.54, 0.684, 0.57, 0.728, 0.596][i];
        const path = v => [
          mix(lx, bx, v) + (wide ? 0 : (last ? 0.184 : 0.086 * sign) * U) * sin(PI * v),
          mix(ly, by, v) + (wide ? (last ? -0.201 : 0.103 * sign) * U : 0) * sin(PI * v)
        ];
        const [x, y] = path(fast), [u, v] = path(fast - 0.018);
        const r = U * (last ? 0.28 + 0.126 * q : 0.225 + 0.069 * q), angle = Math.atan2(y - v, x - u);
        if (hit < 1) {
          brush(0, Math.min(3, Math.floor(q * 4)), x, y, r * 1.62, angle + 0.52, 0.94 * (1 - hit));
          trail(path, cl(fast - 0.77 + out(hit) * 0.77), fast, r * 0.425, gold, 1 - hit);
          for (let j = 1; j <= 3; j++) {
            const h = fast - j * 0.095;
            if (h > 0) pic('gold33', ...path(h), r * (1 - 0.16 * j), 0, { rot: angle + 0.24, a: (1 - hit) * (0.6 - j * 0.14) });
          }
          light('gY', x, y, r * 0.95, (1 - hit) * 0.61);
          pic('gold33', x, y, r * (1 - hit * 0.84), 0, { rot: angle + 0.24 + (t < k ? 2 * PI * (seg(t, arrive, k) - 1) : 0), a: 1 - hit });
        }
        if (t < at) return;
        // 打つたび斬り返しの向きが逆になる。最後の一枚だけ、交差する二筋と波紋を残す。
        if (hit < 1) {
          const impact = out(hit), alpha = 1 - hit;
          // 斬撃は着弾点に残し、吹き飛ぶ相手とは切り離す。
          const edge = Math.min(3, 1 + Math.floor(hit * 4));
          brush(0, edge, bx, by, r * (last ? 2.9 : 2.12), 0.08, alpha, sign < 0);
          if (last) {
            brush(0, edge, bx, by, r * 2.9, -0.08, alpha, true);
            powerFX.flare(bx, by, t - at, { r: 0.44, s: 8 });
            powerFX.blow(bx, by, fy, t - at, { r: 0.71, n: 6, s: 4, ring: '' });
          }
          light('gO', bx, by, r * 1.57, 0.54 * alpha);
          light('gW', bx, by, r * 0.68, 0.82 * alpha);
          const slash = (direction, fadeIn, strength) => {
            if (fadeIn <= 0) return;
            const travel = r * (0.47 + 0.82 * out(fadeIn));
            const cut = v => [bx + (v * 2 - 1) * travel,
              by + (direction * (0.5 - v) + sin(PI * 2 * v) * 0.071) * travel * 1.41];
            const d = r * 0.208 * (1 - 0.74 * hit) * strength;
            trail(cut, 0, 0.5, d, gold, alpha);
            trail(v => cut(1 - v), 0, 0.5, d, gold, alpha);
          };
          slash(sign, hit + (last ? 0.43 : 0.14), 1);
          if (last) slash(-sign, hit + 0.42, 0.9);
          for (let j = 0; j < (last ? 14 : 7); j++) {
            const a = j * 2.4 + 0.51 * i, dist = r * (0.58 + 1.1 * impact) * (0.54 + 0.46 * rnd(j + 3));
            needle(bx, by, a, dist * (0.16 + 0.67 * impact), dist, r * 0.097, alpha);
          }
          if (last) {
            g.save(); g.translate(bx, by); g.rotate(-0.38);
            for (let j = 0; j < 2; j++) {
              const b = r * (0.24 + impact * (1.15 - j * 0.16));
              g.beginPath(); g.ellipse(0, 0, b, b * 0.79, 0, 0, 2 * PI);
              g.strokeStyle = j ? '#ff9422' : '#fff5b8'; g.lineWidth = U * (j ? 0.007 : 0.018) * alpha;
              g.globalAlpha = alpha * alpha; g.stroke();
            }
            g.restore();
          }
        }
        flutter(bx, by, last ? 26 : 7, seg(t, at, at + (last ? 920 : 396)), r * (last ? 2.26 : 1.39), true);
      });
    }
    g.restore();
  },
});
