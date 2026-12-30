#!/usr/bin/env node
// ランの進行(runStage)と、いま描いている画面(gameState)の切り分けを検査する。
//
//   node tools/battle/run-stage-check.js
//
// 見ているもの:
//   ① runStage が画面(gameState)とは別のstateとして持たれていること
//   ② ランの段階を変える経路が advanceRunStage の1つだけであること(直接 setGameState しない)
//   ③ ランの進行を回す3つのループが gameState ではなく runStage を見ていること
//   ④ モンビーの非演奏画面ではクイック∞周回が続き、演奏中は止まること
//   ⑤ モンビーを開いている間は、ランが進んでも画面が勝手に切り替わらないこと
//   ⑥ MFバトルカード(CARD_*・カードから開いたマーケット)でも④⑤と同じになること(docs/spec/CARD_BATTLE.md 5-3)
//
// docs/spec/QUICK_RHYTHM_LINK.md の PR2〜PR4。ここが崩れると
// 「別画面へ移ってもチャレンジが進む」「バトル画面なのに進まない」
// 「演奏中に画面がバトルへ飛ぶ」「演奏中もバトルが動いてノーツを落とす」
// のどれかが静かに起きる。実際に進むかどうかは
// tools/mode/rhythm-background-run-check.js が実ブラウザで見る。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const slice = (from, to) => {
  const a = source.indexOf(from), b = source.indexOf(to, a);
  if (a < 0 || b <= a) throw new Error(`本体から切り出せません: ${from}`);
  return source.slice(a, b + to.length);
};

// ---- ① 定義がある / 表を二重に持っていない ----
const DEFINITION_END = 'const runProgressAllowed = runStage !== null && (gameState === runStage || rhythmBackgroundRun || cardBackgroundRun || assistantLifeBackgroundRun || quickAnywhereBackgroundRun);';
const definition = slice('const RUN_PHASE_STATES =', DEFINITION_END);
// 画面を切り替える入口(setGameState)は本体の冒頭にある。advanceRunStage の判断材料を
// ここで同時に更新しているかが、モンビーとの行き来で進行不能になるかどうかを分ける
// (2026-09-14・ユーザー報告「モンビークイックからバトルに戻るとフリーズする」)。
const screenEntry = slice('const isRhythmScreen = state =>', 'setGameStateRaw(next); };');
check('RUN_STAGE_SCREENS は RUN_PHASE_STATES を再利用している（画面の表を二重に持たない）',
  definition.includes("const RUN_STAGE_SCREENS = [...RUN_PHASE_STATES,'BATTLE'];"));
check('runStage を画面とは別のstateとして持っている',
  definition.includes('const [runStage, setRunStage] = useState(null);')
  && definition.includes('const runStageRef = useRef(null);'));
check('ランの段階を変える入口が advanceRunStage の1つだけある',
  definition.includes('const advanceRunStage = (stage) => {')
  && definition.includes('if (!runBackgroundAllowedRef.current) setGameState(stage);'));
// ★ここを値で読むと、setTimeout や await の後から呼ばれたときに
//   「バトル画面で作られたときの古い値」を掴み、モンビーへ移った直後に敵を倒した瞬間
//   画面がバトルへ飛び戻る(2026-09-06に実際に出た不具合)
check('advanceRunStage は呼ばれた時点の値(ref)で画面を切り替えるか決める',
  screenEntry.includes('const runBackgroundAllowedRef = useRef(false);')
  && definition.includes('runBackgroundAllowedRef.current = runBackgroundAllowed;')
  && !/if \(!runBackgroundAllowed\) setGameState/.test(definition));
// ★描画のたびの入れ直しだけに頼ると、画面を切り替えてから次の描画までのあいだ
//   1描画ぶん古い判断が残る。そこへ advanceRunStage が着地すると段階だけ進み、
//   gameState と runStage がずれて runProgressAllowed が false のまま戻らなくなる
//   (2026-09-14・ユーザー報告「モンビークイックからバトルに戻るとフリーズする」)。
check('画面を切り替える入口は1つで、そこで判断材料も同時に更新する',
  // 2026-11-07: 入口で画面の出来事の記録(MH_SCREEN_TRAIL)にも1行足すようになった。判断材料を先に更新してから切り替える順は同じ
  // 2026-11-08: 助手ライフの判断に使う「いまの画面」の控え(gameStateNowRef)も、判断材料の前に入れる
  /const setGameState = \(next\) => \{ (?:if \(stopStrayGameState\(next\)\) return; )?(?:gameStateNowRef\.current = next; )?runBackgroundAllowedRef\.current = isBackgroundRunScreen\(next\);(?: if \(typeof MH_SCREEN_TRAIL !== 'undefined'\) MH_SCREEN_TRAIL\.push\('gs', `\$\{next\}<\$\{gameStateCaller\(\)\}`\);)? setGameStateRaw\(next\); \};/.test(screenEntry)
  && source.includes("const [gameState, setGameStateRaw] = useState('HOME');"));
check('useStateのsetterを直接呼んでいない(必ず入口を通す)',
  (source.match(/setGameStateRaw\(/g) || []).length === 1
  && (source.match(/setGameState\(/g) || []).length > 50);
check('ランから抜けるときに段階を捨てる helper がある',
  definition.includes('const clearRunStage = () => { runStageRef.current = null; quickAnywhereRunRef.current = false; runBackgroundAllowedRef.current = isBackgroundRunScreen(gameStateNowRef.current); setRunStage(null); };')
  && source.includes('    clearRunStage();'));
check('演奏中(RHYTHM_PLAY)は裏回しの対象に入れていない',
  /const RHYTHM_BACKGROUND_RUN_SCREENS = \[[^\]]*\];/.test(definition)
  && !/const RHYTHM_BACKGROUND_RUN_SCREENS = \[[^\]]*RHYTHM_PLAY/.test(definition));

// ---- ②〜⑤ 本体の式をそのまま動かす ----
// React の useState / useRef は「値をそのまま返す入れ物」に置き換える。
// 本体は1回の描画ぶんの式なので、「その画面・その段階のときにどうなるか」を見るには
// 画面と段階を与えて評価し直す(Reactが再描画で計算し直すのと同じ)。
// 数式を検査へ書き写さないため、read() は本体が作った値をそのまま返す。
const evaluateWith = (initialGameState, { runStage: initialRunStage = null, autoRepeat = true, quick = true, cardMarketEntry = false, assistantLifeOpen = false, anywhere = false, anywhereRelease = true, expedition = false } = {}) => {
  // useRef は「初期値を持つただの入れ物」。runStageRef には段階を、
  // runBackgroundAllowedRef には本体が描画のたびに入れ直す値がそのまま入る
  // 遠征(expeditionOn)が入の時は、離れると止まるので裏では進めない(2026-12-24)。ふだんは切で見る
  const sandbox = { console, expeditionOn: () => expedition, useRef: (init) => ({ current: init === undefined ? initialRunStage : init }) };
  vm.createContext(sandbox);
  vm.runInContext(`let gameState=${JSON.stringify(initialGameState)}; const setGameStateRaw=(v)=>{gameState=v;}; const QUICK_RUN_ANYWHERE_RELEASE=${anywhereRelease};
${screenEntry}
cardMarketEntryRef.current=${cardMarketEntry}; assistantLifeOpenRef.current=${assistantLifeOpen}; quickAnywhereRunRef.current=${anywhere}; gameStateNowRef.current=gameState;
const autoRepeat=${autoRepeat}; const runMode=${JSON.stringify(quick ? 'quick' : 'challenge')}; const isQuickMode=(m)=>m==='quick'; const effect=null;
${definition.replace('const [runStage, setRunStage] = useState(null);', `let runStage=${JSON.stringify(initialRunStage)}; const setRunStage=(v)=>{runStage=v;};`)}
this.api={ advanceRunStage, clearRunStage, isRunStage, setGameState, screens:RUN_STAGE_SCREENS, rhythmScreens:RHYTHM_BACKGROUND_RUN_SCREENS,
  setCardMarketEntry:(v)=>{ cardMarketEntryRef.current=v; },
  setAssistantLifeOpen:(v)=>{ assistantLifeOpenRef.current=v; },
  read:()=>({ runStage, gameState, allowed: runProgressAllowed,
              backgroundAllowed: runBackgroundAllowed, backgroundRun: rhythmBackgroundRun, cardBackgroundRun, anywhereScreen: quickAnywhereScreenOpen, anywhereRun: quickAnywhereBackgroundRun }) };`, sandbox);
  return sandbox.api;
};
const base = evaluateWith('HOME');
const runScreens = base.screens;
const rhythmScreens = base.rhythmScreens;
const EXPECTED_RUN_SCREENS = ['PICK_HERO','PICK_ALLY','PICK_SLOT','PICK_TEACHING','PICK_PRO_ALLIES','REWARD_PICK','UPGRADE_SKILL','WAVE_RESULT','CHAMPION','QUICK_GROWTH','QUICK_JOIN','BATTLE'];
check('ランの画面がひととおり入っている',
  EXPECTED_RUN_SCREENS.every(screen => runScreens.includes(screen)) && runScreens.length === EXPECTED_RUN_SCREENS.length,
  runScreens.join(','));
check('裏回しの対象はモンビーの非演奏画面だけ',
  rhythmScreens.length > 0 && rhythmScreens.every(screen => screen.startsWith('RHYTHM_') && screen !== 'RHYTHM_PLAY'),
  rhythmScreens.join(','));
check('ランを始める前は段階が無く、進行もしない', base.read().runStage === null && base.read().allowed === false);
// ランの画面を描いているあいだは、段階が変わると画面も一緒に変わる(これまでどおり)
check('ランの画面では、段階を進めると画面も一緒に変わる',
  runScreens.every(stage => { const e = evaluateWith('HOME'); e.advanceRunStage(stage); const r = e.read();
    return r.runStage === stage && r.gameState === stage; }));
// 上の遷移が終わった次の描画にあたる状態(画面=段階)で、進行してよいことを見る
check('ランの画面を描いていれば進行してよい',
  runScreens.every(stage => evaluateWith(stage, { runStage: stage }).read().allowed === true));
check('段階が無ければ進行しない（ランから抜けたあと）',
  runScreens.every(stage => evaluateWith(stage, { runStage: null }).read().allowed === false));

// ---- ④ モンビーの非演奏画面では続き、演奏中は止まる ----
// 「バトル中に、その画面を描いている」状態をそのまま作って評価する
const withRunOn = (screen, options = {}) => evaluateWith(screen, { runStage: 'BATTLE', ...options });
check('モンビーの非演奏画面ではクイック∞周回が続く',
  rhythmScreens.every(screen => withRunOn(screen).read().allowed === true), rhythmScreens.join(','));
check('演奏中(RHYTHM_PLAY)は止まる', withRunOn('RHYTHM_PLAY').read().allowed === false);
check('∞周回でなければ裏では回さない', withRunOn('RHYTHM_DEMO_HOME', { autoRepeat: false }).read().allowed === false);
check('クイック以外(チャレンジ・プロ・極限・種族)は裏では回さない',
  withRunOn('RHYTHM_DEMO_HOME', { quick: false }).read().allowed === false);
check('モンビー以外の画面(HOME・プロフィール等)では止まる',
  ['HOME','BATTLE_MENU','PROFILE','MASU_LIST','EXTREME_DIFFICULTY_SELECT']
    .every(screen => withRunOn(screen).read().allowed === false));

// ---- 助手ライフ(2026-11-08 社長「助手ライフ画面でも裏クイックほしい」) ----
// 助手ライフは HOME・プロフィール・アイテムの上に重ねて開く。開いているあいだだけ、その3つの画面で裏の周回が続く
check('助手ライフを開いているあいだは、HOME・プロフィール・アイテムでクイック∞周回が続く',
  ['HOME','PROFILE','ITEM_INVENTORY'].every(screen => withRunOn(screen, { assistantLifeOpen: true }).read().allowed === true));
check('助手ライフを開いていても、クイック以外・∞周回でないときは裏で回さない',
  withRunOn('HOME', { assistantLifeOpen: true, quick: false }).read().allowed === false && withRunOn('HOME', { assistantLifeOpen: true, autoRepeat: false }).read().allowed === false);
check('助手ライフを開いていても、ほかの画面(マーケット・M/B管理など)では止まる',
  ['BREEDER_MARKET','MASU_LIST','BATTLE_MENU'].every(screen => withRunOn(screen, { assistantLifeOpen: true }).read().allowed === false));
check('助手ライフを開いている間は、ランが進んでも画面が切り替わらない',
  ['HOME','PROFILE','ITEM_INVENTORY'].every(screen => { const e = withRunOn(screen, { assistantLifeOpen: true }); e.advanceRunStage('WAVE_RESULT'); const r = e.read(); return r.runStage === 'WAVE_RESULT' && r.gameState === screen; }));
check('助手ライフの開け閉めは控え(ref)で読むので、閉じた直後は1描画を待たずに切り替わる側へ戻る(締めは本体の effect)',
  source.includes('assistantLifeOpenRef.current = open;\n      runBackgroundAllowedRef.current = isBackgroundRunScreen(gameStateNowRef.current);'.replace(/\\n/g, '\n'))
  && source.includes('if (!open && assistantLifeOpenRef.current && runStageRef.current && ASSISTANT_LIFE_RUN_STATES.includes(gameStateNowRef.current)\n        && !(QUICK_RUN_ANYWHERE_RELEASE && quickAnywhereRunRef.current)) assistantLifeExitingRef.current = true;'));

// ---- 裏クイックをどこでも回す(2026-11-11 社長 A/B/C・docs/progress/quick-run-anywhere/PLAN.md) ----
// ★回す画面・休む画面はこの検査の側に書き下す(実装の一覧から作らない。⑤と同じ理由)
const ANYWHERE_RUN = ['HOME', 'PROFILE', 'ITEM_INVENTORY', 'GIFT_BOX', 'MISSIONS', 'SETTINGS', 'FRIENDS', 'BREEDER_MARKET'];
const ANYWHERE_REST = ['MB_MANAGEMENT', 'MONSTER_LIST_MENU', 'OWNED_MONSTERS', 'ROSTER', 'AUTO_SETTINGS', 'PASTURE_SETTINGS', 'MASU_MONS', 'MASU_ENHANCE',
  'TEMPLE', 'MASU_FUSION', 'MASU_REGENERATION', 'MASU_TRANSCENDENCE', 'TRAINING_SELECT', 'TRAINING_BOARD', 'BATTLE_MENU', 'BATTLE_SYSTEM_SELECT', 'RAID_JACK_PREP', 'DEBUG_SETTINGS', 'SOME_NEW_SCREEN'];
check('どこでも回す: 回す画面(HOME・プロフィール・ミッション・マーケットなど)ではクイック∞周回が続く',
  ANYWHERE_RUN.every(screen => { const r = withRunOn(screen, { anywhere: true }).read(); return r.allowed === true && r.anywhereRun === true; }), ANYWHERE_RUN.join(','));
check('遠征が入の時は、戦いの画面を離れたらどこでも進めない。段階だけが勝手に画面を変えることもない(r1223-499・500)',
  [...ANYWHERE_RUN, 'RHYTHM_DEMO_HOME', 'CARD_TOP'].every(screen => { const r = withRunOn(screen, { anywhere: true, expedition: true }).read(); return r.allowed === false && r.anywhereRun === false && r.backgroundRun === false && r.cardBackgroundRun === false && r.backgroundAllowed === true; })
  && evaluateWith('BATTLE', { runStage: 'BATTLE', anywhere: true, expedition: true }).read().allowed === true);
check('どこでも回す: M/B管理・神殿・トレーニング・バトルの入口・これから足す画面では休む(進めない)',
  ANYWHERE_REST.every(screen => withRunOn(screen, { anywhere: true }).read().allowed === false),
  ANYWHERE_REST.filter(screen => withRunOn(screen, { anywhere: true }).read().allowed !== false).join(','));
check('どこでも回す: 回す画面でも休む画面でも、ランが進んで画面がバトルへ切り替わらない',
  [...ANYWHERE_RUN, ...ANYWHERE_REST].every(screen => { const e = withRunOn(screen, { anywhere: true }); e.advanceRunStage('WAVE_RESULT'); const r = e.read(); return r.runStage === 'WAVE_RESULT' && r.gameState === screen; }));
check('どこでも回す: 負けて∞が切れても(ランが残るあいだ)、HOME から画面を切り替えない',
  (() => { const e = withRunOn('HOME', { anywhere: true, autoRepeat: false }); const ok = e.read().allowed === false; e.advanceRunStage('WAVE_RESULT'); return ok && e.read().gameState === 'HOME'; })());
check('どこでも回す: バトルの画面を見ているときは、今までどおり段階と一緒に画面も進む',
  (() => { const e = withRunOn('BATTLE', { anywhere: true }); e.advanceRunStage('WAVE_RESULT'); const r = e.read(); return r.gameState === 'WAVE_RESULT' && r.runStage === 'WAVE_RESULT'; })());
check('どこでも回す: HOME からバトルへ戻った瞬間から、段階と一緒に画面も進む',
  (() => { const e = withRunOn('HOME', { anywhere: true }); e.setGameState('BATTLE'); e.advanceRunStage('WAVE_RESULT'); return e.read().gameState === 'WAVE_RESULT'; })());
check('どこでも回す: 公開の印が偽なら、今までどおり HOME では回さず画面も切り替わる',
  (() => { const e = withRunOn('HOME', { anywhere: true, anywhereRelease: false }); const ok = e.read().allowed === false; e.advanceRunStage('WAVE_RESULT'); return ok && e.read().gameState === 'WAVE_RESULT'; })());
check('どこでも回す: ランを捨てたら(clearRunStage)印も落ちる',
  (() => { const e = withRunOn('HOME', { anywhere: true }); e.clearRunStage(); e.advanceRunStage('PICK_HERO'); return e.read().gameState === 'PICK_HERO'; })());
check('どこでも回す: モンヒロビート・カードの決まり(演奏中は止まる)はそのまま',
  withRunOn('RHYTHM_PLAY', { anywhere: true }).read().allowed === false && withRunOn('RHYTHM_DEMO_HOME', { anywhere: true }).read().allowed === true
  && withRunOn('RHYTHM_PLAY', { anywhere: true }).read().anywhereScreen === false);

// ---- ⑤ モンビーを開いている間は画面が勝手に切り替わらない ----
// ★期待する画面は**この検査の側に書き下す**。実装の一覧(rhythmScreens)から作ると、
//   実装から漏れた画面はここでも漏れるので、漏れそのものを見つけられない。
//   実際に 2026-09-12 まで RHYTHM_OPTIONS が漏れていて、
//   「モンビー中にオプションに行くとたまに強制でバトルに飛ばされる」が起きていた。
const EXPECTED_RHYTHM_SCREENS = ['RHYTHM_DEMO_HOME','RHYTHM_DEMO_HELP','RHYTHM_DEMO_MONSTERS',
  'RHYTHM_RANKING','RHYTHM_OPTIONS','RHYTHM_PLAY','RHYTHM_INFO','RHYTHM_DEBUG'];
check('モンビーを開いている間は、ランが進んでも画面が切り替わらない',
  EXPECTED_RHYTHM_SCREENS.every(screen => {
    const e = withRunOn(screen);
    e.advanceRunStage('WAVE_RESULT');
    const r = e.read();
    return r.runStage === 'WAVE_RESULT' && r.gameState === screen;
  }),
  EXPECTED_RHYTHM_SCREENS.join(','));
// ★一覧ではなく頭文字で見る作りにしてある。これならモンビーへ画面を足しても漏れない
check('モンビーにいるかどうかは一覧ではなく gameState の頭で見る（画面を足しても漏れない）',
  screenEntry.includes("const isRhythmScreen = state => typeof state === 'string' && state.startsWith('RHYTHM_');")
  && definition.includes('const rhythmScreenOpen = isRhythmScreen(gameState);'));
check('オプション(RHYTHM_OPTIONS)でも裏の周回が続く',
  rhythmScreens.includes('RHYTHM_OPTIONS')
  && withRunOn('RHYTHM_OPTIONS').read().allowed === true);

// ---- ⑥ MFバトルカードでも、裏の周回が続き、画面が勝手に切り替わらない ----
// ★期待する画面はここに書き下す(実装の一覧から作らない。上の⑤と同じ理由)。
//   CARD_DECK_EDIT はまだ無い画面。カードへ画面を足しても漏れないこと(名前の頭で見ていること)を確かめるために入れる
const EXPECTED_CARD_SCREENS = ['CARD_TOP', 'CARD_BATTLE', 'CARD_PACK_OPEN', 'CARD_DECK_EDIT'];
check('MFバトルカードかどうかは一覧ではなく gameState の頭で見る（画面を足しても漏れない）',
  screenEntry.includes("const isCardScreen = state => typeof state === 'string' && state.startsWith('CARD_');")
  && definition.includes('const cardScreenOpen = isCardRunScreen(gameState);'));
check('MFバトルカードの画面(対戦中も)ではクイック∞周回が続く',
  EXPECTED_CARD_SCREENS.every(screen => { const r = withRunOn(screen).read(); return r.allowed === true && r.cardBackgroundRun === true; }),
  EXPECTED_CARD_SCREENS.join(','));
check('MFバトルカードを開いている間は、ランが進んでも画面が切り替わらない',
  EXPECTED_CARD_SCREENS.every(screen => {
    const e = withRunOn(screen);
    e.advanceRunStage('WAVE_RESULT');
    const r = e.read();
    return r.runStage === 'WAVE_RESULT' && r.gameState === screen;
  }));
check('MFバトルカードでも、∞周回でなければ・クイックでなければ裏では回さない',
  withRunOn('CARD_TOP', { autoRepeat: false }).read().allowed === false && withRunOn('CARD_BATTLE', { quick: false }).read().allowed === false);
// カードのトップの「マーケット」から開いたマーケットはカードの中と同じ。ふつうに開いたマーケットは今までどおり外
check('カードから開いたマーケットでは周回が続き、画面も切り替わらない',
  (() => { const e = withRunOn('BREEDER_MARKET', { cardMarketEntry: true }); const ok = e.read().allowed === true; e.advanceRunStage('WAVE_RESULT'); return ok && e.read().gameState === 'BREEDER_MARKET'; })());
check('ふつうに開いたマーケットは、これまでどおりカードの外',
  withRunOn('BREEDER_MARKET').read().allowed === false);
// カードのトップからマーケットへ移るその瞬間(印を立ててすぐ setGameState)に、もう正しい判断になっている(2026-09-14 と同じ型)
check('カードのトップからマーケットへ移った瞬間から、画面を切り替えない判断になる',
  (() => { const e = withRunOn('CARD_TOP'); e.setCardMarketEntry(true); e.setGameState('BREEDER_MARKET'); e.advanceRunStage('WAVE_RESULT'); return e.read().gameState === 'BREEDER_MARKET'; })());
// カードからバトルへ戻った瞬間からは、ふつうに画面も一緒に進む(モンビーから戻ったときの 2026-09-14 の事故の逆向き)
check('カードからバトルへ戻った瞬間から、段階と一緒に画面も進む',
  (() => { const e = withRunOn('CARD_TOP'); e.setGameState('BATTLE'); e.advanceRunStage('WAVE_RESULT'); const r = e.read(); return r.gameState === 'WAVE_RESULT' && r.runStage === 'WAVE_RESULT'; })());
// カードの画面の部品が自分で移る先は、全部 CARD_ で始まる(始まらない名前へ移ると「カードを離れた」と数えられ、周回がバトルへ飛ぶ)
{
  const partsDir = path.join(root, 'monster-hero/src/parts');
  const cardParts = fs.readdirSync(partsDir).filter(name => /^(8[2-9]|9[0-9])-card/.test(name) || name === '84-screen-card-battle.jsx');
  const moves = cardParts.flatMap(name => [...fs.readFileSync(path.join(partsDir, name), 'utf8').matchAll(/onNavigate\(\s*([^)]*?)\s*\)/g)].map(m => m[1]));
  const bad = moves.filter(arg => !/^'CARD_[A-Z_]+'$/.test(arg));
  check('MFバトルカードの部品が移る先は、全部 CARD_ で始まる名前', moves.length > 0 && bad.length === 0, bad.length ? `始まらない: ${bad.join(', ')}` : `${moves.length}か所`);
}
check('カードの外(HOME など)では止まる',
  ['HOME', 'BATTLE_MENU', 'DEBUG_SETTINGS', 'CARD', 'card_top'].every(screen => withRunOn(screen).read().allowed === false));

// ---- ③ 進行を回す3つのループが runStage を見ている ----
const hasBareGameState = (text) => /[^a-zA-Z]gameState[^a-zA-Z]/.test(text);
// effect の切り出しは「本文の先頭 → 依存配列の閉じ括弧」で行う。
// 依存名を終端に使うと、条件を1つ足しただけで切り出せなくなる(実際にそうなった)
const effectFrom = (head, depsHead) => {
  const start = source.indexOf(head);
  const deps = source.indexOf(depsHead, start);
  const end = source.indexOf(']);', deps);
  if (start < 0 || deps < 0 || end < 0) throw new Error(`本体から切り出せません: ${head.slice(0, 40)}`);
  return source.slice(start, end + 3);
};
const championLoop = effectFrom('    if(!runProgressAllowed||runStage!==\'CHAMPION\'', '},[runStage,');
// ★gameState を見てよいのは「その画面を描いているか」の判定だけ。
//   進行そのものの判定に使うと、別の画面へ移った瞬間にランが止まる。
//   CHAMPIONの報酬演出の完了は画面を描いたときしか立たないので、
//   「描いていれば演出を待ち、描いていなければ保存の完了を待つ」の1行だけ gameState を使う
//   (2026-09-07・モンビーを開いたままだと次の周へ入れなかった件の直し)。
//   その1行を外したうえで、進行の判定に gameState が残っていないことを見る
// 依存配列(`},[…]);`)は「何が変わったら考え直すか」の並びで、進行の判定ではない。
// 条件で使うものは必ずここへ書くので、本文だけを見る
const championLoopBody = championLoop.slice(0, championLoop.indexOf('},['));
const championLoopProgress = championLoopBody.replace(/\n\s*if\(gameState==='CHAMPION'\?[^\n]*/, '');
check('次周開始のループが runStage を見ている', !hasBareGameState(championLoopProgress),
  hasBareGameState(championLoopProgress) ? 'gameStateが残っています' : '');
check('演出の完了を待つのは、その画面を描いているときだけ',
  championLoop.includes("if(gameState==='CHAMPION'? !championPresentationComplete : resultProcessing)return;"));

const turnLoopStart = source.indexOf('    const blocked=!runProgressAllowed||runStage!==\'BATTLE\'');
// 終端は依存配列の閉じ括弧。中身に足す条件が増えても切り出しがずれないよう、
// 特定の依存名ではなく「最初に現れる ]);」で区切る
const turnLoopEnd = source.indexOf(']);', turnLoopStart);
const turnLoop = turnLoopStart > 0 && turnLoopEnd > turnLoopStart ? source.slice(turnLoopStart, turnLoopEnd + 3) : null;
check('ターン進行のループが runStage を見ている', turnLoop !== null && !hasBareGameState(turnLoop),
  turnLoop === null ? 'ループを切り出せません' : (hasBareGameState(turnLoop) ? 'gameStateが残っています' : ''));

const postWaveLoop = effectFrom('  // AUTO中にWAVE後の画面へ入ったときだけ、各画面の既存handlerを1回だけ呼んで進める。', '},[autoBattle,');
check('WAVE後の進行が runStage を見ている', !hasBareGameState(postWaveLoop), hasBareGameState(postWaveLoop) ? 'gameStateが残っています' : '');
check('WAVE後の各段がすべて runStage で分岐している',
  ['WAVE_RESULT','REWARD_PICK','QUICK_GROWTH','PICK_ALLY','QUICK_JOIN','PICK_TEACHING','UPGRADE_SKILL']
    .every(stage => postWaveLoop.includes(`runStage==='${stage}'`)));

// ---- ② ランの段階へ直接 setGameState していないこと ----
check('ランの段階へ直接 setGameState していない',
  EXPECTED_RUN_SCREENS.every(stage => !source.includes(`setGameState('${stage}')`)),
  EXPECTED_RUN_SCREENS.filter(stage => source.includes(`setGameState('${stage}')`)).join(','));
check('ランの段階の遷移はすべて advanceRunStage を通っている',
  EXPECTED_RUN_SCREENS.every(stage => source.includes(`advanceRunStage('${stage}')`)));

// ---- 動線と音 ----
check('∞周回中のバトルからモンビーへ移れる（returnToHomeを通さない）',
  source.includes('data-quick-to-rhythm') && source.includes('onClick={openRhythmDemo}'));
// 中身が増えても落ちないよう、1行そのままではなく「段階へ戻していること」を見る
// ★2026-09-13から、曲えらびの「戻る」はHOMEへ抜ける(周回も締める)。
//   バトルへ戻る導線は周回の帯の詳細にある [data-quick-run-progress-back] のほう
//   (ユーザー指摘「止めないでもホームに戻れて自動的に周回も終わるようにしたい」)。
check('モンビーからクイックのバトルへ戻れる',
  /const returnToBackgroundRun = \(\) => \{[\s\S]{0,300}?if \(runStageRef\.current\) setGameState\(runStageRef\.current\);/.test(source)
  && source.includes('data-quick-run-progress-back')
  && /data-quick-run-progress-back onClick=\{\(\)=>\{if\(runStageRef\.current\)returnToBackgroundRun\(\);\}\}/.test(source));
// ★ランを片付けるときは「実行中の印」も必ず下ろす
//   (2026-09-14・ユーザー報告「モンビー入る→ホーム戻る→モンビー入る→止まる」)。
//   世代を進めると古い await battleWait は先へ進まず、その先の finally も走らない。
//   印は ref なので applyResetAllState でも戻らず、次のランへ持ち越されて
//   AUTO のループが一度も回らなくなる(知らせは何も出ない)。
check('ランを片付けるときに「実行中の印」も下ろす',
  /const abandonRunAnimations = \(\) => \{[\s\S]{0,400}?runGenerationRef\.current \+= 1;[\s\S]{0,400}?autoTurnRunningRef\.current = false;[\s\S]{0,400}?autoPostWaveRunningRef\.current = false;/.test(source));
check('モンビーを開いている間はバトルのSEを鳴らさない',
  /Audio_\.setSeVolume\(\(\(ultraEcoSession && !cardScreenOpen\) \|\| rhythmSeMuted \|\| assistantLifeRunMuted\) \? 0 : (?:seVolume|bqSeOwn)\);/.test(source)
  // 開けてよいのはビートクエストの2画面と、モード選びの上に出るビートクエストのタイトル(bqTitleOpen・2026-12-30 r1226-498)だけ(2026-12-27 r1226-220)。裏のバトルの音は、下の rhythmRunBackgroundQuiet が画面によらず止める
  && source.includes("const rhythmSeMuted = rhythmScreenOpen && gameState !== 'RHYTHM_QUEST' && gameState !== 'RHYTHM_HUB' && !bqTitleOpen;")); // 助手ライフの裏クイック中も0(2026-11-24 r1119-164 で戻す条件を揃えた)
// (2026-11-12 モンヒロサクセスの育成の画面 successScreenOpen も同じ印で止める・14-success-sound.jsx)
// MFバトルカードは同じ効果音を使うので、音量ではなく「裏の周回の効果音だけ止める印」で止める。カードの画面は印を受けない fgSe で鳴らす
check('MFバトルカードにいる間は、裏の周回の効果音だけを止める',
  source.includes('Audio_.setBackgroundSeQuiet(cardScreenOpen || quickAnywhereScreenOpen || rhythmRunBackgroundQuiet || successScreenOpen);')
  && source.includes('(...args) => (backgroundSeQuiet ? Promise.resolve() : play(...args))')
  // playSeFile(ボスの登場の音など)は印が立っていると鳴らさない。印を見ないのは表の画面の口 fgPlaySeFile(事件簿の音・r1126-072)だけ
  && source.includes('if (!enabled || !src || (backgroundSeQuiet && !fg)) return null;')
  && source.includes('const playSeFile = (src) => playSeFileOn(src, false);'));
// 2026-11-12 社長「モンビー中の演奏後に裏クイックの音が表に出てきてる」: 結果のランク演出のあいだ効果音の音量を戻すため、裏のバトルの音まで鳴っていた
check('モンビーで周回が残っているあいだは、効果音の音量を戻す演出中も裏の周回の効果音だけ止める',
  source.includes('const rhythmRunBackgroundQuiet = rhythmScreenOpen && runStage !== null;')
  && source.includes('Audio_.setBackgroundSeQuiet(cardScreenOpen || quickAnywhereScreenOpen || rhythmRunBackgroundQuiet || successScreenOpen)'));
check('MFバトルカードの画面の効果音は、印を受けない Audio_.fgSe から鳴らす',
  fs.readdirSync(path.join(root, 'monster-hero/src/parts')).filter(name => /^(8[2-9]|9[0-9])-card/.test(name) || name === '84-screen-card-battle.jsx')
    .every(name => !/Audio_\.se[.\[]/.test(fs.readFileSync(path.join(root, 'monster-hero/src/parts', name), 'utf8'))));
check('∞周回中のバトルから MFバトルカードへ移れる（returnToHomeを通さない）',
  source.includes('data-quick-to-card') && source.includes("const openCardBattleKeepRun = () => { setCardOrigin('home'); setGameState('CARD_TOP'); };"));
check('MFバトルカードからクイックのバトルへ戻れる・戻るときは周回を締めてから出る',
  source.includes('data-card-quick-run-back') && source.includes('returnToBackgroundRun(); }}')
  && /const exitCardBattle = async \(\) => \{[\s\S]{0,600}?await handleGiveUp\(\{ silent: true \}\)[\s\S]{0,200}?returnToHome\(\);/.test(source));
// 負けた・リタイアの暗幕や大きな演出を、カードの画面の上に出さない(モンビーと同じ)
// 助手ライフの上にも出さない・揺らさない・暗幕を出さない(2026-11-08 社長「画面がめちゃくちゃ動く」。助手ライフだけ条件が抜けていた)
// 2026-11-11: 画面ごとに条件を並べるのをやめ、「いまバトルの画面を見ていない」の1つの値(runBackgroundAllowed)で決める(どこでも回す裏クイックも同じ値に入る)
check('MFバトルカード・助手ライフ・どこでも回す裏クイックの上に、裏の周回の負け・演出の幕・画面の揺れ・超省エネの暗幕を出さない',
  ['{hp<=0&&!debugBattle&&!runBackgroundAllowed&&(', '{gaveUp&&!debugBattle&&!runBackgroundAllowed&&(',
    '{effect&&!runBackgroundAllowed&&effect!==offscreenEffectRef.current&&(', '{ultraEcoSession&&!runBackgroundAllowed&&gameState===runStage&&<div data-ultra-eco-session-dimmer',
    "!runBackgroundAllowed&&battleFxSettings.shake!=='OFF'"]
    .every(t => source.includes(t))
  && /const runBackgroundAllowed = rhythmScreenOpen \|\| cardScreenOpen \|\| assistantLifeScreenOpen \|\| quickAnywhereScreenOpen;/.test(source)
  && !/!rhythmScreenOpen&&!cardScreenOpen&&!assistantLifeScreenOpen/.test(source));
// 移る瞬間の1コマ(2026-11-11 社長「裏クイックがない所に戻ったときに、一瞬だけバトルの演出が起こる。画面揺れとか」)。
//   描く側の !runBackgroundAllowed だけでは、裏で立った揺れ・演出が「表へ移った最初の描画」で出てしまう
check('裏で回しているあいだは揺れを立てない(表へ移った瞬間に1コマ揺れない)',
  source.includes('requestAnimationFrame(() => { if (runBackgroundAllowedRef.current) return; setScreenShake(true);'));
check('裏で立った演出は、表へ移ったあとも出さない(表で立った演出はふつうに出す)',
  source.includes('if (effect && runBackgroundAllowed) offscreenEffectRef.current = effect;')
  && source.includes('{effect&&!runBackgroundAllowed&&effect!==offscreenEffectRef.current&&('));
check('超省エネの暗幕は、ランの画面を見ているときだけ(締めて表へ移った瞬間に暗くならない)',
  source.includes('ultraEcoSession&&!runBackgroundAllowed&&gameState===runStage&&<div data-ultra-eco-session-dimmer'));
// 裏で負けたときの音(2026-11-11 社長「裏クイック中に死ぬと、バトルの効果音が鳴り続ける」)。∞は負けた瞬間に切れるので、∞で見ると負けた最後のターンの音が鳴る
check('助手ライフの上の裏の周回の音は、∞ではなくランが残っているかで止める(負けても鳴らさない)',
  source.includes('const assistantLifeRunMuted = assistantLifeScreenOpen && runStage !== null;')
  && /Audio_\.setSeVolume\(\(\(ultraEcoSession && !cardScreenOpen\) \|\| rhythmSeMuted \|\| assistantLifeRunMuted\) \? 0 : (?:seVolume|bqSeOwn)\)/.test(source));
check('裏で回しているとき(HOME など)、ガッツ切れの緊急回復は見ている画面ではなくランの段階で決める(理由なしで止まらない)',
  source.includes("(gameState==='BATTLE'||runStage==='BATTLE')&&enemy&&enemy.hp>0&&hp>0"));

if (failed) { console.error(`\n${failed}件のNGがあります`); process.exit(1); }
console.log('\nrun stage check passed.');
