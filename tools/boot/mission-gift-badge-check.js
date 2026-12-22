const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// ミッション・ギフトの未受取バッジ、ミッション一括受取、編成決定後の戻り先、
// ランキングのタブ分離を本番ソースから検証する。
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const source = fs.readFileSync(path.join(TOOLS_DIR, '..', 'monster-hero', 'src', 'game-system.jsx'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// --- 判定ロジックは本番の定義をそのまま動かして確かめる ---
const start = source.indexOf('const LOGIN_BONUS_REWARDS');
const end = source.indexOf('const STAT_POINT_GAIN');
const context = {};
vm.createContext(context);
vm.runInContext(`${source.slice(start, end)}\nglobalThis.__m={MISSION_DEFS,normalizeMissions,missionValue,missionClaimableList,missionClaimableCount,giftIsClaimable,giftClaimableCount};`, context);
const m = context.__m;
const at = (s) => Date.parse(s);

// ミッション: 種別ごとの「達成済みかつ未受取」件数
let state = m.normalizeMissions(null, at('2026-07-29T20:00:00Z'));
state.daily = { ...state.daily, login: 1, battles: 3 };
const dailyClaimable = m.missionClaimableList(state, 'daily');
check('デイリーの達成済み・未受取を数えられる', dailyClaimable.length > 0, `${dailyClaimable.length}件`);
check('ウィークリー未達成は0件', m.missionClaimableList(state, 'weekly').length === 0);
check('マンスリー未達成は0件', m.missionClaimableList(state, 'monthly').length === 0);
check('HOMEの合計はタブ別件数の合計と一致する',
  m.missionClaimableCount(state) === m.missionClaimableList(state, 'daily').length + m.missionClaimableList(state, 'weekly').length + m.missionClaimableList(state, 'monthly').length);
state.sentDaily = dailyClaimable.map(x => x.id);
check('受取(ギフト送付)済みは数に入らない', m.missionClaimableList(state, 'daily').length === 0);

// ギフト: 期限内かつ受取可能なものだけ数える
const future = new Date(Date.now() + 864e5).toISOString();
const past = new Date(Date.now() - 864e5).toISOString();
const reward = [{ type: 'diamond', amount: 100 }];
const gifts = [
  { id: 'a', rewards: reward, expiresAt: future, claimedAt: null },
  { id: 'b', rewards: reward, expiresAt: past, claimedAt: null },          // 期限切れ
  { id: 'c', rewards: reward, expiresAt: future, claimedAt: future },      // 受取済み
  { id: 'd', rewards: [{ type: 'unknown_reward' }], expiresAt: future, claimedAt: null }, // 無効
  { id: 'e', rewards: reward, expiresAt: null, claimedAt: null },          // 期限なし(ずっと受け取れる)
  { id: 'f', rewards: reward, expiresAt: 'こわれた値', claimedAt: null },   // 期限が読めない
];
// 受け取れるのは a(期限内) と e(期限なし)の2件。
// 期限を書かないギフトは「期限なし」として受け取れる(新規プレイヤーキャンペーンなど)。
// 値が入っていて読めないものは、これまでどおり期限切れのままにする
check('期限内・未受取・報酬有効だけを数える', m.giftClaimableCount(gifts) === 2, `${m.giftClaimableCount(gifts)}件`);
check('期限切れは受取可能に含めない', m.giftIsClaimable(gifts[1]) === false);
check('期限なしのギフトは受け取れる', m.giftIsClaimable(gifts[4]) === true);
check('期限が読めないギフトは受け取れない', m.giftIsClaimable(gifts[5]) === false);
check('受取済みは受取可能に含めない', m.giftIsClaimable(gifts[2]) === false);
check('報酬が無効なギフトは含めない', m.giftIsClaimable(gifts[3]) === false);

// --- 画面側の結線はソースで確認する ---
const has = (needle) => source.includes(needle);
check('タブ用の赤い丸バッジがある', has('const tabCountBadge = (count)') && has("backgroundColor: '#dc2626'"));
check('0件ならバッジを出さない', has('count > 0 ?') && has(') : null)'));
check('3種のミッションタブにバッジを出す',
  has("tabCountBadge(missionClaimableList(state,'daily').length)") && has("tabCountBadge(missionClaimableList(state,'weekly').length)") && has("tabCountBadge(missionClaimableList(state,'monthly').length)"));
check('ギフトの未受取タブにバッジを出す', has('tabCountBadge(claimable.length)'));
// 2026-11-27 r1126-073: ギフトはメニュー☰の中へ。2026-12-01 社長指示でミッションとギフトの丸い入口を HOME の右の列へ戻した。
//   数は同じ giftClaimableCount で数え、外の入口とメニューの中の行の両方に出す。☰ の赤い数字の合計には足さない(二重に数えない)
check('HOMEのギフト通知も同じ判定を使う', has('const homeGiftCount=giftClaimableCount(gifts);') && has('{homeGiftCount>0&&<em>{homeGiftCount}</em>}') && has('{homeGiftCount>0&&<em>{Math.min(99,homeGiftCount)}</em>}') && has('const homeMenuBadge=(hasUnreadChangelog') && !has('const homeMenuBadge=homeMissionCount+homeGiftCount'));
// 新しいホーム(公開の印 homeRefresh): ギフトの赤い件数は右の入口1か所だけ。通知は従来どおり更新履歴の未読だけ。
const homeV1 = source.slice(source.indexOf('function HomeScreenV1({'), source.indexOf('function HomeScreenV2({'));
const homeV2 = source.slice(source.indexOf('function HomeScreenRefresh({'), source.indexOf('\n}\n', source.indexOf('function HomeScreenRefresh({')));
const homeButton = (name) => {
  const pos = homeV2.indexOf(`onClick={${name}}`);
  const start = homeV2.lastIndexOf('<button ',pos);
  const end = homeV2.indexOf('</button>',pos);
  return pos >= 0 && start >= 0 && end > pos ? homeV2.slice(start,end+9) : '';
};
const giftHome = homeButton('openGiftBox');
const noticeHome = homeButton('openChangelog');
const giftGate = giftHome.match(/\{(homeGiftCount\s*>\s*0)\s*&&\s*<em>\{([^}]+)\}<\/em>\}/);
const visibleCount = gifts => giftGate ? vm.runInNewContext(`(${giftGate[1]}) ? (${giftGate[2]}) : null`, { homeGiftCount:m.giftClaimableCount(gifts) }) : undefined;
check('新しいホームのギフト通知も同じ判定を使う',
  homeV1.includes('{giftClaimableCount(gifts)>0&&<em>{giftClaimableCount(gifts)}</em>}') &&
  homeV2.includes('const homeGiftCount=giftClaimableCount(gifts);') &&
  giftHome.includes('data-home-side-gift') && giftHome.includes('受け取れる物${homeGiftCount}件') &&
  visibleCount(gifts) === 2 && visibleCount([gifts[1],gifts[2],gifts[3]]) === null && visibleCount(Array(120).fill(gifts[0])) === 99);
check('HOMEのお知らせにギフトを二重に足さない',
  noticeHome.includes('hasUnreadChangelog') && noticeHome.includes('data-changelog-entry-count') &&
  !/homeGiftCount|giftClaimableCount|homeMissionCount/.test(noticeHome) &&
  (homeV2.match(/data-home-side-gift/g) || []).length === 1);
check('ギフト画面の受取可能判定も共通化されている', has('const claimable=unclaimed.filter(g=>giftIsClaimable(g,now));'));

// 一括受取
// 2026-09-10(STEP 6-3)にミッション画面を MissionsScreen へ切り出したので、
// 「本体の関数 → 画面の props → ボタン」の結線まで見る。処理の中身は本体側に残っている
check('全て受け取るを画面へ渡している', has('onClaimAll={claimAllMissions}'));
check('「全て受け取る」ボタンがある', has('onClaimAll()') && has('全て受け取る') && has('data-mission-claim-all'));
check('対象が無ければ無効化する', has('disabled={!total}'));
check('個別受取を画面へ渡している', has('onClaim={claimMission}'));
check('個別受取も残っている', has('onClaim(missionTab,m)'));
check('個別・全て受け取るとも同じ受け取り処理を通る',
  has('const claimMission = (type,mission) => claimMissionRewards({ [type]:[mission] });') &&
  has("const claimAllMissions = () => claimMissionRewards({ daily:'all', weekly:'all', monthly:'all' }, { includeBacklog:true });"));
// ギフトを作って保存し、そのギフトを受け取って保存するまでを1つのロックの中で行う(割り込まれると、作ったギフトが消える)
check('連打を同期ロックで止める', has('if (missionClaimingRef.current || giftClaimingRef.current) return null;'));
check('ミッションの受け取り中は、ギフトの受け取りが古い一覧で保存し直さない', has('(!baseGifts && missionClaimingRef.current)'));
check('ギフトIDは種別+期間+ミッションIDで固定', has('id:`gift_mission_${type}_${period}_${mission.id}`'));
check('同じIDのギフトは二重に作らない', has('if(!nextGifts.some(g=>g?.id===gift.id)) nextGifts=[gift,...nextGifts];'));
check('受取期限30日は維持', has('expiresAt:new Date(Date.now()+30*24*60*60*1000).toISOString()'));
check('ギフトを作って保存してから、ミッションの受取履歴を保存する', has("await storeSet('mh_gifts',nextGifts,false);") && has("await storeSet('mh_missions',reconciled,false);"));
check('保存済みの進捗で判定し直す', has('const targets=(list||[]).filter(m=>m&&!state[sentKey].includes(m.id)&&missionValue(state,type,m)>=m.target);'));

// 編成の戻り先
check('モンスター編成の決定でモンスタータブへ戻る', has("setManagementTab('monster');\n    setGameState('MB_MANAGEMENT');"));
check('アシストカード編成の決定でアシストカードタブへ戻る', has("setManagementTab('assist');\n    setGameState('MB_MANAGEMENT');"));
// 2026-10-01 に編成画面の頭も共通の ScreenHead にした(戻るは onBack で渡す)
check('編成画面の戻るボタンも同じ導線', has("onBack={()=>{setManagementTab(rosterTab==='monster'?'monster':'assist');setGameState('MB_MANAGEMENT');}}"));
check('古いFORMATION_MENUが残っていない', !source.includes('FORMATION_MENU'));

// ランキング
check('一覧の取得件数は50件', has('const RANKING_SCORE_LIMIT = 50;'));
// ブリーダーLvの一覧は名前・レベル・アイコンしか出さないので、重い列を運ばない。
// もとは「編成(party)だけ落とす(RANKING_SELECT_NO_PARTY)」書き方を見張っていたが、
// いまは hero / score も落とした専用の列(RANKING_SELECT_BREEDER)になっている。
// 見たいのは「重い列を運んでいないこと」なので、そちらを見る(2026-09-05)。
check('ブリーダーLvは重い列(編成・hero・score)を取得しない',
  has("const RANKING_SELECT_BREEDER = 'user_name,level,icon';")
    && has('RANKING_SELECT_BREEDER)'));
check('遅い取得を失敗にしないタイムアウト', has('controller.abort(), 15000'));
check('画面のエラー文は短い日本語', has('通信が混み合っています。少し待って再読込してください'));
check('ブリーダーLvの取得がスコア一覧を上書きしない',
  has("} else if (includeLevels && levelKind === 'breeder') {\n        setBreederRankingPool(prev => ({ ...prev, ...poolByDiff }));"));
// 難易度ごとに何回も取らず、絞り込み無しの1回にまとめること。
// (第1引数の null が「難易度で絞らない」の意味)
check('レベル系ランキングは1回の取得にまとめる',
  has('const cacheKey = `levels:${levelKind}`;')
    && has('sbFetchRankings(null, RANKING_LEVEL_FETCH_LIMIT, order, 0, requestId, RANKING_SELECT_FULL)'));
// ブリーダーLvは名前ごとにまとめて出すため、上位N件だけ取ると下位の人が一覧から消える。
// もとは「取得件数を400に増やす」で見張っていたが、いまはページ送りで**全行**読む
// ようになっており、件数の上限そのものが無くなった。
// 見たいのは「下位の人が消えないこと」なので、全行を読んでいることを見る(2026-09-05)。
check('ブリーダーLvは全行を読む（下位の人が一覧から消えない）',
  has('const sbFetchAllBreederRows = async (requestId=')
    && has('rows = await sbFetchAllBreederRows(requestId);'));
check('起動時の先読みは1難易度だけ', has("loadRankings('Normal')"));
check('前回のランキングを端末に残す', has("const RANKING_CACHE_KEY = 'mh_ranking_cache';") && has('const saveRankingCache = (patch)'));
check('起動時に前回の内容をそのまま出す', has('hydrateRankingCache(await storeGet(RANKING_CACHE_KEY, null, false))'));
check('キャッシュ表示はLoadingにしない', has("const cachedStatus = { loading:false, refreshing:false, error:null, fetched:true };"));
check('起動時にブリーダーLv・絆Lvも裏で先読みする', has("preload('breeder', () => loadRankings(null, true, false, 'breeder'))") && has("preload('bond', () => loadRankings(null, true, false, 'bond'))"));
check('取得できた内容だけをキャッシュする', has("if (sourceByDiff[key] === 'global' && byDiff[key]?.length) cachedScore[key] = byDiff[key];"));
check('一覧を消さずに部分更新する', has('const next = { ...prev };') && has("if (sourceByDiff[key] === 'local' && Array.isArray(prev[key]) && prev[key].length) return;"));
check('取得中でも表示済みは残す(更新中表示)', has('status.refreshing&&<div className="text-center text-[9px] text-indigo-300">更新中…</div>'));
check('永久Loadingにしないタイムアウトがある', has('controller.abort(), 15000'));
check('詳細ログは既定で出さない', has('const rankingDebugEnabled = ()'));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
