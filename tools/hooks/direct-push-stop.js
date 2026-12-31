#!/usr/bin/env node
// PR が開いている枝への素の git push と、PR を直に作る gh api を止めて、検査の順番の道具(ci-turn push)を教える(PreToolUse・Bash)。
//
// 【なぜあるか】(2026-12-31 社長 r1226-704「作る」)送る道具を通した割合が、12/28 の77%から 12/31 は7%まで落ちていた。
// 道具を通らないと、重い直しを10台で回す印が付かない(対象14回のうち4台のままだった10回は、全部通っていなかった)。
// 文に書いても忘れるので、打つ前に道具で止める。
// 【止めるのは】検査が動く物だけ: ① PR が開いている枝への push ② main への PR を作る gh api。
//   PR の無い枝・引き継ぎの枝(chappy/)・絵の受け取り(art/)・枝の削除・ほかのリポジトリは通す。
//   枝や PR が確かめられない時(通信の失敗・変数で書いた枝の名前)も通す(送れなくしない)。
//   どうしても直に送る時は、命令の頭に DIRECT_PUSH="<理由>" を付ける。
//   echo '{"tool_name":"Bash","cwd":"/home/user/monhero","tool_input":{"command":"git push"}}' | node tools/hooks/direct-push-stop.js
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { bare } = require('./slow-git-guard');

const SLUG = 'aknkakykhk-maker/monhero';
const FREE = /^(main$|chappy\/|art\/)/; // main は GitHub の保護が断る
const LEAD = String.raw`^\s*(?:(?:time|timeout\s+\S+|do|then|else|!)\s+)*(?:\w+=\S*\s+)*`;
const TAKES = new Set(['-o', '--push-option', '--receive-pack', '--exec', '--repo']);
const escaped = command => /\bDIRECT_PUSH=(?:"[^"\s][^"]*"|'[^'\s][^']*'|[^\s"']+)/.test(String(command || ''));

// 命令の文 → 送る物の並び [{ dir, ref }]。ref が '' は「今の枝」、dir が '' は「今の場所」
function pushes(command) {
  const out = []; let dir = '';
  for (const part of bare(command).split(/[;&|\n()`]+/)) {
    const cd = new RegExp(LEAD + String.raw`cd\s+(\S+)`).exec(part);
    if (cd) { dir = /[$~]|""|''/.test(cd[1]) ? null : cd[1]; continue; }
    const m = new RegExp(LEAD + String.raw`git\s+((?:-[Cc]\s+\S+\s+)*)push\b(.*)$`).exec(part);
    if (!m) continue;
    const at = /-C\s+(\S+)/.exec(m[1])?.[1], where = at === undefined ? dir : /[$~]|""|''/.test(at) ? null : at;
    if (where === null) continue; // どこで打つか分からない
    const words = m[2].trim().split(/\s+/).filter(Boolean), refs = []; let skip = false;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (/^\d?>/.test(w)) { if (/^\d?>+$/.test(w)) i++; continue; }
      if (['--delete', '-d', '--dry-run', '-n', '--tags', '--help'].includes(w)) skip = true;
      if (TAKES.has(w)) { i++; continue; }
      if (!w.startsWith('-')) refs.push(w);
    }
    if (skip) continue;
    const specs = refs.slice(1); // 1つ目は送り先(origin)
    if (!specs.length) { out.push({ dir: where, ref: '' }); continue; }
    for (const s of specs) {
      if (/[$*]|""|''/.test(s) || s.startsWith(':')) continue; // 名前が分からない・枝の削除
      const to = s.replace(/^\+/, '').split(':').at(-1).replace(/^refs\/heads\//, '');
      out.push({ dir: where, ref: to === 'HEAD' ? '' : to });
    }
  }
  return out;
}
// main への PR を作る gh api か
function makesPr(command) {
  return bare(command).split(/[;&|\n()`]+/).some(part => new RegExp(LEAD + String.raw`gh\s+api\s`).test(part) &&
    new RegExp(`\\s/?repos/${SLUG}/pulls(?=\\s|$)`).test(part) &&
    !/(?:-X|--method)[\s=]*"?(?:GET|HEAD)\b/.test(part) && /\s(?:-[fF]|--(?:raw-)?field|--input|(?:-X|--method)[\s=]*"?POST)\b/.test(part));
}
const sh = (cmd, args, cwd) => { const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 6000 }); return r.status === 0 ? r.stdout.trim() : null; };
const io = {
  branch: dir => sh('git', ['branch', '--show-current'], dir),
  ours: dir => (sh('git', ['remote', 'get-url', 'origin'], dir) || '').replace(/\.git$/, '').endsWith(SLUG),
  // 開いている PR の番号。無ければ 0・分からなければ null
  pr: ref => { try { const j = JSON.parse(sh('gh', ['api', `repos/${SLUG}/pulls?state=open&head=${SLUG.split('/')[0]}:${encodeURIComponent(ref)}`])); return Array.isArray(j) ? (j[0]?.number || 0) : null; } catch { return null; } },
};
function judge(command, cwd, x = io) {
  if (escaped(command)) return '';
  if (makesPr(command)) return 'PR は直に作らず、検査の順番の道具を通してください(コミットしてから、裏で回す):\n  node tools/ctx.js ci-turn push "<PR の題>" [--body-file <本文のファイル>]\n枝を送り、空きを待ち、重い直しなら10台の印を付けて PR を作ります。どうしても直に作る時は、頭に DIRECT_PUSH="<理由>" を付けてください。';
  for (const p of pushes(command)) {
    const dir = path.resolve(cwd || '.', p.dir || '.');
    if (!x.ours(dir)) continue;
    const ref = p.ref || x.branch(dir);
    if (!ref || FREE.test(ref)) continue;
    const n = x.pr(ref);
    if (n) return `${ref} には PR #${n} が開いています。素の git push では、検査の台の順番と、重い直しを10台で回す印が付きません。代わりに(コミットしてから、裏で回す):\n  node tools/ctx.js ci-turn push\n急ぎなら --urgent "<理由>"、速い検査の赤を承知で送るなら --red-ok "<理由>"。道具が壊れているなど、どうしても直に送る時は、頭に DIRECT_PUSH="<理由>" を付けてください。`;
  }
  return '';
}
function main() {
  let data; try { data = JSON.parse(fs.readFileSync(0, 'utf8')); } catch (e) { return 0; }
  const why = data && data.tool_name === 'Bash' ? judge(data.tool_input && data.tool_input.command, data.cwd) : '';
  if (!why) return 0;
  process.stderr.write(why + '\n');
  return 2;
}
if (require.main === module) { let code = 0; try { code = main(); } catch (e) { code = 0; } process.exit(code); }
module.exports = { judge, pushes, makesPr };
