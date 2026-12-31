// モンサクの季節の行事「クリスマス」と「助手共通」(r1207-046)の見張り。画面は開かない。
//   node tools/success/monsuc-xmas-season-check.js
// 見ること:
//   ① ゲームの中の暦を12月まで進めると、その年の12月に「年の瀬」(dec1〜3)か「クリスマス」(xmas1〜3)のどちらか1つだけが出る(育成と年ごとに決まる・半々くらい)
//   ② 現実の日付(10/31・12/25・7/1)を変えても、出る出来事も結果も変わらない(ハロウィンと同じ)
//   ③ クリスマスの3つの効き目が、同じ年のハロウィンと同じ大きさ
//   ④ 助手共通: 会っている助手から育成中の助手を除いて2人まで(0人・1人のときはその数)・会っていない助手は来ない・毎回同じ
//   ⑤ 来た子のひとことが助手8人×来る子7人の全部の組で出て、呼び方(助手どうしの呼び方の表)が入り、「{」「}」が残らない
//   ⑥ 衣装の絵の有無の表(data/breeder.js の着替え)と、画面の出し方・台詞が食い違わない(絵の無い助手はいつもの絵・服装の台詞なし)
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
const play = (id, o = {}) => {
  const s0 = SUC.newRun({ id, species: SUC.speciesList[id.length % SUC.speciesList.length], aid: SUC.AIDS[id.length % SUC.AIDS.length], ...o });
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
// β4 で始めた育成: 助手の出来事・けが・治った知らせなどと重なっても、10月と12月の行事が1つも消えない(その年を最後まで遊んだ育成だけ数える。家出で本人がいない月は除く)
let b4N = 0;
for (const aid of SUC.AIDS) for (let i = 0; i < 25; i++) {
  const { s, log } = play(`b4-${aid}-${i}`, { aid, species: SUC.speciesList[i % SUC.speciesList.length], rankBeta4: true, assistFit: true, aidSkill2: true });
  for (const [pk, y] of YEARS) {
    if (s.turn <= { junior: 17, middle: 29, pro: 41 }[pk]) continue;
    b4N += 1; const want = [`ev.season.oct${y}`, `ev.season.${EV.xmasYear(s, pk) ? 'xmas' : 'dec'}${y}`];
    for (const id of want) ok(log.some(l => l.id === id), `β4 ${aid} ${i} ${pk}: ${id} が消えた`);
  }
}
ok(b4N > 400, `β4 の数えた年が少ない(${b4N})`);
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

// ---- ⑦ 決まった月に「遊ぶ」と起きる出来事(r1207-046 追記2・12通り) ----
//   どのターンも遊ぶ育成で、2・7・10・12月(ジュニア・ミドル・プロ)にその年の出来事が1回ずつ出る。デビュー・最後の期・ほかの月では出ない。練習したターンには出ない
const PKEY = EV.PLAY_DAY_KEY || {};
ok(JSON.stringify(Object.keys(PKEY).map(Number)) === JSON.stringify([2, 7, 10, 12]), `決まった月が 2・7・10・12月でない: ${Object.keys(PKEY).join(',')}`);
const playRun = (id, how) => {
  let s = SUC.newRun({ id, species: SUC.speciesList[id.length % SUC.speciesList.length], aid: SUC.AIDS[id.length % SUC.AIDS.length] });
  const got = []; let g = 0; const gain = [];
  while (!s.over && g++ < 200) {
    if (s.battle) { const r = SUC.settle(s, [true]); s = r.state; const c = EV.open(s, 'cup', { won: r.out.won, kind: s.battle ? s.battle.kind : 'x' }); s = c.state; if (c.out.ev) s = EV.pick(s, c.out.ev.watch ? null : c.out.ev.choices[0].c).state; continue; }
    const st = EV.open(s, 'start'); s = st.state; if (st.out.ev) s = EV.pick(s, st.out.ev.watch ? null : (st.out.ev.choices.find(c => c.ok) || st.out.ev.choices[0]).c).state;
    const v = SUC.peek(s);
    const kind = how(s);
    const a = v.can.includes('cond') ? { kind: 'cond' } : v.can.includes('retry') ? { kind: 'retry' } : kind === 'play' ? { kind: 'play' } : { kind: 'train', stat: SUC.KEYS[s.turn % 6] };
    s = SUC.act(s, a).state;
    if (s.last && s.last.kind === 'train') s = SUC.react(s, 'praise').state;
    if (s.last && (s.last.kind === 'train' || s.last.kind === 'play')) {
      const o = EV.open(s, 'after'); s = o.state;
      if (o.out.ev) {
        const e = o.out.ev; const sum0 = Object.values(s.stats).reduce((x, y) => x + y, 0);
        const c = e.watch ? null : e.choices[(s.turn + id.length) % e.choices.length].c;
        const p = EV.pick(s, c); s = p.state;
        got.push({ id: e.id, turn: s.turn, kind: s.last && s.last.kind, period: SUC.periodOf(s.turn).key, c });
        if (/^ev\.season\.p[a-z]{3}\d$/.test(e.id)) gain.push({ id: e.id, c, up: Object.values(s.stats).reduce((x, y) => x + y, 0) - sum0 });
      }
    }
    s = SUC.endTurn(s).state;
  }
  return { got, gain };
};
const moOf = (t) => { const p = SUC.periodOf(t); return p.key === 'debut' ? 7 + p.at : p.at; }; // 芯の monthOf と同じ(デビューは8〜12月)
const isP = (id) => /^ev\.season\.p[a-z]{3}\d$/.test(id);
const allP = new Set(); let pRuns = 0;
for (let i = 0; i < 16; i++) {
  const id = `playday-${i}`;
  const { got, gain } = playRun(id, () => 'play');
  const ps = got.filter(x => isP(x.id)); ps.forEach(x => allP.add(x.id)); pRuns += 1;
  ok(ps.every(x => x.kind === 'play'), `${id}: 遊ばなかったターンに決まった月の出来事が出た`);
  ok(ps.every(x => ['junior', 'middle', 'pro'].includes(x.period)), `${id}: デビュー・最後の期に決まった月の出来事が出た`);
  ok(new Set(ps.map(x => x.id)).size === ps.length, `${id}: 同じ育成で同じ決まった月の出来事が2回出た`);
  for (const x of ps) {
    const y = { junior: 1, middle: 2, pro: 3 }[x.period]; const mo = moOf(x.turn);
    ok(Number(Object.keys(PKEY).find(m => PKEY[m] === x.id.slice(10, 14))) === mo, `${id}: ${x.id} が ${mo}月に出た`);
    ok(x.id.endsWith(String(y)), `${id}: ${x.id} が ${x.period}(${y}年目)に出た`);
  }
  ok(ps.length >= 10, `${id}: 毎ターン遊んだのに、決まった月の出来事が少ない(${ps.length}/12)`);
  for (const gx of gain) ok(gx.up > 0, `${id}: ${gx.id} の選択肢 ${gx.c} で能力が上がらない(遊んでも損しない、にならない)`);
  const tr = playRun(`${id}-t`, () => 'train').got.filter(x => isP(x.id));
  ok(tr.length === 0, `${id}: 練習だけの育成で決まった月の出来事が出た(${tr.map(x => x.id).join(',')})`);
}
ok(allP.size === 12, `12通りが全部は出ない: ${allP.size}/12`);
// 遊んだ月が決まった月でないときは出ない(1月・3月などだけ遊ぶ)
{ const { got } = playRun('playday-off', (s) => ([2, 7, 10, 12].includes(moOf(s.turn)) ? 'train' : 'play')); const bad = got.filter(x => isP(x.id)); ok(bad.length === 0, `決まった月でない月に遊んだのに出た: ${bad.map(x => `${x.id}@${x.turn}`).join(',')}`); }
// 選択肢ごとの効果: どれも能力が上がる(練習1回ぶん前後)
for (const k of Object.values(PKEY)) for (const y of [1, 2, 3]) {
  const e = EV.BY_ID[`ev.season.${k}${y}`]; ok(!!e, `ev.season.${k}${y} が表に無い`); if (!e) continue;
  for (const c of ['a', 'b']) ok(e.ch[c] && e.ch[c].fx.some(f => f[0] === 'st' && f[2] > 0), `ev.season.${k}${y} ${c}: 能力が上がらない`);
}
// 現実の日付を変えても同じ
const pBase = JSON.stringify(playRun('playday-date', () => 'play').got);
for (const iso of ['2027-02-14T12:00:00+09:00', '2027-07-07T12:00:00+09:00']) ok(withDate(iso, () => JSON.stringify(playRun('playday-date', () => 'play').got)) === pBase, `現実の日付 ${iso} で決まった月の出来事が変わった`);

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

  // ---- ⑥ 衣装の絵の有無の表(社長「あつとソラシドはサンタ服ないよ」「ハロウィン服は結構ないやつ多い」) ----
  //   表は data/breeder.js の着替えから作る: サンタ服 = <助手>_santa_2026 で名前が「クリスマス」(あつ・そらしどは「探偵」) / ハロウィン = halloweenCostume('<助手>' …)
  const br = fs.readFileSync(path.join(ROOT, 'monster-hero', 'data', 'breeder.js'), 'utf8');
  const santaHas = ASSTS.filter(aid => { const m = new RegExp(`id: '${aid}_santa_2026'[\\s\\S]{0,120}?name: '([^']+)'`).exec(br); return m && m[1] === 'クリスマス'; });
  const hallHas = ASSTS.filter(aid => new RegExp(`halloweenCostume\\('${aid}'`).test(br));
  ok(santaHas.length >= 3 && hallHas.length >= 1, `着替えの表が読めない(サンタ ${santaHas.join(',')} / ハロウィン ${hallHas.join(',')})`);
  // 季節の出来事で着替える助手(56-monsuc-beta.jsx の MSX_SEASON_WEAR・2026-12-22 社長)が、着替えの絵の表と同じ。絵は全部の表情がそろっている
  const bt = fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', '56-monsuc-beta.jsx'), 'utf8');
  const wearOf = (k) => { const m = new RegExp(`  ${k}: Object\\.freeze\\(\\[([^\\]]*)\\]\\)`).exec(bt); return m ? [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]).sort() : []; };
  const xmasHas = ASSTS.filter(aid => new RegExp(`id: '${aid}_santa_2026'`).test(br)); // あつ・ソラシドは「探偵」(クリスマス柄の私服)
  ok(JSON.stringify(wearOf('santa')) === JSON.stringify(xmasHas.slice().sort()), `クリスマスに着替える助手 ${wearOf('santa')} が、着替えの表 ${xmasHas} と違う`);
  ok(JSON.stringify(wearOf('halloween')) === JSON.stringify(hallHas.slice().sort()), `ハロウィンに着替える助手 ${wearOf('halloween')} が、着替えの表 ${hallHas} と違う`);
  const prefix = { mua: 'myua' };
  for (const [dir, list] of [['santa', xmasHas], ['halloween', hallHas]]) for (const aid of list) for (const ex of ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited', 'sleep']) for (const sub of ['face/']) { // 立ち絵は monsuc-wear-browser-check.js が実際の画面で確かめる
    const f = path.join(ROOT, 'monster-hero', 'images', 'assistant', dir, `${sub}${prefix[aid] || aid}_${ex}.webp`); ok(fs.existsSync(f), `${aid}: 季節の服の絵 ${path.relative(ROOT, f)} が無い`);
  }
  { const c2 = vm.createContext({}); vm.runInContext(`${lineBlock(bt, 'msxSeasonOfEvent')}\nglobalThis.__f = msxSeasonOfEvent;`, c2); const f = c2.__f;
    for (const id of ['oct1', 'oct3', 'poct1', 'poct3']) ok(f(`ev.season.${id}`) === 'halloween', `${id} がハロウィンにならない`);
    for (const id of ['xmas1', 'xmas2', 'xmas3', 'pdec2']) ok(f(`ev.season.${id}`) === 'santa', `${id} がクリスマスにならない`);
    for (const id of ['jan1', 'jan2', 'jan3', 'finaljan']) ok(f(`ev.season.${id}`) === 'newyear', `${id} が正月の服にならない`);
    { const src = fs.readFileSync(path.join(ROOT, 'monster-hero', 'data', 'breeder.js'), 'utf8'), m = /NEWYEAR_COSTUME_EXPRESSIONS = [^\n]*?\[(\[[^\]]*\]|[^\]]*)\]/.exec(src); const has = [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1]).sort(); ok(JSON.stringify(wearOf('newyear')) === JSON.stringify(has), `正月に着替える助手 ${wearOf('newyear')} が、着替えの表 ${has} と違う`); }
    for (const id of ['dec1', 'dec2', 'dec3', 'pdec1', 'pdec3', 'aug1', 'apr1', 'apr2', 'apr3']) ok(f(`ev.season.${id}`) === '', `${id} で着替えてしまう`);
    const n = (k) => common.rows.find(r => r.id === `ev.season.${k}.narr1`); ok(/クリスマス/.test(n('pdec2').t) && !/クリスマス/.test(n('pdec1').t + n('pdec3').t), '12月に遊ぶ日の地の文が変わった(着替える出来事を見直す)'); }
  // 本文の前の会話(2026-12-22 社長「着替えの会話も足す」・56-monsuc-seasontalk.jsx): 全員に2通りずつ。服が無い助手は1行で服の話をしない。サンタ服ではない2人は「サンタ」と言わない
  for (const aid of ASSTS) for (const k of ['oct', 'xmas']) for (const v of ['a', 'b']) for (const bond of [1, 5, 12, 18]) {
    const e = E.event(`scn.${aid}.wear.${k}.${v}`, { aid, bond, mon: 'モッチー' }); const own = e.lines.filter(l => l.who === aid); const has = wearOf(k === 'oct' ? 'halloween' : 'santa').includes(aid); const tx = e.lines.map(l => l.t).join('');
    ok(has ? own.length === 2 && e.lines.length <= 4 : e.lines.length === 1 && own.length === 1, `${aid} ${k}.${v} 仲良し度${bond}: 会話の行の数 ${e.lines.length}`);
    ok(own.some(l => l.t.includes('モッチー')) || (!has && aid === 'dra'), `${aid} ${k}.${v}: モンスターへの声かけが無い`);
    ok(has || !/着替|服|衣装|帽子|仮装/.test(tx), `${aid} ${k}.${v}: 季節の服が無いのに服の話「${tx}」`);
    ok(!(k === 'xmas' && !santaHas.includes(aid)) || !/サンタ/.test(tx), `${aid} ${k}.${v}: サンタ服ではないのに「サンタ」と言う`);
  }
  // 衣装の絵が無い助手に、自分の服装を意味する台詞を言わせない(モンスターの仮装の話 {mon}・「どっち」は除く)
  const CLOTHES = /サンタ服|サンタ(さん)?の(服|帽子)|衣装|この服|着て|着る|着ても|着た|似合うかな|かぶって/;
  const SCRIPT_DIR = path.join(ROOT, 'docs', 'progress', 'player-raise', 'script');
  for (const f of fs.readdirSync(SCRIPT_DIR).filter(x => x.endsWith('.js') && x !== 'heads.js')) {
    const list = Object.values(require(path.join(SCRIPT_DIR, f))).find(Array.isArray) || [];
    for (const r of list) {
      const m = /^ev\.season\.(oct|xmas|p[a-z]{3})\d/.exec(r.id || ''); if (!m || !ASSTS.includes(r.who)) continue;
      const has = m[1] === 'xmas' ? santaHas.includes(r.who) : m[1] === 'oct' || m[1] === 'poct' ? hallHas.includes(r.who) : /^ev\.season\.pdec2/.test(r.id) ? santaHas.includes(r.who) : false;
      if (!has && CLOTHES.test(r.t) && !/\{mon\}|どっち|どちら/.test(r.t)) errors.push(`${r.id}: ${r.who} は${m[1] === 'xmas' ? 'サンタ服' : m[1] === 'oct' ? 'ハロウィンの衣装' : '衣装'}の絵で出ないのに、服装の台詞「${r.t}」`);
    }
  }
  if (errors.length) { console.error(`NG monsuc-xmas-season-check: ${errors.length}件`); errors.slice(0, 12).forEach(e => console.error(`  - ${e}`)); process.exit(1); }
  console.log(`OK monsuc-xmas-season-check: 12月はクリスマスか年の瀬の1つ(クリスマス ${xmasN}/${yearsN} 年)・現実の日付で変わらない・効き目はハロウィンと同じ・助手共通の来る子と呼び方 8×7組・決まった月の遊び 12通り(${allP.size})・衣装の表(サンタ ${santaHas.join('・')} / ハロウィン ${hallHas.join('・')})と出し方・台詞が合う`);
});
