// 森のかくれ鬼　ユグドラシルの葉を、向こうに回ったキュービが提灯で打ち返す。
const BEAT_QUEST_SCENE_D33 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 5, 'N', [0, 6400]], again: [0, 6400], key: [4030, 5980],
  hits: [3500, 3880, 4260, 4640, 5350],
  num: (t, wide) => [wide && t >= 5350 ? 0.72 : 0.5, wide ? 0.152 : 0.128, wide ? 0.7 : 0.64],
  se: [[50, 'k-foot-1', -6], [350, 'k-gust-1', -4], [830, 'mb-p-glint', -6], [1350, 'mb-p-leap', -4],
    [1560, 'k-whip-1', -3], [1670, 'k-gust-2', -2], [1810, 'mb-p-stomp', -3], [2170, 'k-gust-1', -4],
    [2600, 'mb-p-glint', -3], [2810, 'mb-p-throw', -5], [3250, 'k-whip-1', -7], [3500, 'k-palm-1', -2],
    [3640, 'k-whip-1', -7], [3880, 'k-fist-2', -3], [4020, 'k-whip-1', -7], [4260, 'k-palm-1', -2],
    [4400, 'k-whip-1', -6], [4640, 'k-fist-2', -2], [4770, 'mb-p-gather-l', -3],
    [5040, 'mb-p-swing-xl', -3], [5350, 'bt2-b-strike', 0], [5354, 'low-3', 0], [5950, 'mb-p-glint', -5]],
  stage: {
    rigs: { Yggdrasil: BEAT_QUEST_RIG_YGGDRASIL },
    team: [['im'], ['im']], foe: ['im'],
    tex: ['grove', 'decoy', 'leaf33', 'gold33', 'gW', 'gY', 'streak'],
    make: (Q) => {
      const state = {}, { make, team } = Q;
      const blade = (gold) => make(150, 86, (x) => {
        const grad = x.createLinearGradient(35, 2, 68, 78);
        grad.addColorStop(0, gold ? '#fffde0' : '#eaff92');
        grad.addColorStop(0.48, gold ? '#ffdd39' : '#87ca25');
        grad.addColorStop(0.5, gold ? '#ef8713' : '#238039');
        grad.addColorStop(1, gold ? '#ffc841' : '#60b738');
        x.fillStyle = grad; x.strokeStyle = gold ? '#fff6b5' : '#184e2c'; x.lineWidth = 4;
        const leaf = new Path2D('M19 51 Q40 -11 145 17 Q90 111 19 51Z');
        x.fill(leaf); x.stroke(leaf);
        x.strokeStyle = gold ? '#ffffde' : '#e4f696';
        x.stroke(new Path2D('M4 61 Q58 33 132 21 M42 45 L61 20 M62 38 L86 58 M81 33 L97 16'));
      });
      return {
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
      if (/\/golem\.png/i.test(A.foe?.im?.src || '')) { s.foe = A.foe; X.tex('golem-im'); }
    }, () => {
      const o = A.team[0].art;
      if (o) beatQuestKyubiPieces(o, X.skin(o, 'im'));
    }],
  },
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, A, X, W, H, U, wide, cap, mix, seg, out, cl, pic, light, shadow, rnd, needle } = K;
    const [ky, ygg] = cap.map((q) => q.art), fox = beatQuestKyubiKit(K), rock = beatQuestGolemKit(K);
    const grove = X.tex('grove'), golem = grove.foe && X.tex('golem-im'), hits = BEAT_QUEST_SCENE_D33.hits;
    const { sin, cos, PI } = Math, ease = (a, b) => 0.5 - 0.5 * cos(PI * seg(t, a, b)), hop = (a, b) => sin(PI * seg(t, a, b));
    const vanish = ease(300, 660), dodge = ease(1250, 1740), dash = ease(1320, 1680), peek = ease(2010, 2520);
    const charge = ease(4700, 4980) - ease(5100, 5350), final = hop(5350, 5970), bow = ease(5660, 6160);
    let recoil = 0, strike = 0, lift = 0;
    hits.forEach((at, i) => {
      const last = i === 4, send = at - (last ? 280 : 235);
      recoil += (last ? 1.55 : 1) * hop(at, at + (last ? 430 : 230));
      strike += hop(send - 65, send + 204) - 0.6 * hop(send - 208, send - 65);
      lift += hop(send - 560, send - 265);
    });
    if (grove.bg) {
      const side = Math.max(W, H) * (1.1 + 0.05 * dash + 0.07 * charge - 0.08 * bow);
      g.drawImage(grove.bg, (W - side) * (0.45 + 0.1 * peek), (H - side) * (wide ? 0.36 : 0.7), side, side);
    } else K.bg();
    K.fill('#061b28', 0.16 + 0.23 * peek + 0.17 * charge - 0.22 * bow);
    // 風の向きは空振りで反転。前景を横切るのも木の葉だけ。
    const flutter = (x, y, n, p, r, gold) => {
      if (p <= 0 || p >= 1) return;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, reach = r * (0.36 + 0.64 * rnd(i + 7)) * out(p);
        pic(gold ? 'gold33' : 'leaf33', x + cos(a) * reach, y + sin(a) * reach * 0.76 + r * p * (p - 0.65),
          U * (0.043 + rnd(i + 9) * 0.083), 0, { rot: a + 5 * p, a: cl(3 - 3 * p) });
      }
    };
    for (let i = 0; i < 21; i++) {
      const p = (rnd(i + 12) + t / (4200 + rnd(i) * 3700)) % 1;
      const x = (rnd(i * 2) + p * 0.4 + 1 - 0.32 * dodge + 0.07 * sin(p * 10 + i)) % 1;
      pic('leaf33', x * W, p * H, U * (0.023 + 0.055 * rnd(i + 5)), 0, { rot: i + p * 9, a: 0.75 * sin(p * PI) });
    }
    g.save();
    K.shake(U * 0.018 * recoil);
    const miss = hop(1530, 2200), wind = hop(860, 1480), lean = ease(1350, 1660) - ease(1930, 2570);
    const eh = wide ? Math.min(H * 0.57, W * 0.277) : Math.min(W * 0.59, H * 0.34);
    const fy = H * (wide ? 0.89 : 0.845), ey = fy - eh * (0.29 * hop(1320, 1800) + 0.042 * recoil + 0.094 * final);
    const landing = W * (wide ? 0.53 : 0.65);
    const ex = mix(W * (wide ? 0.742 : 0.57), landing, dash) - W * (wide ? 0.038 : 0.15) * ease(1920, 2560) - eh * (0.065 * recoil + 0.115 * bow);
    const yh = wide ? Math.min(H * 0.61, W * 0.28) : Math.min(W * 0.46, H * 0.25);
    const yx = W * (wide ? 0.21 - 0.058 * dodge : 0.33 - 0.085 * dodge) + yh * (0.058 * lift + 0.036 * bow);
    const ground = wide ? H * 0.893 : H * (0.49 - 0.035 * dodge);
    const yy = ground - yh * (0.2 * hop(1240, 1810) + 0.055 * lift + 0.035 * sin(t / 137) + 0.12 * hop(5790, 6250));
    const kh = wide ? Math.min(H * 0.608, W * 0.273) : Math.min(W * 0.465, H * 0.25);
    const kx = W * (t < 1600 ? mix(wide ? 0.47 : 0.73, wide ? 0.26 : 0.38, vanish) : mix(0.57, wide ? 0.834 : 0.753, peek)) - kh * (0.094 * strike + 0.058 * bow);
    const kfloor = H * (wide ? 0.885 : 0.478), kyFoot = kfloor - kh * (0.15 * hop(0, 665) + 0.22 * hop(2010, 2640) + 0.05 * sin(t / 130) + 0.065 * strike + 0.088 * charge + 0.025 * hop(5690, 6180));
    const visible = 1 - ease(430, 670) + ease(2040, 2260);
    const drawFox = () => {
      shadow(kx, kh * 0.31, visible * 0.37, kfloor);
      return fox(ky, kx, kyFoot, kh, { a: visible, mid: 0.48, rot: 0.08 * sin(t / 145) - 0.28 * strike + 0.17 * charge - 0.26 * hop(1900, 2550),
        fan: sin(t / 113) + strike, sway: sin(t / 115) - 1.2 * strike + charge });
    };
    if (t < 1600) drawFox();
    shadow(yx, yh * 0.34, 0.36, ground);
    K.body(ygg, 'Yggdrasil', yx, yy, yh, { mid: 0.5, rot: 0.05 * sin(t / 153) - 0.21 * hop(1260, 1920) + 0.13 * lift,
      pose: { leaf: [0.07 * cos(t / 127) - 0.14 * lift], girl: [0.067 * sin(t / 150) + 0.054 * lift], top: [0, 0, 5 * sin(t / 89)] } });
    flutter(yx + yh * 0.29, yy - yh * 0.38, 22, seg(t, 390, 1090), U * 0.46, false);
    // こぶしが通る位置でしっぽの葉変わり。相手が別の姿なら全身で飛び込む。
    const arm = [0.2 - 0.54 * wind + 1.34 * lean, -0.88 * wind + 0.24 * miss, 1, 1, true];
    const [tx, ty] = golem ? rock.fistAt(landing, fy, eh, 1, [1.54, 0.19], 0.5) : [landing - eh * 0.35, fy - eh * 0.52];
    const tailX = tx, tailY = ty + eh * 0.075;
    pic('decoy', tailX, tailY, eh * 0.37, 0, { rot: 2.32 + sin(t / 89) * 0.17, a: ease(460, 800) - ease(1610, 1690) });
    const fade = A.kill ? 1 - ease(5710, 6110) : 1;
    shadow(ex, eh * 0.4, 0.43 * fade, fy);
    const enemy = { a: fade, rot: -0.14 * lean - 0.11 * recoil - 0.24 * final - 0.055 * bow };
    if (golem) rock.golem(ex, ey, eh, { ...enemy, skin: 'im', L: arm, R: [0.08 + 0.58 * wind - 0.42 * lean + recoil * 0.56, -0.58 * wind],
      look: -0.85 + peek * 1.45 - 1.6 * ease(4700, 5140), nod: 0.12 * miss + 0.16 * recoil, twist: -0.078 * lean - 0.13 * ease(4700, 5200), crouch: 0.76 * wind + 0.59 * miss + 0.32 * bow });
    else K.limp(A.foe, ex, ey, eh, { ...enemy, bend: wind * 0.17 + lean * 0.13 + recoil * 0.1, white: 0.34 * recoil });
    flutter(tailX, tailY, 28, seg(t, 1600, 2380), U * 0.53, false);
    if (t > 1810 && t < 2580) K.mark('!?', ex, ey - eh * 1.12, U * 0.12 * hop(1810, 2580), { c: '#ffef96' });
    const lamp = t >= 1600 && drawFox();
    flutter(kx, kyFoot - kh * 0.48, 15, seg(t, 2050, 2690), U * 0.44, false);
    if (lamp) {
      const [lx, ly] = lamp;
      light('gY', lx, ly, U * (0.14 + 0.12 * charge), peek * (0.48 + 0.35 * strike + 0.38 * charge));
      hits.forEach((at, i) => {
        const last = i === 4, send = at - (last ? 280 : 235);
        if (t < send - 515 || t > at + (last ? 950 : 395)) return;
        const p = seg(t, send - 515, send), q = seg(t, send, at), hit = seg(t, at, at + (last ? 460 : 220));
        const sx = yx + yh * 0.19, sy = yy - yh * 0.91;
        // 狙いは背中の上。のけぞった時にも同じ高さを追う。
        const bx = ex + eh * ((last ? 0.238 : 0.18) - 0.08 * recoil - 0.12 * final), by = ey - eh * [0.55, 0.69, 0.58, 0.72, 0.69][i];
        const path = (v) => [
          mix(lx, bx, v) + (wide ? 0 : 0.13 * U) * sin(PI * v),
          mix(ly, by, v) + (wide ? (i % 2 ? 0.095 : -0.095) * U : 0) * sin(PI * v)
        ];
        if (t < send) {
          const x = mix(sx, lx, p), y = mix(sy, ly, p) + U * (wide ? 0.21 : 0.253) * sin(p * PI);
          pic('leaf33', x, y, U * 0.128, 0, { rot: 1.2 - p * 2.5, a: cl(p * 5) });
          light('gY', x, y, U * 0.085, p * p * 0.7);
        } else {
          const [x, y] = path(q), [u, v] = path(q - 0.06);
          const r = U * (last ? 0.223 : 0.135);
          for (let j = 1; j <= 8 && q > j * 0.055; j++) {
            const [a, b] = path(q - j * 0.055);
            light('gY', a, b, r * 0.4, (1 - j / 9) * 0.37 * (1 - hit));
          }
          light('gY', x, y, r, (1 - hit) * 0.75);
          pic('gold33', x, y, r, 0, { rot: Math.atan2(y - v, x - u) + 0.24, a: 1 - hit });
          if (t >= at) {
            light('gW', bx, by, r * 1.38, 1 - hit);
            for (let j = 0; j < 11; j++) needle(bx, by, j * 2.4, hit * r * 0.43, r * (0.8 + 1.1 * out(hit)) * (0.65 + rnd(j) * 0.35), r * 0.19, 1 - hit);
            flutter(bx, by, last ? 40 : 10, seg(t, at, at + (last ? 950 : 395)), r * (last ? 3.36 : 1.7), true);
          }
        }
      });
    }
    g.restore();
  },
});
