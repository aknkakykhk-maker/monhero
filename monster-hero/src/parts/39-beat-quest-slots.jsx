// データ1の名前は既存のまま。実際に読む・書く時だけ、個別の名簿にある物に番号を付ける。
// この印を切るとデータ1で開く。2・3の記録と装備の保護は残す。
const BEAT_QUEST_SLOTS_ON = true;
const BEAT_QUEST_SLOT_PREFIX = BEAT_QUEST_PARTY_KEY.slice(0, -'party_v2'.length);
const BEAT_QUEST_SLOT_PICK = BEAT_QUEST_SLOT_PREFIX + 'slot_v1';
const BEAT_QUEST_SLOT_PLAYED = BEAT_QUEST_SLOT_PREFIX + 'played_v1';
const BEAT_QUEST_SLOT_REPLAYS = BEAT_QUEST_SLOT_PREFIX + 'replays_v1';
const BEAT_QUEST_SLOT_PERKS = BEAT_QUEST_SLOT_PREFIX + 'perks_v1';
const BEAT_QUEST_SLOT_PRIVATE = new Set([
  'starter_v2', 'party_v2', 'tavern_v2', 'story_v2', 'tutorial_v2', 'guide_v1', 'train_intro_v1', 'resume_v1', 'replays_v1',
  'wield_v2', 'wield_sub_v2', 'wield_v3', 'story_equip_v1', 'bag_loadout_v2', 'tx_v2', 'tavern_tx_v2', 'played_v1', 'perks_v1',
].map((s) => BEAT_QUEST_SLOT_PREFIX + s));
const BEAT_QUEST_SLOT_SHARED = new Set([
  'weapons_v2', 'weapons_v3', 'bag_v2', 'bag_armor_v2', 'bag_book_v2', 'combo_v1', 'farm_v1',
  'weekly_v2', 'train_daily_v1', 'best_v2', 'tech_rate_v1', 'ui_v2',
].map((s) => BEAT_QUEST_SLOT_PREFIX + s));
// 公開時にも名前が変わらない成績とオプション。
for (const key of ['mh_beat_quest_rank_v1', 'mh_beat_quest_record_rank_v1', 'mh_beat_quest_visit_sent_v1', 'mh_beat_quest_play_v1', 'mh_beat_quest_volume_v1', 'mh_beat_quest_wield_see_v1', 'mh_beat_quest_wear_see_v1']) BEAT_QUEST_SLOT_SHARED.add(key);
if (typeof BEAT_QUEST_ITEMS_ON !== 'undefined' && BEAT_QUEST_ITEMS_ON) {
  BEAT_QUEST_SLOT_SHARED.add(BEAT_QUEST_ITEMS_KEY);
  BEAT_QUEST_SLOT_PRIVATE.add(BEAT_QUEST_ITEM_RUN_KEY);
  BEAT_QUEST_SLOT_PRIVATE.add(BEAT_QUEST_ITEM_SET_KEY);
}
const beatQuestSlotHandles = (key) => BEAT_QUEST_SLOT_PRIVATE.has(key) || BEAT_QUEST_SLOT_SHARED.has(key);
const beatQuestSlotPickRaw = () => {
  try { return window.localStorage.getItem(BEAT_QUEST_SLOT_PICK); } catch (_) { return undefined; }
};
let BEAT_QUEST_SLOT_START = BEAT_QUEST_SLOTS_ON ? beatQuestSlotPickRaw() : null;
// 同じ番号を消した時にも、前の画面と区別するため番号と世代を1つのキーで扱う。
const beatQuestSlotPick = (raw) => {
  try {
    const v = JSON.parse(raw);
    if ([1, 2, 3].includes(v)) return { n: v, rev: 0 };
    if ([1, 2, 3].includes(v?.n) && Number.isSafeInteger(v.rev) && v.rev > 0) return v;
  } catch (_) { /* 変な値は1 */ }
  return { n: 1, rev: 0 };
};
// 番号が戻った時にも古い仕事を区別する。画面・記録の所有者はディスクから取り直さない。
let BEAT_QUEST_SLOT = beatQuestSlotPick(BEAT_QUEST_SLOT_START).n;
let beatQuestSlotOwner = Object.freeze(beatQuestSlotPick(BEAT_QUEST_SLOT_START));
const beatQuestSlotCurrent = () => beatQuestSlotOwner.n;
const beatQuestSlotToken = () => beatQuestSlotOwner;
const beatQuestSlotIs = (owner) => owner === beatQuestSlotOwner && !beatQuestSlotOld;
let beatQuestSlotJob = null, beatQuestSlotApp = null;
// 既に引き受けた保存は最後まで行い、前の画面から遅れて届く操作だけを断る。
const beatQuestSlotCanAct = (owner) => beatQuestSlotIs(owner) && (!beatQuestSlotJob || beatQuestSlotJob.ready);
const beatQuestSlotIO = new Set();
const beatQuestSlotTrack = (promise) => {
  beatQuestSlotIO.add(promise);
  promise.then(() => beatQuestSlotIO.delete(promise), () => beatQuestSlotIO.delete(promise));
  return promise;
};
const beatQuestSlotKey = (key, n = beatQuestSlotCurrent()) => {
  if (n === 1 || !BEAT_QUEST_SLOT_PRIVATE.has(key)) return key;
  if (n !== 2 && n !== 3) throw Error('データの番号を確認してください');
  return BEAT_QUEST_SLOT_PREFIX + 'slot' + n + '_' + key.slice(BEAT_QUEST_SLOT_PREFIX.length);
};
const beatQuestSlotRaw = async (key) => window.storage ? (await window.storage.get(key, false))?.value : window.localStorage.getItem(key);

// 別タブは読み直すまで止める。同じタブの切替は番号と世代をまとめて入れ替える。
// 別の窓で一度でも替わったら、番号を戻しても、この窓では再開しない。
let beatQuestSlotOld = false;
const beatQuestSlotStop = () => {
  if (beatQuestSlotOld) return;
  beatQuestSlotOld = true;
  window.dispatchEvent(new Event('beat-quest-stale'));
};
const beatQuestSlotStale = () => {
  if (BEAT_QUEST_SLOTS_ON && beatQuestSlotPickRaw() !== BEAT_QUEST_SLOT_START) beatQuestSlotStop();
  return beatQuestSlotOld;
};
if (BEAT_QUEST_SLOTS_ON && typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (e) => {
    if (e.key === BEAT_QUEST_SLOT_PICK && e.newValue !== BEAT_QUEST_SLOT_START) beatQuestSlotStop();
  });
  window.addEventListener('pageshow', beatQuestSlotStale);
}
const beatQuestSlotCanWrite = () => !isStorageWriteBlocked() && !beatQuestSlotStale() && (!BEAT_QUEST_SLOTS_ON || BEAT_QUEST_SLOT_START !== undefined);
// 復元直後など、他の番号に共有品の書きかけがある間はそちらの復旧を優先する。
const beatQuestSlotPending = async () => {
  for (const n of [1, 2, 3]) {
    if (n === beatQuestSlotCurrent()) continue;
    const raw = await beatQuestSlotRaw(beatQuestSlotKey(BEAT_QUEST_TX_KEY, n));
    if (raw == null || raw === 'null') continue;
    let tx;
    try { tx = beatQuestTxOf(JSON.parse(raw)); } catch (_) { continue; }
    if (tx && (tx.bag || Object.keys(tx.set).some((key) => BEAT_QUEST_SLOT_SHARED.has(key)))) return n;
  }
  return 0;
};
// 容量不足でも、別の遊びの履歴を短くしたり、保存できない値をメモリに残したりしない。
let beatQuestSlotWriteFault = null;
const beatQuestSlotWrite = (base, val, owner = beatQuestSlotToken()) => beatQuestSlotTrack((async () => {
  if (!beatQuestSlotIs(owner) || !beatQuestSlotHandles(base) || !beatQuestSlotCanWrite()) return false;
  if (BEAT_QUEST_SLOT_SHARED.has(base) && await beatQuestSlotPending()) return false;
  if (!beatQuestSlotIs(owner) || !beatQuestSlotCanWrite()) return false;
  const key = beatQuestSlotKey(base, owner.n), raw = JSON.stringify(val);
  if (typeof raw !== 'string') return false;
  try {
    if (window.storage) await window.storage.set(key, raw, false);
    else window.localStorage.setItem(key, raw);
    const ok = (await beatQuestSlotRaw(key)) === raw && beatQuestSlotIs(owner);
    if (!ok && beatQuestSlotJob?.owner===owner) beatQuestSlotWriteFault=owner;
    return ok;
  } catch (_) { if (beatQuestSlotJob?.owner===owner) beatQuestSlotWriteFault=owner; return false; }
})());
const beatQuestSlotRead = async (base, def, owner = beatQuestSlotToken()) => {
  if (!beatQuestSlotIs(owner)) return def;
  const key = beatQuestSlotKey(base, owner.n), raw = await beatQuestSlotRaw(key);
  if (!beatQuestSlotIs(owner)) return def;
  if (raw == null) return def;
  try { return parseStoredOrStash(key, raw); } catch (_) { return def; }
};
// 選択前の端末でも、引き継いだ記録や相棒を決める前の中断があれば切り替えられる。
const beatQuestHasAdventure = async () => {
  if (BEAT_QUEST_SLOT_START !== null) return true;
  try {
    for (const n of [1, 2, 3]) {
      for (const base of [BEAT_QUEST_STORY_KEY, BEAT_QUEST_RESUME_KEY, BEAT_QUEST_STARTER_KEY, BEAT_QUEST_PARTY_KEY]) {
        const raw = await beatQuestSlotRaw(beatQuestSlotKey(base, n));
        if (raw != null && raw !== 'null') return true;
      }
    }
    return false;
  } catch (_) { return true; }
};

// 選んだ時に表示した記録と、最後の確認時の記録を同じ保存先で照合する。
const beatQuestSlotSnapshot = async (n) => {
  const keys = [...BEAT_QUEST_SLOT_PRIVATE].map((key) => n === 1 && key === BEAT_QUEST_SLOT_PERKS ? BEAT_QUEST_FARM_KEY : beatQuestSlotKey(key, n));
  return new Map(await Promise.all(keys.map(async (key) => [key, await beatQuestSlotRaw(key)])));
};
const beatQuestSlotRows = async () => Promise.all([1, 2, 3].map(async (n) => {
  const snapshot = await beatQuestSlotSnapshot(n);
  const get = (base) => {
    const raw = snapshot.get(beatQuestSlotKey(base, n));
    if (raw == null) return null;
    try { return JSON.parse(raw); } catch (_) { return {}; }
  };
  const [pick, team, progress, played, resume, tut] = [BEAT_QUEST_STARTER_KEY, BEAT_QUEST_PARTY_KEY, BEAT_QUEST_STORY_KEY, BEAT_QUEST_SLOT_PLAYED, BEAT_QUEST_RESUME_KEY, BEAT_QUEST_TUTORIAL_KEY].map(get);
  // 開いただけの案内の印は冒険ではない。途中まで読んだ第0章などは続きのあるデータ。
  const begun = Array.isArray(tut?.seen) && tut.seen.some((id) => ['opening-parcel','opening-young','opening-trip-done'].includes(id));
  // 読めない値のある記録は、空きとみなさない。
  const unreadable = [...snapshot.values()].some((raw) => { try { if (raw != null) JSON.parse(raw); return false; } catch (_) { return true; } });
  return { n, snapshot, unreadable, used: unreadable || begun || [pick, team, progress, resume].some((v) => v !== null), starter: beatQuestNormalizeStarter(pick),
    party: beatQuestNormalizeParty(team), story: beatQuestStoryNormalize(progress),
    date: Number.isSafeInteger(played) && played > 0 && played <= 8640000000000000 ? played : 0 };
}));

// 開き直した行き先は履歴だけに置く。保存の鍵と形は増やさない。
// 旧 true や期限切れ・壊れた印は、記録に触れずモード選びへ。一回取り除けた時だけ直行。
const BEAT_QUEST_SLOT_RETURN_TTL = 60000;
const beatQuestSlotReturnSet = (selection, kind) => {
  try {
    if (beatQuestSlotPickRaw() !== JSON.stringify(selection)) return false;
    const mark = { v: 1, n: selection.n, rev: selection.rev, at: Date.now(), kind };
    window.history.replaceState({ ...window.history.state, beatQuestReturn: mark }, '');
    const actual = window.history.state?.beatQuestReturn;
    return !!actual && Object.keys(mark).every((k) => actual[k] === mark[k]);
  } catch (_) { return false; }
};
const beatQuestSlotReturnTake = () => {
  let state;
  try { state = window.history.state; } catch (_) { return null; }
  if (!state || !Object.hasOwn(state, 'beatQuestReturn')) return null;
  try {
    const { beatQuestReturn: mark, ...rest } = state;
    // 消えたことを確かめてから読む。履歴が書けなければ直行しない。
    window.history.replaceState(rest, '');
    if (window.history.state && Object.hasOwn(window.history.state, 'beatQuestReturn')) return 'mode';
    const pick = JSON.parse(beatQuestSlotPickRaw()), age = Date.now() - mark?.at;
    if (!mark || mark.v !== 1 || !['enter','mode'].includes(mark.kind) || ![1,2,3].includes(mark.n) || !Number.isSafeInteger(mark.rev) || mark.rev <= 0 ||
        !Number.isSafeInteger(mark.at) || age < 0 || age > BEAT_QUEST_SLOT_RETURN_TTL || !pick || pick.n !== mark.n || pick.rev !== mark.rev ||
        BEAT_QUEST_SLOT_START !== beatQuestSlotPickRaw() || (typeof beatQuestSlotCurrent === 'function' ? beatQuestSlotCurrent() : BEAT_QUEST_SLOT) !== mark.n || beatQuestSlotStale()) return 'mode';
    return mark.kind;
  } catch (_) { return 'mode'; }
};
// 番号を替える前に、共有品を含むまとめ書きを終えたことを確かめる。
// 削除は名簿の中だけ。空の値も書き出しに含め、復元先の以前の記録と混ざらないようにする。
const beatQuestSlotCommitChoice = async (n, erase, snapshot, job) => {
  if (!BEAT_QUEST_SLOTS_ON || !beatQuestOpen() || ![1, 2, 3].includes(n) || !beatQuestSlotCanWrite() || window.storage) return false;
  try {
    const ok = await beatQuestAlone(async () => {
      const ls = window.localStorage;
      if (job.cancelled || !beatQuestSlotIs(job.owner)) return false;
      if ((erase && await beatQuestSlotPending()) || !beatQuestSlotCanWrite()) return false;
      // 読めない値は残す。別の番号を開くだけなら復旧不能な印に閉じ込めない。
      const read = (key) => {
        const raw = ls.getItem(key);
        try { return JSON.parse(raw); } catch (_) { return null; }
      };
      for (const i of erase ? [n, job.owner.n] : [job.owner.n]) {
        if (beatQuestTxOf(read(beatQuestSlotKey(BEAT_QUEST_TX_KEY, i)))) return false;
        const tavern = read(beatQuestSlotKey(BEAT_QUEST_TAVERN_TX_KEY, i));
        if (tavern !== null && (erase || beatQuestTavernTxValid(tavern))) return false;
      }
      const armor = read(BEAT_QUEST_ARMOR_META_KEY);
      if (armor?.pending) {
        if (erase) return false;
        const owner = armor.pending.slot ?? 1, gear = read(BEAT_QUEST_GEAR_BAG_KEYS.gear);
        // 復旧できる時だけ、書きかけを持つ番号へ戻る。
        try { if (owner !== n && beatGearArmorRead(gear, armor, owner)) return false; }
        catch (_) { /* 読めない時は元の記録を残す */ }
      }
      const writes = new Map();
      if (snapshot && [...snapshot].some(([key, value]) => ls.getItem(key) !== value)) {
        beatQuestSlotStop();
        return false;
      }
      if (erase) {
        const farm = n === 1 && JSON.parse(ls.getItem(BEAT_QUEST_FARM_KEY));
        if (farm && Object.hasOwn(farm, 'perks')) {
          if (farm.v !== 1) return false;
          delete farm.perks;
          writes.set(BEAT_QUEST_FARM_KEY, JSON.stringify(farm));
        }
        for (const key of BEAT_QUEST_SLOT_PRIVATE) {
          if (n === 1 && key === BEAT_QUEST_SLOT_PERKS) continue;
          const empty = key === BEAT_QUEST_SLOT_REPLAYS ? { reset: true, seen: [] } : key === BEAT_QUEST_STORY_EQUIP_KEY ? { v: 1, importedFrom: 'bag_loadout_v2', members: {} } : null;
          writes.set(beatQuestSlotKey(key, n), JSON.stringify(empty));
        }
      }
      if (job.cancelled || !beatQuestSlotIs(job.owner) || !beatQuestSlotCanWrite()) return false;
      const rev = job.owner.rev;
      const selection = { n: erase ? job.owner.n : n, rev: rev < Number.MAX_SAFE_INTEGER ? rev + 1 : 1 };
      writes.set(BEAT_QUEST_SLOT_PICK, JSON.stringify(selection));
      // ここからは同期。失敗したら元の字をそのまま戻す。長くなる物を先に試す。
      const plan = [...writes].map(([key, raw]) => ({ key, raw, old: ls.getItem(key) })).filter((w) => w.old !== w.raw);
      const growth = (w) => w.raw.length - (w.old || '').length;
      const done = [];
      try {
        for (const w of plan.sort((a, b) => growth(b) - growth(a))) {
          ls.setItem(w.key, w.raw);
          done.push(w);
          if (ls.getItem(w.key) !== w.raw) throw Error('保存できません');
        }
      } catch (_) {
        for (const w of done.reverse()) {
          if (w.old === null) ls.removeItem(w.key);
          else ls.setItem(w.key, w.old);
        }
        return false;
      }
      // 同期区間内で旧世代を閉じる。更新が終わるまで新しい所有者は開かない。
      beatQuestSlotOld = true;
      job.selection = selection;
      return selection;
    });
    return ok;
  } catch (_) { return false; }
};
// 旧画面の非同期入口を閉じた後・新画面を載せる前だけ呼ぶ。保存には触らない。
// 予約済みの完了処理は発生元で beatQuestSlotIs(owner) を確認する。この関数だけでは止まらない。
const beatQuestSlotResetScene = () => {
  // 閉じた場面を「次へ」「装備した」「既読」にしない。戦闘待機・履歴・案内の参照を先に切る。
  beatQuestStoryAfter = null; beatQuestArmGiftFresh.clear(); beatQuestSceneSeen.clear(); beatQuestRunGoBusy = false; beatQuestRunToldAt = ''; BEAT_QUEST_GIFT_WEAR.on = null;
  BEAT_QUEST_STARTER_ASK.set(null); BEAT_QUEST_OPENING_ASK.set(null); BEAT_QUEST_LOOK_ASK.set(null);
  BEAT_QUEST_RESUME_ASK.set(null); BEAT_QUEST_TRIAL_BYE.set(false);
  BEAT_QUEST_START_FAIL.v = null; BEAT_QUEST_ROAD_SEEN.cleared = null;
  BEAT_QUEST_MAP_AT.v = ''; BEAT_QUEST_OPEN_AT.v = ''; BEAT_QUEST_GEAR_VIEW.v = ''; BEAT_QUEST_FIRST_LEFT.v = false;
  Object.assign(BEAT_QUEST_RETURN, { ready: 0, busy: false });
  Object.assign(BEAT_QUEST_TURN_LOST, { key: '', on: null, again: null });
  Object.assign(BEAT_QUEST_NEXT_LOST, { key: '', on: null });
  beatQuestTrainIntroSeen = false; beatQuestArmReachNow = 1;

  const gate = BEAT_QUEST_PLAY_GATE.cur; BEAT_QUEST_PLAY_GATE.cur = null; beatQuestPlayGateEmit();
  // false は「案内消化」ではなく「破棄」。30-rhythm-play の await 側で false なら audio.stop()+return。
  if (gate) gate.resolve(false);
  for (const key of Object.keys(BQ_PRACTICE)) delete BQ_PRACTICE[key];
  Object.assign(BQ_PRACTICE, { flow:null, owner:null, visited:false, lastPage:null, active:false });
  Object.assign(BEAT_QUEST_GUIDE_HOLD, { id:'', forced:false });
  beatQuestTutorialCache = null; beatQuestTutorialSaved = new Set(); beatQuestGuideCache = null;

  // rootを離れる旧cutは「早送り＝次の戦い」を呼ばない。元のonce(swap)・SE・finallyも世代で止める。
  const cut=BEAT_QUEST_CUT.on;
  if (cut && !cut.slotSwitch) {cut.fast=true; if (typeof cut.step==='function') cut.step();}
  if (BEAT_QUEST_CUT.hold) BEAT_QUEST_CUT.hold.off(); if (!cut?.slotSwitch) BEAT_QUEST_CUT.on=null;
  if (typeof document!=='undefined') document.querySelectorAll('[data-beat-quest-cut]:not([data-beat-quest-slot-transition])').forEach(n=>n.remove());
  BEAT_QUEST_BAKE_HOLD.off(); BEAT_QUEST_FX_STAGE.leave(); BEAT_QUEST_FX_TRIAL.T.loop=0;
  Object.assign(BEAT_QUEST_BOUT_MATES,{ list:[], base:null });
  // 最後に選んだ走りの立ち絵だけは名前だけの別名がある。その別名だけ外す(汎用技の絵は共通)。
  for (const k of Object.keys(BEAT_QUEST_RUN_POSES)) BEAT_QUEST_POWER_PICS.delete(k);
  beatQuestRunJob=null;
  Object.assign(BEAT_QUEST_PALE,{now:false,seed:null});
  Object.assign(BEAT_QUEST_SCENE_SEEN,{ key:'',lead:'',attack:'',onEnd:null });
  Object.assign(BEAT_QUEST_TURN_LIVE,{q:null,unit:0,dealt:0,n:0,w:0,logAt:-1,on:null,reset:null,playing:false,back:false});
  Object.assign(BEAT_QUEST_AUTO,{loop:false,boss:0}); Object.assign(BEAT_QUEST_RUSH_DONE,{seed:0,out:null});
  BEAT_QUEST_RUSH_LAST.v=null; Object.assign(BEAT_QUEST_RUSH_VIEW,{on:null,reset:null,end:null}); // GO.settle/ENTRY.begin は機能本体なので切らない。
  BEAT_QUEST_BOSS_SEEN.key=''; BEAT_QUEST_GAUGE_SEEN.clear(); BEAT_QUEST_CHARGE_SEEN.key='';
  BEAT_QUEST_EX_SEEN.clear(); BEAT_QUEST_BRACE_SE.key=''; BEAT_QUEST_FOE_MET.clear();
  BEAT_QUEST_FORCE_SHOW.key=''; BEAT_QUEST_FORCE_SHOW.hush=0; BEAT_QUEST_LOOT_DONE.key='';
  BEAT_QUEST_LVUP_SEEN.id=''; beatQuestFoeHitView=null;
  // 見せ場(39-beat-quest-celebrate.jsx)・無限回廊・ビートアタック。順位の busy は送っている途中の仕事が下ろす
  for (const s of [...BEAT_QUEST_CEL_LIVE]) s.stop(); BEAT_QUEST_CEL_RECORD_SEEN.id=''; BEAT_QUEST_CUT.met.clear();
  BEAT_QUEST_MUGEN_AT.v=false; Object.assign(BEAT_QUEST_MUGEN_DOWN,{key:'',guard:''});
  BEAT_QUEST_ATTACK_AT.v=false; BEAT_QUEST_ATTACK_LAST.v=null; BEAT_QUEST_ATTACK_DIFF.v='';
  for (const r of [BEAT_QUEST_MUGEN_RANK,BEAT_QUEST_ATTACK_RANK]) Object.assign(r,{week:'',at:0,place:0});

  beatQuestCarryStop(); beatQuestSongQuit(); BEAT_QUEST_DRAW.last=BEAT_QUEST_DRAW.lastAt='';
  BEAT_QUEST_SE_LINE.list=[]; BEAT_QUEST_SE_LINE.then=[]; // busy は実行中promiseで減算、ゼロにしない。
  beatQuestMapSpot=null; beatQuestLookSong=null; beatQuestViewScene=null;
  beatQuestStoryGap=false; beatQuestBgmSceneNow='home'; beatQuestSetChoosing(false); beatQuestBgmTell();
};

const beatQuestSlotClearMemory = () => {
  BEAT_QUEST_STORE.retire();
  BEAT_QUEST_RESUME.retire();
  BEAT_QUEST_GEAR_BAG.retire();
  if (typeof _memStore !== 'undefined') {
    for (const base of BEAT_QUEST_SLOT_PRIVATE) for (const n of [1,2,3]) delete _memStore[beatQuestSlotKey(base,n)];
  }
  beatQuestSlotToday = '';
  beatQuestSlotResetScene();
  BEAT_QUEST_RESUME = beatQuestMakeResume();
  BEAT_QUEST_GEAR_BAG = beatGearMakeBag(BEAT_QUEST_GEAR_BAG_KEYS, true);
  BEAT_QUEST_STORE = beatQuestMakeStore();
};
// 保存列を順番に待つ。装備と続きの列には本体の列からも仕事が入るので、親の列を先に待つ。
// どの待ちの最中でも時間切れ後の続きを実行しない。確定前なら元の番号、確定後なら選んだ番号を開く。
const beatQuestSlotDrain = async () => {
  const queues = [typeof BEAT_QUEST_STORE !== 'undefined' && BEAT_QUEST_STORE, typeof BEAT_QUEST_RESUME !== 'undefined' && BEAT_QUEST_RESUME, typeof BEAT_QUEST_GEAR_BAG !== 'undefined' && BEAT_QUEST_GEAR_BAG].filter(q=>q && q.idle);
  // 完了通知が別の列へ足した保存も、同じ世代の中で書き終える。
  for (;;) {
    const heads = queues.map(q=>q.idle());
    await Promise.all([...heads, ...beatQuestSlotIO]);
    if (!beatQuestSlotIO.size && queues.every((q,i)=>q.idle()===heads[i])) return;
  }
};
const beatQuestSlotChoose = async (n, erase = false, snapshot = null) => {
  if (beatQuestSlotJob || !BEAT_QUEST_SLOTS_ON || ![1,2,3].includes(n) || !beatQuestOpen() || !beatQuestSlotCanWrite() || window.storage) return false;
  const job = { owner: beatQuestSlotToken(), selection: null, cancelled: false, at:Date.now() }, kind = erase ? 'mode' : 'enter';
  beatQuestSlotJob = job;
  const fallback = () => {
    if (job.cancelled) return false;
    job.cancelled = true;
    if (job.selection) beatQuestSlotReturnSet(job.selection, kind);
    window.location.reload();
    return false;
  };
  // 初期化前に画面が無い場合だけ従来どおり。操作できる画面ではイベントを受ける。
  const live = typeof document !== 'undefined' && typeof beatQuestSlotApp === 'function';
  const timer = live ? setTimeout(fallback, 10000) : 0;
  const change = async () => {
    if (live) beatQuestSlotApp('close');
    await beatQuestSlotDrain();
    if (job.cancelled) return false;
    if (live && beatQuestSlotWriteFault===job.owner) return fallback();
    const selected = await beatQuestSlotCommitChoice(n, erase, snapshot, job);
    if (job.cancelled) return false;
    if (!selected) { if (live) fallback(); return false; }
    if (!live) { fallback(); return true; }
    if (beatQuestSlotPickRaw() !== JSON.stringify(selected)) return fallback();
    BEAT_QUEST_SLOT_START = JSON.stringify(selected);
    BEAT_QUEST_SLOT = selected.n;
    beatQuestSlotOwner = Object.freeze({ ...selected });
    beatQuestSlotClearMemory();
    beatQuestSlotOld = false;
    await BEAT_QUEST_STORE.load();
    if (job.cancelled) return false;
    if (beatQuestSlotStale() || BEAT_QUEST_STORE.get().entryRead !== 'ready') return fallback();
    // 拍の切り替えを約1秒にそろえ、閉じたままのちらつきを防ぐ。
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 730 - (Date.now() - job.at))));
    if (job.cancelled) return false;
    if (beatQuestSlotStale()) return fallback();
    job.ready = true;
    beatQuestSlotApp(kind, selected);
    window.dispatchEvent(new CustomEvent('beat-quest-slot-enter', { detail: { ...selected, kind } }));
    return true;
  };
  try {
    return live && typeof beatQuestCut === 'function'
      ? await beatQuestCut({ back: true, slotSwitch:true }, change)
      : await change();
  } catch (_) { return fallback(); }
  finally { if (timer) clearTimeout(timer); if (!job.cancelled || !live) beatQuestSlotJob = null; }
};
// 最終日は進みの確定後にだけ更新。日付を書けなくても、確定した戦いをやり直さない。
let beatQuestSlotToday = '';
const beatQuestSlotTouch = async () => {
  if (!BEAT_QUEST_SLOTS_ON) return;
  const now = new Date(), day = now.toDateString();
  if (beatQuestSlotToday !== day && await beatQuestSlotWrite(BEAT_QUEST_SLOT_PLAYED, now.getTime())) beatQuestSlotToday = day;
};

// 回想の旧記録はデータ1でそのまま参照。新たに見た話は専用の印だけに書く。
const beatQuestSlotReplayRead = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(beatQuestSlotKey(BEAT_QUEST_SLOT_REPLAYS)));
    if (saved === null) return { reset: false, seen: [] };
    return Array.isArray(saved?.seen) ? saved : null;
  } catch (_) { return null; }
};
const beatQuestSlotReplayMark = (id, owner = beatQuestSlotToken()) => beatQuestSlotTrack(beatQuestAlone(async () => {
  if (!beatQuestSlotIs(owner)) return null;
  const prev = beatQuestSlotReplayRead();
  if (!prev || prev.seen.includes(id)) return prev;
  const next = { ...prev, seen: [...prev.seen, id] };
  return await beatQuestSlotWrite(BEAT_QUEST_SLOT_REPLAYS, next, owner) ? next : prev;
}));
