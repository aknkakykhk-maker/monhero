// ==================== 技の演出の強化: 敵の攻撃を画面で動かす部品(台帳 r1222-007) ====================
//   組み立ては 24-battle-fx-boost-foes.jsx(見本から自動で取り込む)。ここは、戦いの進みと画面の絵へのつなぎだけを持つ
//   ・敵と狙われた子の体 … 画面にいる絵そのものを Web Animations で動かす / 技の形 … canvas(味方の技と同じ1枚を使い回す)
//   ・ムーと覚醒ムーだけは、腕が伸びる絵なので体も canvas に描き、その間だけ画面の絵を消す
//   ・★結果(だれが避けるか・数字・ライフ)は決めない。60-app が決めた結果を受け取って、見せ方を分けるだけ。待ち時間も今のまま
const BATTLE_FX_BOOST_FOE_QUIET = Object.freeze({ kind: 'boost' }); // 強化した演出の間、今までの敵の絵へ渡す「敵の番の間だが、何も出さない」印
const BATTLE_FX_BOOST_FOE_EL = Object.freeze({ f: 'flame', i: 'ice', w: 'water', y: 'light', d: 'dark' });
// その敵の攻撃に要る組の絵
const battleFxBoostFoeSets = (foeId) => { const D = foeId && BATTLE_FX_BOOST_FOES[foeId]; return D ? [...new Set(['acts', 'foe', ...Object.values(D).map((x) => x[2] && BATTLE_FX_BOOST_FOE_EL[x[2].el]).filter(Boolean)])] : []; };
const battleFxBoostFoeOn = (foeId) => { const r = BATTLE_FX_BOOST.renderer, L = battleFxBoostFoeSets(foeId); return !!(r && BATTLE_FX_BOOST.shown && BATTLE_FX_BOOST.usable() && L.length && L.every((n) => r.hasSet(n))); };

// 1発の段取り。長さ(ms)は今までの待ち時間のまま。体が戻り切る余韻だけ、次の表示に約0.2秒かさなる
let battleFxBoostFoeBook = null; const battleFxBoostFoeTimes = new Map();
//   after = 必殺技のムービーを見せ終えたあと。溜めはムービーで見せているので、当たる少し前から始める
const battleFxBoostFoeTime = (foeId, type, results, ms, after = false) => {
  const id = [foeId, type, ms, results.join(), after].join('|'); let v = battleFxBoostFoeTimes.get(id); if (v !== undefined) return v;
  if (!battleFxBoostFoeBook) { const k = battleFxBoostActKit(); battleFxBoostFoeBook = battleFxBoostFoes(k, battleFxBoostRecipes(k)); }
  v = null;
  if (BATTLE_FX_BOOST_FOES[foeId] && BATTLE_FX_BOOST_FOES[foeId][type]) {
    const a = battleFxBoostFoeBook.act({ id: foeId, type, W: 390 }, { x: 195, y: 300, s: 126, w: 110 }, (results.length ? results : ['hit']).map((res, i) => ({ x: 60 + i * 90, y: 520, h: 54, res })));
    const target = Math.max(a.self ? 700 : 620, (after ? 1500 : ms) + (a.self ? 0 : 230)), fit = a.fit(target);
    const lead = BATTLE_FX_BOOST_FOES[foeId][type][1] === 'skydrop' ? 320 : 150, cut = after ? Math.max(0, fit.inv(a.I) - lead) : 0; // 持ち上げて落とす技だけは、空中で回っている所から
    v = cut ? { map: (t) => fit.map(t + cut), real: (t) => fit.inv(t) - cut, hit: lead, last: fit.inv(a.I + a.last) - cut, end: Math.min(ms + 230, fit.inv(a.end) - cut), self: a.self } : { map: fit.map, real: fit.inv, hit: fit.inv(a.I), last: fit.inv(a.I + a.last), end: fit.inv(a.end), self: a.self };
  }
  if (battleFxBoostFoeTimes.size > 200) battleFxBoostFoeTimes.clear(); battleFxBoostFoeTimes.set(id, v); return v;
};
let battleFxBoostFoeSeq = 0;
// 「みんなをかばう」で同じ枠が何度も並ぶ時は1つにまとめる(1回でも受けたら、受けた見せ方)
const BATTLE_FX_BOOST_FOE_WORST = ['hit', 'guard', 'reflect', 'absorb', 'evade'];
const battleFxBoostFoePlanOf = ({ foeId, act, targets: aimed, results: each, ms, msOf, after = false }) => {
  const targets = aimed.filter((s, i) => aimed.indexOf(s) === i), results = targets.map((s) => BATTLE_FX_BOOST_FOE_WORST.find((w) => aimed.some((q, i) => q === s && each[i] === w)));
  if (!battleFxBoostFoeOn(foeId) || !(ms > 0)) return null;
  const rate = 1000 / Math.max(1, msOf(1000)); if (rate > 4.05) return null; // 追いつきの間は今までの演出
  const time = battleFxBoostFoeTime(foeId, act, results, ms, after); if (!time || (!time.self && !targets.length) || !BATTLE_FX_BOOST_TRIAL.next()) return null;
  const hurt = !time.self && (!results.length || results.includes('hit'));
  return { id: ++battleFxBoostFoeSeq, born: performance.now(), foeId, act, cover: aimed.length > targets.length, name: after ? '' : BATTLE_FX_BOOST_FOES[foeId][act][0], targets, results, ms, rate, time, hit: time.hit, shake: !hurt ? '' : ['special', 'allout', 'pierce'].includes(act) ? 'big' : 'small' };
};

// かばう子は、当たる少し前にみんなの枠のまん中へ跳んで出て、受け終えたら自分の枠へ戻る。[x, y, 出ている割合]
//   枠の絵は隣の枠より前へ出られないので、その間だけ canvas に描く
const battleFxBoostHop = (time, t, h) => { const up = BFB.cl((t - time.hit + 480) / 260, 0, 1), back = BFB.cl((t - time.last - 260) / 240, 0, 1), e = up < 1 ? 1 - (1 - up) ** 3 : 1 - back * back * (3 - 2 * back); return [h.x * e, h.y * e - 22 * Math.sin(Math.PI * (up < 1 ? up : back)), e]; };
// 持ち上げられた子など、自分の枠から大きく出ている間も canvas に描く
const battleFxBoostOut = (t, z) => !!t.art && !t.hop && Math.hypot(z.x || 0, z.y || 0) > t.box * 0.55;
// 空回しして、敵と狙われた子のこま・canvas が要る時間を決める。geo は画面の px(24-battle-fx-boost-stage.jsx が測る)
const battleFxBoostFoeSim = (K, plan, geo) => {
  const { A, TG } = geo, act = K.foes.act({ id: plan.foeId, type: plan.act, unique: plan.act === 'special', z: geo.z, W: geo.W }, A, TG), { map, real } = plan.time, STEP = 1000 / 30, end = plan.time.end;
  const at = (t) => { const o = act.at(map(t)); o.g = K.glowPass; o.drawBody = K.drawBody; return o; };
  const n2 = (v) => Math.round(v * 100) / 100, num = (v, d = 1) => (v == null ? d : v), deg = (r) => n2((r || 0) * 180 / Math.PI);
  const foeCss = (p) => `translate(${n2(p.x - A.x)}px,${n2(p.y - A.y)}px) rotate(${deg(p.r)}deg) scale(${n2(p.s / A.s * num(p.sx))},${n2(p.s / A.s * num(p.sy))})`;
  const kidCss = (p) => `translate(${n2(p.x || 0)}px,${n2(p.y || 0)}px) rotate(${deg(p.r)}deg) scale(${n2(num(p.sx))},${n2(num(p.sy))})`;
  const F = [], ink = [], keep = K.r; K.r = null; const times = []; for (let t = 0; t < end; t += STEP) times.push(t); times.push(real(act.I), end); times.sort((a, b) => a - b);
  for (const t of times) {
    const o = at(t), rec = K.rec = { foe: null, ink: false }; act.back(o); act.body(o, K.foeIm); act.front(o); K.c.globalAlpha = 1;
    const kids = act.self ? [] : TG.map((_, i) => act.react(i, o.q - act.dly(i)));
    const out = !act.self && TG.some((q, i) => (q.hop ? battleFxBoostHop(plan.time, t, q.hop)[2] > 0.001 : battleFxBoostOut(q, kids[i])));
    F.push({ t, foe: foeCss(rec.foe || { x: A.x, y: A.y, s: A.s }), kids: kids.map((z, i) => ({ m: kidCss(z), a: out && (TG[i].hop || battleFxBoostOut(TG[i], z)) ? 0 : n2(num(z.a)) })) });
    ink.push([t, act.parts || out || rec.ink || kids.some((z) => z.white > 0.05 || z.ghost > 0.05)]);
  }
  K.rec = null; K.r = keep;
  const spans = []; ink.forEach(([t, on]) => { if (!on) return; const p = spans[spans.length - 1]; if (p && t - p[1] < STEP * 2.5) p[1] = t; else spans.push([t, t]); });
  return { act, F, at, real, end, STEP, spans };
};
const battleFxBoostFoePlay = (sim, plan, els, geo) => {
  const { act, F, at, real, end, STEP, spans } = sim, made = [], undo = [];
  const run = (el, y, f, ops) => { if (!el || !el.animate) return; const old = [el.style.transformOrigin, el.style.zIndex]; el.style.transformOrigin = `50% ${Math.round(y)}px`; undo.push(() => { el.style.transformOrigin = old[0]; el.style.zIndex = old[1]; });
    try { made.push(el.animate(F.map((x) => { const v = f(x); return { offset: Math.min(1, x.t / end), transform: v[0], ...(ops ? { opacity: v[1] } : {}) }; }), { duration: end / plan.rate, easing: 'linear', fill: 'none' })); } catch (e) {} };
  run(els.foe, geo.A.y - geo.foeTop, (x) => (act.parts ? ['none', 0] : [x.foe, 1]), act.parts); els.foe.style.zIndex = BATTLE_FX_BOOST_Z + 2; // 演出の面より手前・ダメージの数字(6460)より後ろ
  if (!act.self) els.kids.forEach((el, i) => run(el, geo.TG[i].y - geo.TG[i].top, (x) => [x.kids[i].m, x.kids[i].a], F.some((x) => x.kids[i].a < 1)));
  const timers = act.se.filter(([t, src, g]) => /^audio\//.test(src) && g >= 0.3 && real(t) > -40).map(([t, src]) => setTimeout(() => { try { Audio_.playSeFileAt(src, { now: true }); } catch (e) {} }, Math.max(0, real(t) / plan.rate)));
  return {
    at, end, isFoe: true,
    lead(late) { const v = BFB.cl(late, 0, 120); if (v > 4) made.forEach((a) => { try { a.currentTime = v; } catch (e) {} }); return performance.now() - v; },
    needs: (t) => spans.some(([a, b]) => t >= a - STEP && t <= b + STEP),
    // 地面の跡 → 狙われた子の残像と白い光 → 敵の残像 → 技の形
    draw(r, ta, kit, kids) {
      const o = at(ta), reset = () => { kit.c.globalAlpha = 1; r.alpha = 1; r.add = 0; r.tint = 0; };
      act.back(o); reset();
      if (!act.self) geo.TG.forEach((t, i) => { const im = kids[i], z = im && act.react(i, o.q - act.dly(i)); if (!z) return; const s = t.box; if (battleFxBoostOut(t, z)) { r.save(); r.translate(t.x + z.x, t.y + z.y); r.rotate(z.r || 0); r.scale(z.sx == null ? 1 : z.sx, z.sy == null ? 1 : z.sy); r.alpha = 1; r.draw(im, -s / 2, -s * 0.96, s, s); r.restore(); } if (t.hop) { const [hx, hy, e] = battleFxBoostHop(plan.time, ta, t.hop); if (e > 0.001) { r.save(); r.translate(t.x - t.hop.x + hx + z.x, t.y - t.hop.y + hy + z.y); r.rotate(z.r); r.scale(z.sx * (1 + 1.1 * e), z.sy * (1 + 1.1 * e)); const glow = r.sprite('acts', 'd#d8f4ff'), hoop = r.sprite('acts', 'x-hoop'), edge = BFB.cl((s * 0.035), 1, 3); if (glow) { r.add = 1; r.alpha = 0.95 * e; r.draw(glow, -s * 1.15, -s * 1.65, s * 2.3, s * 2.3); r.add = 0; }
        r.tint = battleFxBoostTint('#d8f4ff', 1); r.alpha = 0.9 * e; for (const [ex, ey] of [[-edge, 0], [edge, 0], [0, -edge], [0, edge]]) r.draw(im, -s / 2 + ex, -s * 0.96 + ey, s, s); r.tint = 0; r.alpha = 1; r.draw(im, -s / 2, -s * 0.96, s, s); r.add = 1; r.alpha = 0.22 * e; r.draw(im, -s / 2, -s * 0.96, s, s); if (hoop) { r.alpha = 0.7 * e; r.draw(hoop, -s * 0.85, -s * 1.33, s * 1.7, s * 1.7); } r.add = 0; r.restore(); } } if (z.ghost > 0.05) { r.alpha = z.ghost; r.draw(im, t.x - s / 2, t.y - s * 0.96, s, s); } if (z.white > 0.05) { r.save(); r.translate(t.x + z.x, t.y + z.y); r.rotate(z.r); r.scale(z.sx, z.sy); r.add = 1; r.alpha = Math.min(1, z.white); r.draw(im, -s / 2, -s * 0.96, s, s); r.restore(); } reset(); });
      act.body(o, kit.foeIm); reset(); act.front(o); reset();
    },
    stop() { timers.forEach(clearTimeout); made.forEach((a) => { try { a.cancel(); } catch (e) {} }); undo.forEach((f) => f()); },
  };
};
