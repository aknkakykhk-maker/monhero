#!/usr/bin/env node
// 部分クローン(blob:none)で、ファイルの中身を取り寄せて2分ほど止まる git の命令を、打つ前に止めて代わりを教える(PreToolUse・Bash)。
//
// 【なぜあるか】クラウドの会話のリポジトリは、中身を要る時に取り寄せる形になっている。2026-12-21・22 に、別々の会話が
// `git ls-tree -l`(全ファイルの大きさ = 全ファイルの中身が要る)と、引き継ぎ枝の --depth なしの fetch で2分ずつ止まった。
// 文に書いても新しい会話がまた踏むので、道具で止める(2026-12-22 窓口)。
// 【止めるのは】この2つだけ。引用符の中・ヒアドキュメントの中の文では止めない。部分クローンでない所・判断がつかないときは通す。
//   どうしても要るときは、命令の頭に SLOW_GIT_OK=1 を付ける。
//   echo '{"tool_name":"Bash","tool_input":{"command":"git ls-tree -rl HEAD"}}' | node tools/hooks/slow-git-guard.js
'use strict';
const fs = require('fs');
const path = require('path');

// 文として書かれた所を外して、実際に打つ命令だけにする
const bare = command => String(command || '')
  .replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2(?=\n|$)/g, ' ')
  .replace(/'[^']*'/g, "''").replace(/"(?:\\.|[^"\\])*"/g, m => (/^"[\w./:+-]*"$/.test(m) ? m.slice(1, -1) : '""'));

// 止めるなら理由の文、通すなら ''
function judge(command) {
  if (/\bSLOW_GIT_OK=1\b/.test(command)) return '';
  for (const part of bare(command).split(/[;&|\n()`]+/)) {
    const m = /^\s*(?:(?:time|timeout\s+\S+|do|then|else|!)\s+)*git\s+(?:-[Cc]\s+\S+\s+)*(ls-tree|fetch)\b(.*)$/.exec(part);
    if (!m) continue;
    if (m[1] === 'ls-tree' && /\s(-[a-zA-Z]*l[a-zA-Z]*|--long)(?=\s|$)/.test(m[2])) {
      return 'git ls-tree -l は、大きさを出すために全ファイルの中身を取り寄せて2分ほど止まります。手元の大きさなら: git ls-files -z <道> | xargs -0 stat -c "%s %n" / 名前だけなら -l を外す。どうしても要るなら頭に SLOW_GIT_OK=1 を付けてください。';
    }
    if (m[1] === 'fetch' && /\bchappy\//.test(m[2]) && !/\s--depth[= ]/.test(m[2])) {
      return '引き継ぎ枝(chappy/)を --depth なしで取ると、長い履歴を取り寄せて2分ほど止まります。git fetch -q --depth=1 origin chappy/<枝> で取り、git show FETCH_HEAD:<道> で読んでください。1枚だけなら gh api でも読めます。どうしても要るなら頭に SLOW_GIT_OK=1 を付けてください。';
    }
  }
  return '';
}
function partial(root) {
  try { return /partialclonefilter\s*=/i.test(fs.readFileSync(path.join(root, '.git', 'config'), 'utf8')); } catch (e) { return false; }
}
function main() {
  let data; try { data = JSON.parse(fs.readFileSync(0, 'utf8')); } catch (e) { return 0; }
  const why = data && data.tool_name === 'Bash' ? judge(data.tool_input && data.tool_input.command) : '';
  if (!why || !partial(path.join(__dirname, '..', '..'))) return 0;
  process.stderr.write(why + '\n');
  return 2;
}
if (require.main === module) { let code = 0; try { code = main(); } catch (e) { code = 0; } process.exit(code); }
module.exports = { judge, bare };
