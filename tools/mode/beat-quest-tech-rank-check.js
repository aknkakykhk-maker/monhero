#!/usr/bin/env node
// ビートクエスト: もともとの技の名前が、もともとの技ランクの列に有るか(社長 r1226-785・788)。計算だけ・保存なし
//   ランクの正本は beat-quest-tech-rank.js。ランク5の名前は技ランク5のために取っておくので、技の表(1〜4)に有れば赤。31体ぜんぶを見る(28体の名前のほかの決まりは beat-quest-arm-all-check.js)
//   node tools/mode/beat-quest-tech-rank-check.js
'use strict';
process.env.BQ_ALL31 = '1'; // 印が切の28体の表も読む
const { Q } = require('./beat-quest-measure'), { rankOf } = require('./beat-quest-tech-rank');
const SPS = Object.keys(Q.BEAT_QUEST_ARM_TRIAL), bad = [], twice = []; let fit = 0;
for (const sp of SPS) {
  const rk = rankOf(sp), seen = new Set(Q.beatQuestOwnTechs(sp).map((t) => t.name));
  for (const [key, row] of Object.entries(Q.BEAT_QUEST_ARM_TRIAL[sp])) row.slice(2).forEach(([name], i) => {
    const r = rk.get(name); if (r === i + 1) fit++; else if (r) bad.push(`${sp} ${key} 「${name}」はもともとランク${r}・表ではランク${i + 1}`);
    if (seen.has(name)) twice.push(`${sp} ${name}`); seen.add(name);
  });
}
// わざと1つ間違えて、見つけられるかも見る
const probe = rankOf('Mocchi').get('超モッチ砲') === 5 && rankOf('Suezo').get('テレパシー') === 2;
const ok = (name, list) => console.log(`${list.length ? 'NG' : 'OK'} ${name}${list.length ? `\n   ${list.join('\n   ')}` : ''}`);
ok(`もともとの技が、もともとのランクの列に有る(${SPS.length}体・${fit}個)`, bad); ok('1体の中で同じ名前を2回使わない', twice); ok('ランクの正本を読めている', probe && fit >= 380 && SPS.length === 31 ? [] : ['読めていない']);
process.exit(bad.length || twice.length || !probe || fit < 380 || SPS.length !== 31 ? 1 : 0);
