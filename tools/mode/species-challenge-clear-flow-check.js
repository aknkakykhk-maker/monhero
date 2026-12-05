// 種族チャレンジの「クリアしたときに何が確定するか」を確認する。
//
//   node tools/mode/species-challenge-clear-flow-check.js
//
// 【背景】
// 種族チャレンジは複数のPRに分かれて実装され、WAVE10まで勝ってもクリア扱いにする処理が
// 入っていない時期があった(勝ち表示だけ出して終わっていた)。ここでは
//
//   ・WAVE10を勝ち切ったときだけ確定する
//   ・敗北・リタイア・途中離脱では確定しない
//   ・確定は1ランにつき1回だけ(連打・再描画でクリア回数が二重に増えない)
//   ・実際に保存するのはデバッグの「実進行保存で実戦確認」から始めたランだけ
//   ・全国ランキングへは送らない
//
// を、実装そのものから機械的に確かめる。数値や個数の正しさは
// species-challenge-clear-reward-check.js 側が正本なので、ここでは重複して持たない。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const { REPO_ROOT } = require('../harness');
const source = fs.readFileSync(path.join(REPO_ROOT, 'monster-hero/src/game-system.jsx'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// --- ① 確定処理の中身 ---
const fnStart = source.indexOf('const finishSpeciesChallengeClear = async () => {');
const fnEnd = source.indexOf('const createRepeatRunTemplate =', fnStart);
check('クリア確定処理(finishSpeciesChallengeClear)がある', fnStart >= 0 && fnEnd > fnStart);
const fn = fnStart >= 0 ? source.slice(fnStart, fnEnd) : '';

check('1ランにつき1回だけ確定する(連打・再描画でクリア回数を二重に増やさない)',
  fn.includes('if(speciesChallengeClearHandledRef.current)return;') && fn.includes('speciesChallengeClearHandledRef.current=true;'));
check('保存するかどうかはランごとのフラグで決める',
  fn.includes('if(!speciesChallengeSaveRunRef.current){'));
check('保存しないランでは進行を書き込まない',
  fn.slice(fn.indexOf('if(!speciesChallengeSaveRunRef.current){'), fn.indexOf('try{')).includes('return;')
  && !fn.slice(fn.indexOf('if(!speciesChallengeSaveRunRef.current){'), fn.indexOf('try{')).includes('persistSpeciesChallengeClearReward'));
check('保存するランでは既存の安全な確定処理を使う(独自の保存を書かない)',
  fn.includes('await persistSpeciesChallengeClearReward({'));
check('自己記録(スコア・ターン)を同じ確定処理へ渡す',
  fn.includes('record:{ score,turns:clearTurns }'));
check('次に解放される難易度を正本の並びから求める',
  fn.includes('SPECIES_CHALLENGE_DIFFICULTY_IDS[SPECIES_CHALLENGE_DIFFICULTY_IDS.indexOf(difficultyId)+1]'));
check('全国ランキングへは送らない',
  !fn.includes('submitRunScore') && !fn.includes('postRanking') && !fn.includes('supabase'));

// --- ② 呼び出し位置：WAVE10の勝利だけ ---
const nextWaveStart = source.indexOf('const handleNextWave = async () => {');
const nextWave = source.slice(nextWaveStart, nextWaveStart + 3000);
check('WAVE10の分岐からだけ確定処理を呼ぶ',
  nextWave.includes('if (wave === 10) {') && nextWave.includes('await finishSpeciesChallengeClear();'));
const beforeWave10 = nextWave.slice(0, nextWave.indexOf('if (wave === 10) {'));
check('WAVE10へ着く前に確定処理を呼ばない', !beforeWave10.includes('finishSpeciesChallengeClear'));
// 呼び出しは handleNextWave の wave===10 分岐だけ。保存なし確認と本番でリザルトの見せ方が
// 変わるため2か所あるが、どちらもその分岐の中にあること
const callSites = (source.match(/finishSpeciesChallengeClear\(\)/g) || []).length;
const wave10Block = nextWave.slice(nextWave.indexOf('if (wave === 10) {'));
const inWave10 = (wave10Block.match(/finishSpeciesChallengeClear\(\)/g) || []).length;
check('確定処理の呼び出しはWAVE10の分岐だけ', callSites === 2 && inWave10 === 2, `全${callSites}か所 / WAVE10内${inWave10}か所`);

// 敗北・リタイアの経路から呼ばれていないこと
for (const [needle, label] of [['const handleGiveUp', 'リタイア'], ['const handleDefeat', '敗北']]) {
  const at = source.indexOf(needle);
  if (at < 0) continue;
  check(`${label}の処理からは確定しない`, !source.slice(at, at + 2500).includes('finishSpeciesChallengeClear'));
}

// --- ③ 保存モードの入口 ---
check('デバッグからも保存する実戦を始められる',
  source.includes('data-species-real-run-start') && source.includes('openSpeciesChallengeSelection({saveProgress:true,fromDebug:true})'));
check('保存する実戦は誤操作防止の確認を出す',
  source.includes("window.confirm('実際の種族チャレンジ進行・所持品を変更します。よろしいですか？')"));
check('保存する実戦であることを画面へ明示する',
  source.includes('⚠️ 実際の種族チャレンジ進行・所持品を変更します。'));
// モード選択の並びは battleSystemModes が作る(2026-09-20 に「バトルの仕組み」を1段足した)
const modeCardStart = source.indexOf('const modes=battleSystemModes(battleSystem,{debugBattle}).map(id=>battleModeInfo(id));');
// 本番のバトル入口から始めたときだけ保存する。デバッグのバトルモード入口(debugBattle)は保存なしのまま
check('デバッグのバトルモード入口は保存なしのまま',
  modeCardStart >= 0 && source.includes('if(isSpecies){openSpeciesChallengeSelection({saveProgress:!debugBattle,fromDebug:debugBattle,mode:m.id});return;}'));
// DEBUGバッジ・保存の注意書きは、デバッグから入ったときだけ出す(通常プレイの画面へ出さない)
check('DEBUGの表示はデバッグから入ったときだけ',
  (source.match(/\{selection\.fromDebug&&\(selection\.saveProgress/g) || []).length === 2
    && source.includes('data-species-save-badge')
    && !/\}<\/div>\{selection\.saveProgress\s*\n\s*\? <p/.test(source));
check('一般公開フラグはtrue(通常プレイのBATTLE MODEへ出す)',
  /const SPECIES_CHALLENGE_PUBLIC_RELEASE = true;/.test(source));

// --- ランキング画面 ---
// 他モードと同じ「◯◯ランキング」の呼び方・同じ入れ物にそろえ、
// 絆Lvランキングと同じように種族で絞り込めるようにする
const rankBodyStart = source.indexOf('const renderSpeciesChallengeRecordBody = (mode = BATTLE_MODE_SPECIES_CHALLENGE) => {');
const rankBodyEnd = source.indexOf('const renderBreederRankingBody =', rankBodyStart);
check('種族チャレンジのランキング本文がある', rankBodyStart >= 0 && rankBodyEnd > rankBodyStart);
const rankBody = rankBodyStart >= 0 ? source.slice(rankBodyStart, rankBodyEnd) : '';
check('他モードと同じ「◯◯ランキング」の見出しにする',
  // 見出しは「モード名」の下に小さく「ランキング」を添える形になった(2026-09-22)。どちらの形でも「◯◯ランキング」と読める
  (source.includes('{`${mode.label}ランキング`}') || /\{mode\.label\}<\/h2><div[^>]*>ランキング<\/div>/.test(source)
    // 見出しは共通の ScreenHead(title=モード名・note="ランキング")になった(2026-10)
    || /<ScreenHead[^>]*title=\{mode\.label\}[^>]*note="ランキング"/.test(source)
    // モンヒロバトルの中の画面は専用の見出し BattleScreenHead(英字の小見出し付き)になった(2026-10-08)。モード名+note="ランキング"は同じ
    || /<BattleScreenHead[^>]*title=\{mode\.label\}[^>]*note="ランキング"/.test(source))
    && !source.includes('`${mode.label}の記録`'));
check('モードカードの導線も他モードと同じ「ランキング」表記',
  // モードカードのボタンは「🏆 このモードのランキング」にそろった(2026-09-22)。「の記録」へ戻っていないことを見る
  // モードカードの札を作り直して(2026-10-08)、ランキングのあるモードのボタンは「🏆 ランキング」になった(data-mode-ranking-link)
  (source.includes('🏆 {m.label}のランキング') || source.includes('🏆 このモードのランキング') || /data-mode-ranking-link=\{m\.id\}[\s\S]{0,260}?>(?:🏆 )?ランキング<\/button>/.test(source)) && !source.includes('🏅 {m.label}の記録'));
check('種族で絞り込むタブがある', rankBody.includes('data-species-rank-tabs'));
// タブは 全種族(種族を問わない全国ランキング) → 種族別(その種族の全国ランキング) → 自己ベスト。
// ★タブの並び・取得キーの決め方・全種族キーの展開は
//   tools/ranking/species-all-ranking-check.js が正本なので、ここでは重複して持たない
check('自分の記録を見るタブは「自己ベスト」として置く',
  rankBody.includes("{ id:SPECIES_RANK_TAB_SELF_BEST, label:'自己ベスト' }"));
check('種族を問わない「全種族」タブがある',
  rankBody.includes("{ id:SPECIES_RANK_TAB_ALL, label:'全種族' }"));
// タブを押した時点でそのランキングを取りにいく。
// 以前は setSpeciesRankFilter だけで取得を呼んでおらず、タブを選んでも一覧が空のままだった
check('タブを押したらそのランキングを取りにいく',
  rankBody.includes('const key=nationalKeyFor(tab.id, diffId); if (key) loadRankings(key);'));
check('「自己ベスト」は全国ランキングではないと画面に書いてある',
  rankBody.includes('data-species-self-best-note') && rankBody.includes('全国ランキングは種族のタブから見られます'));
// 難易度は他モードのランキングと同じくタブで切り替える。種族タブ×難易度タブで中身が決まる
check('「自己ベスト」はその難易度の種族順位を出す',
  rankBody.includes('lineages.map(lineage => ({ lineage, record: speciesChallengeRecord(speciesChallengeProgressOf(mode), lineage.id, diffId) }))'));
// 以前は種族を選ぶと14難易度を縦に並べていたが、他モードにそろえて難易度もタブにした
check('難易度はどのタブでもタブで切り替える',
  rankBody.includes('data-species-difficulty-tabs')
  && !rankBody.includes("{(speciesFilter === 'all' || nationalMode) && <div"));
// 全国ランキングへの切り替えは公開フラグを見てから。
// 「自己ベスト」タブのあいだは通信せず、自分の記録だけを出す
check('全国ランキングへの切り替えは公開フラグを見てから',
  // 公開フラグはモードごと(modeHasRanking)。タクティクス側はタクティクスのフラグで止まる
  rankBody.includes('const ranked = modeHasRanking(mode);')
  && rankBody.includes('const nationalMode = ranked && speciesFilter !== SPECIES_RANK_TAB_SELF_BEST;'));
check('公開後は既存のスコアランキングの取得・表示をそのまま使う',
  rankBody.includes('rankingDifficultyForMode(mode, difficultyId, tabId)')
  // 「全種族」タブは、どの種族の記録かが分からないと読めないので、行に種族名を出す。
  // そのぶん renderScoreRankingEntry へ第3引数(showSpecies)を渡す形になっている
  && rankBody.includes('nationalRows.map((row,i)=>renderScoreRankingEntry(row,i,speciesFilter===SPECIES_RANK_TAB_ALL))'));
// 難易度タブは14段階すべてを出す。1つもクリアしていない種族でも
// 「その難易度の記録がどこにも無い」状態にならないようにするため
check('難易度タブに14段階すべてを出す',
  rankBody.includes('SPECIES_CHALLENGE_DIFFICULTY_IDS.map(id => { const st = settingOf(id); return ('));
// 難易度カードからも、その種族のランキングへ入れるようにする
check('難易度カードに種族ランキングの導線がある',
  source.includes('data-species-difficulty-record-link')
  && source.includes("openSpeciesChallengeRecords('BATTLE_DIFFICULTY_SELECT',{speciesId:speciesChallengeSelection.speciesId,difficultyId:key,mode:battleMode})"));
const openRecords = source.slice(source.indexOf('const openSpeciesChallengeRecords ='), source.indexOf('const openModeScoreRanking ='));
check('そこから開くと、その種族と難易度が最初から選ばれている',
  openRecords.includes('speciesChallengeLineages().some(lineage=>lineage.id===speciesId)')
  && openRecords.includes('SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)?difficultyId:SPECIES_CHALLENGE_DIFFICULTY_IDS[0]'));
// 種族を指定せずに開くモード選択の「🏆 種族チャレンジのランキング」も、他モードと同じく
// 全国ランキングから見せる。以前はここが 'all'(自分の記録)で始まっていた
check('種族を指定せずに開いても全国ランキングから始まる',
  openRecords.includes('ranked ? SPECIES_RANK_TAB_ALL : SPECIES_RANK_TAB_SELF_BEST')
  && !openRecords.includes("lineage.id===speciesId)?speciesId:'all'"));
check('「自己ベスト」タブのときは通信しない(自分の記録だけ)',
  openRecords.includes("if(ranked&&speciesTab!==SPECIES_RANK_TAB_SELF_BEST){"));
check('公開前だったときの案内も残してある',
  rankBody.includes('{!ranked &&') && rankBody.includes('全国ランキングはモードの公開後に始まります'));
check('ランキング画面は新しい保存キーを作らない', !/mh_[a-z]/.test(rankBody));

// --- ④ デバッグ状態が通常バトルへ漏れない ---
const homeStart = source.indexOf('const returnToHome = () => {');
const home = source.slice(homeStart, homeStart + 1500);
check('HOMEへ戻ると保存フラグを必ず落とす',
  home.includes('speciesChallengeSaveRunRef.current = false;') && home.includes('setSpeciesChallengeSaveRun(false);'));
check('HOMEへ戻るとクリア確定の一度きりフラグも戻す',
  home.includes('speciesChallengeClearHandledRef.current = false;'));
check('HOMEへ戻るとランそのものも捨てる',
  home.includes('speciesChallengeBattleRunRef.current = null;'));

// --- ⑤ 開始時に毎回リセットされるか ---
const startStart = source.indexOf('const startSpeciesChallengeBattle = (run, { saveProgress=false }={}) => {');
const start = source.slice(startStart, startStart + 1500);
check('ラン開始時に保存フラグをそのランの指定で入れ直す',
  startStart >= 0 && start.includes('speciesChallengeSaveRunRef.current=!!saveProgress;'));
check('ラン開始時にクリア確定の一度きりフラグを戻す',
  start.includes('speciesChallengeClearHandledRef.current=false;'));
check('ラン開始時に前回のクリア結果表示を消す',
  start.includes('setSpeciesChallengeClearResult(null);'));
// 本番の周回(保存する)は debugBattle を立てず、他モードとまったく同じ進行を通す。
// 保存しない確認だけを debugBattle にして、リザルトをデバッグ表示へ寄せる
check('保存する周回はdebugBattleを立てない',
  start.includes('const previewRun=!saveProgress;')
  && start.includes('debugBattleRef.current=previewRun;')
  && start.includes('setDebugBattle(previewRun);')
  && !start.includes('debugBattleRef.current=true;'));
// ★クラシックとタクティクス、どちらの種族チャレンジかは run が持つ(speciesChallengeRunMode)
check('種族チャレンジのランは専用のrunModeで走る',
  start.includes('setRunMode(speciesChallengeRunMode(run));')
  && !start.includes('setRunMode(extremeSetting?EXTREME_MODE.id:BATTLE_MODE_CHALLENGE);'));

// --- ⑥ 実際に動かして、記録の積み上がり方を確かめる ---
const sliceStart = source.indexOf('const DIFFICULTY_SETTINGS =');
const sliceEnd = source.indexOf('const SPECIES_CHALLENGE_FIRST_CLEAR_REWARDS =', sliceStart);
const context = { console };
vm.createContext(context);
vm.runInContext(`${source.slice(sliceStart, sliceEnd)}\nglobalThis.api={
  normalizeSpeciesChallengeProgress,markSpeciesChallengeCleared,
  speciesChallengeRecord,updateSpeciesChallengeRecord,
  isSpeciesChallengeDifficultyUnlocked,speciesChallengeClearedDifficultyIds,
};`, context);
const api = context.api;

// 「敗北したときは何も変わらない」= クリア確定処理を通さなければ進行は空のまま
const blank = api.normalizeSpeciesChallengeProgress(null);
check('確定処理を通さなければクリアも記録も増えない',
  JSON.stringify(blank) === JSON.stringify({ version:1, species:{}, pendingRewards:{} }));

// 同じ種族で1つ前をクリアすると次が解放され、他種族には波及しない
const dragonExpert = api.markSpeciesChallengeCleared(blank, 'Dragon', 'Expert');
check('同じ種族で前の難易度をクリアすると次が解放される',
  api.isSpeciesChallengeDifficultyUnlocked('Master', api.speciesChallengeClearedDifficultyIds(dragonExpert, 'Dragon')));
check('他の種族の解放には波及しない',
  !api.isSpeciesChallengeDifficultyUnlocked('Master', api.speciesChallengeClearedDifficultyIds(dragonExpert, 'Mocchi')));

// 記録は種族×難易度ごとに積み上がる
let progress = blank;
for (const score of [500, 1500, 900]) progress = api.updateSpeciesChallengeRecord(progress, 'Dragon', 'Expert', { score, turns:40 });
const record = api.speciesChallengeRecord(progress, 'Dragon', 'Expert');
check('クリアのたびにクリア回数が増え、自己ベストは最良だけ残る',
  record.clears === 3 && record.bestScore === 1500, `clears=${record.clears} / best=${record.bestScore}`);
check('同じ種族の別難易度へは混ざらない', api.speciesChallengeRecord(progress, 'Dragon', 'Hard').clears === 0);
check('別の種族へは混ざらない', api.speciesChallengeRecord(progress, 'Mocchi', 'Expert').clears === 0);

console.log(failed === 0 ? '\nすべてOK' : `\n${failed}件NG`);
process.exit(failed === 0 ? 0 : 1);
