// ビートクエストの「味方を助ける武器の技」の振り付け(社長 r1226-269・272)。敵には当てない。体の動きは今ある姿を使い、光・花びらが味方へ届く
//   名前は 'bq:Tiger・技の名前・助'。引く表は 39-beat-quest-bout.jsx の BEAT_QUEST_BOUT_HELP(名前と武器の種類の組)
//   行の書き方は beat-quest-tiger.js と同じ。ちがいは3つ:
//     m: []     … 当たりが無い(相手はのけぞらない・光らない)
//     reach     … 光が届く時刻 [出した子, 仲間1, 仲間2](回復の数字とライフは、この時に動かす)
//     help(x, o) … 仲間に重ねる光(39-beat-quest-aura.jsx の代わりに、舞台の layer へ渡す)
//   場所は決め打ちしない。仲間のいる所は、舞台の V.at(id) をそのつど読む
(() => {
  const { need, POSES, actor, body, dim, dust, TAU, H } = BQ_FX_KIT, M = MSX_FX_MOVES.bqfoe || (MSX_FX_MOVES.bqfoe = {}), T = MSX_FX_TEX; let K = null; // 効果の道具(39-beat-quest-aura.jsx の beatQuestAuraKit)。場面を作る時に入れる
  const add = (c, f) => { c.add = 1; f(); c.add = 0; };
  const grad = (x, r0, r1, st) => { const g = x.createRadialGradient(0, 0, r0, 0, 0, r1); st.forEach(([p, k]) => g.addColorStop(p, k)); return g; };

  // ---- 絵 ----
  // 音の弧: まん中が太く、両端が細い三日月(右へ広がる)
  T.hpArc = [120, 320, (x) => { const one = (w, a, b) => { x.fillStyle = `rgba(255,255,255,${a})`; x.shadowColor = '#fff'; x.shadowBlur = b; x.beginPath(); x.moveTo(22, 10); x.quadraticCurveTo(22 + 90 + w, 160, 22, 310); x.quadraticCurveTo(22 + 90 - w, 160, 22, 10); x.fill(); }; one(16, 0.35, 14); one(8, 0.95, 6); x.shadowBlur = 0; }];
  // 肉球の形の光(地面に平たく置く)
  T.hpPaw = [240, 240, (x) => { x.translate(120, 126); const P = [[0, 34, 50, 40, 0], [-66, -14, 21, 29, -0.5], [-25, -56, 22, 31, -0.15], [25, -56, 22, 31, 0.15], [66, -14, 21, 29, 0.5]]; for (const [a, b] of [[0.45, 20], [1, 5]]) { x.shadowColor = '#fff'; x.shadowBlur = b; for (const [u, v, w, h, r] of P) { x.save(); x.translate(u, v); x.rotate(r); x.fillStyle = `rgba(255,255,255,${a})`; x.beginPath(); if (u) x.ellipse(0, 0, w, h, 0, 0, TAU); else { x.moveTo(0, -h); x.bezierCurveTo(w * 0.9, -h, w * 1.25, h * 0.5, w * 0.72, h * 0.86); x.bezierCurveTo(w * 0.34, h * 1.05, w * 0.2, h * 0.7, 0, h * 0.7); x.bezierCurveTo(-w * 0.2, h * 0.7, -w * 0.34, h * 1.05, -w * 0.72, h * 0.86); x.bezierCurveTo(-w * 1.25, h * 0.5, -w * 0.9, -h, 0, -h); } x.fill(); x.restore(); } } x.shadowBlur = 0; }];
  // たてがみの形の光: 毛の房が輪にならぶ。まん中は空いていて、顔や体が見える
  T.hpMane = [460, 460, (x) => { x.translate(230, 230); const tuft = (a, r0, r1, w, bend) => { x.save(); x.rotate(a); x.beginPath(); x.moveTo(r0, -w); x.quadraticCurveTo(r0 + (r1 - r0) * 0.55, -w * 1.15, r1, bend); x.quadraticCurveTo(r0 + (r1 - r0) * 0.5, w * 1.1, r0, w); x.quadraticCurveTo(r0 - w * 0.5, 0, r0, -w); x.closePath(); x.restore(); };
    for (const [n, r0, r1, w, o, st, ed, lw] of [[19, 108, 226, 21, 0.12, [[0, 'rgba(44,60,214,0)'], [0.5, 'rgba(58,84,236,.9)'], [1, 'rgba(112,160,255,.95)']], 'rgba(190,214,255,.85)', 2.4], [18, 104, 200, 19, 0.28, [[0, 'rgba(80,120,255,0)'], [0.5, 'rgba(98,146,255,.9)'], [1, 'rgba(190,222,255,1)']], 'rgba(230,242,255,.9)', 2.4], [16, 100, 168, 17, 0.4, [[0, 'rgba(160,200,255,0)'], [0.5, 'rgba(186,216,255,.9)'], [1, '#ffffff']], '#ffe08a', 2.6]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + o + (H(i * 7) - 0.5) * 0.34, up = 0.5 - 0.5 * Math.sin(a) /* 上が1・下が0 */, l = msxLp(r0 + 26, r1, (0.18 + 0.82 * up) * (0.72 + 0.28 * H(i * 3 + n))) + 6; tuft(a, r0, l, w * (0.8 + 0.5 * H(i * 5)), 34 * Math.cos(a) + (i % 2 ? 12 : -12)); x.fillStyle = grad(x, r0 - 12, l, st); x.shadowColor = '#7fb4ff'; x.shadowBlur = 10; x.fill(); x.shadowBlur = 0; x.lineWidth = lw; x.lineJoin = 'round'; x.strokeStyle = ed; tuft(a, r0 + 20, l, w * 0.86 * (0.8 + 0.5 * H(i * 5)), 34 * Math.cos(a) + (i % 2 ? 12 : -12)); x.save(); x.globalAlpha = 0.8; x.stroke(); x.restore(); } x.globalCompositeOperation = 'destination-out'; x.fillStyle = grad(x, 84, 142, [[0, '#000'], [1, 'rgba(0,0,0,0)']]); x.beginPath(); x.arc(0, 0, 144, 0, TAU); x.fill(); x.globalCompositeOperation = 'source-over'; }];
  // 守りの玉: ふちだけが光る、すきとおった玉
  T.hpDome = [340, 340, (x) => { x.translate(170, 170); x.fillStyle = grad(x, 60, 160, [[0, 'rgba(255,255,255,0)'], [0.62, 'rgba(255,255,255,.10)'], [0.88, 'rgba(255,255,255,.42)'], [0.955, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]); x.beginPath(); x.arc(0, 0, 162, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineCap = 'round'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 134, Math.PI * 1.08, Math.PI * 1.36); x.stroke(); x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 134, Math.PI * 1.42, Math.PI * 1.48); x.stroke(); }];
  // 立ちのぼる気: 下が広く、先がとがってゆれる炎の形
  T.hpRise = [120, 320, (x) => { const s = (w, st) => { const g = x.createLinearGradient(0, 0, 0, 320); st.forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.beginPath(); x.moveTo(66, 6); x.bezierCurveTo(56, 90, 60 + w * 1.25, 150, 60 + w, 318); x.lineTo(60 - w, 318); x.bezierCurveTo(60 - w * 1.2, 200, 52, 120, 66, 6); x.fill(); }; x.shadowColor = '#fff'; x.shadowBlur = 12; s(36, [[0, 'rgba(255,255,255,.3)'], [0.6, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]); x.shadowBlur = 0; s(18, [[0, '#fff'], [0.6, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); }];

  // ---- 味方へ重ねる物の、共通の組み立て ----
  // D = { reach, end, tex, se なし(音は行の se), cols, shake, pose(p, k, i, V), back・front・ground(c, o, k, i, V, q) }。k = その子に届いてからの ms(届く前は負)
  //   wordUp … 縦画面で、字をさらに上げる高さ(背に対して)。高く跳ぶ技で、顔に重ねない
  //   near(c, o, k, i, V, q) … 仲間(i は1から)のすぐ手前・技を出す子より奥。出す子の顔や体にかぶせたくない物を描く
  // 復活する仲間も、光が届くまでは体・影・武器を出さない。
  const team = (D) => (x, { short, textTop = 96 }) => {
    K = beatQuestAuraKit; beatQuestAuraTex(); const ids = x.aura.ids, words = ids.map((id) => [id, beatQuestAuraWord(id)]).filter(([, w]) => w), risen = x.risen;
    const who = (V) => [V.sd, ...V.mates], qOf = (V) => V.show.at(V.t), each = (V, f) => { const q = qOf(V); who(V).forEach((id, i) => f({ ...V.at(id), id }, q - D.reach[i], i, q)); };
    const flat = (c, o, f) => { c.save(); c.translate(o.x, o.y + 3); c.scale(1, 0.32); f(); c.restore(); };
    return {
      se: [], ids, team: true, end: short ? Math.min(D.end, 760) : D.end, tex: [...new Set([...D.tex, ...words.map(([, w]) => w)])],
      cam(cm, V) { const q = qOf(V); cm.p[0] = 1; cm.p[1] = V.W / 2; cm.sh = (D.shake || []).reduce((s, [t, a]) => s + a * msxDec(q, t, 320), 0); }, /* 寄らない。味方と敵の全身を、いつも写す */
      mate: () => 1,
      shade: (V) => 1 - 0.6 * msxEnv(qOf(V), -200, D.end, 300, 300),
      dim: (V) => (D.dim || 0.3) * msxEnv(qOf(V), -520, D.end - 60, 300, 340),
      pose(id, p, V) { const i = who(V).indexOf(id); if (i < 0) return { ...p, x: 0, y: p.y || 0, r: 0 }; const k = qOf(V) - D.reach[i], h = V.at(id).h; if (id === risen && k < 330) { const a = msxEz(msxPr(k, 0, 120)); return { ...p, a, sh: a, y: (p.y || 0) * a - msxHop(k, 20, 310) * h * 0.30, sx: 1, sy: 1 + 0.06 * msxHop(k, 20, 310) }; } return k > -900 && D.pose ? D.pose(p, k, i, V) : p; },
      back(c, V) { each(V, (o, k, i, q) => { if (D.ground) flat(c, o, () => D.ground(c, o, k, i, V, q)); if (D.back) D.back(c, o, k, i, V, q); }); },
      glow(c, id, V) { each(V, (o, k, i, q) => { if (o.id !== id) return; if (id === risen && k < 0) return; if (D.lit) D.lit((a, t) => V.body(id, a, `!${t}`), k); if (D.near && i) D.near(c, o, k, i, V, q); }); },
      front(c, V) {
        each(V, (o, k, i, q) => { if (D.front) D.front(c, o, k, i, V, q); }); if (D.over) D.over(c, V, qOf(V));
        // 効果の字: 横は、味方と敵のあいだの地面の近く(下の端は、ライフの札が出る)。縦は、味方の頭の上。2つある時は縦にならべる
        const q = qOf(V), t0 = D.word == null ? Math.max(...who(V).map((_, i) => D.reach[i])) + 60 : D.word;
        if (q < t0 || !words.length) return;
        const A = who(V).map((m) => V.at(m)), see = K.seen(V.W, V.H, V.eye, 8, -5);
        const big = Math.max(...words.map(([, w]) => T[w][0] / T[w][1])), from = 1.35, rows = (words.length - 1) * 1.02;
        let X, Y, rh;
        if (V.W > V.H) {
          // 横は字が最初に膨らむ分も敵の手前に収める。
          const foe = V.at(V.od), l = Math.max(...A.map((o) => o.x - (o.p.x || 0) + o.w * 0.5)) + 6, r = foe.x - foe.w * 0.5 - 4;
          rh = Math.max(22, Math.min(40, (r - l) / big));
          X = Math.min((l + r) / 2, r - big * rh * from / 2); Y = V.G - rh * 0.9;
        } else {
          // 縦は跳び上がる高さと、上の端の余白を引く。最初の1コマから敵のライフと重ねない。
          const head = Math.min(...A.map((o, i) => o.y - o.h * ((risen ? 1.36 : 1.12) + (i ? 0 : D.wordUp || 0))));
          const above = rows + from / 2;
          rh = Math.max(20, Math.min(40, V.W * 0.5 / big, (head - textTop) / (0.6 + above)));
          X = A.reduce((s, o) => s + o.x - (o.p.x || 0), 0) / A.length;
          Y = Math.max(textTop + rh * above, head - rh * 0.6);
        }
        words.forEach(([id], n) => K.word(c, id, X, Y - (words.length - 1 - n) * rh * 1.02, rh, q - t0 - n * 60, D.end - t0, see, { from, up: 0 }));
      },
    };
  };
  // 場面の左右の端までに収まる大きさ(z = ほしい大きさ)
  const fitX = (V, x, z) => { const e = V.eye || { z: 1, tx: 0 }; return Math.min(z, 2 * (x - (4 - e.tx) / e.z), 2 * ((V.W - 4 - e.tx) / e.z - x)); };
  // 光が弧をえがいて A → B へ飛ぶ。u 0〜1 = 頭の場所・up = 山の高さ
  const ribbon = (c, A, B, up, u, w, [c0, c1], tail = 0.42) => { if (u <= 0 || u >= 1 + tail) return; const at = (v) => [msxLp(A[0], B[0], v), msxLp(A[1], B[1], v) - Math.sin(Math.PI * Math.pow(v, 0.8)) * up], a = Math.max(0, u - tail), b = Math.min(1, u), P = Array.from({ length: 13 }, (_, i) => at(msxLp(a, b, i / 12))); add(c, () => { msxStrip(c, P, 1, w * 1.5, 'halo', 0, 1, c0); msxStrip(c, P, 1, w * 0.6, 'halo', 0, 1, c1); if (u < 1) { const [x, y] = P[12]; msxPic(c, 'orb', x, y, w * 2.6, 0.9, 0, 1, 1, c0); msxPic(c, 'orb', x, y, w * 1.4, 1, 0, 1, 1, c1); msxPic(c, 'aqGlint', x, y, w * 1.7, 1, u * 5); } }); msxStrip(c, P, 0.4, w * 0.16, 'flat', 0, 1); };
  // 横を向いたライガーの体。光をうけて染まる分(lit)も、同じ姿勢で重ねる
  const tiger = (c, S, L, q, lit = 0, col = '', w = null) => { const p = actor(c, S, L, q, { w }); if (lit > 0.01) add(c, () => body(c, S, p.n, p.x, S.G - p.y, { ...p, a: lit, tint: `!${col}`, w: false })); return p; };
  const mouthOf = (S, u, v) => [S.ax + S.d * S.ah * u, S.G - S.ah * v];

  // ==== ライガー ====
  // ---- 癒しの遠吠え(鈴・毎ラウンド回復): 夜の色の中で空へ長くほえる。声の弧が空へのぼり、やわらかい緑の光になって、1体ずつへ降りる。足もとに肉球の光がともる ----
  {
    const REACH = [330, 250, 410], C = ['#36c46c', '#c9ff9a', '#fff6c4'], END = 1240, UP = -260;
    M['bq:Tiger・癒しの遠吠え・助'] = {
      len: END, far: 1, stop: 0, pw: 1, m: [], brief: true, run: 'Tiger', poses: ['crouch', 'howl'], marks: { breath: -560, howl: UP, reach: [...REACH].sort((a, b) => a - b), rest: 520 }, reach: REACH,
      k: '-640 | -581 w1.08 h.90 | -580 a0 l | 879 a0 | 880 a1 w1.05 h.94 l | 970 w1 h1 | 1240', rx: '-10 | 0 | 1240', cam: '-640 x0 d.5 y0 | 1240 x0 d.5 y0',
      p: [{ t: [...POSES('crouch', 'howl')],
        b: (c, S, q) => { dim(c, S, 0.46 * msxEnv(q, -560, END - 80, 320, 340), '#0a1c3c'); },
        f: (c, S, q) => { const h = S.ah, X = S.ax; if (q > -581 && q < 880) tiger(c, S, [[-580, 'crouch', X, 0, 0, 1.04, 0.94], [UP - 90, 'crouch', X, 0, 0.02, 1.10, 0.86, 'o'], [UP, 'howl', X, h * 0.03, 0, 0.95, 1.06, 'i'], [UP + 140, 'howl', X, 0, 0, 1.02, 0.99], [80, 'howl', X, 0, 0.02, 0.99, 1.02], [600, 'howl', X, 0, 0, 1, 1], [700, 'crouch', X, 0, 0, 1.04, 0.93], [880, 'crouch', X, 0, 0, 1, 1]], q, 0.32 * msxDec(q, REACH[0], 420), '#6fd98a', (t) => ({ to: 90 + 26 * Math.sin((t - UP) / 58) * msxEnv(t, UP, 620, 60, 500) }));
          // 声の弧: 口から斜め上へ、だんだん大きく
          const A = mouthOf(S, 0.26, 0.98), an = -0.95 * S.d + (S.d < 0 ? Math.PI : 0); add(c, () => { for (let i = 0; i < 5; i++) { const u = (q - UP - 40 - i * 105) / 560; if (u <= 0 || u >= 1) continue; const D = h * (0.18 + 1.25 * msxO3(u)); msxPic(c, 'hpArc', A[0] + Math.cos(an) * D, A[1] + Math.sin(an) * D, h * (0.42 + 1.05 * u), 0.95 * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.08)), an, 1, 1, i % 2 ? C[1] : C[2]); } const e = msxEnv(q, UP, 420, 90, 260); msxPic(c, 'orb', A[0], A[1], h * 0.6, e * 0.7, 0, 1, 1, C[1]); }); } }],
      se: [['breath', 'mb-p-windup', -14], ['howl', 'mb-p-howl', -4], ['reach', 'mb-p-bell', -11], ['rest', 'cb-heal', -8]],
      help: team({ reach: REACH, end: END, tex: ['aqGlint', 'hpPaw', 'hpArc'], dim: 0.22,
        pose: (p, k, i) => { const v = msxHop(k, 0, 340), s = msxHop(k, 340, 180); return { ...p, y: (p.y || 0) - v * 12, r: (p.r || 0) + 0.035 * Math.sin(k / 120) * msxEnv(k, 100, 760, 140, 260), sx: (p.sx || 1) * (1 - 0.04 * v + 0.05 * s), sy: (p.sy || 1) * (1 + 0.06 * v - 0.05 * s) }; },
        ground(c, o, k) { if (k <= -40) return; const h = o.h, out = 1 - msxPr(k, 560, 300), u = msxBk(msxPr(k, -40, 220)); add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.0, 0.55 * out * msxCl(k / 120 + 0.4), 0, 1, 1, C[0]); msxPic(c, 'hpPaw', 0, 0, h * 1.35 * u, out, 0, 1, 1, C[1]); for (let j = 0; j < 2; j++) { const v = (k - j * 190) / 560; if (v > 0 && v < 1) msxPic(c, 'ring', 0, 0, h * (0.7 + 1.7 * msxO3(v)), 0.9 * (1 - v), 0, 1, 1, j ? C[2] : C[1]); } }); },
        lit: (put, k) => { put(0.3 * msxDec(k, 0, 420), '#fff4cc'); },
        back(c, o, k) { if (k <= 0) return; add(c, () => msxPic(c, 'orb', o.x, o.y - o.h * 0.5, o.h * 1.7, 0.55 * msxDec(k, 0, 520), 0, 1, 1, C[0])); },
        front(c, o, k, i, V) { const h = o.h; if (k > 0) add(c, () => { K.motes(c, k, 12, { k: 'aqGlint', x: o.x, y: o.y - h * 0.1, w: h * 0.9, v: h * 1.0, sp: 0.5, g: -h * 0.15, life: 720, lag: 300, s: h * 0.13, c: [C[2], C[1], C[0]], sd: i * 13 }); });
          // 3つの小さな光が、頭のまわりをゆっくり回る(3ラウンド続くしるし)
          const e = msxEnv(k, 60, 780, 160, 200); if (e > 0) add(c, () => { for (let j = 0; j < 3; j++) { const a = k / 260 + j * TAU / 3, s = Math.sin(a); msxPic(c, 'orb', o.x + Math.cos(a) * h * 0.46, o.y + o.up - h * 1.04 + s * h * 0.08, h * 0.36, e * (0.7 + 0.3 * s), 0, 1, 1, C[0]); msxPic(c, 'aqGlint', o.x + Math.cos(a) * h * 0.46, o.y + o.up - h * 1.04 + s * h * 0.08, h * 0.26, e * (0.7 + 0.3 * s), 0, 1, 1, C[2]); } }); },
        over(c, V, q) { const me = V.at(V.sd), d = V.sd[0] === 'A' ? 1 : -1, A = [me.x + d * me.h * 0.26, me.y - me.h * 1.02], sky = V.eye ? (V.H * 0.13 - V.eye.ty) / V.eye.z : V.H * 0.13; [V.sd, ...V.mates].forEach((m, i) => { const o = V.at(m), u = (q - (REACH[i] - 430)) / 430; const B = [o.x - (o.p.x || 0) + (i ? 0 : -d * o.h * 0.1), o.y - o.h * 1.06]; ribbon(c, A, B, Math.max(me.h * 0.2, Math.min(me.h * 0.9, (A[1] + B[1]) / 2 - sky)), u < 0 ? 0 : u < 1 ? msxLp(u, msxEz(u), 0.6) : u, me.h * 0.19, [C[0], C[1]]); const k = q - REACH[i]; if (k > 0 && k < 420) { K.burst(c, B[0], B[1], k, o.h * 0.26, C[0], C[1], 7, i * 3); add(c, () => { for (let j = 0; j < 7; j++) { const v = msxPr(k, j * 22, 260); if (v > 0 && v < 1) msxPic(c, 'aqGlint', B[0] + (H(j * 3 + i) - 0.5) * o.h * 0.8, B[1] + o.h * (0.1 + 0.85 * v), o.h * 0.17, Math.sin(Math.PI * v), 0, 1, 1, j % 2 ? C[1] : C[2]); } }); } }); } }),
    };
  }
  // ---- たてがみの守り(扇・守りアップ): 足をふんばり、たてがみを逆立てる。たてがみの形をした青い光が3つに分かれて飛び、仲間を1体ずつ包む ----
  {
    const REACH = [150, 280, 360], C = ['#2a63ff', '#9cc8ff', '#fff1c0'], END = 1180, UP = -90;
    M['bq:Tiger・たてがみの守り・助'] = {
      len: END, far: 1, stop: 0, pw: 1, m: [], brief: true, run: 'Tiger', poses: ['crouch', 'roar', 'mane'], marks: { set: -560, shiver: -330, rise: UP, reach: [...REACH].sort((a, b) => a - b), lock: REACH[2] + 60 }, reach: REACH,
      k: '-640 | -581 w1.08 h.90 | -580 a0 l | 859 a0 | 860 a1 w1.05 h.94 l | 950 w1 h1 | 1180', rx: '-10 | 0 | 1180', cam: '-640 x0 d.5 y0 | 1180 x0 d.5 y0',
      p: [{ t: [...POSES('crouch', 'roar', 'mane')],
        b: (c, S, q) => { dim(c, S, 0.34 * msxEnv(q, -520, END - 80, 300, 320), '#0e1a44'); const u = msxPr(q, UP - 20, 170), e = msxEnv(q, UP - 20, 760, 60, 230), h = S.ah, P = mouthOf(S, 0.12, 0.80); if (e > 0) { add(c, () => msxPic(c, 'orb', P[0], P[1], h * 2.3, 0.6 * e, 0, 1, 1, C[0])); msxPic(c, 'hpMane', P[0], P[1], h * 1.5 * Math.max(0.1, msxBk(u)), e, 0.05 * Math.sin(q / 60)); } },
        f: (c, S, q) => { const h = S.ah, X = S.ax, sh = Math.sin(q / 9) * h * 0.012 * msxEnv(q, -360, UP, 120, 30); if (q > -581 && q < 860) tiger(c, S, [[-580, 'crouch', X, 0, 0, 1.04, 0.94], [-360, 'crouch', X + sh, 0, 0.02, 1.08, 0.88, 'o'], [UP - 40, 'crouch', X + sh, 0, 0.03, 1.12, 0.84], [UP, 'mane', X, h * 0.04, 0, 0.94, 1.08, 'i'], [UP + 130, 'mane', X, 0, 0, 1.03, 0.97], [560, 'mane', X, 0, 0, 1, 1], [640, 'roar', X, 0, 0, 1, 1], [700, 'crouch', X, 0, 0, 1.04, 0.93], [860, 'crouch', X, 0, 0, 1, 1]], q, 0.32 * msxDec(q, UP, 360), '#5a8cff'); } }],
      se: [['set', 'mb-p-stance', -10], ['shiver', 'mb-p-windup', -12], ['rise', 'mb-p-roar', -9, 1.15], ['reach', 'mb-p-clang', -13], ['lock', 'bt-guard', -6]],
      help: team({ reach: REACH, end: END, tex: ['aqGlint', 'hpMane', 'hpDome', 'aqShW'], dim: 0.2, shake: [[UP, 6]],
        pose: (p, k) => { const v = msxDec(k, 0, 280); return k < 0 ? p : { ...p, sx: (p.sx || 1) * (1 + 0.10 * v), sy: (p.sy || 1) * (1 - 0.10 * v) }; },
        ground(c, o, k) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 560, 260); add(c, () => { msxPic(c, 'orb', 0, 0, h * 2, 0.55 * out, 0, 1, 1, C[0]); const v = k / 440; if (v < 1) msxPic(c, 'ring', 0, 0, h * (0.8 + 1.7 * msxO3(v)), 1 - v, 0, 1, 1, C[1]); }); },
        lit: (put, k) => { put(0.32 * msxDec(k, 0, 300), '#9cc0ff'); },
        // たてがみの輪が飛んで来て、体の後ろで大きく開く
        back(c, o, k, i, V) { const h = o.h, out = 1 - msxPr(k, 600, 230), Y = o.y - h * 0.5; if (i) { const me = V.at(V.sd), u = msxPr(k, -230, 230); if (u > 0 && u < 1) { const e = msxEz(u), P = [msxLp(me.x + me.h * 0.12, o.x, e), msxLp(me.y - me.h * 0.8, Y, e) - Math.sin(Math.PI * e) * h * 0.35]; add(c, () => msxPic(c, 'orb', P[0], P[1], h * 1.1, 0.8, 0, 1, 1, C[0])); msxPic(c, 'hpMane', P[0], P[1], h * msxLp(0.62, 0.9, u), Math.min(1, u * 4), u * 5); } } if (k > 0) { add(c, () => msxPic(c, 'orb', o.x, Y, h * 2, 0.5 * out, 0, 1, 1, C[0])); if (i) msxPic(c, 'hpMane', o.x, Y - h * 0.04, fitX(V, o.x, h * msxLp(0.9, 1.78, msxBk(k / 170))), out, 0.04 * Math.sin(k / 70)); } },
        front(c, o, k, i, V) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 600, 230), Y = o.y + o.up - h * 0.5, z = fitX(V, o.x, h * msxLp(0.7, 1.3, msxBk(k / 150))); add(c, () => { msxPic(c, 'hpDome', o.x, Y, z, 0.8 * out * msxCl(k / 50), 0, 1, 1, C[1]); const v = msxPr(k, 90, 330); if (v > 0 && v < 1) msxPic(c, 'aqGlint', o.x - h * 0.42 + h * 0.8 * v, Y - h * 0.5, h * 0.4 * Math.sin(Math.PI * v), 1, 0.3, 1, 1, '#ffffff'); K.motes(c, k, 8, { k: 'aqGlint', x: o.x, y: Y, v: h * 1.0, g: h * 0.25, life: 520, s: h * 0.13, c: [C[2], C[1]], sd: i * 5 + 2 }); }); } }),
    };
  }
  // ---- 奮い立つ咆哮(笛・回復と復活): 低くためて、正面へ短く大きくほえる。橙の波が地面を走り、通った子から力がわき上がる。倒れていた子は跳ね起きる ----
  {
    const REACH = [60, 150, 190], C = ['#ff7a1c', '#ffc65a', '#fff3cc'], END = 1200, UP = -20;
    M['bq:Tiger・奮い立つ咆哮・助'] = {
      len: END, far: 1, stop: 0, pw: 1, m: [], brief: true, run: 'Tiger', poses: ['crouch', 'brace', 'roar'], sheets: ['hit'], marks: { set: -560, roar: UP, reach: [REACH[1]], up: 330 }, reach: REACH,
      k: '-640 | -581 w1.10 h.88 | -580 a0 l | 719 a0 | 720 a1 w1.05 h.94 l | 810 w1 h1 | 1200', rx: '-10 | 0 | 1200', cam: '-640 x0 d.5 y0 | 1200 x0 d.5 y0',
      p: [{ t: [...POSES('crouch', 'brace', 'roar'), ...need('dust')],
        b: (c, S, q) => { dim(c, S, 0.34 * msxEnv(q, -520, 700, 300, 380), '#2a1006'); dust(c, S, S.ax, S.ah * 1.9, q - UP, { wait: 0, step: 70, a: 0.95 }); /* ほえた勢いで、足もとから左右へはう土煙(描きこんだ煙の絵・体の後ろ) */ const e = q - UP, P = mouthOf(S, 0.3, 0.78), h = S.ah; if (e > 0) add(c, () => { msxPic(c, 'orb', P[0], P[1], h * 4.2, 0.75 * msxDec(e, 0, 420), 0, 1, 1, C[0]); }); },
        f: (c, S, q) => { const h = S.ah, X = S.ax, d = S.d, e = q - UP, sh = Math.sin(q / 8) * h * 0.014 * msxEnv(q, -340, UP, 160, 30); if (q > -581 && q < 720) tiger(c, S, [[-580, 'crouch', X, 0, 0, 1.04, 0.94], [-340, 'crouch', X - d * h * 0.06 + sh, 0, 0.03, 1.10, 0.84, 'o'], [UP - 60, 'crouch', X - d * h * 0.08 + sh, 0, 0.04, 1.16, 0.78], [UP, 'roar', X + d * h * 0.05, h * 0.05, 0.03, 1.18, 1.18, 'i'], [UP + 90, 'roar', X + d * h * 0.05, 0, 0.03, 1.20, 1.14], [330, 'roar', X, 0, 0.01, 1.06, 1.04], [430, 'crouch', X, 0, 0, 1.05, 0.92], [720, 'crouch', X, 0, 0, 1, 1]], q, 0.34 * msxDec(q, UP, 340), '#ff9a3c');
          if (e <= 0) return; const A = mouthOf(S, 0.46, 0.78); add(c, () => { for (let i = 0; i < 3; i++) { const u = (e - i * 60) / 380; if (u > 0 && u < 1) msxPic(c, 'ring', A[0], A[1], h * (0.4 + 3.3 * msxO3(u)), 1 - u, 0, 1, 1, C[i % 2 ? 1 : 0]); } for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2 * H(i), u1 = msxO3(e / 150), u0 = msxEz(msxPr(e, 70, 260)); const z9 = Math.cos(a) * d > 0.35 ? 0.42 : 1 /* 敵の側へは短く(敵に当たって見えない) */; if (u1 - u0 > 0.03) msxNeedle(c, A[0], A[1], a, h * (0.5 + 1.9 * u0 * z9), h * (0.5 + (1.6 + 0.8 * H(i * 3)) * u1 * z9), h * 0.05, 1, C[0]); } }); } }],
      se: [['set', 'mb-p-windup', -9], ['roar', 'mb-x-tig-wolf-roar', -4], ['roar', 'mb-p-stomp', -7], ['reach', 'mb-p-fire', -12], ['up', 'cb-heal', -7]],
      help: team({ reach: REACH, end: END, tex: ['aqGlint', 'hpRise'], dim: 0.16, shake: [[UP, 16]],
        pose: (p, k, i) => { if (k < 0) return p; const s = msxHop(k, 0, 90), v = msxHop(k, 80, 300), l = msxHop(k, 380, 170); return { ...p, y: (p.y || 0) - v * 30, sx: (p.sx || 1) * (1 + 0.08 * s - 0.05 * v + 0.08 * l), sy: (p.sy || 1) * (1 - 0.10 * s + 0.08 * v - 0.09 * l) }; },
        ground(c, o, k, i, V, q) { const h = o.h; add(c, () => { if (!i) for (let j = 0; j < 2; j++) { const u = (q - UP - j * 80) / 520; if (u > 0 && u < 1) msxPic(c, 'ring', 0, 0, h * (0.6 + 5.2 * msxO3(u)), 1 - u, 0, 1, 1, C[j]); } if (k > 0) msxPic(c, 'orb', 0, 0, h * 2.1, 0.7 * (1 - msxPr(k, 560, 260)), 0, 1, 1, C[0]); }); },
        lit: (put, k) => { put(0.36 * msxDec(k, 0, 380), '#ffc070'); },
        back(c, o, k, i) { if (k <= 0) return; const h = o.h, out = 1 - msxPr(k, 520, 260); add(c, () => { for (let j = 0; j < 6; j++) { const f = j / 2.5 - 1, L = h * (1.75 - 0.6 * Math.abs(f)) * msxO3(k / 150) * (0.9 + 0.12 * Math.sin(k / 34 + j * 2)); msxPic(c, 'hpRise', o.x + f * h * 0.5, o.y + 4 - L * 0.5, L, out * 0.62, f * 0.14, 1, 1, j % 2 ? C[1] : C[0]); } }); },
        front(c, o, k, i) { if (k <= 0) return; const h = o.h; add(c, () => { for (let j = 0; j < 3; j++) { const f = j - 1, L = h * 0.7 * msxO3(k / 130) * (1 - msxPr(k, 200, 340)); msxPic(c, 'hpRise', o.x + f * h * 0.42, o.y + 6 - L * 0.5, L, 0.6, f * 0.2, 1, 1, C[1]); } K.motes(c, k, 12, { k: 'aqGlint', x: o.x, y: o.y, w: h, v: h * 1.6, sp: 0.35, life: 640, lag: 260, s: h * 0.14, c: C, sd: i * 11 + 4 }); }); } }),
    };
  }
  // モッチー(beat-quest-help-mocchi.js)とスエゾー(beat-quest-help-suezo.js)も、同じ組み立てを使う
  BQ_FX_KIT.help = { team, ribbon, fitX, grad, add, kit: () => K };
})();
