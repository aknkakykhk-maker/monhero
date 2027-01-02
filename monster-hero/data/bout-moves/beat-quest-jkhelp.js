// ビートクエストの、熟練の技のランク5のうち「味方を助ける技」の共通の組み立て。敵へは当てない。光や花が、仲間3体へ届く
//   元にした物は、助ける技の12の動き(枝 claude/bq-help-moves-269・社長 r1226-302・328)。1体ずつの動きは beat-quest-jkhelp-<なかま>.js。引く表は 39-beat-quest-bout.jsx の BEAT_QUEST_BOUT_JKHELP
//   行の書き方は beat-quest-mocchi.js などと同じ。ちがいは3つ: m: [] 当たりが無い / reach 光が届く時刻 [出した子, 仲間1, 仲間2](ライフと回復の数字は、この時に動く) / help(x, o) 仲間に重ねる物
(() => {
  const { TAU, H } = BQ_FX_KIT, T = MSX_FX_TEX; let K = null; // 効果の道具(39-beat-quest-aura.jsx の beatQuestAuraKit)。場面を作る時に入れる
  const add = (c, f) => { c.add = 1; f(); c.add = 0; };
  const grad = (x, r0, r1, st) => { const g = x.createRadialGradient(0, 0, r0, 0, 0, r1); st.forEach(([p, k]) => g.addColorStop(p, k)); return g; };

  // ---- 絵 ----
  // 守りの玉: ふちだけが光る、すきとおった玉
  T.hpDome = [340, 340, (x) => { x.translate(170, 170); x.fillStyle = grad(x, 60, 160, [[0, 'rgba(255,255,255,0)'], [0.62, 'rgba(255,255,255,.10)'], [0.88, 'rgba(255,255,255,.42)'], [0.955, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]); x.beginPath(); x.arc(0, 0, 162, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineCap = 'round'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 134, Math.PI * 1.08, Math.PI * 1.36); x.stroke(); x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 134, Math.PI * 1.42, Math.PI * 1.48); x.stroke(); }];
  // 立ちのぼる気: 下が広く、先がとがってゆれる炎の形
  T.hpRise = [120, 320, (x) => { const s = (w, st) => { const g = x.createLinearGradient(0, 0, 0, 320); st.forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.beginPath(); x.moveTo(66, 6); x.bezierCurveTo(56, 90, 60 + w * 1.25, 150, 60 + w, 318); x.lineTo(60 - w, 318); x.bezierCurveTo(60 - w * 1.2, 200, 52, 120, 66, 6); x.fill(); }; x.shadowColor = '#fff'; x.shadowBlur = 12; s(36, [[0, 'rgba(255,255,255,.3)'], [0.6, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]); x.shadowBlur = 0; s(18, [[0, '#fff'], [0.6, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); }];

  // ---- 味方へ重ねる物の、共通の組み立て ----
  // D = { reach, end, tex, se なし(音は行の se), cols, shake, pose(p, k, i, V), back・front・ground(c, o, k, i, V, q) }。k = その子に届いてからの ms(届く前は負)
  //   wordUp … 縦画面で、字をさらに上げる高さ(背に対して)。高く跳ぶ技で、顔に重ねない
  //   near(c, o, k, i, V, q) … 仲間(i は1から)のすぐ手前・技を出す子より奥。出す子の顔や体にかぶせたくない物を描く
  //   倒れていた子(risen)は、届くまで横たわり、届いたら起き上がる
  const lie = (p, h, u) => ({ ...p, r: (p.r || 0) - 1.42 * u, x: (p.x || 0) + h * 0.42 * u });
  const team = (D) => (x, { short }) => {
    K = beatQuestAuraKit; beatQuestAuraTex(); const ids = x.aura.ids, words = ids.map((id) => [id, beatQuestAuraWord(id)]).filter(([, w]) => w), risen = x.risen;
    const who = (V) => [V.sd, ...[...V.mates].sort()] /* 仲間は A1(左)・A2(右)の順 */, qOf = (V) => V.show.at(V.t), each = (V, f) => { const q = qOf(V); who(V).forEach((id, i) => f({ ...V.at(id), id }, q - D.reach[i], i, q)); };
    const flat = (c, o, f) => { c.save(); c.translate(o.x, o.y + 3); c.scale(1, 0.32); f(); c.restore(); };
    return {
      se: [], ids, team: true, end: short ? Math.min(D.end, 760) : D.end, tex: [...new Set([...D.tex, ...words.map(([, w]) => w)])],
      cam(cm, V) { const q = qOf(V); cm.p[0] = 1; cm.p[1] = V.W / 2; cm.sh = (D.shake || []).reduce((s, [t, a]) => s + a * msxDec(q, t, 320), 0); }, /* 寄らない。味方と敵の全身を、いつも写す */
      mate: () => 1,
      shade: (V) => 1 - 0.6 * msxEnv(qOf(V), -200, D.end, 300, 300),
      dim: (V) => (D.dim || 0.3) * msxEnv(qOf(V), -520, D.end - 60, 300, 340),
      pose(id, p, V) { const i = who(V).indexOf(id); if (i < 0) return { ...p, x: 0, y: p.y || 0, r: 0 }; const k = qOf(V) - D.reach[i], h = V.at(id).h; if (id === risen && k < 330) { const u = 1 - msxEz(msxPr(k, 20, 250)); return { ...lie(p, h, u), y: (p.y || 0) * (1 - u) - msxHop(k, 20, 310) * h * 0.30, sx: 1, sy: 1 + 0.06 * msxHop(k, 20, 310) }; } return k > -900 && D.pose ? D.pose(p, k, i, V) : p; },
      back(c, V) { each(V, (o, k, i, q) => { if (D.ground) flat(c, o, () => D.ground(c, o, k, i, V, q)); if (D.back) D.back(c, o, k, i, V, q); }); },
      glow(c, id, V) { each(V, (o, k, i, q) => { if (o.id !== id) return; if (id === risen) V.body(id, 0.62 * (1 - msxEz(msxPr(k, 0, 200))), '!#2c2840'); if (D.lit) D.lit((a, t) => V.body(id, a, `!${t}`), k); if (D.near && i) D.near(c, o, k, i, V, q); }); },
      front(c, V) {
        each(V, (o, k, i, q) => { if (D.front) D.front(c, o, k, i, V, q); }); if (D.over) D.over(c, V, qOf(V));
        // 効果の字: 横は、味方と敵のあいだの地面の近く(下の端は、ライフの札が出る)。縦は、味方の頭の上。2つある時は縦にならべる
        const q = qOf(V), t0 = D.word == null ? Math.max(...who(V).map((_, i) => D.reach[i])) + 60 : D.word, wide = V.W > V.H; if (q < t0 || !words.length) return; const A = who(V).map((m) => V.at(m)), see = K.seen(V.W, V.H, V.eye, 8, -5), foe = V.at(V.od), big = Math.max(...words.map(([, w]) => T[w][0] / T[w][1])), l = Math.max(...A.map((o) => o.x - (o.p.x || 0) + o.w * 0.5)) + 6, r9 = foe.x - foe.w * 0.5 - 4, rh = wide ? Math.max(22, Math.min(40, (r9 - l) / big)) : Math.min(40, V.W * 0.5 / big), up9 = (D.wordUp || 0) * V.at(V.sd).h, X = wide ? (l + r9) / 2 : A.reduce((s, o) => s + o.x - (o.p.x || 0), 0) / A.length, Y = wide ? V.G - rh * 0.9 : Math.min(...A.map((o) => o.y - o.h * (risen ? 1.36 : 1.12))) - rh * 0.6 - up9; words.forEach(([id, w], n) => K.word(c, id, X, Y - (words.length - 1 - n) * rh * 1.02, rh, q - t0 - n * 60, D.end - t0, see, { from: 1.35, up: 0 }));
      },
    };
  };
  // 場面の左右の端までに収まる大きさ(z = ほしい大きさ)
  const fitX = (V, x, z) => { const e = V.eye || { z: 1, tx: 0 }; return Math.min(z, 2 * (x - (4 - e.tx) / e.z), 2 * ((V.W - 4 - e.tx) / e.z - x)); };
  // 光が弧をえがいて A → B へ飛ぶ。u 0〜1 = 頭の場所・up = 山の高さ
  const ribbon = (c, A, B, up, u, w, [c0, c1], tail = 0.42) => { if (u <= 0 || u >= 1 + tail) return; const at = (v) => [msxLp(A[0], B[0], v), msxLp(A[1], B[1], v) - Math.sin(Math.PI * Math.pow(v, 0.8)) * up], a = Math.max(0, u - tail), b = Math.min(1, u), P = Array.from({ length: 13 }, (_, i) => at(msxLp(a, b, i / 12))); add(c, () => { msxStrip(c, P, 1, w * 1.5, 'halo', 0, 1, c0); msxStrip(c, P, 1, w * 0.6, 'halo', 0, 1, c1); if (u < 1) { const [x, y] = P[12]; msxPic(c, 'orb', x, y, w * 2.6, 0.9, 0, 1, 1, c0); msxPic(c, 'orb', x, y, w * 1.4, 1, 0, 1, 1, c1); msxPic(c, 'aqGlint', x, y, w * 1.7, 1, u * 5); } }); msxStrip(c, P, 0.4, w * 0.16, 'flat', 0, 1); };
  BQ_FX_KIT.jkhelp = { team, ribbon, fitX, add, grad, lie, kit: () => K };
})();