#!/usr/bin/env node
// 部の会話の文脈が大きくなったら「区切りで引き継ぎメモを作って会話を替える」と知らせる(Claude Code の UserPromptSubmit フック)。
//
// 【なぜあるか】
// 会話が長いまま続くと、返事のたびにその全部を読み直す。「大きくなったら替える」を覚えておくのではなく、機械が測って知らせる
// (2026-11-11 社長「トークンを無駄に使わない仕組み」案A)。
//
// 【測るもの】(目安は tools/team/routing.json の「区切り」)
//   文脈の大きさ … いちばん新しい返事で読んだトークン数(記録の usage)。やりとりの回数・公開の件数では知らせない
//   (2026-12-22 社長「1から立て直すのが無駄な気がしてならない」→ 同じ機能の続きは同じ会話・文脈が50万を超えたら区切りで替える)
// ★要約(/compact・自動の要約も同じ)のあとは、次の返事の大きさから測り直す。直後は0なので知らせない。
//   トランスクリプトには、要約の境目の行({type:'system', subtype:'compact_boundary'})と、要約文の行({isCompactSummary:true})が残る
// 超えた時に1回、そのあとは「くり返しのトークン」ぶん増えるごとに1回。窓口には出さない(自動の要約に任せる・r1218-010)。
//
// 【止めない】知らせるだけ。何が起きても終了コード 0(このフックのせいで会話が止まらないように)。
//   echo '{"transcript_path":"<jsonl>"}' | node tools/hooks/session-length-nudge.js
'use strict';
const fs = require('fs');
const path = require('path');

// → { prompts 最後の要約のあとのやりとり, tokens いまの文脈, before 1つ前の頼みの時の文脈, compacts }
function count(transcriptPath) {
  let prompts = 0, compacts = 0, tokens = 0, at = 0, prevAt = 0, answered = false;
  const text = fs.readFileSync(transcriptPath, 'utf8');
  for (const line of text.split('\n')) {
    if (!line) continue;
    // 速く通すため、返事の行は JSON にせず usage の数だけ拾う(本文に写した usage は引用符の前に \ が付くので当たらない)
    if (line.includes('"type":"assistant"') && !line.includes('"isSidechain":true')) {
      const num = k => Number((new RegExp(`(?<!\\\\)"${k}":(\\d+)`).exec(line) || [])[1] || 0);
      const t = num('input_tokens') + num('cache_read_input_tokens') + num('cache_creation_input_tokens');
      if (t) { tokens = t; answered = true; }
      continue;
    }
    const isUser = line.includes('"type":"user"');
    const maybeCompact = line.includes('compact_boundary') || line.includes('isCompactSummary');
    if (!isUser && !maybeCompact) continue;
    let e; try { e = JSON.parse(line); } catch (err) { continue; }
    // 要約の境目・要約文: 本文に「compact_boundary」と書いてあるだけの行(道具の結果・会話の文)は、外側の印を見るので当たらない
    if (e && ((e.type === 'system' && e.subtype === 'compact_boundary') || e.isCompactSummary === true)) {
      if (e.type === 'system') compacts++;
      prompts = tokens = at = prevAt = 0; answered = false;
      continue;
    }
    const c = e && e.message && e.message.content;
    if (e.type === 'user' && !e.isMeta && !e.isSidechain) {
      const isPrompt = typeof c === 'string' || (Array.isArray(c) && c.some(b => b && b.type === 'text') && !c.some(b => b && b.type === 'tool_result'));
      if (isPrompt) { prompts++; prevAt = at; at = tokens; answered = false; }
    }
  }
  // いまの頼みがもう記録に入っているときも、まだのときも、「1つ前の頼みの時」と比べる
  return { prompts, tokens, before: answered ? at : prevAt, compacts };
}

// 窓口の会話かどうか。窓口は会話を替えずに自動の要約で続ける(台帳 2026-11-11・r1218-010)。クラウドの会話の番号は環境変数に「cse_<番号>」で入る
function isHq(hqSession, env) {
  const id = String(hqSession || '').replace(/^session_/, '');
  const now = String((env || {}).CLAUDE_CODE_REMOTE_SESSION_ID || '').replace(/^(cse|session)_/, '');
  return !!id && now === id;
}

function message(n, limit, opts) {
  // 窓口: 何も出さない。会話は替えず、要約は自動に任せ、社長に聞かない(2026-12-18 r1218-010「どうせ自動要約するから要約の質問なくしていいや」)
  if (opts && opts.hq) return '';
  const line = limit['文脈のトークン'], step = limit['くり返しのトークン'];
  if (n.tokens < line) return '';
  // 前の頼みの時から段が上がったときだけ出す(毎回は出さない)
  const stage = t => (t < line ? -1 : Math.floor((t - line) / step));
  if (stage(n.tokens) <= stage(n.before)) return '';
  const man = t => `${Math.round(t / 10000)}万`;
  // 部署: 要約(/compact)は頼まない。要約は窓口の会話だけ(2026-11-12 社長「ここ以外は要約しないんじゃないの？」)
  return `【文脈が大きい】この会話の文脈は約${man(n.tokens)}トークン(目安 ${man(line)})。いまの仕事の区切りがついたら、node tools/ctx.js handoff <自分の部> --write で引き継ぎメモを作り、窓口へ「会話を替えてほしい」と知らせる(docs/rules/SESSION_HANDOFF.md)。要約(/compact)は頼まない(要約は窓口の会話だけ)。作業の途中では替えない。やりかけの仕事は先に終わらせる。`;
}

// 窓口の自動の要約の設定を見張る(2026-11-12・決めごとの錠)。台帳 2026-11-11「窓口の autoCompactWindow は 700000」(2026-11-29 に 875000、2026-12-22 に 1000000 へ。クラウドは8割で走るので約78万)は
// 窓口の端末のユーザー設定(~/.claude/settings.json)にあり、リポジトリの検査から見えない。入れ物が作り直されると設定が消えても
// だれも気づかないので、窓口の会話でだけ、値が決めごとと違えば知らせる(最初の頼みと、そのあと「くり返し」回ごと)。
//   value … いまの設定の値(無ければ undefined)
function autoCompactNotice(value, n, limit, opts) {
  if (!(opts && opts.hq)) return '';
  const want = Number(limit['窓口の自動の要約']) || 1000000;
  if (Number(value) === want) return '';
  const k = Number(n.prompts) || 0;
  if (k !== 1 && k % limit['くり返し'] !== 0) return '';
  return `【窓口・自動の要約の設定が決めごとと違う】ユーザー設定(~/.claude/settings.json)の autoCompactWindow は ${value === undefined ? '未設定' : value}。台帳の決めごとは ${want}(文脈がそこまでたまったら自動で要約)。設定を ${want} に直す(直せないときは、社長に選択式で知らせる)。`;
}
function readAutoCompact(home) {
  try { return JSON.parse(fs.readFileSync(path.join(home, '.claude', 'settings.json'), 'utf8')).autoCompactWindow; } catch (e) { return undefined; }
}

function main() {
  let input = '';
  try { input = fs.readFileSync(0, 'utf8'); } catch (e) { return; }
  let data; try { data = JSON.parse(input); } catch (e) { return; }
  const p = data && data.transcript_path;
  if (!p || !fs.existsSync(p)) return;
  const limit = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'team', 'routing.json'), 'utf8'))['区切り'];
  const routing = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'team', 'routing.json'), 'utf8'));
  const n = count(p);
  const opts = { hq: isHq(routing['窓口の会話'], process.env) };
  const msg = [message(n, limit, opts), autoCompactNotice(readAutoCompact(require('os').homedir()), n, limit, opts)].filter(Boolean).join('\n');
  if (msg) process.stdout.write(msg + '\n');
}

if (require.main === module) { try { main(); } catch (e) { /* 知らせるだけの道具。失敗しても止めない */ } process.exit(0); }
module.exports = { count, message, isHq, autoCompactNotice, readAutoCompact };
