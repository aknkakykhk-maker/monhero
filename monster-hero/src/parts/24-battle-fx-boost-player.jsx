// ==================== 技の演出の強化: 「動きの型」を画面で動かす部品(台帳 r1222-007) ====================
//   組み立て(24-battle-fx-boost-acts.jsx)は、時刻を渡すと「その子・敵の姿」と「技の形の絵」を返す。ここでは
//   ・その子と敵 … 始める前に組み立てを1回空回しして姿を集め、画面にいる絵そのものを Web Animations で動かす(毎コマの計算なし・染めた色のまま)
//   ・技の形(星・爪あと・歯・弾など) … canvas。描く物があるコマだけ動かす
//   canvas は、描き直す1回ごとに費用がかかる(2026-12-22 に測った)。だから、動きの主役を canvas に入れない

// 技の名前 → { type, use, act }。act = 組み立ての名前。表に無い技と、属性の組み立て(表の ?)がまだ本体に無い技は null(今までの演出のまま)
const battleFxBoostActOf = (name, unique) => { if (unique && name === 'ダイスキライライ') return { type: 'twin', use: 2, act: 'daisuki' }; const m = BATTLE_FX_BOOST_MOTIONS[name], act = m && (unique ? m.u : m.n); return act && act[0] !== '?' ? { type: m.type, use: m.use, act } : null; };
// 体を当てる型。canvas は、当たりの前後だけ動かす(描き直す回数がそのまま重さになる)。ほかの型は、弾・光・降る物が当たりより先に出るので、出ている間ずっと動かす
const BATTLE_FX_BOOST_ACT_BODY = new Set(['punch', 'onetwo', 'kick', 'charge', 'squash', 'tumble', 'airroll', 'bite', 'claw', 'slash', 'judo', 'needle', 'lance', 'tail', 'lick', 'kiss']);
// 組み立て全部(体の技 + 属性の絵が主役の技)。属性の組は、敵の押され方だけをここで足して、渡し方を体の技とそろえる
const battleFxBoostRecipes = (kit) => {
  const B = battleFxBoostActs(kit), E = battleFxBoostElems(kit); B.daisuki = battleFxBoostDaisuki(kit);
  for (const k in E) B[k] = (sc, A, F) => {
    const o = E[k](sc, A, F), hits = o.hits || [0];
    return { shade: () => 0, ...o, react: (q) => { const z = { x: 0, y: 0, r: 0, sx: 1, sy: 1 }; hits.forEach((at, i) => { const v = q - at; if (v < 0) return; const e = Math.exp(-v / 150), w = Math.cos(v / 70), a = (o.push || 14) * (i ? 0.6 : 1), n = 0.16 * e * Math.cos(v / 48); z.x += a * 0.75 * e * w; z.y -= a * 0.5 * e * w; z.r += 0.2 * e * w; z.sx += n; z.sy -= n; }); return z; } };
  };
  return B;
};
// 組み立ての長さを、その技の長さ T(×1 の ms。次の行動が始まるまで)に合わせる。T そのものは変えない
//   長すぎる組み立ては、当たりの前後を残して縮める(見本の $speed)。短い組み立てを必殺技で使う時は、先に溜め(D)を入れる。縮めすぎになる技は null(今までの演出)
//   返す物: hit = 当たる時刻 / map = 技の時刻 → 組み立ての時刻 / real = その逆 / key = 同じ段取りの印
let battleFxBoostActBook = null; const battleFxBoostActTimes = new Map();
const battleFxBoostActTime = ({ act, skill, unique, crit }, T) => {
  const id = `${act}|${skill}|${!!unique}|${!!crit}|${Math.round(T)}`; let v = battleFxBoostActTimes.get(id); if (v !== undefined) return v;
  const B = battleFxBoostActBook = battleFxBoostActBook || battleFxBoostRecipes(battleFxBoostActKit()); // 時刻を知るためだけの組み立て(絵は持たない)
  const short = T < 1600; // AIコピーなど、次の行動までが短い時は、途中から始める(daisuki だけが見る)
  const o = B[act] && B[act]({ skill, unique, crit, short }, { x: 60, y: 420 }, { x: 200, y: 160 });
  v = null;
  if (o) {
    const D = unique && o.len <= 1150 ? BFB.cl(T - 30 - o.len, 0, 600) : 0, sp = o.len > T - D + 60 ? o.len / (T - D) : 1, last = o.I + Math.max(0, ...(o.hits || [])), map = (t) => (t <= D ? t - D : B.$speed(t - D, sp, last, o.stop, o.len));
    const real = (w) => { if (sp === 1) return w + D; let a = D, b = D + o.len; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (map(m) < w) a = m; else b = m; } return b; }, hit = real(o.I);
    if (sp <= 1.9 && hit <= T - 250) v = { D, sp, short, map, real, hit, end: D + o.len / sp, key: `${D.toFixed(0)}/${sp.toFixed(3)}` };
  }
  if (battleFxBoostActTimes.size > 300) battleFxBoostActTimes.clear(); battleFxBoostActTimes.set(id, v); return v;
};

// 組み立てが使う道具。見本の canvas 2D 風の書き方(drawImage など)を、24-battle-fx-boost-gl.jsx の描き方へつなぐ
const battleFxBoostActKit = () => {
  const { cl, env, noise, rnd } = BFB, X = {}, PV = {};
  const K = { X, PV, env, noise, r: null, rec: null, ghost: null, H0: 62, fit: () => 1 };
  const c = K.c = {
    globalAlpha: 1, add: 0,
    save() { if (K.r) { K.r.save(); } stack.push(c.globalAlpha); }, restore() { if (K.r) K.r.restore(); c.globalAlpha = stack.pop(); },
    translate(x, y) { if (K.r) K.r.translate(x, y); }, rotate(a) { if (K.r) K.r.rotate(a); }, scale(x, y) { if (K.r) K.r.scale(x, y); },
    drawImage(m, ...q) {
      if (!m) return; if (K.rec) { if (c.globalAlpha > 0.01) K.rec.ink = true; return; }
      const r = K.r; r.alpha = c.globalAlpha; r.tint = m.tint || 0;
      if (q.length === 8) r.draw(m.sp, q[4], q[5], q[6], q[7], q[0], q[1], q[2], q[3]); else if (q.length === 4) r.draw(m.sp, q[0], q[1], q[2], q[3]); else r.draw(m.sp, q[0], q[1], m.width, m.height);
      r.tint = 0;
    },
    strip(P, w0, w1, m, a) { if (K.rec) { K.rec.ink = true; return; } if (m) K.r.strip(m.sp, P, w0, w1, a); },
  };
  const stack = [];
  const wrap = (sp, tint = 0) => (sp ? { sp, width: sp.w, height: sp.h, naturalWidth: sp.w, naturalHeight: sp.h, tint } : null);
  // 組の絵がそろったら1回だけ、見本の名前(X.star など)で引けるようにする
  K.bind = (r) => {
    const s = (n, t) => wrap(r.sprite('acts', n), t), N = BATTLE_FX_BOOST_SHEETS.acts.sprites;
    for (const n in N) { if (/^x-beam-/.test(n)) (X.beam = X.beam || {})[n.slice(7)] = s(n); else if (/^x-/.test(n)) X[n.slice(2)] = s(n); else if (/^[a-z][bhs]\d$/.test(n)) { X[n] = s(n); PV[n] = [N[n][4], N[n][5], N[n][6]]; } }
    X.gb1 = s('band'); X.gb1.S = 630; X.gb1.p0 = -0.02; X.gb1w = s('band', battleFxBoostTint('#ffffff')); X.gb1w.S = 630; X.gb1w.p0 = -0.02;
    K.smokes = [...Array(12)].map((_, i) => s(`s${i}`)); K.line = s('line'); K.soft = {};
    for (const n in N) if (n[1] === '#') K.soft[n] = s(n);
    K.r = r;
  };
  // 属性の組の絵。上限で手放されて読み直すことがあるので、打つ前に毎回つなぎ直す(十数枚だけ)
  K.bindSet = (name) => { const N = BATTLE_FX_BOOST_SHEETS[name].sprites; for (const n in N) { const m = wrap(K.r.sprite(name, n)); if (n[1] === '#') K.soft[n] = m; else if (/^x-/.test(n)) X[n.slice(2)] = m; else { X[n] = m; PV[n] = [N[n][4], N[n][5], N[n][6]]; } } };
  K.halo = (h) => K.soft['g' + h]; K.dot = (h) => K.soft['d' + h];
  K.spr = (g, m, x, y, w, h, a = 1, r = 0) => { if (!m || a <= 0.004) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(x, y); if (r) c.rotate(r); c.drawImage(m, -w / 2, -h / 2, w, h); c.restore(); };
  const SMOKE = Object.fromEntries(Object.entries({ dust: '#a58a68', smokeWarm: '#5b4037', smokeCold: '#51609a', smokeStorm: '#2b2350', mist: '#cfeaff' }).map(([k, h]) => [k, battleFxBoostTint(h)]));
  K.fr = (g, k, i, x, y, w, a = 1, r = 0) => { if (K.lite && k === 'dust') return; const m = K.smokes[Math.max(0, Math.min(11, Math.floor(i) - 2))]; if (!m) return; m.tint = SMOKE[k] || SMOKE.smokeWarm; K.spr(g, m, x, y, w, w, a, r); m.tint = 0; };
  K.pic = (g, k, x, y, h, a = 1, rot = 0, sx = 1) => { const m = X[k]; if (!m || a <= 0.004 || h <= 0.5) return; const p = PV[k], f = h / m.height; c.save(); c.globalAlpha = cl(a); c.translate(x, y); c.rotate(rot); c.scale(f * sx, f); c.drawImage(m, -p[0], -p[1]); c.restore(); };
  K.band = (g, n, z) => { const m = X.gb1, f = z / m.S; c.drawImage(m, -m.width / 2 * f, m.p0 * z, m.width * f, m.height * f); };
  K.glowPass = (f) => { if (K.r) K.r.add = 1; f(c); if (K.r) K.r.add = 0; };
  // その子。はっきり描く1体は画面の絵が動く(姿だけ記録)。薄い残像だけ canvas
  const homeOf = (p0, X0) => { const H = X0.home; if (!H) return p0; const { lerp } = BFB, u = cl(Math.hypot(p0.x - H.x, p0.y - H.y) / H.d), p = { ...p0, x: p0.x + H.ox * (1 - u), y: p0.y + H.oy * (1 - u), s: H.foe ? lerp((62 + (p0.s - 62) * 0.3) * H.z, p0.s * H.e, u) : p0.s * lerp(H.z, H.e, u) }; if (H.mh) p.y += H.mh * (p.s / (62 * H.z) - 1) * (1 - u); return p; };
  K.body = (im, p, a, mid) => {
    const X0 = K.xf; if (X0) { p = homeOf(p, X0); const q = { x: X0.x + X0.mir * X0.k * (p.x - X0.x), y: X0.y + X0.k * (p.y - X0.y), s: p.s * X0.k, r: (p.r || 0) * X0.mir, sx: p.sx, sy: p.sy }; if (mid) { const d = q.s / 2, c0 = Math.cos(q.r), s0 = Math.sin(q.r), v = d * (q.sy == null ? 1 : q.sy); q.x -= s0 * v; q.y += c0 * v - d; } if (K.rec) { if (a >= 1) K.rec.foe = q; else K.rec.ink = true; return; } if (a >= 1) return; const r = K.r, m = K.foeIm; if (!m || K.lite) return; const h = p.s, w = h * m.width / m.height; r.save(); r.alpha = a; r.translate(p.x, p.y - (mid ? h / 2 : 0)); r.rotate(p.r || 0); r.scale((p.sx == null ? 1 : p.sx) * X0.mir, p.sy == null ? 1 : p.sy); r.draw(m.sp, -w / 2, mid ? -h / 2 : -h * 0.96, w, h); r.restore(); return; }
    if (K.rec) { if (a >= 1) K.rec.me = { ...p, mid }; else if (!K.lite) K.rec.ink = K.rec.ink || !!K.ghost; return; }
    if (a >= 1 || !K.ghost || K.lite) return;
    const r = K.r, s = p.s * K.fit(p); r.save(); r.alpha = a; r.translate(p.x, p.y - (K.fit.lift ? K.fit.lift(p) : 0) - (mid ? s / 2 : 0)); r.rotate(p.r || 0); r.scale((p.sx == null ? 1 : p.sx) * (r.mirror ? -1 : 1), p.sy == null ? 1 : p.sy); r.draw(K.ghost, -s / 2, mid ? -s / 2 : -s * 0.96, s, s); r.restore();
  };
  // 敵の体(その場で動く技・全体攻撃)。はっきり描く1体は画面の絵、薄い残像と色の影だけ canvas
  K.foeGhost = (im, p, a) => { if (K.rec) { K.rec.ink = true; return; } if (!im || !im.sp) return; const r = K.r, h = p.s, w = h * im.width / im.height; r.save(); r.alpha = Math.min(1, a); r.tint = im.tint || 0; r.translate(p.x, p.y); r.rotate(p.r || 0); r.scale(p.sx == null ? 1 : p.sx, p.sy == null ? 1 : p.sy); r.draw(im.sp, -w / 2, -h, w, h); r.tint = 0; r.restore(); };
  K.foeBody = (im, p, a = 1) => { if (a < 1 || (im && im.tint)) { K.foeGhost(im, p, a); return; } if (K.rec) K.rec.foe = p; };
  K.litOf = (im, col) => (im ? { ...im, tint: battleFxBoostTint(col) } : im);
  K.cv = (w, h) => { const c1 = document.createElement('canvas'); c1.width = w; c1.height = h; return c1; };
  K.wrap = wrap;
  K.drawBody = (im, x, y, s, r = 0, a = 1) => K.body(im, { x, y: y + s / 2, s, r }, a, 1); // 属性の組は、体の真ん中で場所を渡す
  // 影は、その子の分(1つ目)だけを画面の部品で出す。敵の影は画面にもうある
  K.shadow = (x, y, w, a) => { if (K.rec && !K.rec.shadow) K.rec.shadow = { x, y, w, a }; };
  // 稲妻
  const cache = new Map();
  K.bolt = (x0, y0, x1, y1, seed, br = 3, rough = 0.2) => {
    const key = [x0 | 0, y0 | 0, x1 | 0, y1 | 0, seed, br].join(); if (cache.has(key)) return cache.get(key); if (cache.size > 80) cache.clear();
    const r = rnd(seed * 7919 + 13), out = [];
    const make = (ax, ay, bx, by, w, d) => { let P = [[ax, ay], [bx, by]], off = Math.hypot(bx - ax, by - ay) * rough; for (let k = 0, n = Math.max(2, Math.min(d ? 4 : 6, Math.round(Math.log2(Math.hypot(bx - ax, by - ay) / 11)))); k < n; k++) { const N = [P[0]]; for (let i = 1; i < P.length; i++) { const [px, py] = P[i - 1], [qx, qy] = P[i], L = Math.hypot(qx - px, qy - py) || 1, o = (r() - 0.5) * 2 * off; N.push([(px + qx) / 2 - (qy - py) / L * o, (py + qy) / 2 + (qx - px) / L * o], P[i]); } P = N; off *= 0.52; } out.push([P, w, d]); if (d < 2) for (let i = 0; i < (d ? 1 : br); i++) { const p = P[Math.floor(P.length * (0.15 + r() * 0.7))], a = Math.atan2(by - ay, bx - ax) + (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.7), L = Math.hypot(bx - ax, by - ay) * (0.18 + r() * 0.24); make(p[0], p[1], p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L, w * 0.5, d + 1); } };
    make(x0, y0, x1, y1, 1, 0); cache.set(key, out); return out;
  };
  K.drawBolt = (g, B, w, a) => { for (const [P, k, d] of B) c.strip(P, w * k * 8.5 + 3, w * k * (d ? 2.5 : 7) + 2, K.line, Math.min(1, a)); };
  return K;
};

// 1発ぶんの空回し。その子・敵・影・幕のこまと、canvas が要る時間を決める。打つ瞬間に計算しないよう、手札に入った時に済ませておく(同じ技・同じ場所なら使い回す)
//   geo = { k: 大きさ, w: 幅(組み立ての単位), mirror, A, E }(24-battle-fx-boost-stage.jsx が測る)
const battleFxBoostActSim = (K, recipes, { act, skill, unique, crit, time, lv }, geo) => {
  const { k, kb = 1, mirror, A, E, w: GW, near = 0, lift = 0, burst = 0 } = geo, fx = recipes[act]({ skill, unique, crit, ...(lv == null ? {} : { lv }), ...(burst ? { burst } : {}), short: time.short, mirror, w: GW }, A, E), { D, map, real, end } = time, I = fx.I, STEP = 1000 / 30, body = BATTLE_FX_BOOST_ACT_BODY.has(act);
  const warp = (t) => (t > I ? t - Math.min(t - I, fx.stop) * 0.94 : t), at = (t) => { const v = map(t), w = warp(v); return { t: v, w, q: w - I, A, E, g: K.glowPass, drawBody: K.drawBody }; };
  // 組み立ての単位 → 画面の px。左右を返しているときは、場所と傾きだけを返す(絵は返さない)
  const sgn = mirror ? -1 : 1, H = A.s * k, h = { x: A.x, y: A.y + 31 }, n2 = (v) => Math.round(v * 100) / 100, deg = (r) => n2((r || 0) * sgn * 180 / Math.PI), num = (v) => (v == null ? 1 : v);
  // 小さい画面(敵の絵も小さい)では、枠の中では今の大きさのまま、敵に近づくほど敵に合う大きさにする
  //   near = 近づいた時に残す大きさの割合(ビートクエストの敵。大きな敵が、味方の前で小さくならないように)
  const big = A.s / K.H0, far = Math.hypot(E.x - h.x, E.y + 68 - h.y) || 1, fit = (p) => (big > 1.05 ? BFB.lerp(big, Math.max(1, big * near), BFB.cl(Math.hypot(p.x - h.x, p.y - h.y) / far)) : big);
  // lift = 近づいた時に足を持ち上げる高さ(ビートクエストの敵。当たりの絵は相手の真ん中のまま、体は相手の手前に立つ)
  fit.lift = (p) => (lift ? lift * BFB.cl(Math.hypot(p.x - h.x, p.y - h.y) / far) : 0);
  // 傾きと伸び縮みの軸は足もと。宙で回る間(mid)だけ体の真ん中。こまの形をそろえて、途中がなめらかにつながるようにする
  const pose = (p) => { const m = fit(p), s = p.s / K.H0 * m / big, up = p.mid ? p.s / 2 * k * m : 0; return `translate(${n2((p.x - h.x) * k * sgn)}px,${n2((p.y - h.y - fit.lift(p)) * k - up)}px) rotate(${deg(p.r)}deg) scale(${n2(s * num(p.sx))},${n2(s * num(p.sy))}) translateY(${p.mid ? n2(H * 0.46) : 0}px)`; };
  const soft = (p) => (kb === 1 ? p : { x: (p.x || 0) * kb, y: (p.y || 0) * kb, r: (p.r || 0) * kb, sx: 1 + (num(p.sx) - 1) * kb, sy: 1 + (num(p.sy) - 1) * kb });
  const foeT = (p) => `translate(${n2((p.x || 0) * k * sgn)}px,${n2((p.y || 0) * k)}px) rotate(${deg(p.r)}deg) scale(${n2(num(p.sx))},${n2(num(p.sy))})`;
  const rest = pose({ x: h.x, y: h.y, s: K.H0 }), F = [], ink = [], keep = [K.r, K.lite]; K.r = null; K.lite = false;
  const times = []; for (let t = 0; t < end; t += STEP) times.push(t); times.push(real(I)); times.sort((a, b) => a - b);
  for (const t of times) {
    const o = at(t), rec = K.rec = { me: null, shadow: null, ink: false };
    fx.back(o); const on = fx.ally(o, K); fx.front(o); K.c.globalAlpha = 1;
    const gone = t >= D && !!on && !rec.me; // 消えて移る技: 描かれていないこまは、見えなくする
    if (t < D) { const v = Math.sin(Math.PI * t / D); rec.me = { x: A.x + Math.sin(t / 26) * 1.6 * v, y: A.y + 31, s: K.H0 + 22 * v, sx: 1 + 0.08 * v, sy: 1 - 0.06 * v }; rec.ink = false; } // 溜め: その場で力をためる
    const p = rec.shadow;
    F.push({ t, gone, me: rec.me ? pose(rec.me) : gone && F.length ? F[F.length - 1].me : rest, foe: foeT(soft(fx.react ? fx.react(o.q) : {})), so: p ? n2(Math.min(1, p.a)) : 0, st: p ? `translate(${n2((mirror ? GW - p.x : p.x) * k)}px,${n2(p.y * k)}px) scale(${n2(p.w * k / 100)})` : 'scale(0)', shade: !unique ? 0 : n2((D ? 0.4 * BFB.prog(t, 0, 200) * (1 - BFB.prog(t, end - 320, 300)) : fx.shade(o.t)) * 0.82) });
    const lit = o.q < 0 ? 0 : fx.lit(o).reduce((m, l) => Math.max(m, l[1]), 0);
    // ふつうの技の canvas は、当たりの前後だけ(描き直す回数がそのまま重さになる)
    ink.push([t, (rec.ink || lit > 0.05) && (unique || !body || (o.w > I - 110 && o.q < 340))]);
  }
  K.rec = null; K.r = keep[0]; K.lite = keep[1];
  const spans = []; ink.forEach(([t, on]) => { if (!on) return; const p = spans[spans.length - 1]; if (p && t - p[1] < STEP * 2.5) p[1] = t; else spans.push([t, t]); });
  return { fx, F, at, real, end, H, STEP, spans, fit, k };
};
// 空回しの結果を、画面の絵に付けて動かす
const battleFxBoostActPlay = (sim, plan, els) => {
  const { fx, at, real, H, STEP, spans } = sim, end = Math.min(sim.end, plan.T - 30), F = sim.F.filter((f) => f.t <= end);
  const made = [], added = [], run = (el, f) => { if (!el || !el.animate) return; try { const an = el.animate(F.map((x) => ({ offset: Math.min(1, x.t / end), ...f(x) })), { duration: end / plan.rate, easing: 'linear', fill: 'none' }); an.bqOwn = true; made.push(an); } catch (e) {} };
  const a0 = els.ally, e0 = els.enemy, old = [a0.style.transformOrigin, e0.style.transformOrigin], z0 = a0.style.zIndex;
  a0.style.zIndex = 9999; // 隣の枠の裏へ回らないように
  a0.style.transformOrigin = `50% ${Math.round((plan.at ? plan.at.tall : a0.offsetHeight) / 2 + H * 0.46)}px`; e0.style.transformOrigin = '50% 96%';
  run(a0, F.some((x) => x.gone) ? (x) => ({ transform: x.me, opacity: x.gone ? 0 : 1 }) : (x) => ({ transform: x.me })); run(e0, (x) => ({ transform: x.foe }));
  if (els.under) { const s = document.createElement('i'); s.style.cssText = 'position:absolute;left:0;top:0;width:100px;height:28px;margin:-14px 0 0 -50px;border-radius:50%;opacity:0;background:radial-gradient(closest-side,rgba(0,0,0,.8),rgba(0,0,0,.34) 30%,rgba(0,0,0,.09) 65%,transparent)'; els.under.appendChild(s); added.push(s); run(s, (x) => ({ opacity: x.so, transform: x.st })); }
  if (plan.unique) run(els.shade, (x) => ({ opacity: x.shade }));
  if (fx.mount) added.push(...fx.mount({ shade: els.shade, k: sim.k, twins: plan.twins, run: (el, f) => run(el, (x) => f(at(x.t).w)), later: (w, f) => setTimeout(f, real(w) / plan.rate) })); // 背景と、分かれた2人の絵
  // 音: 組み立ての表から、いまある録音の音だけを鳴らす。now を付けないと 0.1秒あとに鳴り、当たる絵から遅れる
  //   mute = 音は呼ぶ側が鳴らす(ビートクエスト)。その時も、鳴らす時刻の一覧(heard)は返す
  const heard = fx.se.filter(([, src, g]) => /^audio\//.test(src) && g >= 0.3).map(([t, src, g]) => [Math.max(0, real(t) / plan.rate), src, g]);
  const timers = plan.mute ? [] : heard.map(([t, src]) => setTimeout(() => { try { Audio_.playSeFileAt(src, { now: true }); } catch (e) {} }, t));
  return {
    fx, at, end, fit: sim.fit, heard,
    // 画面の用意が遅れた分だけ、動きを先へ進める(数字は時計どおりに出るので、遅れたままだと当たる前に数字が出る)。進めるのは120msまで
    lead(late) { const v = BFB.cl(late, 0, 120); if (v > 4) made.forEach((a) => { try { a.currentTime = v; } catch (e) {} }); return performance.now() - v; },
    needs: (t) => spans.some(([a, b]) => t >= a - STEP && t <= b + STEP),
    foe: (t) => (fx.react ? fx.react(at(t).q) : {}),
    stop() { timers.forEach(clearTimeout); made.forEach((a) => { try { a.cancel(); } catch (e) {} }); added.forEach((e) => e.remove()); a0.style.transformOrigin = old[0]; e0.style.transformOrigin = old[1]; a0.style.zIndex = z0; },
  };
};
