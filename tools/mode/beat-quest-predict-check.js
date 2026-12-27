#!/usr/bin/env node
// ビートクエストの予告と記録の数字を、本体の計算そのもので突き合わせる。保存・通信なし。
//   node tools/mode/beat-quest-predict-check.js
// 見張る事(第1〜10話の山場 × 相棒3通り + 守り・かわす・かばうのある隊):
//   味方の技 … いまの調子(この戦いの成績の平均・まだなら60%)以上の成績の結果が、予測の「約」から「満点なら」の間に入る。クリティカル・スーパークリティカルは「クリティカル時：最大」まで。「倒せる」「倒せる?」が結果と合う
//   敵の技 … 1体ごとのダメージが予告の幅に入る。記録の合計 = 1体ごとの合計 = 減ったライフ。「危ない」「倒される」と、倒れる事が合う
'use strict';
const fs = require('fs'), path = require('path');
const { Q } = require('./beat-quest-measure');
const { setup, start, perfOf } = require('./beat-quest-arm-balance');
const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/39-beat-quest-battle.jsx'), 'utf8');
const def = (name) => { const at = src.indexOf(`\nconst ${name} = `), end = src.indexOf('\n};', at); if (at < 0 || end < 0) throw new Error('定義なし: ' + name); return src.slice(at, end + 3); };
const names = ['beatQuestTurnApply', 'beatQuestFoeTechNow', 'beatQuestTechRank', 'beatQuestHurtOf'];
const V = new Function(...names, `${['beatQuestTry', 'beatQuestFormOf', 'beatQuestPredictAlly', 'beatQuestPredictFoe'].map(def).join('\n')}\nreturn { form: beatQuestFormOf, ally: beatQuestPredictAlly, foe: beatQuestPredictFoe };`)(...names.map((n) => Q[n]));

let seed = 20261226; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const bad = {}, count = {}, ng = (k, note) => { (bad[k] = bad[k] || []).push(note); }, see = (k) => { count[k] = (count[k] || 0) + 1; };
const last = (st) => st.log[st.log.length - 1], sum = (l) => l.reduce((n, v) => n + v, 0);
const perfect = { rate: 1, base: 1, crit: false, marv: 1, just: 1, full: true, done: true, mJ: 20, nJ: 20, allMarv: true };
const RATES = [0, 0.3, 0.5, 0.6, 0.7, 0.8, 0.85];

// 比べるのは残りライフまで。かばう子が途中で倒れるかどうかで、残りライフを超えた分だけは成績と逆に動くことがある(倒れる事は変わらない)
const checkFoe = (st, tag) => {
  const p = V.foe(st); if (!p) return ng('敵の番に予告がある', tag);
  for (const r of RATES) {
    const s = Q.beatQuestTurnApply(st, { rate: r }, null), l = last(s); see('敵の番');
    if (l.v !== sum(l.vs)) ng('記録の合計は、1体ごとの合計', `${tag} 成績${r * 100}% ${l.v}/${l.vs}`);
    if (l.target === 'all') see('全体の技');
    st.members.forEach((m, i) => {
      const x = p.inc[i], v = l.vs[i], back = m.xb && m.xb.back && m.xb.back.t > 0;
      if (v > 0 && !x) ng('ダメージを受ける味方は、みな予告に入る', `${tag} ${m.sp}`);
      if (x && (Math.min(v, l.h0[i]) < Math.min(x.lo, l.h0[i]) || Math.min(v, l.h0[i]) > x.v)) /* 下の端も残りライフまで。こだまの分は、先に倒れると乗らない */ ng('1体ごとのダメージが、予告の幅に入る', `${tag} ${m.sp} 成績${r * 100}% ${v} は ${x.lo}〜${x.v} の外`);
      if (!back && l.h1[i] > 1 && l.h0[i] - l.h1[i] !== v) ng('1体ごとのダメージは、減ったライフと同じ', `${tag} ${m.sp} ${l.h0[i]}→${l.h1[i]} と ${v}`);
      if (x && r === 0) { if (x.out) see('危ない'); if (x.out !== (l.h1[i] <= 0)) ng('「危ない」と、防がない時に倒れる事が合う', `${tag} ${m.sp}`); }
      if (x && r === 0.85 && x.outLo !== (l.h1[i] <= 0)) ng('「倒される」と、成績85%で倒れる事が合う', `${tag} ${m.sp}`);
      if (x && x.outLo && !x.out) ng('「倒される」なら、防がない時も倒れる', `${tag} ${m.sp}`);
    });
    if (l.target === 'all' ? l.vs.some((v, i) => p.inc[i] && (Math.min(v, l.h0[i]) > p.v || (r === 0.85 && v < p.lo))) : Math.min(l.vs[l.aim], l.h0[l.aim]) > p.v) ng('札に出す幅は、いちばん小さい子からいちばん大きい子まで', tag);
  }
};
const checkAlly = (st, i, t, tag) => {
  const p = V.ally(st, i, t); if (!p || p.heal) return;
  const mine = st.log.filter((x) => (x.k === 'ally' || (x.k === 'heal' && x.onAttack)) && Number.isFinite(x.rate)), form = V.form(st), mean = mine.length ? mine.reduce((n, x) => n + x.rate, 0) / mine.length / 100 : null;
  if (mean !== null && (Math.abs(form.rate - mean) > 1e-9 || form.first)) ng('いまの調子は、この戦いの成績の平均', `${tag} ${form.rate}/${mean}`);
  if (mean === null && !form.first && !(st.run && st.run.seed)) ng('1曲も演奏していない時は60%', tag);
  see(form.first ? '1曲目の予測' : '調子の予測');
  for (const perf of [form.rate, ...[0.6, 0.7, 0.85, 0.9, 0.95, 1].filter((x) => x > form.rate)].map(perfOf).concat({ ...perfOf(Math.max(0.85, form.rate)), critForce: 1 }, perfect)) {
    const l = last(Q.beatQuestTurnApply(st, perf, t.id)), top = Math.max(p.hi, p.crit); see('味方の技'); if (l.crit) see(l.superCrit ? 'スーパークリティカル' : 'クリティカル');
    if (l.v < p.lo || l.v > (l.crit ? top : p.hi)) ng('味方の技の結果が、予測に入る', `${tag}「${t.name}」成績${Math.round(perf.rate * 100)}%${l.crit ? 'クリティカル' : ''} ${l.v} は ${p.lo}〜${p.hi}(クリティカル時：最大${p.crit})の外`);
    if (p.kill && l.v < st.foe.hp) ng('「倒せる」なら倒せる', 'いまの調子は、この戦いの成績の平均', '1曲も演奏していない時は60%', tag);
    if (l.v >= st.foe.hp && !p.kill && !p.maybe) ng('倒せる結果があるなら「倒せる」か「倒せる?」が出る', tag);
    if (perf === perfect && l.v !== top) ng('「クリティカル時：最大」は、いちばん良い演奏の結果と同じ', `${tag}「${t.name}」${l.v}/${top}`);
  }
};
const play = (st0, tag) => {
  let st = st0; V.form.keep = null; // 前の出発の調子を持ち越さない
  for (let n = 0; n < 70 && !st.over; n++) {
    const now = Q.beatQuestTurnNow(st), at = `${tag} ${n + 1}番目`;
    if (now.who === 'foe') { checkFoe(st, at); st = Q.beatQuestTurnApply(st, perfOf([0, 0.4, 0.6, 0.85][Math.floor(rnd() * 4)]), null); continue; }
    const go = Q.beatQuestExReady(st); if (go.length && rnd() < 0.6) { st = Q.beatQuestExFire(st, [go[Math.floor(rnd() * go.length)]]); see('EX'); if (st.over) break; }
    const m = st.members[now.i], can = m.techs.map((id) => Q.beatQuestTechById(m.sp, id, m)).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts);
    can.forEach((t) => checkAlly(st, now.i, t, at));
    const t = can.length && rnd() < 0.8 ? can[Math.floor(rnd() * can.length)] : null;
    st = Q.beatQuestTurnApply(st, t ? perfOf([0.5, 0.7, 0.9][Math.floor(rnd() * 3)]) : 0, t ? t.id : Q.BEAT_QUEST_REST_ID);
  }
};
for (let no = 1; no <= 10; no++) for (const lead of ['Mocchi', 'Tiger', 'Suezo']) for (let k = 0; k < 6; k++) {
  const field = [lead, ...Q.beatQuestStarterMatesOf(lead)].slice(0, Math.min(3, no)); // 第1話は1体・第2話は2体・第3話から3体
  play(start(no, setup(no, false, field)), `第${no}話 ${field.join('・')}`);
}
// 守り(先に減る)・かわす・かばう・受けた分が戻る隊。体力を減らした所からも始める
for (const field of [['Monol', 'Dreamy', 'Zan'], ['Ham', 'Oboro', 'Golem'], ['Monol', 'Ghost', 'Spooky']]) for (const no of [3, 7, 10]) for (let k = 0; k < 6; k++) {
  const st = start(no, setup(no, false, field)); st.members.forEach((m) => { m.x = 100; m.hp = Math.max(1, Math.round(m.hpMax * (0.2 + 0.8 * rnd()))); }); play(st, `第${no}話 ${field.join('・')}`);
}
let fail = 0; const ok = (name, cond, note = '') => { if (!cond) fail++; console.log(`${cond ? 'OK' : 'NG'} ${name}${!cond && note ? ` (${note})` : ''}`); };
for (const k of ['敵の番', '全体の技', '危ない', '味方の技', 'クリティカル', 'スーパークリティカル', 'EX', '1曲目の予測', '調子の予測']) ok(`調べた数が足りる: ${k} ${count[k] || 0}`, count[k] >= 30);
for (const k of ['敵の番に予告がある', '記録の合計は、1体ごとの合計', 'ダメージを受ける味方は、みな予告に入る', '1体ごとのダメージが、予告の幅に入る', '1体ごとのダメージは、減ったライフと同じ', '「危ない」と、防がない時に倒れる事が合う', '「倒される」と、成績85%で倒れる事が合う', '「倒される」なら、防がない時も倒れる', '札に出す幅は、いちばん小さい子からいちばん大きい子まで', '味方の技の結果が、予測に入る', '「倒せる」なら倒せる', 'いまの調子は、この戦いの成績の平均', '1曲も演奏していない時は60%', '倒せる結果があるなら「倒せる」か「倒せる?」が出る', '「クリティカル時：最大」は、いちばん良い演奏の結果と同じ']) ok(k, !bad[k], bad[k] && `${bad[k].length}件・${bad[k].slice(0, 3).join(' / ')}`);
console.log(fail ? `NG ${fail}件` : 'すべて OK'); process.exit(fail ? 1 : 0);
