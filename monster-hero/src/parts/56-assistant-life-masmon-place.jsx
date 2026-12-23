// ===== 中庭・図書室の効き目(2026-12-22 社長・総点検667) =====
// 助手が中庭で過ごした回 … その助手のマスモン全員のストレス −5 / 図書室で過ごした回 … マスモン1体の、いちばん低い技の熟練 +1。どちらも助手1人につき1日2回まで(朝4時に戻る)
//   回は助手の移動(2時間ごと)の1回。助手ライフの様子が決まったとき(56-assistant-life.jsx の assistantLifeNow)に1度だけ呼ばれる
//   保存は新しいキー mh_assistant_life_place_fx_v1 { v, day, s: { [助手]: { garden: [回], library: [回] } } } だけ。
//   マスモンの育成・修行の保存は、いまある書き方(ストレスと熟練の値)で動かすだけで、形も名前も変えない
//   図書室の1体は「きょう修行したマスモン・いなければ先頭」(応援と同じ選び方)。寿命が来たマスモンの熟練は伸びない(修行と同じ)
const ASSISTANT_LIFE_PLACE_FX_KEY = 'mh_assistant_life_place_fx_v1';
const ASSISTANT_LIFE_PLACE_FX = Object.freeze({ perDay: 2, gardenStr: 5, libraryMastery: 1 });
const normalizeAssistantLifePlaceFx = (v) => {
  const o = { v: 1, day: '', s: {} };
  if (!v || typeof v !== 'object' || Array.isArray(v)) return o;
  o.day = typeof v.day === 'string' ? v.day.slice(0, 10) : '';
  if (v.s && typeof v.s === 'object') for (const [id, x] of Object.entries(v.s).slice(0, 24)) {
    if (!/^[a-z]{2,12}$/.test(id) || !x || typeof x !== 'object') continue;
    const abs = (list) => [...new Set((Array.isArray(list) ? list : []).filter(Number.isInteger))].slice(-ASSISTANT_LIFE_PLACE_FX.perDay);
    o.s[id] = { garden: abs(x.garden), library: abs(x.library) };
  }
  return o;
};
const ASSISTANT_LIFE_PLACE_FX_STORE = {
  loaded: false, p: null, state: normalizeAssistantLifePlaceFx(null),
  load() { if (this.loaded) return Promise.resolve(this.state); if (!this.p) this.p = (async () => { let raw = null; try { raw = await storeGet(ASSISTANT_LIFE_PLACE_FX_KEY, null, false); } catch (_) {} this.state = normalizeAssistantLifePlaceFx(raw); this.loaded = true; return this.state; })(); return this.p; },
  save(next) { this.state = next; try { storeSet(ASSISTANT_LIFE_PLACE_FX_KEY, next, false); } catch (_) {} },
};
const assistantLifePlaceFxOn = () => typeof assistantLifeBodyOn === 'function' && assistantLifeBodyOn() && typeof amgOn === 'function' && amgOn();
const assistantLifePlaceFxRows = (aid) => (typeof ASSISTANT_MASMON_STORE !== 'undefined' && ASSISTANT_MASMON_STORE.loaded && typeof assistantMasmonRowsOf === 'function' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, aid) : []);
// 中庭: 全員のストレスを下げる。下がった数(体)を返す
const assistantLifePlaceFxGarden = (aid) => {
  if (!AMG_STORE.loaded) return 0;
  const st = AMG_STORE.state; const mons = { ...(st.mons[aid] || {}) }; let n = 0;
  for (const row of assistantLifePlaceFxRows(aid)) {
    const k = amgMonKey(row.slot, row.monster); const e = mons[k];
    if (!e || !(e.str > 0)) continue;
    mons[k] = { ...e, str: amgClamp(e.str - ASSISTANT_LIFE_PLACE_FX.gardenStr, 0, 100) }; n++;
  }
  return n && amgSave({ ...st, mons: { ...st.mons, [aid]: mons } }) !== false ? n : 0;
};
// 育成の値(6能力・ストレス)がもう作られているか
const assistantLifePlaceFxHasEntry = (aid, row) => !!(row && AMG_STORE.loaded && (AMG_STORE.state.mons[aid] || {})[amgMonKey(row.slot, row.monster)]);
// 図書室で伸びる1体(きょう修行したマスモン・いなければ先頭)
const assistantLifePlaceFxReader = (aid, now) => {
  if (typeof amgtOn !== 'function' || !amgtOn() || !AMGT_STORE.loaded) return null;
  const last = typeof amgcLastShugyo === 'function' ? amgcLastShugyo(aid, now) : null;
  return (last && last.today ? last.row : null) || assistantLifePlaceFxRows(aid).slice().sort((a, b) => a.slot - b.slot)[0] || null;
};
// その場所で効き目を起こせるか。育成の値がまだ無いマスモンに修行の入れ物を作ると、熟練が Lv1 と同じ低い値で決まってしまうので、値ができるまで何もしない
const assistantLifePlaceFxReady = (aid, place, now) => (place === 'garden' ? assistantLifePlaceFxRows(aid).some(row => assistantLifePlaceFxHasEntry(aid, row)) : assistantLifePlaceFxHasEntry(aid, assistantLifePlaceFxReader(aid, now)));
// 図書室: 1体の、いちばん低い技の熟練を上げる。{ nick, tech } か null
const assistantLifePlaceFxLibrary = (aid, now) => {
  const row = assistantLifePlaceFxReader(aid, now);
  if (!assistantLifePlaceFxHasEntry(aid, row) || (typeof amgbLifeOver === 'function' && amgbLifeOver(aid, row))) return null;
  const { next, me } = amgtEnsure(AMGT_STORE.state, aid, row, typeof amgEntryOf === 'function' ? amgEntryOf(aid, row) : null);
  const tid = me.learn.slice().sort((a, b) => (me.m[a] || 0) - (me.m[b] || 0) || a.localeCompare(b))[0];
  if (!tid || (me.m[tid] || 0) >= 100) return null;
  me.m[tid] = Math.min(100, (me.m[tid] || 0) + ASSISTANT_LIFE_PLACE_FX.libraryMastery);
  if (amgtSave(next) === false) return null;
  return { nick: row.nick || '', tech: typeof amgcTechName === 'function' ? amgcTechName(row.monster, tid) : '' };
};
const assistantLifePlaceFxOnSlot = async (life, slot, now = Date.now()) => {
  if (!assistantLifePlaceFxOn() || !life || !slot || life.abs !== slot.abs) return null;
  const at = {}; for (const g of life.groups || []) for (const id of g.ids) at[id] = g.place; for (const [id, x] of Object.entries(life.solo || {})) at[id] = x.place;
  const who = Object.keys(at).filter(id => at[id] === 'garden' || at[id] === 'library').sort();
  if (!who.length) return null;
  await Promise.all([ASSISTANT_LIFE_PLACE_FX_STORE.load(), AMG_STORE.load(), ASSISTANT_MASMON_STORE.load(), typeof AMGT_STORE !== 'undefined' ? AMGT_STORE.load() : null, typeof AMGB_STORE !== 'undefined' && typeof amgbOn === 'function' && amgbOn() ? AMGB_STORE.load() : null]);
  const day = typeof assistantLifeDayKey === 'function' ? assistantLifeDayKey(now) : '';
  // 育成の値がまだ無い助手だけ、先に作る(もうある助手の育成はここで進めない)。待つのはここまで。下の印と効き目は一続きで動かす
  for (const id of who) if (!assistantLifePlaceFxReady(id, at[id], now) && typeof amgTick === 'function') { try { await amgTick(id, now); } catch (_) {} }
  const played = [], read = [];
  for (const id of who) {
    const cur = ASSISTANT_LIFE_PLACE_FX_STORE.state.day === day ? ASSISTANT_LIFE_PLACE_FX_STORE.state : { v: 1, day, s: {} };
    const mine = cur.s[id] || { garden: [], library: [] }; const place = at[id];
    if (mine[place].includes(slot.abs) || mine[place].length >= ASSISTANT_LIFE_PLACE_FX.perDay) continue;
    if (!assistantLifePlaceFxReady(id, place, now)) continue; // 値がまだ無い → 回も数えない
    // 先に回の印を付ける(同じ回で二重に効かせない)
    ASSISTANT_LIFE_PLACE_FX_STORE.save({ ...cur, s: { ...cur.s, [id]: { ...mine, [place]: [...mine[place], slot.abs] } } });
    if (place === 'garden') { if (assistantLifePlaceFxGarden(id)) played.push(id); }
    else { const r = assistantLifePlaceFxLibrary(id, now); if (r) read.push({ id, ...r }); }
  }
  // 今日あったこと(効き目が起きた回だけ)
  if (typeof assistantLifeDiaryAdd === 'function') {
    if (played.length) void assistantLifeDiaryAdd(`🌷 中庭で${played.map(assistantLifeName).join('・')}のマスモンが遊んだ(ストレス −${ASSISTANT_LIFE_PLACE_FX.gardenStr})`, played, { now });
    if (read.length) void assistantLifeDiaryAdd(read.length === 1 && read[0].nick && read[0].tech ? `📚 図書室で${assistantLifeName(read[0].id)}の${read[0].nick}の技が伸びた(${read[0].tech} 熟練 +${ASSISTANT_LIFE_PLACE_FX.libraryMastery})` : `📚 図書室で${read.map(r => assistantLifeName(r.id)).join('・')}のマスモンの技が伸びた(熟練 +${ASSISTANT_LIFE_PLACE_FX.libraryMastery})`, read.map(r => r.id), { now });
  }
  return { played, read };
};
