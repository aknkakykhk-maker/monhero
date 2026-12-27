#!/usr/bin/env node
// ビートクエストの予告と記録の数字を、本体の計算そのもので突き合わせる。保存・通信なし。
//   node tools/mode/beat-quest-predict-check.js
// 見張る事(第1〜10話の山場 × 相棒3通り + 守り・かわす・かばうのある隊):
//   味方の技 … 成績85%以上の結果が予測の幅に入る。クリティカル・スーパークリティカルは「クリティカル時：最大」まで。「倒せる」「倒せる?」が結果と合う
//   敵の番の行動 … 何もしない・支援や回復の技を選んだ時の予測が、実際に先に回復などをしてから受けた結果と同じ(防御とは別の数字になる・r1226-239)
//   敵の技 … 1体ごとのダメージが予告の幅に入る。記録の合計 = 1体ごとの合計 = 減ったライフ。「危ない」「倒される」と、倒れる事が合う
'use strict';
const fs = require('fs'), path = require('path');
const { Q } = require('./beat-quest-measure');
const { setup, start, perfOf } = require('./beat-quest-arm-balance');
const src = fs.readFileSync(process.env.BQ_BATTLE_SRC || path.join(__dirname, '../../monster-hero/src/parts/39-beat-quest-battle.jsx'), 'utf8');
const def = (name) => { const at = src.indexOf(`\nconst ${name} = `), end = src.indexOf('\n};', at); if (at < 0 || end < 0) throw new Error('定義なし: ' + name); return src.slice(at, end + 3); };
const names = ['beatQuestTurnApply', 'beatQuestFoeTechNow', 'beatQuestTechRank', 'beatQuestHurtOf', 'beatQuestHelpWho'];
const V = new Function(...names, `${['beatQuestTry', 'beatQuestPredictAlly', 'beatQuestPredictFoe'].map(def).join('\n')}\nreturn { ally: beatQuestPredictAlly, foe: beatQuestPredictFoe };`)(...names.map((n) => Q[n]));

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
// 選んだ行動ごとの予測: 何もしない・支援や回復の技は防御しないので、そのまま受けた結果と同じ数字。成績で強さが変わる守りの技だけは幅になる
const checkActs = (st, tag) => {
  const guard = V.foe(st);
  const acts = [['何もしない', { idle: true }], ...Q.beatQuestGuardActs(st).map(({ i, t }) => ['支援・回復の技', { i, techId: t.id }])];
  for (const [kind, act] of acts) {
    const p = V.foe(st, act); if (!p) { ng('行動ごとの予告がある', tag); continue; } see(kind);
    for (const r of [0, 0.85]) {
      const l = last(Q.beatQuestTurnApply(st, act.idle ? 0 : { rate: r }, null, act));
      if (l.k !== 'foe') continue;
      st.members.forEach((m, i) => {
        if (r === 0 && !(m.hp > 0) && !(l.h0[i] > 0)) return; // 成績が足りず復活しなかった
        const x = p.inc[i], want = r === 0 ? x && x.v : x && x.lo; if (!x) { if (l.vs[i] > 0) ng('行動ごとの予告と結果が同じ', `${tag} ${kind} ${m.sp} 予告なし`); return; }
        if (act.idle || x.lo === x.v ? want !== l.vs[i] : l.vs[i] < x.lo || l.vs[i] > x.v) ng('行動ごとの予告と結果が同じ', `${tag} ${kind} ${m.sp} 予告${want} 結果${l.vs[i]}`);
        if (r === 0 && m.hp > 0 && x.lo > 0 && x.up !== Math.max(0, l.h0[i] - m.hp)) ng('先に戻るライフも、予告と同じ', `${tag} ${kind} ${m.sp} ${x.up}`);
        if (r === 0 && x.lo > 0 && x.out !== (l.h1[i] <= 0)) ng('行動ごとの「危ない」が結果と合う', `${tag} ${kind} ${m.sp}`);
      });
    }
    if (act.idle && p.lo !== p.v && p.target !== 'all') ng('何もしないは、1つの数字', `${tag} ${p.lo}〜${p.v}`);
    if (act.idle && guard && guard.lo < guard.v && p.target !== 'all') { see('防御と違う数字'); if (p.lo === guard.lo && p.v === guard.v) ng('何もしないの予告は、防御の予告と違う', tag); }
  }
};
const checkAlly = (st, i, t, tag) => {
  const p = V.ally(st, i, t); if (!p || p.heal) return;
  for (const perf of [0.85, 0.9, 0.95, 1].map(perfOf).concat({ ...perfOf(0.85), critForce: 1 }, perfect)) {
    const l = last(Q.beatQuestTurnApply(st, perf, t.id)), top = Math.max(p.hi, p.crit); see('味方の技'); if (l.crit) see(l.superCrit ? 'スーパークリティカル' : 'クリティカル');
    if (l.v < p.lo || l.v > (l.crit ? top : p.hi)) ng('味方の技の結果が、予測に入る', `${tag}「${t.name}」成績${Math.round(perf.rate * 100)}%${l.crit ? 'クリティカル' : ''} ${l.v} は ${p.lo}〜${p.hi}(クリティカル時：最大${p.crit})の外`);
    if (p.kill && l.v < st.foe.hp) ng('「倒せる」なら倒せる', tag);
    if (l.v >= st.foe.hp && !p.kill && !p.maybe) ng('倒せる結果があるなら「倒せる」か「倒せる?」が出る', tag);
    if (perf === perfect && l.v !== top) ng('「クリティカル時：最大」は、いちばん良い演奏の結果と同じ', `${tag}「${t.name}」${l.v}/${top}`);
  }
};
const play = (st0, tag) => {
  let st = st0;
  for (let n = 0; n < 70 && !st.over; n++) {
    const now = Q.beatQuestTurnNow(st), at = `${tag} ${n + 1}番目`;
    if (now.who === 'foe') { checkFoe(st, at); checkActs(st, at); st = Q.beatQuestTurnApply(st, perfOf([0, 0.4, 0.6, 0.85][Math.floor(rnd() * 4)]), null); continue; }
    const go = Q.beatQuestExReady(st); if (go.length && rnd() < 0.6) { st = Q.beatQuestExFire(st, [go[Math.floor(rnd() * go.length)]]); see('EX'); if (st.over) break; }
    const m = st.members[now.i], can = m.techs.map((id) => Q.beatQuestTechById(m.sp, id, m)).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts);
    can.forEach((t) => checkAlly(st, now.i, t, at));
    const t = can.length && rnd() < 0.8 ? can[Math.floor(rnd() * can.length)] : null;
    st = Q.beatQuestTurnApply(st, t ? perfOf([0.5, 0.7, 0.9][Math.floor(rnd() * 3)]) : 0, t ? t.id : Q.BEAT_QUEST_REST_ID);
  }
};
for (let no = 1; no <= 10; no++) for (const lead of ['Mocchi', 'Tiger', 'Suezo']) for (let k = 0; k < 6; k++) {
  const field = [lead, ...Q.beatQuestStarterMatesOf(lead)].slice(0, (no >= 5 ? 3 : no >= 3 ? 2 : 1)); // 第1・2話は1体・第3・4話は2体・第5話から3体
  play(start(no, setup(no, false, field)), `第${no}話 ${field.join('・')}`);
}
// 守り(先に減る)・かわす・かばう・受けた分が戻る隊。体力を減らした所からも始める
for (const field of [['Monol', 'Dreamy', 'Zan'], ['Ham', 'Oboro', 'Golem'], ['Monol', 'Ghost', 'Spooky']]) for (const no of [3, 7, 10]) for (let k = 0; k < 6; k++) {
  const st = start(no, setup(no, false, field)); st.members.forEach((m) => { m.x = 100; m.hp = Math.max(1, Math.round(m.hpMax * (0.2 + 0.8 * rnd()))); }); play(st, `第${no}話 ${field.join('・')}`);
}
let fail = 0; const ok = (name, cond, note = '') => { if (!cond) fail++; console.log(`${cond ? 'OK' : 'NG'} ${name}${!cond && note ? ` (${note})` : ''}`); };
for (const k of ['敵の番', '全体の技', '危ない', '味方の技', 'クリティカル', 'スーパークリティカル', 'EX', '何もしない', '支援・回復の技', '防御と違う数字']) ok(`調べた数が足りる: ${k} ${count[k] || 0}`, count[k] >= 30);
for (const k of ['行動ごとの予告がある', '行動ごとの予告と結果が同じ', '先に戻るライフも、予告と同じ', '行動ごとの「危ない」が結果と合う', '何もしないは、1つの数字', '何もしないの予告は、防御の予告と違う', '敵の番に予告がある', '記録の合計は、1体ごとの合計', 'ダメージを受ける味方は、みな予告に入る', '1体ごとのダメージが、予告の幅に入る', '1体ごとのダメージは、減ったライフと同じ', '「危ない」と、防がない時に倒れる事が合う', '「倒される」と、成績85%で倒れる事が合う', '「倒される」なら、防がない時も倒れる', '札に出す幅は、いちばん小さい子からいちばん大きい子まで', '味方の技の結果が、予測に入る', '「倒せる」なら倒せる', '倒せる結果があるなら「倒せる」か「倒せる?」が出る', '「クリティカル時：最大」は、いちばん良い演奏の結果と同じ']) ok(k, !bad[k], bad[k] && `${bad[k].length}件・${bad[k].slice(0, 3).join(' / ')}`);
console.log(fail ? `NG ${fail}件` : 'すべて OK'); process.exit(fail ? 1 : 0);
