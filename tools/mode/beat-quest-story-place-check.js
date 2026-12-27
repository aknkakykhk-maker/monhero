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
console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
