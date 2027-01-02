#!/usr/bin/env node
require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
// クイック・AUTO設定・裏周回の案内(2026-11-07 社長。monster-hero/src/parts/56-quick-guide.jsx)を確かめる。
//   ① どの画面で・だれに・どの案内を出すか(quickGuidePick)。お話・おしゃべり・ほかの案内・演奏中・れんしゅう中は出さない
//   ② 一度きり(一度出したら、最後まで見ても・「あとで」でも・閉じずに出ていっても、二度と自動では出ない。2026-11-07 社長)・誘導は1日1回・合計3回・クイックを一度クリアしたら出ない
//   ③ 台詞: 全ページに みゅあ の文がある・助手のページidに知らない物が無い・モンスターを「子」と呼ばない・口調の言葉
//   ④ 村の案内に1ページ足す(バトルのページのすぐあと)・れんしゅうの終わりの文を直した・ヘルプから見返せる・画面を切り替えない
//   ⑤ 実ブラウザ(縦 390×844・横 844×390): HOME の誘導 → バトルの選び方の案内(出した時点で見た印 → 読み込み直しても出ない)・モンヒロビートを何回開き直しても裏周回の案内は一度だけ
//      → クイックの難易度えらびの案内 →「AUTO設定を見に行く」で AUTO設定 の案内。光らせた所が窓で隠れない
// 使い方: node tools/build.js のあと、:8899 でリポジトリを配信して node tools/assistant/quick-guide-check.js
'use strict';
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const guideSrc = read('monster-hero/src/parts/56-quick-guide.jsx');
const assistantsSrc = read('monster-hero/data/assistants.js');
const app = read('monster-hero/src/parts/60-app.jsx');
const help = read('monster-hero/data/help.js');

// ---- ① ② 決まりごと(画面の部品より前の、ふつうの JS の部分だけを動かす) ----
// 裏クイックをどこでも回す公開の印(17-release)。真ならモードえらびの g3c は出さない
const QUICK_ANYWHERE = /const QUICK_RUN_ANYWHERE_RELEASE = true;/.test(fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8'));
const pure = guideSrc.slice(0, guideSrc.indexOf('// 光らせる所。'));
const linesStart = assistantsSrc.indexOf('const ASSISTANT_QUICK_GUIDE_LINES = {');
const linesEnd = assistantsSrc.indexOf('\n};', linesStart);
check('台詞のまとまり ASSISTANT_QUICK_GUIDE_LINES がある', linesStart > 0 && linesEnd > linesStart);
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${assistantsSrc.slice(linesStart, linesEnd + 3)}\n${pure}\nthis.E = { ASSISTANT_QUICK_GUIDE_LINES, QUICK_GUIDE_IDS, QUICK_GUIDE_PAGES, QUICK_GUIDE_REPLAYS, QUICK_GUIDE_SEEN_KEY, QUICK_GUIDE_NUDGE_KEY, CARD_AUTO_INTRO_SEEN_KEY, QUICK_GUIDE_SEEN_AFTER_MS, quickGuideReplayPages, quickGuideLine, normalizeQuickGuideSeen, quickGuideSeenAfter, normalizeQuickNudge, quickNudgeAllowed, quickNudgeAfter, quickGuidePick, QUICK_GUIDE_RUN_BETWEEN, quickGuideScreenKey };`, ctx);
const E = ctx.E;
check('保存は新しいキーだけ', E.QUICK_GUIDE_SEEN_KEY === 'mh_quick_guide_seen_v1' && E.QUICK_GUIDE_NUDGE_KEY === 'mh_quick_nudge_v1' && E.CARD_AUTO_INTRO_SEEN_KEY === 'mh_card_auto_intro_seen_v1');
const base = { busy: false, seen: [], quickUnlocked: true, quickEverCleared: false, nudgeOk: true };
const pick = (o) => E.quickGuidePick({ ...base, ...o });
check('バトルの選び方: クイックが開いた人に g1a', pick({ gameState: 'BATTLE_SYSTEM_SELECT' }) === 'g1a');
check('バトルの選び方: クイックがまだ開いていない人には出さない', pick({ gameState: 'BATTLE_SYSTEM_SELECT', quickUnlocked: false }) === null);
check('バトルの選び方: g1a を見たあとは誘導(クイック未クリア・今日まだ)', pick({ gameState: 'BATTLE_SYSTEM_SELECT', seen: ['g1a'] }) === 'nudgeBattle');
check('クイックの難易度えらびで g1b(チャレンジの難易度えらびでは出さない)', pick({ gameState: 'BATTLE_DIFFICULTY_SELECT', quickSelect: true }) === 'g1b' && pick({ gameState: 'BATTLE_DIFFICULTY_SELECT', quickSelect: false }) === null);
check('AUTO設定は全員に g2(クイックが開く前でも)', pick({ gameState: 'AUTO_SETTINGS', quickUnlocked: false }) === 'g2');
check('クイックで∞にしたバトルで g3a', pick({ gameState: 'BATTLE', quickRun: true, autoRepeat: true }) === 'g3a');
check('ふつうのバトルの1戦目は AUTO の案内', pick({ gameState: 'BATTLE', quickRun: false, autoRepeat: false }) === 'auto');
check('れんしゅう・台本のバトル・ジャックとの戦いでは出さない', pick({ gameState: 'BATTLE', battleTutorial: true }) === null && pick({ gameState: 'BATTLE', raidJack: true }) === null);
check('裏周回のままの曲えらびで g3b・モードえらびで g3c(裏周回でなければ出さない)',
  pick({ gameState: 'RHYTHM_DEMO_HOME', backgroundRun: true }) === 'g3b' && pick({ gameState: 'RHYTHM_MODE_SELECT', backgroundRun: true }) === 'g3c'
  && pick({ gameState: 'RHYTHM_DEMO_HOME', backgroundRun: false }) === null && pick({ gameState: 'RHYTHM_MODE_SELECT', backgroundRun: false }) === null);
check('演奏中(RHYTHM_PLAY)・マルチの部屋(RHYTHM_MULTI)では出さない', pick({ gameState: 'RHYTHM_PLAY', backgroundRun: true }) === null && pick({ gameState: 'RHYTHM_MULTI', backgroundRun: true }) === null);
check('お話・おしゃべりなど(busy)のあいだはどこでも出さない', ['BATTLE_SYSTEM_SELECT', 'AUTO_SETTINGS', 'BATTLE', 'RHYTHM_DEMO_HOME', 'HOME'].every((g) => pick({ gameState: g, busy: true, backgroundRun: true, quickRun: true, autoRepeat: true }) === null));
// クイックの∞の WAVE のあいだ(一瞬だけ通る画面)も、出している ∞ の案内は出したまま(作り直すと1ページ目へ戻る・2026-11-07)
check('∞の案内を出しているあいだは、WAVE のあいだの画面(WAVE_RESULT・QUICK_GROWTH・PICK_ALLY・QUICK_JOIN)でも出したまま',
  E.QUICK_GUIDE_RUN_BETWEEN.every((g) => pick({ gameState: g, quickRun: true, autoRepeat: true, showing: 'g3a' }) === 'g3a'));
check('出していなければ、WAVE のあいだの画面では出さない・∞でなければ出さない・見たあとは出さない',
  E.QUICK_GUIDE_RUN_BETWEEN.every((g) => pick({ gameState: g, quickRun: true, autoRepeat: true }) === null && pick({ gameState: g, quickRun: true, autoRepeat: false, showing: 'g3a' }) === null && pick({ gameState: g, quickRun: true, autoRepeat: true, showing: 'g3a', seen: ['g3a'] }) === null));
check('「あとで」の取り消しは、∞の WAVE のあいだをバトルの画面と同じに数える(3秒ごとに案内が出直さない)',
  E.QUICK_GUIDE_RUN_BETWEEN.every((g) => E.quickGuideScreenKey(g, true, true) === 'BATTLE' && E.quickGuideScreenKey(g, false, true) === g)
  && /const quickGuideScreen = [^\n]*quickGuideScreenKey\(gameState, isQuickMode\(runMode\), autoRepeat\)/.test(app) && /setQuickGuideLater\(null\); setQuickNudgeShowing\(null\); \}, \[quickGuideScreen\]\)/.test(app)
  && /showing: quickGuideShowingRef\.current/.test(app) && /quickGuideShowingRef\.current = quickGuideActive;/.test(app));
{
  const app = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/60-app.jsx'), 'utf8');
  check('「あとで」でも見た印を付ける(開くたびに出直さない。2026-11-07 社長)', !app.includes("if (!done) { setQuickGuideLater(guideId); return; }") && /const finishQuickGuide = [\s\S]{0,600}markQuickGuideSeen\(guideId\);/.test(app));
  check('出して少し見えていたら見た印を保存する(閉じずにアプリを閉じても二度と出ない・一瞬で替わった案内は数えない)',
    /setTimeout\(\(\) => \{ quickGuideShownRef\.current\.set\(id, screen\); persistQuickGuideSeen\(id\); \}, QUICK_GUIDE_SEEN_AFTER_MS\)/.test(app) && E.QUICK_GUIDE_SEEN_AFTER_MS > 0 && E.QUICK_GUIDE_SEEN_AFTER_MS <= 3000);
  check('案内を出したまま画面を離れても見た印を付ける', /quickGuideShownRef\.current\.delete\(id\);\s*markQuickGuideSeen\(id\);/.test(app));
}
check('保存の読み込み前(seen が null)は出さない', E.quickGuidePick({ ...base, gameState: 'AUTO_SETTINGS', seen: null }) === null);
check('一度見た案内は出さない', pick({ gameState: 'AUTO_SETTINGS', seen: ['g2'] }) === null && pick({ gameState: 'BATTLE', seen: ['auto'] }) === null);
check('HOME の誘導: クイックが開いて未クリアの人だけ', pick({ gameState: 'HOME' }) === 'nudgeHome' && pick({ gameState: 'HOME', quickEverCleared: true }) === null && pick({ gameState: 'HOME', quickUnlocked: false }) === null && pick({ gameState: 'HOME', nudgeOk: false }) === null);
const today = '2026-11-07';
let n = E.normalizeQuickNudge(null);
const shown = [];
for (const d of ['2026-11-07', '2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11']) {
  if (E.quickNudgeAllowed(n, d)) { n = E.quickNudgeAfter(n, d); shown.push(d); }
}
check('誘導は1日1回・合計3回まで', shown.join(',') === '2026-11-07,2026-11-08,2026-11-09', shown.join(','));
check('誘導の保存が壊れていても0回から', E.normalizeQuickNudge('x').n === 0 && E.normalizeQuickNudge({ n: -3, day: 5 }).n === 0 && E.quickNudgeAllowed({ n: 'a' }, today));
check('見た印の保存: 知らないid・壊れた値ははぶく', E.normalizeQuickGuideSeen({ seen: ['g1a', 'zz', 3] }).join() === 'g1a' && E.normalizeQuickGuideSeen('x').length === 0
  && JSON.stringify(E.quickGuideSeenAfter(['g1a'], 'g2')) === JSON.stringify({ v: 1, seen: ['g1a', 'g2'] }));
check('ヘルプから見返すまとまりは3つ(g1・g2・g3)', Object.keys(E.QUICK_GUIDE_REPLAYS).join() === 'g1,g2,g3' && E.quickGuideReplayPages('g3').length === 6);
// 遠征が入の時: 裏周回の案内(g3)は出さず、AUTO設定の3番のページと、裏周回の話をしている文を替える(2026-12-24)
ctx.expeditionOn = () => true;
check('遠征が入の時: ∞・曲えらび・モードえらびで裏周回の案内を出さない(AUTO設定の案内は出る)', pick({ gameState: 'BATTLE', quickRun: true, autoRepeat: true, seen: ['auto'] }) === null && pick({ gameState: 'RHYTHM_DEMO_HOME', backgroundRun: true }) === null && pick({ gameState: 'RHYTHM_MODE_SELECT', backgroundRun: true }) === null && pick({ gameState: 'AUTO_SETTINGS' }) === 'g2');
check('遠征が入の時: 案内のどのページの文にも、裏で周回する話が残っていない(8人)', Object.keys(E.ASSISTANT_QUICK_GUIDE_LINES).every((a) => [...['g1', 'g2'].flatMap((g) => E.quickGuideReplayPages(g).map((x) => x.id)), 'tour.autoQuick', 'nudge.home', 'nudge.battle', 'auto.first'].every((id) => { const l = E.quickGuideLine(a, id); return l && !/裏|自動で始める/.test(l.t) && id !== 'g2.4'; })));
delete ctx.expeditionOn;

// ---- ③ 台詞 ----
const L = E.ASSISTANT_QUICK_GUIDE_LINES;
const pageIds = [...new Set([...Object.values(E.QUICK_GUIDE_PAGES).flat().map((p) => p.id), 'tour.autoQuick', 'card.auto', 'g2.6', 'tour.autoQuick.ex', 'nudge.home.ex', 'x.home'])];
const ASSISTANT_IDS = ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'];
check('台詞の助手は8人(mua kiki momosuke dra atsu kyuko sorashido erubin)', ASSISTANT_IDS.every((id) => L[id] && typeof L[id] === 'object') && Object.keys(L).length === 8, Object.keys(L).join(' '));
const muaMissing = pageIds.filter((id) => !(L.mua[id] && L.mua[id].t));
check('全ページに みゅあ の文がある', muaMissing.length === 0, muaMissing.join(' '));
const unknown = ASSISTANT_IDS.flatMap((a) => Object.keys(L[a] || {}).filter((id) => !pageIds.includes(id)).map((id) => `${a}:${id}`));
check('助手のページidに知らない物が無い', unknown.length === 0, unknown.join(' '));
const EXPR = ['normal', 'happy', 'wink', 'excited', 'surprise', 'troubled', 'angry', 'crying'];
const badExpr = ASSISTANT_IDS.flatMap((a) => Object.entries(L[a] || {}).filter(([, v]) => !EXPR.includes(v.e) || typeof v.t !== 'string' || !v.t).map(([id]) => `${a}:${id}`));
check('表情は既存の名前・本文がある', badExpr.length === 0, badExpr.join(' '));
const allText = ASSISTANT_IDS.flatMap((a) => Object.entries(L[a] || {}).map(([id, v]) => ({ a, id, t: `${v.title || ''} ${v.t}` })));
const ko = allText.filter((x) => /[のなたい]子(?!供|ども)/.test(x.t.replace(/様子|調子/g, '')));
check('モンスターを「子」と呼ばない', ko.length === 0, ko.map((x) => `${x.a}:${x.id}`).join(' '));
// 口調(docs/progress/assistant-peer/VOICE.md)。書いた助手だけ見る
const tone = {
  mua: (t) => !/じゃん|まじ(?!め)/.test(t),
  momosuke: (t) => !/(^|[^わ])私|あたし/.test(t),
  dra: (t) => !/ほんま|やで|とる(?![けか])|とんだ/.test(t),
  kiki: (t) => !/(だよ|だね|してよ)(?![う])/.test(t),
  atsu: (t) => /(笑|[！？!?…]|[)）]|ｗ|w)\s*$/.test(t.trim()),
};
const toneBad = allText.filter((x) => tone[x.a] && !tone[x.a](x.t.replace(/^.*? /, '')));
check('口調の言葉(みゅあ「ぢゃん・まぢ」/もも「私・あたし」なし/ドラ 関西弁なし/きき タメ口なし/あつ 文末)', toneBad.length === 0, toneBad.map((x) => `${x.a}:${x.id}`).join(' '));
const manyEmoji = allText.filter((x) => (x.t.match(/\p{Extended_Pictographic}/gu) || []).length > 2);
check('記号(⚔ ▶ ⏹ 🎵 など)は1本に2つまで', manyEmoji.length === 0, manyEmoji.map((x) => `${x.a}:${x.id}`).join(' '));
const filled = ASSISTANT_IDS.filter((a) => pageIds.every((id) => L[a] && L[a][id]));
console.log(`   (台詞がそろっている助手: ${filled.join(' ') || 'なし'} / ほかはみゅあの文で出る)`);
check('台詞の無いページは みゅあ の文で出る', E.quickGuideLine('erubin', 'g2.4') && E.quickGuideLine('erubin', 'g2.4').t === (L.erubin['g2.4'] || L.mua['g2.4']).t && E.quickGuideLine('nobody', 'g1.1').t === L.mua['g1.1'].t);
check('数字の言い方(1.5倍・1日3回・WAVE2・4・6)を みゅあ の文と同じにする',
  ASSISTANT_IDS.every((a) => !L[a]['g1.1'] || /1\.5倍/.test(L[a]['g1.1'].t)) && ASSISTANT_IDS.every((a) => !L[a]['card.auto'] || /3回/.test(L[a]['card.auto'].t)) && ASSISTANT_IDS.every((a) => !L[a]['g2.3'] || /2・4・6/.test(L[a]['g2.3'].t)));

// ---- ④ つなぎ ----
const tourFn = assistantsSrc.slice(assistantsSrc.indexOf('const assistantTutorialWithAutoQuick'), assistantsSrc.indexOf('const assistantTutorialPages'));
const tctx = { ASSISTANT_QUICK_GUIDE_LINES: L };
vm.createContext(tctx);
vm.runInContext(`${tourFn}\nthis.f = assistantTutorialWithAutoQuick;`, tctx);
const tourIn = [{ spot: null }, { spot: 'battle', t: 'a' }, { spot: 'battle', t: 'b' }, { spot: 'market' }];
const tourOut = tctx.f(tourIn, 'kiki');
check('村の案内: 建物「バトル」の最後のページのすぐあとに1ページ足す', tourOut.length === 5 && tourOut[3].autoQuick === true && tourOut[3].spot === 'battle' && tourOut[4].spot === 'market' && tourOut[2].t === 'b');
check('村の案内: 台詞の無い助手はみゅあの文', tourOut[3].t === (L.kiki['tour.autoQuick'] || L.mua['tour.autoQuick']).t);
tctx.expeditionOn = () => true;
check('村の案内: 遠征が入の時は、8人とも裏で周回する話をしない文(.ex)で出す', ASSISTANT_IDS.every((id) => { const p = tctx.f(tourIn, id)[3]; return p.t === L[id]['tour.autoQuick.ex'].t && !/裏/.test(p.t); }) && tctx.f(tourIn, 'nobody')[3].t === L.mua['tour.autoQuick.ex'].t);
delete tctx.expeditionOn;
check('クイックを選んだ画面の台詞に「裏で回る」が残っていない', (assistantsSrc.match(/battleQuick: (\{[\s\S]*?\n    \],|\[[\s\S]*?\n    \],)/g) || []).length >= 12 && !(assistantsSrc.match(/battleQuick: (\{[\s\S]*?\n    \],|\[[\s\S]*?\n    \],)/g) || []).some((b) => /裏で/.test(b)));
check('れんしゅうの終わり: 「いつでも選べる」を直した', !assistantsSrc.includes('いつでも選べるからね♪') && assistantsSrc.includes('チャレンジでクリアした難易度から、クイックでも遊べるようになるよ♪'));
check('ヘルプに「クイックのAUTO設定と∞周回」と見返すボタン', /id: 'quick-auto-guide'[^\n]*launch: 'quickGuides'/.test(help) && /topic\.launch==='quickGuides'/.test(app) && /setQuickGuideReplay\(id\)/.test(app) && /data-quick-guide-replay=\{id\}/.test(app));
// 裏クイックをどこでも回すいまは、モードえらびの左上は「←」で、戻っても周回は続く(下の実画面の g3c の見張りと同じ。2026-12-22 総点検191番)
check('ヘルプの、裏の周回の止め方がいまの画面と同じ(「⏹ 終了」ではなく「←」。止めるのは周回の帯)', !help.includes('左上の「⏹ 終了」') && help.includes('モード選び(モンヒロビートの入口)の左上の「←」で HOME へ戻っても、周回はそのまま続きます'));
check('案内は画面を切り替えない(setGameState を使わない。AUTO設定へは押したときだけ)', !/setGameState|openAutoSettings\(/.test(guideSrc) && /onClick=\{\(\) => \{ onDone\(true\); onGoAutoSettings\(\); \}\}/.test(guideSrc));
const busy = (app.match(/const quickGuideBusy = ([\s\S]*?);\n/) || [])[1] || '';
const needBusy = ['tutorialStep != null', 'battleTutorialStep != null', '!!eventReplay', 'assistantChatOpen', 'kikiIntroStep != null', 'momosukeIntroStep != null', '!!rhythmPlay', 'updateNoticeVisible', '!!loginBonusPopup', '!!dailyMasuAdvice', '!!peerReplay'];
const missingBusy = needBusy.filter((x) => !busy.includes(x));
check('割り込まない場面(お話・おしゃべり・ほかの案内・演奏中・れんしゅう中)を busy に入れている', missingBusy.length === 0, missingBusy.join(' '));
check('前の吹き出し(∞周回×モンヒロビート)は、案内の部品があるあいだ出さない', /quickRhythmIntroVisible = [^\n]*!quickGuideAvailable/.test(app) && /quickRhythmBackgroundVisible = [^\n]*!quickGuideAvailable/.test(app));
check('MFバトルカード: 🤖オートを選んだときだけ吹き出し(OKで二度と出さない)', /\{auto\.on && <CardAutoIntro\/>\}/.test(read('monster-hero/src/parts/87-card-deck-pick.jsx')) && /storeSet\(CARD_AUTO_INTRO_SEEN_KEY, true, false\)/.test(read('monster-hero/src/parts/87-card-deck-pick.jsx')));
check('g3.5(負けたとき)は曲えらびの周回の帯を開いて、中のボタンを光らせる(案内が開いたときは閉じて戻す)',
  E.QUICK_GUIDE_PAGES.g3b.find((p) => p.id === 'g3.5').openDetail === true && /\[data-quick-run-progress-detail\]/.test(E.QUICK_GUIDE_PAGES.g3b.find((p) => p.id === 'g3.5').spot)
  && /p\.openDetail&&!quickRunDetailOpen\)\{ quickGuideOpenedDetailRef\.current=true; setQuickRunDetailOpen\(true\);/.test(app) && /quickGuideOpenedDetailRef\.current=false; setQuickRunDetailOpen\(false\);/.test(app));
check('文で言う中身(must)を、光らせる所のあるページに決めてある', Object.values(E.QUICK_GUIDE_PAGES).flat().filter((p) => p.spot && !p.must).length === 0,
  Object.values(E.QUICK_GUIDE_PAGES).flat().filter((p) => p.spot && !p.must).map((p) => p.id).join(' '));
check('案内は document.body へ出す(技の名前の札など body へ出る物より上に重ねる)。「🔄 横」で回しているときは回した器へ出し、器の中の座標で測る', /ReactDOM\.createPortal\(overlay, target\)/.test(guideSrc) && /const quickGuidePortalTarget = \(\) => \(typeof rotationAwarePortalTarget === 'function' \? rotationAwarePortalTarget\(\)/.test(guideSrc) && /const rotationAwarePortalTarget[\s\S]{0,400}data-mh-view-rotation="true"[\s\S]{0,40}document\.body/.test(read('monster-hero/src/parts/41-screen-ui.jsx')) && /const quickGuideRectOf[^\n]*RHYTHM_VIEW_ROTATION\.rectOf/.test(guideSrc) && /z-\[100050\]/.test(guideSrc)
  && (() => { const b = read('monster-hero/src/parts/71-screen-battle.jsx'); const m = b.match(/slotSkill&&ReactDOM\.createPortal[\s\S]{0,400}?zIndex:(\d+)/); return !!m && Number(m[1]) < 100050; })());
check('窓を上下どちらに置いても光らせる所が細い線しか残らない横長の所では、窓を片側へ寄せる(🔄横の曲えらびの帯の中で枠が 12px になった)', /const squeeze = [^\n]*\n[^\n]*Math\.max\(keepIfTop, keepIfBottom\) < 40/.test(guideSrc) && /: squeeze \? 'left' : null/.test(guideSrc));
check('光らせる目印が画面にある', ['data-auto-settings-section="policy"', 'data-auto-settings-section="ally"', 'data-auto-settings-section="quickRun"', 'data-auto-settings-section="breakthrough"', 'data-quick-reward-policy', 'data-battle-system-card={sys.id}', 'data-difficulty-carousel', 'aria-label={`周回を${quickBackgroundOff?\'終えて\':\'続けたまま\'}モンヒロビートへ`}'].every((m) => app.includes(m))
  && read('monster-hero/src/parts/71-screen-battle.jsx').includes('data-battle-auto-button') && read('monster-hero/src/parts/58-screen-rhythm.jsx').includes('data-quick-run-band') && read('monster-hero/src/parts/77-screen-rhythm-multi.jsx').includes('data-rhythm-back'));

// ---- ⑤ 実ブラウザ ----
const browser = async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (_) { check('playwright を読み込める', false); return; }
  const http = require('http');
  const up = await new Promise((res) => { const r = http.get('http://localhost:8899/monster-hero/index.html', (x) => { x.resume(); res(x.statusCode === 200); }); r.on('error', () => res(false)); r.setTimeout(3000, () => { r.destroy(); res(false); }); });
  if (!up) { check('実ブラウザの確認(:8899 の配信が要る。node tools/run-checks.js から回すと立ち上がる)', false, 'localhost:8899 に届きません'); return; }
  const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  await eachPage([{ name: '縦', width: 390, height: 844 }, { name: '横', width: 844, height: 390 }], async (vp) => {
    const page = await b.newPage({ viewport: { width: vp.width, height: vp.height } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
      put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_clears_Beginner', 1);
      // 案内はまだ見ていない・誘導は0回(quiet-boot-seed は「無いときだけ」入れるので、先にこちらを入れる)
      put('mh_quick_guide_seen_v1', { v: 1, seen: [] }); put('mh_quick_nudge_v1', { v: 1, n: 0, day: '' });
      window.__mhSupabaseStubbed = true;
    });
    await page.addInitScript(quietBootSeed());
    // 助手の告知(更新履歴の assistantNotice)が残っていると、案内はそれが済むまで出ない決まり。ここでは見たことにする
    await page.addInitScript(updateNoticeSeed());
    await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await page.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'GET' ? 200 : 201, contentType: 'application/json', body: r.request().method() === 'GET' ? '[]' : '' }));
    const down = (sel) => page.evaluate((s) => { const el = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(s.text)); if (el) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!el; }, sel);
    const boot = async () => {
      await page.addInitScript(require('../boot/quiet-boot-seed').expeditionOffSeed()); // 遠征が入る前の、裏で回る作りを見る
      await page.goto('http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
      await down({ text: 'TAP TO START' });
      await waitTitle(page, { timeout: 40000 }).catch(() => {});
      await passTitle(page, { by: 'pointerdown' });
      await page.waitForTimeout(3500);
      // ログインボーナスなど、起動直後の窓を閉じる(案内の窓のボタンは押さない。案内はそれらが閉じるまで出ない決まり)
      for (let i = 0; i < 8; i++) {
        const hit = await page.evaluate(() => {
          const el = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-quick-guide]') && /^(確認|受け取る|閉じる|スキップ|OK|とじる)$/.test(x.textContent.trim()));
          if (el) el.click();
          return !!el;
        });
        await page.waitForTimeout(700);
        if (!hit) break;
      }
      await page.waitForTimeout(800);
    };
    const guide = () => page.evaluate(() => { const g = document.querySelector('[data-quick-guide]'); return g ? { id: g.getAttribute('data-quick-guide'), page: g.getAttribute('data-quick-guide-page') } : null; });
    const click = (sel) => page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel);
    const store = (k) => page.evaluate((key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } }, k);
    // 光らせた所と窓が重ならない
    const overlap = () => page.evaluate(() => {
      const s = document.querySelector('[data-quick-guide-spot]'), p = document.querySelector('[data-quick-guide-panel]');
      if (!s || !p) return null;
      const a = s.getBoundingClientRect(), c = p.getBoundingClientRect();
      const h = Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)), w = Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left));
      return { area: h * w, spot: Math.round(a.height * a.width) };
    });
    // 文で言っている中身(must)が、画面に入り・光らせた枠の中にあり・窓に隠れていない
    const mustOf = Object.fromEntries(Object.values(E.QUICK_GUIDE_PAGES).flat().filter((p) => p.must).map((p) => [p.id, p.must]));
    const mustOk = () => page.evaluate((map) => {
      const g = document.querySelector('[data-quick-guide]'); if (!g) return { ok: false, why: '案内なし' };
      const id = g.getAttribute('data-quick-guide-page'), sel = map[id]; if (!sel) return { ok: true, why: 'must なし' };
      // 同じ目印が並ぶ物(横に並ぶ難易度の札など)は、いちばん画面に入っている1つで見る
      const vis = (x) => { const r = x.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)); };
      const el = [...document.querySelectorAll(sel)].filter((x) => vis(x) > 0).sort((a, b) => vis(b) - vis(a))[0];
      if (!el) return { ok: false, why: `${id}: ${sel} が無い` };
      const m = el.getBoundingClientRect(), vh = innerHeight, vw = innerWidth;
      const ring = document.querySelector('[data-quick-guide-spot]'), panel = document.querySelector('[data-quick-guide-panel]');
      const inter = (a, b) => Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) * Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const area = m.width * m.height;
      const inView = m.top >= 0 && m.bottom <= vh + 1 && m.left >= -1 && m.right <= vw + 1;
      const inRing = ring ? inter(m, ring.getBoundingClientRect()) >= area * 0.9 : false;
      const covered = panel ? inter(m, panel.getBoundingClientRect()) : 0;
      const rr = ring && ring.getBoundingClientRect(), pr = panel && panel.getBoundingClientRect();
      return { ok: inView && inRing && covered <= area * 0.05, why: `${id}: 画面${inView ? '○' : '×'} 枠${inRing ? '○' : '×'} 窓かぶり${Math.round(covered)} 中身${[m.left, m.top, m.right, m.bottom].map(Math.round)} 枠${rr ? [rr.left, rr.top, rr.right, rr.bottom].map(Math.round) : '-'} 窓${pr ? [pr.left, pr.top, pr.right, pr.bottom].map(Math.round) : '-'} 横置き${panel && panel.getAttribute("data-quick-guide-side")}` };
    }, mustOf);
    const T = `[${vp.name}] `;
    await boot();
    let g = await guide();
    check(`${T}HOME: クイックが開いて未クリアの人に誘導が出る`, g && g.id === 'nudgeHome', JSON.stringify(g));
    const nudge1 = await store('mh_quick_nudge_v1');
    check(`${T}誘導を出したときに1回と数える`, nudge1 && nudge1.n === 1 && /^\d{4}-\d{2}-\d{2}$/.test(nudge1.day), JSON.stringify(nudge1));
    await click('[data-quick-guide-next]');
    await page.waitForTimeout(400);
    check(`${T}OK で誘導が消える`, !(await guide()));
    await boot();
    check(`${T}同じ日に読み込み直しても誘導は出ない`, !(await guide()));
    await click('button[aria-label="モンヒロバトル"]');
    await page.waitForTimeout(1500);
    g = await guide();
    check(`${T}バトルの選び方: クイックの案内(g1a)が出て、クイックの札を光らせる`, g && g.id === 'g1a' && !!(await page.$('[data-quick-guide-spot]')), JSON.stringify(g));
    let ov = await overlap();
    check(`${T}g1a: 光らせた所が窓で隠れない`, ov && ov.area < ov.spot * 0.05, JSON.stringify(ov));
    let mo = await mustOk();
    check(`${T}g1a: クイックの札が画面に入り、枠の中で、窓に隠れない`, mo.ok, mo.why);
    if (vp.name === '縦' && process.env.QUICK_GUIDE_SHOT_DIR) await page.screenshot({ path: path.join(process.env.QUICK_GUIDE_SHOT_DIR, 'quick-guide-g1a.png') }).catch(() => {});
    // ページが1つなので「あとで」は無い。読み込み直して、閉じずに出ていった扱いを見る
    //   見た印は、出してから1.2秒見えていたら付く(QUICK_GUIDE_SEEN_AFTER_MS)。前は出てから約1.5秒で読み込み直していて、機械が0.3秒遅れると印の前に出ていった(2027-01-02)。1.2秒より長く見せてから出ていく
    await page.waitForTimeout(1500);
    await boot();
    await click('button[aria-label="モンヒロバトル"]');
    await page.waitForTimeout(1500);
    g = await guide();
    const seen1 = await store('mh_quick_guide_seen_v1');
    check(`${T}OK を押す前に出ていっても(読み込み直し)、一度出した案内は二度と出ない・見た印が付いている`, !(g && g.id === 'g1a') && seen1 && Array.isArray(seen1.seen) && seen1.seen.includes('g1a'), JSON.stringify({ g, seen1 }));
    check(`${T}g1a のあとに同じ日の誘導は出ない`, !(await guide()));
    await click('[data-battle-system="systemQuick"]');
    await page.waitForTimeout(1500);
    g = await guide();
    check(`${T}クイックの難易度えらび: g1b が出る`, g && g.id === 'g1b' && g.page === 'g1.2', JSON.stringify(g));
    ov = await overlap();
    check(`${T}g1.2: 光らせた所が窓で隠れない`, ov && ov.area < ov.spot * 0.05, JSON.stringify(ov));
    if (process.env.QUICK_GUIDE_SHOT_DIR) await page.screenshot({ path: path.join(process.env.QUICK_GUIDE_SHOT_DIR, `quick-guide-g1-2-${vp.name === '縦' ? 'p' : 'l'}.png`) }).catch(() => {});
    mo = await mustOk();
    check(`${T}g1.2: 難易度の札が画面に入り、枠の中で、窓に隠れない`, mo.ok, mo.why);
    await click('[data-quick-guide-next]'); await page.waitForTimeout(500);
    ov = await overlap();
    g = await guide();
    check(`${T}g1.3: 報酬方針を光らせ、窓で隠れない`, g && g.page === 'g1.3' && ov && ov.area < ov.spot * 0.05, JSON.stringify({ g, ov }));
    mo = await mustOk();
    check(`${T}g1.3: 報酬方針のボタンが画面に入り、枠の中で、窓に隠れない`, mo.ok, mo.why);
    for (let i = 0; i < 2; i++) { await click('[data-quick-guide-next]'); await page.waitForTimeout(350); }
    g = await guide();
    check(`${T}最後のページに「AUTO設定を見に行く」`, g && g.page === 'g1.5' && !!(await page.$('[data-quick-guide-go-auto]')), JSON.stringify(g));
    await click('[data-quick-guide-go-auto]');
    await page.waitForTimeout(1500);
    g = await guide();
    const seen2 = await store('mh_quick_guide_seen_v1');
    check(`${T}押したときだけ AUTO設定へ移り、AUTO設定の案内(g2)が出る`, g && g.id === 'g2' && seen2.seen.includes('g1b'), JSON.stringify({ g, seen2 }));
    const g2Bad = [];
    for (let i = 0; i < 4; i++) {
      await click('[data-quick-guide-next]'); await page.waitForTimeout(700);
      const o = await overlap(); const gg = await guide();
      if (!o || o.area > o.spot * 0.05) g2Bad.push(`${gg && gg.page}:${JSON.stringify(o)}`);
      const m2 = await mustOk(); if (!m2.ok) g2Bad.push(m2.why);
      if (vp.name === '縦' && i === 2 && process.env.QUICK_GUIDE_SHOT_DIR) await page.screenshot({ path: path.join(process.env.QUICK_GUIDE_SHOT_DIR, 'quick-guide-g2-4.png') }).catch(() => {});
    }
    check(`${T}AUTO設定の各欄を光らせ、文で言う中身(「開いたら自動で始める」のスイッチなど)が画面に入り、窓で隠れない`, g2Bad.length === 0, g2Bad.join(' / '));
    await click('[data-quick-guide-next]'); await page.waitForTimeout(400);
    check(`${T}AUTO設定の案内を最後まで見たら出ない`, !(await guide()) && (await store('mh_quick_guide_seen_v1')).seen.includes('g2'));
    // クイックで∞にしたバトル(g3a): WAVE をまたいでもページが戻らない・「あとで」が取り消されない・技の札などが窓に重ならない
    await boot();
    await click('button[aria-label="モンヒロバトル"]'); await page.waitForTimeout(1200);
    await click('[data-battle-system="systemQuick"]'); await page.waitForTimeout(1500);
    for (let k = 0; k < 12; k++) { const moved = await page.evaluate(() => { const b = [...document.querySelectorAll('button[aria-label="前の難易度"]')].find((x) => x.offsetParent && !x.disabled); if (b) { b.click(); return true; } return false; }); if (!moved) break; await page.waitForTimeout(300); }
    const tap = (re, sel = 'button') => page.evaluate(([s, q]) => { const b = [...document.querySelectorAll(q)].find((x) => x.offsetParent && !x.disabled && new RegExp(s).test((x.innerText || '').replace(/\s+/g, ' ').trim())); if (b) b.click(); return !!b; }, [re, sel]);
    await tap('^この難易度で挑戦'); await page.waitForTimeout(1500);
    await page.evaluate(() => { [...document.querySelectorAll('article,button')].find((x) => /スエゾー/.test(x.textContent))?.click(); }); await page.waitForTimeout(800);
    await tap('^勇者モンに選ぶ$'); await page.waitForTimeout(800);
    await tap('近距離|中距離|零距離|遠距離'); await page.waitForTimeout(1200);
    await tap('新規習得'); await page.waitForTimeout(800);
    await tap('^習得する$'); await page.waitForTimeout(3500);
    for (let k = 0; k < 10; k++) { const g0 = await guide(); if (g0 && g0.id === 'auto') { await click('[data-quick-guide-next]'); break; } await page.waitForTimeout(500); }
    await page.waitForTimeout(500);
    for (let k = 0; k < 2; k++) { await page.evaluate(() => document.querySelector('[data-battle-auto-button]')?.click()); await page.waitForTimeout(800); }
    const waveNo = () => page.evaluate(() => { const m = document.body.innerText.match(/WAVE\s*(\d+)\s*\/\s*\d+/); return m ? Number(m[1]) : null; });
    let g3 = null;
    for (let k = 0; k < 20 && !(g3 && g3.id === 'g3a'); k++) { await page.waitForTimeout(500); g3 = await guide(); }
    check(`${T}クイックで∞にしたバトルで g3a が出る`, g3 && g3.id === 'g3a', JSON.stringify(g3));
    if (g3 && g3.id === 'g3a') {
      await click('[data-quick-guide-next]'); await page.waitForTimeout(400);
      const w0 = await waveNo();
      // WAVE が変わるまで見張り、そのあいだ窓の題と本文の上に何も重なっていないか(技の名前の札など)を見る
      const covered = [];
      let w1 = w0, gap = null;
      for (let k = 0; k < 60 && w1 === w0; k++) {
        await page.waitForTimeout(250);
        w1 = await waveNo();
        const c = await page.evaluate(() => { const p = document.querySelector('[data-quick-guide-panel]'); if (!p) return 'no-panel'; const r = p.getBoundingClientRect(); const pts = [[r.left + r.width * 0.3, r.top + 18], [r.left + r.width * 0.5, r.top + r.height * 0.45], [r.left + r.width * 0.8, r.top + 18]]; const bad = pts.map(([x, y]) => document.elementFromPoint(x, y)).filter((e) => e && !e.closest('[data-quick-guide]')); return bad.length ? bad.map((e) => (e.innerText || e.className || e.tagName).toString().slice(0, 20)).join(',') : null; });
        if (c) covered.push(c);
        const gg = await guide(); if (!gg || gg.page !== 'g3.2') { gap = gg; break; }
      }
      await page.waitForTimeout(1500);
      const gAfter = await guide();
      check(`${T}WAVE が変わっても(${w0}→${w1})2ページ目のまま・消えない`, w1 !== w0 && !gap && gAfter && gAfter.page === 'g3.2', JSON.stringify({ gap, gAfter }));
      check(`${T}∞の案内の窓の上に、技の名前の札など ほかの物が重ならない`, covered.length === 0, covered.slice(0, 3).join(' / '));
      await click('[data-quick-guide-later]'); await page.waitForTimeout(300);
      const w2 = await waveNo(); let w3 = w2;
      for (let k = 0; k < 60 && (w3 === w2 || w3 == null); k++) { await page.waitForTimeout(250); w3 = await waveNo(); }
      await page.waitForTimeout(1500);
      check(`${T}「あとで」を押したら、WAVE が変わっても(${w2}→${w3})出直さない`, w3 !== w2 && w3 != null && !(await guide()), JSON.stringify(await guide()));
      check(`${T}「あとで」でも見た印が付く(g3a)`, ((await store('mh_quick_guide_seen_v1')).seen || []).includes('g3a'));
      // 裏周回のままモンヒロビートへ。曲えらびの案内(g3b)は一度だけ。何回開き直しても二度と出ない(2026-11-07 社長「モンビーとかひらくたびに助手が裏周回の説明をしてくる」)
      // 裏周回のままモンヒロビートへ(モードえらび → 曲えらび)。案内は一度だけで、何回行き来しても二度と出ない
      //   (2026-11-07 社長「モンビーとかひらくたびに助手が裏周回の説明をしてくる」)
      const toBeat = () => page.evaluate(() => { const b = document.querySelector('button[aria-label="周回を続けたままモンヒロビートへ"]'); if (b && b.offsetParent) { b.click(); return true; } return false; });
      const tapSel = (sel) => page.evaluate((q) => { const b = document.querySelector(q); if (b && b.offsetParent && !b.disabled) { b.click(); return true; } return false; }, sel);
      // モンヒロビートの初めての説明(14ページ)は見たことにしておく(この検査で見るのは裏周回の案内)
      await page.evaluate(() => localStorage.setItem('mh_rhythm_tutorial_seen_v1', 'true'));
      let opened = false;
      for (let k = 0; k < 20 && !opened; k++) { opened = await toBeat(); if (!opened) await page.waitForTimeout(500); }
      await page.waitForTimeout(1800);
      const gc = await guide();
      // 裏クイックをどこでも回すとき(2026-11-11)は、モードえらびの左上がふつうの「←」になる(出ても周回は続く)ので、「⏹ 終了」の案内(g3c)は出さない
      if (QUICK_ANYWHERE) check(`${T}裏クイックをどこでも回すときは、モードえらびの「⏹ 終了」の案内(g3c)を出さない`, opened && !(gc && gc.id === 'g3c'), JSON.stringify({ opened, gc }));
      else check(`${T}裏周回のままモンヒロビートを開くと、モードえらびの案内(g3c)が出る`, opened && gc && gc.id === 'g3c', JSON.stringify({ opened, gc }));
      if (gc) await click('[data-quick-guide-next]');
      await page.waitForTimeout(400);
      await tapSel('[data-rhythm-mode-solo]'); await page.waitForTimeout(1800);
      const gb = await guide();
      if (process.env.QG_DEBUG_DIR) await page.screenshot({ path: path.join(process.env.QG_DEBUG_DIR, `g3b-${vp.name}.png`) }).catch(() => {});
      check(`${T}曲えらびでは曲えらびの案内(g3b)が出る`, gb && gb.id === 'g3b', JSON.stringify(gb));
      if (gb) await click('[data-quick-guide-later]');
      await page.waitForTimeout(400);
      const again = [];
      for (let n = 0; n < 3; n++) {
        const back = await tapSel('[data-rhythm-song-select-back]'); await page.waitForTimeout(1500);
        const gm = await guide();
        const solo = await tapSel('[data-rhythm-mode-solo]'); await page.waitForTimeout(1500);
        const gs = await guide();
        again.push({ back, mode: gm && gm.id, solo, song: gs && gs.id });
      }
      check(`${T}一度閉じたら、モードえらび・曲えらびを何回行き来しても裏周回の案内は出ない`, again.every((x) => x.back && x.solo && !x.mode && !x.song), JSON.stringify(again));
      const seenBeat = (await store('mh_quick_guide_seen_v1')).seen || [];
      check(`${T}「あとで」で閉じた曲えらびの案内にも見た印が付く`, seenBeat.includes('g3b') && (QUICK_ANYWHERE || seenBeat.includes('g3c')), JSON.stringify(seenBeat));
    }
    // 裏周回していないときは、モンヒロビートを開いても裏周回の案内は出ない(見た印を消して確かめる)
    await page.evaluate(() => localStorage.setItem('mh_quick_guide_seen_v1', JSON.stringify({ v: 1, seen: ['g1a', 'g1b', 'g2', 'auto', 'g3a'] })));
    await boot();
    await click('button[aria-label="モンヒロビート"]'); await page.waitForTimeout(2500);
    const atMode = !!(await page.$('[data-rhythm-mode-select]'));
    const gNo = await guide();
    await click('[data-rhythm-mode-solo]'); await page.waitForTimeout(2000);
    const atSong = !!(await page.$('[data-rhythm-song-select-back]'));
    const gNo2 = await guide();
    check(`${T}裏周回していないときは、モンヒロビート(モードえらび・曲えらび)を開いても裏周回の案内は出ない`,
      atMode && atSong && !(gNo && /^g3/.test(gNo.id)) && !(gNo2 && /^g3/.test(gNo2.id)), JSON.stringify({ atMode, atSong, gNo, gNo2 }));
    // 「🔄 横」(縦の端末で絵を回す)のとき、案内の窓も画面と同じ向きに回る(回した器の中に出る)。2026-11-07 ミハリくんの指摘
    //   回すのはモンヒロビートの中だけだが、ヘルプからの見返し(裏周回の案内 g3)で同じ窓を出して見る。縦の端末だけで見る
    //   【🔄横は対象外】2026-12-07 社長の決め(台帳 r1206-028 追記3「🔄横は対象外」)。この🔄横の2項目だけ見張りから外す。縦・横の見張りはそのまま
    if (false && vp.name === '縦') {
      await boot();
      await click('button[aria-label="モンヒロバトル"]'); await page.waitForTimeout(1200);
      await click('[data-battle-system-help]'); await page.waitForTimeout(1000);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /バトルの仕組み/.test(x.innerText || '') && /距離/.test(x.innerText || ''))?.click()); await page.waitForTimeout(800);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /クイックのAUTO設定と∞周回/.test(x.innerText || ''))?.click()); await page.waitForTimeout(800);
      await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(RHYTHM_VIEW_ROTATION.preferredAngle())); await page.waitForTimeout(800);
      await click('[data-quick-guide-replay="g3"]'); await page.waitForTimeout(1000);
      const rot = await page.evaluate(() => {
        const g = document.querySelector('[data-quick-guide]'), p = document.querySelector('[data-quick-guide-panel]');
        const frame = document.querySelector('[data-mh-view-rotation="true"]');
        if (!g || !p || !frame) return { g: !!g, p: !!p, frame: !!frame };
        // 器の中の座標で、窓が器(回した画面)に収まっているか
        const r = RHYTHM_VIEW_ROTATION.rectOf(p), fw = innerHeight, fh = innerWidth;
        return { inFrame: frame.contains(g), left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), fw, fh,
          fits: r.left >= -1 && r.top >= -1 && r.right <= fw + 1 && r.bottom <= fh + 1 };
      });
      check(`${T}🔄横: 案内の窓が回した画面の中に出て、画面と同じ向きに回る`, rot.inFrame === true, JSON.stringify(rot));
      check(`${T}🔄横: 案内の窓が回した画面に収まる`, rot.fits === true, JSON.stringify(rot));
      await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(0));
    }
    check(`${T}画面のエラーが無い`, errors.length === 0, errors.slice(0, 3).join(' / '));
    await page.close();
  });
  await b.close();
};

(async () => {
  try { await browser(); } catch (e) { check('実ブラウザの確認が最後まで動く', false, e.message); }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
