const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 助手の日次ワンポイント案内について、本文データと通常・DEBUGの表示経路を確認する。
// 本文は助手ごとに用意するので、どの助手を選んでいても5件そろっていることを見る。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(TOOLS_DIR, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const assistantsSrc = fs.readFileSync(path.join(root, 'monster-hero/data/assistants.js'), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${assistantsSrc}\nglobalThis.__d = { scene: ASSISTANT_SCENES.dailyMasuAdvice, ASSISTANTS, assistantSceneLines };`, ctx);
const { scene, ASSISTANTS, assistantSceneLines } = ctx.__d;
// その助手が実際に話す本文だけを取り出す(ほかの助手のぶんは混ざらない)
const linesFor = (id) => assistantSceneLines('dailyMasuAdvice', null, 1, id);

check('ワンポイント本文のsceneが登録されている', !!scene);
// 本数は増えてよい(セリフは足していくもの)。
// 見たいのは「どの助手にも自分のぶんの本文がある」ことと、
// 説明として成り立つ本数(5件以上)がそろっていること
check('助手ごとに本文5件以上がline packからsceneへ渡されている',
  ASSISTANTS.every(who => linesFor(who.id).length >= 5),
  ASSISTANTS.map(who => `${who.name}=${linesFor(who.id).length}件`).join(' / '));
check('どの助手も自分のセリフを話す(ほかの助手のぶんへ落ちていない)',
  ASSISTANTS.every(who => linesFor(who.id).some(line => (line.who || 'mua') === who.id)));
check('本文がすべて空でない', scene?.lines?.every(line => typeof line.t === 'string' && line.t.trim().length > 0));
check('助手ごとに別の本文になっている',
  ASSISTANTS.length < 2 || new Set(ASSISTANTS.map(who => linesFor(who.id).map(l => l.t).join('|'))).size === ASSISTANTS.length);
check('登録数7体は表示条件を満たす', source.includes('eligible:count < 8'));
check('登録数8体以上は通常表示しない', source.includes('masuMons.length >= 8'));
check('通常表示とDEBUG表示が同じ表示を参照する(shortcut が false のときだけふつうの助言)',
  (source.match(/assistantSceneLinesFor\(dailyMasuAdvice\.shortcut===false\?'dailyMasuAdviceBasic':'dailyMasuAdvice'\)/g) || []).length === 1);

// 「あきらめる」の近道は慣れた人だけ。はじめての人にはふつうの助言(2026-10-10・改善部の提案G9)
vm.runInContext(`globalThis.__b = { basic: ASSISTANT_SCENES.dailyMasuAdviceBasic };`, ctx);
const linesBasicFor = (id) => assistantSceneLines('dailyMasuAdviceBasic', null, 1, id);
check('ふつうの助言のsceneが登録されている', !!ctx.__b.basic);
check('ふつうの助言は、どの助手にも自分のぶんが5件以上ある',
  ASSISTANTS.every(who => linesBasicFor(who.id).length >= 5 && linesBasicFor(who.id).every(line => (line.who || 'mua') === who.id)));
check('ふつうの助言に「あきらめる」を勧める言葉が入っていない',
  ASSISTANTS.every(who => linesBasicFor(who.id).every(line => !/あきらめ|諦め/.test(line.t))));
check('「あきらめる」の近道は「近道」と言い直してある',
  ASSISTANTS.every(who => linesFor(who.id)[0].t.includes('近道')));
check('近道はクイックのクリア合計が線以上のときだけ(線は定数で持つ)',
  source.includes('DAILY_MASU_SHORTCUT_MIN_QUICK_CLEARS = 3')
    && source.includes('shortcut: quickClearTotal >= DAILY_MASU_SHORTCUT_MIN_QUICK_CLEARS'));
// 本文は「いま選んでいる助手」のものを出す。ここが固定だと、ききを選んでもみゅあが話してしまう
check('本文は選んでいる助手のものを出す',
  source.includes("const assistantSceneLinesFor = (scene) =>")
    && source.includes('assistantSceneLines(scene, null, assistantBondLevelNow, selectedAssistantId)'));
// クイックがまだ開いていない人には、チャレンジの Beginner をすすめて、そこを開く(文の置きかえが、どの助手の1行めにも効く)
check('クイックの前の人向けの置きかえが、どの助手の助言にも効く',
  ASSISTANTS.every(who => linesBasicFor(who.id)[0].t.includes('クイックのBeginner')));
check('クイックが開いていないときは、文も行き先もチャレンジになる',
  source.includes("isQuickDifficultyUnlocked('Beginner', clearCounts, proClearCounts, extremeDifficultyClearCounts) ? BATTLE_MODE_QUICK : BATTLE_MODE_CHALLENGE")
    && source.includes("replace('クイックのBeginner', 'チャレンジのBeginner')")
    && source.includes('setBattleMode(dailyMasuAdviceMode)') && source.includes("difficultyStartOnceRef.current = 'Beginner'"));
check('DEBUGの8体確認は対象外モーダルを表示する',
  source.includes('いまは出ない案内です。') && source.includes('eligible=dailyMasuAdvice.eligible!==false'));
// 2026-12-26 r1226-088: 窓は共通の部品(AssistantGuideSheet)になった。吹き出しの字の色・地の色・余白(高さ)は、部品の決まり .mh-gd-say が持つ
const sayRule = (source.match(/^\.mh-gd-say\{([^}]*)\}/m) || [])[1] || '';
check('本文は助手の案内の窓の吹き出しに入り、吹き出しに可視色と高さがある',
  /label="みゅあのワンポイントアドバイス"[\s\S]{0,400}says=\{eligible\?lines\.slice\(0,3\)/.test(source)
    && /(?:^|;)color:#fff(?:;|$)/.test(sayRule) && /background:#10201b/.test(sayRule) && /padding:11px 13px/.test(sayRule) && /line-height:1\.6/.test(sayRule));

if (failed) {
  console.error(`\n${failed}件の確認に失敗しました。`);
  process.exit(1);
}
console.log('\nみゅあの日次ワンポイント案内: すべてOK');
