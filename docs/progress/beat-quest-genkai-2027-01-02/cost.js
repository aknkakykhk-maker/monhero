// 強化の費用と成功率の案ごとの、平均のかけら・押す回数・日数(ふつうに遊ぶ人 1日514)。 node cost.js
'use strict';
const lo = [1, 1, 1, 1, 1, .8, .7, .6, .5, .4], DAY = { 少し: 431, ふつう: 514, たくさん: 839 };
const P = {
  '今のまま': [(n) => 2 * (n + 1), (n) => lo[n] ?? (n < 15 ? .4 : n < 20 ? .35 : .3)],
  '案A(おすすめ)': [(n) => (n < 10 ? 2 * (n + 1) : 20 + Math.floor((n - 10) / 3)), (n) => lo[n] ?? (n < 40 ? .6 : n < 70 ? .5 : .4)],
  '案B(成功率だけ)': [(n) => 2 * (n + 1), (n) => lo[n] ?? (n < 40 ? .8 : n < 70 ? .7 : .6)],
  '案C(もっと軽い)': [(n) => (n < 10 ? 2 * (n + 1) : 20), (n) => lo[n] ?? (n < 40 ? .7 : n < 70 ? .6 : .5)],
};
for (const [name, [c, r]] of Object.entries(P)) { console.log(name); for (const to of [10, 15, 20, 30, 40, 55, 70, 100]) { let s = 0, t = 0; for (let n = 0; n < to; n++) { s += c(n) / r(n); t += 1 / r(n); } console.log(`  +${to}: かけら${Math.round(s)} 押す${Math.round(t)}回 日数 ` + Object.entries(DAY).map(([k, d]) => `${k}${(s / d).toFixed(1)}`).join(' ') + `  次の1回 ${c(to - 1)}個・${Math.round(r(to - 1) * 100)}%`); } }
