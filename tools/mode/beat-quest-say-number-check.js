#!/usr/bin/env node
// ビートクエスト: 画面の説明の数字と、戦いで本当に起きる事が同じかを確かめる(保存・通信なし)。
//   node tools/mode/beat-quest-say-number-check.js
// 見ること: 武器24種 × レア度4つ × 成績4つの「効果」の行 / EX 31種(ふつう・真)× 成績4つの、撃つ前の文 / 短い説明の数字 / 回復と復活の記録
//   どれも、説明の文を読む側と、戦いの状態の変わった所を数える側を、別々に作って突き合わせる
'use strict';
const assert = require('node:assert/strict');
const { Q } = require('./beat-quest-measure');
const RATES = [0.97, 0.85, 0.65, 0.3], RARITY = ['N', 'U', 'R', 'L'], copy = (x) => JSON.parse(JSON.stringify(x)), pct = (v) => Math.round(v * 100);
let seen = 0; const bad = [], ok = (cond, note) => { seen++; if (!cond) bad.push(note); };
const start = (sps, forms, rarity = 'N', line = 1, tier = 1) => {
  const party = { members: sps.map((sp) => ({ sp, exp: 4000 })), bank: {}, techs: {} }, armWield = {};
  const arms = Q.beatQuestNormalizeArms({ items: forms.map((form, i) => ({ uid: `a${i}`, form, rarity, line, tier, plus: 0, dup: 0 })) });
  party.members.forEach((m, i) => { armWield[Q.beatQuestMemberKey(m)] = [forms[i] ? `a${i}` : null, null, null, null]; });
  const st = Q.beatQuestTurnStart({ party, boss: Q.beatQuestStoryBossOf(8), tier: 2, equip: { gear: { items: [] }, loadout: {}, arms, armWield, armSlots: 1 }, progression: true, ch: 1 });
  assert(st.armed, '新しい武器の戦いにならない'); st.run = { story: 8, step: 2, foes: [], seed: 1 };
  st.members.forEach((m) => { m.guts = 0; m.hpMax = 10000; m.hp = 1000; }); st.foe.hp = st.foe.hpMax = 1e7; return st;
};
assert.equal(Object.keys(Q.BEAT_QUEST_ARM_ROLES).length, 24, '武器は24種');
const armTech = (m) => Q.beatQuestTechById(m.sp, m.techs.find((id) => /^wa:/.test(id)), m);

// ── 武器: 行に出る数 = 使った後の状態の数 ──
// 効果 → 使った後の [大きさ, ラウンド](ラウンドの無い物は0)。全員にかかる物は、全員が同じかも見る
const after = {
  teamGuts: (a) => a.members.map((m) => [m.guts, 0]), heal: (a) => a.members.filter((m, i) => i !== 2).map((m) => [(m.hp - 1000) * 100 / m.hpMax, 0]), revive: (a) => [[a.members[2].hp * 100 / a.members[2].hpMax, 0]],
  ...Object.fromEntries(['atkUp', 'defUp', 'regen'].map((id) => [id, (a) => a.members.filter((m, i) => i !== 2 || m.ab[id]).map((m) => [m.ab[id].v * 100, m.ab[id].t])])),
  ...Object.fromEntries(['defDown', 'atkDown', 'elWeak'].map((id) => [id, (a) => [[a.foe.ad[id].v * 100, a.foe.ad[id].t]]])),
  stagger: (a) => [[a.foe.stag * 100, 0]], wall: (a) => [[a.aw * 100, 0]], cover: (a) => [[a.members[0].ac.v * 100, a.members[0].ac.t]],
};
// 共通表の全効果に加えて、体験版の3体は個々の武器・系統・ランクの効果を比べる。
const cases = Object.keys(Q.BEAT_QUEST_ARM_ROLES).map((form) => ['Golem', form, 1, 1]);
for (const [sp, lines] of Object.entries(Q.BEAT_QUEST_ARM_TRIAL)) {
  for (const key of Object.keys(lines)) for (const tier of [1, 5, 9, 13]) cases.push([sp, key.slice(0, -1), Number(key.slice(-1)), tier]);
}
for (const [sp, form, line, tier] of cases) for (const rarity of RARITY) {
  const st = start([sp, ...['Mocchi', 'Tiger', 'Suezo'].filter((s) => s !== sp).slice(0, 2)], [form], rarity, line, tier);
  const t = armTech(st.members[0]), R = Q.beatQuestTechRole(t);
  assert(t && t.form === form && (t.line || 1) === line, sp + ' ' + form + ' の技が無い');
  // 鏡の反射だけは、どの子でも技ランクで伸びる(レアまで1・エピック2・伝説3 → 25・30・35%)
  const mirror = { N: 25, U: 25, R: 30, L: 35 }[rarity];
  if (sp === 'Golem') assert.deepEqual(copy(R), { ...copy(Q.BEAT_QUEST_ARM_ROLES[form]), ...(form === 'mirror' ? { reflect: mirror / 100, say: `反射 ${mirror}%` } : {}) });
  else assert(R[Q.BEAT_QUEST_ARM_TRIAL[sp][form + line][0]] > 0);
  if (R.revive) st.members[2].hp = 0;
  const rows = Q.beatQuestArmRows(st, st.members[0], t), text = Object.fromEntries(rows.filter((r) => r.text).map((r) => [r.id, r.text])), at = `${sp} ${form} ${line} ${tier} ${rarity}`, num = (id) => ((/\+?(\d+)(?:%|ラウンド|$)/.exec(text[id] || '') || [])[1] || '') * 1;
  ok(rows.length > 0, `${at}: 説明の行が無い`);
  for (const k of Object.keys(R)) if (!['power', 'rank', 'guts', 'turns', 'say'].includes(k)) ok(rows.some((r) => r.id === k), `${at}: ${k} が説明に出ない`);
  for (const r of rows.filter((x) => x.at)) RATES.forEach((rate, k) => {
    const a = copy(st); Q.beatQuestArmApply(a, 0, t, { rate }, 100); const said = Number(/(\d+)%?$/.exec(r.at[k].s)[1]);
    for (const [v, turns] of after[r.id](a)) { ok(Math.round(v) === said, `${at} 成績${pct(rate)}%: ${r.name} は ${r.at[k].s} と書くが、実際は ${v}`); ok(turns === (r.at[k].turns || 0), `${at} 成績${pct(rate)}%: ${r.name} は ${r.at[k].turns}ラウンドと書くが、実際は ${turns}`); }
  });
  // 倍率と、その他の数
  const mul = (edit) => { const a = copy(st); a.armActed = true; edit(a); return Q.beatQuestArmHit(a, 0, t); }, none = mul(() => {}).mul, two = { atkDown: { v: 1e-9, t: 2 }, elWeak: { v: 1e-9, t: 2 } };
  if (R.perWeak) ok(Math.abs(mul((a) => { a.foe.ad = two; }).mul / none - (1 + 2 * num('perWeak') / 100)) < 1e-6, `${at}: 弱体1つごとの数`);
  if (R.spendWeak) ok(Math.abs(mul((a) => { a.foe.ad = two; }).mul / none - (1 + 2 * num('spendWeak') / 100)) < 1e-6, `${at}: 弱体を使い切る数`);
  if (R.spendBuff) ok(Math.abs(mul((a) => { a.members[0].ab = { defUp: { v: 0.1, t: 2 }, regen: { v: 0.1, t: 2 } }; }).mul / none - (1 + 2 * num('spendBuff') / 100)) < 1e-6, `${at}: 強化を使い切る数`);
  if (R.first) ok(Math.abs(mul((a) => { a.armActed = false; }).mul / none - (1 + Number(/\+(\d+)%/.exec(text.first)[1]) / 100)) < 1e-6, `${at}: 1手目の数`);
  if (R.vsDefDown) ok(Math.abs(mul((a) => { a.foe.ad = { defDown: { v: 1e-9, t: 2 } }; }).mul / none - (1 + num('vsDefDown') / 100)) < 1e-6, `${at}: 防御ダウン中の数`);
  if (R.crit) ok(mul(() => {}).crit === num('crit'), `${at}: クリティカル率`);
  if (R.pierce) ok(pct(mul(() => {}).pierce) === Number(/(\d+)%/.exec(text.pierce)[1]), `${at}: 防御を無視`);
  if (R.drain) for (const [dmg, k] of [[2000, 0], [99999, 1]]) { const a = copy(st); Q.beatQuestArmApply(a, 0, t, { rate: 0.85 }, dmg); const n = [...text.drain.matchAll(/(\d+)%/g)].map((x) => Number(x[1])); ok(a.members[0].hp - 1000 === Math.round((k ? a.members[0].hpMax : dmg) * n[k] / 100), `${at}: 吸収の数`); }
  if (R.longBuff || R.longWeak) { const a = copy(st); a.members[0].ab = { atkUp: { v: 0.1, t: 2 } }; a.foe.ad = { atkDown: { v: 0.1, t: 2 } }; Q.beatQuestArmApply(a, 0, t, { rate: 0.85 }, 0); ok((R.longBuff ? a.members[0].ab.atkUp.t : a.foe.ad.atkDown.t) - 2 === Number(/(\d+)ラウンド/.exec(text.longBuff || text.longWeak)[1]), `${at}: 延長の数`); }
  if (R.comboUp) { const three = (n) => mul((a) => { a.members[0].fist = { id: t.id, n }; }).mul / none, a = copy(st); for (let n = 0; n < 5; n++) Q.beatQuestArmApply(a, 0, t, { rate: 0.85 }, 0); const max = Number(/（(\d+)回まで/.exec(text.comboUp)[1]); ok(Math.abs(three(1) - (1 + num('comboUp') / 100)) < 1e-6 && a.members[0].fist.n === max && Math.abs(three(max) - (1 + max * num('comboUp') / 100)) < 1e-6, `${at}: 連続使用の数`); }
  if (R.reflect || R.lastStand || R.reload) { // 反射・致死回避・使用不可: 使った後に、本当に受けて・もう一度選んで見る
    const a = copy(st), m = a.members[0]; m.hp = m.hpMax; m.guts = 100; Q.beatQuestArmApply(a, 0, t, { rate: 0.85 }, 0);
    if (R.reflect) { Q.beatQuestArmHurt(a, 0, 4000); ok(m.hp === m.hpMax - 4000 && m.reflected === 40 * num('reflect'), `${at}: 反射の数`); }
    if (R.lastStand) { Q.beatQuestArmHurt(a, 0, 999999); ok(m.hp === 1 && m.flagSaved === true, `${at}: 致死回避`); a.round++; ok(Q.beatQuestTechLocked(a, m, t), `${at}: 旗の連続使用不可`); a.round++; ok(!Q.beatQuestTechLocked(a, m, t), `${at}: 旗をまた使える`); }
    if (R.reload) { ok(!Q.beatQuestTechLocked(a, m, t), `${at}: 大砲の今のラウンド`); a.round++; ok(Q.beatQuestTechLocked(a, m, t), `${at}: 大砲の次のラウンド使用不可`); a.round++; ok(!Q.beatQuestTechLocked(a, m, t), `${at}: 大砲をまた使える`); }
  }
  if (R.cover) { const a = copy(st); a.members[0].ac = { v: 1, t: 2 }; ok(Q.beatQuestArmCover(a, 1, 10000).back === 100 * num('coverBack'), `${at}: 敵へ返す数`); }
  if (rarity === 'N') { // 短い説明の数字は、表にある数だけ
    const have = new Set(Object.values(R).filter(Number.isFinite).flatMap((v) => [pct(v), v])), short = t.armRole ? t.say : typeof Q.beatQuestArmShort === 'function' ? String(Q.beatQuestArmShort(form)) : '';
    for (const s of [R.say, short]) for (const x of s.matchAll(/\d+/g)) ok(have.has(Number(x[0])) || (Number(x[0]) === 1 && /1つ|1体|1手目|1ラウンド/.test(s)), `${form}: 短い説明「${s}」の ${x[0]} が表に無い`);
  }
}

// ── EX: 撃つ前の文 = 撃った後の状態 ── [文の形, 何をどう見るか(返すのは、文にあるはずの数)]
const WHO = { '': (n, i) => [i], '全員の': (n) => n, 'ほかの味方の': (n, i) => n.filter((k) => k !== i), 'ほかの味方が': (n, i) => n.filter((k) => k !== i), '全員が': (n) => n, '最も弱った味方の': () => [1] };
const W = '(全員の|ほかの味方の|最も弱った味方の|)', box = (id, unit = 100) => (a, i, k) => [Math.round(a.members[k].xb[id].v * unit), a.members[k].xb[id].t];
const EX_SAY = [ // 文, 1体ごと(who)に見る / 全体で見る, 変わる状態の名前
  [new RegExp(`^${W}ガッツ全回復$`), (a, i, k) => (a.members[k].guts === 100 ? [] : ['100でない'])], [new RegExp(`^${W}ガッツ \\+(\\d+)$`), (a, i, k) => [a.members[k].guts]],
  [new RegExp(`^${W}ライフ全回復$`), (a, i, k) => (a.members[k].hp === a.members[k].hpMax ? [] : ['満タンでない'])], [new RegExp(`^${W}ライフ(\\d+)%回復$`), (a, i, k, b) => [Math.round((a.members[k].hp - b.members[k].hp) / b.members[k].hpMax * 100)]],
  [new RegExp(`^${W}守り（ライフの(\\d+)%分）$`), (a, i, k) => [pct(a.members[k].sh / a.members[k].hpMax)]],
  [new RegExp(`^${W}攻撃 \\+(\\d+)%（(\\d+)ラウンド）$`), box('atk')], [new RegExp(`^${W}被ダメージ −(\\d+)%（(\\d+)ラウンド）$`), box('take')], [new RegExp(`^${W}クリティカル率 \\+(\\d+)（(\\d+)ラウンド）$`), box('crit', 1)],
  [new RegExp(`^毎ラウンド ${W}ライフ(\\d+)%回復（(\\d+)ラウンド）$`), box('regen')], [new RegExp(`^毎ラウンド ${W}ガッツ \\+(\\d+)（(\\d+)ラウンド）$`), box('gutsRegen', 1)], [new RegExp(`^${W}被ダメージの(\\d+)%を回復（(\\d+)ラウンド）$`), box('back')],
  [new RegExp(`^${W}技に追加ダメージ(\\d+)回・合計(\\d+)%（(\\d+)ラウンド）$`), (a, i, k) => { const x = a.members[k].xb.bolt; return [x.n, pct(x.v), x.t]; }],
  [/^(全員が|ほかの味方が|)攻撃を(\d+)回回避$/, (a, i, k) => [a.members[k].dodge]],
  [/^()敵の攻撃の後に反撃(\d+)回$/, (a, i) => [a.members[i].counter.reduce((n, x) => n + x.n, 0)]], [/^()次の被ダメージ(\d+)倍$/, (a, i) => [1 + a.members[i].bare]], [/^()ライフ(\d+)%消費$/, (a, i, k, b) => [Math.round((b.members[i].hp - a.members[i].hp) / b.members[i].hpMax * 100)]],
  [/^()戦闘不能の味方1体が復活（ライフ(\d+)%）$/, (a) => [pct(a.members[2].hp / a.members[2].hpMax)]], [/^()ほかの味方をかばう・ダメージの(\d+)%（(\d+)ラウンド）$/, (a, i) => [pct(a.members[i].ac.v), a.members[i].ac.t]],
  [/^()味方の強化を(\d+)ラウンド延長$/, (a) => [a.members[1].ab.atkUp.t - 2]], [/^()敵の次の行動を止める$/, (a) => (a.foeSkip === 1 || !a.queue.some((x) => x.who === 'foe') ? [] : ['止まっていない'])],
  [/^()敵の被ダメージ \+(\d+)%（(\d+)ラウンド）$/, (a) => [pct(a.foe.xd.taken.v), a.foe.xd.taken.t]], [/^()敵の攻撃 −(\d+)%（(\d+)ラウンド）$/, (a) => [pct(a.foe.xd.atkDown.v), a.foe.xd.atkDown.t]], [/^()敵の次の攻撃 −(\d+)%$/, (a) => [pct(a.foe.stag)]],
  [/^()敵の攻撃が1回おきに空振り（(\d+)ラウンド）$/, (a) => [a.foe.xd.confuse.t]], [/^()味方が技を使うたびに全員のガッツ \+(\d+)（(\d+)ラウンド）$/, (a) => [a.stage.v, a.stage.t]],
  [/^()味方が技を(\d+)回使うと、合計の(\d+)%の追加ダメージ(?:・技のたびに全員のライフ(\d+)%回復)?$/, (a) => [Q.BEAT_QUEST_EX_RULE.bloomNeed, pct(a.bloom.v), ...(a.bloom.heal ? [pct(a.bloom.heal)] : [])]],
];
// 状態の変わった所の名前(文に出ていない変化を見つける)
const changed = (b, a, i) => {
  const out = new Set(); a.members.forEach((m, k) => {
    const o = b.members[k]; if (m.guts !== o.guts) out.add('ガッツ'); if (m.hp !== o.hp) out.add('ライフ'); if (m.sh !== o.sh) out.add('守り（'); if (m.dodge !== o.dodge) out.add('回避'); if (m.counter && m.counter !== o.counter && m.counter.length) out.add('反撃'); if (m.bare) out.add('次の被ダメージ'); if (m.ac && m.ac.t) out.add('かばう');
    for (const id of Object.keys(m.xb || {})) out.add({ atk: '攻撃 +', take: '被ダメージ −', crit: 'クリティカル率', regen: '毎ラウンド', gutsRegen: '毎ラウンド', back: '被ダメージ', bolt: '追加ダメージ' }[id]);
  });
  for (const id of Object.keys(a.foe.xd || {})) out.add({ taken: '敵の被ダメージ', atkDown: '敵の攻撃 −', confuse: '空振り' }[id]);
  if (a.foe.stag) out.add('敵の次の攻撃'); if (a.stage) out.add('技を使うたびに'); if (a.bloom) out.add('回使うと'); if (a.foeSkip || a.queue.length !== b.queue.length) out.add('止める'); return [...out];
};
for (const sp of Object.keys(Q.BEAT_QUEST_EX)) for (const best of [false, true]) for (const q of RATES) {
  const mates = ['Golem', 'Pixie', 'Tiger'].filter((x) => x !== sp), st = start([sp, ...mates].slice(0, 3), ['sword']), X = Q.BEAT_QUEST_EX[sp], parts = best ? [...X.parts, ...X.plus] : X.parts, at = `${sp}${best ? ' 真' : ''} 成績${pct(q)}%`;
  st.members[0].hp = 5000; st.members[1].hp = 500; st.members[1].ab = { atkUp: { v: 0.1, t: 2 } }; st.queue = [{ who: 'ally', i: 0 }, { who: 'foe', i: 0 }];
  if (parts.some((p) => p[0] === 'revive')) st.members[2].hp = 0;
  const a = copy(st); Q.beatQuestExRun(a, 0, parts, q); const say = Q.beatQuestExSay(parts, q), names = [0, 1, 2].filter((k) => st.members[k].hp > 0);
  for (const s of say) {
    const row = EX_SAY.find(([re]) => re.test(s)); if (!row) { ok(false, `${at}: 読めない文「${s}」`); continue; }
    const m = row[0].exec(s), said = m.slice(2).filter((x) => x !== undefined).map(Number);
    for (const k of WHO[m[1] || ''](names, 0)) { let real; try { real = row[1](a, 0, k, st); } catch (e) { real = [`起きていない`]; } ok(JSON.stringify(real) === JSON.stringify(said), `${at}:「${s}」の実際は ${JSON.stringify(real)}`); }
  }
  for (const w of changed(st, a, 0)) ok(say.some((s) => s.includes(w)) || (w === 'ガッツ' && say.some((s) => s.includes('ガッツ'))), `${at}: 「${w}」が起きるのに、文に無い(${say.join(' / ')})`);
  // 撃つ前の板の数 = 本当に撃った時の記録
  const live = copy(st); live.members[0].x = 100; live.members[0].xq = q; live.members[0].xt = best; const now = Q.beatQuestExNow(live, [0]), log = Q.beatQuestExFire(live, [0]).log.at(-1);
  ok(!!now && now.v === log.v && JSON.stringify(now.rows[0].say) === JSON.stringify(say) && now.rows[0].q === q, `${at}: 撃つ前の板と、撃った後の記録が違う`);
}
// 撃った後の効果の板(39-beat-quest-fx-board.jsx)の数 = 本当に効く数。成績の段(1.25・1・0.8・0.5倍)と上限も同じに掛かる
{
  const digits = (s) => [...String(s).matchAll(/\d+/g)].map((x) => x[0]).join(), REAL = { relay: (a) => [pct(a.relay.v)], wall: (a) => [pct(a.aw)] };
  const look = (parts, sps, q, combo, best) => {
    const team = sps.map((_, i) => i), mates = combo ? [] : [{ sp: 'Golem', hp: 1 }, { sp: 'Pixie', hp: 1 }] /* 単発の EX は、ほかの味方がいる隊で見る */, b = { members: [...sps.map((sp, i) => ({ sp, hp: 1, xq: combo ? q + (i ? 0.02 : -0.02 * (sps.length - 1)) : q })), ...mates] }, log = { ...(combo ? { combo: combo.id, team } : {}), list: team.map((i) => ({ i, ...(best ? { best } : {}) })) }, rows = Q.beatQuestFxRows(b, log), list = (combo ? parts : Q.beatQuestExKept(parts) /* 同じ効果が2つある時は、効く方だけ。文(上で、本当に起きる事と突き合わせた)と同じ決まり */).filter((p) => p[0] !== 'hit').slice(0, 6), at = `効果の板 ${combo ? combo.id : sps[0]}${best ? ' 真' : ''} 成績${pct(q)}%`;
    ok(rows.length === list.length, `${at}: 行の数`);
    // 1体だけの隊(第1・2話): ほかの味方への効果は、相手がいないので出さない(「0体」と出ていた)。自分と敵への行は、減らない
    if (!combo) { const solo = Q.beatQuestFxRows({ members: [b.members[0]] }, log); ok(solo.every((x) => x.who !== 'mates') && solo.length === list.filter((p) => p[1] !== 'mates').length, `${at}: 1体だけの時の行`); }
    list.forEach((p, i) => { // 成績で変わる部品だけ。撃つ前の文(上で、本当に起きる事と突き合わせた)と同じ数か
      if (!rows[i] || JSON.stringify(Q.beatQuestExAt(p, 0)) === JSON.stringify(p) || ['bolt', 'revive', 'bloom'].includes(p[0]) /* 板には、変わらない回数か言葉だけが出る */) return;
      const a = start(['Mocchi', 'Golem', 'Pixie'], ['sword']); if (REAL[p[0]]) Q.beatQuestExRun(a, 0, [p], q, [0, 1]); const want = REAL[p[0]] ? REAL[p[0]](a).join() : digits((/^[^（]*(?=（\d+ラウンド）$)|^.*$/.exec(Q.beatQuestExSay([p], q)[0].replace(/^守り（/, '守り')) || [''])[0]);
      ok(digits(rows[i].v) === want, `${at}: 板は「${rows[i].what} ${rows[i].v}」、本当は ${want}`);
    });
  };
  for (const q of RATES) { for (const [sp, X] of Object.entries(Q.BEAT_QUEST_EX)) for (const best of [false, true]) look(best ? [...X.parts, ...X.plus] : X.parts, [sp], q, null, best); for (const c of Q.BEAT_QUEST_COMBOS) look(c.parts, c.sps, q, c, false); }
}
// 短い説明は、26字・18字まで(札の1行・2行に入る)。数字は 1倍 の時の物
for (const [sp, X] of Object.entries(Q.BEAT_QUEST_EX)) {
  ok([...X.say].length <= 26 && [...X.up].length <= 18, `${sp}: 短い説明が長い(${[...X.say].length}字・${[...X.up].length}字)`);
  const nums = (parts) => new Set([...Q.beatQuestExSay(parts, 0.85).join(' ').matchAll(/\d+/g)].map((x) => x[0])), a = nums(X.parts), b = nums([...X.parts, ...X.plus]);
  for (const x of X.say.matchAll(/\d+/g)) ok(a.has(x[0]), `${sp}: 説明「${X.say}」の ${x[0]} が、起きる事に無い`);
  for (const x of X.up.matchAll(/\d+/g)) ok(b.has(x[0]) || /延長/.test(X.up), `${sp}: 真EXの説明「${X.up}」の ${x[0]} が、起きる事に無い`);
}

// ── 記録: 戻ったライフと復活 ──
for (const guard of [false, true]) for (const rate of RATES) for (const line of [1, 2]) {
  const st = start(['Mocchi', 'Tiger', 'Suezo'], ['flute'], 'N', line); st.members[2].hp = 0; const id = armTech(st.members[0]).id; st.members[0].guts = 100;
  st.queue = guard ? [{ who: 'foe', i: 0 }] : [{ who: 'ally', i: 0 }, { who: 'foe', i: 0 }]; const b = copy(st); b.foe.pow = b.foe.wise = b.foe.atk = 1;
  const a = guard ? Q.beatQuestTurnApply(b, { rate }, null, { i: 0, techId: id }) : Q.beatQuestTurnApply(b, { rate }, id), l = a.log.find((x) => x.id === id && (guard ? x.k === 'heal' : x.k === 'ally')), at = `笛${line} ${guard ? '防ぐ番' : '攻める番'} 成績${pct(rate)}%`;
  ok(!!l, `${at}: 記録が無い`); if (!l) continue;
  const up = Q.beatQuestArmFxNow(st, st.members[0], armTech(st.members[0]), line === 1 ? 'heal' : 'revive', rate);
  if (line === 1) {
    ok(l.hl === 2 * Math.round(10000 * up), `${at}: 記録の回復 ${l.hl} が、戻った分 ${2 * Math.round(10000 * up)} と違う`);
    ok(l.rise === undefined && a.members[2].hp === 0, `${at}: 回復で復活した`);
  } else {
    ok(l.rise === 2, `${at}: 復活が記録に無い`);
    ok(!l.hl && a.members[2].hp > 0, `${at}: 復活と回復の混同`);
  }
}
console.log(`${seen}か所を突き合わせた(武器${Object.keys(Q.BEAT_QUEST_ARM_ROLES).length}種・EX${Object.keys(Q.BEAT_QUEST_EX).length}種)`);
if (bad.length) { console.log([...new Set(bad)].slice(0, 40).map((x) => `NG ${x}`).join('\n')); console.log(`NG ${bad.length}件`); process.exitCode = 1; } else console.log('OK 説明の数字と、戦いで起きる事が合っている');
