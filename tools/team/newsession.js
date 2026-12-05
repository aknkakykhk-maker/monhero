#!/usr/bin/env node
// 窓口が新しい会話を作るときの、モデルと依頼文(create_session に渡すもの)を作る。
//
//   node tools/ctx.js newsession <部> "<仕事の文>"            … title / model / prompt を出す
//   node tools/ctx.js newsession <部> "<仕事>" --name ナカヨシ10 … 会話の名前(担当の名前)
//   node tools/ctx.js newsession <部> "<仕事>" --kind design   … 種類を自分で決める(watch / small / run / build / design / final / tool)
//   node tools/ctx.js newsession <部> "<仕事>" --failed 2      … 同じ不具合を直した回数
//   node tools/ctx.js newsession <部> "<仕事>" --to <session>  … 報告先(既定は窓口。社員なら部長の会話)
//
// 【なぜあるか】
// 依頼文を毎回手で書くと、長くなり(共通の決まりを貼り直す)、モデルも毎回同じ高いものになっていた。
// モデルは表(routing.json)から、読むものは「CLAUDE.md・部の手引き1枚・決めごとの絞り込み・引き継ぎメモ」だけに
// 機械でそろえる(2026-11-11 社長「トークンを無駄に使わない仕組み」案A・B・F)。
'use strict';
const { findDept, cut, deptList } = require('./lib');
const { pick } = require('./model-pick');
const { latest } = require('./handoff');
const { linesFor } = require('./requests');

const HQ = 'session_0113GBaCCe57vnmvsZ6f3TFr';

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

function build(d, job, { name, kind, failed, to } = {}) {
  const r = pick(job, { kind, failed });
  const memo = latest(d);
  const who = name || d['部長'];
  const P = [];
  P.push(`あなたは「${who}」。モンヒロ社(ゲーム「モンスターヒーロー」の開発)の${d['部']}の担当です。窓口(統括部長モンヒロくん ${HQ})からの依頼です。会話・報告・コミットはすべて日本語。`);
  P.push('');
  P.push('■最初に読むもの(これだけ。ほかは要るときに要る節だけ)');
  P.push('1. CLAUDE.md(自動で読まれる)');
  P.push(`2. docs/depts/${d.id}.md(受け持つファイル・入口の関数・回す検査・関係する決まり)`);
  P.push(`3. node tools/ctx.js decisions ${d.id}(社長の決めごと。台帳の全文は開かない)`);
  if (memo) P.push(`4. ${memo}(前の会話の引き継ぎメモ。前の会話そのものは読みに行かない)`);
  P.push('');
  P.push('■仕事');
  P.push(job);
  P.push('');
  // この部の完了でない頼み(追跡表)。会話が替わっても頼みが消えないように、依頼文に毎回入れる(2026-11-14 社長「お願いしたのに漏れてるの多い」)
  const todo = linesFor(d.id, 6, 60);
  if (todo.total && d.id !== 'hq') {
    P.push(`■この部の完了でない頼み(追跡表・${todo.total} 件。今回の仕事に入る物は一緒に済ませ、入らない物は報告に「残り」と書く)`);
    for (const l of todo.lines) P.push(l);
    P.push('');
  }
  // 守ること: 1行1つ・短く(依頼文は 5.5KB 未満を team-tools-check ④ が見張る)。ことばは決めごとの錠(decision-locks.json)が見ているので、消すときは錠も直す
  // 2026-12-05 r1205-046: 公開は ship の1命令に・待って会話を終えない・報告の1行目に【報告】の印(印の無い終わり方は窓口が「止まった」とみなす)
  P.push('■守ること');
  P.push('・最初に (cd tools && npm ci --no-audit --no-fund)(入れないと検査が0秒でNGになる)');
  P.push('・サブエージェントは使わない。Supabase には触れない(SQL の本文・配り直しの頼みは窓口へ)');
  P.push('・デバッグの合言葉・社長個人の情報・API キーをどこにも書かない');
  P.push('・作業はリポジトリの中だけでする(r1119-065)。外に作業用のコピーを作らない・外へ cd しない(毎回社長に許可の確認が出る)');
  P.push('・画面の文は、漢字で書ける所は漢字にする(台詞だけは個性で変えてよい)');
  P.push('・公開は1命令: コミット → node tools/ctx.js gate → node tools/ctx.js ship "<題>"(取り込み・送る・PR・マージ・断られたら取り込み直しまでやる。長いときは run_in_background で裏へ)。マージするのは自分が作った PR だけ');
  // r1205-049: 新機能は公開の印を切ったまま先にマージ → ミハリは main で確かめ、OK で印を入れる小さな PR。保存データ・ランキングはマージの前
  if (d.id === 'kensa') P.push('・確かめる物は2つ: 「マージの前に必須」(保存データ・ランキング・値段・公開の印を入れる PR)は PR の枝で、「印を切って先にマージ」済みの新機能は main で印を入れた状態にして確かめる。見るだけで直さない。OK・NG は PR の番号つきで報告する');
  else P.push('・新機能は公開の印を切ったまま作る(本番の見た目・遊びを変えない)。gate が「印を切って先にマージ可」なら ship はマージまで進む →【報告】ミハリ確認(マージ後)。ミハリの OK のあと、印を入れる小さな PR を出す。gate が「マージの前に必須」(保存データ・ランキング・値段・公開の印)なら ship は PR までで止まる →【報告】ミハリ待ち。OK が届いたら窓口を待たずに ship --gate-ok でマージ。「要らない」(見た目・文言だけ)は撮影と測る検査を通し、止め絵を自分の目で見てから、ミハリを待たずに公開してよい');
  P.push('・CI・検査・公開の終わりを待って会話を終えない(知らせは届かず、そのまま止まる)。待つ物は裏で回し、その間に次をする');
  P.push('・できた物から1つずつ PR にし、溜めてから出さない');
  P.push('・止め絵は枝の docs/progress/ にコミットし、決めごと(台帳の行・参考の絵)ごとに止め絵のどこで満たすかの突き合わせ表を一緒に送る');
  P.push('・点検系は分析の API(tools/analysis/gateway-client.js)で回してよい(r1126-081)。作る作業には使わない。使った額は報告に');
  P.push('・判断や設計が要る・結果がおかしい・2回やって駄目・命令を権限で断られた → 同じ事を繰り返さず【報告】判断待ち で窓口へ');
  P.push(`・「会話が長くなった」という知らせが出たら、区切りで node tools/ctx.js handoff ${d.id} --write →【報告】引き継ぎ`);
  P.push(`・社長の頼みは完了まで追う: node tools/ctx.js todo ${d.id}`);
  if (r.kind.id === 'run') P.push('・道具の出力は全部読まない(上位・件数だけ。2>&1 | tail)。道具が足りないときは自分で作り込まず窓口へ');
  if (r.kind.id === 'tool') P.push('・道具の出力は小さく作る(既定は要約・件数・上位だけ。全部は --all や --json で)。作り終えたら回し方を1行で報告する');
  P.push('');
  P.push(`■報告: send_message は使わない(r1119-015)。最後の発言に書いて止まる(窓口が見回って読む・宛先 ${to || HQ})。1行目は 【報告】完了 /【報告】ミハリ待ち PR #番号 /【報告】ミハリ確認(マージ後) PR #番号 /【報告】判断待ち /【報告】引き継ぎ のどれか。続けて短く「何を直したか・PR番号・済ませた頼みの id(追跡表)・更新履歴の要否(要るなら文案)・本番で見る所」`);
  return {
    title: sessionTitle(d['部'].replace(/\(.*$/, ''), who, job),
    model: r.kind.model,
    kind: r.kind,
    why: r.why,
    prompt: P.join('\n'),
  };
}

function main() {
  const argv = process.argv.slice(2);
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const VAL = ['--name', '--kind', '--failed', '--to'];
  const pos = argv.filter((a, i) => !a.startsWith('--') && !VAL.includes(argv[i - 1]));
  const d = findDept(pos[0]);
  const job = pos.slice(1).join(' ');
  if (!d || !job) { console.error(`NG: node tools/ctx.js newsession <部> "<仕事の文>"\n${deptList()}`); process.exit(1); }
  let s;
  try { s = build(d, job, { name: opt('--name'), kind: opt('--kind'), failed: Number(opt('--failed')) || 0, to: opt('--to') }); } catch (e) { console.error('NG: ' + e.message); process.exit(1); }
  console.log('# create_session に渡すもの');
  console.log(`title: ${s.title}`);
  console.log(`model: ${s.model}    ← ${s.kind['名前']}(${s.why})`);
  console.log('permission_mode: auto    ← 必ず付ける(r1119-086・部の会話も自動で作り、社長に許可の画面を出さない)');
  // 2026-11-24 社長「Fable は俺の許可なしでは絶対に使わないで」(r1119-163)。表は Fable を出さない
  console.log('★ claude-fable-5-2 は社長の許可なしでは絶対に使わない。要ると思ったら、作る前に社長へ選択式(AskUserQuestion)で聞く。聞かずに使わない');
  console.log('prompt: ↓ここから下をそのまま');
  console.log(s.prompt);
}

if (require.main === module) main();
module.exports = { sessionTitle, build };
