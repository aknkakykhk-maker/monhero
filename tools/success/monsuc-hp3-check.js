#!/usr/bin/env node
// モンサクの体力のアシスト β3 の試し(2026-12-04 社長「効果を弱めた全てある状態で8とか12にするのは？」→ ②実際の育成の平均で −8 の版)の見張り。
//   node tools/success/monsuc-hp3-check.js
// 1. 切(既定)のとき、前の芯(この仕組みを入れる前の main)と同じ種・同じ手で育てて、終わりの状態・評価が1点も違わない(体力のアシストを持つ編成も含む)
// 2. 切のとき、育成に hp3 の項目が無い。true 以外を渡しても切のまま
// 3. 入のとき: 💧トレ後回復・🩹体力消費ダウンの効き目は ×0.28・1体ずつ足す(上限で止まらない)・足してから1回だけ丸める・見通しの体力にトレ後回復が入る
// 4. 入の育成を保存して読み直しても(restore)、hp3 はそのまま
// 5. ゲーム側: 入はデバッグの入口だけ・ランキングへ送らない
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const { playRun, K, withoutNewLeagueClocks } = require('./monsuc-play-run');

const BASE_COMMIT = 'b5768463a'; // 比べる元の main。12/06 の bb5169b7 から、2026-12-09 の甘え・恐れの釣り合い(r1209-003・#9369 で甘え・恐れの数を意図して変えた)のあとへ進めた。#9369 は squash せずに入れるので、このコミットは main に残る
let ng = 0; const ok = (c, m) => { if (!c) { ng += 1; console.log(`  NG ${m}`); } };
const DEPS = loadDeps();
delete require.cache[CORE];
const NEW = require(CORE).create(depsFor(DEPS));
let OLD = null;
try {
  const src = execFileSync('git', ['show', `${BASE_COMMIT}:monster-hero/data/monhero-success.js`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
  const f = path.join(fs.mkdtempSync(path.join(process.env.SCRATCH || os.tmpdir(), 'monsuc-hp3-')), 'old-core.js');
  fs.writeFileSync(f, src); OLD = require(f).create(depsFor(DEPS));
} catch (e) { console.log(`  (前の芯 ${BASE_COMMIT} が git から引けないので、新旧の突き合わせは飛ばす)`); }

const SP = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'];
const mon = (sp, as) => ({ kind: 'raised', species: sp, name: sp, stats: Object.fromEntries(K.map(k => [k, 600])), lv: 30, loy: 85, pop: 70, techs: [], assists: as.map(([id, n]) => ({ id, lv: n, n })) });
const HPT = Array(6).fill([['kaifuku', 10], ['itawari', 25]]).map((as, i) => mon(SP[i], as));
const TEAMS = { none: [], hp: HPT, kf2: [mon(SP[0], [['kaifuku', 10]]), mon(SP[1], [['kaifuku', 10]])] };

// 1・2
if (OLD) Object.entries(TEAMS).forEach(([tk, team], ti) => ['mua', 'kiki'].forEach((aid, ai) => {
  const o = { id: `hp3-${tk}-${aid}`, species: 'Mocchi', aid, team, seed: 5 + ti * 3 + ai };
  const a = playRun(OLD, o); const b = playRun(NEW, o);
  ok(JSON.stringify(a.s) === JSON.stringify(withoutNewLeagueClocks(b.s)) && JSON.stringify(a.ev) === JSON.stringify(b.ev), `切の育成が前の芯と違う(${tk}・${aid})`);
}));
[undefined, 1, 'true', 0, null, false].forEach((v) => { const s = NEW.newRun({ id: 'x', species: 'Mocchi', aid: 'mua', team: HPT, hpAssist3: v }); ok(!('hp3' in s), `hpAssist3=${JSON.stringify(v)} で hp3 が付いた`); });

// 3: 札に来た子を決めて1回トレーニングし、体力の差を式と見通しで突き合わせる
const one = (team, members, aid = 'mua') => {
  let s = NEW.newRun({ id: 'hp3-one', species: 'Mocchi', aid, team, hpAssist3: true });
  ok(s.hp3 === 1, '入の育成に hp3 が無い');
  s.hp = 60; s.hpMax = 100;
  const out = [];
  for (let t = 0; t < 40 && out.length < 3; t++) { // 来た子の数が members の札を探す(乱数で顔ぶれが決まる)
    const vw = NEW.peek(s);
    const key = Object.keys(vw.cards).find(k => k.startsWith('train:') && vw.cards[k].members.length === members);
    if (key) {
      const st = key.slice(6); const c = vw.cards[key];
      const pv = NEW.preview(s, { kind: 'train', stat: st });
      const x = NEW.act(s, { kind: 'train', stat: st });
      if (x.out.ok && ['ok', 'great', 'fail'].includes(x.out.result)) {
        const kf = c.members.reduce((a, i) => a + (team[i] && team[i].assists.some(y => y.id === 'kaifuku') ? 10 * 0.28 : 0), 0);
        const it = c.members.reduce((a, i) => a + (team[i] && team[i].assists.some(y => y.id === 'itawari') ? 0.25 * 0.28 : 0), 0);
        const want = Math.round(60 - 16 * (1 - it) * (aid === 'kiki' ? 0.85 : 1) + kf);
        out.push({ got: x.state.hp, want, pv: pv.hp, pvWant: Math.round(16 * (1 - it) * (aid === 'kiki' ? 0.85 : 1) - kf) });
      }
    }
    s = NEW.endTurn({ ...s, acted: true }).state; s.hp = 60; s.hpMax = 100;
  }
  return out;
};
[[HPT, 1], [HPT, 2], [HPT, 3], [HPT, 2, 'kiki']].forEach(([team, n, aid]) => {
  const r = one(team, n, aid);
  ok(r.length > 0, `来た子 ${n}体の札が見つからない`);
  r.forEach((x) => { ok(x.got === x.want, `来た子 ${n}体(${aid || 'mua'}): 体力 ${x.got}(式では ${x.want})`); ok(x.pv === x.pvWant, `来た子 ${n}体: 見通しの体力 ${x.pv}(式では ${x.pvWant}・トレ後回復が入っていない)`); });
  if (r[0]) console.log(`  入・来た子 ${n}体${aid ? '(きき)' : ''}: 1回の体力 ${r[0].got - 60}・見通し −${r[0].pv}`);
});

// 4
{ let s = NEW.newRun({ id: 'hp3-r', species: 'Mocchi', aid: 'mua', team: HPT, hpAssist3: true }); const back = NEW.restore(JSON.parse(JSON.stringify(s))); ok(back && back.hp3 === 1, '読み直すと hp3 が消える'); }

// 5
const read = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', f), 'utf8');
const main = read('56-monhero-success-main.jsx');
ok(/const b3 = typeof msxBeta3Rel === 'function' && msxBeta3Rel\(\);/.test(main) && /const hp3On = b3 \|\| \(!!debug && msxDbgHp3Read\(\)\)/.test(main), '入が β3 の公開の印かデバッグの入口だけになっていない');
ok(/if \(run\.hp3 !== undefined\) return null;/.test(read('56-monsuc-rank.jsx')), 'hp3 の育成をランキングへ送らない印が無い');

console.log(ng ? `NG ${ng}件` : 'OK: 体力のアシスト β3 の試し(切は前と同じ・入は ×0.28・1体ずつ足す・見通しに回復)');
process.exit(ng ? 1 : 0);
