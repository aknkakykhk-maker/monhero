// 社長が読む1枚(前と後)を作る。使い方: node page-gen.js <第1章の台本を読める形にした js> <出力.html> [出力.md]
const fs = require('fs'); const n = require('./new-lines.js'), ch = require(require('path').resolve(process.argv[2]));
const W = { mua: 'みゅあ', takt: 'タクト', kiki: 'きき', npc_king: '王様', npc_chief: '村長', atsu: 'あつ' };
const old = (no, k, a, b) => ch.episodes[no - 1][k].slice(a, b).map((l) => [l.who || '', l.fxText || '', l.t || '', l.pickHere ? { pick: 1 } : {}]);
const gap = (t) => ['gap', t], win = gap('名前を付ける窓 → 色を染める窓');
const B = {
  1: { start: (() => { const a = old(1, 'start', 11); a.splice(3, 0, win); return a; })(), mid: [...old(1, 'mid', 0, 1), gap('(王様の長い話から、タクトのあいさつまで)'), ...old(1, 'mid', -2), gap('ここで、いきなり2戦目')], boss: old(1, 'boss', 0), end: [...old(1, 'end', 0, 1), gap('すぐに道具屋へ')] },
  2: { start: [...old(2, 'start', 10), win], chest: [gap('からっぽの宝箱の3行と、大きなモッチーの1行(下)のあと、すぐ1戦目')], mid: [gap('何も無く、いきなり2戦目')], boss: [...old(2, 'boss', 0), gap('この1行が、1戦目より前に流れていました')], end: [...old(2, 'end', 0, 1), gap('仲間になったのは、話の始まりのまま')] },
  3: { start: [...old(3, 'start', 1, 4), win], side: [gap('宿屋の夜と、手袋の場面のあと、村はずれの1行(下)が流れて、すぐ1戦目')], mid: [gap('何も無く、いきなり2戦目')], boss: [...old(3, 'boss', 0), gap('この1行が、1戦目より前に流れていました')], end: [...old(3, 'end', 0, 1), gap('仲間になったのは、話の始まりのまま')] },
};
const scenes = []; for (const no of [1, 2, 3]) for (const k of ['start', 'chest', 'side', 'mid', 'boss', 'end']) if (n[no][k]) scenes.push({ no, k, title: n[no][k].title, before: B[no][k], after: n[no][k].lines });
const titles = ch.episodes.map((e) => e.title);
if (process.argv[4]) {
  const ln = (l) => (l[0] === 'gap' ? `- (${l[1]})` : `- ${W[l[0]] || '場面'}: ${l[1] ? `〔${l[1]}〕` : ''}${l[2]}${l[3] && l[3].need ? ` 〈${l[3].need}〉` : ''}${l[3] && l[3].pick ? ' → 選ぶ画面' : ''}${l[3] && l[3].look ? ' → 名前と色の窓' : ''}${l[3] && l[3].se ? ` 〈音: ${l[3].se}〉` : ''}`);
  let md = '# 第1〜3話「仲間になる流れ」の書き直しの案(前と後)\n\n`page-gen.js` が `new-lines.js` と今の台本から作る。社長が読んで OK を出すまで、データに入れない(r1226-218・225)。\n';
  for (const s of scenes) md += `\n## 第${s.no}話 ${s.title}\n\n### 前\n\n${s.before.map(ln).join('\n')}\n\n### 後\n\n${s.after.map(ln).join('\n')}\n`;
  md += '\n## 第4〜10話 戦いの前の点検\n';
  for (const [no, t, a, b, c, add] of n.later) md += `\n### 第${no}話 ${t}\n\n${[['1戦目', a, add[0]], ['2戦目', b, add[1]], ['ボス', c, add[2]]].map(([k, now, l]) => `- ${k} いま: ${now}\n  - 足す行: ${l ? ln(l).slice(2) : 'なし'}${/順番が逆/.test(now) ? '\n  - 直し方: 武器をもらう場面を先に回す' : ''}`).join('\n')}\n`;
  fs.writeFileSync(process.argv[4], md);
}
const data = JSON.stringify({ W, scenes, later: n.later, titles }).replace(/</g, '\\u003c');
fs.writeFileSync(process.argv[3], fs.readFileSync(__dirname + '/page.html', 'utf8').replace('/*DATA*/', () => `const D=${data};`));
