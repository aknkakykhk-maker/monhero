// ビートクエストの「味方を助ける武器の技」のうち、スエゾーの4つ(社長 r1226-269・272)。書き方と、仲間に重ねる光の組み立ては beat-quest-help.js
//   体・舌・目・音符は beat-quest-suezo.js の物(BQ_FX_KIT.suezo)。顔はいつもの絵のまま。のびるのは舌だけ
//   目の2つは、癒しのまなざし = 緑・仲間の方を向いて、目から光の輪を送る / 見切りの目 = 青・敵を見すえて、仲間の頭の上に目がひらく、で分ける
(() => {
  const M = MSX_FX_MOVES.bqfoe || (MSX_FX_MOVES.bqfoe = {}), T = MSX_FX_TEX, H = msxFxRnd, TAU = MSX_FX_TAU, X = BQ_FX_KIT, B = () => X.suezo, L = () => X.help, add = (c, f) => { c.add = 1; f(); c.add = 0; };
  const FACE = (...n) => [...new Set(['n', ...n])].flatMap((k) => [`bqsF_${k}`, `bqsU_${k}`]).concat('bqsTail', 'bqsTongueH'), GREEN = '#37d67a', CYAN = '#4fb4ff';
  // いまの舞台(仲間のいる所)。体を描く方(S)からは仲間の場所が見えないので、重ねる側が毎コマここへ置く
  let V9 = null; const team = (D) => (x, o) => { const l = L().team(D)(x, o), cam = l.cam, pose = l.pose; V9 = null; l.cam = (cm, V) => { V9 = V; cam(cm, V); }; l.pose = (id, p, V) => { V9 = V; return pose(id, p, V); }; return l; };
  const mate = (i) => (V9 && V9.mates[i - 1] ? V9.at(V9.mates[i - 1]) : null), side = (S, i) => { const o = mate(i); return o ? Math.sign(o.x - (o.p.x || 0) - S.ax) || S.d : 0; };
  const row = (o) => ({ far: 1, stop: 0, pw: 1, m: [], brief: true, prep: (me) => B().prep(me), sheets: ['hit'], rx: `-10 | 0 | ${o.len}`, cam: `-640 x0 d.5 y0 | ${o.len} x0 d.5 y0`, ...o });
  // 逆を向いた時の S(体・舌・武器が、まとめて左右に返る)
  const turned = (S, d) => (d === S.d ? S : Object.create(S, { d: { value: d } }));
  // 体。武器を持っていれば、舌と武器も。戻り値 = [体, 武器の先]
  const body = (c, S, q, D) => { const W = B().HOLD9(S); if (W) { if (W.seam(q) === null) return [null, null]; const p = B().stance(S, q, D, W); msxPic(c, 'shad', p.x, S.G + 2, S.ah * 0.34, 0.7 * (1 - 0.5 * msxCl((S.G - p.y) / S.ah))); B().armed(c, S, p, W); return [p, B().blade(S, q, D, W)[2]]; } const at = (n, d) => (D[n] == null ? d : B().at(D[n], q)); return [B().self(c, S, q, { face: B().faceAt(D.face, q), x: S.d * S.ah * at('o', 0), up: S.ah * at('y', 0), r: S.d * at('r', 0), tail: at('tail', 0) }), null]; };
  // 目の形の光(地面に平たく置く): ふちのまつげと、ひとみ
  T.hsEye = [300, 240, (x) => { x.translate(150, 126); x.lineCap = x.lineJoin = 'round'; const lid = () => { x.beginPath(); x.moveTo(-122, 0); x.bezierCurveTo(-62, -84, 62, -84, 122, 0); x.bezierCurveTo(62, 78, -62, 78, -122, 0); x.closePath(); }; for (const [a, b, w] of [[0.5, 18, 13], [1, 4, 8]]) { x.shadowColor = '#fff'; x.shadowBlur = b; x.strokeStyle = `rgba(255,255,255,${a})`; x.fillStyle = `rgba(255,255,255,${a * 0.9})`; x.lineWidth = w; lid(); x.stroke(); for (let i = -3; i <= 3; i++) { const u = i / 3.4, X0 = u * 104, Y0 = -62 * (1 - u * u) - 6; x.beginPath(); x.moveTo(X0, Y0); x.quadraticCurveTo(X0 + u * 14, Y0 - 20, X0 + u * 30, Y0 - 34 + 12 * Math.abs(u)); x.stroke(); } x.beginPath(); x.arc(0, 2, 42, 0, TAU); x.arc(0, 2, 26, 0, TAU, true); x.fill(); x.beginPath(); x.ellipse(0, 2, 11, 20, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(-22, -18, 9, 0, TAU); x.fill(); } x.shadowBlur = 0; }];
  // 朝の空(目覚めの歌)と、のぼる日の光
  T.hsDawn = [16, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); [[0, '#6fa8ea'], [0.30, '#b9d8f6'], [0.50, '#ffe9c2'], [0.64, '#ffd27a'], [0.74, '#f6b46a'], [1, '#b9825c']].forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.fillRect(0, 0, 16, 256); }];
  T.hsSun = [420, 420, (x) => { x.translate(210, 210); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + 0.1 * H(i), w = 0.05 + 0.055 * H(i * 3), l = 206 * (0.72 + 0.28 * H(i * 5)), g = x.createRadialGradient(0, 0, 30, 0, 0, l); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.5, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * l, Math.sin(a - w) * l); x.lineTo(Math.cos(a + w) * l, Math.sin(a + w) * l); x.fill(); } const g = x.createRadialGradient(0, 0, 0, 0, 0, 120); [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.85)'], [0.52, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']].forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 120, 0, TAU); x.fill(); }];
  // 目から仲間へ流れる、光の輪の列。u = 出てから届くまで
  const waves = (c, A, P, h, q, t0, t1, col, n = 5) => { const an = Math.atan2(P[1] - A[1], P[0] - A[0]); for (let i = 0; i < n; i++) { const u = (q - t0 - i * 52) / (t1 - t0); if (u <= 0 || u >= 1) continue; const e = msxEz(u), z = h * (0.10 + 0.34 * e), x = msxLp(A[0], P[0], e), y = msxLp(A[1], P[1], e) - Math.sin(Math.PI * e) * h * 0.22; B().hoop(c, x, y, z * 0.46, z, msxPr(e, 0.10, 0.16) * msxEnv(u, 0, 1, 0.1, 0.18), col[i % col.length], an); if (i % 2 === 0) add(c, () => msxPic(c, 'aqGlint', x, y, h * 0.24, msxPr(e, 0.2, 0.2) * msxEnv(u, 0, 1, 0.1, 0.2), u * 3, 1, 1, '#ffffff')); } };

  // ---- 癒しのまなざし(鈴・毎ラウンド回復+ガッツ): 鈴を鳴らし、ぴょんと仲間の方へ向き直って、目をとじる。ぱちっとひらいた目から、やわらかい緑の光の輪が仲間へ流れて、包む。もう片方の仲間へも向いて、もう一度 ----
  {
    const REACH = [430, 110, 330], END = 1300, C = [GREEN, '#c8ffb0', '#fff6c4'], T2 = 150;
    const dir = (S, q) => (q < -300 ? S.d : q < T2 ? side(S, 1) || S.d : q < 640 ? side(S, 2) || side(S, 1) || S.d : S.d);
    const BD = { face: '-640 joy|-400 shut|-120 n|60 joy|110 shut|205 n|420 joy|900 n', o: '-640 0', y: '-480 0|-400 .07 o|-340 0 i|-330 0|-250 .16 o|-160 0 i|120 0|190 .16 o|270 0 i|600 0|680 .14 o|760 0 i', sx: '-600 1|-340 1.08|-296 .72 l|-250 .98|-160 1.10|-100 .97|0 1.02|100 1.06|150 .72 l|200 .98|270 1.09|340 1|590 1.06|640 .74 l|690 .98|760 1.08|850 1', sy: '-600 1|-340 .92|-250 1.05|-160 .88|-100 1.07|0 1|100 .94|200 1.05|270 .90|340 1.03|430 1|590 .95|690 1.04|760 .92|850 1', r: '-480 0|-420 -.06|-340 0|-120 0|-40 .10|60 .08|140 0|280 .10|460 .08|600 0',
      hx: '-640 .44|-480 .66|-330 .64|-296 .36 l|-240 .54|-60 .46|100 .46|150 .28 l|210 .50|580 .48|640 .28 l|700 .44', hy: '-640 .30|-480 .38|-330 .34|-60 .28|210 .28|700 .30', w: '-640 92|-520 60|-460 126|-400 56|-340 118|-260 92|-60 100|0 80|100 96|260 84|400 98|600 92', wz: '-640 1|-480 1.5|-260 1.5|-60 1.15|600 1.15|800 1' };
    M['bq:Suezo・癒しのまなざし・助'] = row({
      len: END, marks: { ring: -470, turn: -300, gaze: -110, reach: [110, 330, 430], turn2: T2, rest: 520 }, reach: REACH,
      k: '-640 | -581 | -580 a0 l | 899 a0 | 900 a1 l | 1300',
      p: [{ t: [...FACE('joy', 'shut'), 'bqsHalo', 'bqsHaloC', ...X.need('dust')], b: (c, S, q) => { X.dim(c, S, 0.44 * msxEnv(q, -560, END - 80, 320, 340), '#06281a'); },
        f: (c, S, q) => { if (q < -580 || q >= 900) return; const S9 = turned(S, dir(S, q)), [p, tip] = body(c, S9, q, BD); if (!p) return; const e = B().eyeOf(S9, p), h = S.ah;
          if (tip) for (const [i, t] of [-460, -340].entries()) { const u = (q - t) / 320; if (u > 0 && u < 1) msxPic(c, 'ring', tip[0], tip[1], h * (0.12 + 0.6 * msxO3(u)), 0.9 * (1 - u), 0, 1, 1, i ? '#ffe27a' : '#8fe8a8'); }
          for (const t of [-120, 205]) { const v = q - t; if (v > 0 && v < 380) add(c, () => { msxPic(c, 'orb', e[0], e[1], h * 1.0, 0.36 * (1 - v / 380), 0, 1, 1, C[0]); msxPic(c, 'aqGlint', e[0] - S9.d * h * 0.13, e[1] - h * 0.13, h * (0.22 + 0.24 * msxO3(v / 200)), 1 - v / 380, v / 500); }); }
          for (const i of [1, 2]) { const o = mate(i); if (o) waves(c, e, [o.x - (o.p.x || 0), o.y - o.h * 0.55], o.h, q, i === 1 ? -115 : 210, REACH[i] + (i === 1 ? 0 : 40), [C[0], '#8ff0b0', C[1]]); } } }],
      se: [['ring', 'mb-p-bell', -9], ['turn', 'mb-p-squeak', -14], ['gaze', 'mb-p-eye', -7], ['gaze', 'mb-p-ripple', -9, 1.2], ['turn2', 'mb-p-blink', -10], ['reach', 'mb-p-sparkle', -12], ['rest', 'cb-heal', -8]],
      help: team({ reach: REACH, end: END, tex: ['aqGlint', 'hsEye', 'hpRise'], dim: 0.20,
        pose: (p, k) => { const v = msxHop(k, 0, 320); return { ...p, y: (p.y || 0) - v * 11, r: (p.r || 0) + 0.04 * Math.sin(k / 120) * msxEnv(k, 80, 760, 140, 260), sx: (p.sx || 1) * (1 - 0.04 * v), sy: (p.sy || 1) * (1 + 0.06 * v) }; },
        ground(c, o, k) { if (k <= -40) return; const h = o.h, out = 1 - msxPr(k, 560, 300), u = msxBk(msxPr(k, -40, 220)); add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.0, 0.55 * out * msxCl(k / 120 + 0.4), 0, 1, 1, C[0]); msxPic(c, 'hsEye', 0, 0, h * 1.25 * u, out, 0, 1, 1, C[1]); for (let j = 0; j < 2; j++) { const v = (k - j * 190) / 560; if (v > 0 && v < 1) msxPic(c, 'ring', 0, 0, h * (0.7 + 1.7 * msxO3(v)), 0.9 * (1 - v), 0, 1, 1, j ? C[2] : C[1]); } }); },
        lit: (put, k) => put(0.26 * msxDec(k, 0, 420), '#fff4cc'),
        back(c, o, k) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 460, 320); add(c, () => { msxPic(c, 'orb', o.x, o.y - h * 0.5, h * 1.7, 0.5 * out, 0, 1, 1, C[0]); for (let j = 0; j < 4; j++) { const f = j / 1.5 - 1, z = h * (1.4 - 0.4 * Math.abs(f)) * msxO3(k / 200); msxPic(c, 'hpRise', o.x + f * h * 0.44, o.y + 4 - z * 0.5, z, out * 0.4, f * 0.12, 1, 1, j % 2 ? C[1] : C[0]); } }); },
        front(c, o, k, i) { const h = o.h; if (k > 0) add(c, () => L().kit().motes(c, k, 11, { k: 'aqGlint', x: o.x, y: o.y - h * 0.1, w: h * 0.9, v: h * 1.0, sp: 0.5, g: -h * 0.15, life: 720, lag: 300, s: h * 0.13, c: [C[2], C[1], C[0]], sd: i * 13 }));
          const e = msxEnv(k, 60, 800, 160, 200); if (e > 0) add(c, () => { for (let j = 0; j < 3; j++) { const a = k / 260 + j * TAU / 3, s = Math.sin(a); msxPic(c, 'aqGlint', o.x + Math.cos(a) * h * 0.46, o.y + o.up - h * 1.06 + s * h * 0.08, h * 0.30, e * (0.7 + 0.3 * s), 0, 1, 1, j ? C[1] : C[2]); } }); } }),
    });
  }

  // ---- 見切りの目(扇・守りアップ+ガッツ): 目を細めて敵を見すえ、扇を「ぱっ」とひらいて前へ出す。仲間の頭の上に、青く光る目がひらいて敵の動きを追い、すっと閉じると、目の紋の入った守りの光になって包む ----
  {
    const REACH = [90, 170, 250], END = 1280, UP = -40, SEE = 330, C = ['#2f6bff', '#8fd0ff', '#eaf6ff'];
    const FD = { face: '-640 n|-470 sly|430 n|620 joy|900 n', o: '-640 0|-470 -.05|-90 -.09|0 .10 i|500 .06|860 0', sx: '-600 1|-470 1.07|-110 1.12|-20 .95 i|90 1.03|240 1', sy: '-600 1|-470 .92|-110 .86|-20 1.07 i|90 .97|240 1', r: '-600 0|-110 -.12|-10 .10 i|480 .05|800 0',
      hx: '-640 .44|-470 .60|-120 .70|-20 .80 i|480 .72|860 .44', hy: '-640 .30|-470 .40|-120 .56|-20 .44 i|480 .42|860 .30', w: '-640 -74|-470 -86|-120 -128|-20 -24 i|60 -34|480 -40|860 -74', wz: '-640 1|-470 1.7|480 1.9|800 1' };
    M['bq:Suezo・見切りの目・助'] = row({
      len: END, marks: { set: -560, narrow: -430, fan: UP, open: [90, 170, 250], lock: SEE + 90 }, reach: REACH,
      k: '-640 | -581 | -580 a0 l | 859 a0 | 860 a1 l | 1280',
      p: [{ t: [...FACE('sly', 'joy'), 'bqsHalo', 'bqsHaloC', ...X.need('dust')], b: (c, S, q) => { X.dim(c, S, 0.46 * msxEnv(q, -540, END - 80, 320, 340), '#061230'); X.dust(c, S, S.ax, S.ah * 1.1, q - UP, { wait: 0, step: 60, a: 0.6 }); },
        f: (c, S, q) => { if (q < -580 || q >= 860) return; const [p, tip] = body(c, S, q, FD); if (!p) return; const e = B().eyeOf(S, p), h = S.ah, a = msxEnv(q, -430, 40, 260, 160), v = q - UP;
          if (a > 0) add(c, () => { msxPic(c, 'orb', e[0], e[1], h * (0.7 + 0.05 * Math.sin(q / 40)), a * 0.5, 0, 1.2, 0.8, C[0]); });
          for (let i = 0; i < 3; i++) { const u = (q + 400 - i * 110) / 300; if (u > 0 && u < 1) B().hoop(c, e[0], e[1], h * 0.75 * (1 - msxEz(u)) + h * 0.12, h * 0.6 * (1 - msxEz(u)) + h * 0.09, Math.sin(Math.PI * u) * 0.8, i % 2 ? C[1] : CYAN); }
          if (v > 0 && v < 420) { const u = v / 420; add(c, () => { msxPic(c, 'aqGlint', e[0] - S.d * h * 0.14, e[1] - h * 0.10, h * (0.22 + 0.2 * msxO3(v / 160)), 1 - u, 0.2); }); B().hoop(c, e[0], e[1], h * (0.2 + 1.9 * msxO3(u)), h * (0.14 + 1.4 * msxO3(u)), 1 - u, CYAN); if (tip) add(c, () => msxPic(c, 'orb', tip[0], tip[1], h * 1.0, 0.5 * (1 - u), 0, 1, 1, C[1])); } } }],
      se: [['set', 'mb-p-stance', -11], ['narrow', 'mb-p-gather', -10, 1.2], ['fan', 'mb-p-card-fan', -6], ['fan', 'mb-p-eye', -6], ['open', 'mb-p-appear', -11, 1.2], ['lock', 'bt-guard', -6]],
      help: team({ reach: REACH, end: END, word: SEE + 110, tex: ['aqGlint', 'hsEye', 'hpDome', 'bqsEye', 'bqsEyeGlow'], dim: 0.20, shake: [[UP, 4]],
        pose: (p, k, i) => { const v = msxDec(k + REACH[i], SEE + 90, 260); return k < 0 ? p : { ...p, sx: (p.sx || 1) * (1 + 0.09 * v), sy: (p.sy || 1) * (1 - 0.09 * v) }; },
        ground(c, o, k, i, V, q) { const g = q - SEE - 80; if (g <= 0) return; const h = o.h, out = 1 - msxPr(g, 480, 260); add(c, () => { msxPic(c, 'orb', 0, 0, h * 2, 0.6 * out, 0, 1, 1, C[0]); const v = g / 440; if (v < 1) msxPic(c, 'ring', 0, 0, h * (0.8 + 1.7 * msxO3(v)), 1 - v, 0, 1, 1, C[1]); }); },
        lit: () => {},
        back(c, o, k, i, V, q) { const g = q - SEE - 80; if (g > 0) add(c, () => msxPic(c, 'orb', o.x, o.y - o.h * 0.5, o.h * 1.9, 0.5 * (1 - msxPr(g, 480, 260)), 0, 1, 1, C[0])); },
        front(c, o, k, i, V, q) { const h = o.h, d = V.sd[0] === 'A' ? 1 : -1, top = V.eye ? (34 - V.eye.ty) / V.eye.z : 34, z = h * 0.58, Y = Math.max(top + z * 0.36, o.y - h * 1.34), shut = msxPr(q, SEE + 20, 70), on = msxPr(k, -40, 150);
          // 頭の上に、本物の目がひらく。閉じながら下りて、守りの光の中の紋になる
          if (on > 0 && shut < 1) B().gaze(c, { d }, o.x - (o.p.x || 0), Y + z * 0.5 * msxI3(shut), z, Math.min(1, on * 2), msxBk(on) * (1 - shut), CYAN, { look: 0.55 + 0.45 * Math.sin(k / 70), wash: 0.24 });
          const g = q - SEE - 80; if (g <= 0) return; const out = 1 - msxPr(g, 480, 260), y = o.y + o.up - h * 0.5, R = L().fitX(V, o.x, h * msxLp(0.7, 1.32, msxBk(g / 150))); add(c, () => { msxPic(c, 'hpDome', o.x, y, R, 0.85 * out * msxCl(g / 50), 0, 1, 1, C[1]); msxPic(c, 'hsEye', o.x, y - R * 0.40, h * 0.36, out * msxCl(g / 60), 0, 1, 1, C[2]); const v = msxPr(g, 80, 330); if (v > 0 && v < 1) msxPic(c, 'aqGlint', o.x - h * 0.42 + h * 0.8 * v, y - h * 0.5, h * 0.4 * Math.sin(Math.PI * v), 1, 0.3); L().kit().motes(c, g, 8, { k: 'aqGlint', x: o.x, y, v: h, g: h * 0.25, life: 520, s: h * 0.13, c: [C[2], C[1]], sd: i * 5 + 2 }); }); } }),
    });
  }

  // ---- 大べろガード(籠手・かばう): 仲間の前へぴょんと出て、口を大きくあけ、太い舌を「べろーん」と前へのばす。舌は下から上へ大きくそり返り、壁になって受け止める。ぶるんとゆれて、しゅるっと戻す ----
  {
    const END = 1380, REACH = [0, 70, 70], C = ['#ff5f9a', '#ffc2da', '#fff0f6'];
    const spot = (S) => Math.min((S.tx - S.ax) * 0.36, Math.max(0.02 * S.W, S.W * (S.W > S.H ? 0.68 : 0.60) - S.ax - 1.12 * S.ah)), D9 = { hop: [-480, -250], out: [-150, 60], back: [690, 850], home: [880, 1050] };
    // 舌の通り道(口から先まで。体の足もとから、相手の側へ・上へ。背に対して)。wob = 先ほど大きくゆれる
    const WALL = [[0.20, 0.20], [0.44, 0.09], [0.70, 0.11], [0.87, 0.38], [0.84, 0.80], [0.70, 1.14], [0.50, 1.30]];
    const path = (S, p, g, wob) => { const root = B().rootOf(S, p), h = S.ah, P = [root[0], root[1], ...WALL.map(([u, v], i) => [p.x + S.d * h * (u + wob * (i / 6) ** 1.5), Math.min(S.G - h * 0.05, p.y - h * v)])], F = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < 7; j++) { const t = j / 7, t2 = t * t, t3 = t2 * t; F.push([0, 1].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t2 + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t3))); } } F.push(P[P.length - 1]);
      // 根もとから g の割合までの長さで切り、同じ間かくで取り直す
      const L9 = [0]; for (let i = 1; i < F.length; i++) L9.push(L9[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1])); const all = Math.max(S.ah * 0.24, L9[L9.length - 1] * g), n = 60; let R = []; for (let i = 0, j = 1; i <= n; i++) { const w = all * i / n; while (j < F.length - 1 && L9[j] < w) j++; const v = (w - L9[j - 1]) / (L9[j] - L9[j - 1] || 1); R.push([0, 1].map((k) => F[j - 1][k] + (F[j][k] - F[j - 1][k]) * v)); } for (let k = 0; k < 14; k++) R = R.map((p, i) => (i > 1 && i < n ? [0, 1].map((m) => (R[i - 1][m] + 2 * p[m] + R[i + 1][m]) / 4) : p)); return R; };
    // 舌を出す間は開いた口・閉じかけの口・とどめで戻る元の顔にだけ、上くちびるを重ねる。
    // 剣はしっぽで持つ。武器を巻く舌と、舌を出さない時の上くちびるまで積むと3体の時に面があふれる。
    const wall = ['bqsTongue', 'bqsTail', 'bqsF_n', 'bqsF_sly', 'bqsF_half', 'bqsF_open', 'bqsF_joy', 'bqsU_n', 'bqsU_half', 'bqsU_open'];
    M['bq:Suezo・大べろガード・助'] = row({
      numV: [0.5, 0.86, 0.17], numVArm: { sword: [0.5, 0.86, 0.17] }, // 剣でかばう時の数字は、奥の仲間の顔をよけて足もとの下。手甲の時は数字そのものを出さない
      len: END, marks: { hop: -480, gape: -230, lick: -60, wall: 60, slurp: 690, back: 880, land: 1050 }, reach: REACH,
      k: '-640 | -581 | -580 a0 l | 1099 a0 | 1100 a1 l | 1380',
      p: [{ t: [...wall, ...X.need('dust')], b: (c, S, q) => { X.dim(c, S, 0.36 * msxEnv(q, -500, 860, 260, 300), '#320a20'); const x0 = S.ax + spot(S), h = S.ah, e = q - 60, xw = x0 + S.d * h * 0.8; X.dust(c, S, x0, h * 0.9, q + 250, { wait: 0, step: 52, a: 0.7 }); X.dust(c, S, xw, h * 1.7, e, { wait: 0, step: 62 }); if (e > 0) add(c, () => { msxPic(c, 'orb', xw, S.G - h * 0.6, h * 2.8, 0.75 * msxDec(e, 0, 460), 0, 1, 1, C[0]); for (let i = 0; i < 3; i++) { const v = (e - i * 95) / 420; if (v > 0 && v < 1) msxPic(c, 'ring', xw, S.G - h * 0.62, h * (0.7 + 1.9 * msxO3(v)), 0.95 * (1 - v), 0, 0.5, 1, i % 2 ? C[2] : C[0]); } }); X.dust(c, S, S.ax, h * 0.8, q - 1050, { wait: 0, step: 55, a: 0.7 }); },
        f: (c, S, q) => { if (q < -580 || q >= 1100) return; const at = B().at, h = S.ah, g = msxO3(msxPr(q, D9.out[0], 210)) * (1 - msxI3(msxPr(q, D9.back[0], 160))), e = q - 60, wob = e > 0 ? 0.13 * Math.sin(e / 42) * Math.exp(-e / 190) + 0.012 * Math.sin(e / 80) : -0.10 * (1 - msxPr(q, -40, 100));
          const go = at('-480 0|-250 1 l|880 1|1050 0 l', q), up = msxHop(q, -480, 230) * 0.40 + msxHop(q, 880, 170) * 0.42, sq = at('-580 0|-490 1 o|-430 -.3|-255 0|-215 .8 o|-140 .4|-40 -.45 i|60 .35|150 0|690 0|800 .5 o|860 1 o|920 -.3|1050 0|1072 .6 o|1100 0', q);
          const p = B().bodyOf(S, q, { face: B().faceAt('-580 n|-500 sly|-240 half|-160 open|800 half|850 joy|1080 n', q), x: spot(S) * go, up: h * up, r: S.d * at('-480 0|-380 .14|-250 0|-160 -.14|-20 .10 i|80 -.05|200 0|690 0|800 .08|880 0|960 -.12|1050 0', q), tail: at('-480 0|-370 .4|-250 0|880 0|960 -.4|1050 0', q) }); p.sx *= 1 + 0.12 * sq; p.sy *= 1 - 0.16 * sq;
          msxPic(c, 'shad', p.x, S.G + 2, h * 0.32, 0.7 * (1 - 0.6 * up)); if (g > 0.02) msxPic(c, 'shad', p.x + S.d * h * 0.75, S.G + 2, h * 0.36 * g, 0.7 * g);
          // 剣の第2系統は、しっぽを曲げて剣を後ろに構え、舌を広げる。しっぽの長さと柄を挟む角度は固定。
          const W = B().HOLD9(S);
          if (W && W.how === 'tail') {
            p.noTail = true; p.y -= h * W.K.lift / W.box[3]; p.wz = 1;
            B().tailGrip(S, p, W, p.r * 180 / Math.PI, msxLp(-W.rest.w, 170, go));
            B().armed(c, S, p, W);
          } else B().doll(c, S, p);
          if (g > 0.02) B().tongue(c, S, p, path(S, p, g, wob), 1 + 0.75 * msxEz(g) + 0.10 * msxDec(e, 0, 240));
          if (e > 0 && e < 420) { const xw = p.x + S.d * h * 0.92; add(c, () => { for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.5, u1 = msxO3(e / 150), u0 = msxEz(msxPr(e, 80, 260)); if (u1 - u0 > 0.03) msxNeedle(c, xw, S.G - h * 0.62, S.d > 0 ? a : Math.PI - a, h * (0.18 + 0.7 * u0), h * (0.18 + (0.55 + 0.3 * H(i * 3)) * u1), h * 0.045, 1, C[0]); } }); } } }],
      se: [['hop', 'mb-p-leap', -9], ['gape', 'mb-p-breath-in', -10], ['lick', 'mb-p-lick', -3], ['wall', 'mb-p-boing', -6, 0.85], ['wall', 'mb-p-stomp', -10], ['wall', 'bt-guard', -9], ['slurp', 'mb-p-suck', -10], ['back', 'mb-p-pop', -11], ['land', 'mb-p-tap', -10]],
      help: team({ reach: REACH, end: END, word: 900, tex: ['aqGlint', 'hpDome'], dim: 0.14, shake: [[60, 10]],
        pose: (p, k, i) => { if (!i || k < 0) return p; const v = msxHop(k, 0, 220), s = msxEnv(k, 200, 760, 120, 160); return { ...p, y: (p.y || 0) - v * 10, sx: (p.sx || 1) * (1 + 0.06 * s), sy: (p.sy || 1) * (1 - 0.08 * s) }; },
        ground(c, o, k, i) { if (!i || k <= 0) return; add(c, () => { msxPic(c, 'orb', 0, 0, o.h * 1.9, 0.5 * (1 - msxPr(k, 640, 240)), 0, 1, 1, C[0]); const v = k / 460; if (v < 1) msxPic(c, 'ring', 0, 0, o.h * (0.7 + 1.5 * msxO3(v)), 1 - v, 0, 1, 1, C[1]); }); },
        lit: () => {},
        near(c, o, k, i, V) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 660, 240); add(c, () => { msxPic(c, 'hpDome', o.x, o.y + o.up - h * 0.5, L().fitX(V, o.x, h * msxLp(0.7, 1.28, msxBk(k / 170))), 0.6 * out * msxCl(k / 60), 0, 1, 1, '#ffb0cf'); L().kit().motes(c, k, 6, { k: 'aqGlint', x: o.x, y: o.y - h * 0.5, v: h * 0.9, g: h * 0.2, life: 560, s: h * 0.12, c: [C[2], C[1]], sd: i * 7 }); }); } }),
    });
  }

  // ---- 目覚めの歌(笛・回復と復活+ガッツ): 笛で前ぶれを吹き、目をとじて「らー!」と歌い上げる。朝の日がのぼり、色とりどりの音符が弧をえがいて仲間へ飛んで、はじける。倒れていた子が目をさます ----
  {
    const REACH = [260, 130, 190], END = 1500, SING = -60, C = ['#ffb52e', '#ffe08a', '#fffbe6'];
    const SD = { face: '-640 n|-90 sing|200 joy|270 sing|520 joy|590 sing|760 joy|1000 n', o: '-640 0', y: '-440 0|-340 .04|-240 0|-140 0|-60 .16 o|40 0 i|200 0|280 .06|360 0|520 0|600 .07|680 0', sx: '-500 1|-150 1.10|-60 .93|40 1.07|130 1', sy: '-500 1|-150 .88|-60 1.09|40 .92|130 1', r: '-500 0|-380 .07|-260 -.07|-150 -.12|-50 .12 i|110 -.10|290 .10|460 -.10|620 .10|780 0', tail: '-500 0|-380 .2|-260 -.2|-50 .28|110 -.28|290 .28|460 -.28|620 .25|780 0',
      hx: '-640 .44|-470 .37|-170 .40|-60 .84 i|110 .74|290 .86|460 .74|620 .84|800 .58|1000 .44', hy: '-640 .30|-470 .345|-170 .34|-60 .54 i|110 .42|290 .54|460 .42|620 .52|800 .38|1000 .30', w: '-640 -82|-470 6|-300 -2|-170 8|-60 -74 i|110 -96|290 -70|460 -96|620 -72|800 -80|1000 -82', wz: '-640 1|-470 1.8|-170 1.8|620 1.6|900 1' };
    const NOTE = (i) => `bqsNote${((i % 5) + 5) % 5}`;
    M['bq:Suezo・目覚めの歌・助'] = row({
      len: END, marks: { flute: -440, sing: SING, reach: [130, 190, 260], up: 430 }, reach: REACH,
      k: '-640 | -581 | -580 a0 l | 1019 a0 | 1020 a1 l | 1500',
      p: [{ t: [...FACE('sing', 'joy'), 'bqsWave', 'hsDawn', 'hsSun', ...[0, 1, 2, 3, 4].map(NOTE)], b: (c, S, q) => { const a = msxEnv(q, -420, END - 40, 420, 320), w = ((S.vr - S.vl) * 2.2 + 200) / (S.cz || 1), hh = S.H * 1.9 / (S.cz || 1); X.pic(c, 'hsDawn', (S.vl + S.vr) / 2, S.G - S.H * 0.16, w, hh, 0.88 * a); const u = msxO3(msxPr(q, -360, 700)), h = S.ah; add(c, () => { msxPic(c, 'orb', S.ax + S.d * h * 0.2, S.G - h * (0.1 + 1.0 * u), h * 4.0, 0.22 * a, 0, 1, 1, '#ff9a30'); msxPic(c, 'hsSun', S.ax + S.d * h * 0.2, S.G - h * (0.1 + 1.0 * u), h * 4.4, 0.25 * a, q / 2600, 1, 1, '#ffe9a8'); }); const g0 = q - SING; if (g0 > 0) for (let i = 0; i < 3; i++) { const u = (g0 - i * 95) / 520; if (u > 0 && u < 1) { const z = h * (0.5 + 2.6 * msxO3(u)); X.pic(c, 'bqsWave', S.ax, S.G - h * 0.55, z, z * 0.92, 0.75 * (1 - u) ** 1.2, u); } } },
        f: (c, S, q) => { if (q < -580 || q >= 1020) return; const h = S.ah;
          const [p, tip] = body(c, S, q, SD); if (!p) return; const m = tip || B().world(S, p, 470, 660);
          // 小さな音符が、笛と口のまわりから立ちのぼる
          for (let i = 0; i < 7; i++) { const t = -430 + i * 150, u = (q - t) / 700; if (u <= 0 || u >= 1) continue; const d = i % 2 ? 1 : -1, z = h * 0.20; X.pic(c, NOTE(i), m[0] + d * h * (0.08 + 0.42 * u) + Math.sin(u * 8 + i) * h * 0.06, m[1] - h * (0.12 + 0.75 * msxO3(u)), z * 0.87, z, msxEnv(u, 0, 1, 0.14, 0.3), 0.3 * Math.sin(q / 90 + i)); } } }],
      se: [['flute', 'mb-p-ripple', -9, 1.15], ['sing', 'mb-p-voice-big', -6], ['sing', 'mb-p-light-on', -9], ['reach', 'mb-p-piko', -9], ['up', 'cb-heal', -7]],
      help: team({ reach: REACH, end: END, tex: ['aqGlint', 'hpRise'], dim: 0.02,
        pose: (p, k) => { const v = msxHop(k, 0, 300), w = msxHop(k, 330, 260), x = msxHop(k, 640, 240); return k < 0 ? p : { ...p, y: (p.y || 0) - v * 20 - w * 13 - x * 8, r: (p.r || 0) + 0.06 * Math.sin(k / 100) * msxEnv(k, 100, 900, 160, 260), sx: (p.sx || 1) * (1 - 0.05 * v), sy: (p.sy || 1) * (1 + 0.07 * v) }; },
        ground(c, o, k) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 720, 300); add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.2, 0.7 * out, 0, 1, 1, C[0]); }); for (let j = 0; j < 2; j++) { const v = (k - j * 200) / 560; if (v > 0 && v < 1) { const z = h * (0.7 + 1.7 * msxO3(v)); X.pic(c, 'bqsWave', 0, 0, z, z, 0.9 * (1 - v), v); } } },
        lit: (put, k) => put(0.26 * msxDec(k, 0, 520), '#ffeec0'),
        back(c, o, k) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 640, 320); add(c, () => { msxPic(c, 'orb', o.x, o.y - h * 0.5, h * 1.9, 0.28 * out, 0, 1, 1, C[0]); for (let j = 0; j < 5; j++) { const f = j / 2 - 1, z = h * (1.65 - 0.45 * Math.abs(f)) * msxO3(k / 200) * (0.92 + 0.08 * Math.sin(k / 40 + j)); msxPic(c, 'hpRise', o.x + f * h * 0.48, o.y + 4 - z * 0.5, z, out * 0.5, f * 0.13, 1, 1, j % 2 ? C[1] : C[0]); } }); },
        near(c, o, k, i, V, q) { notes(c, o, i, V, q); burst(c, o, k, i); },
        front(c, o, k, i) { const h = o.h; if (!i) burst(c, o, k, i); if (k > 0) add(c, () => L().kit().motes(c, k, 10, { k: 'aqGlint', x: o.x, y: o.y, w: h, v: h * 1.4, sp: 0.4, life: 720, lag: 300, s: h * 0.14, c: C, sd: i * 11 + 4 })); } }),
    });
    // 口から、仲間1体へ飛ぶ音符の列
    const notes = (c, o, i, V, q) => { const me = V.at(V.sd), A = [me.x, V.G - me.h * 0.55], P = [o.x - (o.p.x || 0), o.y - o.h * 0.62], h = me.h; for (let j = 0; j < 4; j++) { const u = (q - SING - j * 75) / (REACH[i] - SING); if (u <= 0 || u >= 1) continue; const e = msxEz(u), z = h * (0.20 + 0.14 * Math.sin(Math.PI * u)); for (const [b, a] of [[0.10, 0.25], [0.05, 0.4], [0, 1]]) { const v = Math.max(0, e - b); X.pic(c, NOTE(i + j), msxLp(A[0], P[0], v), msxLp(A[1], P[1], v) - Math.sin(Math.PI * v) * h * 0.62 - Math.sin(v * 9 + j) * h * 0.05, z * 0.87, z, a * msxEnv(u, 0, 1, 0.1, 0.1), 0.25 * Math.sin(q / 70 + j)); } } };
    // 届いた所で、音符が外へはじける(顔の上には置かない)
    const burst = (c, o, k, i) => { if (k <= 0 || k > 620) return; const h = o.h; for (let j = 0; j < 7; j++) { const a = Math.PI + (j + 0.5) / 7 * Math.PI, u = k / (460 + 160 * H(j * 3 + i)); if (u >= 1) continue; const D = h * (0.52 + 0.62 * msxO3(u)), z = h * (0.19 + 0.07 * H(j * 5)); X.pic(c, NOTE(i + j), o.x + Math.cos(a) * D, o.y - h * 0.55 + Math.sin(a) * D * 0.95 + h * 0.25 * u * u, z * 0.87, z, msxCl((1 - u) * 2.4), 0.4 * Math.sin(u * 7 + j)); } };
  }
})();
