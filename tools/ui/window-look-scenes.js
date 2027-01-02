// 窓の見た目の点検の場面の表(window-look-shoot.js が使う)。
//   ok … 新しい部品へ替え終わった窓(window-look-check.js が見張る)
//   fresh … 別の戦いの途中からは始められない場面(タクティクス)。見張りは新しいページで開く。写真も、ほかの戦いの場面と分けて撮る
//   set … 本体の状態(useState の名前 → 値)/ run … ページの中で動かす関数(__mount で窓を組み立てて出す)/ before … 先に開く画面 / sel … 窓の根
'use strict';
const nav = (state, wait = 1200) => async (s) => { await s.page.evaluate((g) => window.__S.gameState[1](g), state); await s.page.waitForTimeout(wait); };
const S = (id, name, o) => ({ id, name, ...o });
// 見た目の点検の場面(visual-scenes.js)まで、人と同じボタンで進む。続けて同じ場所の窓を撮る時は、進み直さない
const at = (id) => async (s) => { if (s.lookAt === id) return; s.lookAt = ''; const v = require('../browser/visual-scenes').SCENES.find((x) => x.id === id); await s.backHome(); await s.dismissOverlays(6); if (!(await v.go(s))) throw new Error(`${id} へ進めない`); await s.page.waitForTimeout(700); s.lookAt = id; };
// 戦いの画面が出ていないと開かない窓: 前の場面のあとホームへ戻っていたら、続きの戦いへ戻す(状態だけ)
const inFight = (id) => async (s) => { await at(id)(s); await s.page.evaluate(() => { if (__S.runStage && __S.runStage[0] && __S.gameState[0] !== __S.runStage[0]) __S.gameState[1](__S.runStage[0]); }); await s.page.waitForTimeout(500); };
// 魂格・超越まで育てた子で、その画面を開く(状態だけ。保存はしない)。使う道具は window-look-shoot.js の種に入っている
const grown = (state) => async (s) => { await s.page.evaluate((g) => {
  __S.masuMons[1]((l) => l.map((m) => (m.id === 'shot-0' ? { ...m, soulRankStage: 2, soulPointMaxReachedLevel: 560, soulPointBonus: 3, soulTraitLevels: { critRate: 3 }, levelCap: 700, transcended: true, transcendPoints: 24, transcendStatPoints: { hp: 6, atk: 4, def: 0, guts: 0 } } : m)));
  __S.masuMonDetail[1]({ ...__S.masuMons[0].find((m) => m.id === 'shot-0') }); __S.gameState[1](g);
}, state); await s.page.waitForTimeout(1300); };
// レイド画面は、場面ごとにホームから入り直す(場面の始めにホームへ戻されるため)
//   イベントは 2026-12-31 4:00 に終わって、入口がホームから消えた。レイドの窓は次のイベントでも使うので、この場面のあいだだけ、時計を開催中(12/20)へ戻して見る
const raidClock = (s, on) => s.page.evaluate((v) => { const real = window.__lookRealNow || (window.__lookRealNow = Date.now.bind(Date)), back = real() - Date.parse('2026-12-20T12:00:00+09:00'); Date.now = v && back > 0 ? () => real() - back : real; if (__S.masuMons) __S.masuMons[1]((l) => [...l]); /* ホームのままだと描き直されず、入口が出ないまま */ }, on);
const raidTop = async (s) => { s.lookAt = ''; await raidClock(s, true); try { await at('raid-top')(s); } catch (e) { await raidClock(s, false); throw e; } };
// レイドのランキングに並べる仮の記録(にせの Supabase の表に入れるだけ。自分は4位)
const raidRanks = async (s) => {
  const me = await s.page.evaluate(() => ensureBreederId()), t = s.supabase.tables;
  const names = ['あかつき', 'ルナ', 'マックス', '', 'コタロウ', 'あいうえおかきくけこ', 'そら', 'ミント', 'ゆず', 'かえで', 'はやて', 'ポン太'], ids = names.map((_n, i) => (i === 3 ? me : `look-raid-${i}`));
  const rows = ids.map((id, i) => ({ event_id: 'raid_xmas_2026', kind: 'a', tier: 1, breeder_id: id, total_damage: Math.round(12345678 / (1 + i * 0.35)), max_damage: Math.round(1234567 / (1 + i * 0.2)), last_hit_at: `2026-12-20T00:00:${10 + i}Z` }));
  for (const name of ['raid_jack_contributions', 'raid_jack_a_ranking', 'raid_jack_b_ranking', 'raid_jack_max_hit_ranking', 'raid_jack_max_hit_by_tier', 'raid_jack_source_ranking', 'raid_jack_source_by_tier']) t.set(name, rows);
  t.set('breeder_profiles', ids.map((id, i) => ({ breeder_id: id, user_name: names[i] || 'モンヒロくん', icon: '', profile_frame: '' })));
  await s.page.evaluate(() => ensureBreederProfiles('look', { force: true }));
  await raidTop(s);
};
// レイドの結果に出す仮の数(状態だけ。送らない)
const raidResultKit = () => { window.raidResult = (o) => ({ ev: 'xmas', kind: 'a', tierIndex: 1, tierName: raidXmasTierAt('a', 1).name, reason: 'turns', damage: 234567, defeated: false, turns: 10, levelUps: 3, growths: 9, outcome: 'sent', opened: false, eventId: RAID_XMAS_EVENT.id, lifeLeft: 16005433, quickAward: null, hitId: 'look', ...o }); };
// AIコピーの手札(部品に仮の札を渡すだけ)
const copyHand = (n) => `(() => { const cards = [['モッチ砲', 20], ['ガード', 10], ['ものすごく長い名前の固有技ぶっとびモッチ砲', 45], ['気合いをためる', 0], ['頭突き', 15]].slice(0, ${n}).map(([name, guts], i) => ({ uid: 'look-' + i, id: 'c' + i, name, guts })); __mount(() => React.createElement(SorashidoCopyHandSheet, { open: true, copyName: 'モッチー', turnsLeft: 2, cards, nextCard: cards[2], guts: 120, maxGuts: 180, onClose() {} })); })()`;
// 曲えらびは、場面ごとに入り直す(場面の始めにホームへ戻されるため)。報酬と一覧は仮の中身
const beatSongs = async (s) => { s.lookAt = ''; await at('beat-songs')(s); await s.page.evaluate(() => {
  window.prizeKit = (won) => ({ event: { id: 'look', kind: 'weekly', name: '第12回 週間ランキング', startMs: Date.parse('2026-12-14T05:00:00+09:00'), endAt: '2026-12-21T04:00:00+09:00' }, prizes: won ? [{ divisionId: 'a', rank: 3, reward: { kind: 'heroProofShard', count: 40, psyche: 1000, gold: 50000, beatPoint: 300 } }] : [], participation: { plays: 24, count: 10, gold: 5000, psyche: 100, beatPoint: 50 } });
  window.buddyKit = (tab) => __mount(() => React.createElement(RhythmBuddyListSheet, { tab, settings: { sort: 'level', dir: 'desc', lineage: 'all', played: 'yes', traits: [], moods: [], view: 'card' }, onChange() {}, onTab() {}, onClose() {} })); }); };
const hellEnd = async (s) => s.page.evaluate(() => __S.rhythmHellGuide[1](null));
const beatOptions = async (s) => { await beatSongs(s); await s.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^設定$/.test((x.innerText || '').trim())); if (b) b.click(); }); await s.page.waitForTimeout(1500); };
// 全国ランキング(仮の1人ぶんの成績)・終わったイベントの記録・マスモンの設定は、曲えらびから入り直して開く
const beatRank = (tab) => async (s) => { s.lookAt = ''; await at('beat-ranking')(s); if (tab) { await s.page.evaluate((t) => document.querySelector(`[data-rhythm-ranking-tab="${t}"]`).click(), tab); await s.page.waitForTimeout(1200); } };
const rankOne = (o) => `__S.rhythmRankingDetail[1](${JSON.stringify({ userName: 'あいうえおかきくけこ', difficultyId: 'MASTER', score: 987654, detail: { maxCombo: 1234, comboBonus: 12000, precise: 812, fullCombo: true, judgments: { MARVELOUS: 1100, EXCELLENT: 96, GREAT: 30, GOOD: 8, BAD: 0, MISS: 0 } }, ...o })})`;
const rankEnd = async (s) => s.page.evaluate(() => { __S.rhythmRankingDetail[1](null); __S.eventDetailOpen[1](false); });
const beatPast = async (s) => { s.lookAt = ''; await s.page.evaluate(() => { const all = rhythmHistoryEntries(Date.now()); __S.rhythmHistoryList[1](all); __S.rhythmHistorySelected[1](all.find((e) => e.kind === 'limited' && rhythmEventBanner(e.event))); __S.gameState[1]('RHYTHM_HISTORY'); }); await s.page.waitForTimeout(1500); };
const beatMons = async (s) => { s.lookAt = ''; await at('beat-songs')(s); await s.page.evaluate(() => __S.gameState[1]('RHYTHM_DEMO_MONSTERS')); await s.page.waitForTimeout(1200); };
const partnerFx = () => __mount(() => React.createElement(AssistantPartnerUnlockFx, { who: assistantById('dora'), cardName: assistantPartnerCardName('dora'), line: assistantPartnerUnlockLine('dora'), effects: ASSISTANT_PARTNER_UNLOCK_EFFECTS, onChoose() {}, onLater() {} }));
const SCENES = [
  // ---- 共通の窓(手本) ----
  S('confirm', '共通の確認(askConfirm)', { ok: true, set: { confirmRequest: { title: 'この部屋を出ますか？', message: '出ると、いまの並びは元に戻せません。', confirmLabel: '出る', resolve: null } } }),
  S('confirm-danger', '共通の確認・消す', { ok: true, set: { confirmRequest: { title: 'このデッキを消しますか？', message: 'デッキだけを消します。カードは残ります。', confirmLabel: '消す', danger: true, resolve: null } } }),
  S('reward', 'ギフト → 手に入れたもの', { ok: true, set: { rewardReceipt: { title: 'ギフトを受け取りました', count: 3, rewards: [{ type: 'diamond', amount: 5000 }, { type: 'gameItem', itemId: 'training_ticket', amount: 3 }, { type: 'gameItem', itemId: 'rainbow_psyche', amount: 20 }] } } }),
  // ---- 設定・起動 ----
  S('title-back', '設定 → タイトル画面へ戻りますか？', { ok: true, set: { showOfficialTitleConfirm: true } }),
  S('game-update', '設定 → 最新のゲームデータを読み込み直す', { ok: true, set: { showGameUpdateConfirm: true } }),
  S('crash', '起動 → 前回のプレイが途中で終わりました', { ok: true, wait: 2200, run: () => { CRASH_WATCH.unseen = () => [{ screen: 'BATTLE', mode: 'quick', at: Date.now(), playedSec: 1260, mem: 412, device: 'iPhone' }]; __mount(() => React.createElement(CrashWatchNotice, { screen: 'HOME', mode: '' })); } }),
  S('home-guide', '設定 → ホーム画面に追加', { ok: true, run: () => __mount(() => React.createElement(HomeScreenGuideSheet, { onClose() {}, onOpenBackup() {} })) }),
  S('name-edit', '名前を変更', { ok: true, run: () => __mount(() => React.createElement(NameEditModal, { title: 'マスモンの名前を変更', value: 'モッチー', onChange() {}, maxLength: 12, onCancel() {}, onSave() {} })) }),
  S('cloud-restore', 'アカウント連携 → 復元する', { ok: true, run: () => __openThen('view', 'main', () => __mount(() => React.createElement(CloudBackupSheet, { onClose() {} })), () => { __S.session[1]({ access_token: 'x', refresh_token: 'x', user: { id: 'look' } }); __S.view[1]('restore'); }) }),
  S('cloud-forget', 'アカウント連携 → クラウドのデータを消す', { ok: true, run: () => __openThen('view', 'main', () => __mount(() => React.createElement(CloudBackupSheet, { onClose() {} })), () => { __S.session[1]({ access_token: 'x', refresh_token: 'x', user: { id: 'look' } }); __S.view[1]('forget'); }) }),
  S('cloud-conflict', 'アカウント連携 → どちらのデータで遊びますか', { ok: true, run: () => __openThen('view', 'main', () => __mount(() => React.createElement(CloudBackupSheet, { onClose() {} })), () => { __S.session[1]({ access_token: 'x', refresh_token: 'x', user: { id: 'look' } }); __S.view[1]('conflict'); }) }),
  S('call-style', 'プロフィール → 助手 → 呼び方', { ok: true, set: { showCallStylePicker: true } }),
  S('call-style-lv6', 'プロフィール → 助手 → 呼び方(Lv6から)', { ok: true, set: { showCallStylePicker: true }, before: async (s) => s.page.evaluate(() => { window.__bonds = __S.assistantBonds[0]; __S.assistantBonds[1]((v) => ({ ...v, mua: { ...(v.mua || {}), points: 9999999 } })); }), after: async (s) => s.page.evaluate(() => __S.assistantBonds[1](window.__bonds)) }),
  S('assistant-pick', 'プロフィール → 助手 → いっしょに遊ぶ助手', { ok: true, set: { showAssistantPicker: true } }),
  S('message-edit', 'プロフィール → ひとこと', { ok: true, set: { showMessageEditor: true } }),
  S('replay', 'プロフィール → イベント回想', { set: { showEventReplayList: true } }),
  S('news', 'お知らせ(更新履歴)', { set: { showChangelog: true } }),
  S('help', 'ヘルプ', { set: { showHelp: true } }),
  S('login-list', 'ギフト → ログインボーナス一覧', { set: { showLoginBonusList: true } }),
  S('login-pop', 'ログインボーナス', { ok: true, run: () => { __S.loginBonusGuideBusy && __S.loginBonusGuideBusy[1](false); __S.loginBonusPopup[1]({ day: 3, rewards: [{ type: 'diamond', amount: 3000 }] }); }, after: async (s) => s.page.evaluate(() => __S.loginBonusPopup[1](null)) }),
  // ---- 助手の案内 ----
  S('guide-start', '初めての案内', { ok: true, set: { tutorialStep: 1 } }),
  S('guide-advice', 'ワンポイントアドバイス', { ok: true, set: { dailyMasuAdvice: { debugCount: null, eligible: true } } }),
  S('guide-battle', 'バトルのれんしゅうの案内', { ok: true, set: { battleTutorialStep: 0 } }),
  S('guide-quick', '画面の案内(1回だけ)', { ok: true, sel: '[data-quick-guide-panel]', run: () => __mount(() => React.createElement(QuickGuideOverlay, { guideId: 'x', pages: Object.keys(ASSISTANT_QUICK_GUIDE_LINES.mua).slice(0, 2).map((id) => ({ id })), assistant: ASSISTANTS[0] || ASSISTANTS.mua, callName: 'モンヒロくん', onDone() {}, onGoAutoSettings() {} })) }),
  S('guide-plate', '画面の案内(板のボタン・途中)', { ok: true, sel: '[data-quick-guide-panel]', run: () => __mount(() => React.createElement(QuickGuideOverlay, { guideId: 'x', look: 'plate', pages: Object.keys(ASSISTANT_QUICK_GUIDE_LINES.mua).slice(0, 2).map((id) => ({ id })), assistant: ASSISTANTS[0] || ASSISTANTS.mua, callName: 'モンヒロくん', onDone() {}, finish: { label: 'やってみる', onClick() {} } })) }),
  S('guide-friend', 'フレンド申請のお知らせ', { ok: true, says: 1, run: () => __mount(() => React.createElement(HomeFriendRequestNotice, { activeAssistant: ASSISTANTS[0] || ASSISTANTS.mua, count: 2, names: ['テスト', 'テスト2'], onOpen() {}, onLater() {} })) }),
  S('guide-update', '新しいお知らせの一覧', { ok: true, run: () => __mount(() => React.createElement(HomeUpdateGuideBundle, { activeAssistant: ASSISTANTS[0] || ASSISTANTS.mua, assistantBondLevelNow: 3, assistantCallStyle: 'kun', breederName: 'モンヒロくん', selectedAssistantId: 'mua', updateGuideQueue: [{ id: 'a', title: '大型アップデート！ ゲームが新しい見た目に', pages: ['画面が新しくなったよ♪'] }, { id: 'b', title: '技の演出を強化', pages: ['技が派手になったよ♪'] }], openUpdateGuideDetail() {}, dismissUpdateGuideAll() {} })) }),
  S('guide-monsuc', 'みゅあからのお知らせ(モンサクの話の埋め合わせ)', { ok: true, set: { monsucStorySkip: { skippedAt: 1, shownAt: 0 } } }),
  // ---- お話を読む窓 ----
  S('story', 'お話(助手だけ)', { ok: true, sel: '[data-event-story]', wait: 2600, set: { eventReplay: { id: 'kiki_intro', step: 1, live: true, opened: true } } }),
  S('story-guest', 'お話(上に話し手)', { ok: true, sel: '[data-event-story]', wait: 2600, set: { eventReplay: { id: 'halloween_night_2026_part1', step: 4, live: true, opened: true } } }),
  S('story-mon', 'お話(モンスターの絵)', { ok: true, sel: '[data-event-story]', wait: 2600, set: { eventReplay: { id: 'pandora_wings_2026_ep3', step: 6, live: true, opened: true } } }),
  S('story-xmas', 'お話(全身の絵)', { ok: true, sel: '[data-event-story]', wait: 2600, set: { eventReplay: { id: 'raid_xmas_story_3', step: 4, live: true, opened: true } } }),
  S('story-end', 'お話(最後の行)', { ok: true, sel: '[data-event-story]', wait: 2600, set: { eventReplay: { id: 'kiki_intro', step: 99, live: true, opened: true } } }),
  // ---- M/B管理 ----
  S('mb-sort', 'M/B管理 → 並べ替え・表示設定', { before: nav('MASUMON_LIST'), set: { showSortFilterModal: true } }),
  S('mb-ticket-pick', 'M/B管理 → アイテムを使う相手', { ok: true, before: nav('MASUMON_LIST'), set: { pendingItemUse: 'training_ticket' } }),
  S('mb-ticket', 'M/B管理 → チケットを使う枚数', { ok: true, before: nav('MASUMON_LIST'), set: { xpTicketUse: { itemId: 'training_ticket', masuId: 'shot-0', count: 1 } } }),
  S('mb-ticket-go', 'M/B管理 → チケットを使う枚数(まだ上がる)', { ok: true, before: nav('MASUMON_LIST'), run: () => { window.__masus = __S.masuMons[0]; __S.masuMons[1]((l) => l.map((m) => (m.id === 'shot-0' ? { ...m, levelCap: 60 } : m))); __S.xpTicketUse[1]({ itemId: 'training_ticket_l', masuId: 'shot-0', count: 3 }); }, after: async (s) => s.page.evaluate(() => { __S.xpTicketUse[1](null); __S.masuMons[1](window.__masus); }) }),
  S('mb-fuse', '詳細 → 合体詳細', { ok: true, before: nav('MASUMON_LIST'), run: () => { const m = __S.masuMons[0].find((x) => x.id === 'shot-0'), at = Date.UTC(2026, 11, 20, 3); __S.fusionDetail[1]({ masu: { ...m, fusionHistory: [{ subName: 'ぷにすけ', subBaseId: 'Suezo', subBondLevel: 30, xpGained: 4200, timestamp: at - 9e8 }, { subName: 'ゴーレム', subBaseId: 'Golem', subBondLevel: 45, xpGained: 12800, inherited: true, timestamp: at - 5e8 }, { subName: 'レッドアイ', subBaseId: 'Tiger', subBondLevel: 60, xpGained: 25600, timestamp: at }] }, mon: mergeMasuIntoMon(m) }); }, after: async (s) => s.page.evaluate(() => __S.fusionDetail[1](null)) }),
  S('mb-fuse-soul', '詳細 → 合体詳細(魂格・長い名前)', { ok: true, before: nav('MASUMON_LIST'), run: () => { const m = __S.masuMons[0].find((x) => x.id === 'shot-0'), at = Date.UTC(2026, 11, 20, 3); __S.fusionDetail[1]({ masu: { ...m, name: 'あいうえおかきくけこさし', soulRankStage: 2, transcended: true, rebirthCount: 9, levelCap: 700, fusionHistory: [{ subName: 'ぷにすけ', subBaseId: 'Suezo', subBondLevel: 30, xpGained: 4200, timestamp: at - 9e8 }, { subName: 'ゴーレム', subBaseId: 'Golem', subBondLevel: 45, xpGained: 12800, inherited: true, timestamp: at - 5e8 }, { subName: 'かきくけこさしすせそたち', subBaseId: 'Tiger', subBondLevel: 60, xpGained: 25600, timestamp: at }] }, mon: mergeMasuIntoMon({ ...m, name: 'あいうえおかきくけこさし' }) }); }, after: async (s) => s.page.evaluate(() => __S.fusionDetail[1](null)) }),
  S('mb-train', 'M/B管理 → トレーニング', { ok: true, before: nav('MASUMON_LIST'), set: { detailTrainingMasuId: 'shot-0' } }),
  S('mb-unique', 'M/B管理 → 固有技設定', { ok: true, before: nav('MASUMON_LIST'), set: { uniqueSettingMasuId: 'shot-0' } }),
  S('mb-unique-many', 'M/B管理 → 固有技設定(継承あり)', { ok: true, before: nav('MASUMON_LIST'), run: () => { window.__masus = __S.masuMons[0]; const inh = (id, i) => ({ ...ALL_PLAYER_MONSTERS[id].unique, monId: id, inheritedUniqueId: `look-${i}`, sourceMasuName: ['あいうえおかきくけこさし', 'レッドアイ', 'ぷにすけ'][i], level: 3 }); __S.masuMons[1]((l) => l.map((m) => (m.id === 'shot-0' ? { ...m, inheritedUniques: ['Golem', 'Tiger', 'Pixie'].filter((x) => ALL_PLAYER_MONSTERS[x]).map(inh) } : m))); __S.uniqueSettingMasuId[1]('shot-0'); }, after: async (s) => s.page.evaluate(() => { __S.uniqueSettingMasuId[1](null); __S.masuMons[1](window.__masus); }) }),
  S('mb-detail', 'M/B管理 → マスモンの詳細', { before: nav('MASUMON_LIST'), run: () => { __S.masuMonDetail[1]({ ...__S.masuMons[0].find((m) => m.id === 'shot-0') }); __S.gameState[1]('MASU_MONS'); }, after: async (s) => s.page.evaluate(() => __S.masuMonDetail[1](null)) }),
  S('mb-base-detail', 'M/B管理 → ベースモンの詳細', { before: nav('MASUMON_LIST'), run: () => __S.rosterDetailMon[1](ALL_PLAYER_MONSTERS.Mocchi), after: async (s) => s.page.evaluate(() => __S.rosterDetailMon[1](null)) }),
  S('mb-dye', '染色 → 染める', { before: nav('MASUMON_LIST'), run: () => { __S.dyePreviewColors[1]([null, null, null]); __S.dyeTargetMasuId[1]('shot-0'); }, after: async (s) => s.page.evaluate(() => { __S.dyeTargetMasuId[1](null); __S.dyePreviewColors[1]([]); }) }),
  S('pick-icon', 'プロフィール → アイコンを選ぶ', { ok: true, before: nav('PROFILE'), set: { showIconPicker: true } }),
  S('pick-fav', 'プロフィール → 好きなモンスター', { ok: true, before: nav('PROFILE'), set: { showFavoritePicker: true } }),
  S('pick-frame', 'プロフィール → プロフィールフレーム', { ok: true, before: nav('PROFILE'), set: { showFramePicker: true } }),
  S('pick-frame-lock', 'プロフィール → プロフィールフレーム(もらう前を押した)', { ok: true, before: nav('PROFILE'), run: () => { __S.frameChip[1]('locked'); __S.frameLockedInfo[1]((releasedProfileFrames().find((f) => profileFrameUnlock(f)) || {}).id); __S.showFramePicker[1](true); }, after: async (s) => s.page.evaluate(() => { __S.showFramePicker[1](false); __S.frameChip[1]('all'); __S.frameLockedInfo[1](null); }) }),
  S('pick-costume', '助手の着替え', { ok: true, before: nav('PROFILE'), set: { showCostumePicker: true } }),
  S('mb-color', '染色 → カスタムカラー', { before: nav('MASUMON_LIST'), set: { customColorPicker: { mode: 'dex', idx: 0, h: 210, s: 0.7, v: 0.7 } } }),
  S('mb-teach', '詳細 → 技の説明', { run: () => __S.rosterDetailTeaching[1](Object.values(typeof TEACHINGS === 'object' ? TEACHINGS : {})[0] || { id: 'x', name: '技', effect: '効果', levels: [] }), after: async (s) => s.page.evaluate(() => __S.rosterDetailTeaching[1](null)) }),
  S('mb-skill', '詳細 → 技の段', { run: () => __S.rosterSkillDetail[1]({ mon: ALL_PLAYER_MONSTERS.Mocchi, kind: 'atk' }), after: async (s) => s.page.evaluate(() => __S.rosterSkillDetail[1](null)) }),
  S('skill-effect', '技の効果', { ok: true, set: { skillEffectDetail: { name: '桜吹雪', power: 120, guts: 25, crit: 10, effect: '相手のガッツを少し減らす' } } }),
  S('boost', '詳細 → オリジナル強化', { run: () => { const m = __S.masuMons[0][0]; __mount(() => React.createElement(UniqueBoostSheet, { masu: m, skillKey: 'own', onClose() {}, onCommit() {} })); } }),
  S('dex-color', '図鑑 → 色の見本', { run: () => __mount(() => React.createElement(DexMasuColorSheet, { masuMons: __S.masuMons[0], mon: ALL_PLAYER_MONSTERS.Mocchi, value: null, onSelect() {}, onClose() {} })) }),
  S('dex-dye', '図鑑 → 染めてみる', { run: () => __mount(() => React.createElement(DexTryDyeSheet, { mon: ALL_PLAYER_MONSTERS.Mocchi, draft: [], onChange() {}, onCustom() {}, onApply() {}, onReset() {}, onClose() {} })) }),
  // ---- 神殿 ----
  S('donation-ok', '神殿 → 寄付の最終確認', { ok: true, run: () => __mount(() => React.createElement(MasuDonationConfirm, { donationProcessing: false, donationSelectedIds: ['shot-4', 'shot-5'], draftMonsterRoster: [], executeMasuDonation() {}, gold: 0, masuMons: __S.masuMons[0], monsterRosterIds: [], setDonationConfirmOpen() {}, unlockedMonsterIds: ['Ham', 'Pixie', 'Mocchi'] })) }),
  S('donation-end', '神殿 → 寄付完了', { ok: true, run: () => __mount(() => React.createElement(MasuDonationResult, { donationResult: { name: 'ハム', count: 1, diamonds: 300, psyche: 2, rainbowPsyche: 2, gold: 50300 }, setDonationResult() {} })) }),
  S('cap-fix', 'Lv30上限補償', { ok: true, run: () => __mount(() => React.createElement(MasuLevelCapCompensation, { levelCapCompensation: { diamonds: 100, count: 2, total: 100, items: [] }, onCloseLevelCapCompensation() {} })) }),
  S('soul-fix', 'マスモンのお知らせ(魂格)', { ok: true, run: () => __mount(() => React.createElement(MasuSoulRankRescueNotice, { masus: [{ id: 'a', name: 'モッチー', level: 510, levelCap: 600 }], onClose() {} })) }),
  S('soul-trait', '魂格特性 → 強化', { ok: true, before: grown('MASU_SOUL_TRAITS'), sel: '[data-soul-trait-sheet]', run: () => document.querySelector('[data-soul-trait-card]').click(), after: async (s) => s.page.evaluate(() => __S.soulTraitSelectedId[1](null)) }),
  S('soul-crystal', '魂格特性 → 結晶を使う', { ok: true, before: grown('MASU_SOUL_TRAITS'), sel: '[data-soul-crystal-sheet]', set: { soulCrystalOpen: true } }),
  S('soul-respec', '魂格特性 → 全リセット', { ok: true, before: grown('MASU_SOUL_TRAITS'), sel: '[data-soul-trait-respec-sheet]', set: { soulTraitRespecOpen: true } }),
  S('tr-reset', '超越強化 → 振り直す', { ok: true, before: grown('MASU_TRANSCEND_ENHANCE'), sel: '[data-transcend-reset-sheet]', set: { transcendResetOpen: true } }),
  S('tr-exchange', '超越強化 → プシュケーを変換', { ok: true, before: grown('MASU_TRANSCEND_ENHANCE'), sel: '[data-transcend-exchange-sheet]', set: { transcendExchangeOpen: true } }),
  S('tr-fruit', '超越強化 → 実を使う(数を選ぶ)', { ok: true, before: grown('MASU_TRANSCEND_ENHANCE'), sel: '[data-transcend-fruit-sheet]', set: { transcendFruitOpen: true, transcendFruitItemId: 'transcend_fruit_rainbow', transcendFruitConfirmAmount: 0 }, after: async (s) => s.page.evaluate(() => { __S.transcendFruitItemId[1](''); __S.transcendFruitConfirmAmount[1](0); }) }),
  S('tr-fruit-ask', '超越強化 → 実を使う(使いますか?)', { ok: true, before: grown('MASU_TRANSCEND_ENHANCE'), sel: '[data-transcend-fruit-sheet]', set: { transcendFruitOpen: true, transcendFruitItemId: 'transcend_fruit_rainbow', transcendFruitConfirmAmount: 10 }, after: async (s) => s.page.evaluate(() => { __S.transcendFruitItemId[1](''); __S.transcendFruitConfirmAmount[1](0); }) }),
  S('unique-fix', 'お詫びの配布(継承固有技)', { ok: true, run: () => __mount(() => React.createElement(MasuInheritedUniqueCompensation, { setInheritedUniqueCompensation() {} })) }),
  // ---- バトル ----
  S('quit', 'バトル → 降参しますか？', { set: { showQuitConfirm: true } }),
  S('skip', 'クイック → スキップチケットを使いますか？', { ok: true, run: () => __mount(() => React.createElement(SkipConfirmDialog, { difficulty: 'Normal', executeBattleSkip() {}, ownedItems: { skip_ticket: 5 }, setSkipConfirmOpen() {}, skipFlow: { difficulty: 'Normal', itemId: (BREEDER_MARKET_ITEMS.find((i) => /スキップ/.test(i.name)) || {}).id, hero: 'Mocchi' }, skipFlowCount: () => 1 })) }),
  S('skip-info', 'クイック → スキップの説明', { ok: true, run: () => __S.skipInfoItemId[1]((BREEDER_MARKET_ITEMS.find((i) => /スキップ/.test(i.name)) || {}).id), after: async (s) => s.page.evaluate(() => __S.skipInfoItemId[1](null)) }),
  S('wave', '難易度 → 全WAVE詳細', { ok: true, before: nav('DIFFICULTY_SELECT'), set: { showWaveDetails: true } }),
  S('extreme-rule', '極限 → ルール詳細', { ok: true, before: nav('EXTREME_DIFFICULTY_SELECT'), run: () => __S.extremeRuleDetail[1](ALL_EXTREME_DIFFICULTIES[0].id), after: async (s) => s.page.evaluate(() => __S.extremeRuleDetail[1](null)) }),
  S('party-rank', 'ランキング → 編成の詳しい情報', { ok: true, run: () => __S.rankingPartyDetail[1]({ userName: 'モンヒロくん', level: 128, score: 1234567890, hero: 'モッチー', party: [['Mocchi', 'モッチー', 'hero'], ['Suezo', 'あいうえおかきくけこさし', ''], ['Ham', 'ハム', ''], ['Golem', 'ゴーレム', '']].map(([id, name, role], i) => ({ id, name, role, colors: [], bondLevel: 40 + i, detail: i < 3 ? {} : null })) }), after: async (s) => s.page.evaluate(() => __S.rankingPartyDetail[1](null)) }),
  S('mon-rank', 'ランキング → モンスターの詳細(出せない時)', { ok: true, set: { rankingMonsterDetail: { id: 'none' } } }),
  S('regist', 'マスモンとして登録', { run: () => __mount(() => React.createElement(MasuRegisterModal, { mon: ALL_PLAYER_MONSTERS.Mocchi, hero: ALL_PLAYER_MONSTERS.Mocchi, masuNameInput: 'モッチー', setMasuNameInput() {}, setMasuRegisterOpen() {} })) }),
  // ---- モンヒロビート ----
  // ---- MFバトルカード ----
  S('card-stamp', 'カードの対戦 → マイスタンプ', { ok: true, before: at('card-top'), sel: '[data-multi-stamp-editor]', run: () => __mount(() => React.createElement(MultiStampEditor, { stone: '', onClose() {} })) }),
  S('card-teaser', 'MFバトルカード 近日公開', { run: () => __mount(() => React.createElement(CardBattleTeaser, { onClose() {} })) }),
  S('card-void', '対戦 → この試合は続けられません', { run: () => __mount(() => React.createElement(CardPvpVoidDialog, { onExit() {} })) }),
  S('card-status', '対戦 → かかっている効果', { run: () => __mount(() => React.createElement(CardStatusSheet, { name: 'モッチー', list: [], onClose() {} })) }),
  S('card-quick', 'クイック周回の様子', { run: () => __mount(() => React.createElement(CardQuickRunDetail, { quickRun: null, autoReady: true, autoDifficulty: 'normal', onClose() {} })) }),
  S('card-catalog', 'マーケット → バトルカードカタログ', { run: () => __mount(() => React.createElement(CardCatalogSheet, { db: CARD_BATTLE_DATA, catalogs: 2, collection: {}, busy: false, onUse() {}, onClose() {} })) }),
  // ---- 助手ライフ・モンサク ----
  S('life-profile', '助手の紹介', { run: () => __mount(() => React.createElement(AssistantLifeProfileSheet, { id: 'mua', onClose() {} })) }),
  S('chat', '助手とおしゃべり', { run: () => __mount(() => React.createElement(AssistantChatWindow, { assistant: ASSISTANTS[0] || ASSISTANTS.mua, playerName: 'モンヒロくん', callName: 'モンヒロくん', bondLevel: 3, bondTitle: '', bondTone: '', onExchange() {}, onClose() {} })) }),
  S('monsuc-shop', 'モンサク → 持ちこみの品', { run: () => __mount(() => React.createElement(MonsucCarryShop, { onClose() {} })) }),
  S('monsuc-fuse', 'モンサク → 合体する(決める前)', { run: () => {
    const st = { life: 100, pow: 100, int: 100, hit: 100, spd: 100, def: 100 }, mon = (id, species) => ({ id, species, name: species, raised: true, st, techs: [], cols: [], score: 100 });
    const suc = Object.assign({}, monsucFuseCore(), { fusePlan: () => ({ ok: true, add: st, child: { species: 'Mocchi', st, techs: [], aptBase: [], gen: 1 } }) });
    __mount(() => React.createElement(MonsucFuseSheet, { box: { mons: [mon('a', 'Mocchi'), mon('b', 'Suezo')] }, suc, onClose() {} }));
    setTimeout(() => { __S.mainId[1]('a'); __S.matId[1]('b'); }, 300);
  } }),
  S('card-result', '対戦の結果 → 下のボタン', { before: at('card-top'), run: () => {
    __S.result[1]({ demo: true, outcome: 'win', reward: 10, opened: null, saved: true, who: 'mua', level: 'normal', loops: 1, quick: null, facts: {}, talk: null, replay: 'look' }); __S.view[1]('result');
  }, after: async (s) => { await s.page.evaluate(() => __S.view[1]('top')); s.lookAt = ''; } }),
  S('raid-reward', 'レイド → 報酬一覧', { ok: true, before: raidTop, sel: '[data-raid-jack-reward-list]', run: () => document.querySelector('[data-raid-jack-reward-list-open-top]').click(), after: async (s) => { await s.page.evaluate(() => { const b = document.querySelector('[data-raid-jack-reward-close]'); if (b) b.click(); }); await raidClock(s, false); } }),
  S('raid-reward-gs', 'レイド → 報酬一覧(グランドスラム)', { ok: true, before: raidTop, sel: '[data-raid-jack-reward-list]', run: () => { document.querySelector('[data-raid-jack-reward-list-open-top]').click(); setTimeout(() => document.querySelectorAll('[data-raid-jack-reward-list] [data-raid-mode-switch] button')[1].click(), 300); }, after: async (s) => { await s.page.evaluate(() => { const b = document.querySelector('[data-raid-jack-reward-close]'); if (b) b.click(); }); await raidClock(s, false); } }),
  S('raid-ranking', 'レイド → ランキング', { ok: true, before: raidRanks, sel: '[data-raid-jack-ranking-list]', wait: 2000, run: () => document.querySelector('[data-raid-jack-ranking-open]').click(), after: async (s) => { await s.page.evaluate(() => { const b = document.querySelector('[data-raid-jack-ranking-close]'); if (b) b.click(); }); await raidClock(s, false); } }),
  S('raid-ranking-max', 'レイド → ランキング(1戦の最大ダメージ)', { ok: true, before: raidRanks, sel: '[data-raid-jack-ranking-list]', wait: 2000, run: () => { document.querySelector('[data-raid-jack-ranking-open]').click(); setTimeout(() => document.querySelector('[data-raid-jack-ranking-kind=max]').click(), 300); }, after: async (s) => { await s.page.evaluate(() => { const b = document.querySelector('[data-raid-jack-ranking-close]'); if (b) b.click(); }); await raidClock(s, false); } }),
  S('raid-result', 'レイドの結果(バトル)', { ok: true, before: async (s) => { await s.page.evaluate(raidResultKit); }, sel: '[data-raid-jack-result]', wait: 5500, run: () => __S.raidJackResult[1](raidResult({})), after: async (s) => s.page.evaluate(() => __S.raidJackResult[1](null)) }),
  S('raid-result-win', 'レイドの結果(倒した・クイック周回ぶんつき)', { ok: true, before: async (s) => { await s.page.evaluate(raidResultKit); }, sel: '[data-raid-jack-result]', wait: 5500, run: () => __S.raidJackResult[1](raidResult({ reason: 'defeated', defeated: true, opened: true, lifeLeft: 0, turns: 7, quickAward: { loops: 12, xp: 34560, gold: 7200, bond: 480, psyche: 24, shard: 2 } })), after: async (s) => s.page.evaluate(() => __S.raidJackResult[1](null)) }),
  S('raid-result-beat', 'レイドの結果(モンヒロビート)', { ok: true, before: async (s) => { await s.page.evaluate(raidResultKit); }, sel: '[data-raid-jack-result]', wait: 5500, run: () => __S.raidJackResult[1](raidResult({ way: 'rhythm', reason: 'rhythm', songName: 'モンスターヒーロー', difficultyName: 'HARD', score: 987654, lifeBefore: 16240000, lifeLeft: 16005433, lifeMax: 30000000 })), after: async (s) => s.page.evaluate(() => __S.raidJackResult[1](null)) }),
  // ---- 起動の紹介・告知(1件) ----
  S('guide-notice', 'アップデートのお知らせ(1件)', { ok: true, says: 1, run: () => __S.updateGuideQueue[1]([{ id: 'look-x', title: '大型アップデート！ ゲームが新しい見た目に', pages: ['ホームも、バトルも、マーケットも、ぜんぶ新しい見た目になったよ♪ いっしょに見に行こ！', '2つ目のお話だよ'], destination: 'MARKET', buttonLabel: '見に行く' }]), after: async (s) => s.page.evaluate(() => __S.updateGuideQueue[1]([])) }),
  S('intro-kiki', 'ききの紹介', { ok: true, set: { kikiIntroStep: 0 } }),
  S('intro-momo', 'ももすけの紹介', { ok: true, set: { momosukeIntroStep: 0 } }),
  S('guide-unlock', '助手が増えたお知らせ(吹き出しの説明)', { ok: true, run: () => __mount(() => React.createElement(AssistantGuideSheet, { who: ASSISTANTS[0] || ASSISTANTS.mua, title: '新しい助手に会えるようになりました', count: '1 / 2', say: assistantGuideText('新しい助手に会えるようになったよ♪'), actions: [{ label: '次へ', kind: 'go', onClick() {} }] })) }),
  S('assistant-help', '助手の説明(?)', { ok: true, before: at('home-assistant-help'), sel: '[data-assistant-help-sheet]', after: async (s) => { await s.page.evaluate(() => { const b = document.querySelector('[data-assistant-help-close]'); if (b) b.click(); }); s.lookAt = ''; } }),
  S('partner-line', '助手が加わる演出(立ち絵と一言)', { sel: '[data-assistant-partner-fx]', wait: 3200, run: partnerFx }),
  S('partner', '助手が加わる演出(できるようになったこと)', { sel: '[data-assistant-partner-fx]', wait: 4400, run: () => { window.partnerFx(); setTimeout(() => document.querySelector('[data-assistant-partner-fx]').click(), 3200); } , before: async (s) => { await s.page.evaluate(`window.partnerFx = ${partnerFx}`); } }),
  S('peer-album', '助手どうしの思い出アルバム', { run: () => __mount(() => React.createElement(AssistantPeerAlbum, { pair: ['mua', 'kiki'], onClose() {}, onReplay() {} })) }),
  S('life-item', '助手ライフの初めての贈り物', { ok: true, run: () => { localStorage.removeItem(ASSISTANT_LIFE_ITEM_INTRO_KEY); assistantLifeItemIntroArm(); __mount(() => React.createElement(AssistantLifeItemIntro, { peerItems: { [ASSISTANT_LIFE_ITEM_KINDS[0].kind]: 1 } })); } }),
  S('rank-detail', 'プロフィール → ランクごとのごほうび', { ok: true, run: () => __mount(() => React.createElement(PlayerRankDetail, { kind: 'beat', xp: 1200, rewardsOf: () => [], how: '演奏すると上がります', onClose() {} })) }),
  S('clock', '時計 → 時刻表示', { ok: true, set: { formatOpen: true } }),
  S('soul-up', 'M/B管理 → 研究所', { run: () => __mount(() => React.createElement(MonsterLabScreen, { onClose() {}, onOpenDex() {} })) }),
  // ---- 曲えらび(実際の画面の中) ----
  S('beat-sort', '曲えらび → 並べ替え', { before: beatSongs, set: { sortOpen: true } }),
  S('beat-genre', '曲えらび → ジャンル', { before: beatSongs, set: { genreOpen: true } }),
  S('beat-hell', '曲えらび → HELL の遊び方', { ok: true, before: beatSongs, run: () => __S.rhythmHellGuide[1]({ page: 0 }), after: hellEnd }),
  S('beat-hell-last', '曲えらび → HELL の遊び方(最後)', { ok: true, before: beatSongs, run: () => __S.rhythmHellGuide[1]({ page: 99 }), after: hellEnd }),
  S('beat-prize', '週間ランキングの報酬', { ok: true, before: beatSongs, run: () => __mount(() => React.createElement(RhythmEventRewardModal, { prize: prizeKit(true), onClaim() {}, claiming: false })) }),
  S('beat-prize-join', '週間ランキングの報酬(参加だけ)', { ok: true, before: beatSongs, run: () => __mount(() => React.createElement(RhythmEventRewardModal, { prize: prizeKit(false), onClaim() {}, claiming: false })) }),
  S('beat-buddy-sort', 'マスモンの一覧 → 並べ替え', { ok: true, before: beatSongs, run: () => buddyKit('sort') }),
  S('beat-buddy-filter', 'マスモンの一覧 → 絞り込み', { ok: true, before: beatSongs, run: () => buddyKit('filter') }),
  S('beat-ask', '曲えらび → 曲を買いますか？', { ok: true, before: beatSongs, run: () => __S.buyAsk[1](RHYTHM_SONGS.find((s) => rhythmSongPrice(s.songId) > 0 && rhythmSongBundleSongs(s.songId).length > 1) || RHYTHM_SONGS.find((s) => rhythmSongPrice(s.songId) > 0)), after: async (s) => s.page.evaluate(() => __S.buyAsk[1](null)) }),
  S('beat-leave', 'オプション → 変更が保存されていません', { ok: true, before: beatOptions, set: { leaveAsk: true } }),
  S('beat-art', '曲えらび → ジャケットを大きく見る', { before: beatSongs, sel: '[data-rhythm-song-art-modal]', set: { artZoom: true } }),
  S('beat-lyric', 'ジャケットを原寸で見る', { before: beatSongs, sel: '[data-rhythm-song-lyric-full]', run: () => { __S.artZoom[1](true); setTimeout(() => document.querySelector('[data-rhythm-song-art-open]').click(), 400); }, after: async (s) => s.page.evaluate(() => { __S.lyricFull[1](null); __S.artZoom[1](false); }) }),
  S('beat-mv', '曲えらび → 曲のMV', { before: beatSongs, sel: '[data-rhythm-song-mv]', run: () => { window.__song = __S.rhythmSelectedSongId[0]; __S.rhythmSelectedSongId[1](RHYTHM_SONGS.find((x) => rhythmSongMv(x)).songId); __S.artZoom[1](true); setTimeout(() => __S.mvOpen[1](true), 500); }, after: async (s) => s.page.evaluate(() => { __S.artZoom[1](false); __S.rhythmSelectedSongId[1](window.__song); }) }),
  S('beat-stamp', 'マルチ → マイスタンプ', { ok: true, before: beatSongs, sel: '[data-multi-stamp-editor]', run: () => __mount(() => React.createElement(MultiStampEditor, { onClose() {} })) }),
  S('beat-stamp-mons', 'マイスタンプ(モンスターの顔・鍵の知らせ・空きの枠)', { ok: true, before: beatSongs, sel: '[data-multi-stamp-editor]', run: async () => { window.__stamps = MULTI_STAMP.get(); await new Promise((r) => setTimeout(r, 400)); MULTI_STAMP.replace(normalizeMultiStamps({ owned: ['stamp_slot', 'stamp_words_feel'], slots: [...window.__stamps.slots.slice(0, 7), { f: 'a.kiki.happy', w: 'x', t: '一二三四五六七八九十' }] })); __mount(() => React.createElement(MultiStampEditor, { onClose() {} })); setTimeout(() => { document.querySelector('[data-multi-stamp-tab=monster]').click(); }, 200); setTimeout(() => { const f = document.querySelector('[data-multi-stamp-face]'); f.click(); f.scrollIntoView({ block: 'center' }); }, 450); }, after: async (s) => s.page.evaluate(() => MULTI_STAMP.replace(window.__stamps)) }),
  S('beat-mons', 'マスモン設定 → 入れるマスモンを選ぶ', { ok: true, before: beatMons, set: { rhythmMonsterPickerOpen: true } }),
  S('beat-rank-one', '全国ランキング → 1人の詳細', { ok: true, before: beatRank(''), sel: '[data-rhythm-ranking-detail-modal]', run: rankOne({}), after: rankEnd }),
  S('beat-rank-bonus', '全国ランキング → 1人の内訳(イベント)', { ok: true, before: beatRank(''), sel: '[data-rhythm-ranking-detail-modal]', run: rankOne({ totalScore: 1087654, songCount: 6, baseScore: 987654, bonusScore: 100000, playCount: 42, playCounts: { EASY: 3, NORMAL: 5, HARD: 10, EXPERT: 12, MASTER: 12 } }), after: rankEnd }),
  S('beat-event', '全国ランキング → 週間ランキングの詳細', { ok: true, before: beatRank('weekly'), sel: '[data-rhythm-event-detail]', run: () => { const w = Date.parse('2026-12-21T05:00:00+09:00'); __S.rhythmEventRanking[1]((v) => ({ ...v, weekly: { status: 'ready', window: { startMs: w, endMs: w + 604800000 }, event: rhythmWeeklyEvent(w), boards: {}, error: null } })); __S.eventDetailOpen[1](true); }, after: rankEnd }),
  S('beat-event-limited', '全国ランキング → イベント詳細', { ok: true, before: beatRank('event'), sel: '[data-rhythm-event-detail]', run: () => __S.eventDetailOpen[1](true), after: rankEnd }),
  S('beat-past', 'これまでの記録 → イベントの画像', { before: beatPast, sel: '[data-rhythm-history-banner-zoom]', run: () => document.querySelector('[data-rhythm-history-banner]').click() }),
  S('beat-rank', '曲えらび → 全国ランキング', { before: at('beat-ranking') }),
  // ---- 戦いの中 ----
  S('fight-menu', 'バトル → 設定(歯車)', { before: at('battle-play'), set: { showBattleMenu: true } }),
  S('fight-deck', 'バトル → 山札', { ok: true, before: at('battle-play'), set: { showDeckInfo: true } }),
  S('fight-log', 'バトル → 記録', { ok: true, before: at('battle-play'), sel: '.mh-msheet', run: () => { __S.showBattleLog[1](true); setTimeout(() => { const el = document.querySelector('[data-battle-log-list]'); let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber'))]; while (f && !(f.memoizedProps && f.memoizedProps.store)) f = f.return; const st = f.memoizedProps.store; if (st.get().length < 8) [['card', 'モッチーの「もんた」'], ['damage', '敵に 128 ダメージ'], ['crit', '会心！ 敵に 256 ダメージ'], ['guard', 'ハイガード: 被ダメージを 30% 減らす'], ['enemy', 'ディノの「しっぽビンタ」'], ['miss', '攻撃をかわした'], ['heal', 'ライフが 40 回復した'], ['turn', '── TURN 2 ──']].forEach(([tone, text], i) => st.append({ id: `look-${i}`, tone, text })); }, 300); }, after: async (s) => s.page.evaluate(() => __S.showBattleLog[1](false)) }),
  S('fight-enemy', 'バトル → 敵を解析', { ok: true, before: at('battle-play'), set: { showEnemyInfo: true } }),
  S('fight-deck-many', 'バトル → 山札(20枚)', { ok: true, before: at('battle-play'), sel: '.mh-msheet', run: () => { window.__cards = [__S.deck[0], __S.graveyard[0]]; const pool = [...__S.hand[0], ...__S.deck[0]]; __S.deck[1](Array.from({ length: 20 }, (_, i) => ({ ...pool[i % pool.length], uid: `look-${i}` }))); __S.graveyard[1](pool.slice(0, 5).map((c, i) => ({ ...c, uid: `look-g${i}` }))); __S.showDeckInfo[1](true); }, after: async (s) => { await s.page.evaluate(() => { __S.showDeckInfo[1](false); __S.deck[1](window.__cards[0]); __S.graveyard[1](window.__cards[1]); }); } }),
  S('fight-enemy-many', 'バトル → 敵を解析(技の多い敵)', { ok: true, before: at('battle-play'), sel: '.mh-msheet', run: () => { __S.waveScanPreview[1]({ enemy: { ...__S.enemy[0], difficulty: 'GOD' }, wave: 1, difficulty: 'GOD', mode: TACTICS_BATTLE_MODES[0] }); }, after: async (s) => s.page.evaluate(() => __S.waveScanPreview[1](null)) }),
  S('fight-enemy-more', 'バトル → 敵を解析(技の多い敵・下へ送った所)', { before: at('battle-play'), sel: '.mh-msheet', run: () => { __S.waveScanPreview[1]({ enemy: { ...__S.enemy[0], difficulty: 'GOD' }, wave: 1, difficulty: 'GOD', mode: TACTICS_BATTLE_MODES[0] }); setTimeout(() => { const b = document.querySelector('.mh-msheet-bd'), a = document.querySelectorAll('.mh-scan-acts>details')[2]; b.scrollTop = a.offsetTop - 60; }, 500); }, after: async (s) => s.page.evaluate(() => __S.waveScanPreview[1](null)) }),
  S('fight-hero', 'バトル → 勇者モンのステータス', { ok: true, before: at('battle-play'), set: { showHeroInfo: true } }),
  S('fight-bgm', 'バトル → BGM・音量', { ok: true, before: inFight('battle-play'), set: { showAutoBgmPicker: true } }),
  S('fight-quit', 'バトル → 降参しますか？(戦いの上)', { before: at('battle-play'), set: { showQuitConfirm: true } }),
  S('fight-skill', 'バトル → 技を選ぶ', { ok: true, before: at('battle-play'), sel: '.mh-msheet', run: () => { const h = __S.hand[0], i = Math.max(0, h.findIndex((c) => ['atk', 'range_atk', 'unique'].includes(c.type))); __S.skillPicker[1]({ handIndex: i }); }, after: async (s) => s.page.evaluate(() => __S.skillPicker[1](null)) }),
  S('fight-ex', 'バトル → EXスキル', { ok: true, fresh: true, before: inFight('tactics-play'), sel: '[data-tactics-ex-panel]', set: { exPanelSlot: 0 } }),
  S('fight-ex-status', 'バトル → EXの窓の「能力・効果」', { ok: true, fresh: true, before: inFight('tactics-play'), sel: '[data-tactics-ex-panel]', run: () => { __S.exPanelSlot[1](0); setTimeout(() => document.querySelector('[data-unit-detail-tab=status]').click(), 300); }, after: async (s) => s.page.evaluate(() => { __S.exTab[1]('ex'); __S.exPanelSlot[1](null); }) }),
  S('fight-ex-ally', 'バトル → EXスキル → だれに使う？', { fresh: true, before: inFight('tactics-play'), sel: '[data-tactics-ex-panel]', wait: 1500, run: () => {
    const all = Array.isArray(ALL_PLAYER_MONSTERS) ? ALL_PLAYER_MONSTERS : Object.values(ALL_PLAYER_MONSTERS), team = ['Undine', 'Mocchi', 'Golem', 'Tiger'].map((id) => all.find((m) => m && m.id === id)), s0 = __S.slots[0].find(Boolean), u0 = __S.tacticsUnits[0].find(Boolean);
    __S.slots[1](team.map((m) => ({ ...s0, ...m, masuName: '' }))); __S.tacticsUnits[1](team.map((m, i) => ({ ...u0, id: m.id, monId: m.id, slot: i, hp: i === 2 ? 0 : Math.round(u0.maxHp * [1, 0.4, 0, 0.75][i]), downed: i === 2 })));
    setTimeout(() => __S.exPanelSlot[1](0), 300); setTimeout(() => document.querySelector('[data-tactics-ex-use]').click(), 900); }, after: async (s) => s.page.evaluate(() => __S.exPanelSlot[1](null)) }),
  S('fight-foe', 'バトル → 敵の詳細(押した時)', { ok: true, fresh: true, before: inFight('tactics-play'), sel: '[data-battle-unit-detail]', set: { unitDetail: { side: 'enemy' } } }),
  S('fight-soul', 'バトル → 魂格効果', { ok: true, sel: '[data-soul-battle-effects]', run: () => { const m = __S.masuMons[0].find((x) => x.id === 'shot-0'); __mount(() => React.createElement(SoulBattleEffects, { battleIntimidate: 4.5, battleSoulMasus: [{ ...m, soulRankStage: 2, soulTraitLevels: { critRate: 3 } }, { ...m, id: 'b', name: 'あいうえおかきくけこさし', soulRankStage: 1, soulTraitLevels: {} }], setShowSoulBattleEffects() {}, soulBattleParty: { damageReduction: 6.2, autoGutsMultiplier: 1.2 }, soulCoordinationCardBonus: 1, unifiedSpecialDefense: { rate: 12, evasion: 5, reflect: 4, absorb: 3 } })); } }),
  S('notice-save', '保存できなかった時の知らせ', { ok: true, set: { noticeText: 'AUTO設定を保存できませんでした。もう1度お試しください。' } }),
  S('asset-remove', '設定 → ダウンロード → 端末から消す', { ok: true, sel: '.mh-mframe', before: nav('SETTINGS'), run: () => { __S.assetDownloadOpen[1](true); setTimeout(() => __S.removeAsk[1](assetPacksShown()[0]), 300); }, after: async (s) => s.page.evaluate(() => { __S.removeAsk[1](null); __S.assetDownloadOpen[1](false); }) }),
  S('fight-busy', 'バトル → クリア結果を処理中', { ok: true, before: at('battle-play'), set: { resultProcessing: true } }),
  S('champion', 'バトル → 最後まで勝った時', { before: at('battle-champion'), sel: '[data-champion-screen]' }),
  S('fight-copy', 'バトル → AIコピーの手札', { ok: true, before: inFight('battle-play'), run: copyHand(3) }),
  S('fight-copy-many', 'バトル → AIコピーの手札(5枚・長い名前)', { ok: true, before: inFight('battle-play'), run: copyHand(5) }),
  // 戦いをレイドの状態に変えるので、戦いの場面の最後に置く(後ろに置いた場面は、戦いへ入り直せない)
  S('raid-growth', 'レイドの戦い → 強化の内訳', { ok: true, before: inFight('battle-play'), sel: '[data-raid-growth-detail]', run: () => { window.__mode = __S.runMode[0]; __S.runMode[1](BATTLE_MODE_RAID_JACK_A); __S.turnCount[1](6); setTimeout(() => __S.raidGrowthOpen[1](true), 4000); }, wait: 4800, after: async (s) => s.page.evaluate(() => { __S.raidGrowthOpen[1](false); __S.runMode[1](window.__mode); __S.turnCount[1](1); }) }),
  // ---- 助手ライフ ----
  S('life-place', '助手ライフ → 町の場所', { before: at('life-top') }),
];
module.exports = { SCENES, nav };
