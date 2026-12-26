// ===== 遠征: 画面を開いて見えている時間で、クイックの「○周ぶん」がたまる仕組みの計算と保存(2026-12-24 社長 r1223-199〜223・396〜398) =====
//   ・速さは難易度ごとに、自分が続けて3周した時間から出す(いちばん速い値)。難易度ごとに別々にたまり、受け取る難易度の分から引く
//   ・曲のクリアなどの「○周ぶん」は、今の量のままここへ入る。クイックの∞を自分で回している間もたまる
//   ・保存は新しいキー1つだけ。既存の mh_* は、受け取った時にいつものごほうびと同じ場所へ足すだけ
// 印は EXPEDITION_RELEASE(17-release-changelog-login-missions.jsx)。切の間は、ためない・書かない・出さない
const EXPEDITION_KEY = 'mh_expedition_v1';
// 検査だけ、window.__mhExpeditionPreview で入(true)・切(false)を選べる(切は、裏で回す前の作りの検査のため)
const expeditionOn = () => (typeof window !== 'undefined' && typeof window.__mhExpeditionPreview === 'boolean' ? window.__mhExpeditionPreview : EXPEDITION_RELEASE);
// 対戦や曲で入る「周」の呼び名。遠征が入の間は裏で周回しないので「クイック周回」と書かない(2026-12-25)
const loopRewardWord = () => (expeditionOn() ? '遠征にたまる周' : 'クイック周回');
const EXPEDITION_PACE_DEFAULT_MS = 120000; // 記録が無い難易度(1時間30周)
const EXPEDITION_PACE_MIN_MS = 10000;      // 壊れた記録・ありえない速さを拾わないための下の守り。速さの上限ではない(上限の30秒は無くした・r1223-950)
const EXPEDITION_PACE_OLD_MS = 30000;      // 前の上限。保存の pace はここまで、これより速い値は fast へ入れる(前の版の画面が読んでも壊れない)
const EXPEDITION_PACE_MAX_MS = 140000;     // いちばん遅い
const EXPEDITION_OPEN_AT = Date.UTC(2026, 11, 24, 15, 11); // 遠征の公開(12/25 0:11)。これより前の周は、裏で回した(戦いの画面を出さない)周が混ざるので、記録から直す時に使わない
const EXPEDITION_TRIAL_LAPS = 3;
const EXPEDITION_LOSE_MS = 4000;           // 負けて始め直すまで
const EXPEDITION_TRIAL_GAP_MS = 10000;     // 周と周の間がこれより空いたら「続けて」と見ない
const EXPEDITION_STEP_MAX_MS = 60000;      // 1回で足してよい時間
const EXPEDITION_SAVE_MS = 60000;
const EXPEDITION_READ_BOOST = 3;           // 事件簿・クリスマス特別編を読んでいるあいだ(社長 r1223-587・589)
const EXPEDITION_READ_IDLE_MS = 180000;    // 最後に触れてからこれだけたつと1倍へ戻る
const EXPEDITION_KINDS = Object.freeze(['beat', 'success', 'battle', 'other']);
const expeditionNum = (value, max = Number.MAX_SAFE_INTEGER) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
const expeditionInt = (value) => Math.floor(expeditionNum(value));
const expeditionIdOk = (id) => typeof id === 'string' && /^[A-Za-z]{1,20}$/.test(id);
const expeditionPlain = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const expeditionClampPace = (ms, min = EXPEDITION_PACE_MIN_MS) => Math.round(Math.max(min, Math.min(EXPEDITION_PACE_MAX_MS, ms)));
const expeditionSinceEmpty = () => ({ ms: 0, songs: 0, songLaps: 0, kinds: { beat: 0, success: 0, battle: 0, other: 0 }, counts: { success: 0, battle: 0 }, best: null });

// 無い・壊れている値は既定へ。知らない項目(後の版が足した物)は、そのまま残して書き戻す
//   pool  … 難易度ごとの { laps: たまった周, units: そのもとになった量(時間1分=1・曲の1周=1) }
//   pace  … 難易度ごとの、測った1周の時間(いちばん速い値。30秒まで)
//   fast  … そのうち、30秒より速い時の本当の値(2026-12-26 から)。uncapped … 前の上限で止まっていた速さを、記録から直し終えた印
//   since … 前に受け取ってからの旅の記録 / total … これまで / prefs … 前の選び方
const normalizeExpedition = (value) => {
  const v = expeditionPlain(value) ? value : {}, pool = {}, pace = {}, fast = {}, alloc = {};
  if (expeditionPlain(v.pool)) Object.keys(v.pool).forEach((id) => {
    const row = v.pool[id], laps = expeditionNum(row?.laps, 1e9), units = expeditionNum(row?.units, 1e9);
    if (expeditionIdOk(id) && laps > 0 && units > 0) pool[id] = { laps, units };
  });
  if (expeditionPlain(v.pace)) Object.keys(v.pace).forEach((id) => { const ms = expeditionNum(v.pace[id]); if (expeditionIdOk(id) && ms > 0) pace[id] = expeditionClampPace(ms, EXPEDITION_PACE_OLD_MS); });
  if (expeditionPlain(v.fast)) Object.keys(v.fast).forEach((id) => { const ms = expeditionNum(v.fast[id]); if (pace[id] === EXPEDITION_PACE_OLD_MS && ms > 0 && ms < EXPEDITION_PACE_OLD_MS) fast[id] = expeditionClampPace(ms); });
  const s = expeditionPlain(v.since) ? v.since : {}, t = expeditionPlain(v.total) ? v.total : {}, p = expeditionPlain(v.prefs) ? v.prefs : {};
  const since = expeditionSinceEmpty();
  since.ms = expeditionNum(s.ms); since.songs = expeditionInt(s.songs); since.songLaps = expeditionInt(s.songLaps);
  EXPEDITION_KINDS.forEach((k) => { since.kinds[k] = expeditionNum(s.kinds?.[k]); });
  ['success', 'battle'].forEach((k) => { since.counts[k] = expeditionInt(s.counts?.[k]); });
  if (expeditionPlain(s.best) && typeof s.best.name === 'string' && expeditionInt(s.best.score) > 0) since.best = { name: s.best.name.slice(0, 60), score: expeditionInt(s.best.score) };
  if (expeditionPlain(p.alloc)) Object.keys(p.alloc).slice(0, 200).forEach((id) => { const n = expeditionNum(p.alloc[id], 100); if (n > 0) alloc[id] = n; });
  const extra = { ...v }; delete extra.blocked;
  return {
    ...extra, v: 1, started: v.started === true, pool, pace, fast, uncapped: v.uncapped === true, since,
    total: { trips: expeditionInt(t.trips), laps: expeditionInt(t.laps), ms: expeditionNum(t.ms) },
    prefs: { policy: normalizeQuickRewardPolicy(p.policy), difficulty: expeditionIdOk(p.difficulty) ? p.difficulty : null, free: p.free === true, alloc, zero: (Array.isArray(p.zero) ? p.zero : []).filter((id) => typeof id === 'string' && !alloc[id]).slice(0, 200) },
    folded: v.folded === true,
  };
};
const expeditionPace = (state, id) => state.fast[id] || state.pace[id] || EXPEDITION_PACE_DEFAULT_MS;
// ids(いま換えられる難易度)の全部に、同じ量 units をためる。lapsOf は難易度ごとの周の数
const expeditionPour = (state, ids, units, lapsOf) => {
  const pool = { ...state.pool };
  ids.filter(expeditionIdOk).forEach((id) => { const cur = pool[id] || { laps: 0, units: 0 }; pool[id] = { laps: cur.laps + lapsOf(id), units: cur.units + units }; });
  return { ...state, pool };
};
// extra … 読み物の3倍で上乗せする時間。たまる周だけに足し、旅の記録の時間(since)は本当の時間のまま
const expeditionAddTime = (state, ms, ids, kind = 'other', extra = 0) => {
  const dt = expeditionNum(ms), k = EXPEDITION_KINDS.includes(kind) ? kind : 'other';
  if (!dt) return state;
  const gain = dt + Math.min(expeditionNum(extra), dt * (EXPEDITION_READ_BOOST - 1));
  const next = expeditionPour(state, ids, gain / 60000, (id) => gain / expeditionPace(state, id));
  return { ...next, since: { ...state.since, ms: state.since.ms + dt, kinds: { ...state.since.kinds, [k]: state.since.kinds[k] + dt } } };
};
const expeditionAddLoops = (state, loops, ids, song = null) => {
  const n = expeditionInt(loops);
  if (!n) return state;
  const since = { ...state.since, songLaps: state.since.songLaps + n };
  if (song) { since.songs += 1; const score = expeditionInt(song.score); if (typeof song.name === 'string' && song.name && score > (since.best?.score || 0)) since.best = { name: song.name.slice(0, 60), score }; }
  return { ...expeditionPour(state, ids, n, () => n), since };
};
const expeditionLaps = (state, id) => Math.floor((state.pool[id]?.laps || 0) + 1e-9);
// 難易度 id の分から n 周を引く。もとになった量は同じなので、ほかの難易度からも同じ量のぶんだけ減らす。足りなければ null
const expeditionSpend = (state, id, loops) => {
  const n = expeditionInt(loops), row = state.pool[id];
  if (!n || !row || n > expeditionLaps(state, id)) return null;
  const units = row.units * Math.min(1, n / row.laps), pool = {};
  Object.keys(state.pool).forEach((key) => {
    const cur = state.pool[key], left = key === id ? { laps: cur.laps - n, units: cur.units - units } : { laps: cur.laps * (1 - Math.min(1, units / cur.units)), units: cur.units - units };
    if (left.laps > 1e-9 && left.units > 1e-9) pool[key] = left;
  });
  return { ...state, pool, since: expeditionSinceEmpty(), total: { trips: state.total.trips + 1, laps: state.total.laps + n, ms: state.total.ms + state.since.ms } };
};

// ---- 速さ ----
// 負けた周は、倒した WAVE のごほうびの割合だけ「勝ち」に数える
const expeditionLapCredit = (result, wave) => {
  if (result === 'clear') return 1;
  const done = Math.max(0, Math.min(9, expeditionInt(wave) - 1));
  return done ? goldForWavesClearedInMode(done, 1, BATTLE_MODE_QUICK) / goldForWavesClearedInMode(10, 1, BATTLE_MODE_QUICK) : 0;
};
const expeditionPaceOf = (rows) => {
  if (!Array.isArray(rows) || rows.length < EXPEDITION_TRIAL_LAPS) return null;
  let ms = 0, credit = 0;
  rows.slice(-EXPEDITION_TRIAL_LAPS).forEach((row) => { ms += row.ms + (row.result === 'lose' ? EXPEDITION_LOSE_MS : 0); credit += expeditionLapCredit(row.result, row.wave); });
  return credit > 0 && ms > 0 ? expeditionClampPace(ms / credit) : null;
};
// 続けて回した周の控え。難易度が変わった・間が空いた・速回しがかかった時は数え直す
const expeditionTrialPush = (roll, id, row, startedAt, endedAt) => {
  if (!expeditionIdOk(id) || row.fast || !(row.ms > 0)) return null;
  const joined = roll && roll.id === id && startedAt - roll.endAt <= EXPEDITION_TRIAL_GAP_MS ? roll.rows : [];
  return { id, endAt: endedAt, rows: [...joined, { ms: row.ms, result: row.result, wave: row.wave }].slice(-EXPEDITION_TRIAL_LAPS) };
};
const expeditionSetPace = (state, id, ms) => {
  if (!expeditionIdOk(id) || !(ms > 0)) return state;
  const next = expeditionClampPace(ms), cur = state.pace[id] ? expeditionPace(state, id) : 0;
  if (cur && cur <= next) return state;
  const out = { ...state, pace: { ...state.pace, [id]: Math.max(next, EXPEDITION_PACE_OLD_MS) } };
  return next < EXPEDITION_PACE_OLD_MS ? { ...out, fast: { ...state.fast, [id]: next } } : out;
};
// 周の時間の記録(mh_quick_loop_time_v1・難易度ごとに新しい20周)から、力だめしと同じ数え方で、続けて3周のいちばん速い値を出す。無ければ 0
//   記録の時刻(at)は端末の時計。前へ戻っている所は、続きと見ない
const expeditionPaceFromTimes = (times, id) => {
  const by = normalizeQuickLoopTime(times).by[id];
  if (!by) return 0;
  const rows = ['clear', 'lose'].flatMap((result) => by[result].map((row) => ({ ...row, result }))).filter((row) => row.at - row.seen >= EXPEDITION_OPEN_AT).sort((a, b) => a.at - b.at);
  let roll = null, best = 0;
  rows.forEach((row) => {
    const startedAt = row.at - row.seen;
    if (roll && startedAt < roll.endAt - 1000) roll = null;
    roll = expeditionTrialPush(roll, id, row, startedAt, row.at);
    const ms = expeditionPaceOf(roll?.rows);
    if (ms && (!best || ms < best)) best = ms;
  });
  return best;
};
// 前の上限(30秒)で止まっていた難易度を、残っている記録から本当の速さにする。1度だけ(uncapped)。たまっている周・旅の記録には触れない
//   記録から出せない難易度は30秒のまま。次に続けて3周した時に、いつもの記録で速くなる
const expeditionUncap = (state, times) => {
  const ids = Object.keys(state.pace).filter((id) => state.pace[id] === EXPEDITION_PACE_OLD_MS);
  if (state.uncapped || !ids.length) return state;
  return ids.reduce((cur, id) => expeditionSetPace(cur, id, expeditionPaceFromTimes(times, id)), { ...state, uncapped: true });
};

// ---- ごほうび(1周の量は、クイックの1周クリア・報酬方針と同じ関数) ----
const expeditionRewards = (id, loops, policy) => {
  const n = expeditionInt(loops), M = BATTLE_MODE_QUICK, set = quickDifficultySetting(id) || {}, xpMult = Number(set.xp) || Number(set.score) || 1, goldMult = Number(set.gold) || 1;
  return {
    xp: Math.floor(applyQuickXpPolicy(xpForWavesClearedInMode(10, xpMult, M), M, policy) * n), bond: Math.floor(applyQuickXpPolicy(bondXpForWavesClearedInMode(10, xpMult, M), M, policy) * n),
    gold: Math.floor(applyQuickDiamondPolicy(goldForWavesClearedInMode(10, goldMult, M), M, policy) * n),
    psyche: Math.floor(applyQuickPsychePolicy(clearPsycheReward(id), M, policy) * n), shard: Math.floor(heroProofShardClearReward({ runMode: M, difficulty: id }) * n),
  };
};
// 寄せ方ごとに、1時間のごほうびがいちばん多い難易度
const expeditionBestDifficulty = (state, ids, policy) => {
  const per = (id) => { const r = expeditionRewards(id, 1000, policy); return (policy === QUICK_REWARD_POLICY_PSYCHE ? r.psyche : policy === QUICK_REWARD_POLICY_DIAMOND ? r.gold : r.bond) / expeditionPace(state, id); };
  return ids.reduce((best, id) => (best === null || per(id) > per(best) ? id : best), null);
};
// はじめに選んでおく難易度: 前に選んだ物 → 測った物の中でいちばん多い物 → AUTO設定の難易度 → いちばん多い物
const expeditionDefaultDifficulty = (state, ids, policy, autoId = null) => {
  if (ids.includes(state.prefs.difficulty)) return state.prefs.difficulty;
  const measured = ids.filter((id) => state.pace[id]);
  return expeditionBestDifficulty(state, measured, policy) || (ids.includes(autoId) ? autoId : expeditionBestDifficulty(state, ids, policy));
};
const expeditionBondRoom = (masu, cap) => Math.max(0, cappedBondXp(masu, Number.MAX_SAFE_INTEGER / 4, cap) - expeditionInt(masu.bondXp));
// おまかせ: 今の配り方で分け、上限で入らないぶんは、まだ入る子へ同じ量ずつ回す。{ gains, total, rest }
const expeditionAutoBond = (awards, masuMons, cap) => {
  const byId = new Map(masuMons.map((m) => [String(m.id), m])), gains = {}, total = awards.reduce((sum, a) => sum + a.gain, 0);
  let rest = 0, open = [];
  awards.forEach((a) => { const masu = byId.get(String(a.masuId)); if (!masu) { rest += a.gain; return; } const room = expeditionBondRoom(masu, cap), give = Math.min(a.gain, room); gains[a.masuId] = give; rest += a.gain - give; if (room > give) open.push({ id: a.masuId, room: room - give }); });
  while (rest > 0 && open.length) {
    const each = Math.max(1, Math.floor(rest / open.length));
    open.forEach((o) => { const give = Math.min(each, o.room, rest); gains[o.id] += give; o.room -= give; rest -= give; });
    open = open.filter((o) => o.room > 0);
  }
  return { gains, total, rest };
};
// 自動限界突破(buildAutoRepeatBreakthroughs)の結果から、使った数を出す(count は突破の回数)。1回もしていない・保存できなかった時は null
const expeditionBreakSpent = (result, gold, psyche) => {
  const count = result && !result.saveFailed && Array.isArray(result.succeededMasuIds) ? result.succeededMasuIds.length : 0;
  return count ? { count, gold: Math.max(0, gold - result.nextGold), psyche: Math.max(0, psyche - ownedItemCount(result.nextOwnedItems, BREAKTHROUGH_ITEM_ID)) } : null;
};
// 自由: 割合(%)を量へ直す。端数はいちばん多いモンスターへ寄せて、合計を変えない
//   上限で入らない分は、①割合を持っていて空きのあるモンスターへ割合の比で ②それも居なければ、おまかせの配り先(awards)へ配る量の比で回す(社長 r1226-059)
//   受け取った alloc(覚える割合)は書き換えない
//   { gains 実際に入る数, rest 配れない数の合計 = todo まだ割合を決めていない数 + left みんな上限で入らない数, full 上限のモンスター, moved ほかへ回した数 }
const expeditionFreeBond = (total, alloc, masuMons, cap, awards = []) => {
  const known = new Map(masuMons.map((m) => [String(m.id), m])), ids = Object.keys(alloc).filter((id) => alloc[id] > 0 && known.has(id)), sum = ids.reduce((s, id) => s + alloc[id], 0), gains = {}, room = {}, full = new Set();
  if (sum > 100 + 1e-6) return { gains, total, rest: total, todo: total, left: 0, full: [], moved: 0 };
  const open = (id) => { if (room[id] === undefined) room[id] = expeditionBondRoom(known.get(id), cap); return (gains[id] || 0) < room[id]; };
  ids.forEach((id) => { gains[id] = Math.floor(total * Math.min(1, alloc[id] / 100)); });
  if (Math.abs(sum - 100) < 1e-6 && ids.length) { const top = ids.reduce((a, b) => (gains[b] > gains[a] ? b : a)); gains[top] += total - ids.reduce((s, id) => s + gains[id], 0); }
  const todo = total - ids.reduce((s, id) => s + gains[id], 0);
  let over = 0;
  ids.forEach((id) => { open(id); if (gains[id] > room[id]) { over += gains[id] - room[id]; gains[id] = room[id]; full.add(id); } });
  const first = over, spill = (list) => {
    for (let rows = list.filter(([id]) => open(id)); over > 0 && rows.length; rows = rows.filter(([id]) => open(id))) {
      const weight = rows.reduce((s, [, w]) => s + w, 0), now = over;
      rows.forEach(([id, w]) => { const give = Math.min(Math.floor(now * w / weight), room[id] - (gains[id] || 0), over); gains[id] = (gains[id] || 0) + give; over -= give; });
      // 1つも動かせない小さな端数は、比の大きい順に1ずつ
      if (over === now) rows.slice().sort((a, b) => b[1] - a[1]).forEach(([id]) => { if (over > 0) { gains[id] += 1; over -= 1; } });
      rows.forEach(([id]) => { if (!open(id)) full.add(id); });
    }
  };
  spill(ids.map((id) => [id, alloc[id]]));
  spill(awards.filter((a) => a.gain > 0 && known.has(String(a.masuId))).map((a) => [String(a.masuId), a.gain]));
  Object.keys(gains).forEach((id) => { if (!gains[id]) delete gains[id]; });
  return { gains, total, rest: todo + over, todo, left: over, full: [...full], moved: first - over };
};

// 自分の取り分(おまかせ=配り先の表 / 自由=割合)。expeditionFreeBond の始めの分け方と同じ。{ マスモンのid: 絆経験値 }
const expeditionBondShares = (awards, free, alloc, masuMons) => {
  const total = awards.reduce((sum, a) => sum + a.gain, 0), known = new Set(masuMons.map((m) => String(m.id))), out = {};
  if (!free) { awards.forEach((a) => { if (known.has(String(a.masuId))) out[a.masuId] = a.gain; }); return out; }
  const ids = Object.keys(alloc).filter((id) => alloc[id] > 0 && known.has(id)), sum = ids.reduce((s, id) => s + alloc[id], 0);
  if (sum > 100 + 1e-6) return out;
  ids.forEach((id) => { out[id] = Math.floor(total * Math.min(1, alloc[id] / 100)); });
  if (Math.abs(sum - 100) < 1e-6 && ids.length) { const top = ids.reduce((a, b) => (out[b] > out[a] ? b : a)); out[top] += total - ids.reduce((s, id) => s + out[id], 0); }
  return out;
};
// 絆の受け取り(社長 r1226-083)。画面の数も、本当に書く値も、この1つから出す(何も書かない)
//   ①取り分が上限をこえるモンスターは、入る所まで「上限まで入れる → 自動限界突破1回」をくり返す ②それでも入らない分は、ほかへ回す
//   ③回しても誰にも入らない分が残る時だけ、さらに突破して入れる ④配った後に上限のモンスターは、いつもの周回と同じく1回突破する
//   突破の条件・費用・残す数・Lv.400 までは buildAutoRepeatBreakthroughs のまま。gold・psyche・breederXp は、受け取る物を足した後の数。cap は受け取る前のブリーダーLv
//   { gains・rest・todo・left・full・moved(分け方と同じ), bonds, masus 書く値, broke 使った数(無ければ null) }
const expeditionBondPlan = ({ awards, free = false, alloc = {}, masuMons, cap, gold, psyche, breederXp, reserveGold = 0, reservePsyche = 0 }) => {
  const shares = expeditionBondShares(awards, free, alloc, masuMons), at = new Map(masuMons.map((m, i) => [String(m.id), i])), raised = masuMons.slice(), put = {}, total = awards.reduce((sum, a) => sum + a.gain, 0), done = [];
  let purse = { gold, psyche };
  const breakOnce = (list, ids) => { const r = buildAutoRepeatBreakthroughs({ masuIds: ids, masuMons: list, gold: purse.gold, ownedItems: { [BREAKTHROUGH_ITEM_ID]: purse.psyche }, breederXp, reserveGold, reservePsyche }); return { list: r.nextMasuMons, ids: r.succeededMasuIds, purse: { gold: r.nextGold, psyche: ownedItemCount(r.nextOwnedItems, BREAKTHROUGH_ITEM_ID) } }; };
  const pay = (r) => { done.push(...r.ids); if (r.ids.length) purse = r.purse; };
  // want まで入るようにする。突破しても入る場所が増えない時は、払わずに止める
  const raise = (id, want) => {
    const i = at.get(id), first = raised[i]; put[id] = put[id] || 0;
    while (want > put[id]) {
      const room = expeditionBondRoom(raised[i], cap);
      if (want - put[id] <= room) break;
      const r = breakOnce([room > 0 ? applyBondXpGain(raised[i], room, cap).masu : raised[i]], [id]);
      if (!r.ids.length || !(expeditionBondRoom(r.list[0], cap) > 0)) break;
      pay(r); raised[i] = r.list[0]; put[id] += room;
    }
    return raised[i] !== first;
  };
  // 突破で広がった空きを、受け取る前の絆から数え直して分ける
  const share = () => { const list = raised.map((m, i) => (m === masuMons[i] ? m : { ...m, bondXp: masuMons[i].bondXp })); return free ? expeditionFreeBond(total, alloc, list, cap, awards) : expeditionAutoBond(awards, list, cap); };
  const ids = masuMons.map((m) => String(m.id)), own = ids.filter((id) => shares[id] > 0), other = ids.filter((id) => !(shares[id] > 0) && awards.some((a) => a.gain > 0 && String(a.masuId) === id));
  own.forEach((id) => raise(id, shares[id]));
  let plan = share();
  const lost = () => (free ? plan.left : plan.rest);
  for (const id of [...own, ...other]) { if (!(lost() > 0)) break; if (raise(id, (plan.gains[id] || 0) + lost())) plan = share(); }
  const bonds = [];
  let masus = raised.map((m, i) => {
    const id = String(m.id), gain = plan.gains[id] || 0;
    if (!(gain > 0)) return m;
    const r = applyBondXpGain(m, gain - (put[id] || 0), cap);
    bonds.push({ id, gain, before: masuBondLevelInfo(masuMons[i]).level, after: r.after.level });
    return r.masu;
  });
  if (bonds.length) { const r = breakOnce(masus, bonds.map((b) => b.id)); pay(r); masus = r.list; }
  return { ...plan, bonds, masus, broke: expeditionBreakSpent({ succeededMasuIds: done, nextGold: purse.gold, nextOwnedItems: { [BREAKTHROUGH_ITEM_ID]: purse.psyche } }, gold, psyche) };
};

// ---- 保存の口。読む → 足し引き → 書く を1つずつ進める ----
const expeditionTurn = (fn) => mhTurnLocked(EXPEDITION_KEY, fn);
// 端末に書いてある値をじかに読む(storeGet は、書けなかった時に手元の控えを返すことがある)
const expeditionStoredRaw = async (key) => (window.storage ? (await window.storage.get(key, false))?.value : window.localStorage.getItem(key));
const expeditionStored = async (key) => { const raw = await expeditionStoredRaw(key); return raw == null ? null : JSON.parse(raw); };
// 読めない・新しい版で書いた記録の時は blocked の空を返す。この間は、ためない・書かない・受け取れない
const loadExpedition = async () => {
  const blocked = () => ({ ...normalizeExpedition(null), blocked: true });
  let raw = null;
  try { raw = await expeditionStoredRaw(EXPEDITION_KEY); } catch { return blocked(); }
  if (raw == null) return normalizeExpedition(null);
  let value = null;
  try { value = JSON.parse(raw); } catch { value = await storeGet(EXPEDITION_KEY, null, false); } // 壊れた文字は、storeGet が別の場所へ控えてから既定値になる
  return Number(value?.v) > 1 ? blocked() : normalizeExpedition(value);
};
const updateExpedition = (change) => expeditionTurn(async () => {
  const before = await loadExpedition();
  if (before.blocked) return before;
  const next = change(before);
  if (next && next !== before) await storeSet(EXPEDITION_KEY, next, false);
  return next || before;
});

// ---- 最初の案内(2026-12-25 社長 r1223-784) ----
// 見た事の印だけを別のキーに置く。seen … 案内を出した / opened … 遠征の画面を1度でも開いた / home … ホームの吹き出しを出した
const EXPEDITION_TUTORIAL_KEY = 'mh_expedition_tutorial_v1';
const normalizeExpeditionTutorial = (value) => { const v = expeditionPlain(value) ? value : {}; return { ...v, v: 1, seen: v.seen === true, opened: v.opened === true, home: v.home === true }; };
const loadExpeditionTutorial = async () => normalizeExpeditionTutorial(await storeGet(EXPEDITION_TUTORIAL_KEY, null, false));
const markExpeditionTutorial = (patch) => mhTurnLocked(EXPEDITION_TUTORIAL_KEY, async () => {
  const before = await loadExpeditionTutorial();
  if (Object.keys(patch).every((k) => before[k] === patch[k])) return before;
  const next = normalizeExpeditionTutorial({ ...before, ...patch });
  await storeSet(EXPEDITION_TUTORIAL_KEY, next, false);
  return next;
});
const expeditionMeasured = (state) => Object.keys(state.pace).length > 0;
// もう使っている人(1度でも受け取った・速さを測って出発した)には、自分からは出さない
const expeditionTutorialWanted = (state, tutorial) => !state.blocked && !tutorial.seen && !(state.total.trips > 0 || (state.started && expeditionMeasured(state)));
// ホームの「NEW」と吹き出し。まだ開いていなくて、クイックを1度クリアして出発できる人にだけ
const expeditionHomeNew = (state, tutorial, ids) => !state.blocked && !tutorial.opened && !state.started && !state.total.trips && ids.length > 0;
// 案内のページ。最後は、その人が次に押すボタン(クイックへ・AUTO設定へ・力だめし)。速さが決まっている人は受け取り方まで
//   文と光らせる所は QUICK_GUIDE_PAGES.expedition(56-quick-guide.jsx)。view … そのページのあいだ見せる画面
const expeditionTutorialPages = (state, ids, ready) => {
  const measured = expeditionMeasured(state), last = !ids.length ? 'x.quick' : !ready ? 'x.auto' : measured ? null : 'x.trial';
  return ['x.trip', 'x.policy', 'x.claim', last].filter(Boolean).map((id) => ({ ...QUICK_GUIDE_PAGES.expedition.find((p) => p.id === id), view: id === 'x.policy' || id === 'x.claim' || (id === 'x.trip' && measured) ? 'get' : 'first' }));
};
const EXPEDITION_SAMPLE_LAPS = 30; // まだたまっていない人に、受け取りの画面を見せる時の見本の数(保存しない)

// ---- 読み物のあいだの3倍 ----
// 印は { open, openedAt, touchedAt }。事件簿の印は xmasNovelPresence(79-screen-xmas-novel.jsx)、特別編はこれ
const xmasSpecialPresence = { open: false, openedAt: 0, touchedAt: 0 };
// 特別編を開いているあいだ、印を置く。触れた = 人の操作だけ(事件簿と同じ)。戻り値で片づける
const expeditionReadStart = (presence) => {
  const touch = (e) => { if (e && e.isTrusted && !e.repeat) presence.touchedAt = Date.now(); }, kinds = ['pointerdown', 'keydown', 'wheel'];
  kinds.forEach((k) => document.addEventListener(k, touch, { capture: true, passive: true }));
  presence.open = true; presence.openedAt = presence.touchedAt = Date.now();
  return () => { presence.open = false; kinds.forEach((k) => document.removeEventListener(k, touch, { capture: true })); };
};
// 直前の step ミリ秒のうち、3倍で数える分。開いた時から、最後に触れて3分たつまで。2つ開いていても重ねない
const expeditionReadMs = (presences, step, now = Date.now()) => presences.reduce((most, p) => {
  if (!p || !p.open || !(p.touchedAt <= now)) return most;
  return Math.max(most, Math.min(now, p.touchedAt + EXPEDITION_READ_IDLE_MS) - Math.max(now - step, expeditionNum(p.openedAt)));
}, 0);

// ---- 見えている時間を数える ----
// 数えるのは1つの画面だけ。錠が使えない端末は、最後に数えた画面の印で決める(印はセーブデータではない)
const EXPEDITION_LEAD_KEY = '__mh_expedition_lead__';
const expeditionWatchTime = (onTime) => {
  if (typeof document === 'undefined') return () => {};
  // 画面ごとの番号。Math.random は使わない(撮り比べは乱数の順番を固定しているので、1回引くだけで助手の居場所などが全部ずれて見える)
  const me = `${Date.now()}-${quickLoopNow()}-${typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : ''}`, locks = typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function' ? navigator.locks : null;
  let stopped = false, lead = false, last = 0, release = null, waiting = null;
  const visible = () => document.visibilityState === 'visible';
  const count = () => {
    const now = quickLoopNow(), step = now - last; last = now;
    if (!lead || !(step > 0)) return;
    onTime(Math.min(step, EXPEDITION_STEP_MAX_MS));
  };
  const begin = () => { if (stopped || !visible()) return false; lead = true; last = quickLoopNow(); return true; };
  const enter = () => {
    if (lead || waiting || stopped || !visible()) return;
    if (!locks) {
      try { const row = JSON.parse(window.localStorage.getItem(EXPEDITION_LEAD_KEY) || 'null'), age = Date.now() - Number(row?.t); if (row && row.id !== me && age >= 0 && age < PLAYTIME_TICK_MS * 2) return; } catch (_) { return; }
      if (begin()) mark();
      return;
    }
    const abort = typeof AbortController !== 'undefined' ? new AbortController() : null; waiting = abort || {};
    locks.request(EXPEDITION_LEAD_KEY, abort ? { signal: abort.signal } : {}, () => { waiting = null; if (!begin()) return undefined; return new Promise((done) => { release = done; }); }).catch(() => { waiting = null; });
  };
  const mark = () => { try { window.localStorage.setItem(EXPEDITION_LEAD_KEY, JSON.stringify({ id: me, t: Date.now() })); } catch (_) { lead = false; } };
  const leave = () => { count(); lead = false; if (waiting?.abort) waiting.abort(); if (release) { release(); release = null; } };
  const tick = () => {
    if (!lead) { enter(); return; }
    if (!visible()) { leave(); return; }
    if (!locks) { try { const row = JSON.parse(window.localStorage.getItem(EXPEDITION_LEAD_KEY) || 'null'); if (row && row.id !== me) { lead = false; return; } } catch (_) { lead = false; return; } mark(); }
    count();
  };
  const onVisibility = () => { if (visible()) enter(); else leave(); };
  const timer = setInterval(tick, PLAYTIME_TICK_MS);
  document.addEventListener('visibilitychange', onVisibility);
  enter();
  return () => { stopped = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVisibility); leave(); };
};
// 旅の記録の「どこで遊んだか」
const expeditionKindOf = (screen, lifeOpen, successOpen) => successOpen || screen === 'MONSUC' ? 'success' : lifeOpen ? 'other' : /^RHYTHM_/.test(screen) ? 'beat' : /^(BATTLE|WAVE|REWARD|PICK|RESULT|RAID_JACK|SPECIES_CHALLENGE|CARD_)/.test(screen) ? 'battle' : 'other';
