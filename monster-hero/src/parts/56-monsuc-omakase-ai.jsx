// ===== モンヒロサクセスの「おまかせ育成」の頭(AI)。2026-12-03 社長(追跡表 r1203-002) =====
// 編成はプレイヤーが決め、そのあとの46ターンを AI が芯(data/monhero-success.js)の口だけで進める。
//   ・大会にも出る・トレーニングも修行もする。ただし腕は低め(くじで選ぶ・期待値で選ばない・博士の選択は見送る)
//   ・方針(攻め・守り・バランス)で、トレーニングで選ぶ能力と行動の重みを寄せる
//   ・強さは自分で育てた場合の 6割くらい: 育成で伸びた能力の分に MSX_OMA_GAIN を掛ける(試算: tools/success/monsuc-omakase-sim.js)
// ★純粋な計算だけ(React・保存・window・タイマーを使わない)。試合は外から fight(s) で受け取る(本番は msxR3Fight・試算は Node の同じ関数)。
// ★乱数は育成の id から作る決まった乱数(同じ編成・同じ方針なら同じ結果)。Math.random は使わない。

const MSX_OMA_KEYS6 = Object.freeze(['life', 'pow', 'wise', 'hit', 'eva', 'tough']);
// 方針: tr = トレーニングで選ぶ能力の重み / act = 行動の重み(tr トレーニング・rest 休む・shu 修行・cup 大会)
const MSX_OMA_POLICIES = Object.freeze([
  Object.freeze({ id: 'atk', name: '攻め', icon: '⚔️', desc: 'ちから・かしこさ・命中を中心に伸ばし、大会にも多めに出ます',
    tr: Object.freeze({ life: 1, pow: 3, wise: 3, hit: 2, eva: 0.5, tough: 0.5 }), act: Object.freeze({ tr: 6, rest: 2, shu: 2, cup: 3 }) }),
  Object.freeze({ id: 'def', name: '守り', icon: '🛡️', desc: 'ライフ・丈夫さ・回避を中心に伸ばし、休みも多めにとります',
    tr: Object.freeze({ life: 3, pow: 1, wise: 0.5, hit: 0.5, eva: 2, tough: 3 }), act: Object.freeze({ tr: 6, rest: 3, shu: 2, cup: 2 }) }),
  Object.freeze({ id: 'bal', name: 'バランス', icon: '⚖️', desc: '6つの能力をまんべんなく伸ばします',
    tr: Object.freeze({ life: 1, pow: 1, wise: 1, hit: 1, eva: 1, tough: 1 }), act: Object.freeze({ tr: 6, rest: 2, shu: 2, cup: 2 }) }),
]);
const msxOmaPolicy = (id) => MSX_OMA_POLICIES.find((p) => p.id === id) || MSX_OMA_POLICIES[2];
// 育成で伸びた能力のうち、残す割合(自分で育てた場合の 6割くらいになるように試算で決めた値。tools/success/monsuc-omakase-sim.js)
const MSX_OMA_GAIN = 0.58;

const msxOmaRng = (text) => {
  let h = 2166136261; const t = String(text);
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
};
const msxOmaPick = (rnd, w) => {
  const ks = Object.keys(w).filter((k) => w[k] > 0); if (!ks.length) return null;
  let t = ks.reduce((a, k) => a + w[k], 0) * rnd();
  for (const k of ks) { t -= w[k]; if (t <= 0) return k; }
  return ks[ks.length - 1];
};

// 1回分の育成を最後まで進める。
//   SUC … 芯 / s0 … newRun の直後の状態 / o.policy … 'atk' | 'def' | 'bal' / o.fight(s) … 大会の1戦 { won, use } を返す(無ければ負け)
//   o.cupName(b) … 名場面に残す大会の名前(無ければ芯の名前) / o.techName(id) … 技の名前
// 返り値: { s(終わった状態・能力は弱めたあと), start(弱める前の始まり), scenes(名場面), raw(弱める前の能力) }
const msxOmaPlay = (SUC, s0, o) => {
  const opt = o || {};
  const pol = msxOmaPolicy(opt.policy);
  const rnd = msxOmaRng(`oma:${s0.id}:${pol.id}`);
  const start = JSON.parse(JSON.stringify(s0));
  const scenes = [];
  const techName = typeof opt.techName === 'function' ? opt.techName : (id) => id;
  const cupName = typeof opt.cupName === 'function' ? opt.cupName : () => '大会';
  const ok = (x) => !!(x && x.out && x.out.ok !== false && x.state);
  let s = s0;
  const techSeen = new Set(Array.isArray(s0.techs) ? s0.techs : []);
  const noteTechs = () => {
    (Array.isArray(s.techs) ? s.techs : []).forEach((t) => { if (!techSeen.has(t)) { techSeen.add(t); scenes.push({ k: 'tech', turn: s.turn, id: t, name: techName(t) }); } });
  };
  const ev = (slot) => {
    if (!SUC.events || typeof SUC.events.open !== 'function') return;
    const x = SUC.events.open(s, slot, {}); if (x && x.state) s = x.state;
    const e = x && x.out ? x.out.ev : null; if (!e || e.watch || !Array.isArray(e.choices)) return;
    const can = e.choices.filter((c) => c.ok); if (!can.length) return;
    const c = can[Math.floor(rnd() * can.length)]; // 腕は低め: 選択肢はくじ
    const y = SUC.events.pick(s, c.c); if (y && y.out && y.out.ok) s = y.state;
  };
  const awake = (when) => {
    if (typeof SUC.awakeOpen !== 'function' || s.over) return;
    const a = SUC.awakeOpen(s, when); if (a && a.state) s = a.state;
    if (a && a.out && a.out.fire) scenes.push({ k: 'awake', turn: s.turn, kind: a.out.fire.kind || 1 });
  };
  let guard = 0;
  while (!s.over && guard++ < 300) {
    if (s.battle) {
      const b = s.battle; const name = cupName(b, s); const bt = s.turn;
      let f = null; try { f = typeof opt.fight === 'function' ? opt.fight(s) : null; } catch (e) { f = null; }
      const won = !!(f && f.won);
      const x = SUC.settle(s, won, f ? f.use : null); if (!x || !x.state) break;
      s = x.state;
      scenes.push({ k: 'cup', turn: bt, name, won, kind: b.kind || null, round: b.round || 0, foe: f && f.opp ? (f.opp.name || null) : null });
      if (s.mealReady && !s.over && typeof SUC.mealOpts === 'function') { const m = SUC.mealOpts(s); if (m && m[0]) { const y = SUC.meal(s, m[0]); if (ok(y)) s = y.state; } }
      continue;
    }
    awake('start');
    if (typeof SUC.storyDue === 'function' && SUC.storyDue(s) !== null) { const y = SUC.storyStep(s, 'a'); if (ok(y)) s = y.state; }
    ev('start');
    const v = SUC.peek(s); const can = Array.isArray(v.can) ? v.can : [];
    let a = null;
    if (can.includes('cond')) a = { kind: 'cond' };
    else if (can.includes('retry')) a = { kind: 'retry' };
    else if (can.includes('clinic')) a = { kind: 'clinic' };
    else {
      const frac = s.hpMax > 0 ? s.hp / s.hpMax : 1; const w = { ...pol.act };
      if (frac < 0.3) { w.rest += 8; w.tr = 0; w.shu = 0; } else if (frac < 0.5) w.rest += 3;
      if ((Number(s.stress) || 0) > 70) w.play = 5;
      const techs = v.shugyo && Array.isArray(v.shugyo.techs) ? v.shugyo.techs : [];
      if (!can.includes('shugyo') || !techs.length) w.shu = 0;
      const cups = Array.isArray(v.cups) ? v.cups.filter((c) => c.entry && c.entry.ok) : [];
      if (!cups.length) w.cup = 0;
      const k = msxOmaPick(rnd, w);
      if (k === 'tr') a = { kind: 'train', stat: msxOmaPick(rnd, pol.tr) || 'life' };
      else if (k === 'shu') { const t = techs[Math.floor(rnd() * techs.length)]; a = { kind: 'shugyo', course: 'fire', techs: [t.id] }; }
      else if (k === 'cup') a = { kind: 'cup', id: cups[0].id };
      else a = { kind: k === 'play' ? 'play' : 'rest' };
    }
    let x = SUC.act(s, a); if (!ok(x)) x = SUC.act(s, { kind: 'rest' });
    if (!ok(x)) break;
    s = x.state;
    if (a.kind === 'train' && x.out && x.out.result === 'great') scenes.push({ k: 'great', turn: s.turn, stat: a.stat });
    if (a.kind === 'retry') { const y = SUC.endTurn(s); if (!y || !y.state) break; s = y.state; continue; }
    noteTechs();
    if (s.last && (s.last.kind === 'train' || s.last.kind === 'shugyo')) {
      const need = typeof SUC.reactOf === 'function' ? SUC.reactOf(s) : true;
      const y = SUC.react(s, need ? 'praise' : null); if (ok(y)) s = y.state;
      if (s.last.kind === 'train') ev('after');
    }
    if (typeof SUC.issaComes === 'function' && SUC.issaComes(s)) { const y = SUC.issa(s, 'none'); if (ok(y)) s = y.state; }
    awake('end');
    const y = SUC.endTurn(s); if (!y || !y.state || (y.out && y.out.ok === false)) break;
    s = y.state;
    noteTechs();
  }
  if (typeof SUC.autoPts === 'function') { const y = SUC.autoPts(s); if (ok(y)) s = y.state; }
  noteTechs();
  // 強さを6割くらいに: 育成で伸びた能力の分だけに掛ける(始まりの能力は削らない)
  const raw = { ...s.stats };
  const st = {};
  MSX_OMA_KEYS6.forEach((k) => {
    const a0 = Number(start.stats && start.stats[k]) || 0; const a1 = Number(raw[k]) || 0;
    st[k] = a1 > a0 ? Math.max(1, Math.round(a0 + (a1 - a0) * MSX_OMA_GAIN)) : a1;
  });
  s = { ...s, stats: st, omakase: pol.id };
  return { s, start, scenes, raw };
};

// 名場面のダイジェストに出す分を選ぶ(多すぎないように)。勝った大会 → 覚えた技 → 覚醒 → 大成功 の順に、全部で max 件まで。並びはターン順
const msxOmaDigest = (scenes, max = 8) => {
  const list = Array.isArray(scenes) ? scenes : [];
  const wins = list.filter((x) => x.k === 'cup' && x.won);
  const pri = [...wins.slice(-4), ...list.filter((x) => x.k === 'tech').slice(-3), ...list.filter((x) => x.k === 'awake').slice(0, 1), ...wins.slice(0, -4).slice(-2), ...list.filter((x) => x.k === 'great').slice(0, 1)];
  const keep = new Set(pri.slice(0, max));
  return list.filter((x) => keep.has(x));
};
