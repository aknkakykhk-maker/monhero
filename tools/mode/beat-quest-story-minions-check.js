#!/usr/bin/env node
// ビートクエストの道中の敵が、話ごとの表(BEAT_QUEST_STORY_MINIONS・社長 r1223-458)のとおりに出るかを、本体の式で確かめる(ブラウザは使わない)
'use strict';
const { Q } = require('./beat-quest-measure.js');
let failed = 0; const check = (name, ok, d = '') => { if (!ok) failed += 1; console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); };
const T = Q.BEAT_QUEST_STORY_MINIONS, plan = (no, sps, seed) => Q.beatQuestRunPlan({ party: { members: sps.map((sp) => ({ sp, exp: 0 })) }, boss: Q.beatQuestStoryBossOf(no), seed });
const parties = [['Pixie'], ['Pixie', 'Tiger', 'Suezo'], ['Mocchi', 'Plant', 'Ham'], ['Ghost', 'Monol', 'Golem']];
const out = [], same = [], second = [], broken = [], unseen = [];
for (let no = 1; no <= 10; no++) {
  if (!T[no]) { broken.push(`第${no}話の行が無い`); continue; }
  const seen = new Set();
  for (const sps of parties) for (let seed = 1; seed <= 60; seed++) {
    const f = plan(no, sps, seed), left = T[no].sps.filter((sp) => !sps.includes(sp)), ok = left.length ? left : ['BqNoise'];
    if (f.length !== 3 || f[2].kind !== 'boss' || f.some((x) => !(x.hp > 0) || !(x.atk > 0) || !x.name || !x.songId)) broken.push(`${no}/${seed}`);
    for (const x of f.slice(0, 2)) { if (x.kind !== 'mimic') { seen.add(x.sp); if (!ok.includes(x.sp)) out.push(`${no}:${x.sp}`); } if (sps.includes(x.sp)) same.push(`${no}:${x.sp}`); }
    if (T[no].second && f[1].kind !== T[no].second) second.push(`${no}:${f[1].kind}`);
    if (JSON.stringify(f) !== JSON.stringify(plan(no, sps, seed))) broken.push(`${no}/${seed} 同じ種で違う`);
  }
  for (const sp of T[no].sps) if (!seen.has(sp)) unseen.push(`${no}:${sp}`);
}
check('第1〜10話の手下は、表の種族だけから出る', !out.length, [...new Set(out)].join(' '));
check('表の種族は、どれも実際に出る', !unseen.length, unseen.join(' '));
check('自分の隊にいる種族は、手下に出ない', !same.length, [...new Set(same)].join(' '));
check('2戦目の種類を決めた話(第8話のミミック)は、いつもその種類', !second.length && T[8].second === 'mimic', [...new Set(second)].join(' '));
check('3戦の形・ライフ・攻撃・名前・曲がそろい、同じ種なら同じ顔ぶれ', !broken.length, broken.slice(0, 5).join(' '));
const wide = new Set(); for (let seed = 1; seed <= 80; seed++) wide.add(plan(11, parties[1], seed)[0].sp);
check('表に無い話(第11話)は、今までどおり全種族から', Q.beatQuestStoryMinionPool(11) === null && wide.size > 8, `${wide.size}種`);
console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
