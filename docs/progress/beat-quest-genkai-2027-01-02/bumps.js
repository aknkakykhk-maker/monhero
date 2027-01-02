// 決めの形(r1226-949〜953)の日数。遊び方3通り(修行5回 + クエストバトル 5・30・100周)。先に node drops.js。 node bumps.js
//   かけらは今の1種類のまま(12種類に分けた後の表は、分ける時に出し直す)。武器1つ・防具1つに全部使った時
'use strict';
const D = JSON.parse(require('fs').readFileSync(__dirname + '/drops.json')), R = ['N', 'U', 'R', 'L'], NAME = ['ふつう', 'レア', 'エピック', '伝説'], ROMA = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'], PLAY = ['5周', '30周', '100周'];
const LOOT = { N: 3, U: 5, R: 10, L: 30 }, TOP = [40, 55, 70, 100], say = (x) => (x >= 10 ? String(Math.round(x)) : x.toFixed(1));
console.log('| | ' + TOP.map((to) => `+${to}(${(to * (to + 1)).toLocaleString()}個)`).join(' | ') + ' |'); // 2×(今+1) を足すと n(n+1)
for (const p of PLAY) console.log(`| ${p}(1日${Math.round(D[p + 9].shard)}個) | ` + TOP.map((to) => say(to * (to + 1) / D[p + 9].shard) + '日').join(' | ') + ' |');
for (const [kind, word] of [['arm', '武器'], ['gear', '防具・アクセ']]) { console.log(`\n${word}の10凸(同じ装備 + ボスの素材) 5周 / 30周 / 100周`); for (const r of R) console.log(`| ${NAME[R.indexOf(r)]} | ` + [1, 2, 3, 4].map((t) => PLAY.map((p) => say(10 / (D[p + 9][kind][t][R.indexOf(r)] + D[p + 9].M.skin / LOOT[r]))).join(' / ')).join(' | ') + ' |'); }
