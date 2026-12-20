const BEAT_QUEST_PREVIEW_KEY = 'mh_beat_quest_preview_proto';
const beatQuestPreviewOn = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(BEAT_QUEST_PREVIEW_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const beatQuestOpen = () => BEAT_QUEST_RELEASE === true || beatQuestPreviewOn();
const beatQuestNoGear = () => typeof BEAT_QUEST_TRIAL_NO_GEAR !== 'undefined' && BEAT_QUEST_TRIAL_NO_GEAR && !beatQuestPreviewOn();
const BEAT_QUEST_RANK_KEY = 'mh_beat_quest_rank_v1';
const BEAT_QUEST_RANK_MUL = Object.freeze([0, 0.6, 1, 1.3, 1.6, 2]);
const beatQuestRankScore = (dealt, tier) => Math.max(0, Math.round((Number(dealt) || 0) * (BEAT_QUEST_RANK_MUL[tier] || 0)));
const beatQuestNormalizeRank = raw => {
  const o = raw && typeof raw === 'object' ? raw : {};
  const n = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0;
  const week = typeof o.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.week) ? o.week : '';
  const bossId = typeof o.bossId === 'string' && /^[a-z0-9_]{1,32}$/.test(o.bossId) ? o.bossId : '';
  const best = week && bossId ? n(o.best) : 0;
  const party = Array.isArray(o.party) ? o.party.filter(x => typeof x === 'string' && /^[A-Za-z]{2,32}$/.test(x)).slice(0, 3) : [];
  return {
    week,
    bossId,
    best,
    sent: Math.min(best, n(o.sent)),
    party
  };
};
const beatQuestRankCond = (tier, boss, nowMs = Date.now()) => ({
  tier,
  bossId: boss.id,
  week: beatQuestWeekKey(nowMs)
});
const beatQuestRankCondOk = (cond, battle) => {
  if (!cond || !BEAT_QUEST_RANK_MUL[cond.tier] || !battle || battle.tier !== cond.tier) return false;
  const boss = beatQuestTurnWeeklyBoss(cond.week);
  return !!boss && boss.id === cond.bossId && battle.bossId === cond.bossId && !!battle.foe && (battle.foe.kind || 'boss') === 'boss' && battle.foe.sp === boss.sp;
};
const BEAT_QUEST_TX_KEY = 'mh_beat_quest_tx_v2';
const BEAT_QUEST_TRAIN_DAILY_KEY = 'mh_beat_quest_train_daily_v1';
const BEAT_QUEST_TRAIN_DAILY_MAX = 5;
const beatQuestTrainDayKey = now => rhythmBuddyDayKey(now);
const beatQuestTrainDailyOf = raw => {
  if (!raw || typeof raw.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.day) || !Number.isSafeInteger(raw.used) || raw.used < 0) return null;
  return {
    day: raw.day,
    used: Math.min(raw.used, BEAT_QUEST_TRAIN_DAILY_MAX)
  };
};
const beatQuestTrainDailyLeft = (raw, now = Date.now()) => {
  if (raw && raw.unreadable === true) return 0;
  const rec = beatQuestTrainDailyOf(raw);
  return BEAT_QUEST_TRAIN_DAILY_MAX - (rec && rec.day >= beatQuestTrainDayKey(now) ? rec.used : 0);
};
const beatQuestTrainDailySpend = (raw, now = Date.now()) => {
  const left = beatQuestTrainDailyLeft(raw, now);
  if (!left) return null;
  const rec = beatQuestTrainDailyOf(raw),
    today = beatQuestTrainDayKey(now);
  return {
    day: rec && rec.day > today ? rec.day : today,
    used: BEAT_QUEST_TRAIN_DAILY_MAX - left + 1
  };
};
const BEAT_QUEST_TAVERN_KEY = 'mh_beat_quest_tavern_v2';
const BEAT_QUEST_SAVE_KEYS = Object.freeze({
  storyEquipRaw: BEAT_QUEST_STORY_EQUIP_KEY,
  trainDaily: BEAT_QUEST_TRAIN_DAILY_KEY,
  tavern: BEAT_QUEST_TAVERN_KEY,
  starter: BEAT_QUEST_STARTER_KEY,
  party: BEAT_QUEST_PARTY_KEY,
  best: BEAT_QUEST_BEST_KEY,
  rank: BEAT_QUEST_RANK_KEY,
  ui: BEAT_QUEST_UI_KEY,
  weekly: BEAT_QUEST_WEEKLY_KEY,
  weapons: BEAT_QUEST_WEAPONS_KEY,
  wield: BEAT_QUEST_WIELD_KEY,
  wsub: BEAT_QUEST_WIELD_SUB_KEY
});
const beatQuestSaveOne = async (io, k, v) => {
  try {
    return (await io.set(k, v)) !== false;
  } catch (_) {
    return false;
  }
};
const beatQuestSaveKeys = async (writes, io) => {
  if (!writes.length) return true;
  if (writes.length === 1) {
    if (await beatQuestSaveOne(io, writes[0][0], writes[0][1])) return true;
    if (!io.unchanged || !(await io.unchanged(writes[0][0], writes[0][2]))) await beatQuestSaveOne(io, writes[0][0], writes[0][2]);
    return false;
  }
  if (!(await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, {
    v: 1,
    set: Object.fromEntries(writes.map(([k, v]) => [k, v]))
  }))) {
    await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
    return false;
  }
  const done = [];
  for (const w of writes) {
    if (await beatQuestSaveOne(io, w[0], w[1])) {
      done.push(w);
      continue;
    }
    for (const d of [...done, w]) await beatQuestSaveOne(io, d[0], d[2]);
    await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
    return false;
  }
  await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
  return true;
};
const beatQuestSaveReplay = async io => {
  let tx = null;
  try {
    tx = await io.get(BEAT_QUEST_TX_KEY, null);
  } catch (_) {
    return false;
  }
  if (!tx || typeof tx !== 'object' || tx.v !== 1 || !tx.set || typeof tx.set !== 'object' || Array.isArray(tx.set)) return false;
  const allowed = new Set(Object.values(BEAT_QUEST_SAVE_KEYS));
  for (const [k, v] of Object.entries(tx.set)) if (allowed.has(k) && !(await beatQuestSaveOne(io, k, v))) return false;
  await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
  return true;
};
const BEAT_QUEST_TAVERN_TX_KEY = 'mh_beat_quest_tavern_tx_v2';
const BEAT_QUEST_TAVERN_TX_FIELDS = Object.freeze(['tavern', 'party', 'wield', 'wsub']);
const beatQuestTavernTxKeys = () => BEAT_QUEST_TAVERN_TX_FIELDS.map(f => BEAT_QUEST_SAVE_KEYS[f]);
const beatQuestStoredRaw = async key => window.storage ? (await window.storage.get(key, false))?.value : window.localStorage.getItem(key);
const beatQuestEntryGet = async key => {
  const raw = await beatQuestStoredRaw(key);
  if (raw == null) return null;
  try {
    return parseStoredOrStash(key, raw);
  } catch (_) {
    return storeGet(key, null);
  }
};
const beatQuestTavernStorage = {
  async get(key) {
    const raw = await beatQuestStoredRaw(key);
    return raw == null ? null : JSON.parse(raw);
  },
  async set(key, value) {
    if (isStorageWriteBlocked()) return false;
    const raw = JSON.stringify(value);
    if (window.storage) await window.storage.set(key, raw, false);else window.localStorage.setItem(key, raw);
    return true;
  }
};
const beatQuestTavernTxValid = tx => {
  const record = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!record(tx) || tx.v !== 1 || Object.keys(tx).length !== 3 || !record(tx.before) || !record(tx.after)) return false;
  const keys = Object.keys(tx.before);
  if (!keys.includes(BEAT_QUEST_PARTY_KEY) || keys.length !== Object.keys(tx.after).length || keys.some(k => !beatQuestTavernTxKeys().includes(k) || !Object.hasOwn(tx.after, k))) return false;
  try {
    if (!beatQuestTavernPartyReadable(tx.before[BEAT_QUEST_PARTY_KEY]) || !beatQuestTavernPartyReadable(tx.after[BEAT_QUEST_PARTY_KEY])) return false;
    for (const row of [tx.before, tx.after]) {
      if (Object.hasOwn(row, BEAT_QUEST_TAVERN_KEY)) beatQuestTavernParse(row[BEAT_QUEST_TAVERN_KEY]);
      if (Object.hasOwn(row, BEAT_QUEST_WIELD_KEY) && row[BEAT_QUEST_WIELD_KEY] !== null && (!record(row[BEAT_QUEST_WIELD_KEY]) || Object.values(row[BEAT_QUEST_WIELD_KEY]).some(v => typeof v !== 'string'))) return false;
      if (Object.hasOwn(row, BEAT_QUEST_WIELD_SUB_KEY) && row[BEAT_QUEST_WIELD_SUB_KEY] !== null && (!record(row[BEAT_QUEST_WIELD_SUB_KEY]) || Object.values(row[BEAT_QUEST_WIELD_SUB_KEY]).some(v => !Array.isArray(v) || v.some(x => !record(x) || Object.keys(x).length !== 2 || typeof x.u !== 'string' || !['n', 'u'].includes(x.s))))) return false;
    }
    return true;
  } catch (_) {
    return false;
  }
};
const beatQuestTavernWriteProof = async (io, key, value) => {
  try {
    await io.set(key, value);
  } catch (_) {}
  return beatQuestTavernSame(await io.get(key), value);
};
const beatQuestTavernRowsMatch = async (io, keys, value) => {
  for (const key of keys) if (!beatQuestTavernSame(await io.get(key), value[key])) return false;
  return true;
};
const beatQuestTavernClear = async (io, tx, values) => {
  const keys = Object.keys(values);
  if (!(await beatQuestTavernRowsMatch(io, keys, values)) || !beatQuestTavernSame(await io.get(BEAT_QUEST_TAVERN_TX_KEY), tx) || !(await beatQuestTavernWriteProof(io, BEAT_QUEST_TAVERN_TX_KEY, null))) return false;
  if (io === beatQuestTavernStorage) for (const k of keys) _memStore[k] = values[k];
  return true;
};
const beatQuestTavernRestore = async (io, tx) => {
  if (!beatQuestTavernTxValid(tx) || !beatQuestTavernSame(await io.get(BEAT_QUEST_TAVERN_TX_KEY), tx) || (await io.get(BEAT_QUEST_TX_KEY)) !== null) return false;
  const keys = Object.keys(tx.before),
    isKnown = (k, v) => beatQuestTavernSame(v, tx.before[k]) || beatQuestTavernSame(v, tx.after[k]);
  for (const k of keys) if (!isKnown(k, await io.get(k))) return false;
  for (const k of keys) {
    if (!beatQuestTavernSame(await io.get(BEAT_QUEST_TAVERN_TX_KEY), tx)) return false;
    const cur = await io.get(k);
    if (!isKnown(k, cur) || !beatQuestTavernSame(cur, tx.before[k]) && !(await beatQuestTavernWriteProof(io, k, tx.before[k]))) return false;
  }
  return beatQuestTavernClear(io, tx, tx.before);
};
const beatQuestTavernSave = async (io, writes, raw) => {
  const keys = writes.map(([k]) => k);
  const tx = {
    v: 1,
    before: Object.fromEntries(keys.map(k => [k, raw[k]])),
    after: Object.fromEntries(writes)
  };
  try {
    if ((await io.get(BEAT_QUEST_TAVERN_TX_KEY)) !== null) return 'pending';
    if ((await io.get(BEAT_QUEST_TX_KEY)) !== null || !beatQuestTavernTxValid(tx) || !(await beatQuestTavernRowsMatch(io, keys, tx.before))) return 'rejected';
    if (!(await beatQuestTavernWriteProof(io, BEAT_QUEST_TAVERN_TX_KEY, tx))) return (await io.get(BEAT_QUEST_TAVERN_TX_KEY)) === null ? 'rejected' : 'pending';
    for (const k of keys) {
      if (!beatQuestTavernSame(await io.get(BEAT_QUEST_TAVERN_TX_KEY), tx)) return 'pending';
      if (!beatQuestTavernSame(await io.get(k), tx.before[k]) || !(await beatQuestTavernWriteProof(io, k, tx.after[k]))) {
        return (await beatQuestTavernRestore(io, tx)) ? 'rejected' : 'pending';
      }
    }
    if (await beatQuestTavernClear(io, tx, tx.after)) return 'saved';
    return (await beatQuestTavernRestore(io, tx)) ? 'rejected' : 'pending';
  } catch (_) {
    return 'pending';
  }
};
const BEAT_QUEST_ARMOR_BROKEN_NOTE = '防具の記録が読めませんでした。ほかの記録は守られています';
const BEAT_QUEST_OPEN_AT = {
  v: ''
};
const beatQuestReadStoryEquipRaw = async key => {
  try {
    if (typeof window === 'undefined') return undefined;
    if (window.storage) {
      const r = await window.storage.get(key);
      if (r && r.value != null) return JSON.parse(r.value) ?? undefined;
    }
    if (!window.localStorage) return window.storage ? null : undefined;
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw) ?? undefined;
  } catch (_) {
    return undefined;
  }
};
const BEAT_QUEST_STORE = (() => {
  let state = {
    storyEquipRaw: undefined,
    entryRead: 'reading',
    trainDaily: null,
    tavern: null,
    tavernBroken: false,
    tavernPending: false,
    starter: null,
    party: beatQuestNormalizeParty(null),
    best: beatQuestNormalizeBest(null),
    rank: beatQuestNormalizeRank(null),
    gear: {
      items: []
    },
    loadout: {},
    ui: beatQuestNormalizeUi(null),
    codex: beatQuestNormalizeCodex(null),
    mats: beatQuestNormalizeMats(null),
    weekly: null,
    forge: null,
    last: null,
    battle: null,
    ...beatQuestWeaponState(null, null, null, null)
  };
  let loaded = false,
    tavernReload = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  const io = {
    get: (k, d) => storeGet(k, d),
    set: (k, v) => storeSet(k, v),
    unchanged: async (k, old) => k === BEAT_QUEST_STORY_EQUIP_KEY && old === null && (await beatQuestReadStoryEquipRaw(k)) === null
  };
  let common = null;
  const GC_FIELDS = ['gear', 'loadout', 'codex', 'mats'];
  if (typeof BEAT_QUEST_GEAR_BAG !== 'undefined') BEAT_QUEST_GEAR_BAG.subscribe(c => {
    if (!common || !loaded) return;
    const v = beatGearQuestView(c);
    common = v;
    state = {
      ...state,
      ...v
    };
    emit();
  });
  const checkTavern = async () => {
    try {
      const tx = await beatQuestTavernStorage.get(BEAT_QUEST_TAVERN_TX_KEY);
      if (tx !== null) {
        tavernReload = true;
        if (!(await beatQuestTavernRestore(beatQuestTavernStorage, tx))) throw new Error('酒場の記録を確認できません');
      }
      return tavernReload || state.tavernPending;
    } catch (err) {
      if (!state.tavernPending) {
        state = {
          ...state,
          tavernPending: true
        };
        emit();
      }
      throw err;
    }
  };
  const readAll = async () => {
    const tavernRecovered = await checkTavern();
    if (tavernRecovered && !state.tavernPending) {
      state = {
        ...state,
        tavernPending: true
      };
      emit();
    }
    await beatQuestSaveReplay(io);
    let tavern = null,
      tavernBroken = false;
    try {
      tavern = beatQuestTavernParse(await (tavernRecovered ? beatQuestTavernStorage.get(BEAT_QUEST_TAVERN_KEY) : beatGearArmorStrictGet(BEAT_QUEST_TAVERN_KEY)));
    } catch (err) {
      if (tavernRecovered) throw err;
      tavernBroken = true;
    }
    const [storyEquipRaw, trainRaw, partyRead, best, uiRaw, rankRaw, weeklyRaw] = await Promise.all([beatQuestReadStoryEquipRaw(BEAT_QUEST_STORY_EQUIP_KEY), storeGet(BEAT_QUEST_TRAIN_DAILY_KEY, null).catch(() => ({
      unreadable: true
    })), tavernRecovered ? null : beatQuestEntryGet(BEAT_QUEST_PARTY_KEY), storeGet(BEAT_QUEST_BEST_KEY, null).catch(() => null), storeGet(BEAT_QUEST_UI_KEY, null).catch(() => null), storeGet(BEAT_QUEST_RANK_KEY, null).catch(() => null), storeGet(BEAT_QUEST_WEEKLY_KEY, null).catch(() => ({
      unreadable: true
    }))]);
    const starter = beatQuestNormalizeStarter(await beatQuestEntryGet(BEAT_QUEST_STARTER_KEY));
    let wReadOk = true;
    const wFail = () => {
      wReadOk = false;
      return null;
    };
    const [wRaw, wieldRaw, subRaw] = await Promise.all([beatGearStrictGet(BEAT_QUEST_WEAPONS_KEY, null).catch(wFail), beatGearStrictGet(BEAT_QUEST_WIELD_KEY, null).catch(wFail), beatGearStrictGet(BEAT_QUEST_WIELD_SUB_KEY, null).catch(wFail)]);
    const [party, wield, sub] = tavernRecovered ? await Promise.all([BEAT_QUEST_PARTY_KEY, BEAT_QUEST_WIELD_KEY, BEAT_QUEST_WIELD_SUB_KEY].map(k => beatQuestTavernStorage.get(k))) : [partyRead, wieldRaw, subRaw];
    const wst = beatQuestWeaponState(wRaw, wield, sub, beatQuestNormalizeParty(party), wReadOk);
    const gc = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? await BEAT_QUEST_GEAR_BAG.ready() : null;
    if (gc) {
      const v = beatGearQuestView(gc);
      common = v;
      tavernReload = false;
      return {
        storyEquipRaw,
        entryRead: 'ready',
        trainDaily: trainRaw && trainRaw.unreadable === true ? trainRaw : beatQuestTrainDailyOf(trainRaw),
        tavern,
        tavernBroken,
        tavernPending: false,
        starter,
        party: beatQuestNormalizeParty(party),
        best: beatQuestNormalizeBest(best),
        rank: beatQuestNormalizeRank(rankRaw),
        ...v,
        ui: beatQuestNormalizeUi(uiRaw),
        weekly: weeklyRaw,
        forge: state.forge,
        last: state.last,
        battle: state.battle,
        ...wst
      };
    }
    throw new Error('beat quest bag unreadable');
  };
  const refresh = async () => {
    if (state.entryRead === 'failed') {
      state = {
        ...state,
        entryRead: 'reading'
      };
      emit();
    }
    try {
      state = await readAll();
      loaded = true;
    } catch (err) {
      loaded = false;
      state = {
        ...state,
        entryRead: 'failed'
      };
      throw err;
    } finally {
      emit();
    }
  };
  return {
    get: () => state,
    equipStory(key, slot, uid, expectedOwner = '') {
      let rejected = {
        ok: false,
        reason: 'read'
      };
      return this.update((snapshot, bag) => {
        rejected = {
          ok: false,
          reason: 'save'
        };
        const current = beatQuestStoryEquipRead(snapshot.storyEquipRaw, bag);
        if (!current.ok) {
          rejected = {
            ok: false,
            reason: 'read'
          };
          return null;
        }
        const draft = beatQuestStoryEquipChange(current, bag, key, slot, uid, false);
        const next = draft.reason === 'move' && draft.owner === expectedOwner ? beatQuestStoryEquipChange(current, bag, key, slot, uid, true) : draft;
        if (!next.ok) {
          rejected = next;
          return null;
        }
        return {
          storyEquipRaw: next.record
        };
      }, true).then(ok => ok ? {
        ok: true
      } : rejected);
    },
    load() {
      chain = chain.then(async () => {
        await refresh();
      }).catch(() => {});
      chain.then(() => {
        if (typeof beatQuestRankRetryOnce === 'function') void beatQuestRankRetryOnce();
      });
      return chain;
    },
    update(fn, opt = false) {
      const tavern = !!(opt && opt.tavern),
        readStoryEquip = opt === true;
      chain = chain.then(async () => {
        const wasLoaded = loaded;
        if (!loaded) {
          state = await readAll();
          loaded = true;
        } else if (await checkTavern()) await refresh();
        if (!wasLoaded) emit();
        const raw = tavern ? Object.fromEntries(await Promise.all(beatQuestTavernTxKeys().map(async k => [k, await beatQuestTavernStorage.get(k)]))) : null;
        const bag = readStoryEquip ? await BEAT_QUEST_GEAR_BAG.ready() : null;
        const before = readStoryEquip ? {
          ...state,
          storyEquipRaw: await beatQuestReadStoryEquipRaw(BEAT_QUEST_STORY_EQUIP_KEY)
        } : state;
        const patch = tavern ? await fn(before, raw) : fn(before, bag);
        if (!patch) return false;
        if (tavern && Object.keys(patch).some(f => !BEAT_QUEST_TAVERN_TX_FIELDS.includes(f))) return false;
        if ('storyEquipRaw' in patch && (!readStoryEquip || !beatQuestStoryEquipRead(before.storyEquipRaw, bag).ok || !beatQuestStoryEquipShapeOk(patch.storyEquipRaw))) return false;
        if (!state.wok && ['weapons', 'wield', 'wsub'].some(f => f in patch)) {
          emit();
          return false;
        }
        if (!common && GC_FIELDS.some(f => f in patch)) {
          emit();
          return false;
        }
        const gcPatch = common ? Object.fromEntries(GC_FIELDS.filter(f => f in patch).map(f => [f, patch[f]])) : null;
        const gcBefore = common;
        if (gcPatch?.gear?.items) {
          const savedBag = BEAT_QUEST_GEAR_BAG.get();
          const left = new Set(gcPatch.gear.items.map(it => it.uid));
          const removed = state.gear.items.filter(it => !left.has(it.uid));
          if (removed.length) {
            const raw = await beatQuestReadStoryEquipRaw(BEAT_QUEST_STORY_EQUIP_KEY),
              story = beatQuestStoryEquipRead(raw, savedBag);
            if (!story.ok || removed.some(it => Object.values(story.record.members).some(row => row.armor === it.uid || row.acc.includes(it.uid)))) {
              emit();
              return false;
            }
          }
        }
        let gcPrev = null,
          gcAfter = null;
        if (gcPatch && Object.keys(gcPatch).length) {
          gcPrev = BEAT_QUEST_GEAR_BAG.get();
          gcAfter = await BEAT_QUEST_GEAR_BAG.apply(cur => beatGearQuestApply(cur, gcBefore, gcPatch));
          if (!gcAfter) {
            emit();
            return false;
          }
        }
        const saveVal = (f, v) => f === 'weapons' ? beatQuestWeaponsForSave(v, state.wkeep) : v;
        const writes = Object.entries(BEAT_QUEST_SAVE_KEYS).filter(([f]) => f in patch && !(gcPatch && f in gcPatch)).map(([f, k]) => [k, saveVal(f, patch[f]), saveVal(f, before[f])]);
        if (tavern) {
          const outcome = await beatQuestTavernSave(beatQuestTavernStorage, writes, raw);
          if (outcome !== 'saved') {
            if (outcome === 'pending') state = {
              ...state,
              tavernPending: true
            };
            emit();
            return false;
          }
        } else if (!(await beatQuestSaveKeys(writes, io))) {
          if (gcPrev) await BEAT_QUEST_GEAR_BAG.restore(gcPrev, gcAfter);
          emit();
          return false;
        }
        state = {
          ...state,
          ...patch
        };
        if (gcPatch && Object.keys(gcPatch).length && BEAT_QUEST_GEAR_BAG.get()) {
          const v = beatGearQuestView(BEAT_QUEST_GEAR_BAG.get());
          common = v;
          state = {
            ...state,
            ...v
          };
        }
        emit();
        return true;
      }).catch(() => false);
      return chain;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})();
const useBeatQuestStore = (verifyEntry = false) => {
  const [s, setS] = React.useState(BEAT_QUEST_STORE.get);
  const [entryChecked, setEntryChecked] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    const off = BEAT_QUEST_STORE.subscribe(setS);
    const read = BEAT_QUEST_STORE.load();
    if (verifyEntry) void read.then(() => {
      if (!alive) return;
      setS(BEAT_QUEST_STORE.get());
      setEntryChecked(true);
    });
    return () => {
      alive = false;
      off();
    };
  }, [verifyEntry]);
  return verifyEntry && !entryChecked ? {
    ...s,
    entryRead: 'reading'
  } : s;
};
const BEAT_QUEST_TIER_DIFF = Object.freeze({
  1: 'NORMAL',
  2: 'HARD',
  3: 'EXPERT',
  4: 'MASTER',
  5: 'HELL'
});
const beatQuestEquipOf = (s, adventure = false) => {
  if (beatQuestNoGear()) return {
    gear: {
      items: []
    },
    loadout: {}
  };
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null;
  const layout = adventure ? beatQuestStoryEquipRead(s.storyEquipRaw, c) : null;
  return {
    gear: s.gear,
    loadout: s.loadout,
    weapons: s.weapons,
    wield: s.wield,
    sub: s.wsub,
    ...(c && c.gear && c.loadout ? {
      common: c
    } : {}),
    ...(layout?.active ? {
      storyEquip: layout.record
    } : {})
  };
};
const beatQuestTurnBegin = (tier, ch = 1) => BEAT_QUEST_STORE.update(s => {
  const now = Date.now();
  const boss = beatQuestTurnWeeklyBoss(beatQuestWeekKey(now));
  const battle = beatQuestRunStart({
    party: beatQuestFieldParty(s.party, s.starter),
    boss,
    tier,
    seed: (now ^ Math.floor(Math.random() * 1e9)) >>> 0,
    equip: beatQuestEquipOf(s)
  });
  const weekFirst = beatQuestNormalizeBest(s.best, beatQuestWeekKey(now)).wins === 0;
  if (battle.run) battle.run = {
    ...battle.run,
    cond: beatQuestRankCond(tier, boss, now)
  };
  if (battle.run) battle.run.ch = Math.max(1, Math.floor(Number(ch)) || 1);
  if (battle.run && weekFirst) battle.run.weekFirst = true;
  return {
    battle,
    last: null
  };
});
const beatQuestTurnRest = async () => {
  let acted = false;
  await BEAT_QUEST_STORE.update(s => {
    if (!s.battle || s.battle.over) return null;
    const now = beatQuestTurnNow(s.battle);
    if (!now || now.who !== 'ally') return null;
    acted = true;
    return beatQuestTurnResolve(s, beatQuestRunSettle(beatQuestTurnApply(s.battle, 0, BEAT_QUEST_REST_ID)));
  });
  if (acted) beatQuestTurnAfter();
};
const beatQuestTurnIdle = async () => {
  let acted = false;
  await BEAT_QUEST_STORE.update(s => {
    if (!s.battle || s.battle.over) return null;
    const now = beatQuestTurnNow(s.battle);
    if (!now || now.who !== 'foe') return null;
    acted = true;
    return beatQuestTurnResolve(s, beatQuestRunSettle(beatQuestTurnApply(s.battle, 0, null, {
      idle: true
    })));
  });
  if (acted) beatQuestTurnAfter();
};
const beatQuestSetTechs = (sp, ids) => BEAT_QUEST_STORE.update(s => {
  const list = [...new Set((Array.isArray(ids) ? ids : []).filter(x => typeof x === 'string'))].slice(0, BEAT_QUEST_TECH_MAX);
  const techs = {
    ...(s.party.techs || {})
  };
  if (list.length) techs[sp] = list;else delete techs[sp];
  return {
    party: {
      ...s.party,
      techs
    }
  };
});
const beatQuestRunAdvance = () => BEAT_QUEST_STORE.update(s => s.battle ? {
  battle: beatQuestRunNext(s.battle, beatQuestFieldParty(s.party, s.starter), beatQuestEquipOf(s, !!(s.battle.run?.story || s.battle.run?.train)))
} : null);
const beatQuestTakeDrop = (baseId, index, seed) => BEAT_QUEST_STORE.update(s => {
  const b = s.battle;
  const run = b && b.run;
  if (run && !beatQuestRunDropGuard(run, index, seed)) return null;
  if (typeof beatQuestIsWeaponDrop === 'function' && beatQuestIsWeaponDrop(baseId)) {
    if (!run || !Array.isArray(run.drop) || !run.drop.includes(baseId) || run.dropTaken || !s.wok) return null;
    const items = s.weapons && Array.isArray(s.weapons.items) ? s.weapons.items : [];
    if (items.length >= BEAT_QUEST_WEAPON_BAG_MAX) return null;
    const made = beatQuestWeaponFromDrop(baseId, `w${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`);
    if (!made) return null;
    const ins = typeof beatQuestRollInsc === 'function' ? beatQuestRollInsc(made.rarity) : [];
    const w = beatQuestNormalizeWeapon({
      ...made,
      insc: ins,
      ...(made.rarity === 'L' ? {
        lock: true
      } : {})
    });
    if (!w) return null;
    const fresh = !items.some(x => x && x.sp === w.sp);
    const tryIn = [...(Array.isArray(run.tryIn) ? run.tryIn : []), ...(fresh ? [{
      id: baseId,
      sp: w.sp,
      uid: w.uid
    }] : [])];
    return {
      weapons: {
        ...s.weapons,
        items: [...items, w]
      },
      battle: {
        ...b,
        run: {
          ...beatQuestRunDropDone(run, baseId),
          got: [...(Array.isArray(run.got) ? run.got : []), baseId],
          ...(tryIn.length ? {
            tryIn
          } : {})
        }
      }
    };
  }
  if (!run || !Array.isArray(run.drop) || !run.drop.includes(baseId) || run.dropTaken || !BEAT_QUEST_GEAR_BY_ID[baseId]) return null;
  if (s.gear.items.length >= BEAT_QUEST_GEAR_MAX) return null;
  const offer = typeof beatQuestRunArmorOffer === 'function' ? beatQuestRunArmorOffer(run, baseId) : null;
  const armor = offer && typeof beatQuestArmorDropMeta === 'function' ? beatQuestArmorDropMeta(baseId, offer.armorTier, offer.rarity) : null;
  if (offer && (!armor || typeof beatQuestArmorNewDropsOn !== 'function' || !beatQuestArmorNewDropsOn() || typeof beatQuestArmorUidOf !== 'function')) return null;
  const seedUid = `g${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const uid = armor ? beatQuestArmorUidOf(seedUid) : seedUid;
  if (!uid) return null;
  const rarity = armor ? armor.rarity : BEAT_QUEST_GEAR_BY_ID[baseId].rarity;
  const item = {
    uid,
    base: baseId,
    rarity,
    ...(armor || {}),
    insc: beatQuestRollInsc(rarity),
    ...(rarity === 'L' ? {
      lock: true
    } : {})
  };
  const gear = beatQuestNormalizeGear({
    items: [...s.gear.items, item]
  });
  const received = gear.items.find(x => x.uid === uid);
  if (armor && (!received || received.armorTier !== armor.armorTier || received.rarity !== rarity)) return null;
  const codex = beatQuestNormalizeCodex({
    got: {
      ...s.codex.got,
      [baseId]: (s.codex.got[baseId] || 0) + 1
    }
  });
  const got = Array.isArray(run.got) ? run.got : [];
  const gotArmor = armor ? [...(Array.isArray(run.gotArmor) ? run.gotArmor : []), {
    at: got.length,
    ...armor
  }] : run.gotArmor;
  return {
    gear,
    codex,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear),
    battle: {
      ...b,
      run: {
        ...beatQuestRunDropDone(run, baseId),
        got: [...got, baseId],
        ...(gotArmor ? {
          gotArmor
        } : {})
      }
    }
  };
});
const beatQuestSkipDrop = (index, seed) => BEAT_QUEST_STORE.update(s => {
  const b = s.battle;
  const run = b && b.run;
  if (!run || run.dropTaken || !beatQuestRunDropGuard(run, index, seed)) return null;
  return {
    battle: {
      ...b,
      run: beatQuestRunDropDone(run, 'skip')
    }
  };
});
const beatQuestWornLoadout = s => {
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null;
  const old = (c && c.loadout ? c.loadout.quest : s.loadout) || {};
  const layout = beatQuestStoryEquipRead(s.storyEquipRaw, c);
  const out = {
    ...old
  };
  if (layout.ok) for (const [key, row] of Object.entries(layout.record.members)) {
    out[key] = {
      ...out[key],
      storyArmor: row.armor,
      storyAcc1: row.acc[0],
      storyAcc2: row.acc[1],
      storyAcc3: row.acc[2]
    };
  }
  return out;
};
const beatQuestDiscardGear = uid => BEAT_QUEST_STORE.update(s => {
  const used = new Set(Object.values(beatQuestWornLoadout(s)).flatMap(v => Object.values(v)));
  if (used.has(uid) || !s.gear.items.some(it => it.uid === uid && !it.lock)) return null;
  const r = beatQuestSalvage(s.gear, beatQuestWornLoadout(s), s.mats, [uid]);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return {
    gear,
    mats: r.mats,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear)
  };
});
const beatQuestEquip = (key, slot, uid) => BEAT_QUEST_STORE.update(s => {
  const raw = {};
  for (const [k, v] of Object.entries(s.loadout)) raw[k] = Object.fromEntries(Object.entries(v).filter(([sl, u]) => !(uid && u === uid) && !(k === key && sl === slot)));
  if (uid) raw[key] = {
    ...(raw[key] || {}),
    [slot]: uid
  };
  return {
    loadout: beatQuestNormalizeLoadout(raw, s.gear)
  };
});
const beatQuestEquip5 = (key, slot, uid) => BEAT_QUEST_STORE.update(() => {
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null;
  if (!c) return null;
  return {
    loadout: beatGearQuestEquip5(c, key, slot, uid)
  };
});
const beatQuestEquipAuto5 = key => BEAT_QUEST_STORE.update(() => {
  const c = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' ? BEAT_QUEST_GEAR_BAG.get() : null;
  if (!c) return null;
  return {
    loadout: beatGearQuestAuto5(c, key)
  };
});
const beatQuestWieldSpOf = s => k => {
  const m = s.party.members.find(x => beatQuestMemberKey(x) === k);
  return m ? m.sp : null;
};
const beatQuestWieldPatch = (s, r) => {
  if (!r || !s.wok) return null;
  const wield = beatQuestNormalizeWield(r.wield, s.weapons, beatQuestWieldSpOf(s));
  return {
    wield,
    wsub: beatQuestNormalizeWieldSub(r.sub, s.weapons, wield, beatQuestWieldSpOf(s))
  };
};
const beatQuestWield = (key, uid) => BEAT_QUEST_STORE.update(s => beatQuestWieldPatch(s, beatQuestWieldApply(s.wield, s.wsub, key, uid || null)));
const beatQuestWieldSub = (key, i, uid, flow) => BEAT_QUEST_STORE.update(s => beatQuestWieldPatch(s, beatQuestSubApply(s.wield, s.wsub, key, i, uid || null, flow)));
const BEAT_QUEST_CH1_FORGE_EP = Object.freeze({
  plus: 4,
  star: 5,
  limit: 6,
  inherit: 7,
  reroll: 8
});
const beatQuestChapterForgeOpen = (story, mode) => !!(Array.isArray(story?.cleared) && Number.isInteger(BEAT_QUEST_CH1_FORGE_EP[mode]) && story.cleared.includes(BEAT_QUEST_CH1_FORGE_EP[mode]));
const beatQuestForgeApply = async (mode, apply) => beatQuestChapterForgeOpen(await beatQuestStoryLoad(), mode) ? BEAT_QUEST_STORE.update(apply) : false;
const beatQuestEnhanceGear = uid => beatQuestForgeApply('plus', s => {
  const r = beatQuestEnhance(s.gear, s.mats, uid);
  if (!r) return null;
  return {
    gear: beatQuestNormalizeGear(r.gear),
    mats: beatQuestNormalizeMats(r.mats),
    forge: {
      uid,
      result: r.result,
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestEvolveGear = uid => beatQuestForgeApply('star', s => {
  const r = beatQuestEvolve(s.gear, s.mats, uid);
  if (!r) return null;
  return {
    gear: beatQuestNormalizeGear(r.gear),
    mats: beatQuestNormalizeMats(r.mats),
    forge: {
      uid,
      result: 'evolve',
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestEnhanceWeapon = uid => beatQuestForgeApply('plus', s => {
  if (!s.wok) return null;
  const r = beatQuestWeaponEnhance(s.weapons, s.mats, uid);
  if (!r) return null;
  return {
    weapons: beatQuestNormalizeWeapons(r.weapons),
    mats: beatQuestNormalizeMats(r.mats),
    forge: {
      uid,
      result: r.result,
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestEvolveWeapon = uid => beatQuestForgeApply('star', s => {
  if (!s.wok) return null;
  const r = beatQuestWeaponEvolve(s.weapons, s.mats, uid);
  if (!r) return null;
  return {
    weapons: beatQuestNormalizeWeapons(r.weapons),
    mats: beatQuestNormalizeMats(r.mats),
    forge: {
      uid,
      result: 'evolve',
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestAwakenMember = key => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestAwaken(s.party, s.mats, key);
  if (!r) return null;
  return {
    party: r.party,
    mats: beatQuestNormalizeMats(r.mats),
    awake: {
      key,
      aw: r.aw,
      n: (s.awake && s.awake.n || 0) + 1
    }
  };
});
const beatQuestLimitGear = uid => beatQuestForgeApply('limit', s => {
  const r = beatQuestLimitBreak(s.gear, beatQuestWornLoadout(s), uid);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return {
    gear,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear),
    forge: {
      uid,
      result: 'limit',
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestFuseGear = (uids, slot) => BEAT_QUEST_STORE.update(s => {
  const uid = `g${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const r = beatQuestFuse(s.gear, beatQuestWornLoadout(s), uids, slot, uid);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  const codex = beatQuestNormalizeCodex({
    got: {
      ...s.codex.got,
      [r.base]: (s.codex.got[r.base] || 0) + 1
    }
  });
  return {
    gear,
    codex,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear),
    forge: {
      uid,
      result: 'fuse',
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestInheritGear = (fromUid, inscId, toUid) => beatQuestForgeApply('inherit', s => {
  const r = beatQuestInherit(s.gear, beatQuestWornLoadout(s), s.mats, fromUid, inscId, toUid);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return {
    gear,
    mats: beatQuestNormalizeMats(r.mats),
    loadout: beatQuestNormalizeLoadout(s.loadout, gear),
    forge: {
      uid: toUid,
      result: 'inherit',
      made: inscId,
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestRerollGear = (uid, inscId) => beatQuestForgeApply('reroll', s => {
  const r = beatQuestReroll(s.gear, s.mats, uid, inscId);
  if (!r) return null;
  return {
    gear: beatQuestNormalizeGear(r.gear),
    mats: beatQuestNormalizeMats(r.mats),
    forge: {
      uid,
      result: 'reroll',
      made: r.made.id,
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestSalvageGear = uids => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestSalvage(s.gear, beatQuestWornLoadout(s), s.mats, uids);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return {
    gear,
    mats: r.mats,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear)
  };
});
const beatQuestSetGearLock = (uid, on) => BEAT_QUEST_STORE.update(s => {
  if (!s.gear.items.some(it => it.uid === uid)) return null;
  return {
    gear: beatQuestNormalizeGear({
      items: s.gear.items.map(it => it.uid === uid ? {
        ...it,
        lock: !!on
      } : it)
    })
  };
});
const beatQuestEquipAuto = key => BEAT_QUEST_STORE.update(s => ({
  loadout: beatQuestAutoEquip(s.loadout, s.gear, key)
}));
const beatQuestUiPatch = patch => BEAT_QUEST_STORE.update(s => {
  const have = new Set(s.gear.items.map(it => it.uid));
  const seen = [...new Set([...s.ui.seen, ...(patch && patch.seen || [])])].filter(u => have.has(u));
  const next = beatQuestNormalizeUi({
    ...s.ui,
    ...(patch && patch.sort ? {
      sort: patch.sort
    } : {}),
    seen
  });
  return JSON.stringify(next) === JSON.stringify(s.ui) ? null : {
    ui: next
  };
});
const beatQuestTurnClose = () => BEAT_QUEST_STORE.update(() => ({
  battle: null
}));
const beatQuestTurnDone = async (result, quest) => {
  if (!quest || !quest.turn) return;
  await BEAT_QUEST_STORE.update(s => {
    if (!s.battle || s.battle.over) return null;
    const now = beatQuestTurnNow(s.battle);
    const act = now && now.who === 'foe' && quest.act && Number.isInteger(quest.act.i) && s.battle.members[quest.act.i] ? quest.act : null;
    const mem = act ? s.battle.members[act.i] : now && now.who === 'ally' ? s.battle.members[now.i] : null;
    const techId = act ? act.techId : now && now.who === 'ally' ? quest.techId : null;
    const tech = mem && techId ? beatQuestTechById(mem.sp, techId, mem) : null;
    const perf = beatQuestGearPerf(beatQuestPerfOf(result, tech ? tech.habit : null), mem && mem.fx, result && result.questNotes, tech ? tech.habit : null);
    const nb = beatQuestTurnApply(s.battle, perf, act ? null : quest.techId || null, act ? {
      i: act.i,
      techId: act.techId
    } : null);
    const lg = nb.log.length > s.battle.log.length ? nb.log[nb.log.length - 1] : null;
    const L = typeof BEAT_QUEST_TURN_LIVE === 'object' ? BEAT_QUEST_TURN_LIVE : null;
    if (lg && L && L.q === quest) {
      lg.nn = L.n;
      if (lg.k === 'ally') lg.nd = Math.max(0, Math.min(lg.v, Math.round(L.dealt)));
    }
    const wm = s.wok ? beatQuestWeaponsAddFromLog(s.weapons, nb.log.slice(s.battle.log.length)) : null;
    const res = beatQuestTurnResolve(s, beatQuestRunSettle(nb));
    return wm && wm.weapons !== s.weapons ? {
      ...res,
      weapons: wm.weapons,
      ...(wm.ups.length ? {
        wup: {
          n: (s.wup && s.wup.n || 0) + 1,
          ups: wm.ups
        }
      } : {})
    } : res;
  });
  beatQuestTurnAfter();
};
const beatQuestTurnResolve = (s, battle) => {
  if (!battle.over || battle.run && !battle.run.ended) return {
    battle
  };
  const won = battle.over === 'win';
  const exp = battle.run ? battle.run.exp : beatQuestFightExp(battle, null);
  const dealt = battle.run ? battle.run.bossDealt : battle.dealt;
  const fieldKeys = new Set(beatQuestFieldParty(s.party, s.starter).members.map(beatQuestMemberKey));
  const members = s.party.members.map(m => fieldKeys.has(beatQuestMemberKey(m)) ? {
    ...m,
    exp: m.exp + exp
  } : m);
  const bank = {
    ...s.party.bank
  };
  members.forEach(m => {
    bank[beatQuestMemberKey(m)] = m.exp;
  });
  if (battle.run && battle.run.story) return {
    battle,
    party: {
      ...s.party,
      members,
      bank
    },
    last: {
      won,
      dealt,
      newBest: false,
      exp,
      story: battle.run.story,
      ...(won ? {
        storySaving: true
      } : {})
    }
  };
  if (battle.run && battle.run.train) return {
    battle,
    party: {
      ...s.party,
      members,
      bank
    },
    last: {
      won,
      dealt,
      newBest: false,
      exp,
      train: battle.run.train
    }
  };
  const cond = battle.run && battle.run.cond;
  const week = cond && cond.week ? cond.week : beatQuestWeekKey();
  const best0 = beatQuestNormalizeBest(s.best, week);
  const best = week === beatQuestWeekKey() ? {
    ...best0,
    best: Math.max(best0.best, dealt),
    wins: best0.wins + (won ? 1 : 0),
    plays: best0.plays + 1
  } : s.best;
  const ranked = dealt > 0 && beatQuestRankOn() && beatQuestRankCondOk(cond, battle) && battle.members.length >= BEAT_QUEST_SLOTS;
  const r0 = s.rank && s.rank.week === (cond && cond.week) ? s.rank : null;
  const score = ranked ? beatQuestRankScore(dealt, cond.tier) : 0;
  const rankNew = ranked && score > (r0 ? r0.best : 0);
  const rank = rankNew ? {
    week: cond.week,
    bossId: cond.bossId,
    best: score,
    sent: r0 ? r0.sent : 0,
    party: members.map(m => m.sp).slice(0, 3)
  } : null;
  const wb = won && beatQuestAwakeMatsOn() && cond && cond.week === beatQuestWeekKey() ? beatQuestTurnWeeklyBoss(cond.week) : null;
  const soul = wb && wb.id === cond.bossId && battle.bossId === cond.bossId ? beatQuestAwakeGrant(s.mats, s.weekly, cond.week, 'soul') : null;
  const soulPatch = soul ? {
    weekly: soul.weekly,
    ...(soul.got ? {
      mats: soul.mats
    } : {})
  } : {};
  return {
    battle,
    party: {
      ...s.party,
      members,
      bank
    },
    best,
    ...(rank ? {
      rank
    } : {}),
    ...soulPatch,
    last: {
      won,
      dealt,
      newBest: best !== s.best && dealt > best0.best,
      ranked,
      rankNew,
      exp,
      ...(soul && soul.got ? {
        soul: soul.weekly.soul
      } : {})
    }
  };
};
const BEAT_QUEST_KEEPER_GOT = new WeakSet();
const beatQuestEndlessKeeper = last => {
  if (!beatQuestAwakeMatsOn() || !beatQuestEndlessKeeperOk(last)) return Promise.resolve(false);
  let got = false;
  return BEAT_QUEST_STORE.update(s => {
    const g = beatQuestAwakeGrant(s.mats, s.weekly, beatQuestWeekKey(), 'keeper');
    if (!g) return null;
    got = g.got;
    if (got) BEAT_QUEST_KEEPER_GOT.add(last);
    return got ? {
      mats: g.mats,
      weekly: g.weekly
    } : {
      weekly: g.weekly
    };
  }).then(ok => {
    if (!ok) BEAT_QUEST_KEEPER_GOT.delete(last);
    return !!ok && got;
  }, () => {
    BEAT_QUEST_KEEPER_GOT.delete(last);
    return false;
  });
};
const BeatQuestKeeperNote = ({
  last
}) => {
  const [, tick] = React.useState(0);
  React.useEffect(() => BEAT_QUEST_STORE.subscribe(() => tick(n => n + 1)), []);
  return BEAT_QUEST_KEEPER_GOT.has(last) ? React.createElement("p", {
    className: "mhdg-note",
    "data-rhythm-dungeon-keeper": true
  }, "番人の石を1つ手に入れた(ビートクエストの覚醒に使う)") : null;
};
const beatQuestTurnAfter = () => {
  const st = BEAT_QUEST_STORE.get();
  if (st.last && st.last.story && st.battle && st.battle.over && (!st.battle.run || st.battle.run.ended)) {
    beatQuestStoryFinish(st.last.story, st.last.won, false, st.last);
    return;
  }
  if (st.last && st.last.rankNew && st.battle && st.battle.over && (!st.battle.run || st.battle.run.ended)) void beatQuestRankFlush();
};
const BEAT_QUEST_STORY_KEY = 'mh_beat_quest_story_v2';
const BEAT_QUEST_STORY_NO_MAX = 999;
const beatQuestStoryNormalize = raw => {
  const nums = a => [...new Set((Array.isArray(a) ? a : []).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= BEAT_QUEST_STORY_NO_MAX))].sort((x, y) => x - y);
  const o = raw && typeof raw === 'object' ? raw : {};
  return {
    v: 1,
    started: nums(o.started),
    cleared: nums(o.cleared)
  };
};
const BEAT_QUEST_STORY_FOES = Object.freeze({
  1: Object.freeze({
    sp: 'Ham',
    name: '大きなハム',
    hp: 280,
    atk: 0.45
  }),
  2: Object.freeze({
    sp: 'Mocchi',
    name: '大きなモッチー',
    hp: 560,
    atk: 0.51
  }),
  3: Object.freeze({
    sp: 'Plant',
    name: '村はずれの手下',
    hp: 1200,
    atk: 0.9
  }),
  4: Object.freeze({
    sp: 'Pixie',
    name: 'ピクシー',
    hp: 1630,
    atk: 0.98
  }),
  5: Object.freeze({
    sp: 'Suezo',
    name: '迷路の主スエゾー',
    hp: 1677,
    atk: 1.07
  }),
  6: Object.freeze({
    sp: 'Spooky',
    name: '記録帳どろぼう',
    hp: 1174,
    atk: 1.16
  }),
  7: Object.freeze({
    sp: 'BqDrum',
    name: '太鼓の付喪神',
    hp: 1154,
    atk: 1.25
  }),
  8: Object.freeze({
    sp: 'BqBandMember',
    name: '下っぱ隊長',
    hp: 1411,
    atk: 1.34
  }),
  9: Object.freeze({
    sp: 'Tiger',
    name: '村1番の力自慢',
    hp: 787,
    atk: 1.42,
    spd: 4
  }),
  10: Object.freeze({
    sp: 'Golem',
    name: 'ゴーレム',
    hp: 833,
    atk: 1.51
  }),
  11: Object.freeze({
    sp: 'Undine',
    name: '波止のつぶ'
  }),
  12: Object.freeze({
    sp: 'Ark',
    name: '巻き潮の番人'
  }),
  13: Object.freeze({
    sp: 'Tiger',
    name: '帆綱の力持ち'
  }),
  14: Object.freeze({
    sp: 'Oboro',
    name: 'しおりさらい'
  }),
  15: Object.freeze({
    sp: 'MelWhip',
    name: '網目の踊り手'
  }),
  16: Object.freeze({
    sp: 'Snegurochka',
    name: '綱鳴りの番人'
  }),
  17: Object.freeze({
    sp: 'BqHarp',
    name: '窓辺の弦守り'
  }),
  18: Object.freeze({
    sp: 'Yaobikuni',
    name: '引き波の門番'
  }),
  19: Object.freeze({
    sp: 'BqBandMember',
    name: '封じ糸の団員'
  }),
  20: Object.freeze({
    sp: 'Zilla',
    name: 'グジラ'
  }),
  21: Object.freeze({
    sp: 'Yaobikuni',
    name: '砂かきの大ガニ',
    look: 'BqSandCrab'
  }),
  22: Object.freeze({
    sp: 'BqMimic',
    name: 'まねっこミミック'
  }),
  23: Object.freeze({
    sp: 'Pixie',
    name: '屋根の巣作り鳥',
    look: 'BqNestBird'
  }),
  24: Object.freeze({
    sp: 'Ham',
    name: '八段跳びのハム'
  }),
  25: Object.freeze({
    sp: 'Ghost',
    name: '小さなつむじ風'
  }),
  26: Object.freeze({
    sp: 'Monol',
    name: '波止場の大ヤドカリ',
    look: 'BqHermitCrab'
  }),
  27: Object.freeze({
    sp: 'Illumine',
    name: '荷札の大蛇',
    look: 'BqTagSerpent'
  }),
  28: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  29: Object.freeze({
    sp: 'Golem',
    name: '浜の荷運び名人'
  }),
  30: Object.freeze({
    sp: 'Pandora',
    name: 'パンドラ'
  }),
  31: Object.freeze({
    sp: 'Mitarashi',
    name: '火の粉かじり'
  }),
  32: Object.freeze({
    sp: 'Monol',
    name: '熱石の見張り'
  }),
  33: Object.freeze({
    sp: 'Eiki',
    name: '石段の火蜥蜴',
    art: 'new'
  }),
  34: Object.freeze({
    sp: 'Golem',
    name: '炉端の石運び'
  }),
  35: Object.freeze({
    sp: 'Spooky',
    name: '煙道の岩ヘビ',
    art: 'new'
  }),
  36: Object.freeze({
    sp: 'Dreamy',
    name: '火花のかぶと',
    art: 'new'
  }),
  37: Object.freeze({
    sp: 'Kuromy',
    name: '鎖を引く火トカゲ',
    art: 'new'
  }),
  38: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  39: Object.freeze({
    sp: 'Tiger',
    name: '鐘つき台の火番'
  }),
  40: Object.freeze({
    sp: 'Iblis',
    name: 'ヒノトリ',
    look: 'BqPhoenix'
  }),
  41: Object.freeze({
    sp: 'Pixie',
    name: 'こずえの羽虫',
    art: 'new'
  }),
  42: Object.freeze({
    sp: 'Plant',
    name: '落ち葉のかくれ虫',
    art: 'new'
  }),
  43: Object.freeze({
    sp: 'Mocchi',
    name: '根を揺らすやまね',
    art: 'new'
  }),
  44: Object.freeze({
    sp: 'Ham',
    name: '尾根渡りのハム'
  }),
  45: Object.freeze({
    sp: 'Undine',
    name: '川石の音まね',
    art: 'new'
  }),
  46: Object.freeze({
    sp: 'Zan',
    name: '葉棚のかぎ爪',
    art: 'new'
  }),
  47: Object.freeze({
    sp: 'Yggdrasil',
    name: '根穴の葉トカゲ',
    art: 'new'
  }),
  48: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  49: Object.freeze({
    sp: 'Ghost',
    name: '呼び声の番人'
  }),
  50: Object.freeze({
    sp: 'Kyubi',
    name: 'キュービ'
  }),
  51: Object.freeze({
    sp: 'Yaobikuni',
    name: '砂棚の小ガニ',
    look: 'BqSandShelfCrab'
  }),
  52: Object.freeze({
    sp: 'Spooky',
    name: '呼び込み名人'
  }),
  53: Object.freeze({
    sp: 'Eiki',
    name: '日除けの砂ヤモリ',
    art: 'new'
  }),
  54: Object.freeze({
    sp: 'Plant',
    name: 'ひも食いの砂虫',
    art: 'new'
  }),
  55: Object.freeze({
    sp: 'Golem',
    name: '底鳴りの甲虫',
    art: 'new'
  }),
  56: Object.freeze({
    sp: 'Monol',
    name: '井戸わきの砂カニ',
    look: 'BqSandCrab',
    art: 'new'
  }),
  57: Object.freeze({
    sp: 'Iblis',
    name: '砂穴の三つ尾',
    art: 'new'
  }),
  58: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  59: Object.freeze({
    sp: 'Golem',
    name: '荷の押し手'
  }),
  60: Object.freeze({
    sp: 'Oboro',
    name: 'ワーム',
    look: 'Worm'
  }),
  61: Object.freeze({
    sp: 'Kuromy',
    name: '岩陰の雷ヤモリ',
    art: 'new'
  }),
  62: Object.freeze({
    sp: 'Zan',
    name: '雨鳴りの大ムカデ',
    art: 'new'
  }),
  63: Object.freeze({
    sp: 'Monol',
    name: '標石かつぎ'
  }),
  64: Object.freeze({
    sp: 'Undine',
    name: '沢渡りの番人'
  }),
  65: Object.freeze({
    sp: 'KenshiMocchi',
    name: '雷樋の走り獣'
  }),
  66: Object.freeze({
    sp: 'Mitarashi',
    name: '薪置き場の火の玉',
    art: 'new'
  }),
  67: Object.freeze({
    sp: 'Pixie',
    name: '脊の雷ツバメ',
    art: 'new'
  }),
  68: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  69: Object.freeze({
    sp: 'Golem',
    name: '峠の荷降ろし'
  }),
  70: Object.freeze({
    sp: 'Tiger',
    name: 'ライガー'
  }),
  71: Object.freeze({
    sp: 'Ark',
    name: '導線のはぐれ歯車',
    art: 'new'
  }),
  72: Object.freeze({
    sp: 'KenshiMocchi',
    name: '道しるべの歯車',
    art: 'new'
  }),
  73: Object.freeze({
    sp: 'Spooky',
    name: '置き時計の小番'
  }),
  74: Object.freeze({
    sp: 'Ark',
    name: '歯車の仕分け番'
  }),
  75: Object.freeze({
    sp: 'MelWhip',
    name: '伝線の引き手'
  }),
  76: Object.freeze({
    sp: 'Monol',
    name: '紙巻きの案内車',
    art: 'new'
  }),
  77: Object.freeze({
    sp: 'Suezo',
    name: '逆針の見張り'
  }),
  78: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  79: Object.freeze({
    sp: 'Golem',
    name: 'ぜんまいの番人'
  }),
  80: Object.freeze({
    sp: 'Monol',
    name: 'モノリス'
  }),
  81: Object.freeze({
    sp: 'Pixie',
    name: '門前の夜すずめ',
    art: 'new'
  }),
  82: Object.freeze({
    sp: 'Spooky',
    name: '石橋の灯の影'
  }),
  83: Object.freeze({
    sp: 'Ghost',
    name: 'かすれた名前の影'
  }),
  84: Object.freeze({
    sp: 'Snegurochka',
    name: '露の渡し守り'
  }),
  85: Object.freeze({
    sp: 'Kyubi',
    name: '花を隠す白い尾'
  }),
  86: Object.freeze({
    sp: 'Dreamy',
    name: '眠れない灯守り'
  }),
  87: Object.freeze({
    sp: 'Monol',
    name: '石穴のまもり手'
  }),
  88: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  89: Object.freeze({
    sp: 'Spooky',
    name: '灯籠の見守り'
  }),
  90: Object.freeze({
    sp: 'Ghost',
    name: 'ゴースト'
  }),
  91: Object.freeze({
    sp: 'Ghost',
    name: '月門の見張り影'
  }),
  92: Object.freeze({
    sp: 'Iblis',
    name: '石庭の夜鳥',
    art: 'new'
  }),
  93: Object.freeze({
    sp: 'Ham',
    name: '宿裏の影ネズミ',
    art: 'new'
  }),
  94: Object.freeze({
    sp: 'KenshiMocchi',
    name: '夜番の足音'
  }),
  95: Object.freeze({
    sp: 'BqNoise',
    name: '広間の音喰らい'
  }),
  96: Object.freeze({
    sp: 'Golem',
    name: '荷棚の鎧',
    look: 'Henger'
  }),
  97: Object.freeze({
    sp: 'Zan',
    name: '譜面棚を守る鎧',
    look: 'DarkHenger'
  }),
  98: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  99: Object.freeze({
    sp: 'KenshiMocchi',
    name: '夜番への引き継ぎ'
  }),
  100: Object.freeze({
    sp: 'KenshiMocchi',
    name: 'デュラハン',
    look: 'Durahan'
  }),
  101: Object.freeze({
    sp: 'Monol',
    name: '譜面の足場の番'
  }),
  102: Object.freeze({
    sp: 'BqMimic',
    name: '練習場の音箱'
  }),
  103: Object.freeze({
    sp: 'Spooky',
    name: '連絡棚の引き手',
    art: 'new'
  }),
  104: Object.freeze({
    sp: 'Golem',
    name: '荷台の綱持ち'
  }),
  105: Object.freeze({
    sp: 'BqBandMember',
    name: '歌箱の番'
  }),
  106: Object.freeze({
    sp: 'Kuromy',
    name: '宿口の黒栓',
    art: 'new'
  }),
  107: Object.freeze({
    sp: 'Ghost',
    name: '譜面棚をさらう風'
  }),
  108: Object.freeze({
    sp: 'BqBandMember',
    name: '黒い楽団の下っぱ隊長'
  }),
  109: Object.freeze({
    sp: 'Ham',
    name: '支え板の返し手'
  }),
  110: Object.freeze({
    sp: 'Zilla',
    name: 'ギガロン',
    look: 'Gigalon'
  }),
  111: Object.freeze({
    sp: 'Pixie',
    name: '風脚の見張り'
  }),
  112: Object.freeze({
    sp: 'Orihime',
    name: '預かり棚の番'
  }),
  113: Object.freeze({
    sp: 'Monol',
    name: '廊下の風除け'
  }),
  114: Object.freeze({
    sp: 'Illumine',
    name: '合図の渡り'
  }),
  115: Object.freeze({
    sp: 'Golem',
    name: '音返しの壁守り'
  }),
  116: Object.freeze({
    sp: 'Spooky',
    name: '戻り口の黒い紙',
    art: 'new'
  }),
  117: Object.freeze({
    sp: 'BqNoise',
    name: '幕を引く大影'
  }),
  118: Object.freeze({
    sp: 'BqBandMember',
    name: '最後の見張り'
  }),
  119: Object.freeze({
    sp: 'Melody',
    name: '開演の音合わせ'
  }),
  120: Object.freeze({
    sp: 'Iblis',
    name: 'ムー',
    look: 'BqMoo'
  })
});
const beatQuestStoryChapterAll = () => typeof beatQuestStoryChapters === 'function' ? beatQuestStoryChapters() : typeof BEAT_QUEST_STORY_CH1 === 'object' && BEAT_QUEST_STORY_CH1 ? [BEAT_QUEST_STORY_CH1] : [];
const beatQuestLastChapter = () => typeof window !== 'undefined' && window.__mhBeatQuestAllChapters || typeof BEAT_QUEST_TRIAL_LAST_CHAPTER === 'undefined' || !Number.isFinite(BEAT_QUEST_TRIAL_LAST_CHAPTER) ? Infinity : BEAT_QUEST_TRIAL_LAST_CHAPTER;
const beatQuestStoryChapterList = () => {
  const last = beatQuestLastChapter();
  return beatQuestStoryChapterAll().filter(c => c && c.chapter <= last);
};
const beatQuestTrialOn = () => {
  const last = beatQuestLastChapter();
  return Number.isFinite(last) && beatQuestStoryChapterAll().some(c => c && c.chapter > last);
};
const beatQuestStoryNextClosed = chNo => {
  const n = beatQuestStoryChapterAll().find(c => c && c.chapter === chNo + 1);
  return n && !beatQuestStoryChapterList().includes(n) ? n.chapter : null;
};
const beatQuestStoryAt = no => {
  let base = 0;
  for (const ch of beatQuestStoryChapterList()) {
    const ep = ch.episodes.find(e => e.no === no - base);
    if (ep) return {
      ch,
      ep,
      base
    };
    base += ch.episodes.length;
  }
  return null;
};
const beatQuestStoryChapterAt = chNo => {
  let base = 0;
  for (const ch of beatQuestStoryChapterList()) {
    if (ch.chapter === chNo) return {
      ch,
      base
    };
    base += ch.episodes.length;
  }
  return null;
};
const beatQuestStoryCurrentChapter = p => {
  const list = beatQuestStoryChapterList();
  let base = 0;
  for (const ch of list) {
    if (p && ch.episodes.some(e => beatQuestStoryOpenNo(p, base + e.no) && !p.cleared.includes(base + e.no))) return ch.chapter;
    base += ch.episodes.length;
  }
  return list.length ? list[list.length - 1].chapter : 1;
};
const beatQuestStoryChapter = () => {
  const a = beatQuestStoryChapterAt(1);
  return a ? a.ch : null;
};
const beatQuestStoryEpisode = no => {
  const a = beatQuestStoryAt(no);
  return a ? a.ep : null;
};
const beatQuestStoryIdOf = (no, part) => {
  const a = beatQuestStoryAt(no);
  return a ? `bq_ch${a.ch.chapter}_ep${a.ep.no}${part ? `_${part}` : ''}` : '';
};
const BEAT_QUEST_STORY_BALANCE = Object.freeze({
  1: Object.freeze({
    hp: 420
  }),
  2: Object.freeze({
    hp: 870
  }),
  3: Object.freeze({
    hp: 1600
  }),
  4: Object.freeze({
    hp: 2600,
    atk: 1.1
  }),
  5: Object.freeze({
    hp: 3800,
    atk: 1.02,
    speedUp: 12,
    adventureTaken: 0.95
  }),
  6: Object.freeze({
    hp: 4600
  }),
  7: Object.freeze({
    hp: 5300
  }),
  8: Object.freeze({
    hp: 6000,
    atk: 1.43
  }),
  9: Object.freeze({
    hp: 6600,
    atk: 0.95
  }),
  10: Object.freeze({
    hp: 9000,
    atk: 0.607
  }),
  11: Object.freeze({
    hp: 7500,
    atk: 1.35,
    adventureTaken: 1.08,
    crowdAtkScale: 1.035
  }),
  12: Object.freeze({
    hp: 8300,
    atk: 1.47,
    adventureTaken: 1.15,
    crowdAtkScale: 1.05
  }),
  13: Object.freeze({
    hp: 9300,
    atk: 0.715,
    adventureTaken: 1.22,
    crowdAtkScale: 1.06
  }),
  14: Object.freeze({
    hp: 10300,
    atk: 1.66,
    adventureTaken: 1.29,
    crowdAtkScale: 1.08
  }),
  15: Object.freeze({
    hp: 12000,
    atk: 1.52,
    adventureTaken: 1.36,
    crowdAtkScale: 1.095
  }),
  16: Object.freeze({
    hp: 11300,
    atk: 1.52,
    adventureTaken: 1.44,
    crowdAtkScale: 1.11
  }),
  17: Object.freeze({
    hp: 12800,
    atk: 2.27,
    adventureTaken: 1.52,
    crowdAtkScale: 1.125
  }),
  18: Object.freeze({
    hp: 14500,
    atk: 1.595,
    adventureTaken: 1.6,
    crowdAtkScale: 1.135
  }),
  19: Object.freeze({
    hp: 16400,
    atk: 1.98,
    adventureTaken: 1.67,
    crowdAtkScale: 1.15
  }),
  20: Object.freeze({
    hp: 20000,
    atk: 2.29,
    adventureTaken: 1.75,
    crowdAtkScale: 1.16
  }),
  21: Object.freeze({
    hp: 14750,
    atk: 2.23,
    adventureTaken: 1.8,
    crowdAtkScale: 1.17
  }),
  22: Object.freeze({
    hp: 18250,
    atk: 2.33,
    adventureTaken: 1.85,
    crowdAtkScale: 1.18
  }),
  23: Object.freeze({
    hp: 22250,
    atk: 3.31,
    adventureTaken: 1.9,
    crowdAtkScale: 1.19
  }),
  24: Object.freeze({
    hp: 19750,
    atk: 1.45,
    adventureTaken: 1.95,
    crowdAtkScale: 1.2
  }),
  25: Object.freeze({
    hp: 26000,
    atk: 2.94,
    adventureTaken: 2.0,
    crowdAtkScale: 1.21
  }),
  26: Object.freeze({
    hp: 22750,
    atk: 1.41,
    adventureTaken: 2.03,
    crowdAtkScale: 1.22
  }),
  27: Object.freeze({
    hp: 27250,
    atk: 1.74,
    adventureTaken: 2.06,
    crowdAtkScale: 1.23
  }),
  28: Object.freeze({
    hp: 25750,
    atk: 2.93,
    adventureTaken: 2.09,
    crowdAtkScale: 1.24
  }),
  29: Object.freeze({
    hp: 26000,
    atk: 0.48,
    adventureTaken: 2.11,
    crowdAtkScale: 1.25
  }),
  30: Object.freeze({
    hp: 28000,
    atk: 1.77,
    adventureTaken: 2.12,
    crowdAtkScale: 1.26
  }),
  31: Object.freeze({
    hp: 27500,
    atk: 1.82,
    adventureTaken: 2.15,
    crowdAtkScale: 1.27
  }),
  32: Object.freeze({
    hp: 23750,
    atk: 1.51,
    adventureTaken: 2.18,
    crowdAtkScale: 1.28
  }),
  33: Object.freeze({
    hp: 32750,
    atk: 1.34,
    adventureTaken: 2.21,
    crowdAtkScale: 1.29
  }),
  34: Object.freeze({
    hp: 29000,
    atk: 0.58,
    adventureTaken: 2.24,
    crowdAtkScale: 1.3
  }),
  35: Object.freeze({
    hp: 29000,
    atk: 1.52,
    adventureTaken: 2.27,
    crowdAtkScale: 1.31
  }),
  36: Object.freeze({
    hp: 31000,
    atk: 2.21,
    adventureTaken: 2.3,
    crowdAtkScale: 1.32
  }),
  37: Object.freeze({
    hp: 32250,
    atk: 1.6,
    adventureTaken: 2.33,
    crowdAtkScale: 1.33
  }),
  38: Object.freeze({
    hp: 32250,
    atk: 3.15,
    adventureTaken: 2.36,
    crowdAtkScale: 1.34
  }),
  39: Object.freeze({
    hp: 30250,
    atk: 0.89,
    adventureTaken: 2.39,
    crowdAtkScale: 1.35
  }),
  40: Object.freeze({
    hp: 33750,
    atk: 2.73,
    adventureTaken: 2.42,
    crowdAtkScale: 1.36
  }),
  41: Object.freeze({
    hp: 38250,
    atk: 4.36,
    adventureTaken: 2.45,
    crowdAtkScale: 1.3
  }),
  42: Object.freeze({
    hp: 31250,
    atk: 1.42,
    adventureTaken: 2.48,
    crowdAtkScale: 1.28
  }),
  43: Object.freeze({
    hp: 39750,
    atk: 1.89,
    adventureTaken: 2.51,
    crowdAtkScale: 1.1
  }),
  44: Object.freeze({
    hp: 35750,
    atk: 1.43,
    adventureTaken: 2.54,
    crowdAtkScale: 1.26
  }),
  45: Object.freeze({
    hp: 34000,
    atk: 4.35,
    adventureTaken: 2.57,
    crowdAtkScale: 1.24
  }),
  46: Object.freeze({
    hp: 50000,
    atk: 1.48,
    adventureTaken: 2.6,
    crowdAtkScale: 1.22
  }),
  47: Object.freeze({
    hp: 53250,
    atk: 2.57,
    adventureTaken: 2.63,
    crowdAtkScale: 1.2
  }),
  48: Object.freeze({
    hp: 50250,
    atk: 3.92,
    adventureTaken: 2.66,
    crowdAtkScale: 1.16
  }),
  49: Object.freeze({
    hp: 63000,
    atk: 2.28,
    adventureTaken: 2.69,
    crowdAtkScale: 1.14
  }),
  50: Object.freeze({
    hp: 54250,
    atk: 2.45,
    adventureTaken: 2.72,
    crowdAtkScale: 1.1
  }),
  51: Object.freeze({
    hp: 41500,
    atk: 3.07,
    adventureTaken: 2.75,
    crowdAtkScale: 1.1
  }),
  52: Object.freeze({
    hp: 52000,
    atk: 1.69,
    adventureTaken: 2.78,
    crowdAtkScale: 1.08
  }),
  53: Object.freeze({
    hp: 66500,
    atk: 1.25,
    adventureTaken: 2.81,
    crowdAtkScale: 1.06
  }),
  54: Object.freeze({
    hp: 48250,
    atk: 1.4,
    adventureTaken: 2.84,
    crowdAtkScale: 1.04
  }),
  55: Object.freeze({
    hp: 52000,
    atk: 0.61,
    adventureTaken: 2.87,
    crowdAtkScale: 1.02
  }),
  56: Object.freeze({
    hp: 52750,
    atk: 1.36,
    adventureTaken: 2.9,
    crowdAtkScale: 1.0
  }),
  57: Object.freeze({
    hp: 62000,
    atk: 3.52,
    adventureTaken: 2.93,
    crowdAtkScale: 0.98
  }),
  58: Object.freeze({
    hp: 64500,
    atk: 4.13,
    adventureTaken: 2.96,
    crowdAtkScale: 0.96
  }),
  59: Object.freeze({
    hp: 61250,
    atk: 0.59,
    adventureTaken: 2.99,
    crowdAtkScale: 0.94
  }),
  60: Object.freeze({
    hp: 56250,
    atk: 2.12,
    adventureTaken: 3.02,
    crowdAtkScale: 0.92
  }),
  61: Object.freeze({
    hp: 60500,
    atk: 2.12,
    adventureTaken: 3.05,
    crowdAtkScale: 0.8
  }),
  62: Object.freeze({
    hp: 74250,
    atk: 1.83,
    adventureTaken: 3.08,
    crowdAtkScale: 0.79
  }),
  63: Object.freeze({
    hp: 60500,
    atk: 1.41,
    adventureTaken: 3.11,
    crowdAtkScale: 0.78
  }),
  64: Object.freeze({
    hp: 64250,
    atk: 4.63,
    adventureTaken: 3.14,
    crowdAtkScale: 0.77
  }),
  65: Object.freeze({
    hp: 78500,
    atk: 0.82,
    adventureTaken: 3.17,
    crowdAtkScale: 0.76
  }),
  66: Object.freeze({
    hp: 93750,
    atk: 2.04,
    adventureTaken: 3.2,
    crowdAtkScale: 0.74
  }),
  67: Object.freeze({
    hp: 86000,
    atk: 6.63,
    adventureTaken: 3.23,
    crowdAtkScale: 0.73
  }),
  68: Object.freeze({
    hp: 79000,
    atk: 4.63,
    adventureTaken: 3.26,
    crowdAtkScale: 0.72
  }),
  69: Object.freeze({
    hp: 77500,
    atk: 0.71,
    adventureTaken: 3.29,
    crowdAtkScale: 0.7
  }),
  70: Object.freeze({
    hp: 79250,
    atk: 1.17,
    adventureTaken: 3.32,
    crowdAtkScale: 0.68
  }),
  71: Object.freeze({
    hp: 69500,
    atk: 5.6,
    adventureTaken: 3.35,
    crowdAtkScale: 0.53
  }),
  72: Object.freeze({
    hp: 91500,
    atk: 1,
    adventureTaken: 3.38,
    crowdAtkScale: 0.63
  }),
  73: Object.freeze({
    hp: 81000,
    atk: 2.37,
    adventureTaken: 3.41,
    crowdAtkScale: 0.61
  }),
  74: Object.freeze({
    hp: 78750,
    atk: 5.74,
    adventureTaken: 3.44,
    crowdAtkScale: 0.55
  }),
  75: Object.freeze({
    hp: 101000,
    atk: 2.22,
    adventureTaken: 3.47,
    crowdAtkScale: 0.58
  }),
  76: Object.freeze({
    hp: 89250,
    atk: 1.57,
    adventureTaken: 3.5,
    crowdAtkScale: 0.56
  }),
  77: Object.freeze({
    hp: 130500,
    atk: 3.04,
    adventureTaken: 3.53,
    crowdAtkScale: 0.55
  }),
  78: Object.freeze({
    hp: 109000,
    atk: 5.02,
    adventureTaken: 3.56,
    crowdAtkScale: 0.5
  }),
  79: Object.freeze({
    hp: 102500,
    atk: 0.72,
    adventureTaken: 3.59,
    crowdAtkScale: 0.52
  }),
  80: Object.freeze({
    hp: 95250,
    atk: 1.48,
    adventureTaken: 3.62,
    crowdAtkScale: 0.5
  }),
  81: Object.freeze({
    hp: 111500,
    atk: 5.97,
    adventureTaken: 3.65,
    crowdAtkScale: 0.57
  }),
  82: Object.freeze({
    hp: 108750,
    atk: 2.34,
    adventureTaken: 3.68,
    crowdAtkScale: 0.48
  }),
  83: Object.freeze({
    hp: 147250,
    atk: 3.34,
    adventureTaken: 3.71,
    crowdAtkScale: 0.47
  }),
  84: Object.freeze({
    hp: 106250,
    atk: 4.72,
    adventureTaken: 3.74,
    crowdAtkScale: 0.46
  }),
  85: Object.freeze({
    hp: 126250,
    atk: 3.51,
    adventureTaken: 3.77,
    crowdAtkScale: 0.44
  }),
  86: Object.freeze({
    hp: 148500,
    atk: 2.48,
    adventureTaken: 3.8,
    crowdAtkScale: 0.43
  }),
  87: Object.freeze({
    hp: 123500,
    atk: 1.88,
    adventureTaken: 3.83,
    crowdAtkScale: 0.31
  }),
  88: Object.freeze({
    hp: 142500,
    atk: 5.69,
    adventureTaken: 3.86,
    crowdAtkScale: 0.3
  }),
  89: Object.freeze({
    hp: 140750,
    atk: 2.27,
    adventureTaken: 3.89,
    crowdAtkScale: 0.4
  }),
  90: Object.freeze({
    hp: 186500,
    atk: 3.38,
    adventureTaken: 3.92,
    crowdAtkScale: 0.39
  }),
  91: Object.freeze({
    hp: 164750,
    atk: 3.4,
    adventureTaken: 3.95,
    crowdAtkScale: 0.37
  }),
  92: Object.freeze({
    hp: 149750,
    atk: 5.04,
    adventureTaken: 3.98,
    crowdAtkScale: 0.4
  }),
  93: Object.freeze({
    hp: 153500,
    atk: 1.83,
    adventureTaken: 4.01,
    crowdAtkScale: 0.37
  }),
  94: Object.freeze({
    hp: 166250,
    atk: 1.11,
    adventureTaken: 4.04,
    crowdAtkScale: 0.36
  }),
  95: Object.freeze({
    hp: 165250,
    atk: 3.38,
    adventureTaken: 4.07,
    crowdAtkScale: 0.35
  }),
  96: Object.freeze({
    hp: 155250,
    atk: 0.65,
    adventureTaken: 4.1,
    crowdAtkScale: 0.32
  }),
  97: Object.freeze({
    hp: 188750,
    atk: 1.65,
    adventureTaken: 4.13,
    crowdAtkScale: 0.34
  }),
  98: Object.freeze({
    hp: 166500,
    atk: 5.83,
    adventureTaken: 4.16,
    crowdAtkScale: 0.39
  }),
  99: Object.freeze({
    hp: 191000,
    atk: 1.02,
    adventureTaken: 4.19,
    crowdAtkScale: 0.26
  }),
  100: Object.freeze({
    hp: 193000,
    atk: 1.01,
    adventureTaken: 4.22,
    crowdAtkScale: 0.32
  }),
  101: Object.freeze({
    hp: 140000,
    atk: 1.9,
    adventureTaken: 4.25,
    crowdAtkScale: 0.31
  }),
  102: Object.freeze({
    hp: 188250,
    atk: 2.87,
    adventureTaken: 4.28,
    crowdAtkScale: 0.3
  }),
  103: Object.freeze({
    hp: 175250,
    atk: 2.58,
    adventureTaken: 4.31,
    crowdAtkScale: 0.3
  }),
  104: Object.freeze({
    hp: 169000,
    atk: 0.8,
    adventureTaken: 4.34,
    crowdAtkScale: 0.29
  }),
  105: Object.freeze({
    hp: 185750,
    atk: 6.03,
    adventureTaken: 4.37,
    crowdAtkScale: 0.23
  }),
  106: Object.freeze({
    hp: 206250,
    atk: 2.69,
    adventureTaken: 4.4,
    crowdAtkScale: 0.28
  }),
  107: Object.freeze({
    hp: 268250,
    atk: 3.75,
    adventureTaken: 4.43,
    crowdAtkScale: 0.28
  }),
  108: Object.freeze({
    hp: 200000,
    atk: 6.38,
    adventureTaken: 4.46,
    crowdAtkScale: 0.27
  }),
  109: Object.freeze({
    hp: 211750,
    atk: 2.2,
    adventureTaken: 4.49,
    crowdAtkScale: 0.3
  }),
  110: Object.freeze({
    hp: 206500,
    atk: 5.21,
    adventureTaken: 4.52,
    crowdAtkScale: 0.26
  }),
  111: Object.freeze({
    hp: 223500,
    atk: 8.38,
    adventureTaken: 4.55,
    crowdAtkScale: 0.25
  }),
  112: Object.freeze({
    hp: 227750,
    atk: 4.8,
    adventureTaken: 4.58,
    crowdAtkScale: 0.25
  }),
  113: Object.freeze({
    hp: 184750,
    atk: 2.07,
    adventureTaken: 4.61,
    crowdAtkScale: 0.25
  }),
  114: Object.freeze({
    hp: 243250,
    atk: 2.77,
    adventureTaken: 4.64,
    crowdAtkScale: 0.24
  }),
  115: Object.freeze({
    hp: 208500,
    atk: 0.75,
    adventureTaken: 4.67,
    crowdAtkScale: 0.24
  }),
  116: Object.freeze({
    hp: 231750,
    atk: 2.8,
    adventureTaken: 4.7,
    crowdAtkScale: 0.23
  }),
  117: Object.freeze({
    hp: 239750,
    atk: 3.85,
    adventureTaken: 4.73,
    crowdAtkScale: 0.23
  }),
  118: Object.freeze({
    hp: 228750,
    atk: 7.22,
    adventureTaken: 4.76,
    crowdAtkScale: 0.22
  }),
  119: Object.freeze({
    hp: 243750,
    atk: 4.26,
    adventureTaken: 4.79,
    crowdAtkScale: 0.22
  }),
  120: Object.freeze({
    hp: 266000,
    atk: 6.75,
    adventureTaken: 4.82,
    crowdAtkScale: 0.22,
    phases: Object.freeze([Object.freeze({
      hp: 88500,
      name: 'ムー',
      look: 'BqMoo'
    }), Object.freeze({
      hp: 88750,
      name: 'ムー',
      look: 'BqAwakeMoo'
    }), Object.freeze({
      hp: 88750,
      name: 'ムー',
      look: 'BqFadingMoo'
    })])
  })
});
const beatQuestStoryBossBaseOf = no => {
  const f = BEAT_QUEST_STORY_FOES[no];
  if (!f) return null;
  const k = 0.45 + 0.055 * (no - 1);
  if (Number.isFinite(f.hp) && Number.isFinite(f.atk)) return {
    kind: 'boss',
    id: `bq_story_${no}`,
    sp: f.sp,
    ...(f.look ? {
      look: f.look
    } : {}),
    name: f.name,
    songId: beatQuestMinionSongOf(f.sp),
    hp: f.hp,
    atk: f.atk,
    lv: no,
    speed: beatQuestSpeedOf(f.sp, no) + (Number(f.spd) || 0),
    crowd: {
      hp: Math.round(1250 * k),
      atk: Math.round(k * 100) / 100
    }
  };
  return {
    kind: 'boss',
    id: `bq_story_${no}`,
    sp: f.sp,
    ...(f.look ? {
      look: f.look
    } : {}),
    name: f.name,
    songId: beatQuestMinionSongOf(f.sp),
    hp: Math.round(1250 * k),
    atk: Math.round(k * 100) / 100,
    speed: beatQuestSpeedOf(f.sp, no) + (Number(f.spd) || 0)
  };
};
const beatQuestStoryBossOf = no => {
  const base = beatQuestStoryBossBaseOf(no),
    tune = BEAT_QUEST_STORY_BALANCE[no];
  if (!base || !tune) return base;
  const {
    speedUp = 0,
    crowdAtkScale = 1,
    ...stats
  } = tune;
  const crowdHpScale = [1, 1.72, 1.508, 1.50, 1.95, 2.376, 2.27, 2.30, 2.33, 2.36, 2.385][no] || 2.40;
  const crowd = base.crowd || base;
  return {
    ...base,
    ...stats,
    speed: base.speed + speedUp,
    ...(Number.isFinite(base.lv) ? {} : {
      lv: beatQuestFoeLvOf(base)
    }),
    crowd: {
      hp: Math.round(crowd.hp * crowdHpScale),
      atk: crowdAtkScale === 1 ? crowd.atk : Math.round(crowd.atk * crowdAtkScale * 100) / 100
    }
  };
};
const beatQuestStoryOpenNo = (p, no) => no === 1 || p.cleared.includes(no - 1);
const beatQuestLiveStoryOf = id => {
  const m = /^bq_ch(\d+)_ep(\d+)_(start|end|pre|post|prologue)$/.exec(String(id || ''));
  if (m?.[3] === 'prologue' && (typeof BEAT_QUEST_STORY_PROLOGUE_ID === 'undefined' || id !== BEAT_QUEST_STORY_PROLOGUE_ID)) return null;
  const at = m ? beatQuestStoryChapterAt(Number(m[1])) : null;
  if (!at) return null;
  const no = at.base + Number(m[2]),
    ep = beatQuestStoryEpisode(no);
  if (!ep || ep.no !== Number(m[2])) return null;
  m.splice(1, 1);
  const full = typeof beatQuestStoryLines === 'function' ? beatQuestStoryLines(no, m[2] === 'end' ? 'end' : 'start') : [];
  const cut = full.findIndex(l => l && l.pickHere);
  let script = full;
  if (m[2] === 'pre' || m[2] === 'prologue') {
    script = cut < 0 ? full : full.slice(0, cut + 1);
    if (m[2] === 'prologue') {
      const card = script.findIndex(l => l && l.bandBig && l.frame === 'game');
      if (card < 0 || !BEAT_QUEST_STORY_PROLOGUE.length) return null;
      script = [...script.slice(0, card), ...BEAT_QUEST_STORY_PROLOGUE, {
        ...script[card],
        bgm: BEAT_QUEST_STORY_BGM.title
      }, ...script.slice(card + 1)];
    }
  } else if (m[2] === 'post') {
    script = cut < 0 ? [] : full.slice(cut + 1);
    if (script.length) {
      const before = full.slice(0, cut + 1);
      const last = k => {
        for (let i = before.length - 1; i >= 0; i--) if (before[i] && before[i][k]) return before[i][k];
        return '';
      };
      const bg = script[0].bg || last('bg'),
        bgm = script[0].bgm || last('bgm');
      script = [{
        ...script[0],
        ...(bg ? {
          bg
        } : {}),
        ...(bgm ? {
          bgm
        } : {})
      }, ...script.slice(1)];
    }
  }
  return {
    id,
    title: `ビートクエスト 第${at.ch.chapter}章 第${ep.no}話 ～${ep.title}～`,
    script,
    noEnding: true,
    ...(m[2] === 'end' ? {
      replayId: beatQuestStoryIdOf(no)
    } : {})
  };
};
let beatQuestStoryAfter = null;
const beatQuestPlayStory = (id, after) => {
  if (typeof window === 'undefined' || typeof window.mhBeatQuestPlayStory !== 'function' || !beatQuestLiveStoryOf(id)) {
    if (after) after();
    return;
  }
  beatQuestStoryAfter = {
    id,
    after
  };
  window.mhBeatQuestPlayStory(id);
};
const beatQuestStoryClosed = id => {
  const a = beatQuestStoryAfter;
  if (!a || a.id !== id) return;
  beatQuestStoryAfter = null;
  try {
    if (a.after) a.after();
  } catch (_) {}
};
const BEAT_QUEST_STORY_NONE = Object.freeze({
  none: true
});
const beatQuestStoryLoad = async () => {
  try {
    const raw = await storeGet(BEAT_QUEST_STORY_KEY, BEAT_QUEST_STORY_NONE, false);
    if (raw !== BEAT_QUEST_STORY_NONE) return beatQuestStoryNormalize(raw);
    if (typeof window === 'undefined' || !window.localStorage) return beatQuestStoryNormalize(null);
    const text = window.localStorage.getItem(BEAT_QUEST_STORY_KEY);
    if (text === null) return beatQuestStoryNormalize(null);
    try {
      return beatQuestStoryNormalize(JSON.parse(text));
    } catch (_) {
      return beatQuestStoryNormalize(null);
    }
  } catch (_) {
    return null;
  }
};
const beatQuestStoryMark = async (field, no) => {
  const p = await beatQuestStoryLoad();
  if (!p) return null;
  if (p[field].includes(no)) return p;
  const next = beatQuestStoryNormalize({
    ...p,
    [field]: [...p[field], no]
  });
  try {
    return (await storeSet(BEAT_QUEST_STORY_KEY, next, false)) ? next : null;
  } catch (_) {
    return null;
  }
};
const beatQuestPrologueFirstVisit = async (p, starter, replay) => {
  if (!p || starter || replay || p.started.length || p.cleared.length) return false;
  if (typeof window === 'undefined') return false;
  try {
    const none = {};
    const raw = await storeGet(BEAT_QUEST_PROLOGUE_LEGACY_STORY_KEY, none, false, true);
    if (raw === none) return true;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.started) || !Array.isArray(raw.cleared)) return false;
    return raw.started.length === 0 && raw.cleared.length === 0;
  } catch (_) {
    return false;
  }
};
const beatQuestStoryCanSkip = (p, no, starter) => !!(p && p.cleared.includes(no) && starter && !beatQuestStarterJoinFor(starter, no).length);
const beatQuestStoryEndingFirst = b => !!(b?.over === 'win' && b.run?.story && b.run.firstClear === true && !b.run.replayPlan);
const beatQuestResultFoeCount = (run, won) => {
  const short = !!(run.story && run.replayPlan?.length);
  const total = short ? run.replayPlan.length : run.foes.length;
  return {
    total,
    down: short ? won ? total : 0 : Math.min(total, run.step + (won ? 1 : 0))
  };
};
const beatQuestStoryBegin = async (no, tier, skip = false, previous = null, replayStory = false) => {
  const boss = beatQuestStoryBossOf(no);
  if (!boss) return false;
  const p = await beatQuestStoryLoad();
  if (!p) return false;
  const starter = BEAT_QUEST_STORE.get().starter;
  const go = (direct = false) => BEAT_QUEST_STORE.update(s => {
    if (previous) {
      if (s.battle !== previous || !previous.over || !previous.run?.ended || previous.run.story !== no) return null;
      if (beatQuestStoryEndingFirst(previous) || previous.run.drop?.length && !previous.run.dropTaken) return null;
    } else if (direct && s.battle) return null;
    const party = beatQuestFieldParty(s.party, s.starter),
      equip = beatQuestEquipOf(s, true);
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const at = beatQuestStoryAt(no);
    let battle;
    if (direct) {
      const replayPlan = beatQuestRunPlan({
        party,
        boss,
        seed
      });
      const foe = replayPlan[replayPlan.length - 1];
      battle = beatQuestTurnStart({
        party,
        boss: foe,
        tier,
        equip,
        progression: true
      });
      battle.run = {
        step: 0,
        foes: [foe],
        exp: 0,
        bossDealt: 0,
        ended: false,
        gained: 0,
        seed,
        replayPlan
      };
    } else {
      battle = beatQuestRunStart({
        party,
        boss,
        tier,
        seed,
        equip,
        progression: true
      });
    }
    battle.run = {
      ...battle.run,
      story: no,
      ch: at ? at.ch.chapter : 1,
      firstClear: !p.cleared.includes(no)
    };
    return {
      battle,
      last: null
    };
  });
  if (previous) return starter && !beatQuestStarterJoinFor(starter, no).length ? go(beatQuestStoryCanSkip(p, no, starter)) : false;
  if (skip) return beatQuestStoryCanSkip(p, no, starter) ? go(true) : false;
  const started = () => {
    void beatQuestStoryMark('started', no).catch(() => null).then(() => go(false));
  };
  if (no === 1 && !starter) {
    const pre = typeof BEAT_QUEST_STORY_PROLOGUE_ID === 'string' && (await beatQuestPrologueFirstVisit(p, starter, replayStory)) ? BEAT_QUEST_STORY_PROLOGUE_ID : beatQuestStoryIdOf(1, 'pre');
    const pick = sp => {
      void beatQuestStarterSave(sp).catch(() => false).then(ok => {
        if (!ok && !BEAT_QUEST_STORE.get().starter) {
          beatQuestStarterAsk(pick, '相棒を記録できませんでした。もう一度選んでください');
          return;
        }
        beatQuestLookAskStory([sp], 'pick', () => beatQuestPlayStory(beatQuestStoryIdOf(1, 'post'), started));
      });
    };
    beatQuestOpeningPlay(() => beatQuestPlayStory(pre, () => beatQuestStarterAsk(pick)));
    return true;
  }
  const join = beatQuestStarterJoinFor(starter, no);
  if (!replayStory && p.started.includes(no) && !join.length) {
    void go();
    return true;
  }
  beatQuestPlayStory(beatQuestStoryIdOf(no, 'start'), () => {
    void (join.length ? beatQuestStarterJoinSave(join) : Promise.resolve()).catch(() => false).then(() => join.length ? new Promise(r => beatQuestLookAskStory(join, 'join', r)) : null).then(started);
  });
  return true;
};
const beatQuestStarterSave = sp => BEAT_QUEST_STORE.update(s => {
  if (s.starter || !beatQuestStarterChoices().includes(sp)) return null;
  return {
    starter: {
      v: 1,
      pick: sp,
      joined: []
    },
    party: beatQuestStarterParty(s.party, sp)
  };
});
const beatQuestStarterJoinSave = list => BEAT_QUEST_STORE.update(s => {
  if (!s.starter) return null;
  const next = beatQuestNormalizeStarter({
    ...s.starter,
    joined: [...s.starter.joined, ...list]
  });
  return next && next.joined.length > s.starter.joined.length ? {
    starter: next
  } : null;
});
const beatQuestStoryFinish = (no, won, play = true, result = null) => {
  if (!won) return;
  const mark = () => beatQuestStoryMark('cleared', no).catch(() => null);
  void mark().then(saved => saved || mark()).then(saved => {
    if (result) void BEAT_QUEST_STORE.update(s => s.last === result ? {
      last: {
        ...result,
        storySaving: false,
        storySaveFailed: !saved
      }
    } : null);
    if (play) beatQuestPlayStory(beatQuestStoryIdOf(no, 'end'), null);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('mh-beat-quest-story'));
  });
};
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
    return () => {
      if (typeof off === 'function') off();
      window.removeEventListener('resize', on);
    };
  }, []);
  React.useEffect(() => {
    if (!wide) return undefined;
    document.body.classList.add('mhbq-wide-sheets');
    return () => document.body.classList.remove('mhbq-wide-sheets');
  }, [wide]);
  return wide;
};
const beatQuestTurnButton = () => typeof RhythmOrientationButton === 'function' ? React.createElement(RhythmOrientationButton, null) : null;
const beatQuestHeadRight = (x = null) => x ? React.createElement("span", {
  style: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    minWidth: 0
  }
}, x, beatQuestTurnButton()) : beatQuestTurnButton();
const BEAT_QUEST_TRAIN_SPOTS = Object.freeze({
  1: Object.freeze([Object.freeze({
    id: 'c1_gate',
    lo: 1,
    hi: 8,
    name: '城門の外の草原',
    lord: '草原の主',
    after: 2,
    lv: 3,
    pic: 'images/story-bg/bq_field_gate.jpg',
    foes: Object.freeze(['Mocchi', 'Plant', 'Ham'])
  }), Object.freeze({
    id: 'c1_windmill',
    lo: 4,
    hi: 11,
    name: '風車の丘',
    lord: '丘の主',
    after: 4,
    lv: 5,
    pic: 'images/story-bg/bq_windmill_hill.jpg',
    foes: Object.freeze(['Plant', 'Mocchi', 'Pixie'])
  }), Object.freeze({
    id: 'c1_wheat',
    lo: 6,
    hi: 14,
    name: '麦畑の迷路',
    lord: '迷路の主',
    after: 5,
    lv: 7,
    pic: 'images/story-bg/bq_wheat_maze.jpg',
    foes: Object.freeze(['Ham', 'Mocchi', 'Suezo'])
  }), Object.freeze({
    id: 'c1_cave',
    lo: 8,
    hi: 16,
    name: 'ささやきの洞くつ',
    lord: '洞くつの主',
    after: 7,
    lv: 9,
    pic: 'images/story-bg/bq_whisper_cave.jpg',
    foes: Object.freeze(['Ghost', 'Plant', 'Spooky'])
  })]),
  2: Object.freeze([Object.freeze({
    id: 'c2_breakwater',
    lo: 12,
    hi: 20,
    name: '霧の防波堤',
    lord: '防波堤の主',
    after: 11,
    lv: 13,
    pic: 'images/story-bg/bq2_spot_breakwater.jpg',
    foes: Object.freeze(['Undine', 'Oboro', 'Ark'])
  }), Object.freeze({
    id: 'c2_pier',
    lo: 14,
    hi: 22,
    name: '桟橋の裏',
    lord: '桟橋の主',
    after: 14,
    lv: 15,
    pic: 'images/story-bg/bq2_spot_pier_back.jpg',
    foes: Object.freeze(['Oboro', 'Tiger', 'MelWhip'])
  }), Object.freeze({
    id: 'c2_reef',
    lo: 16,
    hi: 24,
    name: '夜の岩場',
    lord: '岩場の主',
    after: 15,
    lv: 17,
    lordAtk: 0.88,
    pic: 'images/story-bg/bq2_spot_night_reef.jpg',
    foes: Object.freeze(['Snegurochka', 'Undine', 'Tiger'])
  }), Object.freeze({
    id: 'c2_undersea',
    lo: 18,
    hi: 26,
    name: '海底のほら穴',
    lord: 'ほら穴の主',
    after: 17,
    lv: 19,
    pic: 'images/story-bg/bq2_spot_undersea_cave.jpg',
    foes: Object.freeze(['Ark', 'Snegurochka', 'Yaobikuni'])
  })]),
  3: Object.freeze([Object.freeze({
    id: 'c3_beach',
    lo: 22,
    hi: 30,
    name: '貝殻の砂浜',
    lord: '砂浜の主',
    after: 21,
    lv: 23,
    pic: 'images/story-bg/bq3_bg_beach.jpg',
    foes: Object.freeze(['Oboro', 'Ark', 'Undine'])
  }), Object.freeze({
    id: 'c3_grove',
    lo: 24,
    hi: 32,
    name: '浜の林の奥',
    lord: '林の主',
    after: 22,
    lv: 25,
    pic: 'images/story-bg/bq3_bg_grove.jpg',
    foes: Object.freeze(['Ham', 'Pixie', 'BqMimic'])
  }), Object.freeze({
    id: 'c3_hill',
    lo: 26,
    hi: 34,
    name: '薬草畑の坂',
    lord: '坂の主',
    after: 25,
    lv: 27,
    pic: 'images/story-bg/bq3_bg_herb_hill.jpg',
    foes: Object.freeze(['Ghost', 'Ham', 'Plant'])
  }), Object.freeze({
    id: 'c3_quay',
    lo: 28,
    hi: 36,
    name: '荷揚げ場の桟橋',
    lord: '桟橋の主',
    after: 26,
    lv: 29,
    pic: 'images/story-bg/bq3_bg_island_quay.jpg',
    foes: Object.freeze(['Yaobikuni', 'Illumine', 'Monol'])
  })]),
  4: Object.freeze([Object.freeze({
    id: 'c4_gate',
    lo: 32,
    hi: 40,
    name: '城門の訓練庭',
    lord: '訓練庭の主',
    after: 31,
    lv: 33,
    pic: 'images/story-bg/bq_field_gate.jpg',
    foes: Object.freeze(['Mitarashi', 'Ham', 'Tiger'])
  }), Object.freeze({
    id: 'c4_stairs',
    lo: 34,
    hi: 42,
    name: '灰の石段',
    lord: '石段の主',
    after: 33,
    lv: 35,
    pic: 'images/story-bg/bq_watchtower.jpg',
    foes: Object.freeze(['Monol', 'Mitarashi', 'Eiki'])
  }), Object.freeze({
    id: 'c4_flue',
    lo: 36,
    hi: 44,
    name: '排煙樋のわき道',
    lord: '煙道の主',
    after: 35,
    lv: 37,
    pic: 'images/story-bg/bq_castle_cellar.jpg',
    foes: Object.freeze(['Eiki', 'Ghost', 'Spooky'])
  }), Object.freeze({
    id: 'c4_gallery',
    lo: 38,
    hi: 46,
    name: '鐘楼の回廊',
    lord: '回廊の主',
    after: 38,
    lv: 39,
    pic: 'images/story-bg/bq_castle_hall.jpg',
    foes: Object.freeze(['Dreamy', 'Kuromy', 'BqTrumpet'])
  })]),
  5: Object.freeze([Object.freeze({
    id: 'c5_canopy',
    lo: 42,
    hi: 50,
    name: '木立の縁',
    lord: '木立の主',
    after: 41,
    lv: 43,
    pic: 'images/story-bg/forest_morning.jpg',
    foes: Object.freeze(['Ham', 'Mocchi', 'Pixie'])
  }), Object.freeze({
    id: 'c5_roots',
    lo: 44,
    hi: 52,
    name: '木の根の広場',
    lord: '広場の主',
    after: 43,
    lv: 45,
    pic: 'images/story-bg/forest_deep.jpg',
    foes: Object.freeze(['Mocchi', 'Pixie', 'Plant'])
  }), Object.freeze({
    id: 'c5_brook',
    lo: 46,
    hi: 54,
    name: '小川の飛び石',
    lord: '小川の主',
    after: 45,
    lv: 47,
    pic: 'images/story-bg/bq3_bg_grove.jpg',
    foes: Object.freeze(['Oboro', 'Ham', 'Undine'])
  }), Object.freeze({
    id: 'c5_hollow',
    lo: 48,
    hi: 56,
    name: '切り株の根穴',
    lord: '根穴の主',
    after: 47,
    lv: 49,
    pic: 'images/story-bg/bq_whisper_cave.jpg',
    foes: Object.freeze(['Zan', 'Ghost', 'Yggdrasil'])
  })]),
  7: Object.freeze([Object.freeze({
    id: 'c7_turn',
    lo: 62,
    hi: 70,
    name: 'つづら折り',
    lord: '岩棚の主',
    after: 61,
    lv: 63,
    pic: 'images/story-bg/bq_great_rock.jpg',
    foes: Object.freeze(['Kuromy', 'Zan', 'Monol'])
  }), Object.freeze({
    id: 'c7_stones',
    lo: 64,
    hi: 72,
    name: '道直し場の石段',
    lord: '石段の主',
    after: 63,
    lv: 65,
    pic: 'images/story-bg/bq_watchtower.jpg',
    foes: Object.freeze(['Golem', 'Monol', 'KenshiMocchi'])
  }), Object.freeze({
    id: 'c7_gorge',
    lo: 66,
    hi: 74,
    name: '稲妻沢の淵',
    lord: '沢の主',
    after: 65,
    lv: 67,
    pic: 'images/story-bg/bq2_bg_fog_bridge.jpg',
    foes: Object.freeze(['Undine', 'Pixie', 'Mitarashi'])
  }), Object.freeze({
    id: 'c7_ridge',
    lo: 68,
    hi: 76,
    name: '黒旗の尾根',
    lord: '尾根の主',
    after: 67,
    lv: 69,
    pic: 'images/story-bg/bq_op_04_rock.jpg',
    foes: Object.freeze(['Zan', 'Kuromy', 'Golem'])
  })]),
  8: Object.freeze([Object.freeze({
    id: 'c8_bridge',
    lo: 72,
    hi: 80,
    name: '導線橋の下',
    lord: '導線の主',
    after: 71,
    lv: 73,
    pic: 'images/story-bg/bq2_bg_breakwater_dawn.jpg',
    foes: Object.freeze(['Ark', 'Spooky', 'MelWhip'])
  }), Object.freeze({
    id: 'c8_bench',
    lo: 74,
    hi: 82,
    name: '工房の作業台',
    lord: '作業台の主',
    after: 73,
    lv: 75,
    pic: 'images/story-bg/bq_town_shop.jpg',
    foes: Object.freeze(['Monol', 'Suezo', 'Ark'])
  }), Object.freeze({
    id: 'c8_cog',
    lo: 76,
    hi: 84,
    name: '歯車の置き場',
    lord: '歯車の主',
    after: 75,
    lv: 77,
    pic: 'images/story-bg/bq3_bg_storehouse.jpg',
    foes: Object.freeze(['KenshiMocchi', 'Golem', 'Monol'])
  }), Object.freeze({
    id: 'c8_dial',
    lo: 78,
    hi: 86,
    name: '文字盤の足場',
    lord: '足場の主',
    after: 77,
    lv: 79,
    pic: 'images/story-bg/bq0_bell_tower.jpg',
    foes: Object.freeze(['Pixie', 'MelWhip', 'Suezo'])
  })]),
  6: Object.freeze([Object.freeze({
    id: 'c6_awning',
    lo: 52,
    hi: 60,
    name: '布屋根の横丁',
    lord: '横丁の主',
    after: 51,
    lv: 53,
    pic: 'images/story-bg/bq_town_shop.jpg',
    foes: Object.freeze(['Suezo', 'Ham', 'Melody'])
  }), Object.freeze({
    id: 'c6_shade',
    lo: 54,
    hi: 62,
    name: '水差しの休み場',
    lord: '日陰の主',
    after: 53,
    lv: 55,
    pic: 'images/story-bg/bq_inn_room.jpg',
    foes: Object.freeze(['Pixie', 'Undine', 'Suezo'])
  }), Object.freeze({
    id: 'c6_ridge',
    lo: 56,
    hi: 64,
    name: '砂見台の岩場',
    lord: '岩場の主',
    after: 55,
    lv: 57,
    pic: 'images/story-bg/bq_great_rock.jpg',
    foes: Object.freeze(['Monol', 'Ark', 'Golem'])
  }), Object.freeze({
    id: 'c6_tunnel',
    lo: 58,
    hi: 66,
    name: '荷道の風穴',
    lord: '風穴の主',
    after: 57,
    lv: 59,
    pic: 'images/story-bg/bq_whisper_cave.jpg',
    foes: Object.freeze(['Golem', 'Ghost', 'Spooky'])
  })]),
  9: Object.freeze([Object.freeze({
    id: 'c9_mist',
    lo: 82,
    hi: 90,
    name: '霧門の脇道',
    lord: '霧門の主',
    after: 81,
    lv: 83,
    pic: 'images/story-bg/bq_field_gate.jpg',
    foes: Object.freeze(['Pixie', 'Monol', 'Spooky'])
  }), Object.freeze({
    id: 'c9_pond',
    lo: 84,
    hi: 92,
    name: '露の池のほとり',
    lord: '水鏡の主',
    after: 83,
    lv: 85,
    pic: 'images/story-bg/bq2_bg_fog_bridge.jpg',
    foes: Object.freeze(['Undine', 'Melody', 'Orihime'])
  }), Object.freeze({
    id: 'c9_flower',
    lo: 86,
    hi: 94,
    name: '白い花の小道',
    lord: '小道の主',
    after: 85,
    lv: 87,
    pic: 'images/story-bg/bq3_bg_herb_hill.jpg',
    foes: Object.freeze(['Kyubi', 'Suezo', 'MelWhip'])
  }), Object.freeze({
    id: 'c9_echo',
    lo: 88,
    hi: 96,
    name: '石穴の響き道',
    lord: 'こだまの主',
    after: 87,
    lv: 89,
    pic: 'images/story-bg/bq_whisper_cave.jpg',
    foes: Object.freeze(['Monol', 'Ark', 'Ghost'])
  })]),
  10: Object.freeze([Object.freeze({
    id: 'c10_garden',
    lo: 92,
    hi: 100,
    name: '石庭の小径',
    lord: '石庭の主',
    after: 91,
    lv: 93,
    pic: 'images/story-bg/bq2_bg_fog_bridge.jpg',
    foes: Object.freeze(['Ghost', 'Monol', 'Spooky'])
  }), Object.freeze({
    id: 'c10_stable',
    lo: 94,
    hi: 102,
    name: '厩の裏庭',
    lord: '厩の主',
    after: 93,
    lv: 95,
    pic: 'images/story-bg/bq3_bg_storehouse.jpg',
    foes: Object.freeze(['Ham', 'Zan', 'Suezo'])
  }), Object.freeze({
    id: 'c10_load',
    lo: 96,
    hi: 104,
    name: '夜番の荷置き場',
    lord: '荷置き場の主',
    after: 95,
    lv: 97,
    pic: 'images/story-bg/bq_castle_cellar.jpg',
    foes: Object.freeze(['KenshiMocchi', 'Golem', 'MelWhip'])
  }), Object.freeze({
    id: 'c10_window',
    lo: 98,
    hi: 106,
    name: '高窓の渡り廊下',
    lord: '高窓の主',
    after: 97,
    lv: 99,
    pic: 'images/story-bg/bq2_bg_lighthouse_night.jpg',
    foes: Object.freeze(['Pixie', 'Spooky', 'Ghost'])
  })]),
  11: Object.freeze([Object.freeze({
    id: 'c11_ladder',
    lo: 102,
    hi: 110,
    name: '外梯子の踊り場',
    lord: '梯子の主',
    after: 101,
    lv: 103,
    pic: 'images/story-bg/bq_watchtower.jpg',
    foes: Object.freeze(['Monol', 'Spooky', 'KenshiMocchi'])
  }), Object.freeze({
    id: 'c11_inn',
    lo: 104,
    hi: 112,
    name: '宿の連絡棚',
    lord: '連絡棚の主',
    after: 103,
    lv: 105,
    pic: 'images/story-bg/bq2_bg_harbor_inn.jpg',
    foes: Object.freeze(['Pixie', 'Suezo', 'Orihime'])
  }), Object.freeze({
    id: 'c11_store',
    lo: 106,
    hi: 114,
    name: '歌箱の倉庫',
    lord: '歌箱の主',
    after: 105,
    lv: 107,
    pic: 'images/story-bg/bq3_bg_storehouse.jpg',
    foes: Object.freeze(['Golem', 'KenshiMocchi', 'Pixie'])
  }), Object.freeze({
    id: 'c11_wind',
    lo: 108,
    hi: 116,
    name: '送風室の通路',
    lord: '風穴の主',
    after: 107,
    lv: 109,
    pic: 'images/story-bg/bq_castle_cellar.jpg',
    foes: Object.freeze(['Ghost', 'MelWhip', 'Suezo'])
  })]),
  12: Object.freeze([Object.freeze({
    id: 'c12_stair',
    lo: 112,
    hi: 120,
    name: '風の踊り場',
    lord: '風の主',
    after: 111,
    lv: 113,
    pic: 'images/story-bg/bq2_bg_breakwater_dawn.jpg',
    foes: Object.freeze(['Orihime', 'Illumine', 'Pixie'])
  }), Object.freeze({
    id: 'c12_span',
    lo: 114,
    hi: 122,
    name: '足音の橋の下',
    lord: '合図の主',
    after: 113,
    lv: 115,
    pic: 'images/story-bg/bq2_bg_fog_bridge.jpg',
    foes: Object.freeze(['Monol', 'Spooky', 'MelWhip'])
  }), Object.freeze({
    id: 'c12_wall',
    lo: 116,
    hi: 124,
    name: '音返しの石庭',
    lord: '石庭の主',
    after: 115,
    lv: 117,
    pic: 'images/story-bg/bq_great_rock.jpg',
    foes: Object.freeze(['Golem', 'Pixie', 'Ghost'])
  }), Object.freeze({
    id: 'c12_wings',
    lo: 118,
    hi: 126,
    name: '舞台袖の通路',
    lord: '幕の主',
    after: 117,
    lv: 119,
    pic: 'images/story-bg/bq_castle_hall.jpg',
    foes: Object.freeze(['Melody', 'KenshiMocchi', 'Suezo'])
  })])
});
const beatQuestTrainSpot = id => Object.values(BEAT_QUEST_TRAIN_SPOTS).flat().find(x => x.id === id) || null;
const beatQuestTrainOpen = (p, spot) => !!(p && spot && p.cleared.includes(spot.after));
const beatQuestTrainPlan = (spot, seed) => {
  const rnd = beatQuestRng(seed);
  const k = (0.45 + 0.055 * (spot.lv - 1)) * 0.85;
  const [lordScale, roadScale] = {
    c1_gate: [1.5, 2.1],
    c1_windmill: [2.85, 1.8],
    c1_wheat: [2.8, 1.8],
    c1_cave: [2.5, 1.3],
    c2_breakwater: [2.2, 1.25],
    c2_pier: [2.1, 1.6],
    c2_reef: [1.95, 0.8],
    c2_undersea: [1.85, 0.8]
  }[spot.id] || [2, 1];
  const baseHp = Math.round(1250 * k);
  const lordSp = spot.foes[spot.foes.length - 1];
  const atk = Math.round(k * 100) / 100;
  const lord = {
    kind: 'boss',
    id: `bq_train_${spot.id}`,
    sp: lordSp,
    name: spot.lord,
    songId: beatQuestMinionSongOf(lordSp),
    hp: Math.round(baseHp * lordScale),
    atk,
    speed: beatQuestSpeedOf(lordSp, spot.lv)
  };
  if (spot.lordAtk) {
    lord.lv = beatQuestFoeLvOf(lord);
    lord.atk = Math.round(atk * spot.lordAtk * 100) / 100;
  }
  const pool = spot.foes.slice(0, -1);
  const mk = kind => {
    const sp = kind === 'mimic' ? BEAT_QUEST_MIMIC_SP : pool[Math.floor(rnd() * pool.length)];
    const r = BEAT_QUEST_RUN_KINDS[kind];
    const m = beatQuestMonOf(sp);
    return {
      kind,
      id: `${kind}-${sp}`,
      sp,
      name: m && m.name || sp,
      songId: beatQuestMinionSongOf(sp),
      hp: Math.round(baseHp * roadScale * r.hp),
      atk: Math.round(atk * r.atk * 100) / 100,
      speed: beatQuestSpeedOf(sp, spot.lv) + r.speed
    };
  };
  return [mk('minion'), mk(beatQuestRunSecondKind(rnd())), lord];
};
const beatQuestTrainChapter = spot => Object.keys(BEAT_QUEST_TRAIN_SPOTS).map(Number).find(ch => BEAT_QUEST_TRAIN_SPOTS[ch].includes(spot)) || 0;
const beatQuestTrainLevels = (p, spot) => {
  if (!beatQuestTrainOpen(p, spot)) return [];
  return Array.from({
    length: spot.hi - spot.lo + 1
  }, (_, i) => spot.lo + i);
};
const beatQuestTrainLord = (spot, lv) => {
  const last = Math.max(20, beatQuestTrainChapter(spot) * 10);
  const storyLv = Math.min(lv, last);
  const source = beatQuestStoryBossOf(storyLv);
  let life = Infinity,
    attack = Infinity;
  const start = last > 20 ? last - 9 : storyLv;
  const step = last > 20 ? 1.055 : 1.012;
  for (let n = start; n <= last; n++) {
    const ref = beatQuestStoryBossOf(n);
    if (!ref) continue;
    life = Math.min(life, ref.hp / (ref.adventureTaken || 1) / step ** (n - storyLv));
    attack = Math.min(attack, ref.atk * (last > 20 ? 1.035 ** (storyLv - n) : 1));
  }
  const d = lv - storyLv,
    sp = spot.foes[spot.foes.length - 1];
  const hp = Math.round((Number.isFinite(life) ? life : 1250) * .82 * (1 + d * .065));
  const atk = Math.round((Number.isFinite(attack) ? attack : .8) * .86 * (1 + d * .035) * 1000) / 1000;
  return {
    kind: 'boss',
    id: `bq_train_${spot.id}`,
    sp,
    name: spot.lord,
    songId: beatQuestMinionSongOf(sp),
    hp,
    atk,
    lv,
    speed: Math.min(beatQuestSpeedOf(sp, lv), source?.speed || Infinity)
  };
};
const beatQuestTrainBegin = async (spot, tier, lv, target, retrySeed = null) => {
  const p = await beatQuestStoryLoad();
  if (!beatQuestTrainLevels(p, spot).includes(lv)) return false;
  const focus = beatQuestTrainFocusKey(target);
  return BEAT_QUEST_STORE.update(s => {
    if (s.battle && !s.battle.over) return null;
    if (retrySeed !== null && (!s.battle || !s.battle.run || s.battle.run.seed !== retrySeed || (s.battle.run.drop || []).length && !s.battle.run.dropTaken)) return null;
    const ch = beatQuestTrainChapter(spot);
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const trainDaily = beatQuestTrainDailySpend(s.trainDaily);
    if (!trainDaily) return null;
    const foes = [beatQuestTrainLord(spot, lv)];
    const battle = beatQuestTurnStart({
      party: beatQuestFieldParty(s.party, s.starter),
      boss: foes[0],
      tier,
      equip: beatQuestEquipOf(s, true),
      progression: true
    });
    battle.run = {
      step: 0,
      foes,
      exp: 0,
      bossDealt: 0,
      ended: false,
      gained: 0,
      seed,
      trainLv: lv,
      trainFocus: focus,
      train: spot.id,
      ch
    };
    return {
      battle,
      last: null,
      trainDaily
    };
  });
};
const useBeatQuestTrainDailyLeft = daily => {
  const [now, setNow] = React.useState(Date.now);
  React.useEffect(() => {
    let timer;
    const update = () => {
      window.clearTimeout(timer);
      const t = Date.now();
      setNow(prev => beatQuestTrainDayKey(prev) === beatQuestTrainDayKey(t) ? prev : t);
      const next = (Math.floor((t + 5 * 3600000) / 86400000) + 1) * 86400000 - 5 * 3600000;
      timer = window.setTimeout(update, Math.max(100, next - t + 100));
    };
    update();
    window.addEventListener('focus', update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', update);
    };
  }, []);
  return beatQuestTrainDailyLeft(daily, now);
};
const BEAT_QUEST_MAP_PIC = 'images/story-bg/bq_field_gate.jpg';
const BEAT_QUEST_MAP_CH1 = Object.freeze([Object.freeze({
  ep: 1,
  x: 30,
  y: 84,
  wx: 8,
  wy: 87
}), Object.freeze({
  ep: 2,
  x: 50,
  y: 84,
  wx: 22,
  wy: 82
}), Object.freeze({
  ep: 3,
  x: 30,
  y: 58,
  wx: 35,
  wy: 67
}), Object.freeze({
  ep: 4,
  x: 10,
  y: 58,
  wx: 21,
  wy: 58
}), Object.freeze({
  ep: 5,
  x: 30,
  y: 32,
  wx: 27,
  wy: 34
}), Object.freeze({
  ep: 6,
  x: 50,
  y: 32,
  wx: 41,
  wy: 40
}), Object.freeze({
  ep: 7,
  x: 70,
  y: 32,
  wx: 55,
  wy: 38
}), Object.freeze({
  ep: 8,
  x: 70,
  y: 58,
  wx: 63,
  wy: 62
}), Object.freeze({
  ep: 9,
  x: 70,
  y: 84,
  wx: 77,
  wy: 44
}), Object.freeze({
  ep: 10,
  x: 90,
  y: 58,
  wx: 91,
  wy: 38
}), Object.freeze({
  train: 'c1_gate',
  x: 10,
  y: 84,
  wx: 8,
  wy: 63
}), Object.freeze({
  train: 'c1_windmill',
  x: 10,
  y: 32,
  wx: 8,
  wy: 33
}), Object.freeze({
  train: 'c1_wheat',
  x: 50,
  y: 58,
  wx: 49,
  wy: 65
}), Object.freeze({
  train: 'c1_cave',
  x: 90,
  y: 84,
  wx: 87,
  wy: 69
})]);
const BEAT_QUEST_MAP_CH2 = Object.freeze([Object.freeze({
  ep: 11,
  x: 10,
  y: 84,
  wx: 11,
  wy: 87
}), Object.freeze({
  ep: 12,
  x: 30,
  y: 84,
  wx: 25,
  wy: 83
}), Object.freeze({
  ep: 13,
  x: 50,
  y: 58,
  wx: 36,
  wy: 60
}), Object.freeze({
  ep: 14,
  x: 30,
  y: 58,
  wx: 22,
  wy: 57
}), Object.freeze({
  ep: 15,
  x: 50,
  y: 32,
  wx: 50,
  wy: 60
}), Object.freeze({
  ep: 16,
  x: 70,
  y: 32,
  wx: 65,
  wy: 37
}), Object.freeze({
  ep: 17,
  x: 90,
  y: 32,
  wx: 79,
  wy: 49
}), Object.freeze({
  ep: 18,
  x: 90,
  y: 58,
  wx: 92,
  wy: 61
}), Object.freeze({
  ep: 19,
  x: 70,
  y: 58,
  wx: 77,
  wy: 79
}), Object.freeze({
  ep: 20,
  x: 70,
  y: 84,
  wx: 63,
  wy: 86
}), Object.freeze({
  train: 'c2_breakwater',
  x: 10,
  y: 58,
  wx: 8,
  wy: 64
}), Object.freeze({
  train: 'c2_pier',
  x: 10,
  y: 32,
  wx: 8,
  wy: 37
}), Object.freeze({
  train: 'c2_reef',
  x: 90,
  y: 84,
  wx: 91,
  wy: 85
}), Object.freeze({
  train: 'c2_undersea',
  x: 50,
  y: 84,
  wx: 49,
  wy: 85
})]);
const BEAT_QUEST_MAP_CH3 = Object.freeze([Object.freeze({
  ep: 21,
  x: 28,
  y: 69,
  wx: 35,
  wy: 74
}), Object.freeze({
  ep: 22,
  x: 13,
  y: 49,
  wx: 26,
  wy: 54
}), Object.freeze({
  ep: 23,
  x: 29,
  y: 30,
  wx: 35,
  wy: 30
}), Object.freeze({
  ep: 24,
  x: 49,
  y: 28,
  wx: 48,
  wy: 23
}), Object.freeze({
  ep: 25,
  x: 68,
  y: 30,
  wx: 61,
  wy: 26
}), Object.freeze({
  ep: 26,
  x: 65,
  y: 51,
  wx: 60,
  wy: 53
}), Object.freeze({
  ep: 27,
  x: 85,
  y: 44,
  wx: 73,
  wy: 43
}), Object.freeze({
  ep: 28,
  x: 89,
  y: 65,
  wx: 75,
  wy: 63
}), Object.freeze({
  ep: 29,
  x: 54,
  y: 74,
  wx: 56,
  wy: 76
}), Object.freeze({
  ep: 30,
  x: 72,
  y: 80,
  wx: 68,
  wy: 85
}), Object.freeze({
  train: 'c3_beach',
  x: 11,
  y: 79,
  wx: 17,
  wy: 81
}), Object.freeze({
  train: 'c3_grove',
  x: 11,
  y: 22,
  wx: 14,
  wy: 32
}), Object.freeze({
  train: 'c3_hill',
  x: 88,
  y: 18,
  wx: 83,
  wy: 18
}), Object.freeze({
  train: 'c3_quay',
  x: 46,
  y: 51,
  wx: 46,
  wy: 51
})]);
const BEAT_QUEST_MAP_CH4 = Object.freeze([Object.freeze({
  ep: 31,
  x: 11,
  y: 86,
  wx: 9,
  wy: 84
}), Object.freeze({
  ep: 32,
  x: 31,
  y: 86,
  wx: 24,
  wy: 84
}), Object.freeze({
  ep: 33,
  x: 51,
  y: 86,
  wx: 39,
  wy: 84
}), Object.freeze({
  ep: 34,
  x: 51,
  y: 62,
  wx: 45,
  wy: 60
}), Object.freeze({
  ep: 35,
  x: 71,
  y: 62,
  wx: 63,
  wy: 60
}), Object.freeze({
  ep: 36,
  x: 71,
  y: 37,
  wx: 72,
  wy: 36
}), Object.freeze({
  ep: 37,
  x: 51,
  y: 37,
  wx: 54,
  wy: 36
}), Object.freeze({
  ep: 38,
  x: 31,
  y: 37,
  wx: 35,
  wy: 36
}), Object.freeze({
  ep: 39,
  x: 31,
  y: 13,
  wx: 31,
  wy: 13
}), Object.freeze({
  ep: 40,
  x: 51,
  y: 13,
  wx: 50,
  wy: 13
}), Object.freeze({
  train: 'c4_gate',
  x: 11,
  y: 61,
  wx: 12,
  wy: 57
}), Object.freeze({
  train: 'c4_stairs',
  x: 72,
  y: 86,
  wx: 56,
  wy: 86
}), Object.freeze({
  train: 'c4_flue',
  x: 90,
  y: 62,
  wx: 84,
  wy: 61
}), Object.freeze({
  train: 'c4_gallery',
  x: 11,
  y: 35,
  wx: 18,
  wy: 27
})]);
const BEAT_QUEST_MAP_CH5 = Object.freeze([Object.freeze({
  ep: 41,
  x: 10,
  y: 86,
  wx: 8,
  wy: 85
}), Object.freeze({
  ep: 42,
  x: 30,
  y: 86,
  wx: 26,
  wy: 84
}), Object.freeze({
  ep: 43,
  x: 30,
  y: 62,
  wx: 28,
  wy: 59
}), Object.freeze({
  ep: 44,
  x: 10,
  y: 37,
  wx: 12,
  wy: 35
}), Object.freeze({
  ep: 45,
  x: 30,
  y: 13,
  wx: 30,
  wy: 13
}), Object.freeze({
  ep: 46,
  x: 50,
  y: 37,
  wx: 50,
  wy: 37
}), Object.freeze({
  ep: 47,
  x: 70,
  y: 13,
  wx: 70,
  wy: 13
}), Object.freeze({
  ep: 48,
  x: 90,
  y: 37,
  wx: 88,
  wy: 37
}), Object.freeze({
  ep: 49,
  x: 70,
  y: 62,
  wx: 72,
  wy: 62
}), Object.freeze({
  ep: 50,
  x: 90,
  y: 86,
  wx: 92,
  wy: 85
}), Object.freeze({
  train: 'c5_canopy',
  x: 10,
  y: 62,
  wx: 9,
  wy: 60
}), Object.freeze({
  train: 'c5_roots',
  x: 50,
  y: 62,
  wx: 48,
  wy: 67
}), Object.freeze({
  train: 'c5_brook',
  x: 50,
  y: 13,
  wx: 50,
  wy: 13
}), Object.freeze({
  train: 'c5_hollow',
  x: 90,
  y: 13,
  wx: 91,
  wy: 13
})]);
const BEAT_QUEST_MAP_CH7 = Object.freeze([Object.freeze({
  ep: 61,
  x: 10,
  y: 86,
  wx: 9,
  wy: 85
}), Object.freeze({
  ep: 62,
  x: 30,
  y: 86,
  wx: 29,
  wy: 85
}), Object.freeze({
  ep: 63,
  x: 50,
  y: 62,
  wx: 50,
  wy: 62
}), Object.freeze({
  ep: 64,
  x: 30,
  y: 62,
  wx: 29,
  wy: 62
}), Object.freeze({
  ep: 65,
  x: 10,
  y: 37,
  wx: 9,
  wy: 37
}), Object.freeze({
  ep: 66,
  x: 30,
  y: 13,
  wx: 29,
  wy: 14
}), Object.freeze({
  ep: 67,
  x: 50,
  y: 37,
  wx: 50,
  wy: 37
}), Object.freeze({
  ep: 68,
  x: 70,
  y: 62,
  wx: 71,
  wy: 62
}), Object.freeze({
  ep: 69,
  x: 90,
  y: 37,
  wx: 91,
  wy: 37
}), Object.freeze({
  ep: 70,
  x: 70,
  y: 13,
  wx: 71,
  wy: 14
}), Object.freeze({
  train: 'c7_turn',
  x: 10,
  y: 62,
  wx: 9,
  wy: 62
}), Object.freeze({
  train: 'c7_stones',
  x: 50,
  y: 86,
  wx: 50,
  wy: 85
}), Object.freeze({
  train: 'c7_gorge',
  x: 10,
  y: 13,
  wx: 9,
  wy: 14
}), Object.freeze({
  train: 'c7_ridge',
  x: 90,
  y: 62,
  wx: 91,
  wy: 62
})]);
const BEAT_QUEST_MAP_CH8 = Object.freeze([Object.freeze({
  ep: 71,
  x: 10,
  y: 86,
  wx: 9,
  wy: 85
}), Object.freeze({
  ep: 72,
  x: 30,
  y: 62,
  wx: 29,
  wy: 62
}), Object.freeze({
  ep: 73,
  x: 10,
  y: 37,
  wx: 9,
  wy: 37
}), Object.freeze({
  ep: 74,
  x: 30,
  y: 13,
  wx: 29,
  wy: 14
}), Object.freeze({
  ep: 75,
  x: 50,
  y: 13,
  wx: 50,
  wy: 14
}), Object.freeze({
  ep: 76,
  x: 70,
  y: 13,
  wx: 71,
  wy: 14
}), Object.freeze({
  ep: 77,
  x: 90,
  y: 37,
  wx: 91,
  wy: 37
}), Object.freeze({
  ep: 78,
  x: 70,
  y: 62,
  wx: 71,
  wy: 62
}), Object.freeze({
  ep: 79,
  x: 50,
  y: 86,
  wx: 50,
  wy: 85
}), Object.freeze({
  ep: 80,
  x: 50,
  y: 62,
  wx: 50,
  wy: 62
}), Object.freeze({
  train: 'c8_bridge',
  x: 30,
  y: 86,
  wx: 29,
  wy: 85
}), Object.freeze({
  train: 'c8_bench',
  x: 10,
  y: 13,
  wx: 9,
  wy: 14
}), Object.freeze({
  train: 'c8_cog',
  x: 90,
  y: 13,
  wx: 91,
  wy: 14
}), Object.freeze({
  train: 'c8_dial',
  x: 90,
  y: 62,
  wx: 91,
  wy: 62
})]);
const BEAT_QUEST_MAP_CH6 = Object.freeze([Object.freeze({
  ep: 51,
  x: 10,
  y: 86,
  wx: 9,
  wy: 85
}), Object.freeze({
  ep: 52,
  x: 30,
  y: 86,
  wx: 29,
  wy: 85
}), Object.freeze({
  ep: 53,
  x: 50,
  y: 86,
  wx: 50,
  wy: 85
}), Object.freeze({
  ep: 54,
  x: 70,
  y: 62,
  wx: 71,
  wy: 62
}), Object.freeze({
  ep: 55,
  x: 90,
  y: 62,
  wx: 91,
  wy: 62
}), Object.freeze({
  ep: 56,
  x: 90,
  y: 37,
  wx: 91,
  wy: 37
}), Object.freeze({
  ep: 57,
  x: 70,
  y: 37,
  wx: 71,
  wy: 37
}), Object.freeze({
  ep: 58,
  x: 50,
  y: 37,
  wx: 50,
  wy: 37
}), Object.freeze({
  ep: 59,
  x: 30,
  y: 37,
  wx: 29,
  wy: 37
}), Object.freeze({
  ep: 60,
  x: 10,
  y: 13,
  wx: 9,
  wy: 14
}), Object.freeze({
  train: 'c6_awning',
  x: 10,
  y: 62,
  wx: 9,
  wy: 62
}), Object.freeze({
  train: 'c6_shade',
  x: 70,
  y: 86,
  wx: 71,
  wy: 85
}), Object.freeze({
  train: 'c6_ridge',
  x: 90,
  y: 86,
  wx: 91,
  wy: 85
}), Object.freeze({
  train: 'c6_tunnel',
  x: 70,
  y: 13,
  wx: 71,
  wy: 14
})]);
const BEAT_QUEST_MAP_CH9 = Object.freeze([Object.freeze({
  ep: 81,
  x: 10,
  y: 86,
  wx: 9,
  wy: 85
}), Object.freeze({
  ep: 82,
  x: 30,
  y: 86,
  wx: 29,
  wy: 85
}), Object.freeze({
  ep: 83,
  x: 50,
  y: 86,
  wx: 50,
  wy: 85
}), Object.freeze({
  ep: 84,
  x: 70,
  y: 86,
  wx: 71,
  wy: 85
}), Object.freeze({
  ep: 85,
  x: 90,
  y: 62,
  wx: 91,
  wy: 62
}), Object.freeze({
  ep: 86,
  x: 70,
  y: 62,
  wx: 71,
  wy: 62
}), Object.freeze({
  ep: 87,
  x: 50,
  y: 62,
  wx: 50,
  wy: 62
}), Object.freeze({
  ep: 88,
  x: 30,
  y: 62,
  wx: 29,
  wy: 62
}), Object.freeze({
  ep: 89,
  x: 30,
  y: 37,
  wx: 29,
  wy: 37
}), Object.freeze({
  ep: 90,
  x: 50,
  y: 13,
  wx: 50,
  wy: 14
}), Object.freeze({
  train: 'c9_mist',
  x: 10,
  y: 62,
  wx: 9,
  wy: 62
}), Object.freeze({
  train: 'c9_pond',
  x: 90,
  y: 86,
  wx: 91,
  wy: 85
}), Object.freeze({
  train: 'c9_flower',
  x: 90,
  y: 37,
  wx: 91,
  wy: 37
}), Object.freeze({
  train: 'c9_echo',
  x: 50,
  y: 37,
  wx: 50,
  wy: 37
})]);
const BEAT_QUEST_MAP_CH10 = Object.freeze([Object.freeze({
  ep: 91,
  x: 10,
  y: 86,
  wx: 9,
  wy: 85
}), Object.freeze({
  ep: 92,
  x: 30,
  y: 86,
  wx: 29,
  wy: 85
}), Object.freeze({
  ep: 93,
  x: 50,
  y: 86,
  wx: 50,
  wy: 85
}), Object.freeze({
  ep: 94,
  x: 70,
  y: 62,
  wx: 71,
  wy: 62
}), Object.freeze({
  ep: 95,
  x: 90,
  y: 37,
  wx: 91,
  wy: 37
}), Object.freeze({
  ep: 96,
  x: 70,
  y: 37,
  wx: 71,
  wy: 37
}), Object.freeze({
  ep: 97,
  x: 50,
  y: 37,
  wx: 50,
  wy: 37
}), Object.freeze({
  ep: 98,
  x: 30,
  y: 37,
  wx: 29,
  wy: 37
}), Object.freeze({
  ep: 99,
  x: 30,
  y: 13,
  wx: 29,
  wy: 14
}), Object.freeze({
  ep: 100,
  x: 50,
  y: 13,
  wx: 50,
  wy: 14
}), Object.freeze({
  train: 'c10_garden',
  x: 10,
  y: 62,
  wx: 9,
  wy: 62
}), Object.freeze({
  train: 'c10_stable',
  x: 70,
  y: 86,
  wx: 71,
  wy: 85
}), Object.freeze({
  train: 'c10_load',
  x: 90,
  y: 62,
  wx: 91,
  wy: 62
}), Object.freeze({
  train: 'c10_window',
  x: 50,
  y: 62,
  wx: 50,
  wy: 62
})]);
const BEAT_QUEST_MAP_CH11 = Object.freeze([Object.freeze({
  ep: 101,
  x: 10,
  y: 86,
  wx: 9,
  wy: 85
}), Object.freeze({
  ep: 102,
  x: 30,
  y: 86,
  wx: 29,
  wy: 85
}), Object.freeze({
  ep: 103,
  x: 50,
  y: 86,
  wx: 50,
  wy: 85
}), Object.freeze({
  ep: 104,
  x: 70,
  y: 86,
  wx: 71,
  wy: 85
}), Object.freeze({
  ep: 105,
  x: 90,
  y: 62,
  wx: 91,
  wy: 62
}), Object.freeze({
  ep: 106,
  x: 70,
  y: 62,
  wx: 71,
  wy: 62
}), Object.freeze({
  ep: 107,
  x: 50,
  y: 62,
  wx: 50,
  wy: 62
}), Object.freeze({
  ep: 108,
  x: 30,
  y: 62,
  wx: 29,
  wy: 62
}), Object.freeze({
  ep: 109,
  x: 30,
  y: 37,
  wx: 29,
  wy: 37
}), Object.freeze({
  ep: 110,
  x: 50,
  y: 13,
  wx: 50,
  wy: 14
}), Object.freeze({
  train: 'c11_ladder',
  x: 10,
  y: 62,
  wx: 9,
  wy: 62
}), Object.freeze({
  train: 'c11_inn',
  x: 90,
  y: 86,
  wx: 91,
  wy: 85
}), Object.freeze({
  train: 'c11_store',
  x: 90,
  y: 37,
  wx: 91,
  wy: 37
}), Object.freeze({
  train: 'c11_wind',
  x: 50,
  y: 37,
  wx: 50,
  wy: 37
})]);
const BEAT_QUEST_MAP_CH12 = Object.freeze([Object.freeze({
  ep: 111,
  x: 10,
  y: 86,
  wx: 9,
  wy: 85
}), Object.freeze({
  ep: 112,
  x: 30,
  y: 86,
  wx: 29,
  wy: 85
}), Object.freeze({
  ep: 113,
  x: 50,
  y: 86,
  wx: 50,
  wy: 85
}), Object.freeze({
  ep: 114,
  x: 70,
  y: 86,
  wx: 71,
  wy: 85
}), Object.freeze({
  ep: 115,
  x: 90,
  y: 62,
  wx: 91,
  wy: 62
}), Object.freeze({
  ep: 116,
  x: 70,
  y: 62,
  wx: 71,
  wy: 62
}), Object.freeze({
  ep: 117,
  x: 50,
  y: 62,
  wx: 50,
  wy: 62
}), Object.freeze({
  ep: 118,
  x: 30,
  y: 62,
  wx: 29,
  wy: 62
}), Object.freeze({
  ep: 119,
  x: 30,
  y: 37,
  wx: 29,
  wy: 37
}), Object.freeze({
  ep: 120,
  x: 50,
  y: 13,
  wx: 50,
  wy: 14
}), Object.freeze({
  train: 'c12_stair',
  x: 10,
  y: 62,
  wx: 9,
  wy: 62
}), Object.freeze({
  train: 'c12_span',
  x: 90,
  y: 86,
  wx: 91,
  wy: 85
}), Object.freeze({
  train: 'c12_wall',
  x: 90,
  y: 37,
  wx: 91,
  wy: 37
}), Object.freeze({
  train: 'c12_wings',
  x: 70,
  y: 37,
  wx: 71,
  wy: 37
})]);
const BEAT_QUEST_MAP_STANDIN = Object.freeze([4, 5, 6, 7, 8, 9, 10, 11, 12]);
const BEAT_QUEST_MAPS = Object.freeze({
  1: Object.freeze({
    pic: BEAT_QUEST_MAP_PIC,
    terrain: 'images/ui/beat-quest-battle/battle-bg.png',
    nodes: BEAT_QUEST_MAP_CH1
  }),
  2: Object.freeze({
    pic: 'images/story-bg/bq2_map_harbor.jpg',
    nodes: BEAT_QUEST_MAP_CH2
  }),
  3: Object.freeze({
    pic: 'images/story-bg/bq3_map_island.jpg',
    nodes: BEAT_QUEST_MAP_CH3
  }),
  4: Object.freeze({
    pic: 'images/story-bg/bq_watchtower.jpg',
    nodes: BEAT_QUEST_MAP_CH4
  }),
  5: Object.freeze({
    pic: 'images/story-bg/forest_deep.jpg',
    nodes: BEAT_QUEST_MAP_CH5
  }),
  7: Object.freeze({
    pic: 'images/story-bg/bq_great_rock.jpg',
    nodes: BEAT_QUEST_MAP_CH7
  }),
  8: Object.freeze({
    pic: 'images/story-bg/bq0_bell_tower.jpg',
    nodes: BEAT_QUEST_MAP_CH8
  }),
  6: Object.freeze({
    pic: 'images/story-bg/bq_town_shop.jpg',
    nodes: BEAT_QUEST_MAP_CH6
  }),
  9: Object.freeze({
    pic: 'images/story-bg/bq2_bg_fog_bridge.jpg',
    nodes: BEAT_QUEST_MAP_CH9
  }),
  10: Object.freeze({
    pic: 'images/story-bg/bq_castle_hall.jpg',
    nodes: BEAT_QUEST_MAP_CH10
  }),
  11: Object.freeze({
    pic: 'images/story-bg/bq_watchtower.jpg',
    nodes: BEAT_QUEST_MAP_CH11
  }),
  12: Object.freeze({
    pic: 'images/story-bg/bq0_bell_tower.jpg',
    nodes: BEAT_QUEST_MAP_CH12
  })
});
const beatQuestMapOf = chNo => BEAT_QUEST_MAPS[chNo] || BEAT_QUEST_MAPS[1];
const beatQuestMapPoint = (n, wide) => wide ? [n.wx, n.wy] : [n.x, n.y];
const beatQuestMapPath = (wide, nodes) => {
  const p = nodes.map(n => beatQuestMapPoint(n, wide));
  if (!p.length) return '';
  return p.slice(1).reduce((d, b, i) => {
    const a = p[i],
      prev = p[i - 1] || a,
      next = p[i + 2] || b;
    const left = a.map((v, k) => v + (b[k] - prev[k]) * .12);
    const right = b.map((v, k) => v - (next[k] - a[k]) * .12);
    return `${d} C${left} ${right} ${b}`;
  }, `M${p[0]}`);
};
const BeatQuestMapRoad = ({
  map,
  wide,
  harbor
}) => {
  const route = map.nodes.filter(n => n.ep);
  const road = beatQuestMapPath(wide, route);
  return React.createElement("svg", {
    className: `road ${wide ? 'wide' : 'tall'}`,
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    "aria-hidden": "true"
  }, React.createElement("path", {
    className: "under",
    d: road
  }), React.createElement("path", {
    className: "trail",
    d: road
  }), harbor ? React.createElement("path", {
    className: "tide",
    d: beatQuestMapPath(wide, route.slice(-3))
  }) : null, map.nodes.filter(n => n.train).map(n => {
    const after = beatQuestTrainSpot(n.train)?.after;
    const from = route.find(r => r.ep === after);
    return from ? React.createElement("path", {
      key: n.train,
      className: "side",
      d: beatQuestMapPath(wide, [from, n])
    }) : null;
  }));
};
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
const beatQuestUnlockText = text => String(text).split('\n').map((line, index) => React.createElement(React.Fragment, {
  key: index
}, index ? React.createElement("br", null) : null, line.split('|').map((part, k) => React.createElement("span", {
  key: k,
  className: "mhbq-unlock-nowrap"
}, part))));
const BeatQuestUnlockScene = ({
  title,
  picture,
  label,
  badge = '解放',
  lines,
  step = 0,
  onNext,
  dataProps,
  nextProps
}) => React.createElement(ModalSheet, {
  label: label || `${title}が解放されました`,
  dataProps: {
    ...dataProps,
    'data-bq-unlock-scene': ''
  },
  footer: React.createElement(PlateButton, _extends({}, nextProps, {
    onClick: onNext
  }), step < lines.length - 1 ? '次へ' : '分かった')
}, React.createElement("style", null, BEAT_QUEST_UNLOCK_SCENE_CSS), React.createElement("div", {
  className: "mhbq-unlock-layout"
}, React.createElement("p", {
  className: "mhbq-unlock-notice",
  "aria-hidden": "true"
}, label || `${title}が解放されました`), React.createElement("figure", {
  className: "mhbq-unlock-picture"
}, React.createElement("img", {
  src: picture,
  alt: "",
  decoding: "async"
}), React.createElement("figcaption", {
  className: "mhbq-unlock-sign"
}, React.createElement("span", null, badge))), React.createElement("div", {
  className: "mhbq-unlock-copy"
}, React.createElement("h3", null, title), React.createElement("p", {
  "aria-live": "polite"
}, lines[step]))));
const BeatQuestTrainIntro = () => {
  const [step, setStep] = React.useState(-1);
  React.useEffect(() => {
    let alive = true;
    if (!beatQuestTrainIntroSeen) void storeGet(BEAT_QUEST_TRAIN_INTRO_KEY, false).then(v => {
      if (!alive) return;
      if (v === true) beatQuestTrainIntroSeen = true;else if (!beatQuestTrainIntroSeen) setStep(0);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const lines = [React.createElement(React.Fragment, null, React.createElement("span", {
    className: "mhbq-unlock-nowrap"
  }, "主と1戦。"), React.createElement("span", {
    className: "mhbq-unlock-nowrap"
  }, "経験値を獲得。"), React.createElement("span", {
    className: "mhbq-unlock-nowrap"
  }, "1日5回まで。")), beatQuestUnlockText('隊より高い推奨Lvは|赤く表示されます。'), beatQuestUnlockText(beatQuestNoGear() ? '準備ができたら|「修行に出る」を|押してください。' : '狙う戦利品を選んで|「修行に出る」を|押しましょう。')];
  const next = () => {
    if (step < lines.length - 1) {
      setStep(step + 1);
      return;
    }
    beatQuestTrainIntroSeen = true;
    setStep(-1);
    void storeSet(BEAT_QUEST_TRAIN_INTRO_KEY, true, false).catch(() => {});
  };
  if (step < 0) return null;
  return React.createElement(BeatQuestUnlockScene, {
    title: "城門の外の草原",
    label: "「城門の外の草原」の修行が解放されました",
    badge: "修行 解放",
    picture: "images/ui/beat-quest-unlock/unlock-training.webp",
    lines: lines,
    step: step,
    onNext: next,
    dataProps: {
      'data-beat-quest-train-intro': step
    },
    nextProps: {
      'data-beat-quest-train-intro-next': ''
    }
  });
};
const BeatQuestStorySaveWarning = ({
  last
}) => last?.storySaveFailed ? React.createElement("div", {
  role: "alert",
  "data-bq-story-save-failed": true,
  style: {
    flexShrink: 0,
    padding: '5px 8px',
    background: '#562314',
    color: '#fff3d7',
    fontSize: 13,
    fontWeight: 700,
    textAlign: 'center',
    lineHeight: 1.35
  }
}, "第", last.story, "話の進行を保存できませんでした") : null;
const BeatQuestMapScreen = ({
  tier,
  party,
  trainDaily,
  adventureEquip,
  starter,
  last,
  onBack
}) => {
  const trainLeft = useBeatQuestTrainDailyLeft(trainDaily);
  const [trainFailed, setTrainFailed] = React.useState(false);
  const [adventureTechOpen, setAdventureTechOpen] = React.useState(false);
  const [p, setP] = React.useState(null);
  const [fail, setFail] = React.useState(false);
  const [tick, setTick] = React.useState(0);
  const [sel, setSel] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    const load = () => {
      void beatQuestStoryLoad().then(v => {
        if (!alive) return;
        setFail(!v);
        setP(v);
      });
    };
    load();
    window.addEventListener('mh-beat-quest-story', load);
    return () => {
      alive = false;
      window.removeEventListener('mh-beat-quest-story', load);
    };
  }, [tick]);
  const wide = useBeatQuestWide();
  const [chPick, setChPick] = React.useState(null);
  const [trainPick, setTrainPick] = React.useState({
    spot: '',
    lv: null,
    target: ''
  });
  const chNo = chPick || beatQuestStoryCurrentChapter(p);
  const at = beatQuestStoryChapterAt(chNo) || beatQuestStoryChapterAt(1);
  const ch = at ? at.ch : null,
    base = at ? at.base : 0;
  const chList = beatQuestStoryChapterList();
  const chaptersRef = React.useRef(null);
  React.useLayoutEffect(() => {
    const bar = chaptersRef.current;
    const selected = bar?.querySelector('[aria-pressed="true"]');
    if (!selected || bar.scrollWidth <= bar.clientWidth) return;
    const a = bar.getBoundingClientRect(),
      b = selected.getBoundingClientRect();
    bar.scrollLeft += Math.min(0, b.left - a.left) + Math.max(0, b.right - a.right);
  }, [chNo, wide, chList.length]);
  const map = beatQuestMapOf(ch ? ch.chapter : 1);
  const firstSel = () => {
    const eps = ch ? ch.episodes.map(e => base + e.no) : [];
    const n = p ? eps.find(no => beatQuestStoryOpenNo(p, no) && !p.cleared.includes(no)) || (eps.every(no => p.cleared.includes(no)) ? eps[eps.length - 1] : eps[0]) : null;
    return n ? {
      ep: n
    } : null;
  };
  const inCh = c => !!(c && (c.ep ? map.nodes.some(n => n.ep === c.ep) : map.nodes.some(n => n.train === c.train)));
  const cur = inCh(sel) && sel || firstSel();
  const done = p && ch ? ch.episodes.filter(e => p.cleared.includes(base + e.no)).length : 0;
  const lvTop = Math.max(...party.members.map(m => beatQuestLevelOf(m.exp, m.aw).lv));
  if (!ch) return null;
  const nextClosed = beatQuestStoryNextClosed(ch.chapter);
  const epNo = cur && cur.ep ? cur.ep : 0;
  const ep = epNo ? ch.episodes.find(e => base + e.no === epNo) : null;
  const spot = cur && cur.train ? beatQuestTrainSpot(cur.train) : null;
  const trainLevels = spot ? beatQuestTrainLevels(p, spot) : [];
  const trainLv = trainPick.spot === (spot && spot.id) && trainLevels.includes(trainPick.lv) ? trainPick.lv : trainLevels[0];
  const trainTarget = !beatQuestNoGear() && trainPick.spot === (spot && spot.id) ? trainPick.target : '';
  const pickTrain = patch => setTrainPick({
    spot: spot.id,
    lv: trainLv,
    target: trainTarget,
    ...patch
  });
  const go = () => {
    if (ep) void beatQuestStoryBegin(epNo, tier).then(ok => {
      if (!ok) setFail(true);
    });else if (spot && trainLv && trainLeft) {
      setTrainFailed(false);
      void beatQuestTrainBegin(spot, tier, trainLv, trainTarget).then(ok => {
        if (!ok) setTrainFailed(true);
      });
    }
  };
  const epOpen = ep && p ? beatQuestStoryOpenNo(p, epNo) : false;
  const spotOpen = spot ? beatQuestTrainOpen(p, spot) : false;
  const foe = ep ? BEAT_QUEST_STORY_FOES[epNo] : null;
  const lord = spotOpen ? beatQuestTrainLord(spot, trainLv) : null;
  const compactTrain = spotOpen && ch.chapter >= 3;
  const lvNote = lv => React.createElement("em", {
    className: lvTop >= lv ? 'lv' : 'lv low'
  }, "推奨 Lv.", lv);
  return React.createElement("div", {
    "data-beat-quest-map": true,
    "data-beat-quest-map-chapter": ch.chapter,
    "data-beat-quest-wide": wide ? '1' : '0',
    className: `mhbq mhbq-map${wide ? ' mhbq-wide' : ''}`
  }, React.createElement("style", null, BEAT_QUEST_CSS, BEAT_QUEST_MAP_CSS), p && p.cleared.includes(2) ? React.createElement(BeatQuestTrainIntro, null) : null, React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: ch.title,
    wrapTitle: ch.chapter >= 4,
    onBack: onBack,
    backLabel: "クエストへ",
    compact: true,
    right: beatQuestTurnButton()
  })), React.createElement(BeatQuestStorySaveWarning, {
    last: last
  }), React.createElement("div", {
    className: "mhbq-map-toolbar"
  }, React.createElement("span", {
    className: "prog",
    "data-beat-quest-map-prog": true
  }, "第", ch.chapter, "章 ", done, "/", ch.episodes.length, "話"), chList.length > 1 ? React.createElement("span", {
    className: "chs",
    "data-beat-quest-map-chapters": true,
    ref: chaptersRef
  }, chList.map(c => React.createElement("button", {
    key: c.chapter,
    type: "button",
    "data-beat-quest-map-ch": c.chapter,
    "aria-label": "第" + c.chapter + "章",
    "aria-pressed": c.chapter === ch.chapter,
    onClick: () => {
      setChPick(c.chapter);
      setSel(null);
    }
  }, React.createElement("span", {
    className: "chapter-word"
  }, "第"), c.chapter, React.createElement("span", {
    className: "chapter-word"
  }, "章")))) : null, starter && p?.cleared.includes(1) && typeof BeatQuestTechSheet === 'function' ? React.createElement(PlateButton, {
    thin: true,
    className: "mhbq-map-tech",
    "data-beat-quest-map-techs-open": true,
    onClick: () => setAdventureTechOpen(true)
  }, "技セット") : null), adventureTechOpen && typeof BeatQuestTechSheet === 'function' ? React.createElement(BeatQuestTechSheet, {
    party: beatQuestFieldParty(party, starter),
    equip: adventureEquip,
    onClose: () => setAdventureTechOpen(false)
  }) : null, React.createElement("div", {
    className: "mhbq-map-area",
    "data-beat-quest-map-area": true
  }, React.createElement("img", {
    className: "bg",
    src: map.terrain || (typeof mhSmallArt === 'function' ? mhSmallArt(map.pic) : map.pic),
    alt: "",
    draggable: false
  }), React.createElement(BeatQuestMapRoad, {
    map: map,
    wide: false,
    harbor: ch.chapter === 2
  }), React.createElement(BeatQuestMapRoad, {
    map: map,
    wide: true,
    harbor: ch.chapter === 2
  }), map.nodes.map(n => {
    const pos = {
      '--x': `${n.x}%`,
      '--y': `${n.y}%`,
      '--wx': `${n.wx}%`,
      '--wy': `${n.wy}%`
    };
    if (n.ep) {
      const open = p ? beatQuestStoryOpenNo(p, n.ep) : false,
        clear = !!(p && p.cleared.includes(n.ep));
      const on = !!(cur && cur.ep === n.ep);
      return React.createElement("button", {
        key: `e${n.ep}`,
        type: "button",
        "data-beat-quest-story-ep": n.ep,
        "data-open": open ? '1' : undefined,
        "data-done": clear ? '1' : undefined,
        "aria-pressed": on,
        className: `node ep${clear ? ' done' : open ? ' open' : ' lock'}`,
        style: pos,
        onClick: () => setSel({
          ep: n.ep
        })
      }, React.createElement("b", null, n.ep - base));
    }
    const sp = beatQuestTrainSpot(n.train);
    if (!sp) return null;
    const open = beatQuestTrainOpen(p, sp),
      on = !!(cur && cur.train === n.train);
    return React.createElement("button", {
      key: n.train,
      type: "button",
      "data-beat-quest-train": n.train,
      "data-open": open ? '1' : undefined,
      "aria-pressed": on,
      className: `node tr${open ? ' open' : ' lock'}`,
      style: pos,
      onClick: () => setSel({
        train: n.train
      })
    }, React.createElement("img", {
      src: typeof mhSmallArt === 'function' ? mhSmallArt(sp.pic) : sp.pic,
      alt: "",
      draggable: false
    }), React.createElement("small", null, "修行"));
  })), React.createElement("div", {
    className: compactTrain ? 'mhbq-map-card mhbq-train-compact' : 'mhbq-map-card',
    "data-beat-quest-map-card": true
  }, nextClosed && done >= ch.episodes.length ? React.createElement("div", {
    className: "mhbq-map-cont",
    "data-beat-quest-map-continue": true
  }, React.createElement("small", null, "第", ch.chapter, "章 クリア"), React.createElement("b", null, "第", nextClosed, "章につづく")) : null, fail ? React.createElement("div", {
    "data-beat-quest-story-fail": true,
    className: "mhbq-story-fail"
  }, React.createElement("p", null, "物語の進み具合を読み込めませんでした。"), React.createElement(PlateButton, {
    onClick: () => {
      setFail(false);
      setTick(n => n + 1);
    }
  }, "もう一度読み込む")) : ep ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "row"
  }, epOpen && foe ? React.createElement("img", {
    className: "face",
    src: beatQuestFaceSrc(foe.look || foe.sp),
    alt: "",
    draggable: false
  }) : React.createElement("span", {
    className: "face none",
    "aria-hidden": "true"
  }, "?"), React.createElement("div", {
    className: "txt"
  }, React.createElement("small", null, "第", ep.no, "話", p && p.cleared.includes(epNo) ? '・クリア' : ''), React.createElement("b", null, epOpen ? ep.title : '？？？'), React.createElement("span", null, epOpen && foe ? React.createElement(React.Fragment, null, "山場 ", foe.name, "・", lvNote(epNo)) : epOpen ? '山場は準備中' : ep.no > 1 ? `第${ep.no - 1}話をクリアすると開く` : `第${ch.chapter - 1}章をクリアすると開く`), epOpen && ch.chapter >= 4 && ep.map?.[0]?.t ? React.createElement("span", null, ep.map[0].t) : null)), epOpen && beatQuestStoryCanSkip(p, epNo, BEAT_QUEST_STORE.get().starter) ? React.createElement("div", {
    className: "mhbq-story-actions"
  }, React.createElement(PlateButton, {
    "data-beat-quest-map-go": true,
    onClick: () => {
      void beatQuestStoryBegin(epNo, tier, false, null, true).then(ok => {
        if (!ok) setFail(true);
      });
    }
  }, "物語から見る"), React.createElement(PlateButton, {
    "data-beat-quest-story-skip": true,
    onClick: () => {
      void beatQuestStoryBegin(epNo, tier, true).then(ok => {
        if (!ok && !BEAT_QUEST_STORE.get().battle) setFail(true);
      });
    }
  }, "バトルへ")) : React.createElement(PlateButton, {
    "data-beat-quest-map-go": true,
    disabled: !epOpen,
    onClick: go
  }, p && p.cleared.includes(epNo) ? 'もう一度遊ぶ ▶︎' : '出発 ▶︎')) : spot ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "row",
    "data-beat-quest-train-card": true
  }, React.createElement("img", {
    className: "face spot",
    src: typeof mhSmallArt === 'function' ? mhSmallArt(spot.pic) : spot.pic,
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "txt"
  }, React.createElement("small", null, "修行の場・1日5回まで"), React.createElement("b", null, spot.name), React.createElement("span", null, spotOpen ? React.createElement(React.Fragment, null, spot.lord, "と1戦・残り", trainLeft, "/5回") : `第${(beatQuestStoryEpisode(spot.after) || {
    no: spot.after
  }).no}話をクリアすると開く`))), spotOpen ? React.createElement("div", {
    className: "mhbq-train-options",
    "data-beat-quest-train-options": true
  }, React.createElement("div", {
    className: "mhbq-train-level",
    role: "group",
    "aria-label": "修行の推奨レベル"
  }, React.createElement(PlateButton, {
    thin: true,
    "aria-label": "推奨レベルを下げる",
    disabled: trainLv <= spot.lo,
    onClick: () => pickTrain({
      lv: trainLv - 1
    })
  }, "−"), React.createElement("span", {
    "aria-live": "polite"
  }, lvNote(trainLv), React.createElement("small", null, "Lv.", spot.lo, "〜", spot.hi)), React.createElement(PlateButton, {
    thin: true,
    "aria-label": "推奨レベルを上げる",
    disabled: trainLv >= spot.hi,
    onClick: () => pickTrain({
      lv: trainLv + 1
    })
  }, "＋")), React.createElement("p", {
    "data-beat-quest-train-song": true
  }, "曲：", beatQuestSongOf(lord)?.displayName || BEAT_QUEST_SONG_GRID[lord.songId]?.name || '曲を確認できません'), beatQuestNoGear() ? null : compactTrain ? React.createElement("label", null, "戦利品の狙い", React.createElement("select", {
    value: trainTarget,
    onChange: e => pickTrain({
      target: e.target.value
    })
  }, Object.entries(BEAT_QUEST_TRAIN_FOCUS).map(([key, cfg]) => React.createElement("option", {
    key: key,
    value: key
  }, cfg.label)))) : React.createElement("div", {
    className: "mhbq-train-prize",
    role: "group",
    "aria-label": "戦利品の狙い"
  }, React.createElement("small", null, "戦利品の狙い"), React.createElement("div", null, Object.entries(BEAT_QUEST_TRAIN_FOCUS).map(([key, cfg]) => React.createElement(PlateButton, {
    thin: true,
    key: key,
    "aria-pressed": trainTarget === key,
    onClick: () => pickTrain({
      target: key
    })
  }, cfg.label))))) : null, spotOpen && !trainLeft ? React.createElement("small", null, trainDaily && trainDaily.unreadable ? '修行の記録を読み込めませんでした' : '毎朝4時に回数が戻る') : trainFailed ? React.createElement("small", {
    role: "status"
  }, "修行を始められませんでした") : null, React.createElement(PlateButton, {
    "data-beat-quest-map-go": true,
    disabled: !spotOpen || !trainLeft,
    onClick: go
  }, "修行に出る ▶")) : null));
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
.mhbq-map .mhbq-train-compact .face.spot{width:44px;height:44px;flex-basis:44px}
.mhbq-map-card .row{display:flex;align-items:center;gap:12px;min-width:0}
.mhbq-map-card .face{flex:0 0 auto;width:56px;height:56px;border-radius:12px;border:2px solid #f5c542;background:#0f0b22;object-fit:contain}
.mhbq-map-card .face.spot{border-color:#a78bfa;object-fit:cover}
.mhbq-map-card .face.none{display:flex;align-items:center;justify-content:center;border-color:#64748b;font-size:20px;font-weight:900;color:#94a3b8}
.mhbq-map-card .txt{display:flex;flex-direction:column;min-width:0}
.mhbq-map-card .txt small{font-size:11px;font-weight:700;color:#fde047;line-height:1.4}
.mhbq-map-card .txt b{font-size:16px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-map-card .txt span{font-size:11px;font-weight:700;color:#cbd5e1;line-height:1.4;word-break:keep-all;overflow-wrap:anywhere}
.mhbq-map-card .lv{font-style:normal;white-space:nowrap}.mhbq-map-card .lv.low{color:#f87171}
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
const BEAT_QUEST_RANK_TIMEOUT_MS = 8000;
const beatQuestRankOn = () => typeof BEAT_QUEST_RELEASE !== 'undefined' && BEAT_QUEST_RELEASE === true;
const beatQuestRankName = async () => {
  try {
    return String((await storeGet('mh_breeder_name', '', false)) || '').slice(0, 40);
  } catch (_) {
    return '';
  }
};
const beatQuestRankPut = async ({
  kind,
  score,
  bossId = '',
  party = [],
  period = ''
}) => {
  if (!beatQuestRankOn()) return {
    ok: false,
    reason: 'off'
  };
  const me = typeof masmonPvpSelf === 'function' ? await masmonPvpSelf(true) : null;
  if (!me || typeof SUPABASE_URL === 'undefined') return {
    ok: false,
    reason: 'nokey'
  };
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), BEAT_QUEST_RANK_TIMEOUT_MS) : null;
  try {
    const row = {
      kind,
      score: Math.max(0, Math.floor(Number(score) || 0)),
      user_name: await beatQuestRankName(),
      boss_id: bossId,
      party: party.slice(0, 3),
      ...(period ? {
        period
      } : {})
    };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/beat_quest_rank_put`, {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify({
        p_owner: me.owner,
        p_key: me.key,
        p_row: row
      }),
      signal: ac ? ac.signal : undefined
    });
    if (!r.ok) return {
      ok: false,
      reason: 'network'
    };
    const j = await r.json().catch(() => null);
    return j && typeof j === 'object' ? j : {
      ok: false,
      reason: 'network'
    };
  } catch (_) {
    return {
      ok: false,
      reason: 'network'
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const BEAT_QUEST_RANK_GIVE_UP = Object.freeze(['late', 'bad', 'over_cap', 'locked']);
const beatQuestRankFlush = async () => {
  if (!beatQuestRankOn()) return null;
  const r = BEAT_QUEST_STORE.get().rank;
  if (!r || !r.week || !r.bossId || r.best <= r.sent) return null;
  const cur = beatQuestWeekKey(),
    prev = beatQuestWeekKey(Date.now() - 7 * 86400000);
  const res = r.week === cur || r.week === prev ? await beatQuestRankPut({
    kind: 'boss',
    score: r.best,
    bossId: r.bossId,
    party: r.party,
    period: r.week
  }) : {
    ok: false,
    reason: 'late'
  };
  const done = res && res.ok === true;
  const giveUp = !done && res && BEAT_QUEST_RANK_GIVE_UP.includes(res.reason);
  if (done || giveUp) {
    await BEAT_QUEST_STORE.update(s => s.rank && s.rank.week === r.week && s.rank.best >= r.best && s.rank.sent < r.best ? {
      rank: {
        ...s.rank,
        sent: r.best
      }
    } : null);
  }
  return res;
};
let beatQuestRankRetried = false;
const beatQuestRankRetryOnce = async () => {
  if (beatQuestRankRetried || !beatQuestRankOn()) return null;
  const r = BEAT_QUEST_STORE.get().rank;
  if (!r || r.best <= r.sent) return null;
  beatQuestRankRetried = true;
  return beatQuestRankFlush();
};
const beatQuestRankFetch = async (kind, period) => {
  if (typeof SUPABASE_URL === 'undefined') return null;
  const view = kind === 'depth' ? 'beat_quest_rank_depth' : 'beat_quest_rank_boss';
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), BEAT_QUEST_RANK_TIMEOUT_MS) : null;
  try {
    const q = `period=eq.${encodeURIComponent(period)}&order=place.asc&limit=50&select=place,user_name,party,score${kind === 'boss' ? ',boss_id' : ''}`;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${view}?${q}`, {
      headers: SB_HEADERS,
      signal: ac ? ac.signal : undefined
    });
    if (!r.ok) return null;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? j : null;
  } catch (_) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const beatQuestFinishBattle = async (result, quest) => {
  if (!quest || !quest.cfg) return null;
  const sum = beatQuestSummarize(quest.cfg, quest.live, result);
  await BEAT_QUEST_STORE.update(s => {
    const members = s.party.members.map((m, i) => ({
      ...m,
      exp: m.exp + (sum.exp[i] || 0)
    }));
    const bank = {
      ...s.party.bank
    };
    members.forEach(m => {
      bank[beatQuestMemberKey(m)] = m.exp;
    });
    const week = beatQuestWeekKey();
    const best0 = beatQuestNormalizeBest(s.best, week);
    const best = {
      ...best0,
      best: Math.max(best0.best, sum.dealt),
      wins: best0.wins + (sum.won ? 1 : 0),
      plays: best0.plays + 1
    };
    const lvUp = members.map((m, i) => beatQuestLevelOf(m.exp, m.aw).lv - beatQuestLevelOf(s.party.members[i].exp, m.aw).lv);
    return {
      party: {
        ...s.party,
        members,
        bank
      },
      best,
      last: {
        ...sum,
        newBest: sum.dealt > best0.best,
        lvUp
      }
    };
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
[data-rhythm-hub] .mhbh .mhg-plate,[data-rhythm-hub] .mhbh .mhp-tile,.mhbq-home :is(.mhbq-two,.mhbq-ft) .mhg-plate,.mhbq-map-card .mhg-plate,.mhbq-coach-bubble .mhg-plate,[data-event-story^="bq_ch"] [data-story-buttons] button{
  min-height:44px;border:0;border-radius:0;background:none;border-image:var(--旅木) 24 fill / 12px;box-shadow:none;color:#fff3d5
}
[data-rhythm-hub] .mhbh-main .mhbh-go.mhg-plate,.mhbq-home .mhbq-ft .mhg-plate,.mhbq-map .mhbq-map-card .mhg-plate:not(:disabled),[data-event-story^="bq_ch"] [data-story-buttons] button:last-child{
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
[data-rhythm-hub] .mhbh-intro .box,[data-beat-quest-coach] .mhbq-coach-bubble,.mhbq-gate .mhbq-coach-bubble,[data-event-story^="bq_ch"] [data-story-sheet]{
  border:0;border-radius:0;background:none;border-image:var(--旅紙) 24 fill / 12px;color:var(--旅墨);box-shadow:none
}
.mhbq-coach-bubble small,.mhbq-gate .mhbq-gate-box .hint,[data-rhythm-hub] .mhbh-intro .hd b{color:#55412b}
.mhbq-coach-ring{border-color:#e6c888;box-shadow:0 0 0 9999px #181b1680;animation:none}
.mhbq-gate-go{color:#fff3d5;text-shadow:0 2px 2px #28231c}
[data-event-story^="bq_ch"] [data-story-sheet]{padding:12px 14px;box-shadow:none}
[data-event-story^="bq_ch"] [data-story-body]>p{color:#62462e}
[data-event-story^="bq_ch"] [data-story-line-box]{border:0;border-radius:0;border-left:2px solid #8f6741;background:#ede1c5;box-shadow:none!important;color:var(--旅墨)}
[data-event-story^="bq_ch"] [data-story-line-box]>span:last-child{color:var(--旅墨)}
[data-event-story^="bq_ch"] [data-story-line-box]>span:first-child{background:#4d3e2b!important;color:#fff3d5!important;border-radius:1px}
[data-event-story^="bq_ch"] [data-story-cast-member] .text-white,[data-event-story^="bq_ch"] [data-story-speaker]{color:#3f3222}
.mhbq-map .mhbq-map-area{margin-top:0;border:0;border-radius:0}
.mhbq-map .mhbq-map-area .bg{filter:brightness(.91) saturate(.89)}
.mhbq-map[data-beat-quest-map-chapter="1"] .mhbq-map-area .bg{object-position:11% 30%}
.mhbq-wide.mhbq-map[data-beat-quest-map-chapter="1"] .mhbq-map-area .bg{object-position:center 36%}
.mhbq-wide.mhbq-map:is([data-beat-quest-map-chapter="2"],[data-beat-quest-map-chapter="3"]) .mhbq-map-area .bg{object-fit:fill;top:-12%;height:126%}
.mhbq-map .mhbq-map-toolbar{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:3px 16px 0;padding:0 6px;background:#3b382b;min-width:0;min-height:26px}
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
.mhbq-map-toolbar .chs button[aria-pressed="true"]{color:#fff5d9;border-bottom-color:#d8bd82}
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
:is([data-rhythm-hub] .mhbh-mem,.mhbq-home .mhbq-mem) [data-beat-quest-stats] :is(i,em){color:#443326!important}
.mhbq-home .mhbq-mem,.mhbq-home .mhbq-mem :is(b,small,.pos){color:#392e21}
[data-rhythm-hub] .mhbh-go-t small{color:#f7e7c0;opacity:1}
:is([data-rhythm-hub],.mhbq-home,.mhbq-map) .mh-screen-head :is(.mh-button,[data-rhythm-orientation-toggle]){border:0;border-radius:0;background:none;border-image:var(--旅木) 24 fill / 10px;box-shadow:none;color:#fff3d5}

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
@media (max-width:359px){.mhbq .mh-screen-head h2{font-size:17px}.mhbq-boss img.art{max-width:46%;height:80%;right:2%}.mhbq-boss .what li{padding:2px 6px}}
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
const beatQuestFaceSrc = sp => {
  const m = beatQuestMonOf(sp);
  return m ? m.faceIconUrl || m.iconUrl || m.imgUrl || '' : '';
};
const beatQuestMonName = sp => {
  const m = beatQuestMonOf(sp);
  return m ? m.name : sp;
};
const BEAT_QUEST_POS_LABEL = Object.freeze(['左', '中', '右']);
const beatQuestSongOf = boss => typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find(s => s.songId === boss.songId) : null;
const BEAT_HUB_DUNGEON_PIC = 'images/story-bg/xmas_secret_passage.jpg';
const BEAT_HUB_ENDLESS_PIC = 'images/story-bg/xmas_mirror_hall.jpg';
const BEAT_HUB_PANDORA = typeof PANDORA_IMG === 'string' ? PANDORA_IMG : 'images/monsters/pandora.PNG';
const BEAT_HUB_JACK = typeof JACK_POSE_IMG === 'string' ? JACK_POSE_IMG : 'images/enemies/jack-pose.png';
const beatQuestStandSrc = sp => {
  const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  return m ? m.imgUrl || m.iconUrl || m.faceIconUrl || '' : '';
};
const BEAT_QUEST_ART_KEEP = 64;
const BEAT_QUEST_BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const beatQuestArtCache = new Map();
const beatQuestArtDone = new Map();
let beatQuestArtQueue = Promise.resolve();
const beatQuestArtDpr = () => Math.min(2, Math.max(1, typeof window !== 'undefined' && Number(window.devicePixelRatio) || 1));
const beatQuestCanvasUrl = c => new Promise(ok => {
  const drop = () => {
    try {
      c.width = 0;
      c.height = 0;
    } catch (e) {}
  };
  try {
    c.toBlob(b => {
      const u = b && typeof URL !== 'undefined' ? URL.createObjectURL(b) : null;
      drop();
      ok(u);
    }, 'image/png');
  } catch (e) {
    drop();
    ok(null);
  }
});
const beatQuestArtKey = (kind, sp, colors, cssPx, before = false) => `${kind}${before ? ':before' : ''}|${sp}|${Math.max(16, Math.min(kind === 'face' ? 512 : 768, Math.round(cssPx * beatQuestArtDpr())))}|${(Array.isArray(colors) ? colors : []).map(c => c || '').join(',')}`;
const beatQuestBakeArt = (kind, sp, colors, cssPx, before = false) => {
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  if (!mon || !mon.imgUrl || typeof document === 'undefined' || typeof _bakeDyedMonsterCanvasRaw !== 'function') return Promise.resolve(null);
  const beforeSrc = before && kind === 'body' ? beatQuestBeforeSrc(sp) : '';
  if (before && !beforeSrc) return Promise.resolve(null);
  const key = beatQuestArtKey(kind, sp, colors, cssPx, !!beforeSrc);
  const hit = beatQuestArtCache.get(key);
  if (hit) {
    beatQuestArtCache.delete(key);
    beatQuestArtCache.set(key, hit);
    return hit;
  }
  const side = Number(key.split('|')[2]);
  const cs = Array.isArray(colors) ? colors : [];
  const job = async () => {
    if (kind === 'face') {
      const crop = typeof MONSTER_FACE_CROP === 'object' ? MONSTER_FACE_CROP[sp] : null;
      if (!crop) return null;
      const img = await _loadDyeArtImage(mon.imgUrl);
      const w = img ? img.naturalWidth || img.width : 0,
        h = img ? img.naturalHeight || img.height : 0;
      if (!(w > 0 && h > 0)) return null;
      const cw = (crop[2] - crop[0]) * w,
        ch = (crop[3] - crop[1]) * h;
      const px = Math.min(1024, Math.ceil(side * Math.max(w, h) / Math.max(1, Math.min(cw, ch))));
      const full = await _bakeDyedMonsterCanvasRaw({
        baseId: sp,
        src: mon.imgUrl,
        masuColors: cs,
        loadedBase: img
      }, px);
      if (!full) return null;
      const k = px / Math.max(w, h),
        ox = (px - w * k) / 2,
        oy = (px - h * k) / 2;
      const out = document.createElement('canvas');
      out.width = side;
      out.height = side;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(full, ox + crop[0] * w * k, oy + crop[1] * h * k, cw * k, ch * k, 0, 0, side, side);
      }
      try {
        full.width = 0;
        full.height = 0;
      } catch (e) {}
      return ctx ? beatQuestCanvasUrl(out) : null;
    }
    const full = typeof bakeDyedMonsterCanvas === 'function' ? await bakeDyedMonsterCanvas(beforeSrc ? {
      baseId: sp,
      src: beforeSrc,
      masuColors: withMonsterBeforeColors([], cs)
    } : {
      baseId: sp,
      src: mon.imgUrl,
      masuColors: cs
    }, side) : null;
    return full ? beatQuestCanvasUrl(full) : null;
  };
  const p = beatQuestArtQueue.then(job).catch(() => null);
  beatQuestArtQueue = p.then(() => {}, () => {});
  p.then(url => {
    if (beatQuestArtCache.get(key) !== p) return;
    if (url) beatQuestArtDone.set(key, url);else beatQuestArtCache.delete(key);
  });
  beatQuestArtCache.set(key, p);
  while (beatQuestArtCache.size > BEAT_QUEST_ART_KEEP) {
    const old = beatQuestArtCache.keys().next().value;
    const op = beatQuestArtCache.get(old);
    beatQuestArtCache.delete(old);
    beatQuestArtDone.delete(old);
    op.then(u => {
      if (u && typeof URL !== 'undefined') try {
        URL.revokeObjectURL(u);
      } catch (e) {}
    });
  }
  return p;
};
const BEAT_QUEST_BODY_ANCHORS = Object.freeze({
  Tiger: Object.freeze([0.49, 0.50]),
  Ghost: Object.freeze([0.47, 0.50]),
  Kyubi: Object.freeze([0.53, 0.50])
});
const beatQuestBodyArtOffset = (anchor, scale, w, h, iw, ih, mirrored) => {
  if (!(w > 0 && h > 0 && iw > 0 && ih > 0)) return [0, 0];
  const ratio = Math.min(w / iw, h / ih);
  const artW = iw * ratio,
    artH = ih * ratio;
  const x = (0.5 - anchor[0]) * (scale ? scale.scale : 1) - (scale ? scale.tx : 0);
  const y = anchor[1] === 0.5 ? 0 : (0.5 - anchor[1]) * (scale ? scale.scale : 1) - (scale ? scale.ty : 0);
  return [x * artW * (mirrored ? -1 : 1), y * artH];
};
const BeatQuestAnchoredBodyImage = ({
  anchor,
  className,
  src,
  style,
  scale,
  mirrored,
  imgRef,
  dataForm
}) => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    if (imgRef) imgRef.current = ref.current;
  });
  React.useLayoutEffect(() => {
    const img = ref.current;
    const adjust = () => {
      const [x, y] = beatQuestBodyArtOffset(anchor, scale, img.clientWidth, img.clientHeight, img.naturalWidth, img.naturalHeight, mirrored);
      const next = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      if (img.style.translate !== next) img.style.translate = next;
    };
    adjust();
    img.addEventListener('load', adjust);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(adjust) : null;
    if (ro) ro.observe(img);else window.addEventListener('resize', adjust);
    return () => {
      img.removeEventListener('load', adjust);
      if (ro) ro.disconnect();else window.removeEventListener('resize', adjust);
    };
  }, [anchor, src, scale, mirrored]);
  return React.createElement("img", {
    ref: ref,
    "data-form": dataForm,
    className: className,
    src: src,
    alt: "",
    draggable: false,
    style: style
  });
};
const beatQuestMooArtStyle = (ratio, w, h, top = 0, bottom = 0) => {
  const k = ratio / (h - top - bottom);
  return Object.freeze({
    width: `${59 * w * k}%`,
    maxWidth: '100%',
    height: 'auto',
    maxHeight: `${90 * h * k}%`,
    top: 'auto',
    marginInline: 'auto',
    objectPosition: 'center bottom',
    translate: bottom ? `0 ${100 * bottom / h}%` : undefined
  });
};
const BEAT_QUEST_MOO_ART = Object.freeze({
  BqMoo: beatQuestMooArtStyle(1, 1536, 971, 27, 26),
  BqAwakeMoo: beatQuestMooArtStyle(1.10, 1024, 718),
  BqFadingMoo: beatQuestMooArtStyle(0.82, 1254, 1254, 8)
});
const BeatQuestBodyImage = ({
  sp,
  className,
  src,
  style,
  baked = false,
  mirrored = false,
  imgRef = null,
  dataForm
}) => {
  const anchor = Object.prototype.hasOwnProperty.call(BEAT_QUEST_BODY_ANCHORS, sp) ? BEAT_QUEST_BODY_ANCHORS[sp] : null;
  if (!anchor) {
    const moo = Object.prototype.hasOwnProperty.call(BEAT_QUEST_MOO_ART, sp) ? BEAT_QUEST_MOO_ART[sp] : null;
    return React.createElement("img", {
      ref: imgRef,
      "data-form": dataForm,
      className: className,
      src: src,
      alt: "",
      draggable: false,
      style: moo ? {
        ...style,
        ...moo
      } : style
    });
  }
  const scale = baked && typeof monsterArtScaleOf === 'function' ? monsterArtScaleOf(sp, beatQuestStandSrc(sp), 'object-contain', null) : null;
  return React.createElement(BeatQuestAnchoredBodyImage, {
    anchor: anchor,
    className: className,
    src: src,
    style: style,
    scale: scale,
    mirrored: mirrored,
    imgRef: imgRef,
    dataForm: dataForm
  });
};
const beatQuestBeforeSrc = sp => typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(sp) && typeof monsterBeforeArtUrl === 'function' ? monsterBeforeArtUrl(sp) : '';
const BEAT_QUEST_BEFORE_COLORS_TTL = 30000;
let beatQuestBeforeColorsJob = null;
const beatQuestBeforeColorsLoad = () => {
  const now = Date.now();
  if (beatQuestBeforeColorsJob && now - beatQuestBeforeColorsJob.at < BEAT_QUEST_BEFORE_COLORS_TTL) return beatQuestBeforeColorsJob.p;
  const p = (typeof storeGet === 'function' ? Promise.resolve(storeGet('mh_masu_mons', null)) : Promise.resolve(null)).then(list => {
    const map = new Map();
    for (const x of Array.isArray(list) ? list : []) {
      if (!x || typeof x.id !== 'string' || !beatQuestBeforeSrc(x.baseId) || !Array.isArray(x.colorsBefore)) continue;
      const cs = typeof normalizeMasuColorsBefore === 'function' ? normalizeMasuColorsBefore(x.colorsBefore) : [];
      if (cs.some(Boolean)) map.set(x.id, cs);
    }
    return map;
  }).catch(() => new Map());
  beatQuestBeforeColorsJob = {
    at: now,
    p
  };
  return p;
};
const useBeatQuestBeforeColors = (m, on) => {
  const own = on && m && Array.isArray(m.colors) && Array.isArray(m.colors.colorsBefore) ? m.colors.colorsBefore : null;
  const from = on && !own && m && typeof m.from === 'string' ? m.from : '';
  const [got, setGot] = React.useState(null);
  React.useEffect(() => {
    if (!from) return undefined;
    let alive = true;
    beatQuestBeforeColorsLoad().then(map => {
      if (alive) setGot({
        from,
        colors: map.get(from) || []
      });
    });
    return () => {
      alive = false;
    };
  }, [from]);
  if (!on) return null;
  if (own) return typeof normalizeMasuColorsBefore === 'function' ? normalizeMasuColorsBefore(own) : [];
  if (!from) return [];
  return got && got.from === from ? got.colors : undefined;
};
const beatQuestFormFlash = img => {
  if (!img || typeof img.animate !== 'function') return;
  try {
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  } catch (e) {}
  try {
    img.animate([{
      filter: 'brightness(2.4) saturate(0.4)'
    }, {
      filter: 'brightness(1) saturate(1)'
    }], {
      duration: 320,
      easing: 'ease-out'
    });
  } catch (e) {}
};
const BeatQuestBakedArt = ({
  kind,
  m,
  size,
  className,
  style,
  centered,
  mirrored,
  form = null,
  formFlash = false
}) => {
  const sp = m ? m.sp : '';
  const before = kind === 'body' && form === 'before' && !!beatQuestBeforeSrc(sp);
  const beforeColors = useBeatQuestBeforeColors(m, before);
  const colors = before ? beforeColors || [] : m && Array.isArray(m.colors) ? m.colors : [];
  const key = beatQuestArtKey(kind, sp, colors, size, before);
  const waiting = before && beforeColors === undefined;
  const [got, setGot] = React.useState(() => ({
    key,
    url: beatQuestArtDone.get(key)
  }));
  React.useEffect(() => {
    if (waiting) return undefined;
    let alive = true;
    if (beatQuestArtDone.has(key)) {
      setGot({
        key,
        url: beatQuestArtDone.get(key)
      });
      return undefined;
    }
    beatQuestBakeArt(kind, sp, colors, size, before).then(url => {
      if (alive) setGot({
        key,
        url: url || null
      });
    });
    return () => {
      alive = false;
    };
  }, [key, waiting]);
  const dyed = waiting || colors.some(Boolean);
  const url = got.key === key ? got.url : beatQuestArtDone.get(key);
  const fallback = url === null || !dyed ? kind === 'face' ? beatQuestFaceSrc(sp) : before ? beatQuestBeforeSrc(sp) : beatQuestStandSrc(sp) : '';
  const src = url || fallback;
  const imgRef = React.useRef(null);
  const flashed = React.useRef('');
  const formKey = `${sp}|${before ? 'before' : 'after'}`;
  React.useEffect(() => {
    if (!formFlash || !src || flashed.current === formKey) return;
    flashed.current = formKey;
    beatQuestFormFlash(imgRef.current);
  }, [formFlash, formKey, !!src]);
  const formAttr = kind === 'body' && beatQuestBeforeSrc(sp) && form ? before ? 'before' : 'after' : undefined;
  if (kind === 'body' && centered && src) return React.createElement(BeatQuestBodyImage, {
    sp: sp,
    src: src,
    className: className,
    style: style,
    baked: !!url,
    mirrored: mirrored,
    imgRef: imgRef,
    dataForm: formAttr
  });
  return React.createElement("img", {
    ref: imgRef,
    "data-form": formAttr,
    className: className,
    src: src || BEAT_QUEST_BLANK_IMG,
    alt: "",
    draggable: false,
    style: style
  });
};
const BeatQuestFace = ({
  m,
  size = 44,
  className,
  style
}) => React.createElement(BeatQuestBakedArt, {
  kind: "face",
  m: m,
  size: size,
  className: className,
  style: style
});
const BeatQuestBody = ({
  m,
  size = 240,
  className,
  style,
  centered = true,
  mirrored = false,
  form = null,
  formFlash = false
}) => React.createElement(BeatQuestBakedArt, {
  kind: "body",
  m: m,
  size: size,
  className: className,
  style: style,
  centered: centered,
  mirrored: mirrored,
  form: form,
  formFlash: formFlash
});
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
.mhbh-mem.mid{z-index:1}
.mhbh-mem.mid .art{width:185%;height:calc(92% - 74px)}
.mhbh-mem .sh{position:absolute;left:10%;right:10%;bottom:70px;height:16px;border-radius:50%;opacity:.7;box-shadow:inset 0 0 0 2px rgba(255,255,255,.7)}
.mhbh-mem .plate{position:absolute;left:0;right:0;bottom:0;height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:12px;border:1px solid #4b5a8c;background:#141a36;box-shadow:0 3px 0 #070a1a}
.mhbh-mem .plate b{max-width:100%;padding:0 4px;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbh-mem .plate small{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:700;line-height:1.3;color:#cbd5e1;white-space:nowrap;font-variant-numeric:tabular-nums}
.mhbh-mem .plate small i{width:8px;height:8px;border-radius:999px}
.mhbh-go.mhg-plate{width:100%;min-height:52px;font-size:16px}
.mhbh-go .in{display:inline-flex;align-items:center;gap:12px}
.mhbh-main{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:8px}
.mhbh-main .mhbh-go.mhg-plate{min-height:56px}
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
const BEAT_HUB_EQ = Object.freeze([40, 72, 55, 92, 36, 66, 82, 46, 76, 52, 88, 60, 38, 74, 58, 90, 44, 68]);
const BeatEq = ({
  n = 18
}) => React.createElement("span", {
  className: "mhbh-eq",
  "aria-hidden": "true"
}, BEAT_HUB_EQ.slice(0, n).map((h, i) => React.createElement("i", {
  key: i,
  style: {
    height: `${h}%`,
    animationDelay: `${-(i * 370 % 900)}ms`
  }
})));
const BEAT_HUB_WAVE = Object.freeze([6, 12, 20, 10, 16, 22, 8, 14, 18, 6, 12]);
const BeatWave = () => React.createElement("svg", {
  className: "wv",
  viewBox: "0 0 54 22",
  "aria-hidden": "true"
}, BEAT_HUB_WAVE.map((h, i) => React.createElement("rect", {
  key: i,
  x: i * 5,
  y: 11 - h / 2,
  width: "3",
  height: h,
  rx: "1.5"
})));
const BEAT_HUB_NOTES = Object.freeze([[0, 0], [3, -500], [5, -1000], [2, -1500], [4, -2100], [1, -1800]]);
const BeatStageBackdrop = ({
  colors
}) => React.createElement("span", {
  className: "mhbh-bd",
  "aria-hidden": "true"
}, React.createElement("i", {
  className: "beam b1"
}), React.createElement("i", {
  className: "beam b2"
}), React.createElement(BeatEq, null), React.createElement("span", {
  className: "hw"
}, React.createElement("svg", {
  viewBox: "0 0 100 100",
  preserveAspectRatio: "none"
}, colors.map((c, i) => React.createElement("polygon", {
  key: i,
  points: `${i * 100 / 3},100 ${(i + 1) * 100 / 3},100 ${38 + (i + 1) * 8},0 ${38 + i * 8},0`,
  fill: c,
  fillOpacity: ".42"
})), [0, 1, 2, 3, 4, 5, 6].map(k => React.createElement("line", {
  key: k,
  x1: k * 100 / 6,
  y1: "100",
  x2: 38 + k * 4,
  y2: "0",
  stroke: "#fff",
  strokeOpacity: k % 2 ? 0.22 : 0.75,
  strokeWidth: k % 6 ? 1 : 2,
  vectorEffect: "non-scaling-stroke"
}))), React.createElement("span", {
  className: "fade"
}), BEAT_HUB_NOTES.map(([lane, d], i) => React.createElement("span", {
  key: i,
  className: "nl",
  style: {
    animationDelay: `${d}ms`,
    '--k': i
  }
}, React.createElement("i", {
  style: {
    left: `${lane * 100 / 6}%`
  }
}))), React.createElement("span", {
  className: "jl"
})));
const beatQuestPartyColors = party => party.members.map(m => BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el].color);
const BeatQuestTravelLanes = ({
  colors
}) => React.createElement("svg", {
  className: "camp-lanes",
  viewBox: "0 0 100 100",
  preserveAspectRatio: "none",
  "aria-hidden": "true"
}, colors.map((c, i) => React.createElement("polygon", {
  key: i,
  points: `${2 + i * 32},100 ${2 + (i + 1) * 32},100 ${36 + (i + 1) * 9},0 ${36 + i * 9},0`,
  fill: c,
  fillOpacity: ".31"
})), [0, 1, 2, 3].map(k => React.createElement("line", {
  className: "edge",
  key: k,
  x1: 2 + k * 32,
  y1: "100",
  x2: 36 + k * 9,
  y2: "0"
})), React.createElement("g", {
  className: "note"
}, [[35, 35, 4], [61, 22, 4], [66, 42, 5], [20, 67, 6], [74, 66, 7]].map(([x, y, n]) => React.createElement("line", {
  key: x,
  x1: x,
  y1: y,
  x2: x + n,
  y2: y
}))), React.createElement("line", {
  className: "judge",
  x1: "4",
  y1: "94",
  x2: "96",
  y2: "94"
}));
const RhythmBeatHubTile = ({
  onHub
}) => {
  const q = useBeatQuestStore();
  return React.createElement("button", {
    "data-rhythm-mode-hub": true,
    type: "button",
    onClick: onHub,
    className: "mhms-card mhms-in mhbh-band"
  }, React.createElement("style", null, BEAT_HUB_CSS), React.createElement(BeatStageBackdrop, {
    colors: beatQuestPartyColors(q.party)
  }), React.createElement("span", {
    className: "mons",
    "aria-hidden": "true"
  }, q.party.members.map((m, i) => React.createElement(BeatQuestBodyImage, {
    key: i,
    sp: m.sp,
    src: beatQuestStandSrc(m.sp)
  }))), React.createElement("span", {
    className: "frame",
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "txt"
  }, React.createElement("img", {
    className: "logo",
    src: BEAT_QUEST_LOGO_ART,
    alt: "ビートクエスト",
    draggable: false
  }), React.createElement("small", null, beatQuestTrialOn() ? React.createElement("span", {
    className: "new trial",
    "data-beat-quest-trial-badge": true
  }, "体験版") : React.createElement("span", {
    className: "new"
  }, "NEW"), "ノーツで戦う")));
};
const beatQuestPartySwap = (s, slot, pick) => {
  const p = typeof pick === 'string' ? {
    sp: pick
  } : {
    ...pick
  };
  const members = s.party.members.map(m => ({
    ...m
  }));
  const bank = {
    ...s.party.bank
  };
  members.forEach(m => {
    const k = beatQuestMemberKey(m);
    bank[k] = Math.max(bank[k] || 0, m.exp);
  });
  const key = beatQuestMemberKey(p);
  const other = members.findIndex((m, i) => i !== slot && beatQuestMemberKey(m) === key);
  if (other >= 0) members[other] = {
    ...members[slot]
  };
  const {
    exp: _e,
    ...look
  } = p;
  members[slot] = {
    ...look,
    exp: bank[key] || 0
  };
  return beatQuestNormalizeParty({
    ...s.party,
    members,
    bank
  });
};
const BEAT_QUEST_TAVERN_MAX = 100;
const beatQuestTavernOpen = (story, starter) => !!starter && !beatQuestStarterLocked(starter) && story?.cleared?.includes(3) === true;
const beatQuestTavernKeyOk = k => typeof k === 'string' && (Object.hasOwn(BEAT_QUEST_SPECIES, k) || k.startsWith('m:') && BEAT_QUEST_FROM_RE.test(k.slice(2)));
const beatQuestTavernCopy = x => {
  if (!x || typeof x.sp !== 'string' || beatQuestSpeciesOf(x.sp)?.id !== x.sp) return null;
  const from = x.from;
  if (from !== undefined && (typeof from !== 'string' || !BEAT_QUEST_FROM_RE.test(from))) return null;
  if (!from && !Object.hasOwn(BEAT_QUEST_SPECIES, x.sp)) return null;
  const name = beatQuestLookName(x.name);
  const colors = Array.isArray(x.colors) ? x.colors.slice(0, 8).map(c => typeof c === 'string' && c.length <= 32 ? c : null) : [];
  return {
    sp: x.sp,
    ...(from ? {
      from
    } : {}),
    ...(name ? {
      name
    } : {}),
    ...(colors.length ? {
      colors
    } : {})
  };
};
const beatQuestTavernParse = raw => {
  if (raw == null) return null;
  if (raw.v !== 1 || !Array.isArray(raw.members) || Object.keys(raw).some(k => !['v', 'members'].includes(k))) throw Error('酒場の控えが読めません');
  const ids = new Set();
  for (const x of raw.members) {
    const m = beatQuestTavernCopy(x),
      k = m && beatQuestMemberKey(m);
    if (!m || ids.has(k) || Object.keys(x).some(f => !['sp', 'from', 'name', 'colors'].includes(f)) || x.name !== undefined && (typeof x.name !== 'string' || x.name !== beatQuestLookName(x.name)) || x.colors !== undefined && (!Array.isArray(x.colors) || x.colors.length > 8 || x.colors.some(c => c !== null && (typeof c !== 'string' || c.length > 32)))) throw Error('酒場の控えが読めません');
    ids.add(k);
  }
  return raw;
};
const beatQuestTavernOwned = list => {
  const rows = Array.isArray(list) ? list : [],
    counts = new Map();
  for (const x of rows) if (x && typeof x.id === 'string') counts.set(x.id, (counts.get(x.id) || 0) + 1);
  return rows.filter(x => x && counts.get(x.id) === 1 && typeof x.id === 'string' && BEAT_QUEST_FROM_RE.test(x.id) && typeof x.baseId === 'string' && beatQuestSpeciesOf(x.baseId)?.id === x.baseId && beatQuestTechsOf(x.baseId).length >= 4).sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)).map(x => beatQuestTavernCopy({
    sp: x.baseId,
    from: x.id,
    name: x.name,
    colors: typeof getMasuColors === 'function' ? getMasuColors(x) : []
  })).filter(Boolean);
};
const beatQuestTavernPool = (s, owned) => {
  const known = new Map(),
    portraits = new Map(),
    owns = new Map(owned.map(m => [beatQuestMemberKey(m), m]));
  const note = m => {
    const snap = beatQuestTavernCopy(m);
    if (snap) {
      const k = beatQuestMemberKey(snap);
      known.set(k, true);
      portraits.set(k, snap);
    }
  };
  (s.tavern?.members || []).forEach(note);
  if (s.starter) [s.starter.pick, ...s.starter.joined].forEach(sp => {
    if (!portraits.has(sp)) note({
      sp
    });
  });
  for (const map of [s.party.bank, s.party.techs, s.party.look, s.party.awake, s.loadout, s.wield, s.wsub, s.storyEquipRaw?.members, typeof beatQuestWornLoadout === 'function' ? beatQuestWornLoadout(s) : {}]) {
    for (const k of Object.keys(map || {})) if (beatQuestTavernKeyOk(k)) {
      known.set(k, true);
      if (!portraits.has(k)) {
        const m = k.startsWith('m:') ? owns.get(k) : {
          sp: k
        };
        if (m) note(m);
      }
    }
  }
  s.party.members.forEach(note);
  const active = new Set(s.party.members.map(beatQuestMemberKey)),
    knownCount = known.size - active.size;
  function dressed(m) {
    const k = beatQuestMemberKey(m),
      look = s.party.look?.[k],
      exp = s.party.members.find(x => beatQuestMemberKey(x) === k)?.exp ?? s.party.bank?.[k] ?? 0;
    return {
      ...m,
      ...(look?.name ? {
        name: look.name
      } : {}),
      ...(Array.isArray(look?.colors) ? {
        colors: look.colors
      } : {}),
      exp
    };
  }
  return {
    known,
    portraits,
    owns,
    active,
    knownCount,
    unknownCount: known.size - portraits.size,
    dressed
  };
};
const beatQuestTavernMove = (s, story, owned, slot, key, expected, forcedWeapon = null) => {
  if (s.tavernBroken || !beatQuestTavernOpen(story, s.starter) || !Number.isInteger(slot) || !s.party.members[slot] || beatQuestMemberKey(s.party.members[slot]) !== expected || !beatQuestTavernKeyOk(key)) return null;
  const pool = beatQuestTavernPool(s, owned);
  const target = pool.portraits.get(key) || pool.owns.get(key);
  if (!target || key === expected || !pool.known.has(key) && pool.knownCount >= BEAT_QUEST_TAVERN_MAX) return null;
  const patch = {
    party: beatQuestPartySwap(s, slot, pool.dressed(target))
  };
  if (forcedWeapon) {
    const {
        uid,
        sp
      } = forcedWeapon,
      run = s.battle?.run;
    if (!s.wok || s.party.members.some(m => m.sp === sp) || sp !== target.sp || !run?.tryIn?.some(x => x.uid === uid && x.sp === sp && run.got?.includes(x.id)) || !s.weapons?.items?.some(w => w.uid === uid && w.sp === sp)) return null;
    const wield = beatQuestWieldPatch({
      ...s,
      party: patch.party
    }, beatQuestWieldApply(s.wield, s.wsub, key, uid));
    if (!wield) return null;
    Object.assign(patch, wield);
  }
  const old = new Set((s.tavern?.members || []).map(beatQuestMemberKey));
  const added = [...pool.portraits.values(), target].filter(m => {
    const k = beatQuestMemberKey(m);
    if (old.has(k)) return false;
    old.add(k);
    return true;
  });
  if (added.length) patch.tavern = {
    v: 1,
    members: [...(s.tavern?.members || []), ...added.map(beatQuestTavernCopy)]
  };
  return patch;
};
const beatQuestTavernReadOwned = async () => beatQuestTavernOwned(await storeGet('mh_masu_mons', null));
const beatQuestTavernSame = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a),
    kb = Object.keys(b);
  return ka.length === kb.length && ka.every(k => Object.hasOwn(b, k) && beatQuestTavernSame(a[k], b[k]));
};
const beatQuestTavernPartyReadable = raw => {
  if (!raw || !Array.isArray(raw.members) || raw.members.length !== 3 || Object.keys(raw).some(k => !['members', 'bank', 'techs', 'awake', 'look'].includes(k))) return false;
  if (raw.members.some(m => !beatQuestTavernCopy(m) || !Number.isSafeInteger(m.exp) || m.exp < 0 || Object.keys(m).some(k => !['sp', 'from', 'exp', 'name', 'colors', 'aw'].includes(k)))) return false;
  if (new Set(raw.members.map(beatQuestMemberKey)).size !== 3) return false;
  for (const m of raw.members) {
    if (m.name !== undefined && (typeof m.name !== 'string' || m.name !== beatQuestLookName(m.name))) return false;
    if (m.colors !== undefined && (!Array.isArray(m.colors) || m.colors.length > 8 || m.colors.some(c => c !== null && (typeof c !== 'string' || c.length > 32)))) return false;
    if (!m.from && m.colors?.some(Boolean) && !Array.isArray(raw.look?.[beatQuestMemberKey(m)]?.colors)) return false;
    if (m.aw !== undefined && (!Number.isInteger(m.aw) || m.aw < 0 || m.aw > 2 || m.aw !== (raw.awake?.[beatQuestMemberKey(m)] || 0))) return false;
  }
  const q = beatQuestNormalizeParty(raw);
  for (const k of ['bank', 'techs', 'look', 'awake']) if (raw[k] && (typeof raw[k] !== 'object' || Array.isArray(raw[k]) || Object.keys(raw[k]).some(id => !beatQuestTavernSame(q[k]?.[id], raw[k][id]) && !(k === 'bank' && raw[k][id] === 0 && !q.bank[id])))) return false;
  return true;
};
const beatQuestTavernChoose = async (slot, key, expected, weapon = null) => {
  try {
    return await BEAT_QUEST_STORE.update(async (s, raw) => {
      const [story, owned] = await Promise.all([beatQuestStoryLoad(), beatQuestTavernReadOwned()]);
      const party = raw[BEAT_QUEST_PARTY_KEY],
        ledger = beatQuestTavernParse(raw[BEAT_QUEST_TAVERN_KEY]);
      if (!beatQuestTavernPartyReadable(party) || !beatQuestTavernSame(s.party, beatQuestNormalizeParty(party)) || !beatQuestTavernSame(s.tavern, ledger)) return null;
      if (weapon && (!beatQuestTavernSame(s.wield, raw[BEAT_QUEST_WIELD_KEY] ?? {}) || !beatQuestTavernSame(s.wsub, raw[BEAT_QUEST_WIELD_SUB_KEY] ?? {}))) return null;
      return beatQuestTavernMove(s, story, owned, slot, key, expected, weapon);
    }, {
      tavern: true
    });
  } catch (_) {
    return false;
  }
};
const useBeatQuestTavern = open => {
  const [ctx, setCtx] = React.useState({
    story: null,
    owned: []
  });
  React.useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    const read = () => Promise.all([beatQuestStoryLoad().catch(() => null), beatQuestTavernReadOwned().catch(() => [])]).then(([story, owned]) => {
      if (alive) setCtx({
        story,
        owned
      });
    });
    void read();
    window.addEventListener('mh-beat-quest-story', read);
    return () => {
      alive = false;
      window.removeEventListener('mh-beat-quest-story', read);
    };
  }, [open]);
  return ctx;
};
const BeatQuestMemberArt = ({
  m,
  color
}) => React.createElement("span", {
  className: "mhbq-art",
  style: {
    borderColor: color
  }
}, React.createElement(BeatQuestFace, {
  m: m,
  size: 44
}));
const BEAT_QUEST_STAT_ROW_STYLE = Object.freeze({
  display: 'grid',
  gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
  columnGap: 4,
  rowGap: 1,
  width: '100%',
  maxWidth: 120,
  textAlign: 'center',
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums'
});
const BEAT_QUEST_STAT_KEY_STYLE = Object.freeze({
  display: 'block',
  fontStyle: 'normal',
  fontSize: 10,
  fontWeight: 700,
  lineHeight: 1.2,
  color: '#94a3b8'
});
const BEAT_QUEST_STAT_NUM_STYLE = Object.freeze({
  display: 'block',
  fontSize: 11,
  fontStyle: 'normal',
  fontWeight: 900,
  lineHeight: 1.3,
  color: '#e2e8f0'
});
const beatQuestStatsAtLv = (spId, lv) => {
  const sp = beatQuestSpeciesOf(spId) || BEAT_QUEST_SPECIES.Mocchi;
  return beatQuestStatsAt(sp.id, lv);
};
const BeatQuestStatRow = ({
  s
}) => React.createElement("span", {
  "data-beat-quest-stats": true,
  style: BEAT_QUEST_STAT_ROW_STYLE
}, React.createElement("span", null, React.createElement("i", {
  style: BEAT_QUEST_STAT_KEY_STYLE
}, "攻撃"), React.createElement("em", {
  style: BEAT_QUEST_STAT_NUM_STYLE
}, s.atk)), React.createElement("span", {
  "data-beat-quest-def": true
}, React.createElement("i", {
  style: BEAT_QUEST_STAT_KEY_STYLE
}, "防御"), React.createElement("em", {
  style: BEAT_QUEST_STAT_NUM_STYLE
}, s.def)), React.createElement("span", null, React.createElement("i", {
  style: BEAT_QUEST_STAT_KEY_STYLE
}, "ライフ"), React.createElement("em", {
  style: BEAT_QUEST_STAT_NUM_STYLE
}, s.hp)), React.createElement("span", {
  "data-beat-quest-spd": true
}, React.createElement("i", {
  style: BEAT_QUEST_STAT_KEY_STYLE
}, "素早さ"), React.createElement("em", {
  style: BEAT_QUEST_STAT_NUM_STYLE
}, s.spd)));
const beatQuestPickElItems = () => [{
  id: 'all',
  label: '全部'
}, ...BEAT_QUEST_ELEMENT_ORDER.map(id => ({
  id,
  label: React.createElement(BeatQuestElementIcon, {
    el: id,
    size: 22
  }),
  attrs: {
    'data-beat-quest-pick-el-item': id
  }
}))];
const BeatQuestTavernList = ({
  st,
  ctx,
  slot,
  onSlot,
  weapon = null,
  onDone
}) => {
  const pool = beatQuestTavernPool(st, ctx.owned);
  const [tab, setTab] = React.useState(() => weapon && ![...pool.portraits.values()].some(m => m.sp === weapon.sp && !pool.active.has(beatQuestMemberKey(m))) ? 'main' : 'bench'),
    [needle, setNeedle] = React.useState(''),
    [el, setEl] = React.useState('all'),
    [order, setOrder] = React.useState('name'),
    [page, setPage] = React.useState(0),
    [detail, setDetail] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState('');
  const titleOf = m => m.name || beatQuestMonName(m.sp);
  const bench = [...pool.portraits.values()].filter(m => !pool.active.has(beatQuestMemberKey(m)));
  const applicants = ctx.owned.filter(m => !pool.known.has(beatQuestMemberKey(m)));
  const roster = (tab === 'bench' ? bench : tab === 'party' ? st.party.members : applicants).map(pool.dressed).filter(m => (!weapon || m.sp === weapon.sp) && (el === 'all' || beatQuestElOf(m.sp) === el) && (titleOf(m) + ' ' + beatQuestMonName(m.sp)).includes(needle.trim()));
  const level = m => beatQuestLevelOf(m.exp || 0, beatQuestAwakeOf(st.party, beatQuestMemberKey(m))).lv;
  roster.sort((a, b) => (order === 'lv' ? level(b) - level(a) : 0) || titleOf(a).localeCompare(titleOf(b), 'ja') || beatQuestMemberKey(a).localeCompare(beatQuestMemberKey(b)));
  const pages = Math.max(1, Math.ceil(roster.length / 12)),
    at = Math.min(page, pages - 1);
  const chosen0 = pool.portraits.get(detail) || pool.owns.get(detail),
    chosen = chosen0 && pool.dressed(chosen0);
  const reset = () => {
    setPage(0);
    setDetail('');
    setError('');
  };
  const chooseSlot = i => {
    onSlot(i);
    setError('');
  };
  const now = st.party.members[slot],
    expected = beatQuestMemberKey(now);
  const deny = !!chosen && (detail === expected || !pool.known.has(detail) && pool.knownCount >= BEAT_QUEST_TAVERN_MAX);
  const equip = beatQuestEquipOf(st, true);
  const f = chosen && beatQuestMemberEquipFx(equip, detail, chosen.sp, level(chosen));
  const techniques = chosen && beatQuestLoadout(chosen.sp, level(chosen), st.party.techs?.[detail], beatQuestMemberWeaponTechs(equip, detail, chosen.sp, level(chosen))).map(t => t.name);
  const legacy = equip.common?.loadout?.quest?.[detail] || equip.loadout?.[detail] || {},
    storyRow = equip.storyEquip?.members?.[detail];
  const armor = equip.storyEquip ? {
      weapon: legacy.weapon,
      armor: storyRow?.armor,
      ...Object.fromEntries((storyRow?.acc || []).map((u, i) => ['acc' + i, u]))
    } : legacy,
    bag = equip.common?.gear || equip.gear;
  const gearNames = chosen ? [f.wpn && beatQuestWeaponTierName(f.wpn), ...f.subs.map(x => beatQuestWeaponTierName(x.w)), ...Object.entries(armor).filter(([k]) => !(k === 'weapon' && f.wpn)).map(([, u]) => {
    const it = bag?.items?.find(x => x.uid === u);
    return it && (it.from === 'dungeon' ? beatGearBaseOf(it)?.name : beatQuestItemName(it));
  })].filter(Boolean) : [];
  const submit = async () => {
    if (!chosen || deny || busy) return;
    setBusy(true);
    const ok = await beatQuestTavernChoose(slot, detail, expected, weapon);
    setBusy(false);
    if (ok) onDone(chosen);else setError('入れ替えられませんでした。名簿と今の編成を確かめてください。');
  };
  const header = React.createElement("div", {
    className: "mhbq-tv-lanes",
    "aria-label": "編成中"
  }, st.party.members.map((m, i) => React.createElement("button", {
    key: beatQuestMemberKey(m),
    type: "button",
    "aria-pressed": slot === i,
    onClick: () => chooseSlot(i)
  }, React.createElement(BeatQuestFace, {
    m: m,
    size: 36
  }), React.createElement("span", null, titleOf(m)))));
  return React.createElement("div", {
    "data-beat-quest-pick": true,
    className: "mhbq-tv",
    "data-tavern-view": chosen ? 'detail' : 'list'
  }, React.createElement("style", null, `
      .mhbq-tv{color:var(--bqs-ink,#38271d);display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0}.mhbq-tv *{box-sizing:border-box}
      .mhbq-tv button,.mhbq-tv input,.mhbq-tv select{min-height:44px;font:inherit;color:#fff1d0;background:#3f372a;border:1px solid #8a7859;border-radius:4px;min-width:0}
      .mhbq-tv button[aria-pressed=true]{outline:2px solid #cfa35d;outline-offset:-2px}.mhbq-tv button:disabled{opacity:.56}
      .mhbq-tv-lanes,.mhbq-tv-tabs,.mhbq-tv-tools,.mhbq-tv-page{display:flex;gap:4px}.mhbq-tv-lanes button,.mhbq-tv-tabs button,.mhbq-tv-tools>*{flex:1 1 0;min-width:0}
      .mhbq-tv-lanes img{display:block;width:36px;height:36px;object-fit:contain;margin:0 auto}.mhbq-tv-results img{width:34px;height:34px;object-fit:contain}.mhbq-tv-detail img{width:54px;height:54px;object-fit:contain}.mhbq-tv-lanes span,.mhbq-tv-results b,.mhbq-tv-results small{display:block;overflow-wrap:anywhere;font-size:12px}.mhbq-tv-tabs button{font-size:12px}.mhbq-tv [data-beat-quest-tavern-confirm]{border:0;border-image:var(--bqs-green) 32 fill / 16px / 0 stretch}.mhbq-tv-tools :is(input,select){font-size:13px}.mhbq-tv-detail{font-size:15px}
      .mhbq-tv-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.mhbq-tv-results button{border:0;border-radius:0;border-bottom:1px solid var(--bqs-line);background:transparent;color:var(--bqs-ink);display:grid;grid-template-columns:36px minmax(0,1fr);align-items:center;text-align:left;gap:5px}.mhbq-tv p{margin:0;overflow-wrap:anywhere}.mhbq-tv-page{align-items:center;justify-content:center}.mhbq-tv-page button{padding:0 12px}.mhbq-tv-detail{display:grid;grid-template-columns:56px 1fr;align-items:center;gap:8px}
    `), header, st.tavernBroken ? React.createElement("p", {
    role: "status"
  }, "酒場の記録を読み込めませんでした。仲間は入れ替えていません。") : chosen ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhbq-tv-detail"
  }, React.createElement(BeatQuestFace, {
    m: chosen,
    size: 54
  }), React.createElement("b", null, titleOf(chosen), "\u3000Lv.", level(chosen))), React.createElement("p", null, "技：", techniques.join('・') || 'なし'), React.createElement("p", null, "装備：", gearNames.join('・') || 'なし'), React.createElement("p", null, pool.known.has(detail) ? '入れ替える相手を上から選んでください。' : `本編の強さは引き継ぎません。Lv.1からの仲間です。`), deny && detail !== expected ? React.createElement("p", null, "控えが100体です。登録済みの仲間は入れ替えられます。") : null, React.createElement("button", {
    type: "button",
    "data-beat-quest-tavern-confirm": true,
    disabled: busy || deny,
    onClick: submit
  }, titleOf(now), "と入れ替える"), React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: () => setDetail('')
  }, "名簿へ")) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhbq-tv-tabs"
  }, [['bench', '控え ' + pool.knownCount + '/100'], ['main', '本編のマスモン'], ...(!weapon ? [['party', '編成中']] : [])].map(([k, v]) => React.createElement("button", {
    key: k,
    type: "button",
    "aria-pressed": tab === k,
    onClick: () => {
      reset();
      setTab(k);
    }
  }, v))), React.createElement("div", {
    className: "mhbq-tv-tools"
  }, React.createElement("input", {
    "aria-label": "名前で探す",
    placeholder: "名前で探す",
    value: needle,
    onChange: e => {
      setPage(0);
      setNeedle(e.target.value);
    }
  }), React.createElement("select", {
    "aria-label": "属性",
    value: el,
    onChange: e => {
      setPage(0);
      setEl(e.target.value);
    }
  }, React.createElement("option", {
    value: "all"
  }, "全属性"), BEAT_QUEST_ELEMENT_ORDER.map(k => React.createElement("option", {
    key: k,
    value: k
  }, BEAT_QUEST_ELEMENTS[k]?.label || k))), React.createElement("select", {
    "aria-label": "並び順",
    value: order,
    onChange: e => {
      setPage(0);
      setOrder(e.target.value);
    }
  }, React.createElement("option", {
    value: "name"
  }, "名前順"), React.createElement("option", {
    value: "lv"
  }, "Lv順"))), React.createElement("div", {
    className: "mhbq-tv-results",
    "data-beat-quest-tavern-list": true
  }, roster.slice(at * 12, (at + 1) * 12).map(m => React.createElement("button", {
    type: "button",
    key: beatQuestMemberKey(m),
    onClick: () => {
      setError('');
      setDetail(beatQuestMemberKey(m));
    }
  }, React.createElement(BeatQuestFace, {
    m: m,
    size: 34
  }), React.createElement("span", null, React.createElement("b", null, titleOf(m)), React.createElement("small", null, "Lv.", level(m)))))), !roster.length ? React.createElement("p", null, tab === 'main' ? '条件に合うマスモンがいません。本編で育てたマスモンをここから仲間にできます。' : '条件に合う仲間はいません。') : null, tab === 'bench' && pool.unknownCount > 0 ? React.createElement("p", null, "元の種族を確認できない控え：", pool.unknownCount, "体。記録は残っています。") : null, pages > 1 ? React.createElement("div", {
    className: "mhbq-tv-page"
  }, React.createElement("button", {
    type: "button",
    disabled: !at,
    onClick: () => setPage(at - 1)
  }, "前へ"), React.createElement("span", null, at + 1, "/", pages), React.createElement("button", {
    type: "button",
    disabled: at + 1 >= pages,
    onClick: () => setPage(at + 1)
  }, "次へ")) : null), error ? React.createElement("p", {
    role: "status"
  }, error) : null);
};
const BeatQuestPickSheet = ({
  slot,
  party,
  st,
  onClose,
  lookOnly = false,
  weapon = null,
  onDone = onClose
}) => {
  const ctx = useBeatQuestTavern(true),
    [lane, setLane] = React.useState(slot);
  const open = !lookOnly && beatQuestTavernOpen(ctx.story, st.starter);
  const cur = party.members[lane],
    curKey = beatQuestMemberKey(cur);
  return React.createElement(ModalSheet, {
    title: weapon ? `${beatQuestMonName(weapon.sp)}を仲間に` : open ? '酒場' : cur.name || beatQuestMonName(cur.sp),
    onClose: onClose,
    dataProps: {
      'data-bq-adventure-sheet': 'pick'
    }
  }, React.createElement("style", null, BEAT_QUEST_ADVENTURE_SHEET_CSS + `
      [data-bq-adventure-sheet="pick"] .mhbq-look-row{display:flex;align-items:center;min-width:0}
      [data-bq-adventure-sheet="pick"] .mhbq-look-row b{flex:1 1 auto;min-width:0;color:#38271d;overflow-wrap:anywhere}
      [data-bq-adventure-sheet="pick"] .mhbq-look-row img{flex:0 0 40px;width:40px;height:40px;object-fit:contain}
      @container bqSheet (min-width:540px) and (max-height:480px){
        [data-bq-adventure-sheet="pick"] .mh-msheet-box:has(.mhbq-tv){max-width:700px}
        [data-bq-adventure-sheet="pick"] .mhbq-tv[data-tavern-view="list"]{grid-template-columns:minmax(190px,.78fr) minmax(0,1.22fr);grid-template-rows:auto auto auto 1fr;align-items:start}
        .mhbq-tv-lanes{grid-column:1;grid-row:1}.mhbq-tv-tabs{grid-column:1;grid-row:2}.mhbq-tv-tools{grid-column:1;grid-row:3;flex-wrap:wrap}.mhbq-tv-tools input{flex:1 0 100%}.mhbq-tv-results{grid-column:2;grid-row:1 / span 4}.mhbq-tv-page,.mhbq-tv[data-tavern-view="list"] p{grid-column:2}
      }`), !weapon && cur ? React.createElement("div", {
    "data-beat-quest-look-row": true,
    className: "mhbq-look-row"
  }, !open ? React.createElement(BeatQuestFace, {
    m: cur,
    size: 44
  }) : null, React.createElement("b", null, cur.name || beatQuestMonName(cur.sp)), ['name', 'dye'].map(k => React.createElement("button", {
    key: k,
    type: "button",
    "data-beat-quest-look-open": k,
    onClick: () => {
      onClose();
      beatQuestLookAsk({
        key: curKey,
        steps: [k]
      });
    }
  }, k === 'name' ? '名前' : '染める'))) : null, open ? React.createElement(BeatQuestTavernList, {
    st: st,
    ctx: ctx,
    slot: lane,
    onSlot: setLane,
    weapon: weapon,
    onDone: onDone
  }) : React.createElement("p", _extends({}, lookOnly ? {} : {
    'data-beat-quest-pick': ''
  }, {
    className: "mhbq-pick-h"
  }), "第3話をクリアすると、酒場で仲間を入れ替えられます。"));
};
const BeatQuestTavernRecoveryScreen = ({
  onBack,
  readState
}) => {
  const [busy, setBusy] = React.useState(false);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-tavern-recovery": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: onBack,
    backLabel: "戻る",
    right: beatQuestTurnButton()
  }), React.createElement("div", {
    style: {
      padding: '20px 16px',
      textAlign: 'center',
      color: '#fff0d0'
    }
  }, React.createElement("p", {
    role: "status"
  }, readState === 'reading' ? '記録を読み込んでいます' : readState === 'failed' ? '冒険の記録を読み込めませんでした。' : '酒場の入れ替えの記録を確認できません。確認できるまで冒険を止めています。'), readState !== 'reading' ? React.createElement(PlateButton, {
    "data-beat-quest-tavern-retry": true,
    disabled: busy,
    onClick: async () => {
      setBusy(true);
      try {
        await BEAT_QUEST_STORE.load();
      } finally {
        setBusy(false);
      }
    }
  }, "記録を読み直す") : null));
};
const RhythmBeatHubScreen = ({
  onBack,
  onQuest,
  onDungeon,
  onEndless
}) => {
  const wide = useBeatQuestWide();
  const st = typeof useRhythmDungeonStore === 'function' ? useRhythmDungeonStore() : null;
  const week = typeof rhythmDungeonWeekKey === 'function' ? rhythmDungeonWeekKey(Date.now()) : beatQuestWeekKey();
  const left = st && typeof rhythmDungeonLeft === 'function' && typeof RHYTHM_DUNGEON_TIER_IDS !== 'undefined' ? RHYTHM_DUNGEON_TIER_IDS.reduce((n, id) => n + rhythmDungeonLeft(st.daily, id), 0) : null;
  const e = st && st.best ? st.best.endless : null;
  const depth = e && e.week === week ? e.weekDepth : 0;
  const tboss = typeof beatQuestTurnWeeklyBoss === 'function' ? beatQuestTurnWeeklyBoss() : null;
  const boss = tboss ? {
    id: tboss.id,
    name: tboss.name,
    songId: tboss.songId,
    img: (ALL_PLAYER_MONSTERS[tboss.sp] || {}).imgUrl || '',
    weak: beatQuestElWeak(beatQuestElOf(tboss.sp))[0] || ''
  } : beatQuestWeeklyBoss();
  const weak = BEAT_QUEST_ELEMENTS[boss.weak];
  const song = beatQuestSongOf(boss);
  const q = useBeatQuestStore(true);
  const [pickSlot, setPickSlot] = React.useState(null);
  const hubLocked = beatQuestStarterLocked(q.starter),
    hubField = new Set(beatQuestFieldParty(q.party, q.starter).members);
  const [story, setStory] = React.useState(undefined);
  React.useEffect(() => {
    let alive = true;
    void beatQuestStoryLoad().then(v => {
      if (alive) setStory(v);
    });
    return () => {
      alive = false;
    };
  }, []);
  const [tut, setTut] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    void beatQuestTutorialLoad().then(v => {
      if (alive) setTut(v);
    });
    return () => {
      alive = false;
    };
  }, []);
  const chAt = story ? beatQuestStoryChapterAt(beatQuestStoryCurrentChapter(story)) : null;
  const nowNo = story && chAt ? chAt.ch.episodes.map(x => chAt.base + x.no).find(no => !story.cleared.includes(no) && beatQuestStoryOpenNo(story, no)) || null : null;
  const nowEp = nowNo ? beatQuestStoryEpisode(nowNo) : null;
  const hubNext = story && chAt && !nowNo && chAt.ch.episodes.every(x => story.cleared.includes(chAt.base + x.no)) ? beatQuestStoryNextClosed(chAt.ch.chapter) : null;
  const go = at => {
    BEAT_QUEST_OPEN_AT.v = at;
    if (at === 'gear' && !beatQuestNoGear()) beatQuestSetBgmScene('gear');
    onQuest();
  };
  const first = beatQuestFirstFlow(story);
  React.useEffect(() => {
    if (!first || q.entryRead !== 'ready' || q.tavernPending) return;
    if (BEAT_QUEST_FIRST_LEFT.v) {
      BEAT_QUEST_FIRST_LEFT.v = false;
      onBack();
    } else go('first');
  }, [first, q.entryRead, q.tavernPending]);
  const hubIntro = !!(story && tut && story.cleared.includes(1) && !story.cleared.includes(3) && !tut.seen.includes('hub-open'));
  const land = beatQuestMapOf(chAt ? chAt.ch.chapter : 1).pic;
  const partyCrest = React.createElement("img", {
    src: "images/ui/beat-quest-hub/hub-party-crest.webp",
    alt: "",
    draggable: false
  });
  const gearCrest = React.createElement("img", {
    src: "images/ui/beat-quest-hub/hub-gear-crest.webp",
    alt: "",
    draggable: false
  });
  const closeIntro = () => {
    void beatQuestTutorialMark('hub-open');
    setTut(t => t ? {
      ...t,
      seen: [...t.seen, 'hub-open']
    } : t);
  };
  if (q.entryRead === 'reading') return React.createElement(BeatQuestTavernRecoveryScreen, {
    onBack: onBack,
    readState: "reading"
  });
  if (q.tavernPending) return React.createElement(BeatQuestTavernRecoveryScreen, {
    onBack: onBack
  });
  if (q.entryRead === 'failed') return React.createElement(BeatQuestTavernRecoveryScreen, {
    onBack: onBack,
    readState: "failed"
  });
  if (story === undefined || first) return React.createElement("div", {
    "data-mh-screen": true,
    "data-rhythm-hub-wait": true,
    className: SCREEN_SHELL_CLASS,
    style: {
      background: '#0b0820'
    }
  });
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-rhythm-hub": true,
    "data-beat-quest-wide": wide ? '1' : '0',
    className: `${SCREEN_SHELL_CLASS}${wide ? ' mhbh-wide' : ''}`
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: onBack,
    backLabel: "戻る",
    right: beatQuestTurnButton()
  }), React.createElement("style", null, BEAT_QUEST_CSS, BEAT_HUB_CSS, BEAT_QUEST_TRAVEL_CSS), React.createElement("div", {
    className: "mhbh overflow-y-auto"
  }, React.createElement("div", {
    "data-rhythm-hub-stage": true,
    className: "mhbh-stage"
  }, React.createElement("img", {
    className: "camp-land",
    src: typeof mhSmallArt === 'function' ? mhSmallArt(land) : land,
    alt: "",
    draggable: false
  }), React.createElement(BeatQuestTravelLanes, {
    colors: beatQuestPartyColors(q.party)
  }), React.createElement("div", {
    className: "mhbh-title"
  }, React.createElement("img", {
    className: "logo",
    src: BEAT_QUEST_LOGO_ART,
    alt: "ビートクエスト",
    draggable: false
  }), beatQuestTrialOn() ? React.createElement("em", {
    className: "trial",
    "data-beat-quest-trial-badge": true
  }, "体験版") : null, React.createElement("small", null, "今週の最大 ", q.best.best.toLocaleString())), React.createElement("button", {
    type: "button",
    "data-rhythm-hub-boss": true,
    className: "mhbh-boss",
    onClick: () => go('boss')
  }, React.createElement("img", {
    src: song && song.artwork || boss.img,
    alt: "",
    draggable: false
  }), React.createElement("span", null, React.createElement("small", null, "今週のボスの曲"), React.createElement("b", null, boss.name), React.createElement("em", null, song ? song.displayName : ''), weak ? React.createElement("i", {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      background: '#1e1a36',
      color: '#e2e8f0'
    }
  }, "弱点", React.createElement(BeatQuestElementIcon, {
    el: boss.weak,
    size: 14
  })) : null)), React.createElement("div", {
    "data-rhythm-hub-party": true,
    className: "mhbh-party"
  }, q.party.members.map((m, i) => {
    if (!hubField.has(m)) return null;
    const lv = beatQuestLevelOf(m.exp, m.aw),
      ms = beatQuestMemberStats(m),
      el = BEAT_QUEST_ELEMENTS[ms.el];
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-rhythm-hub-slot": i,
      className: `mhbh-mem${i === 1 ? ' mid' : ''}`,
      onClick: () => setPickSlot(i)
    }, React.createElement("span", {
      className: "sh",
      "aria-hidden": "true",
      style: {
        background: el.color
      }
    }), React.createElement(BeatQuestBody, {
      m: m,
      size: 300,
      className: "art"
    }), React.createElement("span", {
      className: "plate"
    }, React.createElement("b", null, m.name || beatQuestMonName(m.sp)), React.createElement("small", {
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4
      }
    }, "Lv.", lv.lv, React.createElement(BeatQuestElementIcon, {
      el: ms.el,
      size: 20
    })), React.createElement(BeatQuestStatRow, {
      s: ms
    })));
  }))), React.createElement("div", {
    className: "mhbh-main"
  }, React.createElement(PlateButton, {
    "data-rhythm-hub-story": true,
    className: "mhbh-go",
    onClick: () => go('map')
  }, React.createElement("span", {
    className: "mhbh-go-t"
  }, React.createElement("b", null, "物語 ▶︎"), nowEp ? React.createElement("small", null, React.createElement("span", {
    className: "mhbh-go-no"
  }, "第", nowEp.no, "話 "), React.createElement("span", {
    className: "mhbh-go-name"
  }, nowEp.title)) : hubNext ? React.createElement("small", {
    "data-rhythm-hub-story-continue": true
  }, "第", hubNext, "章につづく") : null)), React.createElement("button", {
    type: "button",
    "data-rhythm-hub-quest": true,
    "data-rhythm-hub-boss-tile": true,
    className: "mhbh-bosstile",
    onClick: () => go('boss')
  }, React.createElement("img", {
    src: boss.img,
    alt: "",
    draggable: false
  }), React.createElement("span", null, React.createElement("small", null, "今週のボス"), React.createElement("b", null, boss.name), React.createElement("em", null, "あと", beatQuestWeekDaysLeft(), "日")))), React.createElement(PlaceRow, {
    cols: 2
  }, React.createElement(PlaceTile, {
    "data-rhythm-hub-masmon": true,
    tone: "wood",
    shape: "small",
    className: "mhbh-utility",
    disabled: !beatQuestTavernOpen(story, q.starter),
    onClick: () => {
      if (beatQuestTavernOpen(story, q.starter)) setPickSlot(0);
    },
    pic: partyCrest,
    label: "酒場"
  }), beatQuestNoGear() || !story?.cleared.includes(1) || typeof BeatQuestGearScreen !== 'function' ? React.createElement(PlaceTile, {
    "data-rhythm-hub-gear": true,
    tone: "wood",
    shape: "small",
    disabled: true,
    className: "mhbh-utility is-soon",
    pic: gearCrest,
    label: "装備工房"
  }) : React.createElement(PlaceTile, {
    "data-rhythm-hub-gear": true,
    tone: "wood",
    shape: "small",
    className: "mhbh-utility",
    onClick: () => go('gear'),
    pic: gearCrest,
    label: "装備工房"
  })), React.createElement("div", {
    className: "mhbh-pics"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-hub-dungeon": true,
    className: "mhbh-pic dg is-soon",
    disabled: true
  }, React.createElement("img", {
    src: BEAT_HUB_DUNGEON_PIC,
    alt: "",
    draggable: false
  }), React.createElement("span", {
    className: "lb"
  }, React.createElement("b", null, "ビートアタック"), React.createElement("small", null, "準備中"))), React.createElement("button", {
    type: "button",
    "data-rhythm-hub-endless": true,
    className: "mhbh-pic en is-soon",
    disabled: true
  }, React.createElement("img", {
    src: BEAT_HUB_ENDLESS_PIC,
    alt: "",
    draggable: false
  }), React.createElement("span", {
    className: "lb"
  }, React.createElement("b", null, "無限回廊"), React.createElement("small", null, "準備中"))))), pickSlot !== null ? React.createElement(BeatQuestPickSheet, {
    slot: pickSlot,
    party: q.party,
    st: q,
    lookOnly: hubLocked,
    onClose: () => setPickSlot(null)
  }) : null, React.createElement(BeatQuestLookHost, null), hubIntro ? React.createElement("div", {
    "data-rhythm-hub-intro": true,
    className: "mhbh-intro",
    role: "dialog",
    "aria-label": "ビートクエストの入口"
  }, React.createElement("div", {
    className: "box"
  }, React.createElement("div", {
    className: "hd"
  }, React.createElement("img", {
    src: "images/story-guests/takt_face.png",
    alt: "",
    draggable: false
  }), React.createElement("b", null, "タクト")), React.createElement("p", null, "ここがビートクエストの入口です。"), React.createElement("p", null, "次の話に進むなら「物語」へ。装備を変えたいときは「装備工房」へ。"), !beatQuestNoGear() && (q.gear.items.length > 0 || q.weapons?.items?.length > 0) ? React.createElement(PlateButton, {
    "data-rhythm-hub-intro-equip": true,
    onClick: () => {
      closeIntro();
      go('gear');
    }
  }, "装備工房へ") : null, React.createElement(PlateButton, {
    "data-rhythm-hub-intro-ok": true,
    onClick: closeIntro
  }, "分かった"))) : null);
};
const beatQuestFirstFlow = story => !!story && Array.isArray(story.cleared) && !story.cleared.includes(1);
const BEAT_QUEST_FIRST_LEFT = {
  v: false
};
const useBeatQuestCountUp = (to, ms = 900, delay = 0) => {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const t0 = performance.now() + delay;
    const step = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / ms));
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return v;
};
const BeatQuestCountCell = ({
  label,
  to,
  delay,
  unit = ''
}) => {
  const v = useBeatQuestCountUp(to, 900, delay);
  return React.createElement("div", null, React.createElement("small", null, label), React.createElement("b", null, v.toLocaleString(), unit));
};
const BeatQuestExpRow = ({
  m,
  gained,
  delay
}) => {
  const before = beatQuestLevelOf(Math.max(0, m.exp - gained), m.aw),
    after = beatQuestLevelOf(m.exp, m.aw);
  const pct = lv => lv.need ? Math.round(lv.into / lv.need * 100) : 100;
  const up = after.lv > before.lv;
  const [go, setGo] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setGo(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return React.createElement("div", {
    className: "exp",
    "data-beat-quest-result-exp": true
  }, React.createElement("img", {
    src: beatQuestFaceSrc(m.sp),
    alt: "",
    draggable: false
  }), React.createElement("span", {
    className: "nm"
  }, m.name || beatQuestMonName(m.sp)), React.createElement("span", {
    className: "lv"
  }, "Lv.", after.lv), React.createElement("span", {
    className: "bar"
  }, React.createElement("i", {
    style: {
      width: `${go ? up ? 100 : pct(after) : pct(before)}%`
    }
  })), up ? React.createElement("em", {
    className: `up${go ? ' on' : ''}`
  }, "Lv UP") : React.createElement("em", {
    className: "up none",
    "aria-hidden": "true"
  }, "Lv UP"));
};
const beatQuestResultDropInfo = (baseId, armor = null, fresh = false) => {
  const w = !BEAT_QUEST_GEAR_BY_ID[baseId] && typeof beatQuestWeaponFromDrop === 'function' ? beatQuestWeaponFromDrop(baseId) : null;
  const original = BEAT_QUEST_GEAR_BY_ID[baseId] || (w ? {
    rarity: w.rarity,
    name: beatQuestWeaponTierName(w),
    gain: fresh ? '初めての武器' : beatQuestWeaponSubName(w)
  } : null);
  if (!original) return null;
  const a = armor && armor.base === baseId && typeof beatQuestArmorProfileOf === 'function' ? beatQuestArmorProfileOf(baseId, armor.armorTier) : null;
  const item = w ? null : {
    base: baseId,
    from: 'quest',
    rarity: a ? armor.rarity : original.rarity,
    ...(a ? {
      armorTier: armor.armorTier
    } : {}),
    plus: 0,
    star: 1
  };
  const fx = w ? beatQuestWeaponFx(w) : beatQuestItemFx(item);
  const flatText = a ? [['atkFlat', '攻撃'], ['hpFlat', 'ライフ'], ['defFlat', '防御']].filter(([k]) => fx[k] > 0).map(([k, l]) => l + '+' + fx[k]).join('・') : '';
  const base = a ? {
    ...original,
    rarity: armor.rarity,
    name: a.name,
    gain: original.chapter ? flatText : original.gain || flatText
  } : original;
  const rarity = BEAT_QUEST_RARITY_BY_ID[base.rarity] || BEAT_QUEST_RARITIES[0];
  return {
    baseId,
    base,
    original,
    rarity,
    w,
    item,
    fx,
    artRank: a ? armor.armorTier : 0
  };
};
const BeatQuestResultDropArt = ({
  info
}) => info.w ? React.createElement(BeatQuestWeaponArt, {
  w: info.w
}) : React.createElement(BeatQuestItemArt, {
  baseId: info.baseId,
  rank: info.artRank
});
const BeatQuestDropFlip = ({
  baseId,
  i,
  armor = null,
  taken = false,
  fresh = false,
  shown = false,
  onPick
}) => {
  const info = beatQuestResultDropInfo(baseId, armor, fresh);
  if (!info) return null;
  const {
    base,
    rarity
  } = info;
  return React.createElement("button", {
    type: "button",
    "data-beat-quest-result-drop": baseId,
    "data-rarity": base.rarity,
    disabled: taken || !onPick,
    "aria-haspopup": onPick ? 'dialog' : undefined,
    className: ['flip', taken && 'taken', shown && 'shown'].filter(Boolean).join(' '),
    style: {
      '--d': 900 + i * 380 + 'ms'
    },
    onClick: onPick
  }, React.createElement("span", {
    className: "in"
  }, React.createElement("span", {
    className: "back",
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "face"
  }, React.createElement("i", null, rarity.name), React.createElement("span", {
    className: "pic",
    "aria-hidden": "true"
  }, React.createElement(BeatQuestResultDropArt, {
    info: info
  })), React.createElement("b", null, base.name), React.createElement("small", null, String(base.gain || '').replace(/体力/g, 'ライフ')), taken ? React.createElement("em", null, "手に入れた") : null)));
};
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
  if (weapon) return {
    name: beatQuestWeaponTierName(weapon),
    rarity: weapon.rarity,
    plus: weapon.plus,
    fx: beatQuestWeaponFx(weapon),
    w: weapon
  };
  const common = equip.common;
  const load = common ? common.loadout.quest : equip.loadout;
  const bag = common ? common.gear : equip.gear;
  const id = common ? slotId : legacySlot;
  const storyKind = common && equip.storyEquip ? slotId === 'chest' ? 'armor' : ['arm', 'charm', 'inst'].includes(slotId) ? 'acc' : '' : '';
  const row = storyKind ? equip.storyEquip.members[key] : null;
  const uid = storyKind === 'armor' ? row?.armor : storyKind === 'acc' ? row?.acc?.[accIndex] : load?.[key]?.[id];
  const worn = id && uid && bag?.items?.find(x => x.uid === uid);
  if (!worn) return null;
  const it = common ? worn : {
    ...worn,
    from: 'quest'
  };
  const base = beatGearBaseOf(it);
  if (!base || (storyKind ? beatQuestStoryEquipKind(it) !== storyKind : common && beatGearSlotOf(it) !== slotId)) return null;
  return {
    name: it.from === 'quest' && beatQuestItemName(it) || base.name,
    rarity: it.rarity || base.rarity,
    plus: it.plus,
    note: base.gain,
    fx: common ? beatGearBattleFx(it) : beatQuestItemFx(it),
    art: it.from === 'quest' ? {
      baseId: it.base,
      artRank: bqgRank(it)
    } : null
  };
};
const BeatQuestResultDropDetail = ({
  info,
  party,
  equip,
  busy,
  blocked,
  failed,
  adventureLootGuide,
  onClose,
  onTake
}) => {
  const ref = React.useRef(null);
  const {
    base,
    original,
    rarity,
    w,
    item,
    fx
  } = info;
  const name = w ? beatQuestMonName(w.sp) : '';
  const owns = w && party.some(m => m.sp === w.sp);
  const rank = w ? beatQuestWeaponTierRoman(w) : bqgArmorRoman(item);
  const slot = item && BEAT_GEAR_SLOTS.find(x => x.id === beatGearSlotOf(item));
  const signed = n => (n > 0 ? '+' : '−') + Math.abs(n);
  const life = s => String(s || '').replace(/体力/g, 'ライフ');
  const flats = bqgFlatRows(fx).map(([key, label]) => ({
    key,
    label,
    value: signed(bqgFlatVal(fx[key]))
  }));
  const percent = v => signed(bqgPctRound(v)) + '%';
  const shares = [...BQG_NUM_FX, ['hateBias', '狙われやすさ']].filter(([key]) => Number.isFinite(fx[key]) && fx[key]).map(([key, label]) => ({
    key,
    label: BQG_FX_AIM[key] || life(label),
    value: bqgFxVal(key, fx[key])
  }));
  const eligible = w ? party.filter(m => m.sp === w.sp) : party;
  const [memberIndex, setMemberIndex] = React.useState(0);
  const [accPick, setAccPick] = React.useState(null);
  const member = eligible[memberIndex];
  const storyKind = !w && item && equip.storyEquip ? beatQuestStoryEquipKind(item) : '';
  const place = storyKind === 'armor' ? '防具' : storyKind === 'acc' ? 'アクセサリー' : slot?.name;
  const accIndex = accPick ?? (storyKind === 'acc' ? beatQuestResultAccIndex(equip, member, item) : 0);
  const worn = beatQuestResultWorn(equip, member, w ? 'weapon' : slot?.id, original.slot, accIndex);
  const rows = bqgFlatRows(worn?.fx || {}, fx);
  const comparedEffects = [...BQG_NUM_FX, ['hateBias', '狙われやすさ']].filter(([key]) => worn?.fx[key] || fx[key]);
  const val = (v, reformat) => v ? reformat(v) : '—';
  const lean = w ? beatQuestWeaponLeanOf(w.form) : null;
  const form = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  const leanRows = lean ? [['atk', '攻撃'], ['def', '防御'], ['hp', 'ライフ'], ['spd', '素早さ']].filter(([key]) => lean[key]).map(([key, label]) => ({
    key,
    label,
    value: percent(lean[key])
  })) : [];
  const techs = w ? beatQuestWeaponActiveTechs(w) : [];
  const norm = v => life(v).replace(/\s/g, '').replace(/−/g, '-');
  const sameNote = shares.some(({
    label,
    value
  }) => norm(label + value) === norm(original.gain));
  const notes = item && (!info.artRank || !original.chapter) ? [['効果', sameNote ? '' : original.gain], ['引き換え', original.cost]].filter(([, text]) => text && text !== '—') : [];
  const section = (label, rows, marker) => rows.length ? React.createElement("section", {
    className: "bqr-detail-block",
    "data-bqr-detail-values": marker
  }, React.createElement("h4", null, label), React.createElement("dl", {
    className: "bqr-detail-values"
  }, rows.map(row => React.createElement("div", {
    key: row.key,
    "data-bqr-detail-value": row.key
  }, React.createElement("dt", null, row.label), React.createElement("dd", null, row.value))))) : null;
  React.useLayoutEffect(() => {
    const note = ref.current && ref.current.querySelector('.mh-msheet-bd');
    if (note) note.tabIndex = 0;
    ref.current?.querySelector('[data-beat-quest-drop-back]')?.focus({
      preventScroll: true
    });
  }, []);
  const keyboard = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const els = Array.from(ref.current?.querySelectorAll('[tabindex="0"], button:not([disabled])') || []);
    if (!els.length) return;
    const first = els[0],
      last = els[els.length - 1],
      at = document.activeElement;
    if (!els.includes(at) || at === (e.shiftKey ? first : last)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  };
  return React.createElement(ModalSheet, {
    title: "戦利品の詳細",
    onClose: onClose,
    dataProps: {
      ref,
      onKeyDown: keyboard,
      'data-beat-quest-drop-detail': info.baseId,
      'data-rarity': base.rarity
    },
    footer: React.createElement("div", {
      className: "bqr-detail-foot"
    }, blocked || failed ? React.createElement("p", {
      role: "status",
      "data-beat-quest-drop-note": true
    }, blocked || failed) : null, React.createElement("div", {
      className: "bqr-detail-actions"
    }, React.createElement(ModalSheetButton, {
      back: true,
      "data-beat-quest-drop-back": true,
      "aria-disabled": busy || undefined,
      onClick: onClose
    }, adventureLootGuide && (blocked === '持ち物がいっぱいです。' || blocked === '武器の持ち物がいっぱいです。') ? '戦利品の一覧へ' : '閉じる'), React.createElement(ModalSheetButton, {
      kind: "go",
      "data-beat-quest-drop-confirm": true,
      disabled: !!blocked || busy,
      onClick: onTake
    }, busy ? '受け取り中…' : '受け取る')))
  }, React.createElement("div", {
    className: "bqr-detail-paper"
  }, React.createElement("div", {
    className: "bqr-detail-hero"
  }, React.createElement("div", {
    className: "bqr-detail-art",
    "aria-hidden": "true"
  }, React.createElement(BeatQuestResultDropArt, {
    info: info
  })), React.createElement("div", {
    className: "bqr-detail-names"
  }, React.createElement("p", {
    className: "r"
  }, rarity.name, rank ? React.createElement("span", null, "装備ランク ", rank) : null), React.createElement("h4", {
    "data-beat-quest-drop-detail-name": true
  }, base.name), w ? React.createElement("p", {
    "data-beat-quest-drop-owner": true
  }, "装備できるマスモン：", name, owns ? '' : '（パーティにいない）') : slot ? React.createElement("p", null, "装備する場所：", place) : null, form ? React.createElement("p", null, form.name, BEAT_QUEST_WEAPON_TYPE_NAME[form.type] ? '・' + BEAT_QUEST_WEAPON_TYPE_NAME[form.type] + '型' : '') : null)), React.createElement("div", {
    className: "bqr-detail-facts"
  }, React.createElement("section", {
    className: "bqr-detail-block bqr-compare",
    "data-bqr-drop-compare": true
  }, React.createElement("h4", null, "今の装備と見比べる"), !member ? React.createElement("p", null, w ? '装備できるマスモンがパーティにいません。' : 'パーティにマスモンがいません。') : React.createElement(React.Fragment, null, eligible.length > 1 ? React.createElement("div", {
    className: "bqr-compare-party",
    role: "group",
    "aria-label": "見比べるマスモン"
  }, eligible.map((m, i) => React.createElement("button", {
    type: "button",
    key: beatQuestMemberKey(m),
    "data-bqr-compare-member": i,
    "aria-pressed": i === memberIndex,
    onClick: () => {
      setMemberIndex(i);
      setAccPick(null);
    }
  }, m.name || beatQuestMonName(m.sp)))) : React.createElement("p", null, member.name || beatQuestMonName(member.sp), " ・ ", w ? 'メイン武器' : place), storyKind === 'acc' ? React.createElement("div", {
    className: "bqr-compare-party",
    role: "group",
    "aria-label": "見比べるアクセサリー枠"
  }, [0, 1, 2].map(i => React.createElement("button", {
    key: i,
    type: "button",
    "data-bqr-compare-accessory": i,
    "aria-pressed": i === accIndex,
    onClick: () => setAccPick(i)
  }, "アクセサリー", i + 1))) : null, React.createElement("div", {
    className: "bqr-compare-names"
  }, React.createElement("div", {
    "data-bqr-current": true
  }, React.createElement("small", null, "今の装備"), worn?.w ? React.createElement(BeatQuestWeaponArt, {
    w: worn.w
  }) : worn?.art ? React.createElement(BeatQuestResultDropArt, {
    info: worn.art
  }) : null, React.createElement("b", null, worn ? worn.name : 'なし', worn?.plus > 0 ? ' +' + worn.plus : ''), worn && BEAT_QUEST_RARITY_BY_ID[worn.rarity] ? React.createElement("small", null, BEAT_QUEST_RARITY_BY_ID[worn.rarity].name) : null, worn?.w ? React.createElement("span", null, beatQuestWeaponActiveTechs(worn.w).map(t => t.name).join('・')) : worn?.note ? React.createElement("span", null, life(worn.note)) : null), React.createElement("div", null, React.createElement("small", null, "戦利品"), React.createElement(BeatQuestResultDropArt, {
    info: info
  }), React.createElement("b", null, base.name), React.createElement("small", null, rarity.name), techs.length ? React.createElement("span", null, techs.map(t => t.name).join('・')) : item && original.gain ? React.createElement("span", null, life(base.gain)) : null)), rows.length || comparedEffects.length ? React.createElement("table", null, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", {
    scope: "col"
  }, "ステータス"), React.createElement("th", {
    scope: "col"
  }, "今の装備"), React.createElement("th", {
    scope: "col"
  }, "戦利品"))), React.createElement("tbody", null, rows.map(([key, label]) => React.createElement("tr", {
    key: key
  }, React.createElement("th", {
    scope: "row"
  }, label, "（固定）"), React.createElement("td", null, val(bqgFlatVal(worn?.fx[key]), signed)), React.createElement("td", null, val(bqgFlatVal(fx[key]), signed)))), comparedEffects.map(([key, label]) => React.createElement("tr", {
    key: key
  }, React.createElement("th", {
    scope: "row"
  }, BQG_FX_AIM[key] || life(label), "（%）"), React.createElement("td", null, bqgFxCmp(key, worn?.fx[key], member)), React.createElement("td", null, bqgFxCmp(key, fx[key], member)))))) : null, React.createElement("p", null, "装備1つずつの効果です。受け取っても自動では装備しません。"))), section('固定ステータス', flats, 'fixed'), section('装備の効果', shares, 'effect'), section('武器の特殊効果', leanRows, 'weapon'), notes.map(([title, text]) => React.createElement("section", {
    className: "bqr-detail-block",
    key: title
  }, React.createElement("h4", null, title), React.createElement("p", {
    "data-bqr-original-note": true
  }, life(text)))), techs.length ? React.createElement("section", {
    className: "bqr-detail-block"
  }, React.createElement("h4", null, "使える技"), techs.map(t => React.createElement("article", {
    className: "bqr-detail-tech",
    key: t.id,
    "data-bqr-drop-tech": t.id
  }, React.createElement("h5", null, t.name), React.createElement("p", null, "ランク", beatQuestTechRank(t), " ・ 威力 ", t.power, " ・ ガッツ ", beatQuestTechCost(t)), beatQuestHabitText(t.habit) ? React.createElement("p", null, life(beatQuestHabitText(t.habit))) : null, React.createElement("ul", null, beatQuestTechEffects(t, {
    sp: w.sp
  }).map(e => React.createElement("li", {
    key: e.id
  }, React.createElement("b", null, life(e.name), " ", beatQuestFxNumText(e)), e.turns ? ' ・ ' + e.turns + 'ラウンド' : '', React.createElement("br", null), life(e.text))))))) : null)));
};
const BEAT_QUEST_CH1_COACH = Object.freeze({
  1: ['装備工房', 'equipment', '拾った装備を|仲間に付けよう。'],
  4: ['強化', 'forge', 'かけらで|装備を強化できます。'],
  5: ['進化', 'forge', '進化で|装備の★を|上げられます。'],
  6: ['限界突破', 'forge', '同じ装備で|刻印枠を増やせます。'],
  7: ['刻印の継承', 'engraving', '刻印を移せます。\n渡した装備は|なくなります。'],
  8: ['刻印の作り直し', 'engraving', 'かけらで|刻印を作り直せます。']
});
const BEAT_QUEST_CH1_COACH_ART = Object.freeze({
  equipment: 'images/ui/beat-quest-unlock/unlock-equipment.webp',
  forge: 'images/ui/beat-quest-unlock/unlock-forge.webp',
  engraving: 'images/ui/beat-quest-unlock/unlock-engraving.webp'
});
const beatQuestChapterResultCoach = (battle, noGear) => {
  const run = battle?.run;
  if (noGear || battle?.over !== 'win' || !run?.ended || run.firstClear !== true || run.replayPlan || run.drop?.length && !run.dropTaken) return null;
  if (run.story === 1 && !run.got?.length) return null;
  return BEAT_QUEST_CH1_COACH[run.story] || null;
};
const BeatQuestRunResult = ({
  st,
  story,
  firstMode,
  onMap,
  onGear
}) => {
  const wide = useBeatQuestWide();
  const trainLeft = useBeatQuestTrainDailyLeft(st.trainDaily);
  const b = st.battle,
    run = b.run,
    last = st.last || {
      won: b.over === 'win',
      dealt: 0,
      exp: 0
    };
  const kind = run.story ? 'story' : run.train ? 'train' : 'boss';
  const won = b.over === 'win' || kind === 'boss' && b.over === 'time';
  const count = beatQuestResultFoeCount(run, won);
  const ep = kind === 'story' ? beatQuestStoryEpisode(run.story) : null;
  const spot = kind === 'train' ? beatQuestTrainSpot(run.train) : null;
  const title = won ? kind === 'story' ? `第${ep ? ep.no : run.story}話 クリア!` : kind === 'train' ? '修行完了!' : b.over === 'time' ? '4ターン終了!' : 'ボス撃破!' : b.over === 'time' ? kind === 'boss' ? 'クエスト終了' : '時間切れ' : 'クエスト失敗';
  const sub = kind === 'story' && ep ? ep.title : kind === 'train' && spot ? spot.name : `今週のボス ${b.foe.name}`;
  const got = Array.isArray(run.got) ? run.got : [];
  const gotAtOpen = React.useRef(got.length);
  const pending = Array.isArray(run.drop) && run.drop.length && !run.dropTaken ? run.drop : [];
  const noTrainingYet = !won && kind === 'story' && run.firstClear === true && !Object.values(BEAT_QUEST_TRAIN_SPOTS).some(spots => spots.some(spot => beatQuestTrainOpen(story, spot)));
  const noGear = beatQuestNoGear();
  const earlyBossGearHint = !won && kind === 'story' && run.story === 10 && run.firstClear === true && !run.replayPlan && !pending.length && onGear && !noGear;
  const lossHint = noTrainingYet ? pending.length ? '戦利品を確認してから、もう一度' : onGear && !noGear ? '装備を見直してから、もう一度' : 'もう一度戦ってみよう' : earlyBossGearHint ? '装備から拾った防具やお守りを空いている枠へ。かけらがあれば武器も強化できます。' : kind === 'train' ? noGear ? '修行の Lv を下げてから、もう一度' : '修行の Lv を下げるか、装備を見直してから、もう一度' : noGear ? '修行の場で Lv を上げてから、もう一度' : '修行の場で Lv を上げるか、装備を見直してから、もう一度';
  const [fought] = React.useState(() => beatQuestFieldParty(st.party, st.starter).members);
  const tryIn = Array.isArray(run.tryIn) ? run.tryIn : [];
  const tavern = useBeatQuestTavern(!!tryIn.length),
    pool = beatQuestTavernPool(st, tavern.owned);
  const available = [...pool.portraits.values(), ...(pool.knownCount < BEAT_QUEST_TAVERN_MAX ? tavern.owned : [])];
  const tryNow = !st.tavernBroken && beatQuestTavernOpen(tavern.story, st.starter) ? tryIn.filter(x => got.includes(x.id) && !st.party.members.some(m => m.sp === x.sp) && available.some(m => m.sp === x.sp && !pool.active.has(beatQuestMemberKey(m)))) : [];
  const [swap, setSwap] = React.useState(null);
  const [joined, setJoined] = React.useState('');
  const armorBroken = typeof BEAT_QUEST_GEAR_BAG !== 'undefined' && BEAT_QUEST_GEAR_BAG.armorState() === 'broken';
  const full = st.gear.items.length >= BEAT_QUEST_GEAR_MAX;
  const wFull = !st.wok || !!(st.weapons && Array.isArray(st.weapons.items) && st.weapons.items.length >= BEAT_QUEST_WEAPON_BAG_MAX);
  const hasWeaponDrop = pending.some(beatQuestIsWeaponDrop);
  const hasGearDrop = pending.some(id => !beatQuestIsWeaponDrop(id));
  const adventureLootGuide = kind === 'story' || kind === 'train';
  const capacityGuide = adventureLootGuide && (full && hasGearDrop || st.wok && wFull && hasWeaponDrop) ? hasWeaponDrop && !wFull ? ['装備袋は満杯。専用武器は選べます', '専用武器か「受け取らない」だよ'] : !full && pending.some(id => !beatQuestIsWeaponDrop(id) && !(armorBroken && beatQuestRunArmorOffer(run, id))) ? ['武器袋は満杯。ほかの品は選べます', 'ほかの品か「受け取らない」だよ'] : ['持ち物が満杯。「受け取らない」で進めます', '「受け取らない」で進もう'] : null;
  const resultRef = React.useRef(null),
    focusAfterDrop = React.useRef(null),
    takeInFlight = React.useRef(false);
  const [dropView, setDropView] = React.useState('');
  const [dropBusy, setDropBusy] = React.useState(false);
  const [dropFailure, setDropFailure] = React.useState('');
  const [fromDrop, setFromDrop] = React.useState(null);
  const armorOffer = dropView ? beatQuestRunArmorOffer(run, dropView) : null;
  const dropInfo = dropView ? beatQuestResultDropInfo(dropView, armorOffer) : null;
  const dropBlocked = !dropInfo ? '' : !pending.includes(dropView) ? 'この戦利品はもう選べません。' : armorBroken && armorOffer ? BEAT_QUEST_ARMOR_BROKEN_NOTE : dropInfo.w ? !st.wok ? '武器の持ち物を確かめられないため、受け取れません。' : wFull ? '武器の持ち物がいっぱいです。' : '' : full ? '持ち物がいっぱいです。' : '';
  const openDrop = (id, button) => {
    if (takeInFlight.current || !pending.includes(id)) return;
    setFromDrop(button);
    setDropFailure('');
    setDropView(id);
  };
  const dismissDrop = (received = false) => {
    focusAfterDrop.current = {
      received,
      fromDrop
    };
    setDropView('');
    setDropFailure('');
    setFromDrop(null);
  };
  const closeDrop = () => {
    if (!takeInFlight.current) dismissDrop();
  };
  const takeDrop = async () => {
    if (takeInFlight.current || !dropInfo || dropBlocked) return;
    takeInFlight.current = true;
    setDropBusy(true);
    setDropFailure('');
    try {
      const ok = await beatQuestTakeDrop(dropView, run.replayDropIndex, run.seed);
      const afterRun = BEAT_QUEST_STORE.get().battle?.run;
      const received = afterRun && (afterRun.dropTaken === dropView || run.replayDrops && afterRun.seed === run.seed && afterRun.replayDropIndex === run.replayDropIndex + 1);
      if (ok && received) dismissDrop(true);else setDropFailure('受け取れませんでした。持ち物を確かめ、もう一度お試しください。');
    } catch (_) {
      setDropFailure('受け取れませんでした。持ち物を確かめ、もう一度お試しください。');
    } finally {
      takeInFlight.current = false;
      setDropBusy(false);
    }
  };
  const [closedCoach, setClosedCoach] = React.useState('');
  const coachKey = String(run.story) + ':' + String(run.seed);
  const coach = !last.storySaving && !last.storySaveFailed && !dropView && !dropBusy && !swap && closedCoach !== coachKey ? beatQuestChapterResultCoach(b, beatQuestNoGear()) : null;
  React.useLayoutEffect(() => {
    const root = resultRef.current;
    if (!root) return undefined;
    if (dropInfo || coach) {
      const covered = Array.from(root.children).filter(e => e.matches('header,.mhbq-body,.mhbq-ft'));
      for (const el of covered) el.inert = true;
      return () => {
        for (const el of covered) el.inert = false;
      };
    }
    const focus = focusAfterDrop.current;
    focusAfterDrop.current = null;
    if (focus) {
      const el = focus.received ? root.querySelector('[data-beat-quest-close]') : focus.fromDrop;
      if (el && el.isConnected && !el.disabled) el.focus({
        preventScroll: true
      });
    }
    return undefined;
  }, [!!dropInfo, !!coach]);
  const close = after => {
    const story = won && kind === 'story' && !run.replayPlan ? run.story : 0;
    if (typeof beatQuestCarryStop === 'function') beatQuestCarryStop();
    void beatQuestTurnClose().then(() => {
      if (story) beatQuestPlayStory(beatQuestStoryIdOf(story, 'end'), null);
      if (after) after();
    });
  };
  const retrying = React.useRef(false);
  const [retryFail, setRetryFail] = React.useState(false);
  const retry = async () => {
    if (retrying.current || pending.length) return;
    retrying.current = true;
    setRetryFail(false);
    try {
      if (!(await beatQuestStoryBegin(run.story, b.tier, false, b))) setRetryFail(true);
    } catch (_) {
      setRetryFail(true);
    } finally {
      retrying.current = false;
    }
  };
  const fromMap = kind !== 'boss';
  return React.createElement("div", {
    ref: resultRef,
    "data-mh-screen": true,
    "data-beat-quest": true,
    "data-beat-quest-run-result": won ? 'win' : 'lose',
    className: `mhbq mhbq-result${won ? ' win' : ' lose'}${wide ? ' mhbq-wide' : ''}`
  }, React.createElement("style", null, BEAT_QUEST_CSS, BEAT_QUEST_RESULT_CSS), React.createElement("header", {
    className: "bqr-head"
  }, React.createElement("div", {
    className: "band",
    "data-beat-quest-result-title": true
  }, React.createElement("b", null, won && kind === 'story' ? React.createElement(React.Fragment, null, "第", React.createElement("span", {
    className: "no"
  }, ep ? ep.no : run.story), "話 クリア!") : title), React.createElement("small", null, sub)), React.createElement("div", {
    className: "bqr-orient",
    "data-beat-quest-result-turn": true
  }, beatQuestTurnButton())), React.createElement(BeatQuestStorySaveWarning, {
    last: last
  }), React.createElement("div", {
    className: "mhbq-body overflow-y-auto"
  }, React.createElement("div", {
    className: "col l"
  }, React.createElement("div", {
    className: "stage",
    "aria-hidden": "true",
    style: beatQuestStoryBattleBgStyle(b)
  }, fought.map((m, i) => React.createElement("span", {
    key: i,
    className: "mon",
    style: {
      '--d': `${i * 120}ms`
    }
  }, typeof BeatQuestSceneArt === 'function' ? React.createElement(BeatQuestSceneArt, {
    m: m,
    className: "art"
  }) : React.createElement("img", {
    className: "art",
    src: beatQuestStandSrc(m.sp),
    alt: "",
    draggable: false
  })))), React.createElement("div", {
    className: "bqr-exp-coach",
    "data-beat-quest-result-exp-coach": true
  }), React.createElement("div", {
    className: "exps"
  }, fought.map((m, i) => React.createElement(BeatQuestExpRow, {
    key: i,
    m: m,
    gained: Math.max(0, Math.round(last.exp || 0)),
    delay: 700 + i * 150
  })))), React.createElement("div", {
    className: "col r"
  }, React.createElement("div", {
    className: "show",
    "data-beat-quest-result-show": true
  }, React.createElement(BeatQuestCountCell, {
    label: kind === 'boss' ? 'ボスへのダメージ' : 'ダメージ',
    to: Math.max(0, Math.round(last.dealt || run.bossDealt || 0)),
    delay: 200
  }), React.createElement(BeatQuestCountCell, {
    label: run.story || run.train ? `経験値（敵 Lv.${beatQuestAdventureRewardLv(run)}）` : "経験値",
    to: Math.max(0, Math.round(last.exp || run.exp || 0)),
    delay: 400,
    unit: ""
  }), React.createElement(BeatQuestCountCell, {
    label: "倒した敵",
    to: count.down,
    delay: 600,
    unit: `/${count.total}`
  })), won && run.story === 120 && b.foe.phase === 2 ? React.createElement("p", {
    className: "stamp"
  }, "きき「みんな、いっしょに！」") : null, last.newBest ? React.createElement("p", {
    className: "stamp",
    "data-beat-quest-result-best": true
  }, "今週の最大を更新") : null, got.length || pending.length ? React.createElement("div", {
    className: "drops",
    "data-beat-quest-result-drops": true,
    "data-bq-drop-capacity-coach": capacityGuide?.[1]
  }, armorBroken ? React.createElement("p", {
    className: "h",
    "data-beat-quest-armor-broken": true
  }, BEAT_QUEST_ARMOR_BROKEN_NOTE) : null, React.createElement("p", {
    className: "h"
  }, pending.length ? capacityGuide?.[0] || (!adventureLootGuide && full ? `持ち物がいっぱい(${BEAT_QUEST_GEAR_MAX})` : run.replayDrops ? `戦利品を1つ選ぶ（${run.replayDropIndex + 1}/${run.replayDrops.length}）` : '戦利品を1つ選ぶ') : '手に入れた物'), React.createElement("div", {
    className: "cards"
  }, got.map((id, i) => React.createElement(BeatQuestDropFlip, {
    key: `g${i}`,
    baseId: id,
    i: i,
    armor: (run.gotArmor || []).find(x => x.at === i && x.base === id),
    taken: true,
    shown: i >= gotAtOpen.current,
    fresh: tryIn.some(x => x.id === id)
  })), pending.map((id, i) => React.createElement(BeatQuestDropFlip, {
    key: `p${run.replayDropIndex ?? 0}-${id}`,
    baseId: id,
    i: got.length + i,
    armor: beatQuestRunArmorOffer(run, id),
    onPick: e => openDrop(id, e.currentTarget)
  }))), !pending.length && tryNow.length ? React.createElement("div", {
    className: "tryin",
    "data-beat-quest-result-tryin": true
  }, tryNow.map(x => React.createElement(PlateButton, {
    key: x.id,
    thin: true,
    "data-beat-quest-tryin": x.sp,
    icon: React.createElement(GameIcon, {
      src: beatQuestFaceSrc(x.sp),
      size: 28,
      round: true
    }),
    onClick: () => setSwap({
      sp: x.sp,
      uid: x.uid
    })
  }, "パーティに入れてみる"))) : null, joined ? React.createElement("p", {
    className: "joined",
    "data-beat-quest-result-joined": true
  }, beatQuestMonName(joined), "が仲間に入った") : null) : null, swap ? React.createElement(BeatQuestPickSheet, {
    slot: 0,
    st: st,
    party: st.party,
    weapon: swap,
    onClose: () => setSwap(null),
    onDone: m => {
      setJoined(m.sp);
      setSwap(null);
    }
  }) : null, !won ? React.createElement("p", {
    className: "next",
    "data-beat-quest-result-next": true
  }, lossHint) : null)), React.createElement("div", {
    className: "mhbq-ft"
  }, pending.length && (kind === 'story' || kind === 'train') ? React.createElement("p", {
    "data-beat-quest-result-reload-note": true
  }, "ページを再読み込みすると、受け取っていない戦利品は消えます。") : null, pending.length ? React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-result-skip": true,
    onClick: () => {
      void beatQuestSkipDrop(run.replayDropIndex, run.seed);
    }
  }, "受け取らない") : null, !won && onGear && !beatQuestNoGear() && !pending.length ? React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-result-gear": true,
    onClick: () => close(onGear)
  }, "装備") : null, !pending.length && kind === 'story' && !beatQuestStoryEndingFirst(b) ? React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-story-retry": true,
    onClick: () => {
      void retry();
    }
  }, "もう一度戦う") : null, retryFail ? React.createElement("small", {
    role: "status"
  }, "もう一度始められませんでした") : null, !pending.length && spot && run.trainLv ? React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-train-again": true,
    disabled: !trainLeft,
    onClick: () => {
      void beatQuestTrainBegin(spot, b.tier, run.trainLv, run.trainFocus, run.seed);
    }
  }, "もう一度（残り", trainLeft, "回）") : null, !pending.length ? won ? React.createElement(PlateButton, {
    "data-beat-quest-close": true,
    onClick: () => close(fromMap ? onMap : null)
  }, fromMap ? '地図へ ▶' : '戻る ▶') : React.createElement(PlateButton, {
    "data-beat-quest-close": true,
    onClick: () => close(onMap)
  }, noTrainingYet ? firstMode ? '戻る ▶' : '地図へ ▶' : '修行の場へ ▶') : null), coach ? React.createElement(BeatQuestUnlockScene, {
    title: coach[0],
    label: run.story === 1 ? '装備が解放されました' : `鍛冶場の「${coach[0]}」が解放されました`,
    badge: run.story === 1 ? '装備 解放' : '鍛冶場 解放',
    picture: BEAT_QUEST_CH1_COACH_ART[coach[1]],
    lines: [beatQuestUnlockText(coach[2])],
    dataProps: {
      'data-bq-ch1-unlock': run.story
    },
    onNext: () => setClosedCoach(coachKey)
  }) : null, dropInfo ? React.createElement(BeatQuestResultDropDetail, {
    key: dropView,
    info: dropInfo,
    party: beatQuestFieldParty(st.party, st.starter).members,
    equip: beatQuestEquipOf(st, kind === 'story' || kind === 'train'),
    busy: dropBusy,
    blocked: dropBlocked,
    failed: dropFailure,
    adventureLootGuide: adventureLootGuide,
    onClose: closeDrop,
    onTake: takeDrop
  }) : null);
};
const BEAT_QUEST_RESULT_CSS = `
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
.mhbq-result .show small{color:var(--bqr-muted);font-size:11px;font-weight:800;line-height:1.2;overflow-wrap:anywhere}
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

/* 568×320 と縦横ボタンで同じ大きさになった時も、経験値の最後の行まで初めから見える。 */
.mhbq-wide.mhbq-result .mhbq-body{container:bqr-result-main / inline-size}
@container bqr-result-main (max-width:610px){
  .mhbq-wide.mhbq-result .drops{--bqr-drop-art:64px}
  .mhbq-wide.mhbq-result .stage{flex-basis:112px;min-height:112px}
  /* 短い横画面でも、案内を読んだまま経験値の3行目まで見えるようにする。 */
  .mhbq-wide.mhbq-result .col.l:has(.bqr-exp-coach:not(:empty)){gap:3px}
  .mhbq-wide.mhbq-result .col.l:has(.bqr-exp-coach:not(:empty)) .stage{flex-basis:92px;min-height:92px}
  .mhbq-wide.mhbq-result .exp{min-height:22px;grid-template-columns:21px minmax(0,1fr) auto minmax(14px,.7fr) 31px}
  .mhbq-wide.mhbq-result .exp img{height:21px;width:21px}
}

/* 道中の取得済みの札より、いま選べる3枚を先に並べる。 */
.mhbq-result .cards .flip.taken{order:1}
@media(max-height:620px){
  .mhbq-result:not(.mhbq-wide) .mhbq-body:has(.flip:not(.taken)) .stage{height:94px}
}
.mhbq-wide.mhbq-result .mhbq-body:has(.drops) .col.l{align-self:start;width:100%}
/* 結果からだけ開く窓。横の器（縦横ボタンを含む）の実寸で本文を収め、決める板は常に見える。 */
[data-beat-quest-drop-detail]{container:bqr-drop / size;padding:8px;background:rgba(35,27,20,.82);--bqr-rarity-ink:#403c35}
[data-beat-quest-drop-detail][data-rarity="U"]{--bqr-rarity-ink:#183f70}
[data-beat-quest-drop-detail][data-rarity="R"]{--bqr-rarity-ink:#542e70}
[data-beat-quest-drop-detail][data-rarity="L"]{--bqr-rarity-ink:#653b08}
[data-beat-quest-drop-detail]>.mh-msheet-box{width:min(100%,510px);max-width:100%;height:auto;max-height:100%;padding:0;border:1px solid #9e805b;border-radius:4px;background:#dfcba4;color:#34291c;box-shadow:0 5px 0 #2b2118}
[data-beat-quest-drop-detail] .mh-msheet-hd{min-height:37px;padding:5px 10px;border:0;background:#354339 url('images/ui/beat-quest-battle/battle-header.png') center/100% 100% no-repeat;color:#fff2d3}
[data-beat-quest-drop-detail] .mh-msheet-hd h3{font:900 16px/1.2 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
[data-beat-quest-drop-detail] .mh-msheet-bd{padding:0;overflow:auto;color:#34291c}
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
const useBeatQuestBgmScene = () => {
  const [scene, setScene] = React.useState(beatQuestBgmSceneNow);
  React.useEffect(() => {
    beatQuestBgmListeners.add(setScene);
    setScene(beatQuestBgmSceneNow);
    return () => {
      beatQuestBgmListeners.delete(setScene);
    };
  }, []);
  return scene;
};
const beatQuestWeekDaysLeft = (nowMs = Date.now()) => {
  const start = Date.parse(`${beatQuestWeekKey(nowMs)}T04:00:00+09:00`);
  return Number.isFinite(start) ? Math.max(1, Math.ceil((start + 7 * 86400000 - nowMs) / 86400000)) : 7;
};
const BEAT_QUEST_DIFF_INFO = Object.freeze({
  NORMAL: Object.freeze({
    word: 'やさしい',
    pips: 1,
    foe: 'ライフ 少なめ・攻撃 弱め',
    chart: 'やさしい(長い間・強い拍が少ない)'
  }),
  HARD: Object.freeze({
    word: 'ふつう',
    pips: 2,
    foe: 'ライフ・攻撃 ふつう',
    chart: 'ふつう(16分と空中が少し)'
  }),
  EXPERT: Object.freeze({
    word: '難しい',
    pips: 3,
    foe: 'ライフ 多め・攻撃 強め',
    chart: '難しい(16分と空中が多い)'
  }),
  MASTER: Object.freeze({
    word: 'とても難しい',
    pips: 4,
    foe: 'ライフ とても多い・攻撃 とても強い',
    chart: 'とても難しい(16分の同時押しと空中)'
  }),
  HELL: Object.freeze({
    word: '最難関',
    pips: 5,
    foe: 'ライフ・攻撃 最大',
    chart: '最難関(6連符・空中が最多)'
  })
});
const beatQuestDiffReward = d => {
  const T = Math.max(1, BEAT_QUEST_DIFFS.indexOf(d) + 1),
    P = typeof BEAT_QUEST_TIER_POWER === 'object' ? BEAT_QUEST_TIER_POWER : null;
  const exp = P ? P.exp[T] : 1,
    rare = P ? P.rare[T] * P.legend[T] : 1;
  return [`経験値 ×${exp}`, rare >= 3 ? '伝説が出やすい' : rare >= 1.5 ? 'レア以上が出やすい' : rare > 1 ? 'レア以上が少し出やすい' : rare < 1 ? '戦利品は少なめ' : '', typeof beatQuestAwakeMatsOn === 'function' && beatQuestAwakeMatsOn() ? '覚醒の魂' : '', `ランキング ×${BEAT_QUEST_RANK_MUL[T] || 1}`].filter(Boolean).join('・');
};
const BEAT_QUEST_TUTORIAL_KEY = 'mh_beat_quest_tutorial_v2';
const beatQuestTutorialNormalize = raw => {
  const seen = raw && typeof raw === 'object' && Array.isArray(raw.seen) ? raw.seen.filter(x => typeof x === 'string' && /^[a-z0-9-]{1,24}$/.test(x)) : [];
  return {
    v: 1,
    seen: [...new Set(seen)].slice(0, 64)
  };
};
let beatQuestTutorialCache = null;
const beatQuestTutorialLoad = async () => {
  if (beatQuestTutorialCache) return beatQuestTutorialCache;
  try {
    beatQuestTutorialCache = beatQuestTutorialNormalize(await storeGet(BEAT_QUEST_TUTORIAL_KEY, null));
  } catch (_) {
    return null;
  }
  return beatQuestTutorialCache;
};
const beatQuestTutorialMark = async id => {
  const cur = await beatQuestTutorialLoad();
  if (!cur || cur.seen.includes(id)) return;
  beatQuestTutorialCache = beatQuestTutorialNormalize({
    seen: [...cur.seen, id]
  });
  try {
    await storeSet(BEAT_QUEST_TUTORIAL_KEY, beatQuestTutorialCache, false);
  } catch (_) {}
};
const BEAT_QUEST_TUTORIAL_STEPS = Object.freeze([{
  id: 'ep1-pick',
  who: 'takt',
  t: 'まずは技を1つ選んでください',
  sel: '[data-beat-quest-techs]',
  when: c => c.ep === 1 && c.b && !c.b.over && !(c.live && c.live.playing)
}, {
  id: 'ep1-notes',
  who: 'mua',
  t: '流れてくる音符、叩くたびに攻撃だよ！',
  sel: '[data-rhythm-play-area]',
  when: () => false
}, {
  id: 'ep1-finish',
  who: 'takt',
  t: '最後の一撃。上手に叩くほど強くなります',
  sel: '[data-beat-quest-scene=ally]',
  when: c => c.ep === 1
}, {
  id: 'ep1-guard',
  who: 'mua',
  t: '敵の攻撃も音符！叩けば防げるよ',
  sel: '[data-beat-quest-guard]',
  when: c => c.ep === 1 && c.b && !c.b.over
}, {
  id: 'ep1-exp',
  who: 'takt',
  t: '叩いた分だけ経験値が入ります',
  sel: '[data-beat-quest-run-result] .exps',
  when: c => c.resultStory === 1
}, {
  id: 'ep2-guts',
  who: 'takt',
  t: '強い技はガッツを使います。足りないときは、ためる',
  sel: '[data-beat-quest-rest-pick]',
  when: c => c.ep === 2 && c.b && !c.b.over
}, {
  id: 'ep2-order',
  who: 'mua',
  t: 'すばやさの高い順に動くんだって',
  sel: '[data-beat-quest-order-wide],[data-beat-quest-order]',
  when: c => c.ep === 2 && c.b && !c.b.over && c.b.log.length >= 1
}, {
  id: 'ep2-map',
  who: 'takt',
  t: '奥へ進むほど、主に近づきます',
  sel: '[data-beat-quest-story-ep][data-open]:not([data-done])',
  when: c => c.story && c.story.cleared.includes(1) && !c.story.cleared.includes(3)
}, {
  id: 'ep3-techs',
  who: 'takt',
  t: '戦いに持っていく技を選べます',
  sel: '[data-beat-quest-techs-open]',
  when: c => c.story && c.story.cleared.includes(2)
}, {
  id: 'drops',
  who: 'mua',
  t: '1つ選んで持って帰れるよ✨',
  sel: '[data-beat-quest-result-drops]',
  when: c => !c.noGear
}, {
  id: 'gear',
  who: 'takt',
  t: '拾った物は装備で付けられます',
  sel: '[data-beat-quest-gear-open]',
  when: c => !c.noGear && c.seen.includes('drops')
}, {
  id: 'element',
  who: 'takt',
  t: '属性の相性で、ダメージが変わります',
  sel: '.bqv-chip.good,.bqv-chip.weak',
  when: c => c.b && !c.b.over && !(c.live && c.live.playing) && !!(c.story && c.story.cleared.includes(2))
}, {
  id: 'train',
  who: 'mua',
  t: 'ここでLv上げできるっぽい！',
  sel: '[data-beat-quest-train][data-open]',
  when: () => false
}, {
  id: 'weekly',
  who: 'takt',
  t: '週替わりの強い相手です。ダメージで順位が付きます',
  sel: '[data-beat-quest-start]',
  when: c => c.story && c.story.cleared.includes(10)
}, {
  id: 'wpn-drop',
  who: 'mua',
  t: '武器だ！持たせると、その武器の技が使えるよ',
  sel: '[data-beat-quest-drop-weapon]',
  when: c => !c.noGear
}, {
  id: 'gear-slots',
  who: 'takt',
  t: '武器は技を、ほかの枠は付けているだけで効く力をくれます',
  sel: '[data-beat-quest-gear="loadout"] [data-beat-quest-gear-slots]',
  when: c => !c.noGear
}, {
  id: 'gear-sub',
  who: 'takt',
  t: 'サブ武器の技も、1本につき1つ戦いで使えます',
  sel: '[data-beat-quest-gear-subs] figure:not(.shut) [data-beat-quest-gear-sub]',
  when: c => !c.noGear && c.seen.includes('gear-slots')
}, {
  id: 'tech-wpn',
  who: 'mua',
  t: '武器の技からも選べるよ。強い技ほど譜面が難しい！',
  sel: '[data-beat-quest-tech-sheet] .mhqb-tech:has(em.wp)',
  when: c => !c.noGear
}, {
  id: 'wpn-up',
  who: 'takt',
  t: '熟練で武器の技が進化しました。前の段も選べます',
  sel: '[data-beat-quest-gear-wield]',
  when: c => !c.noGear && c.wup
}, {
  id: 'forge',
  who: 'takt',
  t: 'かけらを使うと、選んだ装備が強くなります',
  sel: '[data-beat-quest-gear-forge-tabs],[data-beat-quest-wforge-tabs]',
  when: c => !c.noGear
}]);
const BEAT_QUEST_TUTORIAL_WHO = Object.freeze({
  takt: 'タクト',
  mua: 'みゅあ'
});
const beatQuestCoachMapSeat = (stepId, el) => {
  if (stepId !== 'ep2-map') return null;
  const map = el.closest('[data-beat-quest-map][data-beat-quest-wide="1"]');
  const card = map?.querySelector('[data-beat-quest-map-card]');
  if (!card) return null;
  const turned = beatQuestCoachRotated(),
    rect = beatQuestCoachRectOf(card);
  const vw = turned ? window.innerHeight : window.innerWidth,
    vh = turned ? window.innerWidth : window.innerHeight;
  const left = Math.max(8, rect.left),
    width = Math.min(300, rect.width, vw - left - 8),
    spare = vh - rect.bottom;
  if (width < 120 || spare < 56) return null;
  const compact = spare < 88;
  return {
    left,
    width,
    top: rect.bottom + (compact ? 4 : 10),
    turned,
    compact
  };
};
const beatQuestTutorialTarget = (sel, stepId) => {
  if (typeof document === 'undefined') return null;
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (!(r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight)) continue;
    const x = Math.max(1, Math.min(window.innerWidth - 2, r.left + r.width / 2)),
      y = Math.max(1, Math.min(window.innerHeight - 2, r.top + Math.min(r.height / 2, 24)));
    const top = document.elementFromPoint(x, y);
    if (top && !el.contains(top) && !top.contains(el)) continue;
    const mapSeat = beatQuestCoachMapSeat(stepId, el);
    const shown = mapSeat?.turned ? beatQuestCoachRectOf(el) : r;
    return {
      left: shown.left,
      top: shown.top,
      width: shown.width,
      height: shown.height,
      bottom: shown.bottom,
      right: shown.right,
      mapSeat,
      dlg: !!el.closest('[role="dialog"]')
    };
  }
  return null;
};
const beatQuestCoachRotated = () => typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
const beatQuestCoachRectOf = el => beatQuestCoachRotated() && typeof RHYTHM_VIEW_ROTATION.rectOf === 'function' ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect();
const beatQuestCoachHost = () => (typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : document.body) || document.body;
const BEAT_QUEST_PLAY_GATE_STEPS = Object.freeze([{
  id: 'ep1-notes',
  who: 'mua',
  lines: ['流れてくる音符を、叩くたびに攻撃だよ！', '上手に叩くほど、ダメージが大きくなるんだって'],
  when: q => q.ep === 1 && !q.foe && !q.sup
}, {
  id: 'ep1-crit',
  who: 'takt',
  lines: ['MARVELOUS が|半分を超えると、|クリティカルが|出ることがあります。|多いほど|出やすく、|95%以上なら|必ず出て|ダメージが1.3倍', '全部 MARVELOUS なら、|もっと強い|スーパークリティカル！'],
  when: q => q.ep === 1 && !q.foe && !q.sup
}, {
  id: 'play-guard',
  who: 'mua',
  lines: ['敵の攻撃も音符で飛んでくるよ！', '叩いた分だけ、ダメージを防げるの'],
  when: q => q.ep >= 1 && q.ep <= 3 && q.foe
}, {
  id: 'play-guts',
  who: 'takt',
  lines: q => ['技を出すと、ガッツを使います。', `この技はガッツを${Math.round(Number(q.cost) || 0)}使います。`, '強い技ほど|たくさん使います。|足りなくなったら|「ためる」で|戻しましょう'],
  when: q => q.ep >= 2 && q.ep <= 3 && !q.foe && !q.sup
}, {
  id: 'play-support',
  who: 'takt',
  lines: ['回復や応援のわざも、音符を叩いて出します', '上手に叩くほど、よく効きます'],
  when: q => q.ep >= 1 && q.ep <= 3 && q.sup
}]);
const BEAT_QUEST_PLAY_GATE = {
  cur: null,
  subs: new Set()
};
const beatQuestPlayGateEmit = () => {
  BEAT_QUEST_PLAY_GATE.subs.forEach(f => {
    try {
      f(BEAT_QUEST_PLAY_GATE.cur);
    } catch (_) {}
  });
};
const beatQuestPlayGateEnd = () => {
  const cur = BEAT_QUEST_PLAY_GATE.cur;
  if (!cur) return;
  BEAT_QUEST_PLAY_GATE.cur = null;
  void beatQuestTutorialMark(cur.step.id);
  beatQuestPlayGateEmit();
  cur.resolve(true);
};
const beatQuestPlayGate = quest => {
  const tut = beatQuestTutorialCache;
  if (!quest || !quest.turn || !tut || !(Number(quest.ep) > 0)) return null;
  const step = BEAT_QUEST_PLAY_GATE_STEPS.find(x => !tut.seen.includes(x.id) && (() => {
    try {
      return x.when(quest);
    } catch (_) {
      return false;
    }
  })());
  if (!step) return null;
  if (BEAT_QUEST_PLAY_GATE.cur) beatQuestPlayGateEnd();
  return new Promise(resolve => {
    BEAT_QUEST_PLAY_GATE.cur = {
      step,
      quest,
      resolve
    };
    beatQuestPlayGateEmit();
  });
};
const BeatQuestPlayGateView = () => {
  const [cur, setCur] = React.useState(BEAT_QUEST_PLAY_GATE.cur);
  const [go, setGo] = React.useState(0);
  React.useEffect(() => {
    const f = c => setCur(c);
    BEAT_QUEST_PLAY_GATE.subs.add(f);
    setCur(BEAT_QUEST_PLAY_GATE.cur);
    return () => {
      BEAT_QUEST_PLAY_GATE.subs.delete(f);
      if (BEAT_QUEST_PLAY_GATE.cur) beatQuestPlayGateEnd();
    };
  }, []);
  React.useEffect(() => {
    if (!go) return undefined;
    const t = setTimeout(() => setGo(0), 1300);
    return () => clearTimeout(t);
  }, [go]);
  if (typeof ReactDOM === 'undefined' || !ReactDOM.createPortal || typeof document === 'undefined') return null;
  if (!cur && !go) return null;
  const next = e => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setGo(Date.now());
    beatQuestPlayGateEnd();
  };
  const lines = cur ? typeof cur.step.lines === 'function' ? cur.step.lines(cur.quest) : cur.step.lines : [];
  return ReactDOM.createPortal(React.createElement("div", {
    "data-beat-quest-play-gate": cur ? cur.step.id : 'go',
    "aria-live": "polite",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 80,
      pointerEvents: cur ? 'auto' : 'none'
    },
    onPointerDown: e => e.stopPropagation(),
    onTouchStart: e => e.stopPropagation()
  }, React.createElement("style", null, BEAT_QUEST_COACH_CSS, BEAT_QUEST_TRAVEL_CSS), cur ? React.createElement("div", {
    className: "mhbq-gate"
  }, React.createElement("div", {
    className: "mhbq-coach-bubble mhbq-gate-box",
    role: "dialog",
    "aria-label": "遊び方"
  }, React.createElement("small", null, BEAT_QUEST_TUTORIAL_WHO[cur.step.who] || ''), lines.map((t, i) => React.createElement("b", {
    key: i
  }, String(t).split('|').map((x, k) => React.createElement("span", {
    key: k,
    style: {
      display: 'inline-block'
    }
  }, x)))), React.createElement("p", {
    className: "hint"
  }, "曲は止まっています"), React.createElement(PlateButton, {
    "data-beat-quest-play-gate-next": true,
    onClick: next
  }, "次へ"))) : React.createElement("b", {
    className: "mhbq-gate-go",
    "data-beat-quest-play-gate-go": true
  }, "叩いてみて！")), beatQuestCoachHost());
};
const BeatQuestCoach = () => {
  const st = useBeatQuestStore();
  const [tut, setTut] = React.useState(beatQuestTutorialCache);
  const [story, setStory] = React.useState(null);
  const [show, setShow] = React.useState(null);
  const stRef = React.useRef(st);
  stRef.current = st;
  React.useEffect(() => {
    let alive = true;
    void beatQuestTutorialLoad().then(v => {
      if (alive) setTut(v);
    });
    const load = () => {
      void beatQuestStoryLoad().then(v => {
        if (alive) setStory(v);
      });
    };
    load();
    window.addEventListener('mh-beat-quest-story', load);
    return () => {
      alive = false;
      window.removeEventListener('mh-beat-quest-story', load);
    };
  }, []);
  React.useEffect(() => {
    if (!tut) return undefined;
    let cur = null;
    const tick = () => {
      if (document.querySelector('[data-beat-quest-train-intro]')) {
        setShow(null);
        return;
      }
      const s = stRef.current,
        b = s.battle,
        run = b && b.run;
      const live = typeof BEAT_QUEST_TURN_LIVE !== 'undefined' ? BEAT_QUEST_TURN_LIVE : null;
      const c = {
        b: b && !(run && run.ended) ? b : null,
        ep: run && !run.ended ? Number(run.story) || 0 : 0,
        resultStory: run && run.ended ? Number(run.story) || 0 : 0,
        story,
        live,
        noGear: beatQuestNoGear(),
        seen: tut.seen,
        wup: !!(s.wup && s.wup.n > 0)
      };
      if (!cur && BEAT_QUEST_TUTORIAL_STEPS.every(x => tut.seen.includes(x.id))) {
        clearInterval(id);
        return;
      }
      if (live && live.playing && !(cur && cur.id === 'ep1-notes')) {
        if (cur) {
          void beatQuestTutorialMark(cur.id);
          tut.seen.push(cur.id);
          cur = null;
          setShow(null);
        }
        if (tut.seen.includes('ep1-notes')) return;
      }
      if (cur) {
        const r = beatQuestTutorialTarget(cur.sel, cur.id);
        const off = !r || (cur.until ? cur.until(c) : !cur.when(c));
        if (off) {
          void beatQuestTutorialMark(cur.id);
          tut.seen.push(cur.id);
          cur = null;
          setShow(null);
        } else {
          setShow(o => o && o.step === cur && o.r.top === r.top && o.r.left === r.left && o.r.width === r.width && o.r.mapSeat?.top === r.mapSeat?.top && o.r.mapSeat?.left === r.mapSeat?.left && o.r.mapSeat?.width === r.mapSeat?.width && o.r.mapSeat?.turned === r.mapSeat?.turned && o.r.mapSeat?.compact === r.mapSeat?.compact ? o : {
            step: cur,
            r
          });
          return;
        }
      }
      for (const step of BEAT_QUEST_TUTORIAL_STEPS) {
        if (tut.seen.includes(step.id)) continue;
        if (live && live.playing && step.id !== 'ep1-notes') continue;
        let ok = false;
        try {
          ok = step.when(c);
        } catch (_) {
          ok = false;
        }
        if (!ok) continue;
        const r = beatQuestTutorialTarget(step.sel, step.id);
        if (!r) continue;
        cur = step;
        setShow({
          step,
          r
        });
        return;
      }
    };
    let id = 0;
    id = setInterval(tick, 200);
    tick();
    const onDown = e => {
      if (!cur || !e.target || !e.target.closest) return;
      if (e.target.closest(cur.sel)) {
        void beatQuestTutorialMark(cur.id);
        tut.seen.push(cur.id);
        cur = null;
        setShow(null);
      }
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => {
      clearInterval(id);
      document.removeEventListener('pointerdown', onDown, true);
      if (cur) void beatQuestTutorialMark(cur.id);
    };
  }, [tut, story]);
  if (!show) return null;
  const {
      step,
      r
    } = show,
    vh = typeof window !== 'undefined' ? window.innerHeight : 800,
    vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const expSeat = step.id === 'ep1-exp' && document.querySelector('[data-beat-quest-result-exp-coach]');
  if (expSeat && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal) return ReactDOM.createPortal(React.createElement("div", {
    "data-beat-quest-coach": step.id,
    "aria-live": "polite"
  }, React.createElement("div", {
    className: "mhbq-coach-bubble"
  }, React.createElement("small", null, BEAT_QUEST_TUTORIAL_WHO[step.who] || ''), React.createElement("b", null, step.t))), expSeat);
  const line = step.id === 'drops' ? document.querySelector(step.sel)?.getAttribute('data-bq-drop-capacity-coach') || step.t : step.t;
  const below = r.top < vh * 0.45;
  const bw = Math.min(300, vw - 32),
    left = Math.max(16, Math.min(vw - 16 - bw, r.left + r.width / 2 - bw / 2));
  const pad = 4;
  const seat = r.mapSeat;
  const bubble = seat ? {
    left: seat.left,
    width: seat.width,
    top: seat.top,
    ...(seat.compact ? {
      padding: '3px 6px',
      gap: 0
    } : {})
  } : {
    left,
    width: bw,
    ...(below ? {
      top: Math.min(vh - 96, r.bottom + 12)
    } : {
      bottom: Math.max(8, vh - r.top + 12)
    })
  };
  const node = React.createElement("div", {
    "data-beat-quest-coach": step.id,
    "aria-live": "polite",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: r.dlg && typeof MODAL_Z === 'object' ? MODAL_Z.dialog : 80,
      pointerEvents: 'none'
    }
  }, r.dlg ? React.createElement("style", null, BEAT_QUEST_COACH_CSS) : null, React.createElement("div", {
    className: "mhbq-coach-ring",
    style: {
      left: r.left - pad,
      top: r.top - pad,
      width: r.width + pad * 2,
      height: r.height + pad * 2
    }
  }), React.createElement("div", {
    className: `mhbq-coach-bubble${!seat && below ? ' below' : ''}`,
    style: bubble
  }, React.createElement("small", {
    style: seat?.compact ? {
      fontSize: 10,
      lineHeight: '12px'
    } : undefined
  }, BEAT_QUEST_TUTORIAL_WHO[step.who] || ''), React.createElement("b", {
    style: seat?.compact ? {
      fontSize: 12,
      lineHeight: '15px'
    } : undefined
  }, line)));
  return (r.dlg || seat?.turned) && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof rotationAwarePortalTarget === 'function' ? ReactDOM.createPortal(node, rotationAwarePortalTarget() || document.body) : node;
};
const BEAT_QUEST_COACH_CSS = `
.mhbq-coach-ring{position:fixed;border-radius:14px;border:3px solid #fde047;box-shadow:0 0 0 9999px rgba(5,3,16,.45),0 0 16px rgba(253,224,71,.7);animation:mhbqCoachPulse 1.2s ease-in-out infinite}
.mhbq-coach-bubble{position:fixed;display:flex;flex-direction:column;gap:2px;padding:8px 12px;border-radius:14px;border:2px solid #fde047;background:#1e1a36;color:#fff;box-shadow:0 4px 0 #0e0a20;animation:mhbqCoachIn .25s ease-out both}
.mhbq-coach-bubble small{font-size:11px;font-weight:900;color:#fde047}
.mhbq-coach-bubble b{font-size:15px;font-weight:900;line-height:1.4}
/* 見比べを開いた間だけ、装備枠を教える札と影を隠す。案内の進め方・既読は変えない。 */
body:has([data-beat-quest-story-equip-compare],[data-beat-quest-weapon-window]) [data-beat-quest-coach="gear-slots"]{visibility:hidden}
@keyframes mhbqCoachPulse{0%,100%{border-color:#fde047}50%{border-color:#fff}}
@keyframes mhbqCoachIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.mhbq-gate{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(5,3,16,.55)}
.mhbq-gate .mhbq-gate-box{position:relative;width:min(320px,100%);gap:6px;padding:14px 16px}
.mhbq-gate-box .hint{margin:2px 0 4px;font-size:11px;font-weight:700;color:#a5b4fc}
.mhbq-gate-go{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-size:34px;font-weight:900;color:#fde047;text-shadow:0 3px 0 #0e0a20,0 0 18px rgba(253,224,71,.6);white-space:nowrap;animation:mhbqGateGo 1.3s ease-out both}
@keyframes mhbqGateGo{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}70%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}
@media (prefers-reduced-motion:reduce){.mhbq-coach-ring,.mhbq-coach-bubble,.mhbq-gate-go{animation:none}}
`;
const BeatQuestScreen = props => React.createElement(React.Fragment, null, React.createElement(BeatQuestScreenMain, props), React.createElement("style", null, BEAT_QUEST_COACH_CSS, BEAT_QUEST_TRAVEL_CSS), React.createElement(BeatQuestCoach, null), React.createElement(BeatQuestStarterHost, null), typeof BeatQuestOpeningHost === 'function' ? React.createElement(BeatQuestOpeningHost, null) : null, React.createElement(BeatQuestLookHost, null));
const BeatQuestScreenMain = ({
  onBack,
  onPlay
}) => {
  const wide = useBeatQuestWide();
  const st = useBeatQuestStore(true);
  const [, sceneTick] = React.useState(0);
  React.useEffect(() => {
    BEAT_QUEST_SCENE_SEEN.onEnd = () => sceneTick(n => n + 1);
    return () => {
      BEAT_QUEST_SCENE_SEEN.onEnd = null;
    };
  }, []);
  const tboss = beatQuestTurnWeeklyBoss();
  const boss = {
    id: tboss.id,
    name: tboss.name,
    songId: tboss.songId,
    img: (ALL_PLAYER_MONSTERS[tboss.sp] || {}).imgUrl || '',
    weak: beatQuestElWeak(beatQuestElOf(tboss.sp))[0] || ''
  };
  const song = beatQuestSongOf(boss);
  const [diff, setDiff] = React.useState('HARD');
  const [pickSlot, setPickSlot] = React.useState(null);
  const [techOpen, setTechOpen] = React.useState(false);
  const [openAt] = React.useState(() => {
    const at = BEAT_QUEST_OPEN_AT.v;
    BEAT_QUEST_OPEN_AT.v = '';
    return at;
  });
  const [gearOpen, setGearOpen] = React.useState(() => openAt === 'gear' && !beatQuestNoGear());
  const [rankOpen, setRankOpen] = React.useState(false);
  const [mapOpen, setMapOpen] = React.useState(() => openAt === 'map');
  const [showLast, setShowLast] = React.useState(true);
  const [story, setStory] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    const load = () => {
      void beatQuestStoryLoad().then(v => {
        if (alive) setStory(v);
      });
    };
    load();
    window.addEventListener('mh-beat-quest-story', load);
    return () => {
      alive = false;
      window.removeEventListener('mh-beat-quest-story', load);
    };
  }, [mapOpen]);
  const bgmScene = beatQuestBattleBgmScene(st.battle) || (gearOpen && !beatQuestNoGear() ? 'gear' : mapOpen ? 'map' : 'home');
  React.useEffect(() => {
    beatQuestSetBgmScene(bgmScene);
  }, [bgmScene]);
  React.useEffect(() => () => beatQuestSetBgmScene('home'), []);
  const party = st.party;
  const qLocked = beatQuestStarterLocked(st.starter),
    qField = new Set(beatQuestFieldParty(party, st.starter).members);
  const el = BEAT_QUEST_ELEMENTS[boss.weak];
  const tier = Math.max(1, BEAT_QUEST_DIFFS.indexOf(diff) + 1) || 2;
  const start = () => {
    if (!song) return;
    setShowLast(false);
    void beatQuestTurnBegin(tier, story ? beatQuestStoryCurrentChapter(story) : 1);
  };
  const firstMode = openAt === 'first';
  const firstBegun = React.useRef(false);
  const firstHad = React.useRef(false);
  const [firstAgain, setFirstAgain] = React.useState(false);
  const back = () => {
    if (firstMode && !(story && story.cleared.includes(1))) BEAT_QUEST_FIRST_LEFT.v = true;
    onBack();
  };
  React.useEffect(() => {
    if (!firstMode || !story || st.battle || st.entryRead !== 'ready' || st.tavernPending) return;
    if (story.cleared.includes(1)) {
      onBack();
      return;
    }
    if (firstHad.current) {
      firstHad.current = false;
      setFirstAgain(true);
      return;
    }
    if (!firstBegun.current) {
      firstBegun.current = true;
      void beatQuestStoryBegin(1, tier);
    }
  }, [firstMode, story, !!st.battle, st.entryRead, st.tavernPending]);
  React.useEffect(() => {
    if (firstMode && st.battle) firstHad.current = true;
  }, [firstMode, !!st.battle]);
  const last = showLast ? st.last : null;
  const lastBoss = last ? BEAT_QUEST_BOSS_BY_ID[last.bossId] : null;
  if (st.entryRead === 'reading') return React.createElement(BeatQuestTavernRecoveryScreen, {
    onBack: back,
    readState: "reading"
  });
  if (st.tavernPending) return React.createElement(BeatQuestTavernRecoveryScreen, {
    onBack: back
  });
  if (st.entryRead === 'failed') return React.createElement(BeatQuestTavernRecoveryScreen, {
    onBack: back,
    readState: "failed"
  });
  if (st.battle && st.battle.over && st.battle.run && st.battle.run.ended && !(typeof beatQuestSceneDue === 'function' && beatQuestSceneDue(st.battle))) return React.createElement(BeatQuestRunResult, {
    st: st,
    story: story,
    firstMode: firstMode,
    onMap: () => setMapOpen(true),
    onGear: story?.cleared.includes(1) ? () => {
      setMapOpen(false);
      setGearOpen(true);
    } : null
  });
  if (st.battle && typeof BeatQuestBattle === 'function') return React.createElement(BeatQuestBattle, {
    st: st,
    onBack: back,
    onPlay: onPlay
  });
  if (firstMode && !(story && story.cleared.includes(1))) {
    const ep1 = beatQuestStoryEpisode(1);
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-beat-quest": true,
      "data-beat-quest-first": true,
      className: "mhbq mhbq-first"
    }, React.createElement("style", null, BEAT_QUEST_CSS), React.createElement("div", {
      style: {
        padding: '8px 16px 0'
      }
    }, React.createElement(ScreenHead, {
      title: "ビートクエスト",
      onBack: back,
      backLabel: "戻る",
      compact: true,
      right: beatQuestTurnButton()
    })), React.createElement(BeatQuestStorySaveWarning, {
      last: st.last
    }), firstAgain && !st.battle ? React.createElement("div", {
      className: "mhbq-first-again"
    }, React.createElement("p", null, "第1話", ep1 ? ` ${ep1.title}` : ''), React.createElement(PlateButton, {
      "data-beat-quest-first-again": true,
      onClick: () => {
        setFirstAgain(false);
        void beatQuestStoryBegin(1, tier);
      }
    }, "もう一度挑む")) : null);
  }
  const gearBack = () => {
    setGearOpen(false);
    if (openAt === 'gear') onBack();else if (openAt === 'map') setMapOpen(true);
  };
  const mapBack = () => {
    setMapOpen(false);
    if (openAt === 'map') onBack();
  };
  if (gearOpen && story?.cleared.includes(1) && typeof BeatQuestGearScreen === 'function') return React.createElement(BeatQuestGearScreen, {
    st: st,
    story: story,
    onBack: gearBack
  });
  if (mapOpen) return React.createElement(BeatQuestMapScreen, {
    last: st.last,
    tier: tier,
    party: party,
    trainDaily: st.trainDaily,
    adventureEquip: beatQuestEquipOf(st, true),
    starter: st.starter,
    onBack: mapBack
  });
  const chAt = beatQuestStoryChapterAt(beatQuestStoryCurrentChapter(story)) || beatQuestStoryChapterAt(1);
  const ch = chAt ? chAt.ch : null;
  const chDone = story && ch ? ch.episodes.filter(e => story.cleared.includes(chAt.base + e.no)).length : 0;
  const trainOpen = story && ch ? (BEAT_QUEST_TRAIN_SPOTS[ch.chapter] || []).filter(x => beatQuestTrainOpen(story, x)).length : 0;
  const info = BEAT_QUEST_DIFF_INFO[diff] || BEAT_QUEST_DIFF_INFO.HARD;
  const land = beatQuestMapOf(ch ? ch.chapter : 1).pic;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest": true,
    "data-beat-quest-wide": wide ? '1' : '0',
    className: `mhbq mhbq-home${wide ? ' mhbq-wide' : ''}`,
    style: {
      '--旅野': `url("${typeof mhSmallArt === 'function' ? mhSmallArt(land) : land}")`
    }
  }, React.createElement("style", null, BEAT_QUEST_CSS), React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: onBack,
    backLabel: "入口へ",
    compact: true,
    right: beatQuestTurnButton()
  })), React.createElement("div", {
    className: "mhbq-body overflow-y-auto"
  }, last && lastBoss ? React.createElement("div", {
    "data-beat-quest-result": true,
    className: "mhbq-res"
  }, React.createElement("div", {
    className: `band${last.won ? '' : ' lose'}`
  }, last.won ? `${lastBoss.name} 撃破!` : `${lastBoss.name} に逃げられた`), React.createElement("div", {
    className: "cells"
  }, React.createElement("div", null, React.createElement("small", null, "与えたダメージ"), React.createElement("b", null, last.dealt.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "防いだ"), React.createElement("b", null, last.guarded)), React.createElement("div", null, React.createElement("small", null, "必殺"), React.createElement("b", null, last.skills))), last.newBest ? React.createElement("p", {
    className: "note"
  }, "今週の最大ダメージを更新") : null, last.lvUp && last.lvUp.some(n => n > 0) ? React.createElement("p", {
    className: "note"
  }, last.lvUp.every(n => n > 0) ? '3体ともレベルアップ' : `${party.members.map((m, i) => last.lvUp[i] > 0 ? m.name || beatQuestMonName(m.sp) : '').filter(Boolean).join('・')} がレベルアップ`) : null) : null, React.createElement("div", {
    "data-beat-quest-boss": true,
    className: "mhbq-boss"
  }, React.createElement("img", {
    className: "art",
    src: boss.img,
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "tag"
  }, React.createElement("small", null, "今週のボス"), React.createElement("b", null, boss.name), React.createElement("span", null, song ? song.displayName : ''), el ? React.createElement("span", {
    className: "weak",
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      background: '#1e1a36',
      color: '#e2e8f0'
    }
  }, "弱点", React.createElement(BeatQuestElementIcon, {
    el: boss.weak,
    size: 18
  })) : null), React.createElement("ul", {
    "data-beat-quest-boss-what": true,
    className: "what"
  }, React.createElement("li", null, React.createElement("b", null, "週替わり"), React.createElement("small", null, "あと", beatQuestWeekDaysLeft(), "日")), React.createElement("li", null, React.createElement("b", null, "全員同じボス"), React.createElement("small", null, "ダメージで順位")), React.createElement("li", {
    "data-beat-quest-boss-gain": true
  }, React.createElement("b", null, "倒すと"), React.createElement("small", null, typeof beatQuestAwakeMatsOn === 'function' && beatQuestAwakeMatsOn() ? '覚醒の魂(週3つ)' : '経験値')))), React.createElement("div", {
    "data-beat-quest-party": true,
    className: "mhbq-party"
  }, party.members.map((m, i) => {
    if (!qField.has(m)) return null;
    const s = beatQuestMemberStats(m),
      lv = beatQuestLevelOf(m.exp, m.aw),
      e = BEAT_QUEST_ELEMENTS[s.el];
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-beat-quest-slot": i,
      className: "mhbq-mem",
      onClick: () => setPickSlot(i)
    }, React.createElement("span", {
      className: "pos"
    }, BEAT_QUEST_POS_LABEL[i], "のレーン"), React.createElement(BeatQuestMemberArt, {
      m: m,
      color: e.color
    }), React.createElement("b", null, m.name || beatQuestMonName(m.sp)), React.createElement("small", {
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4
      }
    }, "Lv.", lv.lv, React.createElement(BeatQuestElementIcon, {
      el: s.el,
      size: 18
    })), React.createElement(BeatQuestStatRow, {
      s: s
    }), React.createElement("span", {
      className: "bar"
    }, React.createElement("i", {
      style: {
        width: `${lv.need ? Math.round(lv.into / lv.need * 100) : 100}%`
      }
    })));
  })), React.createElement("div", {
    "data-beat-quest-diff": true,
    className: "mhbq-diff"
  }, BEAT_QUEST_DIFFS.map(d => {
    const x = BEAT_QUEST_DIFF_INFO[d] || BEAT_QUEST_DIFF_INFO.HARD;
    return React.createElement("button", {
      key: d,
      type: "button",
      "data-beat-quest-diff-pick": d,
      "aria-pressed": diff === d,
      onClick: () => setDiff(d)
    }, React.createElement("b", null, d), React.createElement("small", {
      "aria-label": x.word
    }, React.createElement("span", {
      className: "pips",
      "aria-hidden": "true"
    }, [1, 2, 3, 4, 5].map(n => React.createElement("i", {
      key: n,
      className: n <= x.pips ? 'on' : ''
    })))));
  })), React.createElement("dl", {
    "data-beat-quest-diff-info": true,
    className: "mhbq-diff-info"
  }, React.createElement("div", null, React.createElement("dt", null, "強さ"), React.createElement("dd", null, diff, " ", info.word)), React.createElement("div", null, React.createElement("dt", null, "敵"), React.createElement("dd", null, info.foe)), React.createElement("div", null, React.createElement("dt", null, "譜面"), React.createElement("dd", null, info.chart)), React.createElement("div", null, React.createElement("dt", null, "報酬"), React.createElement("dd", null, beatQuestDiffReward(diff)))), React.createElement("div", {
    className: "mhbq-best"
  }, React.createElement("small", null, "今週の最大ダメージ"), React.createElement("b", null, st.best.best.toLocaleString())), ch ? React.createElement("button", {
    type: "button",
    "data-beat-quest-story-open": true,
    className: "mhbq-story-band",
    onClick: () => setMapOpen(true)
  }, React.createElement("img", {
    src: typeof mhSmallArt === 'function' ? mhSmallArt(beatQuestMapOf(ch.chapter).pic) : beatQuestMapOf(ch.chapter).pic,
    alt: "",
    draggable: false
  }), React.createElement("span", {
    className: "txt"
  }, React.createElement("small", null, "物語 第", ch.chapter, "章"), React.createElement("b", null, ch.title)), React.createElement("span", {
    className: "num"
  }, React.createElement("b", null, chDone, "/", ch.episodes.length, "話"), React.createElement("small", null, "修行の場 ", trainOpen))) : null, React.createElement("div", {
    className: "mhbq-two"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-techs-open": true,
    onClick: () => setTechOpen(true)
  }, "技セット"), beatQuestNoGear() || !story?.cleared.includes(1) ? null : React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-gear-open": true,
    onClick: () => setGearOpen(true)
  }, "装備"), React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-rank-open": true,
    onClick: () => setRankOpen(true)
  }, "ランキング"))), React.createElement("div", {
    className: "mhbq-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-start": true,
    disabled: !song,
    onClick: start
  }, "今週のボスへ ▶︎")), pickSlot !== null ? React.createElement(BeatQuestPickSheet, {
    slot: pickSlot,
    party: party,
    st: st,
    lookOnly: qLocked,
    onClose: () => setPickSlot(null)
  }) : null, techOpen && typeof BeatQuestTechSheet === 'function' ? React.createElement(BeatQuestTechSheet, {
    party: party,
    equip: beatQuestEquipOf(st),
    onClose: () => setTechOpen(false)
  }) : null, rankOpen && typeof BeatQuestRankSheet === 'function' ? React.createElement(BeatQuestRankSheet, {
    st: st,
    onClose: () => setRankOpen(false)
  }) : null);
};
const BeatQuestPlayFx = ({
  quest,
  getMs,
  light = false
}) => {
  const hostRef = React.useRef(null);
  React.useEffect(() => {
    const host = hostRef.current;
    if (!host || !quest || !quest.cfg) return undefined;
    const cfg = quest.cfg,
      live = quest.live,
      area = host.parentElement;
    if (typeof window !== 'undefined') window.__mhBeatQuest = quest;
    const boss = BEAT_QUEST_BOSS_BY_ID[cfg.bossId] || BEAT_QUEST_BOSSES[0];
    const lanes = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
    let raf = 0,
      seen = live.seq,
      shake = 0,
      stop = false;
    const mk = (tag, css, html = '') => {
      const el = document.createElement(tag);
      el.style.cssText = css;
      if (html) el.innerHTML = html;
      return el;
    };
    const art = mk('img', 'position:absolute;left:50%;top:1%;width:78%;max-width:420px;transform:translateX(-50%);opacity:.6;z-index:0;pointer-events:none;object-fit:contain;transform-origin:50% 60%');
    art.src = boss.img;
    art.alt = '';
    art.setAttribute('data-beat-quest-art', '');
    area.insertBefore(art, area.firstChild);
    const ui = mk('div', 'position:absolute;inset:0;z-index:30;pointer-events:none;font-family:inherit');
    host.appendChild(ui);
    const bar = mk('div', 'position:absolute;left:8px;top:84px;width:150px;padding:6px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(10,8,24,.8)', `<div style="color:#fff;font:900 13px/1.3 sans-serif;white-space:nowrap">${boss.name}<span data-q-tag style="color:#fca5a5;font:700 10px/1 sans-serif;margin-left:4px">ボス</span></div>
       <div style="margin-top:4px;height:8px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden"><i data-q-bhp style="display:block;height:100%;width:100%;background:#ef4444"></i></div>
       <div data-q-bnum style="color:#fde2e2;font:700 10px/1.4 sans-serif;font-variant-numeric:tabular-nums"></div>
       <div data-q-next style="color:#cbd5e1;font:700 10px/1.4 sans-serif;display:flex;gap:3px;align-items:center"></div>`);
    bar.setAttribute('data-beat-quest-bossbar', '');
    ui.appendChild(bar);
    const $ = s => ui.querySelector(s);
    let geo = null;
    const party = mk('div', 'position:absolute;left:0;right:0;height:80px');
    party.setAttribute('data-beat-quest-party-hud', '');
    ui.appendChild(party);
    const faces = cfg.members.map(m => {
      const e = BEAT_QUEST_ELEMENTS[m.el];
      const d = mk('div', 'position:absolute;width:96px;margin-left:-48px;text-align:center', `<div data-f style="width:44px;height:44px;margin:0 auto;border-radius:12px;border:2px solid ${e.color};background:#1e1a36;overflow:hidden"><img src="${beatQuestFaceSrc(m.sp)}" alt="" style="width:100%;height:100%;object-fit:cover"></div>
         <div style="height:6px;margin:4px 24px 0;border-radius:999px;background:#2a2340;overflow:hidden"><i data-g style="display:block;height:100%;width:0;background:${e.color}"></i></div>
         <div style="color:#e2e8f0;font:700 10px/1.4 sans-serif;white-space:nowrap">${beatQuestMonName(m.sp)} Lv.${m.lv}</div>`);
      party.appendChild(d);
      return {
        d,
        f: d.querySelector('[data-f]'),
        g: d.querySelector('[data-g]')
      };
    });
    const php = mk('div', 'position:absolute;left:16px;right:104px;height:10px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden', '<i data-q-php style="display:block;height:100%;width:100%;background:#34d399"></i>');
    const mult = mk('div', 'position:absolute;right:16px;color:#fde047;font:900 20px/1 sans-serif;font-variant-numeric:tabular-nums');
    const cap = mk('div', 'position:absolute;left:12px;right:12px;height:30px;border-radius:12px;color:#fff;font:900 13px/28px sans-serif;text-align:center;white-space:nowrap;overflow:hidden;display:none');
    cap.setAttribute('data-beat-quest-cap', '');
    ui.appendChild(php);
    ui.appendChild(mult);
    ui.appendChild(cap);
    const lines = Array.from({
      length: BEAT_QUEST_SLOTS + 1
    }, () => {
      const l = mk('div', 'position:absolute;width:4px;margin-left:-2px;border-radius:2px;height:220px;background:linear-gradient(rgba(147,197,253,0),#93c5fd);opacity:0');
      ui.appendChild(l);
      return l;
    });
    const moving = [];
    const measure = () => {
      const r = area.getBoundingClientRect(),
        lineEl = area.querySelector('[data-rhythm-judgment-line]');
      if (!lineEl || !r.height) return null;
      const lr = lineEl.getBoundingClientRect(),
        y = lr.top + lr.height / 2 - r.top,
        yr = y / r.height;
      const bx = k => (typeof rhythmProjectBoundary === 'function' ? rhythmProjectBoundary(k, yr) : k / lanes) * r.width;
      const per = lanes / BEAT_QUEST_SLOTS;
      return {
        w: r.width,
        h: r.height,
        y,
        slotX: i => (bx(i * per) + bx((i + 1) * per)) / 2,
        cut: k => bx(k * per)
      };
    };
    const place = () => {
      geo = measure();
      if (!geo) return;
      party.style.top = `${Math.round(geo.y + 14)}px`;
      faces.forEach((f, i) => {
        f.d.style.left = `${Math.round(geo.slotX(i))}px`;
      });
      geo.compact = geo.h - geo.y < 156;
      php.style.top = `${Math.round(geo.y + 96)}px`;
      mult.style.top = `${Math.round(geo.y + 90)}px`;
      cap.style.top = `${Math.round(geo.compact ? geo.y + 88 : Math.min(geo.h - 34, geo.y + 116))}px`;
      lines.forEach((l, k) => {
        l.style.left = `${Math.round(geo.cut(k))}px`;
        l.style.top = `${Math.round(geo.y - 220)}px`;
      });
    };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    if (ro) ro.observe(area);
    place();
    const bossPoint = () => {
      const a = art.getBoundingClientRect(),
        r = area.getBoundingClientRect();
      return {
        x: a.left - r.left + a.width / 2,
        y: a.top - r.top + a.height * 0.42
      };
    };
    const pop = (text, x, y, big, color) => {
      const el = mk('div', `position:absolute;left:${Math.round(x)}px;top:${Math.round(y)}px;transform:translate(-50%,0);color:${color || '#fff'};font:900 ${big ? 24 : 16}px/1 sans-serif;-webkit-text-stroke:3px #1a1030;paint-order:stroke;font-variant-numeric:tabular-nums;white-space:nowrap`);
      el.textContent = text;
      ui.appendChild(el);
      moving.push({
        el,
        t0: performance.now(),
        dur: 600,
        upd: u => {
          el.style.marginTop = `${-30 * u}px`;
          el.style.opacity = String(1 - u * u);
        }
      });
    };
    let cut = null;
    const onFx = fx => {
      if (!geo) return;
      if (fx.k === 'hit') {
        shake = Math.max(shake, 0.35);
        if (light) return;
        const b = bossPoint(),
          x0 = geo.slotX(fx.slot),
          y0 = geo.y + 36,
          side = fx.slot === 0 ? -1 : fx.slot === 2 ? 1 : fx.id % 2 ? -1 : 1;
        const dot = mk('div', `position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:999px;background:${BEAT_QUEST_ELEMENTS[cfg.members[fx.slot].el].color}`);
        ui.appendChild(dot);
        moving.push({
          el: dot,
          t0: performance.now(),
          dur: 280,
          upd: u => {
            dot.style.left = `${x0 + (b.x - x0) * u}px`;
            dot.style.top = `${y0 + (b.y - y0) * u - Math.sin(u * Math.PI) * 30}px`;
          },
          done: () => pop(fx.v.toLocaleString(), b.x + side * 80, b.y + 80, false, fx.weak ? '#fde047' : '#fff')
        });
      } else if (fx.k === 'guard') {
        const ring = mk('div', `position:absolute;left:${Math.round(geo.slotX(fx.slot))}px;top:${Math.round(geo.y)}px;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:999px;border:3px solid #93c5fd`);
        ui.appendChild(ring);
        moving.push({
          el: ring,
          t0: performance.now(),
          dur: 350,
          upd: u => {
            ring.style.transform = `scale(${0.7 + u * 0.6})`;
            ring.style.opacity = String(1 - u);
          }
        });
      } else if (fx.k === 'hurt') {
        const f = faces[fx.slot];
        if (f) {
          f.f.style.background = '#7f1d1d';
          setTimeout(() => {
            f.f.style.background = '#1e1a36';
          }, 180);
        }
      } else if (fx.k === 'skill') {
        const m = cfg.members[fx.slot];
        if (cut) cut.remove();
        cut = mk('div', `position:absolute;left:12px;right:12px;top:${Math.round(geo.y + 10)}px;height:${Math.max(80, Math.round(geo.h - geo.y - 22))}px;border-radius:16px;border:2px solid #fde047;background:#3b0d0d;overflow:hidden`, `<img src="${(ALL_PLAYER_MONSTERS[m.sp] || {}).imgUrl || beatQuestFaceSrc(m.sp)}" alt="" style="position:absolute;left:8px;bottom:-6px;height:118px">
           <div style="position:absolute;right:16px;top:20px;color:#fff;font:900 24px/1.2 sans-serif;-webkit-text-stroke:4px #7c2d12;paint-order:stroke">${m.skillName}</div>
           <div style="position:absolute;right:16px;top:58px;color:#fde047;font:900 16px/1.2 sans-serif">${fx.kind === 'heal' ? `ライフ +${fx.v}` : fx.kind === 'stall' ? '次の攻撃を止めた' : '必殺!'}</div>`);
        ui.appendChild(cut);
        const c = cut;
        moving.push({
          el: c,
          t0: performance.now(),
          dur: 1200,
          upd: u => {
            c.style.opacity = u > 0.85 ? String((1 - u) / 0.15) : '1';
          },
          done: () => {
            if (fx.kind === 'blast') {
              const b = bossPoint();
              pop(fx.v.toLocaleString(), b.x, b.y + 60, true, '#fde047');
              shake = 1;
            }
          }
        });
      }
    };
    const tick = () => {
      if (stop) return;
      const ms = typeof getMs === 'function' ? getMs() : 0;
      while (seen < live.seq) {
        const fx = live.fx.find(f => f.id === seen + 1);
        seen += 1;
        if (fx) onFx(fx);
      }
      $('[data-q-bhp]').style.width = `${Math.max(0, live.bossHp / cfg.bossMax * 100)}%`;
      $('[data-q-bnum]').textContent = `${Math.round(live.bossHp).toLocaleString()} / ${cfg.bossMax.toLocaleString()}`;
      const rage = ms >= cfg.rageAt;
      $('[data-q-tag]').textContent = live.bossHp <= 0 ? '撃破' : rage ? '本気' : 'ボス';
      const ng = beatQuestNextGuard(cfg, live, ms),
        until = ng ? ng.g.a - ms : Infinity;
      const pips = 4,
        lit = !ng ? 0 : until <= 0 ? pips : Math.max(0, Math.min(pips, pips - Math.ceil(until / 4000)));
      $('[data-q-next]').innerHTML = `次の攻撃 ${Array.from({
        length: pips
      }, (_, k) => `<b style="display:inline-block;width:8px;height:8px;border-radius:999px;border:1px solid ${k < lit ? '#fecaca' : '#6b6399'};background:${k < lit ? '#f87171' : '#3b3566'}"></b>`).join('')}`;
      const guardNow = !!beatQuestGuardAt(cfg, live, ms),
        warn = ng && until > 0 && until <= BEAT_QUEST_WARN_MS;
      lines.forEach(l => {
        l.style.opacity = guardNow || warn ? '1' : '0';
      });
      const prev = cfg.guards.filter((g, i) => g.b <= ms && ms - g.b < 1200 && !live.stalled.has(i)).length > 0;
      let text = '',
        red = false;
      if (live.bossHp <= 0) text = `${boss.name} 撃破!`;else if (guardNow || warn) {
        text = 'ボスの攻撃! 守るノーツで防ぐ';
        red = true;
      } else if (prev) text = `防いだ ×${live.guarded}`;
      cap.style.display = text ? 'block' : 'none';
      cap.textContent = text;
      const hideRow = !!(geo && geo.compact && text);
      php.style.visibility = hideRow ? 'hidden' : 'visible';
      mult.style.visibility = hideRow ? 'hidden' : 'visible';
      cap.style.background = red ? '#7f1d1d' : 'rgba(0,0,0,.78)';
      cap.style.border = `1px solid ${red ? '#fca5a5' : 'rgba(255,255,255,.3)'}`;
      $('[data-q-php]').style.width = `${live.partyHp / cfg.partyMax * 100}%`;
      mult.innerHTML = `<small style="font:700 11px/1 sans-serif;color:#e2e8f0;margin-right:4px">倍率</small>×${beatQuestComboMul(live.combo).toFixed(1)}`;
      faces.forEach((f, i) => {
        f.g.style.width = `${Math.round(live.gauges[i] * 100)}%`;
        f.f.style.boxShadow = live.gauges[i] >= 0.95 ? '0 0 0 2px #fde047' : 'none';
      });
      shake = Math.max(0, shake - 0.08);
      art.style.filter = rage ? 'saturate(1.6) hue-rotate(-20deg)' : '';
      art.style.opacity = live.bossHp <= 0 ? '.18' : rage ? '.72' : '.6';
      art.style.transform = `translateX(-50%) translate(${(ms * 7 % 10 - 5) * shake}px,${(ms * 3 % 6 - 3) * shake}px)${rage ? ` scale(${1.05 + Math.sin(ms / 160) * 0.02})` : ''}`;
      const now = performance.now();
      for (let k = moving.length - 1; k >= 0; k--) {
        const o = moving[k],
          u = Math.min(1, (now - o.t0) / o.dur);
        o.upd(u);
        if (u >= 1) {
          o.el.remove();
          moving.splice(k, 1);
          if (o.done) o.done();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      stop = true;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      art.remove();
      ui.remove();
    };
  }, [quest, getMs, light]);
  return React.createElement("div", {
    ref: hostRef,
    "data-beat-quest-fx": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 30
    }
  });
};
