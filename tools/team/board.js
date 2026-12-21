#!/usr/bin/env node
// 受け持ちの表: だれが何の仕事を持っているか・役(窓口・検査係・マージ係・ミハリ…)の今の会話はどれかを、1つのファイルで引く。
//
//   node tools/ctx.js take "<仕事>" --as <名前> [--id r1222-004] [--role 検査係] … 仕事を取る。似た仕事を誰かが持っていれば止まる
//   node tools/ctx.js take --list                         … 進行中と止めている仕事
//   node tools/ctx.js hold <番号> --wait <誰> --what "<何>" … 止める(誰の何を待つかが無いと止められない)
//   node tools/ctx.js resume <番号> [--as <名前>]          … 再開する・担当を替える
//   node tools/ctx.js done <番号>                         … 済んだ
//   node tools/ctx.js who [役]                            … 役の今の会話
//   node tools/ctx.js who set <役> <session> [--name 名前] … 会話を替えたとき書き換える
//   どれも --dry で書かずに確かめる。take は中身の違う仕事だと確かめたら --anyway
//
// 【なぜあるか】(2026-12-22 台帳 r1222-008)
// 同じ仕事を2つの会話がやっていた(1日に3回)・会話を替えたのに止めた会話へ知らせが行き続けた・「社長の合図待ち」の思い込みで
// 準備済みの物が何時間も止まった。main のファイルだと PR が入るまでほかの会話から見えないので、引き継ぎの枝に置く。
// 書き込みは GitHub の「読んだ時の版と同じときだけ書ける」形(sha つき PUT)。先に誰かが書いていたら、読み直して確かめ直す。
'use strict';
const { spawnSync } = require('child_process');
const { loadRouting } = require('./lib');

const REPO = process.env.MH_BOARD_REPO || 'aknkakykhk-maker/monhero';
const BRANCH = process.env.MH_BOARD_BRANCH || 'chappy/beat-quest-handoff';
const FILE = 'docs/progress/beat-quest-handoff/board.json';
const EMPTY = () => ({ 役: {}, 仕事: [] });
const SAME = 0.6; // 題の似ている割合がこれ以上なら「同じ仕事かもしれない」

class Stop extends Error {}
const nowJst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');

// 題の似ている割合(2文字ずつの重なり。短いほうに対する割合)
function alike(a, b) {
  const grams = (s) => { const t = String(s).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, ''); const g = new Set(); for (let i = 0; i + 1 < t.length; i++) g.add(t.slice(i, i + 2)); return g; };
  const x = grams(a), y = grams(b);
  if (!x.size || !y.size) return 0;
  let n = 0; for (const g of x) if (y.has(g)) n++;
  return n / Math.min(x.size, y.size);
}
const open = (t) => t['仕事'].filter(j => j['状態'] !== '済み');
const find = (t, no) => { const j = open(t).find(x => String(x['番号']) === String(no)); if (!j) throw new Stop(`番号 ${no} の進行中の仕事がありません(node tools/ctx.js take --list)`); return j; };
const need = (v, msg) => { const s = String(v || '').trim(); if (!s || s.startsWith('--')) throw new Stop(msg); return s; };

// 表を1つの操作で変える(純粋な関数。書き込みが競合したら、新しい表でもう一度呼ぶ)
function apply(table, op, a, now) {
  const t = JSON.parse(JSON.stringify(table));
  if (!t['役'] || !Array.isArray(t['仕事'])) throw new Stop('受け持ちの表の形が違います(窓口へ)');
  if (op === 'take') {
    const title = need(a.title, '仕事の中身を書いてください: take "<仕事>" --as <名前>'), who = need(a.as, '--as <自分の名前> が要ります');
    const hit = open(t).find(j => (a.id && j.id === a.id) || alike(j['仕事'], title) >= SAME);
    if (hit && !a.anyway) throw new Stop(`もう取られています: ${line(hit)}\n  同じ仕事なら手を出さず、担当か窓口へ。中身が違うと確かめたら --anyway`);
    const no = t['仕事'].reduce((m, j) => Math.max(m, Number(j['番号']) || 0), 0) + 1;
    t['仕事'].push({ 番号: no, id: a.id || '', 仕事: title, 担当: who, 役: a.role || '', 状態: '進行中', 待ち: null, 始め: now, 更新: now });
    return { table: t, say: `取りました: ${no} 「${title}」(${who})。済んだら done ${no}・止めるなら hold ${no}` };
  }
  if (op === 'hold') {
    const j = find(t, a.no);
    j['待ち'] = { 誰: need(a.wait, '--wait <誰> が要ります(誰を待つか分からないなら、止めずに窓口へ聞く)'), 何: need(a.what, '--what "<何>" が要ります(何が来たら再開するか)') };
    j['状態'] = '止め'; j['更新'] = now;
    return { table: t, say: `止めました: ${line(j)}\n★この表は知らせを送りません。窓口へ「${j['待ち']['誰']}の『${j['待ち']['何']}』を待って止めた」と必ず知らせてください` };
  }
  if (op === 'resume') {
    const j = find(t, a.no);
    j['状態'] = '進行中'; j['待ち'] = null; j['更新'] = now; if (a.as) j['担当'] = need(a.as, '--as の名前');
    return { table: t, say: `再開しました: ${line(j)}` };
  }
  if (op === 'done') {
    const j = find(t, a.no);
    j['状態'] = '済み'; j['待ち'] = null; j['更新'] = now;
    // 済んだ物は新しい50件だけ残す(前の分は枝の記録にある)
    const old = t['仕事'].filter(x => x['状態'] === '済み').sort((p, q) => String(q['更新']).localeCompare(String(p['更新']))).slice(50);
    t['仕事'] = t['仕事'].filter(x => !old.includes(x));
    return { table: t, say: `済みにしました: ${j['番号']} 「${j['仕事']}」` };
  }
  if (op === 'role') {
    const role = need(a.role, '役の名前が要ります'), s = need(a.session, '会話の番号(session_…)が要ります');
    if (!/^session_[0-9A-Za-z]+$/.test(s)) throw new Stop('会話の番号は session_… の形で');
    if (role === '窓口') throw new Stop('窓口の番号は tools/team/routing.json の「窓口の会話」だけに書く(フックもそこを読む)');
    const was = t['役'][role];
    t['役'][role] = { 会話: s, 名前: a.name || (was && was['会話'] === s && was['名前']) || '', 更新: now };
    return { table: t, say: `${role} の今の会話: ${s}` + (was && was['会話'] !== s ? `(前は ${was['会話']}。前の会話へはもう送らない)` : '') };
  }
  throw new Stop(`知らない操作: ${op}`);
}

function line(j) {
  const w = j['待ち'] ? ` ─ ${j['待ち']['誰']}の「${j['待ち']['何']}」待ち` : '';
  return `${j['番号']} [${j['状態']}] ${j.id ? j.id + ' ' : ''}${j['仕事']}(${j['担当']}・${j['更新']})${w}`;
}

// GitHub とのやりとり。put は、読んだ時の sha と違えば 'conflict' を返す
function github() {
  const call = (args, input) => { const r = spawnSync('gh', ['api', ...args], { encoding: 'utf8', input, timeout: 60000, maxBuffer: 16 * 1024 * 1024 }); return { ok: r.status === 0, out: r.stdout || '', err: `${r.stderr || ''}${r.error ? r.error.message : ''}` }; };
  const route = `repos/${REPO}/contents/${FILE}`;
  return {
    get() {
      const r = call([`${route}?ref=${encodeURIComponent(BRANCH)}`]);
      if (r.ok) { const f = JSON.parse(r.out); return { sha: f.sha, table: JSON.parse(Buffer.from(f.content, 'base64').toString('utf8')) }; }
      if (/HTTP 404/.test(r.err)) {
        // 「表がまだ無い」と「枝が読めない」を分ける(読めないのに空の表で上書きしない)
        if (!call([`repos/${REPO}/branches/${encodeURIComponent(BRANCH)}`]).ok) throw new Stop(`引き継ぎの枝 ${BRANCH} が読めません`);
        return { sha: '', table: EMPTY() };
      }
      throw new Stop(`受け持ちの表を取り寄せられません: ${r.err.trim().slice(0, 200)}`);
    },
    put(table, sha, message) {
      const body = { message, branch: BRANCH, content: Buffer.from(JSON.stringify(table, null, 1) + '\n').toString('base64') };
      if (sha) body.sha = sha;
      const r = call(['-X', 'PUT', route, '--input', '-'], JSON.stringify(body));
      if (r.ok) return 'ok';
      if (/HTTP (409|422)/.test(r.err)) return 'conflict';
      throw new Stop(`受け持ちの表に書けません: ${r.err.trim().slice(0, 200)}`);
    },
  };
}

function change(io, op, args, { dry = false, now = nowJst(), tries = 5 } = {}) {
  for (let i = 0; i < tries; i++) {
    const cur = io.get();
    const r = apply(cur.table, op, args, now);
    if (dry) return `(--dry・書いていません) ${r.say}`;
    if (io.put(r.table, cur.sha, `受け持ちの表: ${op} ${args.no || args.role || args.title || ''}`.slice(0, 80)) === 'ok') return r.say;
  }
  throw new Stop('ほかの会話の書き込みと続けてぶつかりました。少し待ってもう一度');
}

function who(table, role) {
  const all = { 窓口: { 会話: loadRouting()['窓口の会話'], 名前: '統括部長モンヒロくん', 更新: '' }, ...table['役'] };
  const row = (k) => `${k}: ${all[k]['会話']}${all[k]['名前'] ? `(${all[k]['名前']})` : ''}${all[k]['更新'] ? ` ${all[k]['更新']} から` : ''}`;
  if (!role) return Object.keys(all).map(row).join('\n');
  const hit = Object.keys(all).filter(k => k === role);
  const near = hit.length ? hit : Object.keys(all).filter(k => k.includes(role));
  if (!near.length) throw new Stop(`「${role}」の役はまだ表にありません。今ある役: ${Object.keys(all).join('・')}(足す: who set ${role} <session>)`);
  return near.map(row).join('\n');
}

const VALUES = ['--as', '--id', '--role', '--wait', '--what', '--name'];
function parse(argv) {
  const pos = [], o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (VALUES.includes(a)) { const v = argv[++i]; if (v === undefined || v.startsWith('--')) throw new Stop(`${a} の値がありません`); o[a.slice(2)] = v; }
    else if (['--dry', '--anyway', '--list'].includes(a)) o[a.slice(2)] = true;
    else if (a.startsWith('--')) throw new Stop(`知らない指定: ${a}`);
    else pos.push(a);
  }
  return { pos, o };
}

function run(cmd, argv, io = github()) {
  const { pos, o } = parse(argv);
  if (cmd === 'who' && pos[0] === 'set') return change(io, 'role', { role: pos[1], session: pos[2], name: o.name }, o);
  if (cmd === 'who') {
    if (pos[0] === '窓口') return who(EMPTY(), '窓口'); // 手元だけで答えられる
    return who(io.get().table, pos[0]);
  }
  if (cmd === 'take' && (o.list || !pos.length)) {
    const rows = open(io.get().table);
    const sort = (s) => rows.filter(j => j['状態'] === s).map(line);
    const held = sort('止め');
    return [...(held.length ? ['■止めている(待つ相手を確かめる)', ...held] : []), '■進行中', ...(sort('進行中').length ? sort('進行中') : ['(なし)'])].join('\n');
  }
  if (cmd === 'take') return change(io, 'take', { title: pos.join(' '), as: o.as, id: o.id, role: o.role, anyway: o.anyway }, o);
  if (['hold', 'resume', 'done'].includes(cmd)) return change(io, cmd, { no: pos[0], wait: o.wait, what: o.what, as: o.as }, o);
  throw new Stop('使い方: take / hold / resume / done / who(このファイルの先頭)');
}

if (require.main === module) {
  try { console.log(run(process.argv[2], process.argv.slice(3))); } catch (e) { console.error(`NG: ${e.message}`); process.exit(1); }
}
module.exports = { alike, apply, change, who, run, parse, EMPTY, Stop };
