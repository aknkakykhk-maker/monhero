#!/usr/bin/env node
// 部の会話が「CI・検査・公開の終わりを待つ」と書いて会話を終えようとしたら、終える前に1回だけ止める(Claude Code の Stop フック)。
//
// 【なぜあるか】(2026-12-05 社長「止まってるとか最近多くない？時間たっても全然進まない」・台帳 r1205-046)
// 部の会話が「CI 待ち」「検査の結果を待ちます」と書いて終えると、CI の終わりは会話に届かないので、窓口が気づいて声をかけるまで
// そのまま止まる(12/5 ビート部は50分)。裏で回した命令(Bash の run_in_background)は終わると会話に知らせが届くので、
// 「裏で回してある」ならそのまま終えてよい。そうでない待ちを機械で止める。
//
// 【止めるのは】クラウドの部の会話(環境変数 CLAUDE_CODE_REMOTE_SESSION_ID があり、窓口の会話でない)で、
//   最後の返事に「(CI・検査・ビルド・公開・Actions など)を待つ」の言い方があり、次のどれも無いとき:
//     ・「裏で回し中」(裏で回した命令の終わりを待っている。知らせが届く)
//     ・【報告】の印(仕事が済んだ・ミハリ待ち・判断待ち・引き継ぎの報告。窓口が読む)
// 【止め方】標準出力へ {"decision":"block","reason":...}。2回目(stop_hook_active)は止めない(止め続けない)。
//   入力が読めないなど判断がつかないときは何もしない(会話を止めない)。
//   echo '{"transcript_path":"<jsonl>"}' | CLAUDE_CODE_REMOTE_SESSION_ID=cse_xxx node tools/hooks/no-idle-wait.js
'use strict';
const fs = require('fs');
const path = require('path');
const { lastReplyTexts } = require('./hq-table-as-image.js');

const strip = (s) => String(s || '').replace(/^(cse|session)_/, '');
// 部の会話か(クラウドの会話で、窓口ではない)
function isDept(hqSession, env) {
  const now = strip((env || {}).CLAUDE_CODE_REMOTE_SESSION_ID);
  return !!now && now !== strip(hqSession);
}

const WAIT = /(CI|Actions|検査|チェック|ビルド|公開|デプロイ|反映|run-checks)[^。\n]{0,24}?(待ち|待って|待つ|待機)/;
const FINE = /裏で回し中|【報告】/;
// 最後の返事が「届かない物を待って終える」形なら、その一節を返す。そうでなければ ''
function idleWait(text) {
  const t = String(text || '').replace(/```[\s\S]*?```/g, '');
  if (FINE.test(t)) return '';
  // 「待たずに」「待って会話を終えない」など、待たないと言っている文は外す
  for (const line of t.split('\n')) {
    const m = line.match(WAIT);
    if (m && !/待たず|待って(会話を)?(終え|止ま)ない|待ちません|待たない/.test(line)) return line.trim().slice(0, 80);
  }
  return '';
}

function main() {
  let input;
  try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch (e) { return; }
  if (input.stop_hook_active) return;
  const hq = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'team', 'routing.json'), 'utf8'))['窓口の会話'];
  if (!isDept(hq, process.env)) return;
  const p = input && input.transcript_path;
  if (!p || !fs.existsSync(p)) return;
  const texts = lastReplyTexts(p);
  const hit = idleWait(texts[texts.length - 1]);
  if (!hit) return;
  process.stdout.write(JSON.stringify({
    decision: 'block',
    reason: `待って会話を終えようとしています(「${hit}」)。CI・検査・公開の終わりは会話に届かないので、このまま終えると止まります(台帳 r1205-046)。`
      + '①待つ命令を裏で回してあるなら(Bash の run_in_background。終わると知らせが届く)、返事の最後に「裏で回し中: <命令>」と書いて終える。'
      + '②回していないなら、待たずに先へ進む(公開は node tools/ctx.js ship "<題>" が取り込み・送る・マージまでやる。本番の公開まで見るなら --wait-deploy を付けて裏で回す)。'
      + '③仕事が済んだ・ミハリ待ち・判断待ちなら、返事の1行目に【報告】の印を付けて書き直す。',
  }));
}

if (require.main === module) { try { main(); } catch (e) { /* 判断がつかないときは止めない */ } process.exit(0); }
module.exports = { idleWait, isDept };
