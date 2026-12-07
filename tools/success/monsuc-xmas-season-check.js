// モンサクの季節の行事「クリスマス」と「助手共通」(r1207-046)の見張り。画面は開かない。
//   node tools/success/monsuc-xmas-season-check.js
// 見ること:
//   ① ゲームの中の暦を12月まで進めると、その年の12月に「年の瀬」(dec1〜3)か「クリスマス」(xmas1〜3)のどちらか1つだけが出る(育成と年ごとに決まる・半々くらい)
//   ② 現実の日付(10/31・12/25・7/1)を変えても、出る出来事も結果も変わらない(ハロウィンと同じ)
//   ③ クリスマスの3つの効き目が、同じ年のハロウィンと同じ大きさ
//   ④ 助手共通: 会っている助手から育成中の助手を除いて2人まで(0人・1人のときはその数)・会っていない助手は来ない・毎回同じ
//   ⑤ 来た子のひとことが助手8人×来る子7人の全部の組で出て、呼び方(助手どうしの呼び方の表)が入り、「{」「}」が残らない
//   ⑥ サンタ服の立ち絵が、ドラ以外の7人ぶんある(育成中の助手だけが絵で出る。来た子は台詞だけ)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { load, ROOT } = require('./load');

const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };
const { SUC } = load();
const EV = SUC.events;
const ASSTS = ['mua', 'atsu', 'kiki', 'momosuke', 'dra', 'kyuko', 'sorashido', 'erubin'];

// ---- ① ② 46ターン通し(季節は「10月と12月」に決めて回す) ----
const pickOf = (ev) => (ev.watch ? null : (ev.choices.find(c => c.ok) || ev.choices[0]).c);
const play = (id) => {
  const s0 = SUC.newRun({ id, species: SUC.speciesList[id.length % SUC.speciesList.length], aid: SUC.AIDS[id.length % SUC.AIDS.length] });
  let s = SUC.restore({ ...JSON.parse(JSON.stringify(s0)), ev: { v: EV.VERSION, seasons: { junior: [10, 12], middle: [10, 12], pro: [10, 12] } } });
  const log = []; let g = 0;
  const step = (slot, o) => {
    const r = EV.open(s, slot, o); s = r.state; if (!r.out.ev) return;
    const p = EV.pick(s, pickOf(r.out.ev)); s = p.state;
    log.push({ turn: s.turn, id: p.out.id, delta: p.out.delta });
  };
  while (!s.over && g++ < 200) {
    if (s.battle) { const k = s.battle.kind; const won = SUC.rngOf(id, s.turn, k, 'won')() < 0.75; const r = SUC.settle(s, [won]); s = r.state; step('cup', { won: r.out.won, kind: k }); continue; }
    step('start');
    const v = SUC.peek(s);
    const a = v.can.includes('cond') ? { kind: 'cond' } : v.can.includes('retry') ? { kind: 'retry' } : s.hp < s.hpMax * 0.4 ? { kind: 'rest' } : s.stress >= 60 ? { kind: 'play' } : { kind: 'train', stat: SUC.KEYS[s.turn % 6] };
    s = SUC.act(s, a).state;
    if (s.last && s.last.kind === 'train') { s = SUC.react(s, 'praise').state; step('after'); }
    s = SUC.endTurn(s).state;
  }
  return { s, log };
};
ok(typeof EV.xmasYear === 'function' && EV.XMAS_RATE > 0 && EV.XMAS_RATE < 1, '出来事の部品に xmasYear・XMAS_RATE が無い');
const YEARS = [['junior', 1], ['middle', 2], ['pro', 3]];
let xmasN = 0; let decN = 0; let yearsN = 0; const seenX = new Set();
for (let i = 0; i < 40; i++) {
  const id = `xmas-check-${i}`;
  const { log } = play(id);
  const ids = log.map(l => l.id);
  for (const [pk, y] of YEARS) {
    yearsN += 1;
    const isX = EV.xmasYear({ id }, pk);
    const want = `ev.season.${isX ? 'xmas' : 'dec'}${y}`; const other = `ev.season.${isX ? 'dec' : 'xmas'}${y}`;
    ok(ids.includes(want), `${id} ${pk}: 12月に ${want} が出ない`);
    ok(!ids.includes(other), `${id} ${pk}: 12月に ${other} も出た(12月は1つだけ)`);
    ok(ids.includes(`ev.season.oct${y}`), `${id} ${pk}: 10月のハロウィン oct${y} が出ない`);
    const hit = log.find(l => l.id === want);
    if (hit) { const mo = ((hit.turn - 1) % 12) + 1; ok(hit.turn > 5 && SUC.periodOf(hit.turn).key === pk, `${id}: ${want} がその年でないターン ${hit.turn} に出た`); void mo; }
    if (isX) { xmasN += 1; seenX.add(want); } else decN += 1;
  }
}
ok(xmasN >= yearsN * 0.3 && decN >= yearsN * 0.3, `12月のクリスマスと年の瀬が半々くらいでない: クリスマス ${xmasN} / 年の瀬 ${decN}`);
ok(seenX.size === 3, `クリスマスの3つ(ジュニア・ミドル・プロ)が全部は出ない: ${[...seenX].join(',')}`);

// 現実の日付を変えても同じ
const RealDate = Date;
const withDate = (iso, fn) => {
  const fixed = new RealDate(iso).getTime();
  class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [fixed])); } static now() { return fixed; } }
  global.Date = FakeDate; try { return fn(); } finally { global.Date = RealDate; }
};
const base = JSON.stringify(play('xmas-date-0').log);
for (const iso of ['2026-10-31T12:00:00+09:00', '2026-12-25T12:00:00+09:00', '2027-07-01T12:00:00+09:00']) {
  ok(withDate(iso, () => JSON.stringify(play('xmas-date-0').log)) === base, `現実の日付 ${iso} で季節の行事の出方・結果が変わった`);
}

// ---- ③ 効き目の大きさ(同じ年のハロウィンと同じ) ----
const fxOf = (id) => JSON.stringify(EV.BY_ID[id] && EV.BY_ID[id].ch);
ok(fxOf('ev.season.xmas1') === fxOf('ev.season.oct1'), 'クリスマス1(飾りつけ)の効き目がハロウィンの仮装と違う');
ok(fxOf('ev.season.xmas2') === fxOf('ev.season.oct2'), 'クリスマス2(サンタのお手伝い)の効き目がハロウィンのお菓子と違う');
const x3 = EV.BY_ID['ev.season.xmas3']; const o3 = EV.BY_ID['ev.season.oct3'];
ok(x3 && o3 && x3.ch.fx.length === 1 && o3.ch.fx.length === 1 && x3.ch.fx[0][0] === 'buff' && o3.ch.fx[0][0] === 'buff', 'クリスマス3(パーティー)が、きもだめしと同じ「一時効果1つ」でない');
ok(Array.isArray(EV.PARTY_IDS) && EV.PARTY_IDS.includes('ev.season.xmas3') && EV.PARTY_IDS.includes('ev.season.oct3'), '助手共通の出来事(xmas3・oct3)が PARTY_IDS に無い');

// ---- ④ 来る子の選び方(画面の部品を切り出して回す) ----
const mainSrc = fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', '56-monhero-success-main.jsx'), 'utf8');
const lineBlock = (src, name) => {
  const lines = src.split('\n'); const at = lines.findIndex(l => l.startsWith(`const ${name} = `));
  if (at < 0) throw new Error(`${name} が見つからない`);
  if (/;\s*$/.test(lines[at]) && !/=>\s*\{\s*$/.test(lines[at])) return lines[at];
  const end = lines.findIndex((l, i) => i > at && l === '};');
  return lines.slice(at, end + 1).join('\n');
};
const asSrc = fs.readFileSync(path.join(ROOT, 'monster-hero', 'data', 'assistants.js'), 'utf8');
const callsSrc = asSrc.slice(asSrc.indexOf('const ASSISTANT_PEER_CALLS = '), asSrc.indexOf('});', asSrc.indexOf('const ASSISTANT_PEER_CALLS = ')) + 3);
const ctx = vm.createContext({});
vm.runInContext([callsSrc, lineBlock(mainSrc, 'msxEvGuests'), lineBlock(mainSrc, 'msxPeerCall'), 'globalThis.__g = { msxEvGuests, msxPeerCall, ASSISTANT_PEER_CALLS };'].join('\n'), ctx);
const { msxEvGuests, msxPeerCall, ASSISTANT_PEER_CALLS } = ctx.__g;
for (const aid of ASSTS) {
  const s = { id: `guest-${aid}`, aid };
  ok(msxEvGuests(s, 'ev.season.xmas3', []).length === 0, `${aid}: 会っている助手がいないのに来た`);
  ok(msxEvGuests(s, 'ev.season.xmas3', [aid]).length === 0, `${aid}: 育成中の助手が自分のところへ来た`);
  const one = ASSTS.find(a => a !== aid);
  ok(JSON.stringify(msxEvGuests(s, 'ev.season.xmas3', [aid, one])) === JSON.stringify([one]), `${aid}: 会っている助手が1人のとき、その1人だけにならない`);
  const all = msxEvGuests(s, 'ev.season.xmas3', ASSTS);
  ok(all.length === 2 && !all.includes(aid) && new Set(all).size === 2, `${aid}: 全員と会っているのに来る子が2人にならない(${all.join(',')})`);
  ok(JSON.stringify(all) === JSON.stringify(msxEvGuests({ ...s }, 'ev.season.xmas3', ASSTS.slice().reverse())), `${aid}: 来る子が並び順で変わる(毎回同じでない)`);
  const some = ['mua', 'kiki', 'dra'].filter(a => a !== aid);
  ok(msxEvGuests(s, 'ev.season.oct3', some).every(g => some.includes(g)), `${aid}: 会っていない助手が来た`);
}
const spread = new Set(); for (let i = 0; i < 60; i++) msxEvGuests({ id: `spread-${i}`, aid: 'mua' }, 'ev.season.xmas3', ASSTS).forEach(g => spread.add(g));
ok(spread.size === 7, `来る子が一部の助手にかたよる: ${[...spread].join(',')}`);

// ---- ⑤ 来た子のひとこと(台本エンジン) ----
const E = require('../../monster-hero/data/monhero-success-script-engine.js');
E.load(E.ASSTS).then(() => {
  ok(E.SLOTS.includes('peer'), '台本エンジンに差しこみ {peer} が無い');
  const common = require('../../monster-hero/data/monhero-success-script-common.js');
  for (const sc of ['ev.season.xmas3.guest', 'ev.season.oct3.guest']) {
    for (const g of ASSTS) ok(common.rows.some(r => r.id.startsWith(`${sc}.`) && r.who === g && !r.bond), `${sc}: ${g} のひとことが共通の台本に無い(育成中でない助手の台本は読まれない)`);
  }
  for (const main of ASSTS) for (const g of ASSTS) {
    if (g === main) continue;
    const call = msxPeerCall(g, main);
    ok(call && !/[(（)）]/.test(call) && ASSISTANT_PEER_CALLS[g][main], `${g}→${main}: 呼び方が表から取れない「${call}」`);
    for (const sc of ['ev.season.xmas3.guest', 'ev.season.oct3.guest']) {
      const l = E.say(sc, { id: 'x', turn: 1, mon: 'モッチー', peer: call }, { who: g });
      ok(l && l.t.includes(call) && !/[{}]/.test(l.t), `${sc} ${g}→${main}: ひとことが出ない・呼び方が入らない「${l && l.t}」`);
    }
  }
  for (const sc of ['ev.season.xmas3.party', 'ev.season.oct3.party', 'ev.season.xmas3.partyres']) ok(E.event(sc, { mon: 'モッチー' }).lines.some(l => l.who === 'narr'), `${sc}: 地の文が無い`);

  // ---- ⑥ サンタ服の立ち絵 ----
  const prefix = { mua: 'myua' };
  for (const aid of ASSTS) {
    if (aid === 'dra') continue; // ドラはサンタ服の立ち絵が無い(モンサクで育成に選べない・選べるようになったら、いつもの服で出る)
    const f = path.join(ROOT, 'monster-hero', 'images', 'assistant', 'stand-santa', `${prefix[aid] || aid}_happy.webp`);
    ok(fs.existsSync(f), `${aid}: サンタ服の立ち絵 ${path.relative(ROOT, f)} が無い`);
  }
  if (errors.length) { console.error(`NG monsuc-xmas-season-check: ${errors.length}件`); errors.slice(0, 12).forEach(e => console.error(`  - ${e}`)); process.exit(1); }
  console.log(`OK monsuc-xmas-season-check: 12月はクリスマスか年の瀬の1つ(クリスマス ${xmasN}/${yearsN} 年)・現実の日付で変わらない・効き目はハロウィンと同じ・助手共通の来る子と呼び方 8×7組`);
});
