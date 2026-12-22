#!/usr/bin/env node
// 「文脈が大きい」の知らせ(session-length-nudge.js)が、最後の要約(/compact)のあとの大きさで決まるかを、偽のトランスクリプトで確かめる
// (2026-11-11 社長「そこちゃんとしてくれないと信用できない」。要約した直後なのに、要約の前の数で知らせていた)。
//   node tools/hooks/session-length-nudge-compact-check.js
//   ① やりとりが何回でも、文脈が目安の前なら黙る。超えた時に知らせる
//   ② 要約の境目(system / compact_boundary)か要約文(isCompactSummary)で0に戻る。直後は何も知らせない
//   ③ 要約のあとは、次の返事の大きさで測る
//   ④ 本文や道具の結果に境目の名前や usage が書いてあるだけの行は、境目・大きさとして扱わない。サブエージェントの返事も数えない
//   ⑤ 要約のあとにまた大きくなったら知らせる(要約は勧めない)。同じ段の中では1回だけ
//   ⑥ フックを実際に起動しても同じ
//   ⑦ 窓口には出さない
const fs = require('fs');
const os = require('os');
const path = require('path');
const checkChild = require('../team/check-child');
const hook = require('./session-length-nudge.js');
const limit = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'team', 'routing.json'), 'utf8'))['区切り'];

let failed = 0;
const ok = (cond, label, detail = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!cond) failed++; };

const user = (text) => JSON.stringify({ type: 'user', message: { role: 'user', content: text } });
const toolResultUser = (text) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'x', content: text }] } });
const reply = (tokens, o = {}) => JSON.stringify({ type: 'assistant', ...o, message: { role: 'assistant', content: [{ type: 'text', text: '返事' }], usage: { input_tokens: 2, cache_read_input_tokens: tokens - 12, cache_creation_input_tokens: 10, output_tokens: 5 } } });
const boundary = () => JSON.stringify({ type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', compactMetadata: { trigger: 'manual', preTokens: 120000 } });
const summary = () => JSON.stringify({ type: 'user', isCompactSummary: true, message: { role: 'user', content: 'This session is being continued from a previous conversation… (要約)' } });
const many = (n, f) => Array.from({ length: n }, f);
const write = (name, lines) => { const p = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nudge-')), name); fs.writeFileSync(p, lines.join('\n') + '\n'); return p; };

const LINE = limit['文脈のトークン'], STEP = limit['くり返しのトークン'];
const turns = (n, from, to) => many(n, (_, i) => [user(`頼み${i}`), reply(Math.round(from + (to - from) * (i + 1) / n))]).flat();
const told = m => m.includes('【文脈が大きい】');

// ① 回数では知らせない・大きさで知らせる
{
  const small = hook.count(write('a.jsonl', turns(300, 100000, LINE - 1000)));
  ok(small.prompts === 300 && small.tokens === LINE - 1000 && hook.message(small, limit) === '', '① やりとり300回でも、目安の前なら黙る', JSON.stringify(small));
  ok(told(hook.message(hook.count(write('a2.jsonl', [...turns(5, 100000, LINE - 1000), user('次'), reply(LINE + 10)])), limit)), '① 目安を超えたら知らせる');
}
// ② ③ 要約のあとから
{
  const big = turns(80, 100000, LINE + STEP * 5);
  for (const [name, cut] of [['境目と要約文', [boundary(), summary()]], ['境目だけ', [boundary()]], ['要約文だけ', [summary()]]]) {
    const z = hook.count(write('b.jsonl', [...big, ...cut]));
    ok(z.prompts === 0 && z.tokens === 0 && hook.message(z, limit) === '', `② ${name}の直後は0に戻り、何も知らせない`, JSON.stringify(z));
    const n = hook.count(write('c.jsonl', [...big, ...cut, user('あと'), reply(105000)]));
    ok(n.prompts === 1 && n.tokens === 105000 && hook.message(n, limit) === '', `③ ${name}のあとは、次の返事の大きさで測る`, JSON.stringify(n));
  }
}
// ④ 文中の言葉は数えない
{
  const n = hook.count(write('f.jsonl', [user('頼み'), reply(200000), toolResultUser('{"subtype":"compact_boundary"} isCompactSummary "type":"assistant" "cache_read_input_tokens":900000'), user('compact_boundary について教えて')]));
  ok(n.prompts === 2 && n.compacts === 0 && n.tokens === 200000, '④ 文中に書いてあるだけの物は、境目にも大きさにもしない', JSON.stringify(n));
  const side = hook.count(write('f2.jsonl', [user('頼み'), reply(200000), reply(900000, { isSidechain: true })]));
  ok(side.tokens === 200000, '④ サブエージェントの返事の大きさは数えない', JSON.stringify(side));
}
// ⑤ 要約のあとにまた大きくなる・同じ段では1回だけ。いまの頼みが記録に入る前でも後でも同じ答え
{
  const base = [...turns(50, 100000, 700000), boundary(), summary(), ...turns(30, 100000, LINE - 100), user('超える仕事'), reply(LINE + 100)];
  const n = hook.count(write('g.jsonl', base)), m = hook.message(n, limit);
  ok(n.compacts === 1 && told(m) && m.includes('要約(/compact)は頼まない'), '⑤ 要約のあとにまた超えたら知らせる(要約は勧めない)', JSON.stringify(n));
  ok(told(hook.message(hook.count(write('g1.jsonl', [...base, user('いまの頼み')])), limit)), '⑤ いまの頼みがもう記録に入っていても、同じように知らせる');
  const again = [...base, user('次の頼み'), reply(LINE + 5000)];
  ok(hook.message(hook.count(write('g2.jsonl', again)), limit) === '' && hook.message(hook.count(write('g3.jsonl', [...again, user('いま')])), limit) === '', '⑤ 同じ段の中では、2回目を出さない');
  ok(told(hook.message(hook.count(write('g4.jsonl', [...again, user('次'), reply(LINE + STEP + 1)])), limit)), '⑤ 1段増えたら、また知らせる');
}
// ⑥ フックを実際に起動して、標準入力から
{
  const env = { ...process.env }; delete env.CLAUDE_CODE_REMOTE_SESSION_ID; // 窓口の会話で回しても部署の知らせ方で確かめる
  const run = (p) => checkChild('node', [path.join(__dirname, 'session-length-nudge.js')], { input: JSON.stringify({ transcript_path: p }), env });
  const big = [...turns(10, 100000, LINE - 100), user('次'), reply(LINE + 100)];
  const rb = run(write('h.jsonl', big)), ra = run(write('i.jsonl', [...big, boundary(), summary(), user('要約のあとの頼み')]));
  ok(rb.status === 0 && told(rb.stdout), '⑥ 目安を超えた記録では、フックが知らせる', rb.stdout.slice(0, 50));
  ok(ra.status === 0 && ra.stdout.trim() === '', '⑥ 要約のあとの記録では、フックは何も出さない', ra.stdout.slice(0, 50));
}
// ⑦ 窓口の会話には、どれだけ長くても長さの知らせを出さない(自動の要約に任せる・2026-12-18 r1218-010「要約の質問なくしていいや」)
{
  for (const n of [{ prompts: 40, tokens: LINE, before: 0, compacts: 0 }, { prompts: 200, tokens: LINE * 2, before: 0, compacts: 1 }]) ok(hook.message(n, limit, { hq: true }) === '', '⑦ 窓口には、要約の問いも「替える」も出さない');
  const routing = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'team', 'routing.json'), 'utf8'));
  ok(hook.isHq(routing['窓口の会話'], { CLAUDE_CODE_REMOTE_SESSION_ID: 'cse_' + routing['窓口の会話'].replace(/^session_/, '') }), '⑦ 窓口の番号(cse_…)を窓口と見分ける');
  ok(!hook.isHq(routing['窓口の会話'], { CLAUDE_CODE_REMOTE_SESSION_ID: 'cse_ほかの部署' }) && !hook.isHq(routing['窓口の会話'], {}), '⑦ ほかの会話・番号が無いときは窓口にしない');
}
console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);
