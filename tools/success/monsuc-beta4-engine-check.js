#!/usr/bin/env node
// β4 の編成の上積みと、途中で保存した β1〜4 の育成の再開を確認する。
// node tools/success/monsuc-beta4-engine-check.js
'use strict';
const assert = require('node:assert/strict');
const { SUC } = require('./load').load();
const { playRun } = require('./monsuc-play-run');

const copy = x => JSON.parse(JSON.stringify(x));
const base = { id: 'beta4-fit', species: 'Golem', aid: 'mua' };
const beta3 = { assistFit: true, rankBeta3: true, uketsugu3: true, hpAssist3: true, aidSkill3: true, muaHalf: true };
const beta4 = { ...beta3, rankBeta4: true };
const apt = SUC.aptTop3(base.species);
const fit4 = { apt, rankBeta: 4 };
const other = SUC.KEYS.find(k => !apt.includes(k));

// 得意と合わない 999 超の能力は 999 で止め、その後で 250 超の分を半分にする。
for (const k of [apt[0], other]) {
  for (const v of [0, 249, 250, 251, 500, 501, 650, 999, 1000, 2501, 99999]) {
    const matched = v <= 999 ? v : k === other ? 999 : 999 + (v - 999) * 0.75;
    assert.equal(SUC.fitEff(v, k, null), v);
    assert.equal(SUC.fitEff(v, k, { apt }), matched);
    assert.equal(SUC.fitEff(v, k, fit4), Math.min(matched, 250) + Math.max(0, matched - 250) / 2);
  }
}

// ベースモンのみで始めると、どの種も版を除いて同じ。
for (const species of SUC.speciesList) {
  const old = SUC.newRun({ ...base, ...beta3, species });
  const next = SUC.newRun({ ...base, ...beta4, species });
  assert.deepEqual(next, { ...old, v: SUC.VERSION, rankBeta: 4 });
}

// 能力650を持つ1体だけを入れた場合。元の子の段・技・持っている効果は変えない。
const source = { kind: 'raised', species: 'Mocchi', stats: { life: 650 }, assists: [{ id: 'kaketsuke', n: 1 }] };
const inputs = { ...base, team: [source] };
const old = SUC.newRun({ ...inputs, ...beta3 });
const next = SUC.newRun({ ...inputs, ...beta4 });
assert.equal(old.v, 9);
assert.equal(next.v, 11);
assert.equal(next.team[0].stats.life, 650);
assert.equal(old.team[0].startAdd.v, 26);
assert.equal(next.team[0].startAdd.v, 18);
assert.equal(next.stats.life, old.stats.life - 8);
assert.equal(next.team[0].bonus.life, old.team[0].bonus.life - 5);
assert.deepEqual(next.team[0], { ...old.team[0], startAdd: next.team[0].startAdd, bonus: next.team[0].bonus });
assert.equal(old.cap.life, 999 + 130);
assert.equal(next.cap.life, 999 + 90);
assert.deepEqual(SUC.memberOf(source, fit4), next.team[0]);
assert.deepEqual(SUC.capOfTeam(next.team, fit4), next.cap);
// 育成を始める前の確認画面の見込み(2026-12-26): 画面が芯へ渡す fit を本物の式から取り出し、開始したときの「はじめに足す分」・上限と比べる。
//   前は版を渡しておらず、250 をこえる能力で実際より大きく出ていた(ちから800 で +32・上限 1,159 → 実際 +21・1,104)
{
  const START = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../monster-hero/src/parts/56-monhero-success-start.jsx'), 'utf8');
  const m = START.match(/const fitPrev = useMemo\(\(\) => (.+), \[SUC, species, debug\]\);/);
  assert.ok(m, '確認画面の fitPrev が見つからない');
  assert.match(START, /SUC\.memberOf\(src, fitPrev\)/); assert.match(START, /SUC\.capOfTeam\(members, fitPrev\)/);
  const fitOfScreen = (b4) => new Function('SUC', 'species', 'debug', 'msxBeta3Rel', 'msxBeta4Rel', 'msxDbgFitRead', `return ${m[1]};`)(SUC, base.species, false, () => true, () => b4, () => false);
  for (const [b4, ver] of [[true, beta4], [false, beta3]]) for (const k of SUC.KEYS) for (const v of [200, 249, 250, 251, 260, 500, 501, 650, 800, 999, 1000, 1500, 2500]) {
    const mon = { kind: 'raised', species: 'Mocchi', stats: { ...Object.fromEntries(SUC.KEYS.map(x => [x, 100])), [k]: v }, assists: [{ id: 'genkai', n: 1 }] };
    const fit = fitOfScreen(b4); const run = SUC.newRun({ ...base, ...ver, team: [mon] });
    const shown = run.team.map((x, i) => (i ? SUC.memberOf({ kind: 'base', species: x.species }, fit) : SUC.memberOf(mon, fit)));
    assert.deepEqual(shown.map(x => x.startAdd), run.team.map(x => x.startAdd), `${k} ${v}: 足す分の見込みが実際と違う`);
    assert.deepEqual(shown.map(x => x.bonus), run.team.map(x => x.bonus), `${k} ${v}: 伸びの見込みが実際と違う`);
    assert.deepEqual(SUC.capOfTeam(shown, fit), run.cap, `${k} ${v}: 上限の見込みが実際と違う`);
  }
}
for (const course of Object.keys(SUC.SHUGYO.courses)) {
  assert.equal(SUC.shugyoPartsOf(old, course).life.team[0].v, 13);
  assert.equal(SUC.shugyoPartsOf(next, course).life.team[0].v, 9);
  assert.equal(SUC.shugyoGainOf(next, course).life, SUC.shugyoGainOf(old, course).life - 4);
}

// 古い印や不正な値だけでは β4 にしない。矛盾のある記録は再保存の後も送信対象外。
for (const rankBeta4 of [false, null, 1, 'true']) {
  assert.deepEqual(SUC.newRun({ ...inputs, ...beta3, rankBeta4 }), old);
}
assert.equal(SUC.restore({ ...old, rankBeta: undefined }).rankBeta, 1);
assert.equal(SUC.restore({ ...old, v: 10 }).rankInvalid, 1);
assert.equal(SUC.restore({ ...old, v: undefined }).rankInvalid, undefined);
for (const broken of [{ afit: undefined }, { v: undefined }, { v: 9 }, { v: 10 }, { v: 11.5 }, { v: 1001 }]) {
  const fixed = SUC.restore(copy({ ...next, ...broken }));
  assert.equal(fixed.rankBeta, 4);
  assert.equal(fixed.rankInvalid, 1);
  assert.deepEqual(fixed.team, copy(next.team)); // 保存形式で比較。読み込んだ種族表の配列は別の VM に属する。
  assert.equal(SUC.restore(copy(fixed)).rankInvalid, 1);
}

// 同じ手で最後まで育成。決勝まで進むため試合は勝ちに固定し、保存・復帰の有無で比較する。
for (const version of [1, 2, 3, 4]) {
  const engine = { ...SUC, newRun(options) {
    const s = SUC.newRun({ ...options, ...(version === 4 ? beta4 : version === 3 ? beta3 : {}) });
    return version === 1 ? SUC.restore({ ...s, rankBeta: undefined }) : s;
  } };
  const cfg = { ...base, team: [source, { ...source, species: 'Pixie', stats: { life: 1350, pow: 1888 } }], fight: () => ({ won: true }) };
  const straight = playRun(engine, cfg);
  let resumed = 0;
  const replay = playRun(engine, { ...cfg, onTurn(s) {
    if (s.battle || s.turn % 5) return s;
    const back = SUC.restore(copy(s));
    assert.equal(back.rankBeta, version);
    assert.equal(back.rankInvalid, undefined);
    assert.deepEqual(back.team, s.team);
    assert.deepEqual(back.cap, s.cap);
    assert.deepEqual(SUC.shugyoGainOf(back, 'fire'), SUC.shugyoGainOf(s, 'fire'));
    resumed++;
    return back;
  } });
  assert.equal(resumed, 9);
  assert.equal(replay.s.turn, SUC.TOTAL_TURNS + 1);
  assert.equal(replay.s.rankBeta, version);
  assert.deepEqual(replay.s.stats, straight.s.stats);
  assert.deepEqual(replay.ev, straight.ev);
}
console.log('OK: β4 編成の上積み、ベースモン全種、β1〜4 の途中再開から引退評価まで');
