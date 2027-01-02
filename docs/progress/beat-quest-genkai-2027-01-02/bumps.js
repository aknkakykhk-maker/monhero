// 1凸・5凸・10凸までの日数(ふつうに遊ぶ人: 修行5回と周回5回を、狙う種類の場所で)。落ちる本数は drops.js の結果。 node bumps.js
'use strict';
const R = ['N', 'U', 'R', 'L'], NAME = { N: 'ふつう', U: 'レア', R: 'エピック', L: '伝説' }, ROMA = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'];
const ARM = { 1: [1.103, .996, .32, .028], 2: [1.307, 1.233, .4, .035], 3: [.827, .793, .259, .021], 4: [.094, .089, .031, .003] };
const GEAR = { 1: [.85, .382, .138, .028], 2: [.69, .327, .122, .024], 3: [.369, .181, .067, .014], 4: [.039, .019, .007, .0017] };
const MAT = { mat: 23.8, loot: 16.1 }, COST = { N: [6, 0], U: [12, 4], R: [24, 12], L: [60, 40] }, RANK = { N: 1, U: 2, R: 3, L: 4 };
const perDay = (r, k = 1) => { const [a, b] = COST[r]; return r === 'L' ? k / 3 : Math.min(MAT.mat / a, b ? MAT.loot / b : 99) * k; }; // 伝説は大岩の鼓石5つ(第10話)も要るので、3日に1本
const d = (n, x) => (x / n > 999 ? '999日〜' : x / n >= 10 ? Math.round(x / n) + '日' : (x / n).toFixed(1) + '日');
const show = (title, rate) => { console.log('\n' + title); for (const r of R) for (const t of [1, 2, 3, 4]) { const n = rate(r, t); console.log(`| ${NAME[r]} ${ROMA[t]} | ${n.toFixed(2)}本 | ${[1, 5, 10].map((x) => d(n, x)).join(' | ')} |`); } };
show('武器: 決めのとおり(拾う + 今の「作る」。作れるランクはレア度で決まる)', (r, t) => ARM[t][R.indexOf(r)] + Math.max(0, ...R.slice(R.indexOf(r)).filter((x) => RANK[x] === t).map((x) => perDay(x))));
show('武器: 救い1(持っている装備と同じ品を「作る」)', (r, t) => ARM[t][R.indexOf(r)] + perDay(r));
show('武器: 救い2(救い1を半分の素材で)', (r, t) => ARM[t][R.indexOf(r)] + perDay(r, 2));
show('防具・アクセ: 決めのとおり(修行で選ぶ分だけ)', (r, t) => GEAR[t][R.indexOf(r)]);
show('防具・アクセ: 救い2(同じ品を半分の素材で作る)', (r, t) => GEAR[t][R.indexOf(r)] + perDay(r, 2));
