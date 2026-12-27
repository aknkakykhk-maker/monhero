// ==================== ビートクエストの画面と、演奏の上の戦いの絵(2026-12-11 段1) ====================
// 計算は 39-beat-quest.jsx。台帳 r1211-019・r1211-020・r1211-022。
// ・入口まとめ(RhythmBeatHubScreen): モード選びの「ダンジョン」「無限回廊」の2枚を1枚にまとめ、開くとダンジョン・無限回廊・ビートクエストを選ぶ。
//   見る印(mh_beat_quest_preview_proto)の端末だけ。印が無い端末は今の2枚のまま(12/14 4時のダンジョン v2 の見え方は変えない)
// ・ビートクエストの画面(BeatQuestScreen): 3体のパーティ・今週のボス・難易度・始める・前の戦いの結果
// ・演奏の上の絵(BeatQuestPlayFx): ボスの絵はレーンの奥(ノーツの下の層)、パーティ・字幕・倍率は判定線の下。ノーツと判定の上には札を重ねない
// 保存は新しいキー2つ(mh_beat_quest_party_v2・mh_beat_quest_best_v2)だけ。今の自己ベスト・全国ランキング・バトルのマスモンには書かない
// 2026-12-12 ランキングの直し(指摘3・9): ランキング用の記録を新しいキー mh_beat_quest_rank_v1 に分けた(BEAT_QUEST_RANK_KEY)

// 公開の印(BEAT_QUEST_RELEASE・39-beat-quest.jsx)か、デバッグの見る印を入れた端末だけ開く
const BEAT_QUEST_PREVIEW_KEY = 'mh_beat_quest_preview_proto';
const beatQuestPreviewOn = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem(BEAT_QUEST_PREVIEW_KEY) === '1'; } catch (_) { return false; } };
const beatQuestOpen = () => BEAT_QUEST_RELEASE === true || beatQuestPreviewOn();
// 装備を出さないか(体験版の印 BEAT_QUEST_TRIAL_NO_GEAR)。試しの鍵(mh_beat_quest_preview_proto)を入れた端末は、体験版の印に関係なく装備を出す
//   (2026-12-13 総点検 AUDIT.md #1・窓口の判断「社長が装備・図鑑・鍛冶場・覚醒にたどり着けない」)。鍵の無い端末は今のまま
const beatQuestNoGear = () => (typeof BEAT_QUEST_TRIAL_NO_GEAR !== 'undefined' && BEAT_QUEST_TRIAL_NO_GEAR) && !beatQuestPreviewOn();

// ── ランキング用の記録(2026-12-12 指摘3・9・設計 PLAN C-5)。ふつうの遠征の記録(mh_beat_quest_best_v2)とは別の新しいキー ──
// 段・今週のボス・週は遠征を始めたときに固定し(run.cond)、終わりに照合する
// 形 { week, bossId, best(その週・決まった段の最大), sent(送れたと分かっている最大), party:[種族×3] }。best > sent は「まだ送れていない」
const BEAT_QUEST_RANK_KEY = 'mh_beat_quest_rank_v1';
// 2026-12-13 r1213-001 追記14 社長の選択「案A」: どの段の遠征も1つの表に載せ、点はボスへのダメージ × 段の倍率(HARD = ×1 なので、これまでの記録はそのまま比べられる)。
//   保存キー mh_beat_quest_rank_v1 の形は変えない(best に倍率を掛けた後の点を入れる)
const BEAT_QUEST_RANK_MUL = Object.freeze([0, 0.6, 1, 1.3, 1.6, 2]);
const beatQuestRankScore = (dealt, tier) => Math.max(0, Math.round((Number(dealt) || 0) * (BEAT_QUEST_RANK_MUL[tier] || 0)));
const beatQuestNormalizeRank = (raw) => {
  const o = raw && typeof raw === 'object' ? raw : {};
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  const week = typeof o.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.week) ? o.week : '';
  const bossId = typeof o.bossId === 'string' && /^[a-z0-9_]{1,32}$/.test(o.bossId) ? o.bossId : '';
  const best = week && bossId ? n(o.best) : 0;
  const party = Array.isArray(o.party) ? o.party.filter((x) => typeof x === 'string' && /^[A-Za-z]{2,32}$/.test(x)).slice(0, 3) : [];
  return { week, bossId, best, sent: Math.min(best, n(o.sent)), party };
};
// 遠征を始めたときの条件(段・敵・週)
const beatQuestRankCond = (tier, boss, nowMs = Date.now()) => ({ tier, bossId: boss.id, week: beatQuestWeekKey(nowMs) });
// 終わった遠征がランキングの条件に合うか(始めたときの週のボスと、戦った相手・段が同じ)
const beatQuestRankCondOk = (cond, battle) => {
  if (!cond || !BEAT_QUEST_RANK_MUL[cond.tier] || !battle || battle.tier !== cond.tier) return false;
  const boss = beatQuestTurnWeeklyBoss(cond.week);
  return !!boss && boss.id === cond.bossId && battle.bossId === cond.bossId && !!battle.foe && (battle.foe.kind || 'boss') === 'boss' && battle.foe.sp === boss.sp;
};
// ── 保存の確定(複数のキーを1つの印でまとめて確定する・2026-12-12) ──
// 分解(装備が減る + かけらが増える)のように2つ以上のキーを書く更新は、途中で止まると片方だけ残る。
//   先に「これから書く中身」を印 mh_beat_quest_tx_v2(新しいキー)へ書き、全部書けたら印を消す。
//   途中で書けなければ、書いた分を前の値へ戻して false(何も変わらない)。途中でアプリが落ちたら、次に読む時に印から書き切る。
//   既存のキーの名前・形は変えない。印の中身は、書くはずだった値そのまま(読む時はいつもの正規化を通る)
//   装備の袋も書く更新は、印に袋の行き先 bag も入れる(v:2。品と素材は長いので、見分ける短い印 mark だけ)。書く順は 印 → 袋 → ほかの記録 → 印を消す。戻す順は ほかの記録 → 袋。
//   この順なので、袋が行き先と違う間は、ほかの記録もまだ書いていない(次に読む時は印だけ捨てる)。袋が行き先と同じなら最後まで書く
//   ビートクエストの「減らして増やす」「1回だけ受け取る」は、全部ここを通す(見張り: tools/mode/beat-quest-commit-check.js)
const BEAT_QUEST_TX_KEY = 'mh_beat_quest_tx_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
// 装備の4つ(gear・loadout・codex・mats)はここに無い: 専用の袋 BEAT_QUEST_GEAR_BAG だけへ書く(前のキー mh_beat_quest_gear_v1 などへは書かない・12/17)
const BEAT_QUEST_TRAIN_DAILY_KEY = 'mh_beat_quest_train_daily_v1';
const BEAT_QUEST_TRAIN_DAILY_MAX = 5;
const beatQuestTrainDayKey = (now) => rhythmBuddyDayKey(now);
const beatQuestTrainDailyOf = (raw) => {
  if (!raw || typeof raw.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.day) || !Number.isSafeInteger(raw.used) || raw.used < 0) return null;
  return { day: raw.day, used: Math.min(raw.used, BEAT_QUEST_TRAIN_DAILY_MAX) };
};
const beatQuestTrainDailyLeft = (raw, now = Date.now()) => {
  if (raw && raw.unreadable === true) return 0;
  const rec = beatQuestTrainDailyOf(raw);
  return BEAT_QUEST_TRAIN_DAILY_MAX - (rec && rec.day >= beatQuestTrainDayKey(now) ? rec.used : 0);
};
const beatQuestTrainDailySpend = (raw, now = Date.now()) => {
  const left = beatQuestTrainDailyLeft(raw, now);
  if (!left) return null;
  const rec = beatQuestTrainDailyOf(raw), today = beatQuestTrainDayKey(now);
  return { day: rec && rec.day > today ? rec.day : today, used: BEAT_QUEST_TRAIN_DAILY_MAX - left + 1 };
};
const BEAT_QUEST_TAVERN_KEY = 'mh_beat_quest_tavern_v2';
const BEAT_QUEST_STORY_KEY = 'mh_beat_quest_story_v2'; // 物語の進み具合。体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_SAVE_KEYS = Object.freeze({ storyEquipRaw: BEAT_QUEST_STORY_EQUIP_KEY, trainDaily: BEAT_QUEST_TRAIN_DAILY_KEY, tavern: BEAT_QUEST_TAVERN_KEY, starter: BEAT_QUEST_STARTER_KEY, party: BEAT_QUEST_PARTY_KEY, best: BEAT_QUEST_BEST_KEY, rank: BEAT_QUEST_RANK_KEY, ui: BEAT_QUEST_UI_KEY, weekly: BEAT_QUEST_WEEKLY_KEY, weapons: BEAT_QUEST_WEAPONS_KEY, wield: BEAT_QUEST_WIELD_KEY, wsub: BEAT_QUEST_WIELD_SUB_KEY, arms: BEAT_QUEST_ARMS_KEY, armWield: BEAT_QUEST_ARM_WIELD_KEY, combo: BEAT_QUEST_COMBO_KEY, farm: BEAT_QUEST_FARM_KEY, story: BEAT_QUEST_STORY_KEY });
// io … { get(key, 既定), set(key, 値) → 書けなければ false }。投げても「書けなかった」と読む
const beatQuestSaveOne = async (io, k, v) => { try { return (await io.set(k, v)) !== false; } catch (_) { return false; } };
const beatQuestSaveStill = async (io, k, old) => { try { return io.unchanged ? !!(await io.unchanged(k, old)) : JSON.stringify(await io.get(k, null)) === JSON.stringify(old); } catch (_) { return false; } };
// 袋の中身の形は、読む・書くのどちらも { gear:{ items, mats }, loadout, codex, bare, seal }(BEAT_QUEST_GEAR_BAG.apply に渡す形 + bare・seal)
//   bare … 防具の段の控えが読めない間に読んだ(袋から段が見えない) / seal … 段の品を書くたびに変わる袋の印。読んだ時と書く時でこれが変わっていたら、段を消さないよう書かずに断る
// 袋の品と素材を見分ける短い印 [ふつう, 段を外した形]。並びと項目の順は見ない
//   bare の時は、ふつうの印を持たない。どちらかが bare なら、段を外した形どうしで比べる
const beatQuestBagMark = (b) => {
  const c = (v) => (Array.isArray(v) ? v.map(c) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => [k, c(v[k])])) : v);
  const hash = (t) => { let x = 0xdeadbeef, y = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const n = t.charCodeAt(i); x = Math.imul(x ^ n, 2654435761); y = Math.imul(y ^ n, 1597334677); } return `${t.length.toString(36)}-${(x >>> 0).toString(36)}-${(y >>> 0).toString(36)}`; };
  return [b.bare ? null : b.gear.items, b.gear.items.map(beatGearArmorShell)].map((l) => l && hash(JSON.stringify(c([l.slice().sort((p, q) => (p.uid < q.uid ? -1 : 1)), b.gear.mats]))));
};
// 行き先と前の目印。段を外すと同じになる変更(上限を超えた強化など)は、3つ目に袋の印を持ち、段が見えない時はそれで見分ける
const beatQuestBagMarks = ({ prev, next }) => {
  const a = beatQuestBagMark(prev), b = beatQuestBagMark(next); return a[0] !== b[0] && a[1] === b[1] ? { prev: [...a, { is: prev.seal }], next: [...b, { not: prev.seal }] } : { prev: a, next: b };
};
const beatQuestBagIs = (b, mark) => {
  if (!b) return false; const m = beatQuestBagMark(b); if (m[0] && mark[0]) return m[0] === mark[0];
  return m[1] === mark[1] && (!mark[2] || ('is' in mark[2] ? b.seal === mark[2].is : b.seal !== mark[2].not));
};
// writes … [[キー, 新しい値, 前の値]] / bag … 装備の袋も書く時の { prev, next }(袋の中身まるごと)。全部書けたら true。書けなければ前の値へ戻して false
const beatQuestSaveKeys = async (writes, io, bag = null) => {
  if (!writes.length && !bag) return true;
  const mark = bag && beatQuestBagMarks(bag), still = !!mark && mark.prev[0] === mark.next[0] && mark.prev[1] === mark.next[1];
  if (!writes.length && still) return !!(await io.bag.write(bag.next)); // 着け方・図鑑だけ: 減る物も増える物もない
  if (writes.length === 1 && !bag) { if (await beatQuestSaveOne(io, writes[0][0], writes[0][1])) return true; if (!io.unchanged || !(await io.unchanged(writes[0][0], writes[0][2]))) await beatQuestSaveOne(io, writes[0][0], writes[0][2]); return false; }
  io.undo = null; // 前に残した控えは、新しい更新が始まったら使わない
  const tx = { v: bag ? 2 : 1, set: Object.fromEntries(writes.map(([k, v]) => [k, v])), ...(bag ? { bag: { mark: mark.next, loadout: bag.next.loadout, codex: bag.next.codex } } : {}) };
  // 「書けなかった」と返した分は、印が消せずに残っても、この起動の間は前の値へ戻す側で片づける(beatQuestSaveReplay)
  const keep = () => { io.undo = { tx: JSON.stringify(tx), rows: writes.map(([k, , old]) => [k, old]), bag: bag ? bag.prev : null, mark: mark && mark.prev }; };
  const drop = async () => { if (!(await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null))) keep(); return false; };
  if (!(await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, tx))) return drop();
  if (bag && !(await io.bag.write(bag.next))) {
    const now = await io.bag.read(); if (!now) { keep(); return false; } // 袋がどちらか分からない: 印を残し、次に読む時に決める
    if (!beatQuestBagIs(now, mark.next) || still) return drop(); // 袋は前のまま
    // 品と素材は書けている。着け方と図鑑も書く(段の控えが止まっている時は、控えの側が次に開いた時に書く)。書けなければ、印を残して戻す側へ
    if (!(await io.bag.write(bag.next)) && BEAT_QUEST_GEAR_BAG.armorState() !== 'broken') { keep(); return false; }
  }
  const done = [];
  for (const w of writes) {
    if (await beatQuestSaveOne(io, w[0], w[1])) { done.push(w); continue; }
    let back = true; for (const d of [...done, w]) back = ((await beatQuestSaveOne(io, d[0], d[2])) || (await beatQuestSaveStill(io, d[0], d[2]))) && back; // 書けなくても、中身が前の値のままなら戻っている
    if (back && bag) back = !!(await io.bag.write(bag.prev)) || beatQuestBagIs(await io.bag.read(), mark.prev); // 袋は、ほかの記録が全部戻ってから
    if (back) return drop();
    keep(); return false; // 戻しきれない: 印と控えを残し、次に読む時に、この起動の間なら前の値へ・開き直した後なら新しい値へそろえる(どちらでも片方だけにはならない)
  }
  await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
  return true;
};
// 使える印だけを返す(壊れた印・知らない版は null)
const beatQuestTxOf = (tx) => {
  const box = (v) => !!v && typeof v === 'object' && !Array.isArray(v); if (!box(tx) || !box(tx.set)) return null;
  return tx.v === 1 || (tx.v === 2 && box(tx.bag) && Array.isArray(tx.bag.mark) && tx.bag.mark.length >= 2 && box(tx.bag.loadout) && box(tx.bag.codex)) ? tx : null;
};
// 書き切れていない印が残っているか(壊れた印・知らない版は読み直しでも使わないので、数えない)
const beatQuestTxLeft = async (io) => { let tx = null; try { tx = io.strictGet ? await io.strictGet(BEAT_QUEST_TX_KEY) : await io.get(BEAT_QUEST_TX_KEY, null); } catch (_) { return true; /* 読めない時は、残っているかもしれないので書かせない */ } return !!beatQuestTxOf(tx); };
// 読む前に: 印が残っていれば(前の更新の途中で落ちた)、その中身を書き切ってから印を消す。知らないキーは書かない
const beatQuestSaveReplay = async (io) => {
  let tx = null; try { tx = beatQuestTxOf(await io.get(BEAT_QUEST_TX_KEY, null)); } catch (_) { return false; }
  if (!tx) return false;
  const bag = tx.v === 2 ? tx.bag : null; let now = bag && io.bag ? await io.bag.read() : null; if (bag && !now) return false; // 袋が読めなければ印は残す
  // この起動で「書けなかった」と返した分なら、前の値へ戻してから印を消す(開き直した時は控えが無いので、下で書き切る)
  if (io.undo && io.undo.tx === JSON.stringify(tx)) {
    for (const [k, old] of io.undo.rows) if (!(await beatQuestSaveOne(io, k, old))) return false;
    if (!bag || beatQuestBagIs(now, io.undo.mark) || (await io.bag.write(io.undo.bag))) {
      if (!(await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null))) return false;
      io.undo = null; return true;
    }
    now = await io.bag.read(); if (!now) return false; // 失敗した書き込みでも、品のキーが動いている事がある: 読み直してから決める
    if (BEAT_QUEST_GEAR_BAG.armorState() !== 'broken' && !io.undo.bag.bare) return false; // 袋が書けない: 印を残して、次にもう一度
    io.undo = null; // 段の控えが止まっていて袋を戻せない: 保存を止め続けないよう、今の袋に合う側へ下でそろえる
  }
  if (bag && !beatQuestBagIs(now, bag.mark)) return beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null); // 袋を書く前に落ちた: 何も始まっていないので印だけ捨てる
  if (bag && BEAT_QUEST_GEAR_BAG.armorState() !== 'broken' && !(await io.bag.write({ gear: now.gear, loadout: bag.loadout, codex: bag.codex, bare: false }))) return false; // 品と素材は入っている。着け方と図鑑の残りを書く(書けなければ印は残す。段の控えが読めない間は袋を書かず、控えの側に任せる)
  const allowed = new Set(Object.values(BEAT_QUEST_SAVE_KEYS));
  for (const [k, v] of Object.entries(tx.set)) if (allowed.has(k) && !(await beatQuestSaveOne(io, k, v))) return false; // 書けなければ印は残す
  await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
  return true;
};

// 酒場の入れ替えだけの「元へ戻す」控え。既存の遠征・点・装備袋の印とは分ける。
const BEAT_QUEST_TAVERN_TX_KEY = 'mh_beat_quest_tavern_tx_v2';
const BEAT_QUEST_TAVERN_TX_FIELDS = Object.freeze(['tavern', 'party', 'wield', 'wsub']);
const beatQuestTavernTxKeys = () => BEAT_QUEST_TAVERN_TX_FIELDS.map(f => BEAT_QUEST_SAVE_KEYS[f]);
// 欠けていて直しながら読む時・使えずに作り直す時は、元の中身を控えに写す(足すだけ・最初の1つだけ)。writes … [[キー, 読めた値, そのまま使えるか]]
const beatQuestKeepBroken = async (rows) => { for (const [k, raw, fine] of rows) if (!fine && typeof stashCorruptStoreValue === 'function') stashCorruptStoreValue(k, JSON.stringify(raw)); };
// 記録の字が使えず、はじめからになる物(名前は知らせの文に出す)。[項目, 文に出す名前, 使える形か]
const BEAT_QUEST_RESET_ROWS = [['story', '物語の進み具合', (v) => Array.isArray(v.cleared)], ['starter', '最初の相棒', (v) => !!beatQuestNormalizeStarter(v)], ['party', 'モンスターの経験値', (v) => Array.isArray(v.members) || !!(v.bank && typeof v.bank === 'object')]];
const beatQuestStoredRaw = async (key) => window.storage ? (await window.storage.get(key,false))?.value : window.localStorage.getItem(key);
// 修行の回数を読む。取れない時は unreadable(0回・書かない)。取れたのに中身が使えない時は、今日の分は終わった事にして続け(broken)、次に何かを書く時にこの形で書き直す
const beatQuestTrainDailyRead = async (key) => {
  let text = null, v = null; try { text = await beatQuestStoredRaw(key); } catch (_) { return { rec: { unreadable: true }, broken: false }; }
  try { v = text == null ? null : JSON.parse(text); } catch (_) { v = undefined; }
  const rec = beatQuestTrainDailyOf(v);
  return rec || v === null ? { rec, broken: false } : { rec: { day: beatQuestTrainDayKey(Date.now()), used: BEAT_QUEST_TRAIN_DAILY_MAX }, broken: true };
};
// 入り口だけ: 取得そのものの失敗は再読込を出す。取得済みの破損は退避し、以前と同じ控え・既定値を使う。
// 酒場の印や入れ替え後の照合には使わない(壊れた記録を「無い」と見なさない)。
const beatQuestEntryGet = async (key) => {
  const raw = await beatQuestStoredRaw(key);
  if (raw == null) return null;
  try { return parseStoredOrStash(key, raw); }
  catch (_) { return storeGet(key, null); }
};
// 失敗した書き込みをメモリから読み戻しても、端末に保存できた証拠にはしない。
const beatQuestTavernStorage = {
  async get(key) {
    const raw = await beatQuestStoredRaw(key);
    return raw == null ? null : JSON.parse(raw);
  },
  async set(key, value) {
    if (isStorageWriteBlocked()) return false;
    const raw = JSON.stringify(value);
    if (window.storage) await window.storage.set(key, raw, false);
    else window.localStorage.setItem(key, raw);
    return true;
  },
};
const beatQuestTavernTxValid = (tx) => {
  const record = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!record(tx) || tx.v !== 1 || Object.keys(tx).length !== 3 || !record(tx.before) || !record(tx.after)) return false;
  const keys = Object.keys(tx.before);
  if (!keys.includes(BEAT_QUEST_PARTY_KEY) || keys.length !== Object.keys(tx.after).length ||
      keys.some(k => !beatQuestTavernTxKeys().includes(k) || !Object.hasOwn(tx.after,k))) return false;
  try {
    if (!beatQuestTavernPartyReadable(tx.before[BEAT_QUEST_PARTY_KEY]) || !beatQuestTavernPartyReadable(tx.after[BEAT_QUEST_PARTY_KEY])) return false;
    for (const row of [tx.before,tx.after]) {
      if (Object.hasOwn(row,BEAT_QUEST_TAVERN_KEY)) beatQuestTavernParse(row[BEAT_QUEST_TAVERN_KEY]);
      if (Object.hasOwn(row,BEAT_QUEST_WIELD_KEY) && row[BEAT_QUEST_WIELD_KEY] !== null &&
          (!record(row[BEAT_QUEST_WIELD_KEY]) || Object.values(row[BEAT_QUEST_WIELD_KEY]).some(v => typeof v !== 'string'))) return false;
      if (Object.hasOwn(row,BEAT_QUEST_WIELD_SUB_KEY) && row[BEAT_QUEST_WIELD_SUB_KEY] !== null &&
          (!record(row[BEAT_QUEST_WIELD_SUB_KEY]) || Object.values(row[BEAT_QUEST_WIELD_SUB_KEY]).some(v => !Array.isArray(v) || v.some(x => !record(x) || Object.keys(x).length !== 2 || typeof x.u !== 'string' || !['n','u'].includes(x.s))))) return false;
    }
    return true;
  } catch (_) { return false; }
};
const beatQuestTavernWriteProof = async (io, key, value) => {
  // 例外のあとでも、端末に届いていたかはメモリではなく端末の値で決める。
  try { await io.set(key, value); } catch (_) { /* 書き込み後の異常も読み戻す */ }
  return beatQuestTavernSame(await io.get(key),value);
};
const beatQuestTavernRowsMatch = async (io, keys, value) => {
  for (const key of keys) if (!beatQuestTavernSame(await io.get(key),value[key])) return false;
  return true;
};
const beatQuestTavernClear = async (io, tx, values) => {
  const keys = Object.keys(values);
  if (!(await beatQuestTavernRowsMatch(io,keys,values)) || !beatQuestTavernSame(await io.get(BEAT_QUEST_TAVERN_TX_KEY),tx) ||
      !(await beatQuestTavernWriteProof(io,BEAT_QUEST_TAVERN_TX_KEY,null))) return false;
  // 確定・復旧のどちらでも、途中の値ではなく全件の確認後にだけメモリの控えを揃える。
  if (io === beatQuestTavernStorage) for (const k of keys) _memStore[k] = values[k];
  return true;
};
const beatQuestTavernRestore = async (io, tx) => {
  if (!beatQuestTavernTxValid(tx) || !beatQuestTavernSame(await io.get(BEAT_QUEST_TAVERN_TX_KEY),tx) ||
      (await io.get(BEAT_QUEST_TX_KEY)) !== null) return false;
  const keys = Object.keys(tx.before), isKnown = (k,v) => beatQuestTavernSame(v,tx.before[k]) || beatQuestTavernSame(v,tx.after[k]);
  // 前・後のどちらでもない(別画面から変更した等)場合、どの記録にも書き戻さない。
  for (const k of keys) if (!isKnown(k,await io.get(k))) return false;
  for (const k of keys) {
    if (!beatQuestTavernSame(await io.get(BEAT_QUEST_TAVERN_TX_KEY),tx)) return false;
    const cur = await io.get(k);
    if (!isKnown(k,cur) || (!beatQuestTavernSame(cur,tx.before[k]) && !(await beatQuestTavernWriteProof(io,k,tx.before[k])))) return false;
  }
  return beatQuestTavernClear(io,tx,tx.before);
};
// 入れ替えを押したのに保存できなかった・途中で閉じた → 確定をやり直さず、押す前の値に戻す。
const beatQuestTavernSave = async (io, writes, raw) => {
  const keys = writes.map(([k])=>k);
  const tx = {v:1,before:Object.fromEntries(keys.map(k=>[k,raw[k]])),after:Object.fromEntries(writes)};
  try {
    if ((await io.get(BEAT_QUEST_TAVERN_TX_KEY)) !== null) return 'pending';
    if ((await io.get(BEAT_QUEST_TX_KEY)) !== null || !beatQuestTavernTxValid(tx) || !(await beatQuestTavernRowsMatch(io,keys,tx.before))) return 'rejected';
    if (!(await beatQuestTavernWriteProof(io,BEAT_QUEST_TAVERN_TX_KEY,tx))) return (await io.get(BEAT_QUEST_TAVERN_TX_KEY)) === null ? 'rejected' : 'pending';
    for (const k of keys) {
      if (!beatQuestTavernSame(await io.get(BEAT_QUEST_TAVERN_TX_KEY),tx)) return 'pending';
      if (!beatQuestTavernSame(await io.get(k),tx.before[k]) || !(await beatQuestTavernWriteProof(io,k,tx.after[k]))) {
        return await beatQuestTavernRestore(io,tx) ? 'rejected' : 'pending';
      }
    }
    // 全部書いてから印を消す。印が残れば、次に開くときに元へ戻す。
    if (await beatQuestTavernClear(io,tx,tx.after)) return 'saved';
    return await beatQuestTavernRestore(io,tx) ? 'rejected' : 'pending';
  } catch (_) { return 'pending'; }
};

// 防具の段の控え(mh_beat_quest_bag_armor_v2)が読めない時の知らせ(ビートクエストの装備の画面と結果の画面)
const BEAT_QUEST_ARMOR_BROKEN_NOTE = '防具の記録が読めませんでした。ほかの記録は守られています。';
// 入口(RhythmBeatHubScreen)から開くときの行き先: 'map' … 物語の地図を開いた状態 / 'boss' … 今週のボス(クエストの画面のまま)。開いたら消す
const BEAT_QUEST_OPEN_AT = { v: '' };
const beatQuestStoryNormalize = (raw) => {
  const nums = (a) => [...new Set((Array.isArray(a) ? a : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= BEAT_QUEST_STORY_NO_MAX))].sort((x, y) => x - y);
  const o = raw && typeof raw === 'object' ? raw : {};
  return { v: 1, started: nums(o.started), cleared: nums(o.cleared) };
};
// 話の番号の上限(通し番号)。最終話は第120話(第12章)。前は 99 で切っていて、第100話から先の「見た」「勝った」が残らなかった(コーデックス3が発見・12/19)。
//   キーも形も変えない(1〜99 の記録はそのまま読める)。先の章を足しても足りるよう、最終話より広く取る
const BEAT_QUEST_STORY_NO_MAX = 999;
const beatQuestStoryWith = (p, field, no) => beatQuestStoryNormalize({ ...p, [field]: [...p[field], no] });
// ゲームを2つ開いていても、読んでから書き終わるまでを1つずつ進める(ブラウザの鍵)。鍵の無い古い端末では、書く直前の見比べだけで守る
//   もう1つの窓が鍵を持ったまま眠っている時は、待ち続けずにやめる(呼ぶ側は「書けなかった」「読めなかった」にする)
//   鍵を取っても、前の窓の書き込みが届くのは少し遅れる。25-storage.jsx の mhTurnRun で、届いたのを確かめてから読む(待つのは最長2秒・IndexedDB の無い端末では待たない)
const BEAT_QUEST_LOCK_WAIT_MS = 5000;
const beatQuestAlone = (fn) => {
  const locks = typeof navigator !== 'undefined' && navigator ? navigator.locks : null;
  if (!locks || typeof locks.request !== 'function' || typeof AbortController !== 'function') return fn();
  // 鍵の頼みそのものを断る端末では、鍵の無い端末と同じ道で進む(もう始まっていた時と、待ちきれずにやめた時は、やり直さない)
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), BEAT_QUEST_LOCK_WAIT_MS); let ran = false;
  const run = () => { ran = true; clearTimeout(timer); return typeof mhTurnRun === 'function' && typeof window !== 'undefined' && window.indexedDB && !isStorageWriteBlocked() ? mhTurnRun('beat-quest-save', fn) : fn(); };
  return new Promise((ok) => ok(locks.request('beat-quest-save', { signal: stop.signal }, run))).catch((err) => { if (ran || stop.signal.aborted) throw err; ran = true; return fn(); }).finally(() => clearTimeout(timer));
};
// ── 保存の窓口(読み書きは1本の列に並べる) ──
// 保存済みの値だけを読む。共通の storeGet は読み取り失敗時にメモリの前回値を返すため、
// 壊れた現物を前回値で上書きしないよう、装備変更直前も同じ場所から確かめる。
// null は未作成、undefined は破損・読取不能。読むだけで作ったり消したりしない。
const beatQuestReadStoryEquipRaw = async (key) => {
  try {
    if (typeof window === 'undefined') return undefined;
    if (window.storage) {
      const r = await window.storage.get(key);
      if (r && r.value != null) return JSON.parse(r.value) ?? undefined;
    }
    if (!window.localStorage) return window.storage ? null : undefined;
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) ?? undefined);
  } catch (_) { return undefined; }
};
const BEAT_QUEST_STORE = (() => {
  let state = { storyEquipRaw: undefined, entryRead: 'reading', trainDaily: null, trainBroken: false, reset: null, tavern: null, tavernBroken: false, tavernPending: false, starter: null, party: beatQuestNormalizeParty(null), best: beatQuestNormalizeBest(null), story: beatQuestStoryNormalize(null), storyOk: false, rank: beatQuestNormalizeRank(null), gear: { items: [] }, loadout: {}, ui: beatQuestNormalizeUi(null), codex: beatQuestNormalizeCodex(null), mats: beatQuestNormalizeMats(null), weekly: null, forge: null, last: null, battle: null, ...beatQuestWeaponState(null, null, null, null), ...beatQuestArmState(null, null, null), ...beatQuestFarmState(null) };
  let loaded = false, tavernReload = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (_) { /* 画面側の失敗で保存を止めない */ } });
  const io = { get: (k, d) => storeGet(k, d), set: (k, v) => storeSet(k, v),
    // 装備の袋をまるごと読む・書く。書けなければ null
    bag: typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? { read: async () => { const c = await BEAT_QUEST_GEAR_BAG.ready(); return c ? { gear: { items: c.gear.items, mats: c.mats }, loadout: c.loadout, codex: c.codex, bare: BEAT_QUEST_GEAR_BAG.armorView().blind, seal: BEAT_QUEST_GEAR_BAG.armorView().seal } : null; }, write: (next) => BEAT_QUEST_GEAR_BAG.apply(() => (BEAT_QUEST_GEAR_BAG.armorView().blind === !!next.bare ? next : null)) } : null,
    // 初回が書けず現物に何も無ければ、null を書いて「まだ無い」記録を作らない。
    // 「無い」と「読めない」を分ける。文字そのものが取れない時だけ投げ、取れたのに中身が壊れている印は「無い」と読む(使えない印のために保存を止めない)
    strictGet: async (k) => { const raw = await beatQuestStoredRaw(k); if (raw === null || raw === undefined) return null; try { return JSON.parse(raw); } catch (_) { return null; } },
    unchanged: async (k, old) => k === BEAT_QUEST_STORY_EQUIP_KEY && old === null && (await beatQuestReadStoryEquipRaw(k)) === null };
  let common = null; // まとめた形のときの、装備の見え方(書き戻しの元)。null なら今のキーのまま
  const GC_FIELDS = ['gear', 'loadout', 'codex', 'mats'];
  if (typeof BEAT_QUEST_GEAR_BAG !== 'undefined') BEAT_QUEST_GEAR_BAG.subscribe((c) => { if (!common || !loaded) return; const v = beatGearQuestView(c); common = v; state = { ...state, ...v }; emit(); });
  // 未確定の入れ替えがあるときは、途中の編成を画面へ出さず、先に戻す。
  const checkTavern = async () => {
    try {
      const tx = await beatQuestTavernStorage.get(BEAT_QUEST_TAVERN_TX_KEY);
      if (tx !== null) {
        tavernReload = true;
        if (!(await beatQuestTavernRestore(beatQuestTavernStorage,tx))) throw new Error('酒場の記録を確認できません');
      }
      return tavernReload || state.tavernPending;
    } catch (err) {
      if (!state.tavernPending) { state = { ...state, tavernPending: true }; emit(); }
      throw err;
    }
  };
  // ゲームを2つ開いた時: 最後に読み書きした中身と端末の中身がちがえば、よその窓が書いている。古い中身で上書きしないよう、更新の前に読み直す
  //   いま読めないキー(undefined)と、消えているだけのキー(null)は、よそで進んだと数えない。前に読めなかったキーが読めるようになった時は読み直す
  let seen = null;
  const seenKeys = [...Object.values(BEAT_QUEST_SAVE_KEYS), ...(typeof BEAT_QUEST_GEAR_BAG_KEYS === 'object' ? Object.values(BEAT_QUEST_GEAR_BAG_KEYS) : [])];
  const look = () => Promise.all(seenKeys.map((k) => beatQuestStoredRaw(k).then((v) => (v === undefined ? null : v), () => undefined)));
  const otherAhead = async () => { if (!seen) return false; const now = await look(); return now.some((v, i) => v !== undefined && v !== null && v !== seen[i]); };
  // これから書くキーが、今ちゃんと読めて、最後に読み書きした中身のままか。ちがえば書かずに断る(次の更新で読み直す)
  const canWrite = async (keys) => (await Promise.all(keys.map((k) => beatQuestStoredRaw(k).then((v) => v === undefined || v === null || !seen || !seenKeys.includes(k) || v === seen[seenKeys.indexOf(k)], () => false)))).every(Boolean);
  // はじめからになる記録を見つけて、知らせに積む。元の字は控えに写してから(写せていなければ「読めなかった」で止め、何も書かない)
  const resetTold = new Set(); let resetNow = [];
  const resetFind = async (vals) => {
    const names = new Set(state.reset ? state.reset.names : []); let kept = !state.reset || state.reset.kept;
    for (const [f, name, fine] of BEAT_QUEST_RESET_ROWS) {
      const k = BEAT_QUEST_SAVE_KEYS[f], v = vals[f], text = await beatQuestStoredRaw(k);
      if (text === null || text === undefined || text === 'null' || (v && typeof v === 'object' && fine(v)) || resetTold.has(k + text)) continue;
      if (typeof stashCorruptStoreValue === 'function') stashCorruptStoreValue(k, text);
      const box = typeof CORRUPT_STORE_PREFIX === 'string' && window.localStorage ? window.localStorage.getItem(`${CORRUPT_STORE_PREFIX}${k}_v1`) : undefined;
      if (box === null) throw new Error('控えに写せない');
      if (box === undefined) kept = false;
      names.add(name); resetNow.push(k + text);
    }
    return names.size ? { names: [...names], kept } : null;
  };
  const readAll = async () => {
    const tavernRecovered = await checkTavern();
    // 印を消せても、編成と名簿を読み直せるまでは既定の隊を画面に出さない。
    if (tavernRecovered && !state.tavernPending) { state = { ...state, tavernPending: true }; emit(); }
    if (io.bag) await BEAT_QUEST_GEAR_BAG.ready(); // 防具の段の控えの書きかけを、先に落ち着かせる(まとめ書きの印は、その後の袋と比べる)
    await beatQuestSaveReplay(io);
    seen = await look(); // 読む前に控える(読んでいる間によその窓が書いても、次の更新で気づく)
    let tavern=null,tavernBroken=false;
    try { tavern=beatQuestTavernParse(await (tavernRecovered ? beatQuestTavernStorage.get(BEAT_QUEST_TAVERN_KEY) : beatGearArmorStrictGet(BEAT_QUEST_TAVERN_KEY))); }
    catch (err) { if (tavernRecovered) throw err; tavernBroken=true; }
    // 前の装備のキー(mh_beat_quest_gear_v1・_loadout_v1・_gear_book_v1・_mats_v1)は読まない(装備は専用の袋・12/17)
    const [storyEquipRaw, train, partyRead, best, uiRaw, rankRaw, weeklyRaw] = await Promise.all([
      beatQuestReadStoryEquipRaw(BEAT_QUEST_STORY_EQUIP_KEY),
      beatQuestTrainDailyRead(BEAT_QUEST_TRAIN_DAILY_KEY),
      tavernRecovered ? null : beatQuestEntryGet(BEAT_QUEST_PARTY_KEY), // 戻した直後は下で酒場の読み方で読み直す
      storeGet(BEAT_QUEST_BEST_KEY, null).catch(() => null),
      storeGet(BEAT_QUEST_UI_KEY, null).catch(() => null),
      storeGet(BEAT_QUEST_RANK_KEY, null).catch(() => null),
      // 週ごとの覚醒の素材の数。読めなかった時は「壊れている」と同じ扱い(受け取り済み側)にするため、null ではなく印を置く
      storeGet(BEAT_QUEST_WEEKLY_KEY, null).catch(() => ({ unreadable: true })),
    ]);
    // 最初の相棒(新しいキー・12/14)。無い・壊れている時は null(= 第1話の相棒選びから)
    const starterRaw = await beatQuestEntryGet(BEAT_QUEST_STARTER_KEY), starter = beatQuestNormalizeStarter(starterRaw);
    // 物語の進み具合。読めない時は storyOk を下ろし、書かない(前の記録を空で上書きしない)
    let storyOk = true; const storyRaw = await beatQuestEntryGet(BEAT_QUEST_STORY_KEY).catch(() => { storyOk = false; return null; }), story = beatQuestStoryNormalize(storyRaw);
    // 専用武器・持ち方・サブ武器(段3から書く)。読めない・形が違う時は wok を下ろし、この3つは書かない(既定値で上書きしない)
    //   storeGet は読めない時も既定値を返すので、共通の装備と同じ beatGearStrictGet(無い時だけ既定値・読めない時は投げる)で読む(ミハリ 12/14)
    let wReadOk = true; const wFail = () => { wReadOk = false; return null; };
    const [wRaw, wieldRaw, subRaw] = await Promise.all([beatGearStrictGet(BEAT_QUEST_WEAPONS_KEY, null).catch(wFail), beatGearStrictGet(BEAT_QUEST_WIELD_KEY, null).catch(wFail), beatGearStrictGet(BEAT_QUEST_WIELD_SUB_KEY, null).catch(wFail)]);
    const [partyRaw, wield, sub] = tavernRecovered ? await Promise.all([BEAT_QUEST_PARTY_KEY, BEAT_QUEST_WIELD_KEY, BEAT_QUEST_WIELD_SUB_KEY].map(k=>beatQuestTavernStorage.get(k))) : [partyRead, wieldRaw, subRaw];
    const party = beatQuestPartyMend(partyRaw, starter); // 隊の並びの欠けた所を、相棒と仲間で埋める(経験値はしまい場所から)
    await beatQuestKeepBroken([[BEAT_QUEST_PARTY_KEY, partyRaw, partyRaw == null || party === partyRaw], [BEAT_QUEST_STARTER_KEY, starterRaw, starterRaw == null || !!starter], [BEAT_QUEST_STORY_KEY, storyRaw, storyRaw == null || ['started', 'cleared'].every((f) => Array.isArray(storyRaw[f]) && storyRaw[f].length === story[f].length)]]);
    const reset = await resetFind({ story: storyRaw, starter: starterRaw, party: partyRaw });
    // 新しい武器・持ち方・合体技の覚え書き(12/24・新しいキー3つ)。読めない時は armOk を下ろす / 覚え書きは locked。どちらも書かない。前の3つとは別々に見る(片方が読めなくても、もう片方は使える)
    //   beatGearStrictGet は壊れた JSON を「まだ無い」と読むので使わない(上書きしてしまう)。壊れた時も投げる beatGearArmorStrictGet で読む
    let armReadOk = true, comboReadOk = true;
    const [armsRaw, armWieldRaw, comboRaw] = await Promise.all([beatGearArmorStrictGet(BEAT_QUEST_ARMS_KEY).catch(() => { armReadOk = false; return null; }), beatGearArmorStrictGet(BEAT_QUEST_ARM_WIELD_KEY).catch(() => { armReadOk = false; return null; }), beatGearArmorStrictGet(BEAT_QUEST_COMBO_KEY).catch(() => { comboReadOk = false; return null; })]);
    const ast = beatQuestArmState(armsRaw, armWieldRaw, comboRaw, armReadOk, comboReadOk);
    ast.armWield = beatQuestArmWieldFit(ast.armWield, ast.arms, beatQuestNormalizeParty(party).members); // 使えなくなった組は枠から外れて持ち物へ戻る(武器は消えない・ここでは書かない)
    let farmReadOk = true, farmBroken = false; const farmRaw = await beatGearArmorStrictGet(BEAT_QUEST_FARM_KEY).catch(async () => { farmReadOk = false; farmBroken = typeof (await beatQuestStoredRaw(BEAT_QUEST_FARM_KEY).catch(() => undefined)) === 'string'; return null; }); // 字は取れるのに読めない = 壊れている
    const fst = beatQuestFarmState(farmRaw, farmReadOk, farmBroken);
    const wst = beatQuestWeaponState(wRaw, wield, sub, beatQuestNormalizeParty(party), wReadOk);
    // 装備・付け方・図鑑・素材はビートクエスト専用の袋から読む(共通の袋 mh_gear_common_* と前のキーは読まない・12/17 社長「ビークエでは使わせない」)
    const gc = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? await BEAT_QUEST_GEAR_BAG.ready() : null;
    if (gc) { const v = beatGearQuestView(gc); common = v; tavernReload = false; return { storyEquipRaw, entryRead: 'ready', trainDaily: train.rec, trainBroken: train.broken, reset, tavern, tavernBroken, tavernPending: false, starter, story, storyOk, party: beatQuestNormalizeParty(party), best: beatQuestNormalizeBest(best), rank: beatQuestNormalizeRank(rankRaw), ...v, ui: beatQuestNormalizeUi(uiRaw), weekly: weeklyRaw, forge: state.forge, last: state.last, battle: state.battle, ...wst, ...ast, ...fst }; }
    // 専用の袋が読めない時は「読めた」ことにしない(前のキーの装備へ戻らない・既定値で上書きしない)
    throw new Error('beat quest bag unreadable');
  };
  // 入口の読込状態はこの起動だけのもの。印を知らない間は画面にも自動開始にも仮の3体を渡さない。
  const refresh = async () => {
    if (state.entryRead === 'failed') { state = { ...state, entryRead:'reading' }; emit(); }
    try { state = await readAll(); loaded = true; } catch (err) { loaded = false; state = { ...state, entryRead:'failed' }; throw err; }
    finally { emit(); }
  };
  return {
    get: () => state,
    // はじめからになる知らせを読んだ。同じ字を読み直しても、この起動の間は出さない
    resetSeen() { resetNow.forEach((x) => resetTold.add(x)); resetNow = []; state = { ...state, reset: null }; emit(); },
    equipStory(key, slot, uid, expectedOwner = '') {
      // 中身を見る前に止まった(記録・酒場の印が読めない)時は「読めない」。見た後に書けなければ「保存できない」
      let rejected = { ok: false, reason: 'read' };
      return this.update((snapshot, bag) => {
        rejected = { ok: false, reason: 'save' };
        const current = beatQuestStoryEquipRead(snapshot.storyEquipRaw, bag);
        if (!current.ok) { rejected = { ok: false, reason: 'read' }; return null; }
        const draft = beatQuestStoryEquipChange(current, bag, key, slot, uid, false);
        // 他の子から移すのは、確認した相手と保存直前の相手が同じ時だけ。
        const next = draft.reason === 'move' && draft.owner === expectedOwner
          ? beatQuestStoryEquipChange(current, bag, key, slot, uid, true) : draft;
        if (!next.ok) { rejected = next; return null; }
        return { storyEquipRaw: next.record };
      }, true).then((ok) => ok ? { ok: true } : rejected);
    },
    // 読めなかった時は「読めた」ことにしない(既定のままの状態を保存へ書かない)。次の load・update でもう一度読む
    load() {
      chain = chain.then(() => beatQuestAlone(refresh)).catch(() => { if (state.entryRead === 'reading') { state = { ...state, entryRead: 'failed' }; emit(); } }); // 鍵を取れなかった時も「読めなかった」を出す
      // 送れなかったランキングの記録を、開いたときに一度だけ送り直す(指摘9・裏で・待たない)
      chain.then(() => { if (typeof beatQuestRankRetryOnce === 'function') void beatQuestRankRetryOnce(); });
      return chain;
    },
    // fn(いまの状態) → { party?, best?, last? }(書き換える物だけ)。返すのは、確定できたら true・何もしなかった/書けなかったら false
    //   保存に書けなかった更新は、画面の状態にも入れない(装備だけ消えてかけらが増えない、を作らない)。1つの失敗で後ろの更新を止めない
    update(fn, opt = false) {
      // opt … true なら物語の装備の付け替え(同じ列で持ち物を確かめる)・{ tavern: true } なら酒場の入れ替え
      const tavern = !!(opt && opt.tavern), readStoryEquip = opt === true;
      chain = chain.then(() => beatQuestAlone(async () => {
        // 読めていない時は読み直す(読めなければ列の catch で false・「読めた」にしない)。読めた後も酒場の入れ替えの途中の印があれば読み直す
        const wasLoaded = loaded;
        if (!loaded) { state = await readAll(); loaded = true; } else if (await checkTavern() || await otherAhead()) await refresh();
        // 前のまとめ書きの印が残ったまま次を書くと、開き直した時に古い印の中身で上書きされる。先に片づけて読み直し、片づかなければ書かない
        if (await beatQuestTxLeft(io)) { await refresh(); if (await beatQuestTxLeft(io)) return false; }
        if (!wasLoaded) emit();
        const raw = tavern ? Object.fromEntries(await Promise.all(beatQuestTavernTxKeys().map(async k => [k,await beatQuestTavernStorage.get(k)]))) : null;
        // 付け替えの時だけ、同じ保存の列で持ち物と現在の付け方を確かめる。
        const bag = readStoryEquip ? await BEAT_QUEST_GEAR_BAG.ready() : null;
        const before = readStoryEquip ? { ...state, storyEquipRaw: await beatQuestReadStoryEquipRaw(BEAT_QUEST_STORY_EQUIP_KEY) } : state;
        let patch = tavern ? await fn(before,raw) : fn(before, bag);
        if (!patch) return false;
        if (!tavern && state.trainBroken) patch = { trainDaily: state.trainDaily, ...patch, trainBroken: false };
        if (tavern && Object.keys(patch).some(f => !BEAT_QUEST_TAVERN_TX_FIELDS.includes(f))) return false;
        if ('storyEquipRaw' in patch && (!readStoryEquip || !beatQuestStoryEquipRead(before.storyEquipRaw, bag).ok || !beatQuestStoryEquipShapeOk(patch.storyEquipRaw))) return false;
        // 武器の3つは、読めた時だけ書く(wok)。袋を書く前に見る(先に袋を書いてから断ると、袋だけ変わる)
        if (!state.wok && ['weapons', 'wield', 'wsub'].some((f) => f in patch)) { emit(); return false; }
        // 新しい武器と持ち方は armOk の時だけ・合体技の覚え書きは読めた時(locked でない)だけ書く
        if (!state.storyOk && 'story' in patch) { emit(); return false; } // 物語の進み具合も、読めた時だけ書く
        if (!state.farmOk && 'farm' in patch) { emit(); return false; } // 周回の記録も、読めた時だけ書く
        if ((!state.armOk && ('arms' in patch || 'armWield' in patch)) || ('combo' in patch && (state.combo.locked || !beatQuestComboForSave(patch.combo)))) { emit(); return false; }
        // まとめた形: 装備の4つは袋へ、残りは今のキーへ。どちらも beatQuestSaveKeys が1つの印でまとめて書く
        if (!common && GC_FIELDS.some((f) => f in patch)) { emit(); return false; } // 袋が読めていない: 装備は書かない
        const gcPatch = common ? Object.fromEntries(GC_FIELDS.filter((f) => f in patch).map((f) => [f, patch[f]])) : null;
        const gcBefore = common;
        // 袋を減らす更新は、旧枠だけでなく物語用の装備も守る。読めない時は安全側で止める。
        if (gcPatch?.gear?.items) {
          const savedBag = BEAT_QUEST_GEAR_BAG.get();
          const left = new Set(gcPatch.gear.items.map((it) => it.uid));
          const removed = state.gear.items.filter((it) => !left.has(it.uid));
          if (removed.length) {
            const raw = await beatQuestReadStoryEquipRaw(BEAT_QUEST_STORY_EQUIP_KEY), story = beatQuestStoryEquipRead(raw, savedBag);
            if (!story.ok || removed.some((it) => Object.values(story.record.members).some((row) => row.armor === it.uid || row.acc.includes(it.uid)))) { emit(); return false; }
          }
        }
        let bagMove = null;
        if (gcPatch && Object.keys(gcPatch).length) {
          const prev = await io.bag.read(), next = prev && beatGearQuestApply(BEAT_QUEST_GEAR_BAG.get(), gcBefore, gcPatch); // 書く直前に読み直す
          if (!next) { emit(); return false; }
          bagMove = { prev, next: { ...next, bare: prev.bare } };
        }
        // 武器は今は読めない物(wkeep)を後ろへ戻して書く
        const saveVal = (f, v, arms = before.arms) => (f === 'weapons' ? beatQuestWeaponsForSave(v, state.wkeep) : f === 'arms' ? beatQuestArmsForSave(v) : f === 'farm' ? beatQuestFarmForSave(v) : f === 'armWield' ? beatQuestArmWieldForSave(v, state.armWieldRaw, arms) : v);
        const writes = Object.entries(BEAT_QUEST_SAVE_KEYS).filter(([f]) => f in patch && !(gcPatch && f in gcPatch)).map(([f, k]) => [k, saveVal(f, patch[f], patch.arms || before.arms), saveVal(f, before[f])]);
        if (!tavern && !(await canWrite(writes.map(([k]) => k)))) { emit(); return false; }
        if (tavern) {
          const outcome = await beatQuestTavernSave(beatQuestTavernStorage,writes,raw);
          if (outcome !== 'saved') {
            if (outcome === 'pending') state = { ...state, tavernPending: true };
            emit(); return false;
          }
        } else if (!(await beatQuestSaveKeys(writes, io, bagMove))) { emit(); return false; }
        state = { ...state, ...patch };
        if ('armWield' in patch) state = { ...state, armWieldRaw: saveVal('armWield', patch.armWield, state.arms) };
        if ('party' in patch) state = { ...state, armWield: beatQuestArmWieldFit(state.armWield, state.arms, state.party.members) }; // 酒場で入った隊員も、使えない組は枠から外す(読み込みの時と同じ・ここでは書かない)
        if (gcPatch && Object.keys(gcPatch).length && BEAT_QUEST_GEAR_BAG.get()) { const v = beatGearQuestView(BEAT_QUEST_GEAR_BAG.get()); common = v; state = { ...state, ...v }; }
        seen = await look();
        emit();
        return true;
      })).catch(() => false);
      return chain;
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
// 演奏から戻る時は、画面を替える前に記録を読み終える。替えてから読むと、演奏と戦いの間に「記録を読み込んでいます」の画面が一瞬はさまる(2026-12-27)。
//   読むのは今までと同じ1回で、順番も同じ(演奏の成績を書いた後)。読めなかった時・長くかかる時は、今までどおり画面を替えて、読み込み中か読めなかった知らせを出す
const BEAT_QUEST_RETURN = { ready: 0, busy: false }, BEAT_QUEST_RETURN_WAIT_MS = 2500;
const beatQuestPlayReturn = (go) => {
  if (BEAT_QUEST_RETURN.busy) return; // 戻るのを待つ間に、もう一度押された
  BEAT_QUEST_RETURN.busy = true;
  let done = false;
  const once = (read) => {
    if (done) return;
    done = true; clearTimeout(timer); BEAT_QUEST_RETURN.busy = false;
    BEAT_QUEST_RETURN.ready = read && BEAT_QUEST_STORE.get().entryRead === 'ready' ? Date.now() : 0;
    go();
  };
  const timer = setTimeout(() => once(false), BEAT_QUEST_RETURN_WAIT_MS);
  BEAT_QUEST_STORE.load().then(() => once(true), () => once(false));
};
// 戻った画面が開く時に1回だけ使える。時間がたった物は使わない
const beatQuestReturnTake = () => { const at = BEAT_QUEST_RETURN.ready; BEAT_QUEST_RETURN.ready = 0; return at > 0 && Math.abs(Date.now() - at) < 5000; };
const useBeatQuestStore = (verifyEntry = false, fromPlay = false) => {
  const [s, setS] = React.useState(BEAT_QUEST_STORE.get);
  const [entryChecked, setEntryChecked] = React.useState(() => fromPlay && beatQuestReturnTake());
  const readNow = React.useRef(entryChecked); // 画面を替える直前に読み終えている
  React.useEffect(() => {
    let alive = true;
    const off = BEAT_QUEST_STORE.subscribe(setS);
    if (readNow.current) { readNow.current = false; setS(BEAT_QUEST_STORE.get()); return () => { alive = false; off(); }; }
    const read = BEAT_QUEST_STORE.load();
    // 開き直した画面は、前の画面の「読めた」や、順番待ちの他の読込の通知では開けない。
    if (verifyEntry) void read.then(() => {
      if (!alive) return;
      setS(BEAT_QUEST_STORE.get());
      setEntryChecked(true);
    });
    return () => { alive = false; off(); };
  }, [verifyEntry]);
  return verifyEntry && !entryChecked ? { ...s, entryRead:'reading' } : s;
};

// ── ターン制の戦い(T1・r1211-026)。戦いの途中の状態は保存しない(画面を閉じたら戦いは無かったことになる) ──
const BEAT_QUEST_TIER_DIFF = Object.freeze({ 1: 'NORMAL', 2: 'HARD', 3: 'EXPERT', 4: 'MASTER', 5: 'HELL' });
// 戦いに渡す装備。体験版(BEAT_QUEST_TRIAL_NO_GEAR)は空にして渡す(保存した持ち物・付け方はそのまま残す・r1212-002 点検係の指摘)
//   まとめた形(共通の装備キー)のときは common に共通の持ち物と付け方を添え、戦いは5枠で数える(段2後半・39-beat-gear-common.jsx の beatGearCommonFx)
// 新しい武器の枠が開く話。物語の記録を読む・書くたびに覚え直す(読めない間は1 = メインだけ)
let beatQuestArmReachNow = 1;
const beatQuestArmReachNote = (p) => { if (p) beatQuestArmReachNow = beatQuestArmReach(p); return p; };
const beatQuestEquipOf = (s, adventure = false) => {
  if (beatQuestNoGear()) return { gear: { items: [] }, loadout: {} };
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null; // 共通のキーを読んでいるときだけ物がある(写していない端末は null)
  const layout = adventure ? beatQuestStoryEquipRead(s.storyEquipRaw, c) : null;
  // 物語・修行で新しい武器を持っている時は、古い武器を渡さない
  const arms = adventure && beatQuestArmsOn(s);
  return { gear: s.gear, loadout: s.loadout, ...(arms ? { arms: s.arms, farm: s.farm, armWield: s.armWield, armSlots: beatQuestArmSlotsAt(beatQuestArmReachNow) } : { weapons: s.weapons, wield: s.wield, sub: s.wsub }), ...(c && c.gear && c.loadout ? { common: c } : {}),
    ...(arms && ((typeof beatQuestAiOn === 'function' && beatQuestAiOn()) || (typeof beatQuestUqOn === 'function' && beatQuestUqOn()) || (typeof beatQuestPerkOn === 'function' && beatQuestPerkOn())) ? { talent: { perks: typeof beatQuestPerkOn === 'function' && beatQuestPerkOn() ? beatQuestPerksOf(s.farm) : {} } } : {}), // 武器の刻印・専用武器・節目の能力は、これを渡した時だけ戦いに効く(39-beat-quest-talent.jsx)
    ...(layout?.active ? { storyEquip: layout.record } : {}) };
};
// 遠征(3戦)を始める。敵の顔ぶれは毎回変わる(seed)
// 段・今週のボス・週は、始めたこの時に固定する(run.cond。終わったときに引き直さない・月曜4時をまたいでも始めた週で照合する)
// ch … 進んでいる章(落ちる武器の段の幅・r1215-010 ③。読めていなければ第1章)
const beatQuestTurnBegin = (tier, ch = 1) => BEAT_QUEST_STORE.update((s) => {
  if (beatQuestTrialForm()) return null; // 今週のボスは体験版では開かない
  const now = Date.now();
  const boss = beatQuestTurnWeeklyBoss(beatQuestWeekKey(now));
  const battle = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss, tier, seed: (now ^ Math.floor(Math.random() * 1e9)) >>> 0, equip: beatQuestEquipOf(s) });
  // 今週の記録(mh_beat_quest_best_v2 の wins・始めた週)がまだ 0 勝なら、この遠征のボスの武器はエピック以上(設計 §4・新しいキーは使わない)
  const weekFirst = beatQuestNormalizeBest(s.best, beatQuestWeekKey(now)).wins === 0;
  if (battle.run) battle.run = { ...battle.run, cond: beatQuestRankCond(tier, boss, now) };
  if (battle.run) battle.run.ch = Math.max(1, Math.floor(Number(ch)) || 1);
  if (battle.run && weekFirst) battle.run.weekFirst = true;
  return { battle, last: null };
});
// 「ためる」(技を使わずガッツを戻す。譜面は無い)。技と同じく、決着(精算・遠征の終わり・物語・ランキング)の道を通す
//   (ボス戦の最後の番が「ためる」でも遠征が終わる・r1212-002 点検係の指摘)
// 1手を保存できず、戦いが前の番のままの時に、戦いの画面へ知らせる(39-beat-quest-battle.jsx)。key … 知らせる番・on … 画面の描き直し
//   again … その番の成績を持ったまま、もう一度保存する(演奏した番だけ。同じ番にしか当たらないので、2回は入らない)
const BEAT_QUEST_TURN_LOST = { key: '', on: null, again: null };
const beatQuestTurnNote = (lost, again = null) => { BEAT_QUEST_TURN_LOST.again = lost ? again : null; const b = BEAT_QUEST_STORE.get().battle; BEAT_QUEST_TURN_LOST.key = lost && b && !b.over && typeof beatQuestSceneKey === 'function' ? beatQuestSceneKey(b) : ''; if (typeof BEAT_QUEST_TURN_LOST.on === 'function') BEAT_QUEST_TURN_LOST.on(); };
const beatQuestTurnRest = async () => {
  let acted = false, skip = false; // skip … この番ではもう打てない(二度押しなど)。知らせない
  const ok = await BEAT_QUEST_STORE.update((s) => {
    const now = s.battle && !s.battle.over ? beatQuestTurnNow(s.battle) : null;
    if (!now || now.who !== 'ally') { skip = true; return null; }
    acted = true;
    return beatQuestTurnResolve(s, beatQuestRunSettle(beatQuestTurnApply(s.battle, 0, BEAT_QUEST_REST_ID)));
  });
  beatQuestTurnNote(!skip && !ok);
  if (acted) beatQuestTurnAfter();
};
// 新しい武器を持たせる・外す(uid が null)。書けたら true
const beatQuestArmSet = (key, slot, uid) => BEAT_QUEST_STORE.update((s) => {
  const m = s.party.members.find((x) => beatQuestMemberKey(x) === key); if (uid !== null && m && !beatQuestArmCanUse(m.sp, s.arms.items.find((w) => w.uid === uid))) return null; // 使えない武器は持たせない(39-beat-quest-arm-can.jsx)
  if (typeof beatQuestUqClash === 'function' && beatQuestUqClash(s.armWield, s.arms, key, slot, uid)) return null; // 専用武器は1体に1本(39-beat-quest-unique.jsx)
  const armWield = beatQuestArmEquip(s.armWield, s.arms, key, slot, uid); return armWield === s.armWield ? null : { armWield };
});
// 新しい武器を育てる(39-beat-quest-farm.jsx)。開く話を過ぎて、武器の記録が読めた時だけ。結果は forge(保存しない・画面の演出用)に置く
const beatQuestArmGrow = async (id, fn) => (beatQuestFarmOpen(await beatQuestStoryLoad(), id) ? BEAT_QUEST_STORE.update((s) => (s.armOk && !(s.battle && !s.battle.over) ? beatQuestShardSplit(s, fn(beatQuestShardView(s))) : null)) : false);
const beatQuestArmPlus = (uid) => beatQuestArmGrow('plus', (s) => {
  const r = beatQuestArmEnhance(s.arms, s.mats, uid); return r ? { ...(r.result === 'ok' ? { arms: r.arms } : {}), mats: beatQuestNormalizeMats(r.mats), forge: { uid, result: r.result, n: ((s.forge && s.forge.n) || 0) + 1 } } : null;
});
const beatQuestArmFuse = (uid, matUid) => beatQuestArmGrow('dup', (s) => {
  const r = beatQuestArmMerge(s.arms, s.armWield, uid, matUid); return r.ok ? { arms: r.arms, forge: { uid, result: 'dup', n: ((s.forge && s.forge.n) || 0) + 1 } } : null;
});
// 分解と鍵は、強化と同じ話から
const beatQuestArmMelt = (uid) => beatQuestArmGrow('plus', (s) => {
  const r = beatQuestArmBreak(s.arms, s.armWield, uid); return r.ok && s.farmOk ? { arms: r.arms, farm: { ...s.farm, shard: beatQuestMatNum(s.farm.shard + r.shards) } } : null;
});
const beatQuestArmLock = (uid) => beatQuestArmGrow('plus', (s) => (s.arms.items.some((w) => w.uid === uid) ? { arms: { ...s.arms, items: s.arms.items.map((w) => { if (w.uid !== uid) return w; const { lock, ...x } = w; return lock ? x : { ...w, lock: true }; }) } } : null));
// 合体技の一覧を見た印
const beatQuestComboSeen = () => BEAT_QUEST_STORE.update((s) => { const combo = beatQuestComboSee(s.combo); return combo === s.combo ? null : { combo }; });
// EX を撃つ(list … 戦いの隊員の番号)。撃った回数と、編み出した合体技も同じ1回で覚える。覚え書きが読めない時は、撃てるが覚えない
//   返すのは { ok, combo 起きた合体技の印, fresh 今はじめて編み出したか }
const beatQuestExUse = async (list) => {
  let out = { ok: false, combo: '', fresh: false };
  const ok = await BEAT_QUEST_STORE.update((s) => {
    if (!s.battle || s.battle.over) return null;
    const next = beatQuestExFire(s.battle, list); if (next === s.battle) return null;
    const log = next.log[next.log.length - 1], got = beatQuestComboLearn(s.combo, next, log); out = { ok: true, combo: log.combo || '', fresh: got.fresh && !s.combo.locked };
    return { ...beatQuestTurnResolve(s, next.over ? beatQuestRunSettle(next) : next), ...(s.combo.locked ? {} : { combo: got.book }) };
  });
  if (!ok) return { ok: false, combo: '', fresh: false };
  beatQuestTurnAfter(); return out;
};
// 防ぐ番の「何もしない」(社長 12/14・モンヒロバトルの緊急回復と同じ考え方)。譜面なしで、全員の体力とガッツを戻してから敵の攻撃を防御なしで受ける
const beatQuestTurnIdle = async () => {
  let acted = false, skip = false; // skip … この番ではもう打てない(二度押しなど)。知らせない
  const ok = await BEAT_QUEST_STORE.update((s) => {
    const now = s.battle && !s.battle.over ? beatQuestTurnNow(s.battle) : null;
    if (!now || now.who !== 'foe') { skip = true; return null; }
    acted = true;
    return beatQuestTurnResolve(s, beatQuestRunSettle(beatQuestTurnApply(s.battle, 0, null, { idle: true })));
  });
  beatQuestTurnNote(!skip && !ok);
  if (acted) beatQuestTurnAfter();
};
// 技の付け替え(②)。しまい場所(種族か m:元の id)ごとに4つまで覚える(パーティの保存値に techs を足す。ほかの項目はそのまま)
const beatQuestSetTechs = (sp, ids) => BEAT_QUEST_STORE.update((s) => {
  const list = [...new Set((Array.isArray(ids) ? ids : []).filter((x) => typeof x === 'string'))].slice(0, BEAT_QUEST_TECH_MAX);
  const techs = { ...(s.party.techs || {}) };
  if (list.length) techs[sp] = list; else delete techs[sp];
  return { party: { ...s.party, techs } };
});
// 勝った戦いのあと、次の戦いへ(体力は持ち越し)
const beatQuestRunAdvance = () => BEAT_QUEST_STORE.update((s) => (s.battle ? { battle: beatQuestRunNext(s.battle, beatQuestFieldParty(s.party, s.starter), beatQuestEquipOf(s, !!(s.battle.run?.story || s.battle.run?.train))) } : null));
// 落とし物を1つ受け取る(戦いのあと・1回だけ)。持ち物が上限なら受け取らない(勝手に外さない・ミハリの指摘)。捨ててから受け取るか、受け取らずに進む
const beatQuestTakeDrop = (baseId, index, seed) => BEAT_QUEST_STORE.update((s) => {
  const b = s.battle; const run = b && b.run;
  if (run && !beatQuestRunDropGuard(run, index, seed)) return null;
  // 倒した敵の専用武器(段4)。武器の持ち物が読めた時(wok)だけ・いっぱい(BEAT_QUEST_WEAPON_BAG_MAX)なら受け取らない
  if (typeof beatQuestIsWeaponDrop === 'function' && beatQuestIsWeaponDrop(baseId)) {
    if (!run || !Array.isArray(run.drop) || !run.drop.includes(baseId) || run.dropTaken || !s.wok) return null;
    const items = (s.weapons && Array.isArray(s.weapons.items)) ? s.weapons.items : [];
    if (items.length >= BEAT_QUEST_WEAPON_BAG_MAX) return null;
    const made = beatQuestWeaponFromDrop(baseId, `w${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`); if (!made) return null;
    const ins = typeof beatQuestRollInsc === 'function' ? beatQuestRollInsc(made.rarity) : [];
    const w = beatQuestNormalizeWeapon({ ...made, insc: ins, ...(made.rarity === 'L' ? { lock: true } : {}) }); if (!w) return null;
    // その子の武器を初めて拾った(拾う前に1本も無かった)なら、結果の画面の「パーティに入れてみる」に出す(run.tryIn・戦いの状態なので保存しない)
    const fresh = !items.some((x) => x && x.sp === w.sp);
    const tryIn = [...(Array.isArray(run.tryIn) ? run.tryIn : []), ...(fresh ? [{ id: baseId, sp: w.sp, uid: w.uid }] : [])];
    return { weapons: { ...s.weapons, items: [...items, w] }, battle: { ...b, run: { ...beatQuestRunDropDone(run, baseId), got: [...(Array.isArray(run.got) ? run.got : []), baseId], ...(tryIn.length ? { tryIn } : {}) } } };
  }
  if (!run || !Array.isArray(run.drop) || !run.drop.includes(baseId) || run.dropTaken || !BEAT_QUEST_GEAR_BY_ID[baseId]) return null;
  if (s.gear.items.length >= BEAT_QUEST_GEAR_MAX) return null;
  // 候補の個体のまま受け取る。段の控えが使えない時に、黙って段なしの品としては渡さない(beatQuestArmorNewDropsOn が専用の袋の控えを見る)
  const offer = typeof beatQuestRunArmorOffer === 'function' ? beatQuestRunArmorOffer(run, baseId) : null;
  const armor = offer && typeof beatQuestArmorDropMeta === 'function' ? beatQuestArmorDropMeta(baseId, offer.armorTier, offer.rarity) : null;
  if (offer && (!armor || typeof beatQuestArmorNewDropsOn !== 'function' || !beatQuestArmorNewDropsOn() || typeof beatQuestArmorUidOf !== 'function')) return null;
  const seedUid = `g${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const uid = armor ? beatQuestArmorUidOf(seedUid) : seedUid;
  if (!uid) return null;
  const rarity = armor ? armor.rarity : BEAT_QUEST_GEAR_BY_ID[baseId].rarity;
  // 伝説は拾った時に鍵を掛ける(まちがえて捨てない)
  const item = { uid, base: baseId, rarity, ...(armor || {}), insc: beatQuestRollInsc(rarity), ...(rarity === 'L' ? { lock: true } : {}) };
  const gear = beatQuestNormalizeGear({ items: [...s.gear.items, item] });
  // 正規化で段やレア度を持ち越せなければ受け取り自体を止め、図鑑だけ増やさない
  const received = gear.items.find((x) => x.uid === uid);
  if (armor && (!received || received.armorTier !== armor.armorTier || received.rarity !== rarity)) return null;
  const codex = beatQuestNormalizeCodex({ got: { ...s.codex.got, [baseId]: (s.codex.got[baseId] || 0) + 1 } }); // 図鑑に拾った数を足す
  // run.got … この遠征で拾った物(結果の画面に並べる・戦いの状態は保存しないので保存の形は変わらない)
  //   同じ土台を何度受け取っても取り違えないよう、札の位置にその装備の段とレアを添える(gotArmor・戦いの中だけ)
  const got = Array.isArray(run.got) ? run.got : [];
  const gotArmor = armor ? [...(Array.isArray(run.gotArmor) ? run.gotArmor : []), { at: got.length, ...armor }] : run.gotArmor;
  return { gear, codex, loadout: beatQuestNormalizeLoadout(s.loadout, gear), battle: { ...b, run: { ...beatQuestRunDropDone(run, baseId), got: [...got, baseId], ...(gotArmor ? { gotArmor } : {}) } } };
});
// 落とし物を受け取らずに進む
const beatQuestSkipDrop = (index, seed) => BEAT_QUEST_STORE.update((s) => {
  const b = s.battle; const run = b && b.run;
  if (!run || run.dropTaken || !beatQuestRunDropGuard(run, index, seed)) return null;
  return { battle: { ...b, run: beatQuestRunDropDone(run, 'skip') } };
});
// 装備中の判定には実際の全枠を使う(専用の袋の5枠)。旧4枠の表示では同種の装備が1品しか見えない。
const beatQuestWornLoadout = (s) => {
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null;
  const old = (c && c.loadout ? c.loadout.quest : s.loadout) || {};
  const layout = beatQuestStoryEquipRead(s.storyEquipRaw, c);
  const out = { ...old };
  if (layout.ok) for (const [key, row] of Object.entries(layout.record.members)) {
    out[key] = { ...out[key], storyArmor: row.armor, storyAcc1: row.acc[0], storyAcc2: row.acc[1], storyAcc3: row.acc[2] };
  }
  return out;
};
// 持ち物を捨てる(付けている物は捨てない)
const beatQuestDiscardGear = (uid) => BEAT_QUEST_STORE.update((s) => {
  const used = new Set(Object.values(beatQuestWornLoadout(s)).flatMap((v) => Object.values(v)));
  if (used.has(uid) || !s.gear.items.some((it) => it.uid === uid && !it.lock)) return null; // 鍵を掛けた物は捨てない
  const r = beatQuestSalvage(s.gear, beatQuestWornLoadout(s), s.mats, [uid]); if (!r) return null; // 捨てた物はかけらになる(分解と同じ)
  const gear = beatQuestNormalizeGear(r.gear);
  return { gear, mats: r.mats, loadout: beatQuestNormalizeLoadout(s.loadout, gear) };
});
// 装備を付ける・外す(uid が null なら外す)。同じ物を別の子が付けていたら、そちらは外れる
const beatQuestEquip = (key, slot, uid) => BEAT_QUEST_STORE.update((s) => {
  const raw = {};
  for (const [k, v] of Object.entries(s.loadout)) raw[k] = Object.fromEntries(Object.entries(v).filter(([sl, u]) => !(uid && u === uid) && !(k === key && sl === slot)));
  if (uid) raw[key] = { ...(raw[key] || {}), [slot]: uid };
  return { loadout: beatQuestNormalizeLoadout(raw, s.gear) };
});
// 5枠で付ける・外す(まとめた形のときの装備の画面)。共通の付け方から全員分を組み直して渡す(4枠の見え方で畳まれた物を落とさない)
const beatQuestEquip5 = (key, slot, uid) => BEAT_QUEST_STORE.update(() => {
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null; if (!c) return null;
  return { loadout: beatGearQuestEquip5(c, key, slot, uid) };
});
const beatQuestEquipAuto5 = (key) => BEAT_QUEST_STORE.update(() => {
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null; if (!c) return null;
  return { loadout: beatGearQuestAuto5(c, key) };
});
// 専用武器を持たせる・外す(メイン)。サブ武器を替える。どれも、その子が持てる種族の武器だけ(画面が絞る・正規化でも落とす)
const beatQuestWieldSpOf = (s) => (k) => { const m = s.party.members.find((x) => beatQuestMemberKey(x) === k); return m ? m.sp : null; };
const beatQuestWieldPatch = (s, r) => {
  if (!r || !s.wok) return null;
  const wield = beatQuestNormalizeWield(r.wield, s.weapons, beatQuestWieldSpOf(s));
  return { wield, wsub: beatQuestNormalizeWieldSub(r.sub, s.weapons, wield, beatQuestWieldSpOf(s)) };
};
const beatQuestWield = (key, uid) => BEAT_QUEST_STORE.update((s) => beatQuestWieldPatch(s, beatQuestWieldApply(s.wield, s.wsub, key, uid || null)));
const beatQuestWieldSub = (key, i, uid, flow) => BEAT_QUEST_STORE.update((s) => beatQuestWieldPatch(s, beatQuestSubApply(s.wield, s.wsub, key, i, uid || null, flow)));
// 第1章の鍛冶場。画面と素材を使う入口で同じ条件を見る。既存の物語のクリア記録だけを使う。
const BEAT_QUEST_CH1_FORGE_EP = Object.freeze({ plus: 4, star: 5, limit: 6, inherit: 7, reroll: 8 });
const beatQuestChapterForgeOpen = (story, mode) => !(beatQuestTrialForm() && (mode === 'star' || mode === 'limit')) && !!( // 進化・限界突破は体験版では開かない
  Array.isArray(story?.cleared) && Number.isInteger(BEAT_QUEST_CH1_FORGE_EP[mode]) && story.cleared.includes(BEAT_QUEST_CH1_FORGE_EP[mode]));
//   かけらは、装備の袋の分と周回で拾った分(farm)の合計で数え、使う時は周回の分から減らす
const beatQuestForgeApply = async (mode, apply) => beatQuestChapterForgeOpen(await beatQuestStoryLoad(), mode) ? BEAT_QUEST_STORE.update((s) => beatQuestShardSplit(s, apply(beatQuestShardView(s)))) : false;
// 鍛える(1回)。結果は forge(保存しない・画面の演出用)に置く: { uid, result: 'ok'|'fail', n: 通し番号 }
const beatQuestEnhanceGear = (uid) => beatQuestForgeApply('plus', (s) => {
  const r = beatQuestEnhance(s.gear, s.mats, uid); if (!r) return null;
  return { gear: beatQuestNormalizeGear(r.gear), mats: beatQuestNormalizeMats(r.mats), forge: { uid, result: r.result, n: ((s.forge && s.forge.n) || 0) + 1 } };
});
// 進化(+10 → ★)。結果は forge に置く(画面の演出用・保存しない)
const beatQuestEvolveGear = (uid) => beatQuestForgeApply('star', (s) => {
  const r = beatQuestEvolve(s.gear, s.mats, uid); if (!r) return null;
  return { gear: beatQuestNormalizeGear(r.gear), mats: beatQuestNormalizeMats(r.mats), forge: { uid, result: 'evolve', n: ((s.forge && s.forge.n) || 0) + 1 } };
});
// 武器を鍛える・進化する(武器の鍛冶場・r1215-010 ④)。武器の持ち物が読めた時(wok)だけ。保存は武器の plus・star とかけら・進化の石
//   結果は forge(保存しない・画面の演出用)に置く
const beatQuestEnhanceWeapon = (uid) => beatQuestForgeApply('plus', (s) => {
  if (!s.wok) return null;
  const r = beatQuestWeaponEnhance(s.weapons, s.mats, uid); if (!r) return null;
  return { weapons: beatQuestNormalizeWeapons(r.weapons), mats: beatQuestNormalizeMats(r.mats), forge: { uid, result: r.result, n: ((s.forge && s.forge.n) || 0) + 1 } };
});
const beatQuestEvolveWeapon = (uid) => beatQuestForgeApply('star', (s) => {
  if (!s.wok) return null;
  const r = beatQuestWeaponEvolve(s.weapons, s.mats, uid); if (!r) return null;
  return { weapons: beatQuestNormalizeWeapons(r.weapons), mats: beatQuestNormalizeMats(r.mats), forge: { uid, result: 'evolve', n: ((s.forge && s.forge.n) || 0) + 1 } };
});
// 覚醒(素材を払って全部の能力を上げる・案A)。awake … 画面が結果を1回だけ見せるための通し番号
const beatQuestAwakenMember = (key) => BEAT_QUEST_STORE.update((s) => {
  if (beatQuestTrialForm()) return null; // 体験版では開かない
  const r = beatQuestAwaken(s.party, s.mats, key); if (!r) return null;
  return { party: r.party, mats: beatQuestNormalizeMats(r.mats), awake: { key, aw: r.aw, n: ((s.awake && s.awake.n) || 0) + 1 } };
});
// 限界突破(同じ土台を1つ重ねる)
const beatQuestLimitGear = (uid) => beatQuestForgeApply('limit', (s) => {
  const r = beatQuestLimitBreak(s.gear, beatQuestWornLoadout(s), uid); if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return { gear, loadout: beatQuestNormalizeLoadout(s.loadout, gear), forge: { uid, result: 'limit', n: ((s.forge && s.forge.n) || 0) + 1 } };
});
// 合成(同じレア度3つ → 1つ上の物)。できた物は図鑑にも数える
const beatQuestFuseGear = (uids, slot) => BEAT_QUEST_STORE.update((s) => {
  const uid = `g${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const r = beatQuestFuse(s.gear, beatQuestWornLoadout(s), uids, slot, uid); if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  const codex = beatQuestNormalizeCodex({ got: { ...s.codex.got, [r.base]: (s.codex.got[r.base] || 0) + 1 } });
  return { gear, codex, loadout: beatQuestNormalizeLoadout(s.loadout, gear), forge: { uid, result: 'fuse', n: ((s.forge && s.forge.n) || 0) + 1 } };
});
// 継承(刻印1つを移す・渡す装備は消える)
const beatQuestInheritGear = (fromUid, inscId, toUid) => beatQuestForgeApply('inherit', (s) => {
  const r = beatQuestInherit(s.gear, beatQuestWornLoadout(s), s.mats, fromUid, inscId, toUid); if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return { gear, mats: beatQuestNormalizeMats(r.mats), loadout: beatQuestNormalizeLoadout(s.loadout, gear), forge: { uid: toUid, result: 'inherit', made: inscId, n: ((s.forge && s.forge.n) || 0) + 1 } };
});
// 作り直し(刻印1つを振り直す)
const beatQuestRerollGear = (uid, inscId) => beatQuestForgeApply('reroll', (s) => {
  const r = beatQuestReroll(s.gear, s.mats, uid, inscId); if (!r) return null;
  return { gear: beatQuestNormalizeGear(r.gear), mats: beatQuestNormalizeMats(r.mats), forge: { uid, result: 'reroll', made: r.made.id, n: ((s.forge && s.forge.n) || 0) + 1 } };
});
// まとめて分解(付けている物・鍵のある物は残る)
const beatQuestSalvageGear = (uids) => BEAT_QUEST_STORE.update((s) => {
  const r = beatQuestSalvage(s.gear, beatQuestWornLoadout(s), s.mats, uids); if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return { gear, mats: r.mats, loadout: beatQuestNormalizeLoadout(s.loadout, gear) };
});
// 装備に鍵を掛ける・外す(鍵のある物は捨てられない)
const beatQuestSetGearLock = (uid, on) => BEAT_QUEST_STORE.update((s) => {
  if (!s.gear.items.some((it) => it.uid === uid)) return null;
  return { gear: beatQuestNormalizeGear({ items: s.gear.items.map((it) => (it.uid === uid ? { ...it, lock: !!on } : it)) }) };
});
// おすすめで付ける(その子の4枠)
const beatQuestEquipAuto = (key) => BEAT_QUEST_STORE.update((s) => ({ loadout: beatQuestAutoEquip(s.loadout, s.gear, key) }));
// 持ち物の画面の覚え(並べ替え・見た物)。patch … { sort? , seen?: 足す uid の並び }
const beatQuestUiPatch = (patch) => BEAT_QUEST_STORE.update((s) => {
  const have = new Set(s.gear.items.map((it) => it.uid));
  const seen = [...new Set([...s.ui.seen, ...((patch && patch.seen) || [])])].filter((u) => have.has(u));
  const next = beatQuestNormalizeUi({ ...s.ui, ...(patch && patch.sort ? { sort: patch.sort } : {}), seen });
  return JSON.stringify(next) === JSON.stringify(s.ui) ? null : { ui: next };
});
const beatQuestTurnClose = () => BEAT_QUEST_STORE.update(() => ({ battle: null }));
// 1つの技の短い譜面を終えたとき(本体の onComplete から)。成績で戦いを進め、勝ち負けが決まったら経験値と今週の最大ダメージを覚える
const beatQuestTurnDone = async (result, quest) => {
  if (!quest || !quest.turn) return;
  if (quest.rush) { await beatQuestRushDone(result, quest); return; } // ビートラッシュ
  let skip = false;
  const ok = await BEAT_QUEST_STORE.update((s) => {
    // turnKey … 演奏を始めた番の印。もう先の番へ進んでいたら、この成績は当てない
    if (!s.battle || s.battle.over || (quest.turnKey && quest.turnKey !== beatQuestSceneKey(s.battle))) { skip = true; return null; }
    // 成績は技の型で数え方が変わる(精密・会心)。敵の番はふつうの数え方
    const now = beatQuestTurnNow(s.battle);
    // 防ぐ番に支援・回復のわざを使った時(quest.act)は、そのわざを使った子の成績で数える
    const act = now && now.who === 'foe' && quest.act && Number.isInteger(quest.act.i) && s.battle.members[quest.act.i] ? quest.act : null;
    const mem = act ? s.battle.members[act.i] : now && now.who === 'ally' ? s.battle.members[now.i] : null;
    const techId = act ? act.techId : now && now.who === 'ally' ? quest.techId : null;
    const tech = mem && techId ? beatQuestTechById(mem.sp, techId, mem) : null;
    const perf = beatQuestGearPerf(beatQuestPerfOf(result, tech ? tech.habit : null), mem && mem.fx, result && result.questNotes, tech ? tech.habit : null);
    const nb = beatQuestTripAdd(beatQuestTurnApply(s.battle, perf, act ? null : quest.techId || null, act ? { i: act.i, techId: act.techId } : null), quest);
    // 叩いている途中にノーツの光で見せた分(フィニッシュと合計の札が読む・39-beat-quest-battle.jsx)。合計は今の式のまま
    const lg = nb.log.length > s.battle.log.length ? nb.log[nb.log.length - 1] : null;
    const L = typeof BEAT_QUEST_TURN_LIVE === 'object' ? BEAT_QUEST_TURN_LIVE : null;
    if (lg && L && L.q === quest) { lg.nn = L.n; if (lg.k === 'ally') lg.nd = Math.max(0, Math.min(lg.v, Math.round(L.dealt))); }
    // 武器のわざを打った手は、その場で熟練を足す(段3・メインでもサブでも・閉じても残る)。武器のキーが読めていない時は足さない
    const wm = s.wok ? beatQuestWeaponsAddFromLog(s.weapons, nb.log.slice(s.battle.log.length)) : null;
    if (nb.run && nb.run.lap) nb.run.hand = true; // 1回でも演奏した戦いは、今日の勝利に数える
    const res = beatQuestTurnResolve(s, beatQuestRunSettle(nb));
    return wm && wm.weapons !== s.weapons ? { ...res, weapons: wm.weapons, ...(wm.ups.length ? { wup: { n: ((s.wup && s.wup.n) || 0) + 1, ups: wm.ups } } : {}) } : res;
  });
  const lost = !skip && !ok; beatQuestTurnNote(lost, lost && quest.turnKey ? () => beatQuestTurnDone(result, quest) : null);
  beatQuestTurnAfter();
};
// 1手を打ったあとの決着(技・ためるの共通)。遠征が終わっていなければ戦いの状態だけ、終わったら経験値・今週の記録を返す
// 戦いの後の更新。勝った物語・修行では、新しい武器とかけらも同じ更新に足す(39-beat-quest-farm.jsx)
const beatQuestTurnResolve = (s, battle) => battle.run && battle.run.lap ? beatQuestLapResolve(s, battle) : beatQuestFarmLoot(s, beatQuestTurnResolveBase(s, battle));
const beatQuestTurnResolveBase = (s, battle) => {
    if (!battle.over || (battle.run && !battle.run.ended)) return { battle };
    // 遠征が終わった(ボスを倒した・倒れた)。経験値は遠征の合計、ランキングの物差しはボスへのダメージだけ
    const won = battle.over === 'win';
    const exp = battle.run ? battle.run.exp : beatQuestFightExp(battle, null);
    const dealt = battle.run ? battle.run.bossDealt : battle.dealt;
    // 経験値は戦いに出た子だけ(3体そろうまでは、まだ入っていない仲間に足さない・最初の相棒 12/14)
    const fieldKeys = new Set(beatQuestFieldParty(s.party, s.starter).members.map(beatQuestMemberKey));
    const members = s.party.members.map((m) => (fieldKeys.has(beatQuestMemberKey(m)) ? { ...m, exp: m.exp + exp } : m));
    const bank = { ...s.party.bank }; members.forEach((m) => { bank[beatQuestMemberKey(m)] = m.exp; });
    // 物語の遠征(run.story)は、今週の最大ダメージ・ランキングに数えない(r1212-002)。経験値だけ足す
    if (battle.run && battle.run.story) return { battle, party: { ...s.party, members, bank }, last: { won, dealt, newBest: false, exp, story: battle.run.story, ...(won ? { storySaving: true } : {}) }, ...(won && s.storyOk && !s.story.cleared.includes(battle.run.story) ? { story: beatQuestStoryWith(s.story, 'cleared', battle.run.story) } : {}) }; // 経験値だけ・進みだけが残らない
    // 修行の場(run.train・r1213-005)も同じ。経験値だけ足す(今週の最大・ランキング・覚醒の魂には数えない)
    if (battle.run && battle.run.train) return { battle, party: { ...s.party, members, bank }, last: { won, dealt, newBest: false, exp, train: battle.run.train } };
    // ふつうの遠征の記録(どの段も・今週の最大)。週は始めたときの週(またいだら書かない)
    const cond = battle.run && battle.run.cond;
    const week = cond && cond.week ? cond.week : beatQuestWeekKey(); const best0 = beatQuestNormalizeBest(s.best, week);
    const best = week === beatQuestWeekKey() ? { ...best0, best: Math.max(best0.best, dealt), wins: best0.wins + (won ? 1 : 0), plays: best0.plays + 1 } : s.best;
    // ランキング用の記録(決まった段・始めたときのボスと週が合う遠征だけ)。公開の印が入るまでは数えない(試しの記録で本番の送信を止めない)
    // 3体そろっていない隊(敵を弱くしている)の記録はランキングに数えない
    const ranked = dealt > 0 && beatQuestRankOn() && beatQuestRankCondOk(cond, battle) && battle.members.length >= BEAT_QUEST_SLOTS;
    const r0 = s.rank && s.rank.week === (cond && cond.week) ? s.rank : null;
    const score = ranked ? beatQuestRankScore(dealt, cond.tier) : 0;
    const rankNew = ranked && score > (r0 ? r0.best : 0);
    const rank = rankNew ? { week: cond.week, bossId: cond.bossId, best: score, sent: r0 ? r0.sent : 0, party: members.map((m) => m.sp).slice(0, 3) } : null;
    // 覚醒の魂(今週のボスを倒すたび 1つ・週3つまで)。装備を出した後だけ。始めた週の今週のボスと、倒した相手が同じ遠征だけ(段は問わない)
    const wb = won && beatQuestAwakeMatsOn() && cond && cond.week === beatQuestWeekKey() ? beatQuestTurnWeeklyBoss(cond.week) : null;
    const soul = wb && wb.id === cond.bossId && battle.bossId === cond.bossId ? beatQuestAwakeGrant(s.mats, s.weekly, cond.week, 'soul') : null;
    const soulPatch = soul ? { weekly: soul.weekly, ...(soul.got ? { mats: soul.mats } : {}) } : {};
    return { battle, party: { ...s.party, members, bank }, best, ...(rank ? { rank } : {}), ...soulPatch, last: { won, dealt, newBest: best !== s.best && dealt > best0.best, ranked, rankNew, exp, ...(soul && soul.got ? { soul: soul.weekly.soul } : {}) } };
};
// 番人の石(無限回廊・週1つ)。80-screen-rhythm-dungeon.jsx が無限回廊の潜りを終えた時に呼ぶ。
//   装備を出す前(beatQuestAwakeMatsOn が偽)は何も読まず何も書かない(無限回廊の見た目・遊び・保存は変えない)
//   受け取れた潜りの終わり(last)を覚えておき、無限回廊の結果の画面が1行出す(BeatQuestKeeperNote)
const BEAT_QUEST_KEEPER_GOT = new WeakSet();
const beatQuestEndlessKeeper = (last) => {
  if (!beatQuestAwakeMatsOn() || !beatQuestEndlessKeeperOk(last)) return Promise.resolve(false);
  let got = false;
  return BEAT_QUEST_STORE.update((s) => {
    const g = beatQuestAwakeGrant(s.mats, s.weekly, beatQuestWeekKey(), 'keeper'); if (!g) return null;
    got = g.got; if (got) BEAT_QUEST_KEEPER_GOT.add(last);
    return got ? { mats: g.mats, weekly: g.weekly } : { weekly: g.weekly };
  }).then((ok) => { if (!ok) BEAT_QUEST_KEEPER_GOT.delete(last); return !!ok && got; }, () => { BEAT_QUEST_KEEPER_GOT.delete(last); return false; });
};
const BeatQuestKeeperNote = ({ last }) => {
  const [, tick] = React.useState(0);
  React.useEffect(() => BEAT_QUEST_STORE.subscribe(() => tick((n) => n + 1)), []);
  return BEAT_QUEST_KEEPER_GOT.has(last) ? <p className="mhdg-note" data-rhythm-dungeon-keeper>番人の石を1つ手に入れた(ビートクエストの覚醒に使う)</p> : null;
};
// 決着のあと(技・ためるの共通): 物語の遠征なら次の話を開く、ランキング用の記録を更新したらランキングへ
const beatQuestTurnAfter = () => {
  void beatQuestTripSettle(); // 勝って終えた時だけ、遠征のおまけを1回渡す(39-beat-quest-trip.jsx)
  const st = BEAT_QUEST_STORE.get();
  // 物語の遠征が終わった: 勝てば次の話を開き、終わりのお話を流す
  if (st.last && st.last.story && st.battle && st.battle.over && (!st.battle.run || st.battle.run.ended)) { beatQuestStoryFinish(st.last.story, st.last.won, false, st.last); return; }
  // ランキング用の記録を更新したら、裏で送る(失敗しても遊びは止めない。送れなければ次に開いたときに一度だけ送り直す)
  if (st.last && st.last.rankNew && st.battle && st.battle.over && (!st.battle.run || st.battle.run.ended)) void beatQuestRankFlush();
};

// ── 物語(体験版・2026-12-12 r1212-002 社長の決め A): 物語の札 → 話の一覧 → 題の札 → 始まり → その話の山場の敵との遠征 → 勝つと終わり → 次の話が開く ──
// 台本は data/assistants.js の BEAT_QUEST_STORY_CH1(台本の正本は docs/progress/beat-quest-story-2026-12-11/ch1-script.md)。
// 今週のボスの遠征・今週の最大ダメージ・ランキングには触れない(物語の遠征は別に数える)。
// 進み具合は新しいキー mh_beat_quest_story_v2 { v:1, started:[始まりを見た話の番号], cleared:[山場に勝った話の番号] }。壊れていれば空から(既存のキーは触らない)
//   話の番号は章をまたいだ通し番号(第1章 1〜10・第2章 11〜20 = 第2章の第1〜10話。2026-12-13 第2章を足したとき。キーも形も変えず番号を足すだけ)
// 話ごとの山場の敵(実装済みのマスモンか、ビートクエストだけの敵)。強さは話の番号で上がる(第1話 0.45倍 → 第10話 約0.95倍 / 今週のボスの体力 1250・攻撃 1.0 を1とする)
//   第1章の第3話〜第10話は hp・atk を行に持つ(体験版 GAPS #4・窓口の判断 12/15): 推奨Lv・成績50% で勝つ割合が約半分・成績60% でほぼ勝てる体力にし、
//   攻撃は式の約1.6倍(推奨Lvより大きく低い Lv では倒れやすい)。山場は4ラウンドの勝負なので、体力は推奨Lvで4ラウンドに与えるダメージから話ごとに決めた
//   (種族の丈夫さで与えるダメージが大きく違うため、1本の式にしない)。
//   第2話は相棒と仲間1体の2体で戦うので、体力を式より少し下げた(631 → 560・攻撃は式のまま)。前の体力では相棒 Undine が成績50%で勝てなかった(12/15)。
//   第1話は相棒1体で戦う(最初の相棒・39-beat-quest-starter.jsx)ので、体力を式の約半分(563 → 280)にした。どの相棒でも成績50%で4ラウンドの内に倒せる
//   (前の体力では Undine・Snegurochka・Yaobikuni が時間切れで負け、第1話から進めなかった・12/15)。攻撃は式のまま(第1話は倒れない)。数え方 tools/mode/beat-quest-run-length.js --story
//   song … そのボスの曲(社長が選んだ組・r1223-853)。ボス戦の最初の演奏で流れる。無ければ種族の曲
const BEAT_QUEST_STORY_FOES = Object.freeze({
  1: Object.freeze({ sp: 'Ham', name: '大きなハム', look: 'BqStory1', hp: 280, atk: 0.45 }),
  2: Object.freeze({ sp: 'Mocchi', name: '大きなモッチー', look: 'BqStory2', song: 'monster_hero', hp: 560, atk: 0.51 }),
  3: Object.freeze({ sp: 'Plant', name: '村はずれの手下', look: 'BqStory3', song: 'emerald_rush', hp: 1200, atk: 0.9 }),
  4: Object.freeze({ sp: 'Pixie', name: '風車のロンド', look: 'BqStory4', hp: 1630, atk: 0.98 }),
  5: Object.freeze({ sp: 'Suezo', name: '迷路の主スエゾー', look: 'BqStory5', hp: 1677, atk: 1.07 }),
  6: Object.freeze({ sp: 'Spooky', name: '記録帳どろぼう', look: 'BqStory6', song: 'glass_crown', hp: 1174, atk: 1.16 }),
  7: Object.freeze({ sp: 'BqDrum', name: '太鼓の付喪神', hp: 1154, atk: 1.25 }),
  8: Object.freeze({ sp: 'BqBandMember', name: '下っぱ隊長', hp: 1411, atk: 1.34 }),
  9: Object.freeze({ sp: 'Tiger', name: '村1番の力自慢', look: 'BqStory9', song: 'rebellion', hp: 787, atk: 1.42, spd: 4 }), // spd … 素早さの上乗せ(r1216-001 Q14-8: 隊の子と1しか違わず、形の傾き1つで順が入れ替わっていた)
  10: Object.freeze({ sp: 'Golem', name: '大岩のペザンテ', look: 'BqStory10', hp: 833, atk: 1.51 }),
  // look: 'BqStory<話>' … 見た目だけの絵(2026-12-22 社長 OK・BEAT_QUEST_STORY_ART)。種族(曲・譜面・強さ・属性)は sp のまま
  // 第2章 港町ミナトーン(2026-12-13)。名前は台本の仮の名前・種族は水の子と第2章の敵(設計 PLAN.md C-2)から台本の姿に合わせて選んだ仮置き
  11: Object.freeze({ sp: 'Undine', name: '波止のつぶ', look: 'BqStory11' }),
  12: Object.freeze({ sp: 'Ark', name: '巻き潮の番人', look: 'BqStory12' }),
  13: Object.freeze({ sp: 'Tiger', name: '帆綱の力持ち', look: 'BqStory13' }),
  14: Object.freeze({ sp: 'Oboro', name: 'しおりさらい', look: 'BqStory14' }),
  15: Object.freeze({ sp: 'MelWhip', name: '網目の踊り手', look: 'BqStory15' }),
  16: Object.freeze({ sp: 'Snegurochka', name: '綱鳴りの番人', look: 'BqStory16' }),
  17: Object.freeze({ sp: 'BqHarp', name: '窓辺の弦守り' }),
  18: Object.freeze({ sp: 'Yaobikuni', name: '引き波の門番', look: 'BqStory18' }),
  19: Object.freeze({ sp: 'BqBandMember', name: '封じ糸の団員' }),
  20: Object.freeze({ sp: 'Zilla', name: '海原のバルカ', look: 'BqStory20' }),
  // 第3章 宝箱の島(2026-12-19)。名前は台本(ch3-script.md「ボスの前」)。種族は今ある絵から選んだ仮置き。look … 見た目だけの絵(ぽっけ作・BEAT_QUEST_EXTRA_MONS)。
  //   種族(技・曲・丈夫さ)は sp のまま、絵だけ look から引く(曲を変えない・社長の方針「絵の差し替えだけで譜面を変えない」)
  21: Object.freeze({ sp: 'Yaobikuni', name: '砂かきの大ガニ', look: 'BqSandCrab' }),
  22: Object.freeze({ sp: 'BqMimic', name: 'まねっこミミック' }),
  23: Object.freeze({ sp: 'Pixie', name: '屋根の巣作り鳥', look: 'BqNestBird' }),
  24: Object.freeze({ sp: 'Ham', name: '八段跳びのハム', look: 'BqStory24' }),
  25: Object.freeze({ sp: 'Ghost', name: 'つむじ風のゴースト', look: 'BqStory25' }),
  26: Object.freeze({ sp: 'Monol', name: '波止場の大ヤドカリ', look: 'BqHermitCrab' }),
  27: Object.freeze({ sp: 'Illumine', name: '荷札の大蛇', look: 'BqTagSerpent' }),
  28: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  29: Object.freeze({ sp: 'Golem', name: '浜の荷運び名人', look: 'BqStory29' }),
  30: Object.freeze({ sp: 'Pandora', name: '鈴の姫チェレ', look: 'BqStory30' }),
  // 第4章 火の城下(2026-12-19)。名前は台本の下書き(docs/progress/beat-quest-astra-2026-12-12/received/ch4-script-draft_v3.md)の山場。種族は今ある絵から選んだ仮置き(art:'new' は新しい絵を待つ敵)
  31: Object.freeze({ sp: 'Mitarashi', name: '火の粉かじり', look: 'BqStory31' }),
  32: Object.freeze({ sp: 'Monol', name: '熱石の見張り', look: 'BqStory32' }),
  33: Object.freeze({ sp: 'Eiki', name: '石段の火蜥蜴', look: 'BqStory33' }),
  34: Object.freeze({ sp: 'Golem', name: '炉端の石運び', look: 'BqStory34' }),
  35: Object.freeze({ sp: 'Spooky', name: '煙道の岩ヘビ', look: 'BqStory35' }),
  36: Object.freeze({ sp: 'Dreamy', name: '火花のかぶと', look: 'BqStory36' }),
  37: Object.freeze({ sp: 'Kuromy', name: '鎖を引く火トカゲ', look: 'BqStory37' }),
  38: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  39: Object.freeze({ sp: 'Tiger', name: '鐘つき台の火番', look: 'BqStory39' }),
  40: Object.freeze({ sp: 'Iblis', name: '夕鐘のフォーコ', look: 'BqStory40' }),
  // 第5章 森(2026-12-19)。名前は台本の下書き(docs/progress/beat-quest-astra-2026-12-12/received/ch5-script-draft_v2.md)の山場。種族は今ある絵から選んだ仮置き(art:'new' は新しい絵を待つ敵)
  41: Object.freeze({ sp: 'Pixie', name: 'こずえの羽虫', look: 'BqStory41' }),
  42: Object.freeze({ sp: 'Plant', name: '落ち葉のかくれ虫', look: 'BqStory42' }),
  43: Object.freeze({ sp: 'Mocchi', name: '根を揺らすやまね', look: 'BqStory43' }),
  44: Object.freeze({ sp: 'Ham', name: '尾根渡りのハム', look: 'BqStory44' }),
  45: Object.freeze({ sp: 'Undine', name: '川石の音まね', look: 'BqStory45' }),
  46: Object.freeze({ sp: 'Zan', name: '葉棚のかぎ爪', look: 'BqStory46' }),
  47: Object.freeze({ sp: 'Yggdrasil', name: '根穴の葉トカゲ', look: 'BqStory47' }),
  48: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  49: Object.freeze({ sp: 'Ghost', name: '呼び声の番人', look: 'BqStory49' }),
  50: Object.freeze({ sp: 'Kyubi', name: '迷い森のフーガ', look: 'BqStory50' }),
  // 第6章 砂の楽市(2026-12-19)。名前は台本の下書き(docs/progress/beat-quest-astra-2026-12-12/received/ch6-script-draft_v3.md)の山場。種族は今ある絵から選んだ仮置き(art:'new' は新しい絵を待つ敵)
  51: Object.freeze({ sp: 'Yaobikuni', name: '砂棚の小ガニ', look: 'BqSandShelfCrab' }),
  52: Object.freeze({ sp: 'Spooky', name: '呼び込み名人', look: 'BqStory52' }),
  53: Object.freeze({ sp: 'Eiki', name: '日除けの砂ヤモリ', look: 'BqStory53' }),
  54: Object.freeze({ sp: 'Plant', name: 'ひも食いの砂虫', look: 'BqStory54' }),
  55: Object.freeze({ sp: 'Golem', name: '底鳴りの甲虫', look: 'BqStory55' }),
  56: Object.freeze({ sp: 'Monol', name: '井戸わきの砂カニ', look: 'BqSandCrab', art: 'new' }),
  57: Object.freeze({ sp: 'Iblis', name: '砂穴の三つ尾', look: 'BqStory57' }),
  58: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  59: Object.freeze({ sp: 'Golem', name: '荷の押し手', look: 'BqStory59' }),
  60: Object.freeze({ sp: 'Oboro', name: '砂底のバッソ', look: 'BqStory60' }),
  // 第7章 雷の峠(2026-12-19)。名前は台本の下書き(docs/progress/beat-quest-astra-2026-12-12/received/ch7-script-draft_v3.md)の山場。種族は今ある絵から選んだ仮置き(art:'new' は新しい絵を待つ敵)
  61: Object.freeze({ sp: 'Kuromy', name: '岩陰の雷ヤモリ', look: 'BqStory61' }),
  62: Object.freeze({ sp: 'Zan', name: '雨鳴りの大ムカデ', look: 'BqStory62' }),
  63: Object.freeze({ sp: 'Monol', name: '標石かつぎ', look: 'BqStory63' }),
  64: Object.freeze({ sp: 'Undine', name: '沢渡りの番人', look: 'BqStory64' }),
  65: Object.freeze({ sp: 'KenshiMocchi', name: '雷樋の走り獣', look: 'BqStory65' }),
  66: Object.freeze({ sp: 'Mitarashi', name: '薪置き場のあばれミタラシ', look: 'BqStory66' }),
  67: Object.freeze({ sp: 'Pixie', name: '脊の雷ツバメ', look: 'BqStory67' }),
  68: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  69: Object.freeze({ sp: 'Golem', name: '峠の荷降ろし', look: 'BqStory69' }),
  70: Object.freeze({ sp: 'Tiger', name: '雷鳴のスフォルツ', look: 'BqStory70' }),
  // 第8章 台本の下書きに合わせた仮の種族。art: 'new' は絵待ち。
  71: Object.freeze({ sp: 'Ark', name: '導線のはぐれ歯車', look: 'BqStory71' }),
  72: Object.freeze({ sp: 'KenshiMocchi', name: '道しるべの歯車', look: 'BqStory72' }),
  73: Object.freeze({ sp: 'Spooky', name: '置き時計の小番', look: 'BqStory73' }),
  74: Object.freeze({ sp: 'Ark', name: '歯車の仕分け番', look: 'BqStory74' }),
  75: Object.freeze({ sp: 'MelWhip', name: '伝線の引き手', look: 'BqStory75' }),
  76: Object.freeze({ sp: 'Monol', name: '紙巻きの案内板モノリス', look: 'BqStory76' }),
  77: Object.freeze({ sp: 'Suezo', name: '逆針の見張り', look: 'BqStory77' }),
  78: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  79: Object.freeze({ sp: 'Golem', name: 'ぜんまいの番人', look: 'BqStory79' }),
  80: Object.freeze({ sp: 'Monol', name: '大時計のモデラ', look: 'BqStory80' }),
  // 第9章 台本の下書きに合わせた仮の種族。art: 'new' は絵待ち。
  81: Object.freeze({ sp: 'Pixie', name: '門前の夜羽ピクシー', look: 'BqStory81' }),
  82: Object.freeze({ sp: 'Spooky', name: '石橋の灯の影', look: 'BqStory82' }),
  83: Object.freeze({ sp: 'Ghost', name: 'かすれた名前の影', look: 'BqStory83' }),
  84: Object.freeze({ sp: 'Snegurochka', name: '露の渡し守り', look: 'BqStory84' }),
  85: Object.freeze({ sp: 'Kyubi', name: '花を隠す白い尾', look: 'BqStory85' }),
  86: Object.freeze({ sp: 'Dreamy', name: '眠れない灯守り', look: 'BqStory86' }),
  87: Object.freeze({ sp: 'Monol', name: '石穴のまもり手', look: 'BqStory87' }),
  88: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  89: Object.freeze({ sp: 'Spooky', name: '灯籠の見守り', look: 'BqStory89' }),
  90: Object.freeze({ sp: 'Ghost', name: '霧のベルスーズ', look: 'BqStory90' }),
  // 第10章 台本の下書きに合わせた仮の種族。art: 'new' は絵待ち。
  91: Object.freeze({ sp: 'Ghost', name: '月門の見張り影', look: 'BqStory91' }),
  92: Object.freeze({ sp: 'Iblis', name: '石庭の夜鳥', look: 'BqStory92' }),
  93: Object.freeze({ sp: 'Ham', name: '宿裏の影ネズミ', look: 'BqStory93' }),
  94: Object.freeze({ sp: 'KenshiMocchi', name: '夜番の足音', look: 'BqStory94' }),
  95: Object.freeze({ sp: 'BqNoise', name: '広間の音喰らい' }),
  96: Object.freeze({ sp: 'Golem', name: '荷棚の鎧', look: 'BqStory96' }),
  97: Object.freeze({ sp: 'Zan', name: '譜面棚を守る鎧', look: 'BqStory97' }),
  98: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  99: Object.freeze({ sp: 'KenshiMocchi', name: '夜番への引き継ぎ', look: 'BqStory99' }),
  100: Object.freeze({ sp: 'KenshiMocchi', name: 'デュラハン', look: 'BqStory100' }),
  // 第11章 台本の下書きに合わせた仮の種族。art: 'new' は絵待ち。
  101: Object.freeze({ sp: 'Monol', name: '譜面の足場の番', look: 'BqStory101' }),
  102: Object.freeze({ sp: 'BqMimic', name: '練習場の音箱' }),
  103: Object.freeze({ sp: 'Spooky', name: '連絡棚の引き手', look: 'BqStory103' }),
  104: Object.freeze({ sp: 'Golem', name: '荷台の綱持ち', look: 'BqStory104' }),
  105: Object.freeze({ sp: 'BqBandMember', name: '歌箱の番' }),
  106: Object.freeze({ sp: 'Kuromy', name: '宿口の黒栓', look: 'BqStory106' }),
  107: Object.freeze({ sp: 'Ghost', name: '譜面棚をさらうゴースト', look: 'BqStory107' }),
  108: Object.freeze({ sp: 'BqBandMember', name: '黒い楽団の下っぱ隊長' }),
  109: Object.freeze({ sp: 'Ham', name: '支え板の返し手', look: 'BqStory109' }),
  110: Object.freeze({ sp: 'Zilla', name: '大波のグランデ', look: 'BqStory110' }),
  // 第12章 台本の下書きに合わせた仮の種族。art: 'new' は絵待ち。
  111: Object.freeze({ sp: 'Pixie', name: '風脚の見張り', look: 'BqStory111' }),
  112: Object.freeze({ sp: 'Orihime', name: '預かり棚の番', look: 'BqStory112' }),
  113: Object.freeze({ sp: 'Monol', name: '廊下の風除け', look: 'BqStory113' }),
  114: Object.freeze({ sp: 'Illumine', name: '合図の渡り', look: 'BqStory114' }),
  115: Object.freeze({ sp: 'Golem', name: '音返しの壁守り', look: 'BqStory115' }),
  116: Object.freeze({ sp: 'Spooky', name: '戻り口の黒い影', look: 'BqStory116' }),
  117: Object.freeze({ sp: 'BqNoise', name: '幕を引く大影' }),
  118: Object.freeze({ sp: 'BqBandMember', name: '最後の見張り' }),
  119: Object.freeze({ sp: 'Melody', name: '開演の音合わせ' }),
  120: Object.freeze({ sp: 'Iblis', name: 'ムー', look: 'BqMoo' }), // 第120話は変身しても表示名は「ムー」だけ(社長 12/19)
});
// 章の一覧(data/assistants.js の beatQuestStoryChapters)と、通し番号 → { ch, ep, base }(base … その章の前までの話の数)
const beatQuestStoryChapterAll = () => (typeof beatQuestStoryChapters === 'function' ? beatQuestStoryChapters() : (typeof BEAT_QUEST_STORY_CH1 === 'object' && BEAT_QUEST_STORY_CH1 ? [BEAT_QUEST_STORY_CH1] : []));
// 遊べる最後の章(体験版の印 BEAT_QUEST_TRIAL_LAST_CHAPTER・39-beat-quest.jsx)。撮る道具・検査だけ window.__mhBeatQuestAllChapters = true で全部の章(tools/mode/beat-quest-ch2-flow-shots.js)
const beatQuestLastChapter = () => ((typeof window !== 'undefined' && window.__mhBeatQuestAllChapters) || typeof BEAT_QUEST_TRIAL_LAST_CHAPTER === 'undefined' || !Number.isFinite(BEAT_QUEST_TRIAL_LAST_CHAPTER) ? Infinity : BEAT_QUEST_TRIAL_LAST_CHAPTER);
// 遊べる章だけ(体験版は BEAT_QUEST_TRIAL_LAST_CHAPTER まで・39-beat-quest.jsx)。閉じた章の話・修行の場・地図のタブはここに無いので出ない
const beatQuestStoryChapterList = () => { const last = beatQuestLastChapter(); return beatQuestStoryChapterAll().filter((c) => c && c.chapter <= last); };
// 体験版のあいだか(社長 12/15「入口と帯に付ける」): 閉じた章があるあいだだけ真。第2章を開けたら(BEAT_QUEST_TRIAL_LAST_CHAPTER を上げたら)消える
const beatQuestTrialOn = () => { const last = beatQuestLastChapter(); return Number.isFinite(last) && beatQuestStoryChapterAll().some((c) => c && c.chapter > last); };
// 体験版で閉じた次の章(「第○章につづく」の札に出す番号)。閉じていなければ null
const beatQuestStoryNextClosed = (chNo) => { const n = beatQuestStoryChapterAll().find((c) => c && c.chapter === chNo + 1); return n && !beatQuestStoryChapterList().includes(n) ? n.chapter : null; };
const beatQuestStoryAt = (no) => {
  let base = 0;
  for (const ch of beatQuestStoryChapterList()) {
    const ep = ch.episodes.find((e) => e.no === no - base);
    if (ep) return { ch, ep, base };
    base += ch.episodes.length;
  }
  return null;
};
// 章の番号(1〜)の章と、その章の前までの話の数
const beatQuestStoryChapterAt = (chNo) => { let base = 0; for (const ch of beatQuestStoryChapterList()) { if (ch.chapter === chNo) return { ch, base }; base += ch.episodes.length; } return null; };
// いま進めている章(まだクリアしていない開いた話がある章。全部クリアなら最後の章)
const beatQuestStoryCurrentChapter = (p) => {
  const list = beatQuestStoryChapterList(); let base = 0;
  for (const ch of list) { if (p && ch.episodes.some((e) => beatQuestStoryOpenNo(p, base + e.no) && !p.cleared.includes(base + e.no))) return ch.chapter; base += ch.episodes.length; }
  return list.length ? list[list.length - 1].chapter : 1;
};
// 第1章は前のまま(地図・クエストの札が章を選ぶまで使う)
const beatQuestStoryChapter = () => { const a = beatQuestStoryChapterAt(1); return a ? a.ch : null; };
const beatQuestStoryEpisode = (no) => { const a = beatQuestStoryAt(no); return a ? a.ep : null; };
// お話の id(遊びの途中で流す台本・回想)。第1章は前と同じ bq_ch1_ep<番号>。第2章からは章の中の話の番号で bq_ch2_ep1 …
const beatQuestStoryIdOf = (no, part) => { const a = beatQuestStoryAt(no); return a ? `bq_ch${a.ch.chapter}_ep${a.ep.no}${part ? `_${part}` : ''}` : ''; };
// 物語の山場の固定ライフ・攻撃。隊の装備や経験値には追従させない。今週のボスは別。
// 第2章の山場はライフと、受けるダメージの倍率(adventureTaken)をそろえて調整する。
// 装備の固定値が加わった第2章は山場の攻めに加え、道中もcrowdAtkScaleで少しずつ強くする。第1章は第5・10話の既存の手ごたえを微調整し、導入はそのまま。
// 受ける倍率は敵ごとに固定で、手下戦・敵の攻撃・味方のLv倍率には掛からない。貫通や相性は先に計算する。
// 山場のライフ: 12/17 並び直し(台帳 r1216-005 追記2)。第11話(第2章の始まり)と第16話で下がるのは社長の決めた形
const BEAT_QUEST_STORY_BALANCE = Object.freeze({
  1: Object.freeze({ hp: 420 }),
  2: Object.freeze({ hp: 870 }),
  3: Object.freeze({ hp: 1600 }),
  4: Object.freeze({ hp: 2600, atk: 1.1 }),
  5: Object.freeze({ hp: 3800, atk: 1.02, speedUp: 12, adventureTaken: 0.95 }),
  6: Object.freeze({ hp: 4600 }),
  7: Object.freeze({ hp: 5300 }),
  8: Object.freeze({ hp: 6000, atk: 1.43 }),
  9: Object.freeze({ hp: 6600, atk: 0.95 }),
  10: Object.freeze({ hp: 9000, atk: 0.607 }),
  11: Object.freeze({ hp: 7500, atk: 1.35, adventureTaken: 1.08, crowdAtkScale: 1.035 }),
  12: Object.freeze({ hp: 8300, atk: 1.47, adventureTaken: 1.15, crowdAtkScale: 1.05 }),
  13: Object.freeze({ hp: 9300, atk: 0.715, adventureTaken: 1.22, crowdAtkScale: 1.06 }),
  14: Object.freeze({ hp: 10300, atk: 1.66, adventureTaken: 1.29, crowdAtkScale: 1.08 }),
  15: Object.freeze({ hp: 12000, atk: 1.52, adventureTaken: 1.36, crowdAtkScale: 1.095 }),
  16: Object.freeze({ hp: 11300, atk: 1.52, adventureTaken: 1.44, crowdAtkScale: 1.11 }),
  17: Object.freeze({ hp: 12800, atk: 2.27, adventureTaken: 1.52, crowdAtkScale: 1.125 }),
  18: Object.freeze({ hp: 14500, atk: 1.595, adventureTaken: 1.6, crowdAtkScale: 1.135 }),
  19: Object.freeze({ hp: 16400, atk: 1.98, adventureTaken: 1.67, crowdAtkScale: 1.15 }),
  20: Object.freeze({ hp: 20000, atk: 2.29, adventureTaken: 1.75, crowdAtkScale: 1.16 }),
  // 第3章からの物語の山場。修行の主も今までの式でこの表を参照する。
  21: Object.freeze({ hp: 14750, atk: 2.23, adventureTaken: 1.8, crowdAtkScale: 1.17 }),
  22: Object.freeze({ hp: 18250, atk: 2.33, adventureTaken: 1.85, crowdAtkScale: 1.18 }),
  23: Object.freeze({ hp: 22250, atk: 3.31, adventureTaken: 1.9, crowdAtkScale: 1.19 }),
  24: Object.freeze({ hp: 19750, atk: 1.45, adventureTaken: 1.95, crowdAtkScale: 1.2 }),
  25: Object.freeze({ hp: 26000, atk: 2.94, adventureTaken: 2.0, crowdAtkScale: 1.21 }),
  26: Object.freeze({ hp: 22750, atk: 1.41, adventureTaken: 2.03, crowdAtkScale: 1.22 }),
  27: Object.freeze({ hp: 27250, atk: 1.74, adventureTaken: 2.06, crowdAtkScale: 1.23 }),
  28: Object.freeze({ hp: 25750, atk: 2.93, adventureTaken: 2.09, crowdAtkScale: 1.24 }),
  29: Object.freeze({ hp: 26000, atk: 0.48, adventureTaken: 2.11, crowdAtkScale: 1.25 }),
  30: Object.freeze({ hp: 28000, atk: 1.77, adventureTaken: 2.12, crowdAtkScale: 1.26 }),
  31: Object.freeze({ hp: 27500, atk: 1.82, adventureTaken: 2.15, crowdAtkScale: 1.27 }),
  32: Object.freeze({ hp: 23750, atk: 1.51, adventureTaken: 2.18, crowdAtkScale: 1.28 }),
  33: Object.freeze({ hp: 32750, atk: 1.34, adventureTaken: 2.21, crowdAtkScale: 1.29 }),
  34: Object.freeze({ hp: 29000, atk: 0.58, adventureTaken: 2.24, crowdAtkScale: 1.3 }),
  35: Object.freeze({ hp: 29000, atk: 1.52, adventureTaken: 2.27, crowdAtkScale: 1.31 }),
  36: Object.freeze({ hp: 31000, atk: 2.21, adventureTaken: 2.3, crowdAtkScale: 1.32 }),
  37: Object.freeze({ hp: 32250, atk: 1.6, adventureTaken: 2.33, crowdAtkScale: 1.33 }),
  38: Object.freeze({ hp: 32250, atk: 3.15, adventureTaken: 2.36, crowdAtkScale: 1.34 }),
  39: Object.freeze({ hp: 30250, atk: 0.89, adventureTaken: 2.39, crowdAtkScale: 1.35 }),
  40: Object.freeze({ hp: 33750, atk: 2.73, adventureTaken: 2.42, crowdAtkScale: 1.36 }),
  41: Object.freeze({ hp: 38250, atk: 4.36, adventureTaken: 2.45, crowdAtkScale: 1.3 }),
  42: Object.freeze({ hp: 31250, atk: 1.42, adventureTaken: 2.48, crowdAtkScale: 1.28 }),
  43: Object.freeze({ hp: 39750, atk: 1.89, adventureTaken: 2.51, crowdAtkScale: 1.1 }),
  44: Object.freeze({ hp: 35750, atk: 1.43, adventureTaken: 2.54, crowdAtkScale: 1.26 }),
  45: Object.freeze({ hp: 34000, atk: 4.35, adventureTaken: 2.57, crowdAtkScale: 1.24 }),
  46: Object.freeze({ hp: 50000, atk: 1.48, adventureTaken: 2.6, crowdAtkScale: 1.22 }),
  47: Object.freeze({ hp: 53250, atk: 2.57, adventureTaken: 2.63, crowdAtkScale: 1.2 }),
  48: Object.freeze({ hp: 50250, atk: 3.92, adventureTaken: 2.66, crowdAtkScale: 1.16 }),
  49: Object.freeze({ hp: 63000, atk: 2.28, adventureTaken: 2.69, crowdAtkScale: 1.14 }),
  50: Object.freeze({ hp: 54250, atk: 2.45, adventureTaken: 2.72, crowdAtkScale: 1.1 }),
  51: Object.freeze({ hp: 41500, atk: 3.07, adventureTaken: 2.75, crowdAtkScale: 1.1 }),
  52: Object.freeze({ hp: 52000, atk: 1.69, adventureTaken: 2.78, crowdAtkScale: 1.08 }),
  53: Object.freeze({ hp: 66500, atk: 1.25, adventureTaken: 2.81, crowdAtkScale: 1.06 }),
  54: Object.freeze({ hp: 48250, atk: 1.4, adventureTaken: 2.84, crowdAtkScale: 1.04 }),
  55: Object.freeze({ hp: 52000, atk: 0.61, adventureTaken: 2.87, crowdAtkScale: 1.02 }),
  56: Object.freeze({ hp: 52750, atk: 1.36, adventureTaken: 2.9, crowdAtkScale: 1.0 }),
  57: Object.freeze({ hp: 62000, atk: 3.52, adventureTaken: 2.93, crowdAtkScale: 0.98 }),
  58: Object.freeze({ hp: 64500, atk: 4.13, adventureTaken: 2.96, crowdAtkScale: 0.96 }),
  59: Object.freeze({ hp: 61250, atk: 0.59, adventureTaken: 2.99, crowdAtkScale: 0.94 }),
  60: Object.freeze({ hp: 56250, atk: 2.12, adventureTaken: 3.02, crowdAtkScale: 0.92 }),
  61: Object.freeze({ hp: 60500, atk: 2.12, adventureTaken: 3.05, crowdAtkScale: 0.8 }),
  62: Object.freeze({ hp: 74250, atk: 1.83, adventureTaken: 3.08, crowdAtkScale: 0.79 }),
  63: Object.freeze({ hp: 60500, atk: 1.41, adventureTaken: 3.11, crowdAtkScale: 0.78 }),
  64: Object.freeze({ hp: 64250, atk: 4.63, adventureTaken: 3.14, crowdAtkScale: 0.77 }),
  65: Object.freeze({ hp: 78500, atk: 0.82, adventureTaken: 3.17, crowdAtkScale: 0.76 }),
  66: Object.freeze({ hp: 93750, atk: 2.04, adventureTaken: 3.2, crowdAtkScale: 0.74 }),
  67: Object.freeze({ hp: 86000, atk: 6.63, adventureTaken: 3.23, crowdAtkScale: 0.73 }),
  68: Object.freeze({ hp: 79000, atk: 4.63, adventureTaken: 3.26, crowdAtkScale: 0.72 }),
  69: Object.freeze({ hp: 77500, atk: 0.71, adventureTaken: 3.29, crowdAtkScale: 0.7 }),
  70: Object.freeze({ hp: 79250, atk: 1.17, adventureTaken: 3.32, crowdAtkScale: 0.68 }),
  // 第8章
  71: Object.freeze({ hp: 69500, atk: 5.6, adventureTaken: 3.35, crowdAtkScale: 0.53 }),
  72: Object.freeze({ hp: 91500, atk: 1, adventureTaken: 3.38, crowdAtkScale: 0.63 }),
  73: Object.freeze({ hp: 81000, atk: 2.37, adventureTaken: 3.41, crowdAtkScale: 0.61 }),
  74: Object.freeze({ hp: 78750, atk: 5.74, adventureTaken: 3.44, crowdAtkScale: 0.55 }),
  75: Object.freeze({ hp: 101000, atk: 2.22, adventureTaken: 3.47, crowdAtkScale: 0.58 }),
  76: Object.freeze({ hp: 89250, atk: 1.57, adventureTaken: 3.5, crowdAtkScale: 0.56 }),
  77: Object.freeze({ hp: 130500, atk: 3.04, adventureTaken: 3.53, crowdAtkScale: 0.55 }),
  78: Object.freeze({ hp: 109000, atk: 5.02, adventureTaken: 3.56, crowdAtkScale: 0.5 }),
  79: Object.freeze({ hp: 102500, atk: 0.72, adventureTaken: 3.59, crowdAtkScale: 0.52 }),
  80: Object.freeze({ hp: 95250, atk: 1.48, adventureTaken: 3.62, crowdAtkScale: 0.5 }),
  // 第9章
  81: Object.freeze({ hp: 111500, atk: 5.97, adventureTaken: 3.65, crowdAtkScale: 0.57 }),
  82: Object.freeze({ hp: 108750, atk: 2.34, adventureTaken: 3.68, crowdAtkScale: 0.48 }),
  83: Object.freeze({ hp: 147250, atk: 3.34, adventureTaken: 3.71, crowdAtkScale: 0.47 }),
  84: Object.freeze({ hp: 106250, atk: 4.72, adventureTaken: 3.74, crowdAtkScale: 0.46 }),
  85: Object.freeze({ hp: 126250, atk: 3.51, adventureTaken: 3.77, crowdAtkScale: 0.44 }),
  86: Object.freeze({ hp: 148500, atk: 2.48, adventureTaken: 3.8, crowdAtkScale: 0.43 }),
  87: Object.freeze({ hp: 123500, atk: 1.88, adventureTaken: 3.83, crowdAtkScale: 0.31 }),
  88: Object.freeze({ hp: 142500, atk: 5.69, adventureTaken: 3.86, crowdAtkScale: 0.3 }),
  89: Object.freeze({ hp: 140750, atk: 2.27, adventureTaken: 3.89, crowdAtkScale: 0.4 }),
  90: Object.freeze({ hp: 186500, atk: 3.38, adventureTaken: 3.92, crowdAtkScale: 0.39 }),
  // 第10章
  91: Object.freeze({ hp: 164750, atk: 3.4, adventureTaken: 3.95, crowdAtkScale: 0.37 }),
  92: Object.freeze({ hp: 149750, atk: 5.04, adventureTaken: 3.98, crowdAtkScale: 0.4 }),
  93: Object.freeze({ hp: 153500, atk: 1.83, adventureTaken: 4.01, crowdAtkScale: 0.37 }),
  94: Object.freeze({ hp: 166250, atk: 1.11, adventureTaken: 4.04, crowdAtkScale: 0.36 }),
  95: Object.freeze({ hp: 165250, atk: 3.38, adventureTaken: 4.07, crowdAtkScale: 0.35 }),
  96: Object.freeze({ hp: 155250, atk: 0.65, adventureTaken: 4.1, crowdAtkScale: 0.32 }),
  97: Object.freeze({ hp: 188750, atk: 1.65, adventureTaken: 4.13, crowdAtkScale: 0.34 }),
  98: Object.freeze({ hp: 166500, atk: 5.83, adventureTaken: 4.16, crowdAtkScale: 0.39 }),
  99: Object.freeze({ hp: 191000, atk: 1.02, adventureTaken: 4.19, crowdAtkScale: 0.26 }),
  100: Object.freeze({ hp: 193000, atk: 1.01, adventureTaken: 4.22, crowdAtkScale: 0.32 }),
  // 第11章
  101: Object.freeze({ hp: 140000, atk: 1.9, adventureTaken: 4.25, crowdAtkScale: 0.31 }),
  102: Object.freeze({ hp: 188250, atk: 2.87, adventureTaken: 4.28, crowdAtkScale: 0.3 }),
  103: Object.freeze({ hp: 175250, atk: 2.58, adventureTaken: 4.31, crowdAtkScale: 0.3 }),
  104: Object.freeze({ hp: 169000, atk: 0.8, adventureTaken: 4.34, crowdAtkScale: 0.29 }),
  105: Object.freeze({ hp: 185750, atk: 6.03, adventureTaken: 4.37, crowdAtkScale: 0.23 }),
  106: Object.freeze({ hp: 206250, atk: 2.69, adventureTaken: 4.4, crowdAtkScale: 0.28 }),
  107: Object.freeze({ hp: 268250, atk: 3.75, adventureTaken: 4.43, crowdAtkScale: 0.28 }),
  108: Object.freeze({ hp: 200000, atk: 6.38, adventureTaken: 4.46, crowdAtkScale: 0.27 }),
  109: Object.freeze({ hp: 211750, atk: 2.2, adventureTaken: 4.49, crowdAtkScale: 0.3 }),
  110: Object.freeze({ hp: 206500, atk: 5.21, adventureTaken: 4.52, crowdAtkScale: 0.26 }),
  // 第12章
  111: Object.freeze({ hp: 223500, atk: 8.38, adventureTaken: 4.55, crowdAtkScale: 0.25 }),
  112: Object.freeze({ hp: 227750, atk: 4.8, adventureTaken: 4.58, crowdAtkScale: 0.25 }),
  113: Object.freeze({ hp: 184750, atk: 2.07, adventureTaken: 4.61, crowdAtkScale: 0.25 }),
  114: Object.freeze({ hp: 243250, atk: 2.77, adventureTaken: 4.64, crowdAtkScale: 0.24 }),
  115: Object.freeze({ hp: 208500, atk: 0.75, adventureTaken: 4.67, crowdAtkScale: 0.24 }),
  116: Object.freeze({ hp: 231750, atk: 2.8, adventureTaken: 4.7, crowdAtkScale: 0.23 }),
  117: Object.freeze({ hp: 239750, atk: 3.85, adventureTaken: 4.73, crowdAtkScale: 0.23 }),
  118: Object.freeze({ hp: 228750, atk: 7.22, adventureTaken: 4.76, crowdAtkScale: 0.22 }),
  119: Object.freeze({ hp: 243750, atk: 4.26, adventureTaken: 4.79, crowdAtkScale: 0.22 }),
  120: Object.freeze({ hp: 266000, atk: 6.75, adventureTaken: 4.82, crowdAtkScale: 0.22,
    phases: Object.freeze([
      Object.freeze({ hp: 88500, name: 'ムー', look: 'BqMoo' }), // 1つ目の姿(絵は魔王ムー)
      Object.freeze({ hp: 88750, name: 'ムー', look: 'BqAwakeMoo' }), // 2つ目の姿(絵は覚醒ムー)
      Object.freeze({ hp: 88750, name: 'ムー', look: 'BqFadingMoo' }), // 3つ目の姿(絵は♪ぽっけ♪の A 案)
    ]),
  }),
});
const beatQuestStoryBossBaseOf = (no) => {
  const f = BEAT_QUEST_STORY_FOES[no]; if (!f) return null;
  const k = 0.45 + 0.055 * (no - 1);
  // 行に hp・atk がある話(第1章 第3話〜)はその数字。敵の Lv は話の番号(攻撃の倍率から出すと Lv がずれる)
  //   手下・2戦目は式のまま(crowd・39-beat-quest-turn.jsx の beatQuestRunPlan が読む)。遠征1回の長さを変えない
  if (Number.isFinite(f.hp) && Number.isFinite(f.atk)) return { kind: 'boss', id: `bq_story_${no}`, sp: f.sp, ...(f.look ? { look: f.look } : {}), name: f.name, songId: f.song || beatQuestMinionSongOf(f.sp), hp: f.hp, atk: f.atk, lv: no, speed: beatQuestSpeedOf(f.sp, no) + (Number(f.spd) || 0), crowd: { hp: Math.round(1250 * k), atk: Math.round(k * 100) / 100 } };
  return { kind: 'boss', id: `bq_story_${no}`, sp: f.sp, ...(f.look ? { look: f.look } : {}), name: f.name, songId: f.song || beatQuestMinionSongOf(f.sp), hp: Math.round(1250 * k), atk: Math.round(k * 100) / 100, speed: beatQuestSpeedOf(f.sp, no) + (Number(f.spd) || 0) };
};
const beatQuestStoryBossOf = (no) => {
  const base = beatQuestStoryBossBaseOf(no), tune = BEAT_QUEST_STORY_BALANCE[no];
  if (!base || !tune) return base;
  const { speedUp = 0, crowdAtkScale = 1, ...stats } = tune;
  // 固定の敵HP。隊の経験値・武器に追従させないので、同じ敵で育成したぶん楽になる。
  const crowdHpScale = [1, 1.72, 1.508, 1.50, 1.95, 2.376, 2.27, 2.30, 2.33, 2.36, 2.385][no] || 2.40;
  const crowd = base.crowd || base;
  return { ...base, ...stats, speed: base.speed + speedUp,
    ...(Number.isFinite(base.lv) ? {} : { lv: beatQuestFoeLvOf(base) }),
    crowd: { hp: Math.round(crowd.hp * crowdHpScale), atk: crowdAtkScale === 1 ? crowd.atk : Math.round(crowd.atk * crowdAtkScale * 100) / 100 } };
};
// 開いている話: 第1話は初めから。ほかは前の話の山場に勝ったら
const beatQuestStoryOpenNo = (p, no) => no === 1 || p.cleared.includes(no - 1);
// お話の画面(60-app.jsx)へ渡す、回想の一覧に載せない台本(id: bq_ch1_ep<番号>_start / _end)。
//   始まり = 題の札(第1話は届いたソフトから)+始まり+宝箱・宿屋・寄り道・仲間の話+ボスの前 / 終わり = 終わり(第10話は章末まで)
//   replayId … 最後まで見たら回想を開く id(終わりだけ)。noEnding … 終わりの札を出さない(遊びの途中で流すので)
const beatQuestLiveStoryOf = (id) => {
  const m = /^bq_ch(\d+)_ep(\d+)_(start|end|pre|post|prologue|gift|mid|plaza)$/.exec(String(id || ''));
  if (m?.[3] === 'prologue' && (typeof beatQuestPrologueNo !== 'function' || !beatQuestPrologueNo(id))) return null;
  if (m?.[3] === 'plaza' && id !== 'bq_ch1_ep2_plaza') return null;
  const at = m ? beatQuestStoryChapterAt(Number(m[1])) : null; if (!at) return null;
  const no = at.base + Number(m[2]), ep = beatQuestStoryEpisode(no); if (!ep || ep.no !== Number(m[2])) return null;
  m.splice(1, 1); // 下は [全体, 話, 場面] の並びで読む
  // 行の並びと場面の曲は data/assistants.js の beatQuestStoryLines(回想と同じ並び・r1213-005 で曲を付けた)
  if (m[2] === 'prologue' || m[2] === 'plaza') return { id, title: m[2] === 'plaza' ? 'ビートクエスト ～広場のひと休み～' : 'ビートクエスト 第0章 ～朝の鐘が鳴ったら～', script: m[2] === 'plaza' ? [...BEAT_QUEST_STORY_PLAZA] : beatQuestPrologueRows(Number(m[1])), noEnding: true };
  // pre / post … 始まりを、相棒を選ぶ行(pickHere)の前と後に分けた物(第1話・最初の相棒 12/14)。後ろ半分の頭には、そこまでの背景と曲を付ける
  const full = typeof beatQuestStoryLines === 'function' ? beatQuestStoryLines(no, m[2] === 'end' || m[2] === 'mid' ? m[2] : 'start') : [];
  const cut = full.findIndex((l) => l && l.pickHere);
  let script = full;
  // 武器を受け取る場面(山場の前)。始まりの終わりの背景と曲のまま流す。勝った後に受け取る話(第3話)は、受け取った時だけ終わりの頭に足す
  if (m[2] === 'gift') {
    const boss = Array.isArray(ep.mid) && !beatQuestSceneSeen.has(`${no}-boss`) ? beatQuestStoryLines(no, 'boss') : [], before = boss.length ? boss : full;
    const last = (k) => before.reduce((x, l) => (l && l[k]) || x, ''), bg = last('bg'), bgm = last('bgm'), s = BEAT_QUEST_STORE.get(), rows = s.armOk && beatQuestArmGiftLeft(s.arms, no, 'before').length ? beatQuestArmGiftScript(no) : [];
    script = boss.length ? [...boss, ...rows] : rows.length ? [{ ...rows[0], ...(bg ? { bg } : {}), ...(bgm ? { bgm } : {}) }, ...rows.slice(1)] : []; if (!script.length) return null;
  }
  if (m[2] === 'end' && beatQuestArmGiftFresh.has(no)) { const rows = beatQuestArmGiftScript(no, 'after'); if (rows.length) script = [{ ...rows[0], ...(full[0] && full[0].bg ? { bg: full[0].bg } : {}), ...(full[0] && full[0].bgm ? { bgm: full[0].bgm } : {}) }, ...rows.slice(1), ...full]; }
  if (m[2] === 'pre') {
    script = cut < 0 ? full : full.slice(0, cut + 1);
  }
  else if (m[2] === 'post') {
    script = cut < 0 ? [] : full.slice(cut + 1);
    if (script.length) {
      const before = full.slice(0, cut + 1); const last = (k) => { for (let i = before.length - 1; i >= 0; i--) if (before[i] && before[i][k]) return before[i][k]; return ''; };
      const bg = script[0].bg || last('bg'), bgm = script[0].bgm || last('bgm');
      script = [{ ...script[0], ...(bg ? { bg } : {}), ...(bgm ? { bgm } : {}) }, ...script.slice(1)];
    }
  }
  return { id, title: `ビートクエスト 第${at.ch.chapter}章 第${ep.no}話 ～${ep.title}～`, script, noEnding: true, ...(m[2] === 'end' ? { replayId: beatQuestStoryIdOf(no) } : {}) };
};
// お話を流して、閉じたら after を呼ぶ(60-app.jsx が window.mhBeatQuestPlayStory を置く。無いときはすぐ after)
let beatQuestStoryAfter = null;
const beatQuestPlayStory = (id, after) => {
  if (typeof window === 'undefined' || typeof window.mhBeatQuestPlayStory !== 'function' || !beatQuestLiveStoryOf(id)) { if (after) after(); return; }
  beatQuestStoryAfter = { id, after };
  window.mhBeatQuestPlayStory(id);
};
// お話の画面が閉じたとき(最後まで見た・スキップした)に 60-app.jsx が呼ぶ
const beatQuestStoryClosed = (id) => {
  const a = beatQuestStoryAfter; if (!a || a.id !== id) return;
  beatQuestStoryAfter = null;
  try { if (a.after) a.after(); } catch (_) { /* 遊びは止めない */ }
};
// 読めなかった(読み込みが失敗した)ときは null。null のときは書かない(前の記録を空で上書きしない・r1212-002 点検係の指摘)
//   保存が無い・形が壊れている(物でない)ときは空から(壊れた値には戻せる中身が無い)
//   storeGet は読めないときも既定値を返す(例外を出さない)ので、既定値が返ったら置き場を直に見て「無い」と「読めない」を分ける
const BEAT_QUEST_STORY_NONE = Object.freeze({ none: true });
const beatQuestStoryLoad = async () => beatQuestArmReachNote(await beatQuestStoryRead());
const beatQuestStoryRead = async () => {
  try {
    const raw = await storeGet(BEAT_QUEST_STORY_KEY, BEAT_QUEST_STORY_NONE, false);
    if (raw !== BEAT_QUEST_STORY_NONE) return beatQuestStoryNormalize(raw);
    if (typeof window === 'undefined' || !window.localStorage) return beatQuestStoryNormalize(null);
    const text = window.localStorage.getItem(BEAT_QUEST_STORY_KEY); // 読めなければ例外 → null
    if (text === null) return beatQuestStoryNormalize(null); // 本当に無い
    try { return beatQuestStoryNormalize(JSON.parse(text)); } catch (_) { return beatQuestStoryNormalize(null); } // 壊れた値は storeGet が控えに写してある
  } catch (_) { return null; }
};
// 1話に印を付けて書く(ほかの記録と同じ1本の列)。読めない・書けないときは null。決着側で一度だけやり直し、戦いとお話は止めない。
const beatQuestStoryMark = async (field, no) => {
  let had = false;
  const ok = await BEAT_QUEST_STORE.update((s) => { had = s.storyOk && s.story[field].includes(no); return had || !s.storyOk ? null : { story: beatQuestStoryWith(s.story, field, no) }; });
  return ok || had ? beatQuestArmReachNote(BEAT_QUEST_STORE.get().story) : null;
};
// 物語の遠征を始める(3戦目がその話の山場の敵)。始まりのお話を初めてのときだけ流してから
//   進み具合を読めなかったときは始めずに false(一覧の窓がやり直しを出す)
const beatQuestStoryCanSkip = (p, no, starter) => !!(p && p.cleared.includes(no) && starter && !beatQuestStarterJoinFor(starter, no).length);
// 進行の印は結果を開くより先に付く。出発時の初回フラグで、終幕を再戦が追い越さないようにする(この戦闘だけの値)。
const beatQuestStoryEndingFirst = (b) => !!(b?.over === 'win' && b.run?.story && b.run.firstClear === true && !b.run.replayPlan);
const beatQuestResultFoeCount = (run, won) => {
  // 山場だけの再戦は、勝ったときだけ物語全体の報酬を受ける。敗北では飛ばした手下を倒した扱いにしない。
  const short = !!(run.story && run.replayPlan?.length);
  const total = short ? run.replayPlan.length : run.foes.length;
  return { total, down: short ? (won ? total : 0) : Math.min(total, run.step + (won ? 1 : 0)) };
};
const beatQuestStoryBegin = async (no, tier, skip = false, previous = null, replayStory = false) => {
  const boss = beatQuestStoryBossOf(no); if (!boss) return false;
  const p = await beatQuestStoryLoad();
  if (!p) return false;
  if (!previous && !BEAT_QUEST_STORE.get().battle) await beatQuestArmGiftLate(p).catch(() => false); // 読めなくて渡せなかった武器を、出発の前に
  const starter = BEAT_QUEST_STORE.get().starter;
  const go = (direct = false) => BEAT_QUEST_STORE.update((s) => {
    if (previous) {
      if (s.battle !== previous || !previous.over || !previous.run?.ended || previous.run.story !== no) return null;
      if (beatQuestStoryEndingFirst(previous) || (previous.run.drop?.length && !previous.run.dropTaken)) return null;
    } else if (direct && s.battle) return null;
    if (beatQuestStarterJoinFor(s.starter, no).length) return null; // この話までの仲間が入っていないまま、戦いを始めない
    const party = beatQuestFieldParty(s.party, s.starter), equip = beatQuestEquipOf(s, true);
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const at = beatQuestStoryAt(no);
    let battle;
    if (direct) {
      const replayPlan = beatQuestRunPlan({ party, boss, seed });
      const foe = replayPlan[replayPlan.length - 1];
      battle = beatQuestTurnStart({ party, boss: foe, tier, equip, progression: true, ch: at ? at.ch.chapter : 1 });
      battle.run = { step: 0, foes: [foe], exp: 0, bossDealt: 0, ended: false, gained: 0, seed, replayPlan };
    } else {
      battle = beatQuestRunStart({ party, boss, tier, seed, equip, progression: true, ch: at ? at.ch.chapter : 1 });
    }
    battle.run = { ...battle.run, story: no, ch: at ? at.ch.chapter : 1, firstClear: !p.cleared.includes(no) };
    return { battle, last: null };
  });
  // 初回で負けた話は同じ物語の戦いから。クリア済みの話だけ山場から再戦する。
  //   仲間の加入が残っていない記録なら、先に加入を保存してから
  if (previous) { const due = starter ? beatQuestStarterJoinFor(starter, no) : []; return starter && (!due.length || await beatQuestStarterJoinSave(due).catch(() => false)) ? go(beatQuestStoryCanSkip(p, no, BEAT_QUEST_STORE.get().starter)) : false; }
  if (skip) return beatQuestStoryCanSkip(p, no, starter) ? go(true) : false;
  const started = () => { void beatQuestStoryMark('started', no).catch(() => null).then(() => go(false)); };
  // 第1話で相棒を選んでいなければ(mh_beat_quest_starter_v2 が無い)、始まりの途中で選ぶ(最初の相棒 12/14)。
  //   前半(選ぶ行まで)→ 選ぶ画面 → 相棒と隊を書く → 後半 → 戦い。
  //   書けなかった時は後半と戦いへ進まず、選ぶ画面に戻す(別の隊で戦わせない・12/17 全員1から)。「やめる」で閉じれば次に第1話を始めた時にもう一度選ぶ
  if (no === 1 && !starter) {
    const pre = beatQuestStoryIdOf(1, 'pre'); // 第0章は、第1・6・9話を初めて終えた後の回想で見せる
    const pick = (sp) => {
      void beatQuestStarterSave(sp).catch(() => false).then((ok) => {
        if (!ok && !BEAT_QUEST_STORE.get().starter) { beatQuestStarterAsk(pick, '相棒を記録できませんでした。もう一度選んでください。'); return; }
        // 選んだ直後に名前と染め(⑦・飛ばしてよい)→ 後半のお話
        beatQuestLookAskStory([sp], 'pick', () => beatQuestPlayStory(beatQuestStoryIdOf(1, 'post'), started));
      });
    };
    // 前半の前にオープニング(社長 12/17・相棒が決まるまで・飛ばせる・39-beat-quest-starter.jsx)
    beatQuestOpeningPlay(() => beatQuestPlayStory(pre, () => beatQuestStarterAsk(pick)));
    return true;
  }
  // 第2話・第3話で物語の仲間が入る。入るときは、始まりを見たことがあってももう一度流す(仲間が入る行が始まりにある)
  const join = beatQuestStarterJoinFor(starter, no);
  if (!replayStory && p.started.includes(no) && !join.length) { void go(); return true; }
  // 印を書けなくても(失敗・読めない)戦いには進む
  //   仲間が入ったら、お話のすぐ後に名前と染め(⑦・飛ばしてよい)
  beatQuestPlayStory(beatQuestStoryIdOf(no, 'start'), () => {
    if (!join.length) { started(); return; }
    // 1回だけやり直す。だめなら戦いを始めず、地図で知らせる。「もう一度保存」を押すと、同じ所から続ける
    const save = () => beatQuestStarterJoinSave(join).catch(() => false);
    const step = () => { void save().then((ok) => ok || save()).then((ok) => { if (ok || !beatQuestStarterJoinFor(BEAT_QUEST_STORE.get().starter, no).length) beatQuestLookAskStory(join, 'join', started); else beatQuestStartFail('仲間の加入を保存できませんでした。', step); }); };
    step();
  });
  return true;
};
// 仲間の加入を保存できなかった時に、地図へ知らせる(仲間のいないまま戦いを始めない)
//   again … その場でもう一度保存して、続きへ進む
const BEAT_QUEST_START_FAIL = { v: null };
const beatQuestStartFail = (text, again) => { BEAT_QUEST_START_FAIL.v = { text, again }; if (typeof window !== 'undefined') window.dispatchEvent(new Event('mh-beat-quest-start-fail')); };
// 相棒を書く(相棒のキーと隊を1つの印でまとめて確定)。左 = 相棒・中と右 = 第2話・第3話の仲間
const beatQuestStarterSave = (sp) => BEAT_QUEST_STORE.update((s) => {
  if (s.starter || !beatQuestStarterOffer().includes(sp)) return null;
  return { starter: { v: 1, pick: sp, joined: [] }, party: beatQuestStarterParty(s.party, sp) };
});
// 物語の仲間が入る(相棒のキーだけ書く。隊の並びは相棒を選んだ時に入れてある)
const beatQuestStarterJoinSave = (list) => BEAT_QUEST_STORE.update((s) => {
  if (!s.starter) return null;
  const next = beatQuestNormalizeStarter({ ...s.starter, joined: [...s.starter.joined, ...list] });
  return next && next.joined.length > s.starter.joined.length ? { starter: next } : null;
});
// 物語の遠征が終わったとき(beatQuestTurnDone から)。勝てば印を付け、終わりのお話を流す
//   play … 終わりのお話もすぐ流すか。遠征の決着では印だけ先に付け(結果の画面の途中で閉じても進み具合は残る)、お話は結果の画面を閉じたときに流す(r1213-005 一連の流れ)
const beatQuestStoryFinish = (no, won, play = true, result = null) => {
  if (!won) return;
  // 読めない・書けないときは1回だけ読み直して再試行する。再試行に失敗してもお話は流す。
  const mark = () => beatQuestStoryMark('cleared', no).catch(() => null);
  void mark().then((saved) => saved || mark()).then(async (saved) => { if (saved) await beatQuestArmGiftLate(saved, no).catch(() => false); return saved; }).then((saved) => {
    // 結果と地図にだけ残す。次の戦いが始まっていれば古い通知を出さない。
    if (result) void BEAT_QUEST_STORE.update((s) => s.last === result
      ? { last: { ...result, storySaving: false, storySaveFailed: !saved } } : null);
    if (play) beatQuestPlayStory(beatQuestStoryIdOf(no, 'end'), null);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('mh-beat-quest-story'));
  });
};
// いま横の低い画面に見えているか(端末を横にした・横向きボタンで器を回した の両方。モンヒロビートの向きと同じ値を読む)。
//   器を回したときは CSS の landscape が当たらないので、画面の根に .mhbq-wide / .mhbh-wide を付けて横の形にする(アストラ #9792 の考えを main へ移した)
const beatQuestWideNow = () => {
  if (typeof window === 'undefined' || typeof orientationIsLandscape !== 'function' || !orientationIsLandscape()) return false;
  const rotated = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
  return (rotated ? window.innerWidth : window.innerHeight) <= 560;
};
const useBeatQuestWide = () => {
  const [wide, setWide] = React.useState(beatQuestWideNow);
  React.useEffect(() => {
    const on = () => setWide(beatQuestWideNow());
    on();
    const off = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.subscribe === 'function' ? RHYTHM_VIEW_ROTATION.subscribe(on) : null;
    window.addEventListener('resize', on);
    return () => { if (typeof off === 'function') off(); window.removeEventListener('resize', on); };
  }, []);
  // 窓(ModalSheet)は画面の外の根に出るので、横のあいだだけ body に印を付ける
  React.useEffect(() => { if (!wide) return undefined; document.body.classList.add('mhbq-wide-sheets'); return () => document.body.classList.remove('mhbq-wide-sheets'); }, [wide]);
  return wide;
};
// 見出しの右の「横向きにする」ボタン(ゲームのほかの所と同じ部品・28-rhythm-shared.jsx)
const beatQuestTurnButton = () => (typeof RhythmOrientationButton === 'function' ? <RhythmOrientationButton /> : null);
// 頭の札の右に、ほかの物(持ち物の数・図鑑など)と並べて横向きボタンを置く(社長 12/13「全画面」・12/15 抜けていた戦い・装備の画面へ)。
//   ビートクエストの画面の頭の札はどれもこれか beatQuestTurnButton を通す(tools/mode/beat-quest-turn-button-check.js が見張る)
const beatQuestHeadRight = (x = null) => (x ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>{x}{beatQuestTurnButton()}</span> : beatQuestTurnButton());
// 入口の頭の札に置く「オプション」(r1223-885)。形は隣の横向きボタン・言葉はモード選びの「オプション」と同じ。開くのはモンヒロビートと同じ画面・同じ設定
const BeatQuestOptionsButton = ({ onOpen }) => (
  <button type="button" data-rhythm-hub-options aria-label="オプション" onClick={onOpen}
    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-900/80 leading-none text-slate-100" style={{ paddingInline: 7 }}><span className="whitespace-nowrap text-[10px] font-black leading-none">オプション</span></button>
);
// ── 修行の場(2026-12-13 r1213-005 社長「物語のほうにレベル上げ用のまっぷとかないの？」→ 選択「章ごとの修行マップ(何度でも・回数の制限なし)」) ──
// 地図の修行場で、その土地の主と1戦。物語の会話や手下戦は入れない。
//   経験値は選んだLvに応じて調整。落とし物は旧修行の3回分を1画面にまとめる。
//   今週の最大ダメージ・ランキング・覚醒の魂には数えない。
//   開くのは after の話の山場に勝ったら(物語の進み具合 mh_beat_quest_story_v2 を読むだけ・その進行データはそのまま)。全会場で1日5回まで
//   foes … 手下の顔ぶれ(最後の1体が、その土地の主の種族)。lv … 旧3連戦の基準。現在の主の強さは選んだ Lv で決まる(beatQuestTrainLord)
const BEAT_QUEST_TRAIN_SPOTS = Object.freeze({
  1: Object.freeze([
    Object.freeze({ id: 'c1_gate', lo: 1, hi: 8, name: '城門の外の草原', lord: '草原のボス', after: 2, lv: 3, pic: 'images/story-bg/bq_field_gate.webp', foes: Object.freeze(['Mocchi', 'Plant', 'Ham']) }),
    Object.freeze({ id: 'c1_windmill', lo: 4, hi: 11, name: '風車の丘', lord: '丘のボス', after: 4, lv: 5, pic: 'images/story-bg/bq_windmill_hill.webp', foes: Object.freeze(['Plant', 'Mocchi', 'Pixie']) }),
    Object.freeze({ id: 'c1_wheat', lo: 6, hi: 14, name: '麦畑の迷路', lord: '迷路のボス', after: 5, lv: 7, pic: 'images/story-bg/bq_wheat_maze.webp', foes: Object.freeze(['Ham', 'Mocchi', 'Suezo']) }),
    Object.freeze({ id: 'c1_cave', lo: 8, hi: 16, name: 'ささやきの洞くつ', lord: '洞くつのボス', after: 7, lv: 9, pic: 'images/story-bg/bq_whisper_cave.webp', foes: Object.freeze(['Ghost', 'Plant', 'Spooky']) }),
  ]),
  // 第2章 港町ミナトーン(2026-12-13)。after・lv は通し番号(第2章第1話 = 11)。絵はチャッピー作の港町の絵(原本 tools/art-sources/beat-quest-ch2/received/)の小さい版
  2: Object.freeze([
    Object.freeze({ id: 'c2_breakwater', lo: 12, hi: 20, name: '霧の防波堤', lord: '防波堤のボス', after: 11, lv: 13, pic: 'images/story-bg/bq2_spot_breakwater.jpg', foes: Object.freeze(['Undine', 'Oboro', 'Ark']) }),
    Object.freeze({ id: 'c2_pier', lo: 14, hi: 22, name: '桟橋の裏', lord: '桟橋のボス', after: 14, lv: 15, pic: 'images/story-bg/bq2_spot_pier_back.jpg', foes: Object.freeze(['Oboro', 'Tiger', 'MelWhip']) }),
    Object.freeze({ id: 'c2_reef', lo: 16, hi: 24, name: '夜の岩場', lord: '岩場のボス', after: 15, lv: 17, lordAtk: 0.88, pic: 'images/story-bg/bq2_spot_night_reef.jpg', foes: Object.freeze(['Snegurochka', 'Undine', 'Tiger']) }),
    Object.freeze({ id: 'c2_undersea', lo: 18, hi: 26, name: '海底のほら穴', lord: 'ほら穴のボス', after: 17, lv: 19, pic: 'images/story-bg/bq2_spot_undersea_cave.jpg', foes: Object.freeze(['Ark', 'Snegurochka', 'Yaobikuni']) }),
  ]),
  // 宝箱の島。最後の1体が現在の1戦の主。地図の小窓は島の場面絵を使う。
  3: Object.freeze([
    Object.freeze({ id: 'c3_beach', lo: 22, hi: 30, name: '貝殻の砂浜', lord: '砂浜のボス', after: 21, lv: 23, pic: 'images/story-bg/bq3_bg_beach.jpg', foes: Object.freeze(['Oboro', 'Ark', 'Undine']) }),
    Object.freeze({ id: 'c3_grove', lo: 24, hi: 32, name: '浜の林の奥', lord: '林のボス', after: 22, lv: 25, pic: 'images/story-bg/bq3_bg_grove.jpg', foes: Object.freeze(['Ham', 'Pixie', 'BqMimic']) }),
    Object.freeze({ id: 'c3_hill', lo: 26, hi: 34, name: '薬草畑の坂', lord: '坂のボス', after: 25, lv: 27, pic: 'images/story-bg/bq3_bg_herb_hill.jpg', foes: Object.freeze(['Ghost', 'Ham', 'Plant']) }),
    Object.freeze({ id: 'c3_quay', lo: 28, hi: 36, name: '荷揚げ場の桟橋', lord: '桟橋のボス', after: 26, lv: 29, pic: 'images/story-bg/bq3_bg_island_quay.jpg', foes: Object.freeze(['Yaobikuni', 'Illumine', 'Monol']) }),
  ]),
  // 炎の山 ベルカント城。絵は場面の仮置きと同じ既存素材。
  4: Object.freeze([
    Object.freeze({ id: 'c4_gate', lo: 32, hi: 40, name: '城門の訓練庭', lord: '訓練庭のボス', after: 31, lv: 33, pic: 'images/story-bg/bq4_bg_yard.webp', foes: Object.freeze(['Mitarashi', 'Ham', 'Tiger']) }),
    Object.freeze({ id: 'c4_stairs', lo: 34, hi: 42, name: '灰の石段', lord: '石段のボス', after: 33, lv: 35, pic: 'images/story-bg/bq4_bg_stairs.webp', foes: Object.freeze(['Monol', 'Mitarashi', 'Eiki']) }),
    Object.freeze({ id: 'c4_flue', lo: 36, hi: 44, name: '排煙樋のわき道', lord: '煙道のボス', after: 35, lv: 37, pic: 'images/story-bg/bq4_bg_flue.webp', foes: Object.freeze(['Eiki', 'Ghost', 'Spooky']) }),
    Object.freeze({ id: 'c4_gallery', lo: 38, hi: 46, name: '鐘楼の回廊', lord: '回廊のボス', after: 38, lv: 39, pic: 'images/story-bg/bq4_bg_gallery.webp', foes: Object.freeze(['Dreamy', 'Kuromy', 'BqTrumpet']) }),
  ]),
  // 迷いの森。木立の縁から根穴まで、台本に沿って寄り道を開く。
  5: Object.freeze([
    Object.freeze({ id: 'c5_canopy', lo: 42, hi: 50, name: '木立の縁', lord: '木立のボス', after: 41, lv: 43, pic: 'images/story-bg/forest_morning.jpg', foes: Object.freeze(['Ham', 'Mocchi', 'Pixie']) }),
    Object.freeze({ id: 'c5_roots', lo: 44, hi: 52, name: '木の根の広場', lord: '広場のボス', after: 43, lv: 45, pic: 'images/story-bg/forest_deep.jpg', foes: Object.freeze(['Mocchi', 'Pixie', 'Plant']) }),
    Object.freeze({ id: 'c5_brook', lo: 46, hi: 54, name: '小川の飛び石', lord: '小川のボス', after: 45, lv: 47, pic: 'images/story-bg/bq3_bg_grove.jpg', foes: Object.freeze(['Oboro', 'Ham', 'Undine']) }),
    Object.freeze({ id: 'c5_hollow', lo: 48, hi: 56, name: '切り株の根穴', lord: '根穴のボス', after: 47, lv: 49, pic: 'images/story-bg/bq_whisper_cave.webp', foes: Object.freeze(['Zan', 'Ghost', 'Yggdrasil']) }),
  ]),
  // 雷の峠。第1・3・5・7話を終えると順に開く。
  7: Object.freeze([
    Object.freeze({ id: 'c7_turn', lo: 62, hi: 70, name: 'つづら折り', lord: '岩棚のボス', after: 61, lv: 63, pic: 'images/story-bg/bq_great_rock.webp', foes: Object.freeze(['Kuromy', 'Zan', 'Monol']) }),
    Object.freeze({ id: 'c7_stones', lo: 64, hi: 72, name: '道直し場の石段', lord: '石段のボス', after: 63, lv: 65, pic: 'images/story-bg/bq_watchtower.webp', foes: Object.freeze(['Golem', 'Monol', 'KenshiMocchi']) }),
    Object.freeze({ id: 'c7_gorge', lo: 66, hi: 74, name: '稲妻沢の淵', lord: '沢のボス', after: 65, lv: 67, pic: 'images/story-bg/bq2_bg_fog_bridge.jpg', foes: Object.freeze(['Undine', 'Pixie', 'Mitarashi']) }),
    Object.freeze({ id: 'c7_ridge', lo: 68, hi: 76, name: '黒旗の尾根', lord: '尾根のボス', after: 67, lv: 69, pic: 'images/story-bg/bq_op_04_rock.jpg', foes: Object.freeze(['Zan', 'Kuromy', 'Golem']) }),
  ]),
  // からくりの町。第1・3・5・7話を終えると順に開く。
  8: Object.freeze([
    Object.freeze({ id: 'c8_bridge', lo: 72, hi: 80, name: '導線橋の下', lord: '導線のボス', after: 71, lv: 73, pic: 'images/story-bg/bq2_bg_breakwater_dawn.jpg', foes: Object.freeze(['Ark', 'Spooky', 'MelWhip']) }),
    Object.freeze({ id: 'c8_bench', lo: 74, hi: 82, name: '工房の作業台', lord: '作業台のボス', after: 73, lv: 75, pic: 'images/story-bg/bq_town_shop.jpg', foes: Object.freeze(['Monol', 'Suezo', 'Ark']) }),
    Object.freeze({ id: 'c8_cog', lo: 76, hi: 84, name: '歯車の置き場', lord: '歯車のボス', after: 75, lv: 77, pic: 'images/story-bg/bq3_bg_storehouse.jpg', foes: Object.freeze(['KenshiMocchi', 'Golem', 'Monol']) }),
    Object.freeze({ id: 'c8_dial', lo: 78, hi: 86, name: '文字盤の足場', lord: '足場のボス', after: 77, lv: 79, pic: 'images/story-bg/bq0_bell_tower.jpg', foes: Object.freeze(['Pixie', 'MelWhip', 'Suezo']) }),
  ]),
  // 砂の楽市。第51・53・55・57話のあと、横丁、日陰、岩場、風穴の順で修行が開く。
  6: Object.freeze([
    Object.freeze({ id: 'c6_awning', lo: 52, hi: 60, name: '布屋根の横丁', lord: '横丁のボス', after: 51, lv: 53, pic: 'images/story-bg/bq_town_shop.jpg', foes: Object.freeze(['Suezo', 'Ham', 'Melody']) }),
    Object.freeze({ id: 'c6_shade', lo: 54, hi: 62, name: '水差しの休み場', lord: '日陰のボス', after: 53, lv: 55, pic: 'images/story-bg/bq_inn_room.webp', foes: Object.freeze(['Pixie', 'Undine', 'Suezo']) }),
    Object.freeze({ id: 'c6_ridge', lo: 56, hi: 64, name: '砂見台の岩場', lord: '岩場のボス', after: 55, lv: 57, pic: 'images/story-bg/bq_great_rock.webp', foes: Object.freeze(['Monol', 'Ark', 'Golem']) }),
    Object.freeze({ id: 'c6_tunnel', lo: 58, hi: 66, name: '荷道の風穴', lord: '風穴のボス', after: 57, lv: 59, pic: 'images/story-bg/bq_whisper_cave.webp', foes: Object.freeze(['Golem', 'Ghost', 'Spooky']) }),
  ]),
  // 霧の墓所。第81・83・85・87話のあと、霧門、池、花の小道、石穴で修行できる。
  9: Object.freeze([
    Object.freeze({ id: 'c9_mist', lo: 82, hi: 90, name: '霧門の脇道', lord: '霧門のボス', after: 81, lv: 83, pic: 'images/story-bg/bq_field_gate.webp', foes: Object.freeze(['Pixie', 'Monol', 'Spooky']) }),
    Object.freeze({ id: 'c9_pond', lo: 84, hi: 92, name: '露の池のほとり', lord: '水鏡のボス', after: 83, lv: 85, pic: 'images/story-bg/bq2_bg_fog_bridge.jpg', foes: Object.freeze(['Undine', 'Melody', 'Orihime']) }),
    Object.freeze({ id: 'c9_flower', lo: 86, hi: 94, name: '白い花の小道', lord: '小道のボス', after: 85, lv: 87, pic: 'images/story-bg/bq3_bg_herb_hill.jpg', foes: Object.freeze(['Kyubi', 'Suezo', 'MelWhip']) }),
    Object.freeze({ id: 'c9_echo', lo: 88, hi: 96, name: '石穴の響き道', lord: 'こだまのボス', after: 87, lv: 89, pic: 'images/story-bg/bq_whisper_cave.webp', foes: Object.freeze(['Monol', 'Ark', 'Ghost']) }),
  ]),
  // 夜の城。第91・93・95・97話のあと、石庭、厩、荷置き場、高窓で修行できる。
  10: Object.freeze([
    Object.freeze({ id: 'c10_garden', lo: 92, hi: 100, name: '石庭の小径', lord: '石庭のボス', after: 91, lv: 93, pic: 'images/story-bg/bq2_bg_fog_bridge.jpg', foes: Object.freeze(['Ghost', 'Monol', 'Spooky']) }),
    Object.freeze({ id: 'c10_stable', lo: 94, hi: 102, name: '厩の裏庭', lord: '厩のボス', after: 93, lv: 95, pic: 'images/story-bg/bq3_bg_storehouse.jpg', foes: Object.freeze(['Ham', 'Zan', 'Suezo']) }),
    Object.freeze({ id: 'c10_load', lo: 96, hi: 104, name: '夜番の荷置き場', lord: '荷置き場のボス', after: 95, lv: 97, pic: 'images/story-bg/bq_castle_cellar.webp', foes: Object.freeze(['KenshiMocchi', 'Golem', 'MelWhip']) }),
    Object.freeze({ id: 'c10_window', lo: 98, hi: 106, name: '高窓の渡り廊下', lord: '高窓のボス', after: 97, lv: 99, pic: 'images/story-bg/bq2_bg_lighthouse_night.jpg', foes: Object.freeze(['Pixie', 'Spooky', 'Ghost']) }),
  ]),
  // 黒い楽団の本拠。塔の外梯子、宿、倉庫、送風室で修行が開く。
  11: Object.freeze([
    Object.freeze({ id: 'c11_ladder', lo: 102, hi: 110, name: '外梯子の踊り場', lord: '梯子のボス', after: 101, lv: 103, pic: 'images/story-bg/bq_watchtower.webp', foes: Object.freeze(['Monol', 'Spooky', 'KenshiMocchi']) }),
    Object.freeze({ id: 'c11_inn', lo: 104, hi: 112, name: '宿の連絡棚', lord: '連絡棚のボス', after: 103, lv: 105, pic: 'images/story-bg/bq2_bg_harbor_inn.jpg', foes: Object.freeze(['Pixie', 'Suezo', 'Orihime']) }),
    Object.freeze({ id: 'c11_store', lo: 106, hi: 114, name: '歌箱の倉庫', lord: '歌箱のボス', after: 105, lv: 107, pic: 'images/story-bg/bq3_bg_storehouse.jpg', foes: Object.freeze(['Golem', 'KenshiMocchi', 'Pixie']) }),
    Object.freeze({ id: 'c11_wind', lo: 108, hi: 116, name: '送風室の通路', lord: '風穴のボス', after: 107, lv: 109, pic: 'images/story-bg/bq_castle_cellar.webp', foes: Object.freeze(['Ghost', 'MelWhip', 'Suezo']) }),
  ]),
  // 天空の舞台。前庭、橋、石庭、舞台袖の順で修行が開く。
  12: Object.freeze([
    Object.freeze({ id: 'c12_stair', lo: 112, hi: 120, name: '風の踊り場', lord: '風のボス', after: 111, lv: 113, pic: 'images/story-bg/bq2_bg_breakwater_dawn.jpg', foes: Object.freeze(['Orihime', 'Illumine', 'Pixie']) }),
    Object.freeze({ id: 'c12_span', lo: 114, hi: 122, name: '足音の橋の下', lord: '合図のボス', after: 113, lv: 115, pic: 'images/story-bg/bq2_bg_fog_bridge.jpg', foes: Object.freeze(['Monol', 'Spooky', 'MelWhip']) }),
    Object.freeze({ id: 'c12_wall', lo: 116, hi: 124, name: '音返しの石庭', lord: '石庭のボス', after: 115, lv: 117, pic: 'images/story-bg/bq_great_rock.webp', foes: Object.freeze(['Golem', 'Pixie', 'Ghost']) }),
    Object.freeze({ id: 'c12_wings', lo: 118, hi: 126, name: '舞台袖の通路', lord: '幕のボス', after: 117, lv: 119, pic: 'images/story-bg/bq_castle_hall.jpg', foes: Object.freeze(['Melody', 'KenshiMocchi', 'Suezo']) }),
  ]),
});
const beatQuestTrainSpot = (id) => Object.values(BEAT_QUEST_TRAIN_SPOTS).flat().find((x) => x.id === id) || null;
const beatQuestTrainOpen = (p, spot) => !!(p && spot && p.cleared.includes(spot.after));
// 旧3連戦の測定用（現行の出発では使わない）。
const beatQuestTrainPlan = (spot, seed) => {
  const rnd = beatQuestRng(seed);
  const k = (0.45 + 0.055 * (spot.lv - 1)) * 0.85;
  // 旧ライフに掛ける [主, 道中]。城門は第2話の仲間が入る前から開き、1体・4ラウンドでも挑めるよう抑える。
  // 風車・麦畑は短すぎる主を厚くし、夜の岩場・海底は前2戦を短く。隊の強さには追従しない。
  const [lordScale, roadScale] = {
    c1_gate: [1.5, 2.1], c1_windmill: [2.85, 1.8], c1_wheat: [2.8, 1.8], c1_cave: [2.5, 1.3],
    c2_breakwater: [2.2, 1.25], c2_pier: [2.1, 1.6], c2_reef: [1.95, 0.8], c2_undersea: [1.85, 0.8],
  }[spot.id] || [2, 1];
  const baseHp = Math.round(1250 * k);
  const lordSp = spot.foes[spot.foes.length - 1];
  const atk = Math.round(k * 100) / 100;
  const lord = { kind: 'boss', id: `bq_train_${spot.id}`, sp: lordSp, name: spot.lord, songId: beatQuestMinionSongOf(lordSp), hp: Math.round(baseHp * lordScale), atk, speed: beatQuestSpeedOf(lordSp, spot.lv) };
  // 夜の岩場は周回の練習向け。主の攻撃だけ下げ、Lvと前2戦の強さは変えない。
  if (spot.lordAtk) { lord.lv = beatQuestFoeLvOf(lord); lord.atk = Math.round(atk * spot.lordAtk * 100) / 100; }
  const pool = spot.foes.slice(0, -1);
  const mk = (kind) => {
    const sp = kind === 'mimic' ? BEAT_QUEST_MIMIC_SP : pool[Math.floor(rnd() * pool.length)];
    const r = BEAT_QUEST_RUN_KINDS[kind]; const m = beatQuestMonOf(sp);
    return { kind, id: `${kind}-${sp}`, sp, name: (m && m.name) || sp, songId: beatQuestMinionSongOf(sp), hp: Math.round(baseHp * roadScale * r.hp), atk: Math.round(atk * r.atk * 100) / 100, speed: beatQuestSpeedOf(sp, spot.lv) + r.speed };
  };
  return [mk('minion'), mk(beatQuestRunSecondKind(rnd())), lord];
};
// 物語で場所が開いたら、その場所の範囲は最初からすべて選べる。
const beatQuestTrainChapter = (spot) => Object.keys(BEAT_QUEST_TRAIN_SPOTS).map(Number).find((ch) => BEAT_QUEST_TRAIN_SPOTS[ch].includes(spot)) || 0;
const beatQuestTrainLevels = (p, spot) => {
  if (!beatQuestTrainOpen(p, spot)) return [];
  return Array.from({ length: spot.hi - spot.lo + 1 }, (_, i) => spot.lo + i);
};
// 修行で勝てなかった時の案内。その場所のいちばん低い Lv を選んでいた時は「下げる」を勧めない(もっと低い Lv のある場所があれば、そちらを案内する)
const beatQuestTrainLossHint = (spot, lv, noGear) => {
  const lower = !spot || !(lv <= spot.lo), other = !lower && Object.values(BEAT_QUEST_TRAIN_SPOTS).some((l) => l.some((x) => x.lo < spot.lo && x.after <= spot.after));
  // | … 狭い画面で折り返してよい所(beatQuestUnlockText)
  if (lower) return noGear ? '修行の Lv を下げ、|再挑戦できます' : '修行の Lv か装備を変更し、|再挑戦できます';
  if (other) return noGear ? 'Lv の低い修行の場で|再挑戦できます' : '装備の変更か、|Lv の低い修行の場で|再挑戦できます';
  return noGear ? '再挑戦できます' : '装備を変更して|再挑戦できます';
};
// 推奨Lvの物差し。実装されている最終話を超えた分だけ、章末から緩やかに伸ばす。
const beatQuestTrainLord = (spot, lv) => {
  // 第1・2章の基準は従来どおり20話まで。新しい章が増えても前の章の主の強さを変えない。
  const last = Math.max(20, beatQuestTrainChapter(spot) * 10);
  const storyLv = Math.min(lv, last);
  const source = beatQuestStoryBossOf(storyLv);
  // 山場で敵のライフが下がる所でも修行のLvは逆転しない。受ける倍率を織り込んだライフの目安。
  let life = Infinity, attack = Infinity;
  // 島以降は章内の前後両方と比べる。種族で攻撃係数が低い山場(第29話など)の翌Lvだけ急に跳ね上がらないようにする。
  const start = last > 20 ? last - 9 : storyLv;
  const step = last > 20 ? 1.055 : 1.012;
  for (let n = start; n <= last; n++) {
    const ref = beatQuestStoryBossOf(n); if (!ref) continue;
    life = Math.min(life, ref.hp / (ref.adventureTaken || 1) / (step ** (n - storyLv)));
    attack = Math.min(attack, ref.atk * (last > 20 ? 1.035 ** (storyLv - n) : 1));
  }
  const d = lv - storyLv, sp = spot.foes[spot.foes.length - 1];
  const hp = Math.round((Number.isFinite(life) ? life : 1250) * .82 * (1 + d * .065));
  const atk = Math.round((Number.isFinite(attack) ? attack : .8) * .86 * (1 + d * .035) * 1000) / 1000;
  return { kind: 'boss', id: `bq_train_${spot.id}`, sp, name: spot.lord, songId: beatQuestMinionSongOf(sp), hp, atk, lv,
    speed: Math.min(beatQuestSpeedOf(sp, lv), (source?.speed || Infinity)) };
};
const beatQuestTrainBegin = async (spot, tier, lv, target, retrySeed = null) => {
  const p = await beatQuestStoryLoad();
  if (!beatQuestTrainLevels(p, spot).includes(lv)) return false;
  const focus = beatQuestTrainFocusKey(target);
  return BEAT_QUEST_STORE.update((s) => {
    if (s.battle && !s.battle.over) return null;
    if (retrySeed !== null && (!s.battle || !s.battle.run || s.battle.run.seed !== retrySeed || ((s.battle.run.drop || []).length && !s.battle.run.dropTaken))) return null;
    const ch = beatQuestTrainChapter(spot);
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    // 武器か周回の記録が読めない時は、落ちた物を渡せないので出発しない(1日の回数も減らさない)
    if (!s.armOk || !s.farmOk) return null;
    const pay = beatQuestTrainPay(s.trainDaily, s.farm); // 1日の回数が先。無くなったら修行チケット
    if (!pay) return null;
    const foes = [beatQuestTrainLord(spot, lv)];
    const battle = beatQuestTurnStart({ party: beatQuestFieldParty(s.party, s.starter), boss: foes[0], tier, equip: beatQuestEquipOf(s, true), progression: true, ch });
    battle.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, trainLv: lv, trainFocus: focus, train: spot.id, ch };
    return { battle, last: null, ...pay };
  });
};

const useBeatQuestTrainDailyLeft = (daily) => {
  const [now, setNow] = React.useState(Date.now);
  React.useEffect(() => {
    let timer;
    const update = () => {
      window.clearTimeout(timer);
      const t = Date.now();
      setNow((prev) => beatQuestTrainDayKey(prev) === beatQuestTrainDayKey(t) ? prev : t);
      const next = (Math.floor((t + 5 * 3600000) / 86400000) + 1) * 86400000 - 5 * 3600000;
      timer = window.setTimeout(update, Math.max(100, next - t + 100));
    };
    update();
    window.addEventListener('focus', update);
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', update); };
  }, []);
  return beatQuestTrainDailyLeft(daily, now);
};

// ── 物語の地図(r1213-005。前は話の一覧の窓) ──
// 第1章の草原の絵の上に、話10と修行の場4を道でつなぐ。押すと下の札にその場所が出て、札の主ボタンで出発する。
//   絵は1枚(草原・長い辺 720px の小さい版)。修行の場の絵も同じ置き場の小さい版(長い辺 360px)だけ。開くたびに大きい物を準備しない
//   x,y … 縦の画面の位置(%)/ wx,wy … 横の低い画面
const BEAT_QUEST_MAP_PIC = 'images/story-bg/bq_field_gate.webp';
const BEAT_QUEST_MAP_CH1 = Object.freeze([
  Object.freeze({ ep: 1, x: 30, y: 84, wx: 8, wy: 87 }),
  Object.freeze({ ep: 2, x: 50, y: 84, wx: 22, wy: 82 }),
  Object.freeze({ ep: 3, x: 30, y: 58, wx: 35, wy: 67 }),
  Object.freeze({ ep: 4, x: 10, y: 58, wx: 21, wy: 58 }),
  Object.freeze({ ep: 5, x: 30, y: 32, wx: 27, wy: 34 }),
  Object.freeze({ ep: 6, x: 50, y: 32, wx: 41, wy: 40 }),
  Object.freeze({ ep: 7, x: 70, y: 32, wx: 55, wy: 38 }),
  Object.freeze({ ep: 8, x: 70, y: 58, wx: 63, wy: 62 }),
  Object.freeze({ ep: 9, x: 70, y: 84, wx: 77, wy: 44 }),
  Object.freeze({ ep: 10, x: 90, y: 58, wx: 91, wy: 38 }),
  Object.freeze({ train: 'c1_gate', x: 10, y: 84, wx: 8, wy: 63 }),
  Object.freeze({ train: 'c1_windmill', x: 10, y: 32, wx: 8, wy: 33 }),
  Object.freeze({ train: 'c1_wheat', x: 50, y: 58, wx: 49, wy: 65 }),
  Object.freeze({ train: 'c1_cave', x: 90, y: 84, wx: 87, wy: 69 }),
]);
// 港は橋から町と灯台を回り、潮の先へ。話の番号・修行のIDと解放条件は従来のまま。
const BEAT_QUEST_MAP_CH2 = Object.freeze([
  Object.freeze({ ep: 11, x: 10, y: 84, wx: 11, wy: 87 }),
  Object.freeze({ ep: 12, x: 30, y: 84, wx: 25, wy: 83 }),
  Object.freeze({ ep: 13, x: 50, y: 58, wx: 36, wy: 60 }),
  Object.freeze({ ep: 14, x: 30, y: 58, wx: 22, wy: 57 }),
  Object.freeze({ ep: 15, x: 50, y: 32, wx: 50, wy: 60 }),
  Object.freeze({ ep: 16, x: 70, y: 32, wx: 65, wy: 37 }),
  Object.freeze({ ep: 17, x: 90, y: 32, wx: 79, wy: 49 }),
  Object.freeze({ ep: 18, x: 90, y: 58, wx: 92, wy: 61 }),
  Object.freeze({ ep: 19, x: 70, y: 58, wx: 77, wy: 79 }),
  Object.freeze({ ep: 20, x: 70, y: 84, wx: 63, wy: 86 }),
  Object.freeze({ train: 'c2_breakwater', x: 10, y: 58, wx: 8, wy: 64 }),
  Object.freeze({ train: 'c2_pier', x: 10, y: 32, wx: 8, wy: 37 }),
  Object.freeze({ train: 'c2_reef', x: 90, y: 84, wx: 91, wy: 85 }),
  Object.freeze({ train: 'c2_undersea', x: 50, y: 84, wx: 49, wy: 85 }),
]);
// 第3章 宝箱の島(2026-12-19・ぽっけの島の絵地図 bq3_map_island)。点は島の輪 浜→林→通り→畑→倉庫→岬 の順に、場面の場所へ置いた。
//   島を囲む修行の場へ点線を引く。狭い地図でも岬と倉庫のピンを押し分けられるようにする。
const BEAT_QUEST_MAP_CH3 = Object.freeze([
  Object.freeze({ ep: 21, x: 28, y: 69, wx: 35, wy: 74 }), // 浜
  Object.freeze({ ep: 22, x: 13, y: 49, wx: 26, wy: 54 }), // 浜の林
  Object.freeze({ ep: 23, x: 29, y: 30, wx: 35, wy: 30 }), // 鈴の通り
  Object.freeze({ ep: 24, x: 49, y: 28, wx: 48, wy: 23 }), // 通りと畑の間の橋
  Object.freeze({ ep: 25, x: 68, y: 30, wx: 61, wy: 26 }), // 薬草畑
  Object.freeze({ ep: 26, x: 65, y: 51, wx: 60, wy: 53 }), // 荷揚げ場
  Object.freeze({ ep: 27, x: 85, y: 44, wx: 73, wy: 43 }), // 倉庫
  Object.freeze({ ep: 28, x: 89, y: 65, wx: 75, wy: 63 }), // 倉庫の下の道
  Object.freeze({ ep: 29, x: 54, y: 74, wx: 56, wy: 76 }), // 浜沿いの道
  Object.freeze({ ep: 30, x: 72, y: 80, wx: 68, wy: 85 }), // 岬
  Object.freeze({ train: 'c3_beach', x: 11, y: 79, wx: 17, wy: 81 }),
  Object.freeze({ train: 'c3_grove', x: 11, y: 22, wx: 14, wy: 32 }),
  Object.freeze({ train: 'c3_hill', x: 88, y: 18, wx: 83, wy: 18 }),
  Object.freeze({ train: 'c3_quay', x: 46, y: 51, wx: 46, wy: 51 }),
]);
// 第4章。ふもとから城下を通り、煙道で折り返して鐘楼を上る。見張り塔の絵は専用地図が届くまで。
const BEAT_QUEST_MAP_CH4 = Object.freeze([
  Object.freeze({ ep: 31, x: 11, y: 86, wx: 9, wy: 84 }),
  Object.freeze({ ep: 32, x: 31, y: 86, wx: 24, wy: 84 }),
  Object.freeze({ ep: 33, x: 51, y: 86, wx: 39, wy: 84 }),
  Object.freeze({ ep: 34, x: 51, y: 62, wx: 45, wy: 60 }),
  Object.freeze({ ep: 35, x: 71, y: 62, wx: 63, wy: 60 }),
  Object.freeze({ ep: 36, x: 71, y: 37, wx: 72, wy: 36 }),
  Object.freeze({ ep: 37, x: 51, y: 37, wx: 54, wy: 36 }),
  Object.freeze({ ep: 38, x: 31, y: 37, wx: 35, wy: 36 }),
  Object.freeze({ ep: 39, x: 31, y: 13, wx: 31, wy: 13 }),
  Object.freeze({ ep: 40, x: 51, y: 13, wx: 50, wy: 13 }),
  Object.freeze({ train: 'c4_gate', x: 11, y: 61, wx: 12, wy: 57 }),
  Object.freeze({ train: 'c4_stairs', x: 72, y: 86, wx: 56, wy: 86 }),
  Object.freeze({ train: 'c4_flue', x: 90, y: 62, wx: 84, wy: 61 }),
  Object.freeze({ train: 'c4_gallery', x: 11, y: 35, wx: 18, wy: 27 }),
]);
// 木の根の宿から小川を巡り、切り株を回って右下の根の門へ。
const BEAT_QUEST_MAP_CH5 = Object.freeze([
  Object.freeze({ ep: 41, x: 10, y: 86, wx: 8, wy: 85 }),
  Object.freeze({ ep: 42, x: 30, y: 86, wx: 26, wy: 84 }),
  Object.freeze({ ep: 43, x: 30, y: 62, wx: 28, wy: 59 }),
  Object.freeze({ ep: 44, x: 10, y: 37, wx: 12, wy: 35 }),
  Object.freeze({ ep: 45, x: 30, y: 13, wx: 30, wy: 13 }),
  Object.freeze({ ep: 46, x: 50, y: 37, wx: 50, wy: 37 }),
  Object.freeze({ ep: 47, x: 70, y: 13, wx: 70, wy: 13 }),
  Object.freeze({ ep: 48, x: 90, y: 37, wx: 88, wy: 37 }),
  Object.freeze({ ep: 49, x: 70, y: 62, wx: 72, wy: 62 }),
  Object.freeze({ ep: 50, x: 90, y: 86, wx: 92, wy: 85 }),
  Object.freeze({ train: 'c5_canopy', x: 10, y: 62, wx: 9, wy: 60 }),
  Object.freeze({ train: 'c5_roots', x: 50, y: 62, wx: 48, wy: 67 }),
  Object.freeze({ train: 'c5_brook', x: 50, y: 13, wx: 50, wy: 13 }),
  Object.freeze({ train: 'c5_hollow', x: 90, y: 13, wx: 91, wy: 13 }),
]);
// 坂を上がって茶屋を回り、沢を越えて峠の鐘へ。
const BEAT_QUEST_MAP_CH7 = Object.freeze([
  Object.freeze({ ep: 61, x: 10, y: 86, wx: 9, wy: 85 }),
  Object.freeze({ ep: 62, x: 30, y: 86, wx: 29, wy: 85 }),
  Object.freeze({ ep: 63, x: 50, y: 62, wx: 50, wy: 62 }),
  Object.freeze({ ep: 64, x: 30, y: 62, wx: 29, wy: 62 }),
  Object.freeze({ ep: 65, x: 10, y: 37, wx: 9, wy: 37 }),
  Object.freeze({ ep: 66, x: 30, y: 13, wx: 29, wy: 14 }),
  Object.freeze({ ep: 67, x: 50, y: 37, wx: 50, wy: 37 }),
  Object.freeze({ ep: 68, x: 70, y: 62, wx: 71, wy: 62 }),
  Object.freeze({ ep: 69, x: 90, y: 37, wx: 91, wy: 37 }),
  Object.freeze({ ep: 70, x: 70, y: 13, wx: 71, wy: 14 }),
  Object.freeze({ train: 'c7_turn', x: 10, y: 62, wx: 9, wy: 62 }),
  Object.freeze({ train: 'c7_stones', x: 50, y: 86, wx: 50, wy: 85 }),
  Object.freeze({ train: 'c7_gorge', x: 10, y: 13, wx: 9, wy: 14 }),
  Object.freeze({ train: 'c7_ridge', x: 90, y: 62, wx: 91, wy: 62 }),
]);
// 導線橋を渡り、工房から大時計の裏へ時計回りに進む。
const BEAT_QUEST_MAP_CH8 = Object.freeze([
  Object.freeze({ ep: 71, x: 10, y: 86, wx: 9, wy: 85 }),
  Object.freeze({ ep: 72, x: 30, y: 62, wx: 29, wy: 62 }),
  Object.freeze({ ep: 73, x: 10, y: 37, wx: 9, wy: 37 }),
  Object.freeze({ ep: 74, x: 30, y: 13, wx: 29, wy: 14 }),
  Object.freeze({ ep: 75, x: 50, y: 13, wx: 50, wy: 14 }),
  Object.freeze({ ep: 76, x: 70, y: 13, wx: 71, wy: 14 }),
  Object.freeze({ ep: 77, x: 90, y: 37, wx: 91, wy: 37 }),
  Object.freeze({ ep: 78, x: 70, y: 62, wx: 71, wy: 62 }),
  Object.freeze({ ep: 79, x: 50, y: 86, wx: 50, wy: 85 }),
  Object.freeze({ ep: 80, x: 50, y: 62, wx: 50, wy: 62 }),
  Object.freeze({ train: 'c8_bridge', x: 30, y: 86, wx: 29, wy: 85 }),
  Object.freeze({ train: 'c8_bench', x: 10, y: 13, wx: 9, wy: 14 }),
  Object.freeze({ train: 'c8_cog', x: 90, y: 13, wx: 91, wy: 14 }),
  Object.freeze({ train: 'c8_dial', x: 90, y: 62, wx: 91, wy: 62 }),
]);
// 布屋根の通りから砂見台へ。井戸を通って古い荷道へ入り、車輪の跡を追って深砂へ。
const BEAT_QUEST_MAP_CH6 = Object.freeze([
  Object.freeze({ ep: 51, x: 10, y: 86, wx: 9, wy: 85 }),
  Object.freeze({ ep: 52, x: 30, y: 86, wx: 29, wy: 85 }),
  Object.freeze({ ep: 53, x: 50, y: 86, wx: 50, wy: 85 }),
  Object.freeze({ ep: 54, x: 70, y: 62, wx: 71, wy: 62 }),
  Object.freeze({ ep: 55, x: 90, y: 62, wx: 91, wy: 62 }),
  Object.freeze({ ep: 56, x: 90, y: 37, wx: 91, wy: 37 }),
  Object.freeze({ ep: 57, x: 70, y: 37, wx: 71, wy: 37 }),
  Object.freeze({ ep: 58, x: 50, y: 37, wx: 50, wy: 37 }),
  Object.freeze({ ep: 59, x: 30, y: 37, wx: 29, wy: 37 }),
  Object.freeze({ ep: 60, x: 10, y: 13, wx: 9, wy: 14 }),
  Object.freeze({ train: 'c6_awning', x: 10, y: 62, wx: 9, wy: 62 }),
  Object.freeze({ train: 'c6_shade', x: 70, y: 86, wx: 71, wy: 85 }),
  Object.freeze({ train: 'c6_ridge', x: 90, y: 86, wx: 91, wy: 85 }),
  Object.freeze({ train: 'c6_tunnel', x: 70, y: 13, wx: 71, wy: 14 }),
]);
// 入口の石の門から、灯籠をたどって池を越え、白い花の墓列を巡って霧の舞台へ。
const BEAT_QUEST_MAP_CH9 = Object.freeze([
  Object.freeze({ ep: 81, x: 10, y: 86, wx: 9, wy: 85 }),
  Object.freeze({ ep: 82, x: 30, y: 86, wx: 29, wy: 85 }),
  Object.freeze({ ep: 83, x: 50, y: 86, wx: 50, wy: 85 }),
  Object.freeze({ ep: 84, x: 70, y: 86, wx: 71, wy: 85 }),
  Object.freeze({ ep: 85, x: 90, y: 62, wx: 91, wy: 62 }),
  Object.freeze({ ep: 86, x: 70, y: 62, wx: 71, wy: 62 }),
  Object.freeze({ ep: 87, x: 50, y: 62, wx: 50, wy: 62 }),
  Object.freeze({ ep: 88, x: 30, y: 62, wx: 29, wy: 62 }),
  Object.freeze({ ep: 89, x: 30, y: 37, wx: 29, wy: 37 }),
  Object.freeze({ ep: 90, x: 50, y: 13, wx: 50, wy: 14 }),
  Object.freeze({ train: 'c9_mist', x: 10, y: 62, wx: 9, wy: 62 }),
  Object.freeze({ train: 'c9_pond', x: 90, y: 86, wx: 91, wy: 85 }),
  Object.freeze({ train: 'c9_flower', x: 90, y: 37, wx: 91, wy: 37 }),
  Object.freeze({ train: 'c9_echo', x: 50, y: 37, wx: 50, wy: 37 }),
]);
// 門から宿、厩を通って右奥の大広間へ。回廊で折り返し、最上階の騎士を訪ねる。
const BEAT_QUEST_MAP_CH10 = Object.freeze([
  Object.freeze({ ep: 91, x: 10, y: 86, wx: 9, wy: 85 }),
  Object.freeze({ ep: 92, x: 30, y: 86, wx: 29, wy: 85 }),
  Object.freeze({ ep: 93, x: 50, y: 86, wx: 50, wy: 85 }),
  Object.freeze({ ep: 94, x: 70, y: 62, wx: 71, wy: 62 }),
  Object.freeze({ ep: 95, x: 90, y: 37, wx: 91, wy: 37 }),
  Object.freeze({ ep: 96, x: 70, y: 37, wx: 71, wy: 37 }),
  Object.freeze({ ep: 97, x: 50, y: 37, wx: 50, wy: 37 }),
  Object.freeze({ ep: 98, x: 30, y: 37, wx: 29, wy: 37 }),
  Object.freeze({ ep: 99, x: 30, y: 13, wx: 29, wy: 14 }),
  Object.freeze({ ep: 100, x: 50, y: 13, wx: 50, wy: 14 }),
  Object.freeze({ train: 'c10_garden', x: 10, y: 62, wx: 9, wy: 62 }),
  Object.freeze({ train: 'c10_stable', x: 70, y: 86, wx: 71, wy: 85 }),
  Object.freeze({ train: 'c10_load', x: 90, y: 62, wx: 91, wy: 62 }),
  Object.freeze({ train: 'c10_window', x: 50, y: 62, wx: 50, wy: 62 }),
]);
// 塔の足もとから荷台に乗り、送風室を通って塔のてっぺんへ。
const BEAT_QUEST_MAP_CH11 = Object.freeze([
  Object.freeze({ ep: 101, x: 10, y: 86, wx: 9, wy: 85 }),
  Object.freeze({ ep: 102, x: 30, y: 86, wx: 29, wy: 85 }),
  Object.freeze({ ep: 103, x: 50, y: 86, wx: 50, wy: 85 }),
  Object.freeze({ ep: 104, x: 70, y: 86, wx: 71, wy: 85 }),
  Object.freeze({ ep: 105, x: 90, y: 62, wx: 91, wy: 62 }),
  Object.freeze({ ep: 106, x: 70, y: 62, wx: 71, wy: 62 }),
  Object.freeze({ ep: 107, x: 50, y: 62, wx: 50, wy: 62 }),
  Object.freeze({ ep: 108, x: 30, y: 62, wx: 29, wy: 62 }),
  Object.freeze({ ep: 109, x: 30, y: 37, wx: 29, wy: 37 }),
  Object.freeze({ ep: 110, x: 50, y: 13, wx: 50, wy: 14 }),
  Object.freeze({ train: 'c11_ladder', x: 10, y: 62, wx: 9, wy: 62 }),
  Object.freeze({ train: 'c11_inn', x: 90, y: 86, wx: 91, wy: 85 }),
  Object.freeze({ train: 'c11_store', x: 90, y: 37, wx: 91, wy: 37 }),
  Object.freeze({ train: 'c11_wind', x: 50, y: 37, wx: 50, wy: 37 }),
]);
// 前庭から橋を渡り、音返しの壁で折り返して、中央の舞台へ上る。
const BEAT_QUEST_MAP_CH12 = Object.freeze([
  Object.freeze({ ep: 111, x: 10, y: 86, wx: 9, wy: 85 }),
  Object.freeze({ ep: 112, x: 30, y: 86, wx: 29, wy: 85 }),
  Object.freeze({ ep: 113, x: 50, y: 86, wx: 50, wy: 85 }),
  Object.freeze({ ep: 114, x: 70, y: 86, wx: 71, wy: 85 }),
  Object.freeze({ ep: 115, x: 90, y: 62, wx: 91, wy: 62 }),
  Object.freeze({ ep: 116, x: 70, y: 62, wx: 71, wy: 62 }),
  Object.freeze({ ep: 117, x: 50, y: 62, wx: 50, wy: 62 }),
  Object.freeze({ ep: 118, x: 30, y: 62, wx: 29, wy: 62 }),
  Object.freeze({ ep: 119, x: 30, y: 37, wx: 29, wy: 37 }),
  Object.freeze({ ep: 120, x: 50, y: 13, wx: 50, wy: 14 }),
  Object.freeze({ train: 'c12_stair', x: 10, y: 62, wx: 9, wy: 62 }),
  Object.freeze({ train: 'c12_span', x: 90, y: 86, wx: 91, wy: 85 }),
  Object.freeze({ train: 'c12_wall', x: 90, y: 37, wx: 91, wy: 37 }),
  Object.freeze({ train: 'c12_wings', x: 70, y: 37, wx: 71, wy: 37 }),
]);
const BEAT_QUEST_MAP_STANDIN = Object.freeze([5, 6, 7, 8, 9, 10, 11, 12]);
const BEAT_QUEST_MAPS = Object.freeze({
  1: Object.freeze({ pic: BEAT_QUEST_MAP_PIC, terrain: 'images/ui/beat-quest-battle/battle-bg.png', nodes: BEAT_QUEST_MAP_CH1 }),
  2: Object.freeze({ pic: 'images/story-bg/bq2_map_harbor.jpg', nodes: BEAT_QUEST_MAP_CH2 }),
  3: Object.freeze({ pic: 'images/story-bg/bq3_map_island.jpg', nodes: BEAT_QUEST_MAP_CH3 }),
  4: Object.freeze({ pic: 'images/story-bg/bq4_bg_gate.webp', nodes: BEAT_QUEST_MAP_CH4 }),
  5: Object.freeze({ pic: 'images/story-bg/forest_deep.jpg', nodes: BEAT_QUEST_MAP_CH5 }),
  7: Object.freeze({ pic: 'images/story-bg/bq_great_rock.webp', nodes: BEAT_QUEST_MAP_CH7 }),
  8: Object.freeze({ pic: 'images/story-bg/bq0_bell_tower.jpg', nodes: BEAT_QUEST_MAP_CH8 }),
  6: Object.freeze({ pic: 'images/story-bg/bq_town_shop.jpg', nodes: BEAT_QUEST_MAP_CH6 }),
  9: Object.freeze({ pic: 'images/story-bg/bq2_bg_fog_bridge.jpg', nodes: BEAT_QUEST_MAP_CH9 }),
  10: Object.freeze({ pic: 'images/story-bg/bq_castle_hall.jpg', nodes: BEAT_QUEST_MAP_CH10 }),
  11: Object.freeze({ pic: 'images/story-bg/bq_watchtower.webp', nodes: BEAT_QUEST_MAP_CH11 }),
  12: Object.freeze({ pic: 'images/story-bg/bq0_bell_tower.jpg', nodes: BEAT_QUEST_MAP_CH12 }),
});
const beatQuestMapOf = (chNo) => BEAT_QUEST_MAPS[chNo] || BEAT_QUEST_MAPS[1];
// 道はピンの中心をなめらかにつなぐ。押せる範囲と話を進める順は変えない。
const beatQuestMapPoint = (n, wide) => wide ? [n.wx, n.wy] : [n.x, n.y];
const beatQuestMapPath = (wide, nodes) => {
  const p = nodes.map((n) => beatQuestMapPoint(n, wide));
  if (!p.length) return '';
  return p.slice(1).reduce((d, b, i) => {
    const a = p[i], prev = p[i - 1] || a, next = p[i + 2] || b;
    const left = a.map((v, k) => v + (b[k] - prev[k]) * .12);
    const right = b.map((v, k) => v - (next[k] - a[k]) * .12);
    return `${d} C${left} ${right} ${b}`;
  }, `M${p[0]}`);
};
const BeatQuestMapRoad = ({ map, wide, harbor }) => {
  const route = map.nodes.filter((n) => n.ep);
  const road = beatQuestMapPath(wide, route);
  return <svg className={`road ${wide ? 'wide' : 'tall'}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path className="under" d={road} /><path className="trail" d={road} />
    {harbor ? <path className="tide" d={beatQuestMapPath(wide, route.slice(-3))} /> : null}
    {map.nodes.filter((n) => n.train).map((n) => {
      const after = beatQuestTrainSpot(n.train)?.after;
      const from = route.find((r) => r.ep === after);
      return from ? <path key={n.train} className="side" d={beatQuestMapPath(wide, [from, n])} /> : null;
    })}
  </svg>;
};
// 地図の画面(クエストの画面の中で開く)。tier … クエストの画面で選んでいる段
// 最初の修行の遊び方は専用の印に1回だけ記録する。既存の物語・案内の保存は変えない。
const BEAT_QUEST_TRAIN_INTRO_KEY = 'mh_beat_quest_train_intro_v1';
let beatQuestTrainIntroSeen = false;
const BEAT_QUEST_UNLOCK_SCENE_CSS = `
.mh-msheet[data-bq-unlock-scene]{container-type:inline-size;container-name:bq-unlock}
.mh-msheet[data-bq-unlock-scene] .mh-msheet-box{width:min(calc(100% - 22px),440px);max-height:calc(100% - 18px);border:1px solid #a88b58;border-radius:8px;background:#253024;box-shadow:0 5px 18px #100f0bb0}
.mh-msheet[data-bq-unlock-scene] .mh-msheet-bd{padding:10px 10px 0}
.mh-msheet[data-bq-unlock-scene] .mh-msheet-ft{padding:8px 10px 11px}
.mh-msheet[data-bq-unlock-scene] .mh-msheet-ft button{min-width:140px;min-height:44px}
.mhbq-unlock-layout{display:grid;gap:10px;align-items:center;color:#fff0cd}
.mhbq-unlock-picture{position:relative;margin:0;overflow:hidden;border:2px solid #997d4d;border-radius:3px;background:#54482e}
.mhbq-unlock-picture::after{position:absolute;inset:0;pointer-events:none;content:"";background:#f0be68;animation:mhbq-unlock-light .58s ease-out both}
@keyframes mhbq-unlock-light{from{opacity:.24}to{opacity:0}}
.mhbq-unlock-picture img{display:block;width:100%;height:clamp(170px,calc(var(--mh-vh,100svh) * .32),266px);object-fit:cover}
.mhbq-unlock-sign{position:absolute;top:0;left:0;right:0;text-align:center}
.mhbq-unlock-sign span{display:inline-block;padding:4px 13px 5px;background:#42301f;color:#ffebb7;border:1px solid #c3a361;border-top:0;border-radius:0 0 7px 7px;font-size:12px;font-weight:800;letter-spacing:.1em;animation:mhbq-unlock-reveal .44s ease-out both}
@keyframes mhbq-unlock-reveal{from{transform:translateY(-100%);opacity:.15}to{transform:translateY(0);opacity:1}}
@media(prefers-reduced-motion:reduce){.mhbq-unlock-sign span{animation:none}.mhbq-unlock-picture::after{display:none}}
.mhbq-unlock-notice{grid-column:1/-1;margin:0;color:#ffe1a3;text-align:center;font-size:clamp(12px,3.75cqi,14px);font-weight:700;line-height:1.3;text-wrap:balance}
.mhbq-unlock-copy{text-align:center;min-width:0}
.mhbq-unlock-copy h3{margin:0 0 8px;font-size:clamp(18px,5vw,25px);line-height:1.25;color:#ffe1a3}
.mhbq-unlock-copy p{margin:0;border-image:url('images/ui/beat-quest-battle/battle-party-cloth.png') 20 fill / 9px / 0 stretch;color:#312719;padding:9px 10px;font-size:14px;font-weight:700;line-height:1.45;text-wrap:balance}
.mhbq-unlock-nowrap{white-space:nowrap}
/* 縦持ちから横へ回した小型画面は、外枠の安全な余白を残し、窓の内側で高さを二重に引かない。 */
@media(orientation:portrait) and (max-width:360px){
 [data-mh-view-rotation="true"] .mh-msheet[data-bq-unlock-scene] .mh-msheet-box{max-height:100%}
}
@container bq-unlock (min-width:500px){
 .mh-msheet[data-bq-unlock-scene] .mh-msheet-box{width:min(calc(100% - 24px),660px);max-width:min(640px,100%)}
 .mhbq-unlock-layout{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr)}
 .mhbq-unlock-picture img{height:clamp(140px,calc(var(--mh-vh,100svh) * .53),222px)}
}
`;
// 解放の条件、案内を見た印、閉じた後の遷移は呼び出し元で持つ。この部品は絵と短い説明だけを受け取る。
// 解放の案内の文: \n は改行、| は折ってよい所。語の途中で折らないよう、まとまりごとに mhbq-unlock-nowrap で包む
const beatQuestUnlockText = (text) => String(text).split('\n').map((line, index) => <React.Fragment key={index}>{index ? <br /> : null}{line.split('|').map((part, k) => <span key={k} className="mhbq-unlock-nowrap">{part}</span>)}</React.Fragment>);
const BeatQuestUnlockScene = ({ title, picture, label, badge = '解放', lines, step = 0, onNext, dataProps, nextProps }) => (
  <ModalSheet label={label || `${title}が解放されました`} dataProps={{ ...dataProps, 'data-bq-unlock-scene': '' }} footer={
    <PlateButton {...nextProps} onClick={onNext}>{step < lines.length - 1 ? '次へ' : '分かった'}</PlateButton>
  }>
    <style>{BEAT_QUEST_UNLOCK_SCENE_CSS}</style>
    <div className="mhbq-unlock-layout">
      <p className="mhbq-unlock-notice" aria-hidden="true">{label || `${title}が解放されました`}</p>
      <figure className="mhbq-unlock-picture"><img src={picture} alt="" decoding="async" />
        <figcaption className="mhbq-unlock-sign"><span>{badge}</span></figcaption>
      </figure>
      <div className="mhbq-unlock-copy"><h3>{title}</h3><p aria-live="polite">{lines[step]}</p></div>
    </div>
  </ModalSheet>
);
const BeatQuestTrainIntro = () => {
  const [step, setStep] = React.useState(-1);
  React.useEffect(() => {
    let alive = true;
    if (!beatQuestTrainIntroSeen) void storeGet(BEAT_QUEST_TRAIN_INTRO_KEY, false).then((v) => {
      if (!alive) return;
      if (v === true) beatQuestTrainIntroSeen = true;
      else if (!beatQuestTrainIntroSeen) setStep(0);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const lines = [<><span className="mhbq-unlock-nowrap">ボスと1戦。</span><span className="mhbq-unlock-nowrap">経験値を獲得。</span><span className="mhbq-unlock-nowrap">1日5回まで。</span></>, beatQuestUnlockText('チーム総合力は|3体の総合力の合計です。\n推奨より高いほど|譜面がやさしくなります。'),
    beatQuestUnlockText(beatQuestNoGear() ? '準備ができたら|「修行に出る」を|押してください。' : '戦利品を選び、|「修行に出る」を|押してください。')];
  const next = () => {
    if (step < lines.length - 1) { setStep(step + 1); return; }
    beatQuestTrainIntroSeen = true; setStep(-1);
    void storeSet(BEAT_QUEST_TRAIN_INTRO_KEY, true, false).catch(() => {});
  };
  if (step < 0) return null;
  return <BeatQuestUnlockScene title="城門の外の草原" label="「城門の外の草原」の修行が解放されました" badge="修行 解放" picture="images/ui/beat-quest-unlock/unlock-training.webp"
    lines={lines} step={step} onNext={next} dataProps={{ 'data-beat-quest-train-intro': step }} nextProps={{ 'data-beat-quest-train-intro-next': '' }} />;
};
const BeatQuestStorySaveWarning = ({ last }) => last?.storySaveFailed ? (
  <div role="alert" data-bq-story-save-failed style={{ flexShrink: 0, padding: '5px 8px', background: '#562314', color: '#fff3d7', fontSize: 13, fontWeight: 700, textAlign: 'center', lineHeight: 1.35 }}>
    第{last.story}話の進行を保存できませんでした
  </div>
) : null;
// ── 色と音が戻る地図(社長 12/22・いまの場所の絵だけで作る)。第1章だけ。ほかの章は番号の地図のまま ──
// 場所の絵を1本の道につなぐ。まだの場所は色あせ、クリアした場所は色が戻る。相棒は今の立ち絵のまま弾んで進む(歩く動きは使わない)
// 重さ: 色あせ・つなぎ目・道は、場所ごとに1回だけ1枚の絵へ焼く(毎コマ計算しない)。焼くのは見えている場所のとなりまで
const BEAT_QUEST_ROADS = Object.freeze({ 1: Object.freeze([
  Object.freeze({ ep: 1, pic: 'images/story-bg/bq_castle_cellar.webp', y: 0.72 }),
  Object.freeze({ ep: 2, pic: 'images/ui/beat-quest-battle/battle-bg.png', y: 0.86, train: 'c1_gate' }),
  Object.freeze({ ep: 3, pic: 'images/story-bg/bq_village_day.webp', y: 0.62 }),
  Object.freeze({ ep: 4, pic: 'images/story-bg/bq_windmill_hill.webp', y: 0.48, train: 'c1_windmill' }),
  Object.freeze({ ep: 5, pic: 'images/story-bg/bq_wheat_maze.webp', y: 0.52, train: 'c1_wheat' }),
  Object.freeze({ ep: 6, pic: 'images/story-bg/bq_inn_room.webp', y: 0.7 }),
  Object.freeze({ ep: 7, pic: 'images/story-bg/bq_whisper_cave.webp', y: 0.7, train: 'c1_cave' }),
  Object.freeze({ ep: 8, pic: 'images/story-bg/bq_watchtower.webp', y: 0.48 }),
  Object.freeze({ ep: 9, pic: 'images/story-bg/bq_village_night.webp', y: 0.62 }),
  Object.freeze({ ep: 10, pic: 'images/story-bg/bq_great_rock.webp', y: 0.55 }),
]), 2: Object.freeze([
  Object.freeze({ ep: 1, pic: 'images/story-bg/bq2_bg_fog_bridge.jpg', y: 0.8, train: 'c2_breakwater' }),
  Object.freeze({ ep: 2, pic: 'images/story-bg/bq2_bg_lighthouse_day.jpg', y: 0.6 }),
  Object.freeze({ ep: 3, pic: 'images/story-bg/bq2_bg_harbor_inn.jpg', y: 0.75 }),
  Object.freeze({ ep: 4, pic: 'images/story-bg/bq2_bg_pier.jpg', y: 0.75, train: 'c2_pier' }),
  Object.freeze({ ep: 5, pic: 'images/story-bg/bq2_bg_library.jpg', y: 0.75, train: 'c2_reef' }),
  Object.freeze({ ep: 6, pic: 'images/story-bg/bq2_bg_lighthouse_day.jpg', y: 0.6, flip: true }),
  Object.freeze({ ep: 7, pic: 'images/story-bg/bq2_bg_inn_room_night.jpg', y: 0.7, train: 'c2_undersea' }),
  Object.freeze({ ep: 8, pic: 'images/story-bg/bq2_bg_breakwater_dawn.jpg', y: 0.8 }),
  Object.freeze({ ep: 9, pic: 'images/story-bg/bq2_bg_undersea_passage.jpg', y: 0.8 }),
  Object.freeze({ ep: 10, pic: 'images/story-bg/bq2_bg_undersea_hall.jpg', y: 0.8 }),
]), 3: Object.freeze([
  Object.freeze({ ep: 1, pic: 'images/story-bg/bq3_bg_beach.jpg', y: 0.75, train: 'c3_beach' }),
  Object.freeze({ ep: 2, pic: 'images/story-bg/bq3_bg_grove.jpg', y: 0.75, train: 'c3_grove' }),
  Object.freeze({ ep: 3, pic: 'images/story-bg/bq3_bg_bell_town.jpg', y: 0.75 }),
  Object.freeze({ ep: 4, pic: 'images/story-bg/bq3_bg_chest_cape.jpg', y: 0.7 }),
  Object.freeze({ ep: 5, pic: 'images/story-bg/bq3_bg_herb_hill.jpg', y: 0.75, train: 'c3_hill' }),
  Object.freeze({ ep: 6, pic: 'images/story-bg/bq3_bg_island_inn.jpg', y: 0.75, train: 'c3_quay' }),
  Object.freeze({ ep: 7, pic: 'images/story-bg/bq3_bg_storehouse.jpg', y: 0.75 }),
  Object.freeze({ ep: 8, pic: 'images/story-bg/bq3_bg_island_quay.jpg', y: 0.75 }),
  Object.freeze({ ep: 9, pic: 'images/story-bg/bq3_bg_beach.jpg', y: 0.75, flip: true }),
  Object.freeze({ ep: 10, pic: 'images/story-bg/bq3_bg_chest_cape_color.jpg', y: 0.7 }),
]), 4: Object.freeze([
  Object.freeze({ ep: 1, pic: 'images/story-bg/bq4_bg_gate.webp', y: 0.75, train: 'c4_gate' }),
  Object.freeze({ ep: 2, pic: 'images/story-bg/bq4_bg_yard.webp', y: 0.75 }),
  Object.freeze({ ep: 3, pic: 'images/story-bg/bq4_bg_inn.webp', y: 0.75, train: 'c4_stairs' }),
  Object.freeze({ ep: 4, pic: 'images/story-bg/bq4_bg_square.webp', y: 0.75 }),
  Object.freeze({ ep: 5, pic: 'images/story-bg/bq4_bg_ledge.webp', y: 0.7, train: 'c4_flue' }),
  Object.freeze({ ep: 6, pic: 'images/story-bg/bq4_bg_hut.webp', y: 0.75 }),
  Object.freeze({ ep: 7, pic: 'images/story-bg/bq4_bg_chains.webp', y: 0.7 }),
  Object.freeze({ ep: 8, pic: 'images/story-bg/bq4_bg_gallery.webp', y: 0.75, train: 'c4_gallery' }),
  Object.freeze({ ep: 9, pic: 'images/story-bg/bq4_bg_tower.webp', y: 0.7 }),
  Object.freeze({ ep: 10, pic: 'images/story-bg/bq4_bg_bell.webp', y: 0.7 }),
]) });
const BEAT_QUEST_ROAD_NEXT = Object.freeze({ 1: Object.freeze({ pic: 'images/story-bg/bq2_bg_fog_bridge.jpg', y: 0.8 }), 2: Object.freeze({ pic: 'images/story-bg/bq3_bg_beach.jpg', y: 0.75 }), 3: Object.freeze({ pic: 'images/story-bg/bq4_bg_gate.webp', y: 0.75 }), 4: Object.freeze({ pic: 'images/story-bg/forest_morning.jpg', y: 0.75 }) }); // 道の終わりに見える、次の章の入り口
// 足もとの道は、その章の絵の下の真ん中から取る(第1章=麦畑の土・第2章=防波堤の石畳・第3章=砂浜・第4章=赤い町の石畳)
const BEAT_QUEST_ROAD_DIRT = Object.freeze({ 1: 'images/story-bg/bq_wheat_maze.webp', 2: 'images/story-bg/bq2_spot_breakwater.jpg', 3: 'images/story-bg/bq3_bg_beach.jpg', 4: 'images/story-bg/bq4_bg_road.webp' });
const BEAT_QUEST_ROAD_SEEN = { cleared: null }; // 前に地図で見た時のクリア(保存しない)。戦いから戻って増えていたら、色が戻る場面を出す
const beatQuestRoadArt = new Map(); // key → Promise<url|null>
const beatQuestRoadLoad = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
// 1つの場所を焼く。w・h は出す大きさ(px)、over は左右のとなりと重なる幅。flip … 同じ場所へ戻る話は左右を返す。road … 足もとの道の章
const beatQuestRoadBake = (pic, y, w, h, over, gray, flip = false, road = 1) => {
  const key = [pic, w, h, over, gray ? 'g' : 'c', flip ? 'f' : '', road].join('|');
  if (beatQuestRoadArt.has(key)) return beatQuestRoadArt.get(key);
  const job = (async () => {
    const [im, dirt] = await Promise.all([beatQuestRoadLoad(pic), beatQuestRoadLoad(BEAT_QUEST_ROAD_DIRT[road] || BEAT_QUEST_ROAD_DIRT[1])]);
    if (!im) return null;
    const z = Math.min(1.6, 900 / h), W = Math.round(w * z), H = Math.round(h * z), O = over * z, c = document.createElement('canvas');
    c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k;
    if (flip) { x.translate(W, 0); x.scale(-1, 1); }
    x.drawImage(im, (W - iw) / 2, (H - ih) * y, iw, ih); x.setTransform(1, 0, 0, 1, 0, 0);
    // 足もとの道: どの場所でも同じ高さで続く。上のふちは草むらのようにぎざぎざにする
    if (dirt) {
      const d = document.createElement('canvas'); d.width = W; d.height = Math.round(H * 0.25); const g = d.getContext('2d'), sw = dirt.naturalWidth * 0.3, sh = dirt.naturalHeight * 0.26, tw = d.height * sw / sh;
      for (let i = 0; i * tw < W; i++) { g.save(); g.translate(i * tw + (i % 2 ? tw : 0), 0); g.scale(i % 2 ? -1 : 1, 1); g.drawImage(dirt, dirt.naturalWidth * 0.35, dirt.naturalHeight * 0.72, sw, sh, 0, 0, tw + 1, d.height); g.restore(); }
      g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.moveTo(0, d.height); g.lineTo(0, d.height * 0.22);
      // 左右のはしで同じ高さになる波(となりの道とつながる)
      for (let i = 0; i <= 60; i++) { const u = i / 60; g.lineTo(W * u, d.height * (0.22 + 0.05 * Math.sin(u * Math.PI * 6) + 0.025 * Math.sin(u * Math.PI * 22))); }
      g.lineTo(W, d.height); g.closePath(); g.shadowBlur = 0; g.fill();
      x.save(); x.shadowColor = 'rgba(40,24,10,.55)'; x.shadowBlur = 10 * z; x.shadowOffsetY = -2 * z; x.drawImage(d, 0, H - d.height); x.restore(); d.width = 1; d.height = 1;
    }
    if (gray) { try { x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.globalAlpha = 0.93; x.fillRect(0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = 'multiply'; x.fillStyle = '#aeb2bd'; x.fillRect(0, 0, W, H); } finally { x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; } }
    // つなぎ目: 道はそのまま続け、左のはしだけをぼかして、前の場所の上に重ねる(両方をぼかすと、重なりが暗く透ける)
    const m = document.createElement('canvas'); m.width = W; m.height = H; const q = m.getContext('2d'), e = q.createLinearGradient(0, 0, W, 0), a = O / W;
    e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(a, '#000'); e.addColorStop(1, '#000'); q.fillStyle = e; q.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over'; m.width = 1; m.height = 1;
    return new Promise((ok) => { try { c.toBlob((b) => { const u = b ? URL.createObjectURL(b) : null; c.width = 1; c.height = 1; ok(u); }, 'image/webp', 0.9); } catch (_) { c.width = 1; c.height = 1; ok(null); } });
  })();
  beatQuestRoadArt.set(key, job);
  if (beatQuestRoadArt.size > 48) { const old = beatQuestRoadArt.keys().next().value; const op = beatQuestRoadArt.get(old); beatQuestRoadArt.delete(old); void op.then((u) => { if (u) URL.revokeObjectURL(u); }); }
  return job;
};
const BeatQuestRoadTile = ({ n, i, size, clear, reveal, near, road }) => {
  const { step, w, h, over } = size, [art, setArt] = React.useState({});
  React.useEffect(() => {
    if (!near || !h) return undefined; let alive = true;
    void Promise.all([clear && !reveal ? null : beatQuestRoadBake(n.pic, n.y, w, h, over, true, n.flip, road), clear || reveal ? beatQuestRoadBake(n.pic, n.y, w, h, over, false, n.flip, road) : null]).then(([g, c]) => { if (alive) setArt({ g, c }); });
    return () => { alive = false; };
  }, [near, clear, reveal, w, h]);
  return <div className="rt" data-clear={clear ? '1' : undefined} style={{ left: i * step - over / 2, width: w, height: h }}>
    {near && !art.g && !art.c ? <img src={n.pic} alt="" draggable={false} className={`raw${clear ? '' : ' g'}`} style={n.flip ? { transform: 'scaleX(-1)' } : undefined} /> : null}{/* 焼けるまでの間だけ、元の絵 */}
    {near && art.g && (!clear || reveal) ? <img src={art.g} alt="" draggable={false} /> : null}
    {near && art.c ? <img src={art.c} alt="" draggable={false} className={reveal ? 'back' : ''} /> : null}
  </div>;
};
const BeatQuestRoadMap = ({ road, base, ch, p, cur, setSel, starter, party, onNextChapter }) => {
  const box = React.useRef(null), world = React.useRef(null), pal = React.useRef(null), busy = React.useRef(null), at = React.useRef(null), first = React.useRef(true);
  const [size, setSize] = React.useState({ step: 0, w: 0, h: 0, over: 0, vw: 0 });
  const [view, setView] = React.useState(0); // まん中に見えている場所
  const [play, setPlay] = React.useState(null); // { no, phase: 'back' | 'go' }
  React.useLayoutEffect(() => {
    const el = box.current; if (!el) return undefined;
    const fit = () => { const h = el.clientHeight, vw = el.clientWidth; if (!h || !vw) return; const step = Math.round(Math.max(vw * 0.86, Math.min(h * 1.02, vw * 1.25))), over = Math.round(step * 0.16); // 下の札の高さで地図の高さが変わっても焼き直さない。いちばん高い時の大きさで焼き、下をそろえて上を切る
      setSize((s) => (s.vw === vw && s.h >= h ? s : { step: s.vw === vw && s.step ? s.step : step, w: (s.vw === vw && s.step ? s.step : step) + (s.vw === vw && s.step ? s.over : over), h, over: s.vw === vw && s.step ? s.over : over, vw })); };
    fit(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null; if (ro) ro.observe(el); return () => { if (ro) ro.disconnect(); };
  }, []);
  const no = cur && cur.ep ? cur.ep : cur && cur.train ? base + (road.find((r) => r.train === cur.train) || road[0]).ep : base + 1;
  const idx = Math.max(0, road.findIndex((r) => base + r.ep === no));
  const spotX = (i) => i * size.step + size.step * 0.36, camX = (i) => Math.max(0, Math.min(road.length * size.step + size.step * 0.8 - size.vw, i * size.step + size.step / 2 - size.vw / 2));
  const cleared = p ? p.cleared : [];
  const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const stop = () => { const b = busy.current; if (b) { busy.current = null; b(); } };
  // 相棒と画面を i の場所へ。弾む数は進む長さで決める。押せば着いた形へ飛ぶ
  const move = (i, ms, done) => {
    const el = box.current, w = pal.current; if (!el || !w || !size.step) return;
    stop(); const from = at.current == null ? i : at.current, x0 = spotX(from), x1 = spotX(i), s0 = el.scrollLeft, s1 = camX(i), hops = Math.max(2, Math.min(5, Math.round(Math.abs(x1 - x0) / 90))), dir = x1 >= x0 ? 1 : -1;
    let raf = 0; const put = (u) => { const v = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, k = v * hops, hop = u >= 1 ? 0 : Math.abs(Math.sin(k * Math.PI)); w.style.transform = `translate3d(${x0 + (x1 - x0) * v}px,${-hop * 26}px,0) rotate(${u >= 1 ? 0 : Math.sin(k * Math.PI * 2) * 5 * dir}deg) scale(${1 + 0.05 * (1 - hop) * (u < 1 ? 1 : 0)},${1 - 0.07 * (1 - hop) * (u < 1 ? 1 : 0)})`; el.scrollLeft = s0 + (s1 - s0) * v; };
    const end = () => { cancelAnimationFrame(raf); busy.current = null; at.current = i; put(1); if (done) done(); };
    if (!ms || reduced() || from === i && Math.abs(s1 - s0) < 2) { end(); return; }
    const t0 = performance.now(), step = (t) => { const u = Math.min(1, (t - t0) / ms); if (u >= 1) { end(); return; } put(u); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); busy.current = end;
  };
  // 戦いから戻って、クリアが1つ増えていたら: 色が戻る → 次の場所へ進む
  const hold = React.useRef(false); // 色が戻る場面のあいだは、選んでいる話が替わっても動かさない
  React.useLayoutEffect(() => {
    if (!p || !size.step) return;
    const seen = BEAT_QUEST_ROAD_SEEN.cleared, now = cleared.filter((x) => road.some((r) => base + r.ep === x)); BEAT_QUEST_ROAD_SEEN.cleared = cleared.slice();
    const fresh = seen ? now.filter((x) => !seen.includes(x)) : [];
    if (fresh.length === 1 && !play) { const i = road.findIndex((r) => base + r.ep === fresh[0]); at.current = i; hold.current = true; first.current = false; setSel({ ep: fresh[0] }, true); setPlay({ no: fresh[0], phase: 'wait' }); setView(i); requestAnimationFrame(() => { hold.current = false; move(i, 0); });
      // 色つきの絵を焼き終えてから、輪を広げる
      const r = road[i]; void Promise.all([true, false].map((g) => beatQuestRoadBake(r.pic, r.y, size.w, size.h, size.over, g, r.flip, ch.chapter))).then(() => setPlay((v) => (v && v.phase === 'wait' ? { ...v, phase: 'back' } : v))); }
  }, [p, size.step]);
  React.useEffect(() => {
    if (!play) return undefined;
    const i = road.findIndex((r) => base + r.ep === play.no), nx = road[i + 1];
    if (play.phase === 'wait') { const t = setTimeout(() => setPlay({ ...play, phase: 'back' }), 1200); return () => clearTimeout(t); } // 焼けない端末でも止まらない
    if (play.phase === 'back') { if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') Audio_.fgPlaySeFile('audio/se-ms-fanfare.mp3'); const t = setTimeout(() => setPlay({ ...play, phase: 'go' }), 1500); return () => clearTimeout(t); }
    const next = nx && beatQuestStoryOpenNo(p, base + nx.ep) ? base + nx.ep : 0; setPlay(null); if (next) setSel({ ep: next }, true); return undefined;
  }, [play]);
  React.useEffect(() => { if (!size.step || !p || play || hold.current) return; move(idx, first.current ? 0 : 1300); first.current = false; }, [idx, size.step, size.vw, play, !!p]);
  React.useEffect(() => () => stop(), []);
  const onScroll = () => { const el = box.current; if (!el || !size.step) return; const v = Math.round((el.scrollLeft + size.vw / 2 - size.step / 2) / size.step); if (v !== view) setView(v); };
  const skip = () => { if (play) setPlay({ ...play, phase: 'go' }); else stop(); };
  const m = beatQuestFieldParty(party, starter).members[0], allDone = road.every((r) => cleared.includes(base + r.ep));
  return <div className="mhbq-map-area road-map" data-beat-quest-map-area data-beat-quest-road>
    <div className="road-dots" role="group" aria-label="話を選ぶ">{road.map((r) => { const e = base + r.ep, open = p ? beatQuestStoryOpenNo(p, e) : false, clear = cleared.includes(e); return <button key={e} type="button" aria-label={`第${r.ep}話`} aria-pressed={no === e} className={clear ? 'done' : open ? 'open' : 'lock'} onClick={() => setSel({ ep: e })}><b>{r.ep}</b></button>; })}</div>
    <div className="road-view" ref={box} onScroll={onScroll} onPointerDown={skip}>
      <div className="road-world" ref={world} style={{ opacity: p ? undefined : 0, width: road.length * size.step + size.step * 0.8 }}>
        {road.map((r, i) => <BeatQuestRoadTile road={ch.chapter} key={r.ep} n={r} i={i} size={size} near={Math.abs(i - view) <= 1 || Math.abs(i - idx) <= 1} clear={cleared.includes(base + r.ep) && !(play && play.no === base + r.ep)} reveal={!!(play && play.phase === 'back' && play.no === base + r.ep)} />)}
        {size.step && BEAT_QUEST_ROAD_NEXT[ch.chapter] ? <BeatQuestRoadTile road={ch.chapter} n={BEAT_QUEST_ROAD_NEXT[ch.chapter]} i={road.length} size={size} near={view >= road.length - 2} clear={allDone} reveal={false} /> : null}
        {size.step ? road.map((r, i) => { const e = base + r.ep, open = p ? beatQuestStoryOpenNo(p, e) : false, clear = cleared.includes(e), on = !!(cur && cur.ep === e), info = ch.episodes.find((x) => x.no === r.ep), sp = r.train ? beatQuestTrainSpot(r.train) : null, spOpen = sp ? beatQuestTrainOpen(p, sp) : false;
          return <React.Fragment key={r.ep}>
            <button type="button" data-beat-quest-story-ep={e} data-open={open ? '1' : undefined} data-done={clear ? '1' : undefined} aria-pressed={on} className={`road-sign${clear ? ' done' : open ? ' open' : ' lock'}`} style={{ left: spotX(i) + size.step * 0.02 }} onClick={() => setSel({ ep: e })}><small>第{r.ep}話{clear ? ' クリア' : open ? '' : ' 未解放'}</small><b>{open || clear ? info.title : '？？？'}</b></button>
            {sp ? <button type="button" data-beat-quest-train={r.train} data-open={spOpen ? '1' : undefined} aria-pressed={!!(cur && cur.train === r.train)} className={`road-train${spOpen ? ' open' : ' lock'}`} style={{ left: i * size.step + Math.min(size.step * 0.76, size.step / 2 + size.vw / 2 - 86) }} onClick={() => setSel({ train: r.train })}><small>{spOpen ? '修行の場' : '修行(未解放)'}</small><b>{sp.name}</b></button> : null}
          </React.Fragment>; }) : null}
        {size.step ? <button type="button" className={`road-end${allDone ? ' open' : ''}`} style={{ left: road.length * size.step + size.step * 0.4 }} disabled={!allDone || !onNextChapter} onClick={onNextChapter || undefined}><small>{allDone ? '道はつづく' : 'この先'}</small><b>第{ch.chapter + 1}章へ{allDone && onNextChapter ? ' ▶' : ''}</b></button> : null}
        {m ? <div className="road-pal" ref={pal} aria-hidden="true"><BeatQuestBody m={m} size={150} className="art" /></div> : null}
      </div>
    </div>
    {play && play.phase === 'back' ? <p className="road-back" role="status">色と音が戻った！</p> : null}
  </div>;
};
// 空いている枠に、いま付けられる物が余っているか。武器は持てる子の開いた枠、防具とアクセは同じシリーズが重ならない枠だけを数える
//   出発の前の札が「装備に空きがあります」を出すかだけに使う(付けるのは本人。勝手に付けない)
const beatQuestGearRoom = (s) => {
  if (!s || beatQuestNoGear()) return false;
  const team = beatQuestFieldParty(s.party, s.starter).members, keys = team.map(beatQuestMemberKey);
  if (beatQuestArmsOn(s) && s.armOk) {
    const used = new Set(Object.values(s.armWield || {}).flat().filter(Boolean)), n = beatQuestArmSlotsAt(beatQuestArmReachNow);
    const free = team.filter((m, i) => Array.from({ length: n }, (_, k) => ((s.armWield || {})[keys[i]] || [])[k]).some((u) => !u));
    if (s.arms.items.some((w) => !used.has(w.uid) && free.some((m) => beatQuestArmCanUse(m.sp, w)))) return true;
  }
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null, eq = beatQuestStoryEquipRead(s.storyEquipRaw, c);
  if (!eq.ok || !eq.record) return false;
  const rows = eq.record.members, by = new Map(c.gear.items.map((x) => [x.uid, x])), worn = new Set(Object.values(rows).flatMap((r) => [r.armor, ...r.acc]).filter(Boolean));
  return c.gear.items.some((it) => !worn.has(it.uid) && keys.some((k) => {
    const row = rows[k] || { armor: null, acc: [null, null, null] };
    const kind = beatQuestStoryEquipKind(it); return kind === 'armor' ? !row.armor : kind === 'acc' && row.acc.some((u) => !u) && !row.acc.some((u) => u && beatQuestStoryEquipFamily(by.get(u)) === beatQuestStoryEquipFamily(it));
  }));
};
// 出発の前と修行の Lv を選ぶ所: チーム総合力(3体の総合力の合計・社長 r1223-922)・推奨の総合力・譜面がやさしくなるか(社長 r1223-895)。戦いに出た時と同じ隊・同じ計算(39-beat-quest-force.jsx)
//   lv … 物語は話の番号・修行は選んだ Lv / join … その話を始める時に入る仲間(第2・3話)も数える
const BEAT_QUEST_DAN_SAY = Object.freeze({ '-1': ['やさしい', 'easy'], '-0.5': ['少しやさしい', 'easy'], 0: ['ふつう', ''], 0.5: ['少しむずかしい', 'hard'] });
const BeatQuestForceNote = ({ lv, no = 0, party, starter, equip }) => {
  const v = React.useMemo(() => {
    if (no === 1 && !starter) return null; // 相棒を選ぶ前
    try {
      const st = starter && no ? { ...starter, joined: [...starter.joined, ...beatQuestStarterJoinFor(starter, no)] } : starter;
      const team = beatQuestForceTeam(beatQuestFieldParty(party, st), equip), now = beatQuestForceSum(team), need = beatQuestForceNeed(lv, team.length, beatQuestForceGot(equip && equip.arms, lv));
      return now > 0 && need > 0 ? { now, need, shift: beatQuestDanShift(now / need) } : null;
    } catch (e) { return null; }
  }, [lv, no, party, starter, equip && equip.arms, equip && equip.armWield, equip && equip.loadout, equip && equip.gear]);
  if (!v) return null;
  const [say, tone] = BEAT_QUEST_DAN_SAY[v.shift] || BEAT_QUEST_DAN_SAY[0];
  return <dl className="mhbq-force" data-beat-quest-force={v.shift}><div className={tone === 'hard' ? 'low' : ''}><dt>チーム総合力</dt><dd>{v.now.toLocaleString()}</dd></div><div><dt>推奨</dt><dd>{v.need.toLocaleString()}</dd></div><div className={tone}><dt>譜面</dt><dd className="say">{say}</dd></div></dl>;
};
// 修行の場を開いた時の Lv: 推奨の総合力が、いまのチーム総合力を超えない、いちばん高い Lv。無ければ、その場所のいちばん低い Lv(窓口 12/26)。数え方は出発の前の札(BeatQuestForceNote)と同じ
const beatQuestTrainStartLv = (levels, power) => { if (!power) return levels[0]; let at = levels[0]; for (const lv of levels) if (beatQuestForceNeed(lv, power.size, beatQuestForceGot(power.arms, lv)) <= power.now) at = lv; return at; };
const BeatQuestMapScreen = ({ tier, party, trainDaily, adventureEquip, starter, last, onBack, onLap = null, onGear = null }) => {
  const farm = BEAT_QUEST_STORE.get().farm, lapOn = !!onLap && beatQuestLapOn();
  const trainLeft = useBeatQuestTrainDailyLeft(trainDaily);
  const [trainFailed, setTrainFailed] = React.useState(false);
  const [adventureTechOpen, setAdventureTechOpen] = React.useState(false);
  const [p, setP] = React.useState(null);
  const startFail = () => { const v = BEAT_QUEST_START_FAIL.v; BEAT_QUEST_START_FAIL.v = null; return v; };
  const [fail, setFail] = React.useState(() => startFail() || false); // 進み具合を読めなかった(書かずにやり直しを出す)。{ text, again } なら、その文と「もう一度保存」を出す
  React.useEffect(() => { const on = () => { const v = startFail(); if (v) setFail(v); }; window.addEventListener('mh-beat-quest-start-fail', on); return () => window.removeEventListener('mh-beat-quest-start-fail', on); }, []);
  const [tick, setTick] = React.useState(0);
  const [sel, setSel] = React.useState(null); // { ep } か { train }
  const [perkOpen, setPerkOpen] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    const load = () => { void beatQuestStoryLoad().then((v) => { if (!alive) return; setFail((f) => (v ? (f && f.text ? f : false) : true)); setP(v); }); };
    load(); window.addEventListener('mh-beat-quest-story', load);
    return () => { alive = false; window.removeEventListener('mh-beat-quest-story', load); };
  }, [tick]);
  React.useEffect(() => { if (p && lapOn) void beatQuestTicketCheck(p); }, [p, lapOn]);
  const wide = useBeatQuestWide();
  // 見ている章(初めは、いま進めている章)。章を替えたら選んでいる場所も戻す
  const [chPick, setChPick] = React.useState(null);
  const [trainPick, setTrainPick] = React.useState({ spot: '', lv: null, target: '' });
  const eq = adventureEquip, trainPower = React.useMemo(() => {
    try { const team = beatQuestForceTeam(beatQuestFieldParty(party, starter), eq), now = beatQuestForceSum(team); return now > 0 ? { now, size: team.length, arms: eq && eq.arms } : null; } catch (e) { return null; }
  }, [party, starter, eq && eq.arms, eq && eq.armWield, eq && eq.loadout, eq && eq.gear]);
  const chNo = chPick || beatQuestStoryCurrentChapter(p);
  const at = beatQuestStoryChapterAt(chNo) || beatQuestStoryChapterAt(1);
  const ch = at ? at.ch : null, base = at ? at.base : 0;
  const chList = beatQuestStoryChapterList();
  // 幅の狭い地図で選択中の章が隠れる時だけ、章の帯の中を動かす。
  const chaptersRef = React.useRef(null);
  React.useLayoutEffect(() => {
    const bar = chaptersRef.current;
    const selected = bar?.querySelector('[aria-pressed="true"]');
    if (!selected || bar.scrollWidth <= bar.clientWidth) return;
    const a = bar.getBoundingClientRect(), b = selected.getBoundingClientRect();
    bar.scrollLeft += Math.min(0, b.left - a.left) + Math.max(0, b.right - a.right);
  }, [chNo, wide, chList.length]);
  const map = beatQuestMapOf(ch ? ch.chapter : 1);
  // 初めに選ぶのは、まだクリアしていない開いた話(未開放なら第1話、全部クリアなら最後の話)。番号は通し
  const firstSel = () => { const eps = ch ? ch.episodes.map((e) => base + e.no) : []; const n = p ? (eps.find((no) => beatQuestStoryOpenNo(p, no) && !p.cleared.includes(no)) || (eps.every((no) => p.cleared.includes(no)) ? eps[eps.length - 1] : eps[0])) : null; return n ? { ep: n } : null; };
  const inCh = (c) => !!(c && (c.ep ? map.nodes.some((n) => n.ep === c.ep) : map.nodes.some((n) => n.train === c.train)));
  const cur = (inCh(sel) && sel) || firstSel();
  const done = p && ch ? ch.episodes.filter((e) => p.cleared.includes(base + e.no)).length : 0;
  const lvTop = Math.max(...party.members.map((m) => beatQuestLevelOf(m.exp, m.aw).lv));
  if (!ch) return null;
  const nextClosed = beatQuestStoryNextClosed(ch.chapter);
  const epNo = cur && cur.ep ? cur.ep : 0; // 通し番号
  const ep = epNo ? ch.episodes.find((e) => base + e.no === epNo) : null;
  const spot = cur && cur.train ? beatQuestTrainSpot(cur.train) : null;
  const trainLevels = spot ? beatQuestTrainLevels(p, spot) : [];
  const trainLv = trainPick.spot === (spot && spot.id) && trainLevels.includes(trainPick.lv) ? trainPick.lv : trainLevels.length ? beatQuestTrainStartLv(trainLevels, trainPower) : undefined;
  const trainTarget = !beatQuestNoGear() && trainPick.spot === (spot && spot.id) ? trainPick.target : '';
  const pickTrain = (patch) => setTrainPick({ spot: spot.id, lv: trainLv, target: trainTarget, ...patch });
  const trainTicket = lapOn && farm.ticket > 0 && !(trainDaily && trainDaily.unreadable);
  const go = () => {
    if (ep) void beatQuestStoryBegin(epNo, tier).then((ok) => { if (!ok) setFail(true); });
    else if (spot && trainLv && (trainLeft || trainTicket)) { setTrainFailed(false); void beatQuestTrainBegin(spot, tier, trainLv, trainTarget).then((ok) => { if (!ok) setTrainFailed(true); }); }
  };
  const epOpen = ep && p ? beatQuestStoryOpenNo(p, epNo) : false;
  const spotOpen = spot ? beatQuestTrainOpen(p, spot) : false;
  const foe = ep ? BEAT_QUEST_STORY_FOES[epNo] : null;
  const lord = spotOpen ? beatQuestTrainLord(spot, trainLv) : null;
  const compactTrain = spotOpen && (ch.chapter >= 3 || !!BEAT_QUEST_ROADS[ch.chapter]); // 道の地図では、選んでいる間も場所の絵を見せる
  // 推奨Lv。いちばん高い子でも届かないときは赤い字(いまの Lv は編成の札に出ているので書かない)
  const lvNote = (lv) => <em className={lvTop >= lv ? 'lv' : 'lv low'}>推奨 Lv.{lv}</em>;
  if (perkOpen) return <BeatQuestPerkScreen st={BEAT_QUEST_STORE.get()} story={p} wide={wide} backLabel="地図へ" onBack={() => setPerkOpen(false)} />;
  return (
    <div data-beat-quest-map data-beat-quest-map-chapter={ch.chapter} data-beat-quest-wide={wide ? '1' : '0'} className={`mhbq mhbq-map${wide ? ' mhbq-wide' : ''}`}><style>{BEAT_QUEST_CSS}{BEAT_QUEST_MAP_CSS}</style>
      {p && p.cleared.includes(2) ? <BeatQuestTrainIntro /> : null}
      <div style={{ padding: '8px 16px 0' }}><ScreenHead title={ch.title} wrapTitle={ch.chapter >= 4} onBack={onBack} backLabel="クエストへ" compact right={beatQuestTurnButton()} /></div>
      <BeatQuestStorySaveWarning last={last} />
      <div className="mhbq-map-toolbar">
        <span className="prog" data-beat-quest-map-prog>第{ch.chapter}章 {done}/{ch.episodes.length}話</span>
        {/* 章の切り替え(章が2つ以上あるときだけ)。まだ開いていない章も地図は見られる(話は ？？？) */}
        {chList.length > 1 ? (
          <span className="chs" data-beat-quest-map-chapters ref={chaptersRef}>
            {chList.map((c) => <button key={c.chapter} type="button" data-beat-quest-map-ch={c.chapter} aria-label={"第" + c.chapter + "章"} aria-pressed={c.chapter === ch.chapter} onClick={() => { setChPick(c.chapter); setSel(null); }}><span className="chapter-word">第</span>{c.chapter}<span className="chapter-word">章</span></button>)}
          </span>
        ) : null}
        {starter && p?.cleared.includes(1) && typeof BeatQuestTechSheet === 'function' ? (
          <PlateButton thin className="mhbq-map-tech" data-beat-quest-map-techs-open onClick={() => setAdventureTechOpen(true)}>技セット</PlateButton>
        ) : null}
      </div>
      {adventureTechOpen && typeof BeatQuestTechSheet === 'function' ? <BeatQuestTechSheet party={beatQuestFieldParty(party, starter)} equip={adventureEquip} onClose={() => setAdventureTechOpen(false)} /> : null}
      {BEAT_QUEST_ROADS[ch.chapter] ? <BeatQuestRoadMap key={ch.chapter} road={BEAT_QUEST_ROADS[ch.chapter]} base={base} ch={ch} p={p} cur={cur} setSel={(x, auto = false) => { setSel(x); /* auto … クリアの後に地図が自分で選ぶ時。周回の入口は、人が押した時だけ開く */ if (!auto && lapOn && x && x.ep && p && p.cleared.includes(x.ep)) onLap(x.ep); }} starter={starter} party={party}
        onNextChapter={chList.some((c) => c.chapter === ch.chapter + 1) ? () => { setChPick(ch.chapter + 1); setSel(null); } : null} /> : <div className="mhbq-map-area" data-beat-quest-map-area>
        <img className="bg" src={map.terrain || (typeof mhSmallArt === 'function' ? mhSmallArt(map.pic) : map.pic)} alt="" draggable={false} />
        <BeatQuestMapRoad map={map} wide={false} harbor={ch.chapter === 2} />
        <BeatQuestMapRoad map={map} wide harbor={ch.chapter === 2} />
        {map.nodes.map((n) => {
          const pos = { '--x': `${n.x}%`, '--y': `${n.y}%`, '--wx': `${n.wx}%`, '--wy': `${n.wy}%` };
          if (n.ep) {
            const open = p ? beatQuestStoryOpenNo(p, n.ep) : false, clear = !!(p && p.cleared.includes(n.ep));
            const on = !!(cur && cur.ep === n.ep);
            return (
              <button key={`e${n.ep}`} type="button" data-beat-quest-story-ep={n.ep} data-open={open ? '1' : undefined} data-done={clear ? '1' : undefined} aria-pressed={on}
                className={`node ep${clear ? ' done' : open ? ' open' : ' lock'}`} style={pos} onClick={() => { setSel({ ep: n.ep }); if (lapOn && clear) onLap(n.ep); }}>
                <b>{n.ep - base}</b>
              </button>
            );
          }
          const sp = beatQuestTrainSpot(n.train); if (!sp) return null;
          const open = beatQuestTrainOpen(p, sp), on = !!(cur && cur.train === n.train);
          return (
            <button key={n.train} type="button" data-beat-quest-train={n.train} data-open={open ? '1' : undefined} aria-pressed={on}
              className={`node tr${open ? ' open' : ' lock'}`} style={pos} onClick={() => setSel({ train: n.train })}>
              <img src={typeof mhSmallArt === 'function' ? mhSmallArt(sp.pic) : sp.pic} alt="" draggable={false} /><small>修行</small>
            </button>
          );
        })}
      </div>}
      <div className={compactTrain ? 'mhbq-map-card mhbq-train-compact' : 'mhbq-map-card'} data-beat-quest-map-card>
        {/* 体験版の終わり: この章を全部クリアして、次の章が閉じているとき(地図の場所を隠さないよう、下の札の頭の帯) */}
        {nextClosed && done >= ch.episodes.length ? (beatQuestTrialForm() ? <BeatQuestTrialEnd map /> : <div className="mhbq-map-cont" data-beat-quest-map-continue><small>第{ch.chapter}章 クリア</small><b>第{nextClosed}章につづく</b></div>) : null}
        {fail ? (
          <div data-beat-quest-story-fail className="mhbq-story-fail">
            <p style={{ wordBreak: 'auto-phrase' }}>{fail.text || '物語の進み具合を読み込めませんでした。'}</p>
            {fail.text ? <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
              <PlateButton data-beat-quest-start-again onClick={() => { const { again } = fail; setFail(false); again(); }}>もう一度保存</PlateButton>
              <PlateButton thin data-beat-quest-start-close onClick={() => setFail(false)}>閉じる</PlateButton>
            </div> : <PlateButton onClick={() => { setFail(false); setTick((n) => n + 1); }}>もう一度読み込む</PlateButton>}
          </div>
        ) : ep ? (<>
          <div className="row">
            {epOpen && foe ? <img className="face" src={beatQuestFaceSrc(foe.look || foe.sp)} alt="" draggable={false} /> : <span className="face none" aria-hidden="true">?</span>}
            <div className="txt">
              <small>第{ep.no}話{p && p.cleared.includes(epNo) ? '・クリア' : ''}</small>
              <b style={JA_WRAP_STYLE}>{epOpen ? beatQuestFoeNameWrap(ep.title) : '？？？'}</b>
              <span>{epOpen && foe ? <i className="boss"><span>山場 {foe.name}</span></i> : epOpen ? '山場は準備中' : ep.no > 1 ? `第${ep.no - 1}話をクリアすると開く` : `第${ch.chapter - 1}章をクリアすると開く`}</span>
              {epOpen && ch.chapter >= 4 && ep.map?.[0]?.t ? <span>{ep.map[0].t}</span> : null}
            </div>
            {epOpen && !beatQuestNoGear() && beatQuestArmsOn(BEAT_QUEST_STORE.get()) ? <BeatQuestFarmOdds no={epNo} /> : null}
          </div>
          {epOpen && foe ? <BeatQuestForceNote lv={epNo} no={epNo} party={party} starter={starter} equip={adventureEquip} /> : null}
          {/* 知らせは1つだけ(能力 → 装備の空きの順)。2つ並べると、低い横で「出発」が画面の外へ出る */}
          {epOpen && beatQuestPerkWaitingAll(BEAT_QUEST_STORE.get()) ? <ChipButton className="room" data-beat-quest-perk-call onClick={() => setPerkOpen(true)}>アビリティを選ぶ <BeatQuestPerkBadge n={beatQuestPerkWaitingAll(BEAT_QUEST_STORE.get())} /></ChipButton> : onGear && epOpen && p && p.cleared.includes(1) && !p.cleared.includes(epNo) && beatQuestGearRoom(BEAT_QUEST_STORE.get()) ? <ChipButton className="room" data-beat-quest-map-gear onClick={onGear}>装備に空きがあります ▶</ChipButton> : null}
          <BeatQuestMapPrologue p={p} no={epNo} />
          {epOpen && lapOn && !BEAT_QUEST_STORE.get().armOk ? <small role="alert">{BEAT_QUEST_ARM_BAD_NOTE}</small> : null}
          {epOpen && lapOn && p && p.cleared.includes(epNo) ? <PlateButton data-beat-quest-lap-open onClick={() => onLap(epNo)}>クエストバトル ▶</PlateButton> : epOpen && beatQuestStoryCanSkip(p, epNo, BEAT_QUEST_STORE.get().starter) ? (
            <div className="mhbq-story-actions">
              <PlateButton data-beat-quest-map-go onClick={() => { void beatQuestStoryBegin(epNo, tier, false, null, true).then((ok) => { if (!ok) setFail(true); }); }}>物語から見る</PlateButton>
              <PlateButton data-beat-quest-story-skip onClick={() => { void beatQuestStoryBegin(epNo, tier, true).then((ok) => { if (!ok && !BEAT_QUEST_STORE.get().battle) setFail(true); }); }}>バトルへ</PlateButton>
            </div>
          ) : <PlateButton data-beat-quest-map-go disabled={!epOpen} onClick={go}>{p && p.cleared.includes(epNo) ? 'もう一度遊ぶ ▶︎' : '出発 ▶︎'}</PlateButton>}
        </>) : spot ? (<>
          <div className="row" data-beat-quest-train-card>
            <img className="face spot" src={typeof mhSmallArt === 'function' ? mhSmallArt(spot.pic) : spot.pic} alt="" draggable={false} />
            <div className="txt">
              <small>{lapOn ? '修行の場' : '修行の場・1日5回まで'}</small>
              <b>{spot.name}</b>
              <span>{spotOpen ? <>{spot.lord}と1戦{lapOn ? '' : `・残り${trainLeft}/5回`}</> : `第${(beatQuestStoryEpisode(spot.after) || { no: spot.after }).no}話をクリアすると開く`}</span>
            </div>
            {spotOpen && !beatQuestNoGear() && beatQuestArmsOn(BEAT_QUEST_STORE.get()) ? <BeatQuestFarmOdds spot={spot.id} no={trainLv} /> : null}
          </div>
          {spotOpen ? <div className="mhbq-train-options" data-beat-quest-train-options>
            <div className="mhbq-train-level" role="group" aria-label="修行の推奨レベル">
              <PlateButton thin aria-label="推奨レベルを下げる" disabled={trainLv <= spot.lo} onClick={() => pickTrain({ lv: trainLv - 1 })}>−</PlateButton>
              <span aria-live="polite"><em className="lv">Lv.{trainLv}</em><small>Lv.{spot.lo}〜{spot.hi}</small></span>
              <PlateButton thin aria-label="推奨レベルを上げる" disabled={trainLv >= spot.hi} onClick={() => pickTrain({ lv: trainLv + 1 })}>＋</PlateButton>
            </div>
            <BeatQuestForceNote lv={trainLv} party={party} starter={starter} equip={adventureEquip} />
            <p data-beat-quest-train-song>曲：ランダム</p>
            {beatQuestNoGear() ? null : beatQuestArmsOn(BEAT_QUEST_STORE.get()) ? null : compactTrain ? (
              <label>戦利品の狙い
                <select value={trainTarget} onChange={(e) => pickTrain({ target: e.target.value })}>
                  {Object.entries(BEAT_QUEST_TRAIN_FOCUS).map(([key, cfg]) => <option key={key} value={key}>{cfg.label}</option>)}
                </select>
              </label>
            ) : <div className="mhbq-train-prize" role="group" aria-label="戦利品の狙い">
              <small>戦利品の狙い</small>
              <div>{Object.entries(BEAT_QUEST_TRAIN_FOCUS).map(([key, cfg]) => <PlateButton thin key={key} aria-pressed={trainTarget === key} onClick={() => pickTrain({ target: key })}>{cfg.label}</PlateButton>)}</div>
            </div>}
          </div> : null}
          {spotOpen && lapOn ? <BeatQuestTrainTicket left={trainLeft} ticket={farm.ticket} /> : null}
          {spotOpen && !trainLeft && !trainTicket ? <small>{trainDaily && trainDaily.unreadable ? '修行の記録を読み込めませんでした' : '毎朝4時に回数が戻る'}</small> : trainFailed ? <small role="status">修行を始められませんでした</small> : null}
          <PlateButton data-beat-quest-map-go disabled={!spotOpen || (!trainLeft && !trainTicket)} onClick={go}>{spotOpen && !trainLeft && trainTicket ? 'チケットで修行 ▶' : '修行に出る ▶'}</PlateButton>
        </>) : null}
      </div>
    </div>
  );
};
const BEAT_QUEST_MAP_CSS = `
.mhbq-map .mhbq-map-tech{flex:0 0 auto;min-height:44px;min-width:52px;padding:5px 7px;white-space:nowrap}
.mhbq-story-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:100%}
.mhbq-story-actions button{min-width:0;min-height:44px;white-space:normal}
.mhbq-map .mhbq-train-level{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:3px;text-align:center}
.mhbq-map .mhbq-train-level button,.mhbq-map .mhbq-train-prize button{min-height:44px;min-width:44px}
.mhbq-map .mhbq-train-level small{display:block}
.mhbq-map .mhbq-train-options [data-beat-quest-train-song]{margin:2px 0;overflow-wrap:anywhere}
.mhbq-map .mhbq-train-prize>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}
.mhbq-map .mhbq-train-prize button{font-size:11px;white-space:normal;line-height:1.13;padding:4px;min-width:0}
.mhbq-map .mhbq-train-level button{width:44px;height:44px;min-height:44px;padding:0;display:inline-grid;place-items:center;font-size:18px}
.mhbq-map .mhbq-train-prize button[aria-pressed=true]{outline:2px solid #f1cc74;outline-offset:-3px}

.mhbq-train-options{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;width:100%;min-width:0;margin:4px 0}

.mhbq-map-area{position:relative;flex:1 1 auto;min-height:240px;margin:8px 16px 0;border-radius:16px;border:1px solid #3b3566;overflow:hidden;background:#173018}
.mhbq-map-area .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(.75) brightness(.62)}
.mhbq-map-area .road{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.mhbq-map-area .road{pointer-events:none}
.mhbq-map-area .road path{fill:none;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.mhbq-map-area .road .under{stroke:#544335;stroke-width:5;opacity:.74}
.mhbq-map-area .road .trail{stroke:#f4dca2;stroke-width:2.6}
.mhbq-map-area .road .side{stroke:#f7e3b8;stroke-width:2.2;stroke-dasharray:1 5}
.mhbq-map-area .road .tide{stroke:#d1eced;stroke-width:2.6;stroke-dasharray:2 4}
.mhbq-map-area .road.wide{display:none}
.mhbq-map-area .chs{position:absolute;right:8px;top:8px;display:flex;gap:4px;z-index:2}
.mhbq-map-area .chs button{min-height:32px;padding:0 10px;border-radius:8px;border:1px solid #3b3566;background:rgba(11,6,32,.82);font-size:11px;font-weight:900;color:#cbd5e1;box-shadow:0 2px 0 #0b0620}
.mhbq-map-area .chs button[aria-pressed="true"]{border-color:#f5c542;background:#3b2a0a;color:#fde047}
.mhbq-map-area .chs button:active{transform:translateY(2px);box-shadow:none}
.mhbq-map-cont{display:flex;align-items:baseline;justify-content:center;gap:10px;margin:0 0 8px;padding:6px 12px;border-radius:12px;border:2px solid #f5c542;background:#3b2a0a;box-shadow:0 3px 0 #1a1204;white-space:nowrap}
.mhbq-map-cont small{font-size:12px;font-weight:900;color:#a7f3d0}
.mhbq-map-cont b{font-size:18px;font-weight:900;color:#fde047;letter-spacing:.06em}
.mhbq-map-area .prog{position:absolute;left:8px;top:8px;padding:0 8px;border-radius:8px;background:rgba(11,6,32,.82);font-size:11px;font-weight:900;line-height:24px;color:#fde047;font-variant-numeric:tabular-nums}
.mhbq-map-area .node{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;border:0;background:none;color:#fff}
.mhbq-map-area .node.ep b{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:999px;border:2px solid #f5c542;background:#3b2a0a;font-size:16px;font-weight:900;box-shadow:0 3px 0 #1a1204}
.mhbq-map-area .node.ep.done b{border-color:#34d399;background:#064e3b;color:#a7f3d0}
.mhbq-map-area .node.ep.lock b{border-color:#64748b;background:#1f2937;color:#94a3b8;box-shadow:0 3px 0 #0b1220}
.mhbq-map-area .node.tr img{width:40px;height:40px;border-radius:12px;border:2px solid #a78bfa;object-fit:cover;background:#140f2a;box-shadow:0 3px 0 #120a2a}
.mhbq-map-area .node.tr small{margin-top:-6px;padding:0 6px;border-radius:8px;background:#4c1d95;font-size:10px;font-weight:900;line-height:16px;color:#ede9fe}
.mhbq-map-area .node.tr.lock img{filter:grayscale(1) brightness(.5);border-color:#64748b}
.mhbq-map-area .node.tr.lock small{background:#334155;color:#e2e8f0}
.mhbq-map-area .node[aria-pressed="true"] b,.mhbq-map-area .node[aria-pressed="true"] img{outline:3px solid #fde047;outline-offset:2px}
.mhbq-map-area .node::before{content:'';position:absolute;inset:-4px}
.mhbq-map-area .node:active{transform:translate(-50%,calc(-50% + 2px))}
.mhbq-map-card{display:flex;flex-direction:column;gap:8px;margin:8px 16px calc(8px + var(--mh-sa-bottom,0px));padding:12px;border-radius:16px;border:1px solid #3b3566;background:#1e1a36}
/* 島以降は狙いを1行で選ぶ。縦320・横844でも出発ボタンを残す。 */
.mhbq-map:not(.mhbq-wide):has(.mhbq-train-compact) .mhbq-map-area{min-height:220px}
.mhbq-map .mhbq-map-card.mhbq-train-compact{gap:3px;padding:7px 12px;min-height:0;overflow:auto}
.mhbq-map .mhbq-train-compact .mhbq-train-options{margin:0;gap:0}
.mhbq-map .mhbq-train-compact .mhbq-train-options [data-beat-quest-train-song]{font-size:12px;line-height:1.3;margin:0}
.mhbq-map .mhbq-train-compact .mhbq-train-level .lv.low{color:#932921}
.mhbq-map .mhbq-train-compact label{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800}
.mhbq-map .mhbq-train-compact select{flex:1;min-width:0;min-height:44px;padding:0 6px;color:#fff5d9;background:#453d30;border:1px solid #c9bb96;border-radius:5px;font-size:13px}
.mhbq-map .mhbq-train-compact>[data-beat-quest-map-go]{flex-shrink:0}
@media(max-width:340px){.mhbq-map .mh-screen-head [data-screen-title]{font-size:14px;letter-spacing:-.4px}.mhbq-map:has(.mhbq-train-compact) .mhbq-map-area{min-height:150px!important}
/* 修行の場を選んでいる間は、章の終わりの帯をしまう(話を選べば出る)。地図が低くなって、相棒が場所の札に重なるため */
.mhbq-map:not(.mhbq-wide) .mhbq-train-compact>:is(.mhbq-map-cont,[data-beat-quest-trial-end]){display:none}}
.mhbq-map .mhbq-train-compact .face.spot{width:44px;height:44px;flex-basis:44px}
.mhbq-map-card .row{display:flex;align-items:center;gap:12px;min-width:0}
.mhbq-map-card .room{flex-shrink:0;width:100%;justify-content:center;text-align:center;white-space:nowrap}
.mhbq-map-card .face{flex:0 0 auto;width:56px;height:56px;border-radius:12px;border:2px solid #f5c542;background:#0f0b22;object-fit:contain}
.mhbq-map-card .face.spot{border-color:#a78bfa;object-fit:cover}
.mhbq-map-card .face.none{display:flex;align-items:center;justify-content:center;border-color:#64748b;font-size:20px;font-weight:900;color:#94a3b8}
.mhbq-map-card .txt{display:flex;flex-direction:column;min-width:0}
.mhbq-map-card .txt small{font-size:11px;font-weight:700;color:#fde047;line-height:1.4}
.mhbq-map-card .txt b{font-size:16px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-map-card .txt .boss{display:flex;flex-wrap:wrap;gap:0 8px;font-style:normal}
.mhbq-map-card .txt span{font-size:11px;font-weight:700;color:#cbd5e1;line-height:1.4;word-break:keep-all;overflow-wrap:anywhere}
.mhbq-map-card .lv{font-style:normal;white-space:nowrap}.mhbq-map-card .lv.low{color:#f87171}
.mhbq-force{display:grid;grid-template-columns:1.5fr 1fr 2fr;gap:4px;margin:0;width:100%;flex:none}
.mhbq-force>div{min-width:0;padding:3px 2px;border-radius:8px;text-align:center;background:rgba(70,44,20,.10)}
.mhbq-force dt{font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap}.mhbq-force dd{margin:0;font-size:16px;font-weight:900;line-height:1.3;white-space:nowrap;font-variant-numeric:tabular-nums}
.mhbq-force dd.say{font-size:13px;line-height:21px}
.mhbq-map .mhbq-train-level .lv{font-size:16px;font-weight:900}
.mhbq-map .mhbq-train-compact .mhbq-force{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 6px}.mhbq-map .mhbq-train-compact .mhbq-force>div{display:flex;align-items:baseline;gap:3px;padding:0;background:none}.mhbq-map .mhbq-train-compact .mhbq-force dt{white-space:nowrap}.mhbq-map .mhbq-train-compact .mhbq-force dd{font-size:13px}.mhbq-map .mhbq-train-compact .mhbq-force dd.say{font-size:11px;line-height:17px}.mhbq-wide.mhbq-map .mhbq-train-compact .mhbq-force{justify-content:flex-start;gap:0 12px} /* 修行の札は物が多いので1行にする */
@media (orientation:landscape) and (max-height:345px),(max-width:345px){.mhbq-map .mhbq-force{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 6px}.mhbq-map .mhbq-force>div{display:flex;align-items:baseline;gap:3px;padding:0;background:none}.mhbq-map .mhbq-force dt{white-space:nowrap}.mhbq-map .mhbq-force dd{font-size:13px}.mhbq-map .mhbq-force dd.say{font-size:11px;line-height:17px}.mhbq-map .mhbq-map-card:has(.mhbq-force){gap:5px}.mhbq-map:not(.mhbq-wide):has(.mhbq-force) .mhbq-map-area{min-height:168px!important}} /* 小さい画面も1行 */
@media (orientation:landscape) and (max-height:345px){.mhbq-map .mhbq-train-options [data-beat-quest-train-song]{display:none}.mhbq-wide.mhbq-map .mhbq-map-card:has(.mhbq-force){gap:2px;padding-block:3px}.mhbq-wide.mhbq-map .mhbq-map-card:has(.mhbq-force) .row{gap:2px 8px}}
@media (orientation:portrait) and (max-width:345px){.mhbq-map .mhbq-force{display:grid!important;grid-template-columns:auto auto auto}.mhbq-map .mhbq-force>div{display:block!important}} /* 縦320: 字の下に数字(「少しむずかしい」でも2行に割れない) */
@media (orientation:landscape) and (max-height:345px){.mhbq-map .mhbq-force{display:grid!important;grid-template-columns:auto auto;justify-content:space-between!important;gap:0 4px!important}.mhbq-map .mhbq-force>div{gap:2px!important}.mhbq-map .mhbq-force>div:first-child{grid-column:1/-1}.mhbq-map .mhbq-force>div:nth-child(2) dd{font-size:11px!important}.mhbq-map .mhbq-force dd.say{letter-spacing:-.4px}} /* 低い横: チーム総合力 / 推奨と譜面 の2行 */
.mhbq-map .mhbq-force .low dd,.mhbq-map .mhbq-force .hard dd{color:#932921}.mhbq-map .mhbq-force .easy dd{color:#22603c}
.mhbq-map-card .foes{display:flex;align-items:center;gap:8px}
.mhbq-map-card .foes span{display:flex;flex-direction:column;align-items:center}
.mhbq-map-card .foes img{width:36px;height:36px;border-radius:999px;border:1px solid #3b3566;background:#0f0b22;object-fit:contain}
.mhbq-map-card .foes .lord img{border:2px solid #f87171}
.mhbq-map-card .foes small{font-size:10px;font-weight:700;color:#94a3b8;line-height:1.3}
.mhbq-map-card .foes .gain{margin-left:auto;padding:0 8px;border-radius:8px;background:#064e3b;border:1px solid #34d399;font-style:normal;font-size:11px;font-weight:900;line-height:22px;color:#a7f3d0;white-space:nowrap}
/* 横の低い画面(端末を横にした・横向きボタンで器を回した の両方。useBeatQuestWide が .mhbq-wide を付ける): 左に地図・右に札 */
.mhbq-wide.mhbq-map{display:grid;grid-template-columns:minmax(0,1fr) 280px;grid-template-rows:auto minmax(0,1fr);}
.mhbq-wide.mhbq-map > div:first-of-type{grid-column:1 / 3}
.mhbq-wide .mhbq-map-area{margin:8px 0 8px 16px;min-height:0}
.mhbq-wide .mhbq-map-area .road.tall{display:none}.mhbq-wide .mhbq-map-area .road.wide{display:block}
.mhbq-wide .mhbq-map-area .node{left:var(--wx);top:var(--wy)}
.mhbq-wide .mhbq-map-card{margin:8px 16px 8px 8px;align-self:start}
`;

// ── ランキング(④・設計 r1211-039): 今週のボス(4ラウンドで与えた合計ダメージ)と深層の最深到達階の2本 ──
// サーバ: supabase/migrations/202612120001_beat_quest_rank.sql(表 beat_quest_scores・見え方 beat_quest_rank_boss / beat_quest_rank_depth・関数 beat_quest_rank_put)
// 体験版の印 BEAT_QUEST_TRIAL のあいだは、公開の印を入れても送らない・読みに行かない。送るのは公開の印(BEAT_QUEST_RELEASE)を入れてから(撮影や見る印の試しの記録を本物のランキングへ入れない)。週はサーバが決める
const BEAT_QUEST_RANK_TIMEOUT_MS = 8000;
const beatQuestRankOn = () => !(typeof BEAT_QUEST_TRIAL !== 'undefined' && BEAT_QUEST_TRIAL) && typeof BEAT_QUEST_RELEASE !== 'undefined' && BEAT_QUEST_RELEASE === true;
const beatQuestRankName = async () => { try { return String((await storeGet('mh_breeder_name', '', false)) || '').slice(0, 40); } catch (_) { return ''; } };
// 記録を1件送る。落ちない(失敗は { ok:false, reason })
const beatQuestRankPut = async ({ kind, score, bossId = '', party = [], period = '' }) => {
  if (!beatQuestRankOn()) return { ok: false, reason: 'off' };
  const me = typeof masmonPvpSelf === 'function' ? await masmonPvpSelf(true) : null;
  if (!me || typeof SUPABASE_URL === 'undefined') return { ok: false, reason: 'nokey' };
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), BEAT_QUEST_RANK_TIMEOUT_MS) : null;
  try {
    const row = { kind, score: Math.max(0, Math.floor(Number(score) || 0)), user_name: await beatQuestRankName(), boss_id: bossId, party: party.slice(0, 3), ...(period ? { period } : {}) };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/beat_quest_rank_put`, { method: 'POST', headers: SB_HEADERS, body: JSON.stringify({ p_owner: me.owner, p_key: me.key, p_row: row }), signal: ac ? ac.signal : undefined });
    if (!r.ok) return { ok: false, reason: 'network' };
    const j = await r.json().catch(() => null);
    return j && typeof j === 'object' ? j : { ok: false, reason: 'network' };
  } catch (_) { return { ok: false, reason: 'network' }; } finally { if (timer) clearTimeout(timer); }
};
// まだ送れていないランキング用の記録(best > sent)を送る。期間は記録を始めた週(サーバは今週か、月曜4時をまたいで1時間以内の先週だけ受ける)
// 送れた → sent を上げる / 受け付けない記録(期限切れ・形・上限・鍵) → あきらめる(sent = best) / 通信・回数 → そのまま(次に開いたとき)
const BEAT_QUEST_RANK_GIVE_UP = Object.freeze(['late', 'bad', 'over_cap', 'locked']);
const beatQuestRankFlush = async () => {
  if (!beatQuestRankOn()) return null;
  const r = BEAT_QUEST_STORE.get().rank;
  if (!r || !r.week || !r.bossId || r.best <= r.sent) return null;
  const cur = beatQuestWeekKey(), prev = beatQuestWeekKey(Date.now() - 7 * 86400000);
  const res = r.week === cur || r.week === prev ? await beatQuestRankPut({ kind: 'boss', score: r.best, bossId: r.bossId, party: r.party, period: r.week }) : { ok: false, reason: 'late' };
  const done = res && res.ok === true; const giveUp = !done && res && BEAT_QUEST_RANK_GIVE_UP.includes(res.reason);
  if (done || giveUp) {
    await BEAT_QUEST_STORE.update((s) => (s.rank && s.rank.week === r.week && s.rank.best >= r.best && s.rank.sent < r.best ? { rank: { ...s.rank, sent: r.best } } : null));
  }
  return res;
};
// 開いたときに一度だけ(この起動のあいだ1回)
let beatQuestRankRetried = false;
const beatQuestRankRetryOnce = async () => {
  if (beatQuestRankRetried || !beatQuestRankOn()) return null;
  const r = BEAT_QUEST_STORE.get().rank;
  if (!r || r.best <= r.sent) return null;
  beatQuestRankRetried = true;
  return beatQuestRankFlush();
};
// 順位を読む(上位50)。kind … 'boss' | 'depth'。読めなければ null
const beatQuestRankFetch = async (kind, period) => {
  if ((typeof BEAT_QUEST_TRIAL !== 'undefined' && BEAT_QUEST_TRIAL) || typeof SUPABASE_URL === 'undefined') return null;
  const view = kind === 'depth' ? 'beat_quest_rank_depth' : 'beat_quest_rank_boss';
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), BEAT_QUEST_RANK_TIMEOUT_MS) : null;
  try {
    const q = `period=eq.${encodeURIComponent(period)}&order=place.asc&limit=50&select=place,user_name,party,score${kind === 'boss' ? ',boss_id' : ''}`;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${view}?${q}`, { headers: SB_HEADERS, signal: ac ? ac.signal : undefined });
    if (!r.ok) return null;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; } finally { if (timer) clearTimeout(timer); }
};

// 戦いを終えたとき(本体の onComplete から)。経験値を足し、今週の最大ダメージを覚え、結果を画面へ渡す
const beatQuestFinishBattle = async (result, quest) => {
  if (!quest || !quest.cfg) return null;
  const sum = beatQuestSummarize(quest.cfg, quest.live, result);
  await BEAT_QUEST_STORE.update((s) => {
    const members = s.party.members.map((m, i) => ({ ...m, exp: m.exp + (sum.exp[i] || 0) }));
    const bank = { ...s.party.bank }; members.forEach((m) => { bank[beatQuestMemberKey(m)] = m.exp; });
    const week = beatQuestWeekKey();
    const best0 = beatQuestNormalizeBest(s.best, week);
    const best = { ...best0, best: Math.max(best0.best, sum.dealt), wins: best0.wins + (sum.won ? 1 : 0), plays: best0.plays + 1 };
    const lvUp = members.map((m, i) => beatQuestLevelOf(m.exp, m.aw).lv - beatQuestLevelOf(s.party.members[i].exp, m.aw).lv);
    return { party: { ...s.party, members, bank }, best, last: { ...sum, newBest: sum.dealt > best0.best, lvUp } };
  });
  return sum;
};

const BEAT_QUEST_TRAVEL_CSS = `
/* 戦闘と同じ布・木・紙。絵を引き延ばさず、角だけは元の長さのまま保つ。 */
[data-rhythm-hub],.mhbq-map,.mhbq-home,.mhbq-coach-bubble,[data-event-story^="bq_ch"]{
  --旅紙:url("images/ui/beat-quest-battle/battle-foe-note.png");
  --旅帳:url("images/ui/beat-quest-battle/battle-log.png");
  --旅木:url("images/ui/beat-quest-battle/battle-btn.png");
  --旅標:url("images/ui/beat-quest-battle/battle-btn-act.png");
  --旅布:url("images/ui/beat-quest-battle/battle-party-cloth.png");
  --旅墨:#35291b;--旅白:#fff3d5;
}
[data-rhythm-hub],.mhbq.mhbq-home,.mhbq.mhbq-map{background:#272b22;color:var(--旅白)}
:is([data-rhythm-hub],.mhbq-home,.mhbq-map) .mh-screen-head{
  min-height:44px;background:#283a31 url("images/ui/beat-quest-battle/battle-header.png") center/cover;
  padding:3px 6px;border:0;color:#fff3d5
}
:is([data-rhythm-hub],.mhbq-home,.mhbq-map) .mh-screen-head button{min-width:44px;min-height:44px;color:#fff3d5}
/* 幅の狭い縦: 頭の札に「オプション」が並んでも、題を切らない(r1223-885) */
@media (orientation:portrait) and (max-width:374px){[data-rhythm-hub]:not(.mhbh-wide) .mh-screen-head{gap:4px}[data-rhythm-hub]:not(.mhbh-wide) .mh-screen-head>button{padding-inline:6px}[data-rhythm-hub]:not(.mhbh-wide) .mh-screen-head h2{font-size:16px;letter-spacing:0}}
@media (orientation:portrait) and (max-width:345px){[data-rhythm-hub]:not(.mhbh-wide) .mh-screen-head h2{font-size:13px}[data-rhythm-hub]:not(.mhbh-wide) .mh-screen-head>.mh-button{padding-inline:4px!important}}
[data-rhythm-hub] .mhbh-stage{border:0;border-radius:3px;box-shadow:none}
[data-rhythm-hub] .mhbh-stage>.camp-land{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%;pointer-events:none}
[data-rhythm-hub] .mhbh-title small{border-radius:1px;background:#262b22;color:#fff3d5}
[data-rhythm-hub] .camp-lanes{position:absolute;bottom:88px;left:0;width:100%;height:34%;pointer-events:none;mask-image:linear-gradient(transparent,#000 24%);filter:drop-shadow(0 1px 1px #382a23)}
[data-rhythm-hub] .camp-lanes line{stroke:#f7dfaa;vector-effect:non-scaling-stroke}
[data-rhythm-hub] .camp-lanes .edge{stroke-width:2;stroke-opacity:.94}
[data-rhythm-hub] .camp-lanes .note line{stroke-width:3.5;stroke-opacity:1;filter:drop-shadow(0 1px 0 #5d4931)}
[data-rhythm-hub] .camp-lanes .judge{stroke-width:3;stroke-opacity:1;filter:drop-shadow(0 1px 0 #5d4931)}
[data-rhythm-hub] .mhbh-title .trial{border:0;border-radius:0;background:#e6d9b9;color:var(--旅墨)}
/* 横は体験版と記録をロゴ直下に並べ、相棒の頭や出撃操作にかからないようにする。 */
[data-rhythm-hub].mhbh-wide .mhbh-title{z-index:1;pointer-events:none;width:calc(50% - 27px);max-width:168px}
[data-rhythm-hub].mhbh-wide .mhbh-title .trial{display:inline-block;margin-right:4px}
[data-rhythm-hub] .mhbh-boss{border-radius:1px;border:1px solid #75654d;background:#302c26;color:var(--旅白)}
[data-rhythm-hub] .mhbh-boss img{border:0;border-radius:0}
[data-rhythm-hub] .mhbh-boss small,[data-rhythm-hub] .mhbh-bosstile small{color:#f7c2ac}
[data-rhythm-hub] .mhbh-party{left:4px;right:4px;column-gap:0;bottom:4px}
[data-rhythm-hub] .mhbh-party::before{content:"";position:absolute;left:0;right:0;bottom:0;height:73px;background:#23362e var(--旅布) center/100% 100%;pointer-events:none}
[data-rhythm-hub] .mhbh-mem .plate{background:none;border:0;border-radius:0;box-shadow:none}
[data-rhythm-hub] .mhbh-mem+.mhbh-mem .plate{border-left:1px solid #c7b38c66}
[data-rhythm-hub] .mhbh-mem .art{width:125%;height:calc(100% - 77px);filter:drop-shadow(0 2px 1px #42392277)}
[data-rhythm-hub] .mhbh-mem.mid .art{width:135%}
[data-rhythm-hub] .mhbh-mem .sh{display:none}
[data-rhythm-hub] .mhbh .mhg-plate,[data-rhythm-hub] .mhbh .mhp-tile,.mhbq-home :is(.mhbq-two,.mhbq-ft) .mhg-plate,.mhbq-map-card .mhg-plate,.mhbq-coach-bubble .mhg-plate{
  min-height:44px;border:0;border-radius:0;background:none;border-image:var(--旅木) 24 fill / 12px;box-shadow:none;color:#fff3d5
}
[data-rhythm-hub] .mhbh-main .mhbh-go.mhg-plate,.mhbq-home .mhbq-ft .mhg-plate,.mhbq-map .mhbq-map-card .mhg-plate:not(:disabled){
  border-image:var(--旅標) 32 fill / 16px;color:#fff6dc
}
:is(.mhbh-main,.mhbq-map-card,.mhbq-gate-box,.mhbq-home .mhbq-two,.mhbq-home .mhbq-ft) .mhg-plate::before,:is(.mhbh-main,.mhbq-map-card,.mhbq-gate-box,.mhbq-home .mhbq-two,.mhbq-home .mhbq-ft) .mhg-plate::after{display:none}
[data-rhythm-hub] .mhbh-main .mhbh-bosstile{background:#482e29;border:0;border-left:3px solid #af6756;border-radius:0;box-shadow:none}
[data-rhythm-hub].mhbh-wide .mhbh-main{grid-template-columns:minmax(0,1.24fr) minmax(min(115px,48%),1fr)}
[data-rhythm-hub].mhbh-wide .mhbh-main .mhbh-go{min-width:0;padding:8px 10px;container:story-tile / inline-size}
[data-rhythm-hub].mhbh-wide .mhbh-main .mhbh-go>span{min-width:0;max-width:100%}
[data-rhythm-hub].mhbh-wide .mhbh-main .mhbh-go-t small{max-width:100%;white-space:normal;overflow-wrap:anywhere;text-wrap:balance;line-height:1.15}
/* 横の細い札は、話数を「物語」の隣に出し、題だけで次の1行を使う。札が広いときは従来の並び。 */
@container story-tile (max-width:132px){
  .mhbh-go-t:has(.mhbh-go-no){display:grid;width:100%;grid-template-columns:auto auto;justify-content:center;align-items:center;column-gap:3px}
  .mhbh-go-t:has(.mhbh-go-no)>b{font-size:15px;line-height:1.15}
  .mhbh-go-t small:has(.mhbh-go-no){display:contents}
  .mhbh-go-no{white-space:nowrap}
  .mhbh-go-name{grid-column:1 / -1;justify-self:center;max-width:100%;text-wrap:balance;overflow-wrap:anywhere}
}
[data-rhythm-hub].mhbh-wide .mhbh-bosstile{gap:4px;padding-right:4px}
[data-rhythm-hub].mhbh-wide .mhbh-bosstile img{width:clamp(32px,6vw,44px);height:clamp(32px,6vw,44px)}
[data-rhythm-hub].mhbh-wide .mhbh-bosstile small{white-space:nowrap}
[data-rhythm-hub].mhbh-wide .mhbh-bosstile b{white-space:normal;overflow-wrap:anywhere;text-overflow:clip}
/* 入口の2札だけ。木の上に透過の紋章と行き先の名前を置く。 */
[data-rhythm-hub] .mhbh .mhbh-utility.mhp-tile{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);align-items:center;justify-items:stretch;gap:4px;min-height:70px;min-width:0;padding:3px 6px}
[data-rhythm-hub] .mhbh-utility .mhp-tile-pic{width:100%;height:64px;display:grid;place-items:center;padding:0;border:0;border-radius:0;background:none;box-shadow:none;filter:drop-shadow(0 2px 2px #17120f)}
[data-rhythm-hub] .mhbh-utility .mhp-tile-pic img{width:100%;height:100%;object-fit:contain;max-width:100%;max-height:100%;vertical-align:middle}
[data-rhythm-hub] .mhbh-utility .mhp-tile-text{min-width:0;text-align:center}
[data-rhythm-hub] .mhbh-utility .mhp-tile-text>b{color:#fff7d9;white-space:normal;overflow-wrap:normal;font:900 16px/1.18 serif;letter-spacing:.02em;text-shadow:0 1px 2px #22170b,0 0 1px #fff5b3}
[data-rhythm-hub].mhbh-wide .mhbh .mhbh-utility.mhp-tile{grid-template-columns:minmax(40px,.9fr) minmax(56px,1.1fr);gap:2px;padding-inline:3px}
[data-rhythm-hub].mhbh-wide .mhbh-utility .mhp-tile-text>b{font-size:14px;letter-spacing:0}
[data-rhythm-hub] .mhbh-utility .mhp-tile-text>b span{white-space:nowrap}
[data-rhythm-hub] .mhbh-utility:disabled .mhp-tile-pic{opacity:.55}
[data-rhythm-hub] .mhbh-pics{gap:2px}
[data-rhythm-hub] .mhbh-pic{border:0;border-radius:0;box-shadow:none}
[data-rhythm-hub] .mhbh-pic .lb{background:#28231e;flex-wrap:wrap;gap:1px 5px;padding:3px 6px}
[data-rhythm-hub] .mhbh-pic .lb b{white-space:normal;min-width:0;overflow-wrap:anywhere;color:#fff4d6;font-size:12px}
[data-rhythm-hub] .mhbh-pic .lb small{color:#f2dec1;font-size:10px}
[data-rhythm-hub] .mhbh-intro .box,[data-beat-quest-coach] .mhbq-coach-bubble,.mhbq-gate .mhbq-coach-bubble{
  border:0;border-radius:0;background:none;border-image:var(--旅紙) 24 fill / 12px;color:var(--旅墨);box-shadow:none
}
.mhbq-coach-bubble small,.mhbq-gate .mhbq-gate-box .hint,[data-rhythm-hub] .mhbh-intro .hd b{color:#55412b}
.mhbq-gate-go{color:#fff3d5;text-shadow:0 2px 2px #28231c}
.mhbq-map .mhbq-map-area{margin-top:0;border:0;border-radius:0}
.mhbq-map .mhbq-map-area .bg{filter:brightness(.91) saturate(.89)}
.mhbq-map[data-beat-quest-map-chapter="1"] .mhbq-map-area .bg{object-position:11% 30%}
.mhbq-wide.mhbq-map[data-beat-quest-map-chapter="1"] .mhbq-map-area .bg{object-position:center 36%}
.mhbq-wide.mhbq-map:is([data-beat-quest-map-chapter="2"],[data-beat-quest-map-chapter="3"]) .mhbq-map-area .bg{object-fit:fill;top:-12%;height:126%}
.mhbq-map .mhbq-map-toolbar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:6px;margin:3px 16px 0;padding:0 6px;background:#3b382b;min-width:0;min-height:26px}
.mhbq-map-toolbar .prog{font-size:11px;line-height:1.4;color:#efe4c8;font-weight:800;font-variant-numeric:tabular-nums}
.mhbq-map-toolbar .chs{display:flex;align-items:center;gap:2px;overflow:auto}
.mhbq-map-toolbar .chs button{min-width:44px;min-height:44px;padding:0 5px;background:none;color:#e9dabc;font-size:12px;font-weight:800;white-space:nowrap;border:0;border-bottom:3px solid transparent}
/* 4章が並ぶ縦320でも今の章と進み具合が隠れないようにする。 */
@media(max-width:374px){
  .mhbq-map .mhbq-map-toolbar:has([data-beat-quest-map-ch="4"]){padding:0 2px;gap:2px}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="4"]) .prog{width:42px;font-size:10px}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="4"]) .chs button{padding:0 2px;min-width:40px;font-size:11px}
}
/* 5章を開いた検査端末では、章の進み具合を2行に収めて末尾の章まで見せる。 */
@media(max-width:420px){
  .mhbq-map .mhbq-map-toolbar:has([data-beat-quest-map-ch="5"]){padding:0 2px;gap:2px}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="5"]) .prog{flex:0 0 42px;font-size:10px}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="5"]) .chs button{min-width:34px;padding:0 2px;font-size:11px;flex:1}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="5"]) .chs{flex:1;max-width:228px}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="5"]) .mhbq-map-tech{font-size:12px;padding:5px 3px}
}
/* 狭い画面では章の数字を並べる。読み上げは「第○章」のまま。 */
@media (max-width: 519px) {
  .mhbq-map .mhbq-map-toolbar:has([data-beat-quest-map-ch="7"]){margin-inline:8px;gap:2px;padding-inline:2px}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="7"]) .prog{flex:0 0 42px;font-size:10px}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="7"]) .chs{flex:1;gap:1px;max-width:none;min-width:0}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="7"]) .chs button{flex:1 0 24px;min-width:24px;padding:0;font-size:14px}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="7"]) .chapter-word{display:none}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="7"]) .mhbq-map-tech{flex:none;padding:5px 2px;font-size:11px}
}
.mhbq-map-toolbar:has([data-beat-quest-map-ch="9"]) .chs{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));flex:1;min-width:0;max-width:none}
.mhbq-map-toolbar:has([data-beat-quest-map-ch="9"]) .chs button{min-width:0;padding:0}
.mhbq-map-toolbar:has([data-beat-quest-map-ch="9"]) .chapter-word{display:none}
/* 章が増えたら狭い画面では6つずつ並べ、技セットの横でも最後の章まで押せるように。 */
@media (max-width:519px){
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="9"]) .chs{grid-template-columns:repeat(6,minmax(0,1fr))}
  .mhbq-map-toolbar:has([data-beat-quest-map-ch="9"]) .chs button{min-height:28px}
}
/* 縦横ボタンで回した横は、端末の幅が狭いままなので上の決まりが当たる。横の形へ戻す */
.mhbq-wide.mhbq-map .mhbq-map-toolbar:has([data-beat-quest-map-ch="7"]){margin-inline:16px;padding-inline:4px}
.mhbq-wide .mhbq-map-toolbar:has([data-beat-quest-map-ch="9"]) .chs{grid-template-columns:repeat(12,minmax(0,1fr))}
.mhbq-wide .mhbq-map-toolbar:has([data-beat-quest-map-ch="9"]) .chs button{min-height:44px}
.mhbq-map-toolbar .chs button[aria-pressed="true"]{color:#fff5d9;border-bottom-color:#d8bd82}
.mhbq-map .road-map{display:flex;flex-direction:column;background:#2b2116;overflow:hidden}
.road-dots{position:relative;flex:none;display:grid;grid-template-columns:repeat(10,minmax(0,1fr));height:44px;padding:0 6px;background:#20160d}
.road-dots::before{content:'';position:absolute;left:7%;right:7%;top:21px;height:3px;background:#8a7452}
.road-dots button{position:relative;min-width:0;height:44px;padding:0;border:0;background:none;display:grid;place-items:center}
.road-dots b{display:grid;place-items:center;width:25px;height:25px;border-radius:4px;border:2px solid #d8bd8b;background:#3a2b1e;color:#fff3d6;font-size:12px;font-weight:900;line-height:1}
.road-dots .done b{background:#e9b949;color:#33200c;border-color:#fff0bf}.road-dots .open b{background:#c23a24;border-color:#ffe1a0}.road-dots .lock b{opacity:.75}
.road-dots [aria-pressed="true"] b{outline:2px solid #fde047;outline-offset:2px}
.road-view{position:relative;flex:1 1 auto;min-height:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain;touch-action:pan-x pan-y}
.road-view::-webkit-scrollbar{display:none}
/* 器を回した横では、縦が hidden の箱を指で横へ送れない(ブラウザの決まり)。中身は箱と同じ高さなので auto でも縦には動かない */
.mhbq-wide .road-view{overflow-y:auto}
.road-world{position:relative;height:100%;background:#4c4338}
.road-world .rt{position:absolute;bottom:0;pointer-events:none}
.road-world .rt img{position:absolute;inset:0;width:100%;height:100%;display:block}
.road-world .rt img.raw{object-fit:cover}.road-world .rt img.raw.g{filter:grayscale(.93) brightness(.72)}
.road-world .rt img.back{animation:roadBack 1.35s cubic-bezier(.4,0,.3,1) both}
@keyframes roadBack{from{clip-path:circle(0 at 42% 82%)}to{clip-path:circle(125% at 42% 82%)}}
.road-pal{position:absolute;z-index:4;left:0;bottom:7%;width:112px;height:clamp(84px,27%,128px);max-height:max(52px,calc(86% - 60px));/* 低い地図でも、話の札(上から7%・高さ52)の下に収める */margin-left:-56px;will-change:transform;transform-origin:50% 100%;pointer-events:none}
.road-pal::before{content:'';position:absolute;left:14%;right:14%;bottom:-5px;height:14px;background:radial-gradient(50% 50%,#120a04b0,#120a0455 60%,transparent)}
.road-pal .art{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(-1px -1px 0 #fff8dcb8)}
.road-world :is(.road-sign,.road-train,.road-end){position:absolute;z-index:3;min-height:52px;min-width:120px;max-width:190px;padding:7px 14px 9px;border:0 solid transparent;background:none;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill / 12px / 0 stretch;color:#fff3d6;font-family:inherit;text-align:center;filter:drop-shadow(0 4px 3px #1a100899);transform:translateX(-50%)}
.road-world :is(.road-sign,.road-train,.road-end) small{display:block;font-size:11px;font-weight:800;line-height:1.3;color:#ffd98f}
.road-world :is(.road-sign,.road-train,.road-end) b{display:block;font:900 16px/1.25 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif;white-space:nowrap}
.road-sign{top:7%}.road-train{bottom:34%;bottom:max(4px,min(34%,calc(93% - 108px)))}/* 低い地図では、話の札(上から7%・高さ52)のすぐ下までさげる。重なると、話の題名が読めず押しにくい */.road-end{top:30%}
.road-train b{font-size:13px!important}
.road-world .road-sign.done{border-image-source:url('images/ui/beat-quest-battle/battle-btn-act.png');border-image-slice:32 fill}
.road-world .road-sign.open{border-image-source:url('images/ui/beat-quest-battle/battle-threat.png');animation:roadCall 1.8s ease-in-out infinite}
.road-world :is(.road-sign.lock,.road-train.lock,.road-end:disabled){border-image-source:url('images/ui/beat-quest-battle/battle-btn-disabled.png')}
.road-world :is(.road-sign,.road-train)[aria-pressed="true"]{outline:2px solid #fde047;outline-offset:1px}
.road-world :is(.road-sign,.road-train,.road-end):active{transform:translate(-50%,3px)}
@keyframes roadCall{50%{transform:translate(-50%,-5px)}}
.road-back{position:absolute;z-index:6;left:50%;top:30%;margin:0;padding:8px 20px;transform:translateX(-50%);white-space:nowrap;color:#fff3d6;font:900 20px/1.3 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-prediction.png') 24 fill / 12px / 0 stretch;pointer-events:none;animation:roadSay 1.5s ease-out both}
@keyframes roadSay{0%{opacity:0;transform:translate(-50%,10px)}18%,80%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){.road-world .rt img.back,.road-world .road-sign.open,.road-back{animation:none}}
.mhbq-map .mhbq-map-area .node{min-width:44px;min-height:44px}
.mhbq-map .mhbq-map-area .node::before{inset:0}
.mhbq-map .mhbq-map-area .node.ep b{border-color:#baa278;background:#594735;color:var(--旅白);box-shadow:0 2px 1px #312c22aa}
.mhbq-map .mhbq-map-area .node.ep.done b{background:#3d5145;border-color:#e5dbb6}
.mhbq-map .mhbq-map-area .node.ep.lock b{background:#45463e;border-color:#878575;color:#e2dfcc}
.mhbq-map .mhbq-map-area .node.tr img{border:2px solid #c9bb96;border-radius:2px}
.mhbq-map .mhbq-map-area .node.tr small{position:relative;z-index:1;background:#4a4233;color:#fff7df;border-radius:0}
.mhbq-map .mhbq-map-area .node[aria-pressed="true"] :is(b,img){outline-color:#ffefc7}
.mhbq-map .mhbq-map-card,.mhbq-home .mhbq-diff-info{background:none;border:0;border-radius:0;border-image:var(--旅紙) 24 fill / 12px;color:var(--旅墨)}
.mhbq-map .mhbq-map-card .txt :is(small,span),.mhbq-map .mhbq-map-card .foes small,.mhbq-home .mhbq-diff-info :is(dt,dd){color:#4c3928}
.mhbq-map .mhbq-map-card .txt .lv.low{color:#932921}
.mhbq-map .mhbq-map-card .txt b{white-space:normal;overflow-wrap:anywhere}
.mhbq-map .mhbq-map-card .face{border:1px solid #8c7852;border-radius:2px;background:#cabc9c;color:#483b2c}
.mhbq-map .mhbq-map-card .foes .gain{border:0;border-radius:1px;background:#465043;color:#fff7df}
.mhbq-wide.mhbq-map{grid-template-columns:minmax(0,1fr) min(280px,36%);grid-template-rows:auto auto minmax(0,1fr)}
.mhbq-wide.mhbq-map .mhbq-map-toolbar{grid-column:1;grid-row:2;margin-right:0}
.mhbq-wide.mhbq-map .mhbq-map-area{grid-column:1;grid-row:3}
.mhbq-wide.mhbq-map .mhbq-map-card{grid-column:2;grid-row:2 / 4;max-height:calc(100% - 16px);overflow:auto}
/* 横の地図の札: 「落ちる物」を次の段へ下ろし、話の題とボスの名前を途中で折らない */
.mhbq-wide.mhbq-map .mhbq-map-card .row{flex-wrap:wrap;gap:6px 10px}.mhbq-wide.mhbq-map .mhbq-map-card .row>.txt{flex:1 1 0;min-width:calc(100% - 68px)}.mhbq-wide.mhbq-map .mhbq-map-card .row>button{flex:1 0 100%;justify-content:center;text-align:center}
/* 横の修行の札: 「修行に出る」をいつも見せる。章の終わりの帯は、話の札の時だけ出す */
.mhbq-wide.mhbq-map .mhbq-map-card{max-height:calc(100% - 16px);overflow-y:auto;overscroll-behavior:contain}
.mhbq-wide.mhbq-map .mhbq-map-card:has([data-beat-quest-train-card])>[data-beat-quest-map-continue]{display:none}
.mhbq-wide.mhbq-map .mhbq-map-card:has([data-beat-quest-train-card]){gap:4px;padding-block:6px}.mhbq-wide.mhbq-map .mhbq-map-card:has([data-beat-quest-train-card]) .mhbq-train-options{margin:0;gap:0}
.mhbq-wide.mhbq-map .mhbq-map-card:has([data-beat-quest-train-card])>[data-beat-quest-map-go]{position:sticky;bottom:0;z-index:1;flex-shrink:0}
/* 320px の画面では、札を詰める。札が高くなると、地図の話の印の端が隠れて押しにくい */
@media (orientation:landscape) and (max-height:345px),(orientation:portrait) and (max-width:345px){.mhbq-wide.mhbq-map .mhbq-map-card:has([data-beat-quest-train-card]){gap:2px;padding:3px 10px}.mhbq-wide.mhbq-map .mhbq-map-card [data-beat-quest-train-card]{gap:2px 8px}.mhbq-wide.mhbq-map .mhbq-map-card [data-beat-quest-train-card] .txt small{display:none}.mhbq-wide.mhbq-map .mhbq-map-card [data-beat-quest-train-card] .face{width:34px!important;height:34px!important;flex-basis:34px}.mhbq-wide.mhbq-map .mhbq-map-card:has([data-beat-quest-train-card])>[data-beat-quest-map-go]{min-height:44px;height:44px}.mhbq-wide.mhbq-map .mhbq-map-card [data-beat-quest-train-song]{margin:0;font-size:11px;line-height:1.3}.mhbq-wide.mhbq-map .mhbq-map-card .bqq-tk{gap:4px;padding:0;font-size:11px}.mhbq-wide.mhbq-map .mhbq-map-card .bqq-tk>span{gap:2px}.mhbq-wide.mhbq-map .mhbq-map-card .bqq-tk i{width:9px;height:9px;border-width:1px}.mhbq-wide.mhbq-map .mhbq-map-card .bqq-tk img{width:22px;height:22px}}
/* 横の幅が700まで(縦のまま回した時は高さが700まで): 札の右の列は字が1字ずつになるほど狭い。「落ちる物」を次の段へ下ろし、「出発」まで送らずに見せる */
@media (orientation:landscape) and (max-width:700px),(orientation:portrait) and (max-height:700px){
 .mhbq-wide.mhbq-map .mhbq-map-card{gap:8px;padding:8px 12px}
 .mhbq-wide.mhbq-map .mhbq-map-cont{margin:0;padding:2px 8px}.mhbq-wide.mhbq-map .mhbq-map-cont small{display:none}.mhbq-wide.mhbq-map .mhbq-map-cont b{font-size:13px;letter-spacing:0}
 .mhbq-wide.mhbq-map .mhbq-map-card .row{flex-wrap:wrap;gap:4px 8px}
 .mhbq-wide.mhbq-map .mhbq-map-card .row>.face{width:44px;height:44px}
 .mhbq-wide.mhbq-map .mhbq-map-card .row>.txt{flex:1 1 0;min-width:calc(100% - 52px)}
 .mhbq-wide.mhbq-map .mhbq-map-card .row>.txt b{font-size:13px}
 .mhbq-wide.mhbq-map .mhbq-map-card .row>button{flex:1 0 100%;justify-content:center;text-align:center}
}
.mhbq-home .mhbq-boss{border-radius:0;border:0;background:#455044 var(--旅野) center 55% / cover}
.mhbq-home .mhbq-boss .tag{padding:6px 9px;background:#302c24df}
.mhbq-home .mhbq-boss .what li{border:0;border-radius:0;border-left:2px solid #be9a72;background:#332e25eb}
.mhbq-home .mhbq-boss .what b{color:#ecd6b2}
.mhbq-home .mhbq-mem{border:0;border-radius:0;box-shadow:none;background:#26392d var(--旅布) center/cover}
.mhbq-home .mhbq-diff button{border:0;box-shadow:none;border-radius:0;background:none;border-image:var(--旅木) 24 fill / 10px;color:var(--旅白)}
.mhbq-home .mhbq-diff button[aria-pressed=true]{border-image:var(--旅標) 32 fill / 12px}
.mhbq-home .mhbq-best{border:0;border-radius:0;background:none;border-image:var(--旅帳) 12 fill / 6px;color:var(--旅墨)}
.mhbq-home .mhbq-best small{color:#53412d}
.mhbq-home .mhbq-story-band{border:1px solid #98815c;border-radius:1px;box-shadow:none;background:#3a3d2e;color:var(--旅白)}
.mhbq-home .mhbq-story-band :is(.txt,.num) small{color:#ebd9ad}
.mhbq-wide.mhbq-home .mhbq-boss img.art{right:2%;bottom:82px;height:calc(100% - 86px);max-width:65%}
.mhbq-home .mhbq-ft{background:#272b22}
.mhbq-home .mhbq-ft .mhg-plate{min-height:44px}
/* 名札は同じ布を3人で分ける。元絵の布は生成り色なので文字を墨色に。 */
[data-rhythm-hub] .mhbh-party{top:89px}
[data-rhythm-hub] .mhbh-party::before{height:88px}
[data-rhythm-hub] .mhbh-mem .plate{height:88px;color:#362b1d}
[data-rhythm-hub] .mhbh-mem .plate>b,[data-rhythm-hub] .mhbh-mem .plate>small{flex:none;color:#382b20}
[data-rhythm-hub] .mhbh-mem .art{bottom:88px;height:calc(100% - 89px)}
/* 縦: 2行の名前がいる時は、名札の帯を高くして、名前を足もとに重ねない */
[data-rhythm-hub]:not(.mhbh-wide) .mhbh-party:has(.nmf.ln)::before,[data-rhythm-hub]:not(.mhbh-wide) .mhbh-party:has(.nmf.ln) .mhbh-mem .plate{height:96px}[data-rhythm-hub]:not(.mhbh-wide) .mhbh-party:has(.nmf.ln) .mhbh-mem .art{margin-bottom:8px}
:is([data-rhythm-hub] .mhbh-mem,.mhbq-home .mhbq-mem) [data-beat-quest-stats] :is(i,em){color:#443326!important}
.mhbq-home .mhbq-mem,.mhbq-home .mhbq-mem :is(b,small,.pos){color:#392e21}
[data-rhythm-hub] .mhbh-go-t small{color:#f7e7c0;opacity:1}
/* 横(基本の向き・社長 r1223-710): 名札を低くして(名前と Lv を1行・能力は字と数を横並び)、その分3体を大きく立たせる */
[data-rhythm-hub].mhbh-wide .mhbh-party::before,[data-rhythm-hub].mhbh-wide .mhbh-mem .plate{height:56px}
[data-rhythm-hub].mhbh-wide .mhbh-mem .plate{display:grid;grid-template-columns:minmax(0,auto) auto;grid-template-rows:auto auto;place-content:center;align-items:center;gap:1px 3px;padding:0 3px}
[data-rhythm-hub].mhbh-wide .mhbh-mem .plate>b{padding:0}
[data-rhythm-hub].mhbh-wide .mhbh-mem .plate>[data-beat-quest-stats]{grid-column:1 / -1;justify-self:center}
[data-rhythm-hub].mhbh-wide .mhbh-mem [data-beat-quest-stats]>span{display:flex;justify-content:space-between;align-items:baseline;gap:2px}
[data-rhythm-hub].mhbh-wide .mhbh-mem .art{bottom:56px;height:calc((100% - 57px) * .88)}
/* 体験版は右上の「今週のボスの曲」が無いので、題を1段にして、3体の頭の上を空ける */
[data-rhythm-hub].mhbh-wide:has(.mhbh-main.solo) .mhbh-title{display:flex;align-items:center;gap:8px;width:auto;max-width:calc(100% - 24px)}
[data-rhythm-hub].mhbh-wide:has(.mhbh-main.solo) .mhbh-title .logo{width:clamp(112px,20vw,150px);flex:none}
[data-rhythm-hub].mhbh-wide:has(.mhbh-main.solo) .mhbh-party{top:56px}
/* 準備中の字は絵の右上に置く(名前と並べると、横568で下が切れる) */
[data-rhythm-hub].mhbh-wide .mhbh-pic .lb small{position:absolute;right:4px;bottom:calc(100% + 3px);padding:0 6px;background:#1b1713cc;line-height:16px}
/* 横568: 幅が足りないので、能力の数字は出さず(酒場と装備工房で見られる)、名前と Lv だけにする。右の列は札を低くして、下の2枚の字まで入れる */
@media (orientation:landscape) and (max-width:600px),(orientation:portrait) and (max-height:600px){[data-rhythm-hub].mhbh-wide .mhbh-party::before,[data-rhythm-hub].mhbh-wide .mhbh-mem .plate{height:38px}[data-rhythm-hub].mhbh-wide .mhbh-mem .plate{grid-template-columns:minmax(0,1fr);justify-items:center;gap:0}[data-rhythm-hub].mhbh-wide .mhbh-mem .plate>[data-beat-quest-stats]{display:none!important}[data-rhythm-hub].mhbh-wide .mhbh-mem .art{bottom:38px;height:calc((100% - 39px) * .92)}[data-rhythm-hub].mhbh-wide .mhbh .mhbh-utility.mhp-tile{min-height:56px}[data-rhythm-hub].mhbh-wide .mhbh-utility .mhp-tile-pic{height:50px}[data-rhythm-hub].mhbh-wide .mhbh-main .mhbh-go{padding-block:4px}}
/* 武器を持つ時: まん中の1体を少し奥・少し小さく(縦の三角の並びと同じ・社長 r1223-699)。だれがまん中でも、武器・しっぽ・舌が重ならない。しっぽが右へ長いモンスター(data-tail)は、その分だけ左に立つ */
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem{z-index:1}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem.mid{z-index:0}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem.mid .art{left:47%;bottom:88px;height:calc((100% - 57px) * .69)}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem.mid .sh{display:block;left:14%;right:16%;bottom:80px;height:16px;opacity:1;background:radial-gradient(closest-side,rgba(18,22,34,.62),rgba(18,22,34,.42) 55%,transparent)!important;box-shadow:none}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem:first-child .art{left:58%}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem:last-child .art{left:54%}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem[data-tail]:first-child .art{left:48%}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem[data-tail]:last-child .art{left:34%}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem[data-tail]:first-child+.mid .art{left:58%}
[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem[data-tail]:first-child+.mid .sh{left:25%;right:5%}
@media (orientation:landscape) and (max-width:600px),(orientation:portrait) and (max-height:600px){[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem:not(.mid) .art{height:calc((100% - 39px) * .84)}[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem.mid .art{bottom:62px;height:calc((100% - 39px) * .68)}[data-rhythm-hub].mhbh-wide .mhbh-party.armed .mhbh-mem.mid .sh{bottom:55px;height:13px}}
:is([data-rhythm-hub],.mhbq-home,.mhbq-map) .mh-screen-head :is(.mh-button,[data-rhythm-orientation-toggle],[data-rhythm-hub-options]){border:0;border-radius:0;background:none;border-image:var(--旅木) 24 fill / 10px;box-shadow:none;color:#fff3d5}

`;
const BEAT_QUEST_CSS = `
.mhbq-look-row{display:flex;align-items:center;gap:8px;padding:8px;margin-bottom:8px;border-radius:14px;background:rgba(15,23,42,.7);border:1px solid rgba(255,255,255,.1)}
.mhbq-look-row b{flex:1;min-width:0;font-size:15px;font-weight:900;overflow-wrap:anywhere}
.mhbq-look-row button{min-height:44px;min-width:64px;padding:0 12px;border-radius:12px;border:1px solid rgba(253,224,71,.5);background:#1e1a36;color:#fde047;font-size:13px;font-weight:900}
.mhbq-first{min-height:100%;background:#0b0820}
.mhbq-first-again{display:flex;flex-direction:column;align-items:center;gap:12px;padding:48px 16px}.mhbq-first-again p{margin:0;font-size:18px;font-weight:900;color:#fde047}
.mhbq{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:#f1f5f9;background:radial-gradient(120% 60% at 50% 0%,rgba(239,68,68,.22),transparent 60%),#0b0620}
.mhbq-body{flex:1;min-height:0;overflow-y:auto;padding:0 16px 12px;display:flex;flex-direction:column;gap:8px}
.mhbq-boss{position:relative;flex:1 0 190px;min-height:190px;border-radius:16px;border:1px solid #3b3566;background:#140f2a;overflow:hidden}
.mhbq-boss img.art{position:absolute;right:4%;bottom:0;height:92%;max-width:70%;object-fit:contain;image-rendering:auto}
.mhbq-boss .tag{position:absolute;z-index:1;left:12px;top:12px;max-width:52%}
.mhbq-boss .tag small{display:block;font-size:11px;font-weight:700;color:#fca5a5}
.mhbq-boss .tag b{display:block;font-size:20px;font-weight:900;line-height:1.3}
.mhbq-boss .tag span{display:block;margin-top:4px;font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-boss .tag .weak{display:inline-block;margin-top:4px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:900;line-height:20px;color:#0b0620}
.mhbq-party{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhbq-mem{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:112px;padding:8px 4px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36;color:#fff;box-shadow:0 3px 0 #0e0a20}
.mhbq-mem:active{transform:translateY(3px);box-shadow:none}
.mhbq-mem .pos{font-size:10px;font-weight:700;color:#94a3b8}
.mhbq-mem img{width:44px;height:44px;border-radius:12px;border:2px solid;background:#0f0b22;object-fit:cover}
.mhbq-mem b{max-width:100%;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-mem small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.mhbq-art{display:block;flex:0 0 auto;width:44px;height:44px;border-radius:12px;border:2px solid;background:#0f0b22;overflow:hidden}
.mhbq-art img{display:block;width:100%;height:100%;border:0!important;border-radius:0!important;object-fit:contain}
.mhbq-two{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}
.mhbq-pick-h{font-size:11px;font-weight:700;color:#cbd5e1;margin:8px 0 4px}
.mhbq-story-fail{display:grid;gap:12px;justify-items:center;padding:16px 4px;text-align:center}.mhbq-story-fail p{margin:0;font-size:14px}
.mhbq-mem .bar{width:70%;height:4px;border-radius:999px;background:#2a2340;overflow:hidden}
.mhbq-mem .bar i{display:block;height:100%;background:#a78bfa}
.mhbq-diff{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.mhbq-diff button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:48px;padding:4px 0;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#e2e8f0;box-shadow:0 2px 0 #0e0a20;min-width:0}
.mhbq-diff button b{font-size:12px;font-weight:900;line-height:1.3;letter-spacing:-.02em;white-space:nowrap}
@media (max-width:359px){.mhbq-diff button b{font-size:11px;letter-spacing:-.04em}}
.mhbq-diff button[data-beat-quest-diff-pick="HELL"] b{color:#fca5a5}
.mhbq-diff button small{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;line-height:1.3;color:#cbd5e1;white-space:nowrap}
.mhbq-diff .pips{display:inline-flex;gap:2px}
.mhbq-diff .pips i{display:block;width:5px;height:8px;border-radius:2px;background:#3b3566}
.mhbq-diff .pips i.on{background:#f87171}
.mhbq-diff button[aria-pressed="true"]{border:2px solid #fde047;color:#fff;transform:translateY(2px);box-shadow:none}
.mhbq-diff-info{display:grid;gap:4px;margin:0;padding:8px 12px;border-radius:14px;border:1px solid #3b3566;background:#140f2a}
.mhbq-diff-info div{display:grid;grid-template-columns:40px minmax(0,1fr);align-items:baseline;gap:8px}
.mhbq-diff-info dt{font-size:11px;font-weight:700;color:#94a3b8}
.mhbq-diff-info dd{margin:0;font-size:13px;font-weight:700;line-height:1.5;color:#e2e8f0}
.mhbq-boss .what{position:absolute;z-index:1;left:12px;bottom:12px;display:flex;flex-direction:column;gap:4px;max-width:56%;margin:0;padding:0;list-style:none}
.mhbq-boss .what li{display:flex;align-items:baseline;gap:6px;padding:2px 8px;border-radius:8px;background:rgba(11,6,32,.85);border:1px solid #3b3566;white-space:nowrap}
.mhbq-boss .what b{font-size:11px;font-weight:900;color:#fde047}
.mhbq-boss .what small{font-size:11px;font-weight:700;color:#e2e8f0}
/* 幅 360 未満(320 など): 題を少し小さくして切らない・ボスの絵を細くして札の字に重ねない(GAPS 14) */
@media (max-width:359px){.mhbq .mh-screen-head h2{font-size:17px}.mhbq.mhbq-map .mh-screen-head h2{font-size:15px;letter-spacing:0}.mhbq-boss img.art{max-width:46%;height:80%;right:2%}.mhbq-boss .what li{padding:2px 6px}}
.mhbq-story-band{position:relative;display:flex;align-items:center;gap:12px;min-height:64px;padding:0 12px 0 0;border-radius:16px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;overflow:hidden;box-shadow:0 3px 0 #0e0a20}
.mhbq-story-band:active{transform:translateY(3px);box-shadow:none}
.mhbq-story-band img{flex:0 0 auto;width:88px;height:64px;object-fit:cover}
.mhbq-story-band .txt{display:flex;flex-direction:column;min-width:0;flex:1}
.mhbq-story-band .txt small{font-size:11px;font-weight:700;color:#fde047}
.mhbq-story-band .txt b{font-size:16px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-story-band .num{display:flex;flex-direction:column;align-items:flex-end;flex:0 0 auto}
.mhbq-story-band .num b{font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}
.mhbq-story-band .num small{font-size:11px;font-weight:700;color:#c4b5fd;white-space:nowrap}
@media (max-width:359px){.mhbq-story-band{gap:8px}.mhbq-story-band img{width:56px}.mhbq-story-band .txt b{font-size:13px}}
/* 横の低い画面: 左に今週のボス・真ん中に編成と段の表・右に今週の最大・物語・ボタン(下へ送らずに全部見える・r1213-005 社長「段の表が隠れている」) */
.mhbq-wide.mhbq-home .mhbq-body{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.25fr) minmax(0,.85fr);grid-template-rows:auto auto auto auto;align-content:start;gap:8px;padding-bottom:8px}
.mhbq-wide.mhbq-home .mhbq-body > .mhbq-res{grid-column:1 / -1;grid-row:1}
.mhbq-wide.mhbq-home .mhbq-body > .mhbq-boss{grid-column:1;grid-row:2 / 5;flex:none;min-height:0;height:auto}
.mhbq-wide.mhbq-home .mhbq-body > .mhbq-party{grid-column:2;grid-row:2}
.mhbq-wide.mhbq-home .mhbq-body > .mhbq-diff{grid-column:2;grid-row:3}
.mhbq-wide.mhbq-home .mhbq-body > .mhbq-diff-info{grid-column:2;grid-row:4}
.mhbq-wide.mhbq-home .mhbq-body > .mhbq-best{grid-column:3;grid-row:2}
.mhbq-wide.mhbq-home .mhbq-body > .mhbq-story-band{grid-column:3;grid-row:3}
.mhbq-wide.mhbq-home .mhbq-body > .mhbq-two{grid-column:3;grid-row:4;align-self:start}
.mhbq-wide.mhbq-home .mhbq-two .mhg-plate{padding-inline:4px}
.mhbq-wide.mhbq-home .mhbq-mem{min-height:0;padding:4px}
.mhbq-wide.mhbq-home .mhbq-mem .pos,.mhbq-wide.mhbq-home .mhbq-mem .bar{display:none}
/* 横: 札は顔の横に名前と Lv を並べて低くする(段の表の「報酬」の行まで下へ送らずに見せる・社長 12/13) */
.mhbq-wide.mhbq-home .mhbq-mem{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto auto;column-gap:6px;row-gap:0;align-items:center;justify-items:start}
.mhbq-wide.mhbq-home .mhbq-mem > .mhbq-art{grid-row:1 / 3;width:32px;height:32px}
.mhbq-wide.mhbq-home .mhbq-mem > .mhbq-art > *{width:100%!important;height:100%!important}
.mhbq-wide.mhbq-home .mhbq-mem > b{font-size:12px}
/* 横568では札の幅が74しかない。絵を小さくし、属性の印(20)を札の中へ収める */
@media (orientation:landscape) and (max-width:600px),(orientation:portrait) and (max-height:600px){.mhbq-wide.mhbq-home .mhbq-mem{column-gap:3px}.mhbq-wide.mhbq-home .mhbq-mem > .mhbq-art{width:24px;height:24px}.mhbq-wide.mhbq-home .mhbq-mem > *{min-width:0;max-width:100%}.mhbq-wide.mhbq-home .mhbq-mem > b{font-size:11px;letter-spacing:-.04em}}
.mhbq-wide.mhbq-home .mhbq-mem > [data-beat-quest-stats]{grid-column:1 / -1;justify-self:stretch}
.mhbq-wide.mhbq-home .mhbq-diff button{min-height:40px}
.mhbq-wide.mhbq-home .mhbq-diff-info{gap:2px;padding:4px 8px}
.mhbq-wide.mhbq-home .mhbq-diff-info dd{font-size:11px;line-height:1.4}
.mhbq-wide.mhbq-home .mhbq-story-band{min-height:56px;gap:6px;padding-right:6px}
.mhbq-wide.mhbq-home .mhbq-story-band img{width:48px;height:56px}
.mhbq-wide.mhbq-home .mhbq-story-band .txt b{font-size:13px}
.mhbq-wide.mhbq-home .mhbq-story-band .num small{display:none}
.mhbq-wide.mhbq-home .mhbq-boss img.art{right:0;max-width:46%;height:78%}
.mhbq-wide.mhbq-home .mhbq-boss .tag{max-width:60%}
.mhbq-wide.mhbq-home .mhbq-boss .what{max-width:none;right:12px}
/* 横の窓(マスモン選び・ランキング): 幅を広げて札を横に並べる(下へ送る量を減らす) */
.mhbq-wide-sheets .mh-msheet-box:has(.mhbq-pick,[data-beat-quest-rank]){max-width:820px}
.mhbq-wide-sheets .mh-msheet-bd .mhbq-pick{grid-template-columns:repeat(auto-fill,minmax(112px,1fr))}
.mhbq-wide-sheets .mh-msheet-bd .mhqb-rank{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mhbq-best{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.mhbq-best small{font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-best b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.mhbq-ft{display:flex;gap:8px;padding:8px 16px calc(8px + var(--mh-sa-bottom,0px))}
.mhbq-ft > *{flex:1}
.mhbq-pick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
[data-beat-quest-pick-el]>button{padding:0 2px;white-space:nowrap}
@media (max-width:359px){[data-beat-quest-pick-el]{flex-wrap:wrap;gap:4px}[data-beat-quest-pick-el]>button{flex:1 0 calc(25% - 4px);margin-left:0;border-radius:12px!important}}
.mhbq-res{display:flex;flex-direction:column;gap:8px;align-items:stretch}
.mhbq-res .band{padding:8px 12px;border-radius:14px;text-align:center;font-size:24px;font-weight:900;background:#3b0d0d;border:2px solid #fde047}
.mhbq-res .band.lose{background:#1e1a36;border-color:#3b3566;font-size:20px}
.mhbq-res .cells{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhbq-res .cells div{padding:8px 4px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;text-align:center}
.mhbq-res .cells small{display:block;font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-res .cells b{display:block;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.mhbq-res .note{font-size:11px;font-weight:700;color:#fde047;text-align:center}
`;

// 顔の絵(味方モンスターの顔。無ければ全身)
const beatQuestFaceSrc = (sp) => { const m = beatQuestMonOf(sp); return m ? (m.faceIconUrl || m.iconUrl || m.imgUrl || '') : ''; };
const beatQuestMonName = (sp) => { const m = beatQuestMonOf(sp); return m ? m.name : sp; };
const BEAT_QUEST_POS_LABEL = Object.freeze(['左', '中', '右']);
const beatQuestSongOf = (boss) => (typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find((s) => s.songId === boss.songId) : null);

// ── 入口の2画面の見た目(2026-12-11 社長「両方しょぼすぎる」「敵キャラじゃなくて実装されてるモンスターのほうが見た目安定する」) ──
// 主役は連れていく3体(味方モンスターの立ち絵)。今週のボスは「ボスの曲」のジャケットと一緒に小さな札で。絵は今ゲームにある物だけ(新しく作らない)
// 社長「もうちょい音楽とバトルと取り入れてるオリジナルな感じ」: 舞台は演奏のレーン(6レーンが奥のボスの曲へ伸びる)。3体は判定線の上に立ち、足元の2レーンがその子の色。
//   奥からノーツが流れ、後ろにイコライザーと照明。動きは transform と opacity だけ(重くしない・動きを減らす設定では止める)
const BEAT_HUB_DUNGEON_PIC = 'images/story-bg/xmas_secret_passage.jpg';
const BEAT_HUB_ENDLESS_PIC = 'images/story-bg/xmas_mirror_hall.jpg';
// 音楽の顔ぶれ(社長「音楽と言ったらジャックとパンドラもいれたい」)。帯は固定の3体(モッチー・パンドラ・ジャック)、入口まとめは舞台の奥の左右に立つ飾り。
// 連れていく子として選べるようにするのは種族の表(39-beat-quest.jsx)の仕事で、ここは絵だけ
const BEAT_HUB_PANDORA = typeof PANDORA_IMG === 'string' ? PANDORA_IMG : 'images/monsters/pandora.PNG';
const BEAT_HUB_JACK = typeof JACK_POSE_IMG === 'string' ? JACK_POSE_IMG : 'images/enemies/jack-pose.png';
const beatQuestStandSrc = (sp) => { const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null; return m ? (m.imgUrl || m.iconUrl || m.faceIconUrl || '') : ''; };

// ── 隊員の絵(顔・全身)を、染めた色のまま「出す大きさ」で焼く(2026-12-13 社長「モンスターが全身だったり顔アイコンだったり／染色が反映されてない」) ──
// 顔: 本編の顔アイコン(MonsterFaceImage)と同じ切り取りの範囲(MONSTER_FACE_CROP)で、(染めた)全身から顔を切り取る。
//   本編は原寸の全身を焼いてから切るが、ここは顔が出す大きさになるぶんだけの全身を焼いて切る(選ぶ窓で30体を原寸で焼かない・落ちる件 r1210-002)。
// 全身: bakeDyedMonsterCanvas(DyedMonsterImage と同じ見え方)を出す大きさで焼く。
// どちらも焼く関数は原寸の絵を ImageBitmap で読んで焼き終えたら手放す(#9821)。焼くのは1枚ずつ順に(同時に何枚も原寸を広げない)。
// 焼いた絵は blob: で持ち、焼き場所の canvas はその場で大きさ0にする。染めは1枚の絵になる(CSS のマスクを重ねる形を使わない)
const BEAT_QUEST_ART_KEEP = 64, BEAT_QUEST_ARM_ART_KEEP = 10; // 武器を持った絵は1枚が大きいので、少しだけ残す
const BEAT_QUEST_BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const beatQuestArtCache = new Map(); // key → Promise<url|null>
const beatQuestArtDone = new Map(); // key → url(焼けた物。描き始めから出してちらつかせない)
let beatQuestArtQueue = Promise.resolve();
const beatQuestArtDpr = () => Math.min(2, Math.max(1, (typeof window !== 'undefined' && Number(window.devicePixelRatio)) || 1));
const beatQuestCanvasUrl = (c) => new Promise((ok) => {
  const drop = () => { try { c.width = 0; c.height = 0; } catch (e) {} };
  try { c.toBlob((b) => { const u = b && typeof URL !== 'undefined' ? URL.createObjectURL(b) : null; drop(); ok(u); }, 'image/png'); } catch (e) { drop(); ok(null); }
});
// 焼く大きさの上限: 顔は 512・全身は 768(入口の立ち絵は画面の幅の半分近くに出る)
// before … 変身前の姿の全身(フロリエル。戦いの場面で待機中に出す)。色は変身前の色(colors はそのときだけ変身前の色)
const beatQuestArtKey = (kind, sp, colors, cssPx, before = false, arm = null) => `${kind}${before ? ':before' : ''}|${sp}|${Math.max(16, Math.min(kind === 'face' ? 512 : 768, Math.round(cssPx * beatQuestArtDpr())))}|${(Array.isArray(colors) ? colors : []).map((c) => c || '').join(',')}${arm ? `|${arm.key}` : ''}`;
const beatQuestBakeArt = (kind, sp, colors, cssPx, before = false, arm = null) => {
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  if (!mon || !mon.imgUrl || typeof document === 'undefined' || typeof _bakeDyedMonsterCanvasRaw !== 'function') return Promise.resolve(null);
  // 変身前の姿がある子(フロリエル)は、ふだんの絵(imgUrl)が変身前。変身後(攻撃の間)だけ formAfterImgUrl を焼く。
  //   変身前の絵には変身前の色として付けて渡す(染めの部品は変身前の絵に付けてある色だけを使う・_dyeColorsForArt)
  const hasForms = !!beatQuestBeforeSrc(sp);
  if (before && !hasForms) return Promise.resolve(null);
  const artSrc = kind === 'body' && hasForms && !before ? monsterAfterArtUrl(sp, mon.imgUrl) : mon.imgUrl;
  const dyeOf = (cs) => (hasForms && (before || kind === 'face') ? withMonsterBeforeColors([], cs) : cs);
  const key = beatQuestArtKey(kind, sp, colors, cssPx, before, arm);
  const hit = beatQuestArtCache.get(key);
  if (hit) { beatQuestArtCache.delete(key); beatQuestArtCache.set(key, hit); return hit; }
  const side = Number(key.split('|')[2]);
  const cs = Array.isArray(colors) ? colors : [];
  const job = async () => {
    if (kind === 'face') {
      const crop = typeof MONSTER_FACE_CROP === 'object' ? MONSTER_FACE_CROP[sp] : null;
      if (!crop) return null;
      const img = await _loadDyeArtImage(mon.imgUrl);
      const w = img ? img.naturalWidth || img.width : 0, h = img ? img.naturalHeight || img.height : 0;
      if (!(w > 0 && h > 0)) return null;
      const cw = (crop[2] - crop[0]) * w, ch = (crop[3] - crop[1]) * h;
      // 全身を焼く大きさ(長い辺): 顔の範囲の短い辺が side になるだけ。大きくても 1024 まで
      const px = Math.min(1024, Math.ceil(side * Math.max(w, h) / Math.max(1, Math.min(cw, ch))));
      const full = await _bakeDyedMonsterCanvasRaw({ baseId: sp, src: mon.imgUrl, masuColors: dyeOf(cs), loadedBase: img }, px);
      if (!full) return null;
      const k = px / Math.max(w, h), ox = (px - w * k) / 2, oy = (px - h * k) / 2;
      const out = document.createElement('canvas'); out.width = side; out.height = side;
      const ctx = out.getContext('2d');
      if (ctx) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(full, ox + crop[0] * w * k, oy + crop[1] * h * k, cw * k, ch * k, 0, 0, side, side); }
      try { full.width = 0; full.height = 0; } catch (e) {}
      return ctx ? beatQuestCanvasUrl(out) : null;
    }
    let full = typeof bakeDyedMonsterCanvas === 'function' ? await bakeDyedMonsterCanvas({ baseId: sp, src: artSrc, masuColors: dyeOf(cs), plainPlace: true }, side) : null;
    if (full && arm) { const plain = full; full = await BEAT_QUEST_WIELD.onBody(plain, arm, artSrc); if (full !== plain) { plain.width = 0; plain.height = 0; } }
    return full ? beatQuestCanvasUrl(full) : null;
  };
  const p = beatQuestArtQueue.then(job).catch(() => null);
  beatQuestArtQueue = p.then(() => {}, () => {});
  p.then((url) => {
    // 作り終える前に控えから外れた絵は完成表へ戻さない。古いURLの片づけは追い出した側が行う。
    if (beatQuestArtCache.get(key) !== p) return;
    if (url) beatQuestArtDone.set(key, url);
    else beatQuestArtCache.delete(key);
  });
  beatQuestArtCache.set(key, p);
  const drop = (old) => {
    const op = beatQuestArtCache.get(old);
    beatQuestArtCache.delete(old); beatQuestArtDone.delete(old);
    op.then((u) => { if (u && typeof URL !== 'undefined') try { URL.revokeObjectURL(u); } catch (e) {} });
  };
  while (beatQuestArtCache.size > BEAT_QUEST_ART_KEEP) drop(beatQuestArtCache.keys().next().value);
  if (arm) for (const old of [...beatQuestArtCache.keys()].filter((k) => k.split('|').length > 4).slice(0, -BEAT_QUEST_ARM_ART_KEEP)) drop(old);
  return p;
};
// 全身絵だけの胴体の中心(元絵の幅・高さに対する割合)。足元をそろえる絵は縦を動かさない。
// 値は共通の表 ART_BODY_AXIS(data/images/images-ally.js)から引く。ここに並べた子だけ寄せる(2026-12-18 の見え方のまま)
const BEAT_QUEST_BODY_ANCHORS = Object.freeze(Object.fromEntries([['Tiger', 'monsters/tiger.PNG'], ['Ghost', 'monsters/ghost.png'], ['Kyubi', 'monsters/kyubi.png']]
  .map(([sp, file]) => [sp, Object.freeze([typeof ART_BODY_AXIS === 'object' && ART_BODY_AXIS ? ART_BODY_AXIS[file] : 0.5, 0.50])])));
const beatQuestBodyArtOffset = (anchor, scale, w, h, iw, ih, mirrored) => {
  if (!(w > 0 && h > 0 && iw > 0 && ih > 0)) return [0, 0];
  const ratio = Math.min(w / iw, h / ih);
  const artW = iw * ratio, artH = ih * ratio;
  const x = (0.5 - anchor[0]) * (scale ? scale.scale : 1) - (scale ? scale.tx : 0);
  const y = anchor[1] === 0.5 ? 0 : (0.5 - anchor[1]) * (scale ? scale.scale : 1) - (scale ? scale.ty : 0);
  return [x * artW * (mirrored ? -1 : 1), y * artH];
};
const BeatQuestAnchoredBodyImage = ({ anchor, className, src, style, scale, mirrored, imgRef, dataForm, wield }) => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => { if (imgRef) imgRef.current = ref.current; });
  React.useLayoutEffect(() => {
    const img = ref.current;
    const adjust = () => {
      const [x, y] = beatQuestBodyArtOffset(anchor, scale, img.clientWidth, img.clientHeight, img.naturalWidth || (scale ? 1 : 0), img.naturalHeight || (scale ? 1 : 0), mirrored); // 焼いた絵(scale がある)は正方形なので、読み終える前から正しい所へ置く
      const next = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      // transform や当たり判定の演出には手を入れない。大きさ・絵が変わった時だけ更新する。
      if (img.style.translate !== next) img.style.translate = next;
    };
    adjust();
    img.addEventListener('load', adjust);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(adjust) : null;
    if (ro) ro.observe(img);
    else window.addEventListener('resize', adjust);
    return () => {
      img.removeEventListener('load', adjust);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', adjust);
    };
  }, [anchor, src, scale, mirrored]);
  return <img ref={ref} data-form={dataForm} data-wield={wield} className={className} src={src} alt="" draggable={false} style={style} />;
};
// 第120話。透明な余白を除いた魔王ムーの高さを、枠の幅の59%と高さの90%の小さい方にそろえる。
// 横幅から縦横比を保って縮め、高さの上限に当たったら下ぞろえ。攻撃・被弾の transform はそのまま使う。
const beatQuestMooArtStyle = (ratio, w, h, top = 0, bottom = 0) => {
  const k = ratio / (h - top - bottom);
  return Object.freeze({
    width: `${59 * w * k}%`, maxWidth: '100%', height: 'auto', maxHeight: `${90 * h * k}%`,
    top: 'auto', marginInline: 'auto', objectPosition: 'center bottom',
    translate: bottom ? `0 ${100 * bottom / h}%` : undefined,
  });
};
const BEAT_QUEST_MOO_ART = Object.freeze({
  BqMoo: beatQuestMooArtStyle(1, 1536, 971, 27, 26),
  BqAwakeMoo: beatQuestMooArtStyle(1.10, 1024, 718),
  BqFadingMoo: beatQuestMooArtStyle(0.82, 1254, 1254, 8), // 第120話の最後の姿(♪ぽっけ♪の A 案・社長 12/19 決定)。上の透明 8px を除いた高さで魔王ムー100・覚醒110 に対し 82
});
const BeatQuestBodyImage = ({ sp, className, src, style, baked = false, mirrored = false, imgRef = null, dataForm, wield }) => {
  const anchor = Object.prototype.hasOwnProperty.call(BEAT_QUEST_BODY_ANCHORS, sp) ? BEAT_QUEST_BODY_ANCHORS[sp] : null;
  if (!anchor) {
    const moo = Object.prototype.hasOwnProperty.call(BEAT_QUEST_MOO_ART, sp) ? BEAT_QUEST_MOO_ART[sp] : null;
    return <img ref={imgRef} data-form={dataForm} data-wield={wield} className={className} src={src} alt="" draggable={false} style={moo ? { ...style, ...moo } : style} />;
  }
  const scale = baked && typeof monsterArtScaleOf === 'function' ? monsterArtScaleOf(sp, beatQuestStandSrc(sp), 'object-contain', null) : null;
  return <BeatQuestAnchoredBodyImage anchor={anchor} className={className} src={src} style={style} scale={scale} mirrored={mirrored} imgRef={imgRef} dataForm={dataForm} wield={wield} />;
};
// ── 戦いの場面の変身前の姿(2026-12-20 社長「バトル中は変身前の姿で、攻撃するときだけ変身して攻撃する」・本編は #10355) ──
// 変身前の姿がある子(フロリエル)は、戦いの場面で待機中は変身前・攻撃の間だけ変身後(立ち絵)。ほかの子は今までどおり。
// 変身前の色: 色の配列に付けてある変身前の色(getMasuColors の写し)→ 本編から連れてきた子(from)は本編の育てた子の変身前の色。
//   ビートクエストの保存(mh_beat_quest_party_v2)には変身前の色を持たないので、本編の保存を読むだけ(書かない)。
//   ビートクエストで生まれた子の変身前は染めていない姿(ビートクエストの染めの窓は変身後の色だけ)
const beatQuestBeforeSrc = (sp) => (typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(sp) && typeof monsterBeforeArtUrl === 'function' ? monsterBeforeArtUrl(sp) : '');
const BEAT_QUEST_BEFORE_COLORS_TTL = 30000;
let beatQuestBeforeColorsJob = null; // { at, p: Promise<Map<id, colors>> }
const beatQuestBeforeColorsLoad = () => {
  const now = Date.now();
  if (beatQuestBeforeColorsJob && now - beatQuestBeforeColorsJob.at < BEAT_QUEST_BEFORE_COLORS_TTL) return beatQuestBeforeColorsJob.p;
  const p = (typeof storeGet === 'function' ? Promise.resolve(storeGet('mh_masu_mons', null)) : Promise.resolve(null)).then((list) => {
    const map = new Map();
    for (const x of Array.isArray(list) ? list : []) {
      if (!x || typeof x.id !== 'string' || !beatQuestBeforeSrc(x.baseId) || !Array.isArray(x.colorsBefore)) continue;
      const cs = typeof normalizeMasuColorsBefore === 'function' ? normalizeMasuColorsBefore(x.colorsBefore) : [];
      if (cs.some(Boolean)) map.set(x.id, cs);
    }
    return map;
  }).catch(() => new Map());
  beatQuestBeforeColorsJob = { at: now, p };
  return p;
};
const useBeatQuestBeforeColors = (m, on) => {
  const own = on && m && Array.isArray(m.colors) && Array.isArray(m.colors.colorsBefore) ? m.colors.colorsBefore : null;
  const from = on && !own && m && typeof m.from === 'string' ? m.from : '';
  const [got, setGot] = React.useState(null); // { from, colors }
  React.useEffect(() => {
    if (!from) return undefined;
    let alive = true;
    beatQuestBeforeColorsLoad().then((map) => { if (alive) setGot({ from, colors: map.get(from) || [] }); });
    return () => { alive = false; };
  }, [from]);
  if (!on) return null;
  if (own) return typeof normalizeMasuColorsBefore === 'function' ? normalizeMasuColorsBefore(own) : [];
  if (!from) return [];
  return got && got.from === from ? got.colors : undefined; // undefined … 読み込み中
};
// 姿が切り替わったときに一瞬光る(本編の mhFormFlash と同じ光り方)。CSS の動き(踏み込み・揺れ)を消さないよう Web Animations で filter だけ動かす
const beatQuestFormFlash = (img) => {
  if (!img || typeof img.animate !== 'function') return;
  try { if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  try { img.animate([{ filter: 'brightness(2.4) saturate(0.4)' }, { filter: 'brightness(1) saturate(1)' }], { duration: 320, easing: 'ease-out' }); } catch (e) {}
};
// 武器を持った絵は、ひらき終えてから替える(替わる時に、空白も大きさの跳びも見せない)
const beatQuestArtOpen = (url) => { if (!url || typeof Image === 'undefined') return Promise.resolve(); const im = new Image(); im.src = url; return Promise.race([im.decode ? im.decode().catch(() => {}) : Promise.resolve(), new Promise((ok) => setTimeout(ok, 800))]); };
// 焼いた絵を出す <img>。焼けるまでは、染めていない子は元の顔(全身)の絵、染めた子は空の枠(染めていない色を一瞬も見せない)
// form … 'after' なら変身後の姿(変身前の姿がある子だけ・全身だけ・攻撃の間)。それ以外(一覧・待機・顔)は変身前(2026-12-21 社長「全部ちゃんと変身前に直して」)。
// formFlash … 姿が出たときに一瞬光る
const BeatQuestBakedArt = ({ kind, m, size, className, style, centered, mirrored, form = null, formFlash = false }) => {
  const sp = m ? m.sp : '';
  const before = !!beatQuestBeforeSrc(sp) && !(kind === 'body' && form === 'after');
  const beforeColors = useBeatQuestBeforeColors(m, before);
  const colors = before ? (beforeColors || []) : (m && Array.isArray(m.colors) ? m.colors : []);
  useBeatQuestWieldSee(); // 「武器を見せる」を替えたら、出ている絵もその場で替える
  const arm = kind === 'body' && m && m.wield && typeof BEAT_QUEST_WIELD === 'object' ? BEAT_QUEST_WIELD.of(m) : null; // 戦いの間だけ、手に持った武器も同じ1枚に焼く
  const key = beatQuestArtKey(kind, sp, colors, size, before, arm);
  const waiting = before && beforeColors === undefined; // 変身前の色を読んでいる間は焼かない(染めていない色を一瞬も見せない)
  const look = arm ? beatQuestArtKey(kind, sp, colors, size, before) : key; // 武器なしの同じ絵
  const dyed = waiting || colors.some(Boolean);
  const [got, setGot] = React.useState(() => ({ key, url: beatQuestArtDone.get(key) }));
  const last = React.useRef(null); // いま出ている絵。武器を付け替えている間は、これを出したままにする
  const was = last.current && last.current.look === look && (arm || last.current.arm) ? last.current : null;
  const mine = got.key === key ? got.url : was ? undefined : beatQuestArtDone.get(key), keep = mine ? null : was;
  React.useEffect(() => {
    if (waiting) return undefined;
    let alive = true;
    const held = last.current && last.current.look === look, swap = !!arm || held; // held … 同じ子の絵が、もう出ている
    if (beatQuestArtDone.has(key)) { const u = beatQuestArtDone.get(key), put = () => { if (alive) setGot({ key, url: u }); }; if (keep) void beatQuestArtOpen(u).then(put); else put(); return () => { alive = false; }; }
    void (async () => {
      const plain = async (at) => { const u = await beatQuestBakeArt(kind, sp, colors, size, before); if (alive) setGot({ key: at, url: u || null }); };
      if (arm && !held && !beatQuestArtDone.has(look)) await plain(look); // まず武器なしの焼いた絵を出す(武器の絵ができるまで待たせない)
      if (!alive) return;
      const url = await beatQuestBakeArt(kind, sp, colors, size, before, arm);
      if (url && swap) await beatQuestArtOpen(url);
      if (!alive) return;
      if (arm && !url) { await plain(look); return; }
      setGot({ key, url: url || null });
    })();
    return () => { alive = false; };
  }, [key, waiting]);
  const url = mine || (keep ? keep.url : arm ? (got.key === look ? got.url : beatQuestArtDone.get(look)) : mine), armed = keep ? keep.arm : !!(mine && arm);
  React.useEffect(() => { last.current = url ? { look, url, arm: armed } : null; });
  const fallback = url === null || (!dyed && !arm) /* 武器を持つ子は、焼く前の元の絵を出さない(体の大きさが違い、替わる時に跳んで見える) */ ? (kind === 'face' ? beatQuestFaceSrc(sp) : before ? beatQuestBeforeSrc(sp) : beatQuestBeforeSrc(sp) ? monsterAfterArtUrl(sp, beatQuestStandSrc(sp)) : beatQuestStandSrc(sp)) : '';
  const src = url || fallback;
  const imgRef = React.useRef(null);
  const flashed = React.useRef('');
  const formKey = `${sp}|${before ? 'before' : 'after'}`;
  React.useEffect(() => {
    if (!formFlash || !src || flashed.current === formKey) return;
    flashed.current = formKey;
    beatQuestFormFlash(imgRef.current);
  }, [formFlash, formKey, !!src]);
  const formAttr = kind === 'body' && beatQuestBeforeSrc(sp) && form ? (before ? 'before' : 'after') : undefined;
  const big = url && armed && BEAT_QUEST_GRIP.has(sp) ? 1 + BEAT_QUEST_GRIP_PAD * 2 : 0;
  if (kind === 'body' && centered && src) return <BeatQuestBodyImage sp={sp} src={src} className={className} style={big ? { ...style, scale: String(big), '--wk': big } : style} baked={!!url} mirrored={mirrored} imgRef={imgRef} dataForm={formAttr} wield={big ? '' : undefined} />;
  // 焼けるまでの空の枠も <img>(画面ごとの img の大きさの決まりがそのまま効き、焼けたときに位置がずれない)
  return <img ref={imgRef} data-form={formAttr} className={className} src={src || BEAT_QUEST_BLANK_IMG} alt="" draggable={false} style={style} />;
};
const BeatQuestFace = ({ m, size = 44, className, style }) => <BeatQuestBakedArt kind="face" m={m} size={size} className={className} style={style} />;
const BeatQuestBody = ({ m, size = 240, className, style, centered = true, mirrored = false, form = null, formFlash = false }) => <BeatQuestBakedArt kind="body" m={m} size={size} className={className} style={style} centered={centered} mirrored={mirrored} form={form} formFlash={formFlash} />;
const BEAT_HUB_CSS = `
.mhbh-intro{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;padding:16px 16px calc(24px + var(--mh-sa-bottom,0px));background:rgba(5,3,16,.5)}
.mhbh-intro .box{width:min(360px,100%);display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:16px;border:2px solid #fde047;background:#1e1a36;color:#fff;box-shadow:0 4px 0 #0e0a20}
.mhbh-intro .hd{display:flex;align-items:center;gap:8px}.mhbh-intro .hd img{width:40px;height:40px;border-radius:999px;object-fit:cover}.mhbh-intro .hd b{font-size:12px;font-weight:900;color:#fde047}
.mhbh-intro p{margin:0;font-size:15px;font-weight:800;line-height:1.5}.mhbh-intro button{margin-top:6px}
.mhbh-bd{position:absolute;inset:0;overflow:hidden;--hz:max(26%,84px);background:radial-gradient(120% 70% at 50% -10%,rgba(217,70,239,.32),transparent 60%),linear-gradient(160deg,#0b0620 0%,#1d0b3a 45%,#0a1030 100%)}
.mhbh-bd .beam{position:absolute;top:-10%;width:44%;height:125%;transform-origin:50% 0;clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);opacity:.55;animation:mhbhSway 8s ease-in-out infinite}
.mhbh-bd .beam.b1{left:-8%;background:linear-gradient(rgba(244,114,182,.5),rgba(244,114,182,0) 80%)}
.mhbh-bd .beam.b2{right:-8%;background:linear-gradient(rgba(125,211,252,.45),rgba(125,211,252,0) 80%);animation-direction:reverse;animation-duration:10s}
.mhbh-eq{display:flex;align-items:flex-end;gap:3px}
.mhbh-eq i{flex:1;min-width:0;border-radius:2px 2px 0 0;background:#c084fc;transform-origin:50% 100%;animation:mhbhEq .9s ease-in-out infinite alternate}
.mhbh-eq i:nth-child(odd){background:#f472b6}
.mhbh-bd>.mhbh-eq{position:absolute;left:6px;right:6px;top:calc(var(--hz) - 44px);height:44px;opacity:.5}
.mhbh-bd .hw{position:absolute;left:0;right:0;top:var(--hz);bottom:50px}
.mhbh-bd .hw svg{position:absolute;inset:0;width:100%;height:100%}
.mhbh-bd .hw .fade{position:absolute;inset:0;background:linear-gradient(#150a30 0,rgba(21,10,48,0) 65%)}
.mhbh-bd .hw .nl{position:absolute;inset:0;transform-origin:50% -31.6%;opacity:0;animation:mhbhNote 2.6s cubic-bezier(.45,0,1,.7) infinite}
.mhbh-bd .hw .nl i{position:absolute;bottom:0;width:16.66%;height:12px;border-radius:4px;background:#e0f2fe;box-shadow:inset 0 0 0 3px #38bdf8}
.mhbh-bd .hw .jl{position:absolute;left:0;right:0;bottom:-2px;height:4px;border-radius:2px;background:#f3e8ff;box-shadow:0 0 0 2px rgba(168,85,247,.7)}
@keyframes mhbhSway{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(10deg)}}
@keyframes mhbhEq{from{transform:scaleY(.35)}to{transform:scaleY(1)}}
@keyframes mhbhNote{0%{transform:scale(.24);opacity:0}12%{opacity:1}90%{opacity:1}100%{transform:scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.mhbh-bd .beam,.mhbh-eq i{animation:none}.mhbh-bd .hw .nl{animation:none;opacity:1;transform:scale(calc(.4 + var(--k,0)*.12))}}
.mhbh-band{position:relative;grid-column:span 2;display:block;min-width:0;height:84px;padding:0;text-align:left;color:#fff;background:linear-gradient(135deg,#fda4af,#ef4444 55%,#b91c1c)}
.mhbh-band .mhbh-bd{left:auto;width:60%;clip-path:polygon(26px 0,100% 0,100% 100%,0 100%);background:linear-gradient(160deg,#6d28d9,#4338ca 60%,#312e81)}
.mhbh-band .frame{position:absolute;inset:0;z-index:2;pointer-events:none;box-shadow:inset 0 0 0 3px #fecdd3,inset 0 -6px 0 rgba(0,0,0,.22)}
.mhbh-band:active{transform:translateY(2px)}
.mhbh-band .mhbh-bd .hw{left:20px;right:0;top:-6px;bottom:8px}
.mhbh-band .mhbh-bd>.mhbh-eq{display:none}
.mhbh-band .mhbh-bd .beam{width:30%}
.mhbh-band .mhbh-bd .hw .fade{background:linear-gradient(#5b21b6 0,rgba(91,33,182,0) 55%)}
.mhbh-band .mhbh-bd .hw .nl i{height:6px;box-shadow:inset 0 0 0 2px #38bdf8}
.mhbh-band .mons{position:absolute;right:6px;top:0;bottom:8px;display:flex;justify-content:flex-end;align-items:flex-end}
.mhbh-band .mons img{flex:0 0 auto;max-width:none;width:70px;height:70px;margin:0 0 0 -10px;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 2px 0 rgba(0,0,0,.45))}
.mhbh-band .mons img:nth-child(2){z-index:1}
.mhbh-band .txt{position:absolute;left:12px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:2px;max-width:60%}
.mhbh-band .txt b{font-size:20px;font-weight:900;font-style:italic;line-height:1.3;white-space:nowrap;color:#fff;-webkit-text-stroke:4px #7f1d1d;paint-order:stroke}
.mhbh-band .txt small{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:900;line-height:16px;white-space:nowrap;color:#fff}
.mhbh-band .txt .logo{display:block;width:176px;height:auto;filter:drop-shadow(0 2px 0 rgba(0,0,0,.5))}
.mhbh-band .new{flex:0 0 auto;padding:0 6px;border-radius:8px;background:#fff;color:#b91c1c;font-size:10px;font-weight:900;line-height:16px}
.mhbh-band .new.trial{background:#fde047;color:#1a1030;box-shadow:0 0 0 1px #1a1030}
.mhbh-title .trial{display:table;margin-top:2px;padding:0 8px;border-radius:8px;border:1px solid #1a1030;background:#fde047;color:#1a1030;font-style:normal;font-size:11px;font-weight:900;line-height:18px;white-space:nowrap}
@media (max-width:359px),(orientation:portrait) and (max-height:600px){.mhbh-band{height:70px}.mhbh-band .mons img{width:56px;height:56px;margin-left:-8px}.mhbh-band .txt b{font-size:16px}.mhbh-band .txt .logo{width:140px}}
.mhbh{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding-bottom:calc(8px + var(--mh-sa-bottom,0px))}
.mhbh-stage{position:relative;flex:1 0 236px;min-height:236px;border-radius:16px;border:2px solid #fcd34d;background:#0b0620;overflow:hidden;box-shadow:0 4px 0 #0a0f24}
.mhbh-title{position:absolute;left:12px;top:10px;max-width:52%}
.mhbh-title .logo{display:block;width:168px;max-width:100%;height:auto;filter:drop-shadow(0 2px 0 rgba(0,0,0,.6))}
button.mhbh-boss{color:inherit;text-align:left;cursor:pointer}button.mhbh-boss:active{transform:translateY(1px)}
.mhbh-title b{display:block;font-size:20px;font-weight:900;font-style:italic;line-height:1.3;white-space:nowrap;color:#fde68a;-webkit-text-stroke:4px #1a1030;paint-order:stroke}
.mhbh-title small{display:inline-block;margin-top:4px;padding:0 8px;border-radius:8px;background:rgba(8,10,30,.82);font-size:11px;font-weight:700;line-height:20px;white-space:nowrap;color:#fff;font-variant-numeric:tabular-nums}
.mhbh-boss{position:absolute;right:8px;top:8px;display:flex;align-items:center;gap:6px;max-width:50%;padding:4px 8px 4px 4px;border-radius:12px;border:1px solid #7f1d1d;background:#1c0d14}
.mhbh-boss img{flex:0 0 auto;width:56px;height:56px;border-radius:8px;border:1px solid #fca5a5;background:#2a121c;object-fit:cover}
.mhbh-boss em{font-size:11px;font-weight:700;font-style:normal;line-height:1.3;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbh-boss span{display:flex;flex-direction:column;min-width:0}
.mhbh-boss small{font-size:10px;font-weight:700;line-height:1.3;color:#fca5a5;white-space:nowrap}
.mhbh-boss b{font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbh-boss i{align-self:flex-start;margin-top:2px;padding:0 6px;border-radius:8px;font-size:10px;font-weight:900;font-style:normal;line-height:16px;color:#0b0620;white-space:nowrap}
.mhbh-guest{position:absolute;top:calc(max(26%,84px) - 6px);max-width:none;width:26%;height:24%;min-height:52px;object-fit:contain;object-position:50% 0;pointer-events:none}
.mhbh-guest.l{left:0}.mhbh-guest.r{right:0}
.mhbh-party{position:absolute;left:4px;right:4px;top:78px;bottom:6px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.mhbh-mem{position:relative;min-width:0;padding:0;border:0;background:none;color:#fff;-webkit-tap-highlight-color:transparent}
.mhbh-mem:active{transform:translateY(3px)}
.mhbh-mem .art{max-width:none;position:absolute;left:50%;bottom:74px;width:160%;height:calc(80% - 74px);transform:translateX(-50%);object-fit:contain;object-position:50% 100%;pointer-events:none;filter:drop-shadow(0 4px 0 rgba(0,0,0,.35))}
.mhbh-mem .art[data-wield]{transform:translateX(calc(-50% / var(--wk)));transform-origin:50% 100%} /* 武器の分だけ大きい絵を、同じ体の大きさ・同じ足もとで出す */
/* 武器を持つ時、縦の背の高い画面: まん中の1体を奥へ上げ、左の1体は武器の分だけ右へ。武器が、となりの顔と名前に重ならず、画面の端でも切れない */
@media (orientation:portrait) and (min-height:601px) and (max-height:719px){
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem .art{width:100%}
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem:first-child .art{left:62%}
}
@media (orientation:portrait) and (min-height:720px){
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem{z-index:1}
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem.mid{z-index:0}
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem:not(.mid) .art{height:calc(100% - 89px - 22vw)}
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem:first-child .art{left:74%}
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem:last-child .art{left:40%}
 /* 奥の1体は手前の87%。足もとに影を置いて、道の上に立って見せる(社長 r1223-699)。少し右へ寄せ、左に持つ武器を手前の1体に隠さない */
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem.mid .art{left:68%;width:108.75%;bottom:calc(74px + 24vw);height:calc((100% - 89px - 22vw) * .87)}
 [data-rhythm-hub]:not(.mhbh-wide) .mhbh-party.armed .mhbh-mem.mid .sh{display:block;left:22%;right:-14%;bottom:calc(74px + 24vw - 9px);height:20px;opacity:1;background:radial-gradient(closest-side,rgba(18,22,34,.62),rgba(18,22,34,.42) 55%,transparent)!important;box-shadow:none}
}
.mhbh-mem.mid{z-index:1}
.mhbh-mem.mid .art{width:185%;height:calc(92% - 74px)}
.mhbh-mem .sh{position:absolute;left:10%;right:10%;bottom:70px;height:16px;border-radius:50%;opacity:.7;box-shadow:inset 0 0 0 2px rgba(255,255,255,.7)}
.mhbh-mem .plate{position:absolute;left:0;right:0;bottom:0;height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:12px;border:1px solid #4b5a8c;background:#141a36;box-shadow:0 3px 0 #070a1a}
.mhbh-mem .plate b{max-width:100%;padding:0 4px;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbh-mem .plate b.nmf.ln{white-space:normal;word-break:break-all;text-wrap:balance;overflow:visible;padding:0 1px;font-size:10px;line-height:1.05;letter-spacing:-.05em;text-align:center}
.mhbh-mem .plate:has(b.nmf.ln)>small{line-height:14px}.mhbh-mem .plate:has(b.nmf.ln)>small svg{width:14px;height:14px}
.mhbh-mem .plate small{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:700;line-height:1.3;color:#cbd5e1;white-space:nowrap;font-variant-numeric:tabular-nums}
.mhbh-mem .plate small i{width:8px;height:8px;border-radius:999px}
.mhbh-go.mhg-plate{width:100%;min-height:52px;font-size:16px}
.mhbh-go .in{display:inline-flex;align-items:center;gap:12px}
.mhbh-main{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:8px}
.mhbh-main .mhbh-go.mhg-plate{min-height:56px}
.mhbh-main.solo,[data-rhythm-hub].mhbh-wide .mhbh-main.solo{grid-template-columns:minmax(0,1fr)}
.mhbh-bosstile{position:relative;display:flex;align-items:center;gap:6px;min-width:0;padding:4px 8px 4px 4px;border-radius:12px;border:2px solid #f87171;background:linear-gradient(160deg,#3b0d18,#1c0d14);color:#fff;text-align:left;box-shadow:0 3px 0 #450a0a}
.mhbh-bosstile:active{transform:translateY(2px);box-shadow:0 1px 0 #450a0a}
.mhbh-bosstile img{flex:0 0 auto;width:44px;height:44px;border-radius:8px;object-fit:cover;background:#2a121c}
.mhbh-bosstile span{display:flex;flex-direction:column;min-width:0}
.mhbh-bosstile small{font-size:10px;font-weight:900;line-height:1.3;color:#fca5a5}
.mhbh-bosstile b{font-size:14px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbh-bosstile em{font-size:11px;font-weight:700;font-style:normal;line-height:1.3;color:#e2e8f0}
.mhbh-go-t{display:flex;flex-direction:column;align-items:center;min-width:0}.mhbh-go-t b{font-size:18px;font-weight:900;line-height:1.25;white-space:nowrap}.mhbh-go-t small{font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap;opacity:.85}
.mhbh-go .wv{flex:0 0 auto;width:54px;height:22px;fill:currentColor;opacity:.45}
.mhbh-pics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mhbh-pic{position:relative;min-width:0;height:84px;margin-bottom:4px;padding:0;border-radius:12px;border:2px solid #5d669c;background:#10132a;color:#fff;overflow:hidden;text-align:left;box-shadow:0 4px 0 #10132a}
.mhbh-pic:active{transform:translateY(4px);box-shadow:none}
.mhbh-pic.is-soon img{filter:grayscale(.7) brightness(.55)}.mhbh-pic.is-soon:active{transform:none;box-shadow:inherit}
.mhbh-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mhbh-pic .mhbh-eq{position:absolute;right:8px;bottom:32px;width:34px;height:22px;gap:2px}
.mhbh-pic.dg{border-color:#a78bfa}.mhbh-pic.dg .mhbh-eq i{background:#c4b5fd}
.mhbh-pic.en{border-color:#2dd4bf}.mhbh-pic.en .mhbh-eq i{background:#5eead4}
.mhbh-pic .lb{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:baseline;justify-content:space-between;gap:4px;padding:4px 8px;background:rgba(8,10,30,.86)}
.mhbh-pic b{font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap}
.mhbh-pic small{font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap;color:#cbd5e1;font-variant-numeric:tabular-nums}
@media (max-width:359px){.mhbh-main{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}.mhbh-bosstile{gap:4px;padding-right:6px}.mhbh-bosstile img{width:34px;height:34px}.mhbh-bosstile small{white-space:nowrap}.mhbh-title .logo{width:116px}.mhbh-pic .lb{padding:4px 6px}.mhbh-pic b{font-size:11px}.mhbh-pic small{font-size:10px}.mhbh-title b{font-size:16px}.mhbh-boss{max-width:53%;gap:4px;padding-right:6px}}
@media (orientation:portrait) and (max-height:600px){.mhbh-guest{top:82px;width:15%;height:44px;min-height:0}.mhbh-guest.l{left:25%}.mhbh-guest.r{right:21%}.mhbh-stage{flex-basis:212px;min-height:212px}.mhbh-party{top:70px}.mhbh-pic{height:60px}.mhbh-boss img{width:44px;height:44px}.mhbh-go.mhg-plate{min-height:48px}}
/* 横の低い画面(端末を横にした・横向きボタンで器を回した の両方。.mhbh-wide は useBeatQuestWide が付ける): 左に舞台・右に操作 */
.mhbh-wide .mhbh-guest{top:82px;width:12%;height:44px;min-height:0}.mhbh-wide .mhbh-guest.l{left:27%}.mhbh-wide .mhbh-guest.r{right:24%}.mhbh-wide .mhbh{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);align-content:stretch;column-gap:12px}.mhbh-wide .mhbh-stage{grid-row:1 / span 3;min-height:0;height:100%}.mhbh-wide .mhbh-pics{min-height:0;height:100%}.mhbh-wide .mhbh-pic{height:100%;min-height:64px}
`;

// イコライザー(棒が上下する)と、波形(止まった棒)。どちらも飾りで、読み上げない
const BEAT_HUB_EQ = Object.freeze([40, 72, 55, 92, 36, 66, 82, 46, 76, 52, 88, 60, 38, 74, 58, 90, 44, 68]);
const BeatEq = ({ n = 18 }) => <span className="mhbh-eq" aria-hidden="true">{BEAT_HUB_EQ.slice(0, n).map((h, i) => <i key={i} style={{ height: `${h}%`, animationDelay: `${-((i * 370) % 900)}ms` }} />)}</span>;
const BEAT_HUB_WAVE = Object.freeze([6, 12, 20, 10, 16, 22, 8, 14, 18, 6, 12]);
const BeatWave = () => <svg className="wv" viewBox="0 0 54 22" aria-hidden="true">{BEAT_HUB_WAVE.map((h, i) => <rect key={i} x={i * 5} y={11 - h / 2} width="3" height={h} rx="1.5" />)}</svg>;
// 演奏のレーンの舞台(入口まとめの舞台と、モード選びの帯で同じ物)。colors … 左・中・右の子の色(足元の2レーンずつ)
const BEAT_HUB_NOTES = Object.freeze([[0, 0], [3, -500], [5, -1000], [2, -1500], [4, -2100], [1, -1800]]); // [レーン, 出る時刻のずれ]
const BeatStageBackdrop = ({ colors }) => (
  <span className="mhbh-bd" aria-hidden="true">
    <i className="beam b1" /><i className="beam b2" />
    <BeatEq />
    <span className="hw">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {colors.map((c, i) => <polygon key={i} points={`${i * 100 / 3},100 ${(i + 1) * 100 / 3},100 ${38 + (i + 1) * 8},0 ${38 + i * 8},0`} fill={c} fillOpacity=".42" />)}
        {[0, 1, 2, 3, 4, 5, 6].map((k) => <line key={k} x1={k * 100 / 6} y1="100" x2={38 + k * 4} y2="0" stroke="#fff" strokeOpacity={k % 2 ? 0.22 : 0.75} strokeWidth={k % 6 ? 1 : 2} vectorEffect="non-scaling-stroke" />)}
      </svg>
      <span className="fade" />
      {BEAT_HUB_NOTES.map(([lane, d], i) => <span key={i} className="nl" style={{ animationDelay: `${d}ms`, '--k': i }}><i style={{ left: `${lane * 100 / 6}%` }} /></span>)}
      <span className="jl" />
    </span>
  </span>
);
const beatQuestPartyColors = (party) => party.members.map((m) => BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el].color);
// 入口の風景は差し替えず、足元に演奏の目印だけを足す。モード選びの帯と演奏本体には使わない。
const BeatQuestTravelLanes = ({ colors }) => (
  <svg className="camp-lanes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {colors.map((c, i) => <polygon key={i} points={`${2 + i * 32},100 ${2 + (i + 1) * 32},100 ${36 + (i + 1) * 9},0 ${36 + i * 9},0`} fill={c} fillOpacity=".31" />)}
    {[0, 1, 2, 3].map((k) => <line className="edge" key={k} x1={2 + k * 32} y1="100" x2={36 + k * 9} y2="0" />)}
    <g className="note">{[[35,35,4],[61,22,4],[66,42,5],[20,67,6],[74,66,7]].map(([x,y,n]) => <line key={x} x1={x} y1={y} x2={x+n} y2={y} />)}</g>
    <line className="judge" x1="4" y1="94" x2="96" y2="94" />
  </svg>
);

// ── 入口まとめ(モード選びの帯) ──
// 見る印の端末だけ、RhythmDungeonModeTiles の代わりに出す(77-screen-rhythm-multi.jsx は今のまま RhythmDungeonModeTiles を呼ぶ)
// 太い帯に、演奏のレーンと、判定線の上に立つ連れていく3体(「演奏して戦いに行く」入口)
const RhythmBeatHubTile = ({ onHub }) => {
  const q = useBeatQuestStore(); // 足元のレーンの色は連れていく3体の色
  // 体験版で遊べない種族が隊に入っている時(まだ始めていない人の仮の隊)は、体験版の3体を出す。見せるだけで、保存の隊は変えない
  const show = beatQuestTrialForm() && q.party.members.some((m) => !BEAT_QUEST_TRIAL_TEAM.includes(m.sp)) ? { ...q.party, members: BEAT_QUEST_TRIAL_TEAM.map((sp) => q.party.members.find((m) => m.sp === sp) || { sp, exp: 0 }) } : q.party;
  return (
    <button data-rhythm-mode-hub type="button" onClick={onHub} className="mhms-card mhms-in mhbh-band">
      <style>{BEAT_HUB_CSS}</style>
      <BeatStageBackdrop colors={beatQuestPartyColors(show)} />
      <span className="mons" aria-hidden="true">{show.members.map((m, i) => <BeatQuestBodyImage key={i} sp={m.sp} src={beatQuestStandSrc(m.sp)} />)}</span>
      <span className="frame" aria-hidden="true" />
      <span className="txt"><img className="logo" src={BEAT_QUEST_LOGO_ART} alt="ビートクエスト" draggable={false} /><small>{beatQuestTrialOn() ? <span className="new trial" data-beat-quest-trial-badge>体験版</span> : <span className="new">NEW</span>}ノーツで戦う</small></span>
    </button>
  );
};

// 隊員を入れ替える。pick … 種族の名前か { sp }(種族の子)か { sp, from, name, colors }(育てたマスモンの見た目と名前の写し)
// 同じ子は1体まで。もう並んでいたら入れ替える
// 入れ替えた後の隊(保存の形は今のまま。外れた子の経験値は bank に残す)
const beatQuestPartySwap = (s, slot, pick) => {
  const p = typeof pick === 'string' ? { sp: pick } : { ...pick };
  const members = s.party.members.map((m) => ({ ...m }));
  const bank = { ...s.party.bank };
  members.forEach((m) => { const k = beatQuestMemberKey(m); bank[k] = Math.max(bank[k] || 0, m.exp); });
  const key = beatQuestMemberKey(p);
  const other = members.findIndex((m, i) => i !== slot && beatQuestMemberKey(m) === key);
  if (other >= 0) members[other] = { ...members[slot] };
  const { exp: _e, ...look } = p;
  members[slot] = { ...look, exp: bank[key] || 0 };
  return beatQuestNormalizeParty({ ...s.party, members, bank });
};
// 酒場の台帳は冒険で使った個体の「姿」だけ。強さ・技・装備は今の個体鍵のまま。
// 台帳を読むだけでは作らない。読めない形式は書き換えず、酒場の変更だけを止める。
const BEAT_QUEST_TAVERN_MAX = 100;
const beatQuestTavernOpen = (story, starter) => !!starter && !beatQuestStarterLocked(starter) && story?.cleared?.includes(3) === true;
const beatQuestTavernKeyOk = (k) => typeof k === 'string' && (Object.hasOwn(BEAT_QUEST_SPECIES, k) || (k.startsWith('m:') && BEAT_QUEST_FROM_RE.test(k.slice(2))));
const beatQuestTavernCopy = (x) => {
  if (!x || typeof x.sp !== 'string' || beatQuestSpeciesOf(x.sp)?.id !== x.sp) return null;
  const from = x.from;
  if (from !== undefined && (typeof from !== 'string' || !BEAT_QUEST_FROM_RE.test(from))) return null;
  if (!from && !Object.hasOwn(BEAT_QUEST_SPECIES, x.sp)) return null;
  const name = beatQuestLookName(x.name);
  const colors = Array.isArray(x.colors) ? x.colors.slice(0, 8).map((c) => typeof c === 'string' && c.length <= 32 ? c : null) : [];
  return { sp: x.sp, ...(from ? { from } : {}), ...(name ? { name } : {}), ...(colors.length ? { colors } : {}) };
};
const beatQuestTavernParse = (raw) => {
  if (raw == null) return null;
  if (raw.v !== 1 || !Array.isArray(raw.members) || Object.keys(raw).some((k)=>!['v','members'].includes(k))) throw Error('酒場の控えが読めません');
  const ids = new Set();
  for (const x of raw.members) {
    const m = beatQuestTavernCopy(x), k = m && beatQuestMemberKey(m);
    if (!m || ids.has(k) || Object.keys(x).some((f)=>!['sp','from','name','colors'].includes(f)) ||
        (x.name !== undefined && (typeof x.name !== 'string' || x.name !== beatQuestLookName(x.name))) || (x.colors !== undefined && (!Array.isArray(x.colors) || x.colors.length > 8 || x.colors.some((c)=>c !== null && (typeof c !== 'string' || c.length > 32))))) throw Error('酒場の控えが読めません');
    ids.add(k);
  }
  return raw;
};
// 本編にいる個体のみ。ID の切り詰め、重複ID、種族名だけの推定は禁止。
const beatQuestTavernOwned = (list) => {
  const rows = Array.isArray(list) ? list : [], counts = new Map();
  for (const x of rows) if (x && typeof x.id === 'string') counts.set(x.id, (counts.get(x.id) || 0) + 1);
  return rows.filter((x) => x && counts.get(x.id) === 1 && typeof x.id === 'string' && BEAT_QUEST_FROM_RE.test(x.id) &&
    typeof x.baseId === 'string' && beatQuestSpeciesOf(x.baseId)?.id === x.baseId && beatQuestTechsOf(x.baseId).length >= 4)
    .sort((a,b) => (Number(b.createdAt)||0) - (Number(a.createdAt)||0))
    .map((x) => beatQuestTavernCopy({ sp:x.baseId, from:x.id, name:x.name, colors:typeof getMasuColors === 'function' ? getMasuColors(x) : [] })).filter(Boolean);
};
// 旧版には元の種族が記録されていない控え(m:ID)もある。種族を推測せず枠を守る。
const beatQuestTavernPool = (s, owned) => {
  const known = new Map(), portraits = new Map(), owns = new Map(owned.map((m)=>[beatQuestMemberKey(m),m]));
  const note = (m) => { const snap = beatQuestTavernCopy(m); if (snap) { const k=beatQuestMemberKey(snap); known.set(k,true); portraits.set(k,snap); } };
  (s.tavern?.members || []).forEach(note);
  if (s.starter) [s.starter.pick,...s.starter.joined].forEach((sp)=>{ if (!portraits.has(sp)) note({sp}); });
  for (const map of [s.party.bank,s.party.techs,s.party.look,s.party.awake,s.loadout,s.wield,s.wsub,s.storyEquipRaw?.members,typeof beatQuestWornLoadout==='function'?beatQuestWornLoadout(s):{}]) {
    for (const k of Object.keys(map||{})) if (beatQuestTavernKeyOk(k)) {
      known.set(k,true);
      if (!portraits.has(k)) { const m=k.startsWith('m:') ? owns.get(k) : {sp:k}; if (m) note(m); }
    }
  }
  s.party.members.forEach(note);
  const active=new Set(s.party.members.map(beatQuestMemberKey)), knownCount=known.size-active.size;
  function dressed(m) {
    const k=beatQuestMemberKey(m),look=s.party.look?.[k],exp=s.party.members.find((x)=>beatQuestMemberKey(x)===k)?.exp ?? s.party.bank?.[k] ?? 0;
    return {...m,...(look?.name?{name:look.name}:{}),...(Array.isArray(look?.colors)?{colors:look.colors}:{}),exp};
  }
  return {known,portraits,owns,active,knownCount,unknownCount:known.size-portraits.size, dressed};
};
const beatQuestTavernMove = (s, story, owned, slot, key, expected, forcedWeapon = null) => {
  if (s.tavernBroken || !beatQuestTavernOpen(story,s.starter) || !Number.isInteger(slot) || !s.party.members[slot] ||
    beatQuestMemberKey(s.party.members[slot]) !== expected || !beatQuestTavernKeyOk(key)) return null;
  if (beatQuestTrialForm() && (forcedWeapon || !s.party.members.some((m) => beatQuestMemberKey(m) === key))) return null; // 体験版は、隊の3体の並びの入れ替えだけ
  const pool=beatQuestTavernPool(s,owned);
  const target=pool.portraits.get(key) || pool.owns.get(key);
  if (!target || key===expected || (!pool.known.has(key) && pool.knownCount>=BEAT_QUEST_TAVERN_MAX)) return null;
  const patch={party:beatQuestPartySwap(s,slot,pool.dressed(target))};
  if (forcedWeapon) {
    const {uid,sp}=forcedWeapon, run=s.battle?.run;
    if (!s.wok || s.party.members.some(m=>m.sp===sp) || sp!==target.sp || !run?.tryIn?.some((x)=>x.uid===uid&&x.sp===sp&&run.got?.includes(x.id)) ||
        !s.weapons?.items?.some((w)=>w.uid===uid&&w.sp===sp)) return null;
    const wield=beatQuestWieldPatch({...s,party:patch.party},beatQuestWieldApply(s.wield,s.wsub,key,uid));
    if (!wield) return null;
    Object.assign(patch,wield);
  }
  const old=new Set((s.tavern?.members || []).map(beatQuestMemberKey));
  const added=[...pool.portraits.values(),target].filter((m)=>{const k=beatQuestMemberKey(m);if(old.has(k)) return false;old.add(k);return true;});
  if (added.length) patch.tavern={v:1,members:[...(s.tavern?.members||[]),...added.map(beatQuestTavernCopy)]};
  return patch;
};
const beatQuestTavernReadOwned = async () => beatQuestTavernOwned(await storeGet('mh_masu_mons', null));
// 保存に知らない個体情報・壊れた記録があるなら、既定の3体で上書きしない。
const beatQuestTavernSame = (a,b) => {
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const ka=Object.keys(a),kb=Object.keys(b);return ka.length===kb.length && ka.every(k=>Object.hasOwn(b,k)&&beatQuestTavernSame(a[k],b[k]));
};
const beatQuestTavernPartyReadable = (raw) => {
  if (!raw || !Array.isArray(raw.members) || raw.members.length!==3 || Object.keys(raw).some(k=>!['members','bank','techs','awake','look'].includes(k))) return false;
  if (raw.members.some(m=>!beatQuestTavernCopy(m) || !Number.isSafeInteger(m.exp) || m.exp<0 || Object.keys(m).some(k=>!['sp','from','exp','name','colors','aw'].includes(k)))) return false;
  if (new Set(raw.members.map(beatQuestMemberKey)).size!==3) return false;
  for(const m of raw.members){
    if(m.name!==undefined && (typeof m.name!=='string' || m.name!==beatQuestLookName(m.name)))return false;
    if(m.colors!==undefined && (!Array.isArray(m.colors)||m.colors.length>8||m.colors.some(c=>c!==null&&(typeof c!=='string'||c.length>32))))return false;
    if(!m.from && m.colors?.some(Boolean) && !Array.isArray(raw.look?.[beatQuestMemberKey(m)]?.colors))return false;
    if(m.aw!==undefined && (!Number.isInteger(m.aw)||m.aw<0||m.aw>2||m.aw!==(raw.awake?.[beatQuestMemberKey(m)]||0)))return false;
  }
  const q=beatQuestNormalizeParty(raw);
  for (const k of ['bank','techs','look','awake']) if (raw[k] && (typeof raw[k]!=='object' || Array.isArray(raw[k]) || Object.keys(raw[k]).some(id=>!beatQuestTavernSame(q[k]?.[id],raw[k][id]) && !(k==='bank' && raw[k][id]===0 && !q.bank[id])))) return false;
  return true;
};
const beatQuestTavernChoose = async (slot,key,expected,weapon=null) => {
  try {
    return await BEAT_QUEST_STORE.update(async (s,raw) => {
      const [story,owned]=await Promise.all([beatQuestStoryLoad(),beatQuestTavernReadOwned()]);
      const party=raw[BEAT_QUEST_PARTY_KEY], ledger=beatQuestTavernParse(raw[BEAT_QUEST_TAVERN_KEY]);
      if (!beatQuestTavernPartyReadable(party) || !beatQuestTavernSame(s.party,beatQuestNormalizeParty(party)) ||
          !beatQuestTavernSame(s.tavern,ledger)) return null;
      if (weapon && (!beatQuestTavernSame(s.wield,raw[BEAT_QUEST_WIELD_KEY] ?? {}) ||
          !beatQuestTavernSame(s.wsub,raw[BEAT_QUEST_WIELD_SUB_KEY] ?? {}))) return null;
      return beatQuestTavernMove(s,story,owned,slot,key,expected,weapon);
    }, { tavern:true });
  } catch (_) { return false; }
};
const useBeatQuestTavern = (open) => {
  const [ctx,setCtx]=React.useState({story:null,owned:[]});
  React.useEffect(()=>{
    if (!open) return undefined;
    let alive=true;
    const read=()=>Promise.all([beatQuestStoryLoad().catch(()=>null),beatQuestTavernReadOwned().catch(()=>[])])
      .then(([story,owned])=>{if(alive)setCtx({story,owned});});
    void read(); window.addEventListener('mh-beat-quest-story', read);
    return ()=>{alive=false;window.removeEventListener('mh-beat-quest-story',read);};
  },[open]);
  return ctx;
};
// 隊員の絵の枠。どの子も同じ形の顔(本編の顔アイコンと同じ切り取り)。育てたマスモンから連れてきた子は染めた色のまま(2026-12-13)
const BeatQuestMemberArt = ({ m, color }) => <span className="mhbq-art" style={{ borderColor: color }}><BeatQuestFace m={m} size={44} /></span>;
// 選ぶ窓の1枚(どの札も 絵・名前・Lv と属性 の3行)
// 隊員の強さの1行(攻撃・防御・体力・素早さ・12/14 案A)。編成の札(入口まとめ・ビートクエストの画面・選ぶ窓)はどれもこの順・この形で出す(ui-rules §8)
const BEAT_QUEST_STAT_ROW_STYLE = Object.freeze({ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', columnGap: 4, rowGap: 1, width: '100%', maxWidth: 120, textAlign: 'center', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' });
const BEAT_QUEST_STAT_KEY_STYLE = Object.freeze({ display: 'block', fontStyle: 'normal', fontSize: 10, fontWeight: 700, lineHeight: 1.2, color: '#94a3b8' });
const BEAT_QUEST_STAT_NUM_STYLE = Object.freeze({ display: 'block', fontSize: 11, fontStyle: 'normal', fontWeight: 900, lineHeight: 1.3, color: '#e2e8f0' });
const beatQuestStatsAtLv = (spId, lv) => { const sp = beatQuestSpeciesOf(spId) || BEAT_QUEST_SPECIES.Mocchi; return beatQuestStatsAt(sp.id, lv); };
// 入口に出す能力: 戦いに出る隊の、戦いが始まる時の数(装備と、武器で戦う時の Lv の伸びも入る)Map(隊員 → { atk, def, hp, spd })。計算できない時は空(育ちだけの数を出す)
const beatQuestHubStats = (q, equip) => {
  try { const field = beatQuestFieldParty(q.party, q.starter), team = beatQuestForceTeam(field, equip); return new Map(field.members.map((m, i) => [m, { atk: team[i].atk, def: team[i].def, hp: team[i].hpMax, spd: team[i].speed }])); } catch (e) { return new Map(); }
};
// 字の幅を取らないよう、項目名(10px)の下に数字(11px)を置く 2列×2段(攻撃・防御 / 体力・素早さ)。体力が4けたでも 320 幅の札に収まる
const BeatQuestStatRow = ({ s }) => (
  <span data-beat-quest-stats style={BEAT_QUEST_STAT_ROW_STYLE}>
    <span><i style={BEAT_QUEST_STAT_KEY_STYLE}>攻撃</i><em style={BEAT_QUEST_STAT_NUM_STYLE}>{s.atk}</em></span>
    <span data-beat-quest-def><i style={BEAT_QUEST_STAT_KEY_STYLE}>防御</i><em style={BEAT_QUEST_STAT_NUM_STYLE}>{s.def}</em></span>
    <span><i style={BEAT_QUEST_STAT_KEY_STYLE}>ライフ</i><em style={BEAT_QUEST_STAT_NUM_STYLE}>{s.hp}</em></span>
    <span data-beat-quest-spd><i style={BEAT_QUEST_STAT_KEY_STYLE}>素早さ</i><em style={BEAT_QUEST_STAT_NUM_STYLE}>{s.spd}</em></span>
  </span>
);
// 属性は字でなく共通のマーク(BeatQuestElementIcon・字は添えない)。部品の表は描くときに読む(並びの順で 39-beat-quest-battle.jsx より前に読まれても困らない)
const beatQuestPickElItems = () => [{ id: 'all', label: '全部' }, ...BEAT_QUEST_ELEMENT_ORDER.map((id) => ({ id, label: <BeatQuestElementIcon el={id} size={22} />, attrs: { 'data-beat-quest-pick-el-item': id } }))];
// 名簿の絵は表示する1ページの分だけ。並べ替えや確認では編成を保存しない。
const BeatQuestTavernList = ({st,ctx,slot,onSlot,weapon=null,onDone}) => {
  const pool=beatQuestTavernPool(st,ctx.owned);
  const [tab,setTab]=React.useState(()=>weapon && ![...pool.portraits.values()].some(m=>m.sp===weapon.sp&&!pool.active.has(beatQuestMemberKey(m)))?'main':'bench'),[needle,setNeedle]=React.useState(''),[el,setEl]=React.useState('all'),[order,setOrder]=React.useState('name'),[page,setPage]=React.useState(0),[detail,setDetail]=React.useState(''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
  const titleOf=m=>m.name||beatQuestMonName(m.sp);
  const bench=[...pool.portraits.values()].filter(m=>!pool.active.has(beatQuestMemberKey(m)));
  const applicants=ctx.owned.filter(m=>!pool.known.has(beatQuestMemberKey(m)));
  const roster=(tab==='bench'?bench:tab==='party'?st.party.members:applicants).map(pool.dressed).filter(m=>(!weapon || m.sp===weapon.sp) && (el==='all'||beatQuestElOf(m.sp)===el) && (titleOf(m)+' '+beatQuestMonName(m.sp)).includes(needle.trim()));
  const level=m=>beatQuestLevelOf(m.exp||0,beatQuestAwakeOf(st.party,beatQuestMemberKey(m))).lv;
  roster.sort((a,b)=>(order==='lv'?level(b)-level(a):0) || titleOf(a).localeCompare(titleOf(b),'ja') || beatQuestMemberKey(a).localeCompare(beatQuestMemberKey(b)));
  const pages=Math.max(1,Math.ceil(roster.length/12)), at=Math.min(page,pages-1);
  const chosen0=pool.portraits.get(detail)||pool.owns.get(detail), chosen=chosen0 && pool.dressed(chosen0);
  const reset=()=>{setPage(0);setDetail('');setError('');};
  const chooseSlot=i=>{onSlot(i);setError('');};
  const now=st.party.members[slot], expected=beatQuestMemberKey(now);
  const deny=!!chosen && (detail===expected || (!pool.known.has(detail) && pool.knownCount>=BEAT_QUEST_TAVERN_MAX));
  const equip=beatQuestEquipOf(st,true);
  const f=chosen && beatQuestMemberEquipFx(equip,detail,chosen.sp,level(chosen));
  const armRow=chosen && equip.arms ? beatQuestArmsOf(equip.armWield,equip.arms,detail,equip.armSlots) : [];
  const techniques=chosen && armRow.map((w)=>beatQuestArmName(w,chosen.sp)).concat(beatQuestLoadout(chosen.sp,level(chosen),st.party.techs?.[detail],beatQuestMemberWeaponTechs(equip,detail,chosen.sp,level(chosen))).map(t=>t.name).slice(0,equip.arms?2:undefined)).slice(0,BEAT_QUEST_TECH_MAX);
  const legacy=equip.common?.loadout?.quest?.[detail]||equip.loadout?.[detail]||{}, storyRow=equip.storyEquip?.members?.[detail];
  const armor=equip.storyEquip?{weapon:legacy.weapon,armor:storyRow?.armor,...Object.fromEntries((storyRow?.acc||[]).map((u,i)=>['acc'+i,u]))}:legacy, bag=equip.common?.gear||equip.gear;
  const gearNames=chosen ? [...armRow.map(beatQuestArmKindName),f.wpn&&beatQuestWeaponTierName(f.wpn),...f.subs.map(x=>beatQuestWeaponTierName(x.w)),...Object.entries(armor).filter(([k])=>!(k==='weapon'&&(f.wpn||equip.arms))).map(([,u])=>{const it=bag?.items?.find(x=>x.uid===u);return it && (it.from==='dungeon'?beatGearBaseOf(it)?.name:beatQuestItemName(it));})].filter(Boolean) : [];
  const submit=async()=>{if(!chosen||deny||busy) return;setBusy(true);const ok=await beatQuestTavernChoose(slot,detail,expected,weapon);setBusy(false);if(ok)onDone(chosen);else setError('入れ替えられませんでした。名簿と今の編成を確かめてください。');};
  const header=<div className="mhbq-tv-lanes" aria-label="編成中">
    {st.party.members.map((m,i)=><button key={beatQuestMemberKey(m)} type="button" aria-pressed={slot===i} onClick={()=>chooseSlot(i)}><BeatQuestFace m={m} size={36}/><span>{titleOf(m)}</span></button>)}
  </div>;
  return <div data-beat-quest-pick className="mhbq-tv" data-tavern-view={chosen?'detail':'list'}>
    <style>{`
      .mhbq-tv{color:var(--bqs-ink,#38271d);display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0}.mhbq-tv *{box-sizing:border-box}
      .mhbq-tv button,.mhbq-tv input,.mhbq-tv select{min-height:44px;font:inherit;color:#fff1d0;background:#3f372a;border:1px solid #8a7859;border-radius:4px;min-width:0}
      .mhbq-tv button[aria-pressed=true]{outline:2px solid #cfa35d;outline-offset:-2px}.mhbq-tv button:disabled{opacity:.56}
      .mhbq-tv-lanes,.mhbq-tv-tabs,.mhbq-tv-tools,.mhbq-tv-page{display:flex;gap:4px}.mhbq-tv-lanes button,.mhbq-tv-tabs button,.mhbq-tv-tools>*{flex:1 1 0;min-width:0}
      .mhbq-tv-lanes img{display:block;width:36px;height:36px;object-fit:contain;margin:0 auto}.mhbq-tv-results img{width:34px;height:34px;object-fit:contain}.mhbq-tv-detail img{width:54px;height:54px;object-fit:contain}.mhbq-tv-lanes span,.mhbq-tv-results b,.mhbq-tv-results small{display:block;overflow-wrap:anywhere;font-size:12px}.mhbq-tv-tabs button{font-size:12px}.mhbq-tv [data-beat-quest-tavern-confirm]{border:0;border-image:var(--bqs-green) 32 fill / 16px / 0 stretch}.mhbq-tv-tools :is(input,select){font-size:13px}.mhbq-tv-detail{font-size:15px}
      .mhbq-tv-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.mhbq-tv-results button{border:0;border-radius:0;border-bottom:1px solid var(--bqs-line);background:transparent;color:var(--bqs-ink);display:grid;grid-template-columns:36px minmax(0,1fr);align-items:center;text-align:left;gap:5px}.mhbq-tv p{margin:0;overflow-wrap:anywhere}.mhbq-tv-page{align-items:center;justify-content:center}.mhbq-tv-page button{padding:0 12px}.mhbq-tv-detail{display:grid;grid-template-columns:56px 1fr;align-items:center;gap:8px}
    `}</style>
    {header}
    {st.tavernBroken ? <p role="status">酒場の記録を読み込めませんでした。仲間は入れ替えていません。</p> : chosen ? <>
      <div className="mhbq-tv-detail"><BeatQuestFace m={chosen} size={54}/><b>{titleOf(chosen)}　Lv.{level(chosen)}</b></div>
      <p>技：{techniques.join('・') || 'なし'}</p><p>装備：{gearNames.join('・') || 'なし'}</p>
      <p>{pool.known.has(detail)?'入れ替える相手を上から選んでください。':`本編の強さは引き継ぎません。Lv.1からの仲間です。`}</p>
      {deny && detail!==expected?<p>控えが100体です。登録済みの仲間は入れ替えられます。</p>:null}
      <button type="button" data-beat-quest-tavern-confirm disabled={busy||deny} onClick={submit}>{titleOf(now)}と入れ替える</button>
      <button type="button" disabled={busy} onClick={()=>setDetail('')}>名簿へ</button>
    </> : <>
      <div className="mhbq-tv-tabs">{[['bench','控え '+pool.knownCount+'/100'],['main','本編のマスモン'],...(!weapon?[['party','編成中']]:[])].map(([k,v])=><button key={k} type="button" aria-pressed={tab===k} onClick={()=>{reset();setTab(k);}}>{v}</button>)}</div>
      <div className="mhbq-tv-tools"><input aria-label="名前で探す" placeholder="名前で探す" value={needle} onChange={e=>{setPage(0);setNeedle(e.target.value);}}/>
        <select aria-label="属性" value={el} onChange={e=>{setPage(0);setEl(e.target.value);}}><option value="all">全属性</option>{BEAT_QUEST_ELEMENT_ORDER.map(k=><option key={k} value={k}>{BEAT_QUEST_ELEMENTS[k]?.label||k}</option>)}</select>
        <select aria-label="並び順" value={order} onChange={e=>{setPage(0);setOrder(e.target.value);}}><option value="name">名前順</option><option value="lv">Lv順</option></select></div>
      <div className="mhbq-tv-results" data-beat-quest-tavern-list>{roster.slice(at*12,(at+1)*12).map(m=><button type="button" key={beatQuestMemberKey(m)} onClick={()=>{setError('');setDetail(beatQuestMemberKey(m));}}><BeatQuestFace m={m} size={34}/><span><b>{titleOf(m)}</b><small>Lv.{level(m)}</small></span></button>)}</div>
      {!roster.length?<p>{tab==='main'?'条件に合うマスモンがいません。本編で育てたマスモンをここから仲間にできます。':'条件に合う仲間はいません。'}</p>:null}
      {tab==='bench' && pool.unknownCount>0?<p>元の種族を確認できない控え：{pool.unknownCount}体。記録は残っています。</p>:null}
      {pages>1?<div className="mhbq-tv-page"><button type="button" disabled={!at} onClick={()=>setPage(at-1)}>前へ</button><span>{at+1}/{pages}</span><button type="button" disabled={at+1>=pages} onClick={()=>setPage(at+1)}>次へ</button></div>:null}
    </>}
    {error?<p role="status">{error}</p>:null}
  </div>;
};
// 体験版の酒場: 隊の3体の並び(左・中・右)の入れ替えだけ。上で1体を選び、下の相手を押すと入れ替わる
const BeatQuestTavernOrder = ({st,slot,onSlot}) => {
  const [busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
  const list=st.party.members,nameOf=m=>st.party.look?.[beatQuestMemberKey(m)]?.name||m.name||beatQuestMonName(m.sp),at=['左','中','右'];
  const swap=async(i)=>{if(busy)return;setBusy(true);setError('');const ok=await beatQuestTavernChoose(slot,beatQuestMemberKey(list[i]),beatQuestMemberKey(list[slot]));setBusy(false);if(ok)onSlot(i);else setError('入れ替えられませんでした。もう一度お試しください。');};
  return <div data-beat-quest-pick data-beat-quest-tavern-order className="mhbq-to"><style>{`
    .mhbq-to{color:var(--bqs-ink,#38271d);display:grid;gap:8px}.mhbq-to p{margin:0;font-size:13px;font-weight:700;line-height:1.5}
    .mhbq-to .row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    .mhbq-to button{min-width:0;min-height:44px;padding:6px 4px;font:inherit;color:#fff1d0;background:#3f372a;border:1px solid #8a7859;border-radius:8px;box-shadow:0 2px 0 #241d13;text-align:center}
    .mhbq-to button:active{transform:translateY(2px);box-shadow:none}.mhbq-to button[aria-pressed=true]{outline:2px solid #fde047;outline-offset:-2px}
    .mhbq-to button img{display:block;width:56px;height:56px;object-fit:contain;margin:0 auto}
    .mhbq-to small{display:block;font-size:11px;font-weight:700}.mhbq-to b{display:block;font-size:13px;line-height:1.35;overflow-wrap:anywhere}`}</style>
    <p>場所を替えるモンスターを選んでください</p>
    <div className="row">{list.map((m,i)=><button key={beatQuestMemberKey(m)} type="button" data-beat-quest-order-slot={i} aria-pressed={slot===i} disabled={busy} onClick={()=>{setError('');onSlot(i);}}><small>{at[i]}</small><BeatQuestFace m={m} size={56}/><b>{nameOf(m)}</b><small>Lv.{beatQuestLevelOf(m.exp||0,m.aw).lv}</small></button>)}</div>
    <div className="row" style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>{list.map((m,i)=>i===slot?null:<PlateButton thin key={i} data-beat-quest-order-to={i} disabled={busy} onClick={()=>void swap(i)}>{at[i]}と入れ替える</PlateButton>)}</div>
    {error?<p role="status">{error}</p>:null}
  </div>;
};
const BeatQuestPickSheet = ({slot, party, st, onClose, lookOnly=false, weapon=null, onDone=onClose}) => {
  const ctx=useBeatQuestTavern(true),[lane,setLane]=React.useState(slot);
  const open=!lookOnly&&beatQuestTavernOpen(ctx.story,st.starter);
  const cur=party.members[lane],curKey=beatQuestMemberKey(cur);
  return <ModalSheet title={weapon?`${beatQuestMonName(weapon.sp)}を仲間に`:open?'酒場':(cur.name||beatQuestMonName(cur.sp))} onClose={onClose} dataProps={{'data-bq-adventure-sheet':'pick'}}>
    <style>{BEAT_QUEST_ADVENTURE_SHEET_CSS+`
      [data-bq-adventure-sheet="pick"] .mhbq-look-row{display:flex;align-items:center;min-width:0}
      [data-bq-adventure-sheet="pick"] .mhbq-look-row b{flex:1 1 auto;min-width:0;color:#38271d;overflow-wrap:anywhere}
      [data-bq-adventure-sheet="pick"] .mhbq-look-row img{flex:0 0 40px;width:40px;height:40px;object-fit:contain}
      @container bqSheet (min-width:540px) and (max-height:480px){
        [data-bq-adventure-sheet="pick"] .mh-msheet-box:has(.mhbq-tv){max-width:700px}
        [data-bq-adventure-sheet="pick"] .mhbq-tv[data-tavern-view="list"]{grid-template-columns:minmax(190px,.78fr) minmax(0,1.22fr);grid-template-rows:auto auto auto 1fr;align-items:start}
        .mhbq-tv-lanes{grid-column:1;grid-row:1}.mhbq-tv-tabs{grid-column:1;grid-row:2}.mhbq-tv-tools{grid-column:1;grid-row:3;flex-wrap:wrap}.mhbq-tv-tools input{flex:1 0 100%}.mhbq-tv-results{grid-column:2;grid-row:1 / span 4}.mhbq-tv-page,.mhbq-tv[data-tavern-view="list"] p{grid-column:2}
      }`}</style>
    {!weapon&&cur?<div data-beat-quest-look-row className="mhbq-look-row">
      {!open ? <BeatQuestFace m={cur} size={44}/>:null}<b>{cur.name||beatQuestMonName(cur.sp)}</b>
      {['name','dye'].map(k=><button key={k} type="button" data-beat-quest-look-open={k} onClick={()=>{onClose();beatQuestLookAsk({key:curKey,steps:[k]});}}>{k==='name'?'名前':'染める'}</button>)}
    </div>:null}
    {open&&beatQuestTrialForm()?<BeatQuestTavernOrder st={st} slot={lane} onSlot={setLane}/>:open?<BeatQuestTavernList st={st} ctx={ctx} slot={lane} onSlot={setLane} weapon={weapon} onDone={onDone}/>:
      <p {...(lookOnly?{}:{'data-beat-quest-pick':''})} className="mhbq-pick-h">第3話をクリアすると、酒場で仲間を入れ替えられます。</p>}
  </ModalSheet>;
};
// 記録の字が使えず、はじめからになった時の知らせ(入口と戦いの外で出す)
const BeatQuestResetScreen = ({ onBack, reset }) => (
  <div data-mh-screen data-beat-quest-reset className={SCREEN_SHELL_CLASS}>
    <ScreenHead title="ビートクエスト" onBack={onBack} backLabel="戻る" right={beatQuestTurnButton()} />
    <div role="alert" style={{ padding: '20px 16px', textAlign: 'center', color: '#fff0d0', fontSize: 15, fontWeight: 700, lineHeight: 1.7, lineBreak: 'strict', wordBreak: 'auto-phrase' }}>
      <p>{reset.names.join('・')}の記録を読めませんでした。</p>
      <p>読めなかった分は、はじめからになります。{reset.kept ? '元の記録の控えは、この端末に残しています。' : ''}</p>
      <PlateButton data-beat-quest-reset-go style={{ marginTop: 14 }} onClick={() => BEAT_QUEST_STORE.resetSeen()}>冒険へ進む</PlateButton>
    </div>
  </div>
);
const BeatQuestTavernRecoveryScreen = ({onBack,readState}) => {
  const [busy,setBusy]=React.useState(false);
  return <div data-mh-screen data-beat-quest-tavern-recovery className={SCREEN_SHELL_CLASS}>
    <ScreenHead title="ビートクエスト" onBack={onBack} backLabel="戻る" right={beatQuestTurnButton()} />
    <div style={{padding:'20px 16px',textAlign:'center',color:'#fff0d0'}}>
      <p role="status">{readState==='reading'?'記録を読み込んでいます':readState==='failed'?'冒険の記録を読み込めませんでした。':'酒場の入れ替えの記録を確認できません。確認できるまで冒険を止めています。'}</p>
      {readState!=='reading' ? <PlateButton data-beat-quest-tavern-retry disabled={busy} onClick={async()=>{setBusy(true);try { await BEAT_QUEST_STORE.load(); } finally { setBusy(false); }}}>記録を読み直す</PlateButton> : null}
    </div>
  </div>;
};
const BEAT_QUEST_TRIAL_END_CSS = `
.mhbq-trial-end{padding:8px 12px;background:#e9d7b0 url(images/ui/beat-quest-battle/battle-party-cloth.png) center/cover;border-block:1px solid #9b7e54;color:#302215;line-break:strict;word-break:auto-phrase}
.mhbq-trial-end.mhbq-trial-end b{display:block;font-size:16px;font-weight:900;line-height:1.3}.mhbq-trial-end.mhbq-trial-end p{margin:0;font-size:13px;font-weight:700;line-height:1.5}.mhbq-trial-end.mhbq-trial-end small{display:block;margin-top:4px;font-size:11px;font-weight:700;line-height:1.5}
.mhbq-trial-end.map{margin:0 0 6px;padding:0 0 6px;background:none;border-top:0}.mhbq-map-card .mhbq-trial-end.map p{font-size:13px;line-height:1.5}
/* 横の地図の札: 終わりの文と「アビリティを選ぶ」が両方出ても、下のボタンが切れない高さにする。低い横では文を出さない(同じ文が入口にある) */
.mhbq-wide.mhbq-map .mhbq-map-card .mhbq-trial-end.map{margin:0;padding:0 0 3px;font-size:11px;line-height:1.35}
.mhbq-wide.mhbq-map .mhbq-map-card .mhbq-trial-end.map :is(b,p){display:inline;font-size:inherit;line-height:inherit}
.mhbq-wide.mhbq-map .mhbq-map-card .mhbq-trial-end.map b{margin-right:4px}
.mhbq-wide.mhbq-map .mhbq-map-card:has(.mhbq-trial-end){gap:6px;padding-block:8px}
.mhbq-wide.mhbq-map .mhbq-map-card:has(.mhbq-trial-end) .row{row-gap:2px}
.mhbq-wide.mhbq-map .mhbq-map-card:has(.mhbq-trial-end) .row>.face{width:44px;height:44px}
@media (orientation:landscape) and (max-height:380px){.mhbq-wide.mhbq-map .mhbq-map-card:has(.mhbq-trial-end){gap:2px;padding-block:3px}.mhbq-wide.mhbq-map .mhbq-map-card .mhbq-trial-end.map{line-height:1.25;padding-bottom:2px}.mhbq-wide.mhbq-map .mhbq-map-card:has(.mhbq-trial-end) .row>.face{width:36px;height:36px}}
@media (orientation:landscape) and (max-height:345px){.mhbq-wide.mhbq-map .mhbq-map-card .mhbq-trial-end.map{display:none}}
.mhbh-wide .mhbh:has(.mhbq-trial-end){grid-template-rows:auto auto auto minmax(0,1fr)}.mhbh-wide .mhbh:has(.mhbq-trial-end) .mhbh-stage{grid-row:1 / span 4}
/* 横: 知らせの札で右の列が長くなっても、3体の絵と名札は画面の高さに収めて、送っても上に残す */
.mhbh-wide .mhbh:has(.mhbq-trial-end) .mhbh-stage{position:sticky;top:0;align-self:start;height:calc(var(--mh-vh) - 96px);max-height:calc(var(--mh-vh) - 96px)}
@media (orientation:landscape) and (max-height:345px),(orientation:portrait) and (max-width:345px){.mhbh-wide .mhbq-trial-end:not(.map){padding:4px 10px}.mhbh-wide .mhbq-trial-end.mhbq-trial-end:not(.map) b{font-size:14px}.mhbh-wide .mhbq-trial-end.mhbq-trial-end:not(.map) p{font-size:12px;line-height:1.35}.mhbh-wide .mhbq-trial-end.mhbq-trial-end:not(.map) small{margin-top:1px;font-size:10px;line-height:1.35}}
/* 横の低い画面: 知らせの札と「物語」を詰めて、「酒場」「装備工房」を送らずに全部見せる。次の札は頭だけ見えるので、送れる事も分かる */
@media (orientation:landscape) and (max-height:345px),(orientation:portrait) and (max-width:345px){[data-rhythm-hub].mhbh-wide .mhbh:has(.mhbq-trial-end){row-gap:6px}.mhbh-wide .mhbq-trial-end.mhbq-trial-end:not(.map) :is(p,small){font-size:10.5px;line-height:1.3;letter-spacing:-.03em}.mhbh-wide .mhbq-trial-end.mhbq-trial-end:not(.map) small{font-size:10px}[data-rhythm-hub].mhbh-wide .mhbh:has(.mhbq-trial-end) .mhbh-go.mhg-plate{min-height:44px;padding-block:2px}[data-rhythm-hub].mhbh-wide .mhbh:has(.mhbq-trial-end) .mhbh-utility.mhp-tile{min-height:46px;padding-block:1px}[data-rhythm-hub].mhbh-wide .mhbh:has(.mhbq-trial-end) .mhbh-utility .mhp-tile-pic{height:42px}}
/* 縦の低い画面: 知らせの札を足しても、3体の絵の高さを残す(下の札は送って見る) */
@media (orientation:portrait) and (max-height:600px){.mhbh:not(.mhbh-wide .mhbh):has(.mhbq-trial-end) .mhbh-stage{flex:0 0 268px;min-height:268px}[data-rhythm-hub]:not(.mhbh-wide) .mhbq-trial-end{padding:6px 10px}[data-rhythm-hub]:not(.mhbh-wide) .mhbq-trial-end small{margin-top:2px;line-height:1.4}.mhbq-map:not(.mhbq-wide) .mhbq-map-card:has(.mhbq-trial-end){gap:4px;padding:6px 12px}.mhbq-map:not(.mhbq-wide) .mhbq-trial-end.map{margin:0;padding:0 0 3px}.mhbq-map:not(.mhbq-wide) .mhbq-trial-end.map b{font-size:13px}}
/* 幅が700までの横: 「クエストバトル」まで送らずに見せる */
@media (orientation:landscape) and (max-width:700px),(orientation:portrait) and (max-height:700px){.mhbq-wide.mhbq-map .mhbq-map-card:has(.mhbq-trial-end){gap:5px;padding:5px 10px}.mhbq-wide.mhbq-map .mhbq-trial-end.map{margin:0;padding:0 0 3px}.mhbq-wide.mhbq-map .mhbq-trial-end.map b{font-size:13px}.mhbq-wide.mhbq-map .mhbq-map-card .mhbq-trial-end.map p{font-size:11px;line-height:1.35}}
`;
// 体験版の終わりの知らせ。文は BEAT_QUEST_TRIAL_END の1か所。入口は全部・地図の札は場所が狭いので引き継ぎの文を除く
const BeatQuestTrialEnd = ({ map = false }) => (
  <div className={`mhbq-trial-end${map ? ' map' : ''}`} {...(map ? { 'data-beat-quest-map-continue': '' } : {})} data-beat-quest-trial-end>
    <style>{BEAT_QUEST_TRIAL_END_CSS}</style><b>{BEAT_QUEST_TRIAL_END.title}</b><p>{BEAT_QUEST_TRIAL_END.text}</p>{map ? null : <small>{BEAT_QUEST_TRIAL_END.carry}</small>}
  </div>
);
// ── 入口まとめの画面(戦いの舞台に連れていく3体・主役のボタン・マスモンと装備・ダンジョンと無限回廊の絵の札) ──
const RhythmBeatHubScreen = ({ onBack, onQuest, onDungeon, onEndless, onOptions = null }) => {
  const wide = useBeatQuestWide();
  const st = typeof useRhythmDungeonStore === 'function' ? useRhythmDungeonStore() : null;
  const week = typeof rhythmDungeonWeekKey === 'function' ? rhythmDungeonWeekKey(Date.now()) : beatQuestWeekKey();
  const left = st && typeof rhythmDungeonLeft === 'function' && typeof RHYTHM_DUNGEON_TIER_IDS !== 'undefined' ? RHYTHM_DUNGEON_TIER_IDS.reduce((n, id) => n + rhythmDungeonLeft(st.daily, id), 0) : null;
  const e = st && st.best ? st.best.endless : null; const depth = e && e.week === week ? e.weekDepth : 0;
  // 今週のボスはターン制のボス(ビートクエストの画面と同じ物)。弱点は相性の表から出す(ボスの属性に得意を取れる属性・§13-4)
  const tboss = typeof beatQuestTurnWeeklyBoss === 'function' ? beatQuestTurnWeeklyBoss() : null;
  const boss = tboss ? { id: tboss.id, name: tboss.name, songId: tboss.songId, img: (ALL_PLAYER_MONSTERS[tboss.sp] || {}).imgUrl || '', weak: beatQuestElWeak(beatQuestElOf(tboss.sp))[0] || '' } : beatQuestWeeklyBoss();
  const weak = BEAT_QUEST_ELEMENTS[boss.weak];
  const song = beatQuestSongOf(boss);
  const q = useBeatQuestStore(true), trial = beatQuestTrialForm(); // 体験版は、今週のボスの札と今週の最大を出さない
  const [pickSlot, setPickSlot] = React.useState(null);
  const hubGear = beatQuestEquipOf(q, true); // 3体に持たせる武器
  const hubStats = beatQuestHubStats(q, hubGear); // 戦いが始まる時の能力(装備の画面・総合力と同じ数)
  const hubArmed = typeof BEAT_QUEST_WIELD === 'object' && q.party.members.some((m) => BEAT_QUEST_WIELD.dress(m, hubGear) !== m);
  const hubLocked = beatQuestStarterLocked(q.starter), hubField = new Set(beatQuestFieldParty(q.party, q.starter).members);
  // 物語の進み具合(主役のボタンに「いまの話」を出す)。読めないときは話を出さない
  //   undefined … 読んでいる途中(初めての人の流れを決めるまで入口を描かない) / null … 読めなかった(入口をそのまま出す)
  const [story, setStory] = React.useState(undefined);
  React.useEffect(() => { let alive = true; void beatQuestStoryLoad().then((v) => { if (alive) setStory(v); }); return () => { alive = false; }; }, []);
  // 入口が開いたときの一言(初めての人の流れの終わり・1回だけ。遊び方の案内と同じ印の seen に 'hub-open')
  const [tut, setTut] = React.useState(null);
  React.useEffect(() => { let alive = true; void beatQuestTutorialLoad().then((v) => { if (alive) setTut(v); }); return () => { alive = false; }; }, []);
  // いま進めている章の、まだクリアしていない開いた話(通し番号・第1章を終えたら第2章。2026-12-13 第2章)
  const chAt = story ? beatQuestStoryChapterAt(beatQuestStoryCurrentChapter(story)) : null;
  const nowNo = story && chAt ? (chAt.ch.episodes.map((x) => chAt.base + x.no).find((no) => !story.cleared.includes(no) && beatQuestStoryOpenNo(story, no)) || null) : null;
  const nowEp = nowNo ? beatQuestStoryEpisode(nowNo) : null;
  // 体験版で章を全部クリアして、次の章が閉じているときは「第○章につづく」
  const hubNext = story && chAt && !nowNo && chAt.ch.episodes.every((x) => story.cleared.includes(chAt.base + x.no)) ? beatQuestStoryNextClosed(chAt.ch.chapter) : null;
  // 物語(地図)か今週のボス(クエストの画面)へ。どちらもクエストの画面の中にある
  // 装備へ行くときは、画面が替わる前に曲の場面を「入口の曲のまま」にしておく(一瞬クエストの曲が鳴らないように)
  const go = (at) => { BEAT_QUEST_OPEN_AT.v = at; if (at === 'gear' && !beatQuestNoGear()) beatQuestSetBgmScene('gear'); onQuest(); };
  // 初めての人の流れ(社長 12/15「ビートクエストを押したらそこでストーリーが始まってチュートリアルが普通じゃない？」「ある程度落ち着いたらホームで自由に」)。
  //   第1話をクリアするまでは入口を出さず、押すたびに第1話へ(相棒選び・案内つきの最初の戦い)。途中で戻ったらモード選びへ戻す
  const first = beatQuestFirstFlow(story);
  React.useEffect(() => {
    if (!first || q.entryRead !== 'ready' || q.tavernPending || q.reset) return;
    if (BEAT_QUEST_FIRST_LEFT.v) { BEAT_QUEST_FIRST_LEFT.v = false; onBack(); } else go('first');
  }, [first,q.entryRead,q.tavernPending,!!q.reset]);
  const hubIntro = !!(story && tut && story.cleared.includes(1) && !story.cleared.includes(3) && !tut.seen.includes('hub-open'));
  const land = beatQuestMapOf(chAt ? chAt.ch.chapter : 1).pic;
  const partyCrest = <img src="images/ui/beat-quest-hub/hub-party-crest.webp" alt="" draggable={false} />;
  const gearCrest = <img src="images/ui/beat-quest-hub/hub-gear-crest.webp" alt="" draggable={false} />;
  const closeIntro = () => { void beatQuestTutorialMark('hub-open'); setTut((t) => (t ? { ...t, seen: [...t.seen, 'hub-open'] } : t)); };
  if (q.entryRead === 'reading') return <BeatQuestTavernRecoveryScreen onBack={onBack} readState="reading" />;
  if (q.tavernPending) return <BeatQuestTavernRecoveryScreen onBack={onBack} />;
  if (q.entryRead === 'failed') return <BeatQuestTavernRecoveryScreen onBack={onBack} readState="failed" />;
  if (q.reset) return <BeatQuestResetScreen onBack={onBack} reset={q.reset} />;
  if (story === undefined || first) return <div data-mh-screen data-rhythm-hub-wait className={SCREEN_SHELL_CLASS} style={{ background: '#0b0820' }} />;
  return (
    <div data-mh-screen data-rhythm-hub data-beat-quest-wide={wide ? '1' : '0'} className={`${SCREEN_SHELL_CLASS}${wide ? ' mhbh-wide' : ''}`}>
      <ScreenHead title="ビートクエスト" onBack={onBack} backLabel="戻る" right={beatQuestHeadRight(<><BeatQuestGuideAgain />{onOptions ? <BeatQuestOptionsButton onOpen={onOptions} /> : null}</>)} />
      <style>{BEAT_QUEST_CSS}{BEAT_HUB_CSS}{BEAT_QUEST_TRAVEL_CSS}</style>
      <div className="mhbh overflow-y-auto">
        {/* いま旅している章の風景と連れていく3体。押すと入れ替え、右上の曲の札は今週のボスへ。 */}
        <div data-rhythm-hub-stage className="mhbh-stage">
          <img className="camp-land" src={typeof mhSmallArt === 'function' ? mhSmallArt(land) : land} alt="" draggable={false} />
          <BeatQuestTravelLanes colors={beatQuestPartyColors(q.party)} />
          <div className="mhbh-title"><img className="logo" src={BEAT_QUEST_LOGO_ART} alt="ビートクエスト" draggable={false} />{beatQuestTrialOn() ? <em className="trial" data-beat-quest-trial-badge>体験版</em> : null}{trial ? null : <small>今週の最大 {q.best.best.toLocaleString()}</small>}</div>
          {trial ? null : <button type="button" data-rhythm-hub-boss className="mhbh-boss" onClick={() => go('boss')}>
            <img src={(song && song.artwork) || boss.img} alt="" draggable={false} />
            <span><small>今週のボスの曲</small><b>{boss.name}</b><em>{song ? song.displayName : ''}</em>{weak ? <i style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#1e1a36', color: '#e2e8f0' }}>弱点<BeatQuestElementIcon el={boss.weak} size={14} /></i> : null}</span>
          </button>}
          <div data-rhythm-hub-party className={`mhbh-party${hubArmed ? ' armed' : ''}`}>
            {q.party.members.map((m, i) => {
              // 3体そろうまで(最初の相棒・12/14)は、まだ入っていない仲間を出さず、入れ替えも開かない
              if (!hubField.has(m)) return null;
              const lv = beatQuestLevelOf(m.exp, m.aw), ms = beatQuestMemberStats(m), el = BEAT_QUEST_ELEMENTS[ms.el];
              return (
                <button key={i} type="button" data-rhythm-hub-slot={i} data-tail={m.sp === 'Tiger' ? '' : undefined} className={`mhbh-mem${i === 1 ? ' mid' : ''}`} onClick={() => setPickSlot(i)}>
                  <span className="sh" aria-hidden="true" style={{ background: el.color }} />
                  <BeatQuestBody m={typeof BEAT_QUEST_WIELD === 'object' ? BEAT_QUEST_WIELD.dress(m, hubGear) : m} size={300} className="art" />
                  <span className="plate"><b {...beatQuestNmFit(m.name || beatQuestMonName(m.sp))}>{m.name || beatQuestMonName(m.sp)}</b><small style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Lv.{lv.lv}<BeatQuestElementIcon el={ms.el} size={20} /></small><BeatQuestStatRow s={hubStats.get(m) || ms} /></span>
                </button>
              );
            })}
          </div>
        </div>
        {/* 物語(いちばん大きい札・金のふち・いまの話)と今週のボス(名前・週替わりまでの日数)を同じ並びに */}
        {trial && hubNext ? <BeatQuestTrialEnd /> : null}
        <div className={`mhbh-main${trial ? ' solo' : ''}`}>
          <PlateButton data-rhythm-hub-story className="mhbh-go" onClick={() => go('map')}><span className="mhbh-go-t"><b>物語 ▶︎</b>{nowEp ? <small><span className="mhbh-go-no">第{nowEp.no}話 </span><span className="mhbh-go-name">{nowEp.title}</span></small> : hubNext ? <small data-rhythm-hub-story-continue>{trial ? 'クリアした話をもう一度' : `第${hubNext}章につづく`}</small> : null}</span></PlateButton>
          {trial ? null : <button type="button" data-rhythm-hub-quest data-rhythm-hub-boss-tile className="mhbh-bosstile" onClick={() => go('boss')}>
            <img src={boss.img} alt="" draggable={false} />
            <span><small>今週のボス</small><b>{boss.name}</b><em>あと{beatQuestWeekDaysLeft()}日</em></span>
          </button>}
        </div>
        <PlaceRow cols={2}>
          <PlaceTile data-rhythm-hub-masmon tone="wood" shape="small" className="mhbh-utility" disabled={!beatQuestTavernOpen(story,q.starter)} onClick={() => { if (beatQuestTavernOpen(story,q.starter)) setPickSlot(0); }} pic={partyCrest} label="酒場" />
          {/* 装備(GAPS 10): 装備を出す形なら押せる。装備なしの体験版の印(BEAT_QUEST_TRIAL_NO_GEAR)のあいだだけ準備中 */}
          {beatQuestNoGear() || !story?.cleared.includes(1) || typeof BeatQuestGearScreen !== 'function'
            ? <PlaceTile data-rhythm-hub-gear tone="wood" shape="small" disabled className="mhbh-utility is-soon" pic={gearCrest} label="装備工房" />
            : <PlaceTile data-rhythm-hub-gear tone="wood" shape="small" className="mhbh-utility" onClick={() => go('gear')} pic={beatQuestLabMode(story) ? <BeatQuestLabCrest /> : gearCrest} label={<>{beatQuestLabHome(story)}<BeatQuestPerkBadge n={beatQuestPerkWaitingAll(q)} className="at" /></>} />}
        </PlaceRow>
        <div className="mhbh-pics">
          {/* 下の2枚は新しい遊び(ビートアタック・マスモン3体で潜る無限回廊)だけ。旧ダンジョンへは飛ばさない(追記52・53)。作るまでは準備中 */}
          <button type="button" data-rhythm-hub-dungeon className="mhbh-pic dg is-soon" disabled>
            <img src={BEAT_HUB_DUNGEON_PIC} alt="" draggable={false} />
            <span className="lb"><b>ビートアタック</b><small>準備中</small></span>
          </button>
          <button type="button" data-rhythm-hub-endless className="mhbh-pic en is-soon" disabled>
            <img src={BEAT_HUB_ENDLESS_PIC} alt="" draggable={false} />
            <span className="lb"><b>無限回廊</b><small>準備中</small></span>
          </button>
        </div>
      </div>
      {pickSlot !== null ? <BeatQuestPickSheet slot={pickSlot} party={q.party} st={q} lookOnly={hubLocked} onClose={() => setPickSlot(null)} /> : null}
      <BeatQuestLookHost />
      {hubIntro ? (
        <div data-rhythm-hub-intro className="mhbh-intro" role="dialog" aria-label="ビートクエストの入口">
          <div className="box">
            <div className="hd"><img src="images/story-guests/takt_face.webp" alt="" draggable={false} /><b>タクト</b></div>
            <p>ここがビートクエストの入口です。</p>
            <p>次の話に進むなら「物語」へ。装備を変えたいときは「{beatQuestLabHome(story)}」へ。</p>
            {!beatQuestNoGear() && (q.gear.items.length > 0 || q.weapons?.items?.length > 0)
              ? <PlateButton data-rhythm-hub-intro-equip onClick={() => { closeIntro(); go('gear'); }}>{beatQuestLabHome(story)}へ</PlateButton> : null}
            <PlateButton data-rhythm-hub-intro-ok onClick={closeIntro}>分かった</PlateButton>
          </div>
        </div>
      ) : null}
    </div>
  );
};
// 初めての人の流れ(第1話をクリアするまで)。読めていない・読めなかったときは流さない(入口をそのまま出す・今の人を巻き戻さない)
const beatQuestFirstFlow = (story) => !!story && Array.isArray(story.cleared) && !story.cleared.includes(1);
// 初めての人の流れの途中でクエストの画面から戻ったか(入口へ戻ってきたら、入口を出さずにモード選びへ戻す)
const BEAT_QUEST_FIRST_LEFT = { v: false };

// ── ビートクエストの画面 ──
// ── 遠征の結果の画面(r1213-005 追記・社長「結果画面も演出しょぼいから強化して」・総点検 AUDIT.md #2) ──
// 遠征が終わったら(勝ち・負け・時間切れ)、戦いの画面の代わりにこの画面を出す。お祝いの場面の作り方(ui-rules §11)に沿う:
//   濃い帯の題 → 3体の全身(染めを反映・勝ちは跳ねる/負けはうなだれる)→ 見せ場の札1つ(数が数え上がる升)→ 経験値のバー → 落とし物の札が1枚ずつめくれる → 次の行き先
// 演出量の設定に関係なく強い形で出す(モンヒロビートの結果と同じ・台帳 r1119-156 追記)。動きは CSS と数え上げ(requestAnimationFrame)だけで、canvas は使わない。
// 閉じたら戦いの状態ごと手放す(beatQuestTurnClose)。物語の遠征は、閉じたときに終わりのお話を流す
const useBeatQuestCountUp = (to, ms = 900, delay = 0) => {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    let raf = 0; const t0 = performance.now() + delay;
    const step = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / ms)); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return v;
};
const BeatQuestCountCell = ({ label, to, delay, unit = '' }) => {
  const v = useBeatQuestCountUp(to, 900, delay);
  return <div><small>{label}</small><b>{v.toLocaleString()}{unit}</b></div>;
};
// 経験値のバー(前の Lv の位置から、今の位置まで伸びる。Lv が上がったら判子)
const BeatQuestExpRow = ({ m, gained, delay }) => {
  const before = beatQuestLevelOf(Math.max(0, m.exp - gained), m.aw), after = beatQuestLevelOf(m.exp, m.aw);
  const pct = (lv) => (lv.need ? Math.round((lv.into / lv.need) * 100) : 100);
  const up = after.lv > before.lv;
  const [go, setGo] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setGo(true), delay); return () => clearTimeout(t); }, [delay]);
  return (
    <div className="exp" data-beat-quest-result-exp>
      <BeatQuestFace m={m} size={44} />
      <span className="nm">{m.name || beatQuestMonName(m.sp)}</span>
      <span className="lv">Lv.{after.lv}</span>
      <span className="bar"><i style={{ width: `${go ? (up ? 100 : pct(after)) : pct(before)}%` }} /></span>
      {up ? <em className={`up${go ? ' on' : ''}`}>Lv UP</em> : <em className="up none" aria-hidden="true">Lv UP</em>}
    </div>
  );
};
// 落とし物の札と窓は、同じ品・名前・レア度・元絵を読む。刻印など、受け取ってから決まる物は出さない。
const beatQuestResultDropInfo = (baseId, armor = null, fresh = false) => {
  const w = !BEAT_QUEST_GEAR_BY_ID[baseId] && typeof beatQuestWeaponFromDrop === 'function' ? beatQuestWeaponFromDrop(baseId) : null;
  const original = BEAT_QUEST_GEAR_BY_ID[baseId] || (w ? { rarity: w.rarity, name: beatQuestWeaponTierName(w), gain: fresh ? '初めての武器' : beatQuestWeaponSubName(w) } : null);
  if (!original) return null;
  const a = armor && armor.base === baseId && typeof beatQuestArmorProfileOf === 'function' ? beatQuestArmorProfileOf(baseId, armor.armorTier) : null;
  const item = w ? null : { base: baseId, from: 'quest', rarity: a ? armor.rarity : original.rarity, ...(a ? { armorTier: armor.armorTier } : {}), plus: 0, star: 1 };
  const fx = w ? beatQuestWeaponFx(w) : beatQuestItemFx(item);
  const flatText = a ? [['atkFlat', '攻撃'], ['hpFlat', 'ライフ'], ['defFlat', '防御']].filter(([k]) => fx[k] > 0).map(([k, l]) => l + '+' + fx[k]).join('・') : '';
  const base = a ? { ...original, rarity: armor.rarity, name: a.name, gain: original.chapter ? flatText : original.gain || flatText } : original;
  const rarity = BEAT_QUEST_RARITY_BY_ID[base.rarity] || BEAT_QUEST_RARITIES[0];
  return { baseId, base, original, rarity, w, item, fx, artRank: a ? armor.armorTier : 0 };
};
const BeatQuestResultDropArt = ({ info }) => info.w ? <BeatQuestWeaponArt w={info.w} /> : <BeatQuestItemArt baseId={info.baseId} rank={info.artRank} />;
// 落とし物の札は内側の絵だけめくる。結果の画面で拾った札は初めから表。取得前は札を押すと詳しい窓だけ開く。
const BeatQuestDropFlip = ({ baseId, i, armor = null, taken = false, fresh = false, shown = false, onPick }) => {
  const info = beatQuestResultDropInfo(baseId, armor, fresh);
  if (!info) return null;
  const { base, rarity } = info;
  return (
    <button type="button" data-beat-quest-result-drop={baseId} data-rarity={base.rarity} disabled={taken || !onPick} aria-haspopup={onPick ? 'dialog' : undefined}
      className={['flip', taken && 'taken', shown && 'shown'].filter(Boolean).join(' ')} style={{ '--d': (900 + i * 380) + 'ms' }} onClick={onPick}>
      <span className="in">
        <span className="back" aria-hidden="true" />
        <span className="face">
          <i>{rarity.name}</i>
          <span className="pic" aria-hidden="true"><BeatQuestResultDropArt info={info} /></span>
          <b style={JA_WRAP_STYLE}>{beatQuestFoeNameWrap(base.name)}</b><small>{String(base.gain || '').replace(/体力/g, 'ライフ')}</small>{taken ? <em>入手</em> : null}
        </span>
      </span>
    </button>
  );
};
// 物語・修行では、アクセサリーが入っている枠は装備の元の種類とは別。比較の最初は同シリーズ、空き、1番の順。
const beatQuestResultAccIndex = (equip, member, item) => {
  if (!member || !equip.storyEquip) return 0;
  const row = equip.storyEquip.members[beatQuestMemberKey(member)];
  const acc = row?.acc || [null, null, null];
  const family = beatQuestStoryEquipFamily(item);
  const bag = equip.common?.gear?.items || [];
  const same = family ? acc.findIndex(uid => uid && beatQuestStoryEquipFamily(bag.find(x => x.uid === uid)) === family) : -1;
  const free = acc.findIndex(uid => !uid);
  return same >= 0 ? same : free >= 0 ? free : 0;
};
const beatQuestResultWorn = (equip, member, slotId, legacySlot, accIndex = 0) => {
  if (!member) return null;
  const key = beatQuestMemberKey(member);
  const weapon = slotId === 'weapon' && beatQuestWieldOf(equip.wield, equip.weapons, key, member.sp);
  if (weapon) return { name: beatQuestWeaponTierName(weapon), rarity: weapon.rarity, plus: weapon.plus, fx: beatQuestWeaponFx(weapon), w: weapon };
  const common = equip.common;
  const load = common ? common.loadout.quest : equip.loadout;
  const bag = common ? common.gear : equip.gear;
  const id = common ? slotId : legacySlot;
  const storyKind = common && equip.storyEquip ? slotId === 'chest' ? 'armor' : ['arm', 'charm', 'inst'].includes(slotId) ? 'acc' : '' : '';
  const row = storyKind ? equip.storyEquip.members[key] : null;
  const uid = storyKind === 'armor' ? row?.armor : storyKind === 'acc' ? row?.acc?.[accIndex] : load?.[key]?.[id];
  const worn = id && uid && bag?.items?.find((x) => x.uid === uid);
  if (!worn) return null;
  const it = common ? worn : { ...worn, from: 'quest' };
  const base = beatGearBaseOf(it);
  if (!base || (storyKind ? beatQuestStoryEquipKind(it) !== storyKind : common && beatGearSlotOf(it) !== slotId)) return null;
  return { name: (it.from === 'quest' && beatQuestItemName(it)) || base.name,
    rarity: it.rarity || base.rarity, plus: it.plus, note: base.gain, fx: common ? beatGearBattleFx(it) : beatQuestItemFx(it),
    art: it.from === 'quest' ? { baseId: it.base, artRank: bqgRank(it) } : null };
};
const BeatQuestResultDropDetail = ({ info, party, equip, busy, blocked, failed, adventureLootGuide, onClose, onTake }) => {
  const ref = React.useRef(null);
  const { base, original, rarity, w, item, fx } = info;
  const name = w ? beatQuestMonName(w.sp) : '';
  const owns = w && party.some((m) => m.sp === w.sp);
  const rank = w ? beatQuestWeaponTierRoman(w) : bqgArmorRoman(item);
  const slot = item && BEAT_GEAR_SLOTS.find((x) => x.id === beatGearSlotOf(item));
  const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
  const life = (s) => String(s || '').replace(/体力/g, 'ライフ');
  const flats = bqgFlatRows(fx).map(([key, label]) => ({ key, label, value: signed(bqgFlatVal(fx[key])) }));
  const percent = (v) => signed(bqgPctRound(v)) + '%';
  const shares = [...BQG_NUM_FX, ['hateBias', '狙われやすさ']].filter(([key]) => Number.isFinite(fx[key]) && fx[key]).map(([key, label]) => ({ key, label: BQG_FX_AIM[key] || life(label), value: bqgFxVal(key, fx[key]) }));
  const eligible = w ? party.filter((m) => m.sp === w.sp) : party;
  const [memberIndex, setMemberIndex] = React.useState(0);
  const [accPick, setAccPick] = React.useState(null);
  const member = eligible[memberIndex];
  const storyKind = !w && item && equip.storyEquip ? beatQuestStoryEquipKind(item) : '';
  const place = storyKind === 'armor' ? '防具' : storyKind === 'acc' ? 'アクセサリー' : slot?.name;
  const accIndex = accPick ?? (storyKind === 'acc' ? beatQuestResultAccIndex(equip, member, item) : 0);
  const worn = beatQuestResultWorn(equip, member, w ? 'weapon' : slot?.id, original.slot, accIndex);
  const rows = bqgFlatRows(worn?.fx || {}, fx);
  const comparedEffects = [...BQG_NUM_FX, ['hateBias', '狙われやすさ']]
    .filter(([key]) => worn?.fx[key] || fx[key]);
  const val = (v, reformat) => v ? reformat(v) : '—';
  const lean = w ? beatQuestWeaponLeanOf(w.form) : null;
  const form = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  const leanRows = lean ? [['atk', '攻撃'], ['def', '防御'], ['hp', 'ライフ'], ['spd', '素早さ']].filter(([key]) => lean[key]).map(([key, label]) => ({ key, label, value: percent(lean[key]) })) : [];
  const techs = w ? beatQuestWeaponActiveTechs(w) : [];
  const norm = (v) => life(v).replace(/\s/g, '').replace(/−/g, '-');
  const sameNote = shares.some(({ label, value }) => norm(label + value) === norm(original.gain));
  const notes = item && (!info.artRank || !original.chapter) ? [['効果', sameNote ? '' : original.gain], ['引き換え', original.cost]].filter(([, text]) => text && text !== '—') : [];
  const section = (label, rows, marker) => rows.length ? (
    <section className="bqr-detail-block" data-bqr-detail-values={marker}><h4>{label}</h4><dl className="bqr-detail-values">
      {rows.map((row) => <div key={row.key} data-bqr-detail-value={row.key}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
    </dl></section>
  ) : null;
  React.useLayoutEffect(() => {
    const note = ref.current && ref.current.querySelector('.mh-msheet-bd');
    if (note) note.tabIndex = 0;
    ref.current?.querySelector('[data-beat-quest-drop-back]')?.focus({ preventScroll: true });
  }, []);
  const keyboard = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return; }
    if (e.key !== 'Tab') return;
    const els = Array.from(ref.current?.querySelectorAll('[tabindex="0"], button:not([disabled])') || []);
    if (!els.length) return;
    const first = els[0], last = els[els.length - 1], at = document.activeElement;
    if (!els.includes(at) || at === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  };
  return (
    <ModalSheet title="戦利品の詳細" onClose={onClose} dataProps={{ ref, onKeyDown: keyboard, 'data-beat-quest-drop-detail': info.baseId, 'data-rarity': base.rarity }}
      footer={<div className="bqr-detail-foot">
        {blocked || failed ? <p role="status" data-beat-quest-drop-note>{blocked || failed}</p> : null}
        <div className="bqr-detail-actions">
          <ModalSheetButton back data-beat-quest-drop-back aria-disabled={busy || undefined} onClick={onClose}>{adventureLootGuide && (blocked === '持ち物が上限です。' || blocked === '武器の持ち物が上限です。') ? '戦利品の一覧へ' : '閉じる'}</ModalSheetButton>
          <ModalSheetButton kind="go" data-beat-quest-drop-confirm disabled={!!blocked || busy} onClick={onTake}>{busy ? '受け取り中…' : '受け取る'}</ModalSheetButton>
        </div>
      </div>}>
      <div className="bqr-detail-paper">
        <div className="bqr-detail-hero">
          <div className="bqr-detail-art" aria-hidden="true"><BeatQuestResultDropArt info={info} /></div>
          <div className="bqr-detail-names">
            <p className="r">{rarity.name}{rank ? <span>装備ランク {rank}</span> : null}</p>
            <h4 data-beat-quest-drop-detail-name>{base.name}</h4>
            {w ? <p data-beat-quest-drop-owner>装備できるマスモン：{name}{owns ? '' : '（パーティにいない）'}</p> : slot ? <p>装備する場所：{place}</p> : null}
            {form ? <p>{form.name}{BEAT_QUEST_WEAPON_TYPE_NAME[form.type] ? '・' + BEAT_QUEST_WEAPON_TYPE_NAME[form.type] + '型' : ''}</p> : null}
          </div>
        </div>
        <div className="bqr-detail-facts">
          <section className="bqr-detail-block bqr-compare" data-bqr-drop-compare>
            <h4>今の装備と見比べる</h4>
            {!member ? <p>{w ? '装備できるマスモンがパーティにいません。' : 'パーティにマスモンがいません。'}</p> : <>
              {eligible.length > 1 ? <div className="bqr-compare-party" role="group" aria-label="見比べるマスモン">
                {eligible.map((m, i) => <button type="button" key={beatQuestMemberKey(m)} data-bqr-compare-member={i}
                  aria-pressed={i === memberIndex} onClick={() => { setMemberIndex(i); setAccPick(null); }}>{m.name || beatQuestMonName(m.sp)}</button>)}
              </div> : <p>{member.name || beatQuestMonName(member.sp)} ・ {w ? 'メイン武器' : place}</p>}
              {storyKind === 'acc' ? <div className="bqr-compare-party" role="group" aria-label="見比べるアクセサリー枠">
                {[0, 1, 2].map((i) => <button key={i} type="button" data-bqr-compare-accessory={i}
                  aria-pressed={i === accIndex} onClick={() => setAccPick(i)}>アクセサリー{i + 1}</button>)}
              </div> : null}
              <div className="bqr-compare-names">
                <div data-bqr-current><small>今の装備</small>{worn?.w ? <BeatQuestWeaponArt w={worn.w} /> : worn?.art ? <BeatQuestResultDropArt info={worn.art} /> : null}
                  <b>{worn ? worn.name : 'なし'}{worn?.plus > 0 ? ' +' + worn.plus : ''}</b>
                  {worn && BEAT_QUEST_RARITY_BY_ID[worn.rarity] ? <small>{BEAT_QUEST_RARITY_BY_ID[worn.rarity].name}</small> : null}
                  {worn?.w ? <span>{beatQuestWeaponActiveTechs(worn.w).map((t) => t.name).join('・')}</span> : worn?.note ? <span>{life(worn.note)}</span> : null}</div>
                <div><small>戦利品</small><BeatQuestResultDropArt info={info} /><b>{base.name}</b><small>{rarity.name}</small>{techs.length ? <span>{techs.map((t) => t.name).join('・')}</span> : item && original.gain ? <span>{life(base.gain)}</span> : null}</div>
              </div>
              {rows.length || comparedEffects.length ? <table><thead><tr><th scope="col">ステータス</th><th scope="col">今の装備</th><th scope="col">戦利品</th></tr></thead><tbody>
                {rows.map(([key, label]) => <tr key={key}><th scope="row">{label}（固定）</th><td>{val(bqgFlatVal(worn?.fx[key]), signed)}</td><td>{val(bqgFlatVal(fx[key]), signed)}</td></tr>)}
                {comparedEffects.map(([key, label]) => <tr key={key}><th scope="row">{BQG_FX_AIM[key] || life(label)}（%）</th><td>{bqgFxCmp(key, worn?.fx[key], member)}</td><td>{bqgFxCmp(key, fx[key], member)}</td></tr>)}
              </tbody></table> : null}
              <p>装備1つずつの効果です。受け取っても自動では装備しません。</p>
            </>}
          </section>
          {section('固定ステータス', flats, 'fixed')}
          {section('装備の効果', shares, 'effect')}
          {section('武器の特殊効果', leanRows, 'weapon')}
          {notes.map(([title, text]) => <section className="bqr-detail-block" key={title}><h4>{title}</h4><p data-bqr-original-note>{life(text)}</p></section>)}
          {techs.length ? <section className="bqr-detail-block"><h4>使える技</h4>
            {techs.map((t) => <article className="bqr-detail-tech" key={t.id} data-bqr-drop-tech={t.id}>
              <h5>{t.name}</h5>
              <p>ランク{beatQuestTechRank(t)} ・ 威力 {t.power} ・ ガッツ {beatQuestTechCost(t)}</p>
              {beatQuestHabitText(t.habit) ? <p>{life(beatQuestHabitText(t.habit))}</p> : null}
              <ul>{beatQuestTechEffects(t, { sp: w.sp }).map((e) => <li key={e.id}><b>{life(e.name)} {beatQuestFxNumText(e)}</b>{e.turns ? ' ・ ' + e.turns + 'ラウンド' : ''}<br />{life(e.text)}</li>)}</ul>
            </article>)}
          </section> : null}
        </div>
      </div>
    </ModalSheet>
  );
};

// 初クリアした戦いの結果でだけ案内する。選択中の札は所有品ではない。受け取りの保存失敗・見送りだけの時は出さない。
// 文の \n は改行、| は折ってよい所(beatQuestUnlockText で語のまとまりごとに包む)
const BEAT_QUEST_CH1_COACH = Object.freeze({
  1: ['装備工房', 'equipment', '装備の画面で、|入手した装備を|付けられます。'],
  4: ['強化', 'forge', 'かけらで|装備を強化できます。'],
  5: ['進化', 'forge', '進化で|装備の★を|上げられます。'],
  6: ['限界突破', 'forge', '同じ装備で|刻印枠を増やせます。'],
  7: ['刻印の継承', 'engraving', '刻印を移せます。\n渡した装備は|なくなります。'],
  8: ['刻印の作り直し', 'engraving', 'かけらで|刻印を作り直せます。']
});
// 案内に使う絵は、参照先も画像検査で確かめられるように列挙する。
const BEAT_QUEST_CH1_COACH_ART = Object.freeze({
  equipment: 'images/ui/beat-quest-unlock/unlock-equipment.webp',
  forge: 'images/ui/beat-quest-unlock/unlock-forge.webp',
  lab: 'images/ui/beat-quest-lab/lab-wide.webp',
  engraving: 'images/ui/beat-quest-unlock/unlock-engraving.webp'
});
// 新しい武器を持っている時の「育てる」。開く話は BEAT_QUEST_FARM_OPEN / BEAT_QUEST_CRAFT_OPEN と同じ(検査が突き合わせる)。grow.insc … 刻印の公開の印が入っている時だけ。絵は、第6話で研究所になった後は研究所の部屋
const BEAT_QUEST_CH1_GROW_COACH = Object.freeze({
  3: ['強化', 'forge', 'かけらで|武器を強化できます。'],
  5: ['作る', 'forge', '集めた素材で|好きな武器を|作れます。'],
  6: ['研究所', 'lab', 'イッサ博士が|工房を研究所に|変えました。'],
  7: ['重ねる', 'lab', '同じ種類の武器を|重ねて|強化できます。'],
  9: ['刻印', 'engraving', '刻印を|ほかの装備から|移せます。'],
  10: ['伝説を作る', 'lab', '伝説の武器を|作れます。']
});
const beatQuestGrowNow = (st) => (beatQuestArmsOn(st) ? { insc: beatQuestAiOn() || beatQuestGcOn() } : null);
const beatQuestChapterResultCoach = (battle, noGear, grow = null) => {
  const run = battle?.run;
  if (noGear || battle?.over !== 'win' || !run?.ended || run.firstClear !== true || run.replayPlan || (run.drop?.length && !run.dropTaken)) return null;
  if (run.story === 1 && !run.got?.length) return null;
  if (grow && run.story !== 1) return run.story === 9 && !grow.insc ? null : BEAT_QUEST_CH1_GROW_COACH[run.story] || null;
  if (beatQuestTrialForm() && (run.story === 5 || run.story === 6)) return null; // 進化・限界突破は体験版では開かない
  return BEAT_QUEST_CH1_COACH[run.story] || null;
};
const BeatQuestRunResult = ({ st, story, firstMode, onMap, onGear }) => {
  React.useEffect(() => beatQuestSeLeave(), []); // 結果では、戦いの音はもう鳴らない
  const wide = useBeatQuestWide();
  const trainLeft = useBeatQuestTrainDailyLeft(st.trainDaily);
  const b = st.battle, run = b.run, last = st.last || { won: b.over === 'win', dealt: 0, exp: 0 };
  const kind = run.story ? 'story' : run.train ? 'train' : 'boss';
  // 今週のボスは4ラウンドのダメージ競争なので、倒し切れなくても(time)勝ちの形で出す。負けはパーティが倒れたときだけ
  const won = b.over === 'win' || (kind === 'boss' && b.over === 'time');
  const count = beatQuestResultFoeCount(run, won);
  const ep = kind === 'story' ? beatQuestStoryEpisode(run.story) : null;
  const spot = kind === 'train' ? beatQuestTrainSpot(run.train) : null;
  // 地図から出てボスを倒して戻るまでの1回は、画面では「クエスト」と呼ぶ(2026-12-14 社長・docs/rules/TERMS.md。コードの名前の run・遠征は変えない)
  const title = won ? (kind === 'story' ? `第${ep ? ep.no : run.story}話 クリア!` : kind === 'train' ? '修行完了!' : b.over === 'time' ? '4ターン終了!' : 'ボス撃破!') : b.over === 'time' ? (kind === 'boss' ? 'クエスト終了' : '時間切れ') : 'クエスト失敗';
  const sub = kind === 'story' && ep ? ep.title : kind === 'train' && spot ? spot.name : `今週のボス ${b.foe.name}`;
  const got = Array.isArray(run.got) ? run.got : [];
  // 結果を開いた後に選んで手に入れた札は、もうめくれている(並びが替わって札が作り直されても、裏に戻してめくり直さない・GAPS 15)
  const gotAtOpen = React.useRef(got.length);
  const pending = Array.isArray(run.drop) && run.drop.length && !run.dropTaken ? run.drop : [];
  // 初挑戦でまだ修行の場が開いていないなら、今使えるものだけを敗北結果で案内する。
  const noTrainingYet = !won && kind === 'story' && run.firstClear === true && !Object.values(BEAT_QUEST_TRAIN_SPOTS).some((spots) => spots.some((spot) => beatQuestTrainOpen(story, spot)));
  const noGear = beatQuestNoGear();
  const earlyBossGearHint = !won && kind === 'story' && run.story >= 9 && run.firstClear === true && !run.replayPlan && !pending.length && onGear && !noGear;
  const lossHint = noTrainingYet
    ? (pending.length ? '戦利品の確認後に再挑戦できます' : onGear && !noGear ? '装備を変更して再挑戦できます' : '再挑戦できます')
    : earlyBossGearHint ? '入手した防具やお守りは、|装備の空いている枠に|付けられます。|かけらがあれば|武器も強化できます。'
    : kind === 'train' ? beatQuestTrainLossHint(spot, run.trainLv, noGear)
      : noGear ? '修行で Lv を上げ、再挑戦できます' : '修行や装備の変更で強化し、|再挑戦できます';
  // 舞台と経験値の欄は、このクエストを戦った3体のまま出す(「パーティに入れてみる」で入れ替えても変えない)
  //   3体そろうまでは、相棒と仲間になった子だけ(戦いに出た隊・beatQuestFieldParty)。戦利品の見比べも同じ隊で出す
  const [fought] = React.useState(() => beatQuestFieldParty(st.party, st.starter).members);
  const [rise] = React.useState(() => (kind !== 'boss' && beatQuestArmsOn(st) ? beatQuestForceRise(st, fought, Math.max(0, Math.round(last.exp || 0))) : []));
  const riseUp = rise.some(Boolean);
  React.useEffect(() => { if (!riseUp) return undefined; const t = setTimeout(beatQuestForceSe, BEAT_QUEST_FORCE_SHOW.rise); return () => clearTimeout(t); }, [riseUp]); // 音は3体で1回
  // パーティに入れてみる(窓口の判断 12/14 案A): 初めて拾った武器の子が隊にいなければボタン → 3体の顔の窓で入れ替える子を選ぶ
  const tryIn = Array.isArray(run.tryIn) ? run.tryIn : [];
  const tavern=useBeatQuestTavern(!!tryIn.length), pool=beatQuestTavernPool(st,tavern.owned);
  const available = [...pool.portraits.values(),...(pool.knownCount<BEAT_QUEST_TAVERN_MAX?tavern.owned:[])];
  const tryNow = !beatQuestTrialForm() && !st.tavernBroken && beatQuestTavernOpen(tavern.story,st.starter) ? tryIn.filter(x=>got.includes(x.id) && !st.party.members.some(m=>m.sp===x.sp) && available.some(m=>m.sp===x.sp && !pool.active.has(beatQuestMemberKey(m)))) : [];
  const [swap, setSwap] = React.useState(null); // { sp, uid }
  const [joined, setJoined] = React.useState('');
  // 防具の段の控えが読めない(専用の袋の armorState)。ほかの記録は守られているので、段の品の受け取りだけを止めて知らせる
  const armorBroken = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' && BEAT_QUEST_GEAR_BAG.armorState() === 'broken';
  const full = st.gear.items.length >= BEAT_QUEST_GEAR_MAX;
  const wFull = !st.wok || !!(st.weapons && Array.isArray(st.weapons.items) && st.weapons.items.length >= BEAT_QUEST_WEAPON_BAG_MAX);
  // 表示だけ: 装備が満杯でも専用武器は別の持ち物。受け取りの判定とボタンの動きは変えない。
  const hasWeaponDrop = pending.some(beatQuestIsWeaponDrop);
  const hasGearDrop = pending.some((id) => !beatQuestIsWeaponDrop(id));
  const adventureLootGuide = kind === 'story' || kind === 'train';
  const capacityGuide = adventureLootGuide && (full && hasGearDrop || st.wok && wFull && hasWeaponDrop)
    ? hasWeaponDrop && !wFull
      ? ['装備袋は満杯。専用武器は選べます', '専用武器か「受け取らない」だよ']
      : !full && pending.some((id) => !beatQuestIsWeaponDrop(id) && !(armorBroken && beatQuestRunArmorOffer(run, id)))
        ? ['武器袋は満杯。ほかの品は選べます', 'ほかの品か「受け取らない」だよ']
        : ['持ち物が満杯。「受け取らない」で進めます', '「受け取らない」で進もう']
    : null;
  const resultRef = React.useRef(null), focusAfterDrop = React.useRef(null), takeInFlight = React.useRef(false);
  const [dropView, setDropView] = React.useState('');
  const [dropBusy, setDropBusy] = React.useState(false);
  const [dropFailure, setDropFailure] = React.useState('');
  const [fromDrop, setFromDrop] = React.useState(null);
  const armorOffer = dropView ? beatQuestRunArmorOffer(run, dropView) : null;
  const dropInfo = dropView ? beatQuestResultDropInfo(dropView, armorOffer) : null;
  const dropBlocked = !dropInfo ? '' : !pending.includes(dropView) ? 'この戦利品はもう選べません。'
    : armorBroken && armorOffer ? BEAT_QUEST_ARMOR_BROKEN_NOTE
    : dropInfo.w ? (!st.wok ? '武器の持ち物を確かめられないため、受け取れません。' : wFull ? '武器の持ち物が上限です。' : '')
    : full ? '持ち物が上限です。' : '';
  const openDrop = (id, button) => {
    if (takeInFlight.current || !pending.includes(id)) return;
    setFromDrop(button); setDropFailure(''); setDropView(id);
  };
  const dismissDrop = (received = false) => {
    focusAfterDrop.current = { received, fromDrop };
    setDropView(''); setDropFailure(''); setFromDrop(null);
  };
  const closeDrop = () => { if (!takeInFlight.current) dismissDrop(); };
  const takeDrop = async () => {
    if (takeInFlight.current || !dropInfo || dropBlocked) return;
    takeInFlight.current = true;
    setDropBusy(true); setDropFailure('');
    try {
      const ok = await beatQuestTakeDrop(dropView, run.replayDropIndex, run.seed);
      const afterRun = BEAT_QUEST_STORE.get().battle?.run;
      const received = afterRun && (afterRun.dropTaken === dropView || (run.replayDrops && afterRun.seed === run.seed && afterRun.replayDropIndex === run.replayDropIndex + 1));
      if (ok && received) dismissDrop(true);
      else setDropFailure('受け取れませんでした。持ち物を確かめ、もう一度お試しください。');
    } catch (_) {
      setDropFailure('受け取れませんでした。持ち物を確かめ、もう一度お試しください。');
    } finally {
      takeInFlight.current = false; setDropBusy(false);
    }
  };
  const [closedCoach, setClosedCoach] = React.useState(''), coachPlace = run.story > BEAT_QUEST_LAB_EP ? '研究所' : beatQuestArmsOn(st) ? '育てる' : '鍛冶場';
  const coachKey = String(run.story) + ':' + String(run.seed);
  const coach = !last.storySaving && !last.storySaveFailed && !dropView && !dropBusy && !swap && closedCoach !== coachKey ? beatQuestChapterResultCoach(b, beatQuestNoGear(), beatQuestGrowNow(st)) : null;
  React.useLayoutEffect(() => {
    const root = resultRef.current;
    if (!root) return undefined;
    if (dropInfo || coach) {
      // 回転に対応する既存の窓は結果画面の外へ出る。その間、裏の札とボタンにはフォーカスを移さない。
      const covered = Array.from(root.children).filter((e) => e.matches('header,.mhbq-body,.mhbq-ft'));
      for (const el of covered) el.inert = true;
      return () => { for (const el of covered) el.inert = false; };
    }
    const focus = focusAfterDrop.current;
    focusAfterDrop.current = null;
    if (focus) {
      const el = focus.received ? root.querySelector('[data-beat-quest-close]') : focus.fromDrop;
      if (el && el.isConnected && !el.disabled) el.focus({ preventScroll: true });
    }
    return undefined;
  }, [!!dropInfo, !!coach]);

  const close = (after) => {
    const story = won && kind === 'story' && !run.replayPlan ? run.story : 0;
    // 初めて終えた時だけ、終わりのお話の後に続ける: 第0章の回想(第1・6・9話)・広場のひと休み(第2話)
    const extra = story && run.firstClear ? (typeof beatQuestPrologueNo === 'function' && beatQuestPrologueNo(`bq_ch1_ep${story}_prologue`) ? `bq_ch1_ep${story}_prologue` : story === 2 ? 'bq_ch1_ep2_plaza' : '') : '';
    if (typeof beatQuestCarryStop === 'function') beatQuestCarryStop();
    void beatQuestTurnClose().then(() => { if (story) beatQuestPlayStory(beatQuestStoryIdOf(story, 'end'), extra ? () => beatQuestPlayStory(extra, null) : null); if (after) after(); });
  };
  const retrying = React.useRef(false);
  const [retryFail, setRetryFail] = React.useState(false);
  const retry = async () => {
    if (retrying.current || pending.length) return;
    // 終えた話のもう一度は、クエストバトル(1戦ずつ受け取る)
    if (won && beatQuestLapOn(st)) { retrying.current = true; setRetryFail(false); if (!await beatQuestLapBegin(run.story, b.tier).catch(() => false)) setRetryFail(true); retrying.current = false; return; }
    retrying.current = true; setRetryFail(false);
    try { if (!await beatQuestStoryBegin(run.story, b.tier, false, b)) setRetryFail(true); }
    catch (_) { setRetryFail(true); }
    finally { retrying.current = false; }
  };
  const fromMap = kind !== 'boss';
  const [perkOpen, setPerkOpen] = React.useState(false); // 節目の能力を選ぶ画面。結果はしまうだけで作り直さない(戻った時に、めくりや数え上げをやり直さない)
  return (<>
    {perkOpen ? <BeatQuestPerkScreen st={st} story={story} wide={wide} backLabel="結果へ" onBack={() => setPerkOpen(false)} /> : null}
    <div style={perkOpen ? { display: 'none' } : undefined} ref={resultRef} data-mh-screen data-beat-quest data-beat-quest-run-result={won ? 'win' : 'lose'} className={`mhbq mhbq-result${won ? ' win' : ' lose'}${wide ? ' mhbq-wide' : ''}`}><style>{BEAT_QUEST_CSS}{BEAT_QUEST_RESULT_CSS}</style>
      <header className="bqr-head">
        <div className="band" data-beat-quest-result-title><b>{won && kind === 'story' ? <>第<span className="no">{ep ? ep.no : run.story}</span>話 クリア!</> : title}</b><small>{sub}</small></div>
        <div className="bqr-orient" data-beat-quest-result-turn>{beatQuestTurnButton()}</div>
      </header>
      <BeatQuestStorySaveWarning last={last} />
      <div className="mhbq-body overflow-y-auto">
        <div className="col l">
        {riseUp ? <style>{BEAT_QUEST_FORCE_CSS}</style> : null}
        <div className="stage" aria-hidden="true" style={beatQuestStoryBattleBgStyle(b)}>
          {fought.map((m, i) => (
            <span key={i} className="mon" style={{ '--d': `${i * 120}ms` }}>
              {typeof BeatQuestSceneArt === 'function' ? <BeatQuestSceneArt m={m} className="art" /> : <img className="art" src={beatQuestStandSrc(m.sp)} alt="" draggable={false} />}
              {rise[i] ? <BeatQuestForceRise row={rise[i]} /> : null}
            </span>
          ))}
        </div>
        <div className="bqr-exp-coach" data-beat-quest-result-exp-coach />
        <div className="exps">{fought.map((m, i) => <BeatQuestExpRow key={i} m={m} gained={Math.max(0, Math.round(last.exp || 0))} delay={700 + i * 150} />)}</div>
        {firstMode || wide ? null : <div className="bqr-perk"><BeatQuestPerkCall st={st} onOpen={() => setPerkOpen(true)} /></div>}
        </div>
        <div className="col r">
        <div className="show" data-beat-quest-result-show>
          <BeatQuestCountCell label={kind === 'boss' ? 'ボスへのダメージ' : 'ダメージ'} to={Math.max(0, Math.round(last.dealt || run.bossDealt || 0))} delay={200} />
          <BeatQuestCountCell label={run.story || run.train ? `経験値 敵Lv.${beatQuestAdventureRewardLv(run)}` : "経験値"} to={Math.max(0, Math.round(last.exp || run.exp || 0))} delay={400} unit="" />
          <BeatQuestCountCell label="倒した敵" to={count.down} delay={600} unit={`/${count.total}`} />
        </div>
        {won && run.story === 120 && b.foe.phase === 2 ? <p className="stamp">きき「みんな、いっしょに！」</p> : null}
        {last.newBest ? <p className="stamp" data-beat-quest-result-best>今週の最大を更新</p> : null}
        {got.length || pending.length ? (
          <div className="drops" data-beat-quest-result-drops data-bq-drop-capacity-coach={capacityGuide?.[1]}>
            {armorBroken ? <p className="h" data-beat-quest-armor-broken>{BEAT_QUEST_ARMOR_BROKEN_NOTE}</p> : null}
            <p className="h">{pending.length ? (capacityGuide?.[0] || (!adventureLootGuide && full ? `持ち物が上限(${BEAT_QUEST_GEAR_MAX})` : run.replayDrops ? `戦利品を1つ選ぶ（${run.replayDropIndex + 1}/${run.replayDrops.length}）` : '戦利品を1つ選ぶ')) : '入手した物'}</p>
            <div className="cards">
              {got.map((id, i) => <BeatQuestDropFlip key={`g${i}`} baseId={id} i={i} armor={(run.gotArmor || []).find((x) => x.at === i && x.base === id)} taken shown={i >= gotAtOpen.current} fresh={tryIn.some((x) => x.id === id)} />)}
              {pending.map((id, i) => <BeatQuestDropFlip key={`p${run.replayDropIndex ?? 0}-${id}`} baseId={id} i={got.length + i} armor={beatQuestRunArmorOffer(run, id)} onPick={(e) => openDrop(id, e.currentTarget)} />)}
            </div>
            {!pending.length && tryNow.length ? (
              <div className="tryin" data-beat-quest-result-tryin>
                {tryNow.map((x) => (
                  <PlateButton key={x.id} thin data-beat-quest-tryin={x.sp} icon={<GameIcon src={beatQuestFaceSrc(x.sp)} size={28} round />} onClick={() => setSwap({ sp: x.sp, uid: x.uid })}>パーティに入れてみる</PlateButton>
                ))}
              </div>
            ) : null}
            {joined ? <p className="joined" data-beat-quest-result-joined>{beatQuestMonName(joined)}が仲間に入った</p> : null}
          </div>
        ) : null}
        {run.farmExp ? <p className="bqr-shared" data-beat-quest-shared-exp={run.farmExp}>共通経験値 <b>+{run.farmExp}</b></p> : null}
        <BeatQuestFarmGot run={run} />
        {swap ? (
          <BeatQuestPickSheet slot={0} st={st} party={st.party} weapon={swap} onClose={()=>setSwap(null)}
            onDone={m=>{setJoined(m.sp);setSwap(null);}}/>
        ) : null}
        {!won ? <p className="next" data-beat-quest-result-next>{beatQuestUnlockText(lossHint)}</p> : null}
        </div>
      </div>
      <div className="mhbq-ft">
        {pending.length && (kind === 'story' || kind === 'train') ? <p data-beat-quest-result-reload-note>ページを再読み込みすると、受け取っていない戦利品は消えます。</p> : null}
        {pending.length ? <PlateButton thin data-beat-quest-result-skip onClick={() => { void beatQuestSkipDrop(run.replayDropIndex, run.seed); }}>受け取らない</PlateButton> : null}
        {!firstMode && wide ? <BeatQuestPerkCall st={st} onOpen={() => setPerkOpen(true)} /> : null}{/* 横は左の列に入らないので、下の段に並べる */}
        {!won && onGear && !beatQuestNoGear() && !pending.length ? <PlateButton thin data-beat-quest-result-gear onClick={() => close(onGear)}>装備</PlateButton> : null}
        {!pending.length && kind === 'story' && !beatQuestStoryEndingFirst(b) ? <PlateButton thin data-beat-quest-story-retry onClick={() => { void retry(); }}>もう一度戦う</PlateButton> : null}
        {retryFail ? <small role="status">もう一度始められませんでした</small> : null}
        {!pending.length && spot && run.trainLv ? <PlateButton thin data-beat-quest-train-again disabled={!trainLeft && !st.farm.ticket} onClick={() => { void beatQuestTrainBegin(spot, b.tier, run.trainLv, run.trainFocus, run.seed); }}>{!trainLeft && st.farm.ticket ? (wide ? `チケットでもう一度（×${st.farm.ticket}）` : <>もう一度<small>チケット×{st.farm.ticket}</small></>) : wide ? `もう一度（残り${trainLeft}回）` : <>もう一度<small>残り{trainLeft}回</small></>}</PlateButton> : null}
        {!pending.length ? (won
          ? <PlateButton data-beat-quest-close onClick={() => close(fromMap ? onMap : null)}>{fromMap ? '地図へ ▶' : '戻る ▶'}</PlateButton>
          : <PlateButton data-beat-quest-close onClick={() => close(onMap)}>{noTrainingYet ? (firstMode ? '戻る ▶' : '地図へ ▶') : '修行の場へ ▶'}</PlateButton>) : null}
      </div>
      {coach ? <BeatQuestUnlockScene title={coach[0]} label={run.story === 1 ? '装備が解放されました' : `「${coach[0]}」が解放されました`} badge={run.story === 1 ? '装備 解放' : coach[1] === 'lab' ? 'イッサ博士' : coachPlace}
    picture={BEAT_QUEST_CH1_COACH_ART[coach[1]]} lines={[beatQuestUnlockText(coach[2])]}
    dataProps={{ 'data-bq-ch1-unlock': run.story }} onNext={() => setClosedCoach(coachKey)} /> : null}
      {dropInfo ? <BeatQuestResultDropDetail key={dropView} info={dropInfo} party={beatQuestFieldParty(st.party, st.starter).members} equip={beatQuestEquipOf(st, kind === 'story' || kind === 'train')} busy={dropBusy} blocked={dropBlocked} failed={dropFailure} adventureLootGuide={adventureLootGuide} onClose={closeDrop} onTake={takeDrop} /> : null}
    </div>
  </>);
};
const BEAT_QUEST_RESULT_CSS = `
.mhbq-result .bqr-perk{order:4}.mhbq-result .bqr-perk:empty{display:none}.mhbq-result .bqr-perk>*{width:100%;margin-top:4px}
.bqr-shared{margin:8px 0 0;font-size:13px;font-weight:700}.bqr-shared b{font-size:16px;font-weight:900;color:#fde047}
/* せまい画面: もう全部受け取った札は、絵を少し小さくして、4字の名前(スカーフ)が折れない幅を残す */
@media(max-width:340px),(max-height:340px){.mhbq-result.mhbq-result .drops:not(:has(.flip:not(.taken))) .flip .face{grid-template-columns:28px minmax(0,1fr);gap:0 3px;padding-inline:4px}}
/* 戦いの草原・布・紙・木を再利用。主役はこのクエストを戦った3体の元絵。 */
.mhbq.mhbq-result{background:#3e2c1d;color:#fff2d3;--bqr-ink:#33271d;--bqr-muted:#584833;--bqr-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif;isolation:isolate}
.mhbq-result .bqr-head{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;min-height:50px;padding:calc(3px + var(--mh-sa-top,0px)) max(9px,var(--mh-sa-right,0px)) 3px max(12px,var(--mh-sa-left,0px));background:#354339 url('images/ui/beat-quest-battle/battle-header.png') center/100% 100% no-repeat}
.mhbq-result .bqr-orient{display:flex;align-items:center;min-width:44px;min-height:44px}
.mhbq-result .bqr-orient button{min-width:44px;min-height:44px;border:1px solid #a28e62;border-radius:2px;background:transparent;box-shadow:none;color:#fff2d3}
.mhbq-result .band{display:flex;flex-direction:column;gap:1px;align-items:flex-start;min-width:0}
.mhbq-result .band b{color:#fff0c4;font:900 clamp(20px,6vw,25px)/1.13 var(--bqr-serif);overflow-wrap:anywhere;text-shadow:0 1px #1d2118}
.mhbq-result.lose .band b{color:#f2dec1}
.mhbq-result .band b .no{display:inline-block;margin:0 .1em;font-size:1.09em;font-variant-numeric:tabular-nums;line-height:1}
.mhbq-result .band small{color:#fff2d3;font-size:11px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.mhbq-result .mhbq-body{padding:0 max(8px,var(--mh-sa-right,0px)) 8px max(8px,var(--mh-sa-left,0px));gap:6px;overflow:auto;overscroll-behavior:contain;background:#3e2c1d}
.mhbq-result .mhbq-body > :not(.col){flex:none}
.mhbq-result .col{display:contents}
.mhbq-result .stage{order:1;flex:1 0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;height:clamp(156px,calc(var(--mh-vh) - 440px),405px);max-height:min(calc(var(--mh-vh) * .54),455px);min-width:0;margin-inline:-8px;padding:13px 4.5% 4px;background:#758467 var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 65%/cover no-repeat;isolation:isolate}
.mhbq-result.lose .stage{background-color:#6d7b64;background-blend-mode:multiply}
.mhbq-result .stage .mon{display:block;position:relative;height:100%;min-width:0;min-height:0}
.mhbq-result .stage .mon:nth-child(2){z-index:1}
.mhbq-result .stage .art{display:block;width:100%;height:100%;min-height:0;object-fit:contain;object-position:center bottom;transform-origin:50% 100%}
.mhbq-result.win .stage .art{animation:mhbqrJump .9s ease-in-out var(--d) 3 both}
.mhbq-result.lose .stage .art{animation:mhbqrDroop .8s ease-out var(--d) both;filter:saturate(.6) brightness(.8)}
.mhbq-result .show,.mhbq-result .exps,.mhbq-result .next{min-width:0;border:0 solid transparent;color:var(--bqr-ink)}
.mhbq-result .show{order:2;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;padding:7px 9px;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 12px / 0 stretch;background:#e1cda1}
.mhbq-result .show div{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;padding:0 3px;text-align:center}
.mhbq-result .show div+div{border-left:1px solid #aa8c61}
.mhbq-result .show small{white-space:nowrap;letter-spacing:-.02em;color:var(--bqr-muted);font-size:11px;font-weight:800;line-height:1.2;overflow-wrap:anywhere}
.mhbq-result .show b{display:block;color:var(--bqr-ink);font:900 clamp(18px,6.3vw,28px)/1.15 var(--bqr-serif);font-variant-numeric:tabular-nums;max-width:100%;overflow-wrap:anywhere}
.mhbq-result .stamp{order:3;align-self:center;width:fit-content;margin:0 auto;padding:1px 8px;color:#fff1c5;border-bottom:1px solid #c6a76d;font-size:12px;line-height:1.2;font-weight:900;animation:mhbqrStamp .4s ease-out 1.1s both}
/* 初めての経験値の案内は、成績やボタンに重ねず経験値の札の上に置く。 */
.mhbq-result .bqr-exp-coach{order:4;flex:none;min-width:0}
.mhbq-result .bqr-exp-coach:empty{display:none}
.mhbq-result .bqr-exp-coach .mhbq-coach-bubble{position:static;flex-flow:row wrap;align-items:baseline;gap:0 7px;min-width:0;padding:4px 9px;pointer-events:none;animation:none}
.mhbq-result .bqr-exp-coach .mhbq-coach-bubble b{font-size:13px;line-height:1.35}
.mhbq-result .bqr-exp-coach:not(:empty)+.exps{outline:1px solid #f4dda0;outline-offset:-1px}
.mhbq-result .exps{order:4;display:grid;gap:1px;padding:3px 7px;border-image:url('images/ui/beat-quest-battle/battle-party-cloth.png') 20 fill / 9px / 0 stretch;background:#c8b38c}
.mhbq-result .exp{display:grid;grid-template-columns:23px minmax(0,1fr) auto minmax(16px,.8fr) 32px;align-items:center;gap:4px;min-width:0;min-height:24px}
.mhbq-result .exp+.exp{border-top:1px solid #a88f66}
.mhbq-result .exp img{width:23px;height:23px;object-fit:contain}
.mhbq-result .exp .nm{font-size:12px;font-weight:900;line-height:1.12;overflow-wrap:anywhere}
.mhbq-result .exp .lv{font-size:10px;font-weight:800;color:var(--bqr-muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.mhbq-result .exp .bar{height:6px;background:#6e624b;border:1px solid #524633;overflow:hidden}
.mhbq-result .exp .bar i{display:block;height:100%;background:#e2ca98;transition:width .8s ease-out}
.mhbq-result .exp .up{font-style:normal;font-size:10px;line-height:1.1;font-weight:900;color:#4b3422;text-align:center;opacity:0;transform:scale(.7);transition:opacity .2s .7s,transform .3s ease-out .7s}
.mhbq-result .exp .up.on{opacity:1;transform:scale(1)}
.mhbq-result .exp .up.none{visibility:hidden}
.mhbq-result .drops{order:5;min-width:0;color:#fff2d3;--bqr-drop-art:84px}
/* 戦利品は、空の木枠を並べず、選ぶ札が1枚ずつ飛び出す(札の時刻は前と同じ --d) */
.mhbq-result.win .drops .flip:not(.shown){animation:mhbqrLoot .42s cubic-bezier(.2,1.3,.4,1) var(--d) both}
@keyframes mhbqrLoot{0%{opacity:0;transform:translateY(-90px) scale(.3)}30%{opacity:1}100%{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.mhbq-result.win .drops .flip{animation:none!important}}
.mhbq-result .drops .h{margin:0 0 4px;padding:2px 1px 3px;border-bottom:1px solid #9e825d;font:900 15px/1.2 var(--bqr-serif)}
.mhbq-result .drops .h[data-beat-quest-armor-broken]{font:700 11px/1.35 sans-serif}
.mhbq-result .drops .cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:4px}
.mhbq-result .drops .tryin{display:flex;flex-direction:column;gap:4px;margin-top:5px}
.mhbq-result .drops .joined{margin:5px 0 0;text-align:center;font-size:12px;font-weight:900}
.mhbq-result .flip{min-width:0;padding:0;border:0;background:none;color:var(--bqr-ink);text-align:left;touch-action:manipulation;isolation:isolate;--rarity-ink:#403c35;--rarity-edge:#746757}
.mhbq-result .flip[data-rarity="U"]{--rarity-ink:#183f70;--rarity-edge:#3d6892}
.mhbq-result .flip[data-rarity="R"]{--rarity-ink:#542e70;--rarity-edge:#785086}
.mhbq-result .flip[data-rarity="L"]{--rarity-ink:#653b08;--rarity-edge:#9d701e}
.mhbq-result .flip:not(:disabled){cursor:pointer}
.mhbq-result .flip:focus-visible{outline:2px solid #fff0bd;outline-offset:1px}
.mhbq-result .flip:not(.taken):disabled{opacity:.72}
.mhbq-result .flip .in{display:grid;height:100%;min-width:0;perspective:550px;pointer-events:none}
.mhbq-result .flip .back,.mhbq-result .flip .face{grid-area:1 / 1;min-width:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border:0 solid transparent}
.mhbq-result .flip .back{background:#55442e;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 28 fill / 12px / 0 stretch;animation:mhbqrBack .5s ease-out var(--d) both}
.mhbq-result .flip .face{position:relative;display:grid;grid-template-rows:auto var(--bqr-drop-art) auto 1fr auto;align-content:start;gap:2px;padding:5px 5px 4px;background:#e1cda1;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 10px / 0 stretch;animation:mhbqrFace .5s ease-out var(--d) both}
.mhbq-result .flip.shown .back{visibility:hidden;animation:none}
.mhbq-result .flip.shown .face{animation:none;transform:none}
.mhbq-result .flip .face::before{content:'';position:absolute;inset:3px;border:1px solid var(--rarity-edge)}
.mhbq-result .flip .face::after{content:'';display:none;position:absolute;right:3px;bottom:3px;width:9px;height:9px;background:var(--rarity-edge);clip-path:polygon(0 100%,100% 0,100% 100%)}
.mhbq-result .flip:not(:disabled) .face::after{display:block}
.mhbq-result .flip .pic{display:grid;place-items:center;height:var(--bqr-drop-art);min-width:0}
.mhbq-result .flip .pic>*{display:block;width:min(var(--bqr-drop-art),100%);height:100%;object-fit:contain}
.mhbq-result .flip .face i,.mhbq-result .flip .face b{color:var(--rarity-ink);font-weight:900;overflow-wrap:anywhere}
.mhbq-result .flip .face i{font-style:normal;font-size:10px;line-height:1.05}
.mhbq-result .flip .face b{font-size:12px;line-height:1.16}
.mhbq-result .flip .face small{color:var(--bqr-muted);font-size:10px;font-weight:700;line-height:1.2;overflow-wrap:anywhere}
.mhbq-result .flip .face em{font-style:normal;font-size:10px;line-height:1.15;font-weight:900;color:var(--bqr-muted)}
.mhbq-result .flip:not(:disabled):active .in{transform:translateY(2px)}
.mhbq-result .next>span{white-space:nowrap}
.mhbq-result [data-beat-quest-train-again] small{display:block;margin-top:2px;font-size:12px;line-height:1.2;font-weight:700} /* 縦は3つ並んで狭いので、残りの数を2行目に出す */
@media(max-width:345px){html .mhbq-result .mhbq-ft .mhg-plate[data-beat-quest-close]{padding-inline:4px;font-size:13px;white-space:nowrap}}
.mhbq-result .next{order:6;margin:0;padding:5px 9px;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 9px / 0 stretch;background:#e1cda1;font-size:11px;line-height:1.3;font-weight:800;text-align:center}
.mhbq-result .mhbq-ft{flex:none;position:relative;padding-top:4px;padding-bottom:calc(5px + var(--mh-sa-bottom,0px));padding-inline:max(8px,var(--mh-sa-left,0px)) max(8px,var(--mh-sa-right,0px));background:#3e2c1d}
.mhbq-result :is(.mhbq-ft,.tryin) .mhg-plate,.mhbq-swap button{min-width:44px;min-height:44px;padding:4px 8px;border:0 solid transparent;border-radius:0;background:#53402c;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 28 fill / 12px / 0 stretch;color:#fff2d3;font-size:13px;font-weight:900;box-shadow:none;text-shadow:none;touch-action:manipulation}
.mhbq-result :is(.mhbq-ft,.tryin) .mhg-plate::before,.mhbq-result :is(.mhbq-ft,.tryin) .mhg-plate::after{display:none}
.mhbq-result .mhbq-ft:has(>[data-beat-quest-result-reload-note]){flex-wrap:wrap;row-gap:3px}
.mhbq-result .mhbq-ft>[data-beat-quest-result-reload-note]{flex:0 0 100%;margin:0;padding:1px 3px;text-align:center;font-size:12px;line-height:1.35;font-weight:700;color:#f0dcbf;overflow-wrap:anywhere}
.mhbq-result .mhbq-ft [data-beat-quest-close]{background:#6e512d;border-image-source:url('images/ui/beat-quest-battle/battle-btn-act.png')}
.mhbq-result :is(.mhbq-ft,.tryin) .mhg-plate:active,.mhbq-swap button:active{transform:translateY(2px)}
.mhbq-swap{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.mhbq-swap button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px}
.mhbq-swap button>img{width:64px;max-width:100%;object-fit:contain}
.mhbq-swap b{max-width:100%;overflow-wrap:anywhere;text-align:center}
.mhbq-swap small{font-size:10px;color:#fff2d3;font-weight:700;text-align:center}
@keyframes mhbqrJump{0%,100%{transform:translateY(0) scale(1,1)}30%{transform:translateY(0) scale(1.06,.92)}55%{transform:translateY(-10%) scale(.96,1.05)}80%{transform:translateY(0) scale(1.04,.96)}}
@keyframes mhbqrDroop{from{transform:translateY(0) rotate(0)}to{transform:translateY(3%) rotate(-3deg) scale(.96)}}
@keyframes mhbqrStamp{from{opacity:0}to{opacity:1}}
@keyframes mhbqrBack{from{transform:rotateY(0);visibility:visible}99%{visibility:visible}to{transform:rotateY(180deg);visibility:hidden}}
@keyframes mhbqrFace{from{transform:rotateY(-180deg)}to{transform:rotateY(0)}}
/* 落とし物の絵を大きくしても、縦は仲間・経験値と3枚の札を同じ画面で見せる。 */
.mhbq-result:not(.mhbq-wide) .mhbq-body:has(.drops) .stage{height:clamp(130px,calc(var(--mh-vh) - 480px),385px)}
@media(max-width:360px){.mhbq-result:not(.mhbq-wide) .drops{--bqr-drop-art:64px}}
/* 横・縦横ボタンの時は右を空き任せにしない。はみ出す分は本文だけが送れる。 */
.mhbq-wide.mhbq-result .mhbq-body{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);grid-template-rows:minmax(min-content,1fr);align-items:start;gap:7px;padding-top:6px}
.mhbq-wide.mhbq-result .col{display:flex;flex-direction:column;min-width:0;gap:5px}
.mhbq-wide.mhbq-result .band{flex-direction:row;gap:9px;align-items:baseline;flex-wrap:wrap}
.mhbq-wide.mhbq-result .band b{font-size:21px}
.mhbq-wide.mhbq-result .col.l{align-self:stretch}
.mhbq-wide.mhbq-result .stage{margin-inline:0;flex:1 1 145px;min-height:113px;height:auto;max-height:none;padding:11px 4.5% 4px}
.mhbq-wide.mhbq-result .show{padding:5px 8px}
.mhbq-wide.mhbq-result .show b{font-size:clamp(18px,3.3vw,25px)}
.mhbq-wide.mhbq-result .flip{min-height:96px}

/* 負けた後: 3枚の札の下の案内の行が、送らなくても全部読めるように、低い横だけ札の絵を小さくする(社長 r1223-987) */
.mhbq-wide.mhbq-result .col:has(>.next)>.drops{--bqr-drop-art:clamp(34px,calc(var(--mh-vh) - 334px),84px)}
/* 568×320 と縦横ボタンで同じ大きさになった時も、経験値の最後の行まで初めから見える。 */
.mhbq-wide.mhbq-result .mhbq-body{container:bqr-result-main / inline-size}
@container bqr-result-main (max-width:610px){
  .mhbq-wide.mhbq-result .drops{--bqr-drop-art:44px} /* 低い横: 絵を小さくして、名前と効果を下で切らない */
  .mhbq-wide.mhbq-result .stage{flex-basis:112px;min-height:112px}
  /* 短い横画面でも、案内を読んだまま経験値の3行目まで見えるようにする。 */
  .mhbq-wide.mhbq-result .col.l:has(.bqr-exp-coach:not(:empty)){gap:3px}
  .mhbq-wide.mhbq-result .col.l:has(.bqr-exp-coach:not(:empty)) .stage{flex-basis:92px;min-height:92px}
  .mhbq-wide.mhbq-result .exp{min-height:22px;grid-template-columns:21px minmax(0,1fr) auto minmax(14px,.7fr) 31px}
  .mhbq-wide.mhbq-result .exp img{height:21px;width:21px}
}

/* 道中の取得済みの札より、いま選べる3枚を先に並べる。 */
.mhbq-result .cards .flip.taken{order:1}
/* 選ぶ物が残っている間は、受け取り済みの欄(BeatQuestFarmGot)を3枚の札の下へ。上に置くと、札が下のボタンに隠れる。 */
.mhbq-result .mhbq-body:has(.flip:not(.taken)) .bqf-got{order:6}
@media(max-height:620px){
  .mhbq-result:not(.mhbq-wide) .mhbq-body:has(.flip:not(.taken)) .stage{height:94px}
}
.mhbq-wide.mhbq-result .mhbq-body:has(.drops) .col.l{align-self:start;width:100%}
/* 低い横で選ぶ物が残っている時は、3枚の札を先に見せる */
@media (orientation:landscape) and (max-height:345px){.mhbq-wide.mhbq-result .col:has(.flip:not(.taken))>:is(.drops,.next){order:-1}
 .mhbq-wide.mhbq-result .col:has(>.next){gap:3px}.mhbq-wide.mhbq-result .col:has(>.next) .flip{min-height:80px}.mhbq-wide.mhbq-result .col:has(>.next)>.next{padding-block:3px}
 .mhbq-wide.mhbq-result .col:has(>.next)>.show{padding:1px 8px}.mhbq-wide.mhbq-result .col:has(>.next)>.show b{font-size:15px;line-height:1.1}}
/* もう全部受け取った時(縦も横も): 札を小さな1行の札にして、下のボタンに隠さない。同じ見出し「入手した物」は1つにする */
.mhbq-wide.mhbq-result .col:has(>.drops):not(:has(.flip:not(.taken))) .show{order:-1}
.mhbq-result .drops:not(:has(.flip:not(.taken))) .flip{min-height:0;opacity:1}
.mhbq-result .drops:not(:has(.flip:not(.taken))) .flip .face{grid-template-columns:34px minmax(0,1fr);grid-template-rows:auto auto;align-content:center;align-items:center;gap:0 4px;padding:5px 6px}
.mhbq-result .drops:not(:has(.flip:not(.taken))) .flip .pic{grid-column:1;grid-row:1 / 3;height:34px}.mhbq-result .drops:not(:has(.flip:not(.taken))) .flip .face>:is(i,b){grid-column:2}
.mhbq-result .drops:not(:has(.flip:not(.taken))) .flip .face>:is(small,em){display:none}
.mhbq-wide.mhbq-result .drops:not(:has(.flip:not(.taken))){order:1}.mhbq-wide.mhbq-result .drops:not(:has(.flip:not(.taken)))~.bqf-got{order:2;margin:0}
.mhbq-result .drops:not(:has(.flip:not(.taken)))~.bqf-got ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:3px}.mhbq-result .drops:not(:has(.flip:not(.taken)))~.bqf-got .bqf-it{grid-template-columns:26px minmax(0,1fr);align-content:center;word-break:keep-all;overflow-wrap:anywhere;padding:2px 3px;line-height:14px;text-align:left}.mhbq-result .drops:not(:has(.flip:not(.taken)))~.bqf-got .bqf-it :is(img,svg){width:26px;height:26px}
.mhbq-result .drops:not(:has(.flip:not(.taken)))~.bqf-got>.h{display:none}
/* 縦は、画面の上に1つの見出しで、装備の札・武器・かけら・素材をまとめる(下に置くと、下のボタンに隠れて気づけない) */
.mhbq-result:not(.mhbq-wide) .drops:not(:has(.flip:not(.taken))){order:0;margin-top:6px}.mhbq-result:not(.mhbq-wide) .drops:not(:has(.flip:not(.taken)))~.bqf-got{margin:0}
.mhbq-result:not(.mhbq-wide) .mhbq-body:has(.drops):not(:has(.flip:not(.taken))) .stage{flex:1 1 0;height:auto;min-height:94px} /* 残りの高さに合わせて縮め、下の「アビリティを選ぶ」をボタンに隠さない */
@media(max-height:620px){.mhbq-result:not(.mhbq-wide) .mhbq-body:has(.drops):not(:has(.flip:not(.taken))){gap:3px;padding-bottom:3px}.mhbq-result:not(.mhbq-wide) .mhbq-body:has(.drops):not(:has(.flip:not(.taken))) .stage{min-height:84px;padding-top:4px}.mhbq-result:not(.mhbq-wide) .mhbq-body:has(.drops):not(:has(.flip:not(.taken))) .show{padding-block:2px}.mhbq-result:not(.mhbq-wide) .mhbq-body:has(.drops):not(:has(.flip:not(.taken))) .show b{font-size:17px}.mhbq-result:not(.mhbq-wide) .mhbq-body:has(.drops):not(:has(.flip:not(.taken))) .drops{margin-top:2px}}
@media (orientation:landscape) and (max-height:345px){.mhbq-wide.mhbq-result .mhbq-body:has(.drops):not(:has(.flip:not(.taken))){padding-top:3px}.mhbq-wide.mhbq-result .mhbq-body:has(.drops):not(:has(.flip:not(.taken))) .col{gap:3px}.mhbq-wide.mhbq-result .mhbq-body:has(.drops):not(:has(.flip:not(.taken))) .show{padding:1px 8px}.mhbq-wide.mhbq-result .mhbq-body:has(.drops):not(:has(.flip:not(.taken))) .show b{font-size:15px;line-height:1.1}.mhbq-wide.mhbq-result .drops:not(:has(.flip:not(.taken))) .h{margin-bottom:2px;padding:0 1px 1px;font-size:13px}.mhbq-wide.mhbq-result .drops:not(:has(.flip:not(.taken))) .flip .face{padding:2px 4px}.mhbq-wide.mhbq-result .drops:not(:has(.flip:not(.taken))) .flip .pic{height:28px}}
/* 結果からだけ開く窓。横の器（縦横ボタンを含む）の実寸で本文を収め、決める板は常に見える。 */
[data-beat-quest-drop-detail]{container:bqr-drop / size;padding:8px;background:rgba(35,27,20,.82);--bqr-rarity-ink:#403c35}
[data-beat-quest-drop-detail][data-rarity="U"]{--bqr-rarity-ink:#183f70}
[data-beat-quest-drop-detail][data-rarity="R"]{--bqr-rarity-ink:#542e70}
[data-beat-quest-drop-detail][data-rarity="L"]{--bqr-rarity-ink:#653b08}
[data-beat-quest-drop-detail]>.mh-msheet-box{width:min(100%,510px);max-width:100%;height:auto;max-height:100%;padding:0;border:1px solid #9e805b;border-radius:4px;background:#dfcba4;color:#34291c;box-shadow:0 5px 0 #2b2118}
[data-beat-quest-drop-detail] .mh-msheet-hd{min-height:37px;padding:5px 10px;border:0;background:#354339 url('images/ui/beat-quest-battle/battle-header.png') center/100% 100% no-repeat;color:#fff2d3}
[data-beat-quest-drop-detail] .mh-msheet-hd h3{font:900 16px/1.2 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
[data-beat-quest-drop-detail] .mh-msheet-bd{padding:0;overflow:auto;color:#34291c}
[data-beat-quest-drop-detail] :is(.mh-msheet-bd,.bqr-detail-paper){background:#dfcba4;color:#34291c}
[data-beat-quest-drop-detail] .bqr-detail-paper{min-width:0;padding:8px 10px;overflow-wrap:anywhere}
[data-beat-quest-drop-detail] .bqr-detail-facts{min-width:0}
[data-beat-quest-drop-detail] .bqr-detail-hero{display:grid;grid-template-columns:92px minmax(0,1fr);align-items:center;gap:6px;padding:6px 8px;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 12px / 0 stretch}
[data-beat-quest-drop-detail] .bqr-detail-art{width:92px;height:92px;display:grid;place-items:center}
[data-beat-quest-drop-detail] .bqr-detail-art>*{width:100%;height:100%;object-fit:contain}
[data-beat-quest-drop-detail] .bqr-detail-names p{margin:2px 0;font-size:12px;line-height:1.4}
[data-beat-quest-drop-detail] .bqr-detail-names .r{color:var(--bqr-rarity-ink);font-weight:900}
[data-beat-quest-drop-detail] .bqr-detail-names .r span{display:inline-block;margin-left:8px}
[data-beat-quest-drop-detail] .bqr-detail-names h4{margin:3px 0;font:900 19px/1.25 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif;color:var(--bqr-rarity-ink)}
[data-beat-quest-drop-detail] .bqr-detail-block{margin-top:7px;padding:4px 1px 0;border-top:1px solid #977b53;min-width:0}
[data-beat-quest-drop-detail] .bqr-detail-block h4,[data-beat-quest-drop-detail] .bqr-detail-tech h5{margin:0;font-size:13px;line-height:1.3;font-weight:900}
[data-beat-quest-drop-detail] .bqr-detail-block p,[data-beat-quest-drop-detail] .bqr-detail-tech li{margin:2px 0;font-size:12px;line-height:1.4}
[data-beat-quest-drop-detail] .bqr-detail-values{display:flex;flex-wrap:wrap;gap:3px 12px;margin:2px 0}
[data-beat-quest-drop-detail] .bqr-detail-values>div{display:flex;gap:3px;align-items:baseline;font-size:12px;line-height:1.4}
[data-beat-quest-drop-detail] .bqr-detail-values dd{margin:0;font-weight:900;font-variant-numeric:tabular-nums}
[data-beat-quest-drop-detail] .bqr-compare-party{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}
[data-beat-quest-drop-detail] .bqr-compare-party button{min-width:44px;min-height:44px;max-width:100%;padding:4px 7px;border:1px solid #846339;border-radius:2px;background:#e1cda5;color:#34291c;font:inherit;font-size:12px;overflow-wrap:anywhere}
[data-beat-quest-drop-detail] .bqr-compare-party button[aria-pressed="true"]{background:#3c4c37;color:#fff4d4}
[data-beat-quest-drop-detail] .bqr-compare-names{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:4px}
[data-beat-quest-drop-detail] .bqr-compare-names>div{display:grid;justify-items:center;align-content:start;gap:2px;min-width:0;padding:4px;background:#e2cca2;border-top:1px solid #a88b5c;text-align:center;font-size:12px}
[data-beat-quest-drop-detail] .bqr-compare-names>div+div{background:#f1ddb5}
[data-beat-quest-drop-detail] .bqr-compare-names img,[data-beat-quest-drop-detail] .bqr-compare-names svg{width:36px;height:36px;object-fit:contain}
[data-beat-quest-drop-detail] .bqr-compare table{width:100%;table-layout:fixed;font-size:12px;line-height:1.35;border-collapse:collapse;margin:3px 0}
[data-beat-quest-drop-detail] .bqr-compare :is(th,td){padding:3px;border-bottom:1px solid #ae946d;text-align:center;overflow-wrap:anywhere}
[data-beat-quest-drop-detail] .bqr-compare th{text-align:left}
[data-beat-quest-drop-detail] .bqr-detail-tech{padding:4px 0}
[data-beat-quest-drop-detail] .bqr-detail-tech+.bqr-detail-tech{border-top:1px solid #ac9168}
[data-beat-quest-drop-detail] .bqr-detail-tech ul{margin:2px 0;padding:0 0 0 15px;list-style:disc}
[data-beat-quest-drop-detail] .bqr-detail-tech ul:empty{display:none}
[data-beat-quest-drop-detail] .mh-msheet-ft{display:block;padding:5px 8px;background:#403423;border:0}
[data-beat-quest-drop-detail] .bqr-detail-foot p{margin:1px 0 4px;color:#fff2d3;font-size:12px;line-height:1.3;overflow-wrap:anywhere}
[data-beat-quest-drop-detail] .bqr-detail-actions{display:flex;gap:6px}
[data-beat-quest-drop-detail] .bqr-detail-actions button{flex:1 1 0;min-width:44px;min-height:44px;padding:4px 6px;border:0 solid transparent;border-radius:0;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 28 fill / 12px / 0 stretch;box-shadow:none;background:#53402c;color:#fff2d3;text-shadow:none}
[data-beat-quest-drop-detail] .bqr-detail-actions button.go{border-image-source:url('images/ui/beat-quest-battle/battle-btn-act.png')}
[data-beat-quest-drop-detail] .bqr-detail-actions button:disabled{border-image-source:url('images/ui/beat-quest-battle/battle-btn-disabled.png');opacity:.8}
[data-beat-quest-drop-detail] :is(.mh-msheet-bd,.mh-msheet-btn):focus-visible{outline:2px solid #a36b2f;outline-offset:-4px}
@container bqr-drop (min-width:510px) and (max-height:450px){
  [data-beat-quest-drop-detail]>.mh-msheet-box{width:min(100%,620px)}
  [data-beat-quest-drop-detail] .bqr-detail-paper{display:grid;grid-template-columns:minmax(142px,.43fr) minmax(0,1fr);align-items:start;gap:8px}
  [data-beat-quest-drop-detail] .bqr-detail-hero{position:sticky;top:0;display:flex;flex-direction:column;align-items:stretch;gap:2px}
  [data-beat-quest-drop-detail] .bqr-detail-art{align-self:center}
  [data-beat-quest-drop-detail] .bqr-detail-facts>.bqr-detail-block:first-child{margin-top:0;border-top:0}
}
@container bqr-drop (max-height:350px){
  [data-beat-quest-drop-detail]>.mh-msheet-box{width:min(100%,620px)}
  [data-beat-quest-drop-detail] .bqr-detail-paper{padding:5px 8px}
  [data-beat-quest-drop-detail] .bqr-detail-hero{grid-template-columns:72px minmax(0,1fr)}
  [data-beat-quest-drop-detail] .bqr-detail-art{width:72px;height:72px}
}

@media (prefers-reduced-motion:reduce){
  .mhbq-result .flip .back{display:none;animation:none}
  .mhbq-result .flip .face,.mhbq-result .stage .art,.mhbq-result .stamp{animation:none!important;transform:none}
  .mhbq-result .exp :is(.bar i,.up){transition:none}
}
`;

// 60-app.jsx が使う(ビートクエストの画面の曲の場面が替わったら BGM の effect を走り直させる・r1213-005。場面は 39-beat-quest.jsx の beatQuestSetBgmScene)
const useBeatQuestBgmScene = () => {
  const [scene, setScene] = React.useState(beatQuestBgmSceneNow);
  React.useEffect(() => { beatQuestBgmListeners.add(setScene); setScene(beatQuestBgmSceneNow); return () => { beatQuestBgmListeners.delete(setScene); }; }, []);
  return scene;
};
// 今週のボスが替わるまでの日数(月曜4時に替わる・1日を切っても「あと1日」)
const beatQuestWeekDaysLeft = (nowMs = Date.now()) => {
  const start = Date.parse(`${beatQuestWeekKey(nowMs)}T04:00:00+09:00`);
  return Number.isFinite(start) ? Math.max(1, Math.ceil((start + 7 * 86400000 - nowMs) / 86400000)) : 7;
};
// 段ごとの強さ(r1213-005 社長「今週のボスの難易度別の強さがわからない」)。敵の数字はネタバレなので、ふつう(HARD)との比べだけ言葉で出す。
//   中身は 39-beat-quest-turn.jsx の beatQuestTurnStart(体力 ×0.7/1/1.35・攻撃 ×0.8/1/1.25・技の段の上限)と beatQuestTechChart(譜面の形)
const BEAT_QUEST_DIFF_INFO = Object.freeze({
  NORMAL: Object.freeze({ word: 'やさしい', pips: 1, foe: 'ライフ 少なめ・攻撃 弱め', chart: 'やさしい(長い間・強い拍が少ない)' }),
  HARD: Object.freeze({ word: 'ふつう', pips: 2, foe: 'ライフ・攻撃 ふつう', chart: 'ふつう(16分と空中が少し)' }),
  EXPERT: Object.freeze({ word: '難しい', pips: 3, foe: 'ライフ 多め・攻撃 強め', chart: '難しい(16分と空中が多い)' }),
  MASTER: Object.freeze({ word: 'とても難しい', pips: 4, foe: 'ライフ とても多い・攻撃 とても強い', chart: 'とても難しい(16分の同時押しと空中)' }),
  HELL: Object.freeze({ word: '最難関', pips: 5, foe: 'ライフ・攻撃 最大', chart: '最難関(6連符・空中が最多)' }),
});
// 報酬の1行(覚醒の魂は装備を出した後・ランキングは段の倍率)
// 経験値の倍率と落とし物のレア度(39-beat-quest-turn.jsx の BEAT_QUEST_TIER_POWER)を言葉で
const beatQuestDiffReward = (d) => {
  const T = Math.max(1, BEAT_QUEST_DIFFS.indexOf(d) + 1), P = typeof BEAT_QUEST_TIER_POWER === 'object' ? BEAT_QUEST_TIER_POWER : null;
  const exp = P ? P.exp[T] : 1, rare = P ? P.rare[T] * P.legend[T] : 1;
  return [
    `経験値 ×${exp}`,
    rare >= 3 ? '伝説が出やすい' : rare >= 1.5 ? 'レア以上が出やすい' : rare > 1 ? 'レア以上が少し出やすい' : rare < 1 ? '戦利品は少なめ' : '',
    (typeof beatQuestAwakeMatsOn === 'function' && beatQuestAwakeMatsOn()) ? '覚醒の魂' : '',
    `ランキング ×${BEAT_QUEST_RANK_MUL[T] || 1}`,
  ].filter(Boolean).join('・');
};
// ── 遊び方の案内(r1213-001 追記13 社長「いきなりすぎるから1話めの流れからチュートリアルいれたほうがいい」) ──
// 物語の流れの中で、短い台詞の吹き出しと、指す物を光らせる枠で教える。押すのは本物のボタン(案内用のボタンは作らない)。演奏は止めない。
// 場面の表: docs/progress/beat-quest-tutorial-2026-12-13/README.md。目印は戦いの画面の担当と合わせた名前(12/13)。
// 見た案内は新しいキー mh_beat_quest_tutorial_v2 = { v: 1, seen: [id…] } に足す(ほかのキーは触らない・壊れた値は空として読む)
const BEAT_QUEST_TUTORIAL_KEY = 'mh_beat_quest_tutorial_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const beatQuestTutorialNormalize = (raw) => {
  const seen = raw && typeof raw === 'object' && Array.isArray(raw.seen) ? raw.seen.filter((x) => typeof x === 'string' && /^[a-z0-9-]{1,24}$/.test(x)) : [];
  return { v: 1, seen: [...new Set(seen)].slice(0, 64) };
};
let beatQuestTutorialCache = null; // 読めたら { v, seen }。読む前・読めないときは null(読めない間は案内を出さない)
const beatQuestTutorialLoad = async () => {
  if (beatQuestTutorialCache) return beatQuestTutorialCache;
  try { beatQuestTutorialCache = beatQuestTutorialNormalize(await storeGet(BEAT_QUEST_TUTORIAL_KEY, null)); } catch (_) { return null; }
  return beatQuestTutorialCache;
};
const beatQuestTutorialMark = async (id) => {
  const cur = await beatQuestTutorialLoad(); if (!cur || cur.seen.includes(id)) return;
  beatQuestTutorialCache = beatQuestTutorialNormalize({ seen: [...cur.seen, id] });
  try { await storeSet(BEAT_QUEST_TUTORIAL_KEY, beatQuestTutorialCache, false); } catch (_) { /* 書けなくても遊びは止めない(この起動の間は出さない) */ }
};
// 案内をやめたか(r1226-247)。{ v: 1, stop }。やめても物語と記録はそのまま。入口の「案内」からまた見られる(beatQuestGuideRestart)。見た印(mh_beat_quest_tutorial_v2)とは別のキー
const BEAT_QUEST_GUIDE_KEY = 'mh_beat_quest_guide_v1';
let beatQuestGuideCache = null; // 読めない間は null(案内を出さない・縛らない)
const beatQuestGuideLoad = async () => {
  if (beatQuestGuideCache) return beatQuestGuideCache;
  try { const v = await storeGet(BEAT_QUEST_GUIDE_KEY, null); beatQuestGuideCache = { v: 1, stop: !!(v && typeof v === 'object' && v.stop === true) }; } catch (_) { return null; }
  return beatQuestGuideCache;
};
const beatQuestGuideStop = async (stop = true) => { beatQuestGuideCache = { v: 1, stop }; try { await storeSet(BEAT_QUEST_GUIDE_KEY, beatQuestGuideCache, false); } catch (_) { /* 書けなくても、この起動の間はやめたまま */ } };
// また見る: やめた印を戻し、見た印も空にする。縛る段は、第3話まで初めて進めている人にだけ出る
const beatQuestGuideRestart = async () => {
  await beatQuestGuideStop(false); beatQuestTutorialCache = beatQuestTutorialNormalize({ seen: [] });
  try { await storeSet(BEAT_QUEST_TUTORIAL_KEY, beatQuestTutorialCache, false); } catch (_) { /* この起動の間は出る */ }
  window.dispatchEvent(new Event('mh-beat-quest-guide'));
};
// 入口の頭の札に、やめた人にだけ出す
const BeatQuestGuideAgain = () => {
  const [off, setOff] = React.useState(!!(beatQuestGuideCache && beatQuestGuideCache.stop));
  React.useEffect(() => { let alive = true; void beatQuestGuideLoad().then((v) => { if (alive) setOff(!!(v && v.stop)); }); return () => { alive = false; }; }, []);
  return off ? <button type="button" data-beat-quest-guide-again onClick={() => { setOff(false); void beatQuestGuideRestart(); }}
    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-900/80 leading-none text-slate-100" style={{ paddingInline: 7 }}><span className="whitespace-nowrap text-[10px] font-bold">案内</span></button> : null;
};
// c … { b(戦い), last, ep(物語の話・戦い中), story(進み具合), live(演奏の状態), noGear, guide(第1〜3話を初めて進めている人), step(何戦目か・0から), boss }
// 案内は2種類だけ(r1226-256)。どちらも、まわりは暗くしない(r1226-235)
//   tap … 押してもらう案内。光る金ぶち+矢印+「◯◯を押す」。true なら sel その物、文字なら矢印の先。lock … そこだけ押せる(guide の人だけ)
//   read … 読むだけの案内。指す物は細い線。吹き出しの「次へ ▶」か、画面のどこかを押すと進む
//   押した・読んだ時にだけ「見た」になる(閉じる・回す・戻る、では消えない)。also … 一緒に見た事にする / later … 押しても、まだ見た事にしない
const beatQuestCoachTurn = (c) => c.b && !c.b.over && !(c.live && c.live.playing);
const BEAT_QUEST_TUTORIAL_STEPS = Object.freeze([
  // 味方の番: 技を選ぶ → 予測ダメージ → 攻撃する
  { id: 'b1-pick', t: (x) => `まずは|「${x.name || '技'}」を|押す`, tap: true, lock: true, later: true, sel: '[data-beat-quest-techs]:not(:has([aria-pressed="true"])) .bqv-tech:not(.rest):enabled', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) },
  { id: 'b1-dmg', t: (x) => `上手に叩くほど、|大きくなります。${x.foe ? `||敵のライフ ${x.foe} |以上で|倒せます` : ''}`, read: true, sel: '.bqp-pred:not(.heal)', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) },
  { id: 'b1-go', t: (x) => `「${x.go || '攻撃する'}」を|押す`, tap: true, lock: true, also: 'b1-pick', sel: '[data-beat-quest-techs] ~ .bqv-options [data-beat-quest-go]:enabled', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) },
  // 敵の番: 何もしない(1つの数字) → 防御(幅) → 防御する
  { id: 'b2-idle', t: '「何もしない」を|押す', tap: true, lock: true, sel: '[data-beat-quest-guard-acts] [data-beat-quest-idle-pick][aria-pressed="false"]', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) },
  { id: 'b2-num', t: '何もしないと、|この数字を|そのまま受けます', read: true, sel: '.bqv-camp:has([data-beat-quest-idle-pick][aria-pressed="true"]) .bqp-next.now', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) && c.seen.includes('b2-idle') },
  { id: 'b2-guard', t: '「防御」を|押す', tap: true, lock: true, sel: '[data-beat-quest-guard-pick][aria-pressed="false"]', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) && c.seen.includes('b2-idle') },
  { id: 'b2-go', t: '「防御する」を|押す', tap: true, lock: true, sel: '[data-beat-quest-guard]', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) && c.seen.includes('b2-idle') },
  // 山場: もらった武器を装備する → その技
  { id: 'b3-wear', t: '「装備する」を|押す', tap: true, lock: true, sel: '[data-beat-quest-gift-wear]:enabled', when: (c) => c.guide && c.ep === 1 },
  { id: 'b3-arm', t: (x) => `槍の技|「${x.name || ''}」を|押す`, tap: true, lock: true, later: true, sel: '[data-beat-quest-techs] .bqv-tech[data-tech-from="arm"]:enabled[aria-pressed="false"]', when: (c) => c.guide && c.ep === 1 && c.boss && beatQuestCoachTurn(c) },
  { id: 'b3-go', t: (x) => `「${x.go || '攻撃する'}」を|押す`, tap: true, lock: true, also: 'b3-arm', sel: '[data-beat-quest-techs]:has(.bqv-tech[data-tech-from="arm"][aria-pressed="true"]) ~ .bqv-options [data-beat-quest-go]:enabled', when: (c) => c.guide && c.ep === 1 && c.boss && beatQuestCoachTurn(c) },
  // 使える技が減った時・倒せる時・EX
  { id: 'guts-low', t: 'ガッツが足りない技は、|「ガッツをためる」', tap: true, sel: '[data-beat-quest-techs]:has(.bqv-tech:disabled) [data-beat-quest-rest-pick]', when: (c) => c.ep >= 1 && c.ep <= 3 && beatQuestCoachTurn(c) },
  { id: 'kill-able', t: '撃破可能||その技で|倒せます', read: true, sel: '.bqp-pred em', when: (c) => c.ep >= 1 && c.ep <= 3 && beatQuestCoachTurn(c) && c.b.log.length >= 1 },
  { id: 'ex-full', t: 'EX が満タン。|押すと|撃てます', tap: true, sel: '[data-beat-quest-ex-pick]', when: beatQuestCoachTurn },
  { id: 'ex-gauge', t: 'EX ゲージ。|叩くとたまり、|満タンで|大技を撃てます', read: true, sel: '[data-beat-quest-ex-gauge]:not([data-beat-quest-ex-gauge="0"])', when: (c) => beatQuestCoachTurn(c) && c.b.log.length >= 1 },
  { id: 'ep1-exp', t: '叩いた分だけ、|経験値が入ります', read: true, sel: '[data-beat-quest-run-result] .exps', when: (c) => c.resultStory === 1 },
  { id: 'ep2-order', t: 'すばやさの|高い順に|動きます', read: true, sel: '[data-beat-quest-order-wide],[data-beat-quest-order]', when: (c) => c.ep === 2 && beatQuestCoachTurn(c) && c.b.log.length >= 1 },
  // 次の話へ(第3話の入口まで): 地図を開く → 話の点 → 出発
  { id: 'next2-spot', t: '次は|第2話を|押す', tap: true, lock: true, later: true, sel: '[data-beat-quest-story-ep="2"][data-open]:not([data-done]):not([aria-pressed="true"])', when: (c) => c.guide && c.next === 2 },
  { id: 'next2-go', t: '「出発」を|押す', tap: true, lock: true, also: 'next2-spot', sel: '.mhbq-map:has([data-beat-quest-story-ep="2"][data-open][aria-pressed="true"]) [data-beat-quest-map-go]:enabled', when: (c) => c.guide && c.next === 2 },
  { id: 'next3-spot', t: '次は|第3話を|押す', tap: true, lock: true, later: true, sel: '[data-beat-quest-story-ep="3"][data-open]:not([data-done]):not([aria-pressed="true"])', when: (c) => c.guide && c.next === 3 },
  { id: 'next3-go', t: '「出発」を|押す', tap: true, lock: true, also: 'next3-spot', sel: '.mhbq-map:has([data-beat-quest-story-ep="3"][data-open][aria-pressed="true"]) [data-beat-quest-map-go]:enabled', when: (c) => c.guide && c.next === 3 },
  { id: 'ep3-techs', t: '戦いで使う技は、|ここで選べます', tap: true, sel: '[data-beat-quest-techs-open]', when: (c) => c.story && c.story.cleared.includes(2) },
  { id: 'wpn-drop', t: 'はじめての武器。|装備すると、|この武器の技を|使えます', read: true, sel: '[data-beat-quest-drop-weapon]', when: (c) => !c.noGear },
  { id: 'drops', t: '戦利品を|1つ選ぶ', tap: '[data-beat-quest-result-drop]:not([disabled])', sel: '[data-beat-quest-result-drops]:has(.flip:not(.taken))', when: (c) => !c.noGear },
  { id: 'gear', t: '拾った物は、|「装備」で|付けられます', tap: true, sel: '[data-beat-quest-gear-open]', when: (c) => !c.noGear && c.seen.includes('drops') },
  { id: 'element', t: '属性の相性で、|ダメージが|変わります', read: true, sel: '.bqv-chip.good,.bqv-chip.weak', when: (c) => beatQuestCoachTurn(c) && !!(c.story && c.story.cleared.includes(2)) },
  { id: 'train', t: '修行の場。|Lv を上げられます', read: true, sel: '[data-beat-quest-train][data-open]', when: () => false },
  { id: 'weekly', t: '週替わりの|強い相手です。|ダメージで|順位が付きます', read: true, sel: '[data-beat-quest-start]', when: (c) => c.story && c.story.cleared.includes(10) },
  // 装備の仕組み(LEVEL-AND-TECH-PLAN.md §16-11・社長 12/14「装備とかその辺の仕組みが変わるなら、チュートリアルを足さないとね」)。初めての場面ごとに1つ
  { id: 'gear-slots', t: '武器は|使える技が増え、|ほかの枠は|能力が上がります', read: true, sel: '[data-beat-quest-gear="loadout"] [data-beat-quest-gear-slots]', when: (c) => !c.noGear },
  { id: 'gear-sub', t: 'サブ武器の技も、|1本につき1つ|使えます', read: true, sel: '[data-beat-quest-gear-subs] figure:not(.shut) [data-beat-quest-gear-sub]', when: (c) => !c.noGear && c.seen.includes('gear-slots') },
  { id: 'tech-wpn', t: '武器の技も|選べます。|強い技ほど、|譜面が|難しくなります', read: true, sel: '[data-beat-quest-tech-sheet] .mhqb-tech:has(em.wp)', when: (c) => !c.noGear },
  { id: 'wpn-up', t: '熟練で、|武器の技が|進化しました。|前の段も|選べます', read: true, sel: '[data-beat-quest-gear-wield]', when: (c) => !c.noGear && c.wup },
  { id: 'forge', t: 'かけらを使うと、|選んだ装備が|強くなります', read: true, sel: '[data-beat-quest-gear-forge-tabs],[data-beat-quest-wforge-tabs]', when: (c) => !c.noGear },
]);
const BEAT_QUEST_TUTORIAL_WHO = Object.freeze({ takt: 'タクト', mua: 'みゅあ' });
// はじめての戦いの最初の番か、もらった武器の技を初めて選ぶ山場の番か(戦いの画面が、何も選ばずに始めるかを決める)。印を読めていない時・案内をやめた人・もう攻撃した人は、今までどおり最初から1つ選ぶ
const beatQuestFirstPickOn = (run) => !!(run && run.story === 1 && run.firstClear && !run.ended && beatQuestGuideCache && !beatQuestGuideCache.stop && beatQuestTutorialCache && (!beatQuestTutorialCache.seen.includes('b1-go') || (run.step === run.foes.length - 1 && !beatQuestTutorialCache.seen.includes('b3-go'))));
// 出ている物のうち、見えている最初の1つ(隠れた要素・大きさ0は指さない)
// 横の地図だけ、点の上から右の説明札の下へ案内を移す。座標は表示上の向きにそろえる。
const beatQuestCoachMapSeat = (stepId, el) => {
  if (stepId !== 'next2-spot' && stepId !== 'next3-spot') return null;
  const map = el.closest('[data-beat-quest-map][data-beat-quest-wide="1"]');
  const card = map?.querySelector('[data-beat-quest-map-card]');
  if (!card) return null;
  const turned = beatQuestCoachRotated(), rect = beatQuestCoachRectOf(card);
  const vw = turned ? window.innerHeight : window.innerWidth, vh = turned ? window.innerWidth : window.innerHeight;
  const left = Math.max(8, rect.left), width = Math.min(300, rect.width, vw - left - 8), spare = vh - rect.bottom;
  if (width < 120 || spare < 56) return null;
  const compact = spare < 88;
  return { left, width, top: rect.bottom + (compact ? 4 : 10), turned, compact };
};
// 画面の名前の所(「案内をやめる」をここに重ねて出す。押す物が無い所)
const beatQuestCoachHead = () => { const el = document.querySelector('.mhbq .mh-screen-head h2,.mhbq-map .mh-screen-head h2,.mhqg .mh-screen-head h2,.mh-screen-head h2'), q = el ? beatQuestCoachRectOf(el) : null; return q && q.width > 4 ? { left: q.left, top: q.top, width: q.width, height: q.height } : null; };
const beatQuestTutorialTarget = (sel, stepId, tapSel) => {
  if (typeof document === 'undefined') return null;
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(); if (!(r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight)) continue;
    // 演出などの上に重なった物に隠れていたら指さない(案内の枠と吹き出しは押せない作りなので、下の物が拾える)
    const x = Math.max(1, Math.min(window.innerWidth - 2, r.left + r.width / 2)), y = Math.max(1, Math.min(window.innerHeight - 2, r.top + Math.min(r.height / 2, 24)));
    const top = document.elementFromPoint(x, y); if (top && !el.contains(top) && !top.contains(el) && !(['kill-able', 'b1-dmg', 'b2-num'].includes(stepId) && el.closest('.bqp-field')?.contains(top))) continue; // 予想の字は押せない物なので、下の絵が拾われる
    // 窓(技セットなど)の中の物を指すときは、案内を窓より手前に出す(dlg)
    const mapSeat = beatQuestCoachMapSeat(stepId, el);
    let shown = beatQuestCoachRotated() ? beatQuestCoachRectOf(el) : r;
    // 結果の戦利品: 囲みは、送れる本文の見えている所まで。下の「受け取らない」を囲まない
    const pane = stepId === 'drops' ? el.closest('.mhbq-body') : null, box = pane ? beatQuestCoachRectOf(pane) : null;
    if (box) { const top = Math.max(shown.top, box.top), bottom = Math.min(shown.bottom, box.bottom); if (bottom - top > 24) shown = { left: shown.left, right: shown.right, width: shown.width, top, bottom, height: bottom - top }; }
    return { left: shown.left, top: shown.top, width: shown.width, height: shown.height, bottom: shown.bottom, right: shown.right, mapSeat, turned: beatQuestCoachRotated(), head: beatQuestCoachHead(), at: typeof tapSel === 'string' && document.querySelector(tapSel) ? beatQuestCoachRectOf(document.querySelector(tapSel)) : null, el, go: el.getAttribute('data-beat-quest-go') || '', name: el.getAttribute('data-tech-name') || '', dlg: !!el.closest('[role="dialog"]') };
  }
  return null;
};
// 演奏の頭の説明(社長 12/15「説明中にノーツが流れてくる。まず説明して、そのあとに『叩いてみて』」・攻め・守り・わざとガッツ、説明が出るたび同じ)。
//   演奏の部品は曲を鳴らす直前に beatQuestPlayGate(quest) を呼び、Promise が返ったら済むまで曲もノーツも始めない(30-rhythm-play.jsx)。
//   説明は演奏の部品の手前(BeatQuestPlayGateView)に出し、「次へ」で「叩いてみて！」に替えて動き出す。1つの説明は1回だけ(遊び方の案内と同じ印 mh_beat_quest_tutorial_v2 の seen)。
//   物語の頭(第1〜3話)だけで出す(もう先へ進んでいる人には出さない)
const beatQuestCoachRotated = () => typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
const beatQuestCoachRectOf = (el) => (beatQuestCoachRotated() && typeof RHYTHM_VIEW_ROTATION.rectOf === 'function' ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect());
const beatQuestCoachHost = () => (typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : document.body) || document.body;
const BEAT_QUEST_PLAY_GATE_STEPS = Object.freeze([
  { id: 'ep1-notes', who: 'mua', lines: ['流れてくる音符を、|叩くたびに攻撃だよ！', '上手に叩くほど、|ダメージが大きくなるんだって'], when: (q) => q.ep === 1 && !q.foe && !q.sup },
  // クリティカル(台帳 r1218-002・社長 12/18 10:52「最初のバトルチュートリアルでクリティカルとかスーパークリティカルの仕組みは教えてほしい」)。
  //   第1話の2回目の攻撃の頭(1回目は ep1-notes)。どの攻撃のわざでも出るので、相棒がクリティカルの型のわざを持たなくても出す
  { id: 'ep1-crit', who: 'takt', lines: ['MARVELOUS が|多いほど、|クリティカルが|出やすくなります', '全部 MARVELOUS なら、|スーパークリティカル！'], when: (q) => q.ep === 1 && !q.foe && !q.sup },
  { id: 'play-guard', who: 'mua', lines: ['敵の攻撃も音符で飛んでくるよ！', '叩いた分だけ、|ダメージを防げるの'], when: (q) => q.ep >= 1 && q.ep <= 3 && q.foe },
  { id: 'play-guts', who: 'takt', lines: (q) => ['技を出すと、ガッツを使います。', `この技はガッツを${Math.round(Number(q.cost) || 0)}使います。`, '強い技ほど、|たくさん使います'], when: (q) => q.ep >= 2 && q.ep <= 3 && !q.foe && !q.sup },
  { id: 'play-support', who: 'takt', lines: ['回復や応援のわざも、音符を叩いて出します', '上手に叩くほど、よく効きます'], when: (q) => q.ep >= 1 && q.ep <= 3 && q.sup },
]);
const BEAT_QUEST_PLAY_GATE = { cur: null, subs: new Set() }; // cur … { step, quest, resolve }
const beatQuestPlayGateEmit = () => { BEAT_QUEST_PLAY_GATE.subs.forEach((f) => { try { f(BEAT_QUEST_PLAY_GATE.cur); } catch (_) { /* 外れた部品 */ } }); };
const beatQuestPlayGateEnd = () => { const cur = BEAT_QUEST_PLAY_GATE.cur; if (!cur) return; BEAT_QUEST_PLAY_GATE.cur = null; void beatQuestTutorialMark(cur.step.id); beatQuestPlayGateEmit(); cur.resolve(true); };
// 説明が要らない番は null(待たない)。読めない・印が読めていないときも出さない(遊びは止めない)
const beatQuestPlayGate = (quest) => {
  const tut = beatQuestTutorialCache;
  if (!quest || !quest.turn || !tut || !beatQuestGuideCache || beatQuestGuideCache.stop || !(Number(quest.ep) > 0)) return null;
  const step = BEAT_QUEST_PLAY_GATE_STEPS.find((x) => !tut.seen.includes(x.id) && (() => { try { return x.when(quest); } catch (_) { return false; } })());
  if (!step) return null;
  if (BEAT_QUEST_PLAY_GATE.cur) beatQuestPlayGateEnd();
  return new Promise((resolve) => { BEAT_QUEST_PLAY_GATE.cur = { step, quest, resolve }; beatQuestPlayGateEmit(); });
};
const BeatQuestPlayGateView = () => {
  const [cur, setCur] = React.useState(BEAT_QUEST_PLAY_GATE.cur);
  const [go, setGo] = React.useState(0); // 「叩いてみて！」を出している回
  React.useEffect(() => {
    const f = (c) => setCur(c); BEAT_QUEST_PLAY_GATE.subs.add(f); setCur(BEAT_QUEST_PLAY_GATE.cur);
    // 演奏を離れたら待ちをほどく(曲は演奏の部品が止める)
    return () => { BEAT_QUEST_PLAY_GATE.subs.delete(f); if (BEAT_QUEST_PLAY_GATE.cur) beatQuestPlayGateEnd(); };
  }, []);
  React.useEffect(() => { if (!go) return undefined; const t = setTimeout(() => setGo(0), 1300); return () => clearTimeout(t); }, [go]);
  if (typeof ReactDOM === 'undefined' || !ReactDOM.createPortal || typeof document === 'undefined') return null;
  if (!cur && !go) return null;
  const next = (e) => { if (e) { e.stopPropagation(); e.preventDefault(); } setGo(Date.now()); beatQuestPlayGateEnd(); };
  const lines = cur ? (typeof cur.step.lines === 'function' ? cur.step.lines(cur.quest) : cur.step.lines) : [];
  return ReactDOM.createPortal(
    <div data-beat-quest-play-gate={cur ? cur.step.id : 'go'} aria-live="polite" style={{ position: 'fixed', inset: 0, zIndex: 80, pointerEvents: cur ? 'auto' : 'none' }}
      onPointerDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
      <style>{BEAT_QUEST_COACH_CSS}{BEAT_QUEST_TRAVEL_CSS}</style>
      {cur ? (
        <div className="mhbq-gate">
          <div className="mhbq-coach-bubble mhbq-gate-box" role="dialog" aria-label="遊び方">
            <small>{BEAT_QUEST_TUTORIAL_WHO[cur.step.who] || ''}</small>
            {lines.map((t, i) => <b key={i}>{String(t).split('|').map((x, k) => <span key={k} style={{ display: 'inline-block' }}>{x}</span>)}</b>)}
            <p className="hint">曲は止まっています</p>
            <PlateButton data-beat-quest-play-gate-next onClick={next}>次へ</PlateButton>
          </div>
        </div>
      ) : <b className="mhbq-gate-go" data-beat-quest-play-gate-go>叩いてみて！</b>}
    </div>, beatQuestCoachHost());
};
// クエストの画面の一番外側に1つだけ置く(戦い・演奏・地図・結果のどの画面でも、出ている目印を探して指す)。
//   表の前の物から順に、条件に合って目印が出ている最初の1つを出す。
//   縛り(lock)は、指す物が画面に見えていて押せる間だけ。見えない・押せない・演奏中・保存できなかった・ほかの窓が上に出た時は、案内ごと引っ込んで全部押せる。
//   戻る・縦横ボタン・窓の中・「案内をやめる」は、いつも押せる。6回続けて違う所を押したら、その段の縛りを外す(行き止まりにしない)
const BEAT_QUEST_COACH_FREE = '[data-beat-quest-guide],[data-mh-back],.mh-screen-head button,[data-rhythm-orientation-toggle],[data-beat-quest-turn-again]';
const beatQuestCoachArrow = <svg viewBox="0 0 44 40" aria-hidden="true"><path d="M14 3h16v15h11L22 37 3 18h11Z" fill="#ffd23f" stroke="#3a1a0c" strokeWidth="3" strokeLinejoin="round" /></svg>;
const BeatQuestCoach = () => {
  const st = useBeatQuestStore();
  const [tut, setTut] = React.useState(beatQuestTutorialCache);
  const [guide, setGuide] = React.useState(beatQuestGuideCache);
  const [story, setStory] = React.useState(null);
  const [show, setShow] = React.useState(null); // { step, r, text }
  const [flash, setFlash] = React.useState(0), [ask, setAsk] = React.useState(false);
  const stRef = React.useRef(st), askRef = React.useRef(false), nextRef = React.useRef(null); stRef.current = st; askRef.current = ask;
  React.useEffect(() => {
    let alive = true;
    const tutLoad = () => { void beatQuestTutorialLoad().then((v) => { if (alive) setTut(v); }); void beatQuestGuideLoad().then((v) => { if (alive) setGuide(v); }); };
    const load = () => { void beatQuestStoryLoad().then((v) => { if (alive) setStory(v); }); };
    tutLoad(); load(); window.addEventListener('mh-beat-quest-story', load); window.addEventListener('mh-beat-quest-guide', tutLoad);
    return () => { alive = false; window.removeEventListener('mh-beat-quest-story', load); window.removeEventListener('mh-beat-quest-guide', tutLoad); };
  }, []);
  React.useEffect(() => {
    if (!tut || !guide || guide.stop) { setShow(null); return undefined; }
    let cur = null, wrong = 0, loose = '';
    const see = (step) => { [step.id, step.also].filter(Boolean).forEach((id) => { void beatQuestTutorialMark(id); if (!tut.seen.includes(id)) tut.seen.push(id); }); };
    const drop = () => { cur = null; wrong = 0; setShow(null); };
    const put = (step, r, c) => {
      const x = { name: r.name, go: r.go, foe: c.b ? c.b.foe.hp : 0 }, own = step.id === 'drops' ? r.el.getAttribute('data-bq-drop-capacity-coach') : '', text = own || (typeof step.t === 'function' ? step.t(x) : step.t);
      const key = JSON.stringify([step.id, text, r.left, r.top, r.width, r.height, r.turned, r.at && [r.at.left, r.at.top], r.mapSeat, window.innerWidth, window.innerHeight]);
      setShow((o) => (o && o.key === key ? o : { key, step, r, text }));
    };
    const tick = () => {
      if (askRef.current) return; // 「案内をやめますか」の間は、そのまま待つ
      if (document.querySelector('[data-beat-quest-train-intro],[data-beat-quest-turn-lost]')) { if (cur) drop(); return; } // 保存できなかった知らせの間も、縛らない
      const s = stRef.current, b = s.battle, run = b && b.run, done = (story && story.cleared) || [];
      const live = typeof BEAT_QUEST_TURN_LIVE !== 'undefined' ? BEAT_QUEST_TURN_LIVE : null;
      // guide … 第1〜3話を初めて進めている人(もう進めている人・やり直しの人には縛りを出さない)
      const c = { b: b && !(run && run.ended) ? b : null, ep: run && !run.ended ? Number(run.story) || 0 : 0, resultStory: run && run.ended ? Number(run.story) || 0 : 0,
        guide: !!story && !done.includes(3) && (!done.length || tut.seen.includes('b1-go')) && (!run || run.ended || run.firstClear === true), next: done.includes(2) ? 3 : done.includes(1) ? 2 : 0,
        boss: !!(run && Array.isArray(run.foes) && run.step === run.foes.length - 1), story, live, noGear: beatQuestNoGear(), seen: tut.seen, wup: !!(s.wup && s.wup.n > 0) };
      // 全部見終わったら見回りをやめる(ミハリ 12/13: 演奏中の重さ)
      if (!cur && BEAT_QUEST_TUTORIAL_STEPS.every((x) => tut.seen.includes(x.id))) { clearInterval(id); return; }
      if (live && live.playing) { if (cur) drop(); return; } // 演奏中は、案内も縛りも出さない(画面を探す処理を演奏に重ねない)
      if (cur) {
        const r = beatQuestTutorialTarget(cur.sel, cur.id, cur.tap);
        let on = false; try { on = !!r && !!cur.when(c); } catch (_) { on = false; }
        if (on) { put(cur, r, c); return; }
        if (cur.tap && !cur.lock) see(cur); // 縛らない「押す」案内は、ほかの事をして目印が消えたら終わり
        drop();
      }
      for (const step of BEAT_QUEST_TUTORIAL_STEPS) {
        if (tut.seen.includes(step.id)) continue;
        let ok = false; try { ok = step.when(c); } catch (_) { ok = false; }
        if (!ok) continue;
        const r = beatQuestTutorialTarget(step.sel, step.id, step.tap); if (!r) continue;
        if (loose !== step.id) loose = '';
        cur = step; put(step, r, c); return;
      }
    };
    const next = () => { if (!cur) return; see(cur); drop(); tick(); }; nextRef.current = next;
    let id = 0;
    id = setInterval(tick, 200); tick();
    // 指した物を押したら次へ。それ以外は、縛る案内なら止めて指す所をもう一度光らせ、読む案内なら「次へ」と同じ
    const onPress = (e) => {
      if (!cur || askRef.current || !e.target || !e.target.closest || e.target.closest('[data-beat-quest-guide]')) return;
      const t = e.target, click = e.type === 'click', r = beatQuestTutorialTarget(cur.sel, cur.id, cur.tap);
      if (!r || t.closest(BEAT_QUEST_COACH_FREE) || (t.closest('[role="dialog"]') && !r.dlg)) return;
      const halt = () => { e.stopPropagation(); if (click) e.preventDefault(); };
      if (cur.read) { halt(); if (click) next(); return; }
      if (r.el.contains(t)) { if (click) { if (!cur.later) see(cur); drop(); } return; }
      if (!cur.lock || r.el.disabled || loose === cur.id) return;
      halt(); if (!click) return;
      if (++wrong >= 6) loose = cur.id; else setFlash((n) => n + 1);
    };
    document.addEventListener('pointerdown', onPress, true); document.addEventListener('click', onPress, true);
    return () => { clearInterval(id); nextRef.current = null; document.removeEventListener('pointerdown', onPress, true); document.removeEventListener('click', onPress, true); };
  }, [tut, story, guide]);
  const stop = () => { setAsk(false); setShow(null); void beatQuestGuideStop(true); setGuide(beatQuestGuideCache); };
  if (ask) return (
    <ModalSheet title="案内をやめますか？" onClose={() => setAsk(false)} dataProps={{ 'data-beat-quest-guide': 'ask' }} footer={<>
      <ModalSheetButton data-beat-quest-guide-stop onClick={stop}>やめる</ModalSheetButton>
      <ModalSheetButton kind="go" back onClick={() => setAsk(false)}>案内を続ける</ModalSheetButton>
    </>}><p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>物語と記録は、そのまま残ります。<br />案内は、ビートクエストの入口の「案内」で、また見られます。</p></ModalSheet>
  );
  if (!show) return null;
  const { step, r, text } = show, vh = r.turned ? window.innerWidth : window.innerHeight, vw = r.turned ? window.innerHeight : window.innerWidth;
  const words = <b>{String(text || '').split('||').map((row, n) => <span key={n} style={{ display: 'block' }}>{row.split('|').map((x, k) => <span key={k} style={{ display: 'inline-block', whiteSpace: 'pre' }}>{x}</span>)}</span>)}</b>;
  const nextKnob = step.read ? <PlateButton data-beat-quest-coach-next onClick={() => nextRef.current && nextRef.current()}>次へ ▶</PlateButton> : null;
  const quit = <button type="button" className="mhbq-coach-quit" data-beat-quest-guide-quit onClick={() => setAsk(true)}>案内をやめる</button>;
  // 結果の経験値に限り、その欄の隣に案内を置く。
  const expSeat = step.id === 'ep1-exp' && document.querySelector('[data-beat-quest-result-exp-coach]');
  if (expSeat && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal) return ReactDOM.createPortal(
    <div data-beat-quest-coach={step.id} data-beat-quest-guide="" aria-live="polite"><div className="mhbq-coach-bubble read">{words}{nextKnob}</div></div>, expSeat);
  // 押す案内: 矢印と一言を横1列の帯にして、押す物のすぐ上(上が見出しより上へ出る時は下)に置く。帯は低いので、名前・ライフ・ガッツに乗らない
  // 読む案内: 指す物の上(入らなければ下、どちらも無理なら広い方の横)
  const p = r.at || r, pad = step.read ? 3 : 4, seat = r.mapSeat, head = r.head ? r.head.top + r.head.height : 0, cx = p.left + p.width / 2;
  const up = p.top - pad, down = vh - p.top - p.height - pad, band = 46, need = 92;
  const above = step.tap ? up >= band : up - head >= need || up >= down;
  let bubble, arrowAt = null;
  if (step.tap) {
    const ax = Math.max(24, Math.min(vw - 24, p.width < 160 ? cx : p.left + p.width - 34)), leftSide = vw - ax - 34 < 180; // 右に一言が入れば右へ
    const y = above ? { bottom: vh - p.top + pad + 3 } : { top: p.top + p.height + pad + 3 };
    arrowAt = { left: ax - 22, top: above ? p.top - pad - 43 : p.top + p.height + pad + 3, '--r': above ? '0deg' : '180deg' };
    bubble = leftSide ? { ...y, right: vw - ax + 26, maxWidth: ax - 34 } : { ...y, left: ax + 26, maxWidth: vw - ax - 34 };
  } else {
    const bw = Math.min(step.id === 'kill-able' ? 212 : 350, vw - 24), left = Math.max(12, Math.min(vw - 12 - bw, p.left + p.width - bw)), side = Math.max(up - head, down) < need;
    bubble = side ? { top: Math.max(8, Math.min(vh - need, p.top)), maxWidth: bw, ...(p.left > vw / 2 ? { right: vw - p.left + pad + 8 } : { left: p.left + p.width + pad + 8 }) }
      : { left, width: bw, ...(above ? { bottom: vh - p.top + pad + 8 } : { top: p.top + p.height + pad + 8 }) };
  }
  const node = (
    <div data-beat-quest-coach={step.id} aria-live="polite" style={{ position: 'fixed', inset: 0, zIndex: r.dlg && typeof MODAL_Z === 'object' ? MODAL_Z.dialog : 80, pointerEvents: 'none' }}>
      {r.dlg ? <style>{BEAT_QUEST_COACH_CSS}</style> : null}
      <div key={`r${flash}`} className={`mhbq-coach-ring${step.read ? ' read' : flash ? ' again' : ''}`} style={{ left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 }} />
      {arrowAt ? <i className="mhbq-coach-arrow" style={arrowAt}>{beatQuestCoachArrow}</i> : null}
      <div data-beat-quest-guide="" className={`mhbq-coach-bubble${step.read ? ' read' : ''}`} style={bubble}>{words}{nextKnob}</div>
      <div data-beat-quest-guide="" className="mhbq-coach-quit-seat" style={r.head ? { left: r.head.left + r.head.width / 2 - 90, width: 180, top: r.head.top + r.head.height / 2 - 20 } : undefined}>{quit}</div>
    </div>
  );
  // 窓の中を指すときは、窓と同じ出し先へ後から出す(同じ重なりの段で後に足した物が手前になる)
  return (r.dlg || r.turned) && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof rotationAwarePortalTarget === 'function' ? ReactDOM.createPortal(node, rotationAwarePortalTarget() || document.body) : node;
};
const BEAT_QUEST_COACH_CSS = `
.mhbq-coach-ring{position:fixed;border-radius:12px;border:3px solid #ffd23f;box-shadow:0 0 0 1.5px #3a1a0c}
.mhbq-coach-ring::after{content:"";position:absolute;inset:-3px;border-radius:12px;box-shadow:0 0 0 3px #fff3b0,0 0 18px 6px #ffcf3a;animation:mhbqCoachPulse 1.2s ease-in-out infinite}
.mhbq-coach-ring.again{animation:mhbqCoachAgain .5s ease-out}
.mhbq-coach-ring.read{border:2px solid #fff3b0;box-shadow:0 0 0 1px #3a1a0c}.mhbq-coach-ring.read::after{content:none}
.mhbq-coach-arrow{position:fixed;width:44px;height:40px;rotate:var(--r,0deg);animation:mhbqCoachArrow .8s ease-in-out infinite alternate}.mhbq-coach-arrow svg{display:block;width:44px;height:40px}
.mhbq-coach-quit-seat{position:fixed;left:0;right:0;top:2px;display:flex;justify-content:center;pointer-events:none}
.mhbq-coach-quit{pointer-events:auto;min-width:160px;min-height:40px;padding:0 14px;border:1px solid #d8b979;border-radius:10px;background:#241a10;color:#fff2d3;font:800 12px/1.2 inherit;font-family:inherit;white-space:nowrap}
.mhbq-coach-bubble{position:fixed;display:flex;flex-direction:column;gap:2px;padding:8px 12px;border-radius:14px;border:2px solid #fde047;background:#1e1a36;color:#fff;box-shadow:0 4px 0 #0e0a20;animation:mhbqCoachIn .25s ease-out both}
.mhbq-coach-bubble small{font-size:11px;font-weight:900;color:#fde047}
.mhbq-coach-bubble b{font-size:15px;font-weight:900;line-height:1.4;text-wrap:balance}
/* 見比べを開いた間だけ、装備枠を教える札と影を隠す。案内の進め方・既読は変えない。 */
body:has([data-beat-quest-story-equip-compare],[data-beat-quest-weapon-window]) [data-beat-quest-coach="gear-slots"]{visibility:hidden}
@keyframes mhbqCoachPulse{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes mhbqCoachAgain{0%{scale:1}35%{scale:1.05}100%{scale:1}}
@keyframes mhbqCoachArrow{to{transform:translateY(-8px)}}
.mhbq-coach-bubble:not(.read):not(.mhbq-gate-box){min-height:40px;justify-content:center;padding:4px 12px}
.mhbq-coach-bubble.read{pointer-events:auto;flex-direction:row;align-items:center;justify-content:space-between;gap:10px}.mhbq-coach-bubble.read .mhg-plate{flex:none;width:auto;min-height:44px;padding:0 14px;font-size:15px;white-space:nowrap}
@keyframes mhbqCoachIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.mhbq-gate{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px}
.mhbq-gate .mhbq-gate-box{position:relative;width:min(320px,100%);gap:6px;padding:14px 16px}
.mhbq-gate-box .hint{margin:2px 0 4px;font-size:11px;font-weight:700;color:#a5b4fc}
.mhbq-gate-go{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-size:34px;font-weight:900;color:#fde047;text-shadow:0 3px 0 #0e0a20,0 0 18px rgba(253,224,71,.6);white-space:nowrap;animation:mhbqGateGo 1.3s ease-out both}
@keyframes mhbqGateGo{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}70%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}
@media (prefers-reduced-motion:reduce){.mhbq-coach-ring,.mhbq-coach-bubble,.mhbq-gate-go,.mhbq-coach-arrow,.mhbq-coach-ring.again{animation:none}.mhbq-coach-ring::after{animation:none;opacity:.8}}
`;
// もらった武器を装備する窓(出す・出さないは39-beat-quest-arm-gift.jsx の beatQuestGiftWear)
const BeatQuestGiftWearHost = () => {
  const [ask, setAsk] = React.useState(null), [got, setGot] = React.useState(null), [busy, setBusy] = React.useState(false), now = React.useRef(null); now.current = ask;
  React.useEffect(() => {
    const on = (x) => { setGot(null); setBusy(false); setAsk(x); }; BEAT_QUEST_GIFT_WEAR.on = on;
    return () => { if (BEAT_QUEST_GIFT_WEAR.on === on) BEAT_QUEST_GIFT_WEAR.on = null; if (now.current) now.current.done(false); };
  }, []);
  const view = React.useMemo(() => {
    if (!ask) return null;
    try {
      const s = BEAT_QUEST_STORE.get(), plan = beatQuestArmGiftPlan(s, ask.no, 'before'), wield = plan && plan.armWield; if (!wield) return null;
      const [form] = beatQuestArmGiftsOf(ask.no, 'before')[0], uid = `gift-${ask.no}-${form}`, key = Object.keys(wield).find((k) => (wield[k] || []).includes(uid)), rows = (x) => beatQuestForceRows(x).find((r) => r.key === key), a = rows(s), b = rows({ ...s, ...plan });
      return a && b ? { form, name: a.m.name || beatQuestMonName(a.m.sp), a: a.v, b: b.v } : null;
    } catch (_) { return null; }
  }, [ask]);
  const end = (ok) => { const x = now.current; if (!x) return; now.current = null; setAsk(null); x.done(ok); };
  React.useEffect(() => { if (ask && !view) end(false); }, [ask, view]); // 中身を作れない時は出さずに、今までどおり渡す
  if (!ask || !view) return null;
  const wear = async () => { if (busy) return; setBusy(true); const ok = await beatQuestArmGiftTake(ask.no, 'before').catch(() => false); if (!ok) { end(false); return; } setBusy(false); setGot(true); if (typeof beatQuestForceSe === 'function') beatQuestForceSe(); };
  const kind = beatQuestArmKindName({ form: view.form });
  return (
    <ModalSheet title={`${kind}を手に入れた`} dataProps={{ 'data-beat-quest-gift-wear-window': got ? 'got' : 'ask' }} footer={got
      ? <ModalSheetButton kind="go" data-beat-quest-gift-go onClick={() => end(true)}>次の戦いへ ▶</ModalSheetButton>
      : <ModalSheetButton kind="go" data-beat-quest-gift-wear disabled={busy} onClick={() => { void wear(); }}>装備する</ModalSheetButton>}>
      <style>{BQGIFTWEAR_CSS}</style>
      <div className={`bqgw${got ? ' got' : ''}`}>
        <img src={bqgWeaponArt({ form: view.form, rarity: 'N', tier: 1, plus: 0 })} alt={kind} draggable={false} />
        <div><p>{view.name}</p><dl><dt>総合力</dt><dd><span>{view.a.toLocaleString()}</span><i aria-hidden="true">▶</i><b>{view.b.toLocaleString()}</b></dd></dl><p className="tech">{got ? `${kind}の技が使えます` : `装備すると、${kind}の技が使えます`}</p></div>
      </div>
    </ModalSheet>
  );
};
const BQGIFTWEAR_CSS = `
.bqgw{display:grid;grid-template-columns:112px minmax(0,1fr);gap:12px;align-items:center}.bqgw img{width:112px;height:112px;object-fit:contain}
.bqgw p{margin:0;font-size:16px;font-weight:900;overflow-wrap:anywhere}.bqgw .tech{margin-top:6px;font-size:13px;font-weight:700;line-height:1.5}
.bqgw dl{display:block;margin:4px 0 0}.bqgw dt{font-size:11px;font-weight:700}.bqgw dd{margin:0;display:flex;align-items:baseline;gap:8px;font-variant-numeric:tabular-nums}.bqgw dd span{font-size:16px;font-weight:800}.bqgw dd i{font-size:11px;font-style:normal}.bqgw dd b{font-size:26px;font-weight:900;color:#fde047}
.bqgw.got dd b{animation:bqgwUp .5s cubic-bezier(.2,1.6,.4,1)}@keyframes bqgwUp{from{transform:scale(1.7)}}
@media(prefers-reduced-motion:reduce){.bqgw.got dd b{animation:none}}`;
// クエストの画面(戦い・地図・結果も含む)の外側。案内の部品を1つだけ重ねる
const BeatQuestScreen = (props) => (
  <>
    <BeatQuestScreenMain {...props} onBack={() => { beatQuestSongQuit(); props.onBack(); }} />
    <style>{BEAT_QUEST_COACH_CSS}{BEAT_QUEST_TRAVEL_CSS}</style>
    <BeatQuestCoach />
    {/* 最初の相棒を選ぶ画面(第1話の始まりの途中で出す・39-beat-quest-starter.jsx) */}
    <BeatQuestStarterHost />
    {typeof BeatQuestOpeningHost === 'function' ? <BeatQuestOpeningHost /> : null}
    <BeatQuestLookHost />
    <BeatQuestGiftWearHost />
  </>
);
const BeatQuestScreenMain = ({ onBack, onPlay }) => {
  const wide = useBeatQuestWide();
  const st = useBeatQuestStore(true, true);
  // 遠征の最後の場面(倒した番の「撃破!」)を見終えたら、結果の画面へ進める(39-beat-quest-battle.jsx の beatQuestSceneDue)
  const [, sceneTick] = React.useState(0);
  React.useEffect(() => { BEAT_QUEST_SCENE_SEEN.onEnd = () => sceneTick((n) => n + 1); return () => { BEAT_QUEST_SCENE_SEEN.onEnd = null; }; }, []);
  // ターン制(T1): 今週のボスは実装済みのマスモン(絵と技表がそろう)と曲
  const tboss = beatQuestTurnWeeklyBoss();
  const boss = { id: tboss.id, name: tboss.name, songId: tboss.songId, img: (ALL_PLAYER_MONSTERS[tboss.sp] || {}).imgUrl || '', weak: beatQuestElWeak(beatQuestElOf(tboss.sp))[0] || '' };
  const song = beatQuestSongOf(boss);
  const [diff, setDiff] = React.useState('HARD');
  const [pickSlot, setPickSlot] = React.useState(null);
  const [techOpen, setTechOpen] = React.useState(false);
  // 入口まとめから開く場所(map … 物語の地図 / gear … 装備)。一度読んだら消す
  const [openAt] = React.useState(() => { const at = BEAT_QUEST_OPEN_AT.v; BEAT_QUEST_OPEN_AT.v = ''; return at; });
  const [gearOpen, setGearOpen] = React.useState(() => openAt === 'gear' && !beatQuestNoGear());
  const [rankOpen, setRankOpen] = React.useState(false);
  const [lapNo, setLapNo] = React.useState(0); // 開いている、クリアした話の画面(0 … 地図)
  const [mapOpen, setMapOpen] = React.useState(() => openAt === 'map');
  const [showLast, setShowLast] = React.useState(true);
  const [rush, setRush] = React.useState(() => BEAT_QUEST_RUSH_LAST.v); // ビートラッシュを終えたところ(39-beat-quest-rush-result.jsx)
  const [story, setStory] = React.useState(null); // 物語の進み具合(地図の札に出す)
  React.useEffect(() => {
    let alive = true;
    const load = () => { void beatQuestStoryLoad().then((v) => { if (alive) setStory(v); }); };
    load(); window.addEventListener('mh-beat-quest-story', load);
    return () => { alive = false; window.removeEventListener('mh-beat-quest-story', load); };
  }, [mapOpen]);
  React.useEffect(() => { if (!st.battle) beatQuestSeLeave(); }, [!!st.battle]);
  React.useEffect(() => () => beatQuestSeLeave(), []);
  // 曲の場面(手下戦・ボス戦・勝ち/負け・地図・クエストの画面)。画面を出たらクエストの画面の曲に戻しておく(r1213-005)
  // 装備の画面は入口と同じ曲のまま(gear・39-beat-quest.jsx の BEAT_QUEST_BGM_KEEP_HUB)
  const bgmScene = beatQuestBattleBgmScene(st.battle) || (gearOpen && !beatQuestNoGear() ? 'gear' : mapOpen || beatQuestTrialForm() ? 'map' : 'home');
  React.useEffect(() => { beatQuestSetBgmScene(bgmScene); }, [bgmScene]);
  React.useEffect(() => () => beatQuestSetBgmScene('home'), []);
  const party = st.party;
  const qLocked = beatQuestStarterLocked(st.starter), qField = new Set(beatQuestFieldParty(party, st.starter).members);
  const el = BEAT_QUEST_ELEMENTS[boss.weak];
  const tier = Math.max(1, BEAT_QUEST_DIFFS.indexOf(diff) + 1) || 2;
  const start = () => {
    if (!song) return;
    setShowLast(false);
    void beatQuestTurnBegin(tier, story ? beatQuestStoryCurrentChapter(story) : 1);
  };
  // 初めての人の流れ(入口から 'first' で開いた・第1話をまだクリアしていない)。開いたらすぐ第1話を始め(始まりのお話 → 相棒選び → 案内つきの戦い)、
  //   クリアして戦いを閉じたら入口へ(入口が開く)。途中で戻ったら、入口を出さずにモード選びへ戻る(BEAT_QUEST_FIRST_LEFT)
  //   演奏から戻るとこの画面は作り直され、openAt は空になる。まだ第1話をクリアしていなければ、続きも同じ流れとして扱う
  const firstMode = openAt === 'first' || beatQuestFirstFlow(story);
  const firstBegun = React.useRef(false);
  const firstHad = React.useRef(false); const [firstAgain, setFirstAgain] = React.useState(false); // 負けて戦いを閉じた(もう一度挑むを出す)
  const back = () => { if (firstMode && !(story && story.cleared.includes(1))) BEAT_QUEST_FIRST_LEFT.v = true; onBack(); };
  React.useEffect(() => {
    if (!firstMode || !story || st.battle || st.entryRead !== 'ready' || st.tavernPending || st.reset) return;
    if (story.cleared.includes(1)) { onBack(); return; }
    if (firstHad.current) { firstHad.current = false; setFirstAgain(true); return; }
    if (!firstBegun.current) { firstBegun.current = true; void beatQuestStoryBegin(1, tier); }
  }, [firstMode, story, !!st.battle, st.entryRead, st.tavernPending, !!st.reset]);
  React.useEffect(() => { if (firstMode && st.battle) firstHad.current = true; }, [firstMode, !!st.battle]);
  const last = showLast ? st.last : null;
  const lastBoss = last ? BEAT_QUEST_BOSS_BY_ID[last.bossId] : null;
  if (st.entryRead === 'reading') return <BeatQuestTavernRecoveryScreen onBack={back} readState="reading" />;
  if (st.tavernPending) return <BeatQuestTavernRecoveryScreen onBack={back} />;
  if (st.entryRead === 'failed') return <BeatQuestTavernRecoveryScreen onBack={back} readState="failed" />;
  if (st.reset && !st.battle) return <BeatQuestResetScreen onBack={back} reset={st.reset} />;
  if (rush && !st.battle) return <BeatQuestRushResult last={rush} onBack={() => { BEAT_QUEST_RUSH_LAST.v = null; setRush(null); setMapOpen(true); }} onPick={() => { void beatQuestRushBegin(rush.run.no); }}
    onAgain={() => { const c = beatQuestRushConfig(rush.run.no, rush.song, rush.difficulty); if (!c) return; BEAT_QUEST_RUSH_LAST.v = null; onPlay(rush.song, rush.difficulty, c); }} />;
  // 遠征が終わったら(最後の戦いの決着のあと)結果の画面。戦いの画面は出さない(r1213-005 追記・総点検 #2)
  if (st.battle && st.battle.over && st.battle.run && st.battle.run.ended && st.battle.run.lap && !beatQuestSceneDue(st.battle)) return <BeatQuestLapResult st={st} story={story} wide={wide} onStory={(no) => { setLapNo(no); setMapOpen(true); }} />;
  if (st.battle && st.battle.over && st.battle.run && st.battle.run.ended && !(typeof beatQuestSceneDue === 'function' && beatQuestSceneDue(st.battle))) return <BeatQuestRunResult st={st} story={story} firstMode={firstMode} onMap={() => setMapOpen(true)} onGear={story?.cleared.includes(1) ? () => { setMapOpen(false); setGearOpen(true); } : null} />;
  if (st.battle && typeof BeatQuestBattle === 'function') return <BeatQuestBattle st={st} onBack={back} onPlay={onPlay} onLapMap={(no) => { setLapNo(no); setMapOpen(true); }} />;
  // 初めての人の流れで戦いの前後(お話・相棒選びの下)。入口も3体の絵も出さない。負けて戻ったときは第1話をもう一度
  if (firstMode && !(story && story.cleared.includes(1))) {
    const ep1 = beatQuestStoryEpisode(1);
    return (
      <div data-mh-screen data-beat-quest data-beat-quest-first className="mhbq mhbq-first"><style>{BEAT_QUEST_CSS}</style>
        <div style={{ padding: '8px 16px 0' }}><ScreenHead title="ビートクエスト" onBack={back} backLabel="戻る" compact right={beatQuestTurnButton()} /></div>
        <BeatQuestStorySaveWarning last={st.last} />
        {firstAgain && !st.battle ? (
          <div className="mhbq-first-again">
            <p>第1話{ep1 ? ` ${ep1.title}` : ''}</p>
            <PlateButton data-beat-quest-first-again onClick={() => { setFirstAgain(false); void beatQuestStoryBegin(1, tier); }}>もう一度挑む</PlateButton>
          </div>
        ) : null}
      </div>
    );
  }
  // 戻り先は開いた所へ(2026-12-15 本番の不具合・社長「地図の『クエストへ』で今週のボスの画面に飛ぶ」)。
  //   入口まとめの「物語」から開いた地図・「装備」から開いた装備は、入口まとめへ戻る(onBack)。地図から結果の「装備」へ進んだときは地図へ戻る。
  //   今週のボス(クエストの画面)から開いたときは、今までどおりクエストの画面へ戻る
  const gearBack = () => { setGearOpen(false); if (openAt === 'gear') onBack(); else if (openAt === 'map') setMapOpen(true); };
  const trial = beatQuestTrialForm(); // 体験版は、今週のボスの画面(この下の画面)を出さない。戻る所が無い時は地図を出し、地図からは入口へ戻る
  const mapBack = () => { if (trial) { onBack(); return; } setMapOpen(false); if (openAt === 'map') onBack(); };
  if (gearOpen && story?.cleared.includes(1) && typeof BeatQuestGearScreen === 'function') return <BeatQuestGearScreen st={st} story={story} onBack={gearBack} onLap={(no) => { if (!no) return; setGearOpen(false); setLapNo(no); setMapOpen(true); }} />;
  if ((mapOpen || trial) && lapNo && beatQuestLapOn(st)) return <BeatQuestLapScreen no={lapNo} tier={tier} wide={wide} onBack={() => setLapNo(0)} />;
  if (mapOpen || trial) return <BeatQuestMapScreen last={st.last} tier={tier} party={party} trainDaily={st.trainDaily} adventureEquip={beatQuestEquipOf(st, true)} starter={st.starter} onBack={mapBack} onLap={setLapNo} onGear={() => { setMapOpen(false); setGearOpen(true); }} />;
  // 物語の札は、いま進めている章(第1章をクリアしたら第2章)を出す
  const chAt = beatQuestStoryChapterAt(beatQuestStoryCurrentChapter(story)) || beatQuestStoryChapterAt(1);
  const ch = chAt ? chAt.ch : null;
  const chDone = story && ch ? ch.episodes.filter((e) => story.cleared.includes(chAt.base + e.no)).length : 0;
  const trainOpen = story && ch ? (BEAT_QUEST_TRAIN_SPOTS[ch.chapter] || []).filter((x) => beatQuestTrainOpen(story, x)).length : 0;
  const info = BEAT_QUEST_DIFF_INFO[diff] || BEAT_QUEST_DIFF_INFO.HARD;
  const land = beatQuestMapOf(ch ? ch.chapter : 1).pic;
  return (
    <div data-mh-screen data-beat-quest data-beat-quest-wide={wide ? '1' : '0'} className={`mhbq mhbq-home${wide ? ' mhbq-wide' : ''}`} style={{ '--旅野': `url("${typeof mhSmallArt === 'function' ? mhSmallArt(land) : land}")` }}><style>{BEAT_QUEST_CSS}</style>
      <div style={{ padding: '8px 16px 0' }}><ScreenHead title="ビートクエスト" onBack={onBack} backLabel="入口へ" compact right={beatQuestTurnButton()} /></div>
      <div className="mhbq-body overflow-y-auto">
        {last && lastBoss ? (
          <div data-beat-quest-result className="mhbq-res">
            <div className={`band${last.won ? '' : ' lose'}`}>{last.won ? `${lastBoss.name} 撃破!` : `${lastBoss.name} に逃げられた`}</div>
            <div className="cells">
              <div><small>与えたダメージ</small><b>{last.dealt.toLocaleString()}</b></div>
              <div><small>防いだ</small><b>{last.guarded}</b></div>
              <div><small>必殺</small><b>{last.skills}</b></div>
            </div>
            {last.newBest ? <p className="note">今週の最大ダメージを更新</p> : null}
            {last.lvUp && last.lvUp.some((n) => n > 0) ? <p className="note">{last.lvUp.every((n) => n > 0) ? '3体ともレベルアップ' : `${party.members.map((m, i) => (last.lvUp[i] > 0 ? m.name || beatQuestMonName(m.sp) : '')).filter(Boolean).join('・')} がレベルアップ`}</p> : null}
          </div>
        ) : null}
        {/* 今週のボス: 何か(週替わり・全員共通・ダメージで競う・倒すと覚醒の魂)を札で伝える(r1213-005 社長「今週のボスってのはなに？」) */}
        <div data-beat-quest-boss className="mhbq-boss">
          <img className="art" src={boss.img} alt="" draggable={false} />
          <div className="tag"><small>今週のボス</small><b>{boss.name}</b><span>{song ? song.displayName : ''}</span>
            {el ? <span className="weak" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#1e1a36', color: '#e2e8f0' }}>弱点<BeatQuestElementIcon el={boss.weak} size={18} /></span> : null}</div>
          <ul data-beat-quest-boss-what className="what">
            <li><b>週替わり</b><small>あと{beatQuestWeekDaysLeft()}日</small></li>
            <li><b>全員同じボス</b><small>ダメージで順位</small></li>
            {/* 覚醒の魂が本当に入るときだけ(装備を出した後・beatQuestAwakeMatsOn)。入らない形では経験値と書く(GAPS 12) */}
            <li data-beat-quest-boss-gain><b>倒すと</b><small>{typeof beatQuestAwakeMatsOn === 'function' && beatQuestAwakeMatsOn() ? '覚醒の魂(週3つ)' : '経験値'}</small></li>
          </ul>
        </div>
        <div data-beat-quest-party className="mhbq-party">
          {party.members.map((m, i) => {
            if (!qField.has(m)) return null; // 3体そろうまでは、入った子だけ(最初の相棒・12/14)
            const s = beatQuestMemberStats(m), lv = beatQuestLevelOf(m.exp, m.aw), e = BEAT_QUEST_ELEMENTS[s.el];
            return (
              <button key={i} type="button" data-beat-quest-slot={i} className="mhbq-mem" onClick={() => setPickSlot(i)}>
                <span className="pos">{BEAT_QUEST_POS_LABEL[i]}のレーン</span>
                <BeatQuestMemberArt m={m} color={e.color} />
                <b>{m.name || beatQuestMonName(m.sp)}</b>
                <small style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Lv.{lv.lv}<BeatQuestElementIcon el={s.el} size={18} /></small>
                <BeatQuestStatRow s={s} />
                <span className="bar"><i style={{ width: `${lv.need ? Math.round((lv.into / lv.need) * 100) : 100}%` }} /></span>
              </button>
            );
          })}
        </div>
        {/* 段(強さと報酬)。押すと下の表がその段になる */}
        <div data-beat-quest-diff className="mhbq-diff">
          {BEAT_QUEST_DIFFS.map((d) => {
            const x = BEAT_QUEST_DIFF_INFO[d] || BEAT_QUEST_DIFF_INFO.HARD;
            return (
              <button key={d} type="button" data-beat-quest-diff-pick={d} aria-pressed={diff === d} onClick={() => setDiff(d)}>
                <b>{d}</b>
                <small aria-label={x.word}><span className="pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= x.pips ? 'on' : ''} />)}</span></small>
              </button>
            );
          })}
        </div>
        <dl data-beat-quest-diff-info className="mhbq-diff-info">
          <div><dt>強さ</dt><dd>{diff} {info.word}</dd></div>
          <div><dt>敵</dt><dd>{info.foe}</dd></div>
          <div><dt>譜面</dt><dd>{info.chart}</dd></div>
          <div><dt>報酬</dt><dd>{beatQuestDiffReward(diff)}</dd></div>
        </dl>
        <div className="mhbq-best"><small>今週の最大ダメージ</small><b>{st.best.best.toLocaleString()}</b></div>
        {/* 物語の地図(話と修行の場)。絵の札を押すと地図の画面 */}
        {ch ? (
          <button type="button" data-beat-quest-story-open className="mhbq-story-band" onClick={() => setMapOpen(true)}>
            <img src={typeof mhSmallArt === 'function' ? mhSmallArt(beatQuestMapOf(ch.chapter).pic) : beatQuestMapOf(ch.chapter).pic} alt="" draggable={false} />
            <span className="txt"><small>物語 第{ch.chapter}章</small><b>{ch.title}</b></span>
            <span className="num"><b>{chDone}/{ch.episodes.length}話</b><small>修行の場 {trainOpen}</small></span>
          </button>
        ) : null}
        <div className="mhbq-two">
          <PlateButton thin data-beat-quest-techs-open onClick={() => setTechOpen(true)}>技セット</PlateButton>
          {beatQuestNoGear() || !story?.cleared.includes(1) ? null : <PlateButton thin data-beat-quest-gear-open onClick={() => setGearOpen(true)}>装備</PlateButton>}
          <PlateButton thin data-beat-quest-rank-open onClick={() => setRankOpen(true)}>ランキング</PlateButton>
        </div>
      </div>
      <div className="mhbq-ft"><PlateButton data-beat-quest-start disabled={!song} onClick={start}>今週のボスへ ▶︎</PlateButton></div>
      {pickSlot !== null ? <BeatQuestPickSheet slot={pickSlot} party={party} st={st} lookOnly={qLocked} onClose={() => setPickSlot(null)} /> : null}
      {techOpen && typeof BeatQuestTechSheet === 'function' ? <BeatQuestTechSheet party={party} equip={beatQuestEquipOf(st)} onClose={() => setTechOpen(false)} /> : null}
      {rankOpen && typeof BeatQuestRankSheet === 'function' ? <BeatQuestRankSheet st={st} onClose={() => setRankOpen(false)} /> : null}
    </div>
  );
};

// ── 演奏の上の戦いの絵 ──
// quest … { cfg, live }。getMs … いまの曲の時刻(ミリ秒)。light … 軽量モード(玉と数字を出さない)
// 毎コマの書き換えは React を通さず、この部品の中の要素だけを直接書き換える(演奏の重さを増やさない)
const BeatQuestPlayFx = ({ quest, getMs, light = false }) => {
  const hostRef = React.useRef(null);
  React.useEffect(() => {
    const host = hostRef.current; if (!host || !quest || !quest.cfg) return undefined;
    const cfg = quest.cfg, live = quest.live, area = host.parentElement;
    if (typeof window !== 'undefined') window.__mhBeatQuest = quest; // 撮る道具(tools/mode/beat-quest-shots.js)が戦いの結果を作るときに読む
    const boss = BEAT_QUEST_BOSS_BY_ID[cfg.bossId] || BEAT_QUEST_BOSSES[0];
    const lanes = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
    let raf = 0, seen = live.seq, shake = 0, stop = false;
    const mk = (tag, css, html = '') => { const el = document.createElement(tag); el.style.cssText = css; if (html) el.innerHTML = html; return el; };
    // ボスの絵(ノーツの下の層)。演奏の場所の箱の中で、背景より上・レーンより下
    const art = mk('img', 'position:absolute;left:50%;top:1%;width:78%;max-width:420px;transform:translateX(-50%);opacity:.6;z-index:0;pointer-events:none;object-fit:contain;transform-origin:50% 60%');
    art.src = boss.img; art.alt = ''; art.setAttribute('data-beat-quest-art', '');
    area.insertBefore(art, area.firstChild);
    const ui = mk('div', 'position:absolute;inset:0;z-index:30;pointer-events:none;font-family:inherit');
    host.appendChild(ui);
    const bar = mk('div', 'position:absolute;left:8px;top:84px;width:150px;padding:6px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(10,8,24,.8)',
      `<div style="color:#fff;font:900 13px/1.3 sans-serif;white-space:nowrap">${boss.name}<span data-q-tag style="color:#fca5a5;font:700 10px/1 sans-serif;margin-left:4px">ボス</span></div>
       <div style="margin-top:4px;height:8px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden"><i data-q-bhp style="display:block;height:100%;width:100%;background:#ef4444"></i></div>
       <div data-q-bnum style="color:#fde2e2;font:700 10px/1.4 sans-serif;font-variant-numeric:tabular-nums"></div>
       <div data-q-next style="color:#cbd5e1;font:700 10px/1.4 sans-serif;display:flex;gap:3px;align-items:center"></div>`);
    bar.setAttribute('data-beat-quest-bossbar', '');
    ui.appendChild(bar);
    const $ = (s) => ui.querySelector(s);
    let geo = null;
    const party = mk('div', 'position:absolute;left:0;right:0;height:80px'); party.setAttribute('data-beat-quest-party-hud', ''); ui.appendChild(party);
    const faces = cfg.members.map((m) => {
      const e = BEAT_QUEST_ELEMENTS[m.el];
      const d = mk('div', 'position:absolute;width:96px;margin-left:-48px;text-align:center',
        `<div data-f style="width:44px;height:44px;margin:0 auto;border-radius:12px;border:2px solid ${e.color};background:#1e1a36;overflow:hidden"><img src="${beatQuestFaceSrc(m.sp)}" alt="" style="width:100%;height:100%;object-fit:cover"></div>
         <div style="height:6px;margin:4px 24px 0;border-radius:999px;background:#2a2340;overflow:hidden"><i data-g style="display:block;height:100%;width:0;background:${e.color}"></i></div>
         <div style="color:#e2e8f0;font:700 10px/1.4 sans-serif;white-space:nowrap">${beatQuestMonName(m.sp)} Lv.${m.lv}</div>`);
      party.appendChild(d); return { d, f: d.querySelector('[data-f]'), g: d.querySelector('[data-g]') };
    });
    const php = mk('div', 'position:absolute;left:16px;right:104px;height:10px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden', '<i data-q-php style="display:block;height:100%;width:100%;background:#34d399"></i>');
    const mult = mk('div', 'position:absolute;right:16px;color:#fde047;font:900 20px/1 sans-serif;font-variant-numeric:tabular-nums');
    const cap = mk('div', 'position:absolute;left:12px;right:12px;height:30px;border-radius:12px;color:#fff;font:900 13px/28px sans-serif;text-align:center;white-space:nowrap;overflow:hidden;display:none');
    cap.setAttribute('data-beat-quest-cap', '');
    ui.appendChild(php); ui.appendChild(mult); ui.appendChild(cap);
    const lines = Array.from({ length: BEAT_QUEST_SLOTS + 1 }, () => { const l = mk('div', 'position:absolute;width:4px;margin-left:-2px;border-radius:2px;height:220px;background:linear-gradient(rgba(147,197,253,0),#93c5fd);opacity:0'); ui.appendChild(l); return l; });
    const moving = [];
    // 判定線の位置とレーンの区切りを測る(演奏の場所の大きさが変わったら測り直す)
    const measure = () => {
      const r = area.getBoundingClientRect(), lineEl = area.querySelector('[data-rhythm-judgment-line]');
      if (!lineEl || !r.height) return null;
      const lr = lineEl.getBoundingClientRect(), y = lr.top + lr.height / 2 - r.top, yr = y / r.height;
      const bx = (k) => (typeof rhythmProjectBoundary === 'function' ? rhythmProjectBoundary(k, yr) : k / lanes) * r.width;
      const per = lanes / BEAT_QUEST_SLOTS;
      return { w: r.width, h: r.height, y, slotX: (i) => (bx(i * per) + bx((i + 1) * per)) / 2, cut: (k) => bx(k * per) };
    };
    const place = () => {
      geo = measure(); if (!geo) return;
      party.style.top = `${Math.round(geo.y + 14)}px`;
      faces.forEach((f, i) => { f.d.style.left = `${Math.round(geo.slotX(i))}px`; });
      // 判定線の下が狭い画面(320×568 など)では、字幕を体力の棒の行に重ねて出し、出ている間は棒と倍率を隠す
      geo.compact = geo.h - geo.y < 156;
      php.style.top = `${Math.round(geo.y + 96)}px`; mult.style.top = `${Math.round(geo.y + 90)}px`;
      cap.style.top = `${Math.round(geo.compact ? geo.y + 88 : Math.min(geo.h - 34, geo.y + 116))}px`;
      lines.forEach((l, k) => { l.style.left = `${Math.round(geo.cut(k))}px`; l.style.top = `${Math.round(geo.y - 220)}px`; });
    };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null; if (ro) ro.observe(area);
    place();
    const bossPoint = () => { const a = art.getBoundingClientRect(), r = area.getBoundingClientRect(); return { x: a.left - r.left + a.width / 2, y: a.top - r.top + a.height * 0.42 }; };
    const pop = (text, x, y, big, color) => {
      const el = mk('div', `position:absolute;left:${Math.round(x)}px;top:${Math.round(y)}px;transform:translate(-50%,0);color:${color || '#fff'};font:900 ${big ? 24 : 16}px/1 sans-serif;-webkit-text-stroke:3px #1a1030;paint-order:stroke;font-variant-numeric:tabular-nums;white-space:nowrap`);
      el.textContent = text; ui.appendChild(el); moving.push({ el, t0: performance.now(), dur: 600, upd: (u) => { el.style.marginTop = `${-30 * u}px`; el.style.opacity = String(1 - u * u); } });
    };
    let cut = null;
    const onFx = (fx) => {
      if (!geo) return;
      if (fx.k === 'hit') {
        shake = Math.max(shake, 0.35);
        if (light) return;
        const b = bossPoint(), x0 = geo.slotX(fx.slot), y0 = geo.y + 36, side = fx.slot === 0 ? -1 : fx.slot === 2 ? 1 : (fx.id % 2 ? -1 : 1);
        const dot = mk('div', `position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:999px;background:${BEAT_QUEST_ELEMENTS[cfg.members[fx.slot].el].color}`);
        ui.appendChild(dot);
        moving.push({ el: dot, t0: performance.now(), dur: 280, upd: (u) => { dot.style.left = `${x0 + (b.x - x0) * u}px`; dot.style.top = `${y0 + (b.y - y0) * u - Math.sin(u * Math.PI) * 30}px`; },
          done: () => pop(fx.v.toLocaleString(), b.x + side * 80, b.y + 80, false, fx.weak ? '#fde047' : '#fff') });
      } else if (fx.k === 'guard') {
        const ring = mk('div', `position:absolute;left:${Math.round(geo.slotX(fx.slot))}px;top:${Math.round(geo.y)}px;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:999px;border:3px solid #93c5fd`);
        ui.appendChild(ring); moving.push({ el: ring, t0: performance.now(), dur: 350, upd: (u) => { ring.style.transform = `scale(${0.7 + u * 0.6})`; ring.style.opacity = String(1 - u); } });
      } else if (fx.k === 'hurt') {
        const f = faces[fx.slot]; if (f) { f.f.style.background = '#7f1d1d'; setTimeout(() => { f.f.style.background = '#1e1a36'; }, 180); }
      } else if (fx.k === 'skill') {
        const m = cfg.members[fx.slot];
        if (cut) cut.remove();
        cut = mk('div', `position:absolute;left:12px;right:12px;top:${Math.round(geo.y + 10)}px;height:${Math.max(80, Math.round(geo.h - geo.y - 22))}px;border-radius:16px;border:2px solid #fde047;background:#3b0d0d;overflow:hidden`,
          `<img src="${(ALL_PLAYER_MONSTERS[m.sp] || {}).imgUrl || beatQuestFaceSrc(m.sp)}" alt="" style="position:absolute;left:8px;bottom:-6px;height:118px">
           <div style="position:absolute;right:16px;top:20px;color:#fff;font:900 24px/1.2 sans-serif;-webkit-text-stroke:4px #7c2d12;paint-order:stroke">${m.skillName}</div>
           <div style="position:absolute;right:16px;top:58px;color:#fde047;font:900 16px/1.2 sans-serif">${fx.kind === 'heal' ? `ライフ +${fx.v}` : fx.kind === 'stall' ? '次の攻撃を止めた' : '必殺!'}</div>`);
        ui.appendChild(cut);
        const c = cut; moving.push({ el: c, t0: performance.now(), dur: 1200, upd: (u) => { c.style.opacity = u > 0.85 ? String((1 - u) / 0.15) : '1'; }, done: () => { if (fx.kind === 'blast') { const b = bossPoint(); pop(fx.v.toLocaleString(), b.x, b.y + 60, true, '#fde047'); shake = 1; } } });
      }
    };
    const tick = () => {
      if (stop) return;
      const ms = typeof getMs === 'function' ? getMs() : 0;
      while (seen < live.seq) { const fx = live.fx.find((f) => f.id === seen + 1); seen += 1; if (fx) onFx(fx); }
      // ボスの札
      $('[data-q-bhp]').style.width = `${Math.max(0, (live.bossHp / cfg.bossMax) * 100)}%`;
      $('[data-q-bnum]').textContent = `${Math.round(live.bossHp).toLocaleString()} / ${cfg.bossMax.toLocaleString()}`;
      const rage = ms >= cfg.rageAt;
      $('[data-q-tag]').textContent = live.bossHp <= 0 ? '撃破' : rage ? '本気' : 'ボス';
      const ng = beatQuestNextGuard(cfg, live, ms), until = ng ? ng.g.a - ms : Infinity;
      const pips = 4, lit = !ng ? 0 : until <= 0 ? pips : Math.max(0, Math.min(pips, pips - Math.ceil(until / 4000)));
      $('[data-q-next]').innerHTML = `次の攻撃 ${Array.from({ length: pips }, (_, k) => `<b style="display:inline-block;width:8px;height:8px;border-radius:999px;border:1px solid ${k < lit ? '#fecaca' : '#6b6399'};background:${k < lit ? '#f87171' : '#3b3566'}"></b>`).join('')}`;
      // 守るノーツの時間と予告
      const guardNow = !!beatQuestGuardAt(cfg, live, ms), warn = ng && until > 0 && until <= BEAT_QUEST_WARN_MS;
      lines.forEach((l) => { l.style.opacity = guardNow || warn ? '1' : '0'; });
      const prev = cfg.guards.filter((g, i) => g.b <= ms && ms - g.b < 1200 && !live.stalled.has(i)).length > 0;
      let text = '', red = false;
      if (live.bossHp <= 0) text = `${boss.name} 撃破!`;
      else if (guardNow || warn) { text = 'ボスの攻撃! 守るノーツで防ぐ'; red = true; }
      else if (prev) text = `防いだ ×${live.guarded}`;
      cap.style.display = text ? 'block' : 'none'; cap.textContent = text;
      const hideRow = !!(geo && geo.compact && text); php.style.visibility = hideRow ? 'hidden' : 'visible'; mult.style.visibility = hideRow ? 'hidden' : 'visible';
      cap.style.background = red ? '#7f1d1d' : 'rgba(0,0,0,.78)'; cap.style.border = `1px solid ${red ? '#fca5a5' : 'rgba(255,255,255,.3)'}`;
      // パーティ
      $('[data-q-php]').style.width = `${(live.partyHp / cfg.partyMax) * 100}%`;
      mult.innerHTML = `<small style="font:700 11px/1 sans-serif;color:#e2e8f0;margin-right:4px">倍率</small>×${beatQuestComboMul(live.combo).toFixed(1)}`;
      faces.forEach((f, i) => { f.g.style.width = `${Math.round(live.gauges[i] * 100)}%`; f.f.style.boxShadow = live.gauges[i] >= 0.95 ? '0 0 0 2px #fde047' : 'none'; });
      // ボスのゆれ・本気
      shake = Math.max(0, shake - 0.08);
      art.style.filter = rage ? 'saturate(1.6) hue-rotate(-20deg)' : '';
      art.style.opacity = live.bossHp <= 0 ? '.18' : rage ? '.72' : '.6';
      art.style.transform = `translateX(-50%) translate(${((ms * 7) % 10 - 5) * shake}px,${((ms * 3) % 6 - 3) * shake}px)${rage ? ` scale(${1.05 + Math.sin(ms / 160) * 0.02})` : ''}`;
      const now = performance.now();
      for (let k = moving.length - 1; k >= 0; k--) { const o = moving[k], u = Math.min(1, (now - o.t0) / o.dur); o.upd(u); if (u >= 1) { o.el.remove(); moving.splice(k, 1); if (o.done) o.done(); } }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { stop = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); art.remove(); ui.remove(); };
  }, [quest, getMs, light]);
  return <div ref={hostRef} data-beat-quest-fx aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 30 }} />;
};
