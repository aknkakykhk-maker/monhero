// 検査を「領域」ごとにまとめて回すための入口。
//
//   node tools/run-checks.js --list                 … 領域と、その中の検査を一覧する
//   node tools/run-checks.js --area required        … CLAUDE.md の必須検査(本体を触ったら必ず通すもの)
//   node tools/run-checks.js --area ci              … compiled-check.yml が回すものと同じ並び
//   node tools/run-checks.js --area battle,masu     … フォルダ単位(tools/<分類>/ の *-check.js)
//   node tools/run-checks.js --area newsong         … モンヒロビートの新曲を足すときの束(tools/mode/newsong-checks.json・約3分)
//   node tools/run-checks.js --area all             … 全部(30分以上かかる)
//   node tools/run-checks.js --changed              … いま変更しているファイルから、要る検査だけを選んで回す
//   node tools/run-checks.js --changed --plan       … 選んだ検査を出すだけ(実行しない)
//   node tools/run-checks.js --area always          … いつも回す短い検査(run-checks-always.json。--changed でも毎回回す)
//   node tools/run-checks.js --measure-always       … いつも回す短い検査の一覧を測り直して書き直す(ブラウザを使わず1秒未満で通るもの)
//   オプション: --limit N(選ぶ上限。既定60・2026-11-11 に40から。名指しで読む検査はこの外) --wide(当たった領域を丸ごと) --base <ref>(そのrefとの差も見る)
//   オプション: --skip-file <ファイル>(1行1検査。# で始まる行は無視。その検査を回さない)
//   オプション: --no-server(実ブラウザ検査用の配信を起動しない) --timeout <秒> --json <出力先> --shard <何台目/台数>(選んだ検査を台数に分けて、その1台分だけ回す。CI の広い検査が使う)
//   オプション: --quick(--changed と一緒に。CI が選ぶ検査のうち、ブラウザを開かず30秒未満で終わる物だけを手元で回す。送る前の門 team/push-gate.js が呼ぶ)
//   オプション: --judge-later(CI の台だけ。--shard・--json と一緒に使う。落ちた検査があっても結果を書き出せたら 0 で終わり、合否は次の段の wide-checks-merge.js --judge が決める)
//   オプション: --whole-file(変えた行ではなく、変えたファイル全体で選ぶ) --fresh(前回この中身で通った検査も回し直す) --resume(--area でも続きから)
//   2026-12-05 r1205-033: --changed は手元で約15分の分(必須・いつも回す短い検査・直した検査・FORCE・保存/ランキング/譜面の錠・変えた所に近い検査)だけ回し、
//     残りは PR の CI「広い検査」(compiled-check.yml の wide-checks)が --changed --full で全部回す。
//     オプション: --full(分けずに全部手元) --local-min N(手元の見込みの上限・分) --local-limit N(手元に足す近い検査の本数)
//   node tools/run-checks.js --refresh-known-fail [--area <名前>] [--script a,b] [--from <main の結果.json>] … 元から落ちる一覧を main の結果から作り直す
//   2026-12-04 r1204-047: 変えた行で選ぶ・続きから回す・ブラウザの検査は空きメモリを見て始める・main でも落ちる検査に印(run-checks-known-fail.json)。
//     資料 docs/rules/BUILD_CHECKS.md「待ち時間を減らす5つの工夫」(版の印だけ変わった index.html・asset-manifest.json は生成物扱い)
//   --changed は、検査が変えたファイルを名指しで読んでいれば必ず選び(上限の外)、ふつう組に分けて同時に回す(2026-11-11。
//     1本ずつなら --serial)。どのファイルをどの検査が読むかは run-checks-deps.js が検査のソースから機械で決める
//   node tools/run-checks.js --area all --parallel 5 … 全部を5組に分けて同時に回す(1時間弱)(2026-10-23。1本ずつだと2時間を超える)
//     組は前回かかった時間(run-checks-times.json)で平らに分ける。同じポートを使う検査は同じ組へ、
//     自分で :8899 を立てる検査と時間を測る検査(perf・fps など)は、最後に1本ずつ回す。結果は1つにまとめて出す
//     --save-times を付けると、今回かかった時間で run-checks-times.json を書き直す
//
// 【なぜ要るか】
// 検査は 300 本以上あるが CI で回るのは 28 本だけで、残りは担当者が変更範囲を見て手で選んでいた。
// 構造を直す作業では「どこに響いたか」が事前に分からないので、領域ごと・あるいは全部を
// 1 コマンドで回して OK / NG / SKIP を集計できる入口が要る(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 1)。
//
// 【決めごと】
// ・検査の中身や判定は一切変えない。ここは既存のスクリプトを順に呼ぶだけ。
// ・領域の中身はできるだけ「探して決める」。フォルダの *-check.js を集め、ci は yml を読む。
//   一覧を手で写すと、検査を足したときにここへ書き忘れて「回っているつもり」になる。
// ・ふつうは並列にしない。実ブラウザ検査が固定ポート(8899 / 8977 など)を使うため、ぶつかる。
//   --parallel N のときだけ、ぶつからない組に分けて同時に回す(共有の配信 :8899 は親が1つ立てて、全部の組で使う)。
// ・playwright が入っていない環境では、それを要る検査を SKIP として数える(NG にはしない)。react・canvas も同じ。
// ・既存の GitHub Actions は触らない。CI に何を足すかは、この結果(所要時間)を見て別途決める。
const fs = require('fs');
require('./repo/tone-path'); // 手元の Tone.js(ゲームと同じ版)の場所を TONE_JS に入れる。無ければ今までどおり外へ取りに行く
const path = require('path');
const net = require('net');
const { spawn, spawnSync } = require('child_process');
const { buildDepIndex, touchedNames } = require('./run-checks-deps');

const { commonWindowReason, SCREEN_CHECKS } = require('./run-checks-common-window');
const TOOLS_DIR = __dirname;
const REPO_ROOT = path.resolve(TOOLS_DIR, '..');
const SERVER_PORT = 8899;

// CLAUDE.md ⑤⑥ が「触ったら必ず通す」と決めているもの。build.js は --check で呼ぶ
// (ここで本ビルドをすると version が進んでしまうため)。
const REQUIRED = [
  'build.js --check',
  'check-syntax.js',
  'conflict-marker-check.js',
  'undefined-reference-check.js',
  'jsx-text-brace-check.js',
  'render-error-check.js',
  'compiled-runtime-check.js',
  'help-coverage-check.js',
  'help-guide-check.js',
  'help-render-check.js',
  'assistant-check.js',
  'assistant-bond-check.js',
  'boot/market-notice-check.js',
  'assistant/assistant-update-notice-check.js',
  // ききは「でつ」「まつ」だけ。赤ちゃん言葉(まちた・くだちゃい)に戻っていないか(2026-12-22 社長)
  'assistant/kiki-tone-check.js',
  // 更新履歴が「作業報告」になっていないか(2026-09-18・ユーザー指摘
  // 「更新情報はよくあーいう形になってるから、今後はプレイヤー向けに出すようにして」)。
  // 書き忘れと違って画面はふつうに動いてしまうので、必須に入れて毎回通す
  'changelog/player-words-check.js',
  // モンスターを「子」と呼ばない(2026-11-06 社長「モンスターのことを『子』って表現するのやめてほしい」「部員に伝えてもチャットが変わると意味がない」)。
  // 会話が変わっても残るよう、必須に入れて毎回通す。助手の台詞(特定のマスモンを指す「この子」「あの子」)は見ない
  'changelog/monster-ko-check.js',
  // 保存データ・ランキングにそのまま書く値(保存キー・戦術カードの id・種名)の錠。文の一括の置き換えで値まで変わったら止める
  // (2026-11-06 #4623 で戦術カードの id が画面の文と一緒に書き換わった。#4627 で戻した)
  'boot/saved-value-lock-check.js',
  // 画面の文は漢字で書ける所は漢字にする(2026-11-14 社長。錠 ui-kanji)。台詞・お話・人名・種族名・出した更新履歴は見ない
  'ui/ui-kanji-check.js',
  // 画面の文に「札」を使わない(2026-11-15 社長「よくこの札って単語出るけどちゃんと適した用語になってる?」)。指す物ごとの言葉にする(TERMS.md)
  'ui/fuda-word-check.js',
  'image-asset-check.js',
  // 公開しない絵(助手の全身画の原本)をゲームが読まない。じかに書くと本番だけ絵が欠ける(2026-12-22)
  'image/unpublished-art-check.js',
  // 劣化なしの webp に替えた絵が元の png と同じ画素か・済んだフォルダに png が戻っていないか(2026-12-22)
  'image/png-to-webp-check.js',
];

// 名前は *-check.js ではないが、CI や運用で「検査」として使っているもの
const EXTRA_CHECKS = {
  mode: ['rhythm-easy-alignment-audit.js', 'rhythm-easy-ear-review-plan.js', 'rhythm-note-geometry-audit.js'],
};

// ---- 変更ファイルから、要る検査だけを選ぶ ----------------------------------------
// 「どの検査を通すか」を毎回その場で考えると、打ち漏らす(精度が落ちる)か、
// 念のため全部回す(時間を食う)のどちらかになる。機械に選ばせて、選んだ理由も出す。
//
// フォルダ(領域)を丸ごと足すと mode だけで 184 本になって実用にならないので、
// 変更したファイル名から語を取り出し、その語を名前に含む検査だけを拾う。
// 広げたいときは --changed --wide（領域を丸ごと）か --area <名前>。

// build.js が作り直すぶん。これだけが変わっていても検査を増やす理由にはならない
const GENERATED_RE = /(^|\/)(game-system\.jsx|game-system\.compiled\.js|tailwind\.css|version\.json|package-lock\.json)$/;

// ゲーム本体・データが変わったら、CLAUDE.md ⑥ の必須検査は必ず通す
const CORE_RE = /^monster-hero\/(src\/parts\/|data\/|index\.html$|images\/)/;

// ファイル名から取り出しても検査の絞り込みに効かない語
const GENERIC_TOKENS = new Set([
  'monster', 'hero', 'src', 'parts', 'data', 'screen', 'index', 'main', 'app', 'core', 'util', 'utils',
  'js', 'jsx', 'css', 'html', 'json', 'png', 'jpg', 'mp3', 'md', 'check', 'tools', 'test', 'tmp', 'probe',
]);

// ファイル名では拾えない結び付き（変えたもの → 一緒に見ておきたい語）
const EXTRA_TOKENS = [
  { re: /^monster-hero\/audio\//, add: ['bgm', 'loudness', 'boot'] },
  { re: /^monster-hero\/images\/song-art\//, add: ['song-art', 'changelog', 'boot'] },
  { re: /^monster-hero\/images\//, add: ['image-asset', 'boot'] },
  { re: /^monster-hero\/data\/changelog\.js$/, add: ['notice', 'update-notice'] },
  { re: /^monster-hero\/data\/help\.js$/, add: ['help'] },
  { re: /^monster-hero\/data\/assistants\.js$/, add: ['assistant', 'bond'] },
  { re: /^monster-hero\/data\/rhythm-/, add: ['rhythm', 'chart', 'song'] },
  { re: /^monster-hero\/index\.html$/, add: ['boot'] },
  { re: /^tools\/([a-z-]+)\//, add: m => [m[1]] },
];

// ファイル名の語では拾えないので、検査そのものを名指しするもの
// いつも回す短い検査(2026-10-12)。ファイル名の語で選ぶ仕組みでは、名前の語が当たらない検査が素通りする
// (同じ日に quick-extreme-special-rules-check と save-keys-check が main で落ちたまま気づかれなかった)。
// ブラウザを使わず1本1秒未満で通るものは、変更の中身に関係なく毎回回す。一覧は --measure-always で作り直す
const ALWAYS_FILE = path.join(TOOLS_DIR, 'run-checks-always.json');
function alwaysChecks() {
  try { const j = JSON.parse(fs.readFileSync(ALWAYS_FILE, 'utf8')); return Array.isArray(j.checks) ? j.checks.filter(c => typeof c === 'string' && fs.existsSync(path.join(TOOLS_DIR, c.split(' ')[0]))) : []; }
  catch { return []; }
}
// tools/audio/ の検査の全部。足した検査も自分で入る
const AUDIO_CHECKS = fs.readdirSync(path.join(TOOLS_DIR, 'audio')).filter(f => /-check\.js$/.test(f)).sort().map(f => `audio/${f}`);
const FORCE_CHECKS = [
  // 曲の読み先と音の本体。#11135 で読み先を置き場へ替えた時、音を実際に鳴らす検査が1本も選ばれず、title-first-tap-sound-check が後で main で赤になった(2026-12-27)
  { re: /^monster-hero\/src\/parts\/(13-asset-source|14-audio)\.jsx$/, checks: [...AUDIO_CHECKS, 'mode/rhythm-audio-fail-check.js', 'novel/xmas-novel-bgm-return-check.js', 'boot/boot-check.js', 'boot/boot-first-paint-check.js', 'boot/load-error-retry-browser-check.js'], why: '曲の読み先・音の本体を変えても、曲が鳴り・読めない時も止まらず・起動するか' },
  // 事件簿の歌つきのED。素材(novel-ed/)は名前の語で当たらず、曲の差し替えでは頭のずれが変わる
  { re: /^monster-hero\/(novel-ed\/|audio\/bgm-kanon\.mp3$|src\/parts\/(14-audio|79-xmas-novel-ed|79-screen-xmas-novel)\.jsx$)/, checks: ['novel/xmas-novel-ed-check.js', 'novel/xmas-novel-ed-browser-check.js'], why: '事件簿のEDの素材・曲・入口を変えても、始まり・飛ばせ・次の行へ1回だけ進むか' },
  // 曲の用意と始まりの順番。用意した曲が、作り直された音の出口に取り残されると、曲も譜面も 0:00 のまま止まる(2026-12-27 社長の iPhone)
  { re: /^monster-hero\/src\/parts\/(14-audio|30-rhythm-play)\.jsx$/, checks: ['mode/rhythm-audio-outlet-swap-check.js'], why: '曲の用意ができてから鳴らすまでに音の出口が替わっても、演奏が始まるか' },
  // お知らせの一覧・詳細・タブ・NEW の印は、お知らせの本物の中身を開いて見る。束100・99 では「changelog」の語だけの当たりになり、上限からあふれて回っていなかった(2026-12-27)
  { re: /^monster-hero\/data\/changelog(-list|-body)?\.js$/, checks: ['changelog/changelog-group-check.js', 'changelog/collapsed-detail-check.js', 'changelog/event-tab-check.js', 'changelog/news-read-check.js', 'changelog/raid-jack-visible-check.js', 'changelog/seen-across-tabs-check.js'], why: 'お知らせの一覧・詳細・タブ・NEW の印が、いまの中身で崩れないか' },
  // 公開中の譜面。束100(#11133・1397本が当たって709本だけ回した)では、譜面を変えたのに譜面の検査が上限からあふれ、CI が緑のまま main で赤になった(2026-12-27)。全曲の譜面を見る短い物だけを必ず回す
  { re: /^monster-hero\/rhythm-charts\/[^/]+\.js$|^tools\/mode\/song-files\//, checks: ['mode/rhythm-chart-v3-check.js', 'mode/rhythm-chart-hand-rules-check.js', 'mode/rhythm-chart-flow-check.js', 'mode/rhythm-chart-level-check.js'], why: '公開中の全曲の譜面が、手の決まり・流れ・レベルの決まりを守るか' },
  // マスモンの詳細と固有技の強化は、画面を開いて見る検査が部品を名指ししないので、42-refresh-c.jsx だけを変えた #11023 で選ばれず、束で初めて赤になった(2026-12-26)
  { re: /^monster-hero\/src\/parts\/(42-refresh-[cd]|63-unique-boost-sheet|66-screen-masu-fusion)\.jsx$/, checks: ['masu/unique-boost-screens-check.js'], why: 'マスモンの詳細・固有技の強化・合体の確認が、縦・横・回した横で潰れないか' },
  // 変更の多い束では、名前だけで当たった検査が上限からあふれる。#10956 の「曲の行が2行に増えて、縦320の地図のボタンが重なる」が、束の CI で回らずに main へ入った(2026-12-26)
  // 新曲が入ったら、ビートクエストの技の演奏の曲のくじにも足す(2026-12-26 r1226-114)。足すか、外す理由を書くまで赤
  { re: /^monster-hero\/(rhythm-charts\/|data\/rhythm-list\.js$|src\/parts\/39-beat-quest-(song-(beats|chart|pick)|turn)\.jsx$)|^tools\/mode\/(beat-quest-(song-|attack-onsets|beats\/)|song-files\/)/, checks: ['mode/beat-quest-song-beats-check.js', 'mode/beat-quest-song-chart-check.js'], why: '公開中の曲がビートクエストの曲のくじに有るか(外す理由が書いてあるか)・技の譜面が曲に合うか' },
  { re: /^monster-hero\/src\/parts\/39-beat-quest-(great-guard|bout)\.jsx$/, checks: ['mode/beat-quest-great-guard-check.js'], why: 'ビートクエストの「GREAT GUARD!」の字が、金色のシールドの時だけ、何にも重ならずに出るか' },
  { re: /(?:beat-quest|screen-rhythm-quest|25-storage|screen-rhythm-dungeon|beat-gear-common)/, checks: ['mode/beat-quest-two-windows-check.js', 'mode/beat-quest-slots-worn-check.js', 'mode/beat-quest-slots-check.js'], why: 'ビートクエストの3つの記録と共有の装備を守る' },
  { re: /^monster-hero\/src\/parts\/39-beat-quest-guide\.jsx$/, checks: ['mode/beat-quest-guide-place-check.js'], why: 'ビートクエストの案内の吹き出しと矢印が、顔・ライフ・窓の文にかからず、画面の外へ出ないか' },
  { re: /^monster-hero\/src\/parts\/39-beat-quest-guide\.jsx$|^tools\/mode\/(beat-quest-(ep1-flow|teach-later)-check\.js|lib\/beat-quest-teach-states\.json)$/, checks: ['mode/beat-quest-teach-later-check.js'], why: 'ビートクエストの第2話から先で、新しい仕組みを1つずつ教えるか・1つの番に説明が2つ続かないか' },
  { re: /^monster-hero\/src\/parts\/39-beat-quest-(howto|guide)\.jsx$/, checks: ['mode/beat-quest-howto-check.js'], why: '「遊び方」の全部の項目が見られて、遊んでいる間に教える所もあるか' },
  { re: /^monster-hero\/src\/parts\/39-beat-quest-(guide|turn|bout|battle|ex-show|arm-gift)\.jsx$|^tools\/mode\/beat-quest-ep1-flow-check\.js$/, checks: ['mode/beat-quest-ep1-flow-check.js'], why: 'ビートクエストの第1話の3戦が、相棒3体のどれでも・成績が低くても・開き直しても、同じ順に教えて最後まで進むか' },
  { re: /^monster-hero\/(src\/parts\/[^/]+\.jsx|data\/.+\.js|sw\.js)$|^tools\/new-writing-check\.js$/, checks: ['new-writing-check.js'], why: '古い Android の Chrome に無い書き方を、守り無しで使っていないか(使った端末でだけ画面が止まる)' },
  { re: /^tools\/site-source\.html$|^tools\/boot\/(boot-first-css|boot-first-css-browser-check|boot-first-paint-check|startup-images|boot-art-thumbs)\.js$|^monster-hero\/icons\/startup\//, checks: ['boot/boot-first-paint-check.js', 'boot/boot-first-css-browser-check.js', 'boot/boot-art-thumbs-check.js'], why: '起動の画面を HTML の途中で描く仕掛けが消えていないか・全部そろった後と 1px も違わないか' },
  { re: /^monster-hero\/src\/parts\/21-(first-art|boot-door)\.jsx$|^tools\/boot\/home-door-art-check\.js$/, checks: ['boot/home-door-art-check.js'], why: '扉が、HOME の見えている絵がそろってから開くか・届かない絵があっても止まらないか' },
  { re: /^monster-hero\/src\/parts\/(41-game-marks|42-refresh-run|56-monsuc-moncard|56-monhero-success-(css|start))\.jsx$|^tools\/ui\/tick-center-check\.js$/, checks: ['ui/tick-center-check.js'], why: '丸い印の中のチェックが、丸の真ん中にあるか(0.5px まで)' },
  { re: /^monster-hero\/src\/parts\/(21-kept-thumb|29-rhythm-screens)\.jsx$|^tools\/mode\/rhythm-select-jacket-keep-check\.js$/, checks: ['mode/rhythm-select-jacket-keep-check.js'], why: '曲えらびで曲・難易度・ジャンル・並びを切り替えても、出ていたジャケットが1コマも消えないか' },
  { re: /^tools\/site-source\.html$|^tools\/boot\/round-rect-fallback-check\.js$/, checks: ['boot/round-rect-fallback-check.js'], why: '古い Android に無い roundRect の代わりが、本物と同じ絵になるか・ある端末では何もしないか' },
  { re: /^monster-hero\/src\/parts\/39-beat-quest-(wield|battle)\.jsx$|^tools\/mode\/beat-quest-arm-hold-check\.js$/, checks: ['mode/beat-quest-arm-hold-check.js'], why: 'ビートクエストで技を選ぶと、その技が付いている武器に持ち替えるか' },
  { re: /^monster-hero\/src\/parts\/80-screen-rhythm-quest\.jsx$|^tools\/mode\/beat-quest-orient-check\.js$/, checks: ['mode/beat-quest-orient-check.js'], why: 'ビートクエストの地図・装備・戦いのボタンが、縦・横・回した横の全部で押せるか' },
  { re: /^monster-hero\/src\/parts\/80-screen-rhythm-quest\.jsx$|^tools\/mode\/beat-quest-map-go-check\.js$/, checks: ['mode/beat-quest-map-go-check.js'], why: 'ビートクエストの地図の「出発」「修行に出る」が、背の低い縦と横でも画面の中にあって押せるか' },
  // 助手の顔アイコンは、社長が選んだ切り方の表(face-icons-crops.json)のとおりに切った物だけ(2026-12-24 r1223-432・465)。顔・切り元の絵・表のどれを変えても回す
  { re: /^monster-hero\/images\/assistant\/(?:[a-z0-9-]+\/)?(?:face\/)?[a-z]+_[a-z]+\.(?:PNG|webp)$|^tools\/assistant\/face-icons-(crops\.json|cut\.py|cut-check\.js)$/, checks: ['assistant/face-icons-cut-check.js', 'assistant-face-check.js'], why: '助手の顔アイコンが、選んだ切り方の表のとおりか・顔が真ん中か' },
  { re: /^monster-hero\/images\/(assistant\/face|breeder-icons|small-art\/assistant\/face)\/|^monster-hero\/src\/parts\/(15-face-fit|20-market-notices-help|41-home-refresh-battle|42-refresh-b|42-refresh-h)\.jsx$|^monster-hero\/data\/breeder\.js$|^tools\/(site-source\.html|assistant\/face-fit-(lib|check)\.js)$/, checks: ['assistant/face-fit-check.js'], why: '助手の顔の頭の大きさと位置がそろっているか・耳や王冠が切れていないか' },
  { re: /^tools\/ci\/no-production\.js$|^tools\/hooks\/no-production-env|^\.claude\/settings\.json$/, checks: ['hooks/no-production-env-check.js'], why: '直接打った検査も本番へ出ず、道具が無くても node が動くか' },
  { re: /^tools\/ci\/(no-production|block-production)|^monster-hero\/src\/parts\/26-supabase\.jsx$|^\.github\/workflows\/compiled-check\.yml$/, checks: ['repo/no-production-check.js'], why: '検査が本番の Supabase へ通信を出さないか' },
  { re: /^tools\/team\/(ci-turn|ship|push-gate|early-red)\.js$|^tools\/run-checks\.js$/, checks: ['team/push-gate-check.js'], why: '送る前の速い検査の門と、赤い台の早い知らせ' },
  { re: /^tools\/ci\/(reuse|check-times|parts)\.js$|^tools\/(run-checks|run-checks-deps|run-checks-protect|wide-checks-merge|wide-checks-history|site-revision)\.js$|^tools\/team\/pr-ci\.js$|^\.github\/workflows\/compiled-check\.yml$/, checks: ['repo/ci-reuse-check.js'], why: '前の回の結果を使うのは、条件を全部満たす時だけか' },
  { re: /^tools\/hooks\/(direct-push-stop|slow-git-guard)\.js$|^\.claude\/settings\.json$/, checks: ['hooks/direct-push-stop-check.js', 'hooks/slow-git-guard-check.js'], why: '素の push と重い git を止めるフック' },
  { re: /^\.github\/workflows\/compiled-check\.yml$|^tools\/repo\/live-age\.js$/, checks: ['repo/deploy-gate-check.js', 'repo/night-news-check.js'], why: '公開を飛ばす条件と、本番が古いままの知らせ' },
  { re: /^tools\/(?!art-sources\/|out\/).+\.(js|py|cjs|mjs)$|^tools\/repo\/(ci-materials\.txt|complete-checkout\.sh)$|^\.github\/workflows\/compiled-check\.yml$/, checks: ['repo/ci-materials-check.js'], why: 'PR の検査の台が取り寄せない制作資料を、検査が読んでいないか' },
  { re: /^monster-hero\/data\/rhythm-mode\.js$/, checks: ['mode/rhythm-song-files-check.js','mode/rhythm-song-addition-check.js','mode/rhythm-play-smoke-check.js'], why: '一覧と曲別の譜面を全曲版と照合し、1曲追加も検証' },
  // ボタン・タブ・札の字に絵文字を入れない(2026-12-05 社長「下のタブの表示が絵文字も文字数に含めてるから見た目が悪い」)。元から有る物は一覧で見送り、新しく足した物だけ止める
  { re: /^monster-hero\/src\/parts\/.*\.jsx$|^tools\/ui\/ui-emoji-label-(check|scan)\.js$|^tools\/ui\/ui-emoji-label-known\.json$/, checks: ['ui/ui-emoji-label-check.js'], why: 'ボタン・タブ・札の字に新しく絵文字を足していないか(ui-rules §0b)' },
  // 古い見た目(平らなべた塗り)の窓を増やさない・並んだボタンの高さをそろえる(2026-12-26 社長「ここもしょぼいまま」「ボタンふたつの位置とかサイズ違うのはわざと？」)
  { re: /^monster-hero\/src\/parts\/.*\.jsx$|^tools\/ui\/old-window-(check|scan)\.js$|^tools\/ui\/old-window-known\.json$/, checks: ['ui/old-window-check.js'], why: '古い見た目の窓・ずれる並びを新しく足していないか(ui-rules §14)' },
  { re: /^monster-hero\/src\/parts\/(41-screen-ui|41-game-buttons|42-refresh-(skin|stone|windows))\.jsx$|^tools\/ui\/window-look-(check|scenes|shoot)\.js$/, checks: ['ui/window-look-check.js'], why: '共通の窓が石の見た目のままか・並んだボタンがずれないか(縦390・縦320)' },
  // 縦に送る画面が横へ動かない(2026-12-24 r1223-154。桁の多い人のプロフィールが左右にずれた)。プロフィールの4枚を4つの幅で測る。全部の場面は --all を手で
  { re: /^monster-hero\/src\/parts\/(56-screen-profile|42-refresh-(b|skin))\.jsx$|^tools\/ui\/refresh-sideways-check\.js$/, checks: ['ui/refresh-sideways-check.js'], why: 'プロフィールが横へ動かないか・大きい数が札に収まるか(幅320〜430)' },
  // チャッピー(外部AI)に絵を作らせるプロンプト(2026-11-29 社長「忘れないようなちゃんとルール化しといて」)。手本の GitHub リンク・main へコミット・クロードへの引き継ぎの3つ
  { re: /^docs\/progress\/.*\.md$|^tools\/art\/chappy-prompt-(check\.js|old\.json|main-old\.json)$/, checks: ['art/chappy-prompt-check.js'], why: 'チャッピー用プロンプトに、手本のリンク・art/inbox へのコミット・クロードへの引き継ぎがあるか' },
  // 撮り比べ(2026-11-22 r1119-093 社長「点検して表示とか見てるのに逆に壊してまわってるの？」)。画面に関わるファイルを変えたら、主な画面を main と枝で撮って比べ、直していない画面の違いで止める
  { re: /^monster-hero\/(src\/parts\/|data\/.*\.js$|images\/|index\.html$|tailwind\.css$)|^tools\/browser\/(visual-compare-check|compare-scenes|stable-shot|scene-parts)\.js$/, checks: ['browser/visual-compare-check.js'], why: '主な画面を main と枝で撮り比べ、直していない画面が変わっていないか' },
  // フルコンボ等の音が設定ごとに1回だけ鳴る(2026-11-20 社長「フルコンボのとき鳴っていた SE が無くなっている」)
  { re: /^monster-hero\/src\/parts\/(30-rhythm-play|30-rhythm-result-voice)\.jsx$|^monster-hero\/audio\/voice-result-|^tools\/audio\/rhythm-result-voice-check\.js$/, checks: ['audio/rhythm-result-voice-check.js', 'mode/rhythm-assistant-session-check.js'], why: 'モンヒロビートの結果の声(助手8人×3段×2本)が、合った1本だけ1回鳴り、音量・消音に従い、飛ばすと止まる' },
  { re: /^monster-hero\/src\/parts\/30-rhythm-play\.jsx$|^tools\/mode\/rhythm-fullcombo-se-check\.js$/, checks: ['mode/rhythm-fullcombo-se-check.js'], why: 'フルコンボ等の音が設定ごとに1回だけ鳴る' },
  { re: /^monster-hero\/src\/parts\/(30-rhythm-play|77-screen-rhythm-multi|43-player-rank-ui|14-audio)\.jsx$|^tools\/mode\/rhythm-scene-se-check\.js$/, checks: ['mode/rhythm-scene-se-check.js'], why: 'モンヒロビートの場面の音(3・2・1・新記録・入室・MVP・数え上げ)が何回・いつ鳴るか' },
  // 撮り比べの控えと、更新履歴の測り方(2026-12-22)。控えを直したら、緩くなっていないかと撮り比べの両方を回す
  { re: /^(tools\/browser\/stable-shot\.js|monster-hero\/data\/assistants\.js)$/, checks: ['browser/visual-intended-check.js'], why: '撮り比べで助手のひとことを固定できるか' },
  { re: /^tools\/browser\/(visual-intended(\.js|\.json|-check\.js)|changelog-fit\.js)$/, checks: ['browser/visual-intended-check.js', 'browser/visual-compare-check.js'], why: '撮り比べの控えが緩くないか・更新履歴の項目の測り方' },
  // 選び方そのもの(2026-11-11)。選び方を直したら、名指しで読む検査が漏れていないか・どの領域にも入らない検査が無いかを確かめる
  { re: /^tools\/run-checks(-deps)?\.js$|^tools\/run-checks-(always|known-fail)\.json$/, checks: ['run-checks-select-check.js'], why: '--changed の選び方(漏れ・どこにも入らない検査)' },
  { re: /^tools\/(run-checks|wide-checks-merge|wide-checks-shard-check)\.js$|^\.github\/workflows\/compiled-check\.yml$/, checks: ['wide-checks-shard-check.js'], why: '広い検査を台に分けても漏れ・重複が無い(--shard・まとめの道具・ワークフロー)' },
  // 起動の扉の絵の置き方と、画面の高さが短く測られる iPhone(2026-12-26 社長「タイトル上にずれてる」)
  { re: /^tools\/site-source\.html$|^monster-hero\/src\/parts\/(13-bgm-and-rhythm-settings|17-release-changelog-login-missions|35-raid-xmas)\.jsx$|^monster-hero\/data\/(rhythm-event\.js|images\/(title-screen|home-background)-.+\.jpg)$|^tools\/boot\/season-art-check\.js$/, checks: ['boot/season-art-check.js'], why: '季節のタイトルとホームの絵が決めた時刻に替わる。起動の先読みと本体が同じ絵を選ぶ' },
  { re: /^tools\/site-source\.html$|^monster-hero\/src\/parts\/21-boot-door\.jsx$|^monster-hero\/data\/images\/title-screen-.+\.jpg$|^tools\/boot\/boot-door-fit-check\.js$/, checks: ['boot/boot-door-fit-check.js'], why: 'タイトル(円盤石の扉)で絵の上・題字・円盤石が切れない・重ならない。高さが短く測られた iPhone でも下に黒い帯が残らない' },
  // モンヒロビートの重さ(2026-11-21 r1119-058 社長「モンビーは重さチェックもちゃんとしたほうがいい」)。本物の演奏画面を CPU を遅くして測り、origin/main より止まりが増えたら NG
  { re: /^monster-hero\/src\/parts\/(29-rhythm-screens|30-rhythm-play|58-screen-rhythm)\.jsx$|^tools\/mode\/rhythm-leave-leak-check\.js$/, checks: ['mode/rhythm-leave-leak-check.js'], why: 'モンヒロビートを出入り(曲えらび・演奏・やめる)したあと、HOME の DOM と監視が入る前より増えていないか(r1207-008)' },
  { re: /^monster-hero\/src\/parts\/(21-kept-sure-art|39-beat-quest-bout|39-beat-quest-wear)\.jsx$|^monster-hero\/data\/bout-moves\/beat-quest-(mocchi|suezo)\.js$|^tools\/mode\/beat-quest-leave-free-check\.js$/, checks: ['mode/beat-quest-leave-free-check.js'], why: 'ビートクエストを出たら、技のために焼いた絵(約50MB)を手放す。入り直しても同じ絵で動く・演奏の間は手放さない・モンヒロサクセスの技は消さない(2027-01-03)' },
  { re: /^monster-hero\/src\/parts\/(21-boot-door|21-home-refresh-nav|56-monhero-success-store|69-home-refresh|69-home-sign-dive|69-screen-home|70-bootstrap)\.jsx$|^tools\/mode\/home-leave-leak-check\.js$/, checks: ['mode/home-leave-leak-check.js'], why: 'HOME からほかの画面へ行って戻ったあと・起動のあとに、前の画面が裏に丸ごと残っていないか(2027-01-03)' },
  { re: /^monster-hero\/src\/parts\/(28-rhythm-shared|30-rhythm-play)\.jsx$|^monster-hero\/data\/rhythm-mode\.js$|^tools\/mode\/rhythm-stall-check\.js$/, checks: ['mode/rhythm-stall-check.js'], why: 'モンヒロビートの演奏画面の止まり(50ms 超のコマ)が origin/main より増えていないか' },
  { re: /^monster-hero\/src\/parts\/(34-friends-api|60-app)\.jsx$|^tools\/friends\/friend-publish-song-quiet-check\.js$/, checks: ['friends/friend-publish-song-quiet-check.js'], why: '曲が鳴っているあいだ、フレンドの知らせを走らせないか(r1119-057)' },
  // ビートP交換所の「曲」の売り場(2026-11-14 社長「ジャケットがアップで見れない・視聴ができない」)。札・拡大の窓・試し聴き・説明の折れ・札の空きを本物の画面で見る
  { re: /^monster-hero\/src\/parts\/(39-rhythm-song-owned|20-market-notices-help|55-screen-breeder-market|41-screen-ui)\.jsx$|^tools\/mode\/rhythm-song-shop-check\.js$/, checks: ['mode/rhythm-song-shop-check.js'], why: 'ビートP交換所の「曲」の売り場(ジャケットの拡大・試し聴き・説明の折れ・札の空き)' },
  // 🔄横(絵を90度回す)の端の黒い帯(2026-11-14 社長「何回も言ってんだから」。2026-09-29・11-12・11-14 と戻ってきた)。
  //   書き方の見張り(env(safe-area-inset-*) を直に書かない)は、本体の部品を触ったら必ず。ブラウザで四辺の帯を測る検査は、モンヒロビートの部品・回す部品を触ったら必ず
  { re: /^monster-hero\/src\/parts\/.+\.jsx$|^monster-hero\/index\.html$|^tools\/ui\/rhythm-safe-area-raw-check\.js$/, checks: ['ui/rhythm-safe-area-raw-check.js'], why: 'モンヒロビートの部品に env(safe-area-inset-*) を直に書いていないか(🔄横の帯)' },
  { re: /^monster-hero\/src\/parts\/(28|29|30|33|39|58|73|77|80)-.+\.jsx$|^monster-hero\/data\/rhythm-mode\.js$|^monster-hero\/index\.html$|^tools\/ui\/rhythm-edge-band-check\.js$/, checks: ['ui/rhythm-edge-band-check.js'], why: '縦・横・🔄横で、モンヒロビートの全画面の四辺に絵の無い黒い帯が無いか' },
  // 演奏の一時停止のボタン(2026-12-24 r1223-551「ヘルに変えてやりなおすがおせない」)。ポーズの画面のボタンは橋渡しが要るので、足した時に押せないままになりやすい
  { re: /^monster-hero\/(data\/rhythm-result-replay-remount\.js|src\/parts\/30-rhythm-play\.jsx)$|^tools\/mode\/rhythm-pause-(bridge|touch)-check\.js$/, checks: ['mode/rhythm-pause-bridge-check.js', 'mode/rhythm-pause-touch-check.js'], why: '一時停止の全部のボタンが、指で押して1回ずつ働く' },
  // 「横画面にする」で回した画面(2026-12-22 社長「よく縦横ボタンで横にした画面の不具合が多いからそっちもちゃんと見るようにしてね」)。
  //   回せる画面を全部開いて、指で送れる・押せる・戻れるを測る。回せる画面・共通の部品・回したとき用の CSS を触ったら必ず
  { re: /^monster-hero\/src\/parts\/(28|29|30|33|39|41|43|45|58|70|73|77|80)-.+\.jsx$|^tools\/(site-source\.html|build-tailwind\.js)$|^tools\/mode\/rhythm-(rotated-(lib|scenes|screens-check)|dungeon-wide-walk)\.js$/, checks: ['mode/rhythm-rotated-screens-check.js'], why: '🔄横で回した画面が、指で送れる・押せる・戻れる(回せる画面の全部)' },
  { re: /^monster-hero\/src\/parts\/(28|29|30|33|39|41|43|45|58|70|73|77|80)-.+\.jsx$|^tools\/(site-source\.html|build-tailwind\.js)$|^tools\/mode\/rhythm-(rotated-(lib|scenes)|notch-screens-check|dungeon-wide-walk)\.js$/, checks: ['mode/rhythm-notch-screens-check.js'], why: '端末を横に持った時、字・ボタンが左右の切り欠きの下に入らない(モンヒロビートの全場面)' },
  // マルチの曲えらび(2026-11-14 社長の止め絵): 席の上の吹き出しの字が箱からはみ出さない・「この曲で決定」が難易度の札に重ならない(縦・横・🔄横・小さい横)
  { re: /^monster-hero\/src\/parts\/(56-monsuc-actfx|56-monhero-success-r3-quest)\.jsx$|^tools\/success\/act-no-peak-check\.js$/, checks: ['success/act-no-peak-check.js'], why: 'トレーニング・修行の演出の場面でピーク中の炎を出さない(r1114-011)' },
  { re: /^monster-hero\/src\/parts\/56-(monsuc-(actfx|actcrew|trainfx|aid2|aidinfo)|monhero-success-(fx|main))\.jsx$|^tools\/success\/monsuc-act-fit-check\.js$/, checks: ['success/monsuc-act-fit-check.js'], why: 'トレーニングの演出と結果で、全種族のモンスター・仲間・題字が切れない・隠れない(社長 2026-12-22)' },
  { re: /^monster-hero\/src\/parts\/56-.*\.jsx$|^monster-hero\/data\/monhero-success-assist\.js$|^tools\/success\/assist-saved-display-check\.js$/, checks: ['success/assist-saved-display-check.js'], why: '保存したアシストの値を画面に出すとき、目盛りを fromSaved で読んでいるか(r1115-097)' },
  { re: /^docs\/progress\/player-raise\/script\/turn-desk-1230\.js$|^monster-hero\/(data\/monhero-success-script-[\w-]+\.js|src\/parts\/56-monhero-success-r3-(cup|quest)\.jsx)$|^tools\/success\/monsuc-desk-lines-check\.js$/, checks: ['success/monsuc-desk-lines-check.js'], why: '社長が承認した8人の受付と修行の24文を全親密度でそのまま出す' },
  { re: /^monster-hero\/src\/parts\/56-monhero-success-(main|r3-quest|r3-retire|r3-css)\.jsx$|^tools\/success\/monsuc-condition-nav-check\.js$/, checks: ['success/monsuc-condition-nav-check.js'], why: '修行の未達条件から能力・熟練へ移動して決定/破棄、選択を保ち修行へ戻る実画面3幅' },
  { re: /^monster-hero\/data\/monhero-success\.js$|^tools\/success\/monsuc-cup-item-day-check\.js$/, checks: ['success/monsuc-cup-item-day-check.js'], why: '大会の日の持ち物1個、同じ月の連戦・再挑戦・再開、修行できない日の汁' },
  { re: /^monster-hero\/data\/monhero-success\.js$|^monster-hero\/src\/parts\/56-(monsuc-(beta|rank|best3|teampick)|monhero-success-(main|start|mm|r3-store|r3-retire))\.jsx$|^tools\/success\/monsuc-(beta4-\w+|rank)-check\.js$|^docs\/sql\/monsuc-rank\/MONSUC_RANK_BETA4|^supabase\/migrations\/\d+_monsuc_rank_beta4(_reopen)?\.sql$/, checks: ['success/monsuc-beta4-engine-check.js', 'success/monsuc-beta4-record-check.js', 'success/monsuc-rank-check.js'], why: 'モンサク β4 の編成と再開、旧版と分けた記録・送信待ち・ランキングの検査' },
  { re: /^monster-hero\/data\/monhero-success(-events|-arc)?\.js$|^tools\/success\/monsuc-aid2-check\.js$/, checks: ['success/monsuc-aid2-check.js'], why: 'モンサクの新しい助手3人(みんなの予定表・先読み・恩返し)の仕組み。印の無い育成は今までと1点も違わない' },
  { re: /^monster-hero\/data\/monhero-success\.js$|^monster-hero\/src\/parts\/56-(monsuc-(aid2|aidlook)|monhero-success-main)\.jsx$|^tools\/success\/monsuc-aid2-browser-check\.js$/, checks: ['success/monsuc-aid2-browser-check.js'], why: 'モンサクの新しい助手3人の帯・窓・カットイン(印 monsucBeta4 を入れた写しで3つの大きさ)' },
  { re: /^monster-hero\/data\/monhero-success\.js$|^monster-hero\/src\/parts\/(56-monsuc-rank|56-monhero-success-main)\.jsx$|^tools\/success\/monsuc-(fit-check|play-run)\.js$/, checks: ['success/monsuc-fit-check.js'], why: 'モンサクのアシモンの効き方「相性+使い回しの薄れ」(r1126-109 追記7): 切のとき前の芯と1点も違わない・入はデバッグだけ・ランキングへ送らない' },
  { re: /^monster-hero\/data\/monhero-success\.js$|^monster-hero\/src\/parts\/(56-monsuc-rank|56-monhero-success-main)\.jsx$|^tools\/success\/monsuc-(ax3-check|play-run)\.js$/, checks: ['success/monsuc-ax3-check.js'], why: 'モンサク β3 の助手の独自の仕組み(みゅあ「キラキラ声援」・きき「一撃入魂」・r1204-008): 切のとき前の芯と1点も違わない・エールのたまり方・声援と一撃の倍率・読み直し・ランキングへ送らない' },
  { re: /^monster-hero\/src\/parts\/(56-monsuc-aidx|56-monhero-success-main)\.jsx$|^tools\/success\/monsuc-ax3-browser-check\.js$/, checks: ['success/monsuc-ax3-browser-check.js'], why: 'モンサク β3 の声援・一撃の画面(幅390): 札・切り替え・カットイン・タップでとばす・結果の倍率の札・ページのエラーなし' },
  { re: /^monster-hero\/data\/monhero-success\.js$|^monster-hero\/src\/parts\/(56-monsuc-rank|56-monhero-success-main)\.jsx$|^tools\/success\/monsuc-(hp3-check|play-run)\.js$/, checks: ['success/monsuc-hp3-check.js'], why: 'モンサクの体力のアシスト β3 の試し(2026-12-04): 切のとき前の芯と1点も違わない・入は ×0.28・1体ずつ足す・見通しに回復・ランキングへ送らない' },
  { re: /^monster-hero\/data\/(monhero-success|assistant-masmon-battle)\.js$|^monster-hero\/src\/parts\/(56-monsuc-rank|56-monsuc-tevent|56-monhero-success-(main|mm|start|store|cup|r3-store|r3-cup|r3-retire))\.jsx$|^tools\/success\/monsuc-uketsugu3-check\.js$/, checks: ['success/monsuc-uketsugu3-check.js'], why: 'モンサクの「受け継ぐもの」β3 の試し(r1119-005): 切のとき今と同じ・入はデバッグだけ・条件と技そのもの・持ち主の選び・ランキングへ送らない' },
  { re: /^monster-hero\/src\/parts\/56-monhero-success-(store|r3-store|main)\.jsx$|^tools\/success\/monsuc-save-safety-check\.js$/, checks: ['success/monsuc-save-safety-check.js'], why: 'モンサクの保存の安全: 引退の失敗と再試行・ビートPの二重付与・古い画面からの保存・中断直後の再開(r1115-171)' },
  { re: /^monster-hero\/src\/parts\/(56-assistant-life-masmon-taste|60-app)\.jsx$|^tools\/assistant\/taste-multi-wire-check\.js$/, checks: ['assistant/taste-multi-wire-check.js'], why: 'マルチの結果から、助手の好き・苦手(win / lose)へつながっているか(r1115-007)' },
  { re: /^monster-hero\/src\/parts\/(11-masu-progression|60-app|62-screen-masu-temple)\.jsx$|^tools\/masu\/soul-rank-rescue-check\.js$/, checks: ['masu/soul-rank-rescue-check.js'], why: '魂格を持つのに超越していないマスモンの救済が、対象だけを1回だけ直し、写しを残すこと' },
  { re: /^monster-hero\/src\/parts\/(11-masu-progression|25-storage|60-app|66-screen-masu-fusion)\.jsx$|^tools\/market\/wallet-.*\.js$/, checks: ['market/wallet-latest-value-check.js', 'market/wallet-screens-browser-check.js'], why: 'ダイヤ・経験値・持ち物が、どの入口でも「もらった分だけ増え、払った分だけ減る」こと(前の画面の数で計算しない)' },
  { re: /^monster-hero\/src\/parts\/(25-storage|60-app)\.jsx$|^tools\/market\/purchase-save-.*\.js$/, checks: ['market/purchase-save-together-browser-check.js'], why: '買い物と寄付で、払う物と受け取る物がいつもそろって保存されること' },
  { re: /^monster-hero\/src\/parts\/(20-market-notices-help|41-screen-ui|55-screen-breeder-market)\.jsx$|^tools\/market\/market-quote-.*\.js$/, checks: ['market/market-quote-browser-check.js', 'market/market-bulk-purchase-browser-check.js'], why: '数の桁・0のまま買えない・売り場どうしの残高・値札のお金・知らせの持ち越し(押した中身と見積もりが同じこと)' },
  { re: /^monster-hero\/src\/parts\/(11-masu-progression|41-screen-ui|62-screen-masu-(offering|temple)|66-screen-masu-fusion)\.jsx$|^tools\/masu\/temple-quote-.*\.js$/, checks: ['masu/temple-quote-browser-check.js', 'masu/offering-check.js'], why: '神殿の見積もり(合体の2通り・まとめて転生の内訳・お布施の残りと止まった理由)が、実際の結果と同じこと' },
  { re: /^monster-hero\/src\/parts\/(41-screen-ui|60-app|64-screen-masu-transcend-enhance|67-screen-pick|84-screen-card-battle)\.jsx$|^tools\/ui\/count-guard-.*\.js$/, checks: ['ui/count-guard-browser-check.js', 'boot/count-input-check.js'], why: '数の欄が空・0のまま決めるボタンを押しても、1個ぶんで決まらないこと(チケット・スキップ・AUTOの券・変換)' },
  { re: /^monster-hero\/src\/parts\/53-screen-gift-box\.jsx$|^tools\/ui\/gift-deadline-.*\.js$/, checks: ['ui/gift-deadline-browser-check.js'], why: 'ギフトの期限を開いたまままたいだとき・受け取れなかったときに、画面の数とボタンと知らせが合っていること' },
  { re: /^monster-hero\/src\/parts\/(14-audio|60-app)\.jsx$|^monster-hero\/audio\/se-ui-|^tools\/audio\/ui-se-kind-check\.js$/, checks: ['audio/ui-se-kind-check.js'], why: 'ボタンと画面の音11種類(種類の見分け・重ならない・遅れない・消音)' },
  { re: /^monster-hero\/data\/mhsave-backup\.js$|^monster-hero\/src\/parts\/(21-boot-door|26-cloud-save|60-app)\.jsx$|^tools\/boot\/hiden-keep-check\.js$/, checks: ['boot/hiden-keep-check.js'], why: '秘伝のツール(別の公開ページ)の保存 lmf_ を、復元で古い内容に戻さない・消さない。前の入口が残っていない(r1226-123)' },
  { re: /^monster-hero\/data\/mhsave-backup\.js$|^monster-hero\/src\/parts\/(25-storage|26-cloud-save|60-app)\.jsx$|^tools\/boot\/restore-migration-marks-check\.js$/, checks: ['boot/restore-migration-marks-check.js'], why: '引き継ぎの復元: 古いバックアップの移し替え・端末の空きが足りないとき・戻した後の上書き' },
  { re: /^monster-hero\/src\/parts\/(35-raid-|36-raid-|39-raid-rhythm)[^/]*$|^tools\/mode\/raid-rhythm-give-back-check\.js$/, checks: ['mode/raid-rhythm-give-back-check.js'], why: '曲を読めず一度も始まらなかったレイドの回数が、1回だけ戻るか' },
  { re: /^monster-hero\/src\/parts\/(36-raid-|39-raid-rhythm|60-app)[^/]*$|^tools\/boot\/after-network-save-check\.js$/, checks: ['boot/after-network-save-check.js'], why: '通信のあとの保存で、待っている間に変わった記録を消さない・送れなくても自己ベストを残す' },
  { re: /^monster-hero\/src\/parts\/(41-screen-ui|60-app)\.jsx$|^tools\/boot\/first-battle-offer-.*\.js$/, checks: ['boot/first-battle-offer-browser-check.js'], why: 'はじめての人の練習の誘いが、続けた押しで飛ばない・お話と重ならないこと' },
  { re: /^monster-hero\/src\/parts\/(17-release-changelog-login-missions|34-friends-api|60-app)\.jsx$|^tools\/boot\/login-day-and-link-check\.js$/, checks: ['boot/login-day-and-link-check.js'], why: '開いたまま日が変わったときのログインボーナス・招待リンクで来たはじめての人' },
  { re: /^monster-hero\/src\/parts\/(25-storage|26-cloud-auth|41-cloud-backup-ui|60-app)\.jsx$|^tools\/boot\/other-tab-cloud-lost-check\.js$/, checks: ['boot/other-tab-cloud-lost-check.js'], why: '同じ端末で2つ開いたときに育てた分を消さない・連携が外れたら知らせる' },
  { re: /^monster-hero\/data\/mhsave-backup\.js$|^monster-hero\/src\/parts\/(26-cloud-(auth|save)|41-cloud-backup-ui)\.jsx$|^tools\/boot\/cloud-kept-restore-check\.js$/, checks: ['boot/cloud-kept-restore-check.js'], why: 'アカウント連携の「控えから復元」: 消える控えを先に出す・失敗しても今のデータが残る' },
  { re: /^monster-hero\/src\/parts\/(11-masu-progression|20-market-notices-help|54-screen-item-inventory|56-monsuc-shop|60-app|62-screen-masu-(offering|temple)|66-screen-masu-fusion|99-card-cup-prize)\.jsx$|^tools\/masu\/item-temple-guard-check\.js$/, checks: ['masu/item-temple-guard-check.js'], why: 'チケット・お布施・転生・合体・交換所・個人杯で、押したとおりになる・消える物が先に出る' },
  { re: /^monster-hero\/src\/parts\/(14-audio|60-app)\.jsx$|^tools\/audio\/button-tap-sound-check\.js$/, checks: ['audio/button-tap-sound-check.js'], why: 'ボタンのタップ音が、モンヒロビートの画面と助手ライフでも別の口(uiTap)で鳴るか(r1119-164)' },
  { re: /^monster-hero\/src\/parts\/(56-monsuc-bout-se|14-success-sound)\.jsx$|^monster-hero\/data\/monsuc-bout-se\.json$|^monster-hero\/audio\/se-(mb|bt2)-|^tools\/success\/monsuc-bout-se-check\.js$/, checks: ['success/monsuc-bout-se-check.js'], why: 'モンサクの新しい試合の音: 全部の技に音があり、時刻どおりに鳴り、止めたあとに鳴り出さず、印が偽なら何も読まないか' },
  { re: /^monster-hero\/src\/parts\/14-audio\.jsx$|^tools\/audio\/se-late-start-check\.js$/, checks: ['audio/se-late-start-check.js'], why: '画面の処理が止まって時刻の過ぎた合成音が、エラーを出さず、後片付けも済む' },
  { re: /^monster-hero\/src\/parts\/14-(se-kit|audio)\.jsx$|^tools\/audio\/se-kit-check\.js$/, checks: ['audio/se-kit-check.js'], why: '効果音のファイルを鳴らす共通の口 SeKit が、重ねすぎず・止められ・止めたあとに鳴り出さないか(2026-12-22 効果音の見直し)' },
  { re: /^monster-hero\/src\/parts\/(14-audio|14-success-sound)\.jsx$|^monster-hero\/data\/success-sounds\.js$|^tools\/audio\/scene-bgm-memory-check\.js$/, checks: ['audio/scene-bgm-memory-check.js'], why: '画面ごとの BGM が、スマホのメモリが苦しいとき(大きい曲が解けない)も鳴り、持つ音が120MBまでか(2026-11-29 モンサクの BGM が鳴らない)' },
  { re: /^monster-hero\/src\/parts\/(13-bgm-and-rhythm-settings|14-audio|21-boot-door|60-app)\.jsx$|^tools\/audio\/title-first-tap-sound-check\.js$/, checks: ['audio/title-first-tap-sound-check.js'], why: '扉の1回目のタップで、タイトルの曲が本当に音として出るか(「再生中」の印だけで無音・iPhone の音の鍵のまね。2026-12-26)' },
  { re: /^monster-hero\/src\/parts\/(14-audio|60-app)\.jsx$|^tools\/audio\/audio-return-heal-check\.js$/, checks: ['audio/audio-return-heal-check.js'], why: 'ほかのアプリへ切り替えて戻ったとき、止まった音の出口を作り直して鳴らし直すか(r1115-205)' },
  { re: /^monster-hero\/src\/parts\/(42-refresh-f|77-screen-rhythm-multi|43-player-rank-ui)\.jsx$|^tools\/mode\/(rhythm-mode-top-check|lib\/safari-button)\.js$/, checks: ['mode/rhythm-mode-top-check.js'], why: 'モード選びの上の帯(周回の札)とソロライブの札。iPhone の Safari だけで中身が縮むボタンも見つける' },
  { re: /^monster-hero\/src\/parts\/(29-rhythm-screens|42-refresh-f|58-screen-rhythm)\.jsx$|^tools\/mode\/rhythm-select-quiet-check\.js$/, checks: ['mode/rhythm-select-quiet-check.js'], why: '裏の周回を回しながら曲えらびに居る時、戦いの1手ごとに曲えらびを作り直していないか。押しても古い値で動かないか。試聴の円盤が画面を塗り直し続けないか(r1223-166・r1223-286)' },
  { re: /^monster-hero\/(src\/parts\/(30-rhythm-play|30-rhythm-scene-light|30-rhythm-hud-look|77-screen-rhythm-multi)\.jsx|data\/rhythm-lane-svg\.js)$|^tools\/mode\/(rhythm-play-layers-check\.js|song-files\/common\.txt|singularity\/runtime\.js)$/, checks: ['mode/rhythm-play-layers-check.js'], why: '月蝕で道が動く演奏画面の、iPhone が持つ画面いっぱいの面が増えていないか(6本の仕切り線などで240MBになっていた・r1223-166)' },
  { re: /^monster-hero\/src\/parts\/(30-rhythm-play|77-screen-rhythm-multi)\.jsx$|^tools\/mode\/rhythm-multi-no-song-check\.js$/, checks: ['mode/rhythm-multi-no-song-check.js'], why: 'マルチで曲を読めず始まらなかった人を、途中でやめた扱い(3分の入室待ち)にしない・自分からやめた人は今までどおり' },
  { re: /^monster-hero\/src\/parts\/(30-rhythm-play|77-screen-rhythm-multi)\.jsx$|^tools\/mode\/rhythm-multi-spectate-start-check\.js$/, checks: ['mode/rhythm-multi-spectate-start-check.js'], why: 'マルチの観戦で、始まる前から見ても・見ている人が古い版でも、ノーツ・進みの棒・判定の数・観戦の曲が止まらないか(r1115-204)' },
  { re: /^monster-hero\/src\/parts\/(10-core|30-rhythm-play|60-app|77-screen-rhythm-multi)\.jsx$|^tools\/ui\/rhythm-multi-play-guard-check\.js$/, checks: ['ui/rhythm-multi-play-guard-check.js'], why: 'マルチの演奏中に、押していないのに画面が外へ替わろうとしたら止まるか(r1115-006)' },
  { re: /^monster-hero\/src\/parts\/(30-rhythm-play|43-player-rank-ui)\.jsx$|^monster-hero\/index\.html$|^tools\/ui\/rhythm-result-landscape-check\.js$/, checks: ['ui/rhythm-result-landscape-check.js'], why: '横のリザルトの最初の画面に、曲名・点数・判定の数が出るか(点検 V3)' },
  { re: /^monster-hero\/src\/parts\/58-screen-rhythm\.jsx$|^monster-hero\/index\.html$|^tools\/ui\/rhythm-event-ranking-landscape-check\.js$/, checks: ['ui/rhythm-event-ranking-landscape-check.js'], why: '横の全国ランキング(イベント)の最初の画面に順位が見えるか(点検 V4)' },
  // モンヒロビートのオプションで「戻る」・タブ・保存がいつでも押せるか(2026-11-23 r1119-147 社長「戻れなくなった。何回目だよ」)
  { re: /^monster-hero\/(src\/parts\/(10-core|29-rhythm-screens)\.jsx|data\/rhythm-mode\.js|index\.html)$|^tools\/ui\/rhythm-options-reach-check\.js$/, checks: ['ui/rhythm-options-reach-check.js'], why: 'モンヒロビートのオプションで戻る・タブ・保存の上に何も重ならず、ずれても戻るか(全タブ×縦横🔄×機種×判定ライン端)' },
  { re: /^monster-hero\/src\/parts\/(29-rhythm-screens|77-screen-rhythm-multi|80-screen-rhythm-buddy)\.jsx$|^monster-hero\/index\.html$|^tools\/ui\/rhythm-multi-select-fit-check\.js$/, checks: ['ui/rhythm-multi-select-fit-check.js'], why: 'マルチの曲えらびの吹き出し・決定の帯が切れず重ならないか' },
  // 変更の多い束では上限(60本)からあふれて回らず、曲名の切れ・曲の詳細の欠け・マルチの並びの崩れが夜の検査まで見つからなかった(2026-12-14〜24 の夜)。その画面を触ったら必ず回す(2026-12-26 窓口の許可)
  { re: /^monster-hero\/src\/parts\/(29-rhythm-screens|42-refresh-f|58-screen-rhythm)\.jsx$|^tools\/mode\/rhythm-song-title-fit-check\.js$/, checks: ['mode/rhythm-song-title-fit-check.js'], why: '曲えらびの曲名と版の札が「…」にならずに収まるか' },
  { re: /^monster-hero\/src\/parts\/(29-rhythm-screens|42-refresh-f|58-screen-rhythm)\.jsx$|^tools\/mode\/rhythm-song-detail-landscape-fit-check\.js$/, checks: ['mode/rhythm-song-detail-landscape-fit-check.js'], why: '横の曲の詳細で、難易度の札・曲の長さ・決定の段が重ならず見えるか' },
  { re: /^monster-hero\/src\/parts\/(42-refresh-f|77-screen-rhythm-multi)\.jsx$|^tools\/mode\/rhythm-multi-layout-check\.js$/, checks: ['mode/rhythm-multi-layout-check.js'], why: 'マルチのモード選び・部屋の並びが崩れず、ボタンが重ならないか' },
  // 本体を読み込む検査が、用を終えたら抜けるか(2026-11-07・#4832 の見張りで harness を使う検査が600秒止まった)。本体や harness を触ったら確かめる
  { re: /^monster-hero\/src\/parts\/.+\.jsx$|^tools\/harness\.js$/, checks: ['boot/harness-exit-check.js'], why: '本体を読み込む検査が、終わったら抜けるか(止まらないタイマーが無いか)' },
  // 保存キー(mh_*)は docs/spec/SAVE_DATA.md の一覧に載せる決まり。本体・データを触ったら必ず確かめる
  // (2026-10-12・新しいキーを一覧に書き忘れて main で落ちた。ファイル名の語では拾えない)
  { re: /^monster-hero\/(src\/parts\/.+\.jsx|data\/.+\.js|index\.html)$|^docs\/spec\/SAVE_DATA\.md$/, checks: ['boot/save-keys-check.js'], why: '保存キーが SAVE_DATA.md の一覧に載っているか' },
  { re: /^monster-hero\/src\/parts\/(13-asset-source|13-bgm-and-rhythm-settings)\.jsx$|^tools\/(ci\/pages-songs|repo\/pages-songs-check)\.js$|^\.github\/workflows\/compiled-check\.yml$/, checks: ['repo/pages-songs-check.js'], why: '公開物から外すのは、置き場に同じ中身がある曲だけか・最初に鳴る曲を残しているか' },
  { re: /^monster-hero\/(sw\.js|src\/parts\/13-asset-source\.jsx)$|^tools\/boot\/sw-audio-fallback-check\.js$/, checks: ['boot/sw-audio-fallback-check.js'], why: '同じ場所に無い曲を、sw.js が置き場から読んで返すか・読み先がページの側と同じか' },
  { re: /^monster-hero\/(sw\.js|src\/parts\/(13-asset-source|14-audio|25-asset-cache)\.jsx)$|^supabase\/functions\/asset-sync\/|^docs\/sql\/game-assets\/|^tools\/boot\/asset-storage-check\.js$/, checks: ['boot/asset-storage-check.js --part base', 'boot/asset-storage-check.js --part stand-in', 'boot/asset-storage-check.js --part hold'], why: '音源を Supabase の置き場から読む道(だめなら GitHub Pages・2回目は通信なし・中身の印の照合)と、写す側の関数の守り' },
  { re: /^monster-hero\/src\/parts\/(21-kept-sure-art|25-asset-cache|39-beat-quest-foe-look|56-monsuc-boutfx-stage|80-screen-rhythm-quest)\.jsx$|^tools\/boot\/(sure-art-check|slow-net|beat-quest-open)\.js$/, checks: ['boot/sure-art-check.js --part blank', 'boot/sure-art-check.js --part hang', 'boot/sure-art-check.js --part fail', 'boot/sure-art-check.js --part hold', 'boot/sure-art-check.js --part slow', 'boot/sure-art-check.js --part keep', 'boot/sure-art-check.js --part outage', 'boot/sure-art-check.js --part online', 'boot/sure-art-check.js --part late', 'boot/sure-art-check.js --part count'], why: '絵が読めない・止まる・描くと空の端末でも、地図の背景と敵の絵が後から出るか・遊んでいる間はダウンロードが止まるか' },
  { re: /^monster-hero\/src\/parts\/(21-kept-sure-art|39-beat-quest-(foe-look|wear-kit|wield|wield-grip|bout)|56-monsuc-boutfx-stage|80-screen-rhythm-quest)\.jsx$|^tools\/mode\/beat-quest-blank-body-check\.js$/, checks: ['mode/beat-quest-blank-body-check.js --part wear', 'mode/beat-quest-blank-body-check.js --part bout', 'mode/beat-quest-blank-body-check.js --part msx', 'mode/beat-quest-blank-body-check.js --part boss', 'mode/beat-quest-blank-body-check.js --part kids'], why: '体の絵が空・届かない・遅い時に、武器だけが浮く・見えない子が戦う・目の光だけが先に出る、が起きないか。正しい絵を空と間違えないか' },
  { re: /^monster-hero\/(sw\.js|src\/parts\/(13-asset-kept|13-asset-source|25-asset-cache)\.jsx)$|^tools\/boot\/asset-kept-check\.js$/, checks: ['boot/asset-kept-check.js'], why: '端末に入れた物の控えが、重い数え直しを無くし、本物とずれた時は正しい方へ倒れるか' },
  { re: /^monster-hero\/(sw\.js|src\/parts\/(13-asset-source|25-asset-cache)\.jsx)$|^tools\/boot\/download-retry-check\.js$/, checks: ['boot/download-retry-check.js'], why: 'まとめてダウンロードが、届かなかった物を自動で取り直し、切れた曲は続きから取り、取りこぼさないか' },
  { re: /^monster-hero\/(sw\.js|src\/parts\/25-asset-cache\.jsx)$|^tools\/(build|stamp-version|stamp-game-build|build-asset-manifest)\.js$|^tools\/boot\/code-prefetch-check\.js$/, checks: ['boot/code-prefetch-check.js'], why: '新しい版を出したら必ず新しい本体が動くか(事前ダウンロードの JS・CSS)' },
  { re: /^(CLAUDE|AGENTS|README)\.md$|^docs\/|^\.claude\/skills\//, checks: ['rules-index-check.js'], why: 'ルールと資料' },
  // ページの拡大・見えている範囲のずれ(押した所と反応する所がずれる)。index.html の touch-action と 10-core.jsx の見張り(2026-11-11)
  { re: /^monster-hero\/(index\.html|src\/parts\/10-core\.jsx)$|^tools\/boot\/page-zoom-guard-check\.js$/, checks: ['boot/page-zoom-guard-check.js'], why: 'ページが拡大されない・ずれを見張りが見つけるか' },
  // 「ホーム画面に追加」の案内(iPhone の Safari だけ・データ引き継ぎとセット・しつこくしない。2026-11-11)
  { re: /^monster-hero\/src\/parts\/(51-home-install-guide|51-screen-settings)\.jsx$|^monster-hero\/data\/help\.js$|^tools\/boot\/home-screen-guide-check\.js$/, checks: ['boot/home-screen-guide-check.js'], why: 'ホーム画面に追加の案内が iPhone の Safari だけに・決まりの回数で出るか' },
  // ブラウザらしい動き(左端スワイプの戻る・長押しの吹き出し・文字の選択・箱の中の連続タップ拡大)を出さない仕組み(2026-11-11)
  { re: /^monster-hero\/data\/mhsave-backup\.js$|^monster-hero\/src\/parts\/(60-app|17-release-changelog-login-missions)\.jsx$|^tools\/boot\/restore-first-timer-marks-check\.js$/, checks: ['boot/restore-first-timer-marks-check.js', 'assistant/assistant-partner-unlock-check.js'], why: '復元のとき、新しく始めた端末に残るはじめての人の印を片づける(3か所が共通の口)・印を増やしたときの取りこぼし' },
  { re: /^monster-hero\/(index\.html|src\/parts\/10-core\.jsx|src\/parts\/60-app\.jsx)$|^tools\/boot\/browser-gesture-guard-check\.js$/, checks: ['boot/browser-gesture-guard-check.js'], why: 'ホーム画面のアプリで戻るの履歴を足さない・長押しや選択が出ない' },
  // 新モード(tactics)の分岐が入っているファイル。ファイル名の語(app・parts)では拾えないので名指しする。
  // 「isTacticsMode で締めたつもり」が既存5モードへ漏れると、遊んでいる人の記録に直に効く
  { re: /^monster-hero\/src\/parts\/(10-core|22-enemy-and-bond-entries|32-tactics-units|60-app|71-screen-battle)\.jsx$/,
    checks: ['battle/legacy-mode-parity-check.js'], why: '新モードの分岐が既存5モードへ漏れていないか' },
  // モンヒロバトルの入口(仕組み → モード → 難易度)。導線を1本でも切ると遊べなくなるのに、
  // ファイル名の語(app・home・core)では拾えないので名指しする
  { re: /^monster-hero\/(src\/parts\/(10-core|60-app|69-screen-home)\.jsx|data\/(help|assistants)\.js)$/,
    checks: ['battle/battle-system-select-check.js'], why: 'モンヒロバトルの入口と導線' },
  // 助手の絵(立ち絵・顔)を差し替えた・足したとき、絵の置き方を持つ所を触ったときは、使う場面の全部で切れ・伸び・ばらつきを見る(2026-11-11)。
  // 絵の余白が変わるだけで、別の画面の寄せ方が合わなくなる(ももすけの絵の差し替えで、モードえらびが顔だけの大写しになっていた)。10分あまりかかるので名指しの所だけ
  { re: /^(monster-hero\/images\/assistant\/fullbody\/.+\.(png|webp)|tools\/assistant\/(life-fullbody-art\.py|life-expression-sheets\.py|life-fullbody-(edge|pocket)-check\.js))$/,
    checks: ['assistant/life-fullbody-edge-check.js', 'assistant/life-fullbody-pocket-check.js'], why: '助手の全身画のふちの透過が2値(ギザギザ)に戻っていないか・囲まれた背景の残り' },
  // 助手の絵の縁を原本と比べる(2026-11-28 r1126-095 追記2 社長「新着替えでまた同じ現象だから実装の仕方が悪い」)。
  // 白い縁取り・外の線の消え・ギザギザ・ぼやけが原本より悪ければ落ちる。絵(全身・半身・立ち絵)・原本・絵を作る道具のどれを触っても回す
  { re: /^(monster-hero\/images\/assistant\/(fullbody|santa|stand-[a-z0-9-]+|winter)\/.+\.(png|PNG|webp)|tools\/art-sources\/assistants\/.+|tools\/image\/upscale-anime\/.+|tools\/assistant\/(art_edge|art_edge_metrics|art_webp|art_source|art-edge-check|life-fullbody-art|life-xmas-art-remake|life-dra-santa-art|life-expression-sheets|life-stand-from-fullbody)\.(py|js)|tools\/assistant\/art-edge-pending\.json)$/,
    checks: ['assistant/art-edge-check.js'], why: '助手の絵の縁が原本より悪くなっていないか(白い縁取り・外の線の消え・ギザギザ・ぼやけ。r1126-095 追記2)' },
  { re: /^monster-hero\/(images\/assistant\/(?!face\/).+\.(png|PNG|webp)|src\/parts\/(56-assistant-life-map|56-assistant-peer)\.jsx)$/,
    checks: ['assistant/assistant-art-scenes-check.js'], why: '助手の絵が使う場面の全部でうまく出ているか' },
  { re: /^(monster-hero\/images\/assistant\/stand-[a-z0-9-]+\/.+\.(png|webp)|monster-hero\/images\/assistant\/fullbody\/.+\.(png|webp)|monster-hero\/data\/assistants\.js|tools\/assistant\/life-stand-[a-z-]+\.(py|js|json))$/,
    checks: ['assistant/life-stand-edge-check.js', 'assistant/life-stand-stale-check.js'], why: '全身画から切り出した立ち絵の上・左・右の端で、頭・腕が切れていないか(r1119-122)・全身画を替えたのに立ち絵が古いまま(r1119-153)' },
  { re: /^(monster-hero\/(images\/home-refresh\/.+|src\/parts\/(17-release-changelog-login-missions|21-home-refresh-nav|79-casebook)\.jsx)|tools\/build-asset-manifest\.js)$/,
    checks: ['image/home-refresh-manifest-check.js'], why: '新しいホームの絵が、公開の印の入・切に合わせて事前ダウンロードの一覧に載るか' },
  // 助手の絵は WebP になった(2026-11-28 r1126-095・119)。上の決まりが png だけを見ていて、今の絵には1枚も当たっていなかったので webp を足した(2026-12-26)
  // カードの対戦で使う立ち絵の範囲の表(84 の CARD_ART_KNOWN_BOX)。絵を替えたのに表を書き直していない(#10989)
  { re: /^monster-hero\/images\/assistant\/(stand-normal\/)?[a-z]+_[a-z]+\.(png|PNG|webp)$|^monster-hero\/src\/parts\/84-screen-card-battle\.jsx$|^tools\/card\/card-art-box-(build|check)\.js$/,
    checks: ['card/card-art-box-check.js'], why: '助手の立ち絵の範囲の表が、今の絵と合っているか(絵を替えたら card-art-box-build.js で書き直す)' },
  // 助手の絵・原本・保管庫・絵を作る道具を触ったら、目録(キャラごとの CATALOG.md)が現行と合っているかを見る(2026-11-23 r1119-124・r1119-128)。
  // 旧版と最新版の取り違えを防ぐ: 絵を替えたのに目録が古い・正本が無い・現行が正本より古い・旧版が元の場所へ戻った、で落ちる
  { re: /^(monster-hero\/images\/assistant\/.+|tools\/art-sources\/assistants\/.+|archive\/old-art\/.+|tools\/image\/assistant-art-(catalog|ledger).*|tools\/assistant\/(art_source|life-fullbody-art|life-expression-sheets|life-stand-from-fullbody|sorashido-umahone-busts)\.py|tools\/assistant\/life-sleep-faces-make\.js)$/,
    checks: ['image/assistant-art-catalog-check.js'], why: '助手の絵の目録(正本・現行・旧版)が現行と合っているか(r1119-124)' },
  // 5人目の助手あつの解放(仲良し度 → お話 → 選べる)。公開の印・お話の流し方・一覧の出し分けは実ブラウザでないと通らない(2026-10-22)
  { re: /^monster-hero\/(src\/parts\/(10-core|17-release-changelog-login-missions|56-screen-profile|60-app)\.jsx|data\/assistants\.js)$/,
    checks: ['assistant/atsu-unlock-browser-check.js'], why: 'あつの解放の流れ(公開の印・お話・選ぶ画面)' },
  { re: /^monster-hero\/(src\/parts\/(18-assistant-partner|59-assistant-partner-fx|55-screen-breeder-market|60-app)\.jsx|data\/assistants\.js)$/,
    checks: ['assistant/assistant-partner-unlock-check.js'], why: '助手の解放(アシカを40回使うと助手になる・今の人は全員そのまま)' },
  // 入口のカードは、行を1つ足すだけで小さい端末から簡単にあふれる。
  // あふれてもエラーは出ず、大きい端末では気づけない(2026-09-21・ユーザー報告)
  { re: /^monster-hero\/src\/parts\/(10-core|60-app)\.jsx$/,
    checks: ['battle/battle-system-fit-check.js'], why: 'バトルの入口が1画面に収まるか' },
  // モード選択のカードも同じ。名前を1つ長くするだけで見出しが2行になり、
  // カードの中のボタンの文字が横にあふれて切れる(2026-09-21・ユーザー報告)
  { re: /^monster-hero\/src\/parts\/(10-core|60-app)\.jsx$/,
    checks: ['battle/battle-mode-card-fit-check.js'], why: 'モード選択のカードが崩れていないか' },
  { re: /^monster-hero\/(src\/parts\/56-monhero-success-main\.jsx|data\/monhero-success\.js)$|^tools\/success\/monsuc-tsuika-show-check\.js$/, checks: ['success/monsuc-tsuika-show-check.js'], why: 'トレーニングの演出中に先に上がった数を見せないか・追加トレボーナスの由来が結果に出るか(2026-12-22)' },
  // ヘルプの🆕(2026-10-18)。added を書き忘れても、印の出し方を壊してもエラーは出ない
  { re: /^monster-hero\/(data\/(help|changelog)\.js|src\/parts\/(10-core|17-release-changelog-login-missions|19-difficulties-and-rules|35-raid-xmas|39-rhythm-dungeon|80-screen-rhythm-dungeon|82-card-event-bonus)\.jsx)$|^tools\/help-live-flags-check\.js$/,
    checks: ['help-live-flags-check.js'], why: '公開中の機能のヘルプと更新履歴が、一覧から抜けていないか' },
  { re: /^monster-hero\/(data\/help\.js|src\/parts\/(19-difficulties-and-rules|60-app)\.jsx)$/,
    checks: ['boot/help-new-badge-check.js'], why: 'ヘルプの新しい項目に🆕が付き、開くと消えるか' },
  // 更新履歴とヘルプの本文は、窓を開いた時に読む(2026-12-24 r1223-389)。分けた形でも、既読の印・未読の数・助手の告知・本文が元と同じか
  { re: /^monster-hero\/(data\/(help|changelog|assistants|mhsave-backup)\.js|src\/parts\/(16-late-text|17-release-changelog-login-missions|19-difficulties-and-rules|21-assistant|51-news-board)\.jsx)$|^tools\/(late-text-check|split-late-text)\.js$/,
    checks: ['late-text-check.js'], why: '更新履歴とヘルプの本文が、開いた時に読めるか' },
  // 敵の並びは2本ある(クラシック・クイック / タクティクス)。混ざると、いま遊んでいる人の
  // チャレンジ・プロの手ごたえが静かに変わる。ファイル名の語では拾えないので名指しする
  { re: /^monster-hero\/(data\/(enemy-monsters|images\/images-enemy)\.js|src\/parts\/(22-enemy-and-bond-entries|60-app)\.jsx)$/,
    checks: ['mode/tactics-enemies-check.js', 'mode/tactics-enemy-actions-check.js'],
    why: 'タクティクス専用の敵が既存の並びと混ざっていないか／敵ごとの技名と行動表' },
  // タクティクスの導入会話。公開前に回想の一覧へ出てしまうと、まだ見せていないモードの
  // 名前と中身がそこから丸ごと見える。一覧に並ぶだけなのでエラーは出ず、気づけない
  { re: /^monster-hero\/(data\/assistants\.js|src\/parts\/(10-core|56-screen-profile|60-app)\.jsx)$/,
    checks: ['assistant/tactics-intro-story-check.js'], why: 'タクティクスの導入会話と、回想の出し分け' },
  // タクティクスのWAVEごとのBGM(通常戦・中ボス戦・ボス戦)を鳴らし分ける結線。
  // 判定の順番を1つ動かすだけでプロや種族の枠へ落ちるのに、
  // ファイル名の語(app・settings)では拾えないので名指しする
  { re: /^monster-hero\/(src\/parts\/(13-bgm-and-rhythm-settings|60-app)\.jsx|audio\/bgm-(senjou-no-shippuu|makutsu-no-senritsu)\.mp3)$/,
    checks: ['audio/tactics-bgm-check.js'], why: 'タクティクスのWAVEごとのBGM' },
  // ラスボスの見せ方(丸枠の外の巨大な立ち絵・専用の演出)。id を画面のあちこちへ
  // 直に書いて出し分けていたため、覚醒ムーが演出の分岐から丸ごと漏れていた。
  // 絵は出るしバトルも終わるので、WAVE10まで進めて目で見るまで気づけない
  { re: /^monster-hero\/src\/parts\/(22-enemy-and-bond-entries|60-app|71-screen-battle)\.jsx$/,
    checks: ['battle/moo-boss-presentation-check.js'], why: 'ラスボスの見せ方(ムー・覚醒ムー)' },
  // 「次に鳴る曲を、鳴り出す前に読んでおく」導線。外れても画面はふつうに動くし、
  // 手元の速い回線では鳴り出しの差が分からない。曲を入れ替えたときにだけ表に出る
  // (2026-09-21・ユーザー報告「通常バトル曲のBGMの入りが遅い」)
  { re: /^monster-hero\/src\/parts\/60-app\.jsx$/,
    checks: ['audio/bgm-preload-check.js'], why: '次に鳴る曲を先に読んでおく導線' },
  // 画面を足したときのBGMの決め忘れ。対応表へ載せ忘れてもエラーは出ず、
  // その画面だけ静かに無音になるので、遊んだ人が言うまで気づけない(2回やっている)
  { re: /^monster-hero\/src\/parts\/60-app\.jsx$/,
    checks: ['boot/bgm-screen-coverage-check.js'], why: '画面ごとのBGMの決め忘れ' },
  // タクティクスバトルの中のモード(記録・ランキング・極限タブ)。
  // まちがえるとチャレンジの自己ベストとクリア回数を上書きするのに、
  // ファイル名の語(core・app・difficulties・supabase)では拾えないので名指しする
  { re: /^monster-hero\/src\/parts\/(10-core|19-difficulties-and-rules|26-supabase|56-screen-profile|60-app)\.jsx$/,
    checks: ['mode/tactics-modes-check.js'], why: 'タクティクスの記録・ランキング・極限タブ' },
  // 譜面(data/rhythm-mode.js)を触ったら、終点フリックの置き場所は必ず見る。
  // 語の当たりだけでは本数の上限で落ちることがあり、曲を足した回だけ静かに見逃す(2026-09-18)
  // 横画面ボタン(絵だけ90度回す)のあいだは器の高さが端末の横幅になる。--mh-vh のままだと
  // ダイアログが器より高くなり「閉じる」に届かない(2026-10-06・プレイボットが発見)
  { re: /^monster-hero\/src\/parts\/(28-rhythm-shared|30-rhythm-play|58-screen-rhythm)\.jsx$/,
    checks: ['mode/rhythm-rotated-dialog-height-check.js'], why: '横画面でもダイアログが器に収まるか' },
  { re: /^monster-hero\/data\/rhythm-mode\.js$/, checks: ['mode/rhythm-end-flick-swing-check.js'], why: '譜面の終点フリックの置き場所' },
  // バトルの演出は「出す→待つ→消す」。ランを片付けると**消すほうへ到達しない**ので、
  // 片付けで捨て忘れると次のランの画面に残る(2026-09-20・誰もいない間合いに技名が出た)
  { re: /^monster-hero\/src\/parts\/60-app\.jsx$/, checks: ['battle/run-abandon-fx-check.js'], why: 'ランを片付けたときの演出' },
  // 選ぶ画面の「メニュー → あきらめる」が、戦いの「あきらめる」と同じ中身か(2026-12-26)
  { re: /^monster-hero\/src\/parts\/(42-refresh-run|60-app|67-screen-pick|68-screen-run-result|71-screen-battle)\.jsx$|^tools\/run\/run-menu-quit-check\.js$/,
    checks: ['run/run-menu-quit-check.js'], why: '選ぶ画面の「メニュー」からあきらめたときの中身' },
  // バトル画面の重さ(2026-09-28)。飾りの CSS は 70-bootstrap に、見張りは 71-screen-battle にある。
  // 描き直しになる書き方・マスクは手元の速い端末では分からず、iPhone で熱くなってから気づく(2026-09-24〜25 に踏んだ)
  { re: /^monster-hero\/src\/parts\/(10-core|13-bgm-and-rhythm-settings|70-bootstrap|71-screen-battle)\.jsx$/,
    checks: ['battle/battle-fx-lint-check.js'], why: 'バトルの飾りの書き方(描き直し・マスク)と重さの見張り' },
  { re: /^monster-hero\/src\/parts\/(10-core|60-app|67-screen-pick|68-screen-run-result|70-bootstrap|71-screen-battle)\.jsx$/,
    checks: ['battle/battle-perf-budget-check.js'], why: 'バトル画面の重さの予算と「重いときは自動で軽く」' },
  // モンサクの試合の場の大きさ・間合い(2026-11-19 社長「でかすぎて演出が見えない・距離感が機能していない」段1)
  { re: /^monster-hero\/src\/parts\/56-monhero-success-arena\.jsx$|^tools\/battle\/msa-layout-check\.js$/,
    checks: ['battle/msa-layout-check.js'], why: '試合の場: 絵は場の約25%・間合いは絵の幅の倍数・零で重ならない・場の外へ出ない' },
  // 入力の割り当て(rhythmMatchInputBatch)は、片側を直すともう片側が静かに壊れる。
  // 2026-09-18、持ち替えの直しが「押さえている上に重なるノーツを叩けない」を生んだ
  { re: /^monster-hero\/data\/rhythm-mode\.js$/, checks: ['mode/rhythm-tap-during-hold-check.js', 'mode/rhythm-finger-swap-check.js'], why: '押さえながら叩く・指の持ち替え' },
  // 公開中の全譜面の中身を見張る検査(どれも1〜8秒)。「rhythm」「mode」の語は300本以上に当たるので、
  // 上限40本で落ちて素通りしていた。2026-10-12、ノーツを1つ動かしたら「押せない近さの2音」が出たのに
  // rhythm-overlap-reach-check が選ばれず、main で NG になった(#2808 → #2821 で戻した)
  { re: /^monster-hero\/data\/rhythm-mode\.js$/,
    checks: ['mode/rhythm-overlap-reach-check.js', 'mode/rhythm-note-reach-check.js', 'mode/rhythm-released-chart-lock-check.js',
      'mode/rhythm-monster-four-check.js', 'mode/rhythm-slide-start-lane-check.js', 'mode/rhythm-expert-master-order-check.js', 'mode/rhythm-chart-hand-rules-check.js',
      'mode/rhythm-width-variety-check.js'],
    why: '公開中の譜面の中身(押せない配置・取れないノーツ・指紋・モンスターノーツ4個・スライドの始まり・EXPERT と MASTER の順・手の決まり・幅の偏り)' },
  // データ以外の所で公開中の曲の遊んだ感じが変わらないかの見張り(2026-11-07 社長「既存曲ちょこちょこ勝手に変わる」)。
  // 組み立て後のノーツ列(rhythm-mode.js・ミラーとアシスト・makeRuntimeNotes)、判定の決まり、音源の頭の無音・オフセット・長さ
  { re: /^(monster-hero\/(data\/rhythm-mode\.js|src\/parts\/(13-bgm-and-rhythm-settings|30-rhythm-play)\.jsx)|tools\/mode\/rhythm-(play-lock-lib|released-play-notes-lock-check|judgment-rules-lock-check|judge-level-lock-check)\.js|tools\/mode\/rhythm-(released-play-notes|judgment-rules|judge-level)-lock\.json)$/,
    checks: ['mode/rhythm-released-play-notes-lock-check.js', 'mode/rhythm-judgment-rules-lock-check.js', 'mode/rhythm-judge-level-lock-check.js'],
    why: '公開中の譜面の組み立て後のノーツ列・判定の決まり・判定用の Lv.(控えと同じか)' },
  // 新しい譜面の作り方(分けた音・場面の顔・句の動き)。その道具を触ったときだけ回す
  { re: /^tools\/mode\/(stems\/.*|chart-make-v2\.js|rhythm-chart-(make-v2-check|scenes|phrase-lanes|faces-report|yardstick|chorus)\.js|rhythm-song-map\.js|rhythm-hell-mix\.js)$/,
    checks: ['mode/rhythm-chart-make-v2-check.js'],
    why: '新しい譜面の作り方が公開中の曲に効かない・同じ結果になる・鳴っていない所へ置かない' },
  { re: /^(monster-hero\/(audio\/.*\.mp3|src\/parts\/13-bgm-and-rhythm-settings\.jsx|data\/rhythm-mode\.js)|tools\/mode\/rhythm-released-audio-lock(-check\.js|\.json))$/,
    checks: ['mode/rhythm-released-audio-lock-check.js'],
    why: '公開中の曲の音源(頭の無音・オフセット・長さ)が控えと同じか' },
];

function tokensOf(file) {
  const rel = file.replace(/^monster-hero\//, '').replace(/\.[^./]+$/, '');
  const out = new Set();
  // tools/ 直下のスクリプト名と、資料(.md)からは語を取らない。
  // run / where / rules のような一般的な語が、無関係な検査に当たってしまう。
  if (!/^tools\/[^/]+$/.test(file) && !/^docs\//.test(file) && !/^[^/]+\.md$/.test(file)) {
    for (const t of rel.split(/[/\-_.]+/)) {
      const w = t.toLowerCase();
      if (w.length < 3 || GENERIC_TOKENS.has(w) || /^\d+$/.test(w)) continue;
      out.add(w);
    }
  }
  for (const rule of EXTRA_TOKENS) {
    const m = rule.re.exec(file);
    if (!m) continue;
    for (const a of (typeof rule.add === 'function' ? rule.add(m) : rule.add)) out.add(a);
  }
  return [...out];
}

function changedFiles(base) {
  const run = args => {
    const r = spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    return (r.stdout || '').split('\n').filter(l => l.length);
  };
  const out = new Set();
  // porcelain は「XY<空白>パス」。先に trim すると状態の記号を消しそこねる
  for (const l of run(['status', '--porcelain', '-uall'])) out.add(l.slice(3).replace(/^.* -> /, '').replace(/^"|"$/g, ''));
  // base を指定しないときは origin/main からの差(このブランチでコミットした分)も見る。
  // 2026-11-06 #4623: 先にコミット・プッシュしてから --changed を回したら「変更 0 件 → 検査 0 本」で何も回らず、
  // 終わりも成功のまま。落ちる検査5本(いつも回す検査に入っていた)が一度も回らずに main へ入った
  if (!base && run(['rev-parse', '--verify', '--quiet', 'origin/main']).length) base = 'origin/main';
  // 浅い clone で origin/main が古いと分かれ目が無く、コミット済みの変更が黙って0件になる(2026-12-04 r1204-047 で見つけた)
  if (base && !run(['merge-base', base, 'HEAD']).length) console.log(`※ ${base} との分かれ目が見つからない(コミット済みの変更を数えられない)。先に  git fetch origin main  を`);
  if (base) for (const f of run(['diff', '--name-only', `${base}...HEAD`])) out.add(f.trim());
  // 編集元の差に、実際に配る版の差を必ず追加する。基点を作れないときは選定を中止する。
  const from = base ? run(['merge-base',base,'HEAD'])[0] : 'HEAD';
  if (!from) throw Error('比較元の履歴を取得してください');
  for (const f of require('./site-revision').differences(from)) out.add(f);
  return [...out].filter(Boolean);
}

// 本体の parts で変えた行(2026-12-04 r1204-047)。分かれ目(origin/main との)から今の作業ツリーまでの差を1回で取る。
// 返す: Map(ファイル -> { ranges: [[開始, 終了]…], text }) / 取れないファイル(新しいファイルなど)は入れない(→ ファイル全体で選ぶ)
function changedHunks(files, base) {
  const out = new Map();
  const git = args => spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const ref = base || 'origin/main';
  const mb = git(['merge-base', ref, 'HEAD']);
  const from = (mb.status === 0 && mb.stdout.trim()) || 'HEAD';
  for (const f of files) {
    if (!/^monster-hero\/src\/parts\/[^/]+\.jsx$/.test(f)) continue;
    if (git(['cat-file', '-e', `${from}:${f}`]).status !== 0) continue; // 新しいファイル
    const r = git(['diff', '-U0', '--no-color', from, '--', f]);
    if (r.status !== 0) continue;
    const ranges = []; const text = [];
    for (const line of r.stdout.split('\n')) {
      const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
      if (h) { const a = Number(h[1]); const n = h[2] === undefined ? 1 : Number(h[2]); ranges.push(n === 0 ? [Math.max(1, a), a + 1] : [a, a + n - 1]); continue; }
      if (/^[+-](?![+-]{2} )/.test(line)) text.push(line.slice(1));
    }
    out.set(f, { ranges, text: text.join('\n') });
  }
  return out;
}

// build.js が毎回書き換える「版の印」だけが変わったファイル(2026-12-04 r1204-047)。
// parts を直して build すると index.html(GAME_BUILD・日時・?v=)と asset-manifest.json(v・id・本体の大きさ)が必ず変わり、
// 「boot」の語で起動まわりのブラウザ検査(1本5〜10分)が毎回選ばれていた。印のほかに変わった行があれば今までどおり変更に数える
const STAMP_FILES_RE = /^monster-hero\/(index\.html|asset-manifest\.json)$/;
function stampOnlyFiles(files, base) {
  const out = new Set();
  const git = args => spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const mb = git(['merge-base', base || 'origin/main', 'HEAD']);
  const from = (mb.status === 0 && mb.stdout.trim()) || 'HEAD';
  const norm = l => l.replace(/\b[0-9a-f]{8,40}\b/g, 'H').replace(/\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d)?/g, 'D')
    .replace(/("(?:game-system\.compiled\.js|tailwind\.css)":\s*\{[^}]*"size":)\d+/g, '$1N').trim();
  for (const f of files) {
    if (!STAMP_FILES_RE.test(f)) continue;
    const lines = require('./site-revision').diffLines(from,f);
    if (!lines) continue;
    const minus = [], plus = [];
    for (const l of lines) {
      if (/^(---|\+\+\+) /.test(l)) continue;
      if (l.startsWith('-')) minus.push(norm(l.slice(1))); else if (l.startsWith('+')) plus.push(norm(l.slice(1)));
    }
    minus.sort(); plus.sort();
    if (minus.length === plus.length && minus.every((x, i) => x === plus[i])) out.add(f);
  }
  return out;
}

function checkTokens(command) {
  return new Set(command.replace(/\.[^./]+$/, '').split(/[/\-_.\s]+/).map(t => t.toLowerCase()).filter(Boolean));
}

// 変更から「通す検査の並び」を作る。
// 語が当たる検査が多いほど、その語は大まかだということなので、当たりの少ない語から順に並べる。
// 重い検査(実測 60 秒超)は、公開(--changed)では回さず夜の全検査(--area all)だけで回す(2026-12-08 r1207-012 追記3 社長の選択「案3」)。
// 時間の表(run-checks-times.json)で 104 本・全体の 68%。消さない(夜には全部回る)。--with-heavy で公開のときも回す。
// 残す物(重くても公開のときに回す): 必須・いつも回す短い検査・保存データとランキングの検査(PROTECT_RE)・直したその検査自身・
//   変えた部品(src/parts)のファイルを読む検査。2026-12-22: #10469 が 30-rhythm-play.jsx を変えたのに、それを読む検査13本が
//   60秒を超えるというだけで回らず、2本が赤のまま main に入った。変えた物を直に見る検査は、長くても必ず回す
//   変えた行の名前を見ている検査・その画面を名指しした決まりで選ばれた検査(下の near)。2026-12-24 r1223-278 社長「直した画面の分は回す」:
//   HOME の配置・日本語の折れ方・曲の行の収まりなどが、直した画面を見る物なのに60秒を超えるだけで夜へ回っていた
const NIGHTLY_ONLY_SEC = 60;
// 名前で夜へ移した検査(社長の決め r1222-016・一覧は run-checks-night.json)。時間の表に実測が無い・古い物もここで決まる。
// 直した画面に関わるときは残す: 変えた行の名前を見ている検査・その画面に絞った決まりで名指しされた検査
const NIGHT_LIST = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'run-checks-night.json'), 'utf8'))['夜だけ']);
function nightlyOnly(picked, kind, times, reads = new Set(), specific = new Set()) {
  const required = new Set(REQUIRED.map(c => c.replace(/ --check$/, '')));
  const always = new Set(alwaysChecks());
  // 撮り比べだけは別: 全画面のまま残すと長いので、いつもここで外し、keepVisualCompare が画面を絞って戻す
  const near = c => c !== VISUAL_COMPARE && (['ident', 'identFile'].includes(kind && kind.get(c)) || specific.has(c));
  const long = c => !near(c) && (NIGHT_LIST.has(c) || (Number.isFinite(times[c]) && times[c] > NIGHTLY_ONLY_SEC));
  return picked.filter(c => long(c) && !required.has(c) && !always.has(c) && !PROTECT_RE.test(c) && !reads.has(c) && !(kind && kind.get(c) === 'self'));
}
// 撮り比べが夜送りになったとき(道具そのものを直したとき以外はいつも)、変わった部品が出る画面だけに絞って残す。絞った画面は環境変数で撮り比べへ渡す(名前は変えない: 台の分け方・赤の見分けがそのまま効く)
const VISUAL_COMPARE = 'browser/visual-compare-check.js';
function keepVisualCompare(heavy, files, base) {
  if (!heavy.includes(VISUAL_COMPARE)) return '';
  const SP = require('./browser/scene-parts'), { scenes: found, why } = SP.scenesFor(files, changedHunks(files, base));
  // 「意図した違い」の控えを直したときは、控えに書いた画面も撮る
  const INTENDED = 'tools/browser/visual-intended.json';
  if (files.includes(INTENDED)) { try { for (const e of JSON.parse(fs.readFileSync(path.join(REPO_ROOT, INTENDED), 'utf8')).entries || []) if (!found.includes(e.scene)) { found.push(e.scene); why.set(e.scene, '控えに書いた画面'); } } catch { /* 書き方の誤りは visual-intended-check.js が知らせる */ } }
  const scenes = SP.IDS.filter(id => found.includes(id));
  if (!scenes.length) return '';
  process.env.MH_VC_ONLY = scenes.join(',');
  return `撮り比べ: 変わった部品が出る ${scenes.length} 画面だけ撮る(残りは夜): ${scenes.map(id => `${id}←${why.get(id)}`).join(' / ')}`;
}
// 絞った撮り比べの、小分け1つの見込み(秒)。全画面だと CI で1つの大きさに8〜15分(2026-12-24 482〜607秒・12-26 615〜876秒)、小分けはその半分
function visualCompareSec(command) {
  const n = (process.env.MH_VC_ONLY || '').split(',').filter(Boolean).length;
  return / --part rot$/.test(command) ? 120 : 60 + 320 * n / require('./browser/scene-parts').IDS.length;
}
// 組み立て後の本体を読む、5秒以下の検査か(時間の表に無い物は、画面を開かないなら短いとみなす)
const SHORT_SOURCE_SEC = 5;
function isShortSourceCheck(c, times, deps) {
  return !!(deps.assembled && deps.assembled.has(c)) && (Number.isFinite(times[c]) ? times[c] <= SHORT_SOURCE_SEC : !opensBrowser(c));
}
// 上限で切ったぶんは必ず本数を出す（黙って減らすと「全部通した」と読めてしまう）。
function planForChanges(files, areas, wide, limit, depIndex, hunks) {
  // 正本を分けても、従来の全曲版に結び付いた検査（錠・実際の読み手など）をそのまま選ぶ。
  const fullSongFile = 'monster-hero/data/rhythm-mode.js';
  if (!files.includes(fullSongFile) && files.some(f => /^(monster-hero\/(rhythm-charts\/|data\/rhythm-list\.js$)|tools\/mode\/song-files\/)/.test(f))) {
    files = files.concat(fullSongFile);
  }
  const core = files.some(f => !GENERATED_RE.test(f) && CORE_RE.test(f));
  const reasons = new Map();      // 検査 -> なぜ選ばれたか
  const rank = new Map();         // 検査 -> 当たった語の大まかさ（小さいほど的確）
  const must = new Set();         // 上限(--limit)の外で必ず回す検査(名指し・自分自身・FORCE_CHECKS・検査が名指しで読むファイル)
  const allChecks = [];
  for (const [name, list] of areas) if (!['required', 'ci'].includes(name)) for (const c of list) if (!allChecks.includes(c)) allChecks.push(c);
  const tokenIndex = allChecks.map(c => ({ c, t: checkTokens(c), area: c.includes('/') ? c.split('/')[0] : 'root' }));
  // 検査が実際に読んでいるファイルの索引(run-checks-deps.js・2026-11-11)。
  // 語だけで選ぶと、変えたファイルを名指しで読む検査の 43% が漏れていた
  const deps = depIndex || buildDepIndex(allChecks);

  const times = readTimes();
  const hitAreas = new Set();
  const wordRank = new Map();     // 語だけで当たった後に「変えた行の名前を見ている」と分かった検査 -> 語だけの時の順位
  const identSkipped = new Set(); // 変えた行に関わらないので選ばなかった検査(数だけ出す)
  // 選ばれた理由の種類(2026-12-05 r1205-033: 手元で回すか CI に回すかを分けるのに使う)と、名指しで読まれたファイルの読み手の数
  const kind = new Map();
  const readers = new Map(); // 検査 -> 名指しで読むファイルのうち、読み手がいちばん少ない物の読み手の数(多いほど「広く読まれるファイル」)
  const reads = new Set(); // 変えた部品(src/parts)のファイルを読む検査。長くても夜へ送らない
  const forcedSpecific = new Set(); // FORCE_CHECKS のうち、画面・部品を絞った決まり(どの parts でも当たる決まりではない)で選ばれた検査
  for (const f of files) {
    if (GENERATED_RE.test(f)) continue;
    // 検査スクリプト自身を直したときは、その検査を回す。
    // ファイル名から語を取る仕組みでは拾えず、直した本人だけが素通りしていた。
    const self = /^tools\/(.+\.js)$/.exec(f);
    if (self && allChecks.includes(self[1])) { reasons.set(self[1], `この検査自体を変えた（${f}）`); rank.set(self[1], 0); must.add(self[1]); kind.set(self[1], 'self'); }
    for (const rule of FORCE_CHECKS) {
      if (!rule.re.test(f)) continue;
      const broad = isBroadForceRule(rule);
      for (const c of rule.checks) { if (!reasons.has(c)) { reasons.set(c, `${rule.why}（${f}）`); rank.set(c, 0); } must.add(c); if (kind.get(c) !== 'self') kind.set(c, 'force'); if (!broad) forcedSpecific.add(c); }
    }
    const namedBy = [...((deps.named ? deps.named(f) : deps.direct.get(f)) || [])].filter(c => allChecks.includes(c));
    if (/^monster-hero\/src\/parts\/[^/]+\.jsx$/.test(f)) for (const c of namedBy) reads.add(c);
    for (const c of namedBy) {
      // 変えた行の名前を見ていると分かっている検査は、名指しに書き替えない(名指しだけの長い検査は夜へ送られるので、PR で回らなくなる・2026-12-27)
      if (!must.has(c)) { reasons.set(c, `このファイルを名指しで読む検査（${f}）`); rank.set(c, 0); if (!['ident', 'identFile'].includes(kind.get(c))) kind.set(c, 'named'); }
      must.add(c);
      if (kind.get(c) === 'named') readers.set(c, Math.min(readers.has(c) ? readers.get(c) : Infinity, namedBy.length));
    }
    // 変えた行が分かれば、その行に関わる名前を見ている検査だけ(2026-12-04 r1204-047)。分からなければファイル全体
    const hunk = hunks && hunks.get(f);
    const touched = hunk && deps.identNames && deps.identNames.has(f) ? touchedNames(f, hunk.ranges, hunk.text) : null;
    for (const c of deps.ident.get(f) || []) {
      if (!allChecks.includes(c)) continue;
      // 組み立て後の本体を読む短い検査は、この部品を触ったら必ず回す(上限の数に入れない・変えた行でも絞らない)。
      // 2026-12-22: 30-rhythm-play.jsx の HUD を変えても rhythm-hud-wedge-check など3本(1〜2秒)が選ばれなかった
      if (isShortSourceCheck(c, times, deps)) {
        if (!must.has(c)) { reasons.set(c, `組み立て後の本体で、このファイルの名前を見ている短い検査（${f}）`); rank.set(c, 0.5); if (!kind.has(c) || kind.get(c) === 'token') kind.set(c, 'ident'); }
        must.add(c); continue;
      }
      // 束では、先に見たファイルの名前の語だけで当たっていることがある。変えた行の名前を見ていると分かったら、そちらを理由にする(語だけの扱いのままだと、上限で落ち・長い物は夜へ送られた・2026-12-27)
      if (reasons.has(c) && !(touched && ['token', 'named'].includes(kind.get(c)))) continue;
      if (touched) {
        const hit = [...(deps.identNames.get(f).get(c) || [])].find(n => touched.has(n));
        if (!hit) { if (!reasons.has(c)) identSkipped.add(c); continue; }
        if (kind.get(c) === 'token') wordRank.set(c, rank.get(c)); // 上限の数え方では、語だけで当たった時の順位のまま
        reasons.set(c, `変えた所に関わる名前 ${hit} を見ている（${f}）`); rank.set(c, 0.5); kind.set(c, 'ident');
        continue;
      }
      reasons.set(c, `このファイルで定義された名前を見ている（${f}）`); rank.set(c, 0.5); kind.set(c, 'identFile');
    }
    for (const token of tokensOf(f)) {
      const matched = tokenIndex.filter(x => x.t.has(token));
      for (const x of matched) {
        hitAreas.add(x.area);
        if (wordRank.has(x.c)) { if (matched.length < wordRank.get(x.c)) wordRank.set(x.c, matched.length); continue; }
        if (!reasons.has(x.c) || matched.length < rank.get(x.c)) { reasons.set(x.c, `${token}（${f}）`); rank.set(x.c, matched.length); kind.set(x.c, 'token'); }
      }
    }
  }
  // どの画面にも出る窓・共通の部品を変えたら、画面の種類ごとの代表の検査を足す(run-checks-common-window.js・2026-12-22 #10555)。
  // 長い物もあるので reads に入れて夜だけへは送らず、手元でなく CI で回す
  const common = commonWindowReason(files, hunks);
  if (common) for (const [screen, c] of SCREEN_CHECKS) {
    if (!allChecks.includes(c)) continue;
    if (!must.has(c)) { reasons.set(c, `${common}。${screen}`); rank.set(c, 0); if (kind.get(c) !== 'self') kind.set(c, 'force'); }
    must.add(c); reads.add(c);
  }
  if (wide) {
    for (const a of hitAreas) for (const c of areas.get(a) || []) if (!reasons.has(c)) { reasons.set(c, `領域 ${a} を丸ごと（--wide）`); rank.set(c, 9999); kind.set(c, 'wide'); }
  }
  const required = core ? areas.get('required').slice() : [];
  for (const c of required) { if (!reasons.has(c)) reasons.set(c, 'ゲーム本体を触った（CLAUDE.md ⑥ の必須検査）'); kind.set(c, 'required'); }
  // いつも回す短い検査(上限の数には入れない)。生成物だけの変更では足さない
  const measured = readTimes();
  // 道具の版の表(package-lock.json)は生成物の扱いだが、変わると検査の動きが変わるので、いつもの検査は回す
  if (files.some(f => !GENERATED_RE.test(f) || f === 'tools/package-lock.json')) for (const c of areas.get('always') || []) {
    if (required.includes(c)) continue;
    required.push(c);
    // 変更した検査自身・画面を絞った決まりを「いつも」で上書きしない。
    if (kind.get(c)==='self' || kind.get(c)==='force') continue;
    const costly = measured[c]>=5 || opensBrowser(c);
    if (!reasons.has(c)) reasons.set(c, costly ? '毎回の検査（実測5秒以上またはブラウザ）' : 'いつも回す短い検査（run-checks-always.json）');
    kind.set(c, costly ? 'costlyAlways' : 'always');
  }
  const mustList = [...must].filter(c => !required.includes(c)).sort();
  const capRank = c => (wordRank.has(c) ? wordRank.get(c) : rank.get(c));
  const rest = [...reasons.keys()].filter(c => !required.includes(c) && !must.has(c))
    .sort((a, b) => (capRank(a) - capRank(b)) || a.localeCompare(b));
  // 上限(--limit)から引くのは必須検査だけ。いつも回す短い検査と、上の must(確実に要るもの)は数に入れない
  const room = wide ? rest.length : Math.max(0, limit - (core ? areas.get('required').length : 0));
  // 変えた行の名前を見ている検査は、変更の多い束で上限を超えても落とさない。上限の中へ割り込ませると別の検査が押し出されるので、上限の外に足す(2026-12-27)
  const inRoom = rest.filter((c, i) => i < room || kind.get(c) === 'ident');
  const picked = [...required, ...mustList, ...inRoom];
  for (const c of picked) identSkipped.delete(c);
  const forceBroad = new Set([...kind].filter(([c, k]) => k === 'force' && !forcedSpecific.has(c)).map(([c]) => c));
  return { picked, reasons, core, dropped: rest.length - inRoom.length, identSkipped: identSkipped.size, kind, readers, rank, forceBroad, reads, forcedSpecific };
}

// どの parts を変えても当たる FORCE_CHECKS の決まり(parts の半分より多くに当たる)か(2026-12-06)。
// 例: 撮り比べ(visual-compare)は「直していない画面が変わっていないか」を見る物で、変えた画面とは結びつかない
let PARTS_LIST = null;
const BROAD_RULE_MEMO = new Map();
function isBroadForceRule(rule) {
  if (BROAD_RULE_MEMO.has(rule)) return BROAD_RULE_MEMO.get(rule);
  if (!PARTS_LIST) { try { PARTS_LIST = fs.readdirSync(path.join(REPO_ROOT, 'monster-hero/src/parts')).filter(n => n.endsWith('.jsx')).map(n => `monster-hero/src/parts/${n}`); } catch { PARTS_LIST = []; } }
  const hit = PARTS_LIST.filter(f => { rule.re.lastIndex = 0; return rule.re.test(f); }).length;
  const broad = PARTS_LIST.length > 0 && hit > PARTS_LIST.length / 2;
  BROAD_RULE_MEMO.set(rule, broad);
  return broad;
}

// ==================== 手元で回す検査と CI に回す検査を分ける(2026-12-05 r1205-033) ====================
// 社長「待ち時間長くない？」「仕組みとしてどうなの？」。ノーツの描き方の中心を直したら --changed が 570 本を選び
// (名指しで読む検査は上限の外。更新履歴・ヘルプ・譜面のデータは数十〜百本以上の検査が読む)、部の会話の 50 分の上限で止まった。
// 検査は減らさない。「どこで回すか」だけを分ける:
//   手元 … 必須(CLAUDE.md ⑥)・いつも回す短い検査・直した検査そのもの・FORCE_CHECKS・保存データ/ランキング/譜面を守る検査(⑦・錠)は必ず。
//          そのほかは「変えた所に近い」順(変えた行の名前を見る → 読み手の少ないファイルを名指しで読む → 名前の語が当たる → 広く読まれるファイルを読む)に、
//          見込みの時間が LOCAL_BUDGET_MIN に収まるまで足す
//   CI   … 残り(多くは広く読まれるファイルを読むだけで選ばれた物)。compiled-check.yml の「広い検査」ジョブが --changed --full で PR ごとに全部回す
// --full を付けると今までどおり全部を手元で回す。
const LOCAL_BUDGET_MIN = 14;   // 手元の見込みの上限(分)。時間の表(run-checks-times.json)は4組で同時に回したときの実測
const LOCAL_LIMIT = 40;        // 手元に足す「近い検査」の本数の上限(必ず手元の物は数えない)
const SLOW_TOKEN_SEC = 120;   // ファイル名の語だけで選ばれたとき、これより長い検査は CI へ(ブラウザの検査は長さによらず CI へ)
const BROAD_READERS = 30;      // これより多くの検査に名指しで読まれるファイルは「広く読まれる」(更新履歴・ヘルプ・譜面のデータなど)
// 保存データ・ランキング・譜面を守る検査。選ばれたら必ず手元で回す(⑦・錠)。「unlock(解放)」と、画面の収まりだけを見る物(landscape・fit など)は錠ではない
const { PROTECT_RE } = require('./run-checks-protect');
// 行による絞り込みは過去の記録で検証中。切の間は差分の読み直しも計算もせず、同じ配列を返す。
const SELECT_BY_LINE = false;
function prSelection(picked, calculate) {
  if (!SELECT_BY_LINE) return picked;
  try { return calculate(picked.slice()); }
  catch { console.warn('変更行の判定ができなかったので、従来の検査を全部残す'); return picked; }
}
function opensBrowser(c) { const meta = scriptMeta(c); return !!(meta.needsPlaywright || meta.needsServer || meta.ownServer); }
// 機械の手が、本物の曲の時刻どおりに全部叩けた時を見る検査。ほかの検査と同時に回すと画面がつまり、手が遅れてノーツを落とす(2026-12-27・#11143 の CI)
const HAND_PLAYED = new Set(['mode/beat-quest-play-return-check.js', 'mode/beat-quest-orb-check.js']);
// 全曲の音量検査はそれ自体が複数の音源を同時に処理する。ほかの検査で測定を圧迫しない。
function needsSolo(c, browser) {
  // 画素の照合だけで時間を測らない。名前に gpu が付くので1本ずつの組に入り、4組を6分あまり止めていた(2026-12-22)
  if (c.startsWith('mode/rhythm-gpu-band-check.js')) return false;
  return c === 'audio/rhythm-loudness-check.js' || HAND_PLAYED.has(c.split(' ')[0]) || !!(browser && TIMING_SENSITIVE_RE.test(c));
}
function checkCost(c, times) {
  const browser = opensBrowser(c);
  // 表に無いブラウザの検査は60秒と見る(30秒と見ていたら、実際は100〜370秒の物が多く、手元が見込みの3倍かかった・2026-12-05)
  const sec = Number.isFinite(times[c]) ? times[c] : (browser ? 60 : 2);
  return { sec, solo: needsSolo(c, browser) };
}
// 並べた検査を parallel 組で回したときの見込み(秒)。planLanes と同じ考え方を足し算で近似する(1本ずつ足すたびに全部を読み直さない)
function estimateSec(costs, parallel) {
  let sum = 0, max = 0, solo = 0;
  for (const k of costs) { if (k.solo) solo += k.sec; else { sum += k.sec; if (k.sec > max) max = k.sec; } }
  return Math.max(sum / Math.max(1, parallel), max) + solo;
}
// 直近の手元の実測は手元の配分だけに使う。選択・夜間送り・CI の分担は全台共通の表のまま。
function localTimes(times, lines, now = Date.now()) {
  const recent = new Map();
  for (const line of lines) {
    if (!line) continue;
    try {
      const { at, sec, command } = JSON.parse(line);
      if (!(at <= now && at >= now - 14 * 86400e3) || !Number.isFinite(sec) || sec <= 0 || typeof command !== 'string') continue;
      const sample = recent.get(command) || [];
      sample.push(sec);
      recent.set(command, sample.slice(-3));
    } catch { /* 追記中の行などは使わない */ }
  }
  const out = { ...times };
  for (const [c, sample] of recent) out[c] = sample.sort((a,b) => a - b)[Math.floor(sample.length / 2)];
  return out;
}
function readLocalTimes() {
  const times = readTimes();
  try { return localTimes(times, fs.readFileSync(PASSED_FILE, 'utf8').split('\n')); }
  catch { return times; }
}

function splitLocal(plan, opts) {
  const { picked, kind, readers, rank } = plan;
  const times = opts.localTimes || readTimes();
  const parallel = Math.max(1, opts.parallel || 1);
  const budgetSec = (Number.isFinite(opts.localMin) ? opts.localMin : LOCAL_BUDGET_MIN) * 60;
  const limit = Number.isFinite(opts.localLimit) ? opts.localLimit : LOCAL_LIMIT;
  const fixed = [], cand = [], toCi = [];
  for (const c of picked) {
    const k = kind.get(c);
    if (k === 'song') { fixed.push(c); continue; }
    // --full・PR では分けず、同じ一覧を丸ごと回す。新曲でも保存・ランキング・譜面の錠は手元に残す。
    const locked = ['required', 'self'].includes(k) || PROTECT_RE.test(c);
    const always = k === 'always' || k === 'costlyAlways';
    const costly = opensBrowser(c) || times[c] >= 5;
    if (!locked && (k === 'songFull' || (opts.newSongs?.length && !always &&
        (costly || /^mode\/rhythm-/.test(c))))) { toCi.push(c); continue; }
    if (!locked && always && opts.localMin === undefined && costly) { toCi.push(c); continue; }
    // ブラウザを開く検査のうち、変えた画面・部品と結びつかない物は CI へ(2026-12-06 社長「最近検査にめちゃくちゃ時間掛かってるけど全部必要なやつ？」)。
    //   ・ファイル名の語が当たっただけ(token。「assistant」「card」「beat」などの語で、無関係な画面の検査まで選ばれていた)。
    //     ブラウザを使わなくても SLOW_TOKEN_SEC 秒以上かかる物も同じ(「grow」の語で 8分の模擬戦の検査が選ばれていた)
    //   ・どの parts を変えても当たる FORCE の決まりだけで選ばれた(撮り比べ 12分 など。直していない画面を見る物)
    //   保存/ランキング/譜面の錠・必須・いつも回す短い検査・直した検査そのもの・画面を絞った FORCE・変えた行の名前を見る・名指しで読む検査は今までどおり手元。
    //   CI の「広い検査」(--changed --full)は分けずに全部回すので、見張る物は減らない
    const slow = opensBrowser(c) || (Number.isFinite(times[c]) && times[c] >= SLOW_TOKEN_SEC);
    if (!PROTECT_RE.test(c) && slow && (k === 'token' || (k === 'force' && plan.forceBroad && plan.forceBroad.has(c)))) { toCi.push(c); continue; }
    if (always || locked || k === 'force') fixed.push(c); else cand.push(c);
  }
  const score = c => {
    const k = kind.get(c), n = readers.get(c) || 0;
    if (k === 'ident') return 0;
    if (k === 'named') return n <= BROAD_READERS ? 1 + n / 1000 : 10 + n / 1000;
    if (k === 'identFile') return 2;
    if (k === 'token') return 3 + Math.min(999, rank.get(c) || 0) / 1000;
    return 20;
  };
  const cost = new Map(picked.map(c => [c, checkCost(c, times)]));
  cand.sort((a, b) => (score(a) - score(b)) || (cost.get(a).sec - cost.get(b).sec) || a.localeCompare(b));
  const local = fixed.slice(), ci = toCi.slice();
  const costs = fixed.map(c => cost.get(c));
  let added = 0;
  // 必ず手元の分が枠より長いとき(撮り比べは1本で12分)は、その長さまでほかの組の空きに近い検査を入れる(終わる時刻は延ばさない)
  const capSec = Math.max(budgetSec, estimateSec(costs, parallel));
  for (const c of cand) {
    if (added >= limit || estimateSec(costs.concat(cost.get(c)), parallel) > capSec) { ci.push(c); continue; }
    local.push(c); costs.push(cost.get(c)); added++;
  }
  const order = new Map(picked.map((c, i) => [c, i]));
  local.sort((a, b) => order.get(a) - order.get(b));
  return { local, ci, fixed: fixed.length, localSec: estimateSec(costs, parallel), fullSec: estimateSec(picked.map(c => cost.get(c)), parallel) };
}
// 出力の最後に出す「どこで回したか」(1〜2行)
function printWhere(opts) {
  const w = opts.where;
  if (!w) return;
  if (!w.ci.length) { console.log(`\n回した場所: 選んだ ${w.local.length} 本を全部手元で回した${opts.full ? '(--full)' : ''}`); return; }
  console.log(`\n回した場所: 手元 ${w.local.length} 本(必須・いつも回す短い検査・直した検査・保存/ランキング/譜面の錠 ${w.fixed} 本 + 変えた所に近い検査 ${w.local.length - w.fixed} 本・見込み ${Math.round(w.localSec / 60)}分) / GitHub の CI ${w.ci.length} 本(広く読まれるファイルを読む検査・ファイル名の語だけで当たった重い検査・撮り比べなど)`);
  console.log(`  CI の分は PR の「広い検査」ジョブ(compiled-check.yml)が --changed --full で回す。手元で全部回すなら --full(見込み ${Math.round(w.fullSec / 60)}分)・CI の分の名前は --plan`);
}

// 送る前に手元で確かめる速い検査(2026-12-31 r1226-704)。必須の検査は、ブラウザを開かなければ秒数に関係なく入れる
const QUICK_SEC = 30;
const quickOnly = (picked, times) => picked.filter(c => !opensBrowser(c) && !c.startsWith(VISUAL_COMPARE) && (REQUIRED.includes(c) || !(times[c] >= QUICK_SEC)));

function parseArgs(argv) {
  const opts = { areas: [], list: false, server: true, timeoutSec: 600, json: null, changed: false, plan: false, wide: false, base: null, limit: 60 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list') opts.list = true;
    else if (a === '--changed') opts.changed = true;
    else if (a === '--plan' || a === '--dry-run') opts.plan = true;
    else if (a === '--measure-always') opts.measureAlways = true;
    else if (a === '--wide') opts.wide = true;
    else if (a === '--full') opts.full = true;
    else if (a === '--quick') opts.quick = opts.full = true;
    else if (a === '--judge-later') opts.judgeLater = true;
    else if (a === '--with-heavy') opts.withHeavy = true;
    else if (a === '--shard') { const m = /^(\d+)\/(\d+)$/.exec(String(argv[++i] || '')); if (!m || +m[1] < 1 || +m[1] > +m[2]) { console.error('NG: --shard は「何台目/台数」(例 --shard 2/4)'); process.exit(2); } opts.shard = { index: +m[1], total: +m[2] }; }
    else if (a === '--local-min') opts.localMin = Number(argv[++i]);
    else if (a === '--local-limit') opts.localLimit = Number(argv[++i]);
    else if (a === '--refresh-known-fail') opts.refreshKnownFail = true;
    else if (a === '--from') opts.from = String(argv[++i] || '');
    else if (a === '--whole-file') opts.wholeFile = true;
    else if (a === '--fresh') opts.fresh = true;
    else if (a === '--resume') opts.resume = true;
    else if (a === '--record-key') opts.recordKey = String(argv[++i] || '');
    else if (a === '--limit') opts.limit = Number(argv[++i]) || opts.limit;
    else if (a === '--base') opts.base = argv[++i];
    else if (a === '--no-server') opts.server = false;
    else if (a === '--area') opts.areas.push(...String(argv[++i] || '').split(',').filter(Boolean));
    else if (a === '--timeout') opts.timeoutSec = Number(argv[++i]) || opts.timeoutSec;
    else if (a === '--json') opts.json = argv[++i];
    else if (a === '--skip-file') opts.skipFile = String(argv[++i] || '');
    else if (a === '--parallel') opts.parallel = Math.max(1, Math.min(8, Number(argv[++i]) || 4));
    else if (a === '--save-times') opts.saveTimes = true;
    else if (a === '--serial') opts.serial = true;
    else if (a === '--lane') opts.lane = String(argv[++i] || '');
    else if (a === '--queue') opts.queue = String(argv[++i] || '');
    else if (a === '--script') opts.scripts = (opts.scripts || []).concat(String(argv[++i] || '').split(',').filter(Boolean));
    else if (a.startsWith('--area=')) opts.areas.push(...a.slice(7).split(',').filter(Boolean));
    else if (!a.startsWith('--')) opts.areas.push(a);
  }
  return opts;
}

function ciCommands() {
  // compiled-check.yml の `node tools/...` 行をそのまま拾う。yml を正本にするため、ここには書き写さない
  const yml = fs.readFileSync(path.join(REPO_ROOT, '.github/workflows/compiled-check.yml'), 'utf8');
  const out = [];
  for (const line of yml.split('\n')) {
    const m = line.match(/^\s*(?:-\s*)?(?:run:\s*)?node tools\/(\S+)(\s+--\S+)?\s*$/);
    if (m) out.push((m[1] + (m[2] || '')).trim());
  }
  return out;
}

function discoverAreas() {
  const areas = new Map();
  areas.set('required', REQUIRED.slice());
  areas.set('ci', ciCommands());
  areas.set('docs', ['rules-index-check.js']);
  areas.set('always', alwaysChecks());
  // モンヒロビートの新曲を足すときの束(2026-12-03・tools/mode/newsong-checks.json。並びは rhythm-newsong-checks-check.js が見張る)
  try { areas.set('newsong', JSON.parse(fs.readFileSync(path.join(TOOLS_DIR, 'mode', 'newsong-checks.json'), 'utf8')).checks.filter(c => fs.existsSync(path.join(TOOLS_DIR, c)))); } catch (e) { /* 一覧が無ければ領域を作らない */ }
  const rootChecks = fs.readdirSync(TOOLS_DIR).filter(f => f.endsWith('-check.js')).sort();
  areas.set('root', rootChecks);
  for (const dir of fs.readdirSync(TOOLS_DIR).sort()) {
    const full = path.join(TOOLS_DIR, dir);
    if (!fs.statSync(full).isDirectory() || ['node_modules', 'art-sources', 'out'].includes(dir)) continue;
    const files = fs.readdirSync(full).filter(f => f.endsWith('-check.js'));
    // 1つ下のフォルダの検査も拾う(2026-11-11。playbot/sim/hate-sim-check.js がどの領域にも入らず、一度も回っていなかった)
    for (const sub of fs.readdirSync(full)) {
      const subFull = path.join(full, sub);
      if (sub === 'node_modules' || !fs.statSync(subFull).isDirectory()) continue;
      for (const f of fs.readdirSync(subFull)) if (f.endsWith('-check.js')) files.push(`${sub}/${f}`);
    }
    for (const extra of EXTRA_CHECKS[dir] || []) if (fs.existsSync(path.join(full, extra))) files.push(extra);
    if (files.length) areas.set(dir, files.sort().map(f => `${dir}/${f}`));
  }
  return areas;
}

function scriptMeta(command) {
  const file = path.join(TOOLS_DIR, command.split(' ')[0]);
  let src = '';
  try { src = fs.readFileSync(file, 'utf8'); } catch { return { exists: false }; }
  return {
    exists: true,
    needsServer: /localhost:8899|:8899\//.test(src),
    // 自分で serve.py や http.createServer を立てる検査。共有の配信と同じポートを取り合うので、その間は共有側を止める
    ownServer: /spawn(?:Sync)?\([^\n]*(?:serve\.py|python)|createServer\(/.test(src),
    needsPlaywright: /require\(['"]playwright['"]\)/.test(src),
    // react で画面を組み立てて確かめる検査。CI は依存を --omit=optional で入れるので react が無い(2026-10-12)
    needsReact: /require\(['"]react['"]\)/.test(src),
    needsCanvas: /require\(['"]canvas['"]\)|loadDyeModule\(/.test(src),
    // 本当の時間を待つ長い検査は、ファイルの中に「run-checks-timeout: <秒>」と書いて上限を延ばせる(短くはしない。2026-10-27 card-pvp-browser-check)
    timeoutSec: Number((src.match(/run-checks-timeout:\s*(\d+)/) || [])[1]) || 0,
  };
}

function canResolve(mod) {
  try { require.resolve(mod, { paths: [TOOLS_DIR] }); return true; } catch { return false; }
}

function portOpen(port) {
  return new Promise(resolve => {
    const s = net.createConnection({ port, host: '127.0.0.1' });
    s.once('connect', () => { s.end(); resolve(true); });
    s.once('error', () => resolve(false));
  });
}

async function startServer() {
  if (await portOpen(SERVER_PORT)) return { stop() {}, note: `既に :${SERVER_PORT} が開いていたのでそれを使う` };
  const child = spawn('python3', [path.join(TOOLS_DIR, 'serve.py'), String(SERVER_PORT)], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    if (await portOpen(SERVER_PORT)) return { stop() { try { child.kill(); } catch {} }, note: `serve.py を :${SERVER_PORT} で起動` };
    await new Promise(r => setTimeout(r, 100));
  }
  try { child.kill(); } catch {}
  return { stop() {}, note: `serve.py を起動できなかった(:${SERVER_PORT})。実ブラウザ検査は NG になりうる` };
}

// ==================== 続きから回す(2026-12-04 r1204-047) ====================
// 1時間の上限で止まると、回し直したときに最初から全部やり直していた。中身(作業ツリー)が同じなら、通った検査は通ったまま。
// 「中身」= 今の作業ツリーを丸ごと入れた木の版(git write-tree)+ main との分かれ目。1文字でも変えたら別の中身になり、全部回し直す。
// 通った検査は1本終わるごとに tools/out/run-checks-passed.jsonl へ足す(途中で止められても残る)。使わないときは --fresh
const PASSED_FILE = path.join(TOOLS_DIR, 'out', 'run-checks-passed.jsonl');
function treeKey(base) {
  try {
    const git = (args, env) => spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', env: { ...process.env, ...(env || {}) }, maxBuffer: 64 * 1024 * 1024 });
    const gitDir = git(['rev-parse', '--git-dir']).stdout.trim();
    const idx = path.join(require('os').tmpdir(), `run-checks-index-${process.pid}`);
    fs.copyFileSync(path.resolve(REPO_ROOT, gitDir, 'index'), idx);
    const env = { GIT_INDEX_FILE: idx };
    git(['add', '-A', '.'], env);
    const tree = git(['write-tree'], env).stdout.trim();
    try { fs.unlinkSync(idx); } catch {}
    const mb = git(['merge-base', base || 'origin/main', 'HEAD']);
    const site = require('node:crypto').createHash('sha256');
    for (const f of require('./site-revision').generatedFiles(REPO_ROOT)) {
      site.update(f).update(fs.readFileSync(path.join(REPO_ROOT,f)));
    }
    return tree ? `${tree}:${(mb.status === 0 && mb.stdout.trim().slice(0, 12)) || '-'}:${site.digest('hex')}` : '';
  } catch { return ''; }
}
function readPassed(key) {
  const out = new Set();
  if (!key) return out;
  try { for (const l of fs.readFileSync(PASSED_FILE, 'utf8').split('\n')) { try { const j = JSON.parse(l); if (j.key === key) out.add(j.command); } catch {} } } catch {}
  return out;
}
function recordPassed(key, command, sec) {
  if (!key) return;
  try {
    fs.mkdirSync(path.dirname(PASSED_FILE), { recursive: true });
    // 大きくなりすぎたら古い方を捨てる(1MB を超えたら後ろ半分だけ残す)
    try { const st = fs.statSync(PASSED_FILE); if (st.size > 1024 * 1024) { const t = fs.readFileSync(PASSED_FILE, 'utf8'); fs.writeFileSync(PASSED_FILE, t.slice(t.indexOf('\n', t.length / 2) + 1)); } } catch {}
    fs.appendFileSync(PASSED_FILE, JSON.stringify({ key, command, sec: Math.round(sec * 10) / 10, at: Date.now() }) + '\n');
  } catch {}
}

// ==================== ブラウザを開く検査の席(2026-12-04 r1204-047) ====================
// 同じ箱で別の会話も run-checks を回すと、ブラウザが同時に何本も立ってメモリが尽き、ブラウザの検査がまとめて落ちていた。
// 箱の中で共有する席(os.tmpdir() の下の印)を取ってからブラウザの検査を始める。席の数は空きメモリで決める
// (1本あたり BROWSER_MEM_MB を見込む・上限 BROWSER_SLOTS_MAX)。誰も座っていなければ、メモリが少なくても1本は始める(止まらない)
const BROWSER_SLOT_DIR = path.join(require('os').tmpdir(), 'monhero-run-checks-browser');
const BROWSER_MEM_MB = Number(process.env.RUN_CHECKS_BROWSER_MB) || 1200;
const BROWSER_SLOTS_MAX = Number(process.env.RUN_CHECKS_BROWSER_SLOTS) || 4;
function availableMemMB() {
  let mb = require('os').freemem() / 1048576;
  try { const m = /MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8')); if (m) mb = Number(m[1]) / 1024; } catch {}
  try { // 箱(cgroup)の上限があればそちらも見る
    const max = fs.readFileSync('/sys/fs/cgroup/memory.max', 'utf8').trim();
    if (/^\d+$/.test(max)) { const cur = Number(fs.readFileSync('/sys/fs/cgroup/memory.current', 'utf8').trim()); mb = Math.min(mb, (Number(max) - cur) / 1048576); }
  } catch {}
  return mb;
}
function liveSlots() {
  let names = [];
  try { names = fs.readdirSync(BROWSER_SLOT_DIR); } catch { return 0; }
  let n = 0;
  for (const f of names) {
    const pid = Number(f.split('.')[0]);
    let alive = false;
    try { process.kill(pid, 0); alive = true; } catch (e) { alive = e && e.code === 'EPERM'; }
    if (alive) n++; else { try { fs.unlinkSync(path.join(BROWSER_SLOT_DIR, f)); } catch {} }
  }
  return n;
}
let waitedForSlotSec = 0;
async function acquireBrowserSlot() {
  const t0 = Date.now();
  fs.mkdirSync(BROWSER_SLOT_DIR, { recursive: true });
  for (;;) {
    const live = liveSlots();
    if (live === 0 || (live < BROWSER_SLOTS_MAX && availableMemMB() > BROWSER_MEM_MB)) {
      const mine = path.join(BROWSER_SLOT_DIR, `${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`);
      try { fs.writeFileSync(mine, ''); } catch {}
      waitedForSlotSec += (Date.now() - t0) / 1000;
      return () => { try { fs.unlinkSync(mine); } catch {} };
    }
    await new Promise(r => setTimeout(r, 700 + Math.random() * 600));
  }
}
const isBrowserCheck = meta => !!(meta.needsPlaywright || meta.needsServer || meta.ownServer);

// ==================== main でも元から落ちる検査(2026-12-04 r1204-047) ====================
// 部の会話が NG のたびに「元からか」を main で確かめ直していた。一覧(run-checks-known-fail.json)に載っていて、
// 落ち方(失敗を名指しする行)が一覧の控えと同じなら「元から」と印を付け、終わりのコードにも数えない。
// 控えに無い行で落ちたら、元から落ちる検査でも「新しい落ち方」として今までどおり NG に数える。
const KNOWN_FAIL_FILE = path.join(TOOLS_DIR, 'run-checks-known-fail.json');
const FAIL_LINE_RE = /(^|\s)(NG|FAIL|失敗|不一致|エラー|Error|Cannot|undefined|✗|❌)/;
const normFailLine = l => l.replace(/\x1b\[[0-9;]*m/g, '').replace(/\d+(\.\d+)?/g, '#').replace(/\s+/g, ' ').trim().slice(0, 240);
function readKnownFail() {
  try { const j = JSON.parse(fs.readFileSync(KNOWN_FAIL_FILE, 'utf8')); return j && typeof j.checks === 'object' ? j.checks : {}; } catch { return {}; }
}
// r: { command, status, output } → null(元からではない) か 一覧の項目
function knownFailOf(r, known) {
  const k = known[r.command];
  if (!k || !['NG', 'TIMEOUT'].includes(r.status)) return null;
  if (r.status === 'TIMEOUT') return k.timeout ? k : null;
  const allowed = new Set((k.lines || []).map(normFailLine));
  const lines = String(r.output || '').split('\n').filter(l => FAIL_LINE_RE.test(l)).map(normFailLine).filter(Boolean);
  if (!allowed.size || !lines.length) return null;
  return lines.every(l => allowed.has(l)) ? k : null;
}
const KNOWN_MARK = '【元から: main でも落ちる】';
// 失敗を名指しする行(控え用。色を外し、同じ行は1つに)。結果の json に入れておくと、出力の末尾で切れた行も控えにできる
// 検査が「知らせ: 」で始めて出す行。合否には数えず、結果に残して CI のまとめで出す(2026-12-23)
const noticesOf = out => { const l = String(out || '').split('\n').filter(x => x.startsWith('知らせ: ')).map(x => x.slice(0, 300)).slice(0, 5); return l.length ? { notices: l } : {}; };
const failLinesOf = out => [...new Set(String(out || '').split('\n').filter(l => FAIL_LINE_RE.test(l)).map(l => l.replace(/\x1b\[[0-9;]*m/g, '').trim()).filter(Boolean))].slice(0, 80);

// 並列実行の output は末尾6000文字だけ。切り詰める前に拾った失敗行を先に見る。
// 表示専用。控えや判定に使う元の結果は書き換えない。
function failureText(r) {
  const lines = String(r.output || '').trim().split('\n').filter(l => l.trim());
  const saved = Array.isArray(r.failLines) && r.failLines.length;
  const core = saved ? r.failLines : lines.filter(l => FAIL_LINE_RE.test(l));
  const show = core.length ? core.slice(0, 10) : lines.slice(-8);
  const text = show.map(l => '    ' + (l.length > 200 ? l.slice(0, 200) + ' …' : l));
  if (core.length > 10) {
    const more = saved && core.length >= 80 ? '少なくとも ' : '';
    text.push('    … ほか ' + more + (core.length - 10) + ' 行（全部見るなら  node tools/' + r.command + '）');
  } else if (!core.length) {
    text.push('    （失敗を名指しする行が見つからないので末尾を出しています: node tools/' + r.command + '）');
  }
  return text.join('\n');
}

// ---- 元から落ちる一覧を main の結果から作り直す(2026-12-05 r1205-033) ----
//   node tools/run-checks.js --refresh-known-fail                     … 一覧に載っている検査を main の中身で回し直し、通った物は外し、落ち方の控えを今のものに
//   node tools/run-checks.js --refresh-known-fail --area mode,boot    … 加えてその領域も回し、main で落ちる物を足す(--script a,b でも)
//   node tools/run-checks.js --refresh-known-fail --from <結果.json>  … main で回した結果(--json)から作る(回さない)。長い一覧は --area all --parallel 4 --json で取っておく
// main と同じ中身(検査の道具と資料・ワークフローの差は見ない)でないと書かない。新しい落ち方を NG にする作り(lines の控え)はそのまま
// site-N.site と wide-checks-shard-N.json は、CI の台が検査の前後に作る物。数えると、main の夜の検査に「main ではない版」と付く(2026-12-23)
const KNOWN_FAIL_IGNORE_RE = /^(tools\/run-checks[^/]*|docs\/.*|\.github\/.*|CLAUDE\.md|AGENTS\.md|tools\/out\/.*|site-\d+\.site|(?:wide|nightly)-checks(?:-shard-\d+)?\.json)$/;
function differsFromMain() {
  const r = spawnSync('git', ['diff', '--name-only', 'origin/main'], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (r.status !== 0) return ['(origin/main と比べられない。git fetch origin main を)'];
  const u = spawnSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  return (r.stdout + '\n' + (u.stdout || '')).split('\n').map(l => l.trim()).filter(f => f && !KNOWN_FAIL_IGNORE_RE.test(f) && !GENERATED_RE.test(f));
}
async function refreshKnownFail(opts, areas) {
  const diff = differsFromMain();
  let results;
  if (opts.from) {
    const j = JSON.parse(fs.readFileSync(path.resolve(opts.from), 'utf8'));
    if (!j.onMain) { console.error(`NG: ${opts.from} は main と同じ中身で回した結果ではない(onMain が無い)。main で --json を付けて回した結果を渡す`); process.exit(2); }
    results = j.results || [];
  } else {
    if (diff.length) { console.error(`NG: 作業ツリーが main と違う(${diff.slice(0, 5).join(' / ')}${diff.length > 5 ? ` ほか ${diff.length - 5} 件` : ''})。git checkout main && git pull してから回す`); process.exit(2); }
    const list = Object.keys(readKnownFail());
    for (const a of opts.areas) for (const c of (areas.get(a) || [])) if (!list.includes(c)) list.push(c);
    for (const c of opts.scripts || []) if (!list.includes(c)) list.push(c);
    const out = path.join(require('os').tmpdir(), `run-checks-refresh-${process.pid}.json`);
    console.log(`main の中身で ${list.length} 本を回して、元から落ちる一覧を作り直す`);
    spawnSync(process.execPath, [__filename, '--script', list.join(','), '--parallel', String(opts.parallel || 4), '--fresh', '--timeout', String(opts.timeoutSec), '--json', out], { cwd: REPO_ROOT, stdio: ['ignore', 'inherit', 'inherit'] });
    results = JSON.parse(fs.readFileSync(out, 'utf8')).results || [];
    try { fs.unlinkSync(out); } catch {}
  }
  const doc = (() => { try { return JSON.parse(fs.readFileSync(KNOWN_FAIL_FILE, 'utf8')); } catch { return {}; } })();
  const checks = doc.checks && typeof doc.checks === 'object' ? doc.checks : {};
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const added = [], removed = [], updated = [], noLine = [];
  for (const r of results) {
    const old = checks[r.command];
    if (r.status === 'OK' || r.status === 'MISSING') { if (old) { delete checks[r.command]; removed.push(r.command); } continue; }
    if (r.status === 'SKIP') continue;
    const base = { since: (old && old.since) || today, why: (old && old.why) || 'main でも落ちる(--refresh-known-fail で main の結果から載せた・担当の部で直す)' };
    let next;
    if (r.status === 'TIMEOUT') next = { ...base, timeout: true };
    else {
      const lines = Array.isArray(r.failLines) ? r.failLines : failLinesOf(r.output);
      if (!lines.length) { noLine.push(r.command); continue; } // 失敗を名指しする行が無いと「同じ落ち方」を見分けられないので載せない
      next = { ...base, lines };
    }
    if (!old) added.push(r.command); else if (JSON.stringify(old) !== JSON.stringify(next)) updated.push(r.command);
    checks[r.command] = next;
  }
  const sorted = Object.fromEntries(Object.entries(checks).sort((a, b) => a[0].localeCompare(b[0])));
  const out = {
    _説明: 'main でも元から落ちている検査。run-checks.js は、ここに載った検査が「控えと同じ行」で落ちたときだけ【元から: main でも落ちる】と印を付け、終わりのコードに数えない。控えに無い行で落ちたら今までどおり NG。lines は失敗を名指しする行の控え(数字は比べない)。作り直し: main で node tools/run-checks.js --refresh-known-fail(載っている物を回し直す。--area/--script で足す・--from <main の結果.json> で回さずに作る)。手で書き足さない',
    updatedAt: today,
    checks: sorted,
  };
  fs.writeFileSync(KNOWN_FAIL_FILE, JSON.stringify(out, null, 1) + '\n');
  console.log(`\n元から落ちる一覧を作り直した(${path.relative(REPO_ROOT, KNOWN_FAIL_FILE)}): ${Object.keys(sorted).length} 本 / 足した ${added.length} / 外した(main で通った) ${removed.length} / 控えを今のものにした ${updated.length}`);
  for (const [label, l] of [['足した', added], ['外した', removed], ['控えを直した', updated]]) if (l.length) console.log(`  ${label}: ${l.join(' / ')}`);
  if (noLine.length) console.log(`  失敗を名指しする行が出ないので載せなかった(検査の出力に NG の行を足すと載せられる): ${noLine.join(' / ')}`);
}

// 検査は本番の Supabase へ通信を出さない。検査が起動する子の node にも効くよう、環境変数で渡す(tools/ci/no-production.js)
const NO_PRODUCTION = path.join(TOOLS_DIR, 'ci', 'no-production.js');
function checkEnv(env = process.env) {
  if ((env.NODE_OPTIONS || '').includes(NO_PRODUCTION)) return env;
  return { ...env, NODE_OPTIONS: [env.NODE_OPTIONS, `--require=${JSON.stringify(NO_PRODUCTION)}`].filter(Boolean).join(' ') };
}
function runOne(command, timeoutSec) {
  const [file, ...args] = command.split(' ');
  timeoutSec = Math.max(timeoutSec, scriptMeta(command).timeoutSec || 0);
  const t0 = Date.now();
  const r = spawnSync('node', [path.join(TOOLS_DIR, file), ...args], {
    cwd: REPO_ROOT, encoding: 'utf8', timeout: timeoutSec * 1000, maxBuffer: 64 * 1024 * 1024, env: checkEnv(),
  });
  const sec = (Date.now() - t0) / 1000;
  const output = (r.stdout || '') + (r.stderr || '');
  if (r.error && r.error.code === 'ETIMEDOUT') return { status: 'TIMEOUT', sec, output };
  return { status: r.status === 0 ? 'OK' : 'NG', sec, output, code: r.status };
}

// いつも回す短い検査の一覧を測り直す。ブラウザ・配信を使う検査は除き、1本ずつ5秒まで回して、1秒未満で通ったものだけを残す
function measureAlways(areas) {
  const list = [];
  for (const [name, checks] of areas) if (!['required', 'ci', 'always'].includes(name)) for (const c of checks) if (!list.includes(c)) list.push(c);
  const keep = []; let total = 0, browser = 0, slow = 0, failed = [];
  for (const c of list) {
    const file = path.join(TOOLS_DIR, c.split(' ')[0]);
    let src = ''; try { src = fs.readFileSync(file, 'utf8'); } catch { continue; }
    if (/playwright|chromium|puppeteer|createServer|serve\.py|8899|launch\(/.test(src)) { browser++; continue; }
    const t0 = Date.now(); const r = spawnSync(process.execPath, [file, ...c.split(' ').slice(1)], { cwd: REPO_ROOT, timeout: 5000, encoding: 'utf8' }); const ms = Date.now() - t0;
    if (r.status !== 0) { failed.push(c); continue; }
    if (ms >= 1000) { slow++; continue; }
    keep.push(c); total += ms;
  }
  keep.sort();
  const doc = { _説明: `run-checks.js --changed が、変更の中身に関係なく毎回回す短い検査(ブラウザを使わず、1本1秒未満で通るもの)。作り直しは node tools/run-checks.js --measure-always(${new Date().toISOString().slice(0, 10)} 作成。そのときの合計 約${Math.round(total / 1000)}秒)`, checks: keep };
  fs.writeFileSync(ALWAYS_FILE, JSON.stringify(doc, null, 1) + '\n');
  console.log(`いつも回す短い検査 ${keep.length} 本(合計 約${Math.round(total / 1000)}秒)・ブラウザで除外 ${browser}・1秒以上 ${slow}・いま落ちている ${failed.length}`);
  for (const c of failed) console.log(`  いま落ちている: ${c}`);
}

// ==================== 分けて同時に回す(--parallel N・2026-10-23) ====================
// 全部の検査(680本あまり)を1本ずつ回すと2時間を超え、1回で回せる時間の上限で止まった。
// 子の run-checks を N 個立てて、それぞれに --script で受け持ちを渡す。親は共有の配信(:8899)を1つ立て、子は --no-server で使う。
const TIMES_FILE = path.join(TOOLS_DIR, 'run-checks-times.json');
const readTimes = () => { try { return (JSON.parse(fs.readFileSync(TIMES_FILE, 'utf8')).times) || {}; } catch { return {}; } };
// その検査が使う固定ポート(:8899 は共有の配信なので数えない)。同じポートを使う検査は同じ組に入れる
const portsOf = (src) => {
  const ports = new Set();
  // 待ち時間(timeout: 60000 など)をポートと取り違えないよう、ポートを書く形だけを見て、3000〜20000 の数だけを数える
  // 「PORT) || 8951」の形(const P = Number(process.env.PORT) || 8951)も見る。見落とすと、同じポートの検査が別の組で同時に回り EADDRINUSE で落ちる(2026-12-26)
  for (const re of [/\bPORT\w*\s*\)?\s*\|\|\s*['"]?(\d{4,5})/g, /localhost:(\d{4,5})/g, /\bPORT\s*=\s*[^;\n]*?\b(\d{4,5})\b/g, /\.listen\(\s*(\d{4,5})/g, /serve\.py['"][^\n]{0,40}?['"](\d{4,5})['"]/g]) {
    let m; while ((m = re.exec(src))) { const p = Number(m[1]); if (p >= 3000 && p <= 20000 && p !== SERVER_PORT) ports.add(p); }
  }
  return [...ports];
};
// ほかの検査を読み込んで動くだけの入口(〜-classic-browser-check.js など)は、自分の中にポートが書いていない。読む先の検査のポートも数える(2026-12-26)。
// 見落とすと、入口と本体が同じ台で同時に回り、EADDRINUSE で落ちる(夜の検査の sorashido-copy-predict・8997)
const portsOfCheck = (file, src) => {
  const ports = new Set(portsOf(src));
  for (const m of src.matchAll(/require\(\s*['"](\.{1,2}\/[^'"]*-check(?:\.js)?)['"]\s*\)/g)) {
    try { for (const p of portsOf(fs.readFileSync(path.resolve(path.dirname(file), m[1].replace(/(\.js)?$/, '.js')), 'utf8'))) ports.add(p); } catch { /* 無い検査は、その検査自身が落ちて知らせる */ }
  }
  return [...ports];
};
// 時間を測る検査は、ほかと同時に回すと遅く出て落ちるので、最後に1本ずつ回す
const TIMING_SENSITIVE_RE = /(perf|fps|budget|timing|latency|jank|sync|frame-rate|smooth|long-task|stall|freeze|cost|speed|slow|gpu|touch-bridge|flicker|background-run|recolor-worker|arm-hold|home-entry-move)/i; // arm-hold: 1コマずつ、何コマ目で持ち替わるかを見る。CI で4組と同時に回すと、4回続けて1回目に落ちた(2026-12-28)
// home-entry-move: 押してから次の画面までの0.6秒を測る。4組で同時に回すと落ちた(2027-01-01)
// recolor-worker: 一覧が開くまでの時間も測る。4組で同時に回すと続けて落ちた(2026-12-23)
const MANY_PAGES_RE = /^(?:mode\/beat-quest-(?:bout-room|wear-room|ep1-flow|teach-later|map-go)|changelog\/news-board)-check\.js(?: |$)/;
// PR の台ごとの分担にだけ使う。選定・夜だけに回す閾値・手元の上限が参照する readTimes は変更しない。
// 2026-12-17〜19 の広い検査8回で3回以上を測れた60秒以上の検査。中央値(偶数時は上側)。
const PR_COST_SEC = {
  // #10347 の先行3回(50553964954・50557887718・50559490783)の中央値。重い画面検査を別々の台へ分担。
  'battle/quick-anywhere-xmas-novel-browser-check.js': 185,
  'novel/xmas-novel-body-box-check.js': 165,
  'novel/xmas-novel-check.js': 382,
  'battle/xmas-flow-browser-check.js': 159,
  'boot/ja-wrap-lines-check.js': 93,
  'boot/story-sheet-buttons-browser-check.js': 76,
  'boot/story-stage-landscape-browser-check.js': 192,
  'mode/beat-quest-story-browser-check.js': 365,
  'mode/beat-quest-ep1-flow-check.js': 100,
  'mode/beat-quest-map-go-check.js': 65,
  'mode/beat-quest-teach-later-check.js': 200, // CI の実績 195〜279秒(2026-12-28)
  // 同時に走っていた例なので、元の秒数を単純に等分すると軽すぎる。実績が付くまでは各組の実測を5秒単位に丸めて使う(2026-12-31)。
  'mode/beat-quest-ep1-flow-check.js --part Mocchi': 75,
  'mode/beat-quest-ep1-flow-check.js --part Tiger': 80,
  'mode/beat-quest-ep1-flow-check.js --part Suezo': 110,
  'mode/beat-quest-force-line-check.js --part a14': 115, 'mode/beat-quest-force-line-check.js --part a22': 220, 'mode/beat-quest-force-line-check.js --part a30': 250, // 手元の単独 48・91・104秒に、CI の実績(通しで404秒 = 手元の2.4倍)を掛けた(2027-01-02)
  'mode/beat-quest-teach-later-check.js --part ep2-4': 110,
  'mode/beat-quest-teach-later-check.js --part ep3': 115,
  'mode/beat-quest-teach-later-check.js --part ep6': 175,
  'mode/beat-quest-teach-later-check.js --part ep7-390': 175,
  'mode/beat-quest-teach-later-check.js --part ep7-320': 175,
  'changelog/news-board-check.js --part p390': 50,
  'changelog/news-board-check.js --part p320': 40,
  'changelog/news-board-check.js --part p360': 40,
  'changelog/news-board-check.js --part p844': 40,
  'changelog/news-board-check.js --part p568': 40,
  'mode/beat-quest-turn-check.js': 82,
  'novel/xmas-text-wrap-browser-check.js': 368,
  'ui/rhythm-options-reach-check.js': 100,
  // 撮り比べの小分け。束80 の実績(縦876秒・PC662秒・横615秒)を前半・後半に分けた見込み。実績ができたらそちらを使う
  ...Object.fromEntries([['tate', 440], ['yoko', 310], ['pc', 330]].flatMap(([t, sec]) => [1, 2].map(k => [`browser/visual-compare-check.js --part ${t}-${k}`, sec]))),
  'browser/visual-compare-check.js --part rot': 100,
};
// 検査の選択が終わった後だけ使う。ゲームに変更のない場合も撮り比べの検査を実行するが、
// 同一版を確かめてすぐ終わる（#10401 は見込み12分に対して0.2秒）。1台を空けたままにしない。
function executionTimes(files, times) {
  if (files.some(f => f.startsWith('monster-hero/'))) return times;
  return { ...times, ...Object.fromEntries(['browser/visual-compare-check.js', ...Object.keys(times).filter(c => c.startsWith('browser/visual-compare-check.js'))].map(c => [c, 1])) };
}
// 過去の完了分だけで分担を試す時も、CI と同じ順で実績を優先する。
function prExecutionTimes(files, recent = require('./ci/check-times').recentTimes()) {
  return executionTimes(files, { ...readTimes(), ...PR_COST_SEC, ...recent });
}

// prShards: PR の台を決める時だけ、単独実行を4組すべてを使う重さで分担する。
// separateMachines: 台ごとに別のマシンで回す時(shardPlan)。同じマシンの組だけが起動時の操作を取り合う。
function planLanes(commands, n, times = readTimes(), prShards = false, separateMachines = false) {
  const metas = commands.map(c => {
    const file = path.join(TOOLS_DIR, c.split(' ')[0]);
    let src = ''; try { src = fs.readFileSync(file, 'utf8'); } catch {}
    const meta = scriptMeta(c);
    const ownsShared = meta.ownServer && (/\b8899\b/.test(src) || /serve\.py['"]\s*\)\s*\]/.test(src));
    const browser = meta.needsPlaywright || meta.needsServer || meta.ownServer;
    const sec = Number.isFinite(times[c]) ? times[c] : (browser ? 30 : 2);
    const resources = portsOfCheck(file, src);
    // 同じマシンで起動直後の拡大操作と「戻る」が競い、操作の取りこぼしが起きる。
    // 別のマシンなら同時に回せる。ほかの組や、失敗したときの単独再検査は止めない。
    if (!separateMachines && (c === 'boot/page-zoom-guard-check.js' || c === 'boot/browser-gesture-guard-check.js')) {
      resources.push('起動時のブラウザ操作');
    }
    // ブラウザで重い場面を通す検査どうしが同じ台で重なると、どれも2〜4倍遅くなり、時間切れで落ちる
    // (2026-12-28 #11271: 4本が重なり、ふだん74〜158秒の bout-room が350秒かかって、絵を待つ40秒を超えた)。同じ台の中では1本ずつ。別の台どうしは同時に回せる
    if (!separateMachines && MANY_PAGES_RE.test(c)) resources.push('ブラウザを何枚も開く通し');
    // 技の表示は6秒まで。ほかの3組と重なった時だけ同じ台で時間切れになった(#11340)。
    // 検査を選んだ後に、最初からこの台の単独実行に入れる。手元で選ぶ本数や期限は変えない。
    const solo = ownsShared || needsSolo(c, browser) || c === 'mode/beat-quest-fx-off-check.js';
    // PR の台を決める時だけ、単独実行は4組すべてを使う重さで初めから分担する。
    // 各台のCPU数に左右されない共通の見積もり。台内での実行順は従来どおり最後に1本ずつ。
    if (prShards && solo) return { c, sec: sec * 4, resources: [], solo: false };
    return { c, sec, resources, solo };
  });
  // 同じポートやブラウザ操作を使う検査をつなぐ(素朴な union-find)
  const parent = metas.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const byResource = new Map();
  metas.forEach((m, i) => {
    if (m.solo) return;
    for (const key of m.resources) {
      if (byResource.has(key)) parent[find(i)] = find(byResource.get(key));
      else byResource.set(key, i);
    }
  });
  const groups = new Map();
  metas.forEach((m, i) => { if (m.solo) return; const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(m); });
  // 重い組から、いちばん空いている組へ(LPT)
  const lanes = Array.from({ length: n }, () => ({ commands: [], groups: [], sec: 0 }));
  [...groups.values()].map(g => ({ g, sec: g.reduce((a, m) => a + m.sec, 0) })).sort((a, b) => b.sec - a.sec).forEach(({ g, sec }) => {
    const lane = lanes.reduce((min, l) => (l.sec < min.sec ? l : min), lanes[0]);
    lane.commands.push(...g.map(m => m.c)); lane.groups.push({ commands: g.map(m => m.c), sec }); lane.sec += sec;
  });
  // 並びは元の順に戻す(領域ごとのまとまりを保つ)
  const order = new Map(commands.map((c, i) => [c, i]));
  lanes.forEach(l => { l.commands.sort((a, b) => order.get(a) - order.get(b)); l.groups.forEach(g => g.commands.sort((a, b) => order.get(a) - order.get(b))); l.groups.sort((a, b) => order.get(a.commands[0]) - order.get(b.commands[0])); });
  const solo = metas.filter(m => m.solo).map(m => m.c);
  return { lanes: lanes.filter(l => l.commands.length), solo, soloSec: metas.filter(m => m.solo).reduce((a, m) => a + m.sec, 0) };
}
// build の親(ci-always)と子(--area always --shard)が、同じ一覧を分ける時だけ使う。
// 12月20日の8回で中央値が10秒以上の3本と、見積もりが2秒を超え全回0秒だった2本。
// 0秒も必ず組に入れる。ここで変えるのは分担の重みだけで、実行や合否は各検査のまま。
function buildShardTimes(commands, times = readTimes(), build = process.env.GITHUB_JOB === 'build') {
  if (!build) return times;
  const always = alwaysChecks();
  if (commands.length !== always.length || commands.some((c, i) => c !== always[i])) return times;
  return { ...times,
    'mode/rhythm-chart-hand-rules-check.js': 29.6,
    'changelog/same-day-genre-check.js': 15.2,
    'mode/rhythm-scroll-fx-check.js': 14.2,
    'mode/rhythm-song-notice-landscape-check.js': 0,
    'image/monster-image-quality-check.js': 0,
  };
}
const smallParts = (commands) => require('./ci/parts').expand(commands, new Set(Object.keys(readKnownFail())));
// 手元で同時に回す時の小分け。CI と同じ分け方(撮り比べも、1本では混んだ手元で上限の1200秒を超えるので大きさごとに分ける・2026-12-26)。
// 秒数の表を作り直す回だけは分けない(表は検査1本ごとの秒数で、重い検査を選ぶのにも使う)
const localParts = (commands, opts = {}) => (opts.saveTimes ? commands : smallParts(commands));
// 選んだ検査を n 台に分ける(2026-12-07 r1207-018)。同じ入力なら必ず同じ分け方(台ごとに別々に呼んでも漏れ・重複が出ない)。
// 同じポートを使う検査は同じ台へ(planLanes の組と同じ)。重い物から空いている台へ(LPT)。1本ずつ回す検査(solo)も台に割り振る
function shardPlan(commands, n, times = buildShardTimes(commands), prShards = false) {
  const { lanes, solo } = planLanes(commands, n, times, prShards, true);
  const shards = Array.from({ length: n }, (_, i) => ({ commands: i < lanes.length ? lanes[i].commands.slice() : [], sec: i < lanes.length ? lanes[i].sec : 0 }));
  const secOf = c => (Number.isFinite(times[c]) ? times[c] : (opensBrowser(c) ? 60 : 2));
  for (const c of solo.slice().sort((a, b) => (secOf(b) - secOf(a)) || a.localeCompare(b))) {
    const sh = shards.reduce((min, x) => (x.sec < min.sec ? x : min), shards[0]);
    sh.commands.push(c); sh.sec += secOf(c);
  }
  const order = new Map(commands.map((c, i) => [c, i]));
  shards.forEach(sh => sh.commands.sort((a, b) => order.get(a) - order.get(b)));
  return shards;
}
// 台の中の組が、次に回す検査を1まとまりずつ取る。自分の分を先に取り、無くなったら、ほかの組の残りのうち見込みのいちばん長い物を取る。
// 見込みと実際の差で、先に終わった組が最大11分遊んでいた(束86・2026-12-26)。同じポートを使う検査は1まとまりなので、分かれて同時に回ることはない。
// 取った印は mkdir(同時に取りに来ても、1つの組だけが作れる)
function* takeFromQueue(file, lane) {
  const units = JSON.parse(fs.readFileSync(file, 'utf8')).map((u, i) => ({ ...u, i }));
  const mine = units.filter(u => u.lane === lane), others = units.filter(u => u.lane !== lane).sort((a, b) => (b.sec - a.sec) || (a.i - b.i));
  for (const u of [...mine, ...others]) {
    try { fs.mkdirSync(`${file}.${u.i}`); } catch (e) { if (e.code === 'EEXIST') continue; throw e; }
    yield* u.commands;
  }
}
async function runParallel(commands, opts, wanted) {
  const { lanes, solo, soloSec } = planLanes(commands, opts.parallel, opts.prTimes || opts.localTimes);
  if (opts.plan) {
    lanes.forEach((l, i) => console.log(`組${i + 1}: ${l.commands.length}本・見込み${Math.round(l.sec / 60)}分`));
    console.log(`最後に1本ずつ: ${solo.length}本・見込み${Math.round(soloSec / 60)}分\n  ${solo.join('\n  ')}`);
    console.log(`見込みの合計: ${Math.round((Math.max(...lanes.map(l => l.sec)) + soloSec) / 60)}分`);
    return;
  }
  const started = Date.now();
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'run-checks-par-'));
  console.log(`検査 ${commands.length} 本を ${lanes.length} 組で同時に回す(見込み: ${lanes.map(l => Math.round(l.sec / 60) + '分').join(' / ')})・最後に1本ずつ ${solo.length} 本(${Math.round(soloSec / 60)}分)`);
  let server = null;
  if (opts.server) { server = await startServer(); console.log(`  (${server.note})`); }
  const queue = path.join(tmp, 'queue.json');
  fs.writeFileSync(queue, JSON.stringify(lanes.flatMap((l, lane) => l.groups.map(g => ({ lane, sec: g.sec, commands: g.commands })))));
  const runLane = (lane, idx) => new Promise((resolve) => {
    const out = path.join(tmp, `lane${idx}.json`);
    const args = [__filename, '--lane', String(idx), '--no-server', '--timeout', String(opts.timeoutSec), '--json', out, '--script', lane.commands.join(','), '--queue', queue, ...(opts.recordKey ? ['--record-key', opts.recordKey] : [])];
    const child = spawn(process.execPath, args, { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    let buf = '';
    const onData = (d) => { buf += d; let k; while ((k = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, k); buf = buf.slice(k + 1); if (/^(OK|NG|TIMEOUT|SKIP|MISSING)\s/.test(line)) console.log(`[組${idx + 1}] ${line}`); } };
    child.stdout.on('data', onData); child.stderr.on('data', () => {});
    child.on('close', () => { let j = null; try { j = JSON.parse(fs.readFileSync(out, 'utf8')); } catch {} resolve(j ? j.results : []); });
  });
  let results = [];
  // 共有の配信は、1本ずつ回す番でも使い続ける。自分で配信を立てる検査の前だけ止め、閉じ切るまで待つ
  // (止めた直後に「まだ開いている」と取り違えて、配信の無いまま回して落ちたことがある)
  const releaseShared = async () => { if (server) { server.stop(); server = null; for (let i = 0; i < 50 && await portOpen(SERVER_PORT); i++) await new Promise(r => setTimeout(r, 100)); } };
  const ensureShared = async () => { if (!server && opts.server) server = await startServer(); };
  const runSolo = async (command, label) => {
    const meta = scriptMeta(command);
    let res;
    if (!meta.exists) res = { status: 'MISSING', sec: 0, output: '' };
    else if (meta.needsPlaywright && !canResolve('playwright')) res = { status: 'SKIP', sec: 0, output: 'playwright が無い' };
    else {
      if (meta.ownServer) await releaseShared(); else if (meta.needsServer) await ensureShared();
      const release = isBrowserCheck(meta) ? await acquireBrowserSlot() : null;
      try { res = runOne(command, opts.timeoutSec); } finally { if (release) release(); }
      if (res.status === 'OK') recordPassed(opts.recordKey, command, res.sec);
    }
    const kf = knownFailOf({ command, ...res }, known);
    console.log(`[${label}] ${res.status.padEnd(4)} ${res.sec.toFixed(1).padStart(6)}s  ${command}${kf ? '  ' + KNOWN_MARK : ''}`);
    return { command, status: res.status, sec: Math.round(res.sec * 10) / 10, ...noticesOf(res.output), ...(['OK', 'SKIP'].includes(res.status) ? {} : { output: String(res.output || '').slice(-6000), failLines: failLinesOf(res.output) }) };
  };
  const retried = [];
  const longNotRetried = [];
  const known = readKnownFail();
  try {
    const laneResults = await Promise.all(lanes.map(runLane));
    const byCommand = new Map(laneResults.flat().map(r => [r.command, r]));
    // どの組が取ったかに関係なく、選んだ検査を1本ずつ照らす。結果の無い物は、組が途中で止まった物なので赤にする
    results = (opts.reused || []).map(command => ({ command, status: 'OK', sec: 0, reused: true })).concat(lanes.flatMap(l => l.commands).map(c => byCommand.get(c) || { command: c, status: 'NG', sec: 0, output: '組が結果を返さなかった' }));
    // 自分で配信を立てる検査・時間を測る検査は、ほかが終わってから1本ずつ
    for (const command of solo) results.push(await runSolo(command, '1本ずつ'));
    // 同時に回して落ちたものは、もう一度だけ1本で回す。1本で通ったら「同時に回すと落ちる」として分けて出す(OK に数える)
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      if (['OK', 'SKIP', 'MISSING'].includes(r.status) || solo.includes(r.command) || knownFailOf(r, known)) continue;
      // 5分を超える検査(撮り比べなど)は回し直さない(1回で11分かかる物を2回回していた・2026-12-04)。ブラウザの席で取り合いは減っている
      if (r.sec > 300) { longNotRetried.push(r.command); continue; }
      // 1回目の落ち方を残す。回し直して通ると、何で落ちたかがどこにも残らなかった(2026-12-26)
      const firstTry = { status: r.status, sec: r.sec, output: r.output, failLines: r.failLines };
      const again = await runSolo(r.command, '1本で回し直し');
      if (again.status === 'OK') { retried.push({ command: r.command, ...firstTry }); results[i] = { ...again, sec: r.sec, retriedAlone: true, firstTry }; }
      else results[i] = { ...again, firstTry };
    }
  } finally { await releaseShared(); }
  const order = new Map((opts.reused || []).concat(commands).map((c, i) => [c, i]));
  results.sort((a, b) => order.get(a.command) - order.get(b.command));
  const count = s => results.filter(r => r.status === s).length;
  const totalSec = (Date.now() - started) / 1000;
  console.log(`\n合計 ${results.length} 本 / OK ${count('OK')} / NG ${count('NG')} / TIMEOUT ${count('TIMEOUT')} / SKIP ${count('SKIP')} / MISSING ${count('MISSING')} / ${Math.round(totalSec)}秒(${lanes.length}組で同時)`);
  const allBad = results.filter(r => !['OK', 'SKIP'].includes(r.status));
  for (const r of allBad) if (knownFailOf(r, known)) r.knownFail = true;
  const bad = allBad.filter(r => !r.knownFail);
  printKnownSummary(results, allBad, known, opts);
  for (const r of bad.slice(0, 8)) {
    console.log(`\n--- ${r.status}: ${r.command}`);
    console.log(failureText(r));
  }
  if (bad.length > 8) console.log(`\n… ほか ${bad.length - 8} 本が失敗しています（1本ずつ見るなら  node tools/run-checks.js --script <名前>）`);
  if (longNotRetried.length) console.log(`\n5分を超える検査なので1本での回し直しはしていない(確かめるなら  node tools/run-checks.js --script <名前>): ${longNotRetried.join(' / ')}`);
  if (retried.length) console.log(`\n同時に回すと落ちたが、1本で回し直すと通った検査(${retried.length}本・OK に数えた。続くなら最後に1本ずつ回す組へ):\n${retried.map(r => `  ${r.command}\n    1回目の落ち方(${r.status}・${Math.round(r.sec)}秒):\n${failureText(r)}`).join('\n')}`);
  if (opts.saveTimes) {
    const times = readTimes();
    for (const r of results) if (r.status !== 'SKIP' && r.status !== 'MISSING' && !r.reused) times[r.command] = r.sec;
    const doc = { _説明: 'run-checks.js --parallel が組を分けるときに使う、検査1本ごとのかかった秒数(前回の記録)。作り直しは node tools/run-checks.js --area all --parallel 5 --save-times', times: Object.fromEntries(Object.entries(times).sort()) };
    fs.writeFileSync(TIMES_FILE, JSON.stringify(doc, null, 1) + '\n');
    console.log(`\nかかった時間を書き直した: ${path.relative(REPO_ROOT, TIMES_FILE)}`);
  }
  if (opts.json) {
    fs.writeFileSync(opts.json, JSON.stringify({ at: new Date().toISOString(), areas: wanted, totalSec, parallel: lanes.length, onMain: opts.onMain, ...(opts.wideCount ? { wide: opts.wideCount } : {}), ...(opts.shardInfo ? { shard: opts.shardInfo } : {}), results }, null, 1));
    console.log(`\n結果を書き出した: ${opts.json}`);
  }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  if (opts.changed && !opts.shard) { printGate(opts); printWhere(opts); } // CI の台では要否を見ないので出さない(1台20秒かかっていた)
  process.exit(bad.length && !opts.judgeLater ? 1 : 0);
}

// 元から落ちる検査のまとめ(今までの「合計 …」の行はそのまま。この行は足すだけ)
function printKnownSummary(results, allBad, known, opts) {
  require('./main-failures').printFailures(allBad, opts, failLinesOf);
  const kb = allBad.filter(r => r.knownFail);
  const reused = results.filter(r => r.reused).length;
  if (reused) console.log(`(うち前回この中身で OK だったので回さなかった検査 ${reused} 本)`);
  if (kb.length) {
    console.log(`うち ${kb.length} 本は${KNOWN_MARK}(run-checks-known-fail.json。確かめ直さなくてよい・終わりのコードにも数えない): ${kb.map(r => r.command).join(' / ')}`);
    console.log(allBad.length > kb.length ? `→ 新しく落ちた検査 ${allBad.length - kb.length} 本(下に中身)` : '→ 新しく落ちた検査はありません');
  }
  const healed = results.filter(r => r.status === 'OK' && !r.reused && known[r.command]).map(r => r.command);
  if (healed.length) console.log(`元から落ちる一覧に載っているが、今回は通った(直っていれば一覧から外す): ${healed.join(' / ')}`);
  if (opts.lane) return;
  if (waitedForSlotSec >= 5) console.log(`(ブラウザの検査は、メモリの空きを待って合わせて ${Math.round(waitedForSlotSec)} 秒待った)`);
}

// 取り寄せた直後は検査の前に一度組み立てる。変更に応じた検査選びにも配信物を使う。
function ensureGeneratedFiles() {
  const need = require('./site-proof').fixed
    .filter((f) => !fs.existsSync(path.join(__dirname, '..', f)));
  if (!need.length) return;
  console.log(`生成物が手元に無いので作ります(${need.map((f) => path.basename(f)).join('・')}): node tools/build.js --materialize`);
  const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'build.js'), '--materialize'], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('NG: 生成物を作れませんでした。cd tools && npm ci のあと node tools/build.js --materialize'); process.exit(1); }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.plan || opts.changed) ensureGeneratedFiles();
  if (opts.judgeLater && !(opts.shard && opts.json)) { console.error('NG: --judge-later は --shard と --json と一緒にだけ使える(合否を見る人がいなくなるため)'); process.exit(2); }
  const areas = discoverAreas();

  if (opts.measureAlways) { measureAlways(areas); return; }
  if (opts.refreshKnownFail) { await refreshKnownFail(opts, areas); return; }
  // 結果の json に「main と同じ中身で回したか」を残す(--refresh-known-fail --from が読む)
  if (opts.json && !opts.lane) opts.onMain = differsFromMain().length === 0;
  if (opts.changed) {
    const rawFiles = changedFiles(opts.base);
    const stamps = stampOnlyFiles(rawFiles, opts.base);
    const files = rawFiles.filter(f => !stamps.has(f));
    const plan = planForChanges(files, areas, opts.wide, opts.limit, null, opts.wholeFile ? null : changedHunks(files, opts.base));
    let heavy = opts.withHeavy ? [] : nightlyOnly(plan.picked, plan.kind, readTimes(), plan.reads, plan.forcedSpecific);
    // 撮り比べは夜へ回さず、変わった部品が出る画面だけを撮る(2026-12-24)。画面を1つも選べない変更なら、今までどおり夜
    const sceneNote = keepVisualCompare(heavy, files, opts.base);
    if (sceneNote) heavy = heavy.filter(c => c !== VISUAL_COMPARE);
    if (heavy.length) { const hs = new Set(heavy); plan.picked = plan.picked.filter(c => !hs.has(c)); }
    const songPlan = require('./mode/new-song-plan');
    opts.newSongs = songPlan.additions(files, opts.base || 'origin/main');
    songPlan.extend(plan, areas, opts.newSongs);
    if (opts.newSongs.length) {
      process.env.MH_NEW_SONG_CHECKS='1';
      heavy=heavy.filter(c=>!plan.picked.includes(c));
    }
    if (opts.newSongs.length) console.log('新曲 '+opts.newSongs.join(' / ')+'。手元は追加曲と全体の軽い検査、PR は全曲を含む全体検査。');
    if (opts.full && opts.shard && !opts.newSongs.length) {
      plan.picked = prSelection(plan.picked, picked => require('./ci/selection').forPr(
        module.exports, picked, opts.base, { ...readTimes(), ...require('./ci/check-times').recentTimes() }));
    }
    const { reasons, core, dropped, identSkipped } = plan;
    const src = files.filter(f => !GENERATED_RE.test(f));
    if (!opts.parallel && !opts.serial) opts.parallel = Math.max(1, Math.min(4, require('os').cpus().length));
    // 手元と CI に分ける(2026-12-05 r1205-033)。--full なら全部手元
    if (!opts.full && !opts.shard) opts.localTimes = readLocalTimes();
    const split = opts.full ? null : splitLocal(plan, opts);
    opts.where = split ? split : { local: plan.picked, ci: [], fixed: plan.picked.length };
    // 台に分けるときだけ、長い検査を幅・話ごとの小分けにする(tools/ci/parts.js)。見る中身は同じ
    if (opts.quick) {
      opts.wideCount = smallParts(plan.picked).length; // 台の数を決める本数(ci-turn が、もう一度数えずに使う)
      opts.localTimes = readLocalTimes();
      plan.picked = quickOnly(plan.picked, opts.localTimes);
      opts.where.local = plan.picked;
    }
    const planned = opts.shard ? smallParts(opts.where.local) : opts.where.local;
    // --shard i/n: 選んだ検査を n 台に分けた i 台目だけ回す(選び方そのものは変えない・全台の和 = 選んだ全部)
    // 直近の CI の実績があればそれを優先する(手で書いた表は、検査が増えると古くなる)。選び方には使わない
    if (opts.shard && opts.full) opts.prTimes = prExecutionTimes(rawFiles);
    if (opts.prTimes) opts.prTimes = require('./ci/parts').fillTimes(planned, opts.prTimes);
    if (opts.prTimes && sceneNote) for (const c of planned) if (c.startsWith(VISUAL_COMPARE)) opts.prTimes[c] = visualCompareSec(c);
    if (opts.localTimes) opts.localTimes = executionTimes(rawFiles, opts.localTimes);
    // 検査の道具か資料だけを直した送り直しなら、同じ PR の前の回で通った重い検査の結果を使う(CI だけ・条件は tools/ci/reuse.js)。一覧(planned)には残し、まとめが確かめる
    const again = opts.shard && opts.full ? require('./ci/reuse').forShards(planned, { fixed: new Set([...REQUIRED, ...alwaysChecks()]), newSongs: opts.newSongs.length > 0 }) : {};
    // 全部を分けてから、自分の分だけを抜く。前の結果を使えない台があっても、その台は自分の分を全部回すだけで、漏れも食い違いも出ない
    const mine = opts.shard ? shardPlan(planned, opts.shard.total, opts.prTimes, opts.full)[opts.shard.index - 1].commands : planned;
    const used = new Set(again.reused ? again.reused.commands.filter(c => mine.includes(c)) : []), picked = mine.filter(c => !used.has(c));
    if (opts.shard) { opts.shardInfo = { index: opts.shard.index, total: opts.shard.total, planned, assigned: picked, dropped: dropped || 0, limit: opts.limit, ...(again.made ? { made: again.made } : {}), ...(used.size ? { reused: { ...again.reused, commands: [...used] } } : {}) }; console.log(`分担: ${opts.shard.index}/${opts.shard.total} 台目 → 選んだ ${planned.length} 本のうち ${picked.length} 本`); }
    console.log(`変更 ${src.length} 件（ほかに生成物 ${files.length - src.length + stamps.size} 件）→ 検査 ${plan.picked.length} 本${split && split.ci.length ? `(手元 ${picked.length} 本・GitHub の CI ${split.ci.length} 本)` : ''}`);
    if (sceneNote) console.log(`  ※ ${sceneNote}`);
    if (heavy.length) console.log(`  ※ 重い検査(実測 ${NIGHTLY_ONLY_SEC} 秒超・夜の一覧 run-checks-night.json)${heavy.length} 本は公開のときは回さず、夜の全検査で回す(公開のときも回すなら --with-heavy): ${heavy.slice(0, 8).join(' / ')}${heavy.length > 8 ? ` ほか ${heavy.length - 8} 本` : ''}`);
    for (const f of src.slice(0, 15)) console.log(`  変更: ${f}`);
    if (src.length > 15) console.log(`  … ほか ${src.length - 15} 件`);
    if (!picked.length && opts.shardInfo) {
      console.log(`この台(${opts.shard.index}/${opts.shard.total})に割り当てた検査はありません。`);
      if (opts.json) fs.writeFileSync(opts.json, JSON.stringify({ at: new Date().toISOString(), areas: [], totalSec: 0, shard: opts.shardInfo, results: [] }, null, 2));
      process.exit(0);
    }
    if (!picked.length) {
      console.log('該当する検査はありません。広げるなら --changed --wide か --area <名前>（--list で一覧）。');
      process.exit(0);
    }
    if (identSkipped) console.log(`  ※ 変えたファイルの名前を見ているが、変えた行に関わらない検査 ${identSkipped} 本は選んでいません（ファイル全体で選ぶなら --whole-file）`);
    if (dropped) console.log(`  ※ 当てはまる検査があと ${dropped} 本ありますが、上限 ${opts.limit} 本で切りました（--limit で増やす / --wide で領域ごと）`);
    // 選んだ検査は、ふつう組に分けて同時に回す(2026-11-11)。名指しで読む検査を必ず選ぶようにして本数が増えたぶんを、
    // 同時に回して取り返す。1本ずつにしたいときは --serial(--parallel N で組の数も選べる)。組の数は上で決めた
    if (opts.plan) {
      // 小分けの命令にも、選んだ元の検査の理由を表示する。
      const why = c => reasons.get(c) ?? reasons.get(c.replace(/ --part .*/, ''));
      console.log(`\n手元で通す検査 ${picked.length} 本${core ? '（必須検査を含む）' : ''}:`);
      for (const c of picked) console.log(`  ${c.padEnd(46)} ← ${why(c)}`);
      if (split && split.ci.length) {
        console.log(`\nGitHub の CI に回す検査 ${split.ci.length} 本(PR の「広い検査」ジョブが回す。手元で回すなら --full):`);
        for (const c of split.ci) console.log(`  ${c.padEnd(46)} ← ${why(c)}`);
      }
      const times = opts.prTimes || opts.localTimes || readTimes();
      const serialSec = picked.reduce((a, c) => a + (Number.isFinite(times[c]) ? times[c] : 5), 0);
      let est = `見込み(前回の実測): 1本ずつなら ${Math.round(serialSec / 60)}分`;
      if (opts.parallel > 1) { const { lanes, soloSec } = planLanes(picked, opts.parallel, opts.prTimes || opts.localTimes); est += ` / ${lanes.length}組で同時に回すと ${Math.round((Math.max(0, ...lanes.map(l => l.sec)) + soloSec) / 60)}分`; }
      console.log(`\n${est}`);
      console.log('実行するなら --plan を外してください。広げるなら --wide。');
      printWhere(opts);
      return;
    }
    opts.scripts = (opts.scripts || []).concat(picked);
    console.log('');
  }

  if (opts.list || (opts.areas.length === 0 && !(opts.scripts && opts.scripts.length))) {
    console.log('領域と検査の一覧(--area <名前> で実行。all で全部):');
    for (const [name, list] of areas) {
      console.log(`\n[${name}] ${list.length}本`);
      for (const c of list) console.log(`  ${c}`);
    }
    if (opts.areas.length === 0) console.log('\n例: node tools/run-checks.js --area required');
    return;
  }
  const wanted = opts.areas.includes('all') ? [...areas.keys()] : opts.areas;
  const unknown = wanted.filter(a => !areas.has(a));
  if (unknown.length) { console.error(`NG: 知らない領域: ${unknown.join(', ')}(--list で確認)`); process.exit(2); }
  const commands = [];
  for (const a of wanted) for (const c of areas.get(a)) if (!commands.includes(c)) commands.push(c);
  for (const c of opts.scripts || []) if (!commands.includes(c)) commands.push(c);
  if (opts.skipFile) {
    const skip = new Set(fs.readFileSync(opts.skipFile, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')));
    for (let i = commands.length - 1; i >= 0; i--) if (skip.has(commands[i])) commands.splice(i, 1);
  }
  // --area でも --shard i/n で台に分ける(夜の検査 nightly-checks が --area all を4台で回す。2026-12-07 r1207-012)
  if (opts.shard && !opts.changed) {
    const planned = smallParts(commands);
    const mine = shardPlan(planned, opts.shard.total, require('./ci/parts').fillTimes(planned, buildShardTimes(planned)))[opts.shard.index - 1].commands;
    commands.splice(0, commands.length, ...mine);
    opts.shardInfo = { index: opts.shard.index, total: opts.shard.total, planned, assigned: mine };
    console.log(`分担: ${opts.shard.index}/${opts.shard.total} 台目 → ${planned.length} 本のうち ${mine.length} 本`);
  }

  // 手元で同時に回す時も、CI と同じ小分けで回す(2026-12-26)。1本のままだと、混んだ手元で600秒の上限を超える検査があった。見る中身は同じ
  if (opts.parallel > 1 && !opts.lane && !opts.shard) {
    const planned = localParts(commands, opts);
    if (planned.length > commands.length) {
      const fill = require('./ci/parts').fillTimes;
      opts.localTimes = fill(planned, opts.prTimes || opts.localTimes || readTimes());
      console.log(`長い検査を CI と同じ小分けにした: ${commands.length} 本 → ${planned.length} 本`);
      commands.splice(0, commands.length, ...planned);
    }
  }

  // 続きから(--changed では既定。--area でも --resume で使える。やめるなら --fresh)
  let reused = [];
  if ((opts.changed || opts.resume) && !opts.fresh && !opts.lane) {
    opts.recordKey = treeKey(opts.base);
    const passed = readPassed(opts.recordKey);
    reused = commands.filter(c => passed.has(c));
    for (let i = commands.length - 1; i >= 0; i--) if (passed.has(commands[i])) commands.splice(i, 1);
    if (reused.length) console.log(`前回この中身で OK だった検査 ${reused.length} 本は回さずに OK とする(中身を1文字でも変えたら回し直す・全部回すなら --fresh)\n`);
  }
  opts.reused = reused;

  if (opts.parallel > 1 && !opts.lane) { await runParallel(commands, opts, wanted); return; }
  const hasPlaywright = canResolve('playwright');
  const hasCanvas = canResolve('canvas');
  const hasReact = canResolve('react');
  // 共有の配信(serve.py)は、要る検査の直前に起動し、自分で配信を立てる検査の前には止める(ポートの取り合いを避ける)
  let server = null;
  const ensureServer = async () => { if (!server && opts.server) { server = await startServer(); console.log(`  (${server.note})`); } };
  const releaseServer = async () => { if (server) { server.stop(); server = null; for (let i = 0; i < 50 && await portOpen(SERVER_PORT); i++) await new Promise(r => setTimeout(r, 100)); } };
  console.log(`検査 ${commands.length} 本 / 領域: ${wanted.join(', ')} / playwright: ${hasPlaywright ? 'あり' : 'なし'} / canvas: ${hasCanvas ? 'あり' : 'なし'} / 配信: ${opts.server ? '必要なときだけ自動起動' : '起動しない(--no-server)'}`);

  const results = (opts.reused || []).map(command => ({ command, status: 'OK', sec: 0, output: '', reused: true }));
  const known = readKnownFail();
  const started = Date.now();
  try {
    for (const command of (opts.lane && opts.queue ? takeFromQueue(opts.queue, Number(opts.lane)) : commands)) {
      const meta = scriptMeta(command);
      let res;
      if (!meta.exists) res = { status: 'MISSING', sec: 0, output: '' };
      else if (meta.needsPlaywright && !hasPlaywright) res = { status: 'SKIP', sec: 0, output: 'playwright が無い' };
      else if (meta.needsCanvas && !hasCanvas) res = { status: 'SKIP', sec: 0, output: 'canvas が無い' };
      else if (meta.needsReact && !hasReact) res = { status: 'SKIP', sec: 0, output: 'react が無い' };
      else {
        if (meta.ownServer) await releaseServer(); else if (meta.needsServer) await ensureServer();
        const release = isBrowserCheck(meta) ? await acquireBrowserSlot() : null;
        try { res = runOne(command, opts.timeoutSec); } finally { if (release) release(); }
        if (res.status === 'OK') recordPassed(opts.recordKey, command, res.sec);
      }
      results.push({ command, ...res, needsServer: !!meta.needsServer, needsPlaywright: !!meta.needsPlaywright });
      const mark = res.status === 'OK' ? 'OK  ' : res.status === 'SKIP' ? 'SKIP' : res.status === 'NG' ? 'NG  ' : res.status;
      const kf = knownFailOf({ command, ...res }, known);
      console.log(`${mark} ${res.sec.toFixed(1).padStart(6)}s  ${command}${kf ? '  ' + KNOWN_MARK : ''}`);
    }
  } finally {
    await releaseServer();
  }

  const count = s => results.filter(r => r.status === s).length;
  const totalSec = (Date.now() - started) / 1000;
  console.log(`\n合計 ${results.length} 本 / OK ${count('OK')} / NG ${count('NG')} / TIMEOUT ${count('TIMEOUT')} / SKIP ${count('SKIP')} / MISSING ${count('MISSING')} / ${Math.round(totalSec)}秒`);
  const allBad = results.filter(r => !['OK', 'SKIP'].includes(r.status));
  for (const r of allBad) if (knownFailOf(r, known)) r.knownFail = true;
  const bad = allBad.filter(r => !r.knownFail);
  printKnownSummary(results, allBad, known, opts);
  for (const r of bad.slice(0, 5)) {
    console.log(`\n--- ${r.status}: ${r.command}`);
    console.log(failureText(r));
  }
  if (bad.length > 5) console.log(`\n… ほか ${bad.length - 5} 本が失敗しています（1本ずつ見るなら  node tools/run-checks.js --script <名前>）`);
  if (opts.json) {
    fs.writeFileSync(opts.json, JSON.stringify({ at: new Date().toISOString(), areas: wanted, totalSec, ...(opts.lane ? {} : { onMain: opts.onMain }), ...(opts.shardInfo ? { shard: opts.shardInfo } : {}), results: results.map(r => ({ command: r.command, status: r.status, sec: Math.round(r.sec * 10) / 10, ...(r.knownFail ? { knownFail: true } : {}), ...(r.reused ? { reused: true } : {}), ...noticesOf(r.output), ...(['OK', 'SKIP'].includes(r.status) ? {} : { output: String(r.output || '').slice(-6000), failLines: failLinesOf(r.output) }), needsServer: r.needsServer, needsPlaywright: r.needsPlaywright, tail: r.status === 'OK' ? undefined : r.output.trim().split('\n').slice(-8) })) }, null, 2));
    console.log(`\n結果を書き出した: ${opts.json}`);
  }
  // 確認の段数(2026-11-11): ミハリ(検査部)の確認が要る変更かを、変えたファイルと差分から出す。
  // 出すだけで、検査の結果・終了コードは変えない(tools/team/review-gate.js)
  if (opts.changed && !opts.shard) { printGate(opts); printWhere(opts); } // CI の台では要否を見ないので出さない(1台20秒かかっていた)
  process.exit(bad.length && !opts.judgeLater ? 1 : 0);
}

function printGate(opts) {
  {
    try { const gate = require('./team/review-gate.js'); console.log('\n' + gate.format(gate.judge({ base: opts.base || undefined }))); const c = gate.compareLine && gate.compareLine(); if (c) console.log(c); } catch (e) { /* 判定が出せなくても検査の結果はそのまま */ }
  }
}

// 選び方を見張る検査(run-checks-select-check.js)から読み込めるようにする。直接打ったときだけ回す
module.exports = { quickOnly, prSelection, changedFiles, keepVisualCompare, checkEnv, buildShardTimes, executionTimes, prExecutionTimes, localTimes, nightlyOnly, NIGHT_LIST, NIGHTLY_ONLY_SEC, shardPlan, takeFromQueue, localParts, isBroadForceRule, opensBrowser, splitLocal, failLinesOf, failureText, PROTECT_RE, stampOnlyFiles, knownFailOf, normFailLine, readKnownFail, treeKey, changedHunks, planForChanges, planLanes, portsOf, portsOfCheck, scriptMeta, discoverAreas, FORCE_CHECKS, REQUIRED, GENERATED_RE, alwaysChecks };
if (require.main === module) main().catch(e => { console.error('NG: run-checks 自体が失敗:', e && e.stack || e); process.exit(2); });
