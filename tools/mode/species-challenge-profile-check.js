// 種族チャレンジの進行がプロフィールに出るか。
const fs = require('fs');
const vm = require('vm');
const { screenSource } = require(require('path').join(__dirname, '..', 'harness'));
const { difficultyTable, compareNames } = require('../roster-lib');

const source = fs.readFileSync('monster-hero/src/game-system.jsx', 'utf8');
const start = source.indexOf('const DIFFICULTY_SETTINGS =');
const end = source.indexOf('const SPECIES_CHALLENGE_FIRST_CLEAR_REWARDS =', start);
if (start < 0 || end < 0) throw new Error('種族チャレンジ進行定義が見つかりません');

const lineages = ['mocchi','pixie','golem','dragon','beast','plant','dino','hare','worm','gel','monol'].map(id => ({ id, name:id }));
const context = {
  speciesChallengeLineages:()=>lineages,
  lineageById:(id)=>lineages.find(lineage=>lineage.id===id)||{name:id},
  speciesTranscendFruitItemId:()=>null,
};
vm.createContext(context);
vm.runInContext(`${source.slice(start,end)}\nglobalThis.api={SPECIES_CHALLENGE_DIFFICULTY_IDS,normalizeSpeciesChallengeProgress,speciesChallengeProfileSummary};`,context);
const { api } = context;
const assert = (condition,message) => { if(!condition)throw new Error(message); };

// 難易度の数を書かず、難易度の表(通常＋極限)と名前で突き合わせる(2026-12-23)。組の数も、その表と上の種族の見本から数える
const tableIds=difficultyTable(source).ids;
const byTable=compareNames(['難易度の表',tableIds],['種族チャレンジの並び',api.SPECIES_CHALLENGE_DIFFICULTY_IDS]);
assert(byTable.ok,`難易度は難易度の表の全部と同じである(${byTable.text})`);
const allPairs=lineages.length*tableIds.length;
const summary=api.speciesChallengeProfileSummary({ species:{
  mocchi:{
    cleared:{Beginner:true,Hard:true},
    firstRewardClaimed:{Expert:true},
    records:{Hard:{bestScore:1234567},Expert:{bestScore:1234567}},
  },
  pixie:{cleared:{Normal:true},records:{Beginner:{bestScore:1234567}}},
  unknown:{cleared:{Beginner:true},records:{Beginner:{bestScore:9999999}}},
} });
assert(summary.totalCount===allPairs,`見本の種族${lineages.length}×難易度${tableIds.length}を${allPairs}組として集計する(${summary.totalCount})`);
assert(summary.bestScore===1234567&&summary.bestSpeciesId==='mocchi'&&summary.bestDifficultyId==='Hard','最高scoreと対応する種族・難易度を抽出し、同点は既存順で固定する');
assert(summary.clearedCount===3,'clearedだけを重複なく集計し、firstRewardClaimedや未知種族を数えない');
const empty=api.speciesChallengeProfileSummary(null);
assert(empty.bestScore===0&&empty.bestSpeciesId===null&&empty.bestDifficultyId===null&&empty.clearedCount===0&&empty.totalCount===allPairs,`未記録を安全に0/${allPairs}へ正規化する(${empty.totalCount})`);

const profileStart=source.indexOf('{/* 保存済みの各モード記録を読むだけのプロフィール表示。新しい保存キーは作らない。 */}');
// 2026-11-23 案B: いちばん下の回想の入口は扉「思い出」へ移した。記録のページの終わり(助手とのセッション)までを見る
const profileEnd=source.indexOf('{/* 助手とのセッション(',profileStart);
const profile=source.slice(profileStart,profileEnd);
assert(profile.includes('SPECIES_CHALLENGE_MODE')&&profile.includes('data-profile-mode={mode.id}'),'プロフィールに種族チャレンジを既存モードカードとして追加する');
// ★クラシックとタクティクス、どちらの種族チャレンジも同じ集計関数を通す(2026-09-20)。
//   集計に使うのは、そのモードの正規化済みローカル進行だけ
assert(profile.includes('speciesChallengeProfileSummary(progressOf(mode))')
  && profile.includes("const speciesSummary=speciesSummaryOf(BATTLE_MODE_SPECIES_CHALLENGE);"),
  'プロフィールは既存の正規化済みローカル進行だけを集計する');
// 画面は「どのモードを開いて」と伝えるだけで、戻り先を決めるのは本体
assert(profile.includes('onOpenSpeciesRecords(mode.id)')
  && source.includes("onOpenSpeciesRecords={(mode)=>openSpeciesChallengeRecords('PROFILE',{mode:mode||BATTLE_MODE_SPECIES_CHALLENGE})}"),
  'タップで既存の全種族ランキングへ進み、プロフィールへ戻れる');
assert(!profile.includes('SPECIES_CHALLENGE_DIFFICULTY_IDS.map'),'プロフィールへ種族×難易度の全部の組を直接描画しない');
assert(!profile.includes('mh_hs_')&&!profile.includes('localRankings')&&!profile.includes('loadRankings('),'通常チャレンジや全国ランキング値をプロフィール集計へ混ぜない');
assert(profile.includes('w-full min-h-[64px]')&&profile.includes('min-w-0 flex-1')&&profile.includes('truncate'),'320〜390pxで横へはみ出さない既存カード構造を維持する');

console.log('種族チャレンジ プロフィール表示確認: PASS');
