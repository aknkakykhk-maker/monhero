#!/usr/bin/env node
// 検査用の「お話を見た」の種(tools/boot/quiet-boot-seed.js の INTRO_STORY_KEY_IDS)に、本体のお話・紹介の既読の印が全部入っているかを見張る(2026-11-08 検査部ミハリ)。
//
//   node tools/boot/quiet-boot-seed-coverage-check.js
//
// なぜ: HOME で画面いっぱいに流れるお話・紹介は、既読の印が種に無いと、検査のたびに先に出てボタンを覆う。
//   「あたらしい助手」の紹介(きき・ももすけ)が種から漏れていて、ビート部の検査で紹介が先に出ていた(2026-11-08 テンポの報告)。
//   前にも、タクティクスの導入・話せるようになった日・4人のタイプで同じことが起きている(quiet-boot-seed.js のコメント)。
// 見ること:
//   ① parts の `const ◯◯_KEY = 'mh_…'` のうち、名前に INTRO・STORY・ENDING_REPLAY を含むもの(お話・紹介の既読の印)が、
//      INTRO_STORY_KEY_IDS か、下の「種に入れない理由」(NOT_SEED)のどちらかに入っている
//   ② INTRO_STORY_KEY_IDS の名前が、本体で全部見つかる(印の名前を変えたのに種が古いまま、を止める)
//   ③ NOT_SEED に、もう本体に無い名前が残っていない
//   ④ ブラウザで開く検査(addInitScript を使うもの)が、お話の既読(mh_rhythm_event_story_v1・紹介の既読)を手で書くなら、
//      そのあとに共通の種(eventStorySeed / quietBootSeed)も入れている。手で書いた並びだけだと、新しいお話が増えたとき
//      HOME で先に流れて落ちる(2026-11-08 飾り枠の検査がタクティクス「4人のタイプ」の回想で止まった)。
//      お話そのものを確かめる検査は STORY_TESTERS に理由つきで入れる
//   ⑤ HOME に自動で出る窓(60-app.jsx の「gameState==='HOME'」の中で描く部品)が全部、下の HOME_WINDOWS にあり、
//      「種で既読にする」と書いた物は、本当に eventStorySeed の中身にその印が入っている。
//      HOME に着いたあとで遅れて出る窓が種から漏れると、混んだ CI でだけ押せずに落ち、回し直すと通る(2026-12-22 クリスマス特別編の案内)
//   ⑥ 告知の既読(mh_seen_update_notices_v1)を手で書く検査は、そのあとに共通の種も入れている(手で書いた並びが、HOME の案内の既読を消すため)
//   ⑦ ログインボーナスの保存・窓を読む検査が共通の種を使うなら、except の 'login_bonus' を付けるか、保存を自分で書いている
//      (種は「受け取り済み」にするので、付け忘れると「届かない」と落ちる。2026-12-22 login-day-and-link-check)
//   ⑧ ゲームを起動する実ブラウザの検査(名前が -check.js)は、共通の種を入れている。入れていない今ある物は NO_SEED_YET に並べ、増やさない。
//      ④は「お話の既読を手で書く検査」しか見ないので、まるごと入れ忘れた検査は素通りしていた。元日に、お正月のお話とおみくじが
//      HOME に出て、入れ忘れの検査がまとめて落ちた(2027-01-01)
//   ⑨ 1つの検査が何枚もページを開くとき、起動まで進むページの全部に種を入れている(2027-01-01 フレンドの検査は、4つの場面のうち1つ目だけだった)
// プレイヤー側の挙動は変えない(検査の道具だけを見る)
'use strict';
const fs = require('fs');
const path = require('path');
const { INTRO_STORY_KEY_IDS, introStoryKeys, partsSource, eventStoryKey, eventStorySeed } = require('./quiet-boot-seed');

// ④で、お話の既読を自分で出し入れしてよい検査(お話・紹介そのものを確かめる)。足すときは理由を書く
const STORY_TESTERS = Object.freeze({
  'tools/boot/new-player-stories-browser-check.js': 'はじめて遊ぶ人のお話の流れそのものを確かめる',
  'tools/boot/event-replay-tap-check.js': 'イベント回想のお話を流して確かめる',
  'tools/boot/card-battle-intro-story-browser-check.js': 'MFバトルカードの導入のお話そのものを確かめる',
  'tools/boot/newyear-omikuji-browser-check.js': 'お正月のお話が流れる所と、期間の後の読み直しそのものを確かめる(種は最初の起動で入れている)',
  'tools/assistant/assistant-chat-check.js': '話せるようになった日のお話そのものを確かめる',
});

// 種に入れない印と、その理由(足すときは理由を書く)
const NOT_SEED = Object.freeze({
  BEAT_QUEST_STORY_EQUIP_KEY: '物語・修行の防具とアクセサリーの付け方。既読の印ではないので種を作らない',
  // ビートクエストの物語の進み { cleared }(80-screen-rhythm-quest.jsx・2026-12-12 #9749)。クエストの画面の中の進みで、HOME で画面いっぱいに流れるお話ではない
  BEAT_QUEST_STORY_KEY: 'クエストの画面の中の物語の進み(HOME では流れない)',
  // ビートダンジョン(80-screen-rhythm-dungeon.jsx・2026-12-10)。入口の最初のひとことはダンジョンの中だけで出る(HOME で画面いっぱいに流れない)
  RHYTHM_DUNGEON_INTRO_SEEN_KEY: 'ダンジョンの入口の中だけのひとこと(HOME では流れない)',
  // お話を公開の前に見るためのデバッグの印('1' のときだけ)。既読の印ではない
  RHYTHM_DUNGEON_STORY_PREVIEW_KEY: 'デバッグの印(既読ではない)',
  // モンサクのお話の既読は mh_rhythm_event_story_v1(RHYTHM_EVENT_STORY_KEY と同じキー)。eventStorySeed が入れる
  MSX_STORY_SEEN_KEY: 'RHYTHM_EVENT_STORY_KEY と同じキー(eventStorySeed が入れる)',
  // 第2話を本編で飛ばした人だけに出る、みゅあの1回きりの知らせ(飛ばした印 skippedAt が無いと出ない)。HOME で流れるお話ではない
  MONSUC_STORY_SKIP_SEEN_KEY: '飛ばした人だけの1回きりの知らせ(skippedAt が無ければ出ない)',
  // クリスマスイベントのお話の章の進み { cleared, seen }。お話のタブの中の進みで、HOME で画面いっぱいに流れるものではない
  XMAS_STORY_STORAGE_KEY: 'イベントのお話のタブの中の進み(HOME では流れない)',
  // MFバトルカードの🤖オートの吹き出し。お話ではなく、ONE_TIME_NOTICE_SCRIPT(oneTimeNoticeSeed)が見たことにする
  CARD_AUTO_INTRO_SEEN_KEY: 'oneTimeNoticeSeed が入れる(吹き出しで、お話ではない)',
  // HELL のお話の試し見(デバッグの見本)。プレイヤーの HOME では流れない
  RHYTHM_HELL_STORY_SEEN_PREVIEW_KEY: 'デバッグの試し見だけで使う(HOME では流れない)',
  // イベントの開幕・閉幕のお話。eventStorySeed(quietBootSeed の中)が RHYTHM_EVENT_STORY_IDS から別に入れる
  RHYTHM_EVENT_STORY_KEY: 'eventStorySeed が別に入れる',
  // 助手ライフの家の入場の演出。毎回出る作り(その日の最初は長い・タップで飛ばせる)で、既読で止めるものではない
  ASSISTANT_LIFE_INTRO_KEY: '毎回出る入場の演出(既読で止めない)',
  // HOME で1回だけの「はじめての差し入れ」の案内。助手ライフの検査が案内そのものを確かめるので、要る検査が自分で入れる
  ASSISTANT_LIFE_ITEM_INTRO_KEY: '案内そのものを確かめる検査がある(life-browser-shared の seed が intro で出し入れする)',
  // その画面の中に出る小さな案内(HOME で画面いっぱいに流れるお話ではない)
  AUTO_ENHANCE_INTRO_KEY: 'マスモンの自動強化の画面の中の案内',
  OFFERING_INTRO_KEY: '神殿のお布施の画面の中の案内',
  QUICK_RHYTHM_INTRO_KEY: 'クイックの∞からモンヒロビートへ行く所の案内',
  RHYTHM_LOOK_INTRO_KEY: '曲えらびの最初の1回の、見た目の設定の案内',
  RHYTHM_SIX_LANE_INTRO_KEY: '曲えらびの最初の1回の、6レーンの案内',
  TACTICS_EX_INTRO_KEY: 'タクティクスのバトルの中の、EX の案内',
  ALF_INTRO_KEY: '助手ライフのフレンドの画面の中の、はじめての案内(56-assistant-life-friend.jsx)',
  // 名前に STORY を含むだけで、お話の既読ではないもの
  CARD_PVP_HISTORY_KEY: 'MFバトルカードの対戦の記録(HISTORY)',
  STORY_ONE_AT_A_TIME_KEY: 'はじめて遊ぶ人のお話の流し方の印(既読ではない)',
});

// ⑤ HOME に自動で出る窓と、検査での扱い。
//   seed … eventStorySeed が既読にする印の、本体での定数の名前(中身に本当に入っているかまで見る)
//   why  … 種に入れない理由。押したい所を隠さない、または、検査の手前の条件では出ないと言える物だけ
const HOME_WINDOWS = Object.freeze({
  KikiIntroOverlay: { seed: 'KIKI_INTRO_SEEN_KEY' },
  MomosukeIntroOverlay: { seed: 'MOMOSUKE_INTRO_SEEN_KEY' },
  CloudLinkTip: { seed: 'CLOUD_LINK_TIP_KEY' },
  CloudLinkAssistantTip: { seed: 'CLOUD_LINK_ASSISTANT_TIP_KEY' },
  XmasSpecialHomeGuide: { seed: 'XMAS_SPECIAL_HOME_NOTICE' },
  ExpeditionHomeHint: { seed: 'EXPEDITION_TUTORIAL_KEY' },
  HomeUpdateGuideOverlay: { why: '更新履歴の告知。updateNoticeSeed が既読にする(告知を見る検査が eventStorySeed を使うので混ぜない)' },
  HomeScreen: { why: 'HOME そのもの(窓ではない)' },
  QuickAnywhereFloat: { why: 'いつも右上に出ている遠征の札(窓ではない。ほかのボタンにかかる時は、札のほうが隠れる)' },
  AssistantLifeHomeFaces: { why: 'HOME に立つ顔(窓ではない)' },
  AssistantLifeItemIntro: { why: '差し入れを持っている人だけ。案内そのものを確かめる検査が印を自分で出し入れする' },
  CardBattleTeaser: { why: '札を押したときだけ開く(自動では出ない)' },
  HomeScreenGuideAuto: { why: 'iPhone の Safari・アプリ内ブラウザだけ(検査の Chromium では出ない)' },
  CloudLostNotice: { why: 'アカウント連携が切れた印(mhcloud_lost_v1)がある人だけ(その印は、連携していた検査だけに付く)' },
  MasuSoulRankRescueNotice: { why: '魂格の引き継ぎでレベルが止まっていた子がいる人だけ(ふつうのセーブでは出ない)' },
  HomeFriendRequestNotice: { why: 'フレンド申請が届いている人だけ(検査の通信のにせ物が申請を返したときだけ出る)' },
  assistantUnlockNoticeNode: { why: '解放の条件を満たした人だけ。条件をそろえる検査が案内そのものを見る' },
  'data-monsuc-story-skip-notice': { why: '第2話を飛ばした人だけ(skippedAt が無ければ出ない)' },
});

// ⑧ 種を入れない検査。NO_SEED_WHY は、入れると確かめたい物が消える(理由を書く)。
//   NO_SEED_YET は、まだ入れていないだけ(HOME をすぐ離れる・HOME へ着く前に終わるので、いまは落ちていない)。
//   ★新しい検査をここへ足さない。落ちたら種を入れて、ここから消す
const NO_SEED_WHY = Object.freeze({
  'boot/new-player-story-check.js': 'はじめて遊ぶ人のお話の流れそのものを確かめる',
  'boot/onboarding-required-check.js': 'はじめて遊ぶ人の登録の流れを確かめる',
  'boot/legacy-save-boot-check.js': '古い保存データのまま起動できるかを確かめる(保存を足さない)',
  'novel/xmas-novel-first-guide-browser-check.js': 'HOME の案内の窓そのものを確かめる',
  'novel/xmas-novel-update-notice-browser-check.js': 'HOME の案内と更新の知らせそのものを確かめる',
});
const NO_SEED_YET = Object.freeze([
  'audio/auto-bgm-picker-browser-check.js', 'audio/bgm-light-check.js', 'audio/default-volume-check.js',
  'audio/long-bgm-chunk-check.js', 'audio/long-song-chunk-check.js', 'audio/song-buffer-limit-check.js',
  'battle/battle-mode-select-check.js', 'battle/battle-system-fit-check.js', 'battle/battle-text-cover-check.js',
  'battle/card-drag-browser-check.js', 'battle/score-shrink-browser-check.js', 'boot/asset-storage-check.js',
  'boot/boot-check.js', 'boot/load-error-retry-browser-check.js', 'boot/page-zoom-guard-check.js',
  'boot/reload-log-check.js', 'card/card-ko-fx-browser-check.js', 'mode/difficulty-item-check.js',
  'mode/difficulty-tab-check.js', 'mode/extreme-rule-detail-browser-check.js', 'mode/pro-mode-check.js',
  'mode/pro-pick-room-check.js', 'mode/rhythm-achievement-browser-check.js', 'mode/rhythm-calibration-check.js',
  'mode/rhythm-effect-amount-check.js', 'mode/rhythm-first-run-layout-check.js', 'mode/rhythm-forced-rotation-check.js',
  'mode/rhythm-hell-entry-check.js', 'mode/rhythm-history-check.js',
  'mode/rhythm-ios-touch-guard-check.js', 'mode/rhythm-judgment-band-check.js', 'mode/rhythm-monster-effect-check.js',
  'mode/rhythm-note-dex-check.js', 'mode/rhythm-play-smoke-check.js', 'mode/rhythm-portrait-play-modes-check.js',
  'mode/rhythm-ranking-pending-check.js', 'mode/rhythm-record-fx-check.js', 'mode/rhythm-small-screen-layout-check.js',
  'mode/rhythm-song-intro-check.js', 'mode/rhythm-start-sequence-check.js', 'mode/rhythm-tutorial-check.js',
  'mode/rhythm-visual-sync-check.js', 'mode/rhythm-webgl-fallback-check.js', 'mode/species-challenge-reward-claimed-check.js',
  'mode/tactics-browser-check.js', 'ranking/pending-resend-browser-check.js',
]);

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed += 1; };

const src = partsSource();
const found = [...src.matchAll(/const ([A-Z0-9_]+_KEY) = '(mh_[^']+)'/g)].map((m) => m[1]);
const storyKeys = [...new Set(found.filter((n) => /(INTRO|STORY|ENDING_REPLAY)/.test(n)))].sort();

const missing = storyKeys.filter((n) => !(n in INTRO_STORY_KEY_IDS) && !(n in NOT_SEED));
check('① お話・紹介の既読の印が、全部 種(INTRO_STORY_KEY_IDS)か NOT_SEED に入っている', !missing.length,
  missing.length ? `漏れ: ${missing.join(', ')} → tools/boot/quiet-boot-seed.js の INTRO_STORY_KEY_IDS へ足す` : `${storyKeys.length}件`);

const unresolved = Object.keys(INTRO_STORY_KEY_IDS).filter((n) => !found.includes(n));
check('② 種の名前が、本体で全部見つかる', !unresolved.length, unresolved.join(', '));
check('② 種から作る既読のキーの数が、種の名前の数と同じ', introStoryKeys().length === Object.keys(INTRO_STORY_KEY_IDS).length,
  `${introStoryKeys().length} / ${Object.keys(INTRO_STORY_KEY_IDS).length}`);

const stale = Object.keys(NOT_SEED).filter((n) => !found.includes(n));
check('③ NOT_SEED に、もう本体に無い名前が残っていない', !stale.length, stale.join(', '));

// ④ 手で書いた既読のあとに、共通の種が入っているか
const TOOLS = path.resolve(__dirname, '..');
const ROOT = path.resolve(TOOLS, '..');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  if (d.name === 'node_modules' || d.name.startsWith('.')) return [];
  const p = path.join(dir, d.name);
  return d.isDirectory() ? walk(p) : (d.name.endsWith('.js') ? [p] : []);
});
const storyKeyNames = [eventStoryKey(), ...introStoryKeys()];
// 害になるのは、(a) 種をまったく入れず手で書いた並びだけのとき、(b) 種のあとに、お話の並び(mh_rhythm_event_story_v1)を一部だけで書き直すとき。
//   紹介の既読を true で書くのは種と同じなので害はない
const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const handWrite = new RegExp(`(?:put|set|s|setItem)\\(\\s*['"](${storyKeyNames.map(esc).join('|')})['"]`, 'g');
const listWrite = new RegExp(`(?:put|set|s|setItem)\\(\\s*['"]${esc(eventStoryKey())}['"]`, 'g');
const seedUse = /addInitScript\([^\n]*?(?:eventStorySeed|quietBootSeed)\(/g;
const late = [];
let looked = 0;
for (const file of walk(TOOLS)) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  if (rel === 'tools/boot/quiet-boot-seed.js' || rel === 'tools/boot/quiet-boot-seed-coverage-check.js' || rel in STORY_TESTERS) continue;
  const src = fs.readFileSync(file, 'utf8');
  if (!/addInitScript/.test(src) || !handWrite.test(src)) continue;
  handWrite.lastIndex = 0;
  looked += 1;
  const seeds = [...src.matchAll(seedUse)].map((m) => m.index);
  const lists = [...src.matchAll(listWrite)].map((m) => m.index);
  if (!seeds.length || (lists.length && !seeds.some((i) => i > Math.max(...lists)))) late.push(rel);
}
check('④ お話の既読を手で書く検査は、そのあとに共通の種(eventStorySeed / quietBootSeed)も入れている', !late.length,
  late.length ? `${late.join(', ')} → 手で書いた seed の addInitScript のすぐあとに await page.addInitScript(eventStorySeed()) を足す(お話そのものの検査なら STORY_TESTERS へ理由つきで)` : `${looked}本`);
const goneTesters = Object.keys(STORY_TESTERS).filter((rel) => !fs.existsSync(path.join(ROOT, rel)));
check('④ STORY_TESTERS に、もう無い検査が残っていない', !goneTesters.length, goneTesters.join(', '));

// ⑤ 「{ … gameState==='HOME' … }」のひとかたまりを取り出して、中で最初に描く部品の名前を引く
const app = fs.readFileSync(path.resolve(ROOT, 'monster-hero/src/parts/60-app.jsx'), 'utf8');
const homeWindowNames = (text) => {
  const names = new Set();
  for (const m of text.matchAll(/gameState\s*===\s*['"]HOME['"]/g)) {
    // いちばん内側の、まだ閉じていない「{」まで戻り、対になる「}」までを読む
    let from = m.index, depth = 0;
    for (; from >= 0; from -= 1) { if (text[from] === '}') depth += 1; else if (text[from] === '{') { if (!depth) break; depth -= 1; } }
    let to = from; depth = 0;
    for (; to < text.length; to += 1) { if (text[to] === '{') depth += 1; else if (text[to] === '}') { depth -= 1; if (!depth) break; } }
    const block = text.slice(from, to + 1);
    const call = block.match(/^\{\s*([a-z]\w*Node)\(/);
    if (call) { names.add(call[1]); continue; }
    if (/[;\n]/.test(block.slice(0, m.index - from))) continue;   // 画面を描く所ではなく、処理の中の判定
    const rest = block.slice(m.index - from);
    const tag = rest.match(/^[^;{]*?&&\s*\(?\s*<([A-Z]\w*)/);
    if (tag) { names.add(tag[1]); continue; }
    const bare = rest.match(/<div\s+(data-[a-z0-9-]+)/);
    if (bare && /aria-modal|className="fixed/.test(rest)) names.add(bare[1]);
    // 共通の窓の部品で出す物(2026-12-26)。目印は dataProps で渡す
    const sheet = rest.match(/<(?:AssistantGuideSheet|ModalSheet)\b[\s\S]*?dataProps=\{\{\s*'(data-[a-z0-9-]+)'/);
    if (sheet) names.add(sheet[1]);
  }
  return [...names].sort();
};
const homeWindows = homeWindowNames(app);
const unknownWindows = homeWindows.filter((n) => !(n in HOME_WINDOWS));
check('⑤ HOME に自動で出る窓が、全部 HOME_WINDOWS にある', homeWindows.length > 0 && !unknownWindows.length,
  unknownWindows.length ? `漏れ: ${unknownWindows.join(', ')} → 既読の id を「const 〇〇_HOME_NOTICE = '…'」にすれば種には自動で入る。そのうえで HOME_WINDOWS へ足す` : `${homeWindows.length}件`);
const goneWindows = Object.keys(HOME_WINDOWS).filter((n) => !homeWindows.includes(n));
check('⑤ HOME_WINDOWS に、もう本体に無い窓が残っていない', !goneWindows.length, goneWindows.join(', '));
const seedText = eventStorySeed().content;
const unseeded = Object.entries(HOME_WINDOWS).filter(([, v]) => v.seed).filter(([, v]) => {
  const value = (partsSource().match(new RegExp(`const ${v.seed} = '([^']+)'`)) || [])[1];
  return !value || !seedText.includes(value);
}).map(([n, v]) => `${n}(${v.seed})`);
check('⑤ 種で既読にすると書いた窓の印が、eventStorySeed の中身に本当に入っている', !unseeded.length, unseeded.join(', '));

// ⑥ 告知の既読を手で書いたあとに、共通の種が入っているか
const NOTICE_KEY = (partsSource().match(/const UPDATE_NOTICE_SEEN_KEY = '([^']+)'/) || [])[1];
// 告知・案内そのものを確かめる、または、今ある既読に足す書き方の検査(足すときは理由を書く)
const NOTICE_WRITERS = Object.freeze({
  'tools/browser/feature-check.js': 'ページの中で、今ある既読へ足す(消さない)',
});
const noticeWrite = new RegExp(`(?:put|set|s|setItem)\\(\\s*['"]${esc(NOTICE_KEY)}['"]`, 'g');
const noticeLate = walk(TOOLS).map((f) => [path.relative(ROOT, f).split(path.sep).join('/'), f]).filter(([rel, f]) => {
  if (rel.startsWith('tools/out/') || rel === 'tools/boot/quiet-boot-seed.js' || rel in NOTICE_WRITERS) return false;
  const text = fs.readFileSync(f, 'utf8');
  const writes = [...text.matchAll(noticeWrite)].map((m) => m.index);
  return writes.length && ![...text.matchAll(seedUse)].some((m) => m.index > Math.max(...writes));
}).map(([rel]) => rel);
check('⑥ 告知の既読を手で書く検査は、そのあとに共通の種も入れている', !noticeLate.length, noticeLate.join(', '));

// ⑦ ログインボーナスそのものを読む検査は、種で受け取り済みにしない
const bonusLate = walk(TOOLS).map((f) => [path.relative(ROOT, f).split(path.sep).join('/'), f]).filter(([rel, f]) => {
  if (rel.startsWith('tools/out/') || rel.startsWith('tools/boot/quiet-boot-seed')) return false;
  const text = fs.readFileSync(f, 'utf8');
  if (!/(?:eventStorySeed|quietBootSeed)\(/.test(text) || !/mh_login_bonus(?!\w)|__APP\([^\n]*loginBonusPopup|['"]loginBonus['"]/.test(text)) return false;
  return !/except:[^\n]*['"]login_bonus['"]/.test(text) && !/loginBonusDoneSeed\(/.test(text) && !/(?:put|set|s|setItem)\(\s*['"]mh_login_bonus['"]/.test(text);
}).map(([rel]) => rel);
check("⑦ ログインボーナスを読む検査は、種の except に 'login_bonus' を付けている(または自分で保存を書く)", !bonusLate.length, bonusLate.join(', '));

// ⑧ ゲームを起動する検査が、共通の種を入れているか(種は、いっしょに使う部品の中にあってもよいので、読みこむ tools の部品も1段だけ見る)
const SEED_WORD = /\b(?:eventStorySeed|quietBootSeed)\b/;
const BOOTS = /TAP TO START|passTitle|passBoot/;
const withLibs = (file) => {
  const text = fs.readFileSync(file, 'utf8');
  const libs = [...text.matchAll(/require\('(\.[^']+)'\)/g)].map((m) => path.resolve(path.dirname(file), m[1])).map((p) => (fs.existsSync(`${p}.js`) ? `${p}.js` : p))
    .filter((p) => p.endsWith('.js') && fs.existsSync(p) && !/\/boot\/(?:quiet-boot-seed|pass-boot|first-tap)\.js$/.test(p));
  return { text, seeded: SEED_WORD.test(text) || libs.some((p) => SEED_WORD.test(fs.readFileSync(p, 'utf8'))) };
};
const bootChecks = walk(TOOLS).filter((f) => f.endsWith('-check.js') && !f.includes(`${path.sep}out${path.sep}`))
  .map((f) => ({ rel: path.relative(TOOLS, f).split(path.sep).join('/'), ...withLibs(f) }))
  .filter((c) => c.rel !== 'boot/quiet-boot-seed-coverage-check.js' && /chromium|playwright/.test(c.text) && BOOTS.test(c.text));
const bare = bootChecks.filter((c) => !c.seeded).map((c) => c.rel);
const storyTester = (rel) => `tools/${rel}` in STORY_TESTERS;
const newBare = bare.filter((rel) => !(rel in NO_SEED_WHY) && !NO_SEED_YET.includes(rel) && !storyTester(rel));
check('⑧ ゲームを起動する検査が、共通の種を入れている', bootChecks.length > 300 && !newBare.length,
  newBare.length ? `入れ忘れ: ${newBare.join(', ')} → ページを作ったすぐあとに await page.addInitScript(eventStorySeed()) を足す(お話・案内そのものの検査なら NO_SEED_WHY へ理由つきで)` : `${bootChecks.length}本・まだ入れていない物 ${NO_SEED_YET.length}本`);
const staleBare = [...Object.keys(NO_SEED_WHY), ...NO_SEED_YET].filter((rel) => !bare.includes(rel));
check('⑧ NO_SEED_WHY・NO_SEED_YET に、もう種を入れた(または無くなった)検査が残っていない', !staleBare.length, staleBare.join(', '));

// ⑨ 種を使う検査が、起動まで進むページの一部に入れ忘れていないか。ページを作る所で区切り、同じ区切りの中で起動まで進むのに、種(〇〇Seed・seed・INIT)が1つも無い所を探す
const partial = bootChecks.filter((c) => SEED_WORD.test(c.text) && !storyTester(c.rel)).map((c) => {
  const pages = c.text.split(/(?=\bawait\s+\w+\.(?:newPage|newContext)\(\s*[{)])/).slice(1);
  const miss = pages.map((x, i) => [i + 1, x]).filter(([, x]) => /^await\s+(?:browser|br|b)\./.test(x) && /\.goto\(/.test(x) && BOOTS.test(x) && !SEED_WORD.test(x) && !/[sS]eed\w*\(|addInitScript\(\s*\w*(?:seed|SEED|init|INIT)/.test(x));
  return miss.length ? `${c.rel}(${miss.map(([i]) => i).join('・')}枚目)` : '';
}).filter(Boolean);
check('⑨ 種を使う検査が、起動まで進むページの全部に種を入れている', !partial.length, partial.join(', '));

console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);
