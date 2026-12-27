// game-system.jsx が「その場所からは見えない変数」を参照していないかを調べる。
//
// きっかけになった不具合:
//   マーケットに入ろうとすると進行不能になった。原因は、ある関数の中で定義した定数を
//   別の画面(コンポーネントの描画側)から参照していたこと。JavaScriptとしては構文が
//   正しいので check-syntax.js は通ってしまい、その画面を開いた瞬間だけ
//   ReferenceError になって画面が真っ白になっていた。
//
// ここではBabelでソースを解析し、スコープをたどってどこにも定義が無い名前を洗い出す。
// ブラウザやNodeが最初から持っている名前と、data/*.js が読み込み時に作る名前
// (ALL_PLAYER_MONSTERS など)は、実際にそのファイルを実行して集めた一覧で除外する。
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const root = path.resolve(__dirname, '..');
const sourcePath = path.join(root, 'monster-hero/src/game-system.jsx');
const source = fs.readFileSync(sourcePath, 'utf8');

// --- data/*.js を実行して、そこで定義される名前を集める ---
// index.html が読む順にそのまま流す(前のファイルの定数を使うものがあるため)。
// 一覧を手で書いていたころは、data/*.js を1つ足すたびにここへ足し忘れ、
// 新しいデータの定数が「どこからも見えない変数」として誤検出されていた。
// 実際に配信される index.html の読み込み順から拾って、ずれないようにする。
const indexHtml = fs.readFileSync(path.join(root, 'monster-hero', 'index.html'), 'utf8');
const dataFiles = [...indexHtml.matchAll(/<script src="(data\/[^"?]+\.js)(?:\?[^"]*)?"/g)].map(m => m[1]);
if (dataFiles.length === 0) {
  console.error('NG: index.html から data/*.js の読み込みを拾えませんでした');
  process.exit(1);
}
const dataContext = {};
vm.createContext(dataContext);
const beforeKeys = new Set(Object.getOwnPropertyNames(dataContext));
for (const f of dataFiles) {
  const p = path.join(root, 'monster-hero', f);
  if (!fs.existsSync(p)) continue;
  if (f === 'data/mhsave-backup.js') continue; // 画面(window)が無いと動かない部品。名前は下の構文の読み取りで拾う(外へ出す名前は window.～ だけ)
  // トップレベルの const/let は sandbox のプロパティにならないので、名前だけ拾う
  vm.runInContext(fs.readFileSync(p, 'utf8'), dataContext, { filename: f });
}
const dataNames = new Set();
for (const f of dataFiles) {
  const p = path.join(root, 'monster-hero', f);
  if (!fs.existsSync(p)) continue;
  const ast = parser.parse(fs.readFileSync(p, 'utf8'), { sourceType: 'script' });
  for (const node of ast.program.body) {
    if (node.type === 'VariableDeclaration') {
      for (const d of node.declarations) if (d.id.type === 'Identifier') dataNames.add(d.id.name);
    } else if ((node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') && node.id) {
      dataNames.add(node.id.name);
    }
  }
}
for (const k of Object.getOwnPropertyNames(dataContext)) if (!beforeKeys.has(k)) dataNames.add(k);

// ブラウザ・Nodeが持っている名前
const GLOBALS = new Set([
  ...Object.getOwnPropertyNames(globalThis),
  'window','document','navigator','location','history','screen','localStorage','sessionStorage',
  'fetch','Image','Audio','AudioContext','webkitAudioContext','requestAnimationFrame','cancelAnimationFrame',
  'setTimeout','clearTimeout','setInterval','clearInterval','performance','crypto','console',
  'React','ReactDOM','alert','confirm','prompt','CustomEvent','Event','MutationObserver','ResizeObserver',
  'IntersectionObserver','Path2D','matchMedia','getComputedStyle','structuredClone','queueMicrotask','btoa','atob',
  'TextEncoder','TextDecoder','URL','URLSearchParams','Blob','FileReader','XMLHttpRequest','WebSocket',
  'MonsterHeroGame','globalThis','undefined',
]);

// ほかの部が後から足す口(まだどこにも定義が無いが、呼ぶ側は呼ぶ時に typeof で確かめている)。名前と理由を書いた物だけ許す。
//   許すのは、ソースのどこかに「typeof 名前 === 'function'」がある名前だけ(確かめずに呼ぶ書き方は、ここに載っていても落とす)。
//   定義が入ったら、この一覧から消してよい(消し忘れても、定義があれば許しは使われない)
const LATER_HOOKS = {
  beatQuestGiftWearOn: 'ビートクエストの、もらった武器を装備する窓が出るか(アンナイくん2が足す・枝 claude/annai-bq-first-guide)。39-beat-quest-arm-gift.jsx の beatQuestGiftWindowOn が typeof で確かめて呼び、無ければ窓は出ない扱い。入ったらこの行を消す',
  riteSpinDiscMount: '正面のまま回る円盤石(ギシキが神殿の儀式と一緒に足す・枝 claude/temple-refresh-d-20261222)。モンサクの合体の演出(56-monsuc-fusefx.jsx)が typeof で確かめて呼び、無ければ小さな円盤石の形で出す。2026-12-22',
  riteBurstLight: '光の柱と輪(ギシキが神殿の儀式と一緒に足す・枝 claude/temple-refresh-d-20261222)。モンサクの合体の演出(56-monsuc-fusefx.jsx)が typeof で確かめて呼び、無ければ小さな円盤石の形で出す。2026-12-22',
  riteBurstStones: '石のかけら(ギシキが神殿の儀式と一緒に足す・枝 claude/temple-refresh-d-20261222)。モンサクの合体の演出(56-monsuc-fusefx.jsx)が typeof で確かめて呼び、無ければ小さな円盤石の形で出す。2026-12-22',
  riteBurstShards: 'ひし形の欠片(ギシキが神殿の儀式と一緒に足す・枝 claude/temple-refresh-d-20261222)。モンサクの合体の演出(56-monsuc-fusefx.jsx)が typeof で確かめて呼び、無ければ小さな円盤石の形で出す。2026-12-22',
  riteSounds: '演出の音の重ね(ギシキが神殿の儀式と一緒に足す・枝 claude/temple-refresh-d-20261222)。モンサクの合体の演出(56-monsuc-fusefx.jsx)が typeof で確かめて呼び、無ければ小さな円盤石の形で出す。2026-12-22',
  startRaidXmasRhythm: 'クリスマスのレイドのモンヒロビート挑戦(ビート部が 60-app.jsx の App に置く・docs/progress/event-xmas-2026/BUILD.md §4)。レイド画面の呼び出しが typeof で確かめてボタンを出す。2026-11-25',
  startRaidXmasCard: 'クリスマスのレイドのバトルカード挑戦(カード部が 60-app.jsx の App に置く・BUILD.md §4)。レイド画面の呼び出しが typeof で確かめてボタンを出す。2026-11-25',
  startXmasStoryBattle: 'クリスマスのひとりで進める物語の「戦う」話をモンヒロバトルで(バトル部が 60-app.jsx の App に置く・BUILD.md §5)。イベントページが typeof で確かめてボタンを出す。2026-11-26',
  startXmasStoryRhythm: '同じ話をモンヒロビートで(ビート部が App に置く・BUILD.md §5)。2026-11-26',
  startXmasStoryCard: '同じ話をMFバトルカードで(カード部が App に置く・BUILD.md §5)。2026-11-26',
  MonsucFuseSheet: 'モンヒロサクセスの保存枠どうしの合体の画面部品(合体の担当 claude/monsuc-fuse が足す)。保存枠の画面(56-monhero-success-r3-retire.jsx)の「合体する」から開く。2026-11-12',
  assistantLifeHospitalCureSlotsOf: '特別な治療(ビートPの品物)を使った病院の回(abs)の配列(ナカヨシ・56-assistant-life-body.jsx)。育成ノートが、その回で助手のマスモンのけが・病気の残りを0にするのに読む。2026-11-12 キズナ',
  assistantLifeHospitalSlotsOf: '助手専用の病院にいた生活の回(abs)の配列(ナカヨシが足す)。育成ノート(56-assistant-life-masmon-plan.jsx)がけが・病気を早く治すのに読む。2026-11-12 キズナ',
  assistantLifeMasmonShareOf: 'フレンドに見せる助手のマスモン1人ぶんの形(キズナ・窓口の了承後に足す)。フレンドの家の送る側(56-assistant-life-friend-masmon-share)が呼ぶ。2026-11-12',
  cardAssistantDeckShareOf: 'フレンドに見せる助手のデッキ1つの中身(カード部ツナグが足す)。フレンドの家の送る側(56-assistant-life-friend-masmon-share)が呼ぶ。2026-11-12',
  assistantLifeCardMood: '育つ助手の気分の言葉(助手部キズナ2が相談を作るときに足す。2026-11-08)',
  amgAdvise: '助手のマスモンの育成(第①段階・キズナ4)の相談の口。修行(第②段階・シュギョウ)の相談「休ませよう」から呼ぶ。2026-11-11',
  amgEntryOf: '助手のマスモンの育成(第①段階・キズナ4)の入れ物。修行の相談が疲れ具合を見るのに使う。2026-11-11',
  assistantPartnerLockedNow: '会っているがまだ助手でない助手(町の人)か(カイホウ 18-assistant-partner.jsx)。助手ライフの🔒の判定(56-assistant-life-partner.jsx)。2026-11-11',
  assistantPartnerProgressNow: '解放前の助手(町の人)の解放までの進み具合(カイホウ 18-assistant-partner.jsx)。助手ライフの町の人の小窓(56-assistant-life-partner.jsx)が「あと何回」に使う。2026-11-11',
  MsxLiveMon: 'モンヒロサクセスの育てるモンスターの演出(待機のぴょこぴょこ・気分・反応。開発部 演出が 56-monhero-success-fx.jsx で足す・#5752)。育成の画面が typeof で確かめて置く。2026-11-12',
  msxFxMoodOf: '同じ演出の部品の「芯の状態 → 気分8つ」(#5752)。無ければ育成の画面が自分で決める。2026-11-12',
  monsucMonLine: 'モンヒロサクセスの台本エンジンのモンスターの声(別の会話が足す)。育てる子の演出(56-monhero-success-fx.jsx)のふきだしが呼ぶ。2026-11-12',
  MsxR3: 'モンヒロサクセスの大会・修行・引退・ゲームオーバーの画面(回3のクラフトが 56-monsuc-r3-*.jsx で足す)。育成の画面(56-monhero-success-main.jsx)が typeof で確かめて渡す。2026-11-12',
  assistantPartnerOkNow: '解放前の助手に関われないようにする判定(カイホウ 18-assistant-partner.jsx)。モンヒロバトルの応援・修行を見るが通す。2026-11-11',
};
const laterOk = (name) => Object.prototype.hasOwnProperty.call(LATER_HOOKS, name) && source.includes(`typeof ${name} === 'function'`);

const ast = parser.parse(source, { sourceType: 'script', plugins: ['jsx'] });

const missing = new Map(); // 名前 -> 最初に見つかった行
traverse(ast, {
  ReferencedIdentifier(p) {
    const name = p.node.name;
    // JSXの属性名やタグ名(小文字)は変数ではない
    if (p.parentPath.isJSXAttribute({ name: p.node })) return;
    if (p.parentPath.isJSXOpeningElement() && /^[a-z]/.test(name)) return;
    if (GLOBALS.has(name) || dataNames.has(name)) return;
    if (laterOk(name)) return;
    if (p.scope.hasBinding(name, true)) return;
    if (!missing.has(name)) missing.set(name, p.node.loc ? p.node.loc.start.line : 0);
  },
});

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

check('data/*.js の定数を読み込めている', dataNames.size > 30, `${dataNames.size}個`);
check('どこからも見えない変数を参照していない', missing.size === 0,
  [...missing].map(([n, line]) => `${n} (${line}行目)`).join(' / '));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
