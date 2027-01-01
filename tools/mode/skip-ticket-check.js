const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// スキップチケット(序・破・急・極・覇)と、勇者モン選択のタブ(編成/ベースモン)を検証する。
// 報酬の計算は本番の関数をNode上で動かし、画面側の結線はソースで確認する。
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const root = path.resolve(TOOLS_DIR, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const breeder = fs.readFileSync(path.join(root, 'monster-hero/data/breeder.js'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const has = (needle) => source.includes(needle);
const grab = (text, a, b) => text.slice(text.indexOf(a), text.indexOf(b));

// --- アイテム定義 ---
const itemCtx = {};
vm.createContext(itemCtx);
vm.runInContext(
  // BREEDER_MARKET_ITEMS はその手前で作った一覧(みゅあの表情アイコンなど)を取り込むため、
  // TEACHING_CARDS から後ろを丸ごと読み込む。顔アイコンの画像定数は空文字に置き換える
  breeder.slice(breeder.indexOf('const TEACHING_CARDS = ['))
    .replace(/\b[A-Z_]+_(?:ICON|IMG)\b|\bDISC_STONE_BASE\b/g, "''")
  + '\nglobalThis.__i={BREEDER_MARKET_ITEMS,SKIP_TICKET_BY_DIFFICULTY};', itemCtx);
const { BREEDER_MARKET_ITEMS: items, SKIP_TICKET_BY_DIFFICULTY: byDiff } = itemCtx.__i;
const ticket = (id) => items.find(i => i.id === id);

// 販売価格は報酬計算とは独立した固定値。
const goldCtx = {};
vm.createContext(goldCtx);
vm.runInContext([
  grab(source, 'const WAVE_XP_TABLE =', 'const xpForLevel ='),
  grab(source, 'const DIFFICULTY_SETTINGS = {', 'const normalizeBattleDifficulty'),
  'globalThis.__g={goldForWavesCleared,xpForWavesCleared,DIFFICULTY_SETTINGS};',
].join('\n'), goldCtx);
const { goldForWavesCleared, xpForWavesCleared, DIFFICULTY_SETTINGS } = goldCtx.__g;
const skipClearGold = (diff) => goldForWavesCleared(10, DIFFICULTY_SETTINGS[diff].gold);
const skipClearXp = (diff) => xpForWavesCleared(10, DIFFICULTY_SETTINGS[diff].score);
check('スキップチケット・序は3,000ダイヤ', ticket('skip_ticket_jo')?.cost === 3000 && ticket('skip_ticket_jo')?.skipDifficulty === 'Normal');
check('スキップチケット・破は5,000ダイヤ', ticket('skip_ticket_ha')?.cost === 5000 && ticket('skip_ticket_ha')?.skipDifficulty === 'Hard');
check('スキップチケット・急は7,000ダイヤ', ticket('skip_ticket_kyu')?.cost === 7000 && ticket('skip_ticket_kyu')?.skipDifficulty === 'Expert');
check('スキップチケット・極は15,000ダイヤ', ticket('skip_ticket_kiwami')?.cost === 15000 && ticket('skip_ticket_kiwami')?.skipDifficulty === 'Master');
check('スキップチケット・覇は30,000ダイヤ', ticket('skip_ticket_haou')?.cost === 30000 && ticket('skip_ticket_haou')?.skipDifficulty === 'GrandMaster');
check('価格は難易度が上がるほど高い',
  ticket('skip_ticket_jo').cost < ticket('skip_ticket_ha').cost
  && ticket('skip_ticket_ha').cost < ticket('skip_ticket_kyu').cost
  && ticket('skip_ticket_kyu').cost < ticket('skip_ticket_kiwami').cost
  && ticket('skip_ticket_kiwami').cost < ticket('skip_ticket_haou').cost);
const skipTicketIds = ['skip_ticket_jo', 'skip_ticket_ha', 'skip_ticket_kyu', 'skip_ticket_kiwami', 'skip_ticket_haou'];
check('5種ともマーケットで買える消耗アイテム', skipTicketIds.every(id => ticket(id)?.type === 'item' && ticket(id)?.usage === 'battleSkip'));
check('難易度→チケットの対応表が5段階そろう',
  byDiff.Normal === 'skip_ticket_jo'
  && byDiff.Hard === 'skip_ticket_ha'
  && byDiff.Expert === 'skip_ticket_kyu'
  && byDiff.Master === 'skip_ticket_kiwami'
  && byDiff.GrandMaster === 'skip_ticket_haou');
check('スキップできる難易度は5つ', Object.keys(byDiff).length === 5, Object.keys(byDiff).join('/'));
check('極/覇の1枚報酬は難易度倍率どおり',
  skipClearXp('Master') === 500
  && skipClearXp('GrandMaster') === 800
  && skipClearGold('Master') === 2000
  && skipClearGold('GrandMaster') === 2500,
  `Master=${skipClearXp('Master')}XP/${skipClearGold('Master')}G GrandMaster=${skipClearXp('GrandMaster')}XP/${skipClearGold('GrandMaster')}G`);

// --- 配布(ログインボーナス・ミッション) ---
const rewardCtx = {};
vm.createContext(rewardCtx);
vm.runInContext(
  grab(source, 'const LOGIN_BONUS_REWARDS = [', 'const STAT_POINT_GAIN')
    + '\nglobalThis.__r={LOGIN_BONUS_REWARDS,GIFT_REWARD_LABELS,MISSION_DEFS};', rewardCtx);
const r = rewardCtx.__r;
const amountOf = (rewards, type) => (rewards || []).filter(x => x.type === type).reduce((a, x) => a + x.amount, 0);

check('ログインボーナスは毎日 序を1枚配る', r.LOGIN_BONUS_REWARDS.length === 7 && r.LOGIN_BONUS_REWARDS.every(day => amountOf(day, 'skipTicketJo') === 1));
check('ログインボーナスの既存報酬は残っている',
  amountOf(r.LOGIN_BONUS_REWARDS[0], 'diamond') === 500 && amountOf(r.LOGIN_BONUS_REWARDS[5], 'diamond') === 2000
    && amountOf(r.LOGIN_BONUS_REWARDS[1], 'dyeMock') === 1 && amountOf(r.LOGIN_BONUS_REWARDS[6], 'bondPointReset') === 1);

// ダイヤの数は報酬の調整で変わる(ウィークリーは 2000→3000)。ここで見るのは「チケットが足されてダイヤも残っている」ことだけ
const dailyComplete = r.MISSION_DEFS.daily.find(x => x.id === 'daily_complete');
const weeklyComplete = r.MISSION_DEFS.weekly.find(x => x.id === 'weekly_complete');
check('デイリーコンプリート報酬に 破 を1枚追加', amountOf(dailyComplete.rewards, 'skipTicketHa') === 1 && amountOf(dailyComplete.rewards, 'diamond') > 0);
check('ウィークリーコンプリート報酬に 急 を1枚追加', amountOf(weeklyComplete.rewards, 'skipTicketKyu') === 1 && amountOf(weeklyComplete.rewards, 'diamond') > 0);
check('配布対象3種のギフト表示名はそのまま',
  r.GIFT_REWARD_LABELS.skipTicketJo === 'スキップチケット・序' && r.GIFT_REWARD_LABELS.skipTicketHa === 'スキップチケット・破' && r.GIFT_REWARD_LABELS.skipTicketKyu === 'スキップチケット・急');
check('配布対象3種はギフト受取で正しいアイテムidへ変換する',
  has("skipTicketJo:'skip_ticket_jo', skipTicketHa:'skip_ticket_ha', skipTicketKyu:'skip_ticket_kyu'"));

// --- スキップの実処理 ---
const skipBlock = grab(source, 'const executeBattleSkip', 'const openBattleSkip');
check('チケットが無ければ実行しない', skipBlock.includes("const ticketsHave = ownedItemCount(ownedItemsRef.current, item.id);") && skipBlock.includes("if (ticketsHave <= 0) return;"));
check('連打しても1枚しか消費しない', skipBlock.includes('if (skipProcessingRef.current) return;') && skipBlock.includes('skipProcessingRef.current = true;'));
check('使った枚数だけチケットを減らして保存する', skipBlock.includes("{ ...ownedItemsRef.current, [item.id]: ticketsHave - count }") && (() => {
  // 減らして保存できなければ止まる。報酬(経験値・ダイヤ)はそのあと
  const save = skipBlock.indexOf("if (!await saveStoredValuesOrRollback([{ key:'mh_owned_items', before:ownedItemsRef.current, next:nextItems }], storeGet, storeSet)) { showStorageSaveFailed(); return; }");
  return save > 0 && save < skipBlock.indexOf('setOwnedItems(nextItems)') && save < skipBlock.indexOf("storeSet('mh_breeder_xp'") && save < skipBlock.indexOf("storeSet('mh_gold'");
})());
// 量は、クイックの1周クリア(awardRunRewards)と同じ。クリアの式を本番のソースからそのまま取り出して動かし、チケット1枚ぶんと突き合わせる
{
  const run = grab(source, 'const awardRunRewards = async', 'const executeBattleSkip');
  const expr = (name) => { const m = run.match(new RegExp(`const ${name} = applyQuick(?:Xp|Diamond)Policy\\(([\\s\\S]+?), runMode, quickRewardPolicyRunRef\\.current\\);`)); return m ? m[1] : null; };
  const parts = { breederXp: expr('breederXpGain'), gold: expr('goldGain'), bondXp: expr('gain') };
  const multBlock = grab(source, 'const runRewardMultipliers = () => {', '// ===== プロのランぶんを');
  check('クリアの式を取り出せる', Object.values(parts).every(Boolean) && multBlock.length > 100 && run.includes('const xpMult = xpMultBase * xmasBonus;') && run.includes('const goldMult = goldMultBase * xmasBonus;'));
  const c = { extremeRunRef: { current: false }, extremeDifficulty: 'EXTREME', runMode: 'quick', Math, Number, Object };
  vm.createContext(c);
  vm.runInContext([
    grab(source, 'const WAVE_XP_TABLE =', 'const xpForLevel ='),
    grab(source, 'const DIFFICULTY_SETTINGS = {', 'const normalizeBattleDifficulty'), // 難易度の表・quickDifficultySetting・quickClearRewards(本番のまま)
    `globalThis.clearOf=(difficulty,xmasBonus)=>{${multBlock};const {goldMult:gb,xpMult:xb}=runRewardMultipliers();const xpMult=xb*xmasBonus,goldMult=gb*xmasBonus,wavesCleared=10;return {breederXp:${parts.breederXp},bondXp:${parts.bondXp},gold:${parts.gold}};};globalThis.ticketOf=quickClearRewards;`,
  ].join('\n'), c);
  for (const diff of Object.keys(byDiff)) for (const bonus of [1, 1.5]) {
    const a = c.clearOf(diff, bonus), b = c.ticketOf(diff, bonus);
    check(`${diff}(期間の倍率 ${bonus}): クリアとチケットの経験値・ダイヤが同じ`, JSON.stringify(a) === JSON.stringify(b) && b.gold > 0 && b.breederXp > 0, JSON.stringify(b));
  }
  check('チケットはその部品と、その時の期間の倍率を使い、枚数ぶん掛ける',
    skipBlock.includes('quickClearRewards(flow.difficulty, xmasBattleBonusRateAt(Date.now()))')
    && ['oneTicket.breederXp * count', 'oneTicket.bondXp * count', 'oneTicket.gold * count'].every((t) => skipBlock.includes(t)));
  check('クリアも同じ期間の倍率を使う', run.includes('const xmasBonus = xmasBattleBonusRateAt(Date.now());'));
}
check('絆経験値の配り方も通常と同じ(勇者=満額・供モン1/2・控え1/4)', skipBlock.includes('buildRunBondAwards({'));
// バトル・合体と同じ共通処理を通す。ここだけ「1レベル=1ポイント」で数えていたため、
// 限界突破34回以上の倍率がスキップチケットにだけ効いていなかった
check('絆レベルが上がれば強化ポイントも配る(バトル・合体と同じ共通処理)',
  skipBlock.includes('return applyBondXpGain(mon, award.gain).masu;'));
check('ブリーダー経験値とポイントも入る', skipBlock.includes("storeSet('mh_breeder_xp', nextBreederXp, false)") && skipBlock.includes("storeSet('mh_breeder_points', next, false)"));
check('ダイヤも入る', skipBlock.includes("storeSet('mh_gold', goldAfter, false)"));
// A案: スコア・ランキング・クリア回数・ミッションは対象外
check('スコアを加算しない', !skipBlock.includes('setScore('));
check('ランキングへ送らない', !skipBlock.includes('submitRunScoreOnce') && !skipBlock.includes('submitLocalScore'));
check('クリア回数を記録しない', !skipBlock.includes('recordClearOnce') && !skipBlock.includes('mh_clears_'));
check('ミッション進捗を進めない', !skipBlock.includes('saveMissionProgress'));
check('マスモン登録はしない', !skipBlock.includes('registerMasuMon'));

// --- 画面 ---
check('難易度カードにスキップと説明ボタンがある', has('openBattleSkip(key)') && has('setSkipInfoItemId(tid)'));
check('チケットが無ければスキップは押せない', has('disabled={have<=0}') && has("'bg-slate-800 text-slate-500'"));
check('スキップの文字は1行に収まる形にする', has('whitespace-nowrap') && has('<span>スキップ</span>') && has('{have}枚'));
// 説明ボタンには disabled を付けない(チケットが無くても読める)
// 終端は開始位置より後ろから探す(モードのタブにも「？」ボタンがあるため)
const infoButtonAt = source.indexOf('<button onClick={()=>setSkipInfoItemId(tid)} aria-label="スキップの説明"');
const infoButton = source.slice(infoButtonAt, source.indexOf('？</button>', infoButtonAt));
check('説明ボタンはチケットが無くても押せる', infoButton.length > 0 && !infoButton.includes('disabled'));
check('説明に何がもらえて何がもらえないかを書く', has('受け取れるもの') && has('受け取れないもの') && has('スコアとランキングへの記録'));
check('編成を決める画面がある', has("gameState==='SKIP_PICK'") && has('勇者モン') && has('供モン1'));
check('編成/ベースモンのタブがある', has('setSkipPickTab(key)') && has('getUnlockedBaseMonsterList()'));
check('同じ種を二重に選べない', has('const skipMonKey = (mon) => mon ? String(mon.id)') && has('chosenKeys.has(skipMonKey(mon))'));
check('勇者モンを選ぶまで決定できない', has('disabled={!skipFlow.hero}'));
check('使う前に確認が出る', has('枚使いますか？') && has('executeBattleSkip'));
check('専用リザルトがある', has("gameState==='SKIP_RESULT'") && has('Skip Complete'));
check('リザルトに簡単な演出がある', has('setSkipAnimPhase(1)') && has('skipAnimPhase>0'));
check('リザルトに記録されない旨を出す', has('スコア・ランキング・クリア回数には記録されません'));
check('アイテム欄では使う対象を選ばせない', has("item.usage==='battleSkip'") && has('スキップで使用'));
check('スキップ画面のBGMが決まっている', has("SKIP_PICK: 'enhance',") && has("SKIP_RESULT: 'result',"));
// ヘルプの本文は data/help.js にデータとして持っている
const helpSrc = fs.readFileSync(path.join(root, 'monster-hero/data/help.js'), 'utf8');
check('ヘルプにスキップチケットの説明がある', helpSrc.includes("{ t:'data', id:'skipTickets' }") && helpSrc.includes('まとめて使うと受け取る量も枚数ぶんになります'));
// 所持数がどこでも分かるようにする
check('確認画面で使う前後の所持数が分かる', has('<span className="nm">所持数</span><b>{ownedItems[skipFlow.itemId]||0}枚 → {Math.max(0,(ownedItems[skipFlow.itemId]||0)-useCount)}枚</b>'));
check('リザルトで使った枚数と残り枚数が分かり、それぞれひと続きで読める', has('を<wbr/><span className="whitespace-nowrap">{skipResult.count||1}枚使いました</span><wbr/><span className="whitespace-nowrap">（残り {ownedItems[skipResult.itemId]||0}枚）</span>') && has('itemId: item.id,'));

// --- 複数枚をまとめて使う ---
check('使う枚数を1〜所持数に必ず丸める',
  has('const clampSkipCount = (value, itemId) => Math.max(1, Math.min(skipMaxCount(itemId), Math.floor(Number(value) || 1)));')
    && has('const skipMaxCount = (itemId) => Math.max(1, ownedItems[itemId] || 0);'));
check('スキップを始めるときは1枚から', has("setSkipFlow({ difficulty: difficultyKey, itemId, hero: null, allies: [], count: 1 });"));
check('実行時にも枚数を丸めてから消費する',
  skipBlock.includes('const count = Math.min(ticketsHave, clampSkipCount(flow.count, item.id));')
    && skipBlock.includes('[item.id]: ticketsHave - count'));
check('経験値・ダイヤ・絆経験値がすべて枚数ぶんになる',
  skipBlock.includes('const breederXpGain = oneTicket.breederXp * count;') && skipBlock.includes('const goldGain = oneTicket.gold * count;')
  && skipBlock.includes('const gain = oneTicket.bondXp * count;'));

// --- 報酬方針との組み合わせ ---
// 「プシュケー優先」「ダイヤ優先」は経験値を0にする代わりに虹・ダイヤを2倍にする方針だが、
// スキップは虹のプシュケーを配らない。この2つでスキップできてしまうと、
// ブリーダー経験値も絆経験値も0のままチケットだけ減る(実際にその不具合を出した)。
check('スキップは報酬方針が「育成」のときだけ使える',
  has("const skipAllowedByPolicy = (policy) => normalizeQuickRewardPolicy(policy) === QUICK_REWARD_POLICY_GROWTH;")
    && has('if (!skipAllowedByPolicy(quickRewardPolicy)) return;'));
check('画面側でも押せないようにしてある（2つの入口とも）',
  (source.match(/skipAllowedByPolicy\(quickRewardPolicy\)/g) || []).length >= 4,
  `${(source.match(/skipAllowedByPolicy\(quickRewardPolicy\)/g) || []).length}か所`);
check('押せない理由を画面に書いてある',
  (source.match(/スキップは「育成」方針のときだけ使えます/g) || []).length >= 2);
check('実行時にも方針を確かめてから消費する',
  skipBlock.indexOf('if (!skipAllowedByPolicy(quickRewardPolicy)) return;') >= 0
    && skipBlock.indexOf('if (!skipAllowedByPolicy(quickRewardPolicy)) return;') < skipBlock.indexOf('[item.id]: ticketsHave - count'));
// 方針で経験値を消す処理がスキップへ残っていると、また同じことが起きる
check('スキップの報酬に報酬方針を掛けていない',
  !skipBlock.includes('applyQuickXpPolicy') && !skipBlock.includes('applyQuickDiamondPolicy')
    && !skipBlock.includes('flow.rewardPolicy'));
// マスモンを勇者モンにしたのに「マスモンではない」と出ていた。
// 絆経験値が入らなかった理由を、保存済みの heroIsMasu で書き分ける
check('リザルトはマスモンかどうかを heroIsMasu で判断する',
  has('heroIsMasu: !!flow.hero.masuId,') && has('{skipResult.heroIsMasu?'));
// お詫びのスキップチケット・急5枚。idが同じものは二度配られない仕組みに乗せる
check('不具合のお詫びをギフトで配る',
  has("id: 'gift_compensation_20260823_skip',") && has("{ type:'skipTicketKyu', amount:5 },"));
// ヘルプにも「育成のときだけ」と書く(プレイヤーが仕様を確かめる唯一の場所のため)
check('ヘルプに報酬方針の条件が書いてある',
  fs.readFileSync(path.join(root, 'monster-hero/data/help.js'), 'utf8').includes('スキップが使えるのは、クイックモードの報酬方針が「育成」のときだけです'));
check('枚数を選ぶボタンがある',
  has('aria-label="使う枚数を1枚減らす"') && has('aria-label="使う枚数を1枚増やす"') && has('changeSkipCount(max)'));
// 2026-10-20 社長「クイックでのスキップチケットも直接入力できるようにして」。枚数は数を打ち込む欄(CountInput)でも決められる
check('使う枚数は数を打ち込める(数字のキーボードの欄)', has('<CountInput value={n} max={max} onChange={changeSkipCount} unit="枚" label="使う枚数"'));
check('所持数を超える枚数は選べない', has('disabled={n>=max}') && has('disabled={n<=1}'));
check('確認画面とリザルトに使った枚数が出る',
  has('label={`${item?.name}を${useCount}枚使いますか？`}') && has('{useCount}枚使いますか？</span></>}') && has('経験値とダイヤを${useCount}周ぶん受け取ります`}') && has('count,'));
check('リザルトに使った枚数を残す', skipBlock.includes('itemEmoji: item.emoji, count,'));
check('説明モーダルにも所持数を出す', has('所持数: <b className="text-white">{ownedItems[item.id]||0}</b> 枚'));
// 難易度カードのバッジは中央に来ている1難易度ぶんしか見えないため、
// 難易度タブの上に5種の所持数をまとめて常時出す
const ticketRow = grab(source, "tracking-[.12em]\">{quick?'所持スキップチケット'", '</div>\n              )}<div className="relative shrink-0">');
check('難易度タブに5種の所持数をまとめて出す', ticketRow.length > 0 && ticketRow.includes('Object.entries(SKIP_TICKETS).map(([diff,tid])=>'));
// 帯そのものは両モードで出す(片方だけ消すと難易度カードの位置がずれるため)。
// 枚数のバッジはクイックのときだけ出し、チャレンジでは専用である旨だけ書く
check('枚数のバッジはクイックのときだけ出す',
  ticketRow.includes('{quick&&Object.entries(SKIP_TICKETS).map(([diff,tid])=>')
    && ticketRow.includes("'スキップチケットはクイックモード専用'"));
check('まとめ表示は序/破/急/極/覇の短い名前と枚数を出す', ticketRow.includes("(item?.name||'').split('・')[1]") && ticketRow.includes('<span className="font-mono">{have}枚</span>'));
check('まとめ表示は0枚でも消さずに灰色で出す', ticketRow.includes("have>0?'bg-teal-950/70 border-teal-500/40 text-teal-200':'bg-black/30 border-white/5 text-slate-500'"));
check('まとめ表示から説明を開ける', ticketRow.includes('onClick={()=>setSkipInfoItemId(tid)}'));

// --- 勇者モン選択のタブ ---
check('勇者モン選択にタブがある', has("setHeroPickTab(key); setCurrentPickingMon(null);") && has("[['roster','編成'],['base','ベースモン']]"));
// プロモードはタブを出さず、つねにベースモンの一覧になる
// 勇者モンえらびは 67-screen-pick.jsx へ切り出した。画面は gameState を知らない約束なので、
// 出し分けは pickMode('hero' / 'ally')という props になっている(綴りだけの違い)
check('ベースモンタブは解放済みの種を全部出す', has("pickMode==='hero'&&(heroPickTab==='base'||isProMode(runMode))?getUnlockedBaseMonsterList():monSelection"));
check('タブは勇者モン選択だけに出す', has("{pickMode==='hero'&&(\n        <div className={`shrink-0 w-full max-w-md mx-auto mb-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1"));
// ラン段階の遷移は advanceRunStage を通す(docs/spec/QUICK_RHYTHM_LINK.md PR3)
check('挑戦するたびに編成タブから始まる', has("setHeroPickTab('roster');advanceRunStage('PICK_HERO');"));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
