// tables.js の控えから、写真と README の表を作る。 node sheet.js 控えのフォルダ
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const dir = process.argv[2], g = Object.fromEntries(['0', 'A', 'B'].map((p) => [p, JSON.parse(fs.readFileSync(path.join(dir, `t3_${p}.json`), 'utf8'))]));
const NAME = { greatsword: '大剣', axe: '斧', staff: '杖', spear: '槍', katana: '刀', sword: '剣', bow: '弓', scythe: '鎌', chakram: '投げ輪', claw: '爪', dagger: '短剣', hammer: '大槌', whip: '鞭', gauntlet: '手甲', stick: 'ばち', fan: '扇', baton: 'タクト', tome: '魔導書', bell: '鈴', flute: '笛', cannon: '大砲', knuckle: '拳当て', mirror: '鏡', flag: '旗' };
const ITEMS = [['kiki', 'ききのリボン', 'アクセ'], ['plain_sword', '腕章', 'アクセ'], ['plain_charm', '草守り', 'アクセ'], ['combo_gauntlet', '連打の指ぬき', 'アクセ'], ['wood_shield', '盾', '防具'], ['heavy_shield', '大盾', '防具']];
const RAR = [['N', 'ふつう'], ['U', 'レア'], ['R', 'エピック'], ['L', '伝説']], RK = [[1, 'Ⅰ'], [4, 'Ⅳ'], [7, 'Ⅶ'], [10, 'Ⅹ'], [14, 'ⅩⅣ']];
const it = (p, b, r, t, n = 0) => g[p].item[[b, r, t, n].join()];
const css = `*{box-sizing:border-box}body{margin:0;width:430px;background:#f4f1ea;color:#26221c;font-family:IPAGothic,sans-serif;font-size:16px;line-height:1.45}main{padding:18px 14px 22px}
h1{font-size:24px;margin:0 0 4px}h2{font-size:19px;margin:22px 0 6px;padding-left:9px;border-left:6px solid #b4552d}p{margin:4px 0 8px}small{font-size:14px;color:#6a6255}
table{width:100%;border-collapse:collapse;background:#fff}th,td{border:1px solid #d8d0c0;padding:5px 2px;text-align:center;font-size:16px;white-space:nowrap}th{background:#e9e2d3;font-size:14px;font-weight:700}td.n{text-align:left;padding-left:6px;font-size:15px}
.o{color:#8a8172}.a{color:#1f5f99}.b{color:#a33d12;font-weight:700}td i{font-style:normal;color:#8a8172;font-size:13px}td b{font-size:16px;color:#a33d12}.pa td b{color:#1f5f99}tr.g td{background:#f0eadd;text-align:left;padding-left:8px;font-weight:700;font-size:15px}`;
const page1 = () => {
  const W = [['greatsword', '大剣', 'atk', '攻撃'], ['cannon', '大砲', 'atk', '攻撃'], ['bell', '鈴', 'hp', 'ライフ']];
  const rows = Array.from({ length: 11 }, (_, n) => `<tr><th>+${n}</th>${W.map(([f, , k]) => ['0', 'A', 'B'].map((p) => `<td class="${{ 0: 'o', A: 'a', B: 'b' }[p]}">${g[p].step[f][n][k]}</td>`).join('')).join('')}</tr>`).join('');
  const rb = [['ふつう Ⅰ', 'N', 1], ['ふつう Ⅳ', 'N', 4], ['レア Ⅰ 刻印1つ', 'U', 1], ['レア Ⅳ 刻印1つ', 'U', 4]].map(([t, r, k]) => `<tr><td class="n">${t}</td>${['0', 'A', 'B'].map((p) => `<td class="${{ 0: 'o', A: 'a', B: 'b' }[p]}">+${it(p, 'kiki', r, k)}</td>`).join('')}</tr>`).join('');
  const pl = ITEMS.map(([b, n]) => `<tr><td class="n">${n}</td>${['0', 'A', 'B'].map((p) => `<td class="${{ 0: 'o', A: 'a', B: 'b' }[p]}">+${it(p, b, 'N', 4, 10) - it(p, b, 'N', 4)}</td>`).join('')}</tr>`).join('');
  return `<h1>装備の強さの見直し(案)</h1><p>灰=今　<span class="a">青=A案(ひかえめ)</span>　<span class="b">赤=B案(しっかり)</span></p>
<h2>武器の強化で増える数字</h2><table><tr><th></th>${W.map(([, n, , l]) => `<th colspan="3">${n}・${l}</th>`).join('')}</tr><tr><th>強化</th>${W.map(() => '<th>今</th><th>A</th><th>B</th>').join('')}</tr>${rows}</table>
<small>ふつう・ランクⅠ。1段ごとに必ず増えます。大砲は技が強い分ひかえめ。</small>
<table style="margin-top:10px"><tr><th>+10までの伸び</th><th>今</th><th>A</th><th>B</th></tr><tr><td class="n">技の威力</td><td class="o">+20%</td><td class="a">+20%</td><td class="b">+10%</td></tr></table>
<h2>ききのリボン1つで増える総合力</h2><table><tr><th></th><th>今</th><th>A</th><th>B</th></tr>${rb}</table><small>Lv.5のタイガー・武器2本の時(総合力 今${g[0].base}・A${g.A.base}・B${g.B.base})</small>
<h2>強化 +10 で増える総合力</h2><table><tr><th>ふつう Ⅳ</th><th>今</th><th>A</th><th>B</th></tr>${pl}</table>
<h2>敵と勝ちやすさ(第1章)</h2><table><tr><th>第10話のボス</th><th>今</th><th>A</th><th>B</th></tr><tr><td class="n">敵のライフ</td><td class="o">今のまま</td><td class="a">1.10倍</td><td class="b">1.14倍</td></tr><tr><td class="n">敵の攻撃</td><td class="o">今のまま</td><td class="a">1.11倍</td><td class="b">1.23倍</td></tr><tr><td class="n">成績60%の人が勝つ</td><td class="o">60%</td><td class="a">63%</td><td class="b">67%</td></tr><tr><td class="n">成績80%の人が勝つ</td><td class="o">100%</td><td class="a">100%</td><td class="b">100%</td></tr></table><small>もらった武器だけ・防具なしの隊。味方が強くなった分だけ敵も強くします。</small>`;
};
const SPD = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const GROUP = [['攻撃が大きく伸びる', ['greatsword', 'axe', 'staff']], ['攻撃が伸びる・軽い', ['katana', 'bow', 'claw', 'knuckle', 'dagger']], ['攻撃と守りが少しずつ', ['spear', 'chakram', 'sword', 'scythe']], ['ライフと守りが伸びる', ['hammer', 'gauntlet', 'mirror', 'tome']], ['ライフが伸びる', ['whip', 'stick', 'fan', 'baton', 'flute', 'flag', 'bell']], ['技が強い分ひかえめ', ['cannon']]];
const pageForm = (p) => `<h1>武器の形ごとの伸び方(${p}案)</h1><p>+0 → <b class="b">+10</b>(ふつう・ランクⅠ)</p><table><tr><th>形</th><th>攻撃</th><th>ライフ</th><th>防御</th><th>素早さ</th></tr>${GROUP.map(([t, l]) => `<tr class="g"><td colspan="5">${t}</td></tr>` + l.map((f) => { const a = g[p].step[f][0], b = g[p].step[f][10]; return `<tr><td class="n">${NAME[f]}</td>${['atk', 'hp', 'def'].map((k) => `<td>${b[k] ? `<i>${a[k]}→</i><b>${b[k]}</b>` : '<i>−</i>'}</td>`).join('')}<td>${a.spd === b.spd ? (a.spd ? `<i>${SPD(a.spd)}</i>` : '<i>−</i>') : `<i>${SPD(a.spd)}→</i><b>${SPD(b.spd)}</b>`}</td></tr>`; }).join('')).join('')}</table><p><small>素早さは、爪・拳当て・短剣だけ +5 と +10 で伸びます。行動の順は、ほとんど変わりませんでした。</small></p>`;
const pageItem = (p) => `<div class="${p === 'A' ? 'pa' : ''}"><h1>防具・アクセ(${p}案)</h1><p>1つ付けて増える総合力　<i class="o">今</i>→<b class="${p.toLowerCase()}">${p}案</b></p><small>強化+0。レアは刻印1つ・エピックは2つ・伝説は3つ付き。Lv.5のタイガー・武器2本の時</small>${ITEMS.map(([b, n, k]) => `<h2>${n}(${k})</h2><table><tr><th></th>${RK.map(([, r]) => `<th>${r}</th>`).join('')}</tr>${RAR.map(([r, rn]) => `<tr><td class="n">${rn}</td>${RK.map(([t]) => `<td><i>${it('0', b, r, t)}→</i><b>${it(p, b, r, t)}</b></td>`).join('')}</tr>`).join('')}</table>`).join('')}</div>`;
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 430, height: 800 }, deviceScaleFactor: 2.5 });
  for (const [f, h] of [['1-まとめ', page1()], ['2-武器の形ごと-B案', pageForm('B')], ['3-防具とアクセ-B案', pageItem('B')], ['4-防具とアクセ-A案', pageItem('A')], ['5-武器の形ごと-A案', pageForm('A')]]) {
    await pg.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style><main>${h}</main>`); await pg.screenshot({ path: path.join(__dirname, f + '.png'), fullPage: true });
    const over = await pg.evaluate(() => document.documentElement.scrollWidth); if (over > 430) console.log(f, 'はみ出し', over);
  }
  await b.close();
  const md = ['| 品 | レア度 | 強化 | ' + RK.map((x) => x[1]).join(' | ') + ' |', '| --- | --- | --- | ' + RK.map(() => '---').join(' | ') + ' |'];
  for (const [i, n] of ITEMS) for (const [r, rn] of RAR) for (const q of [0, 5, 10]) md.push(`| ${n} | ${rn} | +${q} | ${RK.map(([t]) => ['0', 'A', 'B'].map((p) => it(p, i, r, t, q)).join(' / ')).join(' | ')} |`);
  fs.writeFileSync(path.join(__dirname, '全部の表.md'), '# 装備1つで増える総合力(今 / A案 / B案)\n\nLv.5のタイガー・武器2本(大剣+3・鈴+3)。レアは刻印1つ・エピックは2つ・伝説は3つ付き。\n\n' + md.join('\n') + '\n');
})();
