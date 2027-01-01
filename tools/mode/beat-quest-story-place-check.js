#!/usr/bin/env node
// ビートクエストのお話と戦いの場所がそろっているかを、文字だけで確かめる(ブラウザは使わない)。2026-12-24 の通しの点検で見つけた2つ:
//   1. 勝った後のお話の頭に背景が無く、暗い幕だけで流れていた(第1〜3章の多くの話)
//   2. 第1章の戦いが、城の地下も洞くつも、全部同じ草原の絵だった
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let failed = 0; const check = (name, ok, d = '') => { if (!ok) failed += 1; console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); };
const box = { console, localStorage: { getItem: () => null } }; box.window = box; box.globalThis = box; vm.createContext(box);
vm.runInContext(`${read('monster-hero/data/assistants.js')};globalThis.__lines = beatQuestStoryLines;`, box);
const lines = box.__lines, art = new Set([...read('monster-hero/data/breeder.js').matchAll(/^\s+(bq\w*):\s*STORY_BG_/gm)].map((m) => m[1]));
const bare = [], moved = [], bareMid = [];
for (let no = 1; no <= 120; no++) {
  const end = lines(no, 'end'), start = [...lines(no, 'start'), ...lines(no, 'mid'), ...lines(no, 'boss')]; if (!end.length) continue;
  if (!end[0].bg) bare.push(no);
  // 戦いの間に流す分(mid)がある話は、mid とボスの前も別に流れる
  const mid = lines(no, 'mid'), boss = lines(no, 'boss'); if (mid.length) { if (!mid[0].bg) bareMid.push(`${no}:mid`); if (boss.length && !boss[0].bg) bareMid.push(`${no}:boss`); }
  const places = new Set(start.map((l) => l && l.bg).filter(Boolean)); if (no <= 30 && end[0].bg && !places.has(end[0].bg)) moved.push(`${no}:${end[0].bg}`);
}
check('勝った後のお話は、どの話も1行目から背景がある', !bare.length, bare.join(','));
check('戦いと戦いの間のお話も、1行目から背景がある', !bareMid.length, bareMid.join(' '));
// 3つめ(2026-12-27 通しの点検 N27): 第9話の回想の後の5枚が bg:"none" で、暗い所に地図が透けていた。どの行でも、絵のある背景が出ている事を見る
const gone = []; for (let no = 1; no <= 120; no++) for (const part of ['start', 'mid', 'boss', 'end', 'all']) { let now = ''; lines(no, part).forEach((l, i) => { if (l && typeof l.bg === 'string') now = l.bg; if (now === 'none' || (no <= 10 && !(now === 'monhero_plaza' || now === 'monhero_plaza_evening' || art.has(now)))) gone.push(`${no}:${part}:${i + 1}行目 ${now || 'なし'}`); }); }
check('お話の途中で、背景が消える行が無い', !gone.length, `${gone.length ? `${gone.length}行 ${gone.slice(0, 8).join(' / ')}` : ''}`);
// 第18話は、門の先の海の底へ場所が替わる台本
check('勝った後のお話は、その話で見ていた場所から始まる', !moved.filter((x) => !/^18:/.test(x)).length, moved.join(' '));
const src = read('monster-hero/src/parts/39-beat-quest-battle.jsx'), table = (/const BEAT_QUEST_STORY_BATTLE_BG = Object\.freeze\(\{([\s\S]*?)\}\);/.exec(src) || [])[1] || '';
const bg = Object.fromEntries([...table.matchAll(/(\d+): '(\w+)'/g)].map((m) => [m[1], m[2]]));
const off = [1, 3, 4, 5, 6, 7, 8, 9, 10].filter((no) => !bg[no] || !lines(no, no === 1 ? 'boss' : 'start').some((l) => l && l.bg === bg[no]));
check('第1章の戦いは、お話に出た場所で戦う(第2話は元からの草原)', !off.length, off.map((no) => `第${no}話 ${bg[no] || 'なし'}`).join(' '));
check('戦いの場所の絵が全部ある', art.size > 10 && Object.values(bg).every((k) => art.has(k)), Object.values(bg).filter((k) => !art.has(k)).join(' '));
// 港町は話ごとに、始まり・1戦目の後・山場の前・終わりが別々に始まる。通し読みではその順に各1回。
const portParts = ['start', 'mid', 'boss', 'end'], missed = [];
const actors = read('monster-hero/src/parts/39-beat-quest-story-stand.jsx');
const cast = new Set([...actors.matchAll(/^  (\w+): (?:Object\.freeze\()?\{[^\n]+src: /gm)].map((m) => m[1]));
const cues = new Set([...actors.matchAll(/\[data-bq-port-cue="(\w+)"\]/g)].map((m) => m[1]));
const missingCue = [], seaSong = [];
for (let no = 11; no <= 20; no++) {
  const parts = portParts.map((part) => lines(no, part)), all = lines(no, 'all');
  if (!parts.every((part) => part[0]?.bg && part[0].bgm)) missed.push(String(no));
  if (JSON.stringify(parts.flat()) !== JSON.stringify(all)) missed.push(`${no}の順序`);
  for (const row of all) {
    if (row.bg && row.bg.startsWith('bq') && !art.has(row.bg)) missed.push(`${no}:${row.bg}`);
    for (const who of row.stand || []) if (!cast.has(who)) missingCue.push(`${no}:${who}`);
    if (row.portArt && !cast.has(row.portArt)) missingCue.push(`${no}:${row.portArt}`);
    if (row.portFx && !cues.has(row.portFx)) missingCue.push(`${no}:${row.portFx}`);
    if (row.bgm === 'monsuc_training') seaSong.push(no);
  }
}
check('港の全10話に場面ごとの背景と曲があり、回想でも同じ順に流れる', !missed.length, missed.join(' '));
check('港の立ち絵と合図にはすべて表示先がある', !missingCue.length, missingCue.join(' '));
const roads = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx').split('const BEAT_QUEST_ROADS =')[1] || '';
const harbor = [...roads.matchAll(/ep: (\d+), pic: 'images\/story-bg\/bq2_bg_(\w+)\.jpg'/g)];
const wrongRoad = harbor.filter(([, n, pic]) => lines(10 + Number(n), 'boss')[0]?.bg !== 'bq2_' + pic);
check('第2章の地図は各話の山場と同じ場所を示す', harbor.length === 10 && !wrongRoad.length, wrongRoad.map(([, n]) => 10 + Number(n)).join(' '));
const signal = (no, part) => lines(no, part).some((row) => row.portFx === 'glove');
check('第11話の合図が第12話の手招き、第17話の預かり物、第20話の合図と返却につながる', signal(11, 'mid') && signal(12, 'mid') && signal(17, 'end') && signal(20, 'mid') && signal(20, 'boss') && signal(20, 'end'));
const wave = lines(11, 'end');
const waveAt = wave.findIndex((row) => /また白い手袋/.test(row.fxText));
check('第11話の勝利後、窓の手袋が合図して小さく振り返す', waveAt >= 0 && wave[waveAt].portFx === 'glove' && wave[waveAt + 1]?.portFx === 'glove' && /今度は小さく/.test(wave[waveAt + 1].fxText));
const pillow = lines(13, 'mid').find((row) => /枕の端/.test(row.fxText)), light = lines(13, 'end').find((row) => /布団の中から/.test(row.fxText));
check('第13話は枕をたたくみゅあを出し、灯りを見て眠る時には立ち絵を引く', pillow?.stand?.includes('mua') && light?.stand?.length === 0);
const bookmark = lines(14, 'end').find((row) => /しおりを1枚/.test(row.fxText));
check('第14話でソラシドの前にしおりを置くのは、戦う前に並べていた青い花', lines(14, 'boss')[0]?.portArt === 'port_flower' && bookmark?.portArt === 'port_flower' && bookmark.stand?.includes('sorashido'));
const memory = lines(18, 'all').filter((row) => row.memory);
check('第18話の回想は袖をつまむ場面の1ページ', memory.length === 1 && memory[0].figOut && memory[0].bg === 'bq0_mua_room' && /袖をつま/.test(memory[0].fxText));
const quiet = (line) => line?.bgm === '__silence_bgm__';
const night = lines(17, 'end');
check('第17話は窓を開けてから、座って灯台を見られると分かるまで無音', quiet(night[0]) && night[0].bq0Se?.includes('window') && /座っても/.test(night.find((row) => row.bgm && !quiet(row))?.t));
const pause = lines(19, 'boss'), motif = lines(20, 'mid'), sea = lines(20, 'end');
const bound = [...lines(19,'mid'),...pause].filter((row) => row.stand?.includes('npc_minion'));
const loose = lines(19,'end');
check('第19話で団員の足と弓をほどき、ひれには最後のひと結びが残る',
  bound.length === 3 && bound.every((row) => row.portFx === 'binding') &&
  loose[0]?.portFx === 'loosen' && loose[0]?.stand?.includes('npc_minion') &&
  /足の糸.*弓から.*ひれの下には、まだ黒い結び目/.test(loose[0]?.fxText) &&
  loose[2]?.portArt === 'port_knot' && /右の糸から/.test(loose[2]?.t) &&
  lines(20,'boss').some(row => row.portArt === 'port_knot') && !sea.some(row => row.portArt === 'port_knot'));
check('第19話でみゅあが黙る1行、第20話のひと休みで曲が止まる', quiet(pause.find((line) => /すぐには答えなかった/.test(line.fxText))) && quiet(motif.find((line) => /そこで止まります/.test(line.t))));
check('第20話の勝利後は静かな1拍からミーアの「おかえり」へ', quiet(sea[0]) && sea[0].bq0Se?.includes('pearl') && sea[1]?.who === 'npc_mia' && sea[1]?.bgm === 'monsuc_training' && !sea.some((l) => l.bgm === 'kaze_ga_soyogu') && seaSong.join(',') === '20');
console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
