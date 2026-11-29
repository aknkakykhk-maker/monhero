#!/usr/bin/env node
// 月末の API 総点検②の譜面(読むだけ・譜面は変えない)。全譜面の表(chart-table.tsv)と前回(11/23)の件 C1〜C59 を Opus に読ませ、
// ①前回の件が 直り済み/残り かを分け ②今回の件を重い順に挙げてもらう。
//   node chart-api.js <chart-table.tsv> <出力置き場> [--send] [--fetch]
'use strict';
const fs = require('fs'), path = require('path');
const tb = require('./text-batch');
const [TSV, OUT] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const prevReadme = fs.readFileSync(path.join(tb.ROOT, 'docs/progress/kensa/api-total-2026-11/2/README.md'), 'utf8');
const prevC = prevReadme.split('\n').filter((l) => /^\| C\d+ \|/.test(l)).join('\n');
const EVENT = 'brand_new_sky(BRAND NEW SKY)・zenbu_hissatsuwaza(全部必殺技でつ)・kimimachi_loop(きみ待ち♡ループ)';
const SYSTEM = `あなたはスマホの音ゲー「モンヒロビート」の譜面の点検係です。公開中の全曲・全難易度の数え(機械の表)を渡します。譜面そのものは渡さないので、表の数字から言えることだけを書いてください。
難易度は EASY < NORMAL < HARD < EXPERT < MASTER < HELL。表示Lv は社長が決めた物もあり、見込みLv との差=まちがいとは限りません(大きい差だけ挙げる)。
「押せない」「同時で重なる」は遊べない・壊れる物なので高。下位難易度(EASY/NORMAL/HARD)の同じ所70ms未満の連打・段の逆転(上の難易度のほうが軽い)・表示と見込みの大きな差は中。好み・細部は低。
開催中のイベントの対象曲 ${EVENT} は直さない(見るだけ)。挙げるときは event:true を付け、直し方は「開催後に」と書く。
前回(11/23)の件の表(C番号)も渡します。今回の表と同じ曲・難易度の数字を突き合わせ、各件が 直り済み(数字が消えた・基準内になった)/ 残り(同じ数字のまま・少し良くなったが残る)のどちらかを判定してください。前回の「直し方」欄に「済」とあるのに残っている物は「ぶり返し」にします。
出力は JSON だけ(前置き・コードフェンスなし): {"prev":[{"id":"C1","status":"直り済み|残り|ぶり返し","now":"今の数字(30字以内)"}],"findings":[{"song":"曲名","songId":"id","difficulty":"難易度","kind":"押せない|重なり|連打|段の逆転|Lv|跳び|その他","what":"何が(数字つき・60字以内)","check":"確かめ方・直すなら(40字以内)","priority":"高|中|低","event":true|false,"prev":"同じ物の前回の C 番号 か 空"}]}
prev は渡した前回の件のうち、その頼みの表に曲が入っている物だけ。findings は重い順に最大40件。前回の件で残っている物も findings に入れて prev に C 番号を書く。`;
const lines = fs.readFileSync(TSV, 'utf8').trim().split('\n');
const head = lines[0], rows = lines.slice(1);
const half = Math.ceil(rows.length / 2);
const reqs = [rows.slice(0, half), rows.slice(half)].map((part, i) => ({
  custom_id: `c00${i + 1}`, area: '譜面',
  request: { system: SYSTEM, cache_system: true, max_tokens: 32000, effort: 'high',
    messages: [{ role: 'user', content: [{ type: 'text', text: `前回(11/23)の件:\n${prevC}\n\n今回の表(${i ? '後半' : '前半'} ${part.length}譜面・TSV):\n${head}\n${part.join('\n')}` }] }] },
}));
tb.run({ out: OUT, label: 'at2611e-chart', reqs, maxUsd: 10, onResults: (parsed, usd) => {
  const prev = [], findings = [];
  for (const p of parsed) if (p.json) { prev.push(...(p.json.prev || [])); findings.push(...(p.json.findings || [])); }
  fs.writeFileSync(path.join(OUT, 'chart-api.json'), JSON.stringify({ usd, prev, findings }, null, 1));
  const c = (k) => findings.filter((f) => f.priority === k).length;
  const s = (k) => prev.filter((f) => f.status === k).length;
  console.log(`件 ${findings.length}(高 ${c('高')}・中 ${c('中')}・低 ${c('低')})/ 前回: 直り済み ${s('直り済み')}・残り ${s('残り')}・ぶり返し ${s('ぶり返し')}`);
} }).catch((e) => { console.error(e.message); process.exit(1); });
