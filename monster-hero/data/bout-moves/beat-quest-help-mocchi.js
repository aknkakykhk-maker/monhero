// ビートクエストの「味方を助ける武器の技」のうち、モッチーの4つ(社長 r1226-269・272)。書き方と、仲間に重ねる光の組み立ては beat-quest-help.js
//   体・腕・武器・桜の絵は beat-quest-mocchi.js の物(BQ_FX_KIT.mocchi)。顔と体は、いつもの絵のまま動かす
//   桜の2つは同じ回る姿なので、桜もちの宴 = 昼の空・高く舞う・花びらがふりそそぐ / 桜の花守り = 夜の紫・地に足を付けて回る・花びらが壁になる、で分ける
(() => {
  const M = MSX_FX_MOVES.bqfoe || (MSX_FX_MOVES.bqfoe = {}), T = MSX_FX_TEX, H = msxFxRnd, TAU = MSX_FX_TAU, B = () => BQ_FX_KIT.mocchi, L = () => BQ_FX_KIT.help;
  const team = (D) => (x, o) => L().team(D)(x, o), prep = (me) => B().prep(me), hold = (S) => { const h = BEAT_QUEST_HOLD.of(S); return h && h.tech ? h : null; }, add = (c, f) => { c.add = 1; f(); c.add = 0; };
  const BODY = ['bqmll', 'bqmlr', 'bqmal', 'bqmar', 'bqmbody', 'bqmside'], SPIN = ['bqmturn', 'bqmback'] /* モッチーに羽の部品はない */, PET = ['pet0', 'pet1', 'bqmStream'];
  const petal = (x, r) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-r * 0.74, -r * 0.40, -r * 0.52, -r * 1.02, -r * 0.13, -r * 1.0); x.quadraticCurveTo(-r * 0.05, -r * 0.98, 0, -r * 0.82); x.quadraticCurveTo(r * 0.05, -r * 0.98, r * 0.13, -r * 1.0); x.bezierCurveTo(r * 0.52, -r * 1.02, r * 0.74, -r * 0.40, 0, 0); };
  // 大きな花びら1枚(壁に使う): 根もとが濃く、先が白い。筋と、ふちの光
  T.hmPetal = [150, 200, (x) => { x.translate(75, 192); const R = 182, g = x.createLinearGradient(0, 0, 0, -R); [[0, '#d8326f'], [0.35, '#ff7fb0'], [0.75, '#ffc6dc'], [1, '#fff3f8']].forEach(([p, k]) => g.addColorStop(p, k)); x.shadowColor = '#ff5f9e'; x.shadowBlur = 8; x.fillStyle = g; petal(x, R); x.fill(); x.shadowBlur = 0; x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke(); x.save(); petal(x, R); x.clip(); x.lineCap = 'round'; x.lineWidth = 2.4; x.strokeStyle = 'rgba(214,64,120,.38)'; for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(k * 2, -R * 0.12); x.quadraticCurveTo(k * 22, -R * 0.55, k * 17, -R * (0.92 - 0.02 * k * k)); x.stroke(); } x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 9; x.beginPath(); x.moveTo(-R * 0.20, -R * 0.30); x.quadraticCurveTo(-R * 0.38, -R * 0.62, -R * 0.24, -R * 0.88); x.stroke(); x.restore(); }];
  // 地面にひらく大きな桜: 花びら5枚と、まん中のしべ
  T.hmFloor = [420, 420, (x) => { x.translate(210, 210); const R = 200; x.shadowColor = '#ff5f9e'; for (let i = 0; i < 5; i++) { const g = x.createLinearGradient(0, 0, 0, -R); [[0, '#ff5f98'], [0.34, '#ff9cc2'], [0.8, '#ffd6e6'], [1, '#fff6fa']].forEach(([p, k]) => g.addColorStop(p, k)); x.shadowBlur = 8; x.fillStyle = g; petal(x, R); x.fill(); x.shadowBlur = 0; x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.95)'; x.stroke(); x.lineWidth = 2.2; x.strokeStyle = 'rgba(220,70,126,.32)'; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(k * 3, -R * 0.2); x.quadraticCurveTo(k * 26, -R * 0.55, k * 22, -R * (0.88 - 0.03 * k * k)); x.stroke(); } x.rotate(TAU / 5); } for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.2, l = R * (i % 2 ? 0.30 : 0.38); x.strokeStyle = '#ffe9a0'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.stroke(); x.fillStyle = '#fff2b8'; x.beginPath(); x.arc(Math.cos(a) * l, Math.sin(a) * l, 6, 0, TAU); x.fill(); } x.fillStyle = '#e23c7c'; x.beginPath(); x.arc(0, 0, R * 0.08, 0, TAU); x.fill(); }];
  // 花びらの帯が、弧をえがいて A → B へ流れる。t0 に出て、t1 に届く(そのあとも少し続く)
  const flow = (c, A, P, up, q, t0, t1, z, sd = 0, n = 6, last = 220) => { const D = t1 - t0, at = (v) => [msxLp(A[0], P[0], v), msxLp(A[1], P[1], v * v * (1.4 - 0.4 * v)) - Math.sin(Math.PI * Math.pow(v, 0.85)) * up]; for (let i = 0; i < n; i++) { const u = (q - t0 - i * last / n) / D; if (u <= 0 || u >= 1) continue; const e = msxLp(u, msxEz(u), 0.5), [x, y] = at(e), [x2, y2] = at(Math.min(1, e + 0.04)), w = z * (0.75 + 0.5 * Math.sin(Math.PI * e)) * (i ? 1 - 0.07 * i : 1.12); B().spr(c, 'bqmStream', x, y + Math.sin(e * 9 + i * 2 + sd) * z * 0.25, w * 2.2, w, msxEnv(u, 0, 1, 0.12, 0.16), Math.atan2(y2 - y, x2 - x)); for (let j = 0; j < 2; j++) { const s = i * 2 + j + sd; mochiPet(c, s, x + (H(s * 3) - 0.5) * z * 2.2, y + (H(s * 5) - 0.5) * z * 1.7, z * (0.26 + 0.2 * H(s * 7)), q / 70 + s, msxEnv(u, 0, 1, 0.1, 0.1)); } } };
  // 仲間のまわりを回る花の帯。front = 体の手前か奥か。y = 高さ(背に対して)・R = 半径
  const whirl = (c, o, q, front, a, { y = 0.45, R = 0.62, z = 0.17, n = 5, arms = 2, w = 210, up = 0 } = {}) => { if (a <= 0.01) return; const h = o.h; for (let j = 0; j < arms; j++) for (let i = 0; i < n; i++) { const an = q / w - i * 0.42 + j * TAU / arms, s = Math.sin(an); if ((s > 0) !== front) continue; const k = h * z * (1 - 0.09 * i) * (1 + 0.16 * s); B().spr(c, 'bqmStream', o.x + Math.cos(an) * h * R, o.y - h * (y + up * (j + i * 0.12)) + s * h * R * 0.28, k * 2.2, k, a * (1 - 0.13 * i), -Math.cos(an) * 0.34); } };
  // 花びらがひらひら降る(仲間1体ぶん)
  const rain = (c, o, k, n, a, sd = 0) => { if (a <= 0.01) return; const h = o.h; for (let i = 0; i < n; i++) { const v = msxFr(k / (900 + 500 * H(i + sd)) + H(i * 3 + sd) + 3); mochiPet(c, i, o.x + (H(i * 7 + sd) - 0.5) * h * 1.25 + Math.sin(v * 7 + i) * h * 0.07, o.y - h * 1.5 * (1 - v), h * (0.085 + 0.07 * H(i * 5 + sd)), k / 150 + i, a * msxEnv(v, 0, 1, 0.12, 0.12)); } };
  // 鈴・笛から出る音の輪(武器の先のまわり)
  const chime = (c, S, q, at9, beats, z = 1) => { if (at9) beats.forEach((t, i) => { const k = q - t; if (k < 0 || k > 380) return; for (const [d, m, a] of [[0, 1, 0.9], [80, 0.7, 0.65]]) { const u = (k - d) / 300; if (u > 0 && u < 1) msxPic(c, 'ring', at9[0], at9[1], S.ah * z * (0.12 + 0.66 * m * msxO3(u)), a * (1 - u), 0, 1, 1, i % 2 ? '#ffd76a' : '#ff8fc0'); } }); };
  // 体を描いて、武器の先の場所を返す
  const bodyAt = (c, S, q, o) => { const h = hold(S), M0 = [...c.M]; if (h) h.last = null; B().self(c, S, q, o); return (h && h.spot(M0)) || [S.ax + S.d * S.ah * 0.42, S.G - S.ah * 0.5]; };
  const row = (o) => ({ far: 1, stop: 0, pw: 1, m: [], brief: true, prep, sheets: ['hit'], rx: `-10 | 0 | ${o.len}`, cam: `-640 x0 d.5 y0 | ${o.len} x0 d.5 y0`, ...o });

  // ---- 桜もちの宴(鈴・毎ラウンド回復): 鈴を鳴らして高く舞い、昼の空の下でくるくる回る。手の先から出た花びらが弧をえがいて仲間へ流れ、ひとりずつを包んで降りそそぐ。足もとに桜がひらく ----
  {
    const REACH = [330, 190, 270], END = 1300, C = ['#ff7fb0', '#ffd0e4', '#fff2b8'], BEATS = [-440, -300, -160, -20, 120, 260, 400];
    const TURN = (q) => B().at('-340 0|-80 .7 i|430 2.3 l|620 3 o', q), FLY = (S, q) => Math.min(S.ah * 0.80, S.G - S.ah * 1.28) * B().at('-370 0|-130 .95 o|400 1|620 0 i', q);
    const wheel = (c, S, q, front) => { const E = msxEnv(q, -300, 560, 120, 160); if (E <= 0) return; const X = S.ax, Y = S.G - FLY(S, q) - S.ah * 0.56, t = TURN(q) * TAU; for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const an = t - 0.12 - i * 0.36 + j * Math.PI, sn = -Math.sin(an); if ((sn > 0) !== front) continue; const R = S.ah * (0.72 + 0.05 * i), z = S.ah * (0.15 + 0.028 * i) * (1 + 0.18 * sn); B().spr(c, 'bqmStream', X + S.d * Math.cos(an) * R, Y + sn * R * 0.27 + S.ah * (0.03 * i - 0.02), z * 2.2, z, E * (0.95 - 0.10 * i), S.d * Math.cos(an) * 0.32); } };
    M['bq:Mocchi・桜もちの宴・助'] = row({
      len: END, marks: { ring: -440, leap: -370, spin: -260, reach: [190, 270, 330], land: 620 }, reach: REACH,
      k: '-640 | -581 | -580 a0 l | -440 h.78 w1.15 o | -340 h1.12 w.93 | -220 h1 w1 | 580 h1 w1 | 620 | 680 h.82 w1.14 o | 770 h1.05 w.97 | 850 h1 w1 | 939 a0 | 940 a1 l | 1300',
      p: [{ t: [...BODY, ...SPIN, ...PET, 'bqmDay',  ...BQ_FX_KIT.need('dust')], b: (c, S, q) => { B().sky(c, S, 'bqmDay', 0.86 * msxEnv(q, -480, END - 40, 260, 300)); wheel(c, S, q, false); BQ_FX_KIT.dust(c, S, S.ax, S.ah * 1.1, q - 620, { wait: 0, step: 60, a: 0.8 }); },
        f: (c, S, q) => { if (q < -580 || q >= 940) return; const at = B().at, u = msxEnv(q, -340, 620, 120, 150), k = B().COMA(u > 0.02 ? TURN(q) : 0), sway = 0.16 * u * Math.sin(TURN(q) * TAU + 0.6), len = 1 + 0.40 * u * (0.25 + 0.75 * k.arm), hz = 1 + 0.3 * u, e = msxEz(msxEnv(q, -560, -250, 100, 120)), j = at('640 0|700 1 o|850 .9|940 0', q);
          const al = B().mixArm([msxLp(B().REST_L, 0.12, u) + sway + 1.5 * j, len, hz, -0.35 * u], [0.5, 1.12, 1.05], e), ar = B().mixArm([msxLp(B().REST_R, -3.26, u) + sway - 1.5 * j, len, hz, 0.35 * u], [-0.5 - Math.PI, 1.12, 1.05], e);
          const p = bodyAt(c, S, q, { skin: u > 0.02 ? k.skin : 'side', turnW: u > 0.02 ? k.face * k.w : 1, r: k.lean * u * S.d, up: FLY(S, q), al, ar, ll: [(0.20 + 0.10 * k.arm) * u], lr: [-(0.20 + 0.10 * k.arm) * u], w: at('-580 90|-520 46|-440 128|-370 60|-300 110|-240 8|560 8|660 120|730 56|800 116|870 74|940 90', q) });
          chime(c, S, q, p, BEATS, 0.9); wheel(c, S, q, true); } }],
      se: [['ring', 'mb-p-jingle', -8], ['leap', 'mb-p-leap', -10], ['spin', 'mb-p-whirl', -11], ['spin', 'mb-p-petals', -7], ['reach', 'mb-p-bell', -11], ['land', 'cb-heal', -8]],
      help: team({ reach: REACH, end: END, wordUp: 0.85, tex: ['aqGlint', 'hmFloor', 'bqmBloom', ...PET], dim: 0.02,
        pose: (p, k, i) => { const v = msxHop(k, 0, 300), w = msxHop(k, 300, 260); return { ...p, y: (p.y || 0) - v * 14 - w * 9, r: (p.r || 0) + 0.06 * Math.sin(k / 105) * msxEnv(k, 40, 760, 120, 240), sx: (p.sx || 1) * (1 - 0.04 * v), sy: (p.sy || 1) * (1 + 0.05 * v) }; },
        ground(c, o, k) { if (k <= -60) return; const h = o.h, out = 1 - msxPr(k, 600, 280), u = msxBk(msxPr(k, -60, 240)); msxPic(c, 'hmFloor', 0, 0, h * 1.55 * u, 0.95 * out, k / 1500); add(c, () => msxPic(c, 'orb', 0, 0, h * 2.0, 0.35 * out, 0, 1, 1, C[0])); add(c, () => { for (let j = 0; j < 2; j++) { const v = (k - j * 190) / 560; if (v > 0 && v < 1) msxPic(c, 'ring', 0, 0, h * (0.8 + 1.6 * msxO3(v)), 0.9 * (1 - v), 0, 1, 1, j ? C[2] : C[1]); } }); },
        lit: (put, k) => put(0.22 * msxDec(k, 0, 380), '#fff0d8'),
        back(c, o, k) { whirl(c, o, k, false, msxEnv(k, -30, 760, 120, 260), { y: 0.12, up: 0.20 }); },
        near(c, o, k, i) { whirl(c, o, k, true, msxEnv(k, -30, 760, 120, 260), { y: 0.12, up: 0.12 }); },
        front(c, o, k, i) { const h = o.h; if (!i) whirl(c, o, k, true, msxEnv(k, -30, 760, 120, 260), { y: 0.12, up: 0.10 }); rain(c, o, k, 8, msxEnv(k, 20, 940, 160, 240), i * 13); if (k > 0) add(c, () => L().kit().motes(c, k, 9, { k: 'aqGlint', x: o.x, y: o.y - h * 0.1, w: h * 0.9, v: h * 1.0, sp: 0.5, g: -h * 0.15, life: 720, lag: 300, s: h * 0.14, c: [C[2], '#c9ffb0', '#ffffff'], sd: i * 13 }));
          // 頭のまわりをゆっくり回る小さな花(しばらく続くしるし)
          const e = msxEnv(k, 80, 860, 160, 200); if (e > 0) for (let j = 0; j < 3; j++) { const a = k / 280 + j * TAU / 3, s = Math.sin(a); msxPic(c, 'bqmBloom', o.x + Math.cos(a) * h * 0.46, o.y + o.up - h * 1.08 + s * h * 0.08, h * 0.25, e * (0.75 + 0.25 * s), a); } },
        over(c, V, q) { const me = V.at(V.sd), fly = Math.min(me.h * 0.80, V.G - me.h * 1.28), A = [me.x, V.G - fly - me.h * 0.5]; [V.sd, ...V.mates].forEach((m, i) => { const o = V.at(m); if (i) flow(c, A, [o.x - (o.p.x || 0), o.y - o.h * 1.16], me.h * 0.10, q, REACH[i] - 420, REACH[i] + 60, me.h * 0.17, i * 5); }); } }),
    });
  }

  // ---- 桜の花守り(扇・守りアップ): 夜の紫の中、足を地に付けて低く回り、ぴたりと止まって扇をつき出す。花びらが仲間のまわりへ集まり、大きな花びらが下からせり上がって、壁になって閉じる ----
  {
    const REACH = [120, 200, 280], END = 1260, UP = -40, C = ['#b05cff', '#ff9cc8', '#fff0f7'];
    const TURN = (q) => B().at('-470 0|-330 .35 i|-150 1.4 l|-40 2 o', q);
    let TIP = null; // 扇の先(1つ前のコマ)。扇からひろがる輪を、体の後ろに描くため
    // 花びらの壁: 9枚が、下からせり上がって輪にならぶ。front = 手前の列
    const wall = (c, o, k, front, low = 0.56) => { const h = o.h, out = msxPr(k, 640, 240); if (k <= 0 || out >= 1) return; const n = 9, lock = msxDec(k, 210, 180); for (let i = 0; i < n; i++) { const an = i / n * TAU + 0.17, s = Math.sin(an); if ((s > 0.05) !== front) continue; const u = msxBk(msxPr(k, 14 * ((i * 4) % n), 190)), x = o.x + Math.cos(an) * h * 0.60, y = o.y + s * h * 0.17 + 4, z = h * (front ? low : 1.02) * u * (1 + 0.10 * lock) * (1 - 0.3 * out); if (z < 3) continue; c.save(); c.translate(x, y - out * h * 0.25); c.rotate(Math.cos(an) * (0.34 + 0.25 * out)); msxPic(c, 'hmPetal', 0, -z * 0.5, z, (front ? 0.86 : 0.95) * (1 - out), 0, 1.05); if (lock > 0.02) add(c, () => msxPic(c, 'hmPetal', 0, -z * 0.5, z, 0.5 * lock, 0, 1.05)); c.restore(); } };
    M['bq:Mocchi・桜の花守り・助'] = row({
      len: END, marks: { set: -560, spin: -400, fan: UP, reach: REACH, lock: 420 }, reach: REACH,
      k: '-640 | -581 | -580 a0 l | -480 h.84 w1.12 o | -380 h.96 w1.03 | -100 h.98 w1.02 | -40 h.88 w1.12 i | 70 h1.03 w.98 | 180 h1 w1 | 819 a0 | 820 a1 l | 1260',
      p: [{ t: [...BODY, ...SPIN, ...PET, 'bqmNight', ...BQ_FX_KIT.need('dust')], b: (c, S, q) => { B().sky(c, S, 'bqmNight', 0.80 * msxEnv(q, -540, END - 40, 280, 300)); { const p = TIP, e = q - UP; if (p && e > 0 && e < 300) { add(c, () => { msxPic(c, 'orb', p[0], p[1], S.ah * 1.5, 0.6 * (1 - e / 300), 0, 1, 1, C[1]); msxPic(c, 'ring', p[0], p[1], S.ah * (0.3 + 1.6 * msxO3(e / 300)), 1 - e / 300, 0, 1, 1, C[1]); }); } } const e = msxEnv(q, -420, 60, 120, 160); BQ_FX_KIT.dust(c, S, S.ax, S.ah * 1.3, q - UP, { wait: 0, step: 62, a: 0.7 }); whirl(c, { x: S.ax, y: S.G, h: S.ah }, q * 1.6, false, e, { y: 0.10, R: 0.80, z: 0.24, n: 6, w: 100, up: 0.34 }); },
        f: (c, S, q) => { if (q < -580 || q >= 820) return; const at = B().at, u = msxEnv(q, -470, UP, 110, 60), k = B().COMA(u > 0.02 ? TURN(q) : 0), on = msxEnv(q, UP - 10, 760, 90, 190), len = 1 + 0.30 * u * (0.25 + 0.75 * k.arm) + 0.18 * on, sway = 0.10 * u * Math.sin(TURN(q) * TAU);
          const al = [msxLp(msxLp(B().REST_L, -0.12, u), 0.16 + 0.05 * Math.sin(q / 90), on) + sway, len, 1.08, -0.2 * u], ar = [msxLp(msxLp(B().REST_R, -3.0, u), -3.55, on) + sway, len, 1.08, 0.2 * u];
          const p = bodyAt(c, S, q, { skin: u > 0.02 ? k.skin : 'side', turnW: u > 0.02 ? k.face * k.w : 1, r: k.lean * u * S.d + at('-60 0|20 .09 o|700 .05|800 0', q) * S.d, x: S.d * S.ah * at('-60 0|10 .10 o|700 .08|800 0', q), al, ar, ll: [0.18 * Math.max(u * k.arm, on)], lr: [-0.18 * Math.max(u * k.arm, on)], w: at('-580 -74|-440 -20|-60 -20|10 -62 b|700 -66|820 -74', q), wz: at('-560 1|-380 1.5|700 1.5|810 1', q) });
          whirl(c, { x: S.ax, y: S.G, h: S.ah }, q * 1.6, true, msxEnv(q, -420, 60, 120, 160), { y: 0.10, R: 0.80, z: 0.24, n: 6, w: 100, up: 0.34 }); TIP = p; } }],
      se: [['set', 'mb-p-stance', -11], ['spin', 'mb-p-whirl', -9], ['fan', 'mb-p-gust', -6], ['fan', 'mb-p-petals', -6], ['reach', 'mb-p-bloom-s', -9], ['lock', 'bt-guard', -6]],
      help: team({ reach: REACH, end: END, tex: ['aqGlint', 'hmPetal', ...PET], dim: 0.02, shake: [[UP, 4]],
        pose: (p, k) => { const v = msxDec(k, 200, 260); return k < 0 ? p : { ...p, sx: (p.sx || 1) * (1 + 0.08 * v), sy: (p.sy || 1) * (1 - 0.08 * v) }; },
        ground(c, o, k) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 620, 240); add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.1, 0.65 * out, 0, 1, 1, C[0]); const v = (k - 200) / 420; if (v > 0 && v < 1) msxPic(c, 'ring', 0, 0, h * (0.9 + 1.7 * msxO3(v)), 1 - v, 0, 1, 1, C[1]); }); },
        lit: (put, k) => put(0.28 * msxDec(k, 200, 300), '#ffd8ee'),
        back(c, o, k) { if (k > 0) add(c, () => msxPic(c, 'orb', o.x, o.y - o.h * 0.5, o.h * 1.9, 0.5 * (1 - msxPr(k, 620, 240)), 0, 1, 1, C[0])); wall(c, o, k, false); },
        near(c, o, k, i, V, q) { const me = V.at(V.sd); flow(c, [me.x + me.h * 0.42, V.G - me.h * 0.55], [o.x - (o.p.x || 0), o.y - o.h * 0.25], me.h * 0.30, q, UP, REACH[i] + 30, me.h * 0.17, i * 5 + 2, 6, 120); wall(c, o, k, true); },
        front(c, o, k, i, V) { const h = o.h; if (!i) wall(c, o, k, true, 0.42); if (k > 200) { const v = msxPr(k, 210, 330); if (v < 1) add(c, () => msxPic(c, 'aqGlint', o.x - h * 0.5 + h * v, o.y - h * (0.35 + 0.5 * v), h * 0.42 * Math.sin(Math.PI * v), 1, 0.3)); } if (k > 200) add(c, () => L().kit().motes(c, k - 200, 7, { k: 'aqGlint', x: o.x, y: o.y - h * 0.5, v: h * 0.95, g: h * 0.25, life: 520, s: h * 0.13, c: [C[2], C[1]], sd: i * 5 + 2 })); const e = k - 640; if (e > 0) for (let j = 0; j < 9; j++) { const u = e / (420 + 200 * H(j + i)); if (u < 1) mochiPet(c, j, o.x + (H(j * 7 + i) - 0.5) * h * 1.3 + e * 0.05, o.y - h * (0.2 + 0.8 * H(j * 3 + i)) - h * 0.35 * msxO3(u), h * 0.13, e / 90 + j, (1 - u)); } },
      }),
    });
  }

  // ---- もちもちガード(籠手・かばう): 仲間の前へぴょんと出て、息をすいこみ、「もちっ」と大きくふくらむ。両手をひろげて、ぼよんと揺れて立ちふさがる ----
  {
    const END = 1360, UP = 0, REACH = [0, 70, 70], C = ['#ff8fb8', '#ffd9e8', '#fff6e0'];
    const tall = (S) => S.W <= S.H, big = (S) => tall(S) ? 1.26 : Math.min(1.62, (S.G - S.H * 0.15) / S.ah);
    // 両手を開いた時に手甲が敵へ届かない所で止まる。横の狭い画面では、膨らんだ時の揺れの分も空ける。
    const spot = (S) => Math.min(S.W * (tall(S) ? 0.42 : 0.46), S.ax + (S.tx - S.ax) * (tall(S) ? 0.36 : 0.52), S.tx - S.tw * 0.52 - S.ah * big(S) * (tall(S) ? 0.68 : 0.78));
    M['bq:Mocchi・もちもちガード・助'] = row({
      len: END, marks: { hop: -480, breath: -250, swell: UP, wob: 150, back: 720, land: 940 }, reach: REACH,
      k: '-640 | -581 | -580 a0 l | -1 | 0 | 1059 a0 | 1060 a1 l | 1360',
      p: [{ t: [...BODY, 'hmFloor', ...BQ_FX_KIT.need('dust')], b: (c, S, q) => { BQ_FX_KIT.dim(c, S, 0.34 * msxEnv(q, -500, 800, 260, 300), '#3a1026'); const X = spot(S), h = S.ah, e = q - UP; BQ_FX_KIT.dust(c, S, X, h * 1.1, q + 250, { wait: 0, step: 50, a: 0.7 }); BQ_FX_KIT.dust(c, S, X, h * 2.4 * big(S) / 1.5, e, { wait: 0, step: 66 }); if (e > 0) { add(c, () => { msxPic(c, 'orb', X, S.G - h * 0.7, h * 3.4, 0.8 * msxDec(e, 0, 520), 0, 1, 1, C[0]); }); msxPic(c, 'hmFloor', X, S.G - h * 0.78, h * (1.5 + 1.3 * msxO3(e / 200)), 0.9 * (1 - msxEz(msxPr(e, 200, 300))), 0.3 + e / 900); for (let i = 0; i < 3; i++) { const v = (e - i * 95) / 420; if (v > 0 && v < 1) add(c, () => msxPic(c, 'ring', X, S.G - h * 0.72, h * big(S) * (0.9 + 1.2 * msxO3(v)), 0.95 * (1 - v), 0, 0.92, 1, i % 2 ? C[2] : C[0])); } } BQ_FX_KIT.dust(c, S, S.ax, h * 0.9, q - 940, { wait: 0, step: 55, a: 0.7 }); },
        f: (c, S, q) => { if (q < -580 || q >= 1060) return; const at = B().at, h = S.ah, Z = big(S), X = spot(S) - S.ax, u = at('-250 0|-60 .16 o|0 1 i|760 1|860 0 i', q), e = q - UP, wob = e > 0 ? 0.13 * Math.sin(e / 47) * Math.exp(-e / 210) + 0.02 * Math.sin(e / 95) * msxEnv(e, 200, 760, 100, 100) : 0;
          const go = at('-480 0 |-250 1 l|760 1|940 0 l', q), hop = msxHop(q, -480, 230) * 0.42 + msxHop(q, 760, 180) * 0.55, sq = at('-580 0|-490 1 o|-430 -.3|-255 0|-215 .9 o|-90 -.35|0 0|720 0|775 .5 o|830 -.3|940 0|985 .9 o|1060 0', q), op = msxEnv(q, -70, 800, 80, 120);
          const sx = (1 + 0.24 * u) * (1 + 0.14 * sq + wob), sy = 1 - 0.18 * sq - wob * 0.8; if (q > -30 && q < 26) add(c, () => msxPic(c, 'orb', S.ax + X, S.G - h * 0.6, h * 2.2, 0.5, 0, 1, 1, C[1]));
          B().self(c, S, q, { h: h * (1 + (Z - 1) * u), sx, sy, x: X * go, up: h * hop, skin: 'side', belly: 0.55 * u + 0.35 * at('-215 0|-90 1|0 0', q), r: S.d * at('-480 0|-380 .16|-250 0|-110 -.10|0 .03 i|760 0|850 -.14|940 0', q), al: [msxLp(B().REST_L, 0.20 + wob * 1.6, op), msxLp(1, tall(S) ? 0.62 : 0.92, op), msxLp(1, 1.18, op)], ar: [msxLp(B().REST_R, -2.62 - wob * 1.6, op), msxLp(1, tall(S) ? 0.62 : 0.86, op), msxLp(1, 1.18, op)], ll: [0.16 * op], lr: [-0.16 * op] });
          if (e > 0 && e < 520) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3 * H(i), v = msxPr(e, H(i * 3) * 60, 420); if (v > 0 && v < 1) mochiPet(c, i, S.ax + X + Math.cos(a) * h * (0.7 + 1.1 * msxO3(v)), S.G - h * 0.75 + Math.sin(a) * h * (0.6 + 0.8 * msxO3(v)), h * 0.14, e / 80 + i, 1 - v); } } }],
      se: [['hop', 'mb-p-leap', -9], ['breath', 'mb-p-breath-in', -8], ['swell', 'mb-p-boing', -4], ['swell', 'mb-p-stomp', -9], ['wob', 'bt-guard', -8], ['back', 'mb-p-pop', -10], ['land', 'mb-p-tap', -10]],
      help: team({ reach: REACH, end: END, word: 830, tex: ['aqGlint', 'hpDome'], dim: 0.14, shake: [[UP, 12]],
        pose: (p, k, i) => { if (!i || k < 0) return p; const v = msxHop(k, 0, 220), s = msxEnv(k, 200, 760, 120, 160); return { ...p, y: (p.y || 0) - v * 10, sx: (p.sx || 1) * (1 + 0.06 * s), sy: (p.sy || 1) * (1 - 0.08 * s) }; },
        ground(c, o, k, i) { if (!i || k <= 0) return; add(c, () => { msxPic(c, 'orb', 0, 0, o.h * 1.9, 0.5 * (1 - msxPr(k, 620, 240)), 0, 1, 1, C[0]); const v = k / 460; if (v < 1) msxPic(c, 'ring', 0, 0, o.h * (0.7 + 1.5 * msxO3(v)), 1 - v, 0, 1, 1, C[1]); }); },
        lit: () => {},
        near(c, o, k, i, V) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 640, 240); add(c, () => { msxPic(c, 'hpDome', o.x, o.y + o.up - h * 0.5, L().fitX(V, o.x, h * msxLp(0.7, 1.28, msxBk(k / 170))), 0.6 * out * msxCl(k / 60), 0, 1, 1, '#ffb8d4'); L().kit().motes(c, k, 6, { k: 'aqGlint', x: o.x, y: o.y - h * 0.5, v: h * 0.9, g: h * 0.2, life: 560, s: h * 0.12, c: [C[2], C[1]], sd: i * 7 }); }); } }),
    });
  }

  // ---- 枝垂れ桜(笛・回復と復活): 笛を吹くと、夕やけの空から満開の枝が、仲間の上へするするおりてくる。枝がゆれて花が光り、花びらが降って、倒れていた子が起き上がる ----
  {
    const REACH = [240, 120, 180], END = 1480, C = ['#ff9a5c', '#ffd9a0', '#fff4e2'], BEATS = [-420, -290, -160, -30, 100, 230, 360, 490, 620];
    const boughs = (c, V, q, front) => { const a = msxEnv(q, -560, 1340, 160, 300); if (a <= 0 || !V) return; const P = [V.sd, ...V.mates].map((m) => V.at(m)), x0 = Math.min(...P.map((o) => o.x - (o.p.x || 0))) - P[0].h * 0.62, x1 = Math.max(...P.map((o) => o.x - (o.p.x || 0))) + P[0].h * 0.62, n = Math.max(5, Math.min(9, Math.round((x1 - x0) / P[0].h * 3))), h = V.G * 1.02; for (let i = 0; i < n; i++) { const f = i % 3 === 1; if (f !== front) continue; const g = msxO3(msxPr(q, -560 + 60 * ((i * 4) % n), 640)), low = V.G - P[0].h * (front ? 1.12 + 0.16 * H(i * 3) : 0.62 + 0.42 * H(i * 5)), L9 = h * (front ? 0.66 : 0.92), sway = 0.05 * Math.sin(q / 330 + i * 1.3) + 0.05 * msxDec(q, 100, 500) * Math.sin(q / 60 + i), X = msxLp(x0, x1, (i + 0.5) / n); c.save(); c.a *= a; c.translate(X, low - L9 - (1 - g) * h * 1.1); c.rotate(sway); c.img(`bqmBough${i % 3}`, -L9 * 0.13, 0, L9 * 0.26, L9, [0, 0, 1, 1]); c.restore(); } };
    let V9 = null;
    // 体のまわり(顔の外)に、つぎつぎひらく花
    const blooms = (c, o, k) => { if (k <= 0) return; const h = o.h; for (const [j, [u, v, z]] of [[-0.60, 0.10, 0.25], [0.60, 0.16, 0.22], [-0.66, 0.44, 0.19], [0.66, 0.50, 0.24], [-0.30, 0.02, 0.18], [0.34, 0.03, 0.20]].entries()) { const g = msxBk(msxPr(k, 60 + j * 55, 150)) * (1 - msxEz(msxPr(k, 720 + j * 20, 200))); if (g > 0.02) B().spr(c, 'bqmBloom', o.x + u * h, o.y - v * h, h * z * g, h * z * g, 1, j + k / 1500); } };
    M['bq:Mocchi・枝垂れ桜・助'] = row({
      len: END, marks: { play: -480, grow: -520, reach: [120, 180, 240], up: 420 }, reach: REACH,
      k: '-640 | -581 | -580 a0 l | 1019 a0 | 1020 a1 l | 1480',
      p: [{ t: [...BODY, ...PET, 'bqmBough0', 'bqmBough1', 'bqmBough2', 'bqmBloom', 'bqmEve', 'bqmNote'], b: (c, S, q) => { B().sky(c, S, 'bqmEve', 0.92 * msxEnv(q, -580, END - 40, 300, 320)); boughs(c, V9, q, false); },
        f: (c, S, q) => { if (q < -580 || q >= 1020) return; const at = B().at, e = msxEz(msxEnv(q, -560, 940, 200, 180)), sw = Math.sin(q / 190); const p = bodyAt(c, S, q, { skin: 'side', al: B().mixArm([B().REST_L], [1.36, 0.56, 1], e), ar: [msxLp(B().REST_R, -2.5 - 0.16 * sw, e)], top: e > 0.35, w: msxLp(-72, at('-580 -72|-380 9|900 9', q) + 5 * Math.sin(q / 150), e), r: 0.05 * sw * e * S.d, up: S.ah * 0.02 * Math.abs(sw) * e, sx: 1 - 0.015 * sw * e, sy: 1 + 0.015 * sw * e });
          chime(c, S, q, p, BEATS.filter((_, i) => i % 2 === 0), 0.7); BEATS.forEach((t, i) => { const u = (q - t) / 780; if (u <= 0 || u >= 1) return; const d = i % 2 ? 1 : -1, x = p[0] - S.d * S.ah * 0.35 + d * S.ah * (0.10 + 0.55 * u) + Math.sin(u * 8 + i) * S.ah * 0.07, y = p[1] - S.ah * (0.45 + 0.75 * msxO3(u)); msxPic(c, 'bqmNote', x, y, S.ah * 0.22, msxEnv(u, 0, 1, 0.12, 0.3), 0.2 * Math.sin(q / 80 + i * 2), 1, 1, ['#ffe27a', '#ffffff', '#ffb3da'][i % 3]); }); } }],
      se: [['play', 'mb-p-vine', -10], ['grow', 'mb-p-petals', -9], ['play', 'mb-p-ripple', -10, 1.2], ['reach', 'mb-p-bloom-s', -9], ['up', 'cb-heal', -7]],
      help: (x, o) => { const l = team({ reach: REACH, end: END, tex: ['aqGlint', 'hpRise', ...PET, 'bqmBloom', 'bqmBough0', 'bqmBough1', 'bqmBough2'], dim: 0.02,
        pose: (p, k) => { V9 = l.V9; const v = msxHop(k, 0, 320); return k < 0 ? p : { ...p, y: (p.y || 0) - v * 16, r: (p.r || 0) + 0.045 * Math.sin(k / 130) * msxEnv(k, 100, 900, 160, 260), sx: (p.sx || 1) * (1 - 0.04 * v), sy: (p.sy || 1) * (1 + 0.06 * v) }; },
        ground(c, q9, k) { if (k <= 0) return; const h = q9.h, out = 1 - msxPr(k, 720, 300); add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.2, 0.75 * out, 0, 1, 1, C[0]); for (let j = 0; j < 2; j++) { const v = (k - j * 200) / 560; if (v > 0 && v < 1) msxPic(c, 'ring', 0, 0, h * (0.7 + 1.6 * msxO3(v)), 0.9 * (1 - v), 0, 1, 1, C[1]); } }); },
        lit: (put, k) => put(0.28 * msxDec(k, 0, 520), '#ffe2b0'),
        back(c, q9, k) { if (k <= 0) return; const h = q9.h, out = 1 - msxPr(k, 640, 320); add(c, () => { msxPic(c, 'orb', q9.x, q9.y - h * 0.5, h * 1.9, 0.5 * out, 0, 1, 1, C[0]); for (let j = 0; j < 4; j++) { const f = j / 1.5 - 1, z = h * (1.6 - 0.4 * Math.abs(f)) * msxO3(k / 220); msxPic(c, 'hpRise', q9.x + f * h * 0.46, q9.y + 4 - z * 0.5, z, out * 0.42, f * 0.12, 1, 1, j % 2 ? C[1] : '#ff8fb0'); } }); },
        near(c, q9, k) { blooms(c, q9, k); },
        front(c, q9, k, i) { const h = q9.h; rain(c, q9, k + 400, 9, msxEnv(k, -260, 1100, 300, 260), i * 17); if (k > 0) { if (!i) blooms(c, q9, k); add(c, () => L().kit().motes(c, k, 10, { k: 'aqGlint', x: q9.x, y: q9.y, w: h, v: h * 1.3, sp: 0.4, life: 760, lag: 320, s: h * 0.14, c: C, sd: i * 11 + 4 })); } },
        over(c, V, q) { l.V9 = V9 = V; boughs(c, V, q, true); } })(x, o), cam = l.cam; l.cam = (cm, V) => { l.V9 = V9 = V; cam(cm, V); }; return l; },
    });
  }
})();
