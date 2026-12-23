const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 更新情報へ「開発中の作業メモ」が並んでいないかを見る。
//
//   node tools/changelog/dev-entry-check.js
//
// 【なぜ要るか】
// 公開前の機能は releaseFlag で隠していたが、隠していたのは「出す時期」だけだった。
// モンヒロビートは公開までに80件の作業メモを更新履歴へ書いていたので、
// プレオープンでフラグを true にした瞬間、その80件が一度に更新情報へ並んだ
// (2026-09-05・ユーザー指摘「デバッグの内容が一気に更新情報に来たから消して」)。
// プレイヤーから見れば、触ったこともない画面の不具合が直った話が延々と続くだけになる。
//
// いまは作業メモに dev:true を付けて、どちらのタブにも助手の告知にも出さない。
// この検査は、
//   ・dev:true を付けたものが本当に出ていないか
//   ・公開前に書いた作業メモへ付け忘れていないか
//   ・逆に、プレイヤーへ知らせるべきお知らせまで消していないか
// を見張る。CLAUDE.md「デバッグ専用の変更は更新履歴に載せない」を機械で確かめるためのもの。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(TOOLS_DIR, '..');
const web = path.join(root, 'monster-hero');
const changelogSrc = fs.readFileSync(path.join(web, 'data/changelog.js'), 'utf8');
const assistantsSrc = fs.readFileSync(path.join(web, 'data/assistants.js'), 'utf8');
const game = fs.readFileSync(path.join(web, 'src/game-system.jsx'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const grab = (from, to) => {
  const i = game.indexOf(from);
  const j = game.indexOf(to, i);
  return i >= 0 && j > i ? game.slice(i, j) : '';
};

// ---- 本番の判定をそのまま動かす ----
// 「出す・出さない」を決めているのは game-system.jsx なので、文面で真似せず本体を呼ぶ。
// 公開フラグは定義が離れた場所にあるので、その行だけを取り出す
// (あいだを丸ごと切り取るとJSXまで混ざって読めなくなる)
// 公開フラグは増えるので、名前を書き並べず RELEASE_FLAGS が参照しているものを拾う
// (足したときにこの検査だけ落ちる、という手戻りを防ぐ)
// ★末尾は _PUBLIC_RELEASE とは限らない。β公開の枠(TACTICS_BETA_PRO_RELEASE)のように
//   「本公開の前に開くフラグ」もここから参照される(2026-09-21)
const gate = grab('const RELEASE_FLAGS = {', '\n// 一覧の並べかえに使えるキー');
const flagLines = [...new Set(gate.match(/[A-Z0-9_]+_RELEASE\b/g) || [])]
  .map(name => (game.match(new RegExp(`^const ${name} = .*$`, 'm')) || [])[0]);
const flags = flagLines.join('\n');
const context = {};
vm.createContext(context);
vm.runInContext([
  changelogSrc,
  assistantsSrc.slice(assistantsSrc.indexOf('const ASSISTANT_UPDATE_NOTICE_TYPES'),
    assistantsSrc.indexOf('// 指定された表情が用意されていなければ')),
  flags,
  // RELEASE_FLAGS.raidJack は開始日時まで偽を返す getter(2026-10-05)。ここで見たいのは更新履歴自身の時刻の判定なので、旗は「開始済み」にしておく
  "const RAID_JACK_EVENT = { startAt: '1970-01-01T00:00:00Z' };",
  "const RAID_JACK_START_AT = '1970-01-01T00:00:00Z';",
  gate,
  'globalThis.x={CHANGELOG,changelogForPlayers,CHANGELOG_ENTRIES,changelogEntriesOfTab,HIDDEN_UPDATE_NOTICE_IDS,ASSISTANT_UPDATE_NOTICES,RELEASE_FLAGS};',
].join('\n'), context);
const { CHANGELOG, changelogForPlayers, CHANGELOG_ENTRIES, changelogEntriesOfTab,
        HIDDEN_UPDATE_NOTICE_IDS, ASSISTANT_UPDATE_NOTICES, RELEASE_FLAGS } = context.x;

const devEntries = CHANGELOG.filter(e => e.dev === true);
const shownTitles = new Set(CHANGELOG_ENTRIES.map(e => e.title));

// ---- ① 作業メモは画面に出ない ----
check('dev:true の項目がある(印そのものが消えていない)', devEntries.length > 0, `${devEntries.length}件`);
check('dev:true の項目はどちらのタブにも出ない',
  devEntries.every(e => !shownTitles.has(e.title)),
  devEntries.filter(e => shownTitles.has(e.title)).map(e => e.title).join(' / '));
const tabbed = new Set([...changelogEntriesOfTab('update'), ...changelogEntriesOfTab('issue')].map(e => e.title));
check('タブごとの一覧にも出ない', devEntries.every(e => !tabbed.has(e.title)));
check('出す・出さないを1か所(changelogForPlayers)で決めている',
  typeof changelogForPlayers === 'function'
  && /\.filter\(entry => changelogForPlayers\(entry, CHANGELOG_READ_AT_MS\)\)/.test(game)
  && /const changelogForPlayers = \(entry, nowMs\) => !!entry && entry\.dev !== true && releasedForPlayers\(entry\) && changelogVisibleNow\(entry, nowMs\)/.test(game));
// ★filter へ関数を直に渡すと第2引数が添字になり、nowMs が 0,1,2… になって
//   visibleFrom の項目が永久に出なくなる。実際に踏みかけたので機械で見張る。
check('changelogForPlayers を filter へ直に渡していない(添字が nowMs に化ける)',
  !/\.filter\(changelogForPlayers\)/.test(game));

// ---- ② 助手の告知にもならない ----
const devNotices = devEntries.map(e => e && e.assistantNotice && e.assistantNotice.id).filter(Boolean);
check('作業メモに付いていた助手の告知は隠している',
  devNotices.every(id => HIDDEN_UPDATE_NOTICE_IDS.has(id.trim())),
  devNotices.join(' / ') || '対象なし');
check('助手の告知の材料そのものは残っている(基盤を壊していない)',
  Array.isArray(ASSISTANT_UPDATE_NOTICES) && ASSISTANT_UPDATE_NOTICES.length > 0);

// ---- ③ 付け忘れ ----
// モンヒロビートのプレオープンより前に書いたものが作業メモ。
// ★「releaseFlag:'rhythmMode' が付いている＝公開前に書いた印」で見ていたが、
//   公開後の改善にも「フラグを下ろしたら一緒に隠れる」ように同じ releaseFlag を付けている。
//   そのため、プレイヤーが実際に体験した 2026-09-07 の改善7件まで
//   「作業メモにし忘れ」と誤判定していた(2026-09-11)。dev:true を足すのは逆で、
//   出ているべきお知らせが消える。判定はフラグではなく日付で行う。
const RHYTHM_PREOPEN_AT = '2026-09-05 12:36'; // 「モンヒロビートをプレオープンしました」の日時
const rhythmFlagged = CHANGELOG.filter(e => e.releaseFlag === 'rhythmMode');
const rhythmDated = (entry) => (typeof entry.date === 'string' ? entry.date : '');
const rhythmBeforeOpen = rhythmFlagged.filter(e => rhythmDated(e) && rhythmDated(e) < RHYTHM_PREOPEN_AT);
check('モンヒロビート公開前に書いた項目は、すべて作業メモ扱いになっている',
  rhythmBeforeOpen.length > 0 && rhythmBeforeOpen.every(e => e.dev === true),
  `${rhythmBeforeOpen.filter(e => e.dev === true).length}/${rhythmBeforeOpen.length}件(プレオープン ${RHYTHM_PREOPEN_AT} より前)`);
// 逆side: 公開後の項目はお知らせに出ているのが正しい。うっかり dev:true を足すと、
// プレイヤーが見たはずの改善が一覧から消えるので、そちらも見張る
const rhythmAfterOpen = rhythmFlagged.filter(e => rhythmDated(e) >= RHYTHM_PREOPEN_AT);
check('モンヒロビート公開後の項目は作業メモにしていない',
  rhythmAfterOpen.every(e => e.dev !== true),
  `${rhythmAfterOpen.filter(e => e.dev !== true).length}/${rhythmAfterOpen.length}件`);
check('作業メモに新着バッジ(status:new)を付けていない',
  devEntries.every(e => e.status !== 'new'),
  devEntries.filter(e => e.status === 'new').map(e => e.title).join(' / '));

// ---- ④ 消しすぎていない ----
// プレオープンそのものの案内は、プレイヤーへ出し続ける必要がある
for (const title of [
  'モンヒロビートをプレオープンしました',
  '新しい助手「ももすけ」が仲間になりました',
  'マーケットにももすけのアイコンが8種類ならびました',
  'モンヒロビート プレオープン記念 新規プレイヤーキャンペーン',
]) check(`「${title}」は出ている`, shownTitles.has(title));
check('更新情報タブが空になっていない', changelogEntriesOfTab('update').length > 0, `${changelogEntriesOfTab('update').length}件`);
check('不具合情報タブが空になっていない', changelogEntriesOfTab('issue').length > 0, `${changelogEntriesOfTab('issue').length}件`);
// 公開後に直したぶんはプレイヤーが体験しているので、作業メモにしない
// 題の頭の「モンヒロビート: 」は外した(2026-10-27 社長「題の頭に遊びの名前を付けない」)
check('プレオープン後に直したぶんは出ている',
  shownTitles.has('レーンの下に数字が残っていたのを直しました'));

// ---- ⑤ 書き方の説明が残っている ----
check('changelog.js に dev:true の使い分けが書いてある',
  changelogSrc.includes('【dev:true について】') && changelogSrc.includes('公開初日に遊ぶ人がこれを読んで意味が分かるか'));

// ---- ⑥ 時刻で出しはじめる項目(visibleFrom) ----
// 週末ゲリラ杯を先に公開へ乗せたとき、助手の告知だけ notifyFrom で止めていて、
// お知らせ一覧のほうは素通しだった(2026-09-11・ユーザー指摘「お知らせに出ちゃってる」)。
const timedEntries = CHANGELOG.filter(e => e && typeof e.visibleFrom === 'string');
check('visibleFrom を書いた項目がある(仕組みそのものが消えていない)',
  timedEntries.length > 0, `${timedEntries.length}件`);
for (const entry of timedEntries) {
  const from = Date.parse(entry.visibleFrom);
  check(`「${entry.title}」の visibleFrom が日時として読める`, Number.isFinite(from), entry.visibleFrom);
  if (!Number.isFinite(from)) continue;
  check(`「${entry.title}」は開始の1ミリ秒前には出ない`, changelogForPlayers(entry, from - 1) === false);
  check(`「${entry.title}」は開始ちょうどで出る`, changelogForPlayers(entry, from) === true);
  check(`「${entry.title}」は開始のあとも出たままになる`, changelogForPlayers(entry, from + 86400000) === true);
  // 助手の告知を持つなら、一覧に出るまでは告知も出さない(両方が同時に出はじめる)
  const noticeId = entry.assistantNotice && entry.assistantNotice.id;
  if (noticeId) check(`「${entry.title}」の告知の notifyFrom が visibleFrom とそろっている`,
    Date.parse(entry.assistantNotice.notifyFrom || '') === from,
    `${entry.assistantNotice.notifyFrom} / ${entry.visibleFrom}`);
}
// visibleFrom を書いていない項目は、いつ見ても今までどおり出る
const plainEntry = CHANGELOG.find(e => e && !e.dev && !e.releaseFlag && !e.visibleFrom);
check('visibleFrom を書いていない項目は時刻に左右されない',
  !!plainEntry && changelogForPlayers(plainEntry, 0) === true && changelogForPlayers(plainEntry, Date.now()) === true);
// 書き間違いで項目が永久に消えないこと(CLAUDE.md ⑦「消さない」へ倒す)
check('visibleFrom が読めない値でも項目は消えない',
  changelogForPlayers({ type:'update', title:'x', visibleFrom:'いつか' }, 0) === true);

// ---- ⑦ 公開前の遊び(モンヒロサクセス)の項に、公開の印を付け忘れない ----
// 2026-11-14 社長「公開されていないのに、お知らせに来ている」: モンサクの2件(#6052・#6056)に
// releaseFlag:'monheroSuccess' を付け忘れ、まだ遊べない遊びのお知らせが本番の全員に出た。
// 公開の印 monheroSuccess が偽のあいだは、group:'success' の項に releaseFlag:'monheroSuccess'
// か unreleasedFlag:'monheroSuccess'(公開したら消える予告)のどちらかが要る
// β より先に出してよい印(2026-11-14 窓口の判断・案A): β の前に出す予告など、わざと別の公開の印を付けた項。
//   いまは monsucStoryEp1(ココロの第1話 #6096)だけ。足すときは窓口に断ってから
const SUCCESS_EARLY_FLAGS = Object.freeze(['monsucStoryEp1']);
const successBare = (list) => list.filter(e => e.releaseFlag !== 'monheroSuccess' && e.unreleasedFlag !== 'monheroSuccess' && !SUCCESS_EARLY_FLAGS.includes(e.releaseFlag));
// 一覧の印の項は通り、印の無い項・ほかの印の項は今までどおり止まる
{
  const probe = [
    { title:'a', group:'success', releaseFlag:'monheroSuccess' },
    { title:'b', group:'success', unreleasedFlag:'monheroSuccess' },
    { title:'c', group:'success', releaseFlag:'monsucStoryEp1' },
    { title:'d', group:'success' },
    { title:'e', group:'success', releaseFlag:'somethingElse' },
  ];
  const got = successBare(probe).map(e => e.title).join(',');
  check('β より先に出してよい印の項は通り、印の無い項・一覧に無い印の項は止まる', got === 'd,e', got);
}
const successOpen = !!(RELEASE_FLAGS && RELEASE_FLAGS.monheroSuccess === true);
const successEntries = CHANGELOG.filter(e => e && e.group === 'success');
check('モンヒロサクセスの項がある(まとまりの印が消えていない)', successEntries.length > 0, `${successEntries.length}件`);
if (!successOpen) {
  const bare = successBare(successEntries);
  check(`公開前のモンヒロサクセスの項に、公開の印(releaseFlag か unreleasedFlag の monheroSuccess・β より先に出してよい印 ${SUCCESS_EARLY_FLAGS.join('・')})が付いている`,
    bare.length === 0, bare.map(e => `${e.date} ${e.title}`).join(' / '));
  // 印の付いた項は、本番の判定でも一覧に出ない(公開前の予告 unreleasedFlag だけは出てよい)
  const leaked = successEntries.filter(e => e.releaseFlag === 'monheroSuccess' && shownTitles.has(e.title));
  check('releaseFlag:monheroSuccess の項は、公開前のあいだ一覧に出ない', leaked.length === 0, leaked.map(e => e.title).join(' / '));
}

// ---- ⑧ 出し方の印(2026-12-23 社長が決めた5つ。changelog-help-update スキル §0) ----
// 印の綴りを間違えると、画面はふつうに動いたまま「1行にまとまらない」「いつまでも出ない」になるので、ここで止める。
// 新しいキーを作ったときは、スキルの表と ENTRY_KEYS の両方へ足す
const ENTRY_KEYS = new Set(['date', 'type', 'group', 'status', 'title', 'items', 'seenAliases', 'helpId', 'image', 'assistantNotice', 'releaseFlag', 'unreleasedFlag', 'visibleFrom', 'gallery', 'pinUntil', 'pinEmoji', 'pinTop', 'pinTitle', 'idTitle', 'fixedId', 'id', 'video', 'videoPoster', 'listTitle', 'bannerPos', 'eventStartAt', 'eventEndAt', 'dev', 'link', 'minor', 'newsPin']);
const FX_BUNDLE = 'fxBundle'; // まとめ待ちの演出の置き場。RELEASE_FLAGS には登録しない(登録の無い印はいつも切)
const markNG = (list) => list.flatMap((e) => {
  const at = `${e.date} ${String(e.title || '').slice(0, 24)}`;
  const bad = Object.keys(e).filter((k) => !ENTRY_KEYS.has(k)).map((k) => `知らないキー「${k}」: ${at}`);
  if ('minor' in e && e.minor !== true) bad.push(`minor は true だけ: ${at}`);
  if (e.minor === true && (e.assistantNotice || e.image || e.gallery)) bad.push(`細かい直しに絵や助手の告知が付いている: ${at}`);
  // 期限の書き間違いは、画面では黙って「留まらない」になる。長く居座らせないよう、出した日から31日までにする
  if ('newsPin' in e) { const until = Date.parse(e.newsPin), from = Date.parse(`${String(e.date).replace(' ', 'T')}:00+09:00`); if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+09:00$/.test(String(e.newsPin)) || !(until > from && until - from <= 31 * 864e5)) bad.push(`newsPin の期限が読めない・長すぎる: ${at}`); }
  for (const k of ['releaseFlag', 'unreleasedFlag']) if (k in e && !(e[k] in RELEASE_FLAGS) && !(k === 'releaseFlag' && e[k] === FX_BUNDLE)) bad.push(`知らない公開の印「${e[k]}」: ${at}`);
  return bad;
});
const marks = markNG(CHANGELOG);
check('項目のキー名と印に、綴りの間違いが無い', marks.length === 0, marks.slice(0, 6).join(' / '));
check('まとめ待ちの印 fxBundle を、公開の印の一覧へ登録していない', !(FX_BUNDLE in RELEASE_FLAGS));
{
  const base = { date:'2026-12-23 10:00', type:'fix', title:'x', items:['y'] };
  check('細かい直しは、今の画面でも消えずに出る', changelogForPlayers({ ...base, minor:true }, Date.now()) === true);
  check('まとめ待ちの演出は、画面に出ない', changelogForPlayers({ ...base, releaseFlag:FX_BUNDLE }, Date.now()) === false);
  const caught = [{ ...base, minar:true }, { ...base, minor:'true' }, { ...base, releaseFlag:'fxBandle' }, { ...base, minor:true, image:'a.jpg' }, { ...base, newsPin:'2027/1/6' }, { ...base, newsPin:'2027-12-31T00:00:00+09:00' }].filter((e) => markNG([e]).length === 1).length;
  check('綴りの間違いを、この検査が本当に見つける', caught === 6 && markNG([{ ...base, minor:true }, { ...base, releaseFlag:FX_BUNDLE }]).length === 0, `${caught}/6`);
}

console.log(failed === 0 ? '\nすべてOK' : `\n${failed}件のNGがあります`);
process.exit(failed === 0 ? 0 : 1);
