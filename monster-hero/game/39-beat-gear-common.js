const BEAT_GEAR_COMMON_KEY = 'mh_gear_common_v1';
const BEAT_GEAR_COMMON_LOADOUT_KEY = 'mh_gear_common_loadout_v1';
const BEAT_GEAR_COMMON_CODEX_KEY = 'mh_gear_common_book_v1';
const BEAT_GEAR_COMMON_MIGRATED_KEY = 'mh_gear_common_migrated_v1';
const BEAT_GEAR_OLD_KEYS = Object.freeze({
  dGear: 'mh_rhythm_dungeon_gear_v1',
  dLoadout: 'mh_rhythm_dungeon_loadout_v1',
  dCodex: 'mh_rhythm_dungeon_collection_v1',
  dRun: 'mh_rhythm_dungeon_run_v1',
  qGear: 'mh_beat_quest_gear_v1',
  qLoadout: 'mh_beat_quest_loadout_v1',
  qCodex: 'mh_beat_quest_gear_book_v1',
  qMats: 'mh_beat_quest_mats_v1'
});
const beatGearCommonOn = () => typeof beatQuestOpen === 'function' && beatQuestOpen() === true;
const BEAT_GEAR_SLOTS = Object.freeze([Object.freeze({
  id: 'weapon',
  name: '武器',
  battle: true,
  play: false
}), Object.freeze({
  id: 'arm',
  name: '腕',
  battle: true,
  play: true
}), Object.freeze({
  id: 'chest',
  name: '胸',
  battle: true,
  play: true
}), Object.freeze({
  id: 'charm',
  name: 'お守り',
  battle: true,
  play: true
}), Object.freeze({
  id: 'inst',
  name: '楽器',
  battle: true,
  play: false
})]);
const BEAT_GEAR_SLOT_IDS = Object.freeze(BEAT_GEAR_SLOTS.map(s => s.id));
const BEAT_GEAR_PLAY_SLOTS = Object.freeze(['arm', 'chest', 'charm']);
const BEAT_GEAR_QUEST_SLOT_MOVE = Object.freeze({
  gamble_ring: 'arm',
  mu_horn: 'charm',
  cursed_mask: 'chest',
  heavy_shield: 'chest',
  stone_pendant: 'chest'
});
const BEAT_GEAR_RARITIES = Object.freeze([Object.freeze({
  id: 'N',
  name: 'ふつう',
  color: '#e2e8f0'
}), Object.freeze({
  id: 'U',
  name: 'レア',
  color: '#60a5fa'
}), Object.freeze({
  id: 'R',
  name: 'エピック',
  color: '#c084fc'
}), Object.freeze({
  id: 'L',
  name: '伝説',
  color: '#fb923c'
})]);
const BEAT_GEAR_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_GEAR_RARITIES.map(r => [r.id, r])));
const BEAT_GEAR_RARITY_IDX = Object.freeze({
  N: 0,
  U: 1,
  R: 2,
  L: 3
});
const BEAT_GEAR_BAG_MAX = 120;
const BEAT_GEAR_PLUS_MAX = 10;
const BEAT_GEAR_MAT_MAX = 9999999;
const BEAT_GEAR_UID_RE = /^[\w-]{1,40}$/;
const beatGearBaseOf = it => {
  if (!it) return null;
  if (it.from === 'dungeon') return typeof RHYTHM_DUNGEON_GEAR_BY_ID !== 'undefined' ? RHYTHM_DUNGEON_GEAR_BY_ID[it.base] || null : null;
  if (it.from === 'quest') return typeof BEAT_QUEST_GEAR_BY_ID !== 'undefined' ? BEAT_QUEST_GEAR_BY_ID[it.base] || null : null;
  return null;
};
const beatGearSlotOf = it => {
  const b = beatGearBaseOf(it);
  if (!b) return null;
  if (it.from === 'quest') return BEAT_GEAR_QUEST_SLOT_MOVE[b.id] || b.slot;
  return b.slot;
};
const BEAT_GEAR_BATTLE_FACE = Object.freeze({
  arm: Object.freeze({
    fx: 'atk',
    label: '攻撃',
    v: Object.freeze([4, 6, 8, 10])
  }),
  chest: Object.freeze({
    fx: 'hp',
    label: '体力',
    v: Object.freeze([6, 8, 10, 14])
  }),
  charm: Object.freeze({
    fx: 'guardUp',
    label: '守り',
    v: Object.freeze([3, 4, 6, 8])
  })
});
const BEAT_GEAR_PLAY_FACE = Object.freeze({
  arm: Object.freeze({
    fx: 'score',
    v: Object.freeze([1, 1, 2, 3]),
    label: v => `点数 +${v}%`
  }),
  chest: Object.freeze({
    fx: 'life',
    v: Object.freeze([30, 45, 60, 80]),
    label: v => `最大ライフ +${v}`
  }),
  charm: Object.freeze({
    fx: 'heal',
    v: Object.freeze([10, 15, 20, 30]),
    label: v => `階ごとに回復 +${v}`
  })
});
const beatGearPlayPlusMul = plus => 1 + 0.05 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const beatGearBattlePlusMul = plus => 1 + 0.08 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const BEAT_GEAR_PLAY_SCALE = Object.freeze(['life', 'drop', 'claw', 'marvHeal', 'chainHeal']);
const beatGearBattleFx = it => {
  const b = beatGearBaseOf(it);
  if (!b) return {};
  if (it.from === 'quest') return typeof beatQuestItemFx === 'function' ? beatQuestItemFx(it) : {};
  const face = BEAT_GEAR_BATTLE_FACE[beatGearSlotOf(it)];
  if (!face) return {};
  const v = face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0];
  return {
    [face.fx]: Math.round(v / 100 * beatGearBattlePlusMul(it.plus) * 1000) / 1000
  };
};
const beatGearPlayFx = it => {
  const b = beatGearBaseOf(it);
  if (!b) return {};
  const out = {};
  if (it.from === 'dungeon') {
    const up = beatGearPlayPlusMul(it.plus);
    for (const [k, v] of Object.entries(b.fx)) out[k] = (out[k] || 0) + (BEAT_GEAR_PLAY_SCALE.includes(k) ? Math.round(v * up) : v);
    const AF = typeof RHYTHM_DUNGEON_AFFIX_BY_K !== 'undefined' ? RHYTHM_DUNGEON_AFFIX_BY_K : {};
    for (const a of Array.isArray(it.affixes) ? it.affixes : []) if (a && AF[a.k] && Number.isFinite(Number(a.v))) out[a.k] = (out[a.k] || 0) + Number(a.v);
    return out;
  }
  const face = BEAT_GEAR_PLAY_FACE[beatGearSlotOf(it)];
  if (!face) return out;
  out[face.fx] = Math.round(face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0] * beatGearPlayPlusMul(it.plus));
  return out;
};
const BEAT_GEAR_PLAY_CAP = Object.freeze({
  life: 390,
  heal: 90,
  score: 9,
  boss: 60
});
const BEAT_GEAR_PLAY_KEYS = Object.freeze(['life', 'heal', 'score', 'boss', 'curse', 'drop', 'shield', 'coverHalf', 'heavyImmune', 'claw', 'marvHeal', 'zanBoss', 'reflect', 'crown', 'extraDoor', 'chainHeal']);
const beatGearPlayStats = items => {
  const out = Object.fromEntries(BEAT_GEAR_PLAY_KEYS.map(k => [k, 0]));
  for (const it of Array.isArray(items) ? items : []) {
    if (!BEAT_GEAR_PLAY_SLOTS.includes(beatGearSlotOf(it))) continue;
    for (const [k, v] of Object.entries(beatGearPlayFx(it))) if (k in out && Number.isFinite(v)) out[k] += v;
  }
  for (const [k, cap] of Object.entries(BEAT_GEAR_PLAY_CAP)) out[k] = Math.min(cap, out[k]);
  return out;
};
const beatGearNormalizeItem = raw => {
  if (!raw || typeof raw !== 'object' || typeof raw.uid !== 'string' || !BEAT_GEAR_UID_RE.test(raw.uid)) return null;
  const it = {
    uid: raw.uid,
    base: raw.base,
    from: raw.from
  };
  const b = beatGearBaseOf(it);
  if (!b) return null;
  const plus = Number.isFinite(Number(raw.plus)) ? Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(raw.plus)))) : 0;
  const lock = raw.lock === true ? {
    lock: true
  } : {};
  const fresh = raw.isNew === true ? {
    isNew: true
  } : {};
  if (it.from === 'dungeon') {
    const one = typeof rhythmDungeonNormalizeItem === 'function' ? rhythmDungeonNormalizeItem({
      ...raw,
      plus: 0
    }) : null;
    if (!one) return null;
    return {
      uid: one.uid,
      base: one.base,
      from: 'dungeon',
      rarity: one.rarity,
      ...(plus ? {
        plus
      } : {}),
      affixes: one.affixes,
      ...(one.floor ? {
        floor: one.floor
      } : {}),
      ...lock,
      ...fresh
    };
  }
  const q = typeof beatQuestNormalizeGear === 'function' ? beatQuestNormalizeGear({
    items: [{
      ...raw
    }]
  }).items[0] : null;
  if (!q) return null;
  const {
    lock: _l,
    ...rest
  } = q;
  return {
    ...rest,
    from: 'quest',
    ...lock,
    ...fresh
  };
};
const beatGearMatNum = v => Number.isFinite(Number(v)) ? Math.max(0, Math.min(BEAT_GEAR_MAT_MAX, Math.floor(Number(v)))) : 0;
const beatGearNormalize = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const seen = new Set(),
    items = [];
  for (const x of Array.isArray(src.items) ? src.items : []) {
    const n = beatGearNormalizeItem(x);
    if (n && !seen.has(n.uid)) {
      seen.add(n.uid);
      items.push(n);
      if (items.length >= BEAT_GEAR_BAG_MAX) break;
    }
  }
  const m = src.mats && typeof src.mats === 'object' ? src.mats : {};
  return {
    v: 1,
    items,
    mats: {
      shard: beatGearMatNum(m.shard),
      stone: beatGearMatNum(m.stone),
      soul: beatGearMatNum(m.soul),
      keeper: beatGearMatNum(m.keeper)
    }
  };
};
const beatGearNormalizeLoadout = (raw, gear) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const byUid = new Map((gear && Array.isArray(gear.items) ? gear.items : []).map(it => [it.uid, it]));
  const fits = (uid, slot) => {
    const it = byUid.get(uid);
    return !!it && beatGearSlotOf(it) === slot;
  };
  const dungeon = {};
  const d = src.dungeon && typeof src.dungeon === 'object' ? src.dungeon : {};
  for (const s of BEAT_GEAR_PLAY_SLOTS) if (typeof d[s] === 'string' && fits(d[s], s)) dungeon[s] = d[s];
  const quest = {},
    used = new Set();
  const q = src.quest && typeof src.quest === 'object' && !Array.isArray(src.quest) ? src.quest : {};
  for (const [k, v] of Object.entries(q)) {
    const keyOk = typeof beatQuestKeyOk === 'function' ? beatQuestKeyOk(k) : typeof k === 'string' && k.length <= 80;
    if (!keyOk || !v || typeof v !== 'object') continue;
    const slots = {};
    for (const s of BEAT_GEAR_SLOT_IDS) if (typeof v[s] === 'string' && !used.has(v[s]) && fits(v[s], s)) {
      slots[s] = v[s];
      used.add(v[s]);
    }
    if (Object.keys(slots).length) quest[k] = slots;
  }
  return {
    dungeon,
    quest
  };
};
const beatGearCodexKey = it => it && (it.from === 'dungeon' || it.from === 'quest') ? `${it.from === 'dungeon' ? 'd' : 'q'}:${it.base}` : '';
const beatGearNormalizeCodex = (raw, gear = null) => {
  const seen = {};
  const src = raw && typeof raw === 'object' && raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen) ? raw.seen : {};
  for (const [k, v] of Object.entries(src)) {
    const m = /^([dq]):([A-Za-z0-9_]{1,40})$/.exec(k);
    const n = Number(v);
    if (!m || !Number.isFinite(n) || n < 1) continue;
    seen[k] = Math.min(99999, Math.floor(n));
    if (Object.keys(seen).length >= 800) break;
  }
  for (const it of gear && Array.isArray(gear.items) ? gear.items : []) {
    const k = beatGearCodexKey(it);
    if (k && !seen[k]) seen[k] = 1;
  }
  return {
    seen
  };
};
const beatGearMigrateValues = old => {
  const o = old && typeof old === 'object' ? old : {};
  const dG = typeof rhythmDungeonNormalizeGear === 'function' ? rhythmDungeonNormalizeGear(o.dGear) : {
    items: [],
    shards: 0
  };
  const dL = typeof rhythmDungeonNormalizeLoadout === 'function' ? rhythmDungeonNormalizeLoadout(o.dLoadout, dG) : {};
  const qG = typeof beatQuestNormalizeGear === 'function' ? beatQuestNormalizeGear(o.qGear) : {
    items: []
  };
  const qL = typeof beatQuestNormalizeLoadout === 'function' ? beatQuestNormalizeLoadout(o.qLoadout, qG) : {};
  const qM = typeof beatQuestNormalizeMats === 'function' ? beatQuestNormalizeMats(o.qMats) : {
    shard: 0,
    stone: 0,
    soul: 0,
    keeper: 0
  };
  const items = [],
    taken = new Set();
  for (const it of dG.items) {
    const {
      plus,
      ...rest
    } = it;
    items.push({
      ...rest,
      from: 'dungeon',
      ...(plus ? {
        plus: Math.min(BEAT_GEAR_PLUS_MAX, plus * 2)
      } : {})
    });
    taken.add(it.uid);
  }
  const rename = {};
  for (const it of qG.items) {
    let uid = it.uid;
    if (taken.has(uid)) {
      uid = `${uid.slice(0, 39)}q`;
      let n = 0;
      while (taken.has(uid)) uid = `${it.uid.slice(0, 36)}q${(n++).toString(36)}`.slice(0, 40);
      rename[it.uid] = uid;
    }
    taken.add(uid);
    items.push({
      ...it,
      uid,
      from: 'quest'
    });
  }
  const gear = beatGearNormalize({
    items,
    mats: {
      shard: dG.shards + qM.shard,
      stone: qM.stone,
      soul: qM.soul,
      keeper: qM.keeper
    }
  });
  const quest = {};
  for (const [k, v] of Object.entries(qL)) {
    const slots = {};
    for (const s of ['weapon', 'charm', 'deco', 'inst']) {
      const u = v[s];
      if (!u) continue;
      const uid = rename[u] || u;
      const it = gear.items.find(x => x.uid === uid);
      const to = it && beatGearSlotOf(it);
      if (to && !slots[to]) slots[to] = uid;
    }
    if (Object.keys(slots).length) quest[k] = slots;
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon: {
      ...dL
    },
    quest
  }, gear);
  const seen = {};
  const dC = typeof rhythmDungeonNormalizeCodex === 'function' ? rhythmDungeonNormalizeCodex(o.dCodex, dG) : {
    seen: {}
  };
  const qC = typeof beatQuestNormalizeCodex === 'function' ? beatQuestNormalizeCodex(o.qCodex) : {
    got: {}
  };
  for (const [k, n] of Object.entries(dC.seen || {})) seen[`d:${k}`] = n;
  for (const [k, n] of Object.entries(qC.got || {})) if (typeof BEAT_QUEST_GEAR_BY_ID === 'undefined' || BEAT_QUEST_GEAR_BY_ID[k]) seen[`q:${k}`] = n;
  const codex = beatGearNormalizeCodex({
    seen
  }, gear);
  return {
    gear,
    loadout,
    codex
  };
};
const beatGearMigrate = async (io, now = Date.now()) => {
  try {
    const mark = await io.get(BEAT_GEAR_COMMON_MIGRATED_KEY, null);
    if (mark && typeof mark === 'object' && mark.v === 1) return 'done';
    const K = BEAT_GEAR_OLD_KEYS;
    const run = await io.get(K.dRun, null);
    if (run && typeof run === 'object' && !run.ended && run.v2) return 'later';
    const old = {};
    for (const [name, key] of Object.entries(K)) if (name !== 'dRun') old[name] = await io.get(key, null);
    const next = beatGearMigrateValues(old);
    for (const [k, v] of [[BEAT_GEAR_COMMON_KEY, next.gear], [BEAT_GEAR_COMMON_LOADOUT_KEY, next.loadout], [BEAT_GEAR_COMMON_CODEX_KEY, next.codex]]) {
      if ((await io.set(k, v)) === false) return 'fail';
    }
    const t = Number.isFinite(Number(now)) ? Number(now) : 0;
    if ((await io.set(BEAT_GEAR_COMMON_MIGRATED_KEY, {
      v: 1,
      at: t,
      d: next.gear.items.filter(x => x.from === 'dungeon').length,
      q: next.gear.items.filter(x => x.from === 'quest').length
    })) === false) return 'fail';
    return 'copied';
  } catch (_) {
    return 'fail';
  }
};
const beatGearViewUids = view => new Set((view && view.gear && Array.isArray(view.gear.items) ? view.gear.items : []).map(it => it.uid));
const beatGearOwnItems = (c, from) => c.gear.items.filter(it => it.from === from);
const beatGearQuestView = c => {
  const gear = beatQuestNormalizeGear({
    items: beatGearOwnItems(c, 'quest').map(({
      from: _f,
      isNew: _n,
      ...rest
    }) => rest)
  });
  const raw = {};
  for (const [k, v] of Object.entries(c.loadout.quest)) {
    const slots = {};
    for (const uid of Object.values(v)) {
      const it = gear.items.find(x => x.uid === uid);
      const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
      if (b && !slots[b.slot]) slots[b.slot] = uid;
    }
    raw[k] = slots;
  }
  const got = {};
  for (const [k, n] of Object.entries(c.codex.seen)) if (k.startsWith('q:')) got[k.slice(2)] = n;
  return {
    gear,
    loadout: beatQuestNormalizeLoadout(raw, gear),
    codex: beatQuestNormalizeCodex({
      got
    }),
    mats: beatQuestNormalizeMats(c.mats)
  };
};
const beatGearQuestApply = (c, before, patch) => {
  let items = c.gear.items;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before);
    const old = new Map(items.map(it => [it.uid, it]));
    const next = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map(it => ({
      ...it,
      from: 'quest',
      ...(old.get(it.uid) && old.get(it.uid).isNew ? {
        isNew: true
      } : {})
    }));
    const nextUids = new Set(next.map(it => it.uid));
    items = [...items.filter(it => !nextUids.has(it.uid) && !(it.from === 'quest' && shown.has(it.uid))), ...next];
  }
  let mats = c.mats;
  if ('mats' in patch) {
    const b = before && before.mats ? before.mats : {};
    const p = patch.mats || {};
    mats = Object.fromEntries(['shard', 'stone', 'soul', 'keeper'].map(k => [k, beatGearMatNum((c.mats[k] || 0) + (beatGearMatNum(p[k]) - beatGearMatNum(b[k])))]));
  }
  const gear = beatGearNormalize({
    items,
    mats
  });
  let quest = c.loadout.quest;
  if ('loadout' in patch || 'gear' in patch) {
    const lo = 'loadout' in patch ? patch.loadout || {} : before ? before.loadout : {};
    const byUid = new Map(gear.items.map(it => [it.uid, it]));
    quest = {};
    for (const [k, v] of Object.entries(c.loadout.quest)) {
      const keep = Object.fromEntries(Object.entries(v).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'dungeon'));
      if (Object.keys(keep).length) quest[k] = keep;
    }
    for (const [k, v] of Object.entries(lo && typeof lo === 'object' ? lo : {})) {
      const slots = {
        ...(quest[k] || {})
      };
      for (const u of Object.values(v || {})) {
        const it = byUid.get(u);
        const to = it && it.from === 'quest' ? beatGearSlotOf(it) : null;
        if (to) slots[to] = u;
      }
      if (Object.keys(slots).length) quest[k] = slots;
    }
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon: c.loadout.dungeon,
    quest
  }, gear);
  let codex = c.codex;
  if ('codex' in patch) {
    const seen = Object.fromEntries(Object.entries(c.codex.seen).filter(([k]) => !k.startsWith('q:')));
    for (const [k, n] of Object.entries(patch.codex && patch.codex.got || {})) seen[`q:${k}`] = n;
    codex = {
      seen
    };
  }
  return {
    gear,
    loadout,
    codex: beatGearNormalizeCodex(codex, gear)
  };
};
const beatGearDungeonView = c => {
  const gear = rhythmDungeonNormalizeGear({
    items: beatGearOwnItems(c, 'dungeon').map(({
      from: _f,
      plus,
      ...rest
    }) => ({
      ...rest,
      plus: Math.floor((plus || 0) / 2)
    })),
    shards: c.mats.shard
  });
  const seen = {};
  for (const [k, n] of Object.entries(c.codex.seen)) if (k.startsWith('d:')) seen[k.slice(2)] = n;
  return {
    gear,
    loadout: rhythmDungeonNormalizeLoadout(c.loadout.dungeon, gear),
    codex: rhythmDungeonNormalizeCodex({
      seen
    }, gear)
  };
};
const beatGearDungeonApply = (c, before, patch) => {
  let items = c.gear.items;
  let mats = c.mats;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before);
    const old = new Map(items.map(it => [it.uid, it]));
    const bPlus = new Map((before && before.gear ? before.gear.items : []).map(it => [it.uid, it.plus || 0]));
    const next = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map(it => {
      const o = old.get(it.uid);
      const p = Math.max(0, Math.floor(Number(it.plus) || 0));
      const plus = o && o.from === 'dungeon' && bPlus.has(it.uid) && bPlus.get(it.uid) === p ? o.plus || 0 : Math.min(BEAT_GEAR_PLUS_MAX, p * 2);
      const {
        plus: _p,
        isNew,
        ...rest
      } = it;
      return {
        ...rest,
        from: 'dungeon',
        ...(plus ? {
          plus
        } : {}),
        ...(isNew === true ? {
          isNew: true
        } : {})
      };
    });
    const nextUids = new Set(next.map(it => it.uid));
    items = [...items.filter(it => !nextUids.has(it.uid) && !(it.from === 'dungeon' && shown.has(it.uid))), ...next];
    const bs = before && before.gear ? Number(before.gear.shards) || 0 : 0;
    mats = {
      ...mats,
      shard: beatGearMatNum((mats.shard || 0) + ((Number(patch.gear && patch.gear.shards) || 0) - bs))
    };
  }
  const gear = beatGearNormalize({
    items,
    mats
  });
  let dungeon = c.loadout.dungeon;
  if ('loadout' in patch || 'gear' in patch) {
    const lo = 'loadout' in patch ? patch.loadout || {} : before ? before.loadout : {};
    const byUid = new Map(gear.items.map(it => [it.uid, it]));
    dungeon = Object.fromEntries(Object.entries(c.loadout.dungeon).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'quest'));
    for (const s of BEAT_GEAR_PLAY_SLOTS) if (typeof lo[s] === 'string' && byUid.get(lo[s]) && byUid.get(lo[s]).from === 'dungeon') dungeon[s] = lo[s];
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon,
    quest: c.loadout.quest
  }, gear);
  let codex = c.codex;
  if ('codex' in patch) {
    const seen = Object.fromEntries(Object.entries(c.codex.seen).filter(([k]) => !k.startsWith('d:')));
    for (const [k, n] of Object.entries(patch.codex && patch.codex.seen || {})) seen[`d:${k}`] = n;
    codex = {
      seen
    };
  }
  return {
    gear,
    loadout,
    codex: beatGearNormalizeCodex(codex, gear)
  };
};
const BEAT_QUEST_WEAPONS_KEY = 'mh_beat_quest_weapons_v1';
const BEAT_QUEST_WIELD_KEY = 'mh_beat_quest_wield_v1';
const BEAT_QUEST_WEAPON_BAG_MAX = 120;
const BEAT_QUEST_WEAPON_STAGE_MAX = 9;
const BEAT_QUEST_WEAPON_ROLE_LV_MAX = 5;
const BEAT_QUEST_WEAPON_FORMS = Object.freeze([Object.freeze({
  id: 'sword',
  name: '剣',
  n: 1,
  u: 1,
  freq: 'common',
  f: Object.freeze({
    name: '切り返し',
    habit: 'sure',
    role: 'sure'
  })
}), Object.freeze({
  id: 'dagger',
  name: '短剣',
  n: 2,
  u: 1,
  freq: 'common',
  f: Object.freeze({
    name: '二段突き',
    habit: 'eco',
    role: 'eco'
  })
}), Object.freeze({
  id: 'stick',
  name: 'ばち',
  n: 1,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '連打',
    habit: 'eco',
    role: 'tap'
  })
}), Object.freeze({
  id: 'bell',
  name: '鈴',
  n: 2,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '鈴の音',
    habit: 'eco',
    role: 'guts'
  })
}), Object.freeze({
  id: 'staff',
  name: '杖',
  n: 3,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '癒しの光',
    habit: 'sure',
    role: 'heal'
  })
}), Object.freeze({
  id: 'bow',
  name: '弓',
  n: 3,
  u: 3,
  freq: 'common',
  f: Object.freeze({
    name: '狙い撃ち',
    habit: 'sure',
    role: 'outer'
  })
}), Object.freeze({
  id: 'gauntlet',
  name: '手甲',
  n: 4,
  u: 3,
  freq: 'normal',
  f: Object.freeze({
    name: '連撃',
    habit: 'crit',
    role: 'streak'
  })
}), Object.freeze({
  id: 'spear',
  name: '槍',
  n: 4,
  u: 4,
  freq: 'normal',
  f: Object.freeze({
    name: '突進',
    habit: 'crit',
    role: 'first'
  })
}), Object.freeze({
  id: 'flute',
  name: '笛',
  n: 5,
  u: 4,
  freq: 'normal',
  f: Object.freeze({
    name: '調べ',
    habit: 'sure',
    role: 'hold'
  })
}), Object.freeze({
  id: 'axe',
  name: '斧',
  n: 5,
  u: 5,
  freq: 'normal',
  f: Object.freeze({
    name: '叩き割り',
    habit: 'heavy',
    role: 'heavy'
  })
}), Object.freeze({
  id: 'fan',
  name: '扇',
  n: 6,
  u: 5,
  freq: 'normal',
  f: Object.freeze({
    name: '風払い',
    habit: 'sure',
    role: 'all'
  })
}), Object.freeze({
  id: 'whip',
  name: '鞭',
  n: 6,
  u: 6,
  freq: 'normal',
  f: Object.freeze({
    name: '絡め取り',
    habit: 'drain',
    role: 'stall'
  })
}), Object.freeze({
  id: 'baton',
  name: 'タクト',
  n: 7,
  u: 6,
  freq: 'rare',
  f: Object.freeze({
    name: '指揮',
    habit: 'sure',
    role: 'cheer'
  })
}), Object.freeze({
  id: 'claw',
  name: '爪',
  n: 7,
  u: 7,
  freq: 'rare',
  f: Object.freeze({
    name: '引き裂き',
    habit: 'crit',
    role: 'crit'
  })
}), Object.freeze({
  id: 'hammer',
  name: '大槌',
  n: 8,
  u: 7,
  freq: 'rare',
  f: Object.freeze({
    name: '地鳴り',
    habit: 'heavy',
    role: 'all'
  })
}), Object.freeze({
  id: 'katana',
  name: '刀',
  n: 8,
  u: 8,
  freq: 'rare',
  f: Object.freeze({
    name: '居合',
    habit: 'crit',
    role: 'flick'
  })
}), Object.freeze({
  id: 'chakram',
  name: '投げ輪',
  n: 9,
  u: 8,
  freq: 'rare',
  f: Object.freeze({
    name: '返し刃',
    habit: 'heavy',
    role: 'twice'
  })
}), Object.freeze({
  id: 'greatsword',
  name: '大剣',
  n: 9,
  u: 9,
  freq: 'vrare',
  f: Object.freeze({
    name: '断ち切り',
    habit: 'heavy',
    role: 'heavy'
  })
}), Object.freeze({
  id: 'tome',
  name: '魔導書',
  n: 7,
  u: 9,
  freq: 'vrare',
  f: Object.freeze({
    name: '詠唱',
    habit: 'heavy',
    role: 'element'
  })
}), Object.freeze({
  id: 'scythe',
  name: '鎌',
  n: 9,
  u: 7,
  freq: 'vrare',
  f: Object.freeze({
    name: '刈り取り',
    habit: 'drain',
    role: 'drain'
  })
})]);
const BEAT_QUEST_WEAPON_FORM_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_FORMS.map(f => [f.id, f])));
const BEAT_QUEST_WEAPON_FREQ_W = Object.freeze({
  common: 10,
  normal: 5,
  rare: 2,
  vrare: 1
});
const BEAT_QUEST_WEAPON_EXTRAS = Object.freeze([Object.freeze({
  id: 'el',
  name: '属性の一撃',
  habit: 'heavy',
  role: 'element'
}), Object.freeze({
  id: 'all',
  name: '総攻撃',
  habit: 'sure',
  role: 'all'
}), Object.freeze({
  id: 'guts',
  name: '気合いの拍',
  habit: 'eco',
  role: 'guts'
}), Object.freeze({
  id: 'guard',
  name: '守りの構え',
  habit: 'sure',
  role: 'guard'
})]);
const BEAT_QUEST_WEAPON_EXTRA_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_EXTRAS.map(x => [x.id, x])));
const BEAT_QUEST_WEAPON_RARITY = Object.freeze({
  N: Object.freeze({
    atk: 0.06,
    slots: Object.freeze(['n', 'u']),
    off: -2,
    cap: 0,
    add: 2,
    insc: Object.freeze([0, 1]),
    w: 55
  }),
  U: Object.freeze({
    atk: 0.10,
    slots: Object.freeze(['n', 'u', 'f']),
    off: -1,
    cap: 1,
    add: 1,
    insc: Object.freeze([1, 2]),
    w: 30
  }),
  R: Object.freeze({
    atk: 0.14,
    slots: Object.freeze(['n', 'u', 'f', 'x']),
    off: 0,
    cap: 2,
    add: 0,
    insc: Object.freeze([2, 3]),
    w: 12
  }),
  L: Object.freeze({
    atk: 0.18,
    slots: Object.freeze(['n', 'u', 'f', 'x', 'L']),
    off: 0,
    cap: 3,
    add: 0,
    insc: Object.freeze([3, 3]),
    w: 3
  })
});
const BEAT_QUEST_WEAPON_SLOTS = Object.freeze(['n', 'u', 'f', 'x', 'L']);
const BEAT_QUEST_WEAPON_SLOT_NAME = Object.freeze({
  n: '通常',
  u: '固有',
  f: '形の技',
  x: '添えの技',
  L: '伝説の技'
});
const beatQuestWeaponDanOf = (flow, stage) => {
  const s = Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(stage)) || 1));
  return flow === 'u' || flow === 'L' ? s <= 3 ? 3 : s <= 6 ? 4 : 5 : Math.min(5, Math.ceil(s / 2));
};
const BEAT_QUEST_WEAPON_DAN_POWER = Object.freeze([0, 8, 14, 24, 36, 53]);
const BEAT_QUEST_WEAPON_DAN_GUTS = Object.freeze([0, 14, 20, 26, 34, 44]);
const beatQuestWeaponFirstStageOf = (flow, dan) => {
  for (let s = 1; s <= BEAT_QUEST_WEAPON_STAGE_MAX; s++) if (beatQuestWeaponDanOf(flow, s) === dan) return s;
  return 1;
};
const beatQuestWeaponPowerOf = (flow, stage) => {
  const dan = beatQuestWeaponDanOf(flow, stage);
  const up = Math.max(0, Math.floor(Number(stage) || 1) - beatQuestWeaponFirstStageOf(flow, dan));
  return Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * (1 + 0.1 * up));
};
const beatQuestWeaponStarsOf = dan => dan <= 1 ? 1 : dan <= 3 ? 2 : 3;
const beatQuestWeaponNamesOf = sp => {
  const n = typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES && Array.isArray(HERO_ATK_NAMES[sp]) ? HERO_ATK_NAMES[sp] : null;
  const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  const u = m && m.unique && Array.isArray(m.unique.names) ? m.unique.names : null;
  return n && n.length >= 9 && u && u.length >= 9 ? {
    n,
    u
  } : null;
};
const beatQuestWeaponSpecies = () => typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES ? Object.keys(HERO_ATK_NAMES).filter(sp => !!beatQuestWeaponNamesOf(sp)) : [];
const beatQuestWeaponMonName = sp => {
  const m = typeof beatQuestMonOf === 'function' ? beatQuestMonOf(sp) : typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  return m && m.name || sp;
};
const beatQuestWeaponName = w => {
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  return f ? `${beatQuestWeaponMonName(w.sp)}の${f.name}` : '';
};
const beatQuestWeaponClampStage = s => Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(s)) || 1));
const beatQuestWeaponStartStage = (form, rarity, slot) => {
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[form],
    R = BEAT_QUEST_WEAPON_RARITY[rarity];
  if (!f || !R) return 1;
  if (slot === 'L') return beatQuestWeaponClampStage(f.u + 1);
  return beatQuestWeaponClampStage((slot === 'u' ? f.u : f.n) + R.off);
};
const beatQuestWeaponCapStage = (w, slot) => {
  if (slot === 'f' || slot === 'x') return BEAT_QUEST_WEAPON_ROLE_LV_MAX;
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form],
    R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!f || !R) return 1;
  const star = Math.max(0, Math.min(2, (Math.floor(Number(w.star)) || 1) - 1));
  if (slot === 'L') return beatQuestWeaponClampStage(f.u + 1 + R.cap + star);
  return beatQuestWeaponClampStage((slot === 'u' ? f.u : f.n) + R.cap + star);
};
const beatQuestMasteryGain = (rate, full = false) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  const g = r < 0.6 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 0.95 ? 3 : 4;
  return g + (g > 0 && full === true ? 1 : 0);
};
const beatQuestMasteryNeed = stage => 20 * Math.max(1, Math.floor(Number(stage)) || 1);
const beatQuestWeaponAddMastery = (w0, slot, gain) => {
  const g = Math.max(0, Math.floor(Number(gain)) || 0);
  if (!w0 || !Array.isArray(w0.techs) || !g) return {
    weapon: w0,
    up: null
  };
  const w = {
    ...w0,
    techs: w0.techs.map(t => ({
      ...t
    }))
  };
  const t = w.techs.find(x => x.slot === slot);
  if (!t) return {
    weapon: w0,
    up: null
  };
  const role = slot === 'f' || slot === 'x';
  const cap = beatQuestWeaponCapStage(w, slot);
  let lv = role ? t.lv || 0 : t.stage,
    m = (t.mastery || 0) + g;
  const from = lv;
  while (lv < cap && m >= beatQuestMasteryNeed(role ? lv + 1 : lv)) {
    m -= beatQuestMasteryNeed(role ? lv + 1 : lv);
    lv += 1;
  }
  if (lv >= cap) m = 0;
  if (role) t.lv = lv;else {
    if (!Number.isFinite(t.pick) || t.pick >= t.stage) t.pick = lv;
    t.stage = lv;
  }
  t.mastery = m;
  return {
    weapon: w,
    up: lv > from ? {
      slot,
      from,
      to: lv
    } : null
  };
};
const beatQuestWeaponPick = (w0, slot, stage) => {
  if (!w0 || !Array.isArray(w0.techs) || slot === 'f' || slot === 'x') return w0;
  const t0 = w0.techs.find(x => x.slot === slot);
  if (!t0) return w0;
  const lo = beatQuestWeaponStartStage(w0.form, w0.rarity, slot);
  const s = Math.max(lo, Math.min(t0.stage, Math.floor(Number(stage)) || t0.stage));
  return {
    ...w0,
    techs: w0.techs.map(t => t.slot === slot ? {
      ...t,
      pick: s
    } : t)
  };
};
const BEAT_QUEST_WEAPON_TECH_RE = /^wq:([\w-]{1,40}):(n|u|f|x|L)$/;
const beatQuestWeaponTechId = (uid, slot) => `wq:${uid}:${slot}`;
const beatQuestWeaponTechOf = (w, slot) => {
  if (!w || !Array.isArray(w.techs)) return null;
  const t = w.techs.find(x => x.slot === slot);
  if (!t) return null;
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  const names = beatQuestWeaponNamesOf(w.sp);
  if (!f || !names) return null;
  const id = beatQuestWeaponTechId(w.uid, slot);
  if (slot === 'n' || slot === 'u' || slot === 'L') {
    const flow = slot === 'n' ? 'n' : 'u';
    const s = beatQuestWeaponClampStage(Number.isFinite(t.pick) ? t.pick : t.stage);
    const dan = beatQuestWeaponDanOf(flow, s);
    return {
      id,
      name: (flow === 'n' ? names.n : names.u)[s - 1],
      kind: flow === 'n' ? 'pow' : 'wise',
      dist: [1],
      power: Math.round(beatQuestWeaponPowerOf(flow, s) * (slot === 'L' ? 1.1 : 1)),
      guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan],
      rank: dan,
      habit: flow === 'n' ? f.f.habit : 'crit',
      dan,
      stars: beatQuestWeaponStarsOf(dan),
      slot,
      stage: s,
      from: 'weapon'
    };
  }
  const base = slot === 'f' ? f.f : BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id];
  if (!base) return null;
  const dan = Math.max(1, Math.min(5, beatQuestWeaponDanOf('n', f.n)));
  const lv = Math.max(0, Math.min(BEAT_QUEST_WEAPON_ROLE_LV_MAX, Math.floor(Number(t.lv)) || 0));
  return {
    id,
    name: base.name,
    kind: base.role === 'all' ? 'wise' : 'pow',
    dist: base.role === 'all' ? [3] : [1],
    power: Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * 1.05 * (1 + 0.05 * lv)),
    guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan],
    rank: dan,
    habit: base.habit,
    role: base.role,
    dan,
    stars: beatQuestWeaponStarsOf(dan),
    slot,
    lv,
    from: 'weapon'
  };
};
const beatQuestWeaponTechs = w => w && Array.isArray(w.techs) ? BEAT_QUEST_WEAPON_SLOTS.map(s => beatQuestWeaponTechOf(w, s)).filter(Boolean) : [];
const beatQuestWeaponFx = w => {
  const R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!R) return {};
  const F = typeof BEAT_QUEST_FORGE === 'object' && BEAT_QUEST_FORGE ? BEAT_QUEST_FORGE : {
    stepUp: 0.08,
    starUp: 0.3,
    plusMax: 10
  };
  const plus = Math.max(0, Math.min(F.plusMax, Math.floor(Number(w.plus)) || 0)),
    star = Math.max(1, Math.min(3, Math.floor(Number(w.star)) || 1));
  return {
    atk: Math.round(R.atk * (1 + F.stepUp * plus) * (1 + F.starUp * (star - 1)) * 1000) / 1000
  };
};
const beatQuestWeaponPickW = (list, rnd) => {
  const sum = list.reduce((n, x) => n + x.w, 0);
  let r = rnd() * sum;
  for (const x of list) {
    r -= x.w;
    if (r < 0) return x.v;
  }
  return list[list.length - 1].v;
};
const beatQuestWeaponRollForm = (rnd = Math.random, freqs = null) => beatQuestWeaponPickW(BEAT_QUEST_WEAPON_FORMS.filter(f => !freqs || freqs.includes(f.freq)).map(f => ({
  v: f.id,
  w: BEAT_QUEST_WEAPON_FREQ_W[f.freq]
})), rnd);
const beatQuestWeaponRollRarity = (rnd = Math.random, min = 'N') => {
  const lo = ['N', 'U', 'R', 'L'].indexOf(min);
  return beatQuestWeaponPickW(['N', 'U', 'R', 'L'].filter((_, i) => i >= Math.max(0, lo)).map(id => ({
    v: id,
    w: BEAT_QUEST_WEAPON_RARITY[id].w
  })), rnd);
};
const beatQuestWeaponMake = ({
  uid,
  sp,
  form,
  rarity
}, rnd = Math.random) => {
  const R = BEAT_QUEST_WEAPON_RARITY[rarity];
  if (!R || !BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  const techs = R.slots.map(slot => {
    if (slot === 'f') return {
      slot,
      lv: 0,
      mastery: 0
    };
    if (slot === 'x') return {
      slot,
      id: BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id,
      lv: 0,
      mastery: 0
    };
    const s = beatQuestWeaponStartStage(form, rarity, slot);
    return {
      slot,
      stage: s,
      pick: s,
      mastery: 0
    };
  });
  return {
    uid: String(uid),
    sp,
    form,
    rarity,
    plus: 0,
    star: 1,
    insc: [],
    lock: false,
    isNew: true,
    techs
  };
};
const beatQuestWeaponNum = (v, lo, hi, d) => Number.isFinite(Number(v)) && v !== null && v !== '' && typeof v !== 'boolean' ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d;
const beatQuestNormalizeWeapon = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const uid = typeof raw.uid === 'string' && /^[\w-]{1,40}$/.test(raw.uid) ? raw.uid : null;
  const sp = typeof raw.sp === 'string' && beatQuestWeaponNamesOf(raw.sp) ? raw.sp : null;
  const form = typeof raw.form === 'string' && BEAT_QUEST_WEAPON_FORM_BY_ID[raw.form] ? raw.form : null;
  const rarity = typeof raw.rarity === 'string' && BEAT_QUEST_WEAPON_RARITY[raw.rarity] ? raw.rarity : null;
  if (!uid || !sp || !form || !rarity) return null;
  const w = {
    uid,
    sp,
    form,
    rarity,
    plus: beatQuestWeaponNum(raw.plus, 0, 10, 0),
    star: beatQuestWeaponNum(raw.star, 1, 3, 1),
    insc: Array.isArray(raw.insc) ? typeof beatQuestNormalizeInsc === 'function' ? beatQuestNormalizeInsc(raw.insc) : [] : [],
    lock: raw.lock === true,
    isNew: raw.isNew === true,
    techs: []
  };
  const R = BEAT_QUEST_WEAPON_RARITY[rarity],
    seen = new Set();
  const allowed = new Set([...R.slots, ...(R.add >= 1 ? ['x'] : []), ...(R.add >= 2 ? ['f'] : [])]);
  for (const t of Array.isArray(raw.techs) ? raw.techs : []) {
    if (!t || typeof t !== 'object' || !allowed.has(t.slot) || seen.has(t.slot)) continue;
    if (t.slot === 'x' && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id]) continue;
    seen.add(t.slot);
    if (t.slot === 'f' || t.slot === 'x') {
      const lv = beatQuestWeaponNum(t.lv, 0, BEAT_QUEST_WEAPON_ROLE_LV_MAX, 0);
      w.techs.push({
        slot: t.slot,
        ...(t.slot === 'x' ? {
          id: t.id
        } : {}),
        lv,
        mastery: lv >= BEAT_QUEST_WEAPON_ROLE_LV_MAX ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0)
      });
      continue;
    }
    const lo = beatQuestWeaponStartStage(form, rarity, t.slot),
      cap = beatQuestWeaponCapStage(w, t.slot);
    const stage = Math.max(lo, Math.min(cap, beatQuestWeaponNum(t.stage, 1, 9, lo)));
    const pick = Math.max(lo, Math.min(stage, beatQuestWeaponNum(t.pick, 1, 9, stage)));
    w.techs.push({
      slot: t.slot,
      stage,
      pick,
      mastery: stage >= cap ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0)
    });
  }
  for (const slot of R.slots) if (!seen.has(slot) && slot !== 'f' && slot !== 'x') {
    const s = beatQuestWeaponStartStage(form, rarity, slot);
    w.techs.push({
      slot,
      stage: s,
      pick: s,
      mastery: 0
    });
  }
  w.techs.sort((a, b) => BEAT_QUEST_WEAPON_SLOTS.indexOf(a.slot) - BEAT_QUEST_WEAPON_SLOTS.indexOf(b.slot));
  return w;
};
const BEAT_QUEST_PLAIN_WEAPON = Object.freeze({
  start: 1,
  cap: 3
});
const beatQuestNormalizePlainMastery = raw => {
  const stage = beatQuestWeaponNum(raw && raw.stage, BEAT_QUEST_PLAIN_WEAPON.start, BEAT_QUEST_PLAIN_WEAPON.cap, BEAT_QUEST_PLAIN_WEAPON.start);
  return {
    stage,
    pick: Math.max(1, Math.min(stage, beatQuestWeaponNum(raw && raw.pick, 1, 9, stage))),
    mastery: stage >= BEAT_QUEST_PLAIN_WEAPON.cap ? 0 : beatQuestWeaponNum(raw && raw.mastery, 0, 9999, 0)
  };
};
const beatQuestNormalizeWeapons = raw => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const items = [],
    seen = new Set();
  for (const x of Array.isArray(src.items) ? src.items : []) {
    const w = beatQuestNormalizeWeapon(x);
    if (w && !seen.has(w.uid) && items.length < BEAT_QUEST_WEAPON_BAG_MAX) {
      seen.add(w.uid);
      items.push(w);
    }
  }
  const scores = {};
  if (src.scores && typeof src.scores === 'object') for (const [k, v] of Object.entries(src.scores)) if ((BEAT_QUEST_WEAPON_FORM_BY_ID[k] || BEAT_QUEST_WEAPON_EXTRA_BY_ID[k]) && beatQuestWeaponNum(v, 0, 9999, 0) > 0) scores[k] = beatQuestWeaponNum(v, 0, 9999, 0);
  const plain = {};
  if (src.plain && typeof src.plain === 'object') for (const [k, v] of Object.entries(src.plain)) if (/^[\w-]{1,40}$/.test(k) && v && typeof v === 'object') plain[k] = beatQuestNormalizePlainMastery(v);
  return {
    v: 1,
    items,
    scores,
    plain
  };
};
const beatQuestNormalizeWield = (raw, weapons, spOf = null) => {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  for (const [k, uid] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || typeof uid !== 'string') continue;
    const w = byUid.get(uid);
    if (!w) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    if (sp && sp !== w.sp) continue;
    out[k] = uid;
  }
  const used = new Set();
  for (const k of Object.keys(out)) {
    if (used.has(out[k])) delete out[k];else used.add(out[k]);
  }
  return out;
};
const beatQuestWieldOf = (wield, weapons, memberKey, sp) => {
  const uid = wield && typeof wield === 'object' ? wield[memberKey] : null;
  if (!uid) return null;
  const w = (weapons && weapons.items || []).find(x => x.uid === uid) || null;
  return w && (!sp || w.sp === sp) ? w : null;
};
const MULTI_STAMP_KEY = 'mh_multi_stamps_v1';
const MULTI_STAMP_PREFS_KEY = 'mh_multi_stamp_prefs_v1';
const MULTI_STAMP_SEND_GAP_MS = 2000;
const MULTI_STAMP_SAME_MAX = 3;
const MULTI_STAMP_RECV_GAP_MS = 2000;
const MULTI_STAMP_SLOT_BASE = 8;
const MULTI_STAMP_SLOT_STEP = 4;
const MULTI_STAMP_SLOT_BUY_MAX = 2;
const MULTI_STAMP_CUSTOM_ID = 'x';
const MULTI_STAMP_CUSTOM_MAX = 10;
const MULTI_STAMP_WORD_CLAMP = Object.freeze({
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  overflowWrap: 'anywhere',
  wordBreak: 'break-all',
  lineHeight: 1.15
});
const multiStampCleanText = v => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MULTI_STAMP_CUSTOM_MAX);
const MULTI_STAMP_ASSISTANT_IDS = Object.freeze(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']);
const MULTI_STAMP_EXPRESSIONS = Object.freeze(['happy', 'excited', 'wink', 'surprise', 'troubled', 'crying', 'angry', 'normal']);
const MULTI_STAMP_START_EXPRESSION = 'happy';
const MULTI_STAMP_WORDS = Object.freeze([{
  id: 'w01',
  pack: 'base',
  text: 'よろしく！'
}, {
  id: 'w02',
  pack: 'base',
  text: 'ナイス！'
}, {
  id: 'w03',
  pack: 'base',
  text: 'すごい！'
}, {
  id: 'w04',
  pack: 'base',
  text: 'ありがとう！'
}, {
  id: 'w05',
  pack: 'base',
  text: '待って！'
}, {
  id: 'w06',
  pack: 'base',
  text: 'ドンマイ…'
}, {
  id: 'w07',
  pack: 'base',
  text: 'もう1回！'
}, {
  id: 'w08',
  pack: 'base',
  text: 'またね！'
}, {
  id: 'g01',
  pack: 'greet',
  text: 'おつかれ！'
}, {
  id: 'g02',
  pack: 'greet',
  text: 'GG！'
}, {
  id: 'g03',
  pack: 'greet',
  text: 'がんばろ！'
}, {
  id: 'g04',
  pack: 'greet',
  text: '準備OK！'
}, {
  id: 'g05',
  pack: 'greet',
  text: 'はじめまして！'
}, {
  id: 'g06',
  pack: 'greet',
  text: 'おかえり！'
}, {
  id: 'g07',
  pack: 'greet',
  text: 'ただいま！'
}, {
  id: 'g08',
  pack: 'greet',
  text: 'おはよう！'
}, {
  id: 'g09',
  pack: 'greet',
  text: 'おやすみ！'
}, {
  id: 'g10',
  pack: 'greet',
  text: 'ごめんね！'
}, {
  id: 'f01',
  pack: 'feel',
  text: '天才！'
}, {
  id: 'f02',
  pack: 'feel',
  text: 'くやしい！'
}, {
  id: 'f03',
  pack: 'feel',
  text: '強すぎ！'
}, {
  id: 'f04',
  pack: 'feel',
  text: 'ほっとした…'
}, {
  id: 'f05',
  pack: 'feel',
  text: 'うれしい！'
}, {
  id: 'f06',
  pack: 'feel',
  text: 'びっくり！'
}, {
  id: 'f07',
  pack: 'feel',
  text: 'やったー！'
}, {
  id: 'f08',
  pack: 'feel',
  text: 'たのしい！'
}, {
  id: 'f09',
  pack: 'feel',
  text: 'えっ…'
}, {
  id: 'f10',
  pack: 'feel',
  text: 'さすが！'
}, {
  id: 'b01',
  pack: 'beat',
  text: 'いい曲！'
}, {
  id: 'b02',
  pack: 'beat',
  text: 'FC！'
}, {
  id: 'b03',
  pack: 'beat',
  text: 'もう1曲！'
}, {
  id: 'b04',
  pack: 'beat',
  text: '次いこう！'
}, {
  id: 'b05',
  pack: 'beat',
  text: 'この曲好き！'
}, {
  id: 'b06',
  pack: 'beat',
  text: 'むずかしい…'
}, {
  id: 'b07',
  pack: 'beat',
  text: 'HELLいく？'
}, {
  id: 'b08',
  pack: 'beat',
  text: 'おまかせで！'
}, {
  id: 'b09',
  pack: 'beat',
  text: 'ノーツ多い！'
}, {
  id: 'b10',
  pack: 'beat',
  text: 'ノリノリ！'
}, {
  id: 'c01',
  pack: 'card',
  text: '考え中…'
}, {
  id: 'c02',
  pack: 'card',
  text: 'いい手！'
}, {
  id: 'c03',
  pack: 'card',
  text: '引きが強い！'
}, {
  id: 'c04',
  pack: 'card',
  text: '逆転だ！'
}, {
  id: 'c05',
  pack: 'card',
  text: '守りが固い！'
}, {
  id: 'c06',
  pack: 'card',
  text: '切り札！'
}, {
  id: 'c07',
  pack: 'card',
  text: 'もう1戦！'
}, {
  id: 'c08',
  pack: 'card',
  text: '計算どおり！'
}, {
  id: 'c09',
  pack: 'card',
  text: 'あぶなかった…'
}, {
  id: 'c10',
  pack: 'card',
  text: 'ナイス判断！'
}]);
const MULTI_STAMP_WORD_PACKS = Object.freeze([{
  pack: 'greet',
  name: 'あいさつ'
}, {
  pack: 'feel',
  name: '気持ち'
}, {
  pack: 'beat',
  name: 'モンヒロビート'
}, {
  pack: 'card',
  name: 'MFバトルカード'
}]);
const MULTI_STAMP_MONSTER_SETS = Object.freeze([['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham'], ['Pixie', 'Mia', 'Pandora', 'Monol', 'Oboro'], ['Plant', 'Zan', 'Eiki', 'KenshiMocchi', 'Mitarashi'], ['Ark', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni'], ['Yggdrasil', 'MelWhip', 'Melody', 'Kuromy', 'Ghost'], ['Spooky', 'Illumine', 'Dreamy', 'Kyubi', 'Orihime']]);
const MULTI_STAMP_PRICE = Object.freeze({
  face: 400,
  faceAllPer: 300,
  monster: 400,
  words: 300,
  slot: 600
});
const multiStampAssistant = id => (typeof ASSISTANTS !== 'undefined' && Array.isArray(ASSISTANTS) ? ASSISTANTS.find(a => a && a.id === id) : null) || null;
const multiStampMonster = id => {
  try {
    const m = ALL_PLAYER_MONSTERS[id];
    return m && (m.faceIconUrl || m.iconUrl) ? m : null;
  } catch (_) {
    return null;
  }
};
const multiStampFaceSrc = fid => {
  const s = String(fid || '');
  let m = /^a\.([a-z]+)\.([a-z]+)$/.exec(s);
  if (m) {
    const who = multiStampAssistant(m[1]);
    if (!who || !who.imagePrefix || !who.imageDir || !MULTI_STAMP_EXPRESSIONS.includes(m[2]) || !MULTI_STAMP_ASSISTANT_IDS.includes(m[1])) return null;
    return `${who.imageDir}/face/${who.imagePrefix}_${m[2]}.PNG`;
  }
  m = /^m\.([A-Za-z]+)$/.exec(s);
  if (m && MULTI_STAMP_MONSTER_SETS.some(set => set.includes(m[1]))) {
    const mon = multiStampMonster(m[1]);
    return mon ? mon.faceIconUrl || mon.iconUrl : null;
  }
  return null;
};
const multiStampFaceName = fid => {
  const s = String(fid || '');
  const a = /^a\.([a-z]+)\./.exec(s);
  if (a) {
    const who = multiStampAssistant(a[1]);
    return who ? who.name : '';
  }
  const m = /^m\.([A-Za-z]+)$/.exec(s);
  if (m) {
    const mon = multiStampMonster(m[1]);
    return mon ? mon.name : '';
  }
  return '';
};
const multiStampWord = wid => MULTI_STAMP_WORDS.find(w => w.id === wid) || null;
const multiStampCleanFace = v => typeof v === 'string' && v.length <= 40 && multiStampFaceSrc(v) ? v : null;
const multiStampCleanWord = v => typeof v === 'string' && (v === MULTI_STAMP_CUSTOM_ID || multiStampWord(v)) ? v : null;
const MULTI_STAMP_SHOP_OFFERS = Object.freeze([...MULTI_STAMP_ASSISTANT_IDS.map(id => ({
  id: `stamp_face_${id}`,
  kind: 'stamp',
  group: 'face',
  assistantId: id
})), {
  id: 'stamp_face_all',
  kind: 'stamp',
  group: 'faceAll'
}, ...MULTI_STAMP_MONSTER_SETS.map((set, i) => ({
  id: `stamp_mon_${i + 1}`,
  kind: 'stamp',
  group: 'monster',
  monsters: set
})), ...MULTI_STAMP_WORD_PACKS.map(p => ({
  id: `stamp_words_${p.pack}`,
  kind: 'stamp',
  group: 'words',
  pack: p.pack
})), {
  id: 'stamp_slot',
  kind: 'stamp',
  group: 'slot'
}]);
const multiStampOffer = id => MULTI_STAMP_SHOP_OFFERS.find(o => o.id === id) || null;
const multiStampDefaultSlots = () => MULTI_STAMP_ASSISTANT_IDS.map((id, i) => ({
  f: `a.${id}.${MULTI_STAMP_START_EXPRESSION}`,
  w: MULTI_STAMP_WORDS[i].id
}));
const multiStampOwnsFace = (owned, fid) => {
  const s = String(fid || '');
  const a = /^a\.([a-z]+)\.([a-z]+)$/.exec(s);
  if (a) return MULTI_STAMP_ASSISTANT_IDS.includes(a[1]) && MULTI_STAMP_EXPRESSIONS.includes(a[2]) && (a[2] === MULTI_STAMP_START_EXPRESSION || owned.includes(`stamp_face_${a[1]}`));
  const m = /^m\.([A-Za-z]+)$/.exec(s);
  if (m) return MULTI_STAMP_MONSTER_SETS.some((set, i) => set.includes(m[1]) && owned.includes(`stamp_mon_${i + 1}`)) && !!multiStampMonster(m[1]);
  return false;
};
const multiStampOwnsWord = (owned, wid) => {
  if (wid === MULTI_STAMP_CUSTOM_ID) return true;
  const w = multiStampWord(wid);
  return !!w && (w.pack === 'base' || owned.includes(`stamp_words_${w.pack}`));
};
const multiStampSlotClean = x => x.w === MULTI_STAMP_CUSTOM_ID ? {
  f: x.f,
  w: x.w,
  t: multiStampCleanText(x.t)
} : {
  f: x.f,
  w: x.w
};
const multiStampSlotLabel = x => x ? x.w === MULTI_STAMP_CUSTOM_ID ? multiStampCleanText(x.t) : (multiStampWord(x.w) || {}).text || '' : '';
const multiStampSlotKey = x => `${x.f}|${x.w}${x.w === MULTI_STAMP_CUSTOM_ID ? `|${multiStampCleanText(x.t)}` : ''}`;
const multiStampSlotMax = owned => MULTI_STAMP_SLOT_BASE + MULTI_STAMP_SLOT_STEP * Math.min(MULTI_STAMP_SLOT_BUY_MAX, owned.filter(x => x === 'stamp_slot').length);
const normalizeMultiStamps = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
  const owned = (o && Array.isArray(o.owned) ? o.owned : []).filter(x => typeof x === 'string' && multiStampOffer(x) && x !== 'stamp_face_all').slice(0, 60);
  const ownedClean = [...new Set(owned.filter(x => x !== 'stamp_slot')), ...owned.filter(x => x === 'stamp_slot').slice(0, MULTI_STAMP_SLOT_BUY_MAX)];
  const max = multiStampSlotMax(ownedClean);
  const slots = o && Array.isArray(o.slots) ? o.slots.slice(0, max).map(x => x && typeof x === 'object' && multiStampOwnsFace(ownedClean, x.f) && multiStampOwnsWord(ownedClean, x.w) && (x.w !== MULTI_STAMP_CUSTOM_ID || multiStampCleanText(x.t)) ? multiStampSlotClean(x) : null) : multiStampDefaultSlots();
  while (slots.length < max) slots.push(null);
  return {
    owned: ownedClean,
    slots
  };
};
const multiStampToStore = st => ({
  v: 1,
  owned: st.owned.slice(),
  slots: st.slots.map(x => x ? multiStampSlotClean(x) : null)
});
const normalizeMultiStampPrefs = v => ({
  pic: !(v && typeof v === 'object' && v.pic === false)
});
const multiStampOfferCost = (offer, st) => {
  if (!offer) return null;
  const owned = st.owned;
  if (offer.group === 'faceAll') {
    const miss = MULTI_STAMP_ASSISTANT_IDS.filter(id => !owned.includes(`stamp_face_${id}`)).length;
    return miss > 0 ? miss * MULTI_STAMP_PRICE.faceAllPer : null;
  }
  if (offer.group === 'slot') return owned.filter(x => x === 'stamp_slot').length < MULTI_STAMP_SLOT_BUY_MAX ? MULTI_STAMP_PRICE.slot : null;
  if (owned.includes(offer.id)) return null;
  if (offer.group === 'monster' && !offer.monsters.some(id => multiStampMonster(id))) return null;
  return offer.group === 'face' ? MULTI_STAMP_PRICE.face : offer.group === 'monster' ? MULTI_STAMP_PRICE.monster : offer.group === 'words' ? MULTI_STAMP_PRICE.words : null;
};
const multiStampApplyOffer = (offer, st) => {
  const add = offer.group === 'faceAll' ? MULTI_STAMP_ASSISTANT_IDS.map(id => `stamp_face_${id}`).filter(id => !st.owned.includes(id)) : [offer.id];
  return normalizeMultiStamps({
    owned: [...st.owned, ...add],
    slots: st.slots
  });
};
const multiStampOfferLabel = offer => {
  if (!offer) return {
    name: '',
    desc: ''
  };
  if (offer.group === 'face') {
    const who = multiStampAssistant(offer.assistantId);
    return {
      name: `${who ? who.name : ''}の表情`,
      desc: '顔が7つ増えます'
    };
  }
  if (offer.group === 'faceAll') return {
    name: '助手みんなの表情',
    desc: '8人ぶんまとめて(持っていない人の分だけ)'
  };
  if (offer.group === 'monster') {
    const names = offer.monsters.map(id => multiStampMonster(id)).filter(Boolean).map(m => m.name);
    return {
      name: `${names[0] || ''}たちの顔`,
      desc: names.join('・')
    };
  }
  if (offer.group === 'words') {
    const p = MULTI_STAMP_WORD_PACKS.find(x => x.pack === offer.pack);
    const ws = MULTI_STAMP_WORDS.filter(w => w.pack === offer.pack);
    return {
      name: `言葉「${p ? p.name : ''}」`,
      desc: `${ws.slice(0, 2).map(w => w.text).join('・')}ほか${ws.length - 2}語`
    };
  }
  if (offer.group === 'slot') return {
    name: 'よく使う枠+4',
    desc: `最大${MULTI_STAMP_SLOT_BASE + MULTI_STAMP_SLOT_STEP * MULTI_STAMP_SLOT_BUY_MAX}枠まで`
  };
  return {
    name: '',
    desc: ''
  };
};
const multiStampOfferIcons = offer => {
  if (!offer) return [];
  if (offer.group === 'face') return ['wink', 'surprise', 'crying'].map(e => multiStampFaceSrc(`a.${offer.assistantId}.${e}`)).filter(Boolean);
  if (offer.group === 'faceAll') return ['mua', 'kiki', 'dra'].map(id => multiStampFaceSrc(`a.${id}.wink`)).filter(Boolean);
  if (offer.group === 'monster') return offer.monsters.slice(0, 3).map(id => multiStampFaceSrc(`m.${id}`)).filter(Boolean);
  return [];
};
const MULTI_STAMP = (() => {
  const listeners = new Set();
  let st = normalizeMultiStamps(null);
  let prefs = normalizeMultiStampPrefs(null);
  let loaded = false;
  let sentAt = 0;
  let lastKey = '';
  let sameCount = 0;
  const recvAt = new Map();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(st);
    } catch (_) {}
  });
  const load = () => {
    if (loaded || typeof storeGet !== 'function') return;
    loaded = true;
    Promise.all([storeGet(MULTI_STAMP_KEY, null, false), storeGet(MULTI_STAMP_PREFS_KEY, null, false)]).then(([raw, p]) => {
      st = normalizeMultiStamps(raw);
      prefs = normalizeMultiStampPrefs(p);
      emit();
    }).catch(() => {});
  };
  return {
    get: () => {
      load();
      return st;
    },
    prefs: () => {
      load();
      return prefs;
    },
    subscribe: fn => {
      load();
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    reload: () => {
      loaded = false;
      load();
    },
    replace: next => {
      st = normalizeMultiStamps(multiStampToStore(next));
      emit();
    },
    setSlot: (i, slot) => {
      if (!Number.isInteger(i) || i < 0 || i >= st.slots.length) return false;
      if (slot && !(multiStampOwnsFace(st.owned, slot.f) && multiStampOwnsWord(st.owned, slot.w) && (slot.w !== MULTI_STAMP_CUSTOM_ID || multiStampCleanText(slot.t)))) return false;
      const slots = st.slots.slice();
      slots[i] = slot ? multiStampSlotClean(slot) : null;
      st = {
        ...st,
        slots
      };
      try {
        void storeSet(MULTI_STAMP_KEY, multiStampToStore(st), false);
      } catch (_) {}
      emit();
      return true;
    },
    move: (i, d) => {
      const j = i + d;
      if (!Number.isInteger(i) || j < 0 || j >= st.slots.length || i < 0 || i >= st.slots.length) return false;
      const slots = st.slots.slice();
      [slots[i], slots[j]] = [slots[j], slots[i]];
      st = {
        ...st,
        slots
      };
      try {
        void storeSet(MULTI_STAMP_KEY, multiStampToStore(st), false);
      } catch (_) {}
      emit();
      return true;
    },
    setPic: on => {
      prefs = {
        pic: !!on
      };
      try {
        void storeSet(MULTI_STAMP_PREFS_KEY, prefs, false);
      } catch (_) {}
      emit();
    },
    check: slot => {
      if (!slot || !multiStampOwnsFace(st.owned, slot.f) || !multiStampOwnsWord(st.owned, slot.w) || slot.w === MULTI_STAMP_CUSTOM_ID && !multiStampCleanText(slot.t)) return {
        ok: false,
        why: ''
      };
      if (Date.now() - sentAt < MULTI_STAMP_SEND_GAP_MS) return {
        ok: false,
        why: '少しあけてから送ってね'
      };
      if (lastKey === multiStampSlotKey(slot) && sameCount >= MULTI_STAMP_SAME_MAX) return {
        ok: false,
        why: '同じスタンプは続けて3回までです'
      };
      return {
        ok: true,
        why: ''
      };
    },
    sent: slot => {
      const k = multiStampSlotKey(slot);
      sameCount = k === lastKey ? sameCount + 1 : 1;
      lastKey = k;
      sentAt = Date.now();
    },
    accept: who => {
      const k = String(who || '');
      const now = Date.now();
      if (now - (recvAt.get(k) || 0) < MULTI_STAMP_RECV_GAP_MS) return false;
      recvAt.set(k, now);
      if (recvAt.size > 50) recvAt.clear();
      return true;
    }
  };
})();
const multiStampExchange = async offerLike => {
  const offer = multiStampOffer(offerLike && offerLike.id);
  if (!offer) return {
    ok: false,
    reason: 'unknown'
  };
  const beforePoints = await loadRhythmEventPoints();
  const stored = await storeGet(MULTI_STAMP_KEY, null, false);
  const cur = normalizeMultiStamps(stored);
  const cost = multiStampOfferCost(offer, cur);
  if (cost === null) return {
    ok: false,
    reason: 'owned'
  };
  if (!(beforePoints >= cost)) return {
    ok: false,
    reason: 'points'
  };
  const next = multiStampApplyOffer(offer, cur);
  const nextPoints = beforePoints - cost;
  const saved = await saveStoredValuesOrRollback([{
    key: RHYTHM_EVENT_POINTS_KEY,
    before: beforePoints,
    next: nextPoints
  }, {
    key: MULTI_STAMP_KEY,
    before: stored,
    next: multiStampToStore(next)
  }], storeGet, storeSet);
  if (!saved) return {
    ok: false,
    reason: 'save'
  };
  MULTI_STAMP.replace(next);
  return {
    ok: true,
    eventPoints: nextPoints,
    cost
  };
};
const useMultiStamp = () => {
  const [, setTick] = React.useState(0);
  React.useEffect(() => MULTI_STAMP.subscribe(() => setTick(n => n + 1)), []);
  return MULTI_STAMP.get();
};
function MultiStampView({
  f,
  w,
  text = '',
  size = 64,
  className = '',
  forcePic = false
}) {
  const word = multiStampWord(w);
  const label = word ? word.text : text;
  const src = forcePic || MULTI_STAMP.prefs().pic ? multiStampFaceSrc(f) : null;
  if (!src) return React.createElement("span", {
    "data-multi-stamp-text": true,
    className: className
  }, label);
  return React.createElement("span", {
    "data-multi-stamp": `${f}|${w}`,
    className: `inline-flex flex-col items-center rounded-2xl bg-white p-1 text-slate-900 shadow ${className}`,
    style: {
      width: size + 8
    }
  }, React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    loading: "lazy",
    decoding: "async",
    className: "block rounded-xl object-cover",
    style: {
      width: size,
      height: size
    }
  }), React.createElement("b", {
    "data-multi-stamp-word-text": true,
    className: "mt-0.5 block max-w-full text-center text-[11px] font-black leading-tight",
    style: MULTI_STAMP_WORD_CLAMP
  }, label));
}
const MULTI_STAMP_COLS = Object.freeze({
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  8: 'grid-cols-8'
});
function MultiStampPalette({
  onSend,
  onEdit = null,
  cols = 4,
  wide = false,
  className = ''
}) {
  const st = useMultiStamp();
  const [flash, setFlash] = React.useState(null);
  const [why, setWhy] = React.useState('');
  const press = (slot, i) => {
    const r = MULTI_STAMP.check(slot);
    if (!r.ok) {
      setWhy(r.why);
      setFlash({
        i,
        ok: false
      });
      return;
    }
    const ok = onSend({
      f: slot.f,
      w: slot.w,
      text: multiStampSlotLabel(slot)
    }) !== false;
    if (ok) MULTI_STAMP.sent(slot);
    setWhy(ok ? '' : 'いまは送れません');
    setFlash({
      i,
      ok
    });
  };
  React.useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(t);
  }, [flash]);
  const list = st.slots.map((s, i) => ({
    s,
    i
  })).filter(x => x.s);
  return React.createElement("div", {
    "data-multi-stamp-palette": true,
    className: className
  }, React.createElement("div", {
    className: `grid gap-1.5 ${MULTI_STAMP_COLS[cols] || 'grid-cols-4'} ${wide ? 'landscape:grid-cols-8 [[data-mh-view-rotation=true]_&]:grid-cols-8' : ''}`
  }, list.map(({
    s,
    i
  }) => {
    const label = multiStampSlotLabel(s);
    const src = multiStampFaceSrc(s.f);
    const hit = flash && flash.i === i;
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-multi-stamp-send": i,
      onClick: () => press(s, i),
      className: `relative min-w-0 rounded-xl border p-1 text-center active:scale-95 ${hit ? flash.ok ? 'border-emerald-300 bg-emerald-500/20' : 'border-amber-300 bg-amber-500/15' : 'border-white/15 bg-white/10'}`
    }, src && React.createElement("img", {
      src: src,
      alt: "",
      draggable: false,
      loading: "lazy",
      decoding: "async",
      className: "mx-auto block aspect-square w-full rounded-lg object-cover"
    }), React.createElement("b", {
      "data-multi-stamp-word-text": true,
      className: "mt-0.5 block text-[11px] font-black leading-tight text-white",
      style: MULTI_STAMP_WORD_CLAMP
    }, hit && flash.ok ? '✓ 送信' : label));
  }), onEdit && React.createElement("button", {
    type: "button",
    "data-multi-stamp-edit-open": true,
    onClick: onEdit,
    className: "flex min-h-[64px] min-w-0 flex-col items-center justify-center rounded-xl border border-dashed border-cyan-300/60 bg-cyan-500/10 text-[11px] font-black text-cyan-100 active:scale-95"
  }, React.createElement("span", {
    className: "text-lg leading-none"
  }, "✏️"), React.createElement("span", {
    className: "mt-1 whitespace-nowrap"
  }, "並べる・作る"))), why && React.createElement("p", {
    "data-multi-stamp-why": true,
    className: "mt-1 text-[11px] font-black text-amber-300"
  }, why));
}
function MultiStampEditor({
  onClose,
  onShop = null
}) {
  const st = useMultiStamp();
  const prefs = MULTI_STAMP.prefs();
  const [sel, setSel] = React.useState(0);
  const cur = st.slots[sel] || null;
  const [tab, setTab] = React.useState(() => cur && /^m\./.test(cur.f) ? 'monster' : 'assistant');
  const [who, setWho] = React.useState(() => {
    const a = cur && /^a\.([a-z]+)\./.exec(cur.f);
    return a ? a[1] : MULTI_STAMP_ASSISTANT_IDS[0];
  });
  const [face, setFace] = React.useState(cur ? cur.f : `a.${MULTI_STAMP_ASSISTANT_IDS[0]}.${MULTI_STAMP_START_EXPRESSION}`);
  const [word, setWord] = React.useState(cur ? cur.w : MULTI_STAMP_WORDS[0].id);
  const [freeText, setFreeText] = React.useState(cur && cur.w === MULTI_STAMP_CUSTOM_ID ? multiStampCleanText(cur.t) : '');
  const [lockNote, setLockNote] = React.useState('');
  const pickSlot = i => {
    setSel(i);
    setLockNote('');
    const s = st.slots[i];
    if (s) {
      setFace(s.f);
      setWord(s.w);
      if (s.w === MULTI_STAMP_CUSTOM_ID) setFreeText(multiStampCleanText(s.t));
      const a = /^a\.([a-z]+)\./.exec(s.f);
      if (a) {
        setTab('assistant');
        setWho(a[1]);
      } else setTab('monster');
    }
  };
  const faces = tab === 'assistant' ? MULTI_STAMP_EXPRESSIONS.map(e => `a.${who}.${e}`) : MULTI_STAMP_MONSTER_SETS.flat().filter(id => multiStampMonster(id)).map(id => `m.${id}`);
  const lockedBuy = what => setLockNote(`${what}は、ビートP交換所の「スタンプ」で買えます`);
  const canPut = multiStampOwnsFace(st.owned, face) && multiStampOwnsWord(st.owned, word) && (word !== MULTI_STAMP_CUSTOM_ID || !!multiStampCleanText(freeText));
  const max = st.slots.length;
  return React.createElement("div", {
    "data-multi-stamp-editor": true,
    className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60 landscape:items-center",
    onClick: onClose
  }, React.createElement("div", {
    className: "flex max-h-[96dvh] [[data-mh-view-rotation=true]_&]:max-h-[94vw] w-full max-w-[880px] flex-col overflow-hidden rounded-t-2xl border-t-2 border-cyan-400 bg-slate-950 text-white landscape:rounded-2xl landscape:border-2",
    style: {
      paddingBottom: 'max(8px, var(--mh-sa-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex shrink-0 items-center gap-2 px-3 pb-1 pt-2"
  }, React.createElement("b", {
    className: "flex-1 text-[15px] text-cyan-100"
  }, "😊 マイスタンプ"), onShop && React.createElement("button", {
    type: "button",
    "data-multi-stamp-shop": true,
    onClick: onShop,
    className: "min-h-[36px] rounded-xl bg-slate-800 px-2.5 text-[12px] font-black text-amber-100"
  }, "🛒 買い足す"), React.createElement("button", {
    type: "button",
    "data-multi-stamp-editor-close": true,
    onClick: onClose,
    className: "min-h-[36px] rounded-xl bg-slate-800 px-2.5 text-[12px] font-black text-slate-200"
  }, "✕ 閉じる")), React.createElement("div", {
    className: "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 landscape:flex-row landscape:overflow-hidden"
  }, React.createElement("div", {
    "data-multi-stamp-editor-left": true,
    className: "flex min-w-0 flex-col gap-2 landscape:min-h-0 landscape:w-[46%] landscape:shrink-0 landscape:overflow-y-auto"
  }, React.createElement("section", {
    className: "rounded-xl border border-slate-700 bg-slate-900 p-2"
  }, React.createElement("p", {
    className: "mb-1.5 flex items-center gap-1 text-[12px] font-black"
  }, "⭐ よく使う", React.createElement("small", {
    className: "text-[11px] text-slate-400"
  }, "(並べた順にチャットへ出ます・", st.slots.filter(Boolean).length, "/", max, "枠)")), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5 landscape:grid-cols-5"
  }, st.slots.map((s, i) => React.createElement("button", {
    key: i,
    type: "button",
    "data-multi-stamp-slot": i,
    "aria-pressed": sel === i,
    onClick: () => pickSlot(i),
    className: `relative min-w-0 rounded-xl border p-1 text-center ${sel === i ? 'border-cyan-300 bg-cyan-500/15 ring-2 ring-cyan-300/40' : s ? 'border-white/15 bg-white/10' : 'border-dashed border-slate-600 bg-transparent'}`
  }, React.createElement("span", {
    className: "absolute left-1 top-0.5 text-[10px] font-black text-cyan-200"
  }, i + 1), s ? React.createElement(React.Fragment, null, React.createElement("img", {
    src: multiStampFaceSrc(s.f) || undefined,
    alt: "",
    draggable: false,
    loading: "lazy",
    decoding: "async",
    className: "mx-auto block aspect-square w-full rounded-lg object-cover"
  }), React.createElement("b", {
    "data-multi-stamp-word-text": true,
    className: "mt-0.5 block text-[10.5px] font-black leading-tight",
    style: MULTI_STAMP_WORD_CLAMP
  }, multiStampSlotLabel(s))) : React.createElement("span", {
    className: "flex aspect-[4/5] items-center justify-center text-xl text-slate-500"
  }, "＋")))), React.createElement("div", {
    className: "mt-1.5 flex gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-multi-stamp-move": "-1",
    disabled: sel <= 0,
    onClick: () => {
      if (MULTI_STAMP.move(sel, -1)) setSel(sel - 1);
    },
    className: "min-h-[36px] flex-1 rounded-lg bg-slate-800 text-[12px] font-black disabled:opacity-40"
  }, "◀ 前へ"), React.createElement("button", {
    type: "button",
    "data-multi-stamp-move": "1",
    disabled: sel >= max - 1,
    onClick: () => {
      if (MULTI_STAMP.move(sel, 1)) setSel(sel + 1);
    },
    className: "min-h-[36px] flex-1 rounded-lg bg-slate-800 text-[12px] font-black disabled:opacity-40"
  }, "後ろへ ▶"), React.createElement("button", {
    type: "button",
    "data-multi-stamp-clear": true,
    disabled: !cur,
    onClick: () => MULTI_STAMP.setSlot(sel, null),
    className: "min-h-[36px] flex-1 rounded-lg bg-slate-800 text-[12px] font-black text-rose-200 disabled:opacity-40"
  }, "外す"))), React.createElement("section", {
    "data-multi-stamp-preview": true,
    className: "flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900 p-2 landscape:order-first"
  }, React.createElement(MultiStampView, {
    f: face,
    w: word,
    text: multiStampCleanText(freeText),
    size: 76,
    forcePic: true
  }), React.createElement("div", {
    className: "flex min-w-0 flex-1 flex-col gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-multi-stamp-put": true,
    disabled: !canPut,
    onClick: () => MULTI_STAMP.setSlot(sel, {
      f: face,
      w: word,
      t: freeText
    }),
    className: "min-h-[44px] rounded-xl bg-gradient-to-b from-cyan-500 to-cyan-700 px-2 text-[13px] font-black disabled:opacity-40"
  }, "⭐ ", sel + 1, "番に入れる"), lockNote && React.createElement("p", {
    "data-multi-stamp-lock-note": true,
    className: "text-[11px] font-black leading-snug text-amber-200",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "🔒 ", lockNote))), React.createElement("button", {
    type: "button",
    "data-multi-stamp-pic": true,
    "aria-pressed": prefs.pic,
    onClick: () => MULTI_STAMP.setPic(!prefs.pic),
    className: `min-h-[38px] rounded-xl px-2 text-[12px] font-black ${prefs.pic ? 'bg-emerald-600 text-white' : 'border border-white/15 bg-slate-800 text-slate-300'}`
  }, "届いたスタンプを絵で出す ", prefs.pic ? 'ON' : 'OFF(言葉だけ)')), React.createElement("section", {
    "data-multi-stamp-editor-right": true,
    className: "min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 p-2 landscape:min-h-0 landscape:overflow-y-auto"
  }, React.createElement("p", {
    className: "mb-1.5 text-[12px] font-black"
  }, "✏️ ", sel + 1, "番を作る:顔 × 言葉"), React.createElement("div", {
    className: "mb-1.5 grid grid-cols-2 gap-1"
  }, [['assistant', '助手'], ['monster', 'モンスター']].map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    "data-multi-stamp-tab": k,
    "aria-pressed": tab === k,
    onClick: () => setTab(k),
    className: `min-h-[34px] rounded-lg text-[12px] font-black ${tab === k ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'}`
  }, label))), tab === 'assistant' && React.createElement("div", {
    className: "mb-1.5 grid grid-cols-8 gap-1"
  }, MULTI_STAMP_ASSISTANT_IDS.map(id => React.createElement("button", {
    key: id,
    type: "button",
    "data-multi-stamp-who": id,
    "aria-pressed": who === id,
    "aria-label": multiStampFaceName(`a.${id}.normal`),
    onClick: () => setWho(id),
    className: `min-w-0 rounded-lg p-0.5 ${who === id ? 'bg-cyan-600' : 'bg-slate-800'}`
  }, React.createElement("img", {
    src: multiStampFaceSrc(`a.${id}.${MULTI_STAMP_START_EXPRESSION}`) || undefined,
    alt: "",
    draggable: false,
    loading: "lazy",
    decoding: "async",
    className: "mx-auto block aspect-square w-full rounded-full object-cover"
  })))), React.createElement("div", {
    className: "mb-2 grid grid-cols-8 gap-1"
  }, faces.map(fid => {
    const own = multiStampOwnsFace(st.owned, fid);
    return React.createElement("button", {
      key: fid,
      type: "button",
      "data-multi-stamp-face": fid,
      "aria-pressed": face === fid,
      onClick: () => {
        if (own) {
          setFace(fid);
          setLockNote('');
        } else lockedBuy(tab === 'assistant' ? 'この表情' : 'このモンスターの顔');
      },
      className: `relative min-w-0 rounded-lg border ${face === fid ? 'border-cyan-300 ring-2 ring-cyan-300/40' : 'border-white/10'} bg-white/5`
    }, React.createElement("img", {
      src: multiStampFaceSrc(fid) || undefined,
      alt: "",
      draggable: false,
      loading: "lazy",
      decoding: "async",
      className: `block aspect-square w-full rounded-lg object-cover ${own ? '' : 'opacity-30'}`
    }), !own && React.createElement("span", {
      "aria-hidden": "true",
      className: "absolute right-0.5 top-0 text-[11px]"
    }, "🔒"));
  })), React.createElement("div", {
    "data-multi-stamp-free": true,
    className: `mb-2 rounded-xl border p-2 ${word === MULTI_STAMP_CUSTOM_ID ? 'border-cyan-300 bg-cyan-500/10' : 'border-slate-700'}`
  }, React.createElement("label", {
    htmlFor: "multi-stamp-free-input",
    className: "mb-1 block text-[12px] font-black text-cyan-100"
  }, "✏️ 自分で文字を打つ", React.createElement("small", {
    className: "ml-1 text-[11px] text-slate-400"
  }, "(全角", MULTI_STAMP_CUSTOM_MAX, "文字まで・1行)")), React.createElement("input", {
    id: "multi-stamp-free-input",
    "data-multi-stamp-free-input": true,
    value: freeText,
    maxLength: MULTI_STAMP_CUSTOM_MAX,
    autoComplete: "off",
    enterKeyHint: "done",
    onFocus: () => setWord(MULTI_STAMP_CUSTOM_ID),
    onChange: e => {
      setFreeText(e.target.value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, MULTI_STAMP_CUSTOM_MAX));
      setWord(MULTI_STAMP_CUSTOM_ID);
      setLockNote('');
    },
    placeholder: "例:いくぞ！",
    className: "min-h-[44px] w-full min-w-0 rounded-xl border border-white/20 bg-slate-950 px-3 text-base font-bold text-white"
  })), React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, MULTI_STAMP_WORDS.map(wd => {
    const own = multiStampOwnsWord(st.owned, wd.id);
    return React.createElement("button", {
      key: wd.id,
      type: "button",
      "data-multi-stamp-word": wd.id,
      "aria-pressed": word === wd.id,
      onClick: () => {
        if (own) {
          setWord(wd.id);
          setLockNote('');
        } else lockedBuy('この言葉');
      },
      className: `min-h-[34px] whitespace-nowrap rounded-full px-2.5 text-[12px] font-black ${word === wd.id ? 'bg-cyan-600 text-white' : own ? 'bg-slate-800 text-slate-100' : 'bg-slate-800/60 text-slate-500'}`
    }, own ? '' : '🔒', wd.text);
  }))))));
}
function MultiStampShopList({
  points = 0,
  busy = false,
  disabled = false,
  openSheet,
  onExchange,
  onZoomIcon = null
}) {
  const st = useMultiStamp();
  const [edit, setEdit] = React.useState(false);
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "data-multi-stamp-shop-edit": true,
    onClick: () => setEdit(true),
    className: "col-span-full min-h-[44px] rounded-xl border border-cyan-300/50 bg-cyan-500/15 px-3 text-[13px] font-black text-cyan-100 active:scale-95"
  }, "😊 マイスタンプを開く(並べる・作る)"), React.createElement("p", {
    "data-multi-stamp-shop-note": true,
    className: "col-span-full -mt-1 text-[11px] font-bold leading-snug text-slate-300",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "顔と言葉を組み合わせて、マルチのチャットで送れます。買った顔・言葉は、相手が持っていなくても絵で見えます"), MULTI_STAMP_SHOP_OFFERS.map(offer => {
    const cost = multiStampOfferCost(offer, st);
    if (offer.group === 'monster' && !offer.monsters.some(id => multiStampMonster(id))) return null;
    const label = multiStampOfferLabel(offer);
    const icons = multiStampOfferIcons(offer);
    const owned = cost === null;
    const shownCost = owned ? offer.group === 'faceAll' ? MULTI_STAMP_PRICE.faceAllPer * MULTI_STAMP_ASSISTANT_IDS.length : offer.group === 'slot' ? MULTI_STAMP_PRICE.slot : offer.group === 'face' ? MULTI_STAMP_PRICE.face : offer.group === 'monster' ? MULTI_STAMP_PRICE.monster : MULTI_STAMP_PRICE.words : cost;
    const item = {
      id: offer.id,
      name: label.name,
      emoji: offer.group === 'slot' ? '⭐' : offer.group === 'words' ? '💬' : '😊',
      icon: icons[0] || undefined,
      type: 'stamp',
      currency: 'beatPoint',
      cost: shownCost,
      desc: label.desc
    };
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-multi-stamp-offer': offer.id
      },
      item: item,
      owned: owned,
      comingSoon: false,
      canBuy: !owned && points >= shownCost && !busy,
      disabled: disabled,
      onZoom: () => onZoomIcon && icons[0] && onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchange ? onExchange(offer, 1) : false
      }),
      middle: React.createElement("span", {
        "data-multi-stamp-offer-desc": true,
        className: "block px-1 text-center text-[10px] font-bold leading-tight text-slate-300",
        style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
      }, typeof jaWrap === 'function' ? jaWrap(label.desc) : label.desc)
    });
  }), edit && React.createElement(MultiStampEditor, {
    onClose: () => setEdit(false)
  }));
}
const raidRhythmClampTier = (adapter, tierIndex) => Math.min(Math.max(Math.floor(Number(tierIndex) || 0), 0), Math.max(0, (adapter && adapter.tierCount || 1) - 1));
const raidRhythmDamageOf = (adapter, result, difficulty) => adapter && typeof adapter.damageOf === 'function' ? adapter.damageOf(result, difficulty) : raidJackRhythmDamageOf(result, difficulty);
const raidRhythmBannerOf = (adapter, tierIndex) => adapter ? {
  icon: adapter.icon || '🎃',
  tierName: adapter.tierAt(raidRhythmClampTier(adapter, tierIndex)).name
} : null;
const raidRhythmLifeInfo = async (adapter, tierIndex, eventId) => {
  try {
    const totals = await Promise.race([adapter.fetchTotals(eventId), new Promise(resolve => setTimeout(() => resolve(null), 4000))]);
    const tierDef = adapter.tierAt(tierIndex);
    const done = totals ? adapter.doneOf(totals, tierIndex) : 0;
    const pumpkin = adapter.infiniteAt(totals, tierIndex);
    return {
      lifeBefore: totals ? pumpkin ? tierDef.hp : Math.max(0, tierDef.hp - done) : null,
      pumpkin
    };
  } catch (e) {
    return null;
  }
};
const raidRhythmBeginRun = async (adapter, tierIndex, nowMs = Date.now()) => {
  let hitId = null;
  let eventId = adapter.eventId;
  if (typeof adapter.begin === 'function') {
    let t = null;
    try {
      t = await adapter.begin();
    } catch (e) {
      t = null;
    }
    if (!t || t.ok !== true || typeof t.hitId !== 'string' || !t.hitId) return {
      run: null,
      reason: 'none'
    };
    hitId = t.hitId;
    if (typeof t.eventId === 'string' && t.eventId) eventId = t.eventId;
  } else {
    const used = await adapter.useCount(nowMs);
    if (used !== 'ok') return {
      run: null,
      reason: used === 'none' ? 'none' : 'saveFailed'
    };
    hitId = raidJackMakeHitId();
  }
  const run = {
    adapter,
    tierIndex: raidRhythmClampTier(adapter, tierIndex),
    hitId,
    eventId,
    finished: false,
    completing: false,
    promise: null,
    lifePromise: null
  };
  run.lifePromise = raidRhythmLifeInfo(adapter, run.tierIndex, eventId);
  return {
    run,
    reason: 'ok'
  };
};
const raidRhythmFxOf = (run, info, result, difficulty) => {
  const adapter = run.adapter;
  const tier = adapter.tierAt(run.tierIndex);
  return {
    key: `${run.hitId}`,
    tierIndex: run.tierIndex,
    tierName: info && info.pumpkin ? adapter.infiniteName : tier.name,
    score: Math.max(0, Math.floor(Number(result && result.score) || 0)),
    damage: raidRhythmDamageOf(adapter, result, difficulty),
    assist: !!(result && result.assist === true),
    lifeBefore: info && Number.isFinite(info.lifeBefore) ? info.lifeBefore : null,
    max: tier.hp,
    pumpkin: !!(info && info.pumpkin),
    bossImg: info && info.pumpkin && adapter.afterBossImg ? adapter.afterBossImg : adapter.bossImg || null
  };
};
const raidRhythmFinish = async (run, result, song, difficulty) => {
  if (!run || run.finished) return null;
  run.finished = true;
  const adapter = run.adapter;
  const tier = adapter.tierAt(run.tierIndex);
  const score = Math.max(0, Math.floor(Number(result && result.score) || 0));
  const assist = !!(result && result.assist === true);
  const damage = raidRhythmDamageOf(adapter, result, difficulty);
  if (typeof adapter.addDamage === 'function') {
    const detail = {
      songName: song && song.displayName || '',
      difficultyName: difficulty && difficulty.id || '',
      score,
      assist
    };
    let res = null;
    try {
      res = await adapter.addDamage({
        source: 'rhythm',
        kind: 'a',
        tierIndex: run.tierIndex,
        damage,
        hitId: run.hitId,
        eventId: run.eventId,
        detail,
        log: {
          score
        }
      });
    } catch (e) {
      res = null;
    }
    return {
      tierIndex: run.tierIndex,
      tierName: tier.name,
      damage,
      defeated: false,
      outcome: 'error',
      detail,
      ...(res || {}),
      way: 'rhythm',
      songName: detail.songName,
      difficultyName: detail.difficultyName,
      score,
      assist,
      eventId: run.eventId,
      eventKey: adapter.key
    };
  }
  let startLife = null;
  let pumpkin = false;
  try {
    const totals = await Promise.race([adapter.fetchTotals(run.eventId), new Promise(resolve => setTimeout(() => resolve(null), 4000))]);
    const done = totals ? adapter.doneOf(totals, run.tierIndex) : 0;
    if (totals && tier.hp - done > 0) startLife = tier.hp - done;
    pumpkin = adapter.infiniteAt(totals, run.tierIndex);
  } catch (e) {
    startLife = null;
  }
  const defeated = !pumpkin && damage > 0 && startLife !== null && damage >= startLife;
  const hit = {
    hitId: run.hitId,
    kind: 'a',
    tier: run.tierIndex + 1,
    damage,
    defeated,
    source: 'rhythm'
  };
  let outcome = 'error';
  let opened = false;
  const isDebugRun = run.eventId !== adapter.liveEventId;
  try {
    if (damage <= 0) outcome = 'sent';else if (isDebugRun) {
      const breederId = await ensureBreederId();
      outcome = await sbSendRaidJackHit(hit, breederId, run.eventId);
    } else {
      const sent = await adapter.submit(run, hit, tier, defeated);
      outcome = sent.outcome;
      opened = !!sent.opened;
    }
    if (RELEASE_FLAGS.battleLog === true && !isDebugRun && damage > 0) {
      try {
        void sbSendRaidBattleLog(buildRaidBattleLogRow({
          score,
          raid: {
            event: run.eventId,
            kind: 'a',
            tier: run.tierIndex + 1,
            source: 'rhythm',
            damage,
            defeated
          }
        }));
      } catch {}
    }
  } catch (error) {
    outcome = 'error';
  }
  return {
    way: 'rhythm',
    songName: song && song.displayName || '',
    difficultyName: difficulty && difficulty.id || '',
    score,
    assist,
    kind: 'a',
    tierIndex: run.tierIndex,
    tierName: pumpkin ? adapter.infiniteName : tier.name,
    reason: defeated ? 'defeated' : 'rhythm',
    damage,
    defeated,
    turns: 0,
    levelUps: 0,
    growths: 0,
    outcome,
    opened,
    eventId: run.eventId,
    quickAward: null,
    lifeLeft: Math.max(0, (startLife !== null ? startLife : tier.hp) - damage),
    lifeBefore: startLife,
    lifeMax: tier.hp,
    pumpkin,
    eventKey: adapter.key
  };
};
const raidRhythmGiveUpResult = (run, adapter, tierIndex) => {
  const tier = adapter.tierAt(tierIndex);
  if (typeof adapter.openResult === 'function') {
    return {
      way: 'rhythm',
      damage: 0,
      tierIndex,
      tierName: tier.name,
      outcome: 'sent',
      reason: 'giveup',
      defeated: false,
      detail: {
        songName: '',
        difficultyName: '',
        score: 0,
        assist: false
      },
      eventId: run ? run.eventId : adapter.eventId,
      eventKey: adapter.key
    };
  }
  return {
    way: 'rhythm',
    songName: '',
    difficultyName: '',
    score: 0,
    assist: false,
    kind: 'a',
    tierIndex,
    tierName: tier.name,
    reason: 'giveup',
    damage: 0,
    defeated: false,
    turns: 0,
    levelUps: 0,
    growths: 0,
    outcome: 'sent',
    opened: false,
    eventId: run ? run.eventId : adapter.eventId,
    quickAward: null,
    lifeLeft: tier.hp,
    eventKey: adapter.key
  };
};
const raidJackRhythmAdapter = ctx => ({
  key: 'jack',
  eventId: raidJackSafeEventId(ctx.eventId),
  liveEventId: RAID_JACK_EVENT.id,
  screen: 'RAID_JACK',
  icon: '🎃',
  bossImg: null,
  tierCount: RAID_JACK_A_TIERS.length,
  tierAt: i => raidJackTierAt('a', i),
  infiniteName: RAID_JACK_PUMPKIN.name,
  fetchTotals: () => sbFetchRaidJackTierTotals(ctx.eventId),
  doneOf: (totals, i) => totals && totals.a && totals.a[i + 1] ? Number(totals.a[i + 1].total) || 0 : 0,
  infiniteAt: (totals, i) => i === RAID_JACK_A_TIERS.length - 1 && raidJackBossDown(totals),
  useCount: async nowMs => {
    if (ctx.debugForce && !ctx.realRules) return 'ok';
    const state = await raidJackLoadState();
    const side = state.a;
    const today = raidJackDayKey(nowMs);
    if (side.day !== today) {
      side.day = today;
      side.used = 0;
      side.extra = 0;
    }
    if (raidJackRemaining(side, nowMs) <= 0) return 'none';
    side.used += 1;
    if (!(await raidJackSaveState(state))) return 'saveFailed';
    return 'ok';
  },
  submit: async (run, hit, tier, defeated) => {
    let next = await raidJackLoadState();
    const side = next.a;
    const before = raidJackUnlockedCount('a', side.defeated);
    if (defeated && !side.defeated.includes(tier.id)) side.defeated = [...side.defeated, tier.id];
    const opened = raidJackUnlockedCount('a', side.defeated) > before;
    const breederId = await ensureBreederId();
    const sent = await raidJackSubmitHit(next, hit, breederId, run.eventId);
    next = sent.state;
    await raidJackSaveState(next);
    return {
      outcome: sent.outcome,
      opened
    };
  }
});
const raidXmasRhythmAdapter = ctx => {
  const ev = ctx.event || {};
  const tiers = Array.isArray(ctx.tiers) ? ctx.tiers : [];
  const last = Math.max(0, tiers.length - 1);
  return {
    key: 'xmas',
    eventId: typeof ev.id === 'string' ? ev.id : '',
    liveEventId: typeof ev.id === 'string' ? ev.id : '',
    screen: ctx.screen || 'RAID_JACK',
    icon: '🎄',
    bossImg: ctx.bossImg || null,
    afterBossImg: ctx.afterBossImg || (typeof RAID_XMAS_SANTA_IMG !== 'undefined' ? RAID_XMAS_SANTA_IMG : null),
    tierCount: tiers.length || 1,
    tierAt: i => (typeof ctx.tierAt === 'function' ? ctx.tierAt(i) : tiers[i]) || {
      id: '',
      name: '',
      hp: 0
    },
    infiniteName: ctx.infiniteName || '',
    fetchTotals: eventId => sbFetchRaidJackTierTotals(eventId || ev.id),
    doneOf: (totals, i) => totals && totals.a && totals.a[i + 1] ? Number(totals.a[i + 1].total) || 0 : 0,
    infiniteAt: (totals, i) => i === last && !!totals && (typeof ctx.bossDown === 'function' ? !!ctx.bossDown(totals) : !!ctx.infiniteName && !!totals.a && !!totals.a[last + 1] && (Number(totals.a[last + 1].total) || 0) >= (Number((tiers[last] || {}).hp) || Infinity)),
    damageOf: typeof ctx.damageOf === 'function' ? ctx.damageOf : undefined,
    begin: ctx.useTry,
    addDamage: ctx.addDamage,
    openResult: ctx.openResult
  };
};
const RAID_RHYTHM_ADAPTERS = Object.freeze({
  jack: raidJackRhythmAdapter,
  xmas: raidXmasRhythmAdapter
});
const raidRhythmAdapter = (key, ctx) => {
  const make = RAID_RHYTHM_ADAPTERS[key] || RAID_RHYTHM_ADAPTERS.jack;
  return make(ctx || {});
};
const SCREEN_EFFECT_SCOPES = {
  SCREEN: 'screen',
  PROGRESS: 'progress'
};
const SCREEN_EFFECTS_DEFAULT_SCOPE = '__app__';
function createScreenEffectsRegistry(host) {
  const env = host || (typeof window !== 'undefined' ? window : globalThis);
  const pick = (name, fallback) => {
    const fn = env && env[name];
    if (typeof fn !== 'function') return fallback;
    return (...args) => fn.apply(env, args);
  };
  const _setTimeout = pick('setTimeout', (fn, ms) => setTimeout(fn, ms));
  const _clearTimeout = pick('clearTimeout', id => clearTimeout(id));
  const _setInterval = pick('setInterval', (fn, ms) => setInterval(fn, ms));
  const _clearInterval = pick('clearInterval', id => clearInterval(id));
  const _raf = pick('requestAnimationFrame', cb => _setTimeout(() => cb(Date.now()), 16));
  const _cancelRaf = pick('cancelAnimationFrame', id => _clearTimeout(id));
  let nextId = 1;
  let currentScope = SCREEN_EFFECTS_DEFAULT_SCOPE;
  const live = new Map();
  const tokens = new Map();
  const report = message => {
    try {
      if (typeof window !== 'undefined' && window.__mhErr) window.__mhErr('[screen-effects] ' + message);
    } catch (e) {}
  };
  const normalizeScope = scope => {
    if (scope === SCREEN_EFFECT_SCOPES.SCREEN) return SCREEN_EFFECT_SCOPES.SCREEN;
    if (scope === SCREEN_EFFECT_SCOPES.PROGRESS) return SCREEN_EFFECT_SCOPES.PROGRESS;
    if (scope !== undefined && scope !== null) report('種別が不正: ' + String(scope) + ' → progress として扱う');
    return SCREEN_EFFECT_SCOPES.PROGRESS;
  };
  const add = (scope, kind) => {
    const id = nextId++;
    live.set(id, {
      scope,
      kind,
      stop: () => {}
    });
    return id;
  };
  const setStop = (id, stop) => {
    const entry = live.get(id);
    if (entry) entry.stop = stop;
  };
  const timeout = (fn, ms, scope) => {
    const id = add(currentScope, normalizeScope(scope));
    const handle = _setTimeout(() => {
      live.delete(id);
      fn();
    }, ms);
    setStop(id, () => _clearTimeout(handle));
    return id;
  };
  const interval = (fn, ms) => {
    const id = add(currentScope, SCREEN_EFFECT_SCOPES.SCREEN);
    const handle = _setInterval(fn, ms);
    setStop(id, () => _clearInterval(handle));
    return id;
  };
  const raf = fn => {
    const id = add(currentScope, SCREEN_EFFECT_SCOPES.SCREEN);
    const handle = _raf(t => {
      live.delete(id);
      fn(t);
    });
    setStop(id, () => _cancelRaf(handle));
    return id;
  };
  const listen = (target, type, handler, options) => {
    if (!target || typeof target.addEventListener !== 'function') return 0;
    const scopeKey = currentScope;
    target.addEventListener(type, handler, options);
    const id = add(scopeKey, SCREEN_EFFECT_SCOPES.SCREEN);
    setStop(id, () => {
      try {
        target.removeEventListener(type, handler, options);
      } catch (e) {}
    });
    return id;
  };
  const token = () => {
    const scopeKey = currentScope;
    const t = {
      alive: true,
      scope: scopeKey
    };
    if (!tokens.has(scopeKey)) tokens.set(scopeKey, new Set());
    tokens.get(scopeKey).add(t);
    return t;
  };
  const cancel = id => {
    const entry = live.get(id);
    if (!entry) return false;
    live.delete(id);
    try {
      entry.stop();
    } catch (e) {}
    return true;
  };
  const releaseScope = scopeKey => {
    const key = scopeKey === undefined || scopeKey === null ? currentScope : String(scopeKey);
    let stopped = 0,
      kept = 0;
    Array.from(live.keys()).forEach(id => {
      const entry = live.get(id);
      if (!entry || entry.scope !== key) return;
      live.delete(id);
      if (entry.kind === SCREEN_EFFECT_SCOPES.SCREEN) {
        stopped++;
        try {
          entry.stop();
        } catch (e) {}
      } else kept++;
    });
    const set = tokens.get(key);
    if (set) {
      set.forEach(t => {
        t.alive = false;
      });
      tokens.delete(key);
    }
    return {
      stopped,
      kept
    };
  };
  const releaseAll = () => {
    const keys = new Set();
    live.forEach(entry => keys.add(entry.scope));
    tokens.forEach((_set, key) => keys.add(key));
    let stopped = 0,
      kept = 0;
    keys.forEach(key => {
      const r = releaseScope(key);
      stopped += r.stopped;
      kept += r.kept;
    });
    return {
      stopped,
      kept
    };
  };
  const stats = () => {
    let screen = 0,
      progress = 0,
      tokenCount = 0;
    live.forEach(entry => {
      if (entry.kind === SCREEN_EFFECT_SCOPES.SCREEN) screen++;else progress++;
    });
    tokens.forEach(set => {
      tokenCount += set.size;
    });
    return {
      scope: currentScope,
      screen,
      progress,
      tokens: tokenCount,
      total: live.size
    };
  };
  const setCurrentScope = key => {
    currentScope = key === undefined || key === null ? SCREEN_EFFECTS_DEFAULT_SCOPE : String(key);
    return currentScope;
  };
  const api = {
    timeout,
    interval,
    raf,
    listen,
    token,
    cancel,
    stats,
    get scope() {
      return currentScope;
    }
  };
  return {
    api,
    setCurrentScope,
    releaseScope,
    releaseAll,
    stats,
    timeout,
    interval,
    raf,
    listen,
    token,
    cancel
  };
}
function useScreenEffects(scopeKey) {
  const key = scopeKey === undefined || scopeKey === null ? SCREEN_EFFECTS_DEFAULT_SCOPE : String(scopeKey);
  const registryRef = useRef(null);
  if (!registryRef.current) registryRef.current = createScreenEffectsRegistry();
  const registry = registryRef.current;
  registry.setCurrentScope(key);
  useEffect(() => {
    registry.setCurrentScope(key);
    return () => {
      registry.releaseScope(key);
    };
  }, [key]);
  useEffect(() => () => {
    registry.releaseAll();
  }, []);
  return registry.api;
}
const SCREEN_SHELL_CLASS = 'mh-screen-shell flex-1 flex flex-col h-full min-h-0 p-4';
const SCREEN_PANEL_CLASS = 'mh-panel rounded-2xl border border-white/10 bg-slate-900/70 p-3';
const SCREEN_PANEL_FLAT_CLASS = 'mh-panel-flat rounded-xl border border-white/10 bg-black/30 px-3 py-2';
const SCREEN_LIST_CLASS = 'flex-1 min-h-0 overflow-y-auto mh-scroll';
const SCREEN_FOOTER_CLASS = 'mh-screen-footer shrink-0 mt-2 border-t border-white/10 pt-2';
const SCREEN_LIST_PANE_CLASS = 'mh-scroll mh-scroll-pane flex-1 min-h-0 flex flex-col';
const ScreenHead = ({
  title,
  icon = null,
  accent = 'text-white',
  accentStyle = null,
  note = '',
  onBack = null,
  backLabel = '戻る',
  right = null,
  disabled = false,
  compact = false,
  wrapTitle = false
}) => React.createElement("header", {
  className: `mh-screen-head ${compact ? 'mb-1 pb-1' : 'mb-3 pb-2'} flex shrink-0 items-center gap-1.5 border-b border-white/10`
}, onBack && React.createElement("button", {
  type: "button",
  "aria-label": backLabel,
  onClick: onBack,
  disabled: disabled,
  className: "mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90 disabled:opacity-30"
}, React.createElement(ArrowLeft, {
  size: 20
}), React.createElement("span", {
  className: "whitespace-nowrap text-[11px] font-black"
}, backLabel)), React.createElement("div", {
  className: "min-w-0 flex-1"
}, React.createElement("h2", {
  className: `flex items-center gap-1.5 ${wrapTitle ? 'break-words' : 'truncate'} text-xl font-black italic leading-tight ${accent}`,
  style: accentStyle || undefined
}, icon, wrapTitle && typeof title === 'string' ? React.createElement("span", {
  className: "min-w-0",
  style: JA_WRAP_STYLE
}, jaWrap(title)) : title), note && React.createElement("p", {
  className: "mh-screen-note mt-0.5 text-[10px] font-bold leading-snug text-slate-400",
  style: typeof note === 'string' ? JA_LABEL_STYLE : undefined
}, typeof note === 'string' ? jaWrap(note) : note)), right && React.createElement("div", {
  className: "shrink-0"
}, right));
const ScreenLead = ({
  children
}) => React.createElement("p", {
  className: "mh-screen-note mb-2 shrink-0 px-0.5 text-[10px] font-bold leading-relaxed text-slate-400",
  style: typeof children === 'string' ? JA_LABEL_STYLE : undefined
}, typeof children === 'string' ? jaWrap(children) : children);
const ScreenEmpty = ({
  emoji = '📭',
  lines = [],
  action = null
}) => React.createElement("div", {
  className: "mx-auto flex w-full max-w-xs flex-col items-center justify-center gap-1.5 px-4 py-12 text-center"
}, React.createElement("span", {
  "aria-hidden": "true",
  className: "leading-none",
  style: {
    fontSize: '40px'
  }
}, emoji), (Array.isArray(lines) ? lines : [lines]).filter(Boolean).map((line, index) => React.createElement("p", {
  key: index,
  className: index === 0 ? 'text-[12px] font-black leading-relaxed text-slate-300' : 'text-[10px] font-bold leading-relaxed text-slate-500'
}, React.createElement("span", {
  className: "inline-block max-w-full text-left align-top"
}, line))), action && React.createElement("div", {
  className: "mt-2 w-full"
}, action));
const SCREEN_TAB_ACTIVE_FALLBACK = 'var(--mh-gold, #e8bc62)';
const tabColumnCount = count => count > 5 ? Math.ceil(count / 2) : Math.max(1, count);
const ScreenTabs = ({
  items = [],
  value,
  onChange,
  className = ''
}) => React.createElement("div", {
  role: "tablist",
  className: `mb-2 grid shrink-0 gap-2 ${className}`,
  style: {
    gridTemplateColumns: `repeat(${tabColumnCount(items.length)},minmax(0,1fr))`
  }
}, items.map(tab => {
  const on = tab.id === value;
  return React.createElement("button", {
    key: tab.id,
    type: "button",
    role: "tab",
    "aria-selected": on,
    onClick: () => onChange(tab.id),
    className: `mh-tab relative min-h-[44px] rounded-xl px-1 text-[11px] font-black leading-tight active:scale-95 ${on ? 'text-white' : 'border border-white/10 bg-slate-900 text-slate-400'}`,
    style: on ? {
      background: tab.color || SCREEN_TAB_ACTIVE_FALLBACK,
      color: tab.color ? undefined : 'var(--mh-on-gold, #211a0c)'
    } : undefined
  }, tab.label, tab.badge > 0 && typeof tabCountBadge === 'function' ? tabCountBadge(tab.badge) : null);
}));
const ENHANCE_MODE_TABS = Object.freeze([{
  id: 'normal',
  label: '通常強化',
  color: '#f59e0b',
  idle: 'text-amber-200'
}, {
  id: 'transcend',
  label: '超越強化',
  color: '#0ea5e9',
  idle: 'text-sky-200'
}, {
  id: 'auto',
  label: 'オート強化',
  color: '#84cc16',
  idle: 'text-lime-200'
}]);
const EnhanceModeTabs = ({
  current,
  onNormal,
  onTranscend,
  onAuto,
  autoOn = false
}) => {
  const handlers = {
    normal: onNormal,
    transcend: onTranscend,
    auto: onAuto
  };
  return React.createElement("div", {
    "data-transcend-enhance-tabs": true,
    role: "tablist",
    className: "shrink-0 w-full max-w-md mx-auto mb-2 grid grid-cols-3 gap-2"
  }, ENHANCE_MODE_TABS.map(tab => {
    const on = tab.id === current;
    return React.createElement("button", {
      key: tab.id,
      type: "button",
      role: "tab",
      "aria-selected": on,
      onClick: on ? undefined : handlers[tab.id],
      className: `mh-tab min-h-[44px] rounded-xl px-1 text-[11px] font-black leading-tight flex items-center justify-center gap-1 ${on ? '' : `border border-white/10 bg-slate-900 active:scale-95 ${tab.idle}`}`,
      style: on ? {
        background: tab.color,
        color: '#0f172a'
      } : undefined
    }, tab.label, tab.id === 'auto' && autoOn && React.createElement("span", {
      "aria-hidden": "true",
      className: "w-1.5 h-1.5 rounded-full bg-lime-400"
    }));
  }));
};
const CostRow = ({
  needLabel,
  haveLabel,
  shortLabel,
  need,
  have,
  icon = null,
  okClass = 'text-amber-300',
  note = null
}) => {
  const needCount = Math.max(0, Number(need) || 0),
    haveCount = Math.max(0, Number(have) || 0);
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: "flex justify-between text-[10px] font-bold"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, needLabel), React.createElement("span", {
    className: `font-black flex items-center gap-1 ${haveCount >= needCount ? okClass : 'text-red-400'}`
  }, icon, needCount.toLocaleString())), note, React.createElement("div", {
    className: "flex justify-between text-[10px] font-bold"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, haveLabel), React.createElement("span", {
    className: "text-slate-300 font-black"
  }, haveCount.toLocaleString())), haveCount < needCount && React.createElement("div", {
    className: "text-[10px] text-red-400 font-black"
  }, shortLabel, "（あと ", (needCount - haveCount).toLocaleString(), "）"));
};
const ScreenSectionLabel = ({
  children,
  note = ''
}) => React.createElement("div", {
  className: "flex items-baseline gap-2 px-0.5 pt-1"
}, React.createElement("span", {
  className: "text-[10px] font-black uppercase tracking-widest text-slate-300"
}, children), note && React.createElement("span", {
  className: "truncate text-[9px] font-bold text-slate-500"
}, note));
const MODAL_Z = Object.freeze({
  dialog: 42000,
  confirm: 43000
});
const rotationAwarePortalTarget = () => {
  if (typeof document === 'undefined') return null;
  const rotated = typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
  return rotated && document.querySelector('[data-mh-view-rotation="true"]') || document.body;
};
const ModalFrame = ({
  label,
  border = 'border-amber-400/70',
  onClose,
  children,
  narrow = false,
  zIndex = MODAL_Z.dialog
}) => React.createElement("div", {
  onClick: onClose || undefined,
  className: "fixed inset-0 flex items-center justify-center overflow-y-auto px-4",
  style: {
    position: 'fixed',
    inset: 0,
    paddingTop: 'max(16px, env(safe-area-inset-top))',
    paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
    backgroundColor: 'rgba(2,6,23,0.94)',
    zIndex
  },
  role: "dialog",
  "aria-modal": "true",
  "aria-label": label
}, React.createElement("div", {
  onClick: e => e.stopPropagation(),
  className: `w-full ${narrow ? 'max-w-[280px]' : 'max-w-sm'} rounded-3xl border-2 ${border} bg-slate-950 p-4 shadow-2xl`
}, children));
const ModalCloseButton = ({
  onClick,
  label = '閉じる',
  disabled = false
}) => React.createElement(PlateButton, {
  thin: true,
  wide: true,
  disabled: disabled,
  onClick: onClick,
  "data-mh-back": true,
  style: {
    minHeight: 48
  }
}, label);
const MODAL_SHEET_CSS = `
.mh-msheet{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:max(14px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:rgba(2,6,23,.84);overscroll-behavior:contain}
.mh-msheet-box{display:flex;flex-direction:column;width:100%;max-width:400px;max-height:100%;min-height:0;border:2px solid var(--mh-msheet-rim,#8b7cf6aa);border-radius:22px;background:#0f172a;color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.6);overflow:hidden}
.mh-msheet-box.wide{max-width:600px}
.mh-msheet-box.narrow{max-width:320px}
.mh-msheet-hd{flex:none;display:flex;align-items:center;justify-content:center;min-height:42px;padding:8px 16px;background:linear-gradient(180deg,#2b3150,#1b2036);border-bottom:1px solid rgba(255,255,255,.12)}
.mh-msheet-hd h3{margin:0;font-size:14px;font-weight:900;line-height:1.35;text-align:center;letter-spacing:.02em}
.mh-msheet-bd{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:12px 14px}
.mh-msheet-ft{flex:none;display:flex;justify-content:center;gap:10px;padding:10px 14px 12px;border-top:1px solid rgba(255,255,255,.1);background:#0b1222}
.mh-msheet-btn{flex:0 1 168px;min-width:0;min-height:44px;padding:0 16px;border:1px solid rgba(255,255,255,.22);border-radius:999px;background:#334155;color:#f1f5f9;font-size:13px;font-weight:900;line-height:1.2;box-shadow:0 3px 0 rgba(0,0,0,.35)}
.mh-msheet-btn.go{border-color:#fde68a;background:linear-gradient(180deg,#fcd34d,#f59e0b);color:#3b1d02}
.mh-msheet-btn.danger{border-color:#fca5a5;background:linear-gradient(180deg,#ef4444,#b91c1c);color:#fff}
.mh-msheet-btn:active{transform:translateY(1px) scale(.98);box-shadow:0 1px 0 rgba(0,0,0,.35)}
.mh-msheet-btn:disabled{opacity:.4}
@media (max-height:460px){.mh-msheet{padding-top:max(6px,env(safe-area-inset-top));padding-bottom:max(6px,env(safe-area-inset-bottom))}.mh-msheet-box{max-width:min(640px,100%)}.mh-msheet-box.narrow{max-width:360px}.mh-msheet-hd{min-height:36px;padding:5px 16px}.mh-msheet-bd{padding:8px 14px}.mh-msheet-ft{padding:6px 14px 8px}}
@media (max-height:340px){.mh-msheet{padding:0}.mh-msheet-box,.mh-msheet-box.wide,.mh-msheet-box.narrow{max-width:none;height:100%;border-width:0;border-radius:0;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)}.mh-msheet-ft{padding-bottom:max(6px,env(safe-area-inset-bottom))}}
`;
const ensureModalSheetCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-modal-sheet-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-modal-sheet-css';
    el.textContent = MODAL_SHEET_CSS;
    document.head.appendChild(el);
  } catch (_) {}
};
const ModalSheetButton = ({
  kind = '',
  back = false,
  className = '',
  children,
  ...rest
}) => React.createElement("button", _extends({
  type: "button",
  className: `mh-msheet-btn ${kind} ${className}`
}, back ? {
  'data-mh-back': ''
} : {}, rest), children);
const ModalSheet = ({
  title = null,
  label = '',
  onClose = null,
  footer = null,
  closeLabel = '閉じる',
  size = '',
  rim = null,
  zIndex = MODAL_Z.dialog,
  dataProps = null,
  bodyClassName = '',
  bodyStyle = null,
  children
}) => {
  ensureModalSheetCss();
  const node = React.createElement("div", _extends({
    className: "mh-msheet",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": label || (typeof title === 'string' ? title : ''),
    style: {
      zIndex
    },
    onClick: onClose || undefined
  }, dataProps || {}), React.createElement("div", {
    className: `mh-msheet-box ${size}`,
    onClick: event => event.stopPropagation(),
    style: rim ? {
      '--mh-msheet-rim': rim
    } : undefined
  }, title != null && React.createElement("div", {
    className: "mh-msheet-hd"
  }, React.createElement("h3", null, title)), React.createElement("div", {
    className: `mh-msheet-bd ${bodyClassName}`,
    style: bodyStyle || undefined
  }, children), (footer || onClose) && React.createElement("div", {
    className: "mh-msheet-ft"
  }, footer || React.createElement(ModalSheetButton, {
    back: true,
    onClick: onClose
  }, closeLabel))));
  const target = rotationAwarePortalTarget();
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
};
const MH_BACK_WORDS = /^\s*(?:[←✕×✖]|閉じる|とじる|キャンセル|戻る|やめる)/;
const mhBackRankOf = el => {
  const mark = el.getAttribute('data-mh-back');
  if (mark === 'off') return 0;
  if (mark != null) return 3;
  if (el.matches('header.mh-screen-head > button[aria-label]')) return 2;
  const words = (el.getAttribute('aria-label') || el.textContent || '').slice(0, 24);
  return MH_BACK_WORDS.test(words) ? 1 : 0;
};
const mhBackHittable = el => {
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth || 0,
    vh = window.innerHeight || 0;
  if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.right <= 0 || r.top >= vh || r.left >= vw) return false;
  const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)),
    y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
  const hit = document.elementFromPoint(x, y);
  return !!hit && (hit === el || el.contains(hit));
};
const mhBrowserBackTarget = () => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  let best = null,
    bestRank = 0,
    bestModal = false;
  for (const el of document.querySelectorAll('button,[role="button"]')) {
    const rank = mhBackRankOf(el);
    if (!rank) continue;
    const inModal = !!el.closest('[aria-modal="true"]');
    if (best && (bestModal && !inModal || bestModal === inModal && rank < bestRank)) continue;
    if (!mhBackHittable(el)) continue;
    best = el;
    bestRank = rank;
    bestModal = inModal;
  }
  if (best) return best;
  return Array.from(document.querySelectorAll('header.mh-screen-head > button[aria-label]')).find(el => !el.disabled && mhBackRankOf(el)) || null;
};
let _jaSegmenter;
const JA_WRAP_LINE = 10;
const JA_PARTICLE_END = /(?:は|が|を|に|で|と|も|へ|や|から|まで|より|けど|ので|のに|ても|でも|には|では|とは|ね|よ|ぞ|の)$|[、。！？!?」』…‥〜～・)）》〉】〕%％\s]$/;
const JA_WORDS_KEEP = ['ひととおり', 'やさし', 'はね返', 'しとけ', 'しとく', 'ちょっと', 'いっしょ', 'やっぱ', 'おねがい', 'ありがと', 'ひとつ', 'ふたつ', 'みんな', 'ぜったい', 'いっぱい', 'もっと', 'ずっと', 'きっと', 'たくさん'];
const JA_KANA_RUN = /[ぁ-ゖゝゞ][ぁ-ゖゝゞー]*/g;
const jaKeepKanaRuns = (s, chunks, segs, {
  visible,
  letters,
  inKeepWord,
  keepWordEnds = new Set()
}) => {
  const breaks = new Set();
  let at = 0;
  for (let k = 0; k < chunks.length - 1; k++) {
    at += chunks[k].length;
    breaks.add(at);
  }
  const runs = [];
  for (const m of s.matchAll(JA_KANA_RUN)) runs.push([m.index, m.index + m[0].length]);
  const runOf = p => runs.find(([a, b]) => p > a && p < b);
  const sureParticle = p => /^[はがをにもへとでの]$/.test(s[p - 1]) && /[A-Za-z0-9０-９ァ-ヶー」』）)]/.test(s[p - 2] || '');
  for (const p of [...breaks]) if (runOf(p) && !sureParticle(p)) breaks.delete(p);
  const segEndAt = new Map(),
    segStartAt = new Map();
  at = 0;
  for (const seg of segs) {
    segStartAt.set(at, seg);
    at += seg.length;
    segEndAt.set(at, seg);
  }
  const afterTeDe = p => /て$/.test(s.slice(0, p)) && /^[^るたはぁぃぅぇぉっゃゅょー]/.test(s[p]) && !/^も(?:[いうよ、。！？!?…]|$)/.test(s.slice(p, p + 2)) || /で$/.test(s.slice(0, p)) && /^[^すしきもはるぁぃぅぇぉっゃゅょー]/.test(s[p]);
  const okInside = p => segEndAt.has(p) && !/^[ぁぃぅぇぉっゃゅょゎゕゖー]/.test(s[p]) && !/っ$/.test(s[p - 1]) && !inKeepWord(p);
  const isHira = c => /[ぁ-ゖゝゞ]/.test(c || '');
  const score = (p, a, b) => {
    const prev = segEndAt.get(p) || '',
      next = segStartAt.get(p) || '';
    let sc;
    if (!isHira(s[p - 1]) && isHira(s[p])) sc = /^[はがをにもへとでのや][ぁ-ゖ]/.test(s.slice(p)) ? 30 : 180;else if (isHira(s[p - 1]) && !isHira(s[p])) sc = /(?:^|[^ぁ-ゖ])[おご]$/.test(s.slice(0, p)) ? -100 : 180;else if (afterTeDe(p)) sc = 300;else if (/^[おご]/.test(s[p]) && /[ぁ-ゖ一-龯]/.test(s[p + 1] || '') && segStartAt.has(p)) sc = 280;else if (/[一-龯々]/.test(s[p - 2] || '') && /^[ぁ-ゖ]$/.test(s[p - 1]) && !/[はがをにもへとでのや]/.test(s[p - 1])) sc = /[きしちひみりっ]/.test(s[p - 1]) || /^[いくけかさきっ]/.test(s[p]) ? -100 : 100;else if (/(?:から|まで|けど|ので|のに|ても|でも|には|では|とは|って|たら|だら|れば|ながら|けれど)$/.test(prev) && !(/[てで]$/.test(prev) && /^[るた]/.test(s[p]))) sc = 260;else if (/^[はがをにもとへやの]$/.test(next) || /^[はがをにもとへやの][一-龯]/.test(next)) sc = 120;else if (/^[はがをにでとものへや]$/.test(prev)) sc = (/[一-龯々ァ-ヶA-Za-z0-9]/.test(s[p - 2] || '') || keepWordEnds.has(p - 1)) && prev !== 'は' ? 150 : 40;else if (/[たいるうだくすつむぶぐぬ]$/.test(s.slice(0, p)) && /^[んのよねわかさぞでじ]/.test(s[p])) sc = 110;else sc = prev.length === 1 || next.length === 1 ? 20 : 60;
    return sc - Math.abs(visible(s.slice(a, p)) - visible(s.slice(p, b)));
  };
  const pick = (a, b, cand) => {
    let best = -1,
      bestScore = -Infinity;
    for (const p of cand) {
      const l = letters(s.slice(a, p)),
        r = letters(s.slice(p, b));
      if (p <= a || p >= b || l < 2 || r < 2) continue;
      if (letters(s.slice(p)) <= 2) continue;
      const sc = score(p, a, b) - (l < 3 ? 30 : 0) - (r < 3 ? 30 : 0);
      if (sc > bestScore) {
        bestScore = sc;
        best = p;
      }
    }
    return best;
  };
  for (const [a, b] of runs) {
    if (visible(s.slice(a, b)) <= JA_WRAP_LINE) continue;
    const cut = (x, y) => {
      if (visible(s.slice(x, y)) <= JA_WRAP_LINE) return;
      const cand = [];
      for (let p = x + 1; p < y; p++) if (okInside(p)) cand.push(p);
      const p = pick(x, y, cand);
      if (p < 0) return;
      breaks.add(p);
      cut(x, p);
      cut(p, y);
    };
    cut(a, b);
  }
  const sorted = () => [0, ...[...breaks].sort((x, y) => x - y), s.length];
  for (let guard = 0; guard < 50; guard++) {
    const bs = sorted();
    let added = false;
    for (let i = 0; i + 1 < bs.length && !added; i++) {
      const x = bs[i],
        y = bs[i + 1];
      if (Math.max(...s.slice(x, y).split(/\s+/).map(visible)) <= JA_WRAP_LINE) continue;
      const cand = [];
      for (const [a, b] of runs) for (const p of [a, b]) {
        if (p <= x || p >= y || inKeepWord(p) || !segEndAt.has(p)) continue;
        if (p === a && /^[ぁ-ゖ](?:[^ぁ-ゖ]|$)/.test(s.slice(a, a + 2)) && b - a <= 2) continue;
        if (/^[ぁぃぅぇぉっゃゅょゎー、。！？!?」』）)…‥〜～・]/.test(s[p] || '')) continue;
        if (p === a && /^[てでくいしきっ]/.test(s[p]) && /[一-龯]$/.test(s[p - 1] || '')) continue;
        if (p === b && b - a <= 2 && /[一-龯々]/.test(s[a - 1] || '') && /^[一-龯]/.test(s[p] || '')) continue;
        if (/[「『（(【〔〈《\s]/.test(s[p - 1] || '') || /\s/.test(s[p] || '')) continue;
        cand.push(p);
      }
      const inner = [];
      for (let q = x + 1; q < y; q++) if (runOf(q) && okInside(q)) inner.push(q);
      const gramOk = q => {
        const b = s.slice(0, q),
          n = s[q];
        return /て$/.test(b) && /^[^るたはぁぃぅぇぉっゃゅょー]/.test(n) && !/^も(?:[いうよ、。！？!?…]|$)/.test(s.slice(q, q + 2)) || /[A-Za-z0-9０-９ァ-ヶー」』）)][はがをにもへとでの]$/.test(b) || /[一-龯々][がをにもへとでの]$/.test(b) || /^[はがをにもへのとや]/.test(n) && /[ぁ-ゖー]{2}$/.test(b) && !/[はがをにもへ]$/.test(b) || /で$/.test(b) && /^[^すしきもはるぁぃぅぇぉっゃゅょー]/.test(n) || /(?:から|まで|けど|ので|のに|ても|でも|には|では|とは|って|たら|れば|ながら|けれど|より|だけ|ほど|など)$/.test(b) || /^[おご]/.test(n) && /[ぁ-ゖ一-龯]/.test(s[q + 1] || '');
      };
      const fits = q => {
        const r = runOf(q);
        return visible(s.slice(r[0], r[1])) <= JA_WRAP_LINE && !gramOk(q) && /[ァ-ヶーA-Za-z0-9０-９]/.test(s[r[0] - 1] || '');
      };
      const p0 = pick(x, y, [...cand, ...inner.filter(q => !fits(q))]);
      const p = p0 >= 0 ? p0 : pick(x, y, [...cand, ...inner]);
      if (p >= 0) {
        breaks.add(p);
        added = true;
      }
    }
    if (!added) break;
  }
  const bs = sorted();
  const out = [];
  for (let i = 0; i + 1 < bs.length; i++) out.push(s.slice(bs[i], bs[i + 1]));
  for (let k = 1; k < out.length; k++) {
    const c = out[k],
      v = out[k - 1];
    if (letters(c) > 2 || !/^[ぁ-ゖァ-ヶ一-龯]/.test(c) || !/[、。！？!?…‥]$/.test(c) || !/[ぁ-ゖァ-ヶ一-龯]$/.test(v) || /\s/.test(v + c)) continue;
    const x = out.slice(0, k - 1).join('').length,
      y = x + v.length + c.length;
    if (visible(v + c) <= JA_WRAP_LINE) continue;
    const strong = q => score(q, q, q) >= 150;
    const shortRun = q => {
      const r = runOf(q);
      return !!r && visible(s.slice(r[0], r[1])) <= JA_WRAP_LINE;
    };
    const edge = q => isHira(s[q - 1]) !== isHira(s[q]) && segEndAt.has(q) && /[ぁ-ゖ一-龯ァ-ヶ]/.test(s[q - 1]) && !/^[ぁぃぅぇぉっゃゅょゎー]/.test(s[q]) && !inKeepWord(q) && !(/[一-龯々][きしちひみりっ]$/.test(s.slice(0, q)) && /^[一-龯]/.test(s[q]));
    const cand = [];
    for (let q = x + 1; q < x + v.length; q++) if ((runOf(q) && okInside(q) && !shortRun(q) || edge(q)) && strong(q) && letters(s.slice(x, q)) >= 2 && letters(s.slice(q, x + v.length)) >= 2 && visible(s.slice(q, y)) <= JA_WRAP_LINE) cand.push(q);
    const q = pick(x, y, cand);
    if (q >= 0) out.splice(k - 1, 2, s.slice(x, q), s.slice(q, y));
  }
  for (let k = 0; k + 1 < out.length; k++) {
    const c = out[k],
      n = out[k + 1];
    if (letters(c) > 2 || !/[ぁ-ゖァ-ヶ一-龯]$/.test(c) || !/^[ぁ-ゖァ-ヶ一-龯]/.test(n) || /\s/.test(c)) continue;
    if (Math.max(...(c + n).split(/\s+/).map(visible)) > JA_WRAP_LINE || !/^[^\s]*[ぁ-ゖァ-ヶ一-龯]$/.test(c + n.split(/[\s、。，．！？!?「」『』（）()…‥〜～・♪♡✨]/)[0])) continue;
    out.splice(k, 2, c + n);
    k -= 1;
  }
  for (let k = 1; k < out.length; k++) {
    const c = out[k],
      v = out[k - 1];
    if (letters(c) > 2 || !/^[ぁ-ゖァ-ヶ一-龯]/.test(c) || !/[ぁ-ゖァ-ヶ一-龯]$/.test(v) || /\s/.test(c)) continue;
    const head = c.split(/[\s、。，．！？!?「」『』（）()…‥〜～・♪♡✨]/)[0];
    if (head !== c.replace(/[、。，．！？!?…‥〜～]+$/, '') || visible(v.split(/\s+/).pop() + c) > JA_WRAP_LINE) continue;
    out.splice(k - 1, 2, v + c);
    k -= 1;
  }
  for (let k = 0; k + 1 < out.length; k++) {
    const c = out[k],
      n = out[k + 1];
    if (letters(c) > 2 || !/[ぁ-ゖァ-ヶ一-龯]$/.test(c) || !/^[ぁ-ゖァ-ヶ一-龯]/.test(n) || /\s/.test(c + n)) continue;
    const x = out.slice(0, k).join('').length,
      y = x + c.length + n.length;
    const cand = [];
    const strong = q => score(q, q, q) >= 150;
    const edge = q => isHira(s[q - 1]) !== isHira(s[q]) && segEndAt.has(q) && /[ぁ-ゖ一-龯ァ-ヶ]/.test(s[q - 1]) && /^[一-龯ァ-ヶ]|^[ぁ-ゖ]/.test(s[q]) && !/^[ぁぃぅぇぉっゃゅょゎー]/.test(s[q]) && !inKeepWord(q) && !(/[一-龯々][きしちひみりっ]$/.test(s.slice(0, q)) && /^[一-龯]/.test(s[q]));
    for (let q = x + c.length + 1; q < y; q++) if ((runOf(q) && okInside(q) || edge(q)) && strong(q) && letters(s.slice(x, q)) >= 3 && letters(s.slice(q, y)) >= 3 && visible(s.slice(x, q)) <= JA_WRAP_LINE && visible(s.slice(q, y)) <= JA_WRAP_LINE) cand.push(q);
    const q = pick(x, y, cand);
    if (q >= 0) out.splice(k, 2, s.slice(x, q), s.slice(q, y));
  }
  return out.join('​');
};
const JA_WRAP_NO_BREAK = [/\d{1,4}\/\d{1,2}(?:\/\d{1,2})?(?:[(（][月火水木金土日](?:・祝)?[)）])?/g, /\d{1,2}:\d{2}/g, /聖夜の名探偵|名探偵|エンドヒストリー|綴じた結末|ほかの探偵たち|しおりから|手がかり帳|鐘が鳴る夜/g, /黒いサンタ|聖夜のロンド|十三番目の鐘|十二の鐘|招待状|ワトソンくん|ペンション・シュプール|クリスマス会|呪いのセーブデータ|モンヒロ事件簿/g, /—{2,}|―{2,}|…{2,}/g];
const JA_WRAP_NAME_KEEP = /ペンション・シュプール|呪いのセーブデータ|聖夜の名探偵/;
const JA_WRAP_NAME_SPLIT = /(ペンション・シュプール|呪いのセーブデータ|聖夜の名探偵)/;
const jaWrapUnbreak = marked => {
  if (typeof marked !== 'string' || !marked.includes('​')) return marked;
  const plain = marked.replace(/​/g, '');
  const spans = [];
  for (const re of JA_WRAP_NO_BREAK) for (const m of plain.matchAll(re)) spans.push([m.index, m.index + m[0].length]);
  if (!spans.length) return marked;
  let pos = 0,
    out = '';
  for (const ch of marked) {
    if (ch === '​') {
      if (!spans.some(([a, b]) => pos > a && pos < b)) out += ch;
      continue;
    }
    out += ch;
    pos += ch.length;
  }
  return out;
};
const jaWrapPoints = text => {
  const s = String(text ?? '');
  if (!s) return s;
  try {
    if (_jaSegmenter === undefined) _jaSegmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', {
      granularity: 'word'
    }) : null;
    if (!_jaSegmenter) return s;
    const visible = t => [...t.replace(/\s/g, '')].length;
    const letters = t => (t.match(/[ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９Ａ-Ｚａ-ｖｘ-ｚ]/g) || []).length;
    const kao = [];
    for (const m of s.matchAll(/(?:ε-|[٩«ヾ＼ｦ-ﾟ])*[(（][^()（）\n]{1,14}[)）][っو۶»ﾉﾞ✧･‼❗!！\uFE0F]*/g)) {
      if (/[^ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９\s、。・！？!?()（）]/.test(m[0])) kao.push([m.index, m.index + m[0].length]);
    }
    const inKao = pos => kao.some(([a, b]) => pos > a && pos < b);
    const keepWords = [];
    for (const w of JA_WORDS_KEEP) for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) keepWords.push([i, i + w.length]);
    for (const re of JA_WRAP_NO_BREAK) for (const m of s.matchAll(re)) keepWords.push([m.index, m.index + m[0].length]);
    const inKeepWord = pos => keepWords.some(([a, b]) => pos > a && pos < b);
    const kaoStart = pos => kao.some(([a]) => pos === a || a > pos && /^\s+$/.test(s.slice(pos, a)));
    const segs = [];
    for (const {
      segment
    } of _jaSegmenter.segment(s)) {
      if (/^は[ぁ-ゖ]/.test(segment) && /^(?:これ|それ|あれ|どれ|ここ|そこ|あそこ|わたし|あたし|ワシ|吾輩|余)$/.test(segs[segs.length - 1] || '')) segs.push('は', segment.slice(1));else if (segment === 'どういたしまして') segs.push('どう', 'いたしまして');else segs.push(segment);
    }
    const groups = [];
    let pos = 0;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (i === 0) {
        groups.push({
          parts: [seg],
          hard: []
        });
        pos += seg.length;
        continue;
      }
      const prev = segs[i - 1],
        g = groups[groups.length - 1],
        cur = g.parts.join('');
      const hard = inKao(pos) || inKeepWord(pos) || !kaoStart(pos) && (/^[\s、。，．,.！？!?」』）)】〕〉》…‥ー〜～・：:；;ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]/.test(seg) || /[\s「『（(【〔〈《]$/.test(prev) || /^[ごお]$/.test(prev) && /^[ぁ-ゖ一-龯]/.test(seg) || /^(?:笑+|[ｗwW]+)$/.test(seg) && /^(?:$|[\s！？!?。、♪✨ｗwW〜～…)）])/.test(s.slice(pos + seg.length)) || /[一-龯][きしちひみりっ]$/.test(cur) && !/少し$/.test(cur) && /^[一-龯]/.test(seg) || /[」』？！?!]$/.test(prev) && /^[ぁ-ゖ笑ｗwW]/.test(seg) || /[0-9０-９]$/.test(prev) && /^(?:[曲回枚人体つ個周倍秒分日週件位番本段字連万千百年月時%％列行戦着歩杯匹頭色種点部話期歳才冊台組品円]|時間|ターン|ms|px|P|G|Lv|コンボ|ノーツ|ビートP)/.test(seg) || /[0-9０-９][回人体個枚曲周倍つ番件位本段連]$/.test(cur) && /^目/.test(seg) || /(?:Lv\.?|LV\.?|×|x|約|第|全|各|計|最大|最高)$/.test(cur) && /^[0-9０-９]/.test(seg) || /[ァ-ヶー]$/.test(prev) && /^[ァ-ヶ]/.test(seg) && !/[「『][^」』]*$/.test(cur) && (cur.match(/[ァ-ヶー]+$/) || [''])[0].length + (seg.match(/^[ァ-ヶー]+/) || [''])[0].length <= 7);
      const soft = !hard && !kaoStart(pos) && (/[0-9０-９]・$/.test(cur) && /^[0-9０-９]/.test(seg) || /^[ぁ-ゖ]$/.test(seg) && /[一-龯ァ-ヶー]$/.test(prev) && letters(cur) + 1 <= 6 || /^[はがをにでとものへ]$/.test(seg) && /[ぁ-ゖ]$/.test(prev) || /^[ぁ-ゖ]/.test(seg) && !JA_PARTICLE_END.test(prev) || /^[ァ-ヶー]+$/.test(seg) && /^[ァ-ヶー]+$/.test(prev) && (seg.length === 1 || prev.length === 1) || /(?:カード|ビート|ブリーダー)$/.test(prev) && /^ポイント/.test(seg) || /(?:ビート|ブリーダー)$/.test(prev) && /^P/.test(seg) || /[ァ-ヶー]$/.test(prev) && /^[A-Za-zＡ-Ｚ]/.test(seg) || /^[ぁ-ゖ]/.test(seg) && /^[ぁ-ゖ]$/.test(prev) && /^[一-龯]$/.test(segs[i - 2] || '') || /で$/.test(prev) && /^(?:す|つ|しょ)/.test(seg));
      if (hard || soft) {
        g.parts.push(seg);
        g.hard.push(hard);
      } else groups.push({
        parts: [seg],
        hard: []
      });
      pos += seg.length;
    }
    {
      const gText = g => g.parts.join('');
      let at = s.length,
        k = groups.length - 1,
        sawKao = false;
      while (k > 0) {
        const t = gText(groups[k]),
          from = at - t.length;
        if (kaoStart(from)) sawKao = true;else if (/[ぁ-ゖァ-ヶ一-龯]/.test(t)) break;
        at = from;
        k--;
      }
      let end = sawKao ? k : groups.length - 1;
      while (end > 0 && letters(gText(groups[end])) <= 2 && !(/^[一-龯]/.test(gText(groups[end])) && visible(gText(groups[end - 1]) + gText(groups[end])) > JA_WRAP_LINE)) {
        const t = groups[end],
          h = groups[end - 1];
        h.hard.push(false, ...t.hard);
        h.parts.push(...t.parts);
        groups.splice(end, 1);
        end--;
      }
    }
    const runLetters = parts => Math.max(...parts.join('').split(/\s+/).map(visible));
    const midSokuon = (parts, k) => /っ$/.test(parts[k - 1]) && /^[ぁ-ゖ]/.test(parts[k]);
    const chunks = [];
    const split = g => {
      if (runLetters(g.parts) <= JA_WRAP_LINE || g.parts.length < 2) {
        chunks.push(g.parts.join(''));
        return;
      }
      const total = visible(g.parts.join(''));
      let best = -1,
        bestScore = -1;
      for (let k = 1; k < g.parts.length; k++) {
        if (g.hard[k - 1] || midSokuon(g.parts, k)) continue;
        const left = visible(g.parts.slice(0, k).join('')),
          right = total - left;
        if (letters(g.parts.slice(0, k).join('')) < 3 || letters(g.parts.slice(k).join('')) < 3 || /^らっしゃ/.test(g.parts.slice(k).join(''))) continue;
        const score = (/[てで]$/.test(g.parts[k - 1]) ? 300 : /^[一-龯ァ-ヶ]/.test(g.parts[k]) ? 200 : 100) - Math.abs(left - right);
        if (score > bestScore) {
          bestScore = score;
          best = k;
        }
      }
      if (best < 0) for (let k = 1; k < g.parts.length; k++) {
        if (g.hard[k - 1] || midSokuon(g.parts, k)) continue;
        const left = visible(g.parts.slice(0, k).join('')),
          right = total - left;
        if (letters(g.parts.slice(0, k).join('')) < 2 || letters(g.parts.slice(k).join('')) < 3 && right < 4 || /^らっしゃ/.test(g.parts.slice(k).join(''))) continue;
        if (100 - Math.abs(left - right) > bestScore) {
          bestScore = 100 - Math.abs(left - right);
          best = k;
        }
      }
      if (best < 0) {
        chunks.push(g.parts.join(''));
        return;
      }
      split({
        parts: g.parts.slice(0, best),
        hard: g.hard.slice(0, best - 1)
      });
      split({
        parts: g.parts.slice(best),
        hard: g.hard.slice(best)
      });
    };
    groups.forEach(split);
    for (let k = 0; k < chunks.length; k++) {
      const m = chunks[k].match(/^(.*[ァ-ヶー])([ぁ-ゖ].*)$/s);
      if (m && visible(m[1].split(/\s/).pop() + m[2].split(/\s/)[0]) > 7 && letters(m[1]) >= 2 && letters(m[2]) >= 2) chunks.splice(k, 1, m[1], m[2]);
    }
    return jaWrapUnbreak(jaKeepKanaRuns(s, chunks, segs, {
      visible,
      letters,
      inKeepWord,
      keepWordEnds: new Set(keepWords.map(([, b]) => b))
    }));
  } catch {
    return s;
  }
};
const jaKeepWhole = seg => ([...seg].length <= JA_WRAP_LINE || !/[ぁ-ゖァ-ヶ一-龯A-Za-z0-9]/.test(seg) && seg.length <= 14) && (/[…‥～〜♡]/u.test(seg) || /[0-9０-９]・[0-9０-９]/.test(seg) || /[A-Za-z0-9][.,:][ぁ-ゖァ-ヶ一-龯]/.test(seg) || /[—―]{2}[ぁ-ゖァ-ヶ一-龯]/.test(seg) || /\p{Extended_Pictographic}/u.test(seg) || /[」』？！?!][ぁ-ゖ笑ｗwW]/.test(seg) || /[。、][ぁぃぅぇぉっゃゅょ]/.test(seg) || !/[ぁ-ゖァ-ヶ一-龯A-Za-z0-9]/.test(seg) || /[(（][^()（）]*[^ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９\s、。・！？!?()（）][^()（）]*[)）]/.test(seg));
const JA_WRAP_TIGHT = /([「『][^「」『』\s]{1,8}[」』][ぁ-ゖ]{0,6}[！？!?、。…‥]*|(?:[ァ-ヶー]+|.)[」』？！?!][ぁ-ゖ笑ｗwW]{1,6}[！？!?、。…‥]*|.[。、][ぁぃぅぇぉっゃゅょ][ぁ-ゖ]{0,5}[！？!?、。…‥]*|[^\s…‥]{1,6}[…‥]+[。、！？!?]*(?:\p{Extended_Pictographic}|[♪♡✨])*\uFE0F?|[^\s]{1,3}[！？!?…]*(?:\p{Extended_Pictographic}|[♪♡✨])+\uFE0F?)/u;
const jaWrapPieces = seg => {
  const out = [];
  for (const part of String(seg).split(/(\s+)(?![^(（]*[)）])/)) {
    if (!part) continue;
    if (/^\s+$/.test(part)) out.push([part, false]);else if (jaKeepWhole(part)) out.push([part, true]);else if (/[」』？！?!][ぁ-ゖ笑ｗwW]|[。、][ぁぃぅぇぉっゃゅょ]|[…‥]|\p{Extended_Pictographic}|[♪♡✨]/u.test(part)) part.split(JA_WRAP_TIGHT).forEach((t, k) => {
      if (!t) return;
      if (k % 2 === 0 || [...t].length <= JA_WRAP_LINE) {
        out.push([t, k % 2 === 1]);
        return;
      }
      const m = t.match(/^([「『][^「」『』]+[」』])(.*)$/s);
      if (m && [...m[1]].length <= JA_WRAP_LINE) out.push([m[1], true], [m[2], false]);else out.push([t, false]);
    });else out.push([part, false]);
  }
  return out;
};
const jaWrapNamePieces = t => {
  if (!JA_WRAP_NAME_KEEP.test(t)) return [[t, false]];
  const xs = t.split(JA_WRAP_NAME_SPLIT),
    out = [];
  for (let j = 0; j < xs.length; j++) {
    if (j % 2 === 0) {
      if (xs[j]) out.push([xs[j], false]);
      continue;
    }
    const tail = ((xs[j + 1] || '').match(/^(?:[はがをにでとものへや](?![ぁ-ゖ]))?[、。！？!?」』）)]*/) || [''])[0];
    if (tail) xs[j + 1] = xs[j + 1].slice(tail.length);
    out.push([xs[j] + tail, true]);
  }
  return out;
};
const jaWrap = text => {
  if (text && typeof text === 'object') {
    if (React.isValidElement(text) || Array.isArray(text)) return text;
    text = typeof text.text === 'string' ? text.text : '';
  }
  const s = jaWrapPoints(text);
  if (typeof s !== 'string' || !s.includes('\u200B')) return s;
  const keep = (t, k) => React.createElement("span", {
    key: k,
    "data-ja-keep": true,
    style: {
      whiteSpace: 'nowrap'
    }
  }, t);
  const names = (t, k) => JA_WRAP_NAME_KEEP.test(t) ? jaWrapNamePieces(t).map(([x, isName], j) => isName ? React.createElement("span", {
    key: `${k}n${j}`,
    "data-ja-keep": true,
    style: {
      display: 'inline-block',
      width: 'max-content',
      maxWidth: 'calc(100% + 1px)'
    }
  }, x.split(/(?<=・)/).map((y, q) => React.createElement(React.Fragment, {
    key: q
  }, q > 0 && React.createElement("wbr", null), React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, y)))) : x) : t;
  return s.split('\u200B').map((seg, i) => React.createElement(React.Fragment, {
    key: i
  }, i > 0 && !/^\s/.test(seg) && React.createElement("wbr", null), jaWrapPieces(seg).map(([t, kp], k) => kp ? keep(t, k) : names(t, k))));
};
const jaWrapParts = (...parts) => parts.map((p, i) => React.createElement(React.Fragment, {
  key: i
}, typeof p === 'string' ? jaWrap(p) : p));
const JA_WRAP_STYLE = Object.freeze({
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
  textWrap: 'wrap'
});
const JA_LABEL_STYLE = Object.freeze({
  ...JA_WRAP_STYLE,
  textWrap: 'balance'
});
let compactCountFmt = null;
const compactCount = value => {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return '0';
  const a = Math.abs(n);
  if (a < 1e8) {
    try {
      if (!compactCountFmt) compactCountFmt = new Intl.NumberFormat();
      return compactCountFmt.format(n);
    } catch (_) {
      return n.toLocaleString();
    }
  }
  const [unit, div] = a >= 1e12 ? ['兆', 1e12] : ['億', 1e8];
  const v = a / div,
    digits = v >= 100 ? 0 : v >= 10 ? 1 : 2,
    f = Math.pow(10, digits);
  return `${n < 0 ? '-' : ''}${(Math.floor(v * f) / f).toLocaleString(undefined, {
    maximumFractionDigits: digits
  })}${unit}`;
};
const CompactCount = ({
  value,
  className = '',
  style
}) => {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => setOpen(false), 2500);
    return () => clearTimeout(t);
  }, [open]);
  const exact = (Math.floor(Number(value)) || 0).toLocaleString();
  const text = compactCount(value);
  if (text === exact) return React.createElement("b", {
    className: className,
    style: style
  }, text);
  return React.createElement("b", {
    role: "button",
    tabIndex: 0,
    "data-compact-count": exact,
    "aria-label": exact,
    title: exact,
    className: `${className} relative cursor-pointer`,
    style: style,
    onClick: e => {
      e.stopPropagation();
      setOpen(o => !o);
    },
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(o => !o);
      }
    }
  }, text, open && React.createElement("span", {
    "data-compact-count-exact": true,
    className: "absolute right-0 top-full z-50 mt-1 whitespace-nowrap rounded-lg border border-amber-300/60 bg-slate-950 px-2 py-1 text-[12px] font-black text-amber-200 shadow-lg"
  }, exact));
};
const RhythmNoteSwatch = ({
  kind,
  width = 54,
  height = 42,
  className = '',
  look = null
}) => {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const c = ref.current;
    if (!c || typeof rhythmDrawNoteSwatch !== 'function') return;
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);
    if (look && typeof rhythmDrawNoteSwatchWith === 'function') rhythmDrawNoteSwatchWith(look, g, kind, width, height);else rhythmDrawNoteSwatch(g, kind, width, height);
  }, [kind, width, height, look ? JSON.stringify(look) : '']);
  const label = ((typeof RHYTHM_NOTE_SWATCH_KINDS !== 'undefined' ? RHYTHM_NOTE_SWATCH_KINDS : []).find(k => k.id === kind) || {}).label || kind;
  return React.createElement("canvas", {
    ref: ref,
    "data-rhythm-note-swatch": kind,
    role: "img",
    "aria-label": `${label}の見た目`,
    className: className,
    style: {
      display: 'block',
      width,
      height
    }
  });
};
const countInputClamp = (n, min, max) => Math.min(Math.max(min, n), Math.max(min, max));
const CountInput = ({
  value,
  max,
  min = 1,
  onChange,
  unit = '',
  label = '数',
  className = '',
  disabled = false,
  dataAttrs = {}
}) => {
  const safeMin = Math.max(0, Math.floor(Number(min) || 0));
  const safeMax = Math.max(0, Math.floor(Number(max) || 0));
  const current = countInputClamp(Math.floor(Number(value) || safeMin), safeMin, safeMax);
  const [draft, setDraft] = React.useState(null);
  const readDraft = raw => {
    const digits = String(raw || '').split(/[.,．。]/)[0].replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[^0-9]/g, '');
    const n = parseInt(digits, 10);
    return {
      digits,
      n: Number.isFinite(n) ? n : null
    };
  };
  const type = raw => {
    const {
      digits,
      n
    } = readDraft(raw);
    if (n !== null && n > Math.max(safeMin, safeMax)) {
      const top = Math.max(safeMin, safeMax);
      setDraft(String(top));
      onChange && onChange(top);
      return;
    }
    setDraft(digits);
    onChange && onChange(countInputClamp(n === null ? safeMin : n, safeMin, safeMax));
  };
  const draftMatches = draft !== null && countInputClamp(readDraft(draft).n ?? safeMin, safeMin, safeMax) === current;
  return React.createElement("input", _extends({
    type: "text",
    inputMode: "numeric",
    pattern: "[0-9]*",
    enterKeyHint: "done",
    autoComplete: "off",
    "data-quantity-input": true
  }, dataAttrs, {
    "aria-label": `${label}（${safeMin.toLocaleString()}〜${Math.max(safeMin, safeMax).toLocaleString()}${unit}）`,
    disabled: disabled || safeMax < safeMin || safeMax <= 0,
    value: draftMatches ? draft : String(current),
    onChange: e => type(e.target.value),
    onFocus: e => e.target.select(),
    onBlur: () => setDraft(null),
    onKeyDown: e => {
      if (e.key === 'Enter') e.currentTarget.blur();
    },
    style: {
      fontSize: 20
    },
    className: `min-h-[44px] min-w-0 rounded-xl border border-white/20 bg-black/40 px-1 text-center font-black font-mono text-white outline-none focus:border-amber-300 disabled:opacity-40 ${className}`
  }));
};
const QuantityStepper = ({
  value,
  max,
  onChange,
  unit = '個',
  maxClass = ''
}) => {
  const safeMax = Math.max(0, Math.floor(Number(max) || 0));
  const count = Math.min(Math.max(1, Math.floor(Number(value) || 1)), Math.max(1, safeMax));
  const setCount = next => onChange && onChange(Math.min(Math.max(1, next), Math.max(1, safeMax)));
  const stepClass = 'mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 font-black active:scale-95 disabled:opacity-30';
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-2 grid grid-cols-5 items-center gap-1.5"
  }, React.createElement("button", {
    type: "button",
    disabled: count <= 1,
    onClick: () => setCount(count - 10),
    className: stepClass
  }, "-10"), React.createElement("button", {
    type: "button",
    disabled: count <= 1,
    onClick: () => setCount(count - 1),
    className: stepClass
  }, "-1"), React.createElement(CountInput, {
    value: count,
    max: safeMax,
    onChange: setCount,
    unit: unit,
    className: "w-full"
  }), React.createElement("button", {
    type: "button",
    disabled: count >= safeMax,
    onClick: () => setCount(count + 1),
    className: stepClass
  }, "+1"), React.createElement("button", {
    type: "button",
    disabled: count >= safeMax,
    onClick: () => setCount(count + 10),
    className: stepClass
  }, "+10")), React.createElement("button", {
    type: "button",
    disabled: safeMax <= 0,
    onClick: () => setCount(safeMax),
    className: `mh-button mh-button-secondary mt-2 min-h-[44px] w-full rounded-xl font-black active:scale-95 disabled:opacity-30 ${maxClass}`
  }, "MAX（", safeMax.toLocaleString(), unit, "）"));
};
const NameEditModal = ({
  title,
  value,
  onChange,
  maxLength,
  onCancel,
  onSave,
  border = 'border-indigo-400/70',
  zIndex = MODAL_Z.dialog
}) => React.createElement(ModalFrame, {
  label: title,
  border: border,
  onClose: onCancel,
  narrow: true,
  zIndex: zIndex
}, React.createElement("h3", {
  className: "text-center text-base font-black text-white"
}, title), React.createElement("input", {
  type: "text",
  value: value,
  onChange: e => onChange(e.target.value),
  maxLength: maxLength,
  "aria-label": title,
  onKeyDown: e => {
    if (e.key === 'Enter') onSave();
  },
  className: "mt-3 w-full min-h-[48px] rounded-xl border border-slate-600 bg-black/50 p-3 text-center font-bold text-white outline-none focus:border-amber-300"
}), React.createElement("p", {
  className: "mt-1 text-right text-[10px] font-bold text-slate-500"
}, String(value || '').length, " / ", maxLength, "文字"), React.createElement("div", {
  className: "mt-3 grid grid-cols-2 gap-2"
}, React.createElement(ModalCloseButton, {
  onClick: onCancel,
  label: "キャンセル"
}), React.createElement("button", {
  type: "button",
  onClick: onSave,
  className: "mh-button mh-button-primary min-h-[48px] rounded-2xl font-black active:scale-[.98]"
}, "保存")));
const ConfirmSheet = ({
  title,
  message = '',
  confirmLabel = 'OK',
  danger = false,
  onConfirm,
  onCancel
}) => React.createElement(ModalFrame, {
  label: title,
  border: danger ? 'border-red-400/70' : 'border-amber-400/70',
  onClose: onCancel,
  zIndex: MODAL_Z.confirm
}, React.createElement("h3", {
  "data-confirm-sheet": true,
  className: `text-center text-base font-black leading-snug ${danger ? 'text-red-200' : 'text-amber-200'}`,
  style: JA_LABEL_STYLE
}, typeof title === 'string' ? jaWrap(title) : title), message && React.createElement("p", {
  className: "mt-3 whitespace-pre-line text-[13px] font-bold leading-relaxed text-slate-200",
  style: JA_WRAP_STYLE
}, typeof message === 'string' ? jaWrap(message) : message), String(confirmLabel).length > 6 ? React.createElement("div", {
  className: "mt-4 grid grid-cols-1 gap-2"
}, React.createElement(PlateButton, {
  wide: true,
  tone: danger ? 'danger' : 'gold',
  onClick: onConfirm
}, confirmLabel), React.createElement(ModalCloseButton, {
  onClick: onCancel,
  label: "キャンセル"
})) : React.createElement("div", {
  className: "mt-4 grid gap-2",
  style: {
    gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr)'
  }
}, React.createElement(ModalCloseButton, {
  onClick: onCancel,
  label: "キャンセル"
}), React.createElement(PlateButton, {
  wide: true,
  tone: danger ? 'danger' : 'gold',
  onClick: onConfirm
}, confirmLabel)));
const PHASE_STEP_LABELS = Object.freeze({
  training: 'トレーニング',
  growth: '自動成長',
  ally: '供モン',
  slot: '配置',
  skill: '固有技',
  teaching: 'アシストカード',
  hero: '勇者モン'
});
const PHASE_ACCENT_RGB = Object.freeze({
  training: '251,191,36',
  growth: '45,212,191',
  ally: '129,140,248',
  slot: '129,140,248',
  skill: '245,158,11',
  teaching: '192,132,252',
  hero: '129,140,248'
});
const phaseAccentRgb = id => PHASE_ACCENT_RGB[id] || '148,163,184';
const TRAINING_FX_STATS = {
  hp: {
    tint: 'text-pink-300',
    bar: 'bg-pink-400',
    glow: '244,114,182',
    Icon: 'Heart'
  },
  atk: {
    tint: 'text-red-300',
    bar: 'bg-red-400',
    glow: '248,113,113',
    Icon: 'Sword'
  },
  def: {
    tint: 'text-emerald-300',
    bar: 'bg-emerald-400',
    glow: '52,211,153',
    Icon: 'ShieldCheck'
  },
  guts: {
    tint: 'text-amber-300',
    bar: 'bg-amber-400',
    glow: '251,191,36',
    Icon: 'Sparkles'
  }
};
const TrainingCountUp = ({
  from,
  to,
  delay = 0,
  duration = 900,
  format = null
}) => {
  const [value, setValue] = React.useState(from);
  const holderRef = React.useRef(null);
  React.useEffect(() => {
    let reduce = false;
    try {
      reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {}
    try {
      if (holderRef.current && holderRef.current.closest('[data-mh-count-up="OFF"]')) reduce = true;
    } catch (e) {}
    if (reduce || from === to) {
      setValue(to);
      return undefined;
    }
    setValue(from);
    let raf = 0;
    let startAt = 0;
    const fmt = v => String(format ? format(v) : v);
    const timer = setTimeout(() => {
      const tick = now => {
        if (!startAt) startAt = now;
        const t = Math.min(1, (now - startAt) / Math.max(1, duration));
        const eased = 1 - Math.pow(1 - t, 3);
        const v = Math.round(from + (to - from) * eased);
        const node = holderRef.current && holderRef.current.firstChild;
        if (!node || node.nodeType !== 3) {
          setValue(v);
          if (t < 1) raf = requestAnimationFrame(tick);
          return;
        }
        if (t >= 1) {
          node.nodeValue = fmt(to);
          setValue(to);
          return;
        }
        const text = fmt(v);
        if (node.nodeValue !== text) node.nodeValue = text;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, Math.max(0, delay));
    return () => {
      clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [from, to, delay, duration]);
  return React.createElement("span", {
    ref: holderRef
  }, format ? format(value) : value);
};
const FitNumber = ({
  finalText,
  children,
  className = '',
  style = null
}) => {
  const outerRef = React.useRef(null);
  const sizerRef = React.useRef(null);
  const [scale, setScale] = React.useState(1);
  const text = String(finalText == null ? '' : finalText);
  React.useLayoutEffect(() => {
    const fit = () => {
      const o = outerRef.current,
        z = sizerRef.current;
      if (!o || !z) return;
      const avail = o.clientWidth,
        need = z.scrollWidth;
      if (!(avail > 0) || !(need > 0)) return;
      const next = need > avail ? Math.max(0.05, Math.floor(avail / need * 1000) / 1000) : 1;
      setScale(prev => Math.abs(prev - next) < 0.002 ? prev : next);
    };
    fit();
    let ro = null;
    try {
      if (typeof ResizeObserver === 'function') {
        ro = new ResizeObserver(fit);
        ro.observe(outerRef.current);
      }
    } catch (e) {}
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      if (ro) ro.disconnect();
    };
  }, [text]);
  return React.createElement("div", {
    ref: outerRef,
    "data-fit-number": true,
    className: `relative w-full min-w-0 ${className}`,
    style: style || undefined
  }, React.createElement("span", {
    ref: sizerRef,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      overflow: 'hidden',
      visibility: 'hidden',
      whiteSpace: 'nowrap',
      pointerEvents: 'none'
    }
  }, text), React.createElement("div", {
    "data-fit-number-inner": true,
    style: {
      fontSize: `${scale}em`,
      whiteSpace: 'nowrap',
      lineHeight: 1.1
    }
  }, children));
};
const PhaseGrowthCell = ({
  row,
  d = 0,
  countMs = 900,
  compact = false,
  single = false
}) => {
  const st = TRAINING_FX_STATS[row.key] || TRAINING_FX_STATS.hp;
  const Icon = {
    Heart,
    Sword,
    ShieldCheck,
    Sparkles
  }[st.Icon];
  const diff = row.after - row.before;
  if (single) return React.createElement("div", {
    className: "mh-ph-cell rounded-lg px-1 py-1.5 text-center font-mono"
  }, React.createElement("span", {
    className: "flex items-center justify-center gap-0.5 text-[8px] font-black text-slate-400 leading-none"
  }, React.createElement("span", {
    className: st.tint
  }, React.createElement(Icon, {
    size: 9
  })), row.label), React.createElement("span", {
    className: `mh-train-num block mt-1 font-black leading-tight ${compact ? 'text-[15px]' : 'text-[22px]'} ${st.tint}`,
    style: {
      '--d': `${d + countMs}ms`,
      '--glow': st.glow
    }
  }, React.createElement(TrainingCountUp, {
    from: 0,
    to: row.after,
    delay: d,
    duration: countMs
  })));
  return React.createElement("div", {
    className: "mh-ph-cell rounded-lg px-1 py-1 text-center font-mono"
  }, React.createElement("span", {
    className: "flex items-center justify-center gap-0.5 text-[8px] font-black text-slate-400 leading-none"
  }, React.createElement("span", {
    className: st.tint
  }, React.createElement(Icon, {
    size: 9
  })), row.label), React.createElement("span", {
    className: "block text-[9px] font-black text-slate-500 leading-tight mt-0.5"
  }, row.before, React.createElement("span", {
    className: "text-slate-600"
  }, " →")), React.createElement("span", {
    className: `${diff > 0 ? 'mh-train-num ' : ''}block font-black leading-tight ${compact ? 'text-[15px]' : 'text-[22px]'} ${diff > 0 ? st.tint : 'text-slate-300'}`,
    style: diff > 0 ? {
      '--d': `${d + countMs}ms`,
      '--glow': st.glow
    } : undefined
  }, diff > 0 ? React.createElement(TrainingCountUp, {
    from: row.before,
    to: row.after,
    delay: d,
    duration: countMs
  }) : row.after), diff > 0 ? React.createElement("span", {
    className: `mh-train-gain mt-0.5 mx-auto block w-fit rounded-full border border-white/20 bg-black/50 px-2 py-px text-[11px] font-black leading-tight ${st.tint}`,
    style: {
      '--d': `${d}ms`
    }
  }, "+", diff) : React.createElement("span", {
    className: "block text-[9px] font-black text-slate-600 leading-none mt-0.5"
  }, "±0"));
};
const TrainingResultFx = ({
  effect
}) => {
  const entries = Array.isArray(effect?.entries) ? effect.entries : [];
  const total = Math.max(600, Number(effect?.ms) || 2600);
  const countMs = Math.max(250, Math.min(1100, Math.round(total * 0.4)));
  const compact = entries.length >= 3;
  const gained = entries.reduce((sum, entry) => sum + entry.rows.filter(row => row.after > row.before).length, 0);
  return React.createElement("div", {
    "data-training-result-fx": true,
    className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 overflow-hidden",
    style: {
      '--ph': '251,191,36'
    }
  }, React.createElement("div", {
    className: "shrink-0 flex flex-col items-center gap-1"
  }, effect.wave > 0 && React.createElement("span", {
    className: "mh-ph-plate"
  }, "WAVE ", effect.wave, " CLEAR"), React.createElement("div", {
    className: "mh-ph-heading"
  }, React.createElement("h2", {
    className: "mh-ph-title mh-train-title text-2xl font-black italic uppercase tracking-tighter leading-none"
  }, "TRAINING COMPLETE")), React.createElement("div", {
    className: "mh-train-sub text-[10px] font-black text-[#f3d27a]"
  }, gained > 0 ? 'ステータスが成長しました！' : 'トレーニング完了')), React.createElement("div", {
    className: `w-full max-w-sm min-h-0 flex flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`
  }, entries.map((entry, ei) => {
    const base = 350 + ei * 260;
    return React.createElement("div", {
      key: entry.key,
      className: "mh-train-card mh-ph-panel relative overflow-hidden rounded-2xl px-2.5 py-2",
      style: {
        '--d': `${ei * 260}ms`
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mh-train-sweep",
      style: {
        '--d': `${base + 150}ms`
      }
    }), React.createElement("div", {
      className: "relative flex items-center gap-2 mb-1.5"
    }, React.createElement("span", {
      className: `${compact ? 'h-8 w-8' : 'h-14 w-14'} shrink-0 overflow-hidden rounded-full border border-white/15 bg-black/40 flex items-center justify-center`
    }, entry.imgUrl ? React.createElement(DyedMonsterImage, {
      baseId: entry.baseId,
      src: entry.imgUrl,
      alt: "",
      masuColors: entry.colors,
      className: "h-full w-full object-contain"
    }) : React.createElement("span", {
      className: "text-xl"
    }, entry.emoji)), React.createElement("b", {
      className: `min-w-0 truncate font-black text-white ${compact ? 'text-[12px]' : 'text-[16px]'}`
    }, entry.name)), React.createElement("div", {
      className: "relative grid grid-cols-4 gap-1.5"
    }, entry.rows.map((row, ri) => React.createElement(PhaseGrowthCell, {
      key: row.key,
      row: row,
      d: base + ri * 110,
      countMs: countMs,
      compact: compact
    }))));
  })), effect.guard && React.createElement("div", {
    className: "mh-train-guard shrink-0 w-full max-w-sm rounded-2xl border border-sky-300/50 bg-sky-950/70 px-3 py-1.5 text-center",
    style: {
      '--d': `${350 + entries.length * 260 + 300}ms`
    }
  }, React.createElement("div", {
    className: "text-[13px] font-black text-sky-200"
  }, "🛡️ ", effect.guard.title), React.createElement("div", {
    className: "text-[9px] font-bold text-sky-100/80 leading-snug whitespace-pre-line"
  }, helpWrap(effect.guard.text))));
};
const AllyJoinFx = ({
  effect
}) => {
  const total = Math.max(600, Number(effect?.ms) || 2600);
  const countMs = Math.max(250, Math.min(1100, Math.round(total * 0.4)));
  const rows = Array.isArray(effect?.rows) ? effect.rows : [];
  return React.createElement("div", {
    "data-ally-join-fx": true,
    className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 overflow-hidden",
    style: {
      '--ph': '129,140,248'
    }
  }, React.createElement("div", {
    className: "shrink-0 flex flex-col items-center gap-1"
  }, React.createElement("span", {
    className: "mh-ph-plate"
  }, effect.wave > 0 ? `WAVE ${effect.wave} CLEAR ・ ` : '', "新しい仲間が合流"), React.createElement("div", {
    className: "mh-ph-heading"
  }, React.createElement("h2", {
    className: "mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none"
  }, "JOIN!"))), React.createElement("div", {
    className: "relative shrink-0 flex items-center justify-center",
    style: {
      '--ph': '243,210,122'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-ph-rune"
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-ph-floor"
  }), React.createElement("div", {
    className: "mh-phase-pop relative z-10 h-32 w-32 flex items-center justify-center",
    style: {
      animationDelay: '.15s'
    }
  }, effect.imgUrl ? React.createElement(DyedMonsterImage, {
    baseId: effect.baseId,
    src: effect.imgUrl,
    alt: "",
    masuColors: effect.colors,
    className: "h-full w-full object-contain drop-shadow-[0_0_24px_rgba(129,140,248,0.75)]"
  }) : React.createElement("span", {
    className: "text-7xl"
  }, effect.emoji))), React.createElement("div", {
    className: "mh-train-sub shrink-0 text-xl font-black text-white"
  }, effect.name, React.createElement("span", {
    className: "text-slate-300 text-sm"
  }, "が仲間になった！")), React.createElement("div", {
    className: "mh-train-card mh-ph-panel relative w-full max-w-sm overflow-hidden rounded-2xl px-2.5 py-2",
    style: {
      '--d': '350ms'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-train-sweep",
    style: {
      '--d': '500ms'
    }
  }), React.createElement("div", {
    className: "relative mb-1 text-left text-[9px] font-black text-[#f3d27a]"
  }, effect.single ? `${effect.name}のステータス` : 'パーティのステータス'), React.createElement("div", {
    className: "relative grid grid-cols-4 gap-1.5"
  }, rows.map((row, ri) => React.createElement(PhaseGrowthCell, {
    key: row.key,
    row: row,
    d: 450 + ri * 110,
    countMs: countMs,
    single: !!effect.single
  }))), effect.apt && React.createElement("div", {
    className: "mh-train-gain relative mt-1.5 text-center text-[10px] font-black text-cyan-300",
    style: {
      '--d': '1000ms'
    }
  }, effect.single ? 'このモンスターの間合い適性' : '間合い適性', " ", effect.apt)));
};
const TeachingResultFx = ({
  effect
}) => {
  const isUpgrade = effect.fromLevel >= 0;
  return React.createElement("div", {
    "data-teaching-result-fx": true,
    className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 overflow-hidden",
    style: {
      '--ph': '192,132,252'
    }
  }, React.createElement("span", {
    className: "mh-ph-plate"
  }, "ASSIST CARD"), React.createElement("div", {
    className: "mh-ph-heading"
  }, React.createElement("h2", {
    className: "mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none"
  }, isUpgrade ? 'POWER UP!' : 'NEW CARD!')), React.createElement("div", {
    className: "relative shrink-0 flex items-center justify-center",
    style: {
      '--ph': '243,210,122'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-ph-rune"
  }), React.createElement("span", {
    className: "mh-phase-pop mh-ph-medal relative z-10 rounded-3xl p-2 leading-none",
    style: {
      animationDelay: '.15s'
    }
  }, cardIconNode(effect.icon, 84, effect.id))), React.createElement("div", {
    className: "mh-train-sub text-lg font-black text-white"
  }, effect.name), React.createElement("div", {
    className: "flex items-center gap-2",
    "aria-hidden": "true",
    style: {
      '--mh-rc': '192,132,252',
      '--mh-rc2': '233,213,255'
    }
  }, Array.from({
    length: (effect.maxLevel || 2) + 1
  }).map((_, i) => React.createElement("i", {
    key: i,
    className: `mh-ph-pip${i === effect.toLevel ? ' mh-train-gain' : ''}`,
    "data-on": i <= effect.toLevel ? '' : undefined,
    style: i === effect.toLevel ? {
      '--d': '450ms'
    } : undefined
  }))), React.createElement("div", {
    className: "mh-train-gain text-[12px] font-black text-purple-200",
    style: {
      '--d': '450ms'
    }
  }, isUpgrade ? `Lv.${effect.fromLevel} → Lv.${effect.toLevel} に強化！` : '新しく習得しました！'), effect.desc && React.createElement("div", {
    className: "mh-train-card mh-ph-panel w-full max-w-sm rounded-2xl px-3 py-2 text-[11px] font-bold leading-snug text-slate-100",
    style: {
      '--d': '300ms'
    }
  }, helpWrap(effect.desc)));
};
const SkillResultFx = ({
  effect
}) => {
  const changes = Array.isArray(effect?.changes) ? effect.changes : [];
  const total = Math.max(600, Number(effect?.ms) || 2200);
  const countMs = Math.max(250, Math.min(900, Math.round(total * 0.35)));
  const compact = changes.length >= 3;
  return React.createElement("div", {
    "data-skill-result-fx": true,
    className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 overflow-hidden",
    style: {
      '--ph': '245,158,11'
    }
  }, React.createElement("div", {
    className: "shrink-0 flex flex-col items-center gap-1"
  }, React.createElement("span", {
    className: "mh-ph-plate"
  }, "UNIQUE SKILL"), React.createElement("div", {
    className: "mh-ph-heading"
  }, React.createElement("h2", {
    className: "mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none"
  }, "SKILL UP!"))), React.createElement("div", {
    className: `w-full max-w-sm min-h-0 flex flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`
  }, changes.map((c, ci) => {
    const base = 300 + ci * 260;
    return React.createElement("div", {
      key: c.key,
      className: "mh-train-card mh-ph-panel relative overflow-hidden rounded-2xl px-3 py-2",
      style: {
        '--d': `${ci * 260}ms`
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mh-train-sweep",
      style: {
        '--d': `${base + 150}ms`
      }
    }), React.createElement("div", {
      className: "relative flex items-center gap-2.5"
    }, React.createElement("span", {
      className: `${compact ? 'h-9 w-9' : 'h-12 w-12'} shrink-0 overflow-hidden rounded-full border border-white/15 bg-black/40 flex items-center justify-center`
    }, c.iconUrl ? React.createElement("img", {
      src: c.iconUrl,
      alt: "",
      className: "h-full w-full object-cover"
    }) : React.createElement("span", {
      className: "text-xl"
    }, c.emoji || '⚡')), React.createElement("div", {
      className: "min-w-0 flex-1 text-left"
    }, React.createElement("div", {
      className: "truncate text-[9px] font-black text-amber-300 leading-tight"
    }, c.monName), React.createElement("div", {
      className: `truncate font-black text-white leading-tight ${compact ? 'text-[12px]' : 'text-[14px]'}`
    }, c.skillName)), React.createElement("div", {
      className: "shrink-0 text-right font-mono"
    }, React.createElement("div", {
      className: "text-[9px] font-black text-slate-500 leading-tight"
    }, "Lv.", c.from, " →"), React.createElement("div", {
      className: "mh-train-num text-[20px] font-black text-amber-300 leading-tight",
      style: {
        '--d': `${base + 500}ms`,
        '--glow': '251,191,36'
      }
    }, "Lv.", c.to))), React.createElement("div", {
      className: "relative mt-1.5 flex items-center gap-[6px] pl-0.5",
      "aria-hidden": "true",
      style: {
        '--mh-rc': '245,158,11',
        '--mh-rc2': '255,240,160'
      }
    }, Array.from({
      length: 8
    }).map((_, i) => React.createElement("i", {
      key: i,
      className: `mh-ph-pip${i >= c.from && i < c.to ? ' mh-train-gain' : ''}`,
      "data-on": i < c.to ? '' : undefined,
      style: i >= c.from && i < c.to ? {
        '--d': `${base + 200 + (i - c.from) * 150}ms`
      } : undefined
    }))), React.createElement("div", {
      className: "relative mt-1.5 grid grid-cols-2 gap-1.5 font-mono"
    }, React.createElement("div", {
      className: "mh-ph-cell rounded-lg px-1.5 py-1 text-center"
    }, React.createElement("span", {
      className: "block text-[8px] font-black text-slate-400 leading-none"
    }, "技威力"), React.createElement("span", {
      className: "block text-[9px] font-black text-slate-500 leading-tight mt-0.5"
    }, c.powerBefore, " →"), React.createElement("span", {
      className: "mh-train-num block text-[17px] font-black text-red-300 leading-tight",
      style: {
        '--d': `${base + 300 + countMs}ms`,
        '--glow': '248,113,113'
      }
    }, React.createElement(TrainingCountUp, {
      from: c.powerBefore,
      to: c.powerAfter,
      delay: base + 300,
      duration: countMs
    }))), React.createElement("div", {
      className: "mh-ph-cell rounded-lg px-1.5 py-1 text-center"
    }, React.createElement("span", {
      className: "block text-[8px] font-black text-slate-400 leading-none"
    }, "消費ガッツ"), React.createElement("span", {
      className: "block text-[9px] font-black text-slate-500 leading-tight mt-0.5"
    }, c.gutsBefore, " →"), React.createElement("span", {
      className: "block text-[17px] font-black text-amber-300 leading-tight"
    }, c.gutsAfter))));
  })));
};
const PHASE_BANNER_TITLES = Object.freeze({
  training: 'TRAINING',
  growth: 'AUTO GROWTH',
  ally: 'NEW ALLY',
  slot: 'FORMATION',
  skill: 'UNIQUE SKILL',
  teaching: 'ASSIST CARD',
  hero: 'SELECT HERO'
});
const PhaseBanner = ({
  phase,
  enabled
}) => {
  const [shown, setShown] = React.useState(null);
  const lastRef = React.useRef(null);
  React.useEffect(() => {
    if (!phase || !enabled) {
      lastRef.current = phase || null;
      setShown(null);
      return undefined;
    }
    if (lastRef.current === phase) return undefined;
    lastRef.current = phase;
    setShown({
      phase,
      key: Date.now()
    });
    const timer = setTimeout(() => setShown(null), 950);
    return () => clearTimeout(timer);
  }, [phase, enabled]);
  if (!shown) return null;
  return React.createElement("div", {
    key: shown.key,
    "data-phase-banner": shown.phase,
    "aria-hidden": "true",
    className: "mh-banner",
    style: {
      '--ph': phaseAccentRgb(shown.phase)
    }
  }, React.createElement("div", {
    className: "mh-banner-band"
  }, React.createElement("span", {
    className: "mh-banner-sub"
  }, PHASE_STEP_LABELS[shown.phase] || ''), React.createElement("b", {
    className: "mh-banner-title"
  }, PHASE_BANNER_TITLES[shown.phase] || '')));
};
const WaveIntro = ({
  enabled,
  wave,
  enemyName,
  title = ''
}) => {
  const [shown, setShown] = React.useState(null);
  const lastRef = React.useRef(null);
  React.useEffect(() => {
    if (!enabled || !(wave > 0)) {
      lastRef.current = null;
      setShown(null);
      return undefined;
    }
    const key = `${wave}:${enemyName || ''}:${title}`;
    if (lastRef.current === key) return undefined;
    lastRef.current = key;
    setShown({
      wave,
      name: enemyName || '',
      title,
      key: Date.now()
    });
    const timer = setTimeout(() => setShown(null), 1500);
    return () => clearTimeout(timer);
  }, [enabled, wave, enemyName, title]);
  if (!shown) return null;
  const boss = !shown.title && shown.wave >= 10;
  return React.createElement("div", {
    key: shown.key,
    "data-wave-intro": shown.wave,
    "aria-hidden": "true",
    className: `mh-waveintro${boss ? ' mh-waveintro-boss' : ''}`
  }, React.createElement("div", {
    className: "mh-waveintro-line"
  }), React.createElement("div", {
    className: "mh-waveintro-body"
  }, React.createElement("span", {
    className: "mh-waveintro-sub"
  }, boss ? 'FINAL BOSS' : 'BATTLE START'), React.createElement("b", {
    className: "mh-waveintro-title"
  }, shown.title || `WAVE ${shown.wave}`), shown.name && React.createElement("span", {
    className: "mh-waveintro-name"
  }, "VS ", shown.name)), React.createElement("div", {
    className: "mh-waveintro-line"
  }));
};
const EndConfetti = ({
  count = 22
}) => React.createElement("div", {
  "aria-hidden": "true",
  className: "mh-confetti"
}, Array.from({
  length: count
}).map((_, i) => React.createElement("i", {
  key: i,
  style: {
    '--x': `${i * 37 % 100}%`,
    '--d': `${i % 7 * 140}ms`,
    '--r': `${i % 5 * 140 - 280}deg`,
    '--c': ['#fde68a', '#f9a8d4', '#a5f3fc', '#fff', '#fdba74'][i % 5]
  }
})));
const QuickGrowthRow = ({
  st,
  index
}) => {
  const diff = st.after - st.before;
  const d = 250 + index * 130;
  return React.createElement("div", {
    className: `flex items-center gap-2 px-4 py-2 ${index > 0 ? 'border-t border-white/5' : ''}`
  }, React.createElement("span", {
    className: "w-14 shrink-0 text-left text-[11px] font-black text-slate-400"
  }, st.label), React.createElement("span", {
    className: "flex-1 text-right font-mono text-[13px] text-slate-300"
  }, st.before.toLocaleString()), React.createElement("span", {
    className: "shrink-0 text-[11px]",
    style: {
      color: '#2dd4bf'
    }
  }, "→"), React.createElement("span", {
    className: `${diff > 0 ? 'mh-train-num ' : ''}flex-1 text-left font-mono text-[15px] font-black text-white`,
    style: diff > 0 ? {
      '--d': `${d + 800}ms`,
      '--glow': '45,212,191'
    } : undefined
  }, diff > 0 ? React.createElement(TrainingCountUp, {
    from: st.before,
    to: st.after,
    delay: d,
    duration: 800,
    format: v => v.toLocaleString()
  }) : st.after.toLocaleString()), React.createElement("span", {
    className: `${diff > 0 ? 'mh-train-gain ' : ''}w-16 shrink-0 text-right font-mono text-[11px] font-black`,
    style: {
      color: diff > 0 ? '#5eead4' : '#64748b',
      ...(diff > 0 ? {
        '--d': `${d}ms`
      } : {})
    }
  }, diff > 0 ? `+${diff.toLocaleString()}` : '±0'));
};
const EnemyDefeatFx = ({
  fx
}) => {
  if (!fx) return null;
  return React.createElement("div", {
    key: fx.key,
    "data-enemy-defeat-fx": true,
    "aria-hidden": "true"
  }, typeof battleFxRenewOn === 'function' && battleFxRenewOn() ? React.createElement(BattleFxRenewKoBurst, null) : React.createElement("div", {
    className: "mh-defeat-flash"
  }), React.createElement("div", {
    className: `mh-waveintro mh-defeat${fx.boss ? ' mh-defeat-boss' : ''}`
  }, React.createElement("div", {
    className: "mh-waveintro-line"
  }), React.createElement("div", {
    className: "mh-waveintro-body"
  }, React.createElement("span", {
    className: "mh-waveintro-sub"
  }, fx.name, "を倒した！"), React.createElement("b", {
    className: "mh-waveintro-title"
  }, fx.boss ? 'BOSS DOWN!' : 'VICTORY!')), React.createElement("div", {
    className: "mh-waveintro-line"
  })));
};
const PhaseSteps = ({
  plan,
  current,
  nextWave = null,
  className = ''
}) => {
  if (!Array.isArray(plan) || !plan.includes(current)) return null;
  const at = plan.indexOf(current);
  const showNext = Number(nextWave) > 0 && plan.length <= 3;
  const line = (on, key) => React.createElement("span", {
    key: key,
    "aria-hidden": "true",
    className: `block h-px w-1.5 shrink-0${on ? ' mh-ph-step-line' : ''}`,
    style: on ? undefined : {
      background: 'rgba(243,210,122,.16)'
    }
  });
  return React.createElement("nav", {
    "aria-label": `強化フェーズ ${at + 1}/${plan.length}：${PHASE_STEP_LABELS[current] || current}`,
    "data-phase-steps": `${current}:${at + 1}/${plan.length}`,
    className: `flex flex-wrap items-center justify-center gap-x-1 gap-y-1 ${className}`,
    style: {
      '--ph': phaseAccentRgb(current)
    }
  }, plan.map((id, i) => {
    const state = i < at ? 'done' : i === at ? 'now' : 'todo';
    return React.createElement(React.Fragment, {
      key: id
    }, i > 0 && line(i <= at, `line-${id}`), state === 'done' ? React.createElement("span", {
      title: PHASE_STEP_LABELS[id] || id,
      "aria-label": `${PHASE_STEP_LABELS[id] || id}（済み）`,
      className: "mh-ph-step-done mx-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center text-[8px] font-black"
    }, React.createElement("span", null, "✓")) : React.createElement("span", {
      "aria-current": state === 'now' ? 'step' : undefined,
      className: `shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[9px] font-black leading-tight ${state === 'now' ? 'mh-ph-step-now' : 'mh-ph-step-todo'}`
    }, PHASE_STEP_LABELS[id] || id));
  }), showNext && React.createElement(React.Fragment, null, line(false, 'line-next'), React.createElement("span", {
    className: "shrink-0 whitespace-nowrap text-[9px] font-black text-[#c9ae6a]"
  }, "⚔ WAVE ", nextWave)));
};
const OVERLAY_WAIT_SELECTOR = '[data-story-stage],[aria-modal="true"]:not([data-monhero-success]),[role="dialog"]:not([data-monhero-success])';
const overlayOpenNow = () => typeof document !== 'undefined' && !!document.querySelector(OVERLAY_WAIT_SELECTOR);
function WaitForOverlayClose({
  children
}) {
  const [blocked, setBlocked] = useState(overlayOpenNow);
  useEffect(() => {
    const tick = () => setBlocked(overlayOpenNow());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return blocked ? null : children;
}
function ScrollMoreList({
  className = '',
  moreText,
  children,
  ...rest
}) {
  const ref = useRef(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 4);
    measure();
    el.addEventListener('scroll', measure, {
      passive: true
    });
    window.addEventListener('resize', measure);
    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, []);
  return React.createElement(React.Fragment, null, React.createElement("div", _extends({
    ref: ref,
    className: className
  }, rest), children), more && React.createElement("div", {
    "data-scroll-more": true,
    className: "mt-1.5 text-center text-[10px] font-black text-amber-200"
  }, moreText));
}
const GameIcon = ({
  src,
  mark,
  size = 20,
  round = false
}) => React.createElement("span", {
  "aria-hidden": "true",
  className: `mhg-ico${round ? ' round' : ''}`,
  style: {
    '--ico': `${size}px`
  }
}, src ? React.createElement("img", {
  src: src,
  alt: "",
  draggable: false
}) : mark);
const PlateButton = ({
  tone = 'gold',
  thin = false,
  wide = false,
  icon = null,
  gain = '',
  className = '',
  children,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhg-plate${thin ? ' thin' : tone !== 'gold' ? ` ${tone}` : ''}${wide ? ' wide' : ''}${className ? ` ${className}` : ''}`
}), icon, React.createElement("span", null, children), gain ? React.createElement("small", {
  className: "mhg-gain"
}, gain) : null);
const StampToggle = ({
  on,
  onChange,
  label,
  sub = '',
  mark = '済',
  icon = null,
  disabled = false,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: "mhg-tag stamp",
  "aria-pressed": !!on,
  disabled: disabled,
  onClick: () => onChange && onChange(!on)
}), icon, React.createElement("span", {
  className: "mhg-tag-text"
}, React.createElement("b", null, label), sub ? React.createElement("small", null, sub) : null), React.createElement("span", {
  className: "mhg-stamp-slot",
  "aria-hidden": "true"
}, React.createElement("span", {
  className: "mhg-stamp-ink"
}, mark)));
const LampToggle = ({
  on,
  onChange,
  label,
  sub = '',
  icon = null,
  disabled = false,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: "mhg-tag lamp",
  "aria-pressed": !!on,
  disabled: disabled,
  onClick: () => onChange && onChange(!on)
}), React.createElement("span", {
  className: "mhg-lamp-dot",
  "aria-hidden": "true"
}), icon, React.createElement("span", {
  className: "mhg-tag-text"
}, React.createElement("b", null, label), sub ? React.createElement("small", null, sub) : null));
const FlipTag = ({
  on,
  onChange,
  back,
  front,
  tone = 'orange',
  disabled = false,
  style,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhg-flip ${tone}`,
  style: style,
  "aria-pressed": !!on,
  disabled: disabled,
  onClick: () => onChange && onChange(!on)
}), React.createElement("span", {
  className: "mhg-flip-in"
}, React.createElement("span", {
  className: "mhg-flip-face back",
  "aria-hidden": !!on
}, back), React.createElement("span", {
  className: "mhg-flip-face front",
  "aria-hidden": !on
}, front)));
const TapCard = ({
  className = '',
  markColor = '',
  style,
  children,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhg-tap${className ? ` ${className}` : ''}`,
  style: {
    ...(markColor ? {
      '--tap-mark': markColor
    } : {}),
    ...(style || {})
  }
}), children);
const ChipButton = ({
  icon = null,
  className = '',
  children,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhg-chip${className ? ` ${className}` : ''}`
}), icon, React.createElement("span", null, children));
const SegSwitch = ({
  items,
  value,
  onChange,
  style,
  ...rest
}) => React.createElement("div", _extends({}, rest, {
  className: "mhg-seg",
  style: style,
  role: "group"
}), (Array.isArray(items) ? items : []).map(it => React.createElement("button", _extends({
  key: it.id,
  type: "button"
}, it.attrs || {}, {
  "aria-pressed": it.id === value,
  onClick: () => onChange && onChange(it.id)
}), it.label)));
const PlaceHero = ({
  src,
  pos = '50% 40%',
  className = '',
  children = null,
  ...rest
}) => React.createElement("div", _extends({}, rest, {
  className: `mhp-hero${className ? ` ${className}` : ''}`
}), React.createElement("img", {
  src: mhSmallArt(src),
  alt: "",
  draggable: false,
  style: {
    objectPosition: pos
  }
}), children);
const PlaceTile = ({
  tone = 'stone',
  shape = 'small',
  pic = null,
  label,
  sub = '',
  className = '',
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhp-tile ${tone} ${shape}${className ? ` ${className}` : ''}`
}), pic ? React.createElement("span", {
  className: "mhp-tile-pic",
  "aria-hidden": "true"
}, pic) : null, React.createElement("span", {
  className: "mhp-tile-text"
}, React.createElement("b", null, label), sub ? React.createElement("small", null, sub) : null));
const PlaceRow = ({
  cols = 2,
  className = '',
  children,
  ...rest
}) => React.createElement("div", _extends({}, rest, {
  className: `mhp-row${className ? ` ${className}` : ''}`,
  style: {
    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`
  }
}), children);
const PlaceSteps = ({
  className = '',
  children,
  ...rest
}) => {
  const n = React.Children.count(children);
  return React.createElement("div", _extends({}, rest, {
    className: `mhp-steps${className ? ` ${className}` : ''}`,
    style: {
      gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`
    }
  }), children);
};
const PlacePair = ({
  a,
  b
}) => React.createElement("span", {
  className: "mhp-pair"
}, React.createElement("img", {
  src: a,
  alt: "",
  draggable: false
}), React.createElement("img", {
  src: b,
  alt: "",
  draggable: false
}));
const PlaceCard = ({
  tone = 'stone',
  art = null,
  label,
  sub = null,
  className = '',
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhp-card ${tone}${className ? ` ${className}` : ''}`
}), React.createElement("span", {
  className: "mhp-card-art",
  "aria-hidden": "true"
}, art), React.createElement("b", {
  className: "mhp-card-name"
}, label), sub != null ? React.createElement("small", {
  className: "mhp-card-sub"
}, sub) : null);
const TEMPLE_SCENE_SRC = 'images/home/temple-scene.webp';
const TEMPLE_ALTAR_SRC = 'images/home/temple-altar.webp';
const TempleBand = ({
  plate = null,
  mon = null
}) => React.createElement(PlaceHero, {
  src: mon ? TEMPLE_ALTAR_SRC : TEMPLE_SCENE_SRC,
  pos: "50% 45%",
  className: `band${mon ? ' has-mon' : ''} w-full max-w-md mx-auto`,
  "data-temple-hero": true
}, mon ? React.createElement("span", {
  className: "mhp-band-mon",
  "aria-hidden": "true"
}, mon) : null, plate ? React.createElement("div", {
  className: "mhp-hero-plate"
}, plate) : null);
const TempleStage = ({
  mon = null,
  pair = null,
  plate = null,
  tall = false,
  xl = false,
  ...rest
}) => React.createElement(PlaceHero, _extends({
  src: TEMPLE_ALTAR_SRC,
  pos: "50% 70%",
  className: `stage${xl ? ' xl' : tall ? ' tall' : ''} w-full max-w-md mx-auto`,
  "data-temple-hero": true
}, rest), mon ? React.createElement("span", {
  className: "mhp-stage-mon",
  "aria-hidden": "true"
}, mon) : null, pair ? React.createElement("span", {
  className: "mhp-stage-mon pair",
  "aria-hidden": "true"
}, pair) : null, plate ? React.createElement("div", {
  className: "mhp-hero-plate"
}, plate) : null);
const TEMPLE_CARD_CLASS = 'mh-temple-card';
const MB_SCENE_SRC = 'images/home/management-scene.webp';
const MbBand = ({
  plate = null
}) => React.createElement(PlaceHero, {
  src: MB_SCENE_SRC,
  pos: "50% 14%",
  className: "band w-full max-w-md mx-auto",
  "data-mb-hero": true
}, plate ? React.createElement("div", {
  className: "mhp-hero-plate wood"
}, plate) : null);
const MB_CARD_CLASS = 'mh-mb-card w-full rounded-2xl border p-2 flex flex-col items-center gap-1 select-none';
const PLACE_ROOM_CSS = `
  /* 場所の中の画面(2026-12-06 r1206-003): 絵の帯と、素材の色の選ぶ札(PlaceCard)。色は .mhp-tile の --pt-* と同じ */
  .mhp-hero.band { height: clamp(84px, 14vh, 120px); }
  /* 絵の帯の下の端に敷く石の札(所持・必要な物を1行で。字を絵にじかに置かない) */
  .mhp-hero-plate { position: absolute; left: 8px; right: 8px; bottom: 8px; display: flex; align-items: center; justify-content: center; gap: 4px 12px; flex-wrap: wrap;
    box-sizing: border-box; min-height: 32px; padding: 4px 10px; border: 2px solid #fbf6e3; border-radius: 12px; background: #e9dfc3; color: #2c2413; box-shadow: 0 3px 0 #75663f;
    font-size: 11px; font-weight: 700; line-height: 1.3; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .mhp-hero-plate b { font-size: 13px; font-weight: 900; }
  .mhp-hero-plate .is-short { color: #b91c1c; }
  .mhp-hero-plate > span { display: inline-flex; align-items: center; gap: 4px; }
  /* 低い縦の画面(320×568 など)では一覧を広く取るため、帯の絵を外して石の札だけを1行で置く(札の無い帯は出さない) */
  @media (orientation: portrait) and (max-height: 640px) {
    .mhp-hero.band { height: auto; overflow: visible; border: 0; background: none; box-shadow: none; margin-bottom: 8px; }
    .mhp-hero.band > img { display: none; }
    .mhp-hero.band .mhp-hero-plate { position: static; }
    .mhp-hero.band:not(:has(.mhp-hero-plate)) { display: none; }
  }
  /* 横の低い画面: 札のある帯は札だけを並びの順に置く(絵は左の列の下に押し出されるので外す)。札の無い帯(再生)は左の列を絵で埋めたまま */
  @media (orientation: landscape) and (max-height: 600px) {
    [data-mh-screen] > .mhp-hero.band:has(.mhp-hero-plate) { grid-row-end: auto !important; align-self: auto !important; height: auto; overflow: visible; border: 0; background: none; box-shadow: none; margin-bottom: 8px; }
    .mhp-hero.band:has(.mhp-hero-plate) > img { display: none; }
    .mhp-hero.band .mhp-hero-plate { position: static; }
  }
  /* 神殿の中の一覧の札(2026-12-06 r1206-003): ふちを石の色に・地を少し温かい暗さに。選んだ札は黄(決まり §6) */
  /* マーケットの中の札(2026-12-06 r1206-003): 所持の札は屋台の木の色・札のふちを木の色に・地を少し温かい暗さに。買うボタンは板(下のべた影・押すと沈む) */
  .mhp-hero-plate.wood { border-color: #f3d3a4; background: #d9a566; color: #2b1605; box-shadow: 0 3px 0 #5d3713; }
  .mh-market-card-face { border-color: rgba(243, 211, 164, .32); background: #1c1714; }
  .mh-market-buybtn { box-shadow: inset 0 -2px 0 #0000001f, 0 3px 0 #92400e; transition: transform 60ms ease-out, box-shadow 60ms ease-out; }
  .mh-market-buybtn.psyche { box-shadow: inset 0 -2px 0 #0000001f, 0 3px 0 #701a75; }
  .mh-market-buybtn:enabled:active { transform: translateY(2px); box-shadow: inset 0 -2px 0 #0000001f, 0 1px 0 #92400e; }
  /* 選んだ後の画面の主役: 場所の絵の上にモンスターを全身で立たせる(.stage・帯の左 .mhp-band-mon)・費用の石の札(.mhp-plate-row) */
  .mhp-hero.stage { height: clamp(180px, 34vh, 300px); }
  .mhp-hero > img.mhp-hero-mon { position: absolute; left: 50%; bottom: 44px; width: auto; max-width: 80%; height: calc(100% - 56px); transform: translateX(-50%); object-fit: contain; object-position: 50% 100%; }
  .mhp-stage-mon { position: absolute; left: 50%; bottom: 60px; width: 80%; height: calc(100% - 68px); transform: translateX(-50%); display: flex; align-items: flex-end; justify-content: center; pointer-events: none; }
  /* 札が2〜3行に折れる狭い画面は、モンスターを札の上へ上げる。下の一覧が短い画面(tall)は、高い縦の画面だけ舞台を伸ばして空きを吸う */
  @media (max-width: 360px) { .mhp-stage-mon { bottom: 78px; height: calc(100% - 86px); } }
  @media (orientation: portrait) and (min-height: 700px) { .mhp-hero.stage.tall { height: clamp(180px, 46vh, 400px); } }
  @media (orientation: portrait) and (min-height: 700px) { .mhp-hero.stage.xl { height: clamp(180px, 58vh, 500px); } }
  @media (orientation: portrait) and (max-height: 699px) { .mhp-hero.stage.xl { height: clamp(180px, 44vh, 300px); } }
  .mhp-stage-mon > * { width: 100% !important; height: 100% !important; object-fit: contain; object-position: 50% 100%; }
  /* 2体を並べる舞台(合体の確認): 左に主を大きく・右に副を少し小さく。どちらも下合わせ */
  .mhp-stage-mon.pair { gap: 4px; }
  .mhp-stage-mon.pair > * { flex: 1 1 0; min-width: 0; display: flex; align-items: flex-end; justify-content: center; object-fit: initial; }
  .mhp-stage-mon.pair > .sub { height: 74% !important; }
  .mhp-stage-mon.pair > * > * { width: 100% !important; height: 100% !important; object-fit: contain; object-position: 50% 100%; }
  .mhp-band-mon { position: absolute; left: 8px; bottom: 0; width: 30%; height: 100%; display: flex; align-items: flex-end; justify-content: center; pointer-events: none; }
  .mhp-band-mon > img, .mhp-band-mon > canvas { width: 100% !important; height: 100% !important; object-fit: contain; object-position: 50% 100%; }
  .mhp-hero.band.has-mon .mhp-hero-plate { left: 34%; flex-direction: column; align-items: flex-start; gap: 0; bottom: 50%; transform: translateY(50%); }
  @media (orientation: portrait) and (max-height: 640px) { .mhp-hero.band .mhp-band-mon { display: none; } .mhp-hero.band.has-mon .mhp-hero-plate { flex-direction: row; gap: 4px 12px; transform: none; } }
  @media (orientation: landscape) and (max-height: 600px) { .mhp-hero.band:has(.mhp-hero-plate) .mhp-band-mon { display: none; } .mhp-hero.band.has-mon .mhp-hero-plate { flex-direction: row; gap: 4px 12px; transform: none; } }
  .mhp-plate-row { display: flex; align-items: center; justify-content: space-between; gap: 4px 12px; flex-wrap: wrap; box-sizing: border-box; min-height: 36px; padding: 4px 12px;
    border: 2px solid #fbf6e3; border-radius: 12px; background: #e9dfc3; color: #2c2413; box-shadow: 0 3px 0 #75663f;
    font-size: 11px; font-weight: 700; line-height: 1.3; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .mhp-plate-row b { font-size: 13px; font-weight: 900; }
  .mhp-plate-row .is-short { color: #b91c1c; }
  .mhp-plate-row > span { display: inline-flex; align-items: center; gap: 4px; }
  /* M/B管理の中の一覧の札(2026-12-06 r1206-006): ふちを木の色に・地を温かい暗さに。押すと沈む(縮まない)。選んだ札は黄(決まり §6) */
  .mh-mb-card { position: relative; border-color: rgba(243, 211, 164, .30); background: #1c1714; box-shadow: 0 3px 0 #0b0806; margin-bottom: 3px;
    transition: transform 60ms ease-out, box-shadow 60ms ease-out; -webkit-tap-highlight-color: transparent; touch-action: manipulation; overflow: hidden; }
  .mh-mb-card:enabled:active { transform: translateY(2px); box-shadow: 0 1px 0 #0b0806; }
  .mh-mb-card.is-tap::after { content: ''; position: absolute; right: 0; bottom: 0; width: 16px; height: 16px; background: linear-gradient(135deg, transparent 0 50%, #f3d3a4 50% 100%); pointer-events: none; }
  .mh-mb-card[aria-pressed="true"], .mh-mb-card.is-on { border-width: 2px; padding: 7px; border-color: #fde047; background: #2a2618; }
  .mh-mb-card.is-masu:not([aria-pressed="true"]) { border-color: rgba(244, 114, 182, .38); }
  .mh-mb-check { position: absolute; left: 4px; top: 4px; z-index: 10; display: flex; width: 20px; height: 20px; align-items: center; justify-content: center; border-radius: 999px; background: #fde047; color: #1c1714; }
  .mh-mb-box { border-color: rgba(243, 211, 164, .30); background: #1c1714; }
  .mh-mb-info { background: #2a2118; border: 1px solid rgba(243, 211, 164, .45); color: #f3d3a4; box-shadow: 0 2px 0 #0b0806; }
  .mh-mb-info:active { transform: translateY(2px); box-shadow: none; }
  .mh-mb-plate-ink, .mh-mb-plate-ink b, .mh-mb-plate-ink span { color: #2b1605 !important; }
  /* 低い縦の画面(320×568 など)は札を背低くして、一覧が2段見えるように(絵は 48px に戻す) */
  @media (orientation: portrait) and (max-height: 640px) { .mh-mb-art { width: 48px !important; height: 48px !important; } .mh-mb-art-l { width: 64px !important; height: 64px !important; } .mh-mb-art-l > img, .mh-mb-art-l > span { width: 100% !important; height: 100% !important; } }
  .mh-mb-slot { box-sizing: border-box; border: 1px solid rgba(243, 211, 164, .30); background: #1c1714; box-shadow: inset 0 2px 0 #00000059; color: rgba(243, 211, 164, .55); }
  .mh-temple-card { border-color: rgba(233, 223, 195, .38); background: #19171f; }
  .mh-temple-card.is-on,
  .mh-temple-card[aria-pressed="true"] { border-color: #fde047; background: #2a2618; }
  .mhp-card {
    --pt-face: #e9dfc3; --pt-edge: #fbf6e3; --pt-under: #75663f; --pt-ink: #2c2413; --pt-sub: #6b5b36; --pt-pic: #d2c49d;
    position: relative; display: flex; flex-direction: column; align-items: stretch; box-sizing: border-box; min-width: 0; margin: 0 0 4px; padding: 6px 6px 8px;
    border: 2px solid var(--pt-edge); border-radius: 12px; background: var(--pt-face); color: var(--pt-ink); text-align: center;
    box-shadow: inset 0 -3px 0 #0000001a, 0 4px 0 var(--pt-under); transition: transform 60ms ease-out, box-shadow 60ms ease-out;
    -webkit-tap-highlight-color: transparent; touch-action: manipulation; cursor: pointer;
  }
  .mhp-card.wood { --pt-face: #d9a566; --pt-edge: #f3d3a4; --pt-under: #5d3713; --pt-ink: #2b1605; --pt-sub: #6a4318; --pt-pic: #c28a4a; }
  .mhp-card:enabled:active { transform: translateY(3px); box-shadow: inset 0 -3px 0 #0000001a, 0 1px 0 var(--pt-under); }
  .mhp-card:focus-visible { outline: 2px solid var(--mh-gold-light, #f3d494); outline-offset: 2px; }
  .mhp-card-art { position: relative; display: block; width: 100%; aspect-ratio: 1 / 1; border-radius: 8px; background: var(--pt-pic); box-shadow: inset 0 2px 0 #00000026; overflow: hidden; }
  .mhp-card-art > img { position: absolute; inset: 6% 6% 0; width: 88%; height: 94%; object-fit: contain; object-position: 50% 100%; pointer-events: none; -webkit-user-drag: none; }
  .mhp-card-name { display: block; margin-top: 4px; font-size: 13px; font-weight: 900; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 0 #ffffff80; }
  .mhp-card-sub { display: block; font-size: 11px; font-weight: 700; line-height: 1.3; white-space: nowrap; color: var(--pt-sub); font-variant-numeric: tabular-nums; }
  .mhp-card-sub > b { font-weight: 900; color: var(--pt-ink); }
  @media (max-width: 340px) { .mhp-card-name { font-size: 11px; } }
`;
const ensurePlaceRoomCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-place-room-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-place-room-css';
    el.textContent = PLACE_ROOM_CSS;
    document.head.appendChild(el);
  } catch (_) {}
};
ensurePlaceRoomCss();
const cloudFmtTime = value => {
  const t = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(t) || t <= 0) return '—';
  const d = new Date(t);
  const p = n => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const cloudFmtNum = n => Number.isFinite(Number(n)) && n !== null ? Math.floor(Number(n)).toLocaleString() : '—';
const cloudFmtSize = n => Number.isFinite(Number(n)) && n > 0 ? `${(Number(n) / 1048576).toFixed(2)} MB` : '—';
const CloudSummaryCard = ({
  title,
  sub,
  summary,
  fresh = false,
  data
}) => React.createElement("div", _extends({}, data || {}, {
  className: `rounded-2xl p-3 ${fresh ? 'border-2 border-[#fde047] bg-[#2a2610]' : 'border border-[var(--mh-border)] bg-[var(--mh-surface-low)]'}`
}), React.createElement("div", {
  className: "flex items-center gap-2 min-w-0"
}, React.createElement("div", {
  className: "min-w-0 flex-1"
}, React.createElement("div", {
  className: "text-[16px] font-black leading-tight truncate"
}, title), React.createElement("div", {
  className: "text-[11px] font-bold text-[var(--mh-muted)] truncate"
}, sub)), fresh && React.createElement("span", {
  className: "shrink-0 rounded-lg bg-[#fde047] px-2 text-[11px] font-black leading-5 text-[#3b2f00]"
}, "新しい")), React.createElement("div", {
  className: "mt-2 grid grid-cols-3 gap-1.5"
}, [['ブリーダーLv', cloudFmtNum(summary && summary.lv)], ['マスモン', summary && summary.mons !== null && summary.mons !== undefined ? `${cloudFmtNum(summary.mons)}体` : '—'], ['ダイヤ', cloudFmtNum(summary && summary.gold)]].map(([k, v]) => React.createElement("div", {
  key: k,
  className: "min-w-0 rounded-xl border border-[var(--mh-border)] bg-black/20 px-1 py-1.5 text-center"
}, React.createElement("div", {
  className: "text-[10px] font-bold text-[var(--mh-muted)] truncate"
}, k), React.createElement("div", {
  className: "text-[13px] font-black tabular-nums truncate"
}, v)))));
const CloudLinkGuide = () => React.createElement("div", {
  "data-cloud-link-guide": true,
  className: "rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3"
}, React.createElement("div", {
  className: "text-[11px] font-bold text-[var(--mh-muted)]"
}, "連携するとできること"), React.createElement("ul", {
  className: "mt-1 flex flex-col gap-1 text-[13px] font-bold leading-relaxed"
}, React.createElement("li", {
  style: JA_LABEL_STYLE
}, "・遊びの区切りごとに、セーブを自動で保存"), React.createElement("li", {
  style: JA_LABEL_STYLE
}, "・機種変更のときは、新しい端末で同じ Google と連携 →「クラウドから復元」")), React.createElement("div", {
  style: JA_LABEL_STYLE,
  className: "mt-2 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]"
}, "「バックアップ」「復元」のタブは、ファイルやコードで自分で控えるやり方です。どちらも使えます。"));
function CloudBackupSheet({
  onClose,
  initialView = 'main',
  zIndex
}) {
  const [session, setSession] = useState(() => cloudReadSession());
  const [slots, setCloudSlots] = useState(null);
  const [view, setView] = useState('main');
  const [conflict, setConflict] = useState(null);
  const [busy, setBusy] = useState('');
  const [cstate, setCstate] = useState(() => cloudReadState());
  const [note, setNote] = useState('');
  const reload = useCallback(async () => {
    const s = await mhCloudGetSession();
    setSession(s);
    setCloudSlots(s ? await mhCloudReadSlots(s) : null);
    setCstate(cloudReadState());
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  useEffect(() => {
    const onAuto = () => reload();
    window.addEventListener('mh-cloud-auto', onAuto);
    window.addEventListener('mh-cloud-auth', onAuto);
    return () => {
      window.removeEventListener('mh-cloud-auto', onAuto);
      window.removeEventListener('mh-cloud-auth', onAuto);
    };
  }, [reload]);
  const openConflict = () => run('読んでいます…', async () => {
    const s = await mhCloudGetSession();
    const sl = s ? await mhCloudReadSlots(s) : null;
    setConflict({
      cloud: sl && sl.latest
    });
    setView('conflict');
  });
  useEffect(() => {
    if (initialView === 'conflict') openConflict();
  }, []);
  const run = async (label, fn) => {
    setBusy(label);
    setNote('');
    try {
      return await fn();
    } finally {
      setBusy('');
    }
  };
  const backupNow = () => run('保存しています…', async () => {
    const r = await mhCloudBackupNow();
    if (r.ok) {
      setNote(`保存しました(${cloudFmtTime(r.at)})`);
      await reload();
      return;
    }
    if (r.reason === 'conflict') {
      setConflict(r);
      setView('conflict');
      return;
    }
    setNote(cloudSaveReasonText(r.reason));
  });
  const restore = (fromSlot, backupSlot) => run('復元しています…', async () => {
    const r = await mhCloudRestore(fromSlot, backupSlot);
    if (r.ok && r.reload) {
      setNote('復元しました。ゲームを開き直します');
      setTimeout(() => window.location.reload(), 900);
      return;
    }
    setNote(cloudSaveReasonText(r.reason));
    setView('main');
  });
  const keepLocal = () => run('保存しています…', async () => {
    const r = await mhCloudKeepLocal();
    setNote(r.ok ? 'この端末のデータを保存しました' : cloudSaveReasonText(r.reason));
    setView('main');
    await reload();
  });
  const forget = () => run('消しています…', async () => {
    const r = await mhCloudForget();
    setNote(r.ok ? 'クラウドのデータを消しました' : cloudSaveReasonText(r.reason));
    setView('main');
    await reload();
  });
  const signOut = () => run('解除しています…', async () => {
    await mhCloudSignOut();
    setSession(null);
    setCloudSlots(null);
    setNote('連携を解除しました');
  });
  const signIn = () => run('開いています…', async () => {
    const r = await mhCloudSignIn('google');
    if (!r.ok) setNote(cloudAuthReasonText(r.reason));
  });
  const latest = slots && slots.latest;
  const local = cloudSummaryOf(cloudCollectLocal());
  const disabled = !!busy;
  const msg = (busy || note) && React.createElement("p", {
    "data-cloud-note": true,
    className: "text-[11px] font-bold text-amber-200"
  }, busy || note);
  let title = 'アカウント連携';
  let body;
  let footer;
  if (!session) {
    body = React.createElement(React.Fragment, null, React.createElement(PlateButton, {
      wide: true,
      "data-cloud-signin": "google",
      disabled: disabled,
      onClick: signIn
    }, "Google で連携する"), React.createElement(CloudLinkGuide, null), React.createElement("div", {
      className: "rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3"
    }, React.createElement("div", {
      className: "text-[11px] font-bold text-[var(--mh-muted)]"
    }, "保存するもの"), React.createElement("div", {
      className: "mt-1 text-[13px] font-black"
    }, "この端末のセーブデータだけ"), React.createElement("div", {
      style: JA_LABEL_STYLE,
      className: "mt-1 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]"
    }, "メールアドレスや名前はゲームに出しません。連携はいつでも解除できます。")), msg);
  } else if (view === 'conflict') {
    title = 'どちらのデータで遊びますか';
    const cloud = conflict && conflict.cloud;
    body = React.createElement(React.Fragment, null, React.createElement("p", {
      style: JA_LABEL_STYLE,
      className: "text-[13px] font-bold leading-relaxed"
    }, "別の端末で保存したデータが、クラウドにあります。"), React.createElement(CloudSummaryCard, {
      data: {
        'data-cloud-conflict-card': 'cloud'
      },
      title: "クラウド",
      sub: `最後に保存 ${cloudFmtTime(cloud && cloud.saved_at)}`,
      summary: cloud && cloud.summary,
      fresh: true
    }), React.createElement(CloudSummaryCard, {
      data: {
        'data-cloud-conflict-card': 'local'
      },
      title: "この端末",
      sub: "いま遊んでいるデータ",
      summary: local
    }), React.createElement("p", {
      style: JA_LABEL_STYLE,
      className: "text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]"
    }, "選ばなかった方も控えに残るので、あとから復元できます。"), msg);
    footer = React.createElement("div", {
      className: "flex gap-2 w-full"
    }, React.createElement(PlateButton, {
      thin: true,
      className: "flex-1",
      "data-cloud-keep": "local",
      disabled: disabled,
      onClick: keepLocal
    }, "この端末"), React.createElement(PlateButton, {
      className: "flex-1",
      "data-cloud-keep": "cloud",
      disabled: disabled,
      onClick: () => restore('latest', 'not_chosen')
    }, "クラウド ▶"));
  } else if (view === 'restore') {
    title = 'クラウドから復元します';
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3"
    }, React.createElement("div", {
      className: "text-[11px] font-bold text-[var(--mh-muted)]"
    }, "復元するデータ"), React.createElement("div", {
      className: "text-[20px] font-black tabular-nums"
    }, cloudFmtTime(latest && latest.saved_at)), React.createElement("div", {
      className: "text-[11px] font-bold text-[var(--mh-muted)]"
    }, "ブリーダーLv ", cloudFmtNum(latest && latest.summary && latest.summary.lv), " · マスモン ", cloudFmtNum(latest && latest.summary && latest.summary.mons), "体")), React.createElement("div", {
      className: "rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3"
    }, React.createElement("div", {
      className: "text-[11px] font-bold text-[var(--mh-muted)]"
    }, "いまの端末のデータ"), React.createElement("div", {
      className: "mt-1 text-[13px] font-black"
    }, "復元する前に控えを取ります"), React.createElement("div", {
      style: JA_LABEL_STYLE,
      className: "mt-1 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]"
    }, "控えはクラウドと端末の両方に残ります。")), React.createElement("p", {
      style: JA_LABEL_STYLE,
      className: "text-[11px] font-bold text-[var(--mh-muted)]"
    }, "復元したあと、ゲームを開き直します。"), msg);
    footer = React.createElement("div", {
      className: "flex gap-2 w-full"
    }, React.createElement(PlateButton, {
      thin: true,
      className: "flex-1",
      disabled: disabled,
      onClick: () => setView('main')
    }, "キャンセル"), React.createElement(PlateButton, {
      className: "flex-1",
      "data-cloud-restore-go": true,
      disabled: disabled,
      onClick: () => restore('latest', 'before_restore')
    }, "復元する"));
  } else if (view === 'forget') {
    title = 'クラウドのデータを消します';
    body = React.createElement(React.Fragment, null, React.createElement("p", {
      style: JA_LABEL_STYLE,
      className: "text-[13px] font-bold leading-relaxed"
    }, "保存したデータと控えを、クラウドから全部消します。この端末のデータは消えません。"), msg);
    footer = React.createElement("div", {
      className: "flex gap-2 w-full"
    }, React.createElement(PlateButton, {
      thin: true,
      className: "flex-1",
      disabled: disabled,
      onClick: () => setView('main')
    }, "キャンセル"), React.createElement(PlateButton, {
      tone: "danger",
      className: "flex-1",
      "data-cloud-forget-go": true,
      disabled: disabled,
      onClick: forget
    }, "消す"));
  } else {
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      "data-cloud-status": true,
      className: "rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3"
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement("span", {
      className: "rounded-lg border border-[#34d399] bg-[#064e3b] px-2 text-[11px] font-black leading-5 text-[#a7f3d0]"
    }, "Google と連携中")), React.createElement("div", {
      className: "mt-2 text-[11px] font-bold text-[var(--mh-muted)]"
    }, "最後に保存した日時"), React.createElement("div", {
      className: "text-[20px] font-black tabular-nums"
    }, latest ? cloudFmtTime(latest.saved_at) : 'まだ保存していません'), latest && React.createElement("div", {
      className: "text-[11px] font-bold text-[var(--mh-muted)]"
    }, latest.device_id === cloudDeviceId() ? 'この端末から' : '別の端末から', " · ", cloudFmtSize(latest.size_bytes))), cstate.conflictRev ? React.createElement(TapCard, {
      "data-cloud-conflict-wait": true,
      onClick: openConflict,
      className: "rounded-2xl border-2 border-[#fde047] bg-[#2a2610] p-3 text-left"
    }, React.createElement("div", {
      className: "text-[13px] font-black"
    }, "別の端末のデータがあります"), React.createElement("div", {
      style: JA_LABEL_STYLE,
      className: "text-[11px] font-bold text-[var(--mh-muted)]"
    }, "選ぶまで、自動では保存しません")) : null, React.createElement(LampToggle, {
      "data-cloud-auto": true,
      on: cstate.auto,
      label: "自動で保存",
      sub: "遊びの区切りごと",
      onChange: on => {
        mhCloudSetAuto(on);
        setCstate(cloudReadState());
      }
    }), React.createElement(PlateButton, {
      wide: true,
      "data-cloud-backup-now": true,
      disabled: disabled,
      onClick: backupNow
    }, "いま保存する"), React.createElement("div", {
      className: "grid grid-cols-2 gap-2"
    }, React.createElement(PlateButton, {
      thin: true,
      "data-cloud-restore": true,
      disabled: disabled || !latest,
      onClick: () => setView('restore')
    }, "クラウドから復元"), React.createElement(PlateButton, {
      thin: true,
      "data-cloud-signout": true,
      disabled: disabled,
      onClick: signOut
    }, "連携を解除")), React.createElement("div", {
      "data-cloud-restore-howto": true,
      className: "rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3"
    }, React.createElement("div", {
      className: "text-[11px] font-bold text-[var(--mh-muted)]"
    }, "機種変更のとき"), React.createElement("div", {
      style: JA_LABEL_STYLE,
      className: "mt-1 text-[13px] font-bold leading-relaxed"
    }, "新しい端末で同じ Google と連携し、「クラウドから復元」を押します。")), React.createElement("button", {
      type: "button",
      "data-cloud-forget": true,
      disabled: disabled || !slots || !(slots.latest || slots.before_restore || slots.not_chosen),
      onClick: () => setView('forget'),
      className: "min-h-[44px] text-[11px] font-bold text-[var(--mh-muted)] underline disabled:opacity-40"
    }, "クラウドのデータを消す"), msg);
  }
  return React.createElement(ModalSheet, _extends({
    title: title,
    label: "アカウント連携",
    onClose: busy ? null : onClose,
    dataProps: {
      'data-cloud-backup-sheet': view
    }
  }, zIndex ? {
    zIndex
  } : {}, {
    footer: footer || React.createElement(ModalSheetButton, {
      back: true,
      onClick: busy ? undefined : onClose
    }, "閉じる")
  }), React.createElement("div", {
    className: "flex flex-col gap-2"
  }, body));
}
function CloudConflictNotice() {
  const [rev, setRev] = useState(() => cloudReadSession() ? cloudReadState().conflictRev : null);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const read = () => setRev(cloudReadSession() ? cloudReadState().conflictRev : null);
    window.addEventListener('mh-cloud-state', read);
    window.addEventListener('mh-cloud-auto', read);
    return () => {
      window.removeEventListener('mh-cloud-state', read);
      window.removeEventListener('mh-cloud-auto', read);
    };
  }, []);
  if (open) return React.createElement(CloudBackupSheet, {
    initialView: "conflict",
    onClose: () => {
      setOpen(false);
      setRev(cloudReadState().conflictRev);
    }
  });
  if (!rev || hidden) return null;
  const node = React.createElement("div", {
    role: "alert",
    "data-cloud-conflict-notice": true,
    className: "fixed left-3 right-3 flex items-center gap-2 rounded-2xl border-2 border-[#fde047] bg-[#2a2610] p-2",
    style: {
      top: 'calc(8px + env(safe-area-inset-top))',
      zIndex: 2147483646
    }
  }, React.createElement(TapCard, {
    onClick: () => setOpen(true),
    className: "min-w-0 flex-1 bg-transparent p-1 text-left"
  }, React.createElement("div", {
    style: JA_LABEL_STYLE,
    className: "text-[13px] font-black leading-snug"
  }, "別の端末のデータがあります"), React.createElement("div", {
    style: JA_LABEL_STYLE,
    className: "text-[11px] font-bold text-[var(--mh-muted)]"
  }, "選ぶまで、自動では保存しません")), React.createElement("button", {
    type: "button",
    "aria-label": "この知らせを閉じる",
    onClick: () => setHidden(true),
    className: "shrink-0 w-11 min-h-[44px] rounded-xl text-[16px] font-black text-[var(--mh-muted)]"
  }, "✕"));
  const target = typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : null;
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
}
const cloudBackupEntryVisible = () => {
  if (CLOUD_BACKUP_PUBLIC_RELEASE) return true;
  try {
    return window.localStorage.getItem('mh_debug_entry_v1') === '1';
  } catch (_) {
    return false;
  }
};
function CloudBackupEntry() {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick(n => n + 1);
    window.addEventListener('mh-cloud-state', bump);
    window.addEventListener('mh-cloud-auth', bump);
    return () => {
      window.removeEventListener('mh-cloud-state', bump);
      window.removeEventListener('mh-cloud-auth', bump);
    };
  }, []);
  if (!cloudBackupEntryVisible()) return null;
  const session = cloudReadSession();
  const state = cloudReadState();
  const line = !session ? '未連携 · Google と連携すると自動で保存' : state.conflictRev ? '別の端末のデータがあります' : state.lastAt ? `Google と連携中 · 最後に保存 ${cloudFmtTime(state.lastAt)}` : 'Google と連携中';
  return React.createElement("div", {
    "data-cloud-backup-entry": session ? 'on' : 'off',
    "data-tick": tick,
    className: "mb-3 flex items-center gap-2 rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] px-3 py-2 text-left"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "text-[13px] font-black leading-tight text-white"
  }, "アカウント連携"), React.createElement("div", {
    style: JA_LABEL_STYLE,
    className: "text-[11px] font-bold leading-snug text-[var(--mh-muted)]"
  }, line)), React.createElement(PlateButton, {
    thin: true,
    className: "shrink-0",
    "data-cloud-entry-open": true,
    onClick: () => setOpen(true)
  }, "開く ▶"), open && React.createElement(CloudBackupSheet, {
    zIndex: 90010,
    onClose: () => {
      setOpen(false);
      setTick(n => n + 1);
    }
  }));
}
const CLOUD_LINK_TIP_KEY = 'mh_cloud_link_tip_seen_v1';
let cloudLinkTipShownThisRun = false;
const cloudLinkTipSeen = () => {
  try {
    return !!cloudParse(window.localStorage.getItem(CLOUD_LINK_TIP_KEY));
  } catch (_) {
    return true;
  }
};
const cloudLinkTipShouldShow = () => {
  try {
    if (!CLOUD_BACKUP_PUBLIC_RELEASE || !CLOUD_BACKUP_NOTICE_RELEASE) return false;
    if (cloudLinkTipSeen() || cloudReadSession()) return false;
    if (cloudParse(window.localStorage.getItem('mh_onboarded')) !== true) return false;
    return true;
  } catch (_) {
    return false;
  }
};
function CloudLinkTip() {
  const [show, setShow] = useState(false);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (!cloudLinkTipShouldShow()) return undefined;
    const t = setTimeout(() => {
      if (!cloudLinkTipShouldShow()) return;
      if (document.querySelector('.mh-msheet, [role="dialog"][aria-modal="true"]')) return;
      cloudLsSet(CLOUD_LINK_TIP_KEY, JSON.stringify({
        v: 1,
        at: Date.now()
      }));
      cloudLinkTipShownThisRun = true;
      setShow(true);
    }, 2500);
    return () => clearTimeout(t);
  }, []);
  if (sheet) return React.createElement(CloudBackupSheet, {
    onClose: () => setSheet(false)
  });
  if (!show) return null;
  return React.createElement(ModalSheet, {
    title: "アカウント連携のおすすめ",
    label: "アカウント連携のおすすめ",
    onClose: () => setShow(false),
    dataProps: {
      'data-cloud-link-tip': '1'
    },
    footer: React.createElement("div", {
      className: "flex gap-2 w-full"
    }, React.createElement(PlateButton, {
      thin: true,
      className: "flex-1",
      "data-cloud-link-tip-later": true,
      onClick: () => setShow(false)
    }, "あとで"), React.createElement(PlateButton, {
      className: "flex-1",
      "data-cloud-link-tip-go": true,
      onClick: () => {
        setShow(false);
        setSheet(true);
      }
    }, "連携する"))
  }, React.createElement("div", {
    className: "flex flex-col gap-2"
  }, React.createElement("p", {
    style: JA_LABEL_STYLE,
    className: "text-[13px] font-bold leading-relaxed"
  }, "Google と連携しておくと、セーブを自動で保存できます。"), React.createElement("p", {
    style: JA_LABEL_STYLE,
    className: "text-[13px] font-bold leading-relaxed"
  }, "機種変更やアプリの入れ直しのときも、同じ Google と連携すれば続きから遊べます。"), React.createElement("p", {
    style: JA_LABEL_STYLE,
    className: "text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]"
  }, "あとからでも、設定の「データ引き継ぎ」→「アカウント連携」で連携できます。")));
}
const CLOUD_LINK_ASSISTANT_TIP_KEY = 'mh_cloud_link_assistant_tip_seen_v1';
const CLOUD_LINK_ASSISTANT_TIP_LINES = Object.freeze({
  mua: 'ねぇねぇ、アカウント連携ってもうした？ Google と連携しておくと自動で保存されて、機種変更しても、もし端末が壊れちゃっても続きから遊べるんだよ！ 設定の「データ引き継ぎ」→「アカウント連携」からできるからね♪',
  kiki: 'アカウント連携はお済みでつか？ Google と連携しておくと自動で保存されて、機種変更や端末が壊れたときも、続きから遊べまつ。設定の「データ引き継ぎ」→「アカウント連携」からできまつよ。',
  momosuke: 'ねぇ、アカウント連携ってした？ Google と連携しとくと自動で保存されて、機種変更しても端末が壊れちゃっても続きから遊べるんだよ♡ 設定の「データ引き継ぎ」→「アカウント連携」からできるからね！',
  dra: 'アカウント連携はもうしたか？ Google と連携しておくと自動で保存されて、機種変更しても端末が壊れても続きから遊べるんだぞ。設定の「データ引き継ぎ」→「アカウント連携」からできるからな。えへへ',
  atsu: 'アカウント連携ってもうした？ Google と連携しとくと自動で保存されるし、機種変更しても端末が壊れても続きから遊べるよ。設定の「データ引き継ぎ」→「アカウント連携」からできるからね笑',
  kyuko: 'ほい！ アカウント連携ってもうしたぁ？ Google と連携しとくと自動で保存されて、機種変更しても端末が壊れても続きから遊べるよぉ。設定の「データ引き継ぎ」→「アカウント連携」からできるよ笑',
  sorashido: 'アカウント連携はもうしましたか？ Google と連携しておくと自動で保存されて、機種変更しても端末が壊れても続きから遊べますよ！ 設定の「データ引き継ぎ」→「アカウント連携」からできます笑',
  erubin: 'アカウント連携はもうしてあるかな？ Google と連携しておくと自動で保存されて、機種変更しても端末が壊れても続きから遊べるよ。設定の「データ引き継ぎ」→「アカウント連携」からできるから、よかったらしておこうか'
});
const cloudLinkAssistantTipShouldShow = () => {
  try {
    if (!CLOUD_BACKUP_PUBLIC_RELEASE || !CLOUD_BACKUP_NOTICE_RELEASE) return false;
    if (cloudLinkTipShownThisRun || cloudReadSession()) return false;
    if (cloudParse(window.localStorage.getItem(CLOUD_LINK_ASSISTANT_TIP_KEY))) return false;
    if (cloudParse(window.localStorage.getItem('mh_onboarded')) !== true) return false;
    return true;
  } catch (_) {
    return false;
  }
};
function CloudLinkAssistantTip({
  activeAssistant,
  blocked = false
}) {
  const [show, setShow] = useState(false);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (blocked || show || !cloudLinkAssistantTipShouldShow()) return undefined;
    const t = setTimeout(() => {
      if (!cloudLinkAssistantTipShouldShow()) return;
      if (document.querySelector('.mh-msheet, [role="dialog"][aria-modal="true"]')) return;
      cloudLsSet(CLOUD_LINK_ASSISTANT_TIP_KEY, JSON.stringify({
        v: 1,
        at: Date.now()
      }));
      setShow(true);
    }, 3000);
    return () => clearTimeout(t);
  }, [blocked, show]);
  if (sheet) return React.createElement(CloudBackupSheet, {
    onClose: () => setSheet(false)
  });
  if (!show) return null;
  const who = activeAssistant || (typeof assistantById === 'function' ? assistantById('mua') : null);
  const line = CLOUD_LINK_ASSISTANT_TIP_LINES[who && who.id] || CLOUD_LINK_ASSISTANT_TIP_LINES.mua;
  const accent = who && who.accent || '#f472b6';
  return React.createElement(ModalSheet, {
    title: "アカウント連携のおすすめ",
    label: "アカウント連携のおすすめ",
    onClose: () => setShow(false),
    dataProps: {
      'data-cloud-link-assistant-tip': who ? who.id : '1'
    },
    footer: React.createElement("div", {
      className: "flex gap-2 w-full"
    }, React.createElement(PlateButton, {
      thin: true,
      className: "flex-1",
      "data-cloud-link-assistant-tip-later": true,
      onClick: () => setShow(false)
    }, "あとで"), React.createElement(PlateButton, {
      className: "flex-1",
      "data-cloud-link-assistant-tip-go": true,
      onClick: () => {
        setShow(false);
        setSheet(true);
      }
    }, "連携する ▶"))
  }, React.createElement("div", {
    className: "flex items-end gap-2"
  }, who && React.createElement(AssistantFace, {
    who: who,
    size: 64,
    accent: accent,
    expression: "happy"
  }), React.createElement("div", {
    className: "min-w-0 flex-1 rounded-2xl border-2 bg-slate-900 p-3 text-[13px] font-bold leading-relaxed text-white",
    style: {
      borderColor: accent,
      ...(typeof bubbleWrapStyle === 'function' ? bubbleWrapStyle() : {})
    }
  }, typeof bubbleWrap === 'function' ? bubbleWrap(line) : line)));
}
