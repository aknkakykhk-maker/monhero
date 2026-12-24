#!/usr/bin/env node
// 窓口が新しい会話を作るときの、モデルと依頼文(create_session に渡すもの)を作る。
//
//   node tools/ctx.js newsession <部> "<仕事の文>"            … title / model / effort / prompt を出す
//   node tools/ctx.js newsession <部> "<仕事>" --name ナカヨシ10 … 会話の名前(担当の名前)
//   node tools/ctx.js newsession <部> "<仕事>" --kind design   … 種類を自分で決める(watch / small / run / build / design / final / tool)
//   node tools/ctx.js newsession <部> "<仕事>" --failed 2      … 同じ不具合を直した回数
//   node tools/ctx.js newsession <部> "<仕事>" --from <メモ>   … 前の担当のメモを名指しする(まだ枝にあるなら 枝:道)
//   node tools/ctx.js newsession <部> "<仕事>" --to <session>  … 報告先(既定は窓口。社員なら部長の会話)
//
// 【なぜあるか】
// 依頼文を毎回手で書くと、長くなり(共通の決まりを貼り直す)、モデルも毎回同じ高いものになっていた。
// モデルは表(routing.json)から、読むものは「CLAUDE.md・部の手引き1枚・決めごとの絞り込み・引き継ぎメモ」だけに
// 機械でそろえる(2026-11-11 社長「トークンを無駄に使わない仕組み」案A・B・F)。
'use strict';
const { findDept, cut, deptList, loadRouting } = require('./lib');
const { pick, effortOf } = require('./model-pick');
const memos = require('./memo-pick');
const { linesNear } = require('./requests');

const HQ = loadRouting()['窓口の会話']; // 窓口の番号は routing.json の1か所だけに書く

// 会話の題(Claude アプリの一覧に出る)。2026-11-20 社長「API はセッション名わかりやすくして」:
//   台帳の番号(r1119-024②)や丸数字が題を埋め、API を使う会話かどうかが28字で切れて見えなかった。
//   API を使う仕事は頭に [API] を付け、番号と丸数字と中身のない括弧は題から外す(依頼文には残る)
const sessionTitle = (dept, who, job) => {
  const raw = String(job || '').replace(/\s+/g, ' ');
  const api = /API|Claude API|分析の入り口/i.test(raw);
  const clean = raw
    .replace(/r\d{4}-\d{3}[①-⑳]?/g, '')                 // 台帳の番号
    .replace(/^[①-⑳]/, '').replace(/[(（][^)）]*[)）]/g, (g) => g.replace(/[①-⑳]/g, '')) // 頭と括弧の中の丸数字
    .replace(/(?<=[(（・、,\s])\d{3}(?=[・、,)）\s]|$)/g, '')  // 番号の続き(「・018・030」)
    .replace(/[(（][^)）]*[)）]/g, (g) => g.replace(/(?:Claude\s*)?API(?:\s*分析|\s*点検)?\s*[・、+]?/gi, '')) // 括弧の中の API の語(頭の [API] と重なる)
    .replace(/[(（]\s*[・、,+\s]*[)）]/g, '')               // 中身のない括弧
    .replace(/[(（]\s*[・、,+\s]+/g, (m) => m[0]).replace(/[・、,+\s]+([)）])/g, '$1')
    .replace(/[・、,+]{2,}/g, '・')
    .replace(/[(（]\s*[)）]/g, '')
    .replace(/\s{2,}/g, ' ').trim();
  // 2026-12-04 社長「何をしてるかのわかるタイトルのほうがいい。名前は最後につけるかんじで」: 仕事を先に、部と担当は最後
  return `${api ? '[API] ' : ''}${cut(clean, 36)} ─ ${dept} ${who}`;
};

function build(d, job, { name, kind, failed, to, from } = {}) {
  const r = pick(job, { kind, failed });
  const picked = from ? memos.read(from) : memos.choose(d.id, job);
  // 渡す事は依頼文に入れる。前はメモの場所だけを書き、メモが main に無いと何も届かなかった(2026-12-22 ミハリの交代)
  const given = picked ? memos.sections(picked.text) : {};
  const missing = picked ? memos.gaps(picked.text) : [];
  const warn = [];
  if (picked && !from) warn.push(`前のメモを道具が選んだ: ${picked.path}(${picked.why})。違うなら --from で名指しする`);
  if (missing.length) warn.push(`前の担当のメモに欠けがある(前の会話に書き足させてから作る):`, ...missing.map(m => '  ・' + m));
  if (!picked && /続き|引き継|交代|残りの|前の担当/.test(job)) warn.push('続きの仕事に見えるのに、前の担当のメモが無い。node tools/ctx.js handoff <部> --write で書かせ、--from <メモ>(まだ枝なら 枝:道)で渡す');
  const who = name || d['部長'];
  const P = [];
  P.push(`あなたは「${who}」。モンヒロ社(ゲーム「モンスターヒーロー」の開発)の${d['部']}の担当です。窓口(統括部長モンヒロくん ${HQ})からの依頼です。会話・報告・コミットはすべて日本語。`);
  P.push('');
  P.push('■最初に読むもの(これだけ。ほかは要るときに要る節だけ)');
  P.push('1. CLAUDE.md(自動で読まれる。守ることの本文)');
  P.push(`2. docs/depts/${d.id}.md(受け持つファイル・入口の関数・回す検査・関係する決まり)`);
  P.push(`3. node tools/ctx.js decisions ${d.id}(いま効いている進め方の決めと、部に関わる最近の決めごと。台帳は開かない)`);
  if (picked) P.push(`4. ${picked.path}(前の担当の引き継ぎメモ${picked.branch ? `。まだ main に無い。枝 ${picked.branch} にある` : ''}。前の会話そのものは読みに行かない)`);
  P.push('');
  P.push('■仕事');
  P.push(job);
  P.push('');
  if (Object.values(given).some(Boolean)) {
    P.push('■前の担当から渡された事(ここから始める。調べ直さない。違うと分かったら窓口へ)');
    for (const { key } of memos.SECTIONS) if (given[key]) P.push(`【${key}】`, given[key].length > 1200 ? given[key].slice(0, 1200) + '…(続きはメモ)' : given[key]);
    P.push('');
  }
  // この部の完了でない頼み(追跡表)。会話が替わっても頼みが消えないように、依頼文に毎回入れる(2026-11-14 社長「お願いしたのに漏れてるの多い」)
  const todo = linesNear(d.id, job);
  if (todo.total && d.id !== 'hq') {
    P.push(`■この部の完了でない頼み(追跡表・${todo.total} 件${todo.near ? '。下は今回の仕事に関わりそうな物。入る物は一緒に済ませ、入らない物は報告に「残り」と書く' : ''})`);
    for (const l of todo.lines) P.push(l);
    const rest = todo.total - todo.lines.length;
    if (rest) P.push(`- ${todo.near ? 'ほか' : '今回の仕事と重なる物は見つからず。'}${rest} 件は窓口が追っている(見るなら node tools/ctx.js todo ${d.id})`);
    P.push('');
  }
  // 守ること: CLAUDE.md・AGENTS.md・DECISIONS_NOW.md に本文がある物は、貼り直さない(2026-12-22 r1222-008)。
  // ここに書くのは、始めの一手・よく外す所・報告の形だけ。ことばは決めごとの錠(decision-locks.json)が見ているので、消すときは錠も直す
  P.push('■守ること(本文は CLAUDE.md。ここは始めの一手と、よく外す所だけ)');
  P.push('・最初に (cd tools && npm ci --no-audit --no-fund)(入れないと検査が0秒でNGになる)');
  P.push(`・手を動かす前に node tools/ctx.js take "<仕事>" --as ${who}。もう誰かが持っていたら手を出さず窓口へ。済んだら done <番号>`);
  P.push('・サブエージェントは使わない。Supabase には触れない(SQL の本文・配り直しの頼みは窓口へ)');
  P.push('・作業はリポジトリの中だけでする(r1119-065。外へ cd すると社長に許可の確認が出る)');
  P.push('・PR を出す前に AGENTS.md「PR とマージ」を読む。公開の前に node tools/ctx.js gate、送るのは node tools/ctx.js ship。マージするのは自分が作った PR だけ');
  if (d.id === 'kensa') P.push('・確かめる物は2つ: 「マージの前に必須」(保存データ・ランキング・値段・公開の印を入れる PR)は PR の枝で、「印を切って先にマージ」済みの新機能は main で印を入れた状態にして確かめる。見るだけで直さない。OK・NG は PR の番号つきで報告する');
  else P.push('・新機能は公開の印を切ったまま作る。見た目が変わる物は小さい直しも、マージの前に前後の写真を窓口へ送り、社長の OK をもらう(変わらない直しは待たない)');
  P.push('・CI・検査・公開の終わりを待って会話を終えない(知らせは届かず、そのまま止まる)。待つ物は裏で回し、その間に次をする');
  P.push('・見た目が変わるなら、止め絵を枝の docs/progress/ に入れ、決めごと(台帳の行・参考の絵)ごとに止め絵のどこで満たすかの突き合わせ表を一緒に送る');
  P.push('・止まるときは、誰の・何を待つかを hold に書き、窓口へ知らせる。判断が要る・結果がおかしい・2回やって駄目・権限で断られた、も同じ');
  if (r.kind.id === 'run') P.push('・道具の出力は全部読まない(上位・件数だけ。2>&1 | tail)。道具が足りないときは自分で作り込まず窓口へ');
  if (r.kind.id === 'tool') P.push('・道具の出力は小さく作る(既定は要約・件数・上位だけ。全部は --all や --json で)。作り終えたら回し方を1行で報告する');
  P.push('');
  P.push(`■報告: 済んだ時と止まった時だけ、最後の発言に書き、同じ中身を send_message で ${to || HQ} へ送る。1行目は 【報告】完了 /【報告】ミハリ待ち PR #番号 /【報告】ミハリ確認(マージ後) PR #番号 /【報告】判断待ち /【報告】引き継ぎ のどれか。続けて短く「何を直したか・PR番号・済ませた頼みの id(追跡表)・更新履歴の要否(要るなら文案)・本番で見る所」。残りの頼みは node tools/ctx.js todo ${d.id}`);
  return {
    title: sessionTitle(d['部'].replace(/\(.*$/, ''), who, job),
    model: r.kind.model,
    effort: effortOf(r, job, d.id),
    kind: r.kind,
    why: r.why,
    warn,
    prompt: P.join('\n'),
  };
}

function main() {
  const argv = process.argv.slice(2);
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const VAL = ['--name', '--kind', '--failed', '--to', '--from'];
  const pos = argv.filter((a, i) => !a.startsWith('--') && !VAL.includes(argv[i - 1]));
  const d = findDept(pos[0]);
  const job = pos.slice(1).join(' ');
  if (!d || !job) { console.error(`NG: node tools/ctx.js newsession <部> "<仕事の文>"\n${deptList()}`); process.exit(1); }
  let s;
  try { s = build(d, job, { name: opt('--name'), kind: opt('--kind'), failed: Number(opt('--failed')) || 0, to: opt('--to'), from: opt('--from') }); } catch (e) { console.error('NG: ' + e.message); process.exit(1); }
  for (const w of s.warn) console.log(w.startsWith('  ') ? w : '⚠ ' + w);
  console.log('# create_session に渡すもの');
  console.log(`title: ${s.title}`);
  console.log(`model: ${s.model}    ← ${s.kind['名前']}(${s.why})`);
  console.log(`effort: ${s.effort}    ← 会話を作る時に指定する(途中では変えない。xhigh と max は社長の許可がある時だけ)`);
  console.log('permission_mode: auto    ← 必ず付ける(r1119-086・部の会話も自動で作り、社長に許可の画面を出さない)');
  // 2026-11-24 社長「Fable は俺の許可なしでは絶対に使わないで」(r1119-163)。表は Fable を出さない
  console.log('★ claude-fable-5-2 は社長の許可なしでは絶対に使わない。要ると思ったら、作る前に社長へ選択式(AskUserQuestion)で聞く。聞かずに使わない');
  console.log('prompt: ↓ここから下をそのまま');
  console.log(s.prompt);
}

if (require.main === module) main();
module.exports = { sessionTitle, build };
