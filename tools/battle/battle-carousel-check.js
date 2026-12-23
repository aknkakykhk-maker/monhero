const fs=require('fs'),assert=require('assert');
const {readDifficultyIds}=require('../harness');
const src=fs.readFileSync('monster-hero/src/game-system.jsx','utf8');
// 難易度カルーセルに出したい並び。ここは検査が持つ「正解」なので実装から読まない。
const order=['Beginner','Easy','Normal','Hard','Expert','Master','GrandMaster','Hell','Legend'];
// ★以前はこの下の「order の順に並んでいるか」しか見ていなかった。
//   それだと難易度を足しても既存9個の順序は保たれるので検査は通ってしまい、
//   新しい難易度がカルーセルの確認から静かに外れる。実装の一覧と突き合わせておく
assert.deepStrictEqual(readDifficultyIds(),order,
  '難易度の一覧が検査の期待と違います(DIFFICULTY_SETTINGS を変えたら、この検査の order も直すこと)');
let last=-1;for(const key of order){const i=src.indexOf(`${key}:`,src.indexOf('const DIFFICULTY_SETTINGS'));assert(i>last,`${key} の順序`);last=i;}
for(const token of ['snap-mandatory','touchAction:\'pan-x pinch-zoom\'','flex items-start gap-2.5 overflow-x-auto overflow-y-hidden','relative shrink-0','前の難易度','次の難易度','自己ベストスコア','最高到達 WAVE','全WAVE詳細','この難易度で挑戦','ENEMY_SEQUENCE.map'])assert(src.includes(token),token);
assert(src.includes('const createBattleEnemy ='));
// 敵はどのモードでも共通の createBattleEnemy で作る。強さ倍率は「そのランの難易度設定」から
// 渡すので、極限・種族チャレンジ用に別の敵生成を作らない
// (以前は extremeRunRef を直接見て EXTREME_SETTING.power を渡していたが、
//  極限の段階ごとに倍率が違うため battleSetting から渡す形になっている)
// GOD 追加後は三項演算子で分岐するため、通常側の呼び出しを見る
// 新モード(tactics)は、連れてきた供モンの総合力に応じた倍率(tacticsEnemyBoost)も掛ける。
// ほかのモードでは1倍が返るので、これまでどおりの敵になる
// 2026-09-21 にタクティクス専用の敵(TACTICS_ENEMY_SEQUENCE)が入り、どちらの並びを使うかを
// options.mode で渡すようになった。クラシック・クイックの敵は1体も変えていない
assert(src.includes('createBattleEnemy(w,difficulty,forcedEnemyKey,battleSetting?.power??null,enemyTurnMultiplier*stagedEnemyMultiplier*tacticsEnemyBoost,{mode:runMode,actionDifficulty:extremeRunRef.current?extremeDifficulty:null})'),'敵の生成は共通処理へ難易度設定の強さを渡す');
// 実バトル(GOD とそれ以外の2分岐)と全WAVE詳細の、合わせて3か所だけ
// 段階の有無で分岐しなくなったので、実バトルの生成は1か所＋全WAVE詳細の1か所
assert((src.match(/createBattleEnemy\(w,difficulty,forcedEnemyKey,|applyExtremeEnemyRules\(createBattleEnemy\(/g)||[]).length===2,`createBattleEnemyの呼び出しは実バトルと全WAVE詳細の2か所 (${(src.match(/createBattleEnemy\(w,difficulty,forcedEnemyKey,|=createBattleEnemy\(/g)||[]).length}か所)`);
// WAVE1の敵情報は難易度カードから外し、「全WAVE詳細」でだけ見せる(カードを縦に縮めるため)
assert(!src.includes('createBattleEnemy(1,key)'),'難易度カードにWAVE1の敵情報を戻していないこと');
// モードのタブと、チャレンジのときだけ出るランキングボタン
for(const token of ['const BATTLE_MODES = [','setBattleMode(mode.id)','🏆 ランキングを見る（チャレンジモード）','battleModeInfo(runMode)'])assert(src.includes(token),token);
assert(src.includes("ChevronLeft: '<polyline"),'ChevronLeft のSVGパス');
assert(src.includes("ChevronLeft=_icon('ChevronLeft')"),'ChevronLeft のコンポーネント定義');
assert(src.includes("const normalizeBattleDifficulty ="),'難易度の正規化');
assert(src.includes("? value : 'Normal'"),'不正な難易度のNormalフォールバック');
for(const token of ["name:base?.name || '敵データ未設定'","imgUrl:base?.imgUrl || ''","emoji:base?.emoji || '❓'",'Math.max(1, Number(base.baseHp))','Math.max(0, Number(base.baseAtk))'])assert(src.includes(token),`敵フォールバック: ${token}`);
assert((src.match(/createBattleEnemy\(index\+1,waveDifficulty,null,powerOverride,extremeWaveEnemyMultiplier\(waveRuleId,index\+1\),\{mode:waveMode\}\)/g)||[]).length===1);
assert(src.includes("BATTLE_MENU: 'enhance'"),'難易度画面のBGM');
assert(src.includes("if (state === 'BATTLE')"),'実バトルのBGM切替');
assert(src.includes("setGameState('HOME');"),'HOMEへ戻る導線');
console.log('OK: 9難易度、アイコン定義、スワイプ/矢印、敵・難易度フォールバック、WAVE1〜10、BGM、戻る・挑戦導線を確認');
