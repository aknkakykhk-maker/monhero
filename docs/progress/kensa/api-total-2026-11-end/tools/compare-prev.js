#!/usr/bin/env node
// 月末の API 総点検(2026-11-29): 前回(11/23)の件と今回の件を、まとまりごとに Opus に突き合わせてもらう(文字だけ・読むだけ)。
//   ① 前回の件(高・中)が 直り済み / 残り / ぶり返し(前回「済」の印があるのに今回も出た) のどれか
//   ② 今回の件(高・中)を、同じ問題ごとに1行へまとめた「通しの台帳」の行(部・場所・何が悪いか・優先度)
//   node compare-prev.js <groups.json> <出力置き場> [--send] [--fetch] [--only <まとまり,…>] [--chunk 90]
//   書き切れずに切れた(max_tokens)まとまりは、--only と小さい --chunk で別の置き場へ送り直す
//   groups.json = [{ "name": まとまり, "scenes": [今回撮った場面の名前], "prev": [{id,priority,scene,size,what,mark}], "cur": [{id,priority,scene,size,what}] }]
'use strict';
const fs = require('fs'), path = require('path');
const tb = require('./text-batch');
const argv = process.argv.slice(2);
const optv = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const [GROUPS, OUT] = argv.filter((a, i) => !a.startsWith('--') && !['--only', '--chunk'].includes(argv[i - 1]));
const ONLY = optv('--only', '').split(',').filter(Boolean);
const DEPTS = 'ビート部 / カード部 / バトル部 / モンスター部 / 開発部 / 助手部ココロ / 助手部ナカヨシ / 助手部オクリモノ / 助手部オトズレ / 助手部キズナ / 窓口';
const SYSTEM = `あなたはスマホ向けブラウザゲーム「モンスターヒーロー」の点検の記録係です。同じ画面を11/23(前回)と11/29(今回)に点検した2つの件の表を渡します。画像は渡しません。表の文から判断してください。
仕事は2つ。
(1) 前回の件(prev)の1件ずつについて、今回の件(cur)と突き合わせて状態を決める:
  - 「残り」… 今回の件に、同じ場面(大きさ違いも可)で同じ問題を言っている物がある
  - 「ぶり返し」… 残りの条件に当たり、しかも前回の mark に「済」がある
  - 「直り済み」… その場面を今回も撮っている(scenes に入っている)のに、同じ問題を言う今回の件が無い
  - 「不明」… その場面を今回は撮っていない、または言い方が違いすぎて決められない
(2) 今回の件(cur の高・中)を、同じ問題ごとにまとめて「台帳の行」にする。場面違い・大きさ違いで同じことを言う件は1行にまとめる。前回からの残りは prev_ids に前回の番号を書く。
  優先度: 高=遊べない・先へ進めない・データや表示が壊れる・字や部品が切れる・重なって押せない / 中=見にくい・分かりにくい / 低=好み・細部。
  元の件の優先度をそのまま使わず、この決め方で付け直す(API の「高」でも、見せ場が弱い・余白が多いなどは中か低)。
  部は次から1つ: ${DEPTS}
出力は JSON だけ(前置き・コードフェンスなし):
{"prev":[{"id":"前回の番号","status":"直り済み|残り|ぶり返し|不明","cur_ids":["今回の番号"]}],
 "rows":[{"priority":"高|中|低","dept":"部","place":"場所(画面・場面・大きさ。40字以内)","problem":"何が悪いか(70字以内。数字や名前を入れて具体的に)","prev_ids":["前回の番号"],"cur_ids":["今回の番号"]}]}
prev は渡した前回の件を全部(漏らさない)。rows は今回の高・中を全部どこかの行に入れる。`;
const groups = JSON.parse(fs.readFileSync(GROUPS, 'utf8')).filter((g) => !ONLY.length || ONLY.includes(g.name));
const fmt = (r) => `${r.id}｜${r.priority}｜${r.scene}｜${r.size || ''}｜${r.what}${r.mark ? `｜印:${r.mark}` : ''}`;
const reqs = [];
for (const g of groups) {
  // 大きいまとまりは前回の件で分ける(今回の件は全部付ける)
  const CH = Number(optv('--chunk', '90'));
  for (let i = 0; i < Math.max(1, g.prev.length); i += CH) {
    const prev = g.prev.slice(i, i + CH);
    const n = reqs.length + 1;
    reqs.push({ custom_id: `m${String(n).padStart(3, '0')}`, area: g.name, part: i / CH,
      request: { system: SYSTEM, cache_system: true, max_tokens: 32000, effort: 'high',
        messages: [{ role: 'user', content: [{ type: 'text', text: `まとまり: ${g.name}${g.prev.length > CH ? `(前回の件を分けて渡す ${i / CH + 1}つ目。rows は今回の件のうち、この前回の件に関わる物と、どれにも関わらない物は1つ目だけで出す)` : ''}\n今回撮った場面: ${g.scenes.join(' / ')}\n\n前回の件(番号｜優先度｜場面｜大きさ｜何が悪いか｜印):\n${prev.map(fmt).join('\n') || '(無し)'}\n\n今回の件(番号｜優先度｜場面｜大きさ｜何が悪いか):\n${g.cur.map(fmt).join('\n') || '(無し)'}` }] }] } });
  }
}
tb.run({ out: OUT, label: 'at2611e-cmp', reqs, maxUsd: 10, onResults: (parsed, usd) => {
  const prev = [], rows = [];
  for (const p of parsed) if (p.json) {
    (p.json.prev || []).forEach((x) => prev.push({ group: p.meta.area, ...x }));
    (p.json.rows || []).forEach((x) => rows.push({ group: p.meta.area, ...x }));
  }
  fs.writeFileSync(path.join(OUT, 'compare.json'), JSON.stringify({ usd, prev, rows }, null, 1));
  const s = (k) => prev.filter((x) => x.status === k).length;
  const c = (k) => rows.filter((x) => x.priority === k).length;
  console.log(`前回の件 ${prev.length}: 直り済み ${s('直り済み')}・残り ${s('残り')}・ぶり返し ${s('ぶり返し')}・不明 ${s('不明')} / 台帳の行 ${rows.length}(高 ${c('高')}・中 ${c('中')}・低 ${c('低')})`);
} }).catch((e) => { console.error(e.message); process.exit(1); });
