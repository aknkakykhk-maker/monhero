// KOUKA.md を作り直す(kouka.js の --json で出した kouka-old.json・kouka-new.json・tuyosa-*.json を読む): node docs/progress/beat-quest-jukuren-2027-01-01/mihon/kouka-table.js
'use strict';
const fs = require('fs'), J = require('./kinds.js'), rd = (f) => JSON.parse(fs.readFileSync(__dirname + '/' + f, 'utf8')), N = rd('kouka-new.json'), O = rd('kouka-old.json'), P = rd('tuyosa-katana.json'), PO = rd('tuyosa-old.json');
const f = (v) => { const x = Math.round(v * 10) / 10; return Math.abs(x) < .05 ? '0' : (x > 0 ? '+' : '−') + Math.abs(x).toFixed(1); }, c = (r, k) => r.map((x) => f(x[k])).join(' / '), line = (r) => `${c(r, 'd')} | ${c(r, 't')} | ${c(r, 'n')}`;
const best = (r) => Math.max(...r.map((x) => Math.max(x.d, -x.t))), worst = (r) => Math.min(...r.map((x) => Math.max(x.d, -x.t))), mark = (r) => (best(r) < 1 ? 'どの腕前でも1%未満' : worst(r) < 1 ? `${r.map((x, i) => (Math.max(x.d, -x.t) < 1 ? ['苦手な人', '中くらいの人', '上手い人'][i] : '')).filter(Boolean).join('・')}に1%未満` : 'どの腕前でも1%以上');
// 遊ぶ人に伝わる言い方。割合は kouka.js で数えた回数から
const SAY = { 1: '刀の技6回に1回、必ず1.3倍の一発が出る', s3: '攻撃がずっと約1%強い', 8: '6回に1回の一発が、少し強くなる', s20: '攻撃がずっと約1%強い', 18: 'クリティカルの後、次に受けるダメージが20分の1減る', 23: '攻撃を受けるほど、次の「一撃」が早く来る', 26: '熟練の技がいつも20分の1強い', 30: '「一撃」が6回に1回 → 5回に1回になり、1割強くなる', 34: 'クリティカルが続くほど得をする', s37: '攻撃がずっと約1%強い', 40: 'クリティカルの後、次の仲間が1割強く打てる', 43: '「一撃」の後に、軽い技の半分ほどのガッツが戻る', 46: '「一撃」の後、弱った仲間が受けるダメージが5分の1ほど減る', 50: '「一撃」が4回に1回になり、さらに少し強くなる', 55: '「一撃」12回ほどで、EX が1回多く撃てる', 64: '「一撃」の次の技も1割強い', 68: '熟練の技と武器の技を交互に使うと、武器の技が1割ほど強い', 72: '熟練の技を使うほど「一撃」が早く来る', 81: '戦いの前半は、刀の技がずっと強い', 87: '刀の技を使っている間、受けるダメージが20分の1減る', 94: 'クリティカルが1.3倍 → 約1.37倍になる', 100: '「一撃」がもう一度切りつける(2撃目は2割の強さ)' };
const SAY0 = { 1: '中くらいの人だけ、1発目が5回に1回、1.3倍に変わる', 8: '中くらいの人だけ、10回に1回、1.3倍に変わる', 23: '4回受けても、中くらいの人の5回に1回が1.3倍に変わるだけ', 40: '中くらいの仲間だけ、10回に1回、1.3倍に変わる', 94: 'もう必ず出ている人にしか届かない' };
const list = J.KINDS.katana.list, head = '| Lv. | 名前 | 効果 | 遊ぶ人に伝わる言い方 | 与ダメージ % | 被ダメージ % | 手数 % | 判定 |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n', pw = (X, k) => X.out[k].map(([a, b]) => (b / a).toFixed(2)).join(' / ');
let s = `# 効果の精査: 刀(1/1)\n\n作り直し: \`mihon/kouka.js\` で測り、\`mihon/kouka-table.js\` で表にする。手甲・鈴・弓はこの後。\n\n`;
s += `## 読み方\n\n- 数は **苦手 / 中 / 上手い** の順(MARVELOUS の割合 40% / 75% / 97%)\n- 「覚える直前」と「覚えた時」の差。その子1体の働きを 100% とする(仲間へ渡す働きも入る)\n- 戦いは 3・3・7ラウンドの3戦。刀の技と熟練の技を交互に使う。1曲24音として、音ごとに MARVELOUS を引いた\n- 計算の遊び手の数字で、人が遊んだ数字ではない。ぶれは ±0.5% ほど。**ガッツと EXゲージの働き(血振り・鞘走り)は、いつ EX が出るかで動くので ±2% ほどぶれる**\n\n`;
s += `## 作り直した刀\n\n${head}`;
for (const x of list) { const k = x.all ? 'kiwame' : x.rank ? 'w' + x.lv : x.stat ? 's' + x.lv : String(x.lv), r = x.sys === 'sodachi' ? null : N.rows[k], T = x.rank ? J.tech('Eiki', 'katana', x.rank) : null; s += `| ${x.lv} | ${T ? `ランク${x.rank}「${T.name}」` : x.name} | ${T ? T.say : x.stat ? '常時' : x.say}${x.trial ? '(試練)' : ''} | ${x.rank ? `クリティカルの時、約${Math.round(100 / T.v)}分の1のおまけの一太刀が付く` : SAY[k] || '—'} | ${r ? line(r) + ' | ' + (T ? '今の同じランクの技と比べて' : mark(r)) : '— | — | — | 戦いの外'} |\n`; }
s += `\n### 合計\n\n| ここまで覚えた時 | 与ダメージ % | 被ダメージ % | 手数 % | 隊の強さ(3体とも刀) |\n| --- | --- | --- | --- | --- |\n`;
for (const lv of [15, 25, 30, 35, 50, 100]) s += `| Lv.${lv} | ${line(N.rows['all' + lv])} | ${pw(P, 'all' + lv)}倍 |\n`;
s += `| 前の Lv.100 | ${line(O.rows.all100)} | ${pw(PO, 'all100')}倍 |\n\n「隊の強さ」= 敵のライフと攻撃を同じ割合で上げていき、半分勝てる所が何倍になったか。熟練の技の効果(追い斬り)は両方に入れてあるので、ここには入っていない。\n`;
s += `\n### Lv.100 の後(10ごとに、刀の技のダメージ +0.5%)\n\n| Lv. | Lv.100 と比べた与ダメージ % | 届くまでの戦い(第30話ほど / 第100話ほどの敵) |\n| --- | --- | --- |\n`;
const g = (lv) => (J.gain({ lv, uses: [.8, .8, .8] }) * 2 + J.gain({ lv, boss: true, uses: Array(6).fill(.8) })) / 3, sum = (to) => { let n = 0; for (let l = 1; l < to; l++) n += J.need(l); return n; };
for (const lv of [200, 300, 500, 1000]) s += `| ${lv} | ${c(N.rows['over' + lv], 'd')} | ${[30, 100].map((e) => Math.round(sum(lv) / g(e)).toLocaleString('en-US')).join(' / ')}戦 |\n`;
s += fs.readFileSync(__dirname + '/kouka-note.md', 'utf8');
s += `\n## 前の刀(精査の前)\n\n${head}`; for (const k of Object.keys(O.names).sort((a, b) => a.replace('s', '') - b.replace('s', ''))) { const r = O.rows[k]; s += `| ${k.replace('s', '')} | ${O.names[k].join(' | ')} | ${SAY0[k] || '—'} | ${r ? line(r) + ' | ' + mark(r) : '— | — | — | ' + (k === '72' ? '動く順だけで、測れていない' : k === '64' ? '敵を倒した時だけで、測れていない' : '戦いの外')} |\n`; }
fs.writeFileSync(__dirname + '/../KOUKA.md', s);
