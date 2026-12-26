// ===== モンヒロサクセスの「おまかせ育成」の頭(AI)。2026-12-03 社長(追跡表 r1203-002) =====
// 編成はプレイヤーが決め、そのあとの46ターンを AI が芯(data/monhero-success.js)の口だけで進める。
//   ・大会にも出る・トレーニングも修行もする。ただし腕は低め(くじで選ぶ・期待値で選ばない・博士の選択は見送る)
//   ・方針(簡易: 攻め・守り・バランス / 詳細: 伸ばす能力の順番・出る大会・休む目安・覚えたい技)に寄せる。どう決めても腕は低めのまま
//   ・強さは自分で育てた場合の 6割くらい: 育成で伸びた能力の分に MSX_OMA_GAIN を掛ける(試算: tools/success/monsuc-omakase-sim.js)
// ★純粋な計算だけ(React・保存・window・タイマーを使わない)。試合は外から fight(s) で受け取る(本番は msxR3Fight・試算は Node の同じ関数)。
// ★乱数は育成の id から作る決まった乱数(同じ編成・同じ方針なら同じ結果)。Math.random は使わない。

const MSX_OMA_KEYS6 = Object.freeze(['life', 'pow', 'wise', 'hit', 'eva', 'tough']);
// 詳細方針(plan): order = 伸ばす能力の順番(6つ) / even = 順番を付けずまんべんなく / cups = 出る大会の種類(出る true・出ない false) /
//   rest = 休む目安(体力がこの割合(%)を切ったら休む) / techs = 優先して覚えたい技(3つまで)
// 簡易方針(攻め・守り・バランス)は、この plan の型を選ぶだけ(選ぶと詳細の欄にその中身が入る)
const MSX_OMA_CUP_KINDS = Object.freeze([
  Object.freeze({ id: 'big', name: '特別な大会', desc: '四大大会・記念の大会など' }),
  Object.freeze({ id: 'normal', name: 'ふだんの大会', desc: '毎月の1つ目の大会' }),
  Object.freeze({ id: 'small', name: '小さな大会', desc: '毎月の2つ目からの大会' }),
  Object.freeze({ id: 'story', name: 'お話の大会', desc: '助手のストーリーの大会' }),
]);
const MSX_OMA_RESTS = Object.freeze([30, 40, 50, 70]);
const MSX_OMA_TECH_MAX = 3;
const MSX_OMA_POLICIES = Object.freeze([
  Object.freeze({ id: 'atk', name: '攻め', icon: '⚔️', desc: 'ちから・かしこさ・命中を先に伸ばし、休みは少なめです',
    plan: Object.freeze({ order: ['pow', 'wise', 'hit', 'life', 'eva', 'tough'], even: false, cups: { big: true, normal: true, small: true, story: true }, rest: 30, techs: [] }) }),
  Object.freeze({ id: 'def', name: '守り', icon: '🛡️', desc: 'ライフ・丈夫さ・回避を先に伸ばし、早めに休みます',
    plan: Object.freeze({ order: ['life', 'tough', 'eva', 'pow', 'wise', 'hit'], even: false, cups: { big: true, normal: true, small: false, story: true }, rest: 50, techs: [] }) }),
  Object.freeze({ id: 'bal', name: 'バランス', icon: '⚖️', desc: '6つの能力をまんべんなく伸ばします',
    plan: Object.freeze({ order: ['life', 'pow', 'wise', 'hit', 'eva', 'tough'], even: true, cups: { big: true, normal: true, small: true, story: true }, rest: 40, techs: [] }) }),
]);
const msxOmaPolicy = (id) => MSX_OMA_POLICIES.find((p) => p.id === id) || MSX_OMA_POLICIES[2];
// 壊れた・古い plan は既定(バランス)へ寄せる。order は6つの能力の並べ替えのときだけ使う
const msxOmaPlanNorm = (raw) => {
  const d = msxOmaPolicy('bal').plan; const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const ord = Array.isArray(o.order) && o.order.length === 6 && MSX_OMA_KEYS6.every((k) => o.order.includes(k)) ? o.order.slice() : d.order.slice();
  const cups = {}; MSX_OMA_CUP_KINDS.forEach((c) => { cups[c.id] = o.cups && typeof o.cups === 'object' && typeof o.cups[c.id] === 'boolean' ? o.cups[c.id] : true; });
  const rest = MSX_OMA_RESTS.includes(Number(o.rest)) ? Number(o.rest) : d.rest;
  const techs = (Array.isArray(o.techs) ? o.techs : []).filter((x) => typeof x === 'string' && x).map((x) => x.slice(0, 40)).filter((x, i, a) => a.indexOf(x) === i).slice(0, MSX_OMA_TECH_MAX);
  return { order: ord, even: o.even === true, cups, rest, techs };
};
// その大会がどの種類か(芯の cupsOf の札から)
const msxOmaCupKind = (c) => (c.scenario ? 'story' : (c.ex || c.grade === 'gold' || c.sys === 'herosummer') ? 'big' : c.index === 0 ? 'normal' : 'small');
// 能力の順番 → トレーニングで選ぶ重み(腕は低めなので、上の能力もくじで選ぶ)
const msxOmaTrW = (plan) => { const w = {}; const W = [4, 3, 2, 1.5, 1, 0.5]; plan.order.forEach((k, i) => { w[k] = plan.even ? 1 : W[i]; }); return w; };
// 育成で伸びた能力のうち、残す割合(自分で育てた場合の 6割くらいになるように試算で決めた値。tools/success/monsuc-omakase-sim.js)
const MSX_OMA_GAIN = 0.58;
const MSX_OMA_PTS_EVERY = 4; // 能力ポイントを配る間隔(ターン)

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
//   o.plan … 詳細方針(無ければ o.policy の簡易方針の中身)
//   o.cupName(b) … 名場面に残す大会の名前(無ければ芯の名前) / o.techName(id) … 技の名前
// 返り値: { s(終わった状態・能力は弱めたあと), start(弱める前の始まり), scenes(名場面), raw(弱める前の能力) }
const msxOmaPlay = (SUC, s0, o) => {
  const opt = o || {};
  const plan = msxOmaPlanNorm(opt.plan || msxOmaPolicy(opt.policy).plan);
  const trW = msxOmaTrW(plan); const ACT = { tr: 6, rest: 2, shu: 2, cup: 2.5 };
  const rnd = msxOmaRng(`oma:${s0.id}:${JSON.stringify(plan)}`);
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
  let guard = 0; let ptsAt = 0;
  while (!s.over && guard++ < 300) {
    // 能力ポイントは4ターンごとに配る(社長 2026-12-26 r1223-989。前は最後だけで、大会に弱いまま出ていた)。残りは今までどおり最後に配る
    //   大会のあとはターンが settle で進むので、ターンの終わりではなくここ(どちらから来ても通る所)で見る
    if (s.turn % MSX_OMA_PTS_EVERY === 0 && s.turn !== ptsAt && typeof SUC.autoPts === 'function') { ptsAt = s.turn; const q = SUC.autoPts(s); if (ok(q)) s = q.state; }
    if (s.battle) {
      const b = s.battle; const name = cupName(b, s); const bt = s.turn;
      let f = null; try { f = typeof opt.fight === 'function' ? opt.fight(s) : null; } catch (e) { f = null; }
      if (typeof opt.fight === 'function' && !f) return { s, scenes, err: 'fight' }; // 試合を計算できない時は、勝ち負けを決めずにやめる(2026-12-26: 前は負けになり、3敗で終わっていた)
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
      const frac = s.hpMax > 0 ? s.hp / s.hpMax : 1; const w = { ...ACT };
      if (frac < plan.rest / 100) { w.rest += 8; w.tr = 0; w.shu = 0; } else if (frac < plan.rest / 100 + 0.15) w.rest += 2; // 休む目安
      if ((Number(s.stress) || 0) > 70) w.play = 5;
      const techs = v.shugyo && Array.isArray(v.shugyo.techs) ? v.shugyo.techs : [];
      if (!can.includes('shugyo') || !techs.length) w.shu = 0;
      const want = techs.filter((x) => plan.techs.includes(x.id)); // 覚えたい技が修行に出ていれば、修行を選びやすく
      if (want.length && w.shu > 0) w.shu += 3;
      const cups = Array.isArray(v.cups) ? v.cups.filter((c) => c.entry && c.entry.ok && plan.cups[msxOmaCupKind(c)] !== false) : [];
      if (!cups.length) w.cup = 0;
      const k = msxOmaPick(rnd, w);
      if (k === 'tr') a = { kind: 'train', stat: msxOmaPick(rnd, trW) || 'life' };
      else if (k === 'shu') { const pool = want.length ? want : techs; const t = pool[Math.floor(rnd() * pool.length)]; a = { kind: 'shugyo', course: 'fire', techs: [t.id] }; }
      else if (k === 'cup') a = { kind: 'cup', id: cups[0].id };
      else a = { kind: k === 'play' ? 'play' : 'rest' };
    }
    let x = SUC.act(s, a); if (!ok(x)) x = SUC.act(s, { kind: 'rest' });
    if (!ok(x)) break;
    s = x.state;
    if (a.kind === 'train' && x.out && x.out.result === 'great') scenes.push({ k: 'great', turn: s.turn, stat: a.stat });
    if (a.kind === 'retry') { const y = SUC.endTurn(s); if (!y || !y.state) break; s = y.state; continue; }
    noteTechs();
    if (s.last && s.last.kind === 'play') ev('after'); // 決まった月に遊んだあとの出来事(r1207-046)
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
  s = { ...s, stats: st };
  return { s, start, scenes, raw, plan };
};

// 名場面のダイジェストに出す分を選ぶ(多すぎないように)。勝った大会 → 覚えた技 → 覚醒 → 大成功 の順に、全部で max 件まで。並びはターン順
const msxOmaDigest = (scenes, max = 8) => {
  const list = Array.isArray(scenes) ? scenes : [];
  const wins = list.filter((x) => x.k === 'cup' && x.won);
  const pri = [...wins.slice(-4), ...list.filter((x) => x.k === 'tech').slice(-3), ...list.filter((x) => x.k === 'awake').slice(0, 1), ...wins.slice(0, -4).slice(-2), ...list.filter((x) => x.k === 'great').slice(0, 1)];
  const keep = new Set(pri.slice(0, max));
  return list.filter((x) => keep.has(x));
};
