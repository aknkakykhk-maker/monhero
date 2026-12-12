// sim-strict.js の結果(前・後)から、話ごと・成績0/30/50/70/85%・Lv.1/推奨Lv/推奨+5 の勝つ割合の表を Markdown で出す
//   node table.js before.json after.json [段=2]
const [bf, af, tierArg] = process.argv.slice(2);
const B = require(require('path').resolve(bf)), A = require(require('path').resolve(af));
const tier = String(tierArg || 2);
const R = ['0', '0.3', '0.5', '0.7', '0.85'];
const REC_BEFORE = (ep) => ep; // 直す前の札は「推奨 Lv.{話}」
const cell = (j, ep, lv) => R.map((r) => { const v = j.win[tier] && j.win[tier][ep] && j.win[tier][ep][Math.min(15, lv)]; return v ? v[r] : '—'; }).join(' / ');
const lines = [];
lines.push(`| 話 | 山場(体力・攻撃) | 推奨 Lv | Lv.1 | 推奨 Lv | 推奨+5 |`);
lines.push(`| --- | --- | --- | --- | --- | --- |`);
for (let ep = 1; ep <= 10; ep++) {
  const recB = REC_BEFORE(ep), recA = A.recLv ? A.recLv[ep] : ep;
  const fb = B.foes[ep], fa = A.foes[ep];
  lines.push(`| ${ep} 前 | ${fb.name}(${fb.hp}・${fb.atk}) | ${recB} | ${cell(B, ep, 1)} | ${cell(B, ep, recB)} | ${cell(B, ep, recB + 5)} |`);
  lines.push(`| ${ep} 後 | ${fa.name}(${fa.hp}・${fa.atk}) | ${recA} | ${cell(A, ep, 1)} | ${cell(A, ep, recA)} | ${cell(A, ep, recA + 5)} |`);
}
console.log(lines.join('\n'));
const wk = (j) => Object.entries(j.weekly).map(([lv, o]) => `Lv.${lv}: ` + Object.entries(o).map(([r, v]) => `${Math.round(r * 100)}% 勝${v.win}%・${v.dealt}`).join(' / ')).join('\n');
console.log(`\n今週のボス(${A.weeklyBoss.name} 体力${A.weeklyBoss.hp}・攻撃${A.weeklyBoss.atk}・HARD)の勝つ割合とボスへのダメージの平均\n前:\n${wk(B)}\n後:\n${wk(A)}`);
