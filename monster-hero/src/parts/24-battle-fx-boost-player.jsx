// ==================== 技の演出の強化: 「動きの型」を画面で動かす部品(台帳 r1222-007) ====================
//   組み立て(24-battle-fx-boost-acts.jsx)は、時刻を渡すと「その子・敵の姿」と「技の形の絵」を返す。ここでは
//   ・その子と敵 … 始める前に組み立てを1回空回しして姿を集め、画面にいる絵そのものを Web Animations で動かす(毎コマの計算なし・染めた色のまま)
//   ・技の形(星・爪あと・歯・弾など) … canvas。描く物があるコマだけ動かす
//   canvas は、描き直す1回ごとに費用がかかる(2026-12-22 に測った)。だから、動きの主役を canvas に入れない

// 技の名前 → { type, use, act }。act = 組み立ての名前。まだ型ができていない技・小物が合わない技は null(今までの演出のまま)
const battleFxBoostActOf = (name, unique) => {
  const m = BATTLE_FX_BOOST_MOTIONS[name]; if (!m) return null;
  const has = (re) => re.test(name);
  const act = {
    punch: 'punch', combo: unique ? 'dempsey' : 'onetwo', kick: 'kick', tackle: 'charge', press: 'squash', bite: 'bite', claw: 'claw', song: 'sing', charm: 'kiss',
    roll: unique || has(/竜巻/) ? 'spinner' : has(/空中|エアリアル/) ? 'airroll' : 'tumble',
    slash: unique ? 'square' : 'slash',
    whip: has(/舌|なめ|ぺろ|ベロ|べろ/) ? 'lick' : null,          // しっぽ・ムチは、舌の絵では合わない
    shot: has(/モッチ/) ? 'cannon' : null,                        // もち弾を撃つ技だけ
    beam: has(/視線|目|眼/) ? 'glare' : 'ray',
    toss: has(/カード/) ? 'card' : null,
    fall: has(/岩|隕石|メテオ/) ? 'rock' : has(/雷|サンダー/) ? 'zap' : null,
  }[m.type] || null;
  return act ? { ...m, act } : null;
};
// 必殺技の長さで組んだ型・ふつうの技の長さで組んだ型(当たる時刻が違うので、技の長さに合わない組み合わせは使わない)
const BATTLE_FX_BOOST_ACT_HIT = Object.freeze({ punch: 330, rock: 780, spinner: 640, claw: 380, airroll: 480, zap: 640, kick: 420, kiss: 480, ray: 600, squash: 480, tumble: 430, cannon: 640, bite: 370, lick: 400, glare: 640, slash: 340, square: 640, onetwo: 330, dempsey: 620, charge: 440, sing: 400, card: 400 });
const BATTLE_FX_BOOST_ACT_LEN = Object.freeze({ rock: 1700, spinner: 1700, zap: 1550, ray: 1700, cannon: 1550, glare: 1650, square: 1800, dempsey: 2000 }); // 書いていない型は 1040 以内

// 組み立てが使う道具。見本の canvas 2D 風の書き方(drawImage など)を、24-battle-fx-boost-gl.jsx の描き方へつなぐ
const battleFxBoostActKit = () => {
  const { cl, env, noise, rnd } = BFB, X = {}, PV = {};
  const K = { X, PV, env, noise, r: null, rec: null, ghost: null, H0: 62 };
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
    for (const n in N) { if (/^x-/.test(n) && !/beam/.test(n)) X[n.slice(2)] = s(n); else if (/^[kbm][bhs]\d$/.test(n)) { X[n] = s(n); PV[n] = [N[n][4], N[n][5], N[n][6]]; } }
    X.beam = { out: s('x-beam-out'), core: s('x-beam-core'), hot: s('x-beam-hot') };
    X.gb1 = s('band'); X.gb1.S = 630; X.gb1.p0 = -0.02; X.gb1w = s('band', battleFxBoostTint('#ffffff')); X.gb1w.S = 630; X.gb1w.p0 = -0.02;
    K.smokes = [...Array(12)].map((_, i) => s(`s${i}`)); K.line = s('line'); K.soft = {};
    for (const n in N) if (n[1] === '#') K.soft[n] = s(n);
    K.r = r;
  };
  K.halo = (h) => K.soft['g' + h]; K.dot = (h) => K.soft['d' + h];
  K.spr = (g, m, x, y, w, h, a = 1, r = 0) => { if (!m || a <= 0.004) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(x, y); if (r) c.rotate(r); c.drawImage(m, -w / 2, -h / 2, w, h); c.restore(); };
  const DUST = battleFxBoostTint('#a58a68'), WARM = battleFxBoostTint('#5b4037');
  K.fr = (g, k, i, x, y, w, a = 1, r = 0) => { if (K.lite && k === 'dust') return; const m = K.smokes[Math.max(0, Math.min(11, Math.floor(i) - 2))]; if (!m) return; m.tint = k === 'dust' ? DUST : WARM; K.spr(g, m, x, y, w, w, a, r); m.tint = 0; };
  K.pic = (g, k, x, y, h, a = 1, rot = 0, sx = 1) => { const m = X[k]; if (!m || a <= 0.004 || h <= 0.5) return; const p = PV[k], f = h / m.height; c.save(); c.globalAlpha = cl(a); c.translate(x, y); c.rotate(rot); c.scale(f * sx, f); c.drawImage(m, -p[0], -p[1]); c.restore(); };
  K.band = (g, n, z) => { const m = X.gb1, f = z / m.S; c.drawImage(m, -m.width / 2 * f, m.p0 * z, m.width * f, m.height * f); };
  K.glowPass = (f) => { if (K.r) K.r.add = 1; f(c); if (K.r) K.r.add = 0; };
  // その子。はっきり描く1体は画面の絵が動く(姿だけ記録)。薄い残像だけ canvas
  K.body = (im, p, a, mid) => {
    if (K.rec) { if (a >= 1) K.rec.me = { ...p, mid }; else if (!K.lite) K.rec.ink = K.rec.ink || !!K.ghost; return; }
    if (a >= 1 || !K.ghost || K.lite) return;
    const r = K.r; r.save(); r.alpha = a; r.translate(p.x, p.y - (mid ? p.s / 2 : 0)); r.rotate(p.r || 0); r.scale((p.sx == null ? 1 : p.sx) * (r.mirror ? -1 : 1), p.sy == null ? 1 : p.sy); r.draw(K.ghost, -p.s / 2, mid ? -p.s / 2 : -p.s * 0.96, p.s, p.s); r.restore();
  };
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
const battleFxBoostActSim = (K, recipes, { act, unique, crit, delay: D = 0 }, geo) => {
  const { k, mirror, A, E, w: GW } = geo, fx = recipes[act]({ unique, crit }, A, E), I = fx.I, STEP = 1000 / 30, end = D + fx.len;
  const warp = (t) => (t > I ? t - Math.min(t - I, fx.stop) * 0.94 : t), at = (t) => { const w = warp(t - D); return { t: t - D, w, q: w - I, A, E }; };
  // 組み立ての単位 → 画面の px。左右を返しているときは、場所と傾きだけを返す(絵は返さない)
  const sgn = mirror ? -1 : 1, H = K.H0 * k, h = { x: A.x, y: A.y + 31 }, n2 = (v) => Math.round(v * 100) / 100, deg = (r) => n2((r || 0) * sgn * 180 / Math.PI), num = (v) => (v == null ? 1 : v);
  // 傾きと伸び縮みの軸は足もと。宙で回る間(mid)だけ体の真ん中。こまの形をそろえて、途中がなめらかにつながるようにする
  const pose = (p) => { const s = p.s / K.H0, lift = p.mid ? p.s / 2 * k : 0; return `translate(${n2((p.x - h.x) * k * sgn)}px,${n2((p.y - h.y) * k - lift)}px) rotate(${deg(p.r)}deg) scale(${n2(s * num(p.sx))},${n2(s * num(p.sy))}) translateY(${p.mid ? n2(H * 0.46) : 0}px)`; };
  const foeT = (p) => `translate(${n2((p.x || 0) * k * sgn)}px,${n2((p.y || 0) * k)}px) rotate(${deg(p.r)}deg) scale(${n2(num(p.sx))},${n2(num(p.sy))})`;
  const rest = pose({ x: h.x, y: h.y, s: K.H0 }), F = [], ink = [], keep = [K.r, K.lite]; K.r = null; K.lite = false;
  const times = []; for (let t = 0; t < end; t += STEP) times.push(t); times.push(D + I); times.sort((a, b) => a - b);
  for (const t of times) {
    const o = at(t), rec = K.rec = { me: null, shadow: null, ink: false };
    fx.back(o); fx.ally(o, K); fx.front(o); K.c.globalAlpha = 1;
    if (t < D) { const v = Math.sin(Math.PI * t / D); rec.me = { x: A.x + Math.sin(t / 26) * 1.6 * v, y: A.y + 31, s: K.H0 + 22 * v, sx: 1 + 0.08 * v, sy: 1 - 0.06 * v }; rec.ink = false; } // 溜め: その場で力をためる
    const p = rec.shadow;
    F.push({ t, me: rec.me ? pose(rec.me) : rest, foe: foeT(fx.react ? fx.react(o.q) : {}), so: p ? n2(Math.min(1, p.a)) : 0, st: p ? `translate(${n2((mirror ? GW - p.x : p.x) * k)}px,${n2(p.y * k)}px) scale(${n2(p.w * k / 100)})` : 'scale(0)', shade: !unique ? 0 : n2((D ? 0.4 * BFB.prog(t, 0, 200) * (1 - BFB.prog(t, end - 320, 300)) : fx.shade(t)) * 0.82) });
    const lit = o.q < 0 ? 0 : fx.lit(o).reduce((m, l) => Math.max(m, l[1]), 0);
    // ふつうの技の canvas は、当たりの前後だけ(描き直す回数がそのまま重さになる)
    ink.push([t, (rec.ink || lit > 0.05) && (unique || (o.w > I - 110 && o.q < 340))]);
  }
  K.rec = null; K.r = keep[0]; K.lite = keep[1];
  const spans = []; ink.forEach(([t, on]) => { if (!on) return; const p = spans[spans.length - 1]; if (p && t - p[1] < STEP * 2.5) p[1] = t; else spans.push([t, t]); });
  return { fx, F, at, warp, I, D, end, H, STEP, spans };
};
// 空回しの結果を、画面の絵に付けて動かす
const battleFxBoostActPlay = (sim, plan, els) => {
  const { fx, at, warp, I, D, H, STEP, spans } = sim, end = Math.min(sim.end, plan.T - 30), F = sim.F.filter((f) => f.t <= end);
  const made = [], added = [], run = (el, f) => { if (!el || !el.animate) return; try { made.push(el.animate(F.map((x) => ({ offset: Math.min(1, x.t / end), ...f(x) })), { duration: end / plan.rate, easing: 'linear', fill: 'none' })); } catch (e) {} };
  const a0 = els.ally, e0 = els.enemy, old = [a0.style.transformOrigin, e0.style.transformOrigin], z0 = a0.style.zIndex;
  a0.style.zIndex = 9999; // 隣の枠の裏へ回らないように
  a0.style.transformOrigin = `50% ${Math.round(a0.offsetHeight / 2 + H * 0.46)}px`; e0.style.transformOrigin = '50% 96%';
  run(a0, (x) => ({ transform: x.me })); run(e0, (x) => ({ transform: x.foe }));
  if (els.under) { const s = document.createElement('i'); s.style.cssText = 'position:absolute;left:0;top:0;width:100px;height:28px;margin:-14px 0 0 -50px;border-radius:50%;opacity:0;background:radial-gradient(closest-side,rgba(0,0,0,.8),rgba(0,0,0,.34) 30%,rgba(0,0,0,.09) 65%,transparent)'; els.under.appendChild(s); added.push(s); run(s, (x) => ({ opacity: x.so, transform: x.st })); }
  if (plan.unique) run(els.shade, (x) => ({ opacity: x.shade }));
  // 音: 組み立ての表から、いまある録音の音だけを鳴らす
  const timers = fx.se.filter(([, src, g]) => /^audio\//.test(src) && g >= 0.3).map(([t, src]) => setTimeout(() => { try { Audio_.playSeFile(src); } catch (e) {} }, Math.max(0, (t + D) / plan.rate)));
  return {
    fx, at, end,
    needs: (t) => spans.some(([a, b]) => t >= a - STEP && t <= b + STEP),
    foe: (t) => (fx.react ? fx.react(warp(t - D) - I) : {}),
    stop() { timers.forEach(clearTimeout); made.forEach((a) => { try { a.cancel(); } catch (e) {} }); added.forEach((e) => e.remove()); a0.style.transformOrigin = old[0]; e0.style.transformOrigin = old[1]; a0.style.zIndex = z0; },
  };
};
