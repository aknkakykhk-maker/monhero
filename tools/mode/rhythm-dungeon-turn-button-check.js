#!/usr/bin/env node
// ダンジョン・無限回廊の全画面に縦横ボタンがあるかを、部品の書き方から確かめる(社長 12/17「縦横を切り替えるボタンを、ダンジョンと無限回廊の全画面にいつでも」)。
//   ・80-screen-rhythm-dungeon.jsx の画面の根(data-mh-screen)は、その中に rhythmDungeonTurn( を持つ(入口・階の並び・階の始まり・結果・帰還・宝箱・店・前室・分かれ道・装備・ランキング)
//   ・演奏の前後: ポーズの窓(data-rhythm-pause-orientation)と、階のあとの結果の下の列(data-rhythm-result-orientation)に、ダンジョンのときも出す
//   ・横の並べ方は見えている向きで決める(useRhythmDungeonWide)。端末の向きだけを見る @media (orientation: landscape) に戻さない
//   実際に開いて重なり・切れ・押せる大きさを測るのは rhythm-dungeon-wide-browser-check.js
//   node tools/mode/rhythm-dungeon-turn-button-check.js
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const s = fs.readFileSync(path.join(DIR, '80-screen-rhythm-dungeon.jsx'), 'utf8');
const lineOf = (i) => s.slice(0, i).split('\n').length;
// 画面の根の閉じタグまでを、<div の深さを数えて切り出す
const rootAt = (a) => { const st = s.lastIndexOf('<div', a); let d = 0; const re = /<div\b|<\/div>/g; re.lastIndex = st; let m; while ((m = re.exec(s))) { if (m[0] === '</div>') { d--; if (d === 0) return s.slice(st, m.index); } else { const close = s.indexOf('>', m.index); if (s[close - 1] !== '/') d++; } } return s.slice(st); };
const names = [];
for (let a = s.indexOf('data-mh-screen'); a >= 0; a = s.indexOf('data-mh-screen', a + 1)) {
  const body = rootAt(a); const id = (body.match(/data-rhythm-dungeon="([a-z-]+)"/) || [])[1] || '?'; names.push(id);
  check(`画面「${id}」(${lineOf(a)}行)に縦横ボタン`, /rhythmDungeonTurn\(/.test(body));
}
const must = ['entry', 'entry-endless', 'map', 'reveal', 'doors', 'pick', 'found', 'shop', 'ante', 'result', 'gear', 'ranking'];
check('画面の根を全部見つけた', must.every((x) => names.includes(x)), `見つけた: ${names.join(',')}`);
check('縦横ボタンの部品(RhythmOrientationButton)を使う', /const rhythmDungeonTurn = [^\n]*<RhythmOrientationButton /.test(s));
check('横の並べ方は見えている向きで決める(useRhythmDungeonWide と RHYTHM_DUNGEON_WIDE_CSS)', /const useRhythmDungeonWide = /.test(s) && /RHYTHM_DUNGEON_WIDE_CSS/.test(s) && !/@media \(orientation: ?landscape\)[^{]*\{[^}]*\.mhdg/.test(s));
const play = fs.readFileSync(path.join(DIR, '30-rhythm-play.jsx'), 'utf8');
check('演奏中(ポーズの窓)にダンジョンのときも縦横ボタン', /dungeon&&typeof RhythmOrientationButton==='function'&&<div data-rhythm-pause-orientation/.test(play));
check('階のあとの結果(下の列)にダンジョンのときも縦横ボタン', /\(multi\|\|\(dungeon&&!dungeon\.quest\)\)&&<div data-rhythm-result-orientation/.test(play));
console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);
