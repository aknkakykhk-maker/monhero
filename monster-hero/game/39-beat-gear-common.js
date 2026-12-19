const BEAT_GEAR_COMMON_KEY = 'mh_gear_common_v1';
const BEAT_GEAR_COMMON_LOADOUT_KEY = 'mh_gear_common_loadout_v1';
const BEAT_GEAR_COMMON_CODEX_KEY = 'mh_gear_common_book_v1';
const BEAT_GEAR_COMMON_MIGRATED_KEY = 'mh_gear_common_migrated_v1';
const BEAT_QUEST_ARMOR_META_KEY = 'mh_beat_quest_bag_armor_v2';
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
  stone_pendant: 'chest',
  plain_sword: 'arm',
  combo_gauntlet: 'arm',
  drum_stick: 'arm',
  ribbon: 'arm',
  wood_bangle: 'arm',
  wood_shield: 'chest',
  leather_vest: 'chest',
  traveler_scarf: 'chest',
  sailor_vest: 'chest',
  reef_shield: 'chest'
});
const BEAT_QUEST_ARMOR_FORMS = Object.freeze({
  arm: Object.freeze(['gauntlet', 'bangle', 'ring', 'band', 'tool']),
  chest: Object.freeze(['shield', 'vest', 'mantle', 'pendant', 'mask']),
  charm: Object.freeze(['pouch', 'flower', 'jewel', 'horn', 'nut']),
  inst: Object.freeze(['bell', 'staff', 'feather', 'gear', 'drum'])
});
const BEAT_QUEST_ARMOR_FORM_OF = Object.freeze({
  plain_sword: 'tool',
  combo_gauntlet: 'gauntlet',
  drum_stick: 'tool',
  gamble_ring: 'ring',
  ribbon: 'band',
  wood_bangle: 'bangle',
  heavy_shield: 'shield',
  stone_pendant: 'pendant',
  cursed_mask: 'mask',
  wood_shield: 'shield',
  reef_shield: 'shield',
  leather_vest: 'vest',
  sailor_vest: 'vest',
  traveler_scarf: 'mantle',
  plain_charm: 'pouch',
  heal_flower: 'flower',
  mu_horn: 'horn',
  bell_charm: 'pouch',
  feather_charm: 'pouch',
  moon_charm: 'pouch',
  flower_crown: 'flower',
  earring: 'jewel',
  star_brooch: 'jewel',
  acorn_charm: 'nut',
  twin_bell: 'bell',
  hold_staff: 'staff',
  flick_wing: 'feather',
  metronome: 'gear'
});
const beatQuestArmorArtOf = it => {
  const b = beatGearBaseOf(it);
  if (!b || it.from === 'dungeon') return '';
  const form = BEAT_QUEST_ARMOR_FORM_OF[b.id],
    slot = beatGearSlotOf(it);
  if (!form || !BEAT_QUEST_ARMOR_FORMS[slot] || !BEAT_QUEST_ARMOR_FORMS[slot].includes(form)) return '';
  const rank = (typeof beatQuestGearRankOf === 'function' ? beatQuestGearRankOf(it) : 0) || 1;
  return `images/beat-quest-armor/${slot}-${form}-${rank <= 4 ? 'NURL'[rank - 1] : `t${String(Math.min(10, rank)).padStart(2, '0')}`}.webp`;
};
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
    v: Object.freeze([3, 4, 5, 6])
  }),
  chest: Object.freeze({
    fx: 'hp',
    label: '体力',
    v: Object.freeze([4, 5, 6, 8])
  }),
  charm: Object.freeze({
    fx: 'guardUp',
    label: '守り',
    v: Object.freeze([2, 3, 4, 5])
  })
});
const BEAT_GEAR_DUNGEON_BATTLE_FLAT = Object.freeze({
  mochi_band: Object.freeze({
    hpFlat: 30,
    defFlat: 4
  }),
  suezo_lens: Object.freeze({
    hpFlat: 42,
    defFlat: 12
  }),
  ham_pouch: Object.freeze({
    hpFlat: 24
  }),
  oboro_leaf: Object.freeze({
    defFlat: 10
  }),
  tiger_claw: Object.freeze({
    atkFlat: 20
  }),
  pixie_feather: Object.freeze({
    hpFlat: 55,
    defFlat: 14
  }),
  mia_score: Object.freeze({
    hpFlat: 36
  }),
  golem_plate: Object.freeze({
    hpFlat: 65,
    defFlat: 24
  }),
  zan_guard: Object.freeze({
    atkFlat: 20,
    defFlat: 12
  }),
  monol_mirror: Object.freeze({
    defFlat: 24
  }),
  guard_crown: Object.freeze({
    hpFlat: 80,
    defFlat: 28
  }),
  green_shard: Object.freeze({
    atkFlat: 18,
    hpFlat: 18
  }),
  charm_mua: Object.freeze({
    hpFlat: 44
  }),
  charm_kiki: Object.freeze({
    atkFlat: 22
  }),
  charm_momosuke: Object.freeze({
    hpFlat: 34,
    defFlat: 8
  }),
  charm_atsu: Object.freeze({
    defFlat: 22
  }),
  kiki_ribbon_n: Object.freeze({
    atkFlat: 6
  }),
  kiki_ribbon_u: Object.freeze({
    atkFlat: 8
  }),
  kiki_ribbon_r: Object.freeze({
    atkFlat: 10
  }),
  kiki_ribbon_l: Object.freeze({
    atkFlat: 12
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
const beatGearBattlePlusMul = plus => 1 + 0.05 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const BEAT_GEAR_PLAY_SCALE = Object.freeze(['life', 'drop', 'claw', 'marvHeal', 'chainHeal']);
const beatGearBattleFx = it => {
  const b = beatGearBaseOf(it);
  if (!b) return {};
  if (it.from === 'quest') return typeof beatQuestItemFx === 'function' ? beatQuestItemFx(it) : {};
  const face = BEAT_GEAR_BATTLE_FACE[beatGearSlotOf(it)];
  if (!face) return {};
  const v = face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0];
  return {
    ...BEAT_GEAR_DUNGEON_BATTLE_FLAT[b.id],
    [face.fx]: Math.round(v / 100 * beatGearBattlePlusMul(it.plus) * 1000) / 1000
  };
};
const BEAT_QUEST_STORY_EQUIP_KEY = 'mh_beat_quest_story_equip_v1';
const beatQuestStoryEquipFamily = it => {
  if (!it) return '';
  const base = /^kiki_ribbon_[nurl]$/.test(it.base) ? 'kiki_ribbon' : it.base;
  return (base === 'kiki_ribbon' ? '' : it.from + ':') + base;
};
const beatQuestStoryEquipKind = it => {
  const slot = beatGearSlotOf(it);
  return slot === 'chest' ? 'armor' : ['arm', 'charm', 'inst'].includes(slot) ? 'acc' : '';
};
const beatQuestStoryEquipIsRecord = x => !!x && typeof x === 'object' && !Array.isArray(x);
const beatQuestStoryEquipIsUid = x => x === null || typeof x === 'string' && BEAT_GEAR_UID_RE.test(x);
const beatQuestStoryEquipIsMember = k => !['__proto__', 'prototype', 'constructor'].includes(k) && beatQuestKeyOk(k);
const beatQuestStoryEquipShapeOk = raw => beatQuestStoryEquipIsRecord(raw) && raw.v === 1 && raw.importedFrom === 'bag_loadout_v2' && beatQuestStoryEquipIsRecord(raw.members) && Object.entries(raw.members).every(([key, row]) => beatQuestStoryEquipIsMember(key) && beatQuestStoryEquipIsRecord(row) && beatQuestStoryEquipIsUid(row.armor) && Array.isArray(row.acc) && row.acc.length === 3 && [0, 1, 2].every(i => beatQuestStoryEquipIsUid(row.acc[i])));
const beatQuestStoryEquipProjectLegacy = legacy => ({
  v: 1,
  importedFrom: 'bag_loadout_v2',
  members: Object.fromEntries(Object.entries(legacy || {}).filter(([key, row]) => beatQuestStoryEquipIsMember(key) && beatQuestStoryEquipIsRecord(row)).map(([key, row]) => [key, {
    armor: row.chest || null,
    acc: [row.arm || null, row.charm || null, row.inst || null]
  }]))
});
const beatQuestStoryEquipClean = (record, items) => {
  const by = new Map(items.map(it => [it.uid, it])),
    used = new Set();
  const members = Object.fromEntries(Object.entries(record.members).map(([key, row]) => {
    const families = new Set();
    const take = (uid, kind) => {
      const it = by.get(uid);
      if (!it || used.has(uid) || beatQuestStoryEquipKind(it) !== kind) return null;
      const family = beatQuestStoryEquipFamily(it);
      if (kind === 'acc' && families.has(family)) return null;
      used.add(uid);
      if (kind === 'acc') families.add(family);
      return uid;
    };
    return [key, {
      armor: take(row.armor, 'armor'),
      acc: row.acc.map(uid => take(uid, 'acc'))
    }];
  }));
  return {
    v: 1,
    importedFrom: 'bag_loadout_v2',
    members
  };
};
const beatQuestStoryEquipRead = (raw, c) => {
  const legacy = c?.loadout?.quest || {},
    items = c?.gear?.items;
  if (!Array.isArray(items) || c.gok === false || c.lok === false) return {
    ok: false,
    active: false,
    record: null
  };
  if (raw === null) return {
    ok: true,
    active: true,
    record: beatQuestStoryEquipClean(beatQuestStoryEquipProjectLegacy(legacy), items)
  };
  if (!beatQuestStoryEquipShapeOk(raw)) return {
    ok: false,
    active: false,
    record: null
  };
  return {
    ok: true,
    active: true,
    record: beatQuestStoryEquipClean(raw, items)
  };
};
const beatQuestStoryEquipChange = (current, c, memberKey, slot, uid, allowMove = false) => {
  if (!current?.ok || !current.record || !beatQuestStoryEquipIsMember(memberKey) || !beatQuestStoryEquipIsUid(uid) || !(slot === 'armor' || Number.isInteger(slot) && slot >= 0 && slot < 3)) return {
    ok: false,
    reason: 'read'
  };
  const members = Object.fromEntries(Object.entries(current.record.members).map(([key, row]) => [key, {
    armor: row.armor,
    acc: row.acc.slice()
  }]));
  const row = members[memberKey] || (members[memberKey] = {
    armor: null,
    acc: [null, null, null]
  });
  const items = c.gear.items,
    by = new Map(items.map(x => [x.uid, x])),
    it = by.get(uid);
  if (uid && beatQuestStoryEquipKind(it) !== (slot === 'armor' ? 'armor' : 'acc')) return {
    ok: false,
    reason: 'kind'
  };
  if (uid && slot !== 'armor' && row.acc.some((other, i) => i !== slot && other !== uid && other && beatQuestStoryEquipFamily(by.get(other)) === beatQuestStoryEquipFamily(it))) return {
    ok: false,
    reason: 'family'
  };
  const owner = uid && Object.entries(members).find(([, entry]) => entry.armor === uid || entry.acc.includes(uid));
  if (owner && owner[0] !== memberKey && !allowMove) return {
    ok: false,
    reason: 'move',
    owner: owner[0]
  };
  if (owner) {
    if (owner[1].armor === uid) owner[1].armor = null;
    owner[1].acc = owner[1].acc.map(u => u === uid ? null : u);
  }
  if (slot === 'armor') row.armor = uid;else row.acc[slot] = uid;
  return {
    ok: true,
    record: {
      v: 1,
      importedFrom: 'bag_loadout_v2',
      members
    }
  };
};
const beatQuestStoryEquipFx = (c, record, key, noWeapon = false) => {
  const by = new Map((c?.gear?.items || []).map(it => [it.uid, it])),
    row = record?.members?.[key];
  const setItems = new Map(),
    seen = new Set(),
    out = Object.create(null);
  const ids = [noWeapon ? null : c?.loadout?.quest?.[key]?.weapon, row?.armor, ...(row?.acc || [])];
  ids.forEach((uid, index) => {
    const it = by.get(uid);
    if (!it || seen.has(uid) || (index === 0 ? beatGearSlotOf(it) !== 'weapon' : beatQuestStoryEquipKind(it) !== (index === 1 ? 'armor' : 'acc'))) return;
    seen.add(uid);
    for (const [stat, value] of Object.entries(beatGearBattleFx(it))) {
      if (!Number.isFinite(value)) continue;
      if (BEAT_QUEST_FX_SUM_KEYS.includes(stat)) out[stat] = (out[stat] || 0) + value;else out[stat] = Object.hasOwn(out, stat) ? Math.max(out[stat], value) : value;
    }
    const base = it.from === 'quest' && BEAT_QUEST_GEAR_BY_ID[it.base];
    if (base?.set) {
      if (!setItems.has(base.set)) setItems.set(base.set, new Set());
      setItems.get(base.set).add(base.id);
    }
  });
  for (const [sid, got] of setItems) {
    const set = BEAT_QUEST_SET_BY_ID[sid];
    if (!set) continue;
    for (const stats of [got.size >= 2 ? set.two : null, got.size >= 3 ? set.three : null]) {
      for (const [key, value] of Object.entries(stats || {})) out[key] = BEAT_QUEST_FX_SUM_KEYS.includes(key) ? (out[key] || 0) + value : Object.hasOwn(out, key) ? Math.max(out[key], value) : value;
    }
  }
  return {
    ...out
  };
};
const beatGearCommonFx = (c, memberKey, noWeapon = false) => {
  const fx = {};
  const slots = c && c.loadout && c.loadout.quest && c.loadout.quest[memberKey] ? c.loadout.quest[memberKey] : {};
  const byUid = new Map((c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).map(it => [it.uid, it]));
  const sum = typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS : ['atk', 'hp', 'guardUp', 'atkFlat', 'hpFlat', 'defFlat', 'spdFlat', 'hateBias'];
  const add = (k, v) => {
    fx[k] = sum.includes(k) ? (fx[k] || 0) + v : v;
  };
  const sets = {};
  for (const id of BEAT_GEAR_SLOT_IDS) {
    if (id === 'weapon' && noWeapon) continue;
    const it = byUid.get(slots[id]);
    if (!it || beatGearSlotOf(it) !== id) continue;
    for (const [k, v] of Object.entries(beatGearBattleFx(it))) add(k, v);
    const b = it.from === 'quest' && typeof BEAT_QUEST_GEAR_BY_ID === 'object' ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
    if (b && b.set) (sets[b.set] = sets[b.set] || new Set()).add(b.id);
  }
  if (typeof BEAT_QUEST_SET_BY_ID === 'object') for (const [sid, got] of Object.entries(sets)) {
    const d = BEAT_QUEST_SET_BY_ID[sid];
    if (!d) continue;
    if (got.size >= 2) for (const [k, v] of Object.entries(d.two)) add(k, v);
    if (got.size >= 3) for (const [k, v] of Object.entries(d.three)) add(k, v);
  }
  return fx;
};
const BEAT_GEAR_PASSIVES = Object.freeze([Object.freeze({
  id: 'streak',
  fx: 'streak',
  name: '連撃'
}), Object.freeze({
  id: 'gamble',
  fx: 'gamble',
  name: '賭け'
}), Object.freeze({
  id: 'guard',
  fx: 'guardUp',
  name: '守り'
}), Object.freeze({
  id: 'curse',
  fx: 'drop',
  name: '呪い'
}), Object.freeze({
  id: 'heal',
  fx: 'healer',
  name: '癒し'
}), Object.freeze({
  id: 'guts',
  fx: 'gutsUp',
  name: 'ガッツ'
}), Object.freeze({
  id: 'count',
  fx: 'outer',
  name: '成績の数え方'
}), Object.freeze({
  id: 'count',
  fx: 'hold',
  name: '成績の数え方'
}), Object.freeze({
  id: 'count',
  fx: 'flick',
  name: '成績の数え方'
})]);
const beatGearPassiveOf = it => {
  if (!it || it.from !== 'quest' || beatGearSlotOf(it) === 'weapon') return null;
  const b = typeof BEAT_QUEST_GEAR_BY_ID === 'object' ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
  if (!b || !b.fx) return null;
  const p = BEAT_GEAR_PASSIVES.find(x => Number.isFinite(b.fx[x.fx]) && b.fx[x.fx] > 0);
  if (!p) return null;
  return {
    id: p.id,
    name: p.name,
    text: `${b.gain}${b.cost ? `・${b.cost}` : ''}`
  };
};
const beatGearQuestLoadoutOf = c => {
  const byUid = new Map((c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).map(it => [it.uid, it]));
  const out = {};
  for (const [k, v] of Object.entries(c && c.loadout && c.loadout.quest || {})) {
    const slots = Object.fromEntries(Object.entries(v || {}).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'quest'));
    if (Object.keys(slots).length) out[k] = slots;
  }
  return out;
};
const BEAT_GEAR_QUEST_LOADOUT5 = Symbol('beatGearQuestLoadout5');
const beatGearQuestPatch5 = (before, after) => Object.defineProperty(after, BEAT_GEAR_QUEST_LOADOUT5, {
  value: before
});
const beatGearQuestEquip5 = (c, memberKey, slot, uid) => {
  const before = beatGearQuestLoadoutOf(c),
    lo = {};
  for (const [k, v] of Object.entries(before)) {
    const slots = Object.fromEntries(Object.entries(v).filter(([s, u]) => !(uid && u === uid) && !(k === memberKey && s === slot)));
    if (Object.keys(slots).length) lo[k] = slots;
  }
  if (uid) lo[memberKey] = {
    ...(lo[memberKey] || {}),
    [slot]: uid
  };
  return beatGearQuestPatch5(before, lo);
};
const beatGearQuestAuto5 = (c, memberKey) => {
  const before = beatGearQuestLoadoutOf(c),
    lo = {
      ...before
    };
  const items = (c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).filter(it => it.from === 'quest' && !beatGearBattleFx(it).healer);
  const byUid = new Map(items.map(it => [it.uid, it]));
  const others = new Set(Object.entries(lo).filter(([k]) => k !== memberKey).flatMap(([, v]) => Object.values(v)));
  const mine = {
    ...(lo[memberKey] || {})
  };
  for (const s of BEAT_GEAR_SLOT_IDS) {
    const candidates = items.filter(it => !others.has(it.uid) && beatGearSlotOf(it) === s);
    const defense = candidates.some(it => typeof beatQuestArmorTierOf === 'function' && beatQuestArmorTierOf(it));
    const score = it => defense ? beatQuestItemPowerScore(it) : typeof beatQuestItemScore === 'function' ? beatQuestItemScore(it) : 0;
    const cur = byUid.get(mine[s]);
    let best = cur || null,
      bs = cur ? score(cur) : -1;
    for (const it of candidates) {
      const sc = score(it);
      if (sc > bs) {
        best = it;
        bs = sc;
      }
    }
    if (best) mine[s] = best.uid;else delete mine[s];
  }
  lo[memberKey] = mine;
  return beatGearQuestPatch5(before, lo);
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
  const rarity = typeof beatQuestArmorTierOf === 'function' && beatQuestArmorTierOf(it) ? b.rarity : it.rarity;
  out[face.fx] = Math.round(face.v[BEAT_GEAR_RARITY_IDX[rarity] || 0] * beatGearPlayPlusMul(it.plus));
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
const BEAT_GEAR_ARMOR_EMPTY = Object.freeze({
  seal: '',
  items: Object.freeze([])
});
const beatGearArmorError = () => Object.assign(new Error('防具の段の保存を照合できない'), {
  code: 'BQ_ARMOR_META'
});
const beatGearArmorShell = it => {
  if (!it || it.from !== 'quest') return it;
  const {
    armorTier,
    ...out
  } = it;
  if (Object.hasOwn(BEAT_QUEST_GEAR_BY_ID, out.base)) out.rarity = BEAT_QUEST_GEAR_BY_ID[out.base].rarity;
  if (Number.isFinite(out.plus) && out.plus > BEAT_QUEST_FORGE.plusMax) out.plus = BEAT_QUEST_FORGE.plusMax;
  return out;
};
const beatGearArmorEntry = it => {
  const tier = it && it.from === 'quest' ? beatQuestArmorTierOf(it) : 0;
  if (!tier) return null;
  return {
    uid: it.uid,
    base: it.base,
    armorTier: tier,
    rarity: beatQuestArmorRarityOf(it),
    plus: beatQuestGearForgeQuote(it).plus,
    star: it.star || 1
  };
};
const beatGearArmorEntries = items => items.map(beatGearArmorEntry).filter(Boolean).sort((a, b) => a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0);
const beatGearArmorSealOk = seal => typeof seal === 'string' && /^[a-z0-9-]{3,48}$/.test(seal);
const beatGearArmorReadRecord = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.items) || raw.items.length > BEAT_GEAR_BAG_MAX) throw beatGearArmorError();
  if (!beatGearArmorSealOk(raw.seal) && !(raw.seal === '' && !raw.items.length)) throw beatGearArmorError();
  let previous = '';
  const items = raw.items.map(it => {
    if (!it || !beatQuestArmorUidOk(it.uid) || it.uid <= previous || !beatQuestArmorDropMeta(it.base, it.armorTier, it.rarity) || !Number.isInteger(it.plus) || it.plus < 0 || it.plus > beatQuestGearPlusMaxOf(it) || !Number.isInteger(it.star) || it.star < 1 || it.star > BEAT_QUEST_FORGE.starMax) throw beatGearArmorError();
    previous = it.uid;
    return {
      uid: it.uid,
      base: it.base,
      armorTier: it.armorTier,
      rarity: it.rarity,
      plus: it.plus,
      star: it.star
    };
  });
  return {
    seal: raw.seal,
    items
  };
};
const beatGearArmorRead = (gear, raw) => {
  const hasSeal = !!gear && Object.hasOwn(gear, 'armorSeal');
  const seal = hasSeal ? gear.armorSeal : '';
  if (hasSeal && !beatGearArmorSealOk(seal)) throw beatGearArmorError();
  if (raw == null) {
    if (hasSeal || gear && Array.isArray(gear.items) && gear.items.some(it => it && it.from === 'quest' && beatQuestArmorUidOk(it.uid))) throw beatGearArmorError();
    return {
      record: BEAT_GEAR_ARMOR_EMPTY,
      replay: null
    };
  }
  if (!gear || !Array.isArray(gear.items) || raw.v !== 1 || !Object.hasOwn(raw, 'current')) throw beatGearArmorError();
  const record = beatGearArmorReadRecord(raw.current);
  if (Object.hasOwn(raw, 'pending')) {
    const p = raw.pending;
    if (!p || typeof p !== 'object' || Array.isArray(p) || !p.loadout || typeof p.loadout !== 'object' || Array.isArray(p.loadout) || !p.codex || typeof p.codex !== 'object' || Array.isArray(p.codex)) throw beatGearArmorError();
    const next = beatGearArmorReadRecord(p.next);
    if (!next.seal || next.seal === record.seal || p.beforeSeal !== '' && p.beforeSeal !== record.seal || seal !== next.seal && seal !== p.beforeSeal) throw beatGearArmorError();
    if (seal === next.seal) return {
      record: next,
      replay: {
        loadout: p.loadout,
        codex: p.codex
      }
    };
    return {
      record,
      replay: null,
      abort: true
    };
  }
  if (hasSeal && seal !== record.seal) throw beatGearArmorError();
  return {
    record,
    replay: null
  };
};
const beatGearArmorJoin = (gear, record) => {
  if (!gear || !Array.isArray(gear.items)) return gear;
  const byUid = new Map(record.items.map(it => [it.uid, it]));
  const used = new Set();
  const items = gear.items.map(it => {
    const a = it && byUid.get(it.uid);
    if (!a) {
      if (it && it.from === 'quest' && beatQuestArmorUidOk(it.uid)) throw beatGearArmorError();
      return beatGearArmorShell(it);
    }
    if (used.has(it.uid) || it.from !== 'quest' || it.base !== a.base || (it.plus || 0) !== Math.min(BEAT_QUEST_FORGE.plusMax, a.plus) || (it.star || 1) !== a.star || it.rarity !== BEAT_QUEST_GEAR_BY_ID[a.base].rarity) throw beatGearArmorError();
    used.add(it.uid);
    return {
      ...it,
      armorTier: a.armorTier,
      rarity: a.rarity,
      plus: a.plus,
      star: a.star
    };
  });
  return {
    ...gear,
    items
  };
};
const beatGearArmorPlan = (n, before, nonce, beforeSeal = before.seal) => {
  const items = beatGearArmorEntries(n.gear.items);
  if (items.some(it => !beatQuestArmorUidOk(it.uid))) throw beatGearArmorError();
  const changed = JSON.stringify(items) !== JSON.stringify(before.items);
  const seal = changed ? typeof nonce === 'function' ? nonce() : nonce : before.seal;
  if (changed && (!beatGearArmorSealOk(seal) || seal === before.seal)) throw beatGearArmorError();
  const gear = {
    v: 1,
    items: n.gear.items.map(beatGearArmorShell),
    mats: n.gear.mats,
    ...(seal ? {
      armorSeal: seal
    } : {})
  };
  const current = changed ? {
    seal,
    items
  } : before;
  const pending = changed ? {
    v: 1,
    current: before,
    pending: {
      beforeSeal,
      next: current,
      loadout: n.loadout,
      codex: n.codex
    }
  } : null;
  return {
    gear,
    pending,
    final: {
      v: 1,
      current
    }
  };
};
const beatGearArmorWrite = async (io, plan, writes, oldMeta) => {
  const set = async (k, v) => {
    try {
      return (await io.set(k, v)) !== false;
    } catch (_) {
      return false;
    }
  };
  if (!(await set(BEAT_QUEST_ARMOR_META_KEY, plan.pending))) {
    return (await set(BEAT_QUEST_ARMOR_META_KEY, oldMeta)) ? 'rolled-back' : 'uncertain';
  }
  const attempted = [];
  for (const w of writes) {
    attempted.push(w);
    if (await set(w[0], w[1])) continue;
    for (const d of attempted.reverse()) if (!(await set(d[0], d[2]))) return 'uncertain';
    return (await set(BEAT_QUEST_ARMOR_META_KEY, oldMeta)) ? 'rolled-back' : 'uncertain';
  }
  await set(BEAT_QUEST_ARMOR_META_KEY, plan.final);
  return 'ok';
};
const beatGearArmorRecover = async (io, read, keys) => {
  if (!read.replay && !read.abort) return true;
  const set = async (k, v) => {
    try {
      return (await io.set(k, v)) !== false;
    } catch (_) {
      return false;
    }
  };
  if (read.replay) {
    if (!(await set(keys.loadout, read.replay.loadout)) || !(await set(keys.codex, read.replay.codex))) return false;
  }
  return set(BEAT_QUEST_ARMOR_META_KEY, read.record.seal ? {
    v: 1,
    current: read.record
  } : null);
};
const beatGearArmorProgress = it => it && beatQuestArmorTierOf(it) ? [it.base, beatQuestArmorTierOf(it), it.rarity, it.plus || 0, it.star || 1] : null;
const beatGearArmorSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const beatGearArmorMergeQuest = (before, current, offered) => {
  const prev = new Map((before && before.gear && Array.isArray(before.gear.items) ? before.gear.items : []).map(it => [it.uid, it]));
  const kept = new Map(offered.map(it => [it.uid, it]));
  const live = new Map(current.map(it => [it.uid, it]));
  for (const [uid, old] of prev) {
    const now = live.get(uid),
      next = kept.get(uid);
    if (!beatGearArmorProgress(old) && !beatGearArmorProgress(now) && !beatGearArmorProgress(next)) continue;
    const comparable = it => {
      if (!it) return null;
      const {
        from: _from,
        isNew: _new,
        ...rest
      } = it;
      return Object.entries(rest).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    };
    if (beatGearArmorSame(comparable(old), comparable(now))) continue;
    if (!next || !beatGearArmorSame(comparable(old), comparable(next))) return null;
    if (now) kept.set(uid, now);else kept.delete(uid);
  }
  for (const [uid, it] of kept) if (!prev.has(uid) && live.has(uid) && (beatGearArmorProgress(it) || beatGearArmorProgress(live.get(uid)))) return null;
  return [...kept.values()];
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
    for (const s of BEAT_GEAR_SLOT_IDS) {
      const u = v[s];
      if (typeof u !== 'string' || used.has(u) || !byUid.get(u)) continue;
      const to = beatGearSlotOf(byUid.get(u));
      if (to && to !== s && !slots[to]) {
        slots[to] = u;
        used.add(u);
      }
    }
    const ordered = Object.fromEntries(BEAT_GEAR_SLOT_IDS.filter(s => slots[s]).map(s => [s, slots[s]]));
    if (Object.keys(ordered).length) quest[k] = ordered;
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
const beatGearQuestApplyLoadout = (cur, old, lo, gear, full) => {
  const out = Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, {
    ...v
  }]));
  const byUid = new Map(gear.items.map(it => [it.uid, it]));
  const seenKeys = new Set([...Object.keys(old), ...Object.keys(lo)]);
  for (const key of seenKeys) {
    const prev = old[key] || {},
      next = lo[key] || {};
    const slots = new Set([...Object.keys(prev), ...Object.keys(next)]);
    for (const slot of slots) {
      const was = prev[slot],
        uid = next[slot];
      if (was === uid) continue;
      const it = byUid.get(uid);
      const to = it && it.from === 'quest' ? beatGearSlotOf(it) : null;
      if (uid && (!to || (full ? to !== slot : beatGearBaseOf(it).slot !== slot))) continue;
      const dst = to && out[key] && out[key][to];
      if (!full && dst && dst !== was && dst !== uid && byUid.has(dst)) continue;
      if (out[key] && was) for (const id of Object.keys(out[key])) if (out[key][id] === was) delete out[key][id];
      if (to) {
        for (const v of Object.values(out)) for (const id of Object.keys(v)) if (v[id] === uid) delete v[id];
        (out[key] = out[key] || {})[to] = uid;
      }
    }
  }
  return out;
};
const beatGearQuestApply = (c, before, patch) => {
  let items = c.gear.items;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before);
    const old = new Map(items.map(it => [it.uid, it]));
    const offered = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map(it => ({
      ...it,
      from: 'quest',
      ...(old.get(it.uid) && old.get(it.uid).isNew ? {
        isNew: true
      } : {})
    }));
    const next = beatGearArmorMergeQuest(before, items, offered);
    if (!next) return null;
    const nextUids = new Set(next.map(it => it.uid));
    items = [...items.filter(it => !nextUids.has(it.uid) && !(it.from === 'quest' && shown.has(it.uid))), ...next];
    if (items.length > BEAT_GEAR_BAG_MAX && next.some(it => beatGearArmorProgress(it) && !old.has(it.uid))) return null;
  }
  let mats = c.mats;
  if ('mats' in patch) {
    const b = before && before.mats ? before.mats : {};
    const p = patch.mats || {};
    const delta = Object.fromEntries(['shard', 'stone', 'soul', 'keeper'].map(k => [k, beatGearMatNum(p[k]) - beatGearMatNum(b[k])]));
    if (Object.entries(delta).some(([k, v]) => (c.mats[k] || 0) + v < 0) && !beatGearArmorSame(beatGearArmorEntries(items), beatGearArmorEntries(c.gear.items))) return null;
    mats = Object.fromEntries(Object.entries(delta).map(([k, v]) => [k, beatGearMatNum((c.mats[k] || 0) + v)]));
  }
  const gear = beatGearNormalize({
    items,
    mats
  });
  let quest = c.loadout.quest;
  if ('loadout' in patch) {
    const lo = patch.loadout || {};
    const fullBefore = lo[BEAT_GEAR_QUEST_LOADOUT5];
    const base = before && before.loadout ? before.loadout : beatGearQuestView(c).loadout;
    quest = beatGearQuestApplyLoadout(quest, fullBefore || base, lo, gear, !!fullBefore);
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
const BEAT_QUEST_WEAPONS_KEY = 'mh_beat_quest_weapons_v2';
const BEAT_QUEST_WIELD_KEY = 'mh_beat_quest_wield_v2';
const BEAT_QUEST_WEAPON_BAG_MAX = 120;
const BEAT_QUEST_WEAPON_STAGE_MAX = 9;
const BEAT_QUEST_WEAPON_ROLE_LV_MAX = 5;
const BEAT_QUEST_WEAPON_LEAN = (atk, def, hp, spd) => Object.freeze({
  atk: atk / 100,
  def: def / 100,
  hp: hp / 100,
  spd: spd / 100
});
const BEAT_QUEST_WEAPON_TANK_TECHS = Object.freeze({
  4: Object.freeze({
    name: '騎士の守り',
    habit: 'sure',
    role: 'cover',
    pw: 1.1,
    fx: Object.freeze(['cover', 'defUp'])
  }),
  10: Object.freeze({
    name: '聖騎士の誓い',
    habit: 'sure',
    role: 'cover',
    pw: 1.1,
    fx: Object.freeze(['cover', 'taunt'])
  })
});
const BEAT_QUEST_WEAPON_FORMS = Object.freeze([Object.freeze({
  id: 'sword',
  name: '剣',
  n: 1,
  u: 1,
  freq: 'common',
  type: 'balance',
  flat: Object.freeze({
    atkFlat: 18
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(0, 0, 0, 0),
  tank: BEAT_QUEST_WEAPON_TANK_TECHS,
  f: Object.freeze({
    name: '切り返し',
    habit: 'sure',
    role: 'sure',
    fx: Object.freeze(['pierce', 'defDown'])
  })
}), Object.freeze({
  id: 'dagger',
  name: '短剣',
  n: 2,
  u: 1,
  freq: 'common',
  type: 'swift',
  flat: Object.freeze({
    atkFlat: 16
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-2, -5, 0, 10),
  f: Object.freeze({
    name: '二段突き',
    habit: 'eco',
    role: 'eco',
    fx: Object.freeze(['multi', 'guts'])
  })
}), Object.freeze({
  id: 'stick',
  name: 'ばち',
  n: 1,
  u: 2,
  freq: 'common',
  type: 'tap',
  flat: Object.freeze({
    atkFlat: 14,
    hpFlat: 15
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(0, -5, 0, 5),
  f: Object.freeze({
    name: '連打',
    habit: 'eco',
    role: 'tap',
    fx: Object.freeze(['multi', 'guts'])
  })
}), Object.freeze({
  id: 'bell',
  name: '鈴',
  n: 2,
  u: 2,
  freq: 'common',
  type: 'heal',
  flat: Object.freeze({
    atkFlat: 10,
    hpFlat: 28
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-3, 5, 5, 0),
  f: Object.freeze({
    name: '清めの鈴',
    habit: 'eco',
    role: 'mend',
    fx: Object.freeze(['guts', 'regen'])
  })
}), Object.freeze({
  id: 'staff',
  name: '杖',
  n: 3,
  u: 2,
  freq: 'common',
  type: 'power',
  flat: Object.freeze({
    atkFlat: 22
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(3, 0, -5, -5),
  f: Object.freeze({
    name: '魔力の奔流',
    habit: 'heavy',
    role: 'element',
    fx: Object.freeze(['elWeak', 'burn'])
  })
}), Object.freeze({
  id: 'bow',
  name: '弓',
  n: 3,
  u: 3,
  freq: 'common',
  type: 'aim',
  flat: Object.freeze({
    atkFlat: 18
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(2, -5, -5, 5),
  f: Object.freeze({
    name: '狙い撃ち',
    habit: 'sure',
    role: 'outer',
    fx: Object.freeze(['pierce', 'stealth'])
  })
}), Object.freeze({
  id: 'gauntlet',
  name: '手甲',
  n: 4,
  u: 3,
  freq: 'normal',
  type: 'tank',
  flat: Object.freeze({
    atkFlat: 14,
    hpFlat: 20,
    defFlat: 10
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-2, 5, 10, -10),
  f: Object.freeze({
    name: '受け止め',
    habit: 'sure',
    role: 'cover',
    pw: 1.1,
    fx: Object.freeze(['cover', 'taunt'])
  })
}), Object.freeze({
  id: 'spear',
  name: '槍',
  n: 4,
  u: 4,
  freq: 'normal',
  type: 'crit',
  flat: Object.freeze({
    atkFlat: 20
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(2, 0, -10, 5),
  f: Object.freeze({
    name: '突進',
    habit: 'crit',
    role: 'first',
    fx: Object.freeze(['first', 'crit'])
  })
}), Object.freeze({
  id: 'flute',
  name: '笛',
  n: 5,
  u: 4,
  freq: 'normal',
  type: 'heal',
  flat: Object.freeze({
    atkFlat: 10,
    hpFlat: 26,
    defFlat: 4
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-3, 0, 10, 0),
  f: Object.freeze({
    name: '癒しの調べ',
    habit: 'sure',
    role: 'heal',
    fx: Object.freeze(['regen', 'guts'])
  })
}), Object.freeze({
  id: 'axe',
  name: '斧',
  n: 5,
  u: 5,
  freq: 'normal',
  type: 'power',
  flat: Object.freeze({
    atkFlat: 24
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(3, 5, -5, -10),
  f: Object.freeze({
    name: '叩き割り',
    habit: 'heavy',
    role: 'heavy',
    fx: Object.freeze(['defDown', 'atkDown'])
  })
}), Object.freeze({
  id: 'fan',
  name: '扇',
  n: 6,
  u: 5,
  freq: 'normal',
  type: 'support',
  flat: Object.freeze({
    atkFlat: 12,
    hpFlat: 18,
    defFlat: 6
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-3, 5, 0, 5),
  f: Object.freeze({
    name: '追い風の舞',
    habit: 'sure',
    role: 'wind',
    fx: Object.freeze(['first', 'defUp'])
  })
}), Object.freeze({
  id: 'whip',
  name: '鞭',
  n: 6,
  u: 6,
  freq: 'normal',
  type: 'debuff',
  flat: Object.freeze({
    atkFlat: 15,
    hpFlat: 12
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-2, 0, 0, 5),
  f: Object.freeze({
    name: '絡め取り',
    habit: 'drain',
    role: 'stall',
    fx: Object.freeze(['slow', 'atkDown'])
  })
}), Object.freeze({
  id: 'baton',
  name: 'タクト',
  n: 7,
  u: 6,
  freq: 'rare',
  type: 'support',
  flat: Object.freeze({
    atkFlat: 12,
    hpFlat: 20
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-3, 0, 5, 5),
  f: Object.freeze({
    name: '指揮',
    habit: 'sure',
    role: 'cheer',
    fx: Object.freeze(['atkUp', 'defUp'])
  })
}), Object.freeze({
  id: 'claw',
  name: '爪',
  n: 7,
  u: 7,
  freq: 'rare',
  type: 'swift',
  flat: Object.freeze({
    atkFlat: 17
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(0, -5, -5, 10),
  f: Object.freeze({
    name: '引き裂き',
    habit: 'crit',
    role: 'crit',
    fx: Object.freeze(['crit', 'first'])
  })
}), Object.freeze({
  id: 'hammer',
  name: '大槌',
  n: 8,
  u: 7,
  freq: 'rare',
  type: 'tank',
  flat: Object.freeze({
    atkFlat: 16,
    hpFlat: 14,
    defFlat: 12
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-2, 10, 5, -10),
  f: Object.freeze({
    name: '地鳴り',
    habit: 'heavy',
    role: 'taunt',
    pw: 1.1,
    fx: Object.freeze(['taunt', 'defUp'])
  })
}), Object.freeze({
  id: 'katana',
  name: '刀',
  n: 8,
  u: 8,
  freq: 'rare',
  type: 'crit',
  flat: Object.freeze({
    atkFlat: 20
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(2, -10, 0, 5),
  f: Object.freeze({
    name: '居合',
    habit: 'crit',
    role: 'flick',
    fx: Object.freeze(['crit', 'pierce'])
  })
}), Object.freeze({
  id: 'chakram',
  name: '投げ輪',
  n: 9,
  u: 8,
  freq: 'rare',
  type: 'aim',
  flat: Object.freeze({
    atkFlat: 18
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(2, -5, 0, 0),
  f: Object.freeze({
    name: '返し刃',
    habit: 'heavy',
    role: 'twice',
    fx: Object.freeze(['multi', 'stealth'])
  })
}), Object.freeze({
  id: 'greatsword',
  name: '大剣',
  n: 9,
  u: 9,
  freq: 'vrare',
  type: 'power',
  flat: Object.freeze({
    atkFlat: 26
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(3, 0, 0, -10),
  f: Object.freeze({
    name: '断ち切り',
    habit: 'heavy',
    role: 'heavy',
    fx: Object.freeze(['defDown', 'crit'])
  })
}), Object.freeze({
  id: 'tome',
  name: '魔導書',
  n: 7,
  u: 9,
  freq: 'vrare',
  type: 'support',
  flat: Object.freeze({
    atkFlat: 12,
    hpFlat: 16,
    defFlat: 8
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(-3, 5, 5, 0),
  f: Object.freeze({
    name: '守護の詠唱',
    habit: 'sure',
    role: 'guard',
    fx: Object.freeze(['defUp', 'guts'])
  })
}), Object.freeze({
  id: 'scythe',
  name: '鎌',
  n: 9,
  u: 7,
  freq: 'vrare',
  type: 'debuff',
  flat: Object.freeze({
    atkFlat: 18
  }),
  lean: BEAT_QUEST_WEAPON_LEAN(2, 0, -10, 5),
  f: Object.freeze({
    name: '刈り取り',
    habit: 'drain',
    role: 'drain',
    fx: Object.freeze(['defDown', 'drain'])
  })
})]);
const BEAT_QUEST_WEAPON_TYPE_NAME = Object.freeze({
  power: '火力',
  swift: '速攻',
  crit: 'クリティカル',
  balance: '平均',
  aim: '精密',
  support: 'サポート',
  heal: '回復',
  debuff: '弱体',
  tap: '連打',
  tank: 'タンク'
});
const beatQuestWeaponLeanOf = form => {
  const f = BEAT_QUEST_WEAPON_FORMS.find(x => x.id === form);
  return f && f.lean || BEAT_QUEST_WEAPON_LEAN(0, 0, 0, 0);
};
const beatQuestWeaponLeanText = form => {
  const f = BEAT_QUEST_WEAPON_FORMS.find(x => x.id === form);
  if (!f) return '';
  const L = beatQuestWeaponLeanOf(form),
    parts = [['攻撃', L.atk], ['防御', L.def], ['体力', L.hp], ['素早さ', L.spd]].filter(([, v]) => v).map(([k, v]) => `${k} ${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`);
  return `${BEAT_QUEST_WEAPON_TYPE_NAME[f.type] || ''}型・${parts.length ? parts.join('・') : '傾きなし'}`;
};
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
const BEAT_QUEST_WEAPON_TIERS = Object.freeze({
  sword: Object.freeze(['見習いの剣', 'ロングソード', 'ルーンソード', '王騎士の剣', '紅玉の宝剣', '蒼銀の魔法剣', '竜王の牙剣', '星降りの剣', '黎明の煌剣', '天奏の聖剣', '霧払いの聖剣', '夜警の騎士剣', '合奏の宝剣', '朝を告げる聖剣']),
  dagger: Object.freeze(['旅人のナイフ', '鋼のダガー', 'スティレット', '王家の懐剣', '瑠璃の短剣', '霜刃のダガー', '竜牙の短剣', '星影の短剣', '東雲の短剣', '刻み拍の短剣', '霧隠れの短剣', '黒猫のナイフ', '裏拍の短剣', '光走る短剣']),
  stick: Object.freeze(['小枝のばち', '鋲打ちのばち', '銀環のばち', '大祭のばち', '蒔絵のばち', '氷鳴りのばち', '竜吼のばち', '流星のばち', '日輪のばち', '万雷のばち', '霧鳴りのばち', '夜祭のばち', '大合奏のばち', '朝雷のばち']),
  bell: Object.freeze(['草結びの鈴', '鍛鉄の鈴', '銀紋の鈴', '金色の大鈴', '宝冠の鈴', '水鏡の鈴', '逆鱗の鈴', '銀河の鈴', '暁の神楽鈴', '千響の大鈴', '霧露の鈴', '夜灯りの鈴', '和音の鈴', '朝告げの神楽鈴']),
  staff: Object.freeze(['若木の杖', '青玉のロッド', '銀葉の杖', '黄金の王笏', '賢者の宝杖', '月雫の杖', '竜眼の杖', '天球儀の杖', '暁鐘の杖', '天籟の大杖', '霧灯の杖', '夜空の王笏', '共鳴の宝杖', '光冠の大杖']),
  bow: Object.freeze(['ショートボウ', 'ロングボウ', '銀弦の弓', '金翼の弓', '王者の大弓', '蒼穹の弓', '竜翼の弓', '彗星の弓', '曙光の弓', '凱歌の弓', '霧射の弓', '夜鷹の弓', '重奏の弓', '虹を架ける弓']),
  gauntlet: Object.freeze(['布巻きの手甲', '鉄腕の手甲', 'セスタス', '獅子の籠手', '闘王の剛拳', '晶光の籠手', '鱗甲の籠手', '星核の籠手', '陽炎の籠手', '連拍の剛手甲', '霧銀の籠手', '夜叉の鉄拳', '拍子の籠手', '天門の剛手甲']),
  spear: Object.freeze(['竹槍', 'スピア', 'パイク', '近衛の槍', '宝珠の十字槍', '聖銀のランス', '飛竜の槍', '天狼の槍', '茜穂の槍', '高鳴りの神槍', '霧裂きの槍', '夜巡りの槍', '音叉の聖槍', '天を貫く神槍']),
  flute: Object.freeze(['竹笛', '篠笛', 'フルート', '宮廷の笛', '楽聖の笛', '風花の笛', '竜笛', '宵星の笛', '朝霞の笛', '風詠みの笛', '霧渡りの笛', '夜啼きの笛', '二重奏の笛', '朝凪の横笛']),
  axe: Object.freeze(['手斧', '樵の斧', 'バトルアクス', '紅蓮の戦斧', '金剛の大斧', '白嶺の斧', '竜顎の大斧', '星砕きの斧', '烈日の斧', '轟きの大斧', '霧割りの斧', '黒月の戦斧', '轟音の戦斧', '雲断ちの大斧']),
  fan: Object.freeze(['若葉の扇', '舞扇', '銀波の扇', '錦の舞扇', '鳳凰の宝扇', '雪華の扇', '竜鰭の扇', '星河の扇', '瑞雲の扇', '舞楽の宝扇', '薄霧の舞扇', '夜桜の扇', '輪舞の扇', '朝焼けの宝扇']),
  whip: Object.freeze(['縄の鞭', '革の鞭', '茨の鞭', '猛獣使いの鞭', '女王の鞭', '蒼雷の鞭', '鱗尾の鞭', '星鎖の鞭', '紅焔の鞭', '拍鳴りの鞭', '霧縫いの鞭', '夜影の鞭', '休符の鞭', '虹の光鞭']),
  baton: Object.freeze(['練習のタクト', '鉄芯のタクト', '象牙のタクト', '金冠のタクト', '楽長のタクト', '水晶のタクト', '竜髭のタクト', '星導のタクト', '朝陽のタクト', '終曲のタクト', '霧導きのタクト', '夜会のタクト', '総奏のタクト', '開演のタクト']),
  claw: Object.freeze(['狩人の爪', '鉄鉤の爪', 'バグナウ', '虎王の爪', '瑪瑙の剛爪', '幻狼の爪', '古竜の爪', '星裂きの爪', '曙の鉤爪', '爪弾きの神爪', '霧狼の鉤爪', '宵闇の爪', '早弾きの爪', '陽光の神爪']),
  hammer: Object.freeze(['木槌', '鉄槌', '銀細工の槌', '戦王の大槌', '名工の大槌', '鐘打ちの大槌', '竜頭の大槌', '隕星の大槌', '旭日の大槌', '地響きの大槌', '霧鐘の大槌', '夜半の鉄槌', '大太鼓の槌', '朝を鳴らす大槌']),
  katana: Object.freeze(['脇差', '打刀', '太刀', '金鞘の太刀', '名匠の大太刀', '白露の刀', '昇竜の刀', '星斬りの刀', '紅暁の太刀', '桜響の刀', '霞切の太刀', '夜明かしの刀', '残響の刀', '光明の大太刀']),
  chakram: Object.freeze(['木の輪', 'チャクラム', '円月輪', '王冠の輪', '七宝の旋輪', '白鷺の輪', '竜巻の輪', '星辰の輪', '光輪の刃', '円舞の輪', '霧の月輪', '宵待ちの輪', '輪唱の旋輪', '天虹の輪']),
  greatsword: Object.freeze(['両手剣', 'クレイモア', '銀刃の大剣', '金焔の大剣', '覇王の大剣', '聖騎士の大剣', '巨牙の大剣', '極星の大剣', '夜明けの大剣', '終幕の大剣', '霧断ちの大剣', '黒騎士の大剣', '大楽章の大剣', '天開の大剣']),
  tome: Object.freeze(['入門の書', '鉄錠の書', '銀綴じの書', '王家の魔典', '宝飾の大魔典', '月光の写本', '竜語の古書', '星図の書', '暁歌の書', '天譜の魔導書', '霧の写本', '夜想曲の書', '楽団の総譜', '始まりの魔導書']),
  scythe: Object.freeze(['草刈り鎌', '刈り入れの鎌', '夜霧の鎌', '紅刃の大鎌', '宝刃の大鎌', '氷月の鎌', '竜尾の鎌', '星屑の大鎌', '明星の鎌', '鎮魂歌の大鎌', '霧刈りの鎌', '夜曲の大鎌', '終止符の鎌', '暁天の大鎌'])
});
const beatQuestWeaponTierMax = form => Array.isArray(BEAT_QUEST_WEAPON_TIERS[form]) && BEAT_QUEST_WEAPON_TIERS[form].length || 1;
const beatQuestWeaponTierClamp = (form, t) => Math.max(1, Math.min(beatQuestWeaponTierMax(form), Math.floor(Number(t)) || 1));
const beatQuestWeaponTierOf = w => beatQuestWeaponTierClamp(w && w.form, w && w.tier);
const beatQuestWeaponTierName = w => {
  const list = w && BEAT_QUEST_WEAPON_TIERS[w.form];
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  return Array.isArray(list) && list[beatQuestWeaponTierOf(w) - 1] || (f ? f.name : '');
};
const beatQuestWeaponSubName = w => beatQuestWeaponName(w);
const BEAT_QUEST_WEAPON_ROMAN = Object.freeze(['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ', 'ⅩⅢ', 'ⅩⅣ']);
const beatQuestWeaponTierRoman = w => {
  const t = beatQuestWeaponTierOf(w);
  return BEAT_QUEST_WEAPON_ROMAN[t] || String(t);
};
const BEAT_QUEST_WEAPON_RARITY_COLOR = Object.freeze({
  N: '#9ca3af',
  U: '#60a5fa',
  R: '#c084fc',
  L: '#facc15'
});
const beatQuestWeaponRarityColor = rarity => BEAT_QUEST_WEAPON_RARITY_COLOR[rarity] || BEAT_QUEST_WEAPON_RARITY_COLOR.N;
const BEAT_QUEST_WEAPON_FORMS_OF = Object.freeze({
  Mocchi: Object.freeze(['stick', 'bell', 'gauntlet']),
  Suezo: Object.freeze(['whip', 'tome']),
  Golem: Object.freeze(['hammer', 'axe', 'gauntlet']),
  Tiger: Object.freeze(['claw', 'chakram', 'spear']),
  Ham: Object.freeze(['gauntlet', 'dagger']),
  Pixie: Object.freeze(['staff', 'tome']),
  Mia: Object.freeze(['flute', 'bell', 'baton']),
  Pandora: Object.freeze(['staff', 'bell']),
  Monol: Object.freeze(['axe', 'hammer', 'tome']),
  Oboro: Object.freeze(['whip', 'fan']),
  Plant: Object.freeze(['whip', 'staff']),
  Zan: Object.freeze(['dagger', 'chakram', 'katana']),
  Eiki: Object.freeze(['katana', 'fan']),
  KenshiMocchi: Object.freeze(['sword', 'greatsword', 'katana']),
  Mitarashi: Object.freeze(['stick', 'spear', 'axe']),
  Ark: Object.freeze(['sword', 'greatsword', 'tome']),
  Iblis: Object.freeze(['scythe', 'tome', 'greatsword']),
  Snegurochka: Object.freeze(['bow', 'staff']),
  Undine: Object.freeze(['staff', 'whip', 'fan']),
  Yaobikuni: Object.freeze(['bell', 'spear', 'fan']),
  Yggdrasil: Object.freeze(['staff', 'hammer']),
  MelWhip: Object.freeze(['whip', 'baton']),
  Melody: Object.freeze(['baton', 'flute']),
  Kuromy: Object.freeze(['scythe', 'stick']),
  Ghost: Object.freeze(['scythe', 'hammer', 'chakram']),
  Spooky: Object.freeze(['chakram', 'tome', 'scythe']),
  Illumine: Object.freeze(['sword', 'tome']),
  Dreamy: Object.freeze(['claw', 'staff']),
  Kyubi: Object.freeze(['fan', 'bell', 'claw']),
  Orihime: Object.freeze(['bow', 'flute', 'fan']),
  Floriel: Object.freeze(['sword', 'staff', 'bell'])
});
const beatQuestWeaponFormsOf = sp => {
  const l = BEAT_QUEST_WEAPON_FORMS_OF[sp];
  const ok = Array.isArray(l) ? l.filter(f => BEAT_QUEST_WEAPON_FORM_BY_ID[f]) : [];
  return ok.length ? ok : BEAT_QUEST_WEAPON_FORMS.map(f => f.id);
};
const BEAT_QUEST_WEAPON_POWER = Object.freeze({
  tierUp: 0.04,
  plusUp: 0.02,
  plusBase: 10,
  plusStep: 2,
  starUp: 0.3,
  plusCap: 99
});
const beatQuestWeaponPlusMax = tier => {
  const P = BEAT_QUEST_WEAPON_POWER;
  return Math.min(P.plusCap, P.plusBase + P.plusStep * (Math.max(1, Math.floor(Number(tier)) || 1) - 1));
};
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
const beatQuestWeaponBaseStage = (form, flow, tier = 1) => {
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[form];
  if (!f) return 1;
  const t = Math.max(1, Math.floor(Number(tier)) || 1);
  return beatQuestWeaponClampStage(flow === 'u' ? Math.max(1, t - 2) + (f.u >= 7 ? 1 : 0) : Math.min(9, t) + (f.n >= 7 ? 1 : 0));
};
const beatQuestWeaponStartStage = (form, rarity, slot, tier = 1) => {
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[form],
    R = BEAT_QUEST_WEAPON_RARITY[rarity];
  if (!f || !R) return 1;
  if (slot === 'L') return beatQuestWeaponClampStage(beatQuestWeaponBaseStage(form, 'u', tier) + 1);
  return beatQuestWeaponClampStage(beatQuestWeaponBaseStage(form, slot === 'u' ? 'u' : 'n', tier) + R.off);
};
const beatQuestWeaponCapStage = (w, slot) => {
  if (slot === 'f' || slot === 'x') return BEAT_QUEST_WEAPON_ROLE_LV_MAX;
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form],
    R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!f || !R) return 1;
  const star = Math.max(0, Math.min(2, (Math.floor(Number(w.star)) || 1) - 1)),
    tier = beatQuestWeaponTierOf(w);
  if (slot === 'L') return beatQuestWeaponClampStage(beatQuestWeaponBaseStage(w.form, 'u', tier) + 1 + R.cap + star);
  return beatQuestWeaponClampStage(beatQuestWeaponBaseStage(w.form, slot === 'u' ? 'u' : 'n', tier) + R.cap + star);
};
const beatQuestWeaponCapStageOld = (w, slot) => {
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form],
    R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!f || !R) return 1;
  const star = Math.max(0, Math.min(2, (Math.floor(Number(w.star)) || 1) - 1));
  return beatQuestWeaponClampStage((slot === 'L' ? f.u + 1 : slot === 'u' ? f.u : f.n) + R.cap + star);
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
  const lo = beatQuestWeaponStartStage(w0.form, w0.rarity, slot, beatQuestWeaponTierOf(w0));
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
const BEAT_QUEST_WEAPON_NAME_PRE = Object.freeze(['超炎', '超蒼炎', '超', '大', 'メガ', 'ギガ', 'テラ', 'コズミック', 'コズミッグ', 'ビッグ', 'ダブル', 'トリプル', 'ドリル']);
const beatQuestWeaponStem = n => {
  for (const p of BEAT_QUEST_WEAPON_NAME_PRE) if (n.startsWith(p) && n.length > p.length + 1) return n.slice(p.length);
  return n;
};
const BEAT_QUEST_WEAPON_RANKS = {};
const beatQuestWeaponRankOf = (sp, flow, stage) => {
  const s = beatQuestWeaponClampStage(stage);
  const names = beatQuestWeaponNamesOf(sp);
  if (!names) return beatQuestWeaponDanOf(flow, s);
  if (!BEAT_QUEST_WEAPON_RANKS[sp]) {
    const rows = [...names.n.slice(0, 9).map((n, i) => ['n', i + 1, n]), ...names.u.slice(0, 9).map((n, i) => ['u', i + 1, n])];
    const rk = rows.map(([f2, s2]) => beatQuestWeaponDanOf(f2, s2)),
      fam = {};
    rows.forEach(([,, n], i) => {
      const k = beatQuestWeaponStem(n);
      (fam[k] = fam[k] || []).push(i);
    });
    for (let loop = 0, moved = true; moved && loop < 20; loop++) {
      moved = false;
      for (const list of Object.values(fam)) for (let j = 1; j < list.length; j++) {
        const a = list[j - 1],
          b = list[j];
        if (rk[b] <= rk[a] && rk[a] < 5) {
          rk[b] = rk[a] + 1;
          moved = true;
        }
      }
      for (const o of [0, 9]) for (let i = o + 1; i < o + 9; i++) if (rk[i] < rk[i - 1]) {
        rk[i] = rk[i - 1];
        moved = true;
      }
    }
    BEAT_QUEST_WEAPON_RANKS[sp] = rk;
  }
  return BEAT_QUEST_WEAPON_RANKS[sp][(flow === 'n' ? 0 : 9) + s - 1];
};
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
    const dan = beatQuestWeaponRankOf(w.sp, flow, s),
      dan0 = beatQuestWeaponDanOf(flow, s);
    return {
      id,
      name: (flow === 'n' ? names.n : names.u)[s - 1],
      kind: flow === 'n' ? 'pow' : 'wise',
      dist: [1],
      power: Math.round(beatQuestWeaponPowerOf(flow, s) * (slot === 'L' ? 1.1 : 1)),
      guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan0],
      rank: dan,
      habit: flow === 'n' ? f.f.habit : 'crit',
      dan,
      stars: beatQuestWeaponStarsOf(dan),
      slot,
      stage: s,
      from: 'weapon',
      sp: w.sp,
      rarity: w.rarity,
      fxMastery: Math.max(0, Math.min(5, s - beatQuestWeaponStartStage(w.form, w.rarity, slot, beatQuestWeaponTierOf(w))))
    };
  }
  const nt = slot === 'f' && typeof BEAT_QUEST_NEW_TECHS === 'object' && Array.isArray(BEAT_QUEST_NEW_TECHS[w.sp]) && BEAT_QUEST_NEW_TECHS[w.sp][0];
  const ff = slot === 'f' ? f.tank && f.tank[beatQuestWeaponTierOf(w)] || f.f : null;
  const base = nt ? {
    name: nt[0],
    habit: f.f.habit,
    role: BEAT_QUEST_ROLE_OF_SORT[nt[1]] || f.f.role
  } : ff || BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id];
  if (!base) return null;
  const dan = Math.max(1, Math.min(5, beatQuestWeaponDanOf('n', beatQuestWeaponBaseStage(w.form, 'n', beatQuestWeaponTierOf(w)))));
  const lv = Math.max(0, Math.min(BEAT_QUEST_WEAPON_ROLE_LV_MAX, Math.floor(Number(t.lv)) || 0));
  return {
    id,
    name: base.name,
    kind: base.role === 'all' ? 'wise' : 'pow',
    dist: base.role === 'all' ? [3] : [1],
    power: Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * 1.05 * (Number(base.pw) || 1) * (1 + 0.05 * lv)),
    guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan],
    rank: dan,
    habit: base.habit,
    role: base.role,
    ...(Array.isArray(base.fx) ? {
      fxIds: base.fx
    } : {}),
    dan,
    stars: beatQuestWeaponStarsOf(dan),
    slot,
    lv,
    from: 'weapon',
    sp: w.sp,
    rarity: w.rarity,
    fxMastery: lv
  };
};
const beatQuestWeaponTechs = w => w && Array.isArray(w.techs) ? BEAT_QUEST_WEAPON_SLOTS.map(s => beatQuestWeaponTechOf(w, s)).filter(Boolean) : [];
const BEAT_QUEST_ACTIVE_WEAPON_TECH_ORDER = Object.freeze({
  N: Object.freeze(['u', 'n', 'f', 'x', 'L']),
  U: Object.freeze(['f', 'u', 'n', 'x', 'L']),
  R: Object.freeze(['x', 'f', 'u', 'n', 'L']),
  L: Object.freeze(['L', 'x', 'f', 'u', 'n'])
});
const beatQuestWeaponActiveTechs = w => {
  if (!w) return [];
  const order = BEAT_QUEST_ACTIVE_WEAPON_TECH_ORDER[w.rarity] || BEAT_QUEST_ACTIVE_WEAPON_TECH_ORDER.N;
  return order.map(slot => beatQuestWeaponTechOf(w, slot)).filter(Boolean).slice(0, w.rarity === 'L' ? 2 : 1);
};
const beatQuestWeaponFx = w => {
  const R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!R) return {};
  const P = BEAT_QUEST_WEAPON_POWER,
    tier = beatQuestWeaponTierOf(w);
  const plus = Math.max(0, Math.min(beatQuestWeaponPlusMax(tier), Math.floor(Number(w.plus)) || 0)),
    star = Math.max(1, Math.min(3, Math.floor(Number(w.star)) || 1));
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  return {
    ...(f && f.flat),
    atk: Math.round((R.atk + P.tierUp * (tier - 1) + P.plusUp * plus * (1 + P.starUp * (star - 1))) * 1000) / 1000
  };
};
const BEAT_QUEST_WEAPON_FORGE = Object.freeze({
  costPer: 2,
  rateHi: Object.freeze([Object.freeze([15, 0.4]), Object.freeze([20, 0.35]), Object.freeze([999, 0.3])])
});
const beatQuestWeaponForgeCost = plus => BEAT_QUEST_WEAPON_FORGE.costPer * (Math.max(0, Math.floor(Number(plus)) || 0) + 1);
const beatQuestWeaponForgeRate = plus => {
  const n = Math.max(0, Math.floor(Number(plus)) || 0),
    lo = typeof BEAT_QUEST_FORGE === 'object' && BEAT_QUEST_FORGE ? BEAT_QUEST_FORGE.rate : [1, 1, 1, 1, 1, 0.8, 0.7, 0.6, 0.5, 0.4];
  if (n < lo.length) return lo[n];
  const hit = BEAT_QUEST_WEAPON_FORGE.rateHi.find(([to]) => n + 1 <= to);
  return hit ? hit[1] : 0.3;
};
const beatQuestWeaponStarMax = 3;
const beatQuestWeaponEvolveCost = w => {
  const star = Math.max(1, Math.floor(Number(w && w.star)) || 1);
  const E = typeof BEAT_QUEST_FORGE === 'object' && BEAT_QUEST_FORGE ? BEAT_QUEST_FORGE.evolve : null;
  return star < beatQuestWeaponStarMax && E ? E[star - 1] || null : null;
};
const beatQuestWeaponEnhance = (weapons, mats, uid, rnd = Math.random) => {
  const items = weapons && Array.isArray(weapons.items) ? weapons.items : [];
  const w = items.find(x => x && x.uid === uid);
  if (!w) return null;
  const plus = Math.max(0, Math.floor(Number(w.plus)) || 0);
  if (plus >= beatQuestWeaponPlusMax(beatQuestWeaponTierOf(w))) return null;
  const cost = beatQuestWeaponForgeCost(plus),
    have = Math.max(0, Math.floor(Number(mats && mats.shard)) || 0);
  if (have < cost) return null;
  const ok = rnd() < beatQuestWeaponForgeRate(plus);
  return {
    weapons: {
      ...weapons,
      items: items.map(x => x === w ? {
        ...x,
        plus: ok ? plus + 1 : plus
      } : x)
    },
    mats: {
      ...mats,
      shard: have - cost
    },
    result: ok ? 'ok' : 'fail'
  };
};
const beatQuestWeaponEvolve = (weapons, mats, uid) => {
  const items = weapons && Array.isArray(weapons.items) ? weapons.items : [];
  const w = items.find(x => x && x.uid === uid),
    cost = beatQuestWeaponEvolveCost(w);
  if (!w || !cost) return null;
  if ((Math.floor(Number(w.plus)) || 0) < beatQuestWeaponPlusMax(beatQuestWeaponTierOf(w))) return null;
  const stone = Math.max(0, Math.floor(Number(mats && mats.stone)) || 0),
    shard = Math.max(0, Math.floor(Number(mats && mats.shard)) || 0);
  if (stone < cost.stone || shard < cost.shard) return null;
  return {
    weapons: {
      ...weapons,
      items: items.map(x => x === w ? {
        ...x,
        star: (Math.floor(Number(w.star)) || 1) + 1
      } : x)
    },
    mats: {
      ...mats,
      stone: stone - cost.stone,
      shard: shard - cost.shard
    }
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
  rarity,
  tier = 1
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
    const s = beatQuestWeaponStartStage(form, rarity, slot, tier);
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
    tier: beatQuestWeaponTierClamp(form, tier),
    plus: 0,
    star: 1,
    insc: [],
    lock: false,
    isNew: true,
    techs
  };
};
const BEAT_QUEST_WEAPON_DROP = Object.freeze({
  minion: Object.freeze({
    rate: 0.2,
    forms: Object.freeze(['common', 'normal']),
    min: 'N'
  }),
  elite: Object.freeze({
    rate: 0.5,
    forms: Object.freeze(['common', 'normal']),
    min: 'N'
  }),
  mimic: Object.freeze({
    rate: 0.5,
    forms: null,
    min: 'U'
  }),
  boss: Object.freeze({
    rate: 1,
    forms: null,
    min: 'U'
  })
});
const BEAT_QUEST_RANK_DROP_TOP = 14;
const BEAT_QUEST_WEAPON_TIER_DROP = Object.freeze({
  width: 3,
  top: BEAT_QUEST_RANK_DROP_TOP,
  w: Object.freeze([50, 33, 15, 1.5, 0.5]),
  boss: Object.freeze([30, 40, 26, 3, 1])
});
const beatQuestRankDropLo = chapter => {
  const T = BEAT_QUEST_WEAPON_TIER_DROP,
    c = Math.max(1, Math.floor(Number(chapter)) || 1);
  return Math.min(c, T.top - T.width + 1);
};
const beatQuestRankDropHi = chapter => beatQuestRankDropLo(chapter) + BEAT_QUEST_WEAPON_TIER_DROP.width - 1;
const beatQuestWeaponRollTier = ({
  chapter = 1,
  boss = false,
  cap = 0
} = {}, rnd = Math.random) => {
  const T = BEAT_QUEST_WEAPON_TIER_DROP,
    lo = beatQuestRankDropLo(chapter);
  const weights = boss ? T.boss : T.w;
  const slot = beatQuestWeaponPickW(weights.map((w, i) => ({
    v: i,
    w
  })), rnd);
  const top = Math.floor(Number(cap)) || 0;
  if (top > 0 && lo + weights.length - 1 > top) return Math.max(1, Math.min(T.top, top - T.width + Math.min(slot, T.width)));
  return Math.min(T.top, lo + slot);
};
const BEAT_QUEST_CORRIDOR = Object.freeze({
  floorsPerChapter: 10,
  capPlus: 2
});
const beatQuestCorridorChapter = depth => 1 + Math.floor((Math.max(1, Math.floor(Number(depth)) || 1) - 1) / BEAT_QUEST_CORRIDOR.floorsPerChapter);
const beatQuestCorridorTierCap = cleared => {
  const c = Math.max(0, Math.floor(Number(cleared)) || 0);
  return Math.min(BEAT_QUEST_WEAPON_TIER_DROP.top, (c ? beatQuestRankDropHi(c) : 0) + BEAT_QUEST_CORRIDOR.capPlus);
};
const beatQuestCorridorFoeK = depth => 0.45 + 0.055 * (Math.max(1, Math.floor(Number(depth)) || 1) - 1);
const BEAT_QUEST_WEAPON_DROP_RE = /^w:([A-Za-z0-9_]{1,30}):([a-z]{1,12}):(N|U|R|L)(?::([a-z]{1,8}))?(?::t(\d{1,2}))?$/;
const beatQuestWeaponDropOf = id => {
  const m = typeof id === 'string' ? BEAT_QUEST_WEAPON_DROP_RE.exec(id) : null;
  if (!m) return null;
  const [, sp, form, rarity, x, t] = m;
  if (!BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  if (x && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[x]) return null;
  return {
    sp,
    form,
    rarity,
    x: x || '',
    tier: beatQuestWeaponTierClamp(form, t || 1)
  };
};
const beatQuestIsWeaponDrop = id => !!beatQuestWeaponDropOf(id);
const BEAT_QUEST_WEAPON_WEEK_FIRST_MIN = 'R';
const beatQuestWeaponDropRoll = ({
  foe,
  won,
  weekFirst = false,
  chapter = 1,
  cap = 0
}, rnd = Math.random) => {
  const D = foe && BEAT_QUEST_WEAPON_DROP[foe.kind];
  const sps = beatQuestWeaponSpecies();
  if (!won || !D || !sps.length) return '';
  if (D.rate < 1 && rnd() >= D.rate) return '';
  const sp = sps[Math.floor(rnd() * sps.length) % sps.length];
  const first = !!weekFirst && foe.kind === 'boss';
  const mine = beatQuestWeaponFormsOf(sp),
    narrow = D.forms ? mine.filter(id => D.forms.includes(BEAT_QUEST_WEAPON_FORM_BY_ID[id].freq)) : mine;
  const pool = narrow.length ? narrow : mine;
  const form = beatQuestWeaponPickW(pool.map(id => ({
    v: id,
    w: BEAT_QUEST_WEAPON_FREQ_W[BEAT_QUEST_WEAPON_FORM_BY_ID[id].freq]
  })), rnd);
  const rarity = beatQuestWeaponRollRarity(rnd, first ? BEAT_QUEST_WEAPON_WEEK_FIRST_MIN : D.min);
  const x = BEAT_QUEST_WEAPON_RARITY[rarity].slots.includes('x') ? BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id : '';
  const ceiling = cap > 0 ? Math.min(cap, beatQuestWeaponTierMax(form)) : 0;
  const tier = beatQuestWeaponTierClamp(form, beatQuestWeaponRollTier({
    chapter,
    boss: foe.kind === 'boss',
    cap: ceiling
  }, rnd));
  return `w:${sp}:${form}:${rarity}${x ? `:${x}` : ''}:t${tier}`;
};
const beatQuestWeaponFromDrop = (id, uid = 'drop') => {
  const d = beatQuestWeaponDropOf(id);
  if (!d) return null;
  const w = beatQuestWeaponMake({
    uid,
    sp: d.sp,
    form: d.form,
    rarity: d.rarity,
    tier: d.tier
  }, () => 0);
  if (!w) return null;
  return d.x ? {
    ...w,
    techs: w.techs.map(t => t.slot === 'x' ? {
      ...t,
      id: d.x
    } : t)
  } : w;
};
const beatQuestWeaponNum = (v, lo, hi, d) => Number.isFinite(Number(v)) && v !== null && v !== '' && typeof v !== 'boolean' ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d;
const beatQuestNormalizeWeapon = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const uid = typeof raw.uid === 'string' && /^[\w-]{1,40}$/.test(raw.uid) ? raw.uid : null;
  const sp = typeof raw.sp === 'string' && beatQuestWeaponNamesOf(raw.sp) ? raw.sp : null;
  const form = typeof raw.form === 'string' && BEAT_QUEST_WEAPON_FORM_BY_ID[raw.form] ? raw.form : null;
  const rarity = typeof raw.rarity === 'string' && BEAT_QUEST_WEAPON_RARITY[raw.rarity] ? raw.rarity : null;
  if (!uid || !sp || !form || !rarity) return null;
  const tier = beatQuestWeaponTierClamp(form, beatQuestWeaponNum(raw.tier, 1, 99, 1));
  const w = {
    uid,
    sp,
    form,
    rarity,
    tier,
    plus: beatQuestWeaponNum(raw.plus, 0, beatQuestWeaponPlusMax(tier), 0),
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
    const lo = Math.min(beatQuestWeaponStartStage(form, rarity, t.slot, tier), beatQuestWeaponNum(t.stage, 1, 9, 9)),
      cap = Math.max(beatQuestWeaponCapStage(w, t.slot), beatQuestWeaponCapStageOld(w, t.slot));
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
    const s = beatQuestWeaponStartStage(form, rarity, slot, tier);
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
const BEAT_QUEST_WIELD_SUB_KEY = 'mh_beat_quest_wield_sub_v2';
const BEAT_QUEST_SUB = Object.freeze({
  max: 3,
  stat: 0.3,
  slots: Object.freeze(['n', 'u']),
  lv: Object.freeze([5, 15, 25])
});
const beatQuestSubSlots = lv => {
  const v = Number(lv);
  const l = Number.isFinite(v) ? v : 1;
  return BEAT_QUEST_SUB.lv.filter(x => l >= x).length;
};
const beatQuestNormalizeWieldSub = (raw, weapons, wield = {}, spOf = null) => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  const used = new Set(Object.values(wield && typeof wield === 'object' ? wield : {}).filter(u => typeof u === 'string'));
  for (const [k, list] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || !Array.isArray(list)) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    const main = wield && typeof wield[k] === 'string' ? byUid.get(wield[k]) : null;
    const mine = [];
    for (const x of list) {
      if (mine.length >= BEAT_QUEST_SUB.max || !x || typeof x !== 'object' || typeof x.u !== 'string') continue;
      const w = byUid.get(x.u);
      if (!w || used.has(w.uid)) continue;
      if (sp && sp !== w.sp || main && main.sp !== w.sp) continue;
      used.add(w.uid);
      mine.push({
        u: w.uid,
        s: BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n'
      });
    }
    if (mine.length) out[k] = mine;
  }
  return out;
};
const beatQuestSubOf = (sub, weapons, memberKey, sp, lv) => {
  const list = sub && typeof sub === 'object' && Array.isArray(sub[memberKey]) ? sub[memberKey] : [];
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  return list.slice(0, lv === undefined ? BEAT_QUEST_SUB.max : beatQuestSubSlots(lv)).map(x => ({
    w: x && byUid.get(x.u),
    s: x && BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n'
  })).filter(x => x.w && (!sp || x.w.sp === sp));
};
const beatQuestSubTech = (w, s) => {
  const list = beatQuestWeaponActiveTechs(w);
  const t = (s === 'u' ? list[1] : null) || list[0];
  return t ? {
    ...t,
    sub: true
  } : null;
};
const beatQuestSubSumKey = k => typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS.includes(k) : ['atk', 'hp', 'guardUp', 'atkFlat', 'hpFlat', 'defFlat'].includes(k);
const beatQuestSubFx = subs => {
  const out = {};
  for (const x of subs) for (const [k, v] of Object.entries(beatQuestWeaponFx(x.w))) if (Number.isFinite(v) && beatQuestSubSumKey(k)) out[k] = (out[k] || 0) + v * BEAT_QUEST_SUB.stat;
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 1000) / 1000;
  return out;
};
const beatQuestWeaponState = (wRaw, wieldRaw, subRaw, party, readOk = true) => {
  const weapons = beatQuestNormalizeWeapons(wRaw);
  const members = party && Array.isArray(party.members) ? party.members : [];
  const spOf = k => {
    const m = members.find(x => beatQuestMemberKey(x) === k);
    return m ? m.sp : null;
  };
  const wield = beatQuestNormalizeWield(wieldRaw, weapons, spOf);
  const got = new Set(weapons.items.map(w => w.uid));
  const wkeep = wRaw && Array.isArray(wRaw.items) ? wRaw.items.filter(x => x && typeof x === 'object' && !(typeof x.uid === 'string' && got.has(x.uid))).slice(0, BEAT_QUEST_WEAPON_BAG_MAX) : [];
  const shape = v => v === null || v === undefined || typeof v === 'object' && !Array.isArray(v);
  const wok = readOk === true && shape(wRaw) && shape(wieldRaw) && shape(subRaw) && !(wRaw && wRaw.items !== undefined && !Array.isArray(wRaw.items));
  return {
    weapons,
    wield,
    wsub: beatQuestNormalizeWieldSub(subRaw, weapons, wield, spOf),
    wkeep,
    wok
  };
};
const beatQuestWeaponsForSave = (weapons, wkeep) => ({
  ...weapons,
  items: [...(weapons && weapons.items || []), ...(Array.isArray(wkeep) ? wkeep : [])]
});
const beatQuestWieldApply = (wield, sub, key, uid) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => k !== key && u !== uid));
  if (uid) nw[key] = uid;
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) {
    const l = (list || []).filter(x => x && x.u !== uid);
    if (l.length) ns[k] = l;
  }
  return {
    wield: nw,
    sub: ns
  };
};
const beatQuestSubApply = (wield, sub, key, i, uid, s) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => !(uid && u === uid && k !== key)));
  if (uid && nw[key] === uid) return null;
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) {
    const l = (list || []).filter(x => x && !(uid && x.u === uid && !(k === key)));
    if (l.length) ns[k] = l;
  }
  const mine = [...(ns[key] || [])];
  const idx = Math.max(0, Math.min(BEAT_QUEST_SUB.max - 1, Math.floor(Number(i)) || 0));
  const flow = BEAT_QUEST_SUB.slots.includes(s) ? s : 'n';
  const j = uid ? mine.findIndex(x => x.u === uid) : -1;
  if (j >= 0) mine[j] = {
    u: uid,
    s: flow
  };else if (uid) {
    if (idx < mine.length) mine[idx] = {
      u: uid,
      s: flow
    };else mine.push({
      u: uid,
      s: flow
    });
  } else mine.splice(idx, 1);
  if (mine.length) ns[key] = mine.slice(0, BEAT_QUEST_SUB.max);else delete ns[key];
  return {
    wield: nw,
    sub: ns
  };
};
const beatQuestWeaponsAddFromLog = (weapons, logs) => {
  let items = weapons && weapons.items || [];
  const ups = [];
  for (const x of Array.isArray(logs) ? logs : []) {
    if (!x || x.k !== 'ally' && x.k !== 'heal' || typeof x.id !== 'string') continue;
    const mm = BEAT_QUEST_WEAPON_TECH_RE.exec(x.id);
    if (!mm) continue;
    const gain = beatQuestMasteryGain((Number(x.rate) || 0) / 100, x.full === true);
    if (!gain) continue;
    const i = items.findIndex(w => w.uid === mm[1]);
    if (i < 0) continue;
    const r = beatQuestWeaponAddMastery(items[i], mm[2], gain);
    if (r.weapon !== items[i]) {
      items = items.map((w, j) => j === i ? r.weapon : w);
      if (r.up) ups.push({
        uid: mm[1],
        ...r.up
      });
    }
  }
  return {
    weapons: items === (weapons && weapons.items || []) ? weapons : {
      ...weapons,
      items
    },
    ups
  };
};
const BEAT_QUEST_STARTER_KEY = 'mh_beat_quest_starter_v2';
const BEAT_QUEST_STARTER_MATES = Object.freeze(['Tiger', 'Suezo', 'Mocchi']);
const BEAT_QUEST_FEW_MUL = Object.freeze({
  1: 0.45,
  2: 0.7
});
const beatQuestStarterChoices = () => {
  const ids = typeof BEAT_QUEST_SPECIES_IDS !== 'undefined' ? BEAT_QUEST_SPECIES_IDS : [];
  const wp = typeof beatQuestWeaponSpecies === 'function' ? new Set(beatQuestWeaponSpecies()) : null;
  return ids.filter(sp => !wp || wp.has(sp));
};
const beatQuestStarterElOf = sp => {
  const s = typeof beatQuestSpeciesOf === 'function' ? beatQuestSpeciesOf(sp) : null;
  return s ? s.el : '';
};
const beatQuestStarterMatesOf = pick => {
  const el = beatQuestStarterElOf(pick);
  return BEAT_QUEST_STARTER_MATES.filter(sp => sp !== pick && beatQuestStarterElOf(sp) !== el).slice(0, 2);
};
const beatQuestNormalizeStarter = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== 1 || typeof raw.pick !== 'string') return null;
  if (!beatQuestStarterChoices().includes(raw.pick)) return null;
  const got = new Set(Array.isArray(raw.joined) ? raw.joined.filter(x => typeof x === 'string') : []);
  const mates = beatQuestStarterMatesOf(raw.pick);
  const joined = [];
  for (const sp of mates) {
    if (!got.has(sp)) break;
    joined.push(sp);
  }
  return {
    v: 1,
    pick: raw.pick,
    joined
  };
};
const beatQuestStarterLocked = st => !!st && st.joined.length < 2;
const beatQuestStarterJoinFor = (st, no) => {
  if (!st) return [];
  const need = Math.max(0, Math.min(2, Math.floor(Number(no) || 0) - 1));
  return beatQuestStarterMatesOf(st.pick).slice(st.joined.length, need);
};
const beatQuestFieldParty = (party, st) => {
  if (!party || !beatQuestStarterLocked(st)) return party;
  const ok = new Set([st.pick, ...st.joined]);
  const members = party.members.filter(m => !m.from && ok.has(m.sp));
  return members.length ? {
    ...party,
    members
  } : party;
};
const beatQuestStarterParty = (party, pick) => {
  const bank = {
    ...(party && party.bank || {})
  };
  (party && party.members || []).forEach(m => {
    const k = typeof beatQuestMemberKey === 'function' ? beatQuestMemberKey(m) : m.sp;
    const v = Number(m.exp) || 0;
    if (k && v > (Number(bank[k]) || 0)) bank[k] = v;
  });
  const raw = {
    ...(party || {}),
    bank,
    members: [pick, ...beatQuestStarterMatesOf(pick)].map(sp => ({
      sp,
      exp: Number(bank[sp]) || 0
    }))
  };
  return typeof beatQuestNormalizeParty === 'function' ? beatQuestNormalizeParty(raw) : raw;
};
const beatQuestStarterCast = () => {
  const st = typeof BEAT_QUEST_STORE !== 'undefined' ? BEAT_QUEST_STORE.get().starter : null;
  const nm = sp => typeof beatQuestMonName === 'function' ? beatQuestMonName(sp) : sp;
  if (!st) return {
    has: false,
    pickSp: '',
    pick: '相棒',
    j1: '仲間',
    j2: '仲間',
    rest: BEAT_QUEST_STARTER_MATES.map(nm).join('と')
  };
  const mates = beatQuestStarterMatesOf(st.pick);
  return {
    has: true,
    pickSp: st.pick,
    pick: nm(st.pick),
    j1: nm(mates[0]),
    j2: nm(mates[1]),
    rest: BEAT_QUEST_STARTER_MATES.filter(sp => sp !== st.pick).map(nm).join('と')
  };
};
const beatQuestStarterLineOk = (l, c) => {
  const n = l && l.need;
  if (!n) return true;
  return n === 'pick' ? c.has : n === 'noPick' ? !c.has : n === 'pickPixie' ? c.pickSp === 'Pixie' : n === 'notPickPixie' ? c.pickSp !== 'Pixie' : true;
};
const beatQuestStarterFill = (s, c) => typeof s === 'string' ? s.replace(/\{(pick|j1|j2|rest)\}/g, (_, k) => c[k]) : s;
const beatQuestStarterApply = lines => {
  const c = beatQuestStarterCast();
  return (Array.isArray(lines) ? lines : []).filter(l => beatQuestStarterLineOk(l, c)).map(l => l && (/\{(pick|j1|j2|rest)\}/.test(l.t || '') || /\{(pick|j1|j2|rest)\}/.test(l.fxText || '')) ? {
    ...l,
    t: beatQuestStarterFill(l.t, c),
    fxText: beatQuestStarterFill(l.fxText, c)
  } : l);
};
const BEAT_QUEST_STARTER_ASK = (() => {
  let cb = null;
  let err = '';
  const ls = new Set();
  return {
    get: () => cb,
    err: () => err,
    set: (f, e = '') => {
      cb = f;
      err = f ? String(e || '') : '';
      ls.forEach(fn => fn(cb));
    },
    subscribe: fn => {
      ls.add(fn);
      return () => ls.delete(fn);
    }
  };
})();
const beatQuestStarterAsk = (onPick, err = '') => BEAT_QUEST_STARTER_ASK.set(onPick, err);
const BEAT_QUEST_STARTER_CSS = `
.mhbqs{position:fixed;inset:0;z-index:90;container:starter/size;overflow:hidden;background:#31291b;color:#302519}
.mhbqs-bg{position:absolute;inset:0;background:#30291f url(images/story-bg/bq_castle_hall.jpg) center 37%/cover no-repeat;pointer-events:none}
.mhbqs-layout{position:relative;height:100%;box-sizing:border-box;padding:calc(var(--mh-sa-top,0px) + 8px) max(8px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 8px) max(8px,var(--mh-sa-left,0px));display:grid;grid-template:"title" auto "guide" auto "roster" minmax(0,1fr) "choice" auto/ minmax(0,1fr);gap:6px}
.mhbqs h2{grid-area:title;justify-self:start;margin:0;padding:0 8px;color:#fff9e7;font:900 22px/1.45 serif;letter-spacing:.09em;text-shadow:0 1px 3px #21170d,0 0 5px #21170d}
.mhbqs-hd{grid-area:guide;display:flex;align-items:center;gap:3px;max-width:34em;min-width:0}
.mhbqs-hd img{width:43px;height:45px;object-fit:contain;flex:none}
.mhbqs-hd p{margin:0;min-width:0;flex:1;padding:0 7px 1px;color:#302719;border:6px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill/6px;font-size:13px;line-height:1.35}
.mhbqs-hd i{display:block;font:700 10px/1.4 sans-serif;color:#694e29}
.mhbqs-roster{grid-area:roster;min-width:0;min-height:0;display:flex;flex-direction:column;border:12px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill/12px}
.mhbqs .mhg-seg{flex:none;display:flex;gap:0;padding:0 0 3px;border:0;border-bottom:1px solid #a88a5c;border-radius:0;background:none;box-shadow:none}
.mhbqs .mhg-seg button{position:relative;flex:1 1 0;min-width:0;min-height:44px;margin:0;padding:0;border:0;border-radius:0;background:transparent;color:#3d301e;box-shadow:none;text-shadow:none;font-size:12px}
.mhbqs .mhg-seg button[aria-pressed=true]{color:#231b10;background:rgba(120,87,38,.13);box-shadow:inset 0 -3px #70512d}
.mhbqs-list{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-color:#ad9571 transparent}
.mhbqs-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 2px}
.mhbqs-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0;min-height:44px;padding:2px 2px 5px;background:transparent;border:0;border-bottom:1px solid #bda378;border-radius:0;color:#34291b}
.mhbqs-card .art{width:100%;height:clamp(54px,18cqw,84px);display:block;object-fit:contain}
.mhbqs-card b{width:100%;font-size:12px;line-height:1.35;overflow-wrap:anywhere}
.mhbqs-card .el{position:absolute;top:3px;left:2px}.mhbqs-card .el img{display:block}
.mhbqs-card[aria-pressed=true]{background-color:rgba(132,91,29,.13);outline:2px solid #805d32;outline-offset:-2px}
.mhbqs button:focus-visible{outline:2px solid #fff;outline-offset:-4px;box-shadow:inset 0 0 0 5px #41311b}
.mhbqs-ft{grid-area:choice;min-width:0;align-self:end;padding:7px 10px;background:#d5bd94 url('images/ui/beat-quest-battle/battle-party-cloth.png') center/cover;border-block:1px solid #9b7e54}
.mhbqs-sel{display:flex;align-items:center;min-width:0;gap:6px;min-height:52px}
.mhbqs-sel .art{width:56px;height:56px;object-fit:contain;flex:none}
.mhbqs-sel .t{min-width:0;flex:1}
.mhbqs-sel .n{display:flex;gap:5px;align-items:center;flex-wrap:wrap;font:800 16px/1.35 serif}
.mhbqs-sel .n small{font:700 11px/1.35 sans-serif;color:#493720}
.mhbqs-sel [data-beat-quest-stats]{grid-template-columns:repeat(4,minmax(0,1fr))!important;max-width:unset!important;text-align:left!important;margin-top:4px}
.mhbqs-sel [data-beat-quest-stats] i{color:#574328!important}.mhbqs-sel [data-beat-quest-stats] em{color:#2b2117!important;font-size:13px!important}
.mhbqs-sel .none{margin:0;font-size:13px;color:#52412b}
.mhbqs-ft .mhg-plate{width:100%;margin:4px 0 0;min-height:44px;padding:0 4px;color:#fff7dd;text-shadow:0 1px #1e271e;box-shadow:none;border:12px solid transparent;border-radius:0;border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill/14px;background:transparent;font:bold 15px/1.25 sans-serif}
.mhbqs-ft .mhg-plate:disabled{color:#c0bbaa;text-shadow:none;opacity:1;border-image-source:url('images/ui/beat-quest-battle/battle-btn-disabled.png');border-image-slice:24 fill}
.mhbqs-quit{display:block;min-height:44px;margin:2px auto 0;padding:0 18px;border:0;background:none;color:#47341d;text-decoration:underline;font-size:13px}
.mhbqs-ft .mhg-plate::before{display:none}
@container starter (max-width:345px){.mhbqs .mhg-seg{width:calc(100% + 28px)!important;margin-inline:-14px}.mhbqs .mhg-seg button{margin:0!important;transform:none}}
@container starter (max-aspect-ratio: 1/1){
.mhbqs-card .art{height:auto;aspect-ratio:1}
.mhbqs-sel .art{width:clamp(64px,19cqw,76px);height:clamp(64px,19cqw,76px)}
}
@container starter (min-aspect-ratio: 6/5){
.mhbqs-layout{grid-template:"title guide" auto "roster choice" minmax(0,1fr)/minmax(0,1.45fr) minmax(0,1fr);padding:calc(var(--mh-sa-top,0px) + 6px) max(10px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 6px) max(10px,var(--mh-sa-left,0px));align-items:center;gap:5px 10px}
.mhbqs-roster{height:100%}.mhbqs-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.mhbqs-card .art{height:clamp(41px,15cqh,67px)}
.mhbqs-hd{width:100%}.mhbqs-hd img{width:34px;height:36px}.mhbqs-hd p{font-size:12px}
.mhbqs-ft{align-self:center;min-width:0;padding:8px 12px}.mhbqs-sel{flex-direction:column;gap:2px}.mhbqs-sel .art{width:100%;height:clamp(54px,28cqh,124px)}.mhbqs-sel .t{width:100%}.mhbqs-sel .none{padding:14px 0}.mhbqs-sel .n small{display:block}
}
`;
const BeatQuestStarterHost = () => {
  const [box, setBox] = React.useState(() => ({
    cb: BEAT_QUEST_STARTER_ASK.get(),
    err: BEAT_QUEST_STARTER_ASK.err()
  }));
  React.useEffect(() => BEAT_QUEST_STARTER_ASK.subscribe(f => setBox({
    cb: f,
    err: BEAT_QUEST_STARTER_ASK.err()
  })), []);
  const cb = box.cb;
  return cb ? React.createElement(BeatQuestStarterPick, {
    err: box.err,
    onPick: sp => {
      BEAT_QUEST_STARTER_ASK.set(null);
      cb(sp);
    },
    onQuit: () => BEAT_QUEST_STARTER_ASK.set(null)
  }) : null;
};
const BeatQuestStarterPick = ({
  onPick,
  err = '',
  onQuit
}) => {
  const [el, setEl] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const listRef = React.useRef(null);
  const choices = beatQuestStarterChoices();
  const shown = choices.filter(sp => el === 'all' || beatQuestStarterElOf(sp) === el);
  const chooseEl = v => {
    setEl(v);
    try {
      if (listRef.current) listRef.current.scrollTop = 0;
    } catch (_) {}
  };
  const sp = sel ? beatQuestSpeciesOf(sel) : null;
  const stats = sel ? beatQuestStatsAtLv(sel, 1) : null;
  return React.createElement("div", {
    "data-beat-quest-starter": true,
    className: "mhbqs",
    role: "dialog",
    "aria-label": "相棒を選ぶ"
  }, React.createElement("style", null, BEAT_QUEST_STARTER_CSS), React.createElement("div", {
    className: "mhbqs-bg",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mhbqs-layout"
  }, React.createElement("h2", null, "相棒を選ぶ"), React.createElement("div", {
    className: "mhbqs-hd"
  }, React.createElement("img", {
    src: "images/story-guests/takt_face.png",
    alt: "",
    draggable: false
  }), React.createElement("p", {
    "data-beat-quest-starter-err": err ? '' : undefined
  }, React.createElement("i", null, "タクト"), err || 'いっしょに行く1体を、好きに選んでください')), React.createElement("div", {
    className: "mhbqs-roster"
  }, React.createElement(SegSwitch, {
    "data-beat-quest-starter-el": true,
    items: beatQuestPickElItems(),
    value: el,
    onChange: chooseEl,
    style: {
      display: 'flex',
      width: '100%'
    }
  }), React.createElement("div", {
    ref: listRef,
    className: "mhbqs-list"
  }, React.createElement("div", {
    className: "mhbqs-grid"
  }, shown.map(x => React.createElement("button", {
    key: x,
    type: "button",
    "data-beat-quest-starter-card": x,
    className: "mhbqs-card",
    "aria-pressed": sel === x,
    onClick: () => setSel(x)
  }, React.createElement("span", {
    className: "el"
  }, React.createElement(BeatQuestElementIcon, {
    el: beatQuestStarterElOf(x),
    size: 16
  })), React.createElement(BeatQuestBody, {
    m: {
      sp: x
    },
    size: 200,
    className: "art"
  }), React.createElement("b", null, beatQuestMonName(x))))))), React.createElement("div", {
    className: "mhbqs-ft"
  }, React.createElement("div", {
    "data-beat-quest-starter-sel": true,
    className: "mhbqs-sel"
  }, sp ? React.createElement(BeatQuestBody, {
    m: {
      sp: sel
    },
    size: 120,
    className: "art"
  }) : null, sp ? React.createElement("div", {
    className: "t"
  }, React.createElement("div", {
    className: "n"
  }, React.createElement(BeatQuestElementIcon, {
    el: sp.el,
    size: 18
  }), beatQuestMonName(sel), React.createElement("small", null, "必殺 ", sp.skillName)), React.createElement(BeatQuestStatRow, {
    s: stats
  })) : React.createElement("p", {
    className: "none"
  }, "まだ選んでいません")), React.createElement(PlateButton, {
    "data-beat-quest-starter-go": true,
    disabled: !sel,
    onClick: () => {
      if (sel) onPick(sel);
    }
  }, "この相棒と行く"), err && onQuit ? React.createElement("button", {
    type: "button",
    "data-beat-quest-starter-quit": true,
    onClick: onQuit,
    className: "mhbqs-quit"
  }, "やめる") : null)));
};
const BEAT_QUEST_OPENING_CUTS = Object.freeze([Object.freeze({
  bg: 'images/story-bg/bq_op_01_field.jpg',
  t: '地図の外へ、道は続く'
}), Object.freeze({
  bg: 'images/story-bg/bq_op_02_windmill.jpg',
  t: '風の丘を越えて'
}), Object.freeze({
  bg: 'images/story-bg/bq_op_03_cave.jpg',
  t: '暗い洞窟を抜けて'
}), Object.freeze({
  bg: 'images/story-bg/bq_op_04_rock.jpg',
  t: 'まだ見ぬ景色のもとへ'
})]);
const BEAT_QUEST_OPENING_NIGHT = 'images/story-bg/bq_op_05_night.jpg';
const BEAT_QUEST_OPENING_MS = 1700;
const BEAT_QUEST_OPENING_TEAM = Object.freeze([Object.freeze(['Golem', 'Suezo', 'Kyubi']), Object.freeze(['Undine', 'Ham', 'Plant']), Object.freeze(['Tiger', 'Mocchi', 'Pixie'])]);
const BEAT_QUEST_OPENING_ASK = (() => {
  let cb = null;
  const ls = new Set();
  return {
    get: () => cb,
    set: f => {
      cb = f;
      ls.forEach(fn => fn(cb));
    },
    subscribe: fn => {
      ls.add(fn);
      return () => ls.delete(fn);
    }
  };
})();
const beatQuestOpeningPlay = after => {
  if (typeof document === 'undefined' || typeof window !== 'undefined' && window.__mhBeatQuestSkipOpening === true) {
    if (after) after();
    return;
  }
  BEAT_QUEST_OPENING_ASK.set(after || (() => {}));
};
const BEAT_QUEST_OPENING_CSS = `
.mhbqo{position:fixed;inset:0;z-index:95;container:opening/size;overflow:hidden;background:#171711;color:#fff8e6;user-select:none;-webkit-user-select:none}
.mhbqo-bg,.mhbqo-end{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat}
.mhbqo-bg{animation:mhbqoPan 2.2s ease-out both}
.mhbqo-caption{position:absolute;left:50%;bottom:calc(var(--mh-sa-bottom,0px) + 10%);width:max-content;max-width:90%;transform:translateX(-50%);text-align:center}
.mhbqo-cap{margin:0;padding:4px 14px;border:6px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill/6px;color:#392b1a;font:800 clamp(18px,5.3cqw,26px)/1.4 serif;letter-spacing:.05em;animation:mhbqoCap .42s ease-out both}
.mhbqo-step{display:flex;justify-content:center;margin-top:10px;gap:6px}.mhbqo-step i{width:17px;height:3px;background:#544935;border:1px solid #f4e3be}.mhbqo-step i.on{background:#f4e3be}
.mhbqo-skip{position:absolute;top:calc(var(--mh-sa-top,0px) + 8px);right:max(8px,var(--mh-sa-right,0px));min-height:44px;padding:0 8px;border:9px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill/11px;background:none;color:#fff6dc;font:bold 13px/1.2 sans-serif}
.mhbqo-end{display:grid;grid-template-rows:minmax(0,auto) auto;align-content:center;justify-items:center;gap:12px;padding:calc(var(--mh-sa-top,0px) + 12px) max(12px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 12px) max(12px,var(--mh-sa-left,0px))}
.mhbqo-team{display:flex;flex-direction:column;align-items:center;width:min(100%,410px,81cqh)}
.mhbqo-row{display:flex;justify-content:center;align-items:flex-end;width:100%;gap:2%;margin-bottom:-3%}.mhbqo-row:last-child{margin-bottom:0}
.mhbqo-team .art{display:block;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 2px 2px #20302066);animation:mhbqoHop .58s ease-out both;animation-delay:calc(var(--i,0) * .06s)}
.mhbqo-row.r0 .art{width:22%}.mhbqo-row.r1 .art{width:26%}.mhbqo-row.r2 .art{width:30%}
.mhbqo-actions{width:min(100%,314px);text-align:center;border:12px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill/12px;color:#322717;padding:2px 6px 0}
.mhbqo-actions p{margin:0;font:700 13px/1.5 sans-serif;letter-spacing:.08em}.mhbqo-actions b{display:block;font:900 clamp(23px,7cqw,31px)/1.4 serif;letter-spacing:.07em}
.mhbqo-actions .mhg-plate{width:100%;margin:5px 0 0;min-height:44px;padding:0 4px;color:#fff7dd;text-shadow:0 1px #1e271e;box-shadow:none;border:12px solid transparent;border-radius:0;border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill/14px;background:transparent;font:bold 15px/1.25 sans-serif}
.mhbqo-actions .mhg-plate::before{display:none}
.mhbqo button:focus-visible{outline:2px solid white;outline-offset:-4px}
@container opening (min-aspect-ratio:6/5){
.mhbqo-bg,.mhbqo-end{background-position:center 54%}.mhbqo-end{grid-template-rows:1fr;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:center;gap:2cqw;padding-inline:4cqw}
.mhbqo-team{width:min(100%,112cqh,410px)}.mhbqo-actions{width:min(100%,300px)}
}
@keyframes mhbqoPan{from{transform:scale(1.035)}to{transform:scale(1)}}
@keyframes mhbqoCap{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
@keyframes mhbqoHop{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.mhbqo *{animation-duration:.01s!important;animation-delay:0s!important}}
`;
const BeatQuestOpeningHost = () => {
  const [box, setBox] = React.useState(() => ({
    cb: BEAT_QUEST_OPENING_ASK.get()
  }));
  React.useEffect(() => BEAT_QUEST_OPENING_ASK.subscribe(f => setBox({
    cb: f
  })), []);
  const cb = box.cb;
  return cb ? React.createElement(BeatQuestOpening, {
    onDone: () => {
      BEAT_QUEST_OPENING_ASK.set(null);
      try {
        cb();
      } catch (_) {}
    }
  }) : null;
};
const BeatQuestOpening = ({
  onDone
}) => {
  const n = BEAT_QUEST_OPENING_CUTS.length;
  const [i, setI] = React.useState(0);
  const done = React.useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  React.useEffect(() => {
    if (i >= n) return undefined;
    const t = setTimeout(() => setI(x => Math.min(n, x + 1)), BEAT_QUEST_OPENING_MS);
    return () => clearTimeout(t);
  }, [i, n]);
  const cut = BEAT_QUEST_OPENING_CUTS[i];
  return React.createElement("div", {
    "data-beat-quest-opening": i < n ? `cut${i + 1}` : 'end',
    className: "mhbqo",
    role: "dialog",
    "aria-label": "ビートクエストのはじまり",
    onClick: () => {
      if (i < n) setI(i + 1);
    }
  }, React.createElement("style", null, BEAT_QUEST_OPENING_CSS), cut ? React.createElement(React.Fragment, {
    key: i
  }, React.createElement("div", {
    className: "mhbqo-bg",
    style: {
      backgroundImage: `url(${cut.bg})`
    },
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mhbqo-caption"
  }, React.createElement("p", {
    className: "mhbqo-cap"
  }, cut.t), React.createElement("div", {
    className: "mhbqo-step",
    "aria-hidden": "true"
  }, BEAT_QUEST_OPENING_CUTS.map((_, k) => React.createElement("i", {
    key: k,
    className: k <= i ? 'on' : ''
  }))))) : React.createElement("div", {
    className: "mhbqo-end",
    key: "end",
    style: {
      backgroundImage: `url(${BEAT_QUEST_OPENING_NIGHT})`
    }
  }, React.createElement("div", {
    className: "mhbqo-team",
    "aria-hidden": "true",
    "data-beat-quest-opening-team": true
  }, BEAT_QUEST_OPENING_TEAM.map((row, r) => {
    const ok = new Set(beatQuestStarterChoices());
    return React.createElement("div", {
      key: r,
      className: `mhbqo-row r${r}`
    }, row.filter(sp => ok.has(sp)).map((sp, i) => React.createElement(BeatQuestBody, {
      key: sp,
      m: {
        sp
      },
      size: 200,
      className: "art",
      style: {
        '--i': r * 3 + i
      }
    })));
  })), React.createElement("div", {
    className: "mhbqo-actions"
  }, React.createElement("p", null, "相棒と、リズムで戦え"), React.createElement("b", null, "冒険が、始まる"), React.createElement(PlateButton, {
    "data-beat-quest-opening-go": true,
    onClick: e => {
      if (e && e.stopPropagation) e.stopPropagation();
      finish();
    }
  }, "始める"))), i < n ? React.createElement("button", {
    type: "button",
    "data-beat-quest-opening-skip": true,
    className: "mhbqo-skip",
    onClick: e => {
      e.stopPropagation();
      finish();
    }
  }, "スキップ") : null);
};
const BEAT_QUEST_RESET_KEYS = Object.freeze(['mh_beat_quest_party_v2', 'mh_beat_quest_best_v2', 'mh_beat_quest_story_v2', 'mh_beat_quest_tutorial_v2', 'mh_beat_quest_starter_v2', 'mh_beat_quest_weapons_v2', 'mh_beat_quest_wield_v2', 'mh_beat_quest_wield_sub_v2', 'mh_beat_quest_story_equip_v1', 'mh_beat_quest_bag_v2', 'mh_beat_quest_bag_loadout_v2', 'mh_beat_quest_bag_book_v2', 'mh_beat_quest_bag_armor_v2', 'mh_beat_quest_ui_v2', 'mh_beat_quest_weekly_v2', 'mh_beat_quest_tx_v2', 'mh_beat_quest_tavern_v2', 'mh_beat_quest_tavern_tx_v2']);
const beatQuestResetSave = async () => {
  let ok = true;
  for (const k of BEAT_QUEST_RESET_KEYS) {
    try {
      if ((await storeSet(k, null)) === false) ok = false;
    } catch (_) {
      ok = false;
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) window.localStorage.removeItem(k);
    } catch (_) {}
  }
  return ok;
};
const BeatQuestResetDebug = () => {
  const [busy, setBusy] = React.useState(false);
  const run = async () => {
    if (busy) return;
    if (!window.confirm('ビートクエストのセーブ(隊・経験値・物語の進み・武器・熟練・ビートクエストの装備・案内の見た印・相棒など)を消します。ダンジョンの装備・ダンジョン・無限回廊・ランキングは消えません。よろしいですか？')) return;
    setBusy(true);
    const ok = await beatQuestResetSave();
    window.alert(ok ? 'ビートクエストのセーブを消しました。読み込み直します' : '一部を消せませんでした。読み込み直します');
    try {
      window.location.reload();
    } catch (_) {
      setBusy(false);
    }
  };
  return React.createElement("section", {
    "data-debug-beat-quest-reset": true,
    className: "mb-3 rounded-2xl border border-amber-400/50 bg-amber-950/25 p-3"
  }, React.createElement("h3", {
    className: "text-xs font-black text-amber-200"
  }, "ビートクエスト"), React.createElement("button", {
    type: "button",
    "data-debug-beat-quest-reset-go": true,
    disabled: busy,
    onClick: run,
    className: "mt-2 w-full min-h-[44px] rounded-xl border-2 border-amber-400/60 bg-amber-900/40 text-sm font-black text-amber-100"
  }, "ビートクエストのセーブを消す"));
};
const BEAT_QUEST_LOOK_ASK = (() => {
  let cur = null;
  const ls = new Set();
  return {
    get: () => cur,
    set: v => {
      cur = v;
      ls.forEach(fn => fn(cur));
    },
    subscribe: fn => {
      ls.add(fn);
      return () => ls.delete(fn);
    }
  };
})();
const beatQuestLookAsk = opts => BEAT_QUEST_LOOK_ASK.set(opts || null);
const beatQuestLookChunks = t => String(t || '').split('|').map((x, i) => React.createElement("span", {
  key: i,
  style: {
    display: 'inline-block'
  }
}, x));
const beatQuestLookAskStory = (sps, kind, done) => {
  const st = typeof BEAT_QUEST_STORE !== 'undefined' ? BEAT_QUEST_STORE.get() : null;
  const keys = (sps || []).filter(sp => st && st.party.members.some(m => beatQuestMemberKey(m) === sp));
  const next = i => {
    if (i >= keys.length) {
      done();
      return;
    }
    const nm = beatQuestMonName(keys[i]);
    beatQuestLookAsk({
      key: keys[i],
      steps: ['name', 'dye'],
      lead: kind === 'pick' ? `${nm}に、|名前を付けて|あげましょう` : `仲間になった${nm}にも、|名前を|付けますか？`,
      onDone: () => next(i + 1)
    });
  };
  next(0);
};
const beatQuestSetLook = (key, patch) => BEAT_QUEST_STORE.update(s => {
  if (!beatQuestKeyOk(key)) return null;
  const look = {
    ...(s.party && s.party.look || {})
  };
  const cur = {
    ...(look[key] || {})
  };
  if ('name' in patch) {
    const n = beatQuestLookName(patch.name);
    if (!n) return null;
    cur.name = n;
  }
  if ('colors' in patch) cur.colors = Array.isArray(patch.colors) ? patch.colors.slice(0, 8).map(c => typeof c === 'string' && c ? c : null) : [];
  look[key] = cur;
  return {
    party: beatQuestNormalizeParty({
      ...s.party,
      look
    })
  };
});
const BEAT_QUEST_LOOK_CSS = `
.mhbql,.mhbql-dye,[data-beat-quest-look-custom]{--bql-paper:#f6ecd5}
.mhbql,.mhbql-dye{--bql-way:#595a40 url(images/story-bg/bq_field_gate.jpg) center/cover}
.mhbql{position:fixed;inset:0;z-index:31500;container:look/size;display:flex;align-items:center;justify-content:center;padding:calc(var(--mh-sa-top,0px) + 10px) max(10px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 10px) max(10px,var(--mh-sa-left,0px));background:var(--bql-way);color:#342b1d}
.mhbql .box{width:min(372px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 15px;border:1px solid #674b2a;border-left:4px solid #86633b;background:var(--bql-paper);box-shadow:0 2px 0 #553c2d55,0 9px 22px #2a302830}
.mhbql .hd{align-self:stretch;display:flex;align-items:center;gap:6px}.mhbql .hd img{width:44px;height:44px;object-fit:contain;flex:none}.mhbql .hd p{margin:0;font-size:13px;font-weight:700;line-height:1.4}.mhbql .hd i{display:block;font:700 10px/1.4 sans-serif;color:#6a4b23}
.mhbql h2{align-self:stretch;margin:0;font:900 22px/1.4 serif;letter-spacing:.05em;text-align:center;border-top:1px solid #c6b08a;padding-top:5px}.mhbql .art{width:100%;height:clamp(76px,24cqh,184px);object-fit:contain}
.mhbql input{width:100%;min-height:48px;border:1px solid #92764e;border-bottom:2px solid #654c2f;border-radius:1px;background:#fff8e5;padding:7px;text-align:center;font:800 17px/1.4 sans-serif;color:#302619}
.mhbql input:focus-visible{outline:2px solid #594125;outline-offset:-3px}
.mhbql .cnt{align-self:flex-end;margin-top:-5px;font-size:11px;color:#5b4529;font-variant-numeric:tabular-nums}.mhbql .note{margin:0;font-size:12px;line-height:1.4;color:#52432d;text-align:center}
.mhbql .row,.mhbql-dye-ft{align-self:stretch;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:6px;flex:none}
.mhbql .mhbql-skip,.mhbql-dye-ft .mhbql-skip,.mhbql .mhg-plate,.mhbql-dye-ft .mhg-plate,[data-beat-quest-look-custom] .mhbql-custom-acts button{height:48px;min-height:48px;padding:1px 4px;min-width:0;border:10px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill/11px;border-radius:0;background:transparent;box-shadow:none;color:#fff9e6;text-shadow:0 1px #302619;font:bold 13px/1.35 sans-serif}
.mhbql .mhg-plate,.mhbql-dye-ft .mhg-plate,[data-beat-quest-look-custom] .mhbql-custom-acts button:last-child{border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill/14px}
.mhbql .mhg-plate:disabled{border-image:url('images/ui/beat-quest-battle/battle-btn-disabled.png') 24 fill/12px;color:#b5ad9a;opacity:1}.mhbql .mhg-plate::before,.mhbql-dye-ft .mhg-plate::before{display:none}
.mhbql .row button:focus-visible,.mhbql-dye-ft button:focus-visible,.mhbql-dye [data-dye-sheet] button:focus-visible,[data-beat-quest-look-custom] button:focus-visible{outline:2px solid #373c6a;outline-offset:-3px}
.mhbql .row .mhg-plate:focus-visible,.mhbql-dye-ft .mhg-plate:focus-visible,.mhbql-dye [data-dye-alpha-step]:focus-visible,[data-beat-quest-look-custom] [data-custom-color-step]:focus-visible,[data-beat-quest-look-custom] .mhbql-custom-acts button:last-child:focus-visible{outline-color:#ffdfa4}
.mhbql .row button:active:not(:disabled),.mhbql-dye-ft button:active:not(:disabled),[data-beat-quest-look-custom] .mhbql-custom-acts button:active:not(:disabled){transform:translateY(1px)}
.mhbql-dye [data-dye-sheet]{container:dye/size;background:var(--bql-way);padding:max(9px,var(--mh-sa-top,0px)) max(9px,var(--mh-sa-right,0px)) max(9px,var(--mh-sa-bottom,0px)) max(9px,var(--mh-sa-left,0px))!important;color:#392c1c}
.mhbql-dye [data-dye-sheet]>div{width:min(100%,520px);max-width:none;gap:6px;min-width:0}
.mhbql-dye [data-dye-sheet]>div>div:first-child{padding:5px 10px;border:1px solid #765632;border-left:4px solid #86633b;background:var(--bql-paper)}
.mhbql-dye [data-dye-sheet]>div>div:nth-child(2)>div:nth-child(2){background:var(--bql-paper);border:1px solid #9a7d56}
.mhbql-dye [data-dye-sheet]>div>div:nth-child(2)>div:first-child{height:42%}
.mhbql-dye-ft{padding:6px;border:1px solid #9a7d56;border-left:4px solid #86633b;background:var(--bql-paper)}
.mhbql-dye h3{color:#332817;font:900 19px/1.4 serif}
.mhbql-dye [data-dye-stage]{border:0;border-radius:0;background:none;box-shadow:none}
.mhbql-dye [data-dye-tabs]{gap:0;border-bottom:1px solid #9e845b}.mhbql-dye [role=tab]{min-height:44px;border:0;border-radius:0;background:transparent;color:#58412b}.mhbql-dye [aria-selected=true]{background:#d7dec9;color:#253729;box-shadow:inset 0 -3px #47634a}
.mhbql-dye .mh-scroll{overscroll-behavior:contain;scrollbar-color:#947957 #f1e5ca}.mhbql-dye .mh-scroll .space-y-2>div{color:#3d301e;border:0;background:transparent;border-radius:0;padding:2px 6px}
.mhbql-dye .mh-scroll .space-y-2>div>div:first-child,.mhbql-dye .mh-scroll .flex>span{font-size:11px;color:#493620}
.mhbql-dye .grid-cols-5{gap:2px 4px}.mhbql-dye .grid-cols-5>button{min-height:48px;background:transparent;color:#342b20;border:1px solid transparent;border-bottom-color:#cfba96;border-radius:0;box-shadow:none}.mhbql-dye .grid-cols-5>button[class~="ring-2"]{border-color:#3b5b3e;background-color:#dce5d1;outline:1px solid #3b5b3e;outline-offset:-2px}.mhbql-dye .grid-cols-5>button>span:last-child{font-size:11px}
.mhbql-dye input[type=range]{accent-color:#705331}.mhbql-dye [data-dye-alpha-step],[data-beat-quest-look-custom] [data-custom-color-step]{min-height:44px;color:#fff8e3;background:#5c4832;border:1px solid #947b58;border-radius:3px}
.mhbql-dye-lead{display:flex;align-items:center;gap:3px;padding:2px 6px;background:var(--bql-paper);border-bottom:1px solid #9a7d56;color:#38301f;font-size:12px;line-height:1.35}.mhbql-dye-lead img{width:32px;height:32px;object-fit:contain}
[data-beat-quest-look-custom] .mhbql-custom-sheet{background:var(--bql-paper);border:1px solid #765632;border-left:4px solid #86633b;color:#312718;border-radius:0}
[data-beat-quest-look-custom] .mhbql-custom-sheet h3,[data-beat-quest-look-custom] [data-custom-color-numbers] b,[data-beat-quest-look-custom] [data-custom-color-numbers] small,[data-beat-quest-look-custom] [data-custom-color-steppers] span{color:#33271b}
[data-beat-quest-look-custom] [data-custom-color-numbers]{border-color:#9e835b;background:#eee1c5;border-radius:0}[data-beat-quest-look-custom] [data-custom-color-numbers] small{font-size:10px}
@container look (min-aspect-ratio:6/5){
.mhbql .box{width:min(690px,100%);display:grid;grid-template-columns:minmax(90px,.7fr) minmax(0,1.25fr);gap:4px 12px;align-items:center}
.mhbql .box>*{grid-column:2}.mhbql .box>.art{grid-column:1;grid-row:1 / span 7;height:clamp(80px,42cqh,176px);align-self:center}
}
@container dye (max-height:650px) and (max-aspect-ratio:119/100){
.mhbql-dye [data-dye-sheet]>div>div:nth-child(2)>div:first-child{height:39%}
}
@container dye (min-aspect-ratio:6/5){
.mhbql-dye [data-dye-sheet]>div{width:min(100%,850px)}.mhbql-dye [data-dye-sheet]>div>div:nth-child(2){flex-direction:row}
.mhbql-dye [data-dye-sheet]>div>div:nth-child(2)>div:first-child{height:100%;width:42%}.mhbql-dye-ft{width:min(58%,470px);align-self:end}
}
[data-beat-quest-look-custom]{container:custom/size}
@container custom (max-aspect-ratio:119/100){
[data-beat-quest-look-custom] .mhbql-custom-sheet>.flex-col>.aspect-square{width:min(100%,192px,29cqh)!important}
}
@container custom (min-aspect-ratio:6/5){
[data-beat-quest-look-custom] .mhbql-custom-sheet{width:min(658px,100%);max-width:none;padding:8px 12px}
.mhbql-custom-sheet>.flex-col{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,5fr);grid-template-rows:auto 1fr auto;align-items:center;gap:4px 12px}
.mhbql-custom-sheet>.flex-col>.aspect-square{grid-area:1/1/3/2;width:min(100%,38cqh)!important}
.mhbql-custom-sheet>.flex-col>.h-6{grid-area:3/1/4/2}
.mhbql-custom-sheet [data-custom-color-numbers]{grid-area:1/2/2/3}
.mhbql-custom-sheet [data-custom-color-steppers]{grid-area:2/2/4/3}
}
`;
const BeatQuestLookHost = () => {
  const [opts, setOpts] = React.useState(() => BEAT_QUEST_LOOK_ASK.get());
  React.useEffect(() => BEAT_QUEST_LOOK_ASK.subscribe(v => setOpts(v)), []);
  if (!opts) return null;
  return React.createElement(BeatQuestLookFlow, {
    key: `${opts.key}|${opts.steps.join()}`,
    opts: opts,
    onEnd: () => {
      BEAT_QUEST_LOOK_ASK.set(null);
      if (typeof opts.onDone === 'function') opts.onDone();
    }
  });
};
const BeatQuestLookFlow = ({
  opts,
  onEnd
}) => {
  const st = useBeatQuestStore();
  const m = st.party.members.find(x => beatQuestMemberKey(x) === opts.key) || {
    sp: opts.key
  };
  const base = beatQuestMonName(m.sp),
    now = m.name || base;
  const [i, setI] = React.useState(0);
  const step = opts.steps[i];
  const [name, setName] = React.useState(now);
  const [colors, setColors] = React.useState(() => Array.isArray(m.colors) ? [...m.colors] : []);
  const [custom, setCustom] = React.useState(null);
  const next = () => {
    if (i + 1 < opts.steps.length) setI(i + 1);else onEnd();
  };
  const saveName = () => {
    const n = beatQuestLookName(name);
    if (n && n !== now) void beatQuestSetLook(opts.key, {
      name: n
    });
    next();
  };
  const saveDye = () => {
    void beatQuestSetLook(opts.key, {
      colors
    });
    next();
  };
  const skipStep = step !== 'name' && (step !== 'dye' || typeof DyeTabbedSheet !== 'function');
  React.useEffect(() => {
    if (skipStep) next();
  }, [skipStep, i]);
  const src = (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[m.sp] || {}).imgUrl || '';
  const lead = opts.lead ? React.createElement("div", {
    className: "hd"
  }, React.createElement("img", {
    src: "images/story-guests/takt_face.png",
    alt: "",
    draggable: false
  }), React.createElement("p", null, React.createElement("i", null, "タクト"), beatQuestLookChunks(opts.lead))) : null;
  if (step === 'name') {
    return React.createElement("div", {
      "data-beat-quest-look": "name",
      className: "mhbql",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "名前を付ける"
    }, React.createElement("style", null, BEAT_QUEST_LOOK_CSS), React.createElement("div", {
      className: "box"
    }, lead, React.createElement("h2", null, "名前を付ける"), React.createElement(BeatQuestBody, {
      m: m,
      size: 300,
      className: "art"
    }), React.createElement("input", {
      "data-beat-quest-look-name": true,
      type: "text",
      value: name,
      maxLength: BEAT_QUEST_NAME_MAX,
      "aria-label": "名前",
      placeholder: base,
      onChange: e => setName(e.target.value.slice(0, BEAT_QUEST_NAME_MAX)),
      onKeyDown: e => {
        if (e.key === 'Enter') saveName();
      }
    }), React.createElement("span", {
      className: "cnt"
    }, String(name || '').length, " / ", BEAT_QUEST_NAME_MAX, "文字"), opts.lead ? React.createElement("p", {
      className: "note"
    }, beatQuestLookChunks('あとから|装備の画面でも|変えられます')) : null, React.createElement("div", {
      className: "row"
    }, React.createElement("button", {
      type: "button",
      "data-beat-quest-look-skip": true,
      className: "mhbql-skip",
      onClick: next
    }, opts.lead ? '今は付けない' : 'やめる'), React.createElement(PlateButton, {
      "data-beat-quest-look-ok": true,
      disabled: !beatQuestLookName(name),
      onClick: saveName
    }, "この名前にする"))));
  }
  if (skipStep) return null;
  const nm = beatQuestLookName(name) || now;
  return React.createElement(React.Fragment, null, React.createElement("style", null, BEAT_QUEST_LOOK_CSS), React.createElement("div", {
    className: "mhbql-dye"
  }, React.createElement(DyeTabbedSheet, {
    plainTitle: true,
    baseId: m.sp,
    src: src,
    name: nm,
    colors: colors,
    title: `${nm}を染める`,
    "aria-label": `${nm}を染める`,
    onChange: (idx, c) => setColors(prev => {
      const n = [...prev];
      n[idx] = c;
      return n;
    }),
    onCustom: idx => {
      const p = typeof _parseCustomColorId === 'function' ? _parseCustomColorId(colors[idx]) : null;
      setCustom({
        idx,
        h: p && p.h != null ? p.h : 210,
        s: p && p.s != null ? p.s : 0.7,
        v: p && p.v != null ? p.v : 0.7
      });
    },
    note: opts.lead ? React.createElement("div", {
      className: "mhbql-dye-lead"
    }, React.createElement("img", {
      src: "images/story-guests/takt_face.png",
      alt: "",
      draggable: false
    }), React.createElement("span", null, "色も好きに染められます(あとからでも変えられます)")) : null,
    footer: React.createElement("div", {
      "data-beat-quest-look": "dye",
      className: "mhbql-dye-ft"
    }, React.createElement("button", {
      type: "button",
      "data-beat-quest-look-skip": true,
      className: "mhbql-skip",
      onClick: next
    }, opts.lead ? '今は染めない' : 'やめる'), React.createElement(PlateButton, {
      "data-beat-quest-look-ok": true,
      onClick: saveDye
    }, "この色にする"))
  })), custom && typeof CustomColorPicker === 'function' ? React.createElement("div", {
    "data-beat-quest-look-custom": true,
    className: "fixed inset-0 flex items-center justify-center p-4",
    style: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.94)',
      zIndex: 32000
    }
  }, React.createElement("div", {
    className: "mhbql-custom-sheet p-4 w-full max-w-xs max-h-full overflow-y-auto mh-scroll flex flex-col gap-2"
  }, React.createElement("h3", {
    className: "text-sm font-black text-white"
  }, "カスタムカラー"), React.createElement(CustomColorPicker, {
    h: custom.h,
    s: custom.s,
    v: custom.v,
    onChange: (h, s, v) => setCustom(p => p ? {
      ...p,
      h,
      s,
      v
    } : p)
  }), React.createElement("div", {
    className: "mhbql-custom-acts flex gap-2 mt-1 shrink-0"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setCustom(null),
    className: "flex-1 bg-slate-800 text-slate-400 py-3 rounded-xl font-black text-xs"
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    onClick: () => {
      setColors(prev => {
        const n = [...prev];
        n[custom.idx] = withColorAlpha(_encodeCustomColorId(custom.h, custom.s, custom.v), colorAlphaOf(prev[custom.idx]));
        return n;
      });
      setCustom(null);
    },
    className: "flex-1 py-3 rounded-xl font-black text-xs bg-fuchsia-600 text-white active:scale-95"
  }, "この色に決定")))) : null);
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
const JA_WRAP_NO_BREAK = [/\d{1,4}\/\d{1,2}(?:\/\d{1,2})?(?:[(（][月火水木金土日](?:・祝)?[)）])?/g, /\d{1,2}:\d{2}/g, /聖夜の名探偵|名探偵|エンドヒストリー|綴じた結末|ほかの探偵たち|しおりから|手がかり帳|鐘が鳴る夜/g, /黒いサンタ|聖夜のロンド|十三番目の鐘|十二の鐘|招待状|ワトソンくん|ペンション・シュプール|クリスマス会|呪いのセーブデータ|モンヒロ事件簿|名前、どこにも/g, /—{2,}|―{2,}|…{2,}/g];
const JA_WRAP_NAME_KEEP = /ペンション・シュプール|呪いのセーブデータ|聖夜の名探偵|名前、どこにも/;
const JA_WRAP_NAME_SPLIT = /(ペンション・シュプール|呪いのセーブデータ|聖夜の名探偵|名前、どこにも)/;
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
