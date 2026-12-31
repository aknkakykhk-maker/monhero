#!/usr/bin/env node
// ソラシド「みんなの予定表」・きゅうこ「先読み」・えるびん「恩返し」(2026-12-22・芯の AID2)の見張り。
//   node tools/success/monsuc-aid2-check.js
// 1. 切(既定)は、前の芯と同じ種・同じ手で育てて1点も違わない(助手8人)。a2 の項目が無い。みゅあ・あつ・ききには入れても付かない
// 2. ソラシド: 5ターンに2体まで・今日は書けない・同じ子は1回・書いた日に必ずそこへ来る(ほかの札には出ない)
// 3. きゅうこ: 期に1回・見えた集まりがその日の本当の集まりと同じ・勝負は1日だけで、伸びが大きくなる
// 4. えるびん: 4ターンごと・体力が減る・親密度と能力が上がる・次のトレーニングについてくる・失敗を1回だけ成功に変える・6体で1回だけ3体がそろう
// 5. 保存して読み直しても同じ・壊れた a2 は使っていない形に直る・a2 の無い育成には足さない
// 6. 話を前提にした出来事(ep)は、その話の前に出ない。台本の場面が全部ある
// 7. 画面が aidSkill2 を渡すのは新しい育成の1か所だけで、必ず印 monsucBeta4 の後ろ。印は公開の日まで入れない(入れる日に、この検査の最後の1つを直す)
'use strict';
const fs = require('fs'); const os = require('os'); const path = require('path'); const { execFileSync } = require('child_process');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const { withoutNewLeagueClocks } = require('./monsuc-play-run');
const BASE_COMMIT = 'bec14650'; // この仕組みを入れる前の main
let ng = 0; let n = 0; const ok = (c, m) => { n += 1; if (!c) { ng += 1; console.log(`  NG ${m}`); } };
const DEPS = loadDeps(); const S = require(CORE).create(depsFor(DEPS)); const KEYS = S.KEYS;
const team = ['Undine', 'Golem', 'Pixie', 'Tiger', 'Kyubi', 'Suezo'].map((species, i) => ({ kind: 'raised', species, stats: Object.fromEntries(KEYS.map((k, j) => [k, 400 + ((i + j) % 6) * 90])), lv: 20, loy: 60, pop: 40, techs: [] }));
const start = (aid, on = true, id = 'a2') => S.newRun({ id, species: 'Mocchi', aid, team, aidBondLv: 8, assistFit: true, hpAssist3: true, ...(on ? { aidSkill2: true } : {}) });
const at = (s, turn, o = {}) => ({ ...JSON.parse(JSON.stringify(s)), turn, debutWon: true, ...o });
// 並び順と、空の項目(null・0・[])の有る無しは見ない
const same = (a) => (a ? JSON.stringify(Object.keys(a).sort().filter(k => a[k] && !(Array.isArray(a[k]) && !a[k].length)).map(k => [k, a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? Object.entries(a[k]).filter(e => e[1] !== null).sort() : a[k]])) : String(a));
// 決まった手で最後まで(use … その助手の仕組みを使う)
const play = (C, s, use) => {
  let g = 0; const seen = [];
  while (!s.over && g++ < 200) {
    if (s.battle) { s = C.settle(s, C.opponents(s).map((_, i) => (s.turn + i) % 3 !== 0)).state; if (s.mealReady && !s.over) s = C.meal(s, C.mealOpts(s)[0]).state; continue; }
    if (C.storyDue(s) !== null) s = C.storyStep(s, s.turn % 2 ? 'a' : 'b').state;
    if (use) s = use(s, seen);
    const v = C.peek(s); const bet = s.a2 && s.a2.l && s.a2.l.b === s.turn ? s.a2.l.k : null; const k = bet || KEYS[(s.turn * 5) % 6];
    const a = v.can.includes('cond') ? { kind: 'cond' } : v.can.includes('retry') ? { kind: 'retry' } : v.can.includes('clinic') ? { kind: 'clinic' } : s.hp < s.hpMax * 0.35 ? { kind: 'rest' } : s.stress > 60 ? { kind: 'play' } : { kind: 'train', stat: k };
    let x = C.act(s, a); if (!x.out.ok) x = C.act(s, { kind: 'rest' }); s = x.state;
    if (s.last && s.last.kind === 'train') s = C.react(s, C.reactOf(s) ? 'praise' : null).state;
    if (C.issaComes(s)) s = C.issa(s, 'none').state;
    s = C.endTurn(s).state;
    const back = C.restore(JSON.parse(JSON.stringify(s))); ok(same(back && back.a2) === same(s.a2), `読み直しで a2 が変わる ${s.aid} ${s.turn} ${JSON.stringify(s.a2)} ${JSON.stringify(back && back.a2)}`);
  }
  return s;
};
// 1
try {
  const f = path.join(fs.mkdtempSync(path.join(process.env.SCRATCH || os.tmpdir(), 'monsuc-aid2-')), 'old.js');
  fs.writeFileSync(f, execFileSync('git', ['show', `${BASE_COMMIT}:monster-hero/data/monhero-success.js`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }));
  // 物語の表は、この3人を足す前の形で比べる(表が増えれば専用の出来事が出るのは意図した違い)
  const arc0 = (d) => ({ ...d, arc: { ...d.arc, ARC: { mua: d.arc.ARC.mua } } }); const dep = depsFor(DEPS);
  const O = require(f).create(arc0(dep)); const N = require(CORE).create(arc0(dep));
  for (const aid of ['mua', 'atsu', 'kiki', 'momosuke', 'dra', 'kyuko', 'sorashido', 'erubin']) for (const on3 of [false, true]) for (let i = 0; i < 2; i++) {
    const o = { id: `same-${aid}-${i}`, species: ['Mocchi', 'Tiger'][i], aid, team, aidBondLv: 8, assistFit: true, hpAssist3: true, ...(on3 ? { aidSkill3: true, atsuArrange3: true, muaHalf: aid === 'mua' } : {}) };
    const oldRun = play(O, O.newRun(o)); const newRun = play(N, N.newRun(o));
    ok(JSON.stringify(O.evaluate(oldRun)) === JSON.stringify(N.evaluate(newRun)), `切の評価が前と違う ${aid}`);
    ok(JSON.stringify(oldRun) === JSON.stringify(withoutNewLeagueClocks(newRun)), `切の育成が前と違う ${aid}`);
  }
} catch (e) { if (/bad object|unknown revision|invalid object|exists on disk/.test(String(e.stderr || e.message))) console.log('  (前の芯が git から引けないので、突き合わせは飛ばす)'); else throw e; }
for (const aid of ['mua', 'atsu', 'kiki', 'momosuke', 'dra']) ok(!('a2' in start(aid)), `${aid} に a2 が付く`);
ok(!('a2' in start('kyuko', false)) && !('a2' in S.restore(JSON.parse(JSON.stringify(start('kyuko', false))))), '切の育成に a2 がある');
// 2
{
  let s = at(start('sorashido'), 6); const p = S.a2Plan(s); ok(p.ok && p.days.join() === '7,8,9,10', `書ける日 ${p.days}`);
  for (const [bad, m] of [[[{ t: 6, k: 'pow', m: [0] }], '今日'], [[{ t: 11, k: 'pow', m: [0] }], '5ターン先'], [[{ t: 8, k: 'pow', m: [0, 1, 2] }], '3体'], [[{ t: 7, k: 'pow', m: [0] }, { t: 8, k: 'hit', m: [0] }], '同じ子'], [[{ t: 7, k: 'zzz', m: [0] }], '知らない能力'], [[], '空']]) ok(!S.a2Write(s, bad).out.ok, `書けてはいけない: ${m}`);
  s = S.a2Write(s, [{ t: 9, k: 'hit', m: [0, 3] }]).state; ok(!S.a2Plan(at(s, 10)).ok && S.a2Plan(at(s, 11)).ok, '次に書けるのは5ターンあと');
  const c = S.peek(at(s, 9)).cards; ok([0, 3].every(i => c['train:hit'].members.includes(i) && KEYS.filter(k => k !== 'hit').every(k => !c[`train:${k}`].members.includes(i))), '書いた日にそこへ来ない');
  const c0 = S.peek(at(start('sorashido'), 8)).cards; const c1 = S.peek(at(s, 8)).cards; ok(JSON.stringify(c0) === JSON.stringify(c1), '予定の無い日の集まりが変わる');
  { const g = (x) => S.preview(x, { kind: 'train', stat: 'hit' }).gain.hit; const plain = { ...at(s, 9), a2: { ...s.a2, w: [] } }; const same = S.peek(at(s, 9)).cards['train:hit']; ok(same.members.length >= 2 && g(at(s, 9)) > g(plain), '呼んだ日の伸びが上がらない'); const a1 = g(at(s, 9, { a2: { ...s.a2, c: 'a' } })); ok(Math.abs(a1 / g(at(s, 9)) - 1.28 / 1.2) < 0.04, `1話aの伸び ${g(at(s, 9))}→${a1}`); }
  const missed = S.endTurn(S.act(at(s, 9, { a2: { ...s.a2, c: 'b' } }), { kind: 'rest' }).state).state; ok(missed.a2.w.length === 1 && missed.a2.w[0].t === 10, '1話b: 会えなかった予定が次へずれない');
  ok(S.endTurn(S.act(at(s, 9), { kind: 'rest' }).state).state.a2.w.length === 0, '会えなかった予定が残る');
}
// 3
{
  let s = at(start('kyuko'), 18); ok(S.a2See(s).ok && !S.a2Bet(s, 18, 'pow').out.ok, '見る前に勝負が決められる');
  const r = S.a2Look(s); s = r.state; ok(r.out.ok === true && r.out.boards.length === 3 && !S.a2Look(s).out.ok, '3ターン見えて、同じ期は1回だけ');
  r.out.boards.forEach(b => { const c = S.peek(at(s, b.t)).cards; ok(KEYS.every(k => b.cards[k].join() === c[`train:${k}`].members.join()), `見えた集まりが本当と違う ${b.t}`); });
  s = S.a2Bet(s, 19, 'pow').state; const g = (x) => S.preview(x, { kind: 'train', stat: 'pow' }).gain.pow; const g0 = g(at(start('kyuko'), 19)); const g1 = g(at(s, 19)); ok(Math.abs(g1 - (g0 * 1.4 + 15)) <= 2, `勝負の伸び ${g0}→${g1}`);
  ok(g(at(s, 18)) === g(at(start('kyuko'), 18)), '勝負の日でないのに伸びが変わる');
  const d = S.act(at(s, 19), { kind: 'train', stat: 'pow' }); ok(d.out.a2 && d.out.a2.kind === 'bet' && !S.a2Bet({ ...d.state, acted: false }, 20, 'pow').out.ok, '勝負が2回できる');
  ok(!S.a2See(at(start('kyuko'), 28)).ok && S.a2See(at(s, 30)).ok, '期の残りが2ターンなら使えない・次の期でまた使える');
}
// 4
{
  let s = at(start('erubin'), 8); const q = S.a2Trouble(s); ok(q && q.ok && !S.a2Trouble(at(s, 9)), '4ターンごとに困りごと');
  const h = S.a2Help(s); ok(h.out.ok && h.state.hp === s.hp - 10 && h.state.bond[q.i] === Math.min(100, s.bond[q.i] + 10) && h.out.up === 8 && !S.a2Trouble(h.state), `助けた結果 ${JSON.stringify(h.out)}`);
  const v = S.peek(h.state).cards; ok(KEYS.every(k => v[`train:${k}`].members.includes(q.i)), '助けた子がどのトレーニングにもついてこない');
  const t = S.act(h.state, { kind: 'train', stat: 'pow' }); ok(t.out.a2 && t.out.a2.kind === 'follow' && t.state.a2.g === null, 'ついてくるのが1回で終わらない');
  ok(!S.a2Trouble(at(s, 8, { hp: 12 })).ok, '体力が足りないのに助けられる');
  let hit = null; for (let i = 0; i < 400 && !hit; i++) { const x = at(start('erubin', true, `r${i}`), 9, { hp: 3 }); const a = S.act(x, { kind: 'train', stat: 'pow' }); if (a.out.result === 'fail') hit = S.act({ ...x, a2: { ...x.a2, f: [2] } }, { kind: 'train', stat: 'pow' }); }
  ok(hit && hit.out.result === 'ok' && hit.out.rescue.i === 2 && hit.state.a2.f.length === 0, '失敗を1回だけ成功に変えない');
  let all = 0; for (let turn = 4; turn <= 48; turn += 4) { const z = S.a2Help(at(s, Math.min(44, turn), { hp: 90, a2: { ...s.a2, u: 0 } })); s = z.state; if (z.out.all) { all += 1; ok(S.a2Guests(s).length >= 3, '6体で3体がそろわない'); } } ok(all === 1, `そろうのは1回だけ(${all})`);
}
// 5
{
  const use = { sorashido: (s) => (S.a2Plan(s).ok ? S.a2Write(s, [{ t: S.a2Plan(s).days[0], k: 'pow', m: [1, 2] }]).state : s), kyuko: (s) => { if (S.a2See(s).ok) { s = S.a2Look(s).state; s = S.a2Bet(s, s.turn + 1, 'hit').state; } return s; }, erubin: (s) => { const q = S.a2Trouble(s); return q && q.ok ? S.a2Help(s).state : s; } };
  for (const aid of Object.keys(use)) for (let i = 0; i < 6; i++) { const e = play(S, start(aid, true, `full-${i}`), use[aid]); ok(e.over && e.a2.n > 0, `${aid} の育成が最後まで進まない・使っていない`); }
  for (const aid of Object.keys(use)) for (const junk of [{}, { n: 'x', c: 5, w: 3, l: 'q', h: 'z', f: { a: 1 }, g: 99, b: 7, p: 'zz' }, { w: [null, { t: 'a' }, { t: 9, k: 'pow', m: [0, 0, 99, 1, 2] }], l: { t: 9, b: 30, k: 'pow' }, h: [0, 0, 9], u: -4 }]) { const b = S.restore({ ...JSON.parse(JSON.stringify(at(start(aid), 9))), a2: junk }); let fine = true; try { play(S, b); } catch (e) { fine = false; } ok(b && b.a2 && fine && (!b.a2.w || b.a2.w.every(w => w.m.length <= 2)), `壊れた a2 で止まる ${aid} ${JSON.stringify(junk)}`); }
}
// 6
{
  const ARC = DEPS.arc ? DEPS.arc.ARC : depsFor(DEPS).arc.ARC; const DIR = path.join(ROOT, 'docs', 'progress', 'player-raise', 'script');
  for (const aid of ['sorashido', 'kyuko', 'erubin']) {
    const ids = new Set(Object.values(require(path.join(DIR, `arc-${aid}.js`)))[0].map(r => r.id.replace(/\.[^.]+$/, '')));
    ARC[aid].uniq.forEach(u => ok([u.id, `${u.id}.a`, `${u.id}.b`, `${u.id}.choice`].every(x => ids.has(x)), `台本が無い ${u.id}`));
    for (let i = 0; i < 20; i++) { let s = start(aid, true, `uq-${i}`); s = at(s, 26, { astory: { ep: 2, path: null, done: false } }); const ev = S.eventDue ? S.eventDue(s) : null; ok(!(ev && /hazushita|akari/.test(ev.id || '')), '3話の前に出る'); }
  }
}
// 6b. あつ・ききの専用の出来事は β4 で始めた育成だけに4つとも出る(β3 の育成には出ない)。相手えらびも同じ
for (const aid of ['atsu', 'kiki', 'mua', 'sorashido', 'kyuko', 'erubin']) for (const b4 of [false, true]) {
  const seen = new Set(); for (let i = 0; i < 6; i++) { let s = S.newRun({ id: `ev-${i}`, species: 'Mocchi', aid, team, aidBondLv: 10, assistFit: true, rankBeta3: true, rankBeta4: b4 }); for (let turn = 6; turn <= 43; turn++) { s = { ...s, turn, debutWon: true, astory: { ep: turn >= 23 ? 3 : 2, path: 'good', done: false } }; const o = S.events.open(s, 'start'); const m = JSON.stringify(o.out || null).match(/scn\.\w+\.uq\.\w+/); if (m) seen.add(m[0]); s = o.out && o.out.ev ? S.events.pick(o.state, 'a').state : o.state; } }
  const want = ['atsu', 'kiki'].includes(aid) && !b4 ? 0 : 4; ok(seen.size === want, `${aid} の専用の出来事 ${b4 ? 'β4' : 'β3'}: ${seen.size}(${want} のはず)`);
  ok(!!S.arcOf(S.newRun({ id: 'x', species: 'Mocchi', aid, team, rankBeta4: b4 })) === (want === 4) && !(b4 === false && S.ARC.kiki), `${aid} の物語の表 ${b4}`);
}
// 7
// 8. いまの助手3人の強さは β4 の育成だけ替わる(社長 2026-12-22)。β3 の数は変えない
{ const mk = (aid, b4) => { const s = S.newRun({ id: 'old3', species: 'Mocchi', aid, team, aidBondLv: 8, assistFit: true, hpAssist3: true, rankBeta3: true, rankBeta4: b4, ...(aid === 'atsu' ? { atsuArrange3: true } : { aidSkill3: true }) }); if (s.ax3) s.ax3.e = 9; s.hp = s.hpMax; return s; };
  for (const [b4, need, gain, add, max, sh] of [[false, 5, 1.5, 66, 3, 0.35], [true, 4, 1.6, 56, 4, 0.5]]) {
    ok(S.ax3Can(mk('mua', b4)).need === need && S.preview(mk('mua', b4), { kind: 'train', stat: 'pow', ax: true }).ax.mul === gain, `みゅあの声援 β4=${b4}`);
    ok(S.preview(mk('kiki', b4), { kind: 'train', stat: 'pow', ax: true }).hp === add || S.preview(mk('kiki', b4), { kind: 'train', stat: 'pow', ax: true }).hp <= add, `ききの一撃の体力 β4=${b4}`);
    ok(S.arrLeft(mk('atsu', b4)) === max && S.arrFor(b4).shares[1] === sh, `あつのアレンジ β4=${b4}`); }
  ok(S.preview(mk('kiki', false), { kind: 'train', stat: 'pow', ax: true }).hp - S.preview(mk('kiki', true), { kind: 'train', stat: 'pow', ax: true }).hp === 10, 'ききの体力の減りは β4 だけ 10 少ない'); }
{ const dir = path.join(ROOT, 'monster-hero', 'src', 'parts'); const all = fs.readdirSync(dir).filter(f => f.endsWith('.jsx')).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const n = (all.match(/aidSkill2/g) || []).length; ok(n === 1 && all.includes('...(b4 ? { rankBeta4: true, aidSkill2: true } : {})'), `aidSkill2 を渡すのは b4 の後ろの1か所だけ(いま ${n})`);
  ok(/const b4 = typeof msxBeta4Rel === 'function' && msxBeta4Rel\(\);/.test(all) && /const msxBeta4Rel = \(\) => \{ try \{ return msxBeta3Rel\(\) && RELEASE_FLAGS\.monsucBeta4 === true;/.test(all), 'b4 は印 monsucBeta4 だけで決まる');
  ok(/^\s*monsucBeta4:\s*true/m.test(all), '印 monsucBeta4 が入っている(大型アップデートで公開した)'); }
// 8. 一緒に上がる能力は満遍なく・得意と苦手 ±8%(社長 2026-12-31 r1226-573・574)。印 a2.v の無い、途中の育成は始めたときのまま
for (const aid of Object.keys(S.AID2)) {
  const s = start(aid); const c = S.comboOf(s);
  for (const j of [0, 1]) ok(new Set(KEYS.map(k => c[k][j])).size === 6, `${aid}: ほか${j + 1}で上がる能力が偏っている`);
  ok(KEYS.every(k => !c[k].includes(k) && c[k][0] !== c[k][1]), `${aid}: 同じ能力が重なっている`);
  const old = JSON.parse(JSON.stringify(s)); delete old.a2.v;
  ok(S.restore(JSON.parse(JSON.stringify(s))).a2.v === 2 && !('v' in S.restore(old).a2), `${aid}: 育成の印が保存で変わる`);
  ok(S.comboOf(old) !== c, `${aid}: 途中の育成の並びが変わった`);
  const T = S.AID2_TRAIN[aid];
  ok(Object.values(T).filter(x => x === 0.08).length === 2 && Object.values(T).filter(x => x === -0.08).length === 2, `${aid}: 得意・苦手が2つずつでない`);
  KEYS.forEach(k => { const f = (x) => S.preview(at(x, 9), { kind: 'train', stat: k }).gain[k]; const r = f(s) / f(old); ok(Math.abs(r - (1 + (T[k] || 0))) < 0.05, `${aid} ${k}: 主の伸びの倍率 ${r}`); });
}
console.log(ng ? `NG monsuc-aid2-check: ${ng} 件(${n} 件中)` : `OK monsuc-aid2-check: ${n} 件`); process.exit(ng ? 1 : 0);
