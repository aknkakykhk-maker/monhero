#!/usr/bin/env node
// CLAUDE.md を「小さいまま、痩せさせない」ための検査。
//
// CLAUDE.md は会話のたびに全文が読み込まれるので、大きさがそのまま恒久コストになる。
// だから小さく保ちたい。ただし**小さくしてよいのは「置き場所を変える」ときだけ**で、
// 守るべき一文を消してはいけない。短くする作業でうっかり落ちるのを機械で止める。
//
//   node tools/rules-index-check.js
//
// 見るもの:
//   1. CLAUDE.md の大きさが上限以内か（また膨らんでいないか）。サブフォルダの CLAUDE.md も
//   2. CLAUDE.md・サブフォルダの CLAUDE.md・スキル・docs/rules/ のリンク先が実在するか
//   3. docs/rules/ に、どこからも参照されていない置き去りのページが無いか。
//      サブフォルダの CLAUDE.md が、ルートの場面の表と docs/rules/README.md からたどれるか
//   4. 要のことばが、決められた置き場所から消えていないか  ← これが本体
//      （2026-10-09 に場面が限られる節をサブフォルダの CLAUDE.md とスキルへ移した。
//        ことばごとに「どこに残っているべきか」を持たせ、移した先で消えても気づけるようにしている）
//   5. tools/ 直下のスクリプトが tools/README.md に載っているか
//      （直下は CLAUDE.md と CI が名指しする場所。ここだけは掲載を必須にする）
//   7. 部署別の手引き(docs/depts/)が正本(tools/team/depts.json)と合っていて、書いてあるファイル・関数・資料が実在するか
//   6. tools/ のスクリプト全部が、先頭に「何をするものか」の1行を持っているか
//      （node tools/ctx.js checks がそこを読んで検査を探す。説明が無い＝日本語で探しても
//        見つからない、という取りこぼしになる。手書きの README より、こちらを正本にする）
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CLAUDE_MD = path.join(ROOT, 'CLAUDE.md');
const RULES_DIR = path.join(ROOT, 'docs/rules');

// 2026-09-17に 42650 → 22780 バイトへ寄せた。2026-10-09 に場面が限られる節を移して 25237 → 15528 バイト。
// 2026-11-11 に ⑪(トークン節約の仕組み)を足したうえで 16465 → 14.5KB(部ごとの話は docs/depts/ へ)。
// 2026-12-22 の一新(r1222-008)で 14919 → 約9.7KB。経緯は docs/history/rules/ へ、PR と公開は AGENTS.md へ、進め方の決めは DECISIONS_NOW.md へ。
// 余白は少しだけ持たせ、また膨らむのは止める（上限を上げるのではなく、場面が限られる決まりは下の PLACES へ移す）。
const MAX_BYTES = 10500;
// ほかの毎回読まれる物の上限。超えたら、足す前に前の行を書き換える
const PLACE_MAX = { agents: 10000, now: 8000 };

// ルートから移した節の置き場所。サブフォルダの CLAUDE.md は、Claude Code がそのフォルダのファイルを
// 読んだときに読み込む（2026-10-09 に tools/mode と monster-hero/data で確かめた）。
// スキルは、ルートの場面の表から「この場面ではこのスキルを開く」とたどる。
const PLACES = {
  root: 'CLAUDE.md',
  agents: 'AGENTS.md',
  now: 'docs/rules/DECISIONS_NOW.md',
  images: 'monster-hero/images/CLAUDE.md',
  audio: 'monster-hero/audio/CLAUDE.md',
  data: 'monster-hero/data/CLAUDE.md',
  mode: 'tools/mode/CLAUDE.md',
  changelogSkill: '.claude/skills/changelog-help-update/SKILL.md',
  songSkill: '.claude/skills/rhythm-song-add/SKILL.md',
  // 2026-11-11 トークン節約の仕組み(CLAUDE.md ⑪ から指す本文)
  gate: 'docs/rules/REVIEW_GATE.md',
  routing: 'docs/rules/MODEL_ROUTING.md',
  handoff: 'docs/rules/SESSION_HANDOFF.md',
  redeploy: 'docs/rules/EDGE_REDEPLOY.md',
  budget: 'docs/rules/CONTEXT_BUDGET.md',
  beatGuide: 'docs/depts/beat.md',
};
// サブフォルダの CLAUDE.md の上限（読み込まれるのはその場所を触るときだけだが、それでも膨らませない）
const SUB_MAX_BYTES = 4500;

// 決められた置き場所に必ず残っていなければならないことば。[ことば, 何の決まりか, 置き場所(PLACES のキー。省略はルート)]
// 置き場所を複数書いたものは、その全部に残っていること。
// 「詳細は docs/rules/ へ」と移してよいのは経緯・失敗例・手順であって、下の語が指す決めごとは
// 読み込まれるファイルに無いと、その場面で見えない＝守られない。
const MUST_KEEP = [
  // 会話とフロー
  ['日本語に固定', '会話言語'],
  ['コミットしても良いですか', '②確認を取らずにコミットする'],
  ['いちいち聞かない', '③プッシュ・マージまで自動'],
  ['マージがコンフリクトで断られても、そこで止めない', '③コンフリクトで止まらない'],
  ['https://aknkakykhk-maker.github.io/monhero/', '④本番URL'],
  ['誰の・何を待つかを書いて窓口へ必ず知らせる', '③思い込みで止めない(r1222-008)'],
  ['先に影響範囲と復旧手段を伝えて確認を取る', '⑦破壊的な変更'],
  ['自己ベストも上書きしない', '⑦ランキング対象外の遊び方'],
  ['BEAT_QUEST_RELEASE', '⑧公開の印は社長の合図まで切'],
  ['CIが赤いまま', '⑧赤いまま入れない'],
  ['main の履歴を書き換えない', '⑧履歴'],
  ['検査を消したり緩めたりして通さない', '⑥検査を守る'],
  ['API キー・合言葉・個人の情報', '⑧秘密を書かない'],
  // PR と公開(AGENTS.md)
  ['すべて `success`', '必須6件が全部通ったときだけマージ', 'agents'],
  ['wide-checks-shard (1)〜(4)', '必須6件の名前', 'agents'],
  ['保護の迂回はしない', '直接 push・強制 push・迂回の禁止', 'agents'],
  ['新しい yml を足さない', 'ワークフローは2つだけ', 'agents'],
  ['compiled-check.yml', 'ワークフローは2つだけ', 'agents'],
  ['build-and-check.yml', 'ワークフローは2つだけ', 'agents'],
  ['検査と main への取り込みはクロードに渡す', 'コーデックスとぽっけは作るだけ(2026-12-21)', 'agents'],
  ['そのまま使う(描き直さない・縮めない)', '社長が用意した絵', 'agents'],
  ['node tools/ctx.js take', '仕事は取ってから始める(r1222-008)', 'agents'],
  ['会話の番号を文に書き写さない', '役の名前で引く(r1222-008)', 'agents'],
  ['数字の釣り合い・遊び方・保存の形は、自分で決めず', '案を窓口へ', 'agents'],
  // 更新履歴・ヘルプ・助手
  ['monster-hero/data/changelog.js', '⑤更新履歴の場所'],
  ['monster-hero/data/help.js', '⑤ヘルプの場所'],
  ["TZ=Asia/Tokyo date", '⑤日時は実時刻(JST)'],
  ['配列の先頭', '⑤足す位置', 'changelogSkill'],
  ["{ t:'data', id:'...' }", '⑤一覧は実データから作る', 'changelogSkill'],
  ['HELP_SCREEN_COVERAGE', '⑤画面を増やしたとき', 'changelogSkill'],
  ['addAssistantLinePack', '⑤助手のセリフの足し方', 'changelogSkill'],
  ['assistantNotice', '⑤助手の告知', 'changelogSkill'],
  ['`market`', '⑤告知の種別', 'changelogSkill'],
  ['`mode`', '⑤告知の種別', 'changelogSkill'],
  ['`content`', '⑤告知の種別', 'changelogSkill'],
  ['mh_◯◯_seen_v1', '⑤一度きりの案内', 'changelogSkill'],
  ['RELEASE_FLAGS', '⑤案内は同じフラグで出し入れ', 'changelogSkill'],
  ['モンヒロビート', '⑤正式名称'],
  ['モンビー', '⑤略称を使ってよい場面'],
  ['DEBUG_SETTINGS', '⑤デバッグ専用は載せない'],
  ['DEBUG_SETTINGS', '⑤デバッグ専用は載せない', 'changelogSkill'],
  ['changelog-help-update', '⑤スキルを開く'],
  ['player-words-check.js', '⑤プレイヤー向けの文'],
  ['player-words-check.js', '⑤プレイヤー向けの文', 'changelogSkill'],
  ['ネタバレ', '⑤敵の数字・まだ出ていない敵を書かない'],
  ['ネタバレ', '⑤敵の数字・まだ出ていない敵を書かない', 'changelogSkill'],
  ['TZ=Asia/Tokyo date', '⑤日時は実時刻(JST)', 'changelogSkill'],
  ['モンビー', '⑤略称を使ってよい場面', 'changelogSkill'],
  // ビルドと検査
  ['node tools/build.js', '⑥ビルド'],
  ['check-syntax.js', '⑥検査'],
  ['undefined-reference-check.js', '⑥検査'],
  ['jsx-text-brace-check.js', '⑥検査'],
  ['render-error-check.js', '⑥検査'],
  ['image-asset-check.js', '⑥絵を差し替えたとき'],
  ['image-asset-check.js', '⑥絵を差し替えたとき', 'images'],
  ['data/images/images-*.js', '⑥絵はパスだけ書く', 'images'],
  ['home-layout-check.js', '⑥HOMEの配置'],
  // 画像・音源
  ['画質を下げない', '⑥-2 絵は元の大きさ・色数のまま(r1115-143)', 'images'],
  ['音質を下げない', '⑥-2 音源は元の音質のまま(r1115-143)', 'audio'],
  ['art-sources/song-audio', '⑥-2 元の音源を残す', 'audio'],
  ['-14 LUFS', '⑥-2音量', 'audio'],
  ['-1 dBTP', '⑥-2真のピーク', 'audio'],
  ['BGM_TRACKS', '⑥-2 gain では直せない', 'audio'],
  ["force-cache", '⑥-2音源を差し替えたらビルド', 'audio'],
  ['1104', '⑥-2エンコーダ遅延', 'audio'],
  // 新曲
  ['rhythm-song-add', '⑥-3スキル'],
  ['難易度は、こちらで決めずに聞く', '⑥-3聞き返すのは難易度だけ', 'songSkill'],
  ['RHYTHM_EVENT_PLAYBOOK.md', '⑥-4手順書', 'data'],
  ['monster-add', 'モンスター追加のスキル'],
  ['challengeFactor', '⑥-3難易度', 'songSkill'],
  ['CHALLENGE_', '⑥-3測り方は触らない', 'songSkill'],
  ['RELEASED_MARKERS', '⑥-3登録し忘れ', 'songSkill'],
  ['RELEASED_TRACKS', '⑥-3登録し忘れ', 'songSkill'],
  ['song-art-notice-check.js', '⑥-3ジャケットの絵', 'songSkill'],
  ['changelogSafeLink', '⑥-3外部リンク', 'songSkill'],
  ['chartIntensity', '⑥-3上だけ尖らせる', 'songSkill'],
  // イベント
  ['rhythm-event.js', '⑥-4足す場所', 'data'],
  ['月曜5:00', '⑥-4終わりの時刻', 'data'],
  ['visibleFrom', '⑥-4公開の時刻', 'data'],
  ['notifyFrom', '⑥-4告知の時刻', 'data'],
  ['RHYTHM_SWITCHING_CHARTS', '⑥-4譜面の入れ替え', 'data'],
  ['rhythmChartSwitchHold', '⑥-4演奏中は固定', 'data'],
  // 保存データ
  ['mh_*', '⑦保存キー'],
  ['Number.isFinite', '⑦型を確かめる'],
  ['normalizeBgmArrangement', '⑦正規化'],
  ['mh_quick_hs_*', '⑦別のキーに足す'],
  ['_migrated_v1', '⑦二重適用を防ぐ'],
  // Actions / PR
  ['compiled-check.yml', '⑧置いてよいワークフロー'],
  ['build-and-check.yml', '⑧置いてよいワークフロー'],
  ['古いPRをそのままマージしない', '⑧'],
  // 文脈
  ['game-system.compiled.js', '⑨開かないファイル'],
  ['60-app.jsx', '⑨開かないファイル'],
  ['tools/ctx.js', '⑨代わりに打つもの'],
  ['ultracode', '⑩設定よりこのルールが優先'],
  ['--reanalyze', '⑩-2やってはいけない', 'mode'],
  ['--release', '⑩-2やってはいけない', 'mode'],
  ['chartRevision', '⑩-2リビジョンを上げる', 'mode'],
  ['japanese-only-check.js', '会話言語のフック'],
  ['AskUserQuestion', '返事待ちは選択式'],
  // ⑪ トークンを無駄に使わない(2026-11-11)
  ['tools/ctx.js decisions', '台帳は絞り込んで読む'],
  ['PRESIDENT_DECISIONS.md', '社長の決めごとの台帳'],
  ['その場で台帳に1行足す', '社長が決めたら台帳へ'],
  ['**新機能・保存データ・ランキングに関わる変更だけ**', '⑪ミハリの確認が要る変更'],
  ['REVIEW_GATE.md', '⑪確認の段数'],
  ['SESSION_HANDOFF.md', '⑪会話の区切り'],
  ['MODEL_ROUTING.md', '⑪モデルの使い分け'],
  ['EDGE_REDEPLOY.md', '⑪配り直し'],
  ['docs/depts/', '部署別の手引き'],
  ['検査は減らさない', '⑪品質は落とさない', 'gate'],
  ['迷う変更は「要る」に倒', '⑪迷ったら確認する', 'gate'],
  ['claude-sonnet-5-6', '⑪小さな直し・文言・検査のモデル', 'routing'],
  ['claude-opus-5-6', '⑪設計・原因不明の不具合のモデル', 'routing'],
  ['claude-haiku-5-5', '⑪見張り・読むだけのモデル', 'routing'],
  ['claude-fable-5-2', '⑪要所だけのモデル', 'routing'],
  ['社長の許可なしでは絶対に使わない', '⑪Fable は社長の許可なしで使わない', 'routing'],
  ['社長に選択式で聞いてから', '⑪Fable が要るときは先に社長へ選択式で聞く', 'routing'],
  ['道具を作るのは最新モデル、道具を回すのは安いモデル', '⑪道具づくりと点検を分ける', 'routing'],
  ['問題の大きい順の上位だけ', '⑪道具の出力は小さく', 'routing'],
  ['種類が分からない仕事', '⑪分からない仕事は opus(2026-11-19 社長)', 'routing'],
  ['品質が落ちないと分かっている仕事だけ', '⑪安いモデルの条件', 'routing'],
  ['やりかけの仕事は先に終わらせる', '⑪途中で切らない', 'handoff'],
  ['作業の途中では替えない', '⑪途中で切らない', 'handoff'],
  ['/compact', '⑪同じ仕事が続くなら要約', 'handoff'],
  ['jsdelivr は使わない', '⑪配り直しは raw だけ', 'redeploy'],
  ['400 `bad_request`', '⑪配ったあとの確かめ', 'redeploy'],
  // ルートから部の手引きへ移した一言(⑩-2・⑥-3・⑥-4)
  ['配信中の曲の譜面を作り直さない', '⑩-2', 'beatGuide'],
  ['聞き返すのは難易度だけ', '⑥-3', 'beatGuide'],
  ['開催中に触らない', '⑥-4', 'beatGuide'],
];

const problems = [];

// 1. 大きさ
const text = fs.readFileSync(CLAUDE_MD, 'utf8');
const bytes = Buffer.byteLength(text, 'utf8');
if (bytes > MAX_BYTES) {
  problems.push(`CLAUDE.md が ${bytes} バイトで上限 ${MAX_BYTES} を超えています。`
    + '\n    足した決めごとは残し、経緯・失敗例・手順を docs/rules/ へ移してください（中身を削るのではなく置き場所を変える）。');
}

const placeText = {};
for (const [key, rel] of Object.entries(PLACES)) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) { problems.push(`${rel} がありません（ルートから移した決まりの置き場所。消すならルートへ戻してから）。`); placeText[key] = ''; continue; }
  placeText[key] = fs.readFileSync(full, 'utf8');
  if (key !== 'root' && rel.endsWith('CLAUDE.md')) {
    const b = Buffer.byteLength(placeText[key], 'utf8');
    if (b > SUB_MAX_BYTES) problems.push(`${rel} が ${b} バイトで上限 ${SUB_MAX_BYTES} を超えています（経緯・手順は docs/rules/ へ）。`);
  }
  if (PLACE_MAX[key]) {
    const b = Buffer.byteLength(placeText[key], 'utf8');
    if (b > PLACE_MAX[key]) problems.push(`${rel} が ${b} バイトで上限 ${PLACE_MAX[key]} を超えています（足す前に、前の行を書き換えられないか見る）。`);
  }
}

// 2. リンク先が実在するか
function linksOf(file) {
  const src = fs.readFileSync(file, 'utf8');
  const out = [];
  const re = /\[[^\]]*\]\(([^)\s]+)\)/g;
  let m;
  while ((m = re.exec(src))) {
    const href = m[1];
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    out.push(href.split('#')[0]);
  }
  return out;
}

const placeFiles = Object.values(PLACES).filter(r => r !== 'CLAUDE.md').map(r => path.join(ROOT, r)).filter(f => fs.existsSync(f));
const checkedFiles = [CLAUDE_MD];
if (fs.existsSync(RULES_DIR)) for (const f of fs.readdirSync(RULES_DIR).sort()) if (f.endsWith('.md')) checkedFiles.push(path.join(RULES_DIR, f));

for (const file of [...checkedFiles, ...placeFiles]) {
  for (const href of linksOf(file)) {
    if (!href) continue;
    const target = path.resolve(path.dirname(file), href);
    if (!fs.existsSync(target)) problems.push(`${path.relative(ROOT, file)} のリンク先がありません: ${href}`);
  }
}

// 3. 置き去りのページが無いか（CLAUDE.md か docs/rules/README.md のどちらかから参照されていること）
if (fs.existsSync(RULES_DIR)) {
  const readme = path.join(RULES_DIR, 'README.md');
  if (!fs.existsSync(readme)) problems.push('docs/rules/README.md がありません（索引が無いと、詳細を置いても誰も開けません）。');
  const referenced = new Set();
  for (const file of [CLAUDE_MD, ...(fs.existsSync(readme) ? [readme] : [])]) {
    for (const href of linksOf(file)) referenced.add(path.basename(href));
  }
  for (const f of fs.readdirSync(RULES_DIR)) {
    if (!f.endsWith('.md') || f === 'README.md') continue;
    if (!referenced.has(f)) problems.push(`docs/rules/${f} がどこからも参照されていません（CLAUDE.md か docs/rules/README.md から案内してください）。`);
  }
  // サブフォルダの CLAUDE.md は、ルートの場面の表と docs/rules/README.md の両方からたどれること
  const rootLinks = new Set(linksOf(CLAUDE_MD).map(h => path.normalize(h)));
  const readmeLinks = fs.existsSync(readme) ? new Set(linksOf(readme).map(h => path.normalize(path.relative(ROOT, path.resolve(RULES_DIR, h))))) : new Set();
  for (const rel of Object.values(PLACES)) {
    if (rel === 'CLAUDE.md') continue;
    if (rel.endsWith('CLAUDE.md') && !rootLinks.has(path.normalize(rel))) problems.push(`${rel} がルートの CLAUDE.md からリンクされていません（場面の表から移した先へたどれるようにする）。`);
    if (rel.startsWith('docs/depts/')) continue; // 部の手引きは下の 7 で実在と食い違いを見る
    if (!readmeLinks.has(path.normalize(rel))) problems.push(`${rel} が docs/rules/README.md「節の置き場所」に載っていません。`);
  }
}

// 4. 要のことばが残っているか
for (const [word, where, places = 'root'] of MUST_KEEP) {
  for (const key of places.split(',')) {
    if (!(key in PLACES)) { problems.push(`MUST_KEEP の置き場所「${key}」が PLACES にありません（${word}）。`); continue; }
    if ((placeText[key] || '').includes(word)) continue;
    problems.push(`${PLACES[key]} から「${word}」（${where}）が消えています。`
      + '\n    移してよいのは経緯・失敗例・手順だけです。決めごと本体は置き場所に残してください（置き場所を変えたら MUST_KEEP も直す）。');
  }
}

// 5. tools/ 直下の索引（CLAUDE.md と CI が名指しする場所だけを見る）
const TOOLS_DIR = path.join(ROOT, 'tools');
const TOOLS_README = path.join(TOOLS_DIR, 'README.md');
let rootScripts = 0;
if (fs.existsSync(TOOLS_README)) {
  const readme = fs.readFileSync(TOOLS_README, 'utf8');
  for (const name of fs.readdirSync(TOOLS_DIR).sort()) {
    if (!name.endsWith('.js')) continue;
    rootScripts++;
    if (!readme.includes(name)) {
      problems.push(`tools/${name} が tools/README.md に載っていません（直下は CLAUDE.md と CI が名指しする場所なので、足したら同じPRで1行足す）。`);
    }
  }
}

// 6. すべてのスクリプトが「何をするものか」の1行を持っているか
let scripts = 0, noDesc = 0;
(function walk(dir, depth) {
  for (const name of fs.readdirSync(dir).sort()) {
    // ★ドット始まりのフォルダは生成物の置き場(tools/.tailwind-build など。gitignore 済み)。
    //   build.js を走らせたあとだけ現れて「説明コメントが無い」と言われるので、最初から見ない
    if (['node_modules', 'art-sources', 'out'].includes(name) || name.startsWith('.')) continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) { if (depth < 2) walk(full, depth + 1); continue; }
    if (!name.endsWith('.js')) continue;
    scripts++;
    const head = fs.readFileSync(full, 'utf8').split('\n').slice(0, 6);
    if (head.some(l => /^\s*\/\/\s*\S/.test(l))) continue;
    noDesc++;
    if (noDesc <= 10) {
      problems.push(`${path.relative(ROOT, full)} の先頭に、何をするものかを1行で書いたコメントがありません`
        + '\n    （node tools/ctx.js checks がここを読んで検査を探します。無いと日本語で探しても見つかりません）。');
    }
  }
})(TOOLS_DIR, 0);
if (noDesc > 10) problems.push(`… ほか ${noDesc - 10} 本にも先頭の1行がありません。`);

// 7. 部署別の手引き(docs/depts/)が、正本(tools/team/depts.json)と合っているか。書いてあるファイル・入口の関数・資料が実在するか
let deptCount = 0;
try {
  const r = require('./team/dept-guide.js').check();
  deptCount = r.depts;
  for (const p of r.problems) problems.push(p);
} catch (e) { problems.push(`部署別の手引きの検査が動きません: ${e && e.message}`); }

const kb = (bytes / 1024).toFixed(1);
if (problems.length) {
  console.error(`NG: ルールの索引に ${problems.length} 件の問題`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`OK: CLAUDE.md ${kb}KB（上限 ${(MAX_BYTES / 1024).toFixed(1)}KB） / 移した先 ${Object.keys(PLACES).length - 1} か所 / 詳細 ${checkedFiles.length - 1} ページ / 要のことば ${MUST_KEEP.length} 件すべて健在 / tools直下 ${rootScripts} 本すべて索引済み / スクリプト ${scripts} 本すべて説明つき / 部の手引き ${deptCount} 部`);
