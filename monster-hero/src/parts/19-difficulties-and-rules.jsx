// 難易度。keyはランキングの記録やハイスコアの保存にも使うので、既存のものは変更しない。
// bg=選んだときの背景色 / text=選んでいないときの文字色(難易度の雰囲気に合わせた色)。
// Tailwindの動的なクラス生成は稀に失敗して色が出ないことがあるため、実際の色はinline styleで指定する
// data/breeder.js が古いキャッシュのまま読み込まれると、後から足した定義が未定義になり
// 画面全体が真っ暗になってしまう。参照側で必ず既定値に落として、機能が出ないだけで済むようにする。
// (キャッシュキー自体は tools/stamp-version.js が data/*.js の中身のハッシュへ揃えている)
const SKIP_TICKETS = (typeof SKIP_TICKET_BY_DIFFICULTY !== 'undefined' && SKIP_TICKET_BY_DIFFICULTY) || {};
// ヘルプの中身(data/help.js)も同じ理由で必ず既定値に落とす。
// 読めなかった場合はヘルプが空になるだけで、ゲーム自体は動く
// 公開前の機能を説明する項目(releaseFlag つき)は、その機能が本番へ出るまで一覧に出さない。
// 本文と HELP_SCREEN_COVERAGE は先に書き上げておき、公開フラグ1つで同時に出るようにしてある
// 隠す単位はカテゴリ・項目・本文のかたまり(blocks)の3つ。
// 既存の項目へ「公開後だけ出したい1段落」を足せるよう、blocksも同じ名札で絞り込む
// 助手のひとことも、印が入ったあとだけ替えられる(assistantAfter: { releaseFlag, assistant, assistantBy })
const releasedHelpTopic = (topic) => {
  const say = topic.assistantAfter;
  const t = say && say.releaseFlag && releasedForPlayers(say) ? { ...topic, assistant: say.assistant, assistantBy: say.assistantBy } : topic;
  return (Array.isArray(t.blocks) && t.blocks.some(block => !releasedForPlayers(block)))
    ? { ...t, blocks: t.blocks.filter(releasedForPlayers) }
    : t;
};
const HELP_GUIDE = ((typeof HELP_CATEGORIES !== 'undefined' && Array.isArray(HELP_CATEGORIES)) ? HELP_CATEGORIES : [])
  .filter(releasedForPlayers)
  .map(category => (Array.isArray(category.topics)
    ? { ...category, topics: category.topics.filter(releasedForPlayers).map(releasedHelpTopic) }
    : category))
  .filter(category => !Array.isArray(category.topics) || category.topics.length > 0);
// 頁の本文を後から読んだ時(16-late-text.jsx の LATE_TEXT)、出している頁へ入れる。隠すかたまりの決め方は releasedHelpTopic と同じ
if (typeof LATE_TEXT !== 'undefined') LATE_TEXT.whenReady('help', body => {
  for (const category of HELP_GUIDE) for (const topic of category.topics || []) if (!topic.blocks && Array.isArray(body[topic.id])) topic.blocks = body[topic.id].filter(releasedForPlayers);
});
const HELP_GUIDE_INTRO = (typeof HELP_INTRO !== 'undefined' && HELP_INTRO) || '';
const helpCategoryById = (id) => HELP_GUIDE.find(c => c.id === id) || null;
const helpTopicById = (categoryId, topicId) => ((helpCategoryById(categoryId) || {}).topics || []).find(t => t.id === topicId) || null;
// 更新履歴の項目の helpId(ヘルプの頁の id)から、頁を開くための {catId, topicId} を引く。印で隠れた頁・無い id は null(ボタンを出さない)
const helpLocateTopic = (topicId) => {
  if (typeof topicId !== 'string' || !topicId) return null;
  const cat = HELP_GUIDE.find(c => (c.topics || []).some(t => t.id === topicId));
  return cat ? { catId: cat.id, topicId } : null;
};
// ヘルプの🆕(2026-10-18 社長「新しくヘルプに載ったやつは🆕のマークみたいなのつけといて」)。
// トピックの added(載せた日・JST)から HELP_NEW_DAYS 日のあいだ、まだ開いていなければ一覧に🆕を付ける。
// 開いたトピックは新しいキー mh_help_new_seen_v1(トピックidの配列)に覚える(保存の読み書きは 20-market-notices-help.jsx)。既存のキーには触らない(CLAUDE.md ⑦)
const HELP_NEW_DAYS = 14;
const helpTopicAddedMs = (topic) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof topic?.added === 'string' ? topic.added : '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], -9, 0) : null;
};
const helpTopicIsNew = (topic, seen, now = Date.now()) => {
  const at = helpTopicAddedMs(topic);
  return at != null && now >= at && now < at + HELP_NEW_DAYS * 86400000 && !(Array.isArray(seen) && seen.includes(topic.id));
};
// ヘルプの入口で、遊び(モード)のカテゴリに付ける施設の絵(HOME の看板と同じ絵。束2・r1206-004)。ここに無いカテゴリは目次の行で出る
const HELP_CATEGORY_ART = Object.freeze({
  battle: 'images/home/facility-battle.webp',
  rhythm: 'images/home/facility-beat.webp',
  card: 'images/home/facility-card.webp',
  success: 'images/home/facility-success.webp',
});
// 札の題を「名前」と「（補足）」に分ける(「モンヒロビート（リズムゲーム）」→ 名前 + 下の小さい行)。字は変えない
const helpSplitTitle = (title) => {
  const m = /^(.+?)[（(](.+)[）)]$/.exec(String(title || ''));
  return m ? [m[1], m[2]] : [String(title || ''), ''];
};
const DIFFICULTY_SETTINGS = {
  Beginner:    { label: "Beginner",     power: 0.25, score: 0.25, gold: 0.25, bg: '#0891b2', text: '#67e8f9', color: "bg-cyan-600", shadow: "shadow-cyan-600/50" },
  Easy:        { label: "Easy",         power: 0.5,  score: 0.5,  gold: 0.5,  bg: '#059669', text: '#6ee7b7', color: "bg-emerald-600", shadow: "shadow-emerald-600/50" },
  Normal:      { label: "Normal",       power: 1.0,  score: 1.0,  gold: 1.0,  bg: '#4f46e5', text: '#a5b4fc', color: "bg-indigo-600", shadow: "shadow-indigo-600/50" },
  Hard:        { label: "Hard",         power: 1.5,  score: 2.0,  gold: 1.2,  bg: '#dc2626', text: '#fca5a5', color: "bg-red-600", shadow: "shadow-red-600/50" },
  Expert:      { label: "Expert",       power: 3.0,  score: 3.0,  gold: 1.5,  bg: '#9333ea', text: '#d8b4fe', color: "bg-purple-600", shadow: "shadow-purple-600/50" },
  Master:      { label: "Master",       power: 5.0,  score: 5.0,  gold: 2.0,  bg: '#e2e8f0', text: '#cbd5e1', color: "bg-slate-200 text-black", shadow: "shadow-white/50", darkText: true },
  GrandMaster: { label: "Grand Master", power: 6.5,  score: 8.0,  gold: 2.5,  bg: '#d97706', text: '#fcd34d', color: "bg-amber-600", shadow: "shadow-amber-500/50" },
  Hell:        { label: "Hell",         power: 8.0,  score: 12.0, gold: 3.0,  bg: '#7f1d1d', text: '#f87171', color: "bg-red-900", shadow: "shadow-red-900/60" },
  Legend:      { label: "Legend",       power: 10.0, score: 18.0, gold: 4.0,  bg: '#be185d', text: '#f9a8d4', color: "bg-pink-700", shadow: "shadow-pink-600/60" },
};
// 極限チャレンジ。チャレンジモードの上位高難易度版で、DIFFICULTY_SETTINGS(通常の難易度)とは
// 別の表にしてある。通常の難易度・全国ランキング・既存の保存キーへは混ぜない。
// INFINITYまで正式に実戦可能。難易度を足すときは、ここへ1行足して specialRules を書けば
// バトル側は「そのルールを持っているか」で判定するので、難易度名の分岐を増やさなくてよい。
const EXTREME_DIFFICULTIES = Object.freeze([
  { id:'EXTREME', label:'EXTREME', japanese:'エクストリーム', available:true, power:13, score:20, xp:25, gold:7.5, psyche:30, description:'通常チャレンジを超える敵に、育てたモンスターで限界まで挑む最高難易度。', specialRules:Object.freeze({ assistCardEffect:0.5 }) },
  { id:'NIGHTMARE', label:'NIGHTMARE', japanese:'ナイトメア', available:true, power:15, score:20, xp:30, gold:10, psyche:40, description:'有利な補正は弱まり、不利な補正は重くなる。間合い適性とWAVEごとの立ち回りが重要な高難易度。', specialRules:Object.freeze({ waveEnhancement:0.5, positiveModifier:0.5, negativeModifier:2.0 }) },
  { id:'CHAOS', label:'CHAOS', japanese:'カオス', available:true, power:20, score:20, xp:35, gold:15, psyche:50, unlockRequirement:'NIGHTMARE', description:'力と報酬がさらに跳ね上がり、与えるダメージと供モン加入ボーナスが半減し、消費ガッツが増加する極限難易度。', specialRules:Object.freeze({ damageDealt:0.5, allyJoinBonus:0.5, gutsCost:1.5 }) },
  { id:'ULTIMATE', label:'ULTIMATE', available:true, power:35, score:20, xp:40, gold:20, psyche:60, unlockRequirement:'CHAOS', description:'累計ターンで敵が強化され、供モン加入ボーナス・トレーニング・与ダメージが低下し、35ターンごとに3距離のBREAKレベルが上がる最高難易度。', cardDescription:'累計ターンで敵が強化され、味方側の各効果が低下。35ターンごとに距離の弱体（DISTANCE BREAK）が進む最高難易度。', specialRules:Object.freeze({ enemyTurnRate:0.0075, allyJoinPenaltyRate:0.0075, damageTurnRate:0.0075, minimumDamageDealt:0.25, awakeningPenaltyRate:0.0075, awakeningZeroTurns:20, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:35, damageDealtPerLevel:0.5, safeDistanceCount:1, persistsForRun:true }) }) },
  // INFINITYは既存4難易度の特徴を統合した10WAVEの最終難易度。ただし役割が重なるルールは
  // 重ねない(CHAOSの与ダメ50%・加入B50%はULTIMATE系のターン低下と重複するため入れない。
  // NIGHTMAREのwaveEnhancementも、トレーニングまで50%になってターン低下と重なるため入れず、
  // 距離強化だけを下げる distanceEnhancement を使う)。
  { id:'INFINITY', label:'INFINITY', japanese:'インフィニティ', available:true, power:50, score:20, xp:45, gold:30, psyche:80, unlockRequirement:'ULTIMATE', description:'これまでの極限ルールを統合し、ターン経過による圧力がさらに強化された10WAVE最終難易度。', cardDescription:'極限ルールを統合。与ダメ低下とDISTANCE BREAKがさらに苛烈になる最上位10WAVE。', specialRules:Object.freeze({ assistCardEffect:0.5, positiveModifier:0.5, negativeModifier:2.0, distanceEnhancement:0.5, gutsCost:1.5, enemyTurnRate:0.0075, allyJoinPenaltyRate:0.0075, minimumAllyJoinBonus:0.10, damageTurnRate:0.01, minimumDamageDealt:0.30, awakeningPenaltyRate:0.0075, awakeningZeroTurns:20, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:25, damageDealtPerLevel:0.5, safeDistanceCount:1, persistsForRun:true }) }) },
]);
// 種族チャレンジは既存の通常・極限難易度定義を複製せず、IDの順序だけを参照する。
// 極限チャレンジと同じく、いちばん奥(GOD・RAGNAROK・HELHEIM・ETERNAL・INFERNO・COCYTUS)まで遊べる(2026-10-03 ユーザー指示・ETERNAL は 2026-10-29・INFERNO は 2026-10-31・COCYTUS は 2026-11-01・INFERNO と COCYTUS のあいだの EREBUS は 2026-11-04)。
// ★GOD以降の定義(ALL_EXTREME_DIFFICULTIES)はこの下で作られるので、ここではIDだけを並べる。
//   極限の難易度を足したら、ここへも足すこと。ずれていないかは tools/mode/helheim-rules-check.js が見る
const SPECIES_CHALLENGE_DIFFICULTY_IDS = Object.freeze([
  ...Object.keys(DIFFICULTY_SETTINGS),
  ...EXTREME_DIFFICULTIES.map(setting=>setting.id),
  'GOD','RAGNAROK','HELHEIM','ETERNAL','INFERNO','EREBUS','ACHERON','COCYTUS',
]);
// タクティクスバトルも、難易度の定義を複製せずIDの順序だけを参照する(種族チャレンジと同じ)。
// 通常9段階＋極限5段階の14段階。GOD / RAGNAROK は極限チャレンジ専用なので入れない
// (2026-09-20 ユーザー指示「通常/極限、種族とかはどっちのモードにもあるように」)
const TACTICS_DIFFICULTY_IDS = Object.freeze([
  ...Object.keys(DIFFICULTY_SETTINGS),
  ...EXTREME_DIFFICULTIES.map(setting=>setting.id),
]);
// タクティクスバトルの難易度は、そのモードの中だけで順に開ける。
// ・Beginner / Easy / Normal / Hard は最初から挑める
// ・**Expert 以上は「1つ前の難易度を1回クリア」で開く**
//   (2026-09-21 ユーザー指示「エキスパート以上は解放条件ありにしたい」。
//    クラシックの5モードは据え置き＝いま遊んでいる人の解放状況を変えない)
// ・極限の入口(EXTREME)は「タクティクスで Master 以上を1回クリア」で開く
// ・そこから先は「1つ前の極限をクリアすると次が開く」(極限チャレンジと同じ考え方)
// 見るのは mh_tactics_clears_* だけ。クラシックバトルの進み具合は一切混ぜない
// (混ぜると、片方で進めたぶんがもう片方の解放に化ける)
const TACTICS_EXTREME_UNLOCK_DIFFICULTIES = Object.freeze(['Master', 'GrandMaster', 'Hell', 'Legend']);
const TACTICS_EXTREME_UNLOCK_TEXT = 'タクティクス Master以上クリアで解放';
// 最初から挑める段数。4 = Beginner / Easy / Normal / Hard
const TACTICS_DIFFICULTY_INITIAL_UNLOCK_COUNT = 4;
const isTacticsDifficultyUnlocked = (difficultyId, tacticsClearCounts = {}) => {
  const index = TACTICS_DIFFICULTY_IDS.indexOf(difficultyId);
  if (index < 0) return false;
  const counts = tacticsClearCounts && typeof tacticsClearCounts === 'object' ? tacticsClearCounts : {};
  const cleared = (id) => (Number(counts[id]) || 0) > 0;
  const previous = TACTICS_DIFFICULTY_IDS[index - 1];
  if (!isExtremeDifficultyId(difficultyId)) {
    // 通常の9段階。Hard までは最初から、Expert 以上は1つ前をクリアすると開く
    if (index < TACTICS_DIFFICULTY_INITIAL_UNLOCK_COUNT) return true;
    return cleared(previous);
  }
  return isExtremeDifficultyId(previous) ? cleared(previous) : TACTICS_EXTREME_UNLOCK_DIFFICULTIES.some(cleared);
};
const SPECIES_CHALLENGE_PROGRESS_KEY = 'mh_species_challenge_progress_v1';
// ★タクティクスバトルの種族チャレンジは、進み具合も記録も別のキーへ持つ。
//   同じ入れ物にすると、クラシックで解放した難易度がタクティクスでも開いてしまい、
//   自己ベストスコアも桁の違うもの同士(タクティクスは 1/1000 に縮める)が混ざる
const TACTICS_SPECIES_CHALLENGE_PROGRESS_KEY = 'mh_tactics_species_challenge_progress_v1';
const speciesChallengeProgressKeyOf = (mode) => (mode === BATTLE_MODE_TACTICS_SPECIES
  ? TACTICS_SPECIES_CHALLENGE_PROGRESS_KEY : SPECIES_CHALLENGE_PROGRESS_KEY);
const emptySpeciesChallengeProgress = () => ({ version:1, species:{}, pendingRewards:{} });
const validSpeciesChallengeId = (speciesId) => typeof speciesId === 'string' && speciesId.length > 0;
const normalizeSpeciesChallengeDifficultyFlags = (value) => Object.fromEntries(
  SPECIES_CHALLENGE_DIFFICULTY_IDS
    .filter(difficultyId=>value && typeof value === 'object' && value[difficultyId] === true)
    .map(difficultyId=>[difficultyId,true])
);
// 自己記録は「種族 × 難易度」ごとに独立させる。既存の progress キーへ足すだけなので、
// records を持たない既存セーブは空の記録として読める(新しい mh_* キーは作らない)。
const emptySpeciesChallengeRecord = () => ({ bestScore:0, bestTurns:null, clears:0 });
const normalizeSpeciesChallengeRecord = (value) => {
  const record=emptySpeciesChallengeRecord();
  if(!value || typeof value!=='object' || Array.isArray(value))return record;
  const bestScore=Math.floor(Number(value.bestScore));
  if(Number.isFinite(bestScore) && bestScore>0)record.bestScore=bestScore;
  const bestTurns=Math.floor(Number(value.bestTurns));
  if(Number.isFinite(bestTurns) && bestTurns>0)record.bestTurns=bestTurns;
  const clears=Math.floor(Number(value.clears));
  if(Number.isFinite(clears) && clears>0)record.clears=clears;
  return record;
};
const normalizeSpeciesChallengeRecords = (value) => Object.fromEntries(
  SPECIES_CHALLENGE_DIFFICULTY_IDS
    .filter(difficultyId=>value && typeof value === 'object' && !Array.isArray(value) && value[difficultyId])
    .map(difficultyId=>[difficultyId,normalizeSpeciesChallengeRecord(value[difficultyId])])
    .filter(([,record])=>record.bestScore>0 || record.bestTurns!==null || record.clears>0)
);
const normalizeSpeciesChallengeProgress = (value) => {
  const normalized=emptySpeciesChallengeProgress();
  const savedSpecies=value && typeof value === 'object' && !Array.isArray(value)
    && value.species && typeof value.species === 'object' && !Array.isArray(value.species)
    ? value.species : {};
  for(const [speciesId,saved] of Object.entries(savedSpecies)){
    if(!validSpeciesChallengeId(speciesId))continue;
    const entry=saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    normalized.species[speciesId]={
      cleared:normalizeSpeciesChallengeDifficultyFlags(entry.cleared),
      firstRewardClaimed:normalizeSpeciesChallengeDifficultyFlags(entry.firstRewardClaimed),
      records:normalizeSpeciesChallengeRecords(entry.records),
    };
  }
  const savedPending=value && typeof value === 'object' && !Array.isArray(value)
    && value.pendingRewards && typeof value.pendingRewards === 'object' && !Array.isArray(value.pendingRewards)
    ? value.pendingRewards : {};
  for(const [key,pending] of Object.entries(savedPending)){
    if(!pending || typeof pending!=='object' || Array.isArray(pending))continue;
    const speciesId=typeof pending.speciesId==='string'?pending.speciesId:'';
    const difficultyId=pending.difficultyId;
    const itemId=speciesTranscendFruitItemId(speciesId);
    const rewardAmount=Math.floor(Number(pending.rewardAmount));
    const targetCount=Math.floor(Number(pending.targetCount));
    if(key!==`${speciesId}:${difficultyId}` || !itemId || pending.itemId!==itemId
      || !SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)
      || !Number.isFinite(rewardAmount) || rewardAmount<=0
      || !Number.isFinite(targetCount) || targetCount<rewardAmount)continue;
    normalized.pendingRewards[key]={ speciesId,difficultyId,itemId,rewardAmount,targetCount };
  }
  return normalized;
};
const isSpeciesChallengeCleared = (progress,speciesId,difficultyId) =>
  validSpeciesChallengeId(speciesId) && SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)
    && normalizeSpeciesChallengeProgress(progress).species[speciesId]?.cleared[difficultyId] === true;
const isSpeciesChallengeFirstRewardClaimed = (progress,speciesId,difficultyId) =>
  validSpeciesChallengeId(speciesId) && SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)
    && normalizeSpeciesChallengeProgress(progress).species[speciesId]?.firstRewardClaimed[difficultyId] === true;
const speciesChallengeClearedDifficultyIds = (progress,speciesId) => validSpeciesChallengeId(speciesId)
  ? SPECIES_CHALLENGE_DIFFICULTY_IDS.filter(difficultyId=>isSpeciesChallengeCleared(progress,speciesId,difficultyId))
  : [];
const emptySpeciesChallengeSpeciesEntry = () => ({ cleared:{}, firstRewardClaimed:{}, records:{} });
const updateSpeciesChallengeProgressFlag = (progress,speciesId,difficultyId,field) => {
  const normalized=normalizeSpeciesChallengeProgress(progress);
  if(!validSpeciesChallengeId(speciesId) || !SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId))return normalized;
  const current=normalized.species[speciesId] || emptySpeciesChallengeSpeciesEntry();
  normalized.species[speciesId]={ ...current, [field]:{ ...current[field], [difficultyId]:true } };
  return normalized;
};
// 画面へ出す種族の呼び名。種族は主血統なので「モッチー種」のように出す
const speciesChallengeSpeciesName = (speciesId) => (validSpeciesChallengeId(speciesId) ? `${lineageById(speciesId).name}種` : '種族');
// 種族×難易度の自己記録を読む。記録が無い組み合わせでも既定値へ落ちる
const speciesChallengeRecord = (progress,speciesId,difficultyId) => normalizeSpeciesChallengeRecord(
  validSpeciesChallengeId(speciesId) && SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)
    ? normalizeSpeciesChallengeProgress(progress).species[speciesId]?.records?.[difficultyId]
    : null
);
// クリアしたときだけ呼ぶ。スコアとターン数は「良くなったときだけ」更新し、クリア回数は必ず1増やす
const updateSpeciesChallengeRecord = (progress,speciesId,difficultyId,{ score=0,turns=null }={}) => {
  const normalized=normalizeSpeciesChallengeProgress(progress);
  if(!validSpeciesChallengeId(speciesId) || !SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId))return normalized;
  const current=normalized.species[speciesId] || emptySpeciesChallengeSpeciesEntry();
  const before=normalizeSpeciesChallengeRecord(current.records?.[difficultyId]);
  const nextScore=Math.floor(Number(score));
  const nextTurns=Math.floor(Number(turns));
  const record={
    bestScore:Number.isFinite(nextScore)&&nextScore>before.bestScore?nextScore:before.bestScore,
    bestTurns:Number.isFinite(nextTurns)&&nextTurns>0&&(before.bestTurns===null||nextTurns<before.bestTurns)?nextTurns:before.bestTurns,
    clears:before.clears+1,
  };
  normalized.species[speciesId]={ ...current, records:{ ...current.records, [difficultyId]:record } };
  return normalized;
};
// モードカードへ出す「いくつクリアしたか」。種族をまたいだ合計だけを数える
const speciesChallengeTotalClearedCount = (progress) => Object.values(normalizeSpeciesChallengeProgress(progress).species)
  .reduce((total,entry)=>total+SPECIES_CHALLENGE_DIFFICULTY_IDS.filter(id=>entry.cleared[id]===true).length,0);
// プロフィールでは154組を直接並べず、正本の主血統順×難易度順を1回ずつ走査して要約する。
// 同点は先に現れた組を維持するため、表示が再描画のたびに変わらない。
const speciesChallengeProfileSummary = (progress) => {
  const normalized=normalizeSpeciesChallengeProgress(progress);
  const lineages=speciesChallengeLineages();
  let bestScore=0,bestSpeciesId=null,bestDifficultyId=null,clearedCount=0;
  for(const lineage of lineages){
    const entry=normalized.species[lineage.id];
    for(const difficultyId of SPECIES_CHALLENGE_DIFFICULTY_IDS){
      if(entry?.cleared?.[difficultyId]===true)clearedCount+=1;
      const score=normalizeSpeciesChallengeRecord(entry?.records?.[difficultyId]).bestScore;
      if(score>bestScore){bestScore=score;bestSpeciesId=lineage.id;bestDifficultyId=difficultyId;}
    }
  }
  return {
    bestScore,bestSpeciesId,bestDifficultyId,clearedCount,
    totalCount:lineages.length*SPECIES_CHALLENGE_DIFFICULTY_IDS.length,
  };
};
const markSpeciesChallengeCleared = (progress,speciesId,difficultyId) =>
  updateSpeciesChallengeProgressFlag(progress,speciesId,difficultyId,'cleared');
const markSpeciesChallengeFirstRewardClaimed = (progress,speciesId,difficultyId) =>
  updateSpeciesChallengeProgressFlag(progress,speciesId,difficultyId,'firstRewardClaimed');
// 種族チャレンジの供モン選択と加入状況は、バトルへ接続するまで保存しない一時ラン状態として扱う。
// entryId は既存編成と同じく、ベースモンなら baseId、マスモンなら "masu:<個体ID>" を使う。
const speciesChallengeEntryBaseId = (entryId,masuMons=[]) => {
  if(typeof entryId!=='string' || !entryId)return null;
  if(!entryId.startsWith('masu:'))return entryId;
  const masuId=entryId.slice(5);
  if(!masuId)return null;
  const masu=(Array.isArray(masuMons)?masuMons:[]).find(mon=>mon && String(mon.id)===masuId);
  return typeof masu?.baseId==='string' && masu.baseId ? masu.baseId : null;
};
// 「種族」は主血統。ピクシー種ならピクシー・ミーア・パンドラがまとめて候補になる。
// 血統はモンスターの種(baseId)から引くので、個体側には何も保存しない
const speciesChallengeEntryLineageId = (entryId,masuMons=[]) => {
  const baseId=speciesChallengeEntryBaseId(entryId,masuMons);
  return baseId ? monsterLineageOf(baseId).main.id : null;
};
const speciesChallengeAvailableAllyIds = (speciesId,unlockedBaseIds=[],masuMons=[]) => [
  ...(Array.isArray(unlockedBaseIds)?unlockedBaseIds:[]).filter(id=>monsterLineageOf(id).main.id===speciesId),
  ...(Array.isArray(masuMons)?masuMons:[])
    .filter(mon=>mon && mon.id!==null && mon.id!==undefined && monsterLineageOf(mon.baseId).main.id===speciesId)
    .map(mon=>`masu:${String(mon.id)}`),
];
const validateSpeciesChallengeAllySelection = ({speciesId,heroId,allyIds,unlockedBaseIds=[],masuMons=[]}={}) => {
  if(!Array.isArray(allyIds))return { valid:false,reason:'invalid-selection' };
  if(allyIds.length>3)return { valid:false,reason:'too-many-allies' };
  const heroLineageId=speciesChallengeEntryLineageId(heroId,masuMons);
  if(!speciesId || heroLineageId!==speciesId)return { valid:false,reason:'invalid-hero' };
  const available=new Set(speciesChallengeAvailableAllyIds(speciesId,unlockedBaseIds,masuMons));
  const usedEntryIds=new Set([heroId]);
  // 同じモンスター(baseId)は勇者と供モンを通して1体まで。既存の編成画面と同じ決まりで、
  // ベースモンのモッチーを勇者にしたらマスモンのモッチーは連れていけない
  // (ミタラシのように同じ種族でも別のモンスターなら一緒に出せる)
  const usedBaseIds=new Set([speciesChallengeEntryBaseId(heroId,masuMons)].filter(Boolean));
  for(const entryId of allyIds){
    if(!available.has(entryId))return { valid:false,reason:'unavailable-ally',entryId };
    if(usedEntryIds.has(entryId))return { valid:false,reason:entryId===heroId?'same-entry-as-hero':'duplicate-ally',entryId };
    if(speciesChallengeEntryLineageId(entryId,masuMons)!==speciesId)return { valid:false,reason:'different-species',entryId };
    const baseId=speciesChallengeEntryBaseId(entryId,masuMons);
    if(baseId && usedBaseIds.has(baseId))return { valid:false,reason:'same-monster',entryId };
    usedEntryIds.add(entryId);
    if(baseId)usedBaseIds.add(baseId);
  }
  return { valid:true,reason:null };
};
// mode は「クラシックの種族チャレンジ」か「タクティクスの種族チャレンジ」か。
// 記録の保存先・ランキングのキー・盤面の作りがここで分かれる。
// 古い形(mode を持たない run)が来ても、これまでどおりクラシックとして扱う
const createSpeciesChallengeRunState = ({speciesId,difficultyId,heroId,allyIds,unlockedBaseIds=[],masuMons=[],mode=BATTLE_MODE_SPECIES_CHALLENGE}={}) => {
  const validation=validateSpeciesChallengeAllySelection({speciesId,heroId,allyIds,unlockedBaseIds,masuMons});
  if(!validation.valid)return null;
  const run={ speciesId,difficultyId,heroId,allyIds:[...allyIds],joinedAllyIds:[],mode:speciesChallengeRunMode({mode}) };
  return run;
};
const speciesChallengeRunMode = (run) => (run?.mode === BATTLE_MODE_TACTICS_SPECIES
  ? BATTLE_MODE_TACTICS_SPECIES : BATTLE_MODE_SPECIES_CHALLENGE);
const speciesChallengeSelectedAllies = (runState) => Array.isArray(runState?.allyIds) ? [...runState.allyIds] : [];
const speciesChallengeUnjoinedAllies = (runState) => {
  const joined=new Set(Array.isArray(runState?.joinedAllyIds)?runState.joinedAllyIds:[]);
  return speciesChallengeSelectedAllies(runState).filter(entryId=>!joined.has(entryId));
};
const joinSpeciesChallengeAlly = (runState,entryId) => {
  const remaining=speciesChallengeUnjoinedAllies(runState);
  if(!remaining.includes(entryId))return { state:runState,joinedAllyId:null };
  return {
    state:{ ...runState,allyIds:speciesChallengeSelectedAllies(runState),joinedAllyIds:[...(runState.joinedAllyIds||[]),entryId] },
    joinedAllyId:entryId,
  };
};
// WAVEクリア時の回復対象判定は供モン加入の成否から独立させる。
// STEP2Cでは実バトルへ接続せず、この結果をデバッグ画面にだけ表示する。
const simulateSpeciesChallengeJoinWave = (runState,entryId=null) => {
  const remaining=speciesChallengeUnjoinedAllies(runState);
  const result=entryId===null
    ? { state:runState,joinedAllyId:null }
    : joinSpeciesChallengeAlly(runState,entryId);
  return { ...result,hadJoinCandidates:remaining.length>0,gutsRecoveryRequired:true };
};
const SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT = 5;
// ★タクティクスの種族チャレンジは Expert から条件を付ける(4 = Hard まで最初から)。
//   クラシックの種族チャレンジは 5 のまま据え置き＝いま遊んでいる人の解放状況を変えない
//   (2026-09-21 ユーザー指示「エキスパート以上は解放条件ありにしたい / クラシックは据え置き」)
const TACTICS_SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT = TACTICS_DIFFICULTY_INITIAL_UNLOCK_COUNT;
const speciesChallengeInitialUnlockCountOf = (mode) => (typeof isTacticsMode === 'function' && isTacticsMode(mode)
  ? TACTICS_SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT : SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT);
// keptOpenIds … 段を間に足す前に開いていた段(2026-11-04 EREBUS を足したときの COCYTUS。cocytusKeptOpenIdsFor)。前の段のクリアが無くても開いたまま
const isSpeciesChallengeDifficultyUnlocked = (difficultyId, clearedDifficultyIds=[], initialUnlockCount=SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT, keptOpenIds=[]) => {
  const index=SPECIES_CHALLENGE_DIFFICULTY_IDS.indexOf(difficultyId);
  if(index<0)return false;
  if(Array.isArray(keptOpenIds)&&keptOpenIds.includes(difficultyId))return true;
  const initial=Number.isFinite(initialUnlockCount)?initialUnlockCount:SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT;
  if(index<initial)return true;
  const cleared=new Set(Array.isArray(clearedDifficultyIds)?clearedDifficultyIds:[]);
  return cleared.has(SPECIES_CHALLENGE_DIFFICULTY_IDS[index-1]);
};
const SPECIES_CHALLENGE_FIRST_CLEAR_REWARDS = Object.freeze({
  Beginner:1, Easy:2, Normal:3, Hard:4, Expert:5, Master:6, GrandMaster:8,
  Hell:10, Legend:12, EXTREME:15, NIGHTMARE:20, CHAOS:25, ULTIMATE:30, INFINITY:40,
  GOD:60, RAGNAROK:80, HELHEIM:100, ETERNAL:120, INFERNO:140, EREBUS:150, ACHERON:155, COCYTUS:160,
});
const speciesChallengeFirstClearReward = (difficultyId) =>
  Object.prototype.hasOwnProperty.call(SPECIES_CHALLENGE_FIRST_CLEAR_REWARDS,difficultyId)
    ? SPECIES_CHALLENGE_FIRST_CLEAR_REWARDS[difficultyId]
    : 0;
const speciesChallengeRewardPendingKey = (speciesId,difficultyId) => `${speciesId}:${difficultyId}`;
// クリアと初回報酬の最終形を作る純粋処理。pendingのtargetCountは「加算値」ではなく
// 絶対所持数なので、保存途中から何度やり直しても同じ所持数へ収束する。
const finalizeSpeciesChallengeClearReward = ({ progress,ownedItems,speciesId,difficultyId }={}) => {
  const currentProgress=normalizeSpeciesChallengeProgress(progress);
  const currentItems=ownedItems && typeof ownedItems==='object' && !Array.isArray(ownedItems) ? ownedItems : {};
  const rewardAmount=speciesChallengeFirstClearReward(difficultyId);
  const itemId=speciesTranscendFruitItemId(speciesId);
  if(!itemId || rewardAmount<=0){
    // 報酬が無い組み合わせでも「クリアした」ことは必ず残す(次の難易度の解放に使うため)
    return { nextProgress:markSpeciesChallengeCleared(currentProgress,speciesId,difficultyId),nextOwnedItems:currentItems,rewardGranted:false,rewardAmount:0 };
  }
  const clearedProgress=markSpeciesChallengeCleared(currentProgress,speciesId,difficultyId);
  const pendingKey=speciesChallengeRewardPendingKey(speciesId,difficultyId);
  if(isSpeciesChallengeFirstRewardClaimed(clearedProgress,speciesId,difficultyId)){
    delete clearedProgress.pendingRewards[pendingKey];
    return { nextProgress:clearedProgress,nextOwnedItems:currentItems,rewardGranted:false,rewardAmount:0 };
  }
  const savedPending=clearedProgress.pendingRewards[pendingKey];
  const pending=savedPending && savedPending.itemId===itemId && savedPending.rewardAmount===rewardAmount
    ? savedPending
    : { speciesId,difficultyId,itemId,rewardAmount,targetCount:ownedItemCount(currentItems,itemId)+rewardAmount };
  const nextOwnedItems={ ...currentItems,[itemId]:Math.max(ownedItemCount(currentItems,itemId),pending.targetCount) };
  const nextProgress=markSpeciesChallengeFirstRewardClaimed(clearedProgress,speciesId,difficultyId);
  delete nextProgress.pendingRewards[pendingKey];
  return { nextProgress,nextOwnedItems,rewardGranted:true,rewardAmount };
};
// 2キーを一括保存できないlocal storageでも安全にする4段階確定。
// pendingを先に残し、実はtargetCountまで、claimed後にpendingを消す。
const persistSpeciesChallengeClearRewardTransaction = async ({ progress,ownedItems,speciesId,difficultyId,storeSet,storeGet,record=null,progressKey=SPECIES_CHALLENGE_PROGRESS_KEY }={}) => {
  const savedProgress=await storeGet(progressKey,progress,false);
  const savedItems=await storeGet('mh_owned_items',ownedItems,false);
  let currentProgress=normalizeSpeciesChallengeProgress(savedProgress);
  const currentItems=savedItems && typeof savedItems==='object' && !Array.isArray(savedItems) ? savedItems : {};
  // 自己記録(種族×難易度)は初回かどうかに関係なくクリアのたびに更新する。
  // 報酬の確定より先へ置き、報酬が無い難易度でも記録だけは必ず残す。
  // clears を二重に増やさないよう、呼び出し側は1ランにつき1回だけ呼ぶこと。
  if(record){
    currentProgress=updateSpeciesChallengeRecord(currentProgress,speciesId,difficultyId,record);
    await storeSet(progressKey,currentProgress,false);
  }
  const rewardAmount=speciesChallengeFirstClearReward(difficultyId);
  const itemId=speciesTranscendFruitItemId(speciesId);
  if(!itemId || rewardAmount<=0){
    // 報酬が無くてもクリア済みは保存する。ここを保存し忘れると次の難易度が解放されない
    const result=finalizeSpeciesChallengeClearReward({progress:currentProgress,ownedItems:currentItems,speciesId,difficultyId});
    await storeSet(progressKey,result.nextProgress,false);
    return result;
  }
  const pendingKey=speciesChallengeRewardPendingKey(speciesId,difficultyId);
  if(isSpeciesChallengeFirstRewardClaimed(currentProgress,speciesId,difficultyId)){
    const result=finalizeSpeciesChallengeClearReward({progress:currentProgress,ownedItems:currentItems,speciesId,difficultyId});
    if(currentProgress.pendingRewards[pendingKey])await storeSet(progressKey,result.nextProgress,false);
    return result;
  }
  const savedPending=currentProgress.pendingRewards[pendingKey];
  const pending=savedPending && savedPending.itemId===itemId && savedPending.rewardAmount===rewardAmount
    ? savedPending
    : { speciesId,difficultyId,itemId,rewardAmount,targetCount:ownedItemCount(currentItems,itemId)+rewardAmount };
  const pendingProgress=markSpeciesChallengeCleared(currentProgress,speciesId,difficultyId);
  pendingProgress.pendingRewards[pendingKey]=pending;
  await storeSet(progressKey,pendingProgress,false);
  const latestItems=await storeGet('mh_owned_items',currentItems,false);
  const safeLatestItems=latestItems && typeof latestItems==='object' && !Array.isArray(latestItems)?latestItems:currentItems;
  const nextOwnedItems={ ...safeLatestItems,[itemId]:Math.max(ownedItemCount(safeLatestItems,itemId),pending.targetCount) };
  await storeSet('mh_owned_items',nextOwnedItems,false);
  const claimedProgress=markSpeciesChallengeFirstRewardClaimed(pendingProgress,speciesId,difficultyId);
  await storeSet(progressKey,claimedProgress,false);
  const nextProgress=normalizeSpeciesChallengeProgress(claimedProgress);
  delete nextProgress.pendingRewards[pendingKey];
  await storeSet(progressKey,nextProgress,false);
  return { nextProgress,nextOwnedItems,rewardGranted:true,rewardAmount };
};
// 同一タブ内の別クリアが同時に走ってprogressを上書きし合わないよう、保存処理は直列化する。
// 1件が保存エラーになっても後続の復旧処理を止めない。
let speciesChallengeRewardPersistenceQueue=Promise.resolve();
const persistSpeciesChallengeClearReward = (args={}) => {
  const task=speciesChallengeRewardPersistenceQueue.then(()=>persistSpeciesChallengeClearRewardTransaction(args));
  speciesChallengeRewardPersistenceQueue=task.catch(()=>{});
  return task;
};
const EXTREME_SETTING = EXTREME_DIFFICULTIES[0];
const NIGHTMARE_SETTING = EXTREME_DIFFICULTIES[1];
const CHAOS_SETTING = EXTREME_DIFFICULTIES[2];
// 正式プレイとデバッグ戦で同じ定義を参照し、数値と特殊ルールを二重管理しない。
const ULTIMATE_SETTING = EXTREME_DIFFICULTIES[3];
const INFINITY_SETTING = EXTREME_DIFFICULTIES[4];
// GODは極限チャレンジの正式な最上位難易度。バトルデバッグも同じ定義を参照する。
const GOD_SETTING = Object.freeze({ id:'GOD', label:'GOD', japanese:'ゴッド', available:true, debugAvailable:true, power:100, score:20, xp:60, gold:40, psyche:100, waveCount:10, unlockRequirement:'INFINITY', rankingId:'ExtremeGOD', recordId:'GOD', description:'神威が2WAVEごとに上昇し、既存の極限統合ルールが段階的に苛烈になる最上位難易度。', cardDescription:'2WAVEごとに神威が上昇。累計ターン圧と20ターンごとの距離の弱体（DISTANCE BREAK）を受ける。', specialRules:Object.freeze({ assistCardEffect:0.5, positiveModifier:0.5, negativeModifier:2.0, distanceEnhancement:0.5, gutsCost:1.5, enemyTurnRate:0.0075, allyJoinPenaltyRate:0.0075, minimumAllyJoinBonus:0.10, damageTurnRate:0.0125, minimumDamageDealt:0.25, awakeningPenaltyRate:0.0075, awakeningZeroTurns:20, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:20, damageDealtPerLevel:0.5, safeDistanceCount:1, persistsForRun:true }) }) });
// RAGNAROKはGODの次の極限難易度。黄昏が2WAVEごとに深まり、W5とW10のボスは倒しても起き上がる。
// 「不死(revival)」は数値ではなく形のあるルールなので、他の倍率と同じく specialRules へ持たせ、
// バトル側は難易度名ではなく「そのルールを持っているか」だけを見る(難易度を足しても分岐が増えない)。
const RAGNAROK_SETTING = Object.freeze({ id:'RAGNAROK', label:'RAGNAROK', japanese:'ラグナロク', available:true, debugAvailable:true, power:200, score:20, xp:80, gold:60, psyche:130, waveCount:10, unlockRequirement:'GOD', rankingId:'ExtremeRAGNAROK', recordId:'RAGNAROK', description:'黄昏が2WAVEごとに深まり、WAVE5とWAVE10のボスは倒しても起き上がる、極限チャレンジの最終難易度。', cardDescription:'2WAVEごとに黄昏が深まる。ボスは死者の再起で蘇り、15ターンごとの距離の弱体（DISTANCE BREAK）に安全距離はない。', specialRules:Object.freeze({ assistCardEffect:0.35, positiveModifier:0.35, negativeModifier:2.5, distanceEnhancement:0.35, gutsCost:1.75, enemyTurnRate:0.01, allyJoinPenaltyRate:0.01, minimumAllyJoinBonus:0.05, damageTurnRate:0.015, minimumDamageDealt:0.20, awakeningPenaltyRate:0.0075, awakeningZeroTurns:15, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:15, damageDealtPerLevel:0.5, safeDistanceCount:0, persistsForRun:true }), revival:Object.freeze({ waves:Object.freeze({ 5:1, 10:2 }), hpRate:0.5, atkBoostPerRevival:0.5 }) }) });
// HELHEIMはRAGNAROKの次の極限難易度。ボス復活がW3/W5/W7/W9/W10へ広がり、冥府が味方の最大ライフを削る。
// 距離強化はWAVEごとに薄れ(W1=10%→W10=1%)、敵のライフは全員10倍。W9のデュラハンは専用の上乗せを受ける。
// 敵ごとの上乗せは「ライフ倍率(lifeRate)」と「敵ごとの補正(byEnemy)」を specialRules に持たせ、
// 敵生成側は難易度名ではなく extremeEnemyStatAdjust だけを見る。
const HELHEIM_SETTING = Object.freeze({ id:'HELHEIM', label:'HELHEIM', japanese:'ヘルヘイム', available:true, debugAvailable:true, power:230, score:20, xp:100, gold:80, psyche:160, waveCount:10, unlockRequirement:'RAGNAROK', rankingId:'ExtremeHELHEIM', recordId:'HELHEIM', description:'冥府が2WAVEごとに深まり、味方の最大ライフが削れていく。ボスは何度でも起き上がり、距離強化もWAVEごとに薄れていく、極限チャレンジの最奥の難易度。', cardDescription:'2WAVEごとに冥府が深まる。敵のライフは10倍で、距離強化はWAVEごとに薄れ、ボスは何度も蘇る。', specialRules:Object.freeze({ assistCardEffect:0.30, positiveModifier:0.30, negativeModifier:3.0, distanceEnhancement:0.10, gutsCost:2.0, enemyTurnRate:0.0125, allyJoinPenaltyRate:0.0125, minimumAllyJoinBonus:0.03, damageTurnRate:0.0175, minimumDamageDealt:0.15, awakeningPenaltyRate:0.01, awakeningZeroTurns:12, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:12, damageDealtPerLevel:0.5, safeDistanceCount:0, persistsForRun:true }), revival:Object.freeze({ waves:Object.freeze({ 3:1, 5:2, 7:2, 9:1, 10:4 }), hpRate:0.5, atkBoostPerRevival:0.6 }), enemyAdjust:Object.freeze({ lifeRate:10, byEnemy:Object.freeze({ Durahan:Object.freeze({ lifeRate:1.3, atkRate:1.3 }) }) }) }) });
// ETERNALはHELHEIMの次の極限難易度(2026-10-29 社長の決定)。冥府・ボス復活・敵ライフ10倍・デュラハンの上乗せはHELHEIMのまま引き継ぎ、
// 「シールド」(WAVEの始めに敵が最大ライフ50%の盾をまとう。シールドに当てた分は距離適性ボーナスに数えない)と
// 「貫き」(敵の攻撃の30%〜50%が丈夫さを無視する)を足す。試合を長引かせ、丈夫さの効きすぎを抑えるためのルール。
// 与ダメ低下は合計ターンで数えるまま(最低10%)。敵の強さは300(2026-10-29 社長の指示「強度は300にして」。最初の案は今のHELHEIMクリア編成の約2倍の火力が届く目安の220だった)
const ETERNAL_SETTING = Object.freeze({ id:'ETERNAL', label:'ETERNAL', japanese:'エターナル', available:true, debugAvailable:true, power:300, score:20, xp:120, gold:100, psyche:190, waveCount:10, unlockRequirement:'HELHEIM', rankingId:'ExtremeETERNAL', recordId:'ETERNAL', description:'冥府の上に、敵がシールドをまとい、攻撃の一部が丈夫さを貫いてくる。戦いは長く続き、ターンとともに重くなる、極限チャレンジの最奥の難易度。', cardDescription:'WAVEの始めに敵が最大ライフ50%のシールドをまとい、攻撃の30〜50%が丈夫さを貫く。冥府・ボス復活・敵ライフ10倍はヘルヘイムのまま。', specialRules:Object.freeze({ assistCardEffect:0.30, positiveModifier:0.30, negativeModifier:3.0, distanceEnhancement:0.10, gutsCost:2.0, enemyTurnRate:0.0125, allyJoinPenaltyRate:0.0125, minimumAllyJoinBonus:0.03, damageTurnRate:0.0175, minimumDamageDealt:0.15, awakeningPenaltyRate:0.01, awakeningZeroTurns:12, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:12, damageDealtPerLevel:0.5, safeDistanceCount:0, persistsForRun:true }), revival:Object.freeze({ waves:Object.freeze({ 3:1, 5:2, 7:2, 9:1, 10:4 }), hpRate:0.5, atkBoostPerRevival:0.6 }), enemyAdjust:Object.freeze({ lifeRate:10, byEnemy:Object.freeze({ Durahan:Object.freeze({ lifeRate:1.3, atkRate:1.3 }) }) }) }) });
// INFERNOはETERNALの次の極限難易度(2026-10-31 社長の決定)。冥府・ふつうのWAVEのシールド・貫き・敵ライフ10倍・デュラハンの上乗せはETERNALのまま。
// ボスは起き上がらない(revival なし)。かわりにボスのWAVEは何枚ものシールド(層)をまとって出てくる。層の決まりは infernoStageRules
const INFERNO_SETTING = Object.freeze({ id:'INFERNO', label:'INFERNO', japanese:'インフェルノ', tab:'underworld', available:true, debugAvailable:true, power:400, score:20, xp:140, gold:120, psyche:220, waveCount:10, unlockRequirement:'ETERNAL', rankingId:'ExtremeINFERNO', recordId:'INFERNO', description:'ボスは起き上がらないかわりに、何枚ものシールドをまとって現れる。1枚割るごとにボスは強くなり、最後は必殺技が連撃になる、極限チャレンジの最奥の難易度。', cardDescription:'ボスは3〜5枚のシールドをまとい、割るたびに攻撃が上がる。デュラハンとムーは必殺技が連撃に。冥府・シールド・貫き・敵ライフ10倍はエターナルのまま。', specialRules:Object.freeze({ assistCardEffect:0.30, positiveModifier:0.30, negativeModifier:3.0, distanceEnhancement:0.10, gutsCost:2.0, enemyTurnRate:0.0125, allyJoinPenaltyRate:0.0125, minimumAllyJoinBonus:0.03, damageTurnRate:0.0175, minimumDamageDealt:0.15, awakeningPenaltyRate:0.01, awakeningZeroTurns:12, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:12, damageDealtPerLevel:0.5, safeDistanceCount:0, persistsForRun:true }), enemyAdjust:Object.freeze({ lifeRate:10, byEnemy:Object.freeze({ Durahan:Object.freeze({ lifeRate:1.3, atkRate:1.3 }) }) }) }) });
// EREBUS(エレボス・冥界の闇。2026-11-04 社長が名前を決定)は INFERNO と COCYTUS のあいだの段(2026-11-04 社長の決定「最新とその下の中間ぐらい」)。
//   固さは INFERNO の約6倍(掛け算の中間)。強度450・敵ライフ15倍。層のシールドの枚数は COCYTUS と同じ(どの敵も W1・2 4枚 / W3〜10 5枚)で、
//   1枚目は最大ライフの1.8倍(デュラハン2.6倍・ムー3.0倍)。割るたびの攻撃はふつう+20%・ボス+30%。蘇りはムーだけ1回(全回復・最大ライフ1.5倍)。
const EREBUS_SETTING = Object.freeze({ id:'EREBUS', label:'EREBUS', japanese:'エレボス', tab:'underworld', available:true, debugAvailable:true, power:450, score:20, xp:150, gold:130, psyche:235, waveCount:10, unlockRequirement:'INFERNO', rankingId:'ExtremeEREBUS', recordId:'EREBUS', description:'どの敵も何枚ものシールドをまとって現れる。1枚割るごとに敵は強くなり、ムーは倒しても大きくなって1回蘇る、インフェルノとコキュートスのあいだの難易度。', cardDescription:'どの敵も4〜5枚のシールドをまとい、割るたびに攻撃が上がる。ムーは1回、全回復して大きくなって蘇る。冥府・貫きはインフェルノのまま。', specialRules:Object.freeze({ assistCardEffect:0.30, positiveModifier:0.30, negativeModifier:3.0, distanceEnhancement:0.10, gutsCost:2.0, enemyTurnRate:0.0125, allyJoinPenaltyRate:0.0125, minimumAllyJoinBonus:0.03, damageTurnRate:0.0175, minimumDamageDealt:0.15, awakeningPenaltyRate:0.01, awakeningZeroTurns:12, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:12, damageDealtPerLevel:0.5, safeDistanceCount:0, persistsForRun:true }), revival:Object.freeze({ waves:Object.freeze({ 10:1 }), hpRate:1, maxHpRatePerRevival:1.5, atkStepsWithLayers:true, reveal:Object.freeze({ 10:Object.freeze([Object.freeze({ stage:'moo1', name:'常闇の再起', desc:'ライフ全回復・最大ライフ1.5倍で復活' })]) }) }), enemyAdjust:Object.freeze({ lifeRate:15, byEnemy:Object.freeze({ Durahan:Object.freeze({ lifeRate:1.3, atkRate:1.3 }) }) }) }) });
// ACHERON(アケロン・冥界の悲嘆の川。COCYTUS はこの川へ流れ込む)は EREBUS と COCYTUS のあいだの段(2026-12-06 社長の決定)。
//   社長「今の強さ(COCYTUS)のまま、ウェーブ1と2のシールドを2枚減らしてみて」。強度・敵ライフ50倍・1枚目の厚さ・蘇り・攻撃の上がり方は COCYTUS と同じで、
//   層のシールドの枚数だけ W1・W2 が 4枚→2枚(acheronStageRules)。ごほうびは EREBUS と COCYTUS のあいだ。
const ACHERON_SETTING = Object.freeze({ id:'ACHERON', label:'ACHERON', japanese:'アケロン', tab:'underworld', available:true, debugAvailable:true, power:500, score:20, xp:155, gold:135, psyche:242, waveCount:10, unlockRequirement:'EREBUS', rankingId:'ExtremeACHERON', recordId:'ACHERON', description:'どの敵も厚いシールドをまとって現れる。WAVE1・2はシールドが2枚と少なく、そこから先はコキュートスと同じ。デュラハンとムーは倒しても大きくなって蘇る、エレボスとコキュートスのあいだの難易度。', cardDescription:'WAVE1・2の敵はシールド2枚、そこから先は4〜5枚の厚いシールド。割るたびに攻撃が上がり、デュラハンは1回・ムーは2回蘇る。そのほかはコキュートスと同じ。', specialRules:Object.freeze({ assistCardEffect:0.30, positiveModifier:0.30, negativeModifier:3.0, distanceEnhancement:0.10, gutsCost:2.0, enemyTurnRate:0.0125, allyJoinPenaltyRate:0.0125, minimumAllyJoinBonus:0.03, damageTurnRate:0.0175, minimumDamageDealt:0.15, awakeningPenaltyRate:0.01, awakeningZeroTurns:12, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:12, damageDealtPerLevel:0.5, safeDistanceCount:0, persistsForRun:true }), revival:Object.freeze({ waves:Object.freeze({ 9:1, 10:2 }), hpRate:1, maxHpRatePerRevival:1.5, atkStepsWithLayers:true, reveal:Object.freeze({ 9:Object.freeze([Object.freeze({ stage:'durahan', name:'悲嘆の再起', desc:'ライフ全回復・最大ライフ1.5倍で復活' })]), 10:Object.freeze([Object.freeze({ stage:'moo1', name:'悲嘆の再起', desc:'ライフ全回復・最大ライフ1.5倍で復活' }),Object.freeze({ stage:'moo2', name:'悲嘆の再起', desc:'ライフ全回復・最大ライフ2.25倍で復活' })]) }) }), enemyAdjust:Object.freeze({ lifeRate:50, byEnemy:Object.freeze({ Durahan:Object.freeze({ lifeRate:1.3, atkRate:1.3 }) }) }) }) });
// COCYTUSはINFERNOの次の極限難易度(2026-11-01 社長の決定)。冥府・貫き・デュラハンの上乗せはINFERNOのまま。
// 敵のライフの上乗せは 10倍→50倍(2026-11-01 社長「ライフをさらに5倍ぐらいに」。1枚目は最大ライフ×3.0/3.8/4.4 のままなのでシールドも同じだけ厚くなる)。
// デュラハンは1回・ムーは2回、本体を倒すと全回復+最大ライフ1.5倍(掛け算)で蘇る(シールドは張り直さない)。蘇るたびに攻撃も+20%(層1枚ぶんと同じ)。
// ふつうの敵も層のシールドをまとい(WAVEのはじめの50%は層に置き換え)、層は厚く・枚数は多い。層の決まりは cocytusStageRules
const COCYTUS_SETTING = Object.freeze({ id:'COCYTUS', label:'COCYTUS', japanese:'コキュートス', tab:'underworld', available:true, debugAvailable:true, power:500, score:20, xp:160, gold:140, psyche:250, waveCount:10, unlockRequirement:'ACHERON', rankingId:'ExtremeCOCYTUS', recordId:'COCYTUS', description:'どの敵も何枚もの厚いシールドをまとって現れる。1枚割るごとに敵は強くなり、デュラハンとムーは倒しても大きくなって蘇る、極限チャレンジの最奥の難易度。', cardDescription:'どの敵も4〜5枚の厚いシールドをまとい、割るたびに攻撃が上がる。デュラハンは1回・ムーは2回、全回復して大きくなって蘇る。冥府・貫きはインフェルノのまま、敵ライフは50倍になる。', specialRules:Object.freeze({ assistCardEffect:0.30, positiveModifier:0.30, negativeModifier:3.0, distanceEnhancement:0.10, gutsCost:2.0, enemyTurnRate:0.0125, allyJoinPenaltyRate:0.0125, minimumAllyJoinBonus:0.03, damageTurnRate:0.0175, minimumDamageDealt:0.15, awakeningPenaltyRate:0.01, awakeningZeroTurns:12, awakeningPenaltyExcludes:Object.freeze(['distance']), distanceBreak:Object.freeze({ interval:12, damageDealtPerLevel:0.5, safeDistanceCount:0, persistsForRun:true }), revival:Object.freeze({ waves:Object.freeze({ 9:1, 10:2 }), hpRate:1, maxHpRatePerRevival:1.5, atkStepsWithLayers:true, reveal:Object.freeze({ 9:Object.freeze([Object.freeze({ stage:'durahan', name:'凍土の再起', desc:'ライフ全回復・最大ライフ1.5倍で復活' })]), 10:Object.freeze([Object.freeze({ stage:'moo1', name:'凍土の再起', desc:'ライフ全回復・最大ライフ1.5倍で復活' }),Object.freeze({ stage:'moo2', name:'凍土の再起', desc:'ライフ全回復・最大ライフ2.25倍で復活' })]) }) }), enemyAdjust:Object.freeze({ lifeRate:50, byEnemy:Object.freeze({ Durahan:Object.freeze({ lifeRate:1.3, atkRate:1.3 }) }) }) }) });
const ALL_EXTREME_DIFFICULTIES = Object.freeze([...EXTREME_DIFFICULTIES,GOD_SETTING,RAGNAROK_SETTING,HELHEIM_SETTING,ETERNAL_SETTING,INFERNO_SETTING,EREBUS_SETTING,ACHERON_SETTING,COCYTUS_SETTING]);
// 極限チャレンジの難易度カラー。カード構造は共通のまま、上位ほど発光を少しずつ強める。
// 常時アニメーションは使わず、iPhone縦画面でも視認性と軽さを優先する。
const EXTREME_DIFFICULTY_THEMES = Object.freeze({
  EXTREME:Object.freeze({accent:'#f0abfc',rgb:'232,121,249',background:'linear-gradient(180deg,#34133f,#160d2b)',action:'linear-gradient(135deg,#a21caf,#d946ef)',actionText:'#ffffff',glow:0.26,titleGlow:0.40,actionGlow:0.24,shadowBlur:28}),
  NIGHTMARE:Object.freeze({accent:'#c4b5fd',rgb:'139,92,246',background:'linear-gradient(180deg,#25143f,#110b26)',action:'linear-gradient(135deg,#6d28d9,#8b5cf6)',actionText:'#ffffff',glow:0.30,titleGlow:0.44,actionGlow:0.28,shadowBlur:30}),
  CHAOS:Object.freeze({accent:'#fda4af',rgb:'244,63,94',background:'linear-gradient(180deg,#3d111f,#1d0a13)',action:'linear-gradient(135deg,#be123c,#f43f5e)',actionText:'#ffffff',glow:0.34,titleGlow:0.48,actionGlow:0.32,shadowBlur:32}),
  ULTIMATE:Object.freeze({accent:'#fdba74',rgb:'249,115,22',background:'linear-gradient(180deg,#3b1a0a,#1e0d08)',action:'linear-gradient(135deg,#c2410c,#f97316)',actionText:'#ffffff',glow:0.38,titleGlow:0.52,actionGlow:0.36,shadowBlur:34}),
  INFINITY:Object.freeze({accent:'#93c5fd',rgb:'59,130,246',background:'linear-gradient(180deg,#11224d,#09112c)',action:'linear-gradient(135deg,#1d4ed8,#3b82f6)',actionText:'#ffffff',glow:0.42,titleGlow:0.56,actionGlow:0.40,shadowBlur:36}),
  GOD:Object.freeze({accent:'#fde68a',rgb:'245,158,11',background:'linear-gradient(180deg,#3b2b08,#181106)',action:'linear-gradient(135deg,#a16207,#f59e0b)',actionText:'#1c1917',glow:0.48,titleGlow:0.66,actionGlow:0.48,shadowBlur:40}),
  // 金(GOD)の上は、白銀へ蒼氷(ラグナロク前の大いなる冬)の輝きを乗せる。
  // ★灰色にしないこと。未解放カードの背景は rgba(rgb,.10) を濃紺(#0d142b)へ重ねた色なので、
  //   彩度の低いスレートを使うと「選べないカード」と見分けがつかなくなる(実際にそうなって直した)。
  //   枠と文字は明るい氷色、ボタンは明→明のグラデーションにして、暗いカードの上で光って見せる
  RAGNAROK:Object.freeze({accent:'#a5f3fc',rgb:'34,211,238',background:'linear-gradient(180deg,#0d3b4f,#02101a)',action:'linear-gradient(135deg,#22d3ee,#a5f3fc)',actionText:'#083344',glow:0.60,titleGlow:0.84,actionGlow:0.60,shadowBlur:48}),
  // 氷(ラグナロク)の先は、死者の国の冥い燐光の緑。ほかの極限(紫・赤・橙・青・金・氷)と色がかぶらない。
  // 未解放カードと見分けがつくよう、枠と文字は明るい色にする
  HELHEIM:Object.freeze({accent:'#bef264',rgb:'132,204,22',background:'linear-gradient(180deg,#1c3a0a,#07140a)',action:'linear-gradient(135deg,#65a30d,#bef264)',actionText:'#1a2e05',glow:0.66,titleGlow:0.90,actionGlow:0.66,shadowBlur:52}),
  // 冥府(緑)の先は、終わらない時を思わせる明るい桃紫。ほかの極限(紫・赤・橙・青・金・氷・緑)とかぶらない
  ETERNAL:Object.freeze({accent:'#f9a8d4',rgb:'236,72,153',background:'linear-gradient(180deg,#3b0a2a,#12030d)',action:'linear-gradient(135deg,#db2777,#f9a8d4)',actionText:'#3b0a2a',glow:0.70,titleGlow:0.94,actionGlow:0.70,shadowBlur:56}),
  INFERNO:Object.freeze({accent:'#fb923c',rgb:'249,115,22',background:'linear-gradient(180deg,#431407,#120502)',action:'linear-gradient(135deg,#ea580c,#fdba74)',actionText:'#431407',glow:0.74,titleGlow:0.96,actionGlow:0.74,shadowBlur:60}),
  EREBUS:Object.freeze({accent:'#f9a8d4',rgb:'236,72,153',background:'linear-gradient(180deg,#4a044e,#0b0418)',action:'linear-gradient(135deg,#be185d,#fbcfe8)',actionText:'#4a044e',glow:0.76,titleGlow:0.97,actionGlow:0.76,shadowBlur:62}),
  // ACHERON は冥界の川の藍(EREBUS の赤紫と COCYTUS の水色のあいだ・2026-12-06)
  ACHERON:Object.freeze({accent:'#a5b4fc',rgb:'99,102,241',background:'linear-gradient(180deg,#1e1b4b,#030712)',action:'linear-gradient(135deg,#4338ca,#e0e7ff)',actionText:'#1e1b4b',glow:0.77,titleGlow:0.975,actionGlow:0.77,shadowBlur:63}),
  COCYTUS:Object.freeze({accent:'#a5f3fc',rgb:'103,232,249',background:'linear-gradient(180deg,#082f49,#020617)',action:'linear-gradient(135deg,#0891b2,#e0f2fe)',actionText:'#082f49',glow:0.78,titleGlow:0.98,actionGlow:0.78,shadowBlur:64}),
});
const extremeDifficultyTheme = (difficultyId) => EXTREME_DIFFICULTY_THEMES[difficultyId] || EXTREME_DIFFICULTY_THEMES.EXTREME;
const PUBLIC_EXTREME_DIFFICULTIES = Object.freeze(ALL_EXTREME_DIFFICULTIES.filter(setting=>setting.available));
// ===== プロモード(クラシックのプロ・タクティクスのプロ)で入る、裏のクイック周回ぶん(2026-11-10 社長の表) =====
// 10WAVE を完走したときの周回数。Hard より下(Beginner・Easy・Normal)は表に入れず、完走の数は今までの式(10-core.jsx の proRunQuickLoops)の10WAVE完走(1・2・5周)。途中は表の難易度と同じ形。
// 本体(60-app.jsx の awardProRunQuickLoops)もヘルプの表(20-market-notices-help.jsx の proQuickLoops)も、proQuickLoopsFor だけを読む(数を書き写さない)
const PRO_CLEAR_QUICK_LOOPS = Object.freeze({ Hard:10, Expert:50, Master:100, GrandMaster:150, Hell:200, Legend:300 });
// 極限(タクティクスのプロで遊べる)。EXTREME は 500。その上は ALL_EXTREME_DIFFICULTIES の並び順に 1段ごとに +200(NIGHTMARE 700・CHAOS 900…)。
// ★EXTREME より上の数は、社長の「とりあえず仮に」(2026-11-10)。決まったらここだけを直す
const PRO_CLEAR_QUICK_LOOPS_EXTREME = 500;
const PRO_CLEAR_QUICK_LOOPS_EXTREME_STEP = 200;
const PRO_QUICK_LOOP_WAVES = 10;
const PRO_QUICK_LOOP_PARTIAL_DIVISOR = 135;
// 負けて途中で終わったときは、後ろのWAVEほど重く数える(WAVE n の重みは n)。
// 2026-11-10 社長「クリアだけは劇的に高くしないと報酬美味しすぎる」: 途中で負けたときを減らし、WAVE9 で負けてもクリアの3分の1(45/135)にする。
// 周回 = 切り捨て(完走の周回 × 進んだWAVEの重みの合計 ÷ 135)。1WAVE以上なら最低1周。完走(10WAVE)は表のまま。
//   ★小数で掛けると 99.999… で1つ減ることがあるので、整数の「完走の周回 × 重みの合計」を先に出してから 135 で割る
//   例: Legend 2/6/13/22/33/46/62/80/100 → 完走 300 / Hell 1/4/8/14/22/31/41/53/66 → 完走 200
const proQuickLoopWeight = (waves) => (waves * (waves + 1)) / 2;
// difficulty … いまの難易度(DIFFICULTY_SETTINGS のキー。タクティクスでは極限のidのこともある)。extremeId … 極限で遊んでいるときの極限のid
const proQuickLoopsFor = (wavesCleared, difficulty, extremeId = null) => {
  const waves = Math.max(0, Math.min(PRO_QUICK_LOOP_WAVES, Math.trunc(Number(wavesCleared) || 0)));
  if (waves <= 0) return 0;
  const exId = extremeId || (ALL_EXTREME_DIFFICULTIES.some(setting => setting.id === difficulty) ? difficulty : null);
  const exIndex = exId ? ALL_EXTREME_DIFFICULTIES.findIndex(setting => setting.id === exId) : -1;
  const full = exIndex >= 0
    ? PRO_CLEAR_QUICK_LOOPS_EXTREME + PRO_CLEAR_QUICK_LOOPS_EXTREME_STEP * exIndex
    : Number(PRO_CLEAR_QUICK_LOOPS[difficulty]) || 0;
  // 表に無い難易度(Beginner・Easy・Normal)は、今までの式の10WAVE完走(1・2・5周)を完走の数とみなし、途中は表の難易度と同じ形にそろえる
  //   (2026-11-10 社長。今までの式のまま途中を数えると、4〜9WAVE で Normal が Hard より多くなっていた)
  const goal = full > 0 ? full : proRunQuickLoops(PRO_QUICK_LOOP_WAVES, DIFFICULTY_SETTINGS[difficulty]?.power);
  if (!(goal > 0)) return 0;
  if (waves >= PRO_QUICK_LOOP_WAVES) return goal;
  return Math.max(1, Math.floor((goal * proQuickLoopWeight(waves)) / PRO_QUICK_LOOP_PARTIAL_DIVISOR));
};
// 冥界チャレンジ(2026-11-01 社長の決定)。INFERNO・COCYTUS は難易度選びのタブだけ「冥界」へ移す。
// ★難易度の名前・極限の一覧(ALL_EXTREME_DIFFICULTIES)の並び・保存キー(mh_extreme_hs_/clears_<id>)・ランキングの枠(Extreme<id>)は変えない。
//   表示の分け方だけを、設定の tab:'underworld' の印で決める
const UNDERWORLD_TAB_ID = 'underworld';
const isUnderworldDifficultyId = (difficultyId) => extremeRuleSetting(difficultyId)?.tab === UNDERWORLD_TAB_ID;
// 極限タブに出す難易度(EXTREME〜ETERNAL の9つ)。極限の「全部クリア」を数えるときもこの9つ(2026-11-01 社長)
const PUBLIC_EXTREME_TAB_DIFFICULTIES = Object.freeze(PUBLIC_EXTREME_DIFFICULTIES.filter(setting=>setting.tab!==UNDERWORLD_TAB_ID));
// 冥界タブに出す難易度(INFERNO・COCYTUS)
const PUBLIC_UNDERWORLD_DIFFICULTIES = Object.freeze(PUBLIC_EXTREME_DIFFICULTIES.filter(setting=>setting.tab===UNDERWORLD_TAB_ID));
// 2WAVEごとに1段上がる段階(Lv1〜5)。GODの「神威」もRAGNAROKの「黄昏」も刻み方は同じで、
// 段ごとに何を締めるかだけが違う。刻み方をここへ1つだけ置き、難易度側は中身の表だけを持つ。
const extremeWaveStageLevel = (waveNumber) => Math.max(1,Math.min(5,Math.floor((Math.max(1,Number(waveNumber)||1)-1)/2)+1));
const godDivinityLevel = (waveNumber) => extremeWaveStageLevel(waveNumber);
const godDivinityRules = (waveNumber) => {
  const level=godDivinityLevel(waveNumber);
  return Object.freeze({
    level,
    enemyMultiplier:1+level*0.15,
    gutsCost:level>=2?1.75:1.5,
    distanceEnhancement:level>=3?0.35:0.5,
    positiveModifier:level>=4?0.35:0.5,
    negativeModifier:level>=4?2.5:2.0,
    damageTurnRate:level>=5?0.015:0.0125,
    minimumDamageDealt:level>=5?0.20:0.25,
    safeDistanceCount:level>=5?0:1,
  });
};
// RAGNAROKの黄昏。GODの神威と同じ2WAVE刻みで、開始時点の値も各段の締め方も一段きつくする。
// 安全距離はLv1から0（GODはLv5でようやく0になる）。
const ragnarokTwilightLevel = (waveNumber) => extremeWaveStageLevel(waveNumber);
const ragnarokTwilightRules = (waveNumber) => {
  const level=ragnarokTwilightLevel(waveNumber);
  return Object.freeze({
    level,
    enemyMultiplier:1+level*0.20,
    gutsCost:level>=3?2.0:1.75,
    distanceEnhancement:level>=2?0.25:0.35,
    positiveModifier:level>=4?0.25:0.35,
    negativeModifier:level>=4?3.0:2.5,
    damageTurnRate:level>=5?0.0175:0.015,
    minimumDamageDealt:level>=5?0.15:0.20,
    safeDistanceCount:0,
  });
};
// HELHEIMの冥府。刻み方は同じ2WAVEごとだが、距離強化だけは「毎WAVE」薄れる
// (W1=0.10 → W10=0.01、1WAVEにつき0.01ずつ)。段階Lvごとに味方の最大ライフも5%ずつ削る(Lv5で-25%)。
const helheimUnderworldLevel = (waveNumber) => extremeWaveStageLevel(waveNumber);
const helheimUnderworldRules = (waveNumber) => {
  const level=helheimUnderworldLevel(waveNumber);
  const wave=Math.max(1,Math.min(10,Math.floor(Number(waveNumber)||1)));
  return Object.freeze({
    level,
    enemyMultiplier:1+level*0.30,
    gutsCost:level>=3?2.25:2.0,
    distanceEnhancement:Number((0.10-(wave-1)*0.01).toFixed(2)),
    positiveModifier:level>=4?0.20:0.30,
    negativeModifier:level>=4?3.5:3.0,
    damageTurnRate:level>=5?0.02:0.0175,
    minimumDamageDealt:level>=5?0.10:0.15,
    safeDistanceCount:0,
    allyMaxHpRate:1-level*0.05,
  });
};
// ETERNALの段階ルール。冥府(helheimUnderworldRules)をそのまま使い、シールドと貫きを足す。
//   shellRate … WAVEの始めに敵がまとうシールド(最大ライフに対する割合)。シールドに当てた分は距離適性ボーナスに数えない
//   pierceRate … 敵の攻撃のうち、丈夫さを無視して通る割合(Lv1 30% → Lv5 50%)
const eternalStageRules = (waveNumber) => {
  const base=helheimUnderworldRules(waveNumber);
  return Object.freeze({ ...base, shellRate:0.5, pierceRate:Number((0.30+(base.level-1)*0.05).toFixed(2)) });
};
// INFERNOの段階ルール。ETERNAL(冥府・ふつうのWAVEのシールド・貫き)の上に、ボスのWAVEの層を足す(2026-10-31 社長の決定)。
//   shieldLayers … そのWAVEのボスがまとうシールドの枚数(W3/5/7 3枚・W9 4枚・W10 5枚)。0のWAVEはふつうのWAVE(シールドはETERNALと同じ50%が1枚)
//   1枚目の量はETERNAL(強度 layerBasePower)のそのボスのライフと同じ。割れるたびに次の1枚が layerGrowth ずつ大きくなる(×1.0→1.3→1.6…)。
//   全部割ったあとのボス本体のライフにも、その時点の倍率(1+layerGrowth×枚数)を掛ける
//   layerAtkGain … 1枚割れるたびに、ボスの攻撃力が元の値のこの割合ずつ上がる(最後の1枚も)
//   rushAtBroken … 割れた枚数ごとの必殺技の連撃の回数(合計の倍率は変えずに分ける)。書いていない枚数・WAVEは1発のまま
const INFERNO_SHIELD_LAYERS = Object.freeze({ 3:3, 5:3, 7:3, 9:4, 10:5 });
const INFERNO_RUSH_AT_BROKEN = Object.freeze({ 9:Object.freeze({ 4:2 }), 10:Object.freeze({ 4:2, 5:3 }) });
// ボスのWAVE(ETERNALで起き上がっていたWAVE)。見た目がボスかどうかを見分ける印(bossWave)と、COCYTUSの本体ライフの決まりに使う
const INFERNO_BOSS_WAVES = Object.freeze([3,5,7,9,10]);
const infernoStageRules = (waveNumber) => {
  const base=eternalStageRules(waveNumber);
  const w=Math.floor(Number(waveNumber)||0);
  return Object.freeze({ ...base, shieldLayers:INFERNO_SHIELD_LAYERS[w]||0, bossWave:INFERNO_BOSS_WAVES.includes(w), layerGrowth:0.3, layerAtkGain:0.6, layerBasePower:ETERNAL_SETTING.power,
    rushAtBroken:INFERNO_RUSH_AT_BROKEN[w]||null });
};
// COCYTUSの段階ルール(2026-11-01 社長の決定)。ETERNAL(冥府・貫き)の上に、ふつうの敵もボスも層のシールドを足す。
//   shieldLayers … W1・2 4枚 / W3〜8 5枚 / W9 デュラハン 5枚 / W10 ムー 5枚。層を持つ敵はWAVEのはじめの50%のシールドを持たない
//   layerFirstRate … 1枚目のシールド=敵の最大ライフのこの倍率(W1〜8 3.0倍・W9 3.8倍・W10 4.4倍。INFERNOの「ETERNALのライフと同じ」とは決め方が違う)。割るたびに+30%
//   layerBodyBossOnly … 割りきったあとの本体のライフに倍率(1+0.3×枚数)を掛けるのはボスだけ。ふつうの敵の本体は元のまま
//   layerAtkGain … 1枚割るごとに攻撃+20%(足し算・最後の1枚も)
const COCYTUS_SHIELD_LAYERS = Object.freeze({ 1:4, 2:4, 3:5, 4:5, 5:5, 6:5, 7:5, 8:5, 9:5, 10:5 });
const COCYTUS_FIRST_LAYER_RATE = Object.freeze({ 9:3.8, 10:4.4 });
const COCYTUS_RUSH_AT_BROKEN = INFERNO_RUSH_AT_BROKEN; // 連撃はINFERNOと同じ(デュラハン4枚目で2・ムー4枚目で2/5枚目で3)
// 2026-12-05 までの COCYTUS の決まり。ACHERON(2026-12-06)はこれを土台にする(社長「今の強さ(COCYTUS)のまま」)
const cocytusBaseStageRules = (waveNumber) => {
  const base=eternalStageRules(waveNumber);
  const w=Math.floor(Number(waveNumber)||0);
  return Object.freeze({ ...base, shieldLayers:COCYTUS_SHIELD_LAYERS[w]||0, bossWave:INFERNO_BOSS_WAVES.includes(w), layerGrowth:0.3, layerAtkGain:0.2,
    layerFirstRate:COCYTUS_FIRST_LAYER_RATE[w]||3.0, layerBodyBossOnly:true, rushAtBroken:COCYTUS_RUSH_AT_BROKEN[w]||null });
};
// COCYTUS の WAVE3 からの強化(2026-12-06 社長「コキュートスは逆にウェーブ3以降強化して」・台帳 r1206-001 追記2。量はジンくんが決めた)。
//   WAVE1・2 はそのまま。WAVE3〜10 は 1枚目のシールドを約3割厚く(W3〜8 3.0→3.9倍・W9 3.8→4.9倍・W10 4.4→5.7倍)、
//   割るたび(と蘇るたび)の攻撃の上がり方を +20% → +25% にする。10WAVE の固さは強化前の約1.23倍・ACHERON の約1.33倍(sim.js)
const COCYTUS_BOOST_FROM_WAVE = 3;
const COCYTUS_BOOST_FIRST_LAYER_RATE = Object.freeze({ 9:4.9, 10:5.7 });
const cocytusStageRules = (waveNumber) => {
  const base=cocytusBaseStageRules(waveNumber);
  const w=Math.floor(Number(waveNumber)||0);
  if(w<COCYTUS_BOOST_FROM_WAVE)return base;
  return Object.freeze({ ...base, layerAtkGain:0.25, layerFirstRate:COCYTUS_BOOST_FIRST_LAYER_RATE[w]||3.9 });
};
// EREBUS の段階ルール(2026-11-04 社長の決定)。層の枚数は COCYTUS と同じ。1枚目は最大ライフの1.8倍(W9 2.6倍・W10 3.0倍)。
//   割るたびの攻撃は、ふつうの敵 +20%・ボス +30%(INFERNO の+60% と COCYTUS の+20% のあいだ。1 WAVE に敵は1体なので WAVE で分ける)
const EREBUS_SHIELD_LAYERS = COCYTUS_SHIELD_LAYERS;
const EREBUS_FIRST_LAYER_RATE = Object.freeze({ 9:2.6, 10:3.0 });
const erebusStageRules = (waveNumber) => {
  const base=eternalStageRules(waveNumber);
  const w=Math.floor(Number(waveNumber)||0);
  const boss=INFERNO_BOSS_WAVES.includes(w);
  return Object.freeze({ ...base, shieldLayers:EREBUS_SHIELD_LAYERS[w]||0, bossWave:boss, layerGrowth:0.3, layerAtkGain:boss?0.3:0.2,
    layerFirstRate:EREBUS_FIRST_LAYER_RATE[w]||1.8, layerBodyBossOnly:true, rushAtBroken:COCYTUS_RUSH_AT_BROKEN[w]||null });
};
// ACHERON の段階ルール(2026-12-06 社長「今の強さ(COCYTUS)のまま、ウェーブ1と2のシールドを2枚減らしてみて」)。
//   強化する前の COCYTUS の決まり(cocytusBaseStageRules)をそのまま使い、層の枚数だけ W1・W2 を 4枚→2枚にする(W3〜10 は5枚のまま)
const ACHERON_SHIELD_LAYERS = Object.freeze({ ...COCYTUS_SHIELD_LAYERS, 1:2, 2:2 });
const acheronStageRules = (waveNumber) => {
  const w=Math.floor(Number(waveNumber)||0);
  return Object.freeze({ ...cocytusBaseStageRules(waveNumber), shieldLayers:ACHERON_SHIELD_LAYERS[w]||0 });
};
// 「WAVEで段階が動く難易度」の一覧。ここに1行足せば、実効倍率・与ダメ・BREAK・表示まで
// すべて同じ経路を通るので、難易度名の分岐を各所へ書き足さなくてよい。
const EXTREME_WAVE_STAGES = Object.freeze({
  GOD:Object.freeze({ label:'神威', rules:godDivinityRules }),
  RAGNAROK:Object.freeze({ label:'黄昏', rules:ragnarokTwilightRules }),
  HELHEIM:Object.freeze({ label:'冥府', rules:helheimUnderworldRules }),
  ETERNAL:Object.freeze({ label:'冥府', rules:eternalStageRules }),
  INFERNO:Object.freeze({ label:'冥府', rules:infernoStageRules }),
  EREBUS:Object.freeze({ label:'冥府', rules:erebusStageRules }),
  ACHERON:Object.freeze({ label:'冥府', rules:acheronStageRules }),
  COCYTUS:Object.freeze({ label:'冥府', rules:cocytusStageRules }),
});
const extremeWaveStage = (difficultyId) => EXTREME_WAVE_STAGES[difficultyId] || null;
const extremeWaveStageRules = (difficultyId,waveNumber=1) => extremeWaveStage(difficultyId)?.rules(waveNumber) || null;
const extremeWaveStageLabel = (difficultyId) => extremeWaveStage(difficultyId)?.label || '';
// 段階ぶんの敵倍率。段階を持たない難易度では1倍(既存の挙動のまま)。
const extremeWaveEnemyMultiplier = (difficultyId,waveNumber=1) => extremeWaveStageRules(difficultyId,waveNumber)?.enemyMultiplier ?? 1;
// 距離ごとの与ダメージ補正の倍率(WAVEの強化 + 間合い適性)。適性がどんなに悪くても、ふつうの10%は必ず通す(0より下だと敵のライフが増えてしまう)
const DIST_BONUS_MULT_MIN = 0.1;
const distBonusMultOf = (distBonus, aptPct) => Math.max(DIST_BONUS_MULT_MIN, 1 + (Number(distBonus)||0) + (Number(aptPct)||0));
const extremeRuleSetting = (difficultyId) => ALL_EXTREME_DIFFICULTIES.find(setting=>setting.id===difficultyId)||null;
// その難易度が極限側か。通常の9段階(DIFFICULTY_SETTINGS)に無いものを極限として扱う。
// 難易度選択とランキングのタブを「通常 / 極限」で分けるのに使う(2026-09-19 ユーザー指示)。
// ★難易度名で並べない。極限を足してもここは変えずに済む
const isExtremeDifficultyId = (difficultyId) => !!difficultyId && !DIFFICULTY_SETTINGS[difficultyId];
// 難易度の一覧を「通常 / 極限」の2つへ分ける。並びはもとの順のまま。
// entries は [id, 設定] の組の配列(難易度選択がそのまま渡せる形)
const splitDifficultyEntries = (entries) => {
  const list = Array.isArray(entries) ? entries : [];
  return {
    normal: list.filter(([id]) => !isExtremeDifficultyId(id)),
    extreme: list.filter(([id]) => isExtremeDifficultyId(id)),
  };
};
// 難易度選択・ランキングのタブid。保存はしないので、表示のためだけの値
const DIFFICULTY_TAB_NORMAL = 'normal';
const DIFFICULTY_TAB_EXTREME = 'extreme';
const difficultyTabOf = (difficultyId) => isExtremeDifficultyId(difficultyId) ? DIFFICULTY_TAB_EXTREME : DIFFICULTY_TAB_NORMAL;
// クイックの極限難易度は極限チャレンジ本体の報酬を変更せず、依頼された基準倍率だけを
// クイック用に持つ。敵強度と表示色は既存の難易度定義を再利用する。
const QUICK_ULTIMATE_SETTING = Object.freeze({
  label:'ULTIMATE', power:ULTIMATE_SETTING.power, xp:35, gold:12, psyche:60, bg:'#3f0d5e', text:'#f5d0fe',
});
const QUICK_EXTREME_SETTINGS = Object.freeze({
  EXTREME: { label:'EXTREME', power:EXTREME_SETTING.power, xp:20, gold:4.5, psyche:30, bg:'#a21caf', text:'#f0abfc' },
  NIGHTMARE: { label:'NIGHTMARE', power:NIGHTMARE_SETTING.power, xp:25, gold:6, psyche:40, bg:'#6b21a8', text:'#e9d5ff' },
  CHAOS: { label:'CHAOS', power:CHAOS_SETTING.power, xp:30, gold:9, psyche:50, bg:'#581c87', text:'#f5d0fe' },
  ULTIMATE: QUICK_ULTIMATE_SETTING,
  INFINITY: { label:'INFINITY', power:INFINITY_SETTING.power, xp:40, gold:18, psyche:80, bg:'#1d4ed8', text:'#93c5fd' },
  GOD: { label:'GOD', power:GOD_SETTING.power, xp:45, gold:24, psyche:100, bg:'#a16207', text:'#fde68a' },
});
const QUICK_DIFFICULTY_SETTINGS = Object.freeze({
  ...DIFFICULTY_SETTINGS,
  ...QUICK_EXTREME_SETTINGS,
});
const quickDifficultySetting = (difficultyId) => difficultyId===ULTIMATE_SETTING.id
  ? QUICK_ULTIMATE_SETTING : QUICK_DIFFICULTY_SETTINGS[difficultyId];
// クイックをボスまで倒した1周ぶんの、ブリーダー経験値・絆経験値・ダイヤ(報酬の方針は「育成」)。スキップチケット1枚ぶんはこの量。
// 式は1周クリア(60-app.jsx の runRewardMultipliers と awardRunRewards)と同じ。bonusRate はその時にクリアへ付く期間の倍率(クリスマスなど)
const quickClearRewards = (difficultyId, bonusRate=1) => {
  const setting=quickDifficultySetting(difficultyId), base=DIFFICULTY_SETTINGS[difficultyId];
  const rate=Number.isFinite(bonusRate)&&bonusRate>0?bonusRate:1;
  const xpMult=(setting?.xp||base?.score||1)*rate, goldMult=(setting?.gold||base?.gold||1)*rate;
  return {
    breederXp:xpForWavesClearedInMode(10,xpMult,BATTLE_MODE_QUICK),
    bondXp:bondXpForWavesClearedInMode(10,xpMult,BATTLE_MODE_QUICK),
    gold:goldForWavesClearedInMode(10,goldMult,BATTLE_MODE_QUICK),
  };
};
const extremeDifficultySetting = (difficultyId) => extremeRuleSetting(difficultyId);
const extremeSpecialRule = (difficultyId, rule) =>
  extremeDifficultySetting(difficultyId)?.specialRules?.[rule] ?? 1;
const effectiveExtremeSpecialRule = (difficultyId, rule, waveNumber=1) => {
  const staged=extremeWaveStageRules(difficultyId,waveNumber);
  if(staged && Object.prototype.hasOwnProperty.call(staged,rule))return staged[rule];
  return extremeSpecialRule(difficultyId,rule);
};
const hasExtremeSpecialRules = (difficultyId) => {
  const rules=extremeDifficultySetting(difficultyId)?.specialRules;
  return !!rules && Object.keys(rules).length > 0;
};
// 「その難易度がそのルールを持っているか」で効かせるための取り出し口。
// 難易度名でハードコードすると、難易度を足すたびに同じ判定を書き足すことになるため、
// ターン系ルール(敵強化・加入B低下・与ダメ低下・トレーニング低下・DISTANCE BREAK)は
// すべてここを通す。持っていない難易度では null が返り、既存の挙動は変わらない。
const extremeRuleNumber = (difficultyId, rule) => {
  const value=extremeDifficultySetting(difficultyId)?.specialRules?.[rule];
  return Number.isFinite(value) ? value : null;
};
const extremeDistanceBreakRule = (difficultyId) => {
  const rule=extremeDifficultySetting(difficultyId)?.specialRules?.distanceBreak;
  return rule && Number.isFinite(rule.interval) && rule.interval>0 ? rule : null;
};
const effectiveExtremeDistanceBreakRule = (difficultyId,waveNumber=1) => {
  const rule=extremeDistanceBreakRule(difficultyId);
  const staged=extremeWaveStageRules(difficultyId,waveNumber);
  return rule&&staged&&Number.isFinite(staged.safeDistanceCount)?{...rule,safeDistanceCount:staged.safeDistanceCount}:rule;
};
// 味方の最大ライフにかける率(冥府)。段階の表が allyMaxHpRate を持つ難易度だけが削り、
// 持たない難易度では1倍が返る(既存の最大ライフは変わらない)。保存される最大ライフには触れず、
// 実効最大ライフを求めるところへ掛けるだけにする。
const extremeAllyMaxHpRate = (difficultyId,waveNumber=1) => {
  const rate=Number(extremeWaveStageRules(difficultyId,waveNumber)?.allyMaxHpRate);
  return Number.isFinite(rate)&&rate>0 ? Math.min(1,rate) : 1;
};
// シールド(ETERNAL)。WAVEのはじめに、敵の最大ライフにこの率を掛けたぶんのシールドをまとう。
// 段階の表が shellRate を持たない難易度では0(シールドなし)が返り、既存の難易度は変わらない。
const extremeEnemyShellRate = (difficultyId,waveNumber=1) => {
  const rate=Number(extremeWaveStageRules(difficultyId,waveNumber)?.shellRate);
  return Number.isFinite(rate)&&rate>0 ? Math.min(1,rate) : 0;
};
const extremeEnemyShellAmount = (maxHp,difficultyId,waveNumber=1) => {
  const hp=Number(maxHp);
  return Number.isFinite(hp)&&hp>0 ? Math.floor(hp*extremeEnemyShellRate(difficultyId,waveNumber)) : 0;
};
// シールドはライフより先に削れる。1撃ぶんのダメージを「シールドが受けたぶん」と「ライフへ通ったぶん」に分ける
const splitShellDamage = (shell,damage) => {
  const s=Math.max(0,Number(shell)||0), d=Math.max(0,Number(damage)||0);
  const absorbed=Math.min(s,d);
  return { absorbed, through:d-absorbed, shellLeft:s-absorbed };
};
// 敵へ1撃を当てたあとの敵。シールドがあれば先にシールドを削り、残りをライフから引く。
// シールドを持たない敵では、これまでの「ライフ−ダメージ(0で止める)」と同じ結果になる
// 層のシールド(INFERNOのボス)では、いまの1枚が割れたら余りを次の1枚へ持ち越し、割れた枚数(shellBroken)と
// 割れた合図の通し番号(shellBreakSeq)を進め、ボスの攻撃力を「元の値×(1+layerAtkGain×割れた枚数)」にする
const enemyAfterHit = (enemy,damage) => {
  if (!enemy) return enemy;
  const shell=Number(enemy.shell)||0;
  const layered=(Number(enemy.shellLayerTotal)||0)>0;
  if (!layered) {
    if (!(shell>0)) return { ...enemy, hp:Math.max(0,enemy.hp-damage) };
    const sp=splitShellDamage(shell,damage);
    return { ...enemy, shell:sp.shellLeft, hp:Math.max(0,enemy.hp-sp.through) };
  }
  const queue=Array.isArray(enemy.shellLayers)?[...enemy.shellLayers]:[];
  let now=shell, max=Number(enemy.maxShell)||shell, left=Math.max(0,Number(damage)||0);
  const startBroken=Math.max(0,Math.floor(Number(enemy.shellBroken)||0));
  let broken=startBroken;
  while (left>0&&now>0) {
    const a=Math.min(now,left); now-=a; left-=a;
    if (now<=0) { broken++; if (queue.length) { now=Math.max(0,Number(queue.shift())||0); max=now; } else { now=0; max=0; } }
  }
  const next={ ...enemy, shell:now, maxShell:max, shellLayers:queue, shellBroken:broken, hp:Math.max(0,enemy.hp-left) };
  if (broken!==startBroken) {
    next.shellBreakSeq=(Math.max(0,Math.floor(Number(enemy.shellBreakSeq)||0)))+(broken-startBroken);
    const atkBase=Number(enemy.layerAtkBase);
    if (Number.isFinite(atkBase)) { const atk=Math.floor(atkBase*(1+(Number(enemy.layerAtkGain)||0)*broken)); next.atk=atk; next.atkBeforeRoar=atk; }
  }
  return next;
};
// 敵がいまシールドとして持っている量の合計(いまの1枚+まだ出ていない層)。ヒットをシールドへ当てる見積もりに使う
const enemyShellPool = (enemy) => {
  if (!enemy) return 0;
  const rest=Array.isArray(enemy.shellLayers)?enemy.shellLayers.reduce((sum,v)=>sum+Math.max(0,Number(v)||0),0):0;
  return Math.max(0,Number(enemy.shell)||0)+rest;
};
// 層のシールドの計画(INFERNOのボスのWAVEだけ)。maxHp は上乗せ(ライフ10倍・デュラハン)まで掛けた、強度 power のボスのライフ。
// 1枚目は layerFirstRate があれば「最大ライフ×その倍率」(COCYTUS)、なければ「強度 layerBasePower のときのライフ」(INFERNO)。
// 本体の倍率は layerBodyBossOnly のときボスのWAVEだけに掛ける。
// 返り値 { layers:[1枚目,2枚目,…], bodyRate, atkGain, boss }。層を持たないWAVE・難易度では null
const extremeShieldLayerPlan = (difficultyId,waveNumber,maxHp,power) => {
  const rules=extremeWaveStageRules(difficultyId,waveNumber);
  const count=Math.floor(Number(rules?.shieldLayers)||0);
  const hp=Number(maxHp), p=Number(power);
  if (!(count>0)||!(hp>0)||!(p>0)) return null;
  const growth=Math.max(0,Number(rules.layerGrowth)||0);
  const firstRate=Number(rules.layerFirstRate);
  const first=Number.isFinite(firstRate)&&firstRate>0 ? hp*firstRate : hp*Math.max(0,Number(rules.layerBasePower)||p)/p;
  const layers=Array.from({length:count},(_,k)=>Math.max(1,Math.floor(first*(1+growth*k))));
  const boss=rules.bossWave===true;
  const bodyRate=rules.layerBodyBossOnly&&!boss ? 1 : 1+growth*count;
  return { layers, bodyRate, atkGain:Math.max(0,Number(rules.layerAtkGain)||0), boss };
};
// 割れた枚数に応じた必殺技の連撃の回数(INFERNOのデュラハン・ムー)。連撃にならないときは1
const extremeLayerRushHits = (difficultyId,waveNumber,broken) => {
  const table=extremeWaveStageRules(difficultyId,waveNumber)?.rushAtBroken;
  if (!table) return 1;
  const b=Math.max(0,Math.floor(Number(broken)||0));
  let hits=1;
  for (const [at,n] of Object.entries(table)) if (b>=Number(at)) hits=Math.max(hits,Math.floor(Number(n)||1));
  return hits;
};
// 見た目が読むシールドの状態(2026-10-31 レフェリーくんと取り決め)。層を持たない敵は total 0
//   { total:全部の枚数, broken:割れた枚数, left:残りの枚数(いまの1枚を含む), current:いまの1枚の残り, currentMax:いまの1枚の最大,
//     layers:[{ max, now }](上から順・割れた層は now 0), breakSeq:割れた合図の通し番号(増えたら割れた瞬間), boss:ボスのWAVEの敵か }
const enemyShellView = (enemy) => {
  const total=Math.max(0,Math.floor(Number(enemy?.shellLayerTotal)||0));
  if (!enemy||!(total>0)) return { total:0, broken:0, left:0, current:Math.max(0,Number(enemy?.shell)||0), currentMax:Math.max(0,Number(enemy?.maxShell)||0), layers:[], breakSeq:0, boss:false };
  const broken=Math.min(total,Math.max(0,Math.floor(Number(enemy.shellBroken)||0)));
  const maxes=Array.isArray(enemy.shellLayerMaxes)?enemy.shellLayerMaxes:[];
  const current=Math.max(0,Number(enemy.shell)||0);
  const layers=Array.from({length:total},(_,k)=>({ max:Math.max(0,Number(maxes[k])||0), now:k<broken?0:(k===broken?current:Math.max(0,Number(maxes[k])||0)) }));
  return { total, broken, left:total-broken, current, currentMax:Math.max(0,Number(enemy.maxShell)||0), layers, breakSeq:Math.max(0,Math.floor(Number(enemy.shellBreakSeq)||0)), boss:enemy.shellBoss===true };
};
// 1ターンぶんのヒットを順にシールドへ当て、各ヒットに shellAbsorbed(シールドが受けたぶん)を書き込む。シールドが受けた合計を返す
const markShellAbsorbedHits = (hits,startShell) => {
  let left=Math.max(0,Number(startShell)||0), total=0;
  for (const h of (Array.isArray(hits)?hits:[])) {
    const sp=splitShellDamage(left,h?.dmg);
    if (h) h.shellAbsorbed=sp.absorbed;
    left=sp.shellLeft; total+=sp.absorbed;
  }
  return total;
};
// 貫き(ETERNAL)。敵の攻撃のうちこの率ぶんは丈夫さを無視する。持たない難易度では0
const extremeEnemyPierceRate = (difficultyId,waveNumber=1) => {
  const rate=Number(extremeWaveStageRules(difficultyId,waveNumber)?.pierceRate);
  return Number.isFinite(rate)&&rate>0 ? Math.min(1,rate) : 0;
};
// 丈夫さで減らした値(defended)と、丈夫さを無視した値(raw)を、貫きの率で混ぜる
const applyEnemyPierce = (defended,raw,pierceRate) => pierceRate>0 ? defended*(1-pierceRate)+Math.max(defended,raw)*pierceRate : defended;
// 実効最大ライフへ率を掛ける。1倍(削らない難易度)では元の値をそのまま返し、削るときだけ1以上へ丸める
const applyAllyMaxHpRate = (maxHp,rate) => rate<1 ? Math.max(1,Math.floor(maxHp*rate)) : maxHp;
// 敵の基礎ライフ・攻撃力への上乗せ。ライフ倍率は全員に、敵ごとの補正(デュラハンなど)は
// その敵にだけ掛かる。lifeRate / atkRate を持たない難易度では何も変えない({lifeRate:1,atkRate:1})。
const extremeEnemyStatAdjust = (difficultyId,enemyKey=null) => {
  const rule=extremeDifficultySetting(difficultyId)?.specialRules?.enemyAdjust;
  const num=(value)=>Number.isFinite(Number(value))&&Number(value)>0?Number(value):1;
  if(!rule)return {lifeRate:1,atkRate:1};
  const own=enemyKey&&rule.byEnemy?rule.byEnemy[enemyKey]:null;
  return {lifeRate:num(rule.lifeRate)*num(own?.lifeRate),atkRate:num(rule.atkRate)*num(own?.atkRate)};
};
// 上の2つ(ライフ・攻撃力の上乗せ、シールド)を、作ったばかりの敵へ入れる。実戦(spawnEnemy)と難易度えらびの「全WAVE詳細」が同じ部品を通る。
// どちらも渡した敵を書き換えて返す。上乗せ・シールドを持たない難易度(null を含む)では何も変わらない
const applyExtremeEnemyAdjust = (enemy,difficultyId) => {
  const adjust=extremeEnemyStatAdjust(difficultyId,enemy.id);
  if (adjust.lifeRate!==1||adjust.atkRate!==1) {
    enemy.maxHp=Math.floor(enemy.maxHp*adjust.lifeRate); enemy.hp=enemy.maxHp;
    enemy.atk=Math.floor(enemy.atk*adjust.atkRate);
  }
  return enemy;
};
const applyExtremeEnemyShield = (enemy,difficultyId,waveNumber) => {
  const plan=extremeShieldLayerPlan(difficultyId,waveNumber,enemy.maxHp,extremeDifficultySetting(difficultyId)?.power);
  if (plan) {
    enemy.maxHp=Math.max(1,Math.floor(enemy.maxHp*plan.bodyRate)); enemy.hp=enemy.maxHp;
    enemy.shell=plan.layers[0]; enemy.maxShell=plan.layers[0];
    enemy.shellLayers=plan.layers.slice(1); enemy.shellLayerMaxes=plan.layers;
    enemy.shellLayerTotal=plan.layers.length; enemy.shellBroken=0; enemy.shellBreakSeq=0;
    enemy.layerAtkBase=enemy.atk; enemy.layerAtkGain=plan.atkGain; enemy.shellBoss=plan.boss;
  } else {
    const shell=extremeEnemyShellAmount(enemy.maxHp,difficultyId,waveNumber);
    if (shell>0) { enemy.shell=shell; enemy.maxShell=shell; }
  }
  return enemy;
};
const applyExtremeEnemyRules = (enemy,difficultyId,waveNumber) => applyExtremeEnemyShield(applyExtremeEnemyAdjust(enemy,difficultyId),difficultyId,waveNumber);
// 不死(死者の再起)。倒したWAVEごとに何回まで起き上がるかを持つ難易度だけが対象で、
// 持たない難易度ではnullが返り、撃破処理はこれまでどおり一度で確定する。
const extremeRevivalRule = (difficultyId) => {
  const rule=extremeDifficultySetting(difficultyId)?.specialRules?.revival;
  return rule && rule.waves && typeof rule.waves === 'object' ? rule : null;
};
const extremeRevivalCount = (difficultyId,waveNumber) => {
  const count=Math.floor(Number(extremeRevivalRule(difficultyId)?.waves?.[Math.floor(Number(waveNumber)||0)]));
  return Number.isFinite(count) && count>0 ? count : 0;
};
// 起き上がったあとのライフと攻撃力。maxHpは変えず、いま何回目の復活かで攻撃力だけを積む。
// 呼び出し側が渡した usedCount(これまでに使った復活回数)が上限に達していればnull。
const extremeRevivedEnemyStats = (enemy,difficultyId,waveNumber,usedCount=0) => {
  const rule=extremeRevivalRule(difficultyId);
  const used=Math.max(0,Math.floor(Number(usedCount)||0));
  if(!enemy||!rule||used>=extremeRevivalCount(difficultyId,waveNumber))return null;
  const maxHp=Math.max(1,Math.floor(Number(enemy.maxHp)||0));
  const rawHpRate=Number(rule.hpRate);
  const hpRate=Number.isFinite(rawHpRate)?Math.max(0,Math.min(1,rawHpRate)):0.5;
  const rawBoost=Number(rule.atkBoostPerRevival);
  const boost=Number.isFinite(rawBoost)?Math.max(0,rawBoost):0;
  // COCYTUS: 最大ライフを1回ごとに maxHpRatePerRevival 倍(掛け算)にして全回復し、攻撃は「元の攻撃力×(1+層1枚ぶん×(割れた枚数+蘇った回数))」。
  //   見た目へ渡す文と段(reveal)も返す。決まりを持たない難易度(ETERNALまで)は今までどおり
  const rawMaxRate=Number(rule.maxHpRatePerRevival);
  const newMaxHp=Number.isFinite(rawMaxRate)&&rawMaxRate>0 ? Math.max(1,Math.floor(maxHp*rawMaxRate)) : maxHp;
  const layerAtkBase=Number(enemy.layerAtkBase), layerAtkGain=Number(enemy.layerAtkGain);
  const atk=rule.atkStepsWithLayers&&Number.isFinite(layerAtkBase)&&Number.isFinite(layerAtkGain)
    ? Math.floor(layerAtkBase*(1+layerAtkGain*(Math.max(0,Math.floor(Number(enemy.shellBroken)||0))+used+1)))
    : Math.floor(Math.max(0,Number(enemy.atk)||0)*(1+boost));
  const reveal=rule.reveal?.[Math.floor(Number(waveNumber)||0)]?.[used]||null;
  return {
    hp:Math.max(1,Math.floor(newMaxHp*hpRate)),
    atk,
    ...(newMaxHp!==maxHp?{ maxHp:newMaxHp }:{}),
    ...(reveal?{ reveal }:{}),
    revivalNumber:used+1,
    remaining:extremeRevivalCount(difficultyId,waveNumber)-(used+1),
  };
};
// 極限本体だけでなく、同名のクイック極限難易度も同じspecialRulesを参照する。
// これにより今後の難易度もEXTREME_DIFFICULTIESへ定義を足すだけでクイックへ引き継がれる。
const specialRuleDifficultyForRun = (runMode, difficultyId, extremeRun=false, extremeDifficultyId=null) => {
  const candidate=extremeRun ? extremeDifficultyId : (isQuickMode(runMode) ? difficultyId : null);
  return hasExtremeSpecialRules(candidate) ? candidate : null;
};
// クイックULTIMATEだけ、通常10%から同じWAVEのターン数に応じたULTIMATE覚醒低下率を引く。
// 低下率はULTIMATE本体のspecialRulesを参照し、クイック側には数値を重複定義しない。
const quickGrowthRateForRun = (runMode, difficultyId, waveTurnCount) => {
  const specialDifficulty=specialRuleDifficultyForRun(runMode,difficultyId);
  const penaltyRate=extremeRuleNumber(specialDifficulty,'awakeningPenaltyRate');
  if(penaltyRate==null) return QUICK_GROWTH_MULT-1;
  return Math.max(0,(QUICK_GROWTH_MULT-1)-Math.max(0,Number(waveTurnCount)||0)*penaltyRate);
};
const specialRulePercent = (value) => `${Math.round((Number(value)||0)*100)}%`;
const compactPercent = (value) => `${Number(((Number(value)||0)*100).toFixed(1))}%`;
const precisePercent = (value) => `${Number(((Number(value)||0)*100).toFixed(2))}%`;
// バトル中の細い帯に並べる短い1行表記。静的な倍率だけを持つ難易度で使う。
// ターンで動く難易度(ULTIMATE / INFINITY)はこの帯を使わず、現在値を出す専用表示と
// 「ルール詳細」(extremeRuleDetailGroups)を使うので、ここに数値を書き写さない。
const extremeSpecialRuleLines = (difficultyId) => {
  if (difficultyId===NIGHTMARE_SETTING.id) return [
    ['強化',specialRulePercent(extremeSpecialRule(difficultyId,'waveEnhancement'))],
    ['＋補正',specialRulePercent(extremeSpecialRule(difficultyId,'positiveModifier'))],
    ['－補正',specialRulePercent(extremeSpecialRule(difficultyId,'negativeModifier'))],
  ];
  if (difficultyId===CHAOS_SETTING.id) return [
    ['与ダメ',specialRulePercent(extremeSpecialRule(difficultyId,'damageDealt'))],
    ['消費ガッツ',specialRulePercent(extremeSpecialRule(difficultyId,'gutsCost'))],
    ['加入B',specialRulePercent(extremeSpecialRule(difficultyId,'allyJoinBonus'))],
  ];
  const rules=extremeDifficultySetting(difficultyId)?.specialRules || {};
  const lines=[];
  if (rules.assistCardEffect != null) lines.push(['アシストカード効果',specialRulePercent(rules.assistCardEffect)]);
  if (rules.waveEnhancement != null) lines.push(['WAVE後強化',specialRulePercent(rules.waveEnhancement)]);
  if (rules.positiveModifier != null || rules.negativeModifier != null) {
    const signed=`＋${specialRulePercent(rules.positiveModifier ?? 1)} / −${specialRulePercent(rules.negativeModifier ?? 1)}`;
    lines.push(['自動回復補正',signed],['間合い適性補正',signed]);
  }
  if (rules.damageDealt != null) lines.push(['与ダメージ',specialRulePercent(rules.damageDealt)]);
  if (rules.allyJoinBonus != null) lines.push(['供モン加入ボーナス',specialRulePercent(rules.allyJoinBonus)]);
  if (rules.gutsCost != null) lines.push(['消費ガッツ',specialRulePercent(rules.gutsCost)]);
  const known=new Set(['assistCardEffect','waveEnhancement','positiveModifier','negativeModifier','damageDealt','allyJoinBonus','gutsCost']);
  // 倍率以外(ターン率・DISTANCE BREAKの設定など)はこの1行表記では表せないので、ここへ混ぜない
  Object.entries(rules).filter(([rule,value])=>!known.has(rule)&&Number.isFinite(value))
    .forEach(([rule,value])=>lines.push([rule,specialRulePercent(value)]));
  return lines;
};
// 「1Tごと-0.75pt」のような表記。0.0075→0.75pt、0.01→1.0pt。
const turnPointText = (rate) => {
  const point=Number(((Number(rate)||0)*100).toFixed(2));
  return `${Number.isInteger(point)?point.toFixed(1):point}pt`;
};
// ルール詳細・バトル開始案内・ヘルプが同じ本文を使うための正本。
// 難易度カードは「特殊ルールがある」ことだけを出し、中身はここから作った詳細で読ませる。
// 値はすべて specialRules から組み立てるので、数値を別の場所へ書き写さない。
const extremeRuleDetailGroups = (difficultyId, quick=false) => {
  const rules=extremeDifficultySetting(difficultyId)?.specialRules || {};
  const groups=[];
  const push=(title,lines)=>{const kept=lines.filter(Boolean);if(kept.length)groups.push({title,lines:kept});};
  if(difficultyId===GOD_SETTING.id)push('神威',[
    ['進行','2WAVEごとにLv上昇（WAVE1-2でLv1 ～ WAVE9-10でLv5）'],
    ['敵ライフ/攻撃力','神威Lvごと +15% / +30% / +45% / +60% / +75%'],
    ['Lv2','消費ガッツ 150%→175%'],
    ['Lv3','距離強化 50%→35%'],
    ['Lv4','＋補正 50%→35%・−補正 200%→250%'],
    ['Lv5','与ダメ低下 -1.5pt/T・最低20%、次のBREAKから安全距離なし'],
  ]);
  if(difficultyId===RAGNAROK_SETTING.id)push('黄昏',[
    ['進行','2WAVEごとにLv上昇（WAVE1-2でLv1 ～ WAVE9-10でLv5）'],
    ['敵ライフ/攻撃力','黄昏Lvごと +20% / +40% / +60% / +80% / +100%'],
    ['Lv2','距離強化 35%→25%'],
    ['Lv3','消費ガッツ 175%→200%'],
    ['Lv4','＋補正 35%→25%・−補正 250%→300%'],
    ['Lv5','与ダメ低下 -1.75pt/T・最低15%'],
  ]);
  // ETERNALは冥府(HELHEIM)をそのまま引き継ぐので、同じ説明にシールドと貫きを足す
  if(difficultyId===HELHEIM_SETTING.id||difficultyId===ETERNAL_SETTING.id||difficultyId===INFERNO_SETTING.id||difficultyId===EREBUS_SETTING.id||difficultyId===ACHERON_SETTING.id||difficultyId===COCYTUS_SETTING.id){
    const adjust=rules.enemyAdjust||{};
    const durahan=adjust.byEnemy?.Durahan;
    push('冥府',[
      ['進行','2WAVEごとにLv上昇（WAVE1-2でLv1 ～ WAVE9-10でLv5）'],
      ['敵ライフ/攻撃力','冥府Lvごと +30% / +60% / +90% / +120% / +150%'],
      ['味方の最大ライフ','冥府Lvごと -5%（Lv5で-25%）'],
      ['Lv3','消費ガッツ 200%→225%'],
      ['Lv4','＋補正 30%→20%・−補正 300%→350%'],
      ['Lv5','与ダメ低下 -2.0pt/T・最低10%'],
    ]);
    push('敵の強さ',[
      adjust.lifeRate>1&&['敵ライフ',`全ての敵が${adjust.lifeRate}倍`],
      durahan&&['デュラハン',`ライフ・攻撃力が さらに${durahan.lifeRate}倍`],
    ]);
    push('距離強化',[
      ['WAVEごとに薄れる','WAVE1で10%、1WAVEごとに1%ずつ下がり、WAVE10で1%'],
    ]);
    if(difficultyId===INFERNO_SETTING.id) push('ボスの層のシールド',[
      ['起き上がり','ボスは起き上がらない'],
      ['層の数','W3・W5・W7のボス 3枚 / W9 デュラハン 4枚 / W10 ムー 5枚'],
      ['シールドの量','1枚目はエターナルのそのボスのライフと同じ。割れるたびに次の1枚が30%ずつ大きくなる。割りきったあとのボスのライフにも同じ倍率'],
      ['割れるたび','ボスの攻撃力 +60%(最後の1枚も)'],
      ['連撃','デュラハンは4枚目が割れたら必殺技が2連撃、ムーは4枚目で2連撃・5枚目で3連撃(合計の威力は同じ。ガードは1枚で1発ずつ止まり、2枚以上で全部止まる)'],
    ]);
    if(difficultyId===EREBUS_SETTING.id) push('層のシールド',[
      ['蘇り','ムーだけ1回、本体を倒すとライフ全回復・最大ライフ1.5倍で蘇る。シールドは張り直さない'],
      ['層の数','W1・W2の敵 4枚 / W3〜W8の敵(ボスも) 5枚 / W9 デュラハン 5枚 / W10 ムー 5枚'],
      ['WAVEの初めのシールド','エターナルの50%のシールドは、層のシールドに置き換わる'],
      ['シールドの量','1枚目はその敵の最大ライフの1.8倍(デュラハン2.6倍・ムー3倍)。割れるたびに次の1枚が30%ずつ大きくなる。割りきったあとのボスのライフにも同じ倍率(ふつうの敵のライフは元のまま)'],
      ['割れるたび','ふつうの敵の攻撃力 +20%・ボスの攻撃力 +30%(最後の1枚も。ムーは蘇るときにも+30%)'],
      ['連撃','デュラハンは4枚目が割れたら必殺技が2連撃、ムーは4枚目で2連撃・5枚目で3連撃(合計の威力は同じ。ガードは1枚で1発ずつ止まり、2枚以上で全部止まる)'],
    ]);
    if(difficultyId===ACHERON_SETTING.id) push('層のシールド',[
      ['蘇り','デュラハンは1回・ムーは2回、本体を倒すとライフ全回復・最大ライフ1.5倍で蘇る(ムーの2回目は2.25倍)。シールドは張り直さない'],
      ['層の数','W1・W2の敵 2枚 / W3〜W8の敵(ボスも) 5枚 / W9 デュラハン 5枚 / W10 ムー 5枚'],
      ['WAVEの初めのシールド','エターナルの50%のシールドは、層のシールドに置き換わる'],
      ['シールドの量','1枚目はその敵の最大ライフの3倍(デュラハン3.8倍・ムー4.4倍)。割れるたびに次の1枚が30%ずつ大きくなる。割りきったあとのボスのライフにも同じ倍率(ふつうの敵のライフはそのまま)'],
      ['割れるたび','敵の攻撃力 +20%(最後の1枚も。蘇るたびにも+20%)'],
      ['連撃','デュラハンは4枚目が割れたら必殺技が2連撃、ムーは4枚目で2連撃・5枚目で3連撃(合計の威力は同じ。ガードは1枚で1発ずつ止まり、2枚以上で全部止まる)'],
    ]);
    if(difficultyId===COCYTUS_SETTING.id) push('層のシールド',[
      ['蘇り','デュラハンは1回・ムーは2回、本体を倒すとライフ全回復・最大ライフ1.5倍で蘇る(ムーの2回目は2.25倍)。シールドは張り直さない'],
      ['層の数','W1・W2の敵 4枚 / W3〜W8の敵(ボスも) 5枚 / W9 デュラハン 5枚 / W10 ムー 5枚'],
      ['WAVEの初めのシールド','エターナルの50%のシールドは、層のシールドに置き換わる'],
      ['シールドの量','1枚目はその敵の最大ライフの3倍。WAVE3からは3.9倍(デュラハン4.9倍・ムー5.7倍)。割れるたびに次の1枚が30%ずつ大きくなる。割りきったあとのボスのライフにも同じ倍率(ふつうの敵のライフはそのまま)'],
      ['割れるたび','敵の攻撃力 +20%。WAVE3からは +25%(最後の1枚も。蘇るたびにも同じだけ)'],
      ['連撃','デュラハンは4枚目が割れたら必殺技が2連撃、ムーは4枚目で2連撃・5枚目で3連撃(合計の威力は同じ。ガードは1枚で1発ずつ止まり、2枚以上で全部止まる)'],
    ]);
    if(difficultyId===ETERNAL_SETTING.id||difficultyId===INFERNO_SETTING.id||difficultyId===EREBUS_SETTING.id||difficultyId===ACHERON_SETTING.id||difficultyId===COCYTUS_SETTING.id) push('シールドと貫き',[
      ['シールド','WAVEの始めに、敵が最大ライフ50%ぶんのシールドをまとう。シールドを割るまで敵のライフは減らない'],
      ['シールドと距離強化','シールドに当てたダメージは、距離強化(間合いのボーナス)に数えない'],
      ['貫き','敵の攻撃の一部が丈夫さを無視する（冥府Lvごと 30% / 35% / 40% / 45% / 50%）'],
    ]);
  }
  push('カード',[
    rules.assistCardEffect!=null&&['アシストカード効果',specialRulePercent(rules.assistCardEffect)],
  ]);
  push('補正',[
    rules.waveEnhancement!=null&&['WAVE後強化',specialRulePercent(rules.waveEnhancement)],
    rules.positiveModifier!=null&&['＋補正',specialRulePercent(rules.positiveModifier)],
    rules.negativeModifier!=null&&['－補正',specialRulePercent(rules.negativeModifier)],
    rules.distanceEnhancement!=null&&['距離強化',specialRulePercent(rules.distanceEnhancement)],
  ]);
  push('ダメージ・ガッツ',[
    rules.damageDealt!=null&&['与ダメージ',specialRulePercent(rules.damageDealt)],
    rules.allyJoinBonus!=null&&['供モン加入ボーナス',specialRulePercent(rules.allyJoinBonus)],
    rules.gutsCost!=null&&['消費ガッツ',specialRulePercent(rules.gutsCost)],
  ]);
  push('累計ターン',[
    rules.enemyTurnRate!=null&&['敵ライフ/攻撃力',`累計1ターンごと+${precisePercent(rules.enemyTurnRate)}`],
    rules.allyJoinPenaltyRate!=null&&['加入B倍率',`累計1ターンごと-${turnPointText(rules.allyJoinPenaltyRate)}${rules.minimumAllyJoinBonus!=null?`（最低${specialRulePercent(rules.minimumAllyJoinBonus)}）`:''}`],
    rules.damageTurnRate!=null&&['与ダメ倍率',`経過1ターンごと-${turnPointText(rules.damageTurnRate)}（${specialRulePercent(rules.minimumDamageDealt??0)}で停止）`],
  ]);
  push('WAVEターン',[
    // クイックの自動成長は成長率そのものから引く(10%→…)ので「pt」、
    // トレーニングは増える量へ掛かるので「%」。掛かり方が違うので言い方も分ける
    quick
      ? (rules.awakeningPenaltyRate!=null&&['自動成長',`WAVE内1ターンごと-${turnPointText(rules.awakeningPenaltyRate)}`])
      : (rules.awakeningZeroTurns>0&&['トレーニング',`強化量が WAVE内1ターンごと-${precisePercent(1/rules.awakeningZeroTurns)}（${rules.awakeningZeroTurns}ターンで0%）`]),
    (quick?rules.awakeningPenaltyRate!=null:rules.awakeningZeroTurns>0)&&Array.isArray(rules.awakeningPenaltyExcludes)&&rules.awakeningPenaltyExcludes.includes('distance')&&['対象外','距離強化は下がらない'],
  ]);
  const breakRule=extremeDistanceBreakRule(difficultyId);
  if(breakRule)push('DISTANCE BREAK',[
    ['進行',`累計${breakRule.interval}ターンごとに1距離の弱体Lv上昇`],
    ['弱体倍率',`Lv1 ${specialRulePercent(breakRule.damageDealtPerLevel)} / Lv2 ${specialRulePercent(breakRule.damageDealtPerLevel**2)} / Lv3 ${compactPercent(breakRule.damageDealtPerLevel**3)}（以降も半減）`],
    ['安全距離',breakRule.safeDistanceCount>0?`${breakRule.safeDistanceCount}距離は最後まで弱体化しない`:'なし（4距離全て弱体化する）'],
  ]);
  const revivalRule=extremeRevivalRule(difficultyId);
  // COCYTUSの蘇り(全回復・最大ライフが増える)は「層のシールド」の欄に書くので、ここ(半分で起き上がる形)には出さない
  if(revivalRule&&!(Number(revivalRule.maxHpRatePerRevival)>0))push('不死（死者の再起）',[
    ['対象',Object.entries(revivalRule.waves).map(([waveNumber,count])=>`WAVE${waveNumber}（${count}回）`).join(' / ')],
    ['復活時',`ライフ${specialRulePercent(revivalRule.hpRate)}で起き上がる（最大ライフは変わらない）`],
    ['起き上がるたび',`敵の攻撃力 +${specialRulePercent(revivalRule.atkBoostPerRevival)}`],
  ]);
  // 冥界チャレンジ(INFERNO・COCYTUS)は、ルール詳細の先頭にシールドの1枚を置く(2026-11-01 社長「ルール詳細の先頭にシールドの1枚」)。
  // 冥府などの引き継ぎは、そのうしろへ回す
  if(isUnderworldDifficultyId(difficultyId)){
    const first=groups.findIndex(g=>g.title==='ボスの層のシールド'||g.title==='層のシールド');
    if(first>0)groups.unshift(...groups.splice(first,1));
  }
  return groups;
};
// カードには中身を並べず、特殊ルールがあることだけを出す(INFINITYは種類が多いので複合と書く)
const extremeRuleSummaryText = (difficultyId) =>
  extremeRuleDetailGroups(difficultyId).length>=4 ? '複合特殊ルールあり' : '特殊ルールあり';
// 特殊倍率は、既存式が出した最終的な獲得量・補正値へだけ掛ける。
const applyNightmareSignedModifier = (value, specialDifficulty=null, waveNumber=1) => value * (specialDifficulty
  ? effectiveExtremeSpecialRule(specialDifficulty, value >= 0 ? 'positiveModifier' : 'negativeModifier',waveNumber) : 1);
const applyNightmareWaveEnhancement = (value, specialDifficulty=null) => value * (specialDifficulty
  ? extremeSpecialRule(specialDifficulty, 'waveEnhancement') : 1);
const applyNightmareStatGain = (before, normalAfter, specialDifficulty=null) => before
  + Math.floor(applyNightmareWaveEnhancement(normalAfter - before, specialDifficulty));
// 与えたダメージ1につき伸びる「間合いのボーナス」。
// WAVE後に距離ごとのダメージへ掛けて距離ボーナスを伸ばすのも、あとから入る子の
// 追いつき補正でベース値を出すのも、ここを通す(2か所で別々に書くとずれる)。
const DIST_BONUS_PER_DAMAGE = 0.001 / 100;
// WAVE後に増える「距離強化」だけへ掛ける倍率。
// NIGHTMAREは waveEnhancement でWAVE後強化そのものが50%になるのでそれをそのまま使う。
// INFINITYは距離強化だけを50%にし、通常トレーニングへは重ねないので専用ルールを持つ
// (ここで分けておかないと、ULTIMATE由来のトレーニング低下と50%が二重に掛かってしまう)。
const applyDistanceEnhancement = (value, specialDifficulty=null, waveNumber=1) => {
  const distanceRate=extremeWaveStage(specialDifficulty)?effectiveExtremeSpecialRule(specialDifficulty,'distanceEnhancement',waveNumber):extremeRuleNumber(specialDifficulty,'distanceEnhancement');
  return distanceRate!=null ? value*distanceRate : applyNightmareWaveEnhancement(value,specialDifficulty);
};
const ultimateEnemyTurnMultiplier = (turns, specialDifficulty=ULTIMATE_SETTING.id) => {
  const rate=extremeRuleNumber(specialDifficulty,'enemyTurnRate');
  return rate==null ? 1 : 1 + Math.max(0,Number(turns)||0)*rate;
};
const pendingUltimateDistanceBreak = (totalTurns, breakLevels, waveNumber, specialDifficulty=null) => {
  const breakRule=extremeDistanceBreakRule(specialDifficulty);
  if(!breakRule||Number(waveNumber)>=10)return null;
  const appliedCount=Array.isArray(breakLevels)?breakLevels.reduce((sum,level)=>sum+(Number(level)||0),0):0;
  const threshold=(appliedCount+1)*breakRule.interval;
  return (Number(totalTurns)||0)>=threshold?threshold:null;
};
const drawUltimateDistanceBreak = (breakLevels, random=Math.random, safeDistanceCount=1) => {
  const levels=RANGE_LABELS.map((_,index)=>Math.max(0,Number(breakLevels?.[index])||0));
  const activeCount=levels.filter(level=>level>0).length;
  const minimumActiveLevel=activeCount?Math.min(...levels.filter(level=>level>0)):0;
  const maxActive=Math.max(0,RANGE_LABELS.length-Math.max(0,Number(safeDistanceCount)||0));
  const candidates=RANGE_LABELS.map((_,index)=>index).filter(index=>activeCount<maxActive?levels[index]===0:levels[index]===minimumActiveLevel);
  if(!candidates.length)return null;
  const roll=Math.max(0,Math.min(0.999999999999,Number(random())||0));
  return candidates[Math.floor(roll*candidates.length)];
};
const applyUltimateDistanceBreak = (damage, slotIndex, breakLevels, specialDifficulty=null, cardType=null) => {
  const breakRule=extremeDistanceBreakRule(specialDifficulty);
  const isMonsterAttack=['atk','range_atk','unique'].includes(cardType);
  const level=Math.max(0,Number(breakLevels?.[slotIndex])||0);
  return breakRule&&isMonsterAttack&&level>0
    ? Math.floor((Number(damage)||0)*(breakRule.damageDealtPerLevel**level)) : damage;
};
// 与ダメ低下・加入B低下はどちらも「1 - 経過T×率」で、下限だけ難易度ごとに違う。
// 下限を書いていない難易度(ULTIMATE の加入B)は0止まりで、これまでどおりの挙動になる。
const ultimateDamageTurnMultiplier = (turns, specialDifficulty=null) => {
  const rate=extremeRuleNumber(specialDifficulty,'damageTurnRate');
  if(rate==null)return 1;
  return Math.max(extremeRuleNumber(specialDifficulty,'minimumDamageDealt')??0,1-Math.max(0,Number(turns)||0)*rate);
};
// 段階を持つ難易度は、その難易度・そのWAVEの段階が持つ低下率と下限を使う。
const extremeStagedDamageTurnMultiplier = (turns,difficultyId,waveNumber) => {
  const staged=extremeWaveStageRules(difficultyId,waveNumber);
  if(!staged)return 1;
  return Math.max(staged.minimumDamageDealt,1-Math.max(0,Number(turns)||0)*staged.damageTurnRate);
};
const godDamageTurnMultiplier = (turns,waveNumber) => extremeStagedDamageTurnMultiplier(turns,GOD_SETTING.id,waveNumber);
const extremeDamageTurnMultiplier = (turns,specialDifficulty=null,waveNumber=1) => extremeWaveStage(specialDifficulty)
  ? extremeStagedDamageTurnMultiplier(turns,specialDifficulty,waveNumber) : ultimateDamageTurnMultiplier(turns,specialDifficulty);
const extremeSpecialDamageMultiplier = (turns,slotIndex,breakLevels,specialDifficulty=null,waveNumber=1,cardType=null) => {
  const turnMultiplier=extremeDamageTurnMultiplier(turns,specialDifficulty,waveNumber);
  const breakRule=effectiveExtremeDistanceBreakRule(specialDifficulty,waveNumber);
  const level=Math.max(0,Number(breakLevels?.[slotIndex])||0);
  const isMonsterAttack=['atk','range_atk','unique'].includes(cardType);
  const breakMultiplier=breakRule&&isMonsterAttack&&level>0?breakRule.damageDealtPerLevel**level:1;
  return turnMultiplier*breakMultiplier;
};
// 段階を持つ難易度の与ダメージ。倍率をすべて掛け合わせてから1回だけ切り捨てる
// (途中でfloorすると、段階とBREAKが重なったときに丸め落ちが二重に効いてしまう)。
const applyExtremeStagedDamage = (damage,turns,slotIndex,breakLevels,difficultyId,waveNumber,cardType=null) =>
  Math.floor((Number(damage)||0)*extremeSpecialDamageMultiplier(turns,slotIndex,breakLevels,difficultyId,waveNumber,cardType));
const applyGodSpecialDamage = (damage,turns,slotIndex,breakLevels,waveNumber,cardType=null) =>
  applyExtremeStagedDamage(damage,turns,slotIndex,breakLevels,GOD_SETTING.id,waveNumber,cardType);
const ultimateAllyJoinMultiplier = (turns, specialDifficulty=ULTIMATE_SETTING.id) => {
  const rate=extremeRuleNumber(specialDifficulty,'allyJoinPenaltyRate');
  if(rate==null)return 1;
  return Math.max(extremeRuleNumber(specialDifficulty,'minimumAllyJoinBonus')??0,1-Math.max(0,Number(turns)||0)*rate);
};
// トレーニングで「上がる量」へ掛かる倍率。awakeningZeroTurns ターンでちょうど0になる
// (ULTIMATE / INFINITYは20T)。1ターンあたりの下がり幅は 1 / awakeningZeroTurns。
// **率から引くのではなく、増加量へ掛ける。** 率から引くと、ちから+5%・ガッツ+5%のように
// 元の率が小さい項目だけが先に増加0になり、ライフ・丈夫さ(+20%)との差が開きすぎる。
// クイックの自動成長は成長率そのものから引く別の計算(awakeningPenaltyRate)なので、
// ここと同じ数字を使い回さない。
const trainingGainRate = (turns, specialDifficulty=null) => {
  const zeroTurns=extremeRuleNumber(specialDifficulty,'awakeningZeroTurns');
  if(zeroTurns==null||zeroTurns<=0)return 1;
  return Math.max(0,1-Math.max(0,Number(turns)||0)/zeroTurns);
};
// ===== トレーニング(WAVEクリアごとの強化。旧「能力覚醒」) =====
// 4種類から2回選ぶ。同じ項目を2回選んでもよく、その場合は1回目を適用した結果へ
// 2回目をかける(2回分をまとめて足す別計算にはしない)。
// クイックモードはこの画面を通らず自動成長するため、ここは影響しない。
const TRAINING_PICK_COUNT = 2;
const TRAINING_OPTIONS = Object.freeze([
  Object.freeze({ id:'hp',   name:'走り込み',   stat:'hp',   flat:0, rate:0.20, statLabel:'ライフ',  effect:'ライフ +20%' }),
  Object.freeze({ id:'atk',  name:'ドミノ倒し', stat:'atk',  flat:0, rate:0.05, statLabel:'ちから',  effect:'ちから +5%' }),
  Object.freeze({ id:'def',  name:'丸太うけ',   stat:'def',  flat:0, rate:0.20, statLabel:'丈夫さ',  effect:'丈夫さ +20%' }),
  Object.freeze({ id:'guts', name:'猛勉強',     stat:'guts', flat:5, rate:0.05, statLabel:'ガッツ',  effect:'ガッツ +5 ＆ +5%' }),
]);
// タクティクスプロだけ、ドミノ倒しを猛勉強と同じ「+5 ＆ +5%」にする(2026-09-26 ユーザー指示)。
// ほかのモードは TRAINING_OPTIONS のまま。項目の並びとidは変えない(AUTOの選び方もidで決まる)
const TACTICS_PRO_TRAINING_OPTIONS = Object.freeze(TRAINING_OPTIONS.map(option=>option.id==='atk'
  ? Object.freeze({ ...option, flat:5, effect:'ちから +5 ＆ +5%' }) : option));
const trainingOptionsFor = (mode=null) => mode===BATTLE_MODE_TACTICS_PRO ? TACTICS_PRO_TRAINING_OPTIONS : TRAINING_OPTIONS;
// ===== 強化フェーズ(WAVEクリア後にバトルへ戻るまで)の手順 =====
// 画面の上に「トレーニング → 供モン → 配置 → 固有技 → アシストカード」のように、
// いまどこにいて、あと何画面でバトルへ戻るのかを出すための並び。
// 進み方そのものは handleTraining / finishQuickGrowth / continueAfterUniqueUpgrade が決めていて、
// ここはそれと同じ条件で**先に並びを組むだけ**(ここを変えても進み方は変わらない)。
//   ・供モンが来るのは WAVE 2・4・6 で、編成に空きがあり、候補が1体でもいるとき
//   ・種族チャレンジは供モンが来なくても固有技の強化へ進む
//   ・WAVE 1・3・5・7・9 はアシストカードを選んでから次のWAVEへ
//   ・クイックモードはトレーニングの代わりに自動成長。供モンを選んだら加入を見て次のWAVEへ
const POST_WAVE_JOIN_WAVES = Object.freeze([2,4,6]);
const POST_WAVE_TEACHING_WAVES = Object.freeze([1,3,5,7,9]);
const postWavePhasePlan = ({ wave, quick=false, joinPossible=false, speciesChallenge=false } = {}) => {
  const w=Number(wave)||0;
  const joinWave=POST_WAVE_JOIN_WAVES.includes(w);
  if(quick) return joinWave&&joinPossible ? ['growth','ally','slot'] : ['growth'];
  if(joinWave&&joinPossible) return ['training','ally','slot','skill','teaching'];
  if(joinWave&&speciesChallenge) return ['training','skill','teaching'];
  if(POST_WAVE_TEACHING_WAVES.includes(w)) return ['training','teaching'];
  return ['training'];
};
const chooseAutoTrainingPicks = (strategy, rng=Math.random) => {
  const fixed={offense:['atk','guts'],defense:['hp','def'],guts:['guts','guts']}[strategy];
  if(fixed)return [...fixed];
  return Array.from({length:TRAINING_PICK_COUNT},()=>{
    const roll=Math.max(0,Math.min(0.999999999999,Number(rng())||0));
    return TRAINING_OPTIONS[Math.floor(roll*TRAINING_OPTIONS.length)].id;
  });
};

// 手動画面へ実際に提示された合法候補だけから選ぶ。ラン開始時は全候補、
// WAVE後は所持済みかつLv2未満の候補を優先し、同条件内はランダムにする。
const chooseAutoTeachingCard = (candidates, owned, isInitial, rng=Math.random) => {
  if (!Array.isArray(candidates) || candidates.length===0) return null;
  const preferred=isInitial?[]:candidates.filter(card=>owned.some(item=>item.id===card.id&&item.evoLevel<2));
  const choices=preferred.length>0?preferred:candidates;
  return choices[Math.floor(rng()*choices.length)]||choices[0]||null;
};
// AUTO∞の周回で、ラン開始時の最初のアシストカードをそろえるための解決。
// 1周目で実際に確定したカードのID(手動でもAUTOでもよい)を repeatRunTemplate が覚えており、
// 2周目以降の最初の PICK_TEACHING でそのカードを選び直す。
// 覚えたIDが今の候補から見つからないときは null を返し、呼び出し側は
// これまでどおり chooseAutoTeachingCard のランダム選択へ落とす(AUTOを止めない)。
const resolveRepeatInitialTeaching = (candidates, teachingId) => {
  if (!Array.isArray(candidates) || !teachingId) return null;
  return candidates.find(card => card && card.id === teachingId) || null;
};
const trainingOptionOf = (id, mode=null) => trainingOptionsFor(mode).find(option=>option.id===id) || null;
// トレーニング1回ぶんを適用する。掛かり方は次の順:
//   ・まず通常どおりの増加後の値を出す(固定値を足してから割合を掛け、Math.floor)
//   ・ULTIMATE / INFINITYは、その増加量へ trainingGainRate を掛ける
//     (率から引かない。4種すべてが同じ割合で目減りする)
//   ・NIGHTMAREは増えたぶんだけをapplyNightmareStatGainで調整する
const resolveTrainingStep = (stats, optionId, turns, specialDifficulty=null, mode=null) => {
  const before={atk:Number(stats?.atk)||0,def:Number(stats?.def)||0,hp:Number(stats?.hp)||0,guts:Number(stats?.guts)||0};
  const option=trainingOptionOf(optionId,mode);
  if(!option)return before;
  const base=before[option.stat];
  // 通常の増加量を先に出してから、低下ぶんを「増加量へ掛ける」。
  // 以前は率から引いていた(max(0, 効果率 - T×0.75%))ため、ちから+5%・ガッツ+5%のように
  // 元の率が小さい項目だけが7ターンで増加0になり、ライフ・丈夫さ(+20%)との差が開きすぎていた。
  const normalAfter=Math.floor((base+option.flat)*(1+option.rate));
  const after=base+Math.floor((normalAfter-base)*trainingGainRate(turns,specialDifficulty));
  return {...before,[option.stat]:applyNightmareStatGain(base,after,specialDifficulty)};
};
// 選んだ順に1回ずつ重ねてかける。同じ項目を2回選んだときも、この積み重ねで自然に複利になる
const resolveTrainingStats = (stats, picks, turns, specialDifficulty=null, mode=null) =>
  (Array.isArray(picks)?picks:[]).reduce((acc,id)=>resolveTrainingStep(acc,id,turns,specialDifficulty,mode),
    {atk:Number(stats?.atk)||0,def:Number(stats?.def)||0,hp:Number(stats?.hp)||0,guts:Number(stats?.guts)||0});
// 整数で扱うバトル値の特殊ルール倍率はここでだけ丸める。対象ルールがない難易度は
// extremeSpecialRule が1を返すため、EXTREME / NIGHTMAREを含む既存値は変化しない。
const applyExtremeIntegerRule = (value, specialDifficulty=null, rule) => Math.floor(
  (Number(value)||0) * (specialDifficulty ? extremeSpecialRule(specialDifficulty,rule) : 1));
// 供モン加入時のステータス加算だけを難易度別に丸める。ULTIMATEは加入直前の
// WAVE結果に確定済みの累計ターンを使い、CHAOSの固定50%とは重ねない。
const applyAllyJoinBonus = (value, specialDifficulty=null, totalTurns=0) => {
  if(extremeRuleNumber(specialDifficulty,'allyJoinPenaltyRate')!=null){
    return Math.floor((Number(value)||0)*ultimateAllyJoinMultiplier(totalTurns,specialDifficulty));
  }
  return applyExtremeIntegerRule(value,specialDifficulty,'allyJoinBonus');
};
// 極限チャレンジの説明にはモード全体に共通する特徴を十分に載せる。EXTREME固有の倍率や
// アシストカード50%は、ここではなく難易度カード側で案内する
const EXTREME_MODE = Object.freeze({
  id:'extreme', label:'極限チャレンジ', short:'極限', emoji:'🔥', color:'#e879f9',
  tagline:'育てたモンスターで限界へ挑む、上級者向け高難度モード',
  highlights:[['⚔️','通常チャレンジを超える高難易度'],['🔥','EXTREMEから始まる、さらなる強敵への挑戦'],['✨','高難易度に見合った高い報酬']],
  points:[
    ['⚔️','モード概要','通常チャレンジのさらに上に位置する、上級者向けの高難易度モードです。育てたモンスターで限界に挑みます。'],
    ['🔥','難易度','EXTREMEから始まり、さらに上位の難易度が並びます。難易度が上がるほど、より強力な敵との戦いになります。'],
    ['✨','報酬','強敵を乗り越えた先で、高難易度に見合った高い報酬を狙えます。'],
    ['🎯','こんな人におすすめ','通常チャレンジを攻略し、育成したモンスターの実力をさらに試したい人におすすめです。'],
  ],
});
// 解放条件。チャレンジモードで Grand Master / Hell / Legend のどれかを1回以上クリアしていること。
// 判定には既存の mh_clears_<難易度> をそのまま読む(新しい解放フラグは作らない)ので、
// 旧セーブのプレイヤーもログインした時点で解放済みとして扱われる
const EXTREME_UNLOCK_DIFFICULTIES = Object.freeze(['GrandMaster', 'Hell', 'Legend']);
const EXTREME_UNLOCK_TEXT = 'チャレンジ Grand Master以上クリアで解放';
const isExtremeUnlocked = (clearCounts) => EXTREME_UNLOCK_DIFFICULTIES
  .some(key => (Number(clearCounts?.[key]) || 0) > 0);
// 極限チャレンジの記録。チャレンジ・クイック・プロと同じく専用の接頭辞へ分けて保存し、
// 既存の mh_hs_* / mh_clears_* は一切書き換えない(全国ランキングへも送らない)
const extremeBestScoreKey = (id) => `mh_extreme_hs_${id}`;
const extremeClearCountKey = (id) => `mh_extreme_clears_${id}`;
const EXTREME_BEST_SCORE_KEY = extremeBestScoreKey('EXTREME');
const EXTREME_CLEAR_COUNT_KEY = extremeClearCountKey('EXTREME');
const NIGHTMARE_BEST_SCORE_KEY = extremeBestScoreKey('NIGHTMARE');
const NIGHTMARE_CLEAR_COUNT_KEY = extremeClearCountKey('NIGHTMARE');
const CHAOS_BEST_SCORE_KEY = extremeBestScoreKey('CHAOS');
const CHAOS_CLEAR_COUNT_KEY = extremeClearCountKey('CHAOS');
const ULTIMATE_BEST_SCORE_KEY = extremeBestScoreKey('ULTIMATE');
const ULTIMATE_CLEAR_COUNT_KEY = extremeClearCountKey('ULTIMATE');
// INFINITYも同じ動的キー方式(mh_extreme_hs_INFINITY / mh_extreme_clears_INFINITY)。
// 旧セーブにこのキーは無いが、読み込みは既定値0を通すので移行処理はいらない。
const INFINITY_BEST_SCORE_KEY = extremeBestScoreKey('INFINITY');
const INFINITY_CLEAR_COUNT_KEY = extremeClearCountKey('INFINITY');
const normalizeExtremeRecordValue = (value) => Math.max(0, Math.floor(Number(value) || 0));
// NIGHTMAREの解放には既存のEXTREMEクリア回数を再利用する。
const isNightmareUnlocked = (extremeClearCount) => (Number(extremeClearCount) || 0) > 0;
const isChaosUnlocked = (nightmareClearCount) => (Number(nightmareClearCount) || 0) > 0;
const isUltimateUnlocked = (chaosClearCount) => (Number(chaosClearCount) || 0) > 0;
const isInfinityUnlocked = (ultimateClearCount) => (Number(ultimateClearCount) || 0) > 0;
const isGodUnlocked = (infinityClearCount) => (Number(infinityClearCount) || 0) > 0;
const isRagnarokUnlocked = (godClearCount) => (Number(godClearCount) || 0) > 0;
const isHelheimUnlocked = (ragnarokClearCount) => (Number(ragnarokClearCount) || 0) > 0;
const isEternalUnlocked = (helheimClearCount) => (Number(helheimClearCount) || 0) > 0;
const isInfernoUnlocked = (eternalClearCount) => (Number(eternalClearCount) || 0) > 0;
// EREBUS(INFERNO と COCYTUS のあいだ・2026-11-04)は INFERNO を1回以上クリアすると開く
const isErebusUnlocked = (infernoClearCount) => (Number(infernoClearCount) || 0) > 0;
// ACHERON(EREBUS と COCYTUS のあいだ・2026-12-06)は EREBUS を1回以上クリアすると開く
const isAcheronUnlocked = (erebusClearCount) => (Number(erebusClearCount) || 0) > 0;
// COCYTUS は ACHERON を1回以上クリアすると開く(2026-12-06 から。それまでは EREBUS のクリアで開いていた)。
//   ★段を間に足す前に COCYTUS が開いていた人は閉じない(2026-11-04 EREBUS のとき・2026-12-06 ACHERON のときの社長の決め)。
//   開いていたかは、公開のあと最初の読み込みで1回だけ作る印で見る: mh_cocytus_open_kept_v1(EREBUS を足したとき)と
//   mh_cocytus_open_kept_2nd_v1(ACHERON を足したとき)。呼ぶ側は2つを mergeCocytusOpenKept でまとめて渡す。COCYTUS の記録がある人も開いたまま
const isCocytusUnlocked = (acheronClearCount, kept = null, cocytusRecord = 0) => (Number(acheronClearCount) || 0) > 0
  || normalizeCocytusOpenKept(kept).extreme === true || (Number(cocytusRecord) || 0) > 0;
// 印の中身: { version:1, extreme: 極限で INFERNO をクリアしていたか, species: 種族チャレンジで INFERNO をクリアしていた種族の id }。
//   読めない・壊れているときは「どれも開いていなかった」(閉じる側)ではなく、作り直さずに既定の空として読む(作るのは読み込みの1回だけ)
const COCYTUS_OPEN_KEPT_KEY = 'mh_cocytus_open_kept_v1';
const normalizeCocytusOpenKept = (value) => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const species = Array.isArray(v.species) ? [...new Set(v.species.filter(id => typeof id === 'string' && id))] : [];
  return { version: 1, extreme: v.extreme === true, species };
};
// 公開のあと最初の読み込みで、いまの記録から印を作る(INFERNO のクリアがあれば、そこで COCYTUS が開いていた)
const buildCocytusOpenKept = (extremeClearCounts, speciesProgress) => {
  const extreme = (Number(extremeClearCounts?.[INFERNO_SETTING.id]) || 0) > 0;
  const species = Object.entries(normalizeSpeciesChallengeProgress(speciesProgress).species)
    .filter(([, entry]) => entry?.cleared?.[INFERNO_SETTING.id] === true).map(([id]) => id);
  return normalizeCocytusOpenKept({ extreme, species });
};
// ACHERON を足したとき(2026-12-06)の印。中身の形は v1 と同じ。公開のあと最初の読み込みで1回だけ、いまの記録から作る
//   (極限で EREBUS をクリアしていれば、そこで COCYTUS が開いていた。種族チャレンジで EREBUS をクリアしていた種族も同じ)。v1 には触らない
const COCYTUS_OPEN_KEPT_2ND_KEY = 'mh_cocytus_open_kept_2nd_v1';
const buildCocytusOpenKept2nd = (extremeClearCounts, speciesProgress) => {
  const extreme = (Number(extremeClearCounts?.[EREBUS_SETTING.id]) || 0) > 0;
  const species = Object.entries(normalizeSpeciesChallengeProgress(speciesProgress).species)
    .filter(([, entry]) => entry?.cleared?.[EREBUS_SETTING.id] === true).map(([id]) => id);
  return normalizeCocytusOpenKept({ extreme, species });
};
// 2つの印をまとめる(どちらかで開いていれば開いたまま)
const mergeCocytusOpenKept = (...list) => {
  const all = list.map(normalizeCocytusOpenKept);
  return normalizeCocytusOpenKept({ extreme: all.some(k => k.extreme === true), species: all.flatMap(k => k.species) });
};
// 種族チャレンジで、その種族の COCYTUS を印で開いたままにするか(isSpeciesChallengeDifficultyUnlocked の keptOpenIds に渡す)
const cocytusKeptOpenIdsFor = (kept, speciesId) => normalizeCocytusOpenKept(kept).species.includes(speciesId) ? [COCYTUS_SETTING.id] : [];
// 冥界チャレンジのタブは ETERNAL を1回以上クリアすると開く(今の INFERNO の解放と同じ)
const isUnderworldUnlocked = (eternalClearCount) => (Number(eternalClearCount) || 0) > 0;
// 難易度のシールドの枚数の幅(見た目のカードの「🛡×3〜5」に使う)。層を持たない難易度は ''
const underworldShieldLayerRange = (difficultyId) => {
  const counts=Array.from({length:10},(_,i)=>Math.floor(Number(extremeWaveStageRules(difficultyId,i+1)?.shieldLayers)||0)).filter(n=>n>0);
  if(!counts.length)return '';
  const min=Math.min(...counts), max=Math.max(...counts);
  return min===max?String(min):`${min}〜${max}`;
};
const normalizeBattleDifficulty = (value) => quickDifficultySetting(value) ? value : 'Normal';
// 難易度選択を開いたときの既定位置。前に遊んだ難易度を引きずらず、いつでもノーマルから始める
const BATTLE_DEFAULT_DIFFICULTY = 'Normal';
// クリアするともらえる虹のプシュケー。難易度が高いほど多い。
// 難易度のキーは DIFFICULTY_SETTINGS が正本なので、増減したらここも合わせる
// (ずれていないかは tools/breakthrough-item-check.js が見る)。
// もらえるのは「クリアしたとき」だけ。敗北・リタイア・スキップチケットでは配らない
const CLEAR_PSYCHE_REWARD = Object.freeze({
  Beginner: 1, Easy: 2, Normal: 3, Hard: 5, Expert: 7,
  Master: 10, GrandMaster: 15, Hell: 20, Legend: 25,
  EXTREME: 30, NIGHTMARE: 40, CHAOS: 50,
  ULTIMATE: QUICK_ULTIMATE_SETTING.psyche,
  INFINITY: QUICK_EXTREME_SETTINGS.INFINITY.psyche, GOD: QUICK_EXTREME_SETTINGS.GOD.psyche,
});
const clearPsycheReward = (difficulty) => Math.max(0, Math.floor(Number(CLEAR_PSYCHE_REWARD[normalizeBattleDifficulty(difficulty)]) || 0));
// ヘルプの中に出す「実データから作る表」。data/help.js の { t:'data', id } がこれを呼ぶ。
// 難易度の倍率やアイテムの値段をヘルプへ手で書き写すと、値を変えたときに片方だけ古くなる。
// (実際「難易度が3つしか載っていない」状態になっていた)。ここを通せば取りこぼしが起きない。
// 表を1つ足したいときは、ここに case を足して data/help.js から呼ぶ。
// ダイヤで買う商品のうち、いちばん安いものの値段。助手が「ダイヤが心もとない」と
// 声をかけるかどうかの判定にだけ使う(購入の可否は各商品ごとに別途見ている)。
// マーケットの画面から参照するので、必ず一番外側に置くこと
const CHEAPEST_GOLD_ITEM_COST = ((typeof BREEDER_MARKET_ITEMS !== 'undefined' && BREEDER_MARKET_ITEMS) || [])
  .filter(i => i.type === 'disc' || i.type === 'assist' || i.type === 'item')
  .reduce((min, i) => Math.min(min, Number(i.cost) || Infinity), Infinity);
