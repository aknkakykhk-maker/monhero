#!/usr/bin/env node
// ビートクエストの予告と記録の数字を、本体の計算そのもので突き合わせる。保存・通信なし。
//   node tools/mode/beat-quest-predict-check.js
// 見張る事(第1〜10話の山場 × 相棒3通り + 守り・かわす・かばうのある隊):
//   味方の技 … 低い方の成績(50%。いつもの成績がもっと低い人は、その下の10%きざみ)から満点までの結果が、予測の幅に入る。いつもの成績の数は、その成績で撃った結果と同じ
//              クリティカル・スーパークリティカルは「クリティカル時：最大」まで。「倒せる」= いつもの成績(無ければ低い方)で倒せる・「倒せる?」が結果と合う
//   いつもの成績の覚え書き(mh_beat_quest_open_tech_rate_v1) … 無い・壊れた・新しい版の値の読み方、足し方、古い分の捨て方
//   敵の番の行動 … 何もしない・支援や回復の技を選んだ時の予測が、実際に先に回復などをしてから受けた結果と同じ(防御とは別の数字になる・r1226-239)
//   敵の技 … 1体ごとのダメージが予告の幅に入る。記録の合計 = 1体ごとの合計 = 減ったライフ。「危ない」「倒される」と、倒れる事が合う
'use strict';
const fs = require('fs'), path = require('path');
const { Q } = require('./beat-quest-measure');
const { setup, start, perfOf } = require('./beat-quest-arm-balance');
const src = fs.readFileSync(process.env.BQ_BATTLE_SRC || path.join(__dirname, '../../monster-hero/src/parts/39-beat-quest-battle.jsx'), 'utf8');
const def = (name) => { // 本体から、その定義だけを切り出す
  const at = src.indexOf(`\nconst ${name} = `), end = src.indexOf('\n};', at); if (at < 0 || end < 0) throw new Error('定義なし: ' + name); return src.slice(at, end + 3); };
const ui = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/39-beat-quest-predict-ui.jsx'), 'utf8'), U = new Function(`${ui.slice(ui.indexOf('const BEAT_QUEST_USUAL_KEY'), ui.indexOf('const BEAT_QUEST_USUAL = '))}\nreturn { norm: beatQuestNormalizeUsual, add: beatQuestUsualAdd, of: beatQuestUsualIn, id: beatQuestUsualId, max: BEAT_QUEST_USUAL_MAX };`)();
let usual = null; let usualDef = null; const beatQuestUsualOf = (m, t, guard) => (guard ? usualDef : usual); // いつもの成績は、下で1手ごとに替える
const names = ['beatQuestTurnApply', 'beatQuestFoeTechNow', 'beatQuestFoeRound', 'beatQuestTechRank', 'beatQuestHurtOf', 'beatQuestHelpWho'];
const V = new Function(...names, 'beatQuestUsualOf', `${['beatQuestTry', 'beatQuestNeedRate', 'beatQuestPredictAlly', 'beatQuestPredictFoe'].map(def).join('\n')}\nreturn { ally: beatQuestPredictAlly, foe: beatQuestPredictFoe };`)(...names.map((n) => Q[n]), beatQuestUsualOf);

let seed = 20261226; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const bad = {}, count = {}, ng = (k, note) => { (bad[k] = bad[k] || []).push(note); }, see = (k) => { count[k] = (count[k] || 0) + 1; };
const last = (st) => st.log[st.log.length - 1], sum = (l) => l.reduce((n, v) => n + v, 0);
const perfect = { rate: 1, base: 1, crit: false, marv: 1, just: 1, full: true, done: true, mJ: 20, nJ: 20, allMarv: true };
const RATES = [0, 0.3, 0.5, 0.6, 0.7, 0.8, 0.85, 1], USUAL_DEF = [null, { rate: 0.34, all: false }, { rate: 0.66, all: false }, { rate: 0.9, all: false }]; let foeTurn = 0;

// 比べるのは残りライフまで。かばう子が途中で倒れるかどうかで、残りライフを超えた分だけは成績と逆に動くことがある(倒れる事は変わらない)
const checkFoe = (st, tag) => {
  usualDef = USUAL_DEF[foeTurn++ % USUAL_DEF.length];
  const p = V.foe(st); if (!p) return ng('敵の番に予告がある', tag);
  const low = usualDef ? Math.min(0.5, Math.floor(usualDef.rate * 10) / 10) : 0.5; if (Math.abs(p.loRate / 100 - low) > 1e-9) ng('守りの低い方は成績50%か、いつもの成績の下の10%きざみ', `${tag} ${p.loRate}`);
  if (!!p.avg !== !!usualDef || (p.avg && (p.avg.v > p.v || p.avg.v < Math.min(...p.inc.filter(Boolean).map((x) => x.lo))))) ng('防御の平均は、幅の中・記録が無い時は出さない', tag);
  // 「○%以上で耐えられる」: その成績では倒れず、1%下では倒れる(1体ごと・全員)
  const dies = (rate, i) => { const l = last(Q.beatQuestTurnApply(st, { rate }, null)); return i < 0 ? p.inc.some((x, k) => x && l.h1[k] <= 0) : l.h1[i] <= 0; };
  [...p.inc.map((x, i) => [x && x.need, i, x]), [p.need, -1, true]].forEach(([need, i, on]) => { if (!on) return; see(need === null ? '満点でも倒れる' : need ? '何%から耐えられるか' : '倒れない');
    if (need === null ? !dies(1, i) : dies(need / 100, i) || (need > 0 && !dies((need - 1) / 100, i))) ng('「○%以上で耐えられる」は、その成績からちょうど倒れなくなる', `${tag} ${i} ${need}`); });
  if (p.danger !== p.inc.some((x) => x && x.out)) ng('倒れる恐れの印が、1体ごとの「危ない」と合う', tag);
  for (const r of RATES) {
    const s = Q.beatQuestTurnApply(st, { rate: r }, null), l = last(s); see('敵の番');
    if (l.v !== sum(l.vs)) ng('記録の合計は、1体ごとの合計', `${tag} 成績${r * 100}% ${l.v}/${l.vs}`);
    if (l.target === 'all') see('全体の技');
    st.members.forEach((m, i) => {
      const x = p.inc[i], v = l.vs[i], back = m.xb && m.xb.back && m.xb.back.t > 0;
      if (v > 0 && !x) ng('ダメージを受ける味方は、みな予告に入る', `${tag} ${m.sp}`);
      if (x && (Math.min(v, l.h0[i]) < Math.min(x.lo, l.h0[i]) || Math.min(v, l.h0[i]) > (r >= low ? x.v : x.bare))) /* 下の端も残りライフまで。こだまの分は、先に倒れると乗らない */ ng('1体ごとのダメージが、予告の幅に入る', `${tag} ${m.sp} 成績${r * 100}% ${v} は ${x.lo}〜${x.v} の外`);
      if (!back && l.h1[i] > 1 && l.h0[i] - l.h1[i] !== v) ng('1体ごとのダメージは、減ったライフと同じ', `${tag} ${m.sp} ${l.h0[i]}→${l.h1[i]} と ${v}`);
      if (x && r === 0) { if (x.out) see('危ない'); if (x.out !== (l.h1[i] <= 0)) ng('「危ない」と、防がない時に倒れる事が合う', `${tag} ${m.sp}`); }
      if (x && r === 1 && x.outLo !== (l.h1[i] <= 0)) ng('「倒される」と、満点で防いでも倒れる事が合う', `${tag} ${m.sp}`);
      if (x && x.outLo && !x.out) ng('「倒される」なら、防がない時も倒れる', `${tag} ${m.sp}`);
    });
    if (l.target === 'all' ? l.vs.some((v, i) => p.inc[i] && (Math.min(v, l.h0[i]) > (r >= low ? p.v : p.bare) || (r === 1 && v < p.lo))) : Math.min(l.vs[l.aim], l.h0[l.aim]) > (r >= low ? p.v : p.bare)) ng('札に出す幅は、いちばん小さい子からいちばん大きい子まで', tag);
  }
};
const USUAL = [null, { rate: 0.32, all: false }, { rate: 0.6, all: true }, { rate: 0.724, all: false }, { rate: 0.93, all: false }, { rate: 1, all: false }]; let turn = 0;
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
  usual = USUAL[turn++ % USUAL.length];
  const p = V.ally(st, i, t); if (!p || p.heal || p.help) return;
  see(usual ? 'いつもの成績あり' : 'いつもの成績なし');
  const low = p.loRate / 100, want = usual ? Math.min(0.5, Math.floor(usual.rate * 10) / 10) : 0.5; if (Math.abs(low - want) > 1e-9) ng('低い方は成績50%か、いつもの成績の下の10%きざみ', `${tag} ${p.loRate}`);
  if (!!p.avg !== !!usual) ng('いつもの成績が無い時は、印を出さない', tag);
  if (p.avg) {
    const v = last(Q.beatQuestTurnApply(st, { ...perfOf(usual.rate), critForce: 0 }, t.id)).v;
    if (p.avg.v > v || p.avg.v < Math.min(v * 0.94, v - 1) /* 6%が1点に満たない小さいダメージは、整数の1点の差まで(12 と 13) */ || p.avg.v < p.lo || p.avg.v > p.hi) ng('いつもの成績の数は、その成績で撃った結果とほぼ同じで、幅の中', `${tag}「${t.name}」${p.avg.v}/${v} ${p.lo}〜${p.hi}`);
  }
  if (p.avg && !(p.need === 100 && p.avg.rate === 100) && p.kill !== (p.need !== null && p.need <= p.avg.rate)) ng('「倒せる」は、いつもの成績で倒せる時だけ', tag);
  if (p.kill !== (st.foe.hp > 0 && (p.avg ? p.avg.v : p.lo) >= st.foe.hp)) ng('いつもの成績の数と、「○%以上で倒せる」が食い違わない', `${tag}「${t.name}」${p.need}% 平均${p.avg && p.avg.rate}% ${p.avg ? p.avg.v : p.lo}/${st.foe.hp}`);
  // 「○%以上で倒せる」: その成績でふつうに当たれば倒せて、1%下では倒せない
  const plain = (rate) => last(Q.beatQuestTurnApply(st, rate >= 1 ? { ...perfect, crit: false, critForce: 0 } : { rate, base: rate, crit: false, critForce: 0, marv: Math.max(0, rate - 0.2), full: false }, t.id)).v >= st.foe.hp;
  see(p.need === null ? '満点でも届かない' : '何%から倒せるか'); if (st.foe.hp > 0 && (p.need === null ? plain(1) : !plain(p.need / 100) || (p.need > 0 && plain((p.need - 1) / 100)))) ng('「○%以上で倒せる」は、その成績からちょうど倒せる', `${tag}「${t.name}」${p.need}`);
  for (const perf of [low, 0.5, 0.6, 0.7, 0.85, 0.9, 0.95, 1].map(perfOf).concat({ ...perfOf(0.85), critForce: 1 }, perfect)) {
    const l = last(Q.beatQuestTurnApply(st, perf, t.id)), top = Math.max(p.hi, p.crit); see('味方の技'); if (l.crit) see(l.superCrit ? 'スーパークリティカル' : 'クリティカル');
    if (l.v < p.lo || l.v > (l.crit ? top : p.hi)) ng('味方の技の結果が、予測に入る', `${tag}「${t.name}」成績${Math.round(perf.rate * 100)}%${l.crit ? 'クリティカル' : ''} ${l.v} は ${p.lo}〜${p.hi}(クリティカル時：最大${p.crit})の外`);
    if (p.kill) see('撃破可能'); if (p.kill && l.v < st.foe.hp && perf.rate >= (usual ? usual.rate : low)) ng('「倒せる」なら、いつもの成績以上で必ず倒せる', tag);
    if (l.v >= st.foe.hp && !p.kill && !p.maybe) ng('倒せる結果があるなら「倒せる」か「倒せる?」が出る', tag);
    if (perf === perfect && l.v !== top) ng('「クリティカル時：最大」は、いちばん良い演奏の結果と同じ', `${tag}「${t.name}」${l.v}/${top}`);
  }
};
// 覚え書き。無い・壊れた値で止まらず、足した分だけが増える
{
  const m = { sp: 'Mocchi' }, arm = { from: 'arm', form: 'spear', line: 2, id: 'wa:x' }, own = { id: 'mocchi1' }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), none = { v: 1, all: [], by: {}, def: [] };
  for (const x of [null, undefined, 3, 'x', [], [1]]) if (!same(U.norm(x), none)) ng('覚え書き: 無い・壊れた値は、まだ無いと読む', JSON.stringify(x));
  const odd = U.norm({ v: 1, all: ['a', 50, NaN, 200, -1, 70], by: { a: 'x', b: [60, null], c: [] }, later: 1 }); if (!same(odd.all, [50, 70]) || !same(odd.by, { b: [60] }) || odd.later !== 1) ng('覚え書き: 無い・壊れた値は、まだ無いと読む', JSON.stringify(odd));
  const next = U.norm({ v: 2, all: [50], by: {} }); if (!next.locked || U.add(next, m, own, 80) !== next || U.of(next, m, own)) ng('覚え書き: 新しい版の値は、使わず書き戻さない', '');
  let b = U.norm(null); if (U.of(b, m, arm) !== null) ng('覚え書き: 技の平均 → 全部の平均 → 無し', '最初');
  b = U.add(b, m, own, 60); if (!same(U.of(b, m, arm), { rate: 0.6, all: true })) ng('覚え書き: 技の平均 → 全部の平均 → 無し', '全部の平均');
  b = U.add(U.add(b, m, arm, 80), m, { ...arm, id: 'wa:y' }, 90); if (!same(U.of(b, m, arm), { rate: 0.85, all: false }) || !same(U.of(b, m, own), { rate: 0.6, all: false }) || U.add(b, m, own, NaN) !== b) ng('覚え書き: 技の平均 → 全部の平均 → 無し', JSON.stringify(b));
  { const d = U.add(U.add(b, null, null, 70, true), null, null, 50, true); if (U.of(b, null, null, true) !== null || !same(U.of(d, null, null, true), { rate: 0.6, all: false }) || !same(d.all, b.all) || !same(d.by, b.by) || !same(U.of(d, m, arm), U.of(b, m, arm))) ng('覚え書き: 防御の平均は、攻める技と混ざらない', ''); }
  for (let n = 0; n < 99; n++) b = U.add(b, m, own, 100); if (b.all.length !== U.max.all || b.by[U.id(m, own)].length !== U.max.by || !same(b.by[U.id(m, arm)], [80, 90])) ng('覚え書き: 古い分から捨てる', '');
}
// 覚え書きを読む・書く所。読めない・壊れている時は「まだ無い」、書けない時も止まらず、この起動の間は使える。新しい版の値には書かない
const usualIo = (raw, set) => { const wrote = []; const X = new Function('window', 'storeSet', `${ui.slice(ui.indexOf('const BEAT_QUEST_USUAL_KEY'), ui.indexOf('// ── 目盛り'))}\nreturn { note: beatQuestUsualNote, of: beatQuestUsualOf };`)({ localStorage: { getItem: () => { if (raw === 'throw') throw Error('読めない'); return raw; } } }, (k, v) => { wrote.push([k, v]); return set(); }); return { ...X, wrote }; };
const ioDone = (async () => {
  const m = { sp: 'Mocchi' }, t = { id: 'mocchi1' }, name = '覚え書き: 読めない・壊れた・書けない時も、戦いは止まらない';
  for (const raw of ['throw', null, '{', '[]', '7', '{"v":1,"all":"x","by":3,"def":{}}']) for (const [how, set] of [['書ける', async () => true], ['書けない', async () => false], ['落ちる', async () => { throw Error('x'); }], ['その場で落ちる', () => { throw Error('x'); }]]) {
    try { const x = usualIo(raw, set); if (x.of(m, t) !== null || x.of(null, null, true) !== null) ng(name, `${raw} ${how} 初め`); x.note(m, t, 80); x.note(null, null, 60, true); await new Promise((r) => setTimeout(r, 0));
      if (x.of(m, t)?.rate !== 0.8 || x.of(null, null, true)?.rate !== 0.6 || x.wrote.length !== 2 || x.wrote.some(([k]) => k !== 'mh_beat_quest_open_tech_rate_v1')) ng(name, `${raw} ${how}`); } catch (e) { ng(name, `${raw} ${how} ${e.message}`); } }
  const x = usualIo('{"v":2,"all":[50]}', async () => true); x.note(m, t, 80); await new Promise((r) => setTimeout(r, 0)); if (x.wrote.length) ng(name, '新しい版の値に書いた');
})();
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
process.on('unhandledRejection', (e) => { console.log(`NG 覚え書きの書き込みの失敗が、受け止められていない (${e.message})`); process.exit(1); });
ioDone.then(() => {
const SAID = new Set(); let fail = 0; const ok = (name, cond, note = '') => { SAID.add(name); if (!cond) fail++; console.log(`${cond ? 'OK' : 'NG'} ${name}${!cond && note ? ` (${note})` : ''}`); };
for (const k of ['敵の番', '全体の技', '危ない', '味方の技', 'クリティカル', 'スーパークリティカル', 'EX', 'いつもの成績あり', 'いつもの成績なし', '撃破可能', '何%から倒せるか', '満点でも届かない', '何%から耐えられるか', '倒れない', '何もしない', '支援・回復の技', '防御と違う数字']) ok(`調べた数が足りる: ${k} ${count[k] || 0}`, count[k] >= 30);
for (const k of ['行動ごとの予告がある', '行動ごとの予告と結果が同じ', '先に戻るライフも、予告と同じ', '行動ごとの「危ない」が結果と合う', '何もしないは、1つの数字', '何もしないの予告は、防御の予告と違う', '敵の番に予告がある', '記録の合計は、1体ごとの合計', 'ダメージを受ける味方は、みな予告に入る', '1体ごとのダメージが、予告の幅に入る', '1体ごとのダメージは、減ったライフと同じ', '「危ない」と、防がない時に倒れる事が合う', '「倒される」と、満点で防いでも倒れる事が合う', '「倒される」なら、防がない時も倒れる', '札に出す幅は、いちばん小さい子からいちばん大きい子まで', '味方の技の結果が、予測に入る', '低い方は成績50%か、いつもの成績の下の10%きざみ', 'いつもの成績が無い時は、印を出さない', 'いつもの成績の数は、その成績で撃った結果とほぼ同じで、幅の中', '「倒せる」は、いつもの成績で倒せる時だけ', '「倒せる」なら、いつもの成績以上で必ず倒せる', '覚え書き: 無い・壊れた値は、まだ無いと読む', '覚え書き: 新しい版の値は、使わず書き戻さない', '覚え書き: 技の平均 → 全部の平均 → 無し', '覚え書き: 古い分から捨てる', '倒せる結果があるなら「倒せる」か「倒せる?」が出る', '「クリティカル時：最大」は、いちばん良い演奏の結果と同じ', 'いつもの成績の数と、「○%以上で倒せる」が食い違わない', '「○%以上で倒せる」は、その成績からちょうど倒せる', '守りの低い方は成績50%か、いつもの成績の下の10%きざみ', '防御の平均は、幅の中・記録が無い時は出さない', '「○%以上で耐えられる」は、その成績からちょうど倒れなくなる', '倒れる恐れの印が、1体ごとの「危ない」と合う', '覚え書き: 防御の平均は、攻める技と混ざらない', '覚え書き: 読めない・壊れた・書けない時も、戦いは止まらない']) ok(k, !bad[k], bad[k] && `${bad[k].length}件・${bad[k].slice(0, 3).join(' / ')}`);
// 上の一覧に書き忘れた物も、必ず落とす
for (const k of Object.keys(bad)) if (!SAID.has(k)) ok(k, false, `${bad[k].length}件・${bad[k].slice(0, 3).join(' / ')}`);
console.log(fail ? `NG ${fail}件` : 'すべて OK'); process.exit(fail ? 1 : 0);
});
