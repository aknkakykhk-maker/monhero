const BEAT_QUEST_RELEASE = false;
const BEAT_QUEST_TRIAL_NO_GEAR = true;
const BEAT_QUEST_LOGO_ART = 'images/ui/beat-quest-logo.webp';
const BEAT_QUEST_PARTY_KEY = 'mh_beat_quest_party_v1';
const BEAT_QUEST_BEST_KEY = 'mh_beat_quest_best_v1';
const BEAT_QUEST_SLOTS = 3;
const BEAT_QUEST_ELEMENTS = Object.freeze({
  fire: Object.freeze({
    id: 'fire',
    label: '火',
    color: '#f87171'
  }),
  water: Object.freeze({
    id: 'water',
    label: '水',
    color: '#60a5fa'
  }),
  wind: Object.freeze({
    id: 'wind',
    label: '風',
    color: '#4ade80'
  }),
  earth: Object.freeze({
    id: 'earth',
    label: '土',
    color: '#facc15'
  }),
  light: Object.freeze({
    id: 'light',
    label: '光',
    color: '#fde68a'
  }),
  dark: Object.freeze({
    id: 'dark',
    label: '闇',
    color: '#a855f7'
  })
});
const BEAT_QUEST_ELEMENT_ORDER = Object.freeze(['fire', 'water', 'wind', 'earth', 'light', 'dark']);
const BEAT_QUEST_WEAK_MUL = 1.3;
const BEAT_QUEST_EL_MARK = Object.freeze({
  fire: Object.freeze({
    color: '#ef4444',
    d: 'M12 2.5c.6 3.6 3.2 5.2 4.6 7.6 1.9 3.2.6 9.4-4.6 9.4S5.5 13.3 7.4 10c.8-1.4 1.6-2.2 1.8-4 1.3 1 1.7 2.4 1.7 3.8C12.6 8 12.9 5.6 12 2.5z'
  }),
  water: Object.freeze({
    color: '#3b82f6',
    d: 'M12 2.5S5.5 10 5.5 14.6a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z'
  }),
  wind: Object.freeze({
    color: '#22c55e',
    stroke: 'M3.5 9h10.5a3.2 3.2 0 1 0-3.2-3.2M3.5 13.5h14a3.2 3.2 0 1 1-3.2 3.2M3.5 18h6'
  }),
  earth: Object.freeze({
    color: '#b7791f',
    d: 'M2.5 19.5 6.5 9l4.5-4 4 3 2 3.5 4.5 8z'
  }),
  light: Object.freeze({
    color: '#fde68a',
    d: 'M12 1.5c.9 5.6 3.6 8.6 9.5 10.5-5.9 1.9-8.6 4.9-9.5 10.5-.9-5.6-3.6-8.6-9.5-10.5 5.9-1.9 8.6-4.9 9.5-10.5z'
  }),
  dark: Object.freeze({
    color: '#a855f7',
    d: 'M15.5 2.8A9.5 9.5 0 1 0 21.2 16 7.6 7.6 0 0 1 15.5 2.8z'
  })
});
const BEAT_QUEST_SKILL_KINDS = Object.freeze({
  blast: Object.freeze({
    id: 'blast',
    note: '大きな一撃'
  }),
  heal: Object.freeze({
    id: 'heal',
    note: '体力を戻す'
  }),
  stall: Object.freeze({
    id: 'stall',
    note: '次の攻撃を止める'
  })
});
const BEAT_QUEST_SPECIES = Object.freeze({
  Mocchi: Object.freeze({
    id: 'Mocchi',
    el: 'fire',
    atk: 14,
    hp: 110,
    spd: 52,
    skill: 'blast',
    skillName: 'モッチ砲'
  }),
  Tiger: Object.freeze({
    id: 'Tiger',
    el: 'water',
    atk: 16,
    hp: 90,
    spd: 58,
    skill: 'blast',
    skillName: '雷撃'
  }),
  Pixie: Object.freeze({
    id: 'Pixie',
    el: 'fire',
    atk: 12,
    hp: 80,
    spd: 60,
    skill: 'heal',
    skillName: 'いやしの風'
  }),
  Golem: Object.freeze({
    id: 'Golem',
    el: 'earth',
    atk: 18,
    hp: 140,
    spd: 42,
    skill: 'blast',
    skillName: '合掌'
  }),
  Suezo: Object.freeze({
    id: 'Suezo',
    el: 'wind',
    atk: 13,
    hp: 85,
    spd: 54,
    skill: 'stall',
    skillName: 'にらみ'
  }),
  Ham: Object.freeze({
    id: 'Ham',
    el: 'earth',
    atk: 12,
    hp: 95,
    spd: 50,
    skill: 'heal',
    skillName: 'ひと休み'
  }),
  Pandora: Object.freeze({
    id: 'Pandora',
    el: 'light',
    atk: 16,
    hp: 90,
    spd: 56,
    skill: 'blast',
    skillName: '堕天のデュエット'
  }),
  Jack: Object.freeze({
    id: 'Jack',
    el: 'fire',
    atk: 17,
    hp: 120,
    spd: 48,
    skill: 'blast',
    skillName: 'パンプキングルーヴ'
  }),
  Kyubi: Object.freeze({
    id: 'Kyubi',
    el: 'light',
    atk: 14,
    hp: 80,
    spd: 56,
    skill: 'stall',
    skillName: 'ゆうわく'
  }),
  Eiki: Object.freeze({
    id: 'Eiki',
    el: 'fire',
    atk: 16,
    hp: 80,
    spd: 60,
    skill: 'blast',
    skillName: '華影緋閃'
  }),
  Ark: Object.freeze({
    id: 'Ark',
    el: 'water',
    atk: 12,
    hp: 95,
    spd: 52,
    skill: 'heal',
    skillName: '聖光よ奇跡を灯せ'
  }),
  Dreamy: Object.freeze({
    id: 'Dreamy',
    el: 'light',
    atk: 17,
    hp: 105,
    spd: 50,
    skill: 'blast',
    skillName: 'おもちゃの爆弾'
  }),
  Mitarashi: Object.freeze({
    id: 'Mitarashi',
    el: 'fire',
    atk: 13,
    hp: 100,
    spd: 48,
    skill: 'stall',
    skillName: '火の粉吹雪'
  }),
  MelWhip: Object.freeze({
    id: 'MelWhip',
    el: 'wind',
    atk: 11,
    hp: 120,
    spd: 46,
    skill: 'heal',
    skillName: 'ライスシャワー'
  }),
  Undine: Object.freeze({
    id: 'Undine',
    el: 'water',
    atk: 13,
    hp: 80,
    spd: 60,
    skill: 'stall',
    skillName: 'アイスコフィン'
  }),
  Orihime: Object.freeze({
    id: 'Orihime',
    el: 'light',
    atk: 12,
    hp: 90,
    spd: 55,
    skill: 'heal',
    skillName: '織姫のくちづけ'
  }),
  Illumine: Object.freeze({
    id: 'Illumine',
    el: 'dark',
    atk: 17,
    hp: 85,
    spd: 54,
    skill: 'blast',
    skillName: 'エーテルアイス'
  }),
  Snegurochka: Object.freeze({
    id: 'Snegurochka',
    el: 'water',
    atk: 15,
    hp: 85,
    spd: 57,
    skill: 'blast',
    skillName: 'クリスタルアロー'
  }),
  Oboro: Object.freeze({
    id: 'Oboro',
    el: 'water',
    atk: 11,
    hp: 125,
    spd: 45,
    skill: 'heal',
    skillName: '恵みの雨'
  }),
  Mia: Object.freeze({
    id: 'Mia',
    el: 'wind',
    atk: 15,
    hp: 80,
    spd: 59,
    skill: 'blast',
    skillName: 'ボイスバン'
  }),
  Zan: Object.freeze({
    id: 'Zan',
    el: 'dark',
    atk: 18,
    hp: 80,
    spd: 52,
    skill: 'blast',
    skillName: 'リバースレイド'
  }),
  Ghost: Object.freeze({
    id: 'Ghost',
    el: 'wind',
    atk: 13,
    hp: 90,
    spd: 52,
    skill: 'stall',
    skillName: 'びっくりドクロ'
  }),
  Iblis: Object.freeze({
    id: 'Iblis',
    el: 'dark',
    atk: 15,
    hp: 110,
    spd: 49,
    skill: 'blast',
    skillName: '裁きの光よ下れ'
  }),
  Monol: Object.freeze({
    id: 'Monol',
    el: 'earth',
    atk: 11,
    hp: 140,
    spd: 40,
    skill: 'stall',
    skillName: '超おんぱ'
  }),
  Yggdrasil: Object.freeze({
    id: 'Yggdrasil',
    el: 'wind',
    atk: 11,
    hp: 130,
    spd: 44,
    skill: 'heal',
    skillName: 'コスモフルーツ'
  }),
  KenshiMocchi: Object.freeze({
    id: 'KenshiMocchi',
    el: 'dark',
    atk: 16,
    hp: 95,
    spd: 53,
    skill: 'blast',
    skillName: 'ソニック・リープ'
  }),
  Plant: Object.freeze({
    id: 'Plant',
    el: 'earth',
    atk: 16,
    hp: 110,
    spd: 46,
    skill: 'blast',
    skillName: '種マシンガン'
  }),
  Yaobikuni: Object.freeze({
    id: 'Yaobikuni',
    el: 'earth',
    atk: 12,
    hp: 100,
    spd: 50,
    skill: 'stall',
    skillName: 'アクアドーム'
  }),
  Spooky: Object.freeze({
    id: 'Spooky',
    el: 'earth',
    atk: 16,
    hp: 100,
    spd: 54,
    skill: 'blast',
    skillName: 'スリーセブン'
  }),
  Melody: Object.freeze({
    id: 'Melody',
    el: 'light',
    atk: 12,
    hp: 115,
    spd: 48,
    skill: 'heal',
    skillName: 'ピアノワルツ'
  }),
  Kuromy: Object.freeze({
    id: 'Kuromy',
    el: 'dark',
    atk: 17,
    hp: 110,
    spd: 49,
    skill: 'blast',
    skillName: 'ドクロボム'
  })
});
const BEAT_QUEST_SPECIES_IDS = Object.freeze(Object.keys(BEAT_QUEST_SPECIES));
const BEAT_QUEST_DEFAULT_PARTY = Object.freeze(['Mocchi', 'Tiger', 'Pixie']);
const BEAT_QUEST_ELEMENT_IDS = Object.freeze(['fire', 'water', 'wind', 'earth']);
const beatQuestSpeciesOf = id => {
  if (typeof id !== 'string') return null;
  if (BEAT_QUEST_SPECIES[id]) return BEAT_QUEST_SPECIES[id];
  const base = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[id] : null;
  if (!base || base.debugOnly) return null;
  let h = 0;
  for (const c of id) h = h * 31 + c.charCodeAt(0) >>> 0;
  const atk = Math.max(11, Math.min(18, Math.round(8 + (Number(base.baseAtk) || 140) / 18)));
  const hp = Math.max(80, Math.min(140, Math.round(50 + (Number(base.baseHp) || 500) / 10)));
  const spd = Math.max(40, Math.min(60, Math.round(28 + (Number(base.baseGuts) || 120) / 5)));
  const skill = (Number(base.baseHp) || 0) >= 700 ? 'heal' : (Number(base.baseGuts) || 0) >= 160 ? 'stall' : 'blast';
  const skillName = base.unique && typeof base.unique.name === 'string' ? base.unique.name.slice(0, 10) : '必殺';
  return Object.freeze({
    id,
    el: BEAT_QUEST_ELEMENT_IDS[h % 4],
    atk,
    hp,
    spd,
    skill,
    skillName
  });
};
const BEAT_QUEST_FROM_RE = /^[\w:.-]{1,64}$/;
const beatQuestMemberKey = m => m && m.from ? `m:${m.from}` : m && m.sp || '';
const beatQuestKeyOk = k => typeof k === 'string' && (!!BEAT_QUEST_SPECIES[k] || /^m:/.test(k) && BEAT_QUEST_FROM_RE.test(k.slice(2)));
const BEAT_QUEST_BOSSES = Object.freeze([Object.freeze({
  id: 'lamia',
  name: 'ラミア',
  songId: 'lamia',
  img: 'images/enemies/lamia.png',
  weak: 'fire',
  atk: 0.07
}), Object.freeze({
  id: 'durahan',
  name: 'デュラハン',
  songId: 'grievous_lady',
  img: 'images/enemies/durahan.png',
  weak: 'water',
  atk: 0.08
}), Object.freeze({
  id: 'naga',
  name: 'ナーガ',
  songId: 'sheriruth',
  img: 'images/enemies/naga.png',
  weak: 'earth',
  atk: 0.08
})]);
const BEAT_QUEST_BOSS_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_BOSSES.map(b => [b.id, b])));
const BEAT_QUEST_DIFFS = Object.freeze(['NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL']);
const beatQuestWeekKey = (nowMs = Date.now()) => {
  if (typeof rhythmDungeonWeekKey === 'function') return rhythmDungeonWeekKey(nowMs);
  const d = new Date(Number(nowMs) + 9 * 3600000 - 4 * 3600000);
  const day = (d.getUTCDay() + 6) % 7;
  const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return m.toISOString().slice(0, 10);
};
const beatQuestWeeklyBoss = (week = beatQuestWeekKey()) => {
  let h = 0;
  for (const c of String(week)) h = h * 31 + c.charCodeAt(0) >>> 0;
  return BEAT_QUEST_BOSSES[h % BEAT_QUEST_BOSSES.length];
};
const BEAT_QUEST_AWAKE = Object.freeze({
  caps: Object.freeze([50, 60, 70]),
  cost: Object.freeze([Object.freeze({
    soul: 3,
    keeper: 1
  }), Object.freeze({
    soul: 6,
    keeper: 2
  })])
});
const BEAT_QUEST_AWAKE_MAX = BEAT_QUEST_AWAKE.caps.length - 1;
const beatQuestAwakeNum = v => Number.isFinite(Number(v)) ? Math.max(0, Math.min(BEAT_QUEST_AWAKE_MAX, Math.floor(Number(v)))) : 0;
const beatQuestLevelCap = aw => BEAT_QUEST_AWAKE.caps[beatQuestAwakeNum(aw)];
const BEAT_QUEST_LEVEL_MAX = beatQuestLevelCap(0);
const beatQuestExpToNext = lv => Math.round(40 + 18 * Math.pow(Math.max(1, lv), 1.35));
const beatQuestLevelOf = (exp, aw = 0) => {
  const cap = beatQuestLevelCap(aw);
  let lv = 1,
    need = beatQuestExpToNext(1),
    left = Math.max(0, Math.floor(Number(exp) || 0));
  while (lv < cap && left >= need) {
    left -= need;
    lv += 1;
    need = beatQuestExpToNext(lv);
  }
  return {
    lv,
    into: left,
    need: lv >= cap ? 0 : need,
    cap
  };
};
const beatQuestStatAt = (base, lv) => Math.round(base * (1 + 0.04 * (Math.max(1, lv) - 1)));
const beatQuestSpeedAt = (base, lv) => Math.round((Number.isFinite(base) ? base : 50) + (Math.max(1, lv) - 1));
const beatQuestNormalizeParty = raw => {
  const list = raw && Array.isArray(raw.members) ? raw.members : [];
  const members = Array.from({
    length: BEAT_QUEST_SLOTS
  }, (_, i) => {
    const m = list[i] && typeof list[i] === 'object' ? list[i] : null;
    const from = m && typeof m.from === 'string' && BEAT_QUEST_FROM_RE.test(m.from) ? m.from : '';
    const okSp = m && (BEAT_QUEST_SPECIES[m.sp] || from && beatQuestSpeciesOf(m.sp));
    const sp = okSp ? m.sp : BEAT_QUEST_DEFAULT_PARTY[i];
    const exp = okSp && Number.isFinite(Number(m.exp)) ? Math.max(0, Math.floor(Number(m.exp))) : 0;
    const name = okSp && typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 12) : '';
    const colors = okSp && from && Array.isArray(m.colors) ? m.colors.slice(0, 8).map(c => typeof c === 'string' && c.length <= 32 ? c : null) : [];
    return {
      sp,
      exp,
      ...(okSp && from ? {
        from
      } : {}),
      ...(name ? {
        name
      } : {}),
      ...(colors.some(c => c !== null) ? {
        colors
      } : {})
    };
  });
  const awake = {};
  if (raw && raw.awake && typeof raw.awake === 'object') for (const [k, x] of Object.entries(raw.awake)) {
    const v = beatQuestAwakeNum(x);
    if (beatQuestKeyOk(k) && v > 0) awake[k] = v;
  }
  members.forEach(m => {
    const v = awake[beatQuestMemberKey(m)];
    if (v) m.aw = v;
  });
  const bank = {};
  if (raw && raw.bank && typeof raw.bank === 'object') for (const [k, x] of Object.entries(raw.bank)) {
    const v = Number(x);
    if (beatQuestKeyOk(k) && Number.isFinite(v) && v > 0) bank[k] = Math.floor(v);
  }
  const techs = {};
  if (raw && raw.techs && typeof raw.techs === 'object') for (const [k, x] of Object.entries(raw.techs)) {
    if (!beatQuestKeyOk(k)) continue;
    const list = Array.isArray(x) ? [...new Set(x.filter(y => typeof y === 'string' && y.length > 0 && (y.length <= 24 || typeof BEAT_QUEST_WEAPON_TECH_RE !== 'undefined' && BEAT_QUEST_WEAPON_TECH_RE.test(y))))].slice(0, 4) : [];
    if (list.length) techs[k] = list;
  }
  return {
    members,
    bank,
    ...(Object.keys(techs).length ? {
      techs
    } : {}),
    ...(Object.keys(awake).length ? {
      awake
    } : {})
  };
};
const beatQuestAwakeOf = (party, key) => beatQuestAwakeNum(party && party.awake && party.awake[key]);
const beatQuestAwakenCheck = (party, mats, key) => {
  const aw = beatQuestAwakeOf(party, key);
  const m = party && Array.isArray(party.members) ? party.members.find(x => beatQuestMemberKey(x) === key) : null;
  const exp = m ? m.exp : party && party.bank && party.bank[key] || 0;
  const {
    lv,
    cap
  } = beatQuestLevelOf(exp, aw);
  const cost = aw >= BEAT_QUEST_AWAKE_MAX ? null : BEAT_QUEST_AWAKE.cost[aw];
  const have = k => mats && Number.isFinite(mats[k]) ? mats[k] : 0;
  const why = !beatQuestKeyOk(key) ? 'key' : !cost ? 'max' : lv < cap ? 'lv' : have('soul') < cost.soul || have('keeper') < cost.keeper ? 'mats' : '';
  return {
    ok: !why,
    why,
    aw,
    cost,
    lv,
    cap
  };
};
const beatQuestAwaken = (party, mats, key) => {
  const c = beatQuestAwakenCheck(party, mats, key);
  if (!c.ok) return null;
  const awake = {
    ...(party.awake || {}),
    [key]: c.aw + 1
  };
  return {
    party: beatQuestNormalizeParty({
      ...party,
      awake
    }),
    mats: {
      ...mats,
      soul: mats.soul - c.cost.soul,
      keeper: mats.keeper - c.cost.keeper
    },
    aw: c.aw + 1
  };
};
const beatQuestNormalizeBest = (raw, week = beatQuestWeekKey()) => {
  const ok = raw && typeof raw === 'object' && raw.week === week;
  const n = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0;
  return {
    week,
    bossId: ok && BEAT_QUEST_BOSS_BY_ID[raw.bossId] ? raw.bossId : beatQuestWeeklyBoss(week).id,
    best: ok ? n(raw.best) : 0,
    wins: ok ? n(raw.wins) : 0,
    plays: ok ? n(raw.plays) : 0
  };
};
const beatQuestMemberStats = m => {
  const sp = beatQuestSpeciesOf(m && m.sp) || BEAT_QUEST_SPECIES.Mocchi;
  const lv = beatQuestLevelOf(m && m.exp, m && m.aw).lv;
  return {
    sp: sp.id,
    el: sp.el,
    lv,
    atk: beatQuestStatAt(sp.atk, lv),
    hp: beatQuestStatAt(sp.hp, lv),
    spd: beatQuestSpeedAt(sp.spd, lv),
    skill: sp.skill,
    skillName: sp.skillName
  };
};
const BEAT_QUEST_GUARD_FIRST_MS = 15000;
const BEAT_QUEST_GUARD_EVERY_MS = 22000;
const BEAT_QUEST_GUARD_EVERY_RAGE_MS = 15000;
const BEAT_QUEST_GUARD_LEN_MS = 3600;
const BEAT_QUEST_WARN_MS = 2600;
const BEAT_QUEST_RAGE_AT = 0.62;
const beatQuestComboMul = combo => 1 + Math.min(Math.max(0, combo), 60) / 40;
const BEAT_QUEST_JUDGE_MUL = Object.freeze({
  MARVELOUS: 1.1,
  EXCELLENT: 1,
  GREAT: 0.7,
  GOOD: 0.3,
  BAD: 0,
  MISS: 0
});
const beatQuestJudgeHit = j => j === 'MARVELOUS' || j === 'EXCELLENT' || j === 'GREAT' || j === 'GOOD';
const beatQuestSlotOfNote = (note, laneCount = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6) => {
  if (!note) return 1;
  const sub = Number.isFinite(Number(note.subLane)) ? Number(note.subLane) : Number(note.lane) * 2;
  const w = Number(note.subLaneWidth) > 0 ? Number(note.subLaneWidth) : 2;
  const center = (sub + w / 2) / 2;
  return Math.max(0, Math.min(BEAT_QUEST_SLOTS - 1, Math.floor(center / (laneCount / BEAT_QUEST_SLOTS))));
};
const beatQuestGuardWindows = (times, endMs) => {
  const out = [];
  if (!times.length) return out;
  const first = times[0],
    rageAt = first + (endMs - first) * BEAT_QUEST_RAGE_AT;
  let t = first + BEAT_QUEST_GUARD_FIRST_MS;
  while (t < endMs - 4000) {
    const k = times.findIndex(x => x >= t);
    if (k < 0) break;
    const a = times[k],
      b = a + BEAT_QUEST_GUARD_LEN_MS;
    const count = times.filter(x => x >= a && x < b).length;
    if (count >= 3) out.push({
      a,
      b,
      count
    });
    t = a + (a >= rageAt ? BEAT_QUEST_GUARD_EVERY_RAGE_MS : BEAT_QUEST_GUARD_EVERY_MS);
  }
  return out;
};
const beatQuestBattleConfig = ({
  party,
  boss,
  chart,
  difficultyId
}) => {
  const notes = chart && Array.isArray(chart.notes) ? chart.notes : [];
  const times = notes.map(n => Number(n.timeMs)).filter(Number.isFinite).sort((a, b) => a - b);
  const endMs = times.length ? Math.max(...notes.map(n => Number(n.endTimeMs) || Number(n.timeMs) || 0)) : 0;
  const members = party.members.map(beatQuestMemberStats);
  const partyMax = members.reduce((s, m) => s + m.hp, 0);
  const avgAtk = members.reduce((s, m) => s + m.atk, 0) / members.length;
  const bossMax = Math.max(1000, Math.round(times.length * avgAtk * 2.2));
  const guards = beatQuestGuardWindows(times, endMs);
  const rageAt = times.length ? times[0] + (endMs - times[0]) * BEAT_QUEST_RAGE_AT : 0;
  return {
    v: 1,
    bossId: boss.id,
    difficultyId,
    members,
    partyMax,
    bossMax,
    guards,
    rageAt,
    bossHit: Math.max(1, Math.round(partyMax * boss.atk)),
    chipHit: Math.max(1, Math.round(partyMax * boss.atk * 0.2)),
    noteCount: times.length
  };
};
const beatQuestLiveStart = cfg => ({
  bossHp: cfg.bossMax,
  partyHp: cfg.partyMax,
  combo: 0,
  maxCombo: 0,
  dealt: 0,
  guarded: 0,
  guardMissed: 0,
  hits: 0,
  gauges: cfg.members.map(() => 0),
  skills: 0,
  stalled: new Set(),
  fx: [],
  seq: 0,
  ended: false
});
const beatQuestGuardAt = (cfg, live, ms) => {
  for (let i = 0; i < cfg.guards.length; i++) {
    const g = cfg.guards[i];
    if (ms >= g.a && ms < g.b) return live.stalled.has(i) ? null : {
      i,
      g
    };
  }
  return null;
};
const beatQuestNextGuard = (cfg, live, ms) => {
  for (let i = 0; i < cfg.guards.length; i++) {
    const g = cfg.guards[i];
    if (g.b > ms && !live.stalled.has(i)) return {
      i,
      g
    };
  }
  return null;
};
const beatQuestPush = (live, fx) => {
  live.seq += 1;
  live.fx.push({
    ...fx,
    id: live.seq
  });
  if (live.fx.length > 40) live.fx.splice(0, live.fx.length - 40);
};
const beatQuestOnJudge = (cfg, live, note, judgment, ms, lifeMax = typeof RHYTHM_LIFE_MAX === 'number' ? RHYTHM_LIFE_MAX : 1000) => {
  if (!cfg || !live) return lifeMax;
  const hit = beatQuestJudgeHit(judgment);
  const slot = beatQuestSlotOfNote(note);
  const guard = beatQuestGuardAt(cfg, live, ms);
  if (hit) {
    live.combo += 1;
    live.hits += 1;
    live.maxCombo = Math.max(live.maxCombo, live.combo);
  } else live.combo = 0;
  if (guard) {
    if (hit) {
      live.guarded += 1;
      beatQuestPush(live, {
        k: 'guard',
        slot
      });
    } else {
      live.guardMissed += 1;
      live.partyHp = Math.max(0, live.partyHp - cfg.bossHit);
      beatQuestPush(live, {
        k: 'hurt',
        slot,
        v: cfg.bossHit
      });
    }
  } else if (hit) {
    const m = cfg.members[slot] || cfg.members[0];
    const boss = BEAT_QUEST_BOSS_BY_ID[cfg.bossId];
    const weak = boss && boss.weak === m.el ? BEAT_QUEST_WEAK_MUL : 1;
    const rage = ms >= cfg.rageAt ? 0.85 : 1;
    let v = m.atk * (BEAT_QUEST_JUDGE_MUL[judgment] || 0) * beatQuestComboMul(live.combo) * weak * rage;
    live.gauges[slot] = Math.min(1, live.gauges[slot] + 0.03);
    if (live.gauges[slot] >= 1) {
      live.gauges[slot] = 0;
      live.skills += 1;
      if (m.skill === 'heal') {
        const h = Math.round(cfg.partyMax * 0.25);
        live.partyHp = Math.min(cfg.partyMax, live.partyHp + h);
        beatQuestPush(live, {
          k: 'skill',
          slot,
          kind: 'heal',
          v: h
        });
      } else if (m.skill === 'stall') {
        const ng = beatQuestNextGuard(cfg, live, ms);
        if (ng) live.stalled.add(ng.i);
        beatQuestPush(live, {
          k: 'skill',
          slot,
          kind: 'stall'
        });
      } else {
        const big = m.atk * 12 * beatQuestComboMul(live.combo) * weak;
        v += big;
        beatQuestPush(live, {
          k: 'skill',
          slot,
          kind: 'blast',
          v: Math.round(big)
        });
      }
    }
    const wasUp = live.bossHp > 0;
    live.bossHp = Math.max(0, live.bossHp - v);
    live.dealt += v;
    beatQuestPush(live, {
      k: 'hit',
      slot,
      v: Math.max(1, Math.round(v)),
      weak: weak > 1
    });
    if (wasUp && live.bossHp <= 0) beatQuestPush(live, {
      k: 'down'
    });
  } else if (!hit) {
    live.partyHp = Math.max(0, live.partyHp - cfg.chipHit);
    beatQuestPush(live, {
      k: 'chip',
      slot
    });
  }
  return Math.max(0, Math.min(lifeMax, Math.round(live.partyHp / Math.max(1, cfg.partyMax) * lifeMax)));
};
const beatQuestExpGain = (cfg, live, won) => {
  const hits = live && Number.isFinite(Number(live.hits)) ? Number(live.hits) : 0;
  const base = Math.round(hits * 0.4 + (won ? 60 : 0));
  return cfg.members.map(() => base);
};
const beatQuestSummarize = (cfg, live, result) => {
  const won = !!live && live.bossHp <= 0 && result && result.cleared !== false;
  const dealt = live ? Math.round(live.dealt) : 0;
  return {
    bossId: cfg.bossId,
    difficultyId: cfg.difficultyId,
    won,
    dealt,
    bossMax: cfg.bossMax,
    guarded: live ? live.guarded : 0,
    guardMissed: live ? live.guardMissed : 0,
    skills: live ? live.skills : 0,
    maxCombo: live ? live.maxCombo : 0,
    exp: beatQuestExpGain(cfg, live || {}, won)
  };
};
const BEAT_QUEST_BGM = Object.freeze({
  home: 'melo_brand_new_sky',
  map: 'melo_emerald_rush',
  minion: 'senjou_no_shippuu',
  boss: 'original_boss',
  win: 'monsuc_win',
  lose: 'monsuc_lose'
});
const BEAT_QUEST_BGM_FADE_MS = 600;
const beatQuestBattleBgmScene = b => {
  if (!b) return null;
  const weekly = typeof BEAT_QUEST_TURN_BOSSES !== 'undefined' && BEAT_QUEST_TURN_BOSSES.some(x => x.id === b.bossId);
  if (b.over && (!b.run || b.run.ended)) return b.over === 'win' || b.over === 'time' && weekly ? 'win' : 'lose';
  return b.foe && b.foe.kind === 'boss' ? 'boss' : 'minion';
};
let beatQuestBgmSceneNow = 'home';
const beatQuestBgmListeners = new Set();
const beatQuestSetBgmScene = scene => {
  const k = BEAT_QUEST_BGM[scene] ? scene : 'home';
  if (beatQuestBgmSceneNow === k) return;
  beatQuestBgmSceneNow = k;
  beatQuestBgmListeners.forEach(f => {
    try {
      f(k);
    } catch (_) {}
  });
};
const beatQuestBgmKey = () => BEAT_QUEST_BGM[beatQuestBgmSceneNow] || BEAT_QUEST_BGM.home;
const BEAT_QUEST_SONG_GRID = Object.freeze({
  sheriruth: Object.freeze({
    bpm: 184.99,
    zeroMs: 711.6,
    endMs: 127000
  }),
  humanoid: Object.freeze({
    bpm: 159.005,
    zeroMs: 1267.2,
    endMs: 95000
  }),
  evans: Object.freeze({
    bpm: 184.975,
    zeroMs: 2135,
    endMs: 104000
  }),
  sweet_trap: Object.freeze({
    bpm: 170,
    zeroMs: 2072.6,
    endMs: 254000
  }),
  midnight_studio: Object.freeze({
    bpm: 147.969,
    zeroMs: 1490,
    endMs: 213000
  }),
  nothing_without_you: Object.freeze({
    bpm: 194.005,
    zeroMs: 83.1,
    endMs: 186000
  }),
  thunderbolt: Object.freeze({
    bpm: 188.004,
    zeroMs: 280,
    endMs: 120000
  }),
  eiki_boss_remix: Object.freeze({
    bpm: 154.164,
    zeroMs: 992.5,
    endMs: 214000
  }),
  haruka: Object.freeze({
    bpm: 199.96,
    zeroMs: 104,
    endMs: 94000
  }),
  rising_hope: Object.freeze({
    bpm: 190,
    zeroMs: 551.7,
    endMs: 86000
  }),
  coconatsu: Object.freeze({
    bpm: 174.94,
    zeroMs: 3492,
    endMs: 95000
  }),
  neji_wa_ippon: Object.freeze({
    bpm: 148.701,
    zeroMs: 1477.5,
    endMs: 139000
  }),
  dr_wily_stage_1: Object.freeze({
    bpm: 179.989,
    zeroMs: 2377.8,
    endMs: 162000
  }),
  battle_5: Object.freeze({
    bpm: 170.001,
    zeroMs: 423.9,
    endMs: 248000
  }),
  light_player: Object.freeze({
    bpm: 187.995,
    zeroMs: 1116.6,
    endMs: 265000
  }),
  hopes_and_dreams: Object.freeze({
    bpm: 170.68,
    zeroMs: 2057.8,
    endMs: 179000
  }),
  sad_song: Object.freeze({
    bpm: 172.009,
    zeroMs: 99.5,
    endMs: 215000
  }),
  zenbu_hissatsuwaza: Object.freeze({
    bpm: 193.367,
    zeroMs: 1236.1,
    endMs: 114000
  }),
  dullahan_clockwork: Object.freeze({
    bpm: 152.002,
    zeroMs: 99.8,
    endMs: 288000
  }),
  three_y_three_s: Object.freeze({
    bpm: 190.981,
    zeroMs: 1010.4,
    endMs: 121000
  }),
  '4u_hitasura': Object.freeze({
    bpm: 144.993,
    zeroMs: 1442.8,
    endMs: 116000
  }),
  rpg: Object.freeze({
    bpm: 174.998,
    zeroMs: 575.6,
    endMs: 241000
  }),
  almagest: Object.freeze({
    bpm: 178.028,
    zeroMs: 18.6,
    endMs: 96000
  }),
  bq_pro2: Object.freeze({
    bpm: 173.86,
    zeroMs: 1230,
    endMs: 163000,
    bgm: 'original_pro_battle_02',
    name: 'プロ戦闘BGM 2'
  }),
  bq_battle: Object.freeze({
    bpm: 152.99,
    zeroMs: 625,
    endMs: 58000,
    bgm: 'original_battle',
    name: 'バトルテーマ'
  })
});
const BEAT_QUEST_MINION_SONG_BY_SP = Object.freeze({
  Ark: 'almagest',
  Dreamy: 'midnight_studio',
  Eiki: 'eiki_boss_remix',
  Ghost: 'dullahan_clockwork',
  Golem: 'neji_wa_ippon',
  Ham: 'coconatsu',
  Iblis: 'nothing_without_you',
  Illumine: 'light_player',
  KenshiMocchi: 'zenbu_hissatsuwaza',
  Kuromy: 'sweet_trap',
  Kyubi: 'three_y_three_s',
  MelWhip: 'hopes_and_dreams',
  Melody: 'haruka',
  Mia: 'rpg',
  Mitarashi: 'rising_hope',
  Mocchi: 'bq_battle',
  Monol: 'dr_wily_stage_1',
  Oboro: 'sad_song',
  Orihime: 'haruka',
  Pandora: 'battle_5',
  Pixie: '4u_hitasura',
  Plant: 'bq_pro2',
  Snegurochka: 'coconatsu',
  Spooky: 'dullahan_clockwork',
  Suezo: 'rpg',
  Tiger: 'thunderbolt',
  Undine: 'rising_hope',
  Yaobikuni: 'sad_song',
  Yggdrasil: 'neji_wa_ippon',
  Zan: 'zenbu_hissatsuwaza',
  BqDrum: 'thunderbolt',
  BqHarp: 'haruka',
  BqTrumpet: 'rising_hope',
  BqOrgan: 'dr_wily_stage_1',
  BqMimic: 'battle_5',
  BqNoise: 'sweet_trap',
  BqBandMember: 'light_player',
  BqConductor: 'hopes_and_dreams',
  BqScore: 'almagest',
  Zilla: 'sad_song'
});
const BEAT_QUEST_MINION_SONGS = Object.freeze([...new Set(Object.values(BEAT_QUEST_MINION_SONG_BY_SP))]);
const beatQuestMinionSongOf = sp => BEAT_QUEST_MINION_SONG_BY_SP[sp] || BEAT_QUEST_MINION_SONGS[beatQuestHash(String(sp)) % BEAT_QUEST_MINION_SONGS.length];
const BEAT_QUEST_TURN_BOSSES = Object.freeze([Object.freeze({
  id: 'kyubi',
  sp: 'Kyubi',
  name: 'キュービ',
  songId: 'sheriruth',
  hp: 1200,
  atk: 1.0,
  speed: 62
}), Object.freeze({
  id: 'pandora',
  sp: 'Pandora',
  name: 'パンドラ',
  songId: 'humanoid',
  hp: 1300,
  atk: 1.05,
  speed: 58
}), Object.freeze({
  id: 'undine',
  sp: 'Undine',
  name: 'ウンディーネ',
  songId: 'evans',
  hp: 1250,
  atk: 0.95,
  speed: 66
})]);
const beatQuestTurnWeeklyBoss = (week = typeof beatQuestWeekKey === 'function' ? beatQuestWeekKey() : '') => {
  let h = 0;
  for (const c of String(week)) h = h * 31 + c.charCodeAt(0) >>> 0;
  return BEAT_QUEST_TURN_BOSSES[h % BEAT_QUEST_TURN_BOSSES.length];
};
const BEAT_QUEST_TURN_LEN_MS = 6000;
const BEAT_QUEST_TURN_LEAD_BEATS = 2;
const BEAT_QUEST_TECH_MAX = 4;
const beatQuestTechTable = () => typeof ASSISTANT_MASMON_TECHS === 'object' && ASSISTANT_MASMON_TECHS && ASSISTANT_MASMON_TECHS.species || {};
const BEAT_QUEST_MUSIC_TECHS = Object.freeze({
  Jack: Object.freeze([Object.freeze({
    id: 'bq-jack-01',
    name: 'かぼちゃビート',
    kind: 'pow',
    dist: [0],
    power: 11,
    rank: 1,
    habit: 'eco'
  }), Object.freeze({
    id: 'bq-jack-02',
    name: 'ドラムロール',
    kind: 'pow',
    dist: [1],
    power: 15,
    rank: 1,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-jack-03',
    name: 'おばけのワルツ',
    kind: 'wise',
    dist: [2],
    power: 16,
    rank: 2,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-jack-04',
    name: '真夜中のベース',
    kind: 'wise',
    dist: [3],
    power: 18,
    rank: 2,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-jack-05',
    name: 'ランタンシャウト',
    kind: 'pow',
    dist: [1],
    power: 26,
    rank: 3,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-jack-06',
    name: 'パンプキングルーヴ',
    kind: 'pow',
    dist: [0],
    power: 34,
    rank: 4,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-jack-07',
    name: 'ジャックフィナーレ',
    kind: 'wise',
    dist: [3],
    power: 52,
    rank: 5,
    habit: 'crit'
  })]),
  Pandora: Object.freeze([Object.freeze({
    id: 'bq-pandora-m1',
    name: '天使のアリア',
    kind: 'wise',
    dist: [3],
    power: 14,
    rank: 1,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-pandora-m2',
    name: '悪魔のシャウト',
    kind: 'pow',
    dist: [1],
    power: 20,
    rank: 2,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-pandora-m3',
    name: '聖と魔のハーモニー',
    kind: 'wise',
    dist: [2],
    power: 22,
    rank: 3,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-pandora-m4',
    name: '堕天のデュエット',
    kind: 'wise',
    dist: [3],
    power: 40,
    rank: 4,
    habit: 'crit'
  })]),
  BqDrum: Object.freeze([Object.freeze({
    id: 'bq-drum-01',
    name: 'どんどこ連打',
    kind: 'pow',
    dist: [0],
    power: 12,
    rank: 1,
    habit: 'eco'
  }), Object.freeze({
    id: 'bq-drum-02',
    name: 'ばちさばき',
    kind: 'pow',
    dist: [1],
    power: 16,
    rank: 2,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-drum-03',
    name: '祭りばやし',
    kind: 'wise',
    dist: [2],
    power: 22,
    rank: 3,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-drum-04',
    name: '大太鼓の一打',
    kind: 'pow',
    dist: [0],
    power: 36,
    rank: 4,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-drum-05',
    name: '百雷の乱れ打ち',
    kind: 'pow',
    dist: [1],
    power: 52,
    rank: 5,
    habit: 'crit'
  })]),
  Zilla: Object.freeze([Object.freeze({
    id: 'bq-zilla-01',
    name: 'しおふき',
    kind: 'pow',
    dist: [1],
    power: 12,
    rank: 1,
    habit: 'eco'
  }), Object.freeze({
    id: 'bq-zilla-02',
    name: 'ひれビンタ',
    kind: 'pow',
    dist: [0],
    power: 17,
    rank: 2,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-zilla-03',
    name: '大波のうねり',
    kind: 'wise',
    dist: [2],
    power: 23,
    rank: 3,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-zilla-04',
    name: '深海のうた',
    kind: 'wise',
    dist: [3],
    power: 34,
    rank: 4,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-zilla-05',
    name: 'グジラダイブ',
    kind: 'pow',
    dist: [0],
    power: 52,
    rank: 5,
    habit: 'heavy'
  })]),
  BqHarp: Object.freeze([Object.freeze({
    id: 'bq-harp-01',
    name: 'しずくの調べ',
    kind: 'wise',
    dist: [3],
    power: 12,
    rank: 1,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-harp-02',
    name: '弦のさざなみ',
    kind: 'wise',
    dist: [2],
    power: 16,
    rank: 2,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-harp-03',
    name: '水晶のアルペジオ',
    kind: 'wise',
    dist: [3],
    power: 24,
    rank: 3,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-harp-04',
    name: '竪琴の子守歌',
    kind: 'wise',
    dist: [2],
    power: 34,
    rank: 4,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-harp-05',
    name: '天の川グリッサンド',
    kind: 'wise',
    dist: [3],
    power: 50,
    rank: 5,
    habit: 'heavy'
  })]),
  BqTrumpet: Object.freeze([Object.freeze({
    id: 'bq-trumpet-01',
    name: 'ぷっぷラッパ',
    kind: 'pow',
    dist: [1],
    power: 13,
    rank: 1,
    habit: 'eco'
  }), Object.freeze({
    id: 'bq-trumpet-02',
    name: '羽ばたきトリル',
    kind: 'wise',
    dist: [2],
    power: 16,
    rank: 2,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-trumpet-03',
    name: '黄金ファンファーレ',
    kind: 'wise',
    dist: [3],
    power: 24,
    rank: 3,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-trumpet-04',
    name: '突撃ラッパ',
    kind: 'pow',
    dist: [1],
    power: 36,
    rank: 4,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-trumpet-05',
    name: '天のファンファーレ',
    kind: 'wise',
    dist: [3],
    power: 52,
    rank: 5,
    habit: 'crit'
  })]),
  BqOrgan: Object.freeze([Object.freeze({
    id: 'bq-organ-01',
    name: '歯車のうなり',
    kind: 'pow',
    dist: [0],
    power: 14,
    rank: 1,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-organ-02',
    name: '低音ペダル',
    kind: 'pow',
    dist: [1],
    power: 18,
    rank: 2,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-organ-03',
    name: 'パイプの咆哮',
    kind: 'wise',
    dist: [2],
    power: 24,
    rank: 3,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-organ-04',
    name: '鍵盤プレス',
    kind: 'pow',
    dist: [0],
    power: 38,
    rank: 4,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-organ-05',
    name: '轟音トッカータ',
    kind: 'wise',
    dist: [3],
    power: 54,
    rank: 5,
    habit: 'drain'
  })]),
  BqMimic: Object.freeze([Object.freeze({
    id: 'bq-mimic-01',
    name: 'かみつき',
    kind: 'pow',
    dist: [0],
    power: 13,
    rank: 1,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-mimic-02',
    name: 'べろべろ舌',
    kind: 'pow',
    dist: [1],
    power: 17,
    rank: 2,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-mimic-03',
    name: '金貨の雨',
    kind: 'wise',
    dist: [2],
    power: 23,
    rank: 3,
    habit: 'eco'
  }), Object.freeze({
    id: 'bq-mimic-04',
    name: '大口ばくり',
    kind: 'pow',
    dist: [0],
    power: 37,
    rank: 4,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-mimic-05',
    name: '宝の山なだれ',
    kind: 'wise',
    dist: [2],
    power: 52,
    rank: 5,
    habit: 'heavy'
  })]),
  BqNoise: Object.freeze([Object.freeze({
    id: 'bq-noise-01',
    name: 'ひそひそノイズ',
    kind: 'wise',
    dist: [2],
    power: 11,
    rank: 1,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-noise-02',
    name: '音かじり',
    kind: 'pow',
    dist: [0],
    power: 15,
    rank: 2,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-noise-03',
    name: '静寂の霧',
    kind: 'wise',
    dist: [3],
    power: 22,
    rank: 3,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-noise-04',
    name: '音符のみこみ',
    kind: 'pow',
    dist: [1],
    power: 34,
    rank: 4,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-noise-05',
    name: '無音の闇',
    kind: 'wise',
    dist: [3],
    power: 50,
    rank: 5,
    habit: 'crit'
  })]),
  BqBandMember: Object.freeze([Object.freeze({
    id: 'bq-band-01',
    name: '不協和音',
    kind: 'wise',
    dist: [2],
    power: 12,
    rank: 1,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-band-02',
    name: '黒弓の一閃',
    kind: 'pow',
    dist: [1],
    power: 16,
    rank: 2,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-band-03',
    name: '仮面のカノン',
    kind: 'wise',
    dist: [3],
    power: 23,
    rank: 3,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-band-04',
    name: '闇のカプリース',
    kind: 'wise',
    dist: [2],
    power: 36,
    rank: 4,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-band-05',
    name: '葬送のソナタ',
    kind: 'wise',
    dist: [3],
    power: 52,
    rank: 5,
    habit: 'heavy'
  })]),
  BqConductor: Object.freeze([Object.freeze({
    id: 'bq-conductor-01',
    name: '指揮棒の一振り',
    kind: 'pow',
    dist: [1],
    power: 13,
    rank: 1,
    habit: 'crit'
  }), Object.freeze({
    id: 'bq-conductor-02',
    name: '黒い拍子',
    kind: 'wise',
    dist: [2],
    power: 17,
    rank: 2,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-conductor-03',
    name: 'マントの旋風',
    kind: 'pow',
    dist: [0],
    power: 24,
    rank: 3,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-conductor-04',
    name: '沈黙の指揮',
    kind: 'wise',
    dist: [3],
    power: 38,
    rank: 4,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-conductor-05',
    name: '黒の交響曲',
    kind: 'wise',
    dist: [3],
    power: 55,
    rank: 5,
    habit: 'crit'
  })]),
  BqScore: Object.freeze([Object.freeze({
    id: 'bq-score-01',
    name: '五線のしばり',
    kind: 'wise',
    dist: [2],
    power: 12,
    rank: 1,
    habit: 'drain'
  }), Object.freeze({
    id: 'bq-score-02',
    name: '紙吹雪',
    kind: 'pow',
    dist: [1],
    power: 16,
    rank: 2,
    habit: 'eco'
  }), Object.freeze({
    id: 'bq-score-03',
    name: '休符の罠',
    kind: 'wise',
    dist: [3],
    power: 22,
    rank: 3,
    habit: 'sure'
  }), Object.freeze({
    id: 'bq-score-04',
    name: '楽譜の嵐',
    kind: 'wise',
    dist: [2],
    power: 36,
    rank: 4,
    habit: 'heavy'
  }), Object.freeze({
    id: 'bq-score-05',
    name: '終止線',
    kind: 'wise',
    dist: [3],
    power: 52,
    rank: 5,
    habit: 'crit'
  })])
});
const beatQuestTechsOf = sp => {
  const list = beatQuestTechTable()[sp];
  return [...(Array.isArray(list) ? list : []), ...(BEAT_QUEST_MUSIC_TECHS[sp] || [])];
};
const BEAT_QUEST_EXTRA_MONS = Object.freeze({
  Jack: Object.freeze({
    id: 'Jack',
    name: 'ジャック',
    imgUrl: 'images/enemies/jack.png',
    faceIconUrl: 'images/raid/jack-icon.png',
    baseGuts: 130
  }),
  BqDrum: Object.freeze({
    id: 'BqDrum',
    name: '太鼓の付喪神',
    imgUrl: typeof BQ_TSUKUMO_DRUM_IMG === 'string' ? BQ_TSUKUMO_DRUM_IMG : 'images/monsters/bq-tsukumo-drum.png',
    baseGuts: 140
  }),
  BqHarp: Object.freeze({
    id: 'BqHarp',
    name: 'ハープの付喪神',
    imgUrl: typeof BQ_TSUKUMO_HARP_IMG === 'string' ? BQ_TSUKUMO_HARP_IMG : 'images/monsters/bq-tsukumo-harp.png',
    baseGuts: 125
  }),
  BqTrumpet: Object.freeze({
    id: 'BqTrumpet',
    name: 'ラッパの付喪神',
    imgUrl: typeof BQ_TSUKUMO_TRUMPET_IMG === 'string' ? BQ_TSUKUMO_TRUMPET_IMG : 'images/monsters/bq-tsukumo-trumpet.png',
    baseGuts: 150
  }),
  BqOrgan: Object.freeze({
    id: 'BqOrgan',
    name: 'オルガンの怪物',
    imgUrl: typeof BQ_ORGAN_IMG === 'string' ? BQ_ORGAN_IMG : 'images/monsters/bq-organ.png',
    baseGuts: 95
  }),
  BqMimic: Object.freeze({
    id: 'BqMimic',
    name: 'ミミック',
    imgUrl: typeof BQ_MIMIC_IMG === 'string' ? BQ_MIMIC_IMG : 'images/monsters/bq-mimic.png',
    baseGuts: 120
  }),
  BqNoise: Object.freeze({
    id: 'BqNoise',
    name: '音を食べる影',
    imgUrl: typeof BQ_NOISE_IMG === 'string' ? BQ_NOISE_IMG : 'images/monsters/bq-noise.png',
    baseGuts: 160
  }),
  BqBandMember: Object.freeze({
    id: 'BqBandMember',
    name: '黒い楽団の団員',
    imgUrl: typeof BQ_BLACKBAND_MEMBER_IMG === 'string' ? BQ_BLACKBAND_MEMBER_IMG : 'images/monsters/bq-blackband-member.png',
    baseGuts: 130
  }),
  BqConductor: Object.freeze({
    id: 'BqConductor',
    name: '黒い楽団の指揮者',
    imgUrl: typeof BQ_BLACKBAND_CONDUCTOR_IMG === 'string' ? BQ_BLACKBAND_CONDUCTOR_IMG : 'images/monsters/bq-blackband-conductor.png',
    baseGuts: 125
  }),
  Zilla: Object.freeze({
    id: 'Zilla',
    name: 'グジラ',
    imgUrl: typeof MF_ZILLA_IMG === 'string' ? MF_ZILLA_IMG : 'images/monsters/zilla.png',
    faceIconUrl: typeof MF_ZILLA_FACE_ICON === 'string' ? MF_ZILLA_FACE_ICON : 'images/monster-icons/face/zilla.png',
    baseGuts: 100
  }),
  BqScore: Object.freeze({
    id: 'BqScore',
    name: '楽譜の化身',
    imgUrl: typeof BQ_SCORE_AVATAR_IMG === 'string' ? BQ_SCORE_AVATAR_IMG : 'images/monsters/bq-score-avatar.png',
    baseGuts: 110
  })
});
const BEAT_QUEST_FOE_USE = Object.freeze({
  BqDrum: '第1章の中ボス・第11章(闇)',
  BqHarp: '第2章の中ボス・第11章',
  BqTrumpet: '第7章の中ボス・第11章',
  BqOrgan: '第8章の中ボス・第11章',
  BqMimic: '全章のミミック戦・第3章の中ボス(大)',
  BqNoise: '全章のまれな手下・第9章の手下',
  BqBandMember: '第10・11章の手下',
  BqConductor: '第10章の中ボス',
  BqScore: '深層の番人(10階ごと)',
  Zilla: '第2章の章のボス(第10話の山場)'
});
const BEAT_QUEST_MIMIC_SP = 'BqMimic';
const BEAT_QUEST_RARE_MINION = Object.freeze({
  sp: 'BqNoise',
  rate: 0.1
});
const beatQuestMonOf = sp => typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS[sp] || BEAT_QUEST_EXTRA_MONS[sp] || null;
const BEAT_QUEST_RANK_LV = Object.freeze({
  1: 1,
  2: 5,
  3: 12,
  4: 22,
  5: 35
});
const beatQuestLearnedTechs = (sp, lv, extra = null) => [...beatQuestTechsOf(sp), ...(Array.isArray(extra) ? extra.filter(Boolean) : [])];
const beatQuestAutoTechs = (sp, lv, extra = null) => {
  const fits = t => t.from === 'weapon' || (Number(lv) || 1) >= (BEAT_QUEST_RANK_LV[t.rank] || 99);
  const list = beatQuestLearnedTechs(sp, lv, extra).filter(fits).sort((a, b) => b.power - a.power);
  const out = [];
  const habits = new Set();
  for (const t of list) {
    if (out.length >= BEAT_QUEST_TECH_MAX) break;
    if (!habits.has(t.habit)) {
      out.push(t);
      habits.add(t.habit);
    }
  }
  for (const t of list) {
    if (out.length >= BEAT_QUEST_TECH_MAX) break;
    if (!out.includes(t)) out.push(t);
  }
  return out;
};
const beatQuestLoadout = (sp, lv, saved, extra = null) => {
  const learned = beatQuestLearnedTechs(sp, lv, extra);
  const picked = Array.isArray(saved) ? saved.map(id => learned.find(t => t.id === id)).filter(Boolean).slice(0, BEAT_QUEST_TECH_MAX) : [];
  return picked.length ? picked : beatQuestAutoTechs(sp, lv, extra);
};
const BEAT_QUEST_GUTS_MAX = 100;
const BEAT_QUEST_GUTS_REGEN = 20;
const BEAT_QUEST_GUTS_REST = 45;
const BEAT_QUEST_BOSS_ROUNDS = 4;
const BEAT_QUEST_FOE_HURT = 1.6;
const BEAT_QUEST_REST_ID = '__rest';
const beatQuestTechCost = t => {
  const g = Math.max(8, Math.round((Number(t && t.guts) || 20) * 1.5));
  return t && t.habit === 'eco' ? Math.round(g / 2) : g;
};
const beatQuestTechStars = t => t && Number.isFinite(t.stars) ? Math.max(1, Math.min(3, Math.round(t.stars))) : Math.max(1, Math.min(3, Math.round(((Number(t.power) || 10) / 15 + (Number(t.rank) || 1) / 2) / 1.4)));
const BEAT_QUEST_HABIT_NAME = Object.freeze({
  sure: '精密',
  crit: '会心',
  heavy: '重撃',
  drain: '弱体',
  eco: '省エネ'
});
const beatQuestTechTarget = t => t && (t.kind === 'wise' || Array.isArray(t.dist) && t.dist.includes(3)) ? 'all' : 'one';
const beatQuestHash = s => {
  let h = 2166136261;
  for (const c of String(s)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
const beatQuestRng = seed => {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
const beatQuestTechSection = (tech, songId) => {
  const g = BEAT_QUEST_SONG_GRID[songId];
  if (!g) return null;
  const beatMs = 60000 / g.bpm,
    barMs = beatMs * 4;
  const firstBar = Math.ceil((8000 - g.zeroMs) / barMs),
    lastBar = Math.floor((g.endMs - BEAT_QUEST_TURN_LEN_MS - 2000 - g.zeroMs) / barMs);
  const count = Math.max(1, Math.floor((lastBar - firstBar) / 2));
  const k = beatQuestHash(`${tech.id}|${songId}`) % count;
  const startMs = g.zeroMs + (firstBar + k * 2) * barMs;
  const bars = Math.max(2, Math.round(BEAT_QUEST_TURN_LEN_MS / barMs));
  return {
    startMs,
    endMs: startMs + bars * barMs,
    beatMs,
    bars
  };
};
const BEAT_QUEST_TIER_SHAPE = Object.freeze({
  1: Object.freeze({
    light: 0.42,
    up16: 0,
    air: 0,
    accent: 0.4
  }),
  2: Object.freeze({
    light: 0.28,
    up16: 0.1,
    air: 0.08,
    accent: 0.6
  }),
  3: Object.freeze({
    light: 0.15,
    up16: 0.22,
    air: 0.14,
    accent: 0.8
  }),
  4: Object.freeze({
    light: 0.06,
    up16: 0.36,
    air: 0.22,
    accent: 0.95
  }),
  5: Object.freeze({
    light: 0.04,
    up16: 0.4,
    air: 0.26,
    accent: 1
  })
});
const BEAT_QUEST_TIER_POWER = Object.freeze({
  hp: Object.freeze([0, 0.7, 1, 1.35, 1.7, 2.1]),
  atk: Object.freeze([0, 0.8, 1, 1.25, 1.5, 1.8]),
  exp: Object.freeze([0, 0.8, 1, 1.25, 1.5, 1.8]),
  rare: Object.freeze([0, 0.8, 1, 1.3, 1.7, 2.2]),
  legend: Object.freeze([0, 1, 1, 1, 1.5, 2]),
  dense: Object.freeze([0, 0.75, 0.6, 0.5, 0.3, 0.25])
});
const BEAT_QUEST_TIER_MAX = 5;
const beatQuestTierOf = tier => Math.max(1, Math.min(BEAT_QUEST_TIER_MAX, Math.round(Number(tier)) || 2));
const beatQuestTechDan = (t, tier = 2, foe = false) => {
  const tt = Math.max(1, Math.min(5, Math.round(Number(tier)) || 2));
  if (t && Number.isFinite(t.dan)) return Math.max(1, Math.min(5, t.dan + (tt - 3) * 0.5));
  const big = foe && (Number(t && t.rank) || 1) >= 4;
  return Math.max(1, Math.min(5, tt + (beatQuestTechStars(t || {}) - 2) + (big ? 1 : 0)));
};
const beatQuestShapeAt = D => {
  const x = Math.max(1, Math.min(5, Number(D) || 3)),
    lo = Math.min(4, Math.floor(x)),
    hi = lo + 1,
    u = Math.max(0, Math.min(1, x - lo));
  const a = BEAT_QUEST_TIER_SHAPE[lo],
    b = BEAT_QUEST_TIER_SHAPE[hi],
    out = {};
  for (const k of Object.keys(a)) out[k] = a[k] + (b[k] - a[k]) * u;
  return out;
};
const beatQuestFoeLen = t => (Number(t && t.rank) || 1) >= 4 ? 1 : [1, 0.6, 0.8, 1][beatQuestTechStars(t || {})] || 1;
const BEAT_QUEST_HABIT_CELLS = Object.freeze({
  eco: Object.freeze({
    alt16: 4,
    alt8: 3,
    chord8: 2,
    tri: 2,
    off: 1
  }),
  sure: Object.freeze({
    off: 4,
    trill: 4,
    gallop: 3,
    alt8: 2,
    chord8: 1
  }),
  crit: Object.freeze({
    tri: 4,
    flick: 4,
    alt16: 2,
    chord8: 2,
    gallop: 1
  }),
  heavy: Object.freeze({
    hold: 5,
    chord8: 4,
    alt8: 1,
    alt16: 2,
    flick: 1
  }),
  drain: Object.freeze({
    slide: 4,
    zig: 4,
    flick: 2,
    alt8: 1,
    off: 1
  })
});
const beatQuestTechChart = (tech, songId, tier = 2, foe = false) => {
  const sec = beatQuestTechSection(tech, songId);
  if (!sec) return null;
  const D = foe ? beatQuestTechDan(tech, tier, true) : 0;
  const T = foe ? beatQuestTierOf(D) : beatQuestTierOf(tier);
  const rnd = beatQuestRng(beatQuestHash(`${tech.id}|${songId}|${T}|${foe ? 'f' : 'a'}`));
  const b = sec.beatMs,
    t0 = sec.startMs + BEAT_QUEST_TURN_LEAD_BEATS * b,
    tEnd = sec.endMs - b;
  const stars = beatQuestTechStars(tech),
    big = stars >= 3 || (Number(tech.rank) || 1) >= 4;
  const shape = foe ? beatQuestShapeAt(D) : BEAT_QUEST_TIER_SHAPE[T];
  const airP = T === 1 ? 0 : T >= 3 || big || foe ? shape.air : 0;
  const notes = [];
  const side = l => l < 3 ? 0 : 1;
  const last = [-1e9, -1e9],
    busy = [-1e9, -1e9],
    lastSky = [false, false],
    lastLane = [1, 4];
  const lanePick = (s, near = false) => {
    const lo = s === 0 ? 0 : 3;
    let l = lo + Math.floor(rnd() * 3);
    if (!near && l === lastLane[s] && rnd() < 0.7) l = lo + (l - lo + 1 + Math.floor(rnd() * 2)) % 3;
    return l;
  };
  const hit = (t, s, o = {}) => {
    t = Math.round(t);
    const type = o.type || 'TAP';
    const endT = o.endT ? Math.round(Math.min(tEnd, o.endT)) : 0;
    if (t < t0 - 1 || t > tEnd) return false;
    if (busy[s] > t - 40 || t - last[s] < 95) return false;
    const sky = !!o.sky;
    if (sky !== lastSky[s] && t - Math.max(last[s], busy[s]) < 160) return false;
    if ((type === 'HOLD' || type === 'SLIDE') && endT - t < b * 0.75) return false;
    const lane = Number.isFinite(o.lane) ? o.lane : lanePick(s);
    const n = {
      type,
      timeMs: t,
      lane,
      subLane: lane * 2,
      subLaneWidth: 2
    };
    if (type === 'HOLD') n.endTimeMs = endT;
    if (type === 'SLIDE') {
      const to = o.to;
      Object.assign(n, {
        endTimeMs: endT,
        endLane: to,
        slidePoints: [{
          timeMs: t,
          lane,
          subLaneWidth: 2
        }, ...(o.mid ? [{
          timeMs: Math.round((t + endT) / 2),
          lane: o.mid,
          subLaneWidth: 2
        }] : []), {
          timeMs: endT,
          lane: to,
          subLaneWidth: 2
        }]
      });
      delete n.subLane;
    }
    if (type === 'FLICK' && o.dir) {
      n.flickDir = o.dir;
      n.subLane = s === 0 ? 1 + Math.floor(rnd() * 3) : 6 + Math.floor(rnd() * 3);
      n.subLaneWidth = 3;
      n.lane = Math.floor((n.subLane + 1) / 2);
    }
    if (sky) n.skyHeight = 1;
    notes.push(n);
    last[s] = t;
    lastSky[s] = sky;
    lastLane[s] = type === 'SLIDE' ? o.to : lane;
    if (endT) busy[s] = endT;
    return true;
  };
  const other = s => 1 - s;
  const cells = {
    alt8: (t, s, sky) => {
      hit(t, s, {
        sky
      });
      hit(t + b / 2, other(s), {
        sky
      });
    },
    alt16: (t, s, sky) => {
      for (let k = 0; k < 4; k++) hit(t + k * b / 4, k % 2 ? other(s) : s, {
        sky
      });
    },
    chord8: (t, s, sky) => {
      hit(t, s, {
        sky
      });
      hit(t, other(s), {
        sky
      });
      hit(t + b / 2, s, {
        sky
      });
    },
    tri: (t, s, sky) => {
      for (let k = 0; k < 3; k++) hit(t + k * b / 3, k % 2 ? other(s) : s, {
        sky
      });
    },
    off: (t, s, sky) => {
      hit(t + b / 4, other(s), {
        sky
      });
      hit(t + b / 2, s, {
        sky
      });
      hit(t + 3 * b / 4, other(s), {
        sky
      });
    },
    gallop: (t, s, sky) => {
      hit(t, s, {
        sky
      });
      hit(t + 3 * b / 4, other(s), {
        sky
      });
    },
    trill: (t, s, sky) => {
      const a = s === 0 ? 2 : 3,
        z = s === 0 ? 3 : 2;
      for (let k = 0; k < 4; k++) hit(t + k * b / 4, k % 2 ? other(s) : s, {
        lane: k % 2 ? z : a,
        sky
      });
    },
    zig: (t, s, sky) => {
      const seq = s === 0 ? [0, 3, 1, 4] : [5, 2, 4, 1];
      for (let k = 0; k < 4; k++) {
        const l = seq[k];
        hit(t + k * b / 4, side(l), {
          lane: l,
          sky
        });
      }
    },
    flick: (t, s, sky) => {
      const dir = s === 0 ? 'left' : 'right';
      hit(t, s, {
        type: 'FLICK',
        dir,
        sky
      });
      if (T >= 2 && rnd() < 0.4 + 0.2 * T) hit(t, other(s), {
        type: 'FLICK',
        dir: dir === 'left' ? 'right' : 'left',
        sky
      });else hit(t + b / 2, other(s), {
        sky
      });
      if (T >= 3) hit(t + 3 * b / 4, s, {
        sky
      });
      if (T >= 5) hit(t + b / 4, other(s), {
        sky
      });
    },
    hold: (t, s) => {
      const hl = T >= 3 ? 2 : 1 + Math.floor(rnd() * 2);
      const ok = hit(t, s, {
        type: 'HOLD',
        endT: t + hl * b
      });
      const step = T >= 4 ? b / 4 : b / 2;
      for (let x = t; x < t + hl * b + 1; x += step) hit(x, other(s), {});
      if (ok && T >= 2) hit(t + hl * b + b / 2, s, {});
      return hl;
    },
    chord16: (t, s, sky) => {
      hit(t, s, {
        sky
      });
      hit(t, other(s), {
        sky
      });
      for (let k = 1; k < 4; k++) hit(t + k * b / 4, k % 2 ? other(s) : s, {
        sky
      });
    },
    six: (t, s, sky) => {
      if (b < 380) {
        cells.chord16(t, s, sky);
        return;
      }
      for (let k = 0; k < 6; k++) hit(t + k * b / 6, k % 2 ? other(s) : s, {
        sky
      });
    },
    slide: (t, s) => {
      const lo = s === 0 ? 0 : 3,
        from = s === 0 ? lo : lo + 2,
        to = s === 0 ? lo + 2 : lo;
      const len = T === 1 ? 1 : 2;
      hit(t, s, {
        type: 'SLIDE',
        lane: from,
        to,
        mid: T >= 3 ? from : undefined,
        endT: t + len * b
      });
      for (let x = t + b / 2; x < t + len * b + 1; x += T >= 4 ? b / 4 : b / 2) hit(x, other(s), {});
      return len;
    }
  };
  const weights = BEAT_QUEST_HABIT_CELLS[tech.habit] || BEAT_QUEST_HABIT_CELLS.eco;
  const pick = () => {
    const list = Object.entries(weights).map(([k, w]) => [k, w + (foe && k === 'chord8' ? 3 : 0)]);
    if (T >= 4) list.push(['chord16', T >= 5 ? 3 : 2]);
    if (T >= 5) list.push(['six', 2]);
    let r = rnd() * list.reduce((s0, [, w]) => s0 + w, 0);
    for (const [k, w] of list) {
      r -= w;
      if (r < 0) return k;
    }
    return list[0][0];
  };
  let s = rnd() < 0.5 ? 0 : 1;
  const beats = Math.floor((tEnd - t0) / b + 1e-6);
  const DENSE = new Set(['alt16', 'trill', 'zig', 'tri', 'off', 'chord16', 'six']);
  const airMax = [0, 0, 3, 5, 4, 5][T];
  let prevDense = false,
    airBeats = 0;
  for (let k = 0; k <= beats;) {
    const t = t0 + k * b;
    const accent = k % 4 === 0 && k > 0 && rnd() < shape.accent;
    if (rnd() < shape.light) {
      hit(t, s);
      s = other(s);
      k += 1;
      prevDense = false;
      continue;
    }
    let c = pick();
    if ((c === 'alt8' || c === 'gallop') && rnd() < shape.up16) c = c === 'alt8' ? 'alt16' : 'off';
    if (c === 'alt16' && b < 335 && T < 4 && rnd() < 0.35) c = 'tri';
    if (prevDense && DENSE.has(c) && rnd() < BEAT_QUEST_TIER_POWER.dense[T]) c = 'alt8';
    prevDense = DENSE.has(c);
    const sky = airP > 0 && airBeats < airMax && (!DENSE.has(c) || T >= 5 && c === 'chord16') && c !== 'hold' && c !== 'slide' && rnd() < airP * 1.6;
    if (sky) airBeats++;
    if (accent && c !== 'hold' && c !== 'slide') {
      hit(t, other(s), {
        sky
      });
    }
    const used = cells[c](t, s, sky);
    s = other(s);
    k += Number.isFinite(used) ? used + (c === 'hold' && T < 2 ? 1 : 0) : 1;
  }
  if (foe) {
    const t = t0 + beats * b;
    hit(t, 0, {});
    hit(t, 1, {});
  }
  notes.sort((a, z) => a.timeMs - z.timeMs || a.lane - z.lane);
  const out = notes;
  for (let t = t0, k = 0; out.length < 4 && t <= tEnd; t += b, k++) {
    const lane = k % 2 === 0 ? 1 : 4,
      sd = side(lane);
    if (out.some(o => Math.abs(o.timeMs - t) < 150 || (o.type === 'HOLD' || o.type === 'SLIDE') && side(o.lane) === sd && t > o.timeMs - 30 && t < o.endTimeMs + 40)) continue;
    out.push({
      type: 'TAP',
      timeMs: Math.round(t),
      lane,
      subLane: lane * 2,
      subLaneWidth: 2
    });
    out.sort((a, z) => a.timeMs - z.timeMs || a.lane - z.lane);
  }
  const level = [0, 28, 36, 44, 50, 56][T] + stars * 2;
  const fx = beatQuestTechFx(tech, sec, T, foe, stars);
  return {
    notes: Object.freeze(out.map(n => Object.freeze(n))),
    totalNotes: out.length,
    durationMs: Math.round(sec.endMs),
    laneCount: 6,
    level,
    section: sec,
    fx
  };
};
const beatQuestTechFx = (tech, sec, T, foe, stars) => {
  const b = sec.beatMs,
    base = sec.startMs + BEAT_QUEST_TURN_LEAD_BEATS * b;
  const at = k => Math.round(base + k * b);
  const span = Math.floor((sec.endMs - b - base) / b);
  const score = T - 1 + (stars - 1) + ((Number(tech.rank) || 1) >= 4 ? 1 : 0) + (foe ? 1 : 0);
  const fx = [];
  const theme = (k, strong) => {
    if (k + 4 > span) return;
    const h = tech.habit;
    if (h === 'sure') {
      fx.push({
        at: at(k),
        kind: 'ease',
        from: 1,
        to: strong ? 1.6 : 1.4,
        len: Math.round(2 * b)
      }, {
        at: at(k + 3),
        kind: 'ease',
        from: strong ? 1.6 : 1.4,
        to: 1,
        len: Math.round(b)
      });
    } else if (h === 'eco') {
      fx.push({
        at: at(k),
        kind: 'speed',
        to: 1.45
      }, {
        at: at(k + 1),
        kind: 'speed',
        to: 0.7
      }, {
        at: at(k + 2),
        kind: 'speed',
        to: strong ? 1.55 : 1.3
      }, {
        at: at(k + 3),
        kind: 'speed',
        to: 1
      });
    } else if (h === 'drain') {
      fx.push({
        at: at(k),
        kind: 'back',
        len: Math.round(3 * b),
        amount: strong ? 0.12 : 0.08
      });
    } else if (h === 'heavy') {
      fx.push(strong ? {
        at: at(k),
        kind: 'stop',
        len: Math.round(b)
      } : {
        at: at(k),
        kind: 'ease',
        from: 1,
        to: 0.6,
        len: Math.round(b)
      });
      if (!strong) fx.push({
        at: at(k + 2),
        kind: 'ease',
        from: 0.6,
        to: 1,
        len: Math.round(b)
      });
    } else {
      fx.push({
        at: at(k),
        kind: 'stop',
        len: Math.round(1.75 * b),
        hold: true
      }, {
        at: Math.round(base + (k + 1.75) * b),
        kind: 'rush',
        len: Math.round(0.9 * b)
      });
    }
  };
  const wild = k => {
    if (k + 4 > span) return;
    fx.push({
      at: at(k),
      kind: 'backHold',
      len: Math.round(b),
      amount: 0.25,
      hold: true
    }, {
      at: at(k + 1),
      kind: 'stop',
      len: Math.round(b),
      hold: true
    }, {
      at: at(k + 2),
      kind: 'rush',
      len: Math.round(0.9 * b)
    });
  };
  if (score <= 1) theme(Math.max(2, Math.floor(span / 2) - 2), false);else if (score <= 3) {
    theme(2, false);
    theme(Math.max(8, span - 6), score === 3);
  } else {
    theme(2, true);
    if (foe || score >= 5) wild(Math.max(8, span - 6));else theme(Math.max(8, span - 6), true);
  }
  return Object.freeze(fx.filter(f => f.at >= sec.startMs && f.at < sec.endMs - b).map(f => Object.freeze(f)));
};
const beatQuestWithFx = chart => {
  if (!chart || !Array.isArray(chart.fx) || !chart.fx.length || typeof rhythmScrollFxChart !== 'function') return chart;
  return rhythmScrollFxChart(chart, chart.fx);
};
const beatQuestShortChart = (chart, frac = 0.6) => {
  const cut = chart.section.startMs + (chart.section.endMs - chart.section.startMs) * frac;
  const notes = chart.notes.filter(n => (Number(n.endTimeMs) || n.timeMs) <= cut);
  const fx = Array.isArray(chart.fx) ? chart.fx.filter(f => f.at < cut - chart.section.beatMs * 3) : [];
  return {
    ...chart,
    notes: Object.freeze(notes),
    totalNotes: notes.length,
    durationMs: Math.round(cut),
    section: {
      ...chart.section,
      endMs: cut
    },
    fx: Object.freeze(fx)
  };
};
const beatQuestTechSong = (tech, boss, tier, foe, diffId, short = false) => {
  const rs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find(s => s.songId === boss.songId) : null;
  const g = BEAT_QUEST_SONG_GRID[boss.songId];
  const song = rs || (g && g.bgm ? {
    bgmTrackId: g.bgm,
    artwork: ''
  } : null);
  const full = beatQuestTechChart(tech, boss.songId, tier, foe);
  const frac = Math.min(foe ? beatQuestFoeLen(tech) : 1, short ? 0.6 : 1);
  const chart = beatQuestWithFx(full && frac < 1 ? beatQuestShortChart(full, frac) : full);
  if (!song || !chart) return null;
  return {
    song: Object.freeze({
      songId: `beat_quest_${boss.songId}`,
      displayName: tech.name,
      bgmTrackId: song.bgmTrackId,
      artwork: song.artwork,
      chunkAudio: true,
      playDurationMs: Math.min(chart.section.endMs + 300, Math.max(0, ...chart.notes.map(n => Number(n.endTimeMs) || n.timeMs)) + 260),
      difficulties: Object.freeze({
        [diffId]: Object.freeze(chart)
      })
    }),
    atMs: Math.max(0, Math.round(chart.section.startMs - 400)),
    chart
  };
};
const BEAT_QUEST_RATE_W = Object.freeze({
  MARVELOUS: 1,
  EXCELLENT: 0.95,
  GREAT: 0.7,
  GOOD: 0.4,
  BAD: 0,
  MISS: 0
});
const beatQuestRateOf = result => {
  const j = result && result.judgments && typeof result.judgments === 'object' ? result.judgments : {};
  let n = 0,
    w = 0;
  for (const [k, v] of Object.entries(BEAT_QUEST_RATE_W)) {
    const c = Math.max(0, Number(j[k]) || 0);
    n += c;
    w += c * v;
  }
  return n > 0 ? w / n : 0;
};
const BEAT_QUEST_CRIT_MARV = 0.55;
const beatQuestEffOf = rate => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  const x = Math.max(0, Math.min(1, (r - 0.15) / 0.75));
  return Math.round(Math.pow(x, 0.8) * 1000) / 1000;
};
const BEAT_QUEST_SAE = Object.freeze({
  marv: 0.25,
  just: 0.15
});
const beatQuestSaeOf = p => {
  const marv = p && Number.isFinite(p.marv) ? Math.max(0, Math.min(1, p.marv)) : 0;
  const just = p && Number.isFinite(p.just) ? Math.max(0, Math.min(marv, p.just)) : 0;
  return BEAT_QUEST_SAE.marv * marv + BEAT_QUEST_SAE.just * just;
};
const BEAT_QUEST_TECH_CURVE = Object.freeze({
  1: Object.freeze({
    b: 0.5,
    lo: 0.15,
    hi: 0.90,
    k: 0.8
  }),
  2: Object.freeze({
    b: 0.25,
    lo: 0.30,
    hi: 0.94,
    k: 1.2
  }),
  3: Object.freeze({
    b: 0.05,
    lo: 0.50,
    hi: 0.97,
    k: 1.8
  })
});
const BEAT_QUEST_GUARD_CURVE = Object.freeze({
  1: Object.freeze({
    lo: 0.15,
    hi: 0.90,
    k: 0.8
  }),
  2: Object.freeze({
    lo: 0.17,
    hi: 0.96,
    k: 1.0
  }),
  3: Object.freeze({
    lo: 0.20,
    hi: 1.00,
    k: 1.24
  })
});
const beatQuestCurveEff = (rate, c) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  const x = Math.max(0, Math.min(1, (r - c.lo) / (c.hi - c.lo)));
  return Math.round(Math.pow(x, c.k) * 1000) / 1000;
};
const beatQuestStarsOf = t => t ? beatQuestTechStars(t) : 1;
const beatQuestTechMul = (rate, stars) => {
  const c = BEAT_QUEST_TECH_CURVE[stars] || BEAT_QUEST_TECH_CURVE[1];
  return c.b + (1.5 - c.b) * beatQuestCurveEff(rate, c);
};
const beatQuestGuardEff = (rate, stars) => beatQuestCurveEff(rate, BEAT_QUEST_GUARD_CURVE[stars] || BEAT_QUEST_GUARD_CURVE[1]);
const beatQuestPickTechFor = (m, rate) => {
  if (!m || !Array.isArray(m.techs)) return BEAT_QUEST_REST_ID;
  const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
  let best = null,
    bv = -1;
  for (const id of m.techs) {
    const t = beatQuestTechById(m.sp, id, m);
    if (!t || beatQuestTechCost(t) > g) continue;
    const v = (Number(t.power) || 0) * beatQuestTechMul(rate, beatQuestStarsOf(t));
    if (v > bv) {
      bv = v;
      best = id;
    }
  }
  return best || BEAT_QUEST_REST_ID;
};
const BEAT_QUEST_RATE_W_SURE = Object.freeze({
  ...BEAT_QUEST_RATE_W,
  GREAT: 0.85,
  GOOD: 0.55
});
const beatQuestPerfOf = (result, habit) => {
  const j = result && result.judgments && typeof result.judgments === 'object' ? result.judgments : {};
  const W = habit === 'sure' ? BEAT_QUEST_RATE_W_SURE : BEAT_QUEST_RATE_W;
  let n = 0,
    w = 0;
  for (const [k, v] of Object.entries(W)) {
    const c = Math.max(0, Number(j[k]) || 0);
    n += c;
    w += c * v;
  }
  const marv = Math.max(0, Number(j.MARVELOUS) || 0);
  const jc = {};
  for (const k of Object.keys(BEAT_QUEST_RATE_W)) {
    const c = Math.max(0, Math.floor(Number(j[k]) || 0));
    if (c) jc[k] = c;
  }
  const full = n > 0 && !!result && result.fullCombo === true && result.cleared !== false;
  const just = Math.min(marv, Math.max(0, Math.floor(Number(result && result.precise) || 0)));
  return {
    rate: n > 0 ? w / n : 0,
    crit: habit === 'crit' && n > 0 && marv / n >= BEAT_QUEST_CRIT_MARV,
    jc,
    marv: n > 0 ? Math.min(1, marv / n) : 0,
    just: n > 0 ? Math.min(1, just / n) : 0,
    full
  };
};
const beatQuestSpeedOf = (sp, lv) => {
  const m = beatQuestMonOf(sp);
  const base = m ? Number(m.baseGuts) || 120 : 120;
  return Math.round(30 + base / 5 + (Number(lv) || 1));
};
const BEAT_QUEST_GEAR_CAP = Object.freeze({
  atk: 1.4,
  atkGuarded: 1.0,
  guardDiv: 1.5,
  streakStep: 0.2,
  streakMax: 3,
  gambleAt: 0.95,
  gambleUp: 0.6,
  gambleDown: 0.5
});
const beatQuestGuardDiv = guardUp => Math.min(BEAT_QUEST_GEAR_CAP.guardDiv, 1 + Math.max(0, Number.isFinite(guardUp) ? guardUp : 0));
const beatQuestGearDmgCap = fx => {
  const C = BEAT_QUEST_GEAR_CAP;
  return C.atk - (C.atk - C.atkGuarded) * ((beatQuestGuardDiv(fx && fx.guardUp) - 1) / (C.guardDiv - 1));
};
const beatQuestGearAtkMul = (fx, extra = 0) => Math.max(0.05, 1 + Math.min(beatQuestGearDmgCap(fx), (Number.isFinite(fx && fx.atk) ? fx.atk : 0) + (Number.isFinite(extra) ? Math.max(0, extra) : 0)));
const BEAT_QUEST_EXP = Object.freeze({
  runBase: 38,
  rateRef: 0.8,
  rateMin: 0.6,
  rateMax: 1,
  weight: Object.freeze({
    minion: 1,
    elite: 2,
    mimic: 3,
    boss: 10
  })
});
const beatQuestFightExp = (st, kinds) => {
  if (!st || st.over !== 'win') return 0;
  const W = BEAT_QUEST_EXP.weight,
    w = k => W[k] || W.boss;
  const list = Array.isArray(kinds) && kinds.length ? kinds : [st.foe.kind];
  const sum = list.reduce((n, k) => n + w(k), 0);
  const hits = st.log.filter(x => x.k === 'ally' && Number.isFinite(x.rate));
  const avg = hits.length ? hits.reduce((n, x) => n + x.rate, 0) / hits.length / 100 : 0;
  const rate = Math.max(BEAT_QUEST_EXP.rateMin, Math.min(BEAT_QUEST_EXP.rateMax, avg));
  return Math.max(1, Math.round(BEAT_QUEST_EXP.runBase * w(st.foe.kind) / sum * (rate / BEAT_QUEST_EXP.rateRef) * BEAT_QUEST_TIER_POWER.exp[beatQuestTierOf(st.tier)]));
};
const beatQuestMemberEquipFx = (equip, key, sp) => {
  const wpn = equip && typeof beatQuestWieldOf === 'function' ? beatQuestWieldOf(equip.wield, equip.weapons, key, sp) : null;
  const lo = wpn && equip.loadout && equip.loadout[key] ? {
    ...equip.loadout,
    [key]: {
      ...equip.loadout[key],
      weapon: ''
    }
  } : equip && equip.loadout;
  const fx = equip && equip.common && typeof beatGearCommonFx === 'function' ? {
    ...beatGearCommonFx(equip.common, key, !!wpn)
  } : equip ? {
    ...beatQuestGearFx(lo, equip.gear, key)
  } : {};
  if (wpn) {
    const wf = beatQuestWeaponFx(wpn);
    if (wf.atk) fx.atk = (fx.atk || 0) + wf.atk;
  }
  const subs = equip && typeof beatQuestSubOf === 'function' ? beatQuestSubOf(equip.sub, equip.weapons, key, sp).filter(x => !wpn || x.w.uid !== wpn.uid) : [];
  if (subs.length) for (const [k, v] of Object.entries(beatQuestSubFx(subs))) if (v) fx[k] = (fx[k] || 0) + v;
  return {
    fx,
    wpn,
    subs
  };
};
const beatQuestTurnStart = ({
  party,
  boss,
  tier = 2,
  carry = null,
  equip = null
}) => {
  const members = party.members.map((m, i) => {
    const st = typeof beatQuestMemberStats === 'function' ? beatQuestMemberStats(m) : {
      sp: m.sp,
      lv: 1,
      atk: 14,
      hp: 100
    };
    const key = typeof beatQuestMemberKey === 'function' ? beatQuestMemberKey(m) : m.sp;
    const {
      fx,
      wpn,
      subs
    } = beatQuestMemberEquipFx(equip, key, m.sp);
    const wt = [...(wpn ? beatQuestWeaponTechs(wpn) : []), ...subs.map(x => beatQuestSubTech(x.w, x.s)).filter(Boolean)];
    const atk = Math.max(1, Math.round(st.atk * beatQuestGearAtkMul(fx))),
      hpMax = Math.max(1, Math.round(st.hp * (1 + (fx.hp || 0))));
    const c = Array.isArray(carry) && carry[i] && Number.isFinite(carry[i].hp) ? Math.max(0, Math.min(hpMax, Math.round(carry[i].hp))) : hpMax;
    const saved = party.techs && party.techs[key];
    return {
      sp: m.sp,
      name: m.name || '',
      ...(m.from ? {
        from: m.from
      } : {}),
      ...(m.colors ? {
        colors: m.colors
      } : {}),
      ...(Object.keys(fx).length ? {
        fx
      } : {}),
      lv: st.lv,
      atk,
      hpMax,
      hp: c,
      guts: BEAT_QUEST_GUTS_MAX,
      speed: Number.isFinite(st.spd) ? st.spd : beatQuestSpeedOf(m.sp, st.lv),
      techs: beatQuestLoadout(m.sp, st.lv, saved, wt).map(t => t.id),
      ...(wpn ? {
        wuid: wpn.uid
      } : {}),
      ...(subs.length ? {
        subs: subs.map(x => x.w.uid)
      } : {}),
      ...(wt.length ? {
        wt: Object.fromEntries(wt.map(t => [t.id, t]))
      } : {})
    };
  });
  const kind = boss.kind || 'boss';
  const maxRank = kind === 'minion' ? tier + 1 : kind === 'boss' ? tier + 2 : tier + 2;
  const foeTechs = [...beatQuestTechsOf(boss.sp)].filter(t => t.rank <= maxRank).sort((a, b) => a.rank - b.rank || a.power - b.power).slice(kind === 'minion' ? -3 : -5).map(t => t.id);
  const foe = {
    sp: boss.sp,
    name: boss.name,
    kind,
    hpMax: Math.round(boss.hp * BEAT_QUEST_TIER_POWER.hp[beatQuestTierOf(tier)]),
    hp: 0,
    speed: boss.speed,
    techs: foeTechs,
    atk: boss.atk
  };
  foe.hp = foe.hpMax;
  const st = {
    v: 1,
    bossId: boss.id,
    songId: boss.songId,
    tier,
    members,
    foe,
    round: 1,
    queue: [],
    log: [],
    dealt: 0,
    over: null
  };
  st.queue = beatQuestTurnOrder(st);
  return st;
};
const beatQuestTurnOrder = st => {
  const list = [...st.members.map((m, i) => ({
    who: 'ally',
    i,
    speed: m.speed,
    up: m.hp > 0
  })), {
    who: 'foe',
    i: 0,
    speed: st.foe.speed,
    up: st.foe.hp > 0
  }];
  return list.filter(x => x.up).sort((a, b) => b.speed - a.speed || (a.who === 'ally' ? -1 : 1)).map(({
    who,
    i
  }) => ({
    who,
    i
  }));
};
const beatQuestTechById = (sp, id, m = null) => typeof id === 'string' && id.startsWith('wq:') ? m && m.wt && m.wt[id] || null : beatQuestTechsOf(sp).find(t => t.id === id) || null;
const beatQuestTurnNow = st => st && !st.over && st.queue.length ? st.queue[0] : null;
const beatQuestFoeTechNow = st => {
  const ids = st.foe.techs;
  if (!ids.length) return null;
  const k = beatQuestHash(`${st.bossId}|${st.round}`) % ids.length;
  return beatQuestTechById(st.foe.sp, ids[k]);
};
const beatQuestFoeAim = st => {
  let best = -1,
    i0 = 0;
  st.members.forEach((m, i) => {
    if (m.hp > best) {
      best = m.hp;
      i0 = i;
    }
  });
  return i0;
};
const beatQuestLessonOf = st => {
  const no = st && st.run ? Number(st.run.story) || 0 : 0;
  return {
    hpFloor: no === 1 ? 1 : 0,
    foeAtk: no === 2 && st.run.step === 0 ? 0.5 : 1
  };
};
const beatQuestTurnApply = (st0, perf, techId) => {
  const st = JSON.parse(JSON.stringify(st0));
  const now = beatQuestTurnNow(st);
  if (!now) return st;
  const p = perf && typeof perf === 'object' ? perf : {
    rate: perf,
    crit: false
  };
  const r = beatQuestEffOf(p.rate);
  const raw = Math.max(0, Math.min(1, Number(p.rate) || 0));
  if (now.who === 'ally' && techId === BEAT_QUEST_REST_ID) {
    const m = st.members[now.i];
    const g0 = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
    m.guts = Math.min(BEAT_QUEST_GUTS_MAX, g0 + BEAT_QUEST_GUTS_REST);
    st.log.push({
      k: 'rest',
      i: now.i,
      v: m.guts - g0
    });
  } else if (now.who === 'ally') {
    const m = st.members[now.i];
    const t = beatQuestTechById(m.sp, techId, m);
    const fx = m.fx || {};
    if (Number.isFinite(m.guts) && t) m.guts = Math.max(0, m.guts - beatQuestTechCost(t));
    const GC = BEAT_QUEST_GEAR_CAP;
    const streak = fx.streak && t && m.lastTech === t.id ? Math.min(GC.streakMax, (m.streak || 0) + 1) : 0;
    m.lastTech = t ? t.id : '';
    m.streak = streak;
    const ringRate = Number.isFinite(p.base) ? Math.max(0, Math.min(1, p.base)) : raw;
    const gambleHit = !!fx.gamble && ringRate >= GC.gambleAt;
    const num = v => Number.isFinite(v) ? Math.max(0, v) : 0;
    const SC = BEAT_QUEST_SET_CHAIN;
    const chainHit = !!fx.chain && t && (m.chain || 0) >= SC.need;
    if (fx.chain && t) m.chain = chainHit ? 0 : ringRate >= SC.at ? (m.chain || 0) + 1 : 0;
    const inscAdd = num(fx.marvUp) * Math.max(0, Math.min(1, num(p.marv))) + (p.full === true ? num(fx.fullUp) : 0) + (chainHit ? SC.up : 0);
    const gearMul = beatQuestGearAtkMul(fx, streak * GC.streakStep + (gambleHit ? GC.gambleUp : 0) + inscAdd) / beatQuestGearAtkMul(fx) * (fx.gamble && !gambleHit ? GC.gambleDown : 1);
    const habitMul = (t && t.habit === 'heavy' ? 1.2 : 1) * (p.crit ? 2 : 1);
    if (fx.healer) {
      let healed = 0;
      st.members.forEach(x => {
        if (x.hp > 0) {
          const h = Math.min(x.hpMax - x.hp, Math.round(x.hpMax * 0.12 * (0.5 + Math.min(1, r))));
          x.hp += h;
          healed += h;
        }
      });
      st.log.push({
        k: 'heal',
        i: now.i,
        tech: t ? t.name : '',
        rate: Math.round(raw * 100),
        v: healed
      });
    } else {
      const dmg = Math.round(m.atk * (t ? t.power : 10) * 0.5 * (beatQuestTechMul(p.rate, beatQuestStarsOf(t)) + beatQuestSaeOf(p)) * habitMul * gearMul);
      st.foe.hp = Math.max(0, st.foe.hp - dmg);
      st.dealt += dmg;
      const drain = !!(t && t.habit === 'drain' && beatQuestTechMul(p.rate, beatQuestStarsOf(t)) >= 1.1);
      if (drain) st.foe.drained = true;
      st.log.push({
        k: 'ally',
        i: now.i,
        tech: t ? t.name : '',
        id: t ? t.id : '',
        habit: t ? t.habit : '',
        rate: Math.round(raw * 100),
        v: dmg,
        ...(p.jc ? {
          jc: p.jc
        } : {}),
        ...(p.crit ? {
          crit: true
        } : {}),
        ...(drain ? {
          drain: true
        } : {}),
        ...(streak ? {
          streak
        } : {}),
        ...(p.full === true ? {
          full: true
        } : {})
      });
    }
  } else {
    const t = beatQuestFoeTechNow(st);
    const target = beatQuestTechTarget(t);
    const drained = !!st.foe.drained;
    st.foe.drained = false;
    const up = st.members.filter(x => x.hp > 0);
    const guardUp = Math.max(0, ...up.map(x => x.fx && x.fx.guardUp || 0));
    const foeHurt = up.reduce((n, x) => n + (x.fx && x.fx.foeHurt || 0), 0);
    const power = Math.round((t ? t.power : 15) * 2.2 * BEAT_QUEST_FOE_HURT * st.foe.atk * BEAT_QUEST_TIER_POWER.atk[beatQuestTierOf(st.tier)] * (drained ? 0.75 : 1) * (1 + foeHurt));
    const lesson = beatQuestLessonOf(st);
    const hurt = Math.round(power * lesson.foeAtk * (1 - beatQuestGuardEff(p.rate, beatQuestStarsOf(t))) / beatQuestGuardDiv(guardUp));
    if (target === 'all') {
      const each = Math.round(hurt / 3);
      st.members.forEach(m => {
        if (m.hp > 0) m.hp = Math.max(lesson.hpFloor, m.hp - each);
      });
    }
    let aim = -1;
    if (target !== 'all') {
      aim = beatQuestFoeAim(st);
      st.members[aim].hp = Math.max(lesson.hpFloor, st.members[aim].hp - hurt);
    }
    st.log.push({
      k: 'foe',
      tech: t ? t.name : '',
      target,
      aim,
      rate: Math.round(r * 100),
      v: hurt,
      ...(p.jc ? {
        jc: p.jc
      } : {}),
      ...(drained ? {
        drained: true
      } : {})
    });
  }
  st.queue.shift();
  const bossFight = (st.foe.kind || 'boss') === 'boss';
  const overkill = bossFight && BEAT_QUEST_TURN_BOSSES.some(x => x.id === st.bossId);
  if (st.foe.hp <= 0 && !st.killed) st.killed = true;
  if (st.foe.hp <= 0 && !overkill) st.over = 'win';else if (st.members.every(m => m.hp <= 0)) st.over = 'lose';else {
    st.queue = st.queue.filter(q => q.who === 'foe' ? st.foe.hp > 0 : st.members[q.i].hp > 0);
    if (!st.queue.length && bossFight && st.round >= BEAT_QUEST_BOSS_ROUNDS) st.over = st.killed ? 'win' : 'time';else if (!st.queue.length) {
      st.round += 1;
      st.queue = beatQuestTurnOrder(st);
      st.members.forEach(m => {
        if (Number.isFinite(m.guts)) m.guts = Math.min(BEAT_QUEST_GUTS_MAX, m.guts + Math.round(BEAT_QUEST_GUTS_REGEN * (m.fx && m.fx.gutsUp || 1)));
      });
    }
  }
  return st;
};
const BEAT_QUEST_RUN_KINDS = Object.freeze({
  minion: Object.freeze({
    label: '手下',
    hp: 0.48,
    atk: 0.8,
    speed: 0,
    exp: 30
  }),
  elite: Object.freeze({
    label: 'エリート',
    hp: 0.75,
    atk: 1.1,
    speed: 6,
    exp: 60
  }),
  mimic: Object.freeze({
    label: 'ミミック',
    hp: 0.58,
    atk: 0.95,
    speed: 10,
    exp: 100
  }),
  boss: Object.freeze({
    label: 'ボス',
    hp: 1,
    atk: 1,
    speed: 0,
    exp: 60
  })
});
const BEAT_QUEST_RUN_HEAL = 0.25;
const beatQuestRunSecondKind = r => r < 0.2 ? 'mimic' : r < 0.5 ? 'elite' : 'minion';
const beatQuestRunPlan = ({
  party,
  boss,
  seed = 1
}) => {
  const rnd = beatQuestRng(seed);
  const mine = new Set(party.members.map(m => m.sp));
  const table = Object.keys(beatQuestTechTable());
  let pool = table.filter(sp => sp !== boss.sp && !mine.has(sp) && beatQuestMonOf(sp) && beatQuestTechsOf(sp).length >= 3);
  if (pool.length < 2) pool = table.filter(sp => sp !== boss.sp && !mine.has(sp));
  if (pool.length < 2) pool = table.filter(sp => sp !== boss.sp);
  const pickSp = () => pool.length ? pool.splice(Math.floor(rnd() * pool.length), 1)[0] : boss.sp;
  const mk = kind => {
    if (kind === 'boss') return {
      kind,
      id: boss.id,
      sp: boss.sp,
      name: boss.name,
      songId: boss.songId,
      hp: boss.hp,
      atk: boss.atk,
      speed: boss.speed
    };
    const sp = kind === 'mimic' ? BEAT_QUEST_MIMIC_SP : kind === 'minion' && rnd() < BEAT_QUEST_RARE_MINION.rate ? BEAT_QUEST_RARE_MINION.sp : pickSp();
    const k = BEAT_QUEST_RUN_KINDS[kind];
    const m = beatQuestMonOf(sp);
    const songId = beatQuestMinionSongOf(sp);
    return {
      kind,
      id: `${kind}-${sp}`,
      sp,
      name: m && m.name || sp,
      songId,
      hp: Math.round(boss.hp * k.hp),
      atk: Math.round(boss.atk * k.atk * 100) / 100,
      speed: beatQuestSpeedOf(sp, 1) + k.speed
    };
  };
  return [mk('minion'), mk(beatQuestRunSecondKind(rnd())), mk('boss')];
};
const beatQuestRunStart = ({
  party,
  boss,
  tier = 2,
  seed = 1,
  equip = null
}) => {
  const foes = beatQuestRunPlan({
    party,
    boss,
    seed
  });
  const battle = beatQuestTurnStart({
    party,
    boss: foes[0],
    tier,
    equip
  });
  battle.run = {
    step: 0,
    foes,
    exp: 0,
    bossDealt: 0,
    ended: false,
    gained: 0,
    seed: seed >>> 0
  };
  return battle;
};
const beatQuestRunSettle = st => {
  if (!st.over || !st.run || st.run.settled === st.run.step) return st;
  const kind = BEAT_QUEST_RUN_KINDS[st.foe.kind] || BEAT_QUEST_RUN_KINDS.boss;
  const gained = beatQuestFightExp(st, st.run.foes.map(f => f.kind));
  const last = st.run.step >= st.run.foes.length - 1;
  const extra = st.members.reduce((n, m) => n + (m.fx && m.fx.drop || 0), 0);
  const drop = (typeof beatQuestNoGear === 'function' ? beatQuestNoGear() : typeof BEAT_QUEST_TRIAL_NO_GEAR !== 'undefined' && BEAT_QUEST_TRIAL_NO_GEAR) ? [] : beatQuestDropChoices({
    won: st.over === 'win',
    mimic: st.over === 'win' && st.foe.kind === 'mimic',
    extra,
    tier: st.tier
  }, beatQuestRng(((st.run.seed || 1) ^ (st.run.step + 1) * 2654435761) >>> 0));
  const run = {
    ...st.run,
    exp: st.run.exp + gained,
    gained,
    bossDealt: st.run.bossDealt + (st.foe.kind === 'boss' ? st.dealt : 0),
    ended: st.over === 'lose' || last,
    settled: st.run.step,
    drop,
    dropTaken: ''
  };
  return {
    ...st,
    run
  };
};
const beatQuestRunNext = (st, party, equip = null) => {
  const run = st && st.run;
  if (!run || st.over !== 'win' || run.ended) return st;
  const carry = st.members.map(m => ({
    hp: Math.min(m.hpMax, m.hp + Math.round(m.hpMax * BEAT_QUEST_RUN_HEAL))
  }));
  const next = beatQuestTurnStart({
    party,
    boss: run.foes[run.step + 1],
    tier: st.tier,
    carry,
    equip
  });
  next.run = {
    ...run,
    step: run.step + 1,
    gained: 0,
    drop: [],
    dropTaken: ''
  };
  return next;
};
const BEAT_QUEST_GEAR_KEY = 'mh_beat_quest_gear_v1';
const BEAT_QUEST_LOADOUT_KEY = 'mh_beat_quest_loadout_v1';
const BEAT_QUEST_GEAR_MAX = 60;
const BEAT_QUEST_UI_KEY = 'mh_beat_quest_ui_v1';
const BEAT_QUEST_CODEX_KEY = 'mh_beat_quest_gear_book_v1';
const beatQuestNormalizeCodex = raw => {
  const got = {};
  if (raw && raw.got && typeof raw.got === 'object' && !Array.isArray(raw.got)) for (const [k, v] of Object.entries(raw.got)) {
    if (!/^[a-z0-9_]{1,40}$/.test(k) || !Number.isFinite(v) || v < 1) continue;
    got[k] = Math.min(9999, Math.floor(v));
    if (Object.keys(got).length >= 600) break;
  }
  return {
    got
  };
};
const beatQuestCodexGot = (codex, gear) => new Set([...Object.keys(codex && codex.got || {}), ...(gear && gear.items || []).map(it => it.base)]);
const BEAT_QUEST_GEAR_SORTS = Object.freeze(['new', 'rarity', 'power']);
const beatQuestNormalizeUi = raw => {
  const sort = raw && BEAT_QUEST_GEAR_SORTS.includes(raw.sort) ? raw.sort : 'new';
  const seen = raw && Array.isArray(raw.seen) ? [...new Set(raw.seen.filter(u => typeof u === 'string' && /^[\w-]{1,40}$/.test(u)))].slice(-400) : [];
  return {
    sort,
    seen
  };
};
const BEAT_QUEST_GEAR_SLOTS = Object.freeze([Object.freeze({
  id: 'weapon',
  name: '武器'
}), Object.freeze({
  id: 'charm',
  name: 'お守り'
}), Object.freeze({
  id: 'deco',
  name: '飾り'
}), Object.freeze({
  id: 'inst',
  name: '楽器'
})]);
const BEAT_QUEST_RARITIES = Object.freeze([Object.freeze({
  id: 'N',
  name: 'ふつう',
  weight: 55,
  color: '#e2e8f0'
}), Object.freeze({
  id: 'U',
  name: 'レア',
  weight: 30,
  color: '#60a5fa'
}), Object.freeze({
  id: 'R',
  name: 'エピック',
  weight: 12,
  color: '#c084fc'
}), Object.freeze({
  id: 'L',
  name: '伝説',
  weight: 3,
  color: '#fb923c'
})]);
const BEAT_QUEST_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_RARITIES.map(r => [r.id, r])));
const BEAT_QUEST_GEAR_BASES = Object.freeze([Object.freeze({
  id: 'plain_sword',
  slot: 'weapon',
  rarity: 'N',
  name: '木の剣',
  fx: {
    atk: 0.08
  },
  gain: '攻撃 +8%',
  cost: ''
}), Object.freeze({
  id: 'plain_charm',
  slot: 'charm',
  rarity: 'N',
  name: '草のお守り',
  fx: {
    hp: 0.1
  },
  gain: '体力 +10%',
  cost: ''
}), Object.freeze({
  id: 'twin_bell',
  slot: 'inst',
  rarity: 'U',
  name: '二刀の鈴',
  fx: {
    outer: 1
  },
  gain: '外側のレーンの成績を2倍に数える',
  cost: '内側のレーンは0に数える'
}), Object.freeze({
  id: 'combo_gauntlet',
  slot: 'weapon',
  rarity: 'U',
  name: '連打の手甲',
  fx: {
    streak: 1
  },
  gain: '同じ技を続けると威力 +20%ずつ',
  cost: '別の技で戻る'
}), Object.freeze({
  id: 'hold_staff',
  slot: 'inst',
  rarity: 'U',
  name: '長押しの杖',
  fx: {
    hold: 1
  },
  gain: '長押しの成績を2倍に数える',
  cost: 'タップは半分に数える'
}), Object.freeze({
  id: 'flick_wing',
  slot: 'inst',
  rarity: 'U',
  name: 'フリックの羽',
  fx: {
    flick: 1
  },
  gain: 'フリックの成績を2倍に数える',
  cost: 'ほかは 0.8倍に数える'
}), Object.freeze({
  id: 'heavy_shield',
  slot: 'charm',
  rarity: 'R',
  name: '重い盾',
  fx: {
    guardUp: 0.15,
    atk: -0.2
  },
  gain: '防ぎ +15%',
  cost: '攻撃 −20%'
}), Object.freeze({
  id: 'gamble_ring',
  slot: 'deco',
  rarity: 'R',
  name: '賭けの指輪',
  fx: {
    gamble: 1
  },
  gain: '成績95%以上でダメージ +60%',
  cost: '未満は半分'
}), Object.freeze({
  id: 'heal_flower',
  slot: 'charm',
  rarity: 'R',
  name: '癒しの花',
  fx: {
    healer: 1
  },
  gain: '技で全員の体力が戻る',
  cost: '攻撃できない'
}), Object.freeze({
  id: 'mu_horn',
  slot: 'deco',
  rarity: 'L',
  name: 'ムーの角笛',
  fx: {
    gutsUp: 1.5,
    foeHurt: 0.2
  },
  gain: 'ガッツの戻り 1.5倍',
  cost: '敵の技のダメージ +20%'
}), Object.freeze({
  id: 'cursed_mask',
  slot: 'deco',
  rarity: 'L',
  name: '呪いの仮面',
  fx: {
    drop: 1,
    foeHurt: 0.3
  },
  gain: '落とし物の候補が1つ増える',
  cost: '敵の技のダメージ +30%(呪い)'
}), Object.freeze({
  id: 'drum_stick',
  slot: 'weapon',
  rarity: 'U',
  name: '太鼓のばち',
  fx: {
    atk: 0.05
  },
  gain: '攻撃 +5%',
  cost: '',
  set: 'perc'
}), Object.freeze({
  id: 'stone_pendant',
  slot: 'charm',
  rarity: 'U',
  name: '石の胸飾り',
  fx: {
    atk: 0.05
  },
  gain: '攻撃 +5%',
  cost: '',
  set: 'perc'
}), Object.freeze({
  id: 'metronome',
  slot: 'inst',
  rarity: 'U',
  name: 'メトロノーム',
  fx: {
    atk: 0.05
  },
  gain: '攻撃 +5%',
  cost: '',
  set: 'perc'
})]);
const BEAT_QUEST_GEAR_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_GEAR_BASES.map(b => [b.id, b])));
const BEAT_QUEST_INSCS = Object.freeze([Object.freeze({
  id: 'atk',
  name: '攻撃',
  max: 25,
  fx: 'atk',
  live: true
}), Object.freeze({
  id: 'hp',
  name: '体力',
  max: 30,
  fx: 'hp',
  live: true
}), Object.freeze({
  id: 'guard',
  name: '防ぎ',
  max: 15,
  fx: 'guardUp',
  live: true
}), Object.freeze({
  id: 'hold',
  name: '長押し',
  max: 35,
  fx: 'holdUp',
  live: true
}), Object.freeze({
  id: 'flick',
  name: 'フリック',
  max: 35,
  fx: 'flickUp',
  live: true
}), Object.freeze({
  id: 'outer',
  name: '外側レーン',
  max: 30,
  fx: 'outerUp',
  live: true
}), Object.freeze({
  id: 'tech',
  name: '技の威力',
  max: 30,
  fx: '',
  live: false
}), Object.freeze({
  id: 'marv',
  name: 'MARVELOUS',
  max: 40,
  fx: 'marvUp',
  live: true
}), Object.freeze({
  id: 'great',
  name: 'GREAT 救い',
  max: 30,
  fx: 'greatUp',
  live: true
}), Object.freeze({
  id: 'full',
  name: 'フルコンボ',
  max: 50,
  fx: 'fullUp',
  live: true
})]);
const BEAT_QUEST_INSC_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_INSCS.map(x => [x.id, x])));
const BEAT_QUEST_INSC_RULE = Object.freeze({
  N: Object.freeze({
    n: [0, 1],
    lo: 0.3,
    hi: 0.6
  }),
  U: Object.freeze({
    n: [1, 2],
    lo: 0.4,
    hi: 0.75
  }),
  R: Object.freeze({
    n: [2, 3],
    lo: 0.55,
    hi: 0.9
  }),
  L: Object.freeze({
    n: [3, 3],
    lo: 0.7,
    hi: 1
  })
});
const BEAT_QUEST_INSC_SLOTS = 3;
const beatQuestNormalizeInsc = (raw, lb = false) => {
  const out = [],
    seen = new Set();
  if (Array.isArray(raw)) for (const x of raw) {
    const d = x && BEAT_QUEST_INSC_BY_ID[x.id];
    if (!d || seen.has(d.id) || !Number.isFinite(x.v) || x.v < 1) continue;
    seen.add(d.id);
    out.push({
      id: d.id,
      v: Math.min(d.max, Math.floor(x.v))
    });
    if (out.length >= BEAT_QUEST_INSC_SLOTS + (lb ? 1 : 0)) break;
  }
  return out;
};
const beatQuestRollInsc = (rarity, rnd = Math.random) => {
  const rule = BEAT_QUEST_INSC_RULE[rarity] || BEAT_QUEST_INSC_RULE.N;
  const n = rule.n[0] + Math.floor(rnd() * (rule.n[1] - rule.n[0] + 1)) % (rule.n[1] - rule.n[0] + 1);
  const pool = BEAT_QUEST_INSCS.filter(x => x.live),
    out = [];
  for (let i = 0; i < n && pool.length; i++) {
    const d = pool.splice(Math.floor(rnd() * pool.length) % pool.length, 1)[0];
    out.push({
      id: d.id,
      v: Math.max(1, Math.round(d.max * (rule.lo + rnd() * (rule.hi - rule.lo))))
    });
  }
  return out;
};
const BEAT_QUEST_FORGE = Object.freeze({
  plusMax: 10,
  stepUp: 0.08,
  cost: Object.freeze([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]),
  rate: Object.freeze([1, 1, 1, 1, 1, 0.8, 0.7, 0.6, 0.5, 0.4]),
  salvage: Object.freeze({
    N: 2,
    U: 4,
    R: 8,
    L: 15
  }),
  starMax: 3,
  starUp: 0.3,
  inscStarUp: 0.1,
  evolve: Object.freeze([Object.freeze({
    stone: 2,
    shard: 40
  }), Object.freeze({
    stone: 4,
    shard: 80
  })]),
  fuseNeed: 3,
  fuseUp: Object.freeze({
    N: 'U',
    U: 'R'
  }),
  rerollMul: 3
});
const BEAT_QUEST_MATS_KEY = 'mh_beat_quest_mats_v1';
const beatQuestMatNum = v => Number.isFinite(v) ? Math.max(0, Math.min(9999999, Math.floor(v))) : 0;
const beatQuestNormalizeMats = raw => ({
  shard: beatQuestMatNum(raw && raw.shard),
  stone: beatQuestMatNum(raw && raw.stone),
  soul: beatQuestMatNum(raw && raw.soul),
  keeper: beatQuestMatNum(raw && raw.keeper)
});
const BEAT_QUEST_AWAKE_WEEKLY = Object.freeze({
  soul: 3,
  keeper: 1,
  keeperDepth: 20
});
const beatQuestAwakeMatsOn = () => typeof BEAT_QUEST_RELEASE !== 'undefined' && BEAT_QUEST_RELEASE === true && !(typeof BEAT_QUEST_TRIAL_NO_GEAR !== 'undefined' && BEAT_QUEST_TRIAL_NO_GEAR);
const BEAT_QUEST_WEEKLY_KEY = 'mh_beat_quest_weekly_v1';
const beatQuestNormalizeWeekly = (raw, week) => {
  const fresh = {
    v: 1,
    week,
    soul: 0,
    keeper: 0
  };
  if (raw === null || raw === undefined) return fresh;
  const okNum = n => Number.isFinite(n) && n >= 0;
  if (typeof raw !== 'object' || Array.isArray(raw) || typeof raw.week !== 'string' || !okNum(raw.soul) || !okNum(raw.keeper)) return {
    v: 1,
    week,
    soul: BEAT_QUEST_AWAKE_WEEKLY.soul,
    keeper: BEAT_QUEST_AWAKE_WEEKLY.keeper,
    broken: true
  };
  if (raw.week !== week) return fresh;
  return {
    v: 1,
    week,
    soul: Math.min(BEAT_QUEST_AWAKE_WEEKLY.soul, Math.floor(raw.soul)),
    keeper: Math.min(BEAT_QUEST_AWAKE_WEEKLY.keeper, Math.floor(raw.keeper))
  };
};
const beatQuestAwakeGrant = (mats, weeklyRaw, week, kind) => {
  const w = beatQuestNormalizeWeekly(weeklyRaw, week),
    cap = BEAT_QUEST_AWAKE_WEEKLY[kind];
  if (!cap) return null;
  if (w.broken) return {
    got: false,
    weekly: {
      v: 1,
      week,
      soul: w.soul,
      keeper: w.keeper
    }
  };
  if (w[kind] >= cap) return null;
  const m = beatQuestNormalizeMats(mats);
  return {
    got: true,
    mats: {
      ...m,
      [kind]: beatQuestMatNum(m[kind] + 1)
    },
    weekly: {
      v: 1,
      week,
      soul: w.soul,
      keeper: w.keeper,
      [kind]: w[kind] + 1
    }
  };
};
const beatQuestEndlessKeeperOk = last => {
  if (!last || last.course !== 'endless' || last.assisted || last.preview || last.crossed) return false;
  const depth = Number(last.v2 ? last.played : last.cleared);
  return Number.isFinite(depth) && depth >= BEAT_QUEST_AWAKE_WEEKLY.keeperDepth;
};
const BEAT_QUEST_PLUS_KEYS = Object.freeze(['atk', 'hp', 'guardUp', 'holdUp', 'flickUp', 'outerUp']);
const beatQuestPlusMul = plus => 1 + BEAT_QUEST_FORGE.stepUp * Math.max(0, Math.min(BEAT_QUEST_FORGE.plusMax, Math.floor(Number(plus) || 0)));
const beatQuestItemFx = it => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
  if (!b) return {};
  const pm = beatQuestPlusMul(it.plus),
    stars = Math.max(0, (it.star || 1) - 1),
    mul = pm * (1 + BEAT_QUEST_FORGE.starUp * stars),
    inscMul = pm * (1 + BEAT_QUEST_FORGE.inscStarUp * stars),
    fx = {};
  for (const [k, v] of Object.entries(b.fx)) fx[k] = BEAT_QUEST_PLUS_KEYS.includes(k) && v > 0 ? Math.round(v * mul * 1000) / 1000 : v;
  for (const x of Array.isArray(it.insc) ? it.insc : []) {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    if (d && d.fx) fx[d.fx] = Math.round(((fx[d.fx] || 0) + x.v / 100 * inscMul) * 1000) / 1000;
  }
  return fx;
};
const beatQuestCanEnhance = it => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
  return !!b && (BEAT_QUEST_PLUS_KEYS.some(k => b.fx[k] > 0) || Array.isArray(it.insc) && it.insc.some(x => BEAT_QUEST_INSC_BY_ID[x.id] && BEAT_QUEST_INSC_BY_ID[x.id].fx));
};
const beatQuestEnhance = (gear, mats, uid, rnd = Math.random) => {
  const it = gear.items.find(x => x.uid === uid);
  if (!it || !beatQuestCanEnhance(it)) return null;
  const plus = it.plus || 0;
  if (plus >= BEAT_QUEST_FORGE.plusMax) return null;
  const cost = BEAT_QUEST_FORGE.cost[plus];
  if (mats.shard < cost) return null;
  const ok = rnd() < BEAT_QUEST_FORGE.rate[plus];
  return {
    gear: ok ? {
      items: gear.items.map(x => x.uid === uid ? {
        ...x,
        plus: plus + 1
      } : x)
    } : gear,
    mats: {
      ...mats,
      shard: mats.shard - cost
    },
    result: ok ? 'ok' : 'fail'
  };
};
const beatQuestSalvageGain = it => it ? BEAT_QUEST_FORGE.salvage[it.rarity] || 0 : 0;
const beatQuestSalvage = (gear, loadout, mats, uids) => {
  const worn = new Set(Object.values(loadout || {}).flatMap(v => Object.values(v))),
    want = new Set(uids);
  const gone = gear.items.filter(it => want.has(it.uid) && !it.lock && !worn.has(it.uid));
  if (!gone.length) return null;
  const goneSet = new Set(gone.map(it => it.uid)),
    gained = gone.reduce((a, it) => a + beatQuestSalvageGain(it), 0);
  return {
    gear: {
      items: gear.items.filter(it => !goneSet.has(it.uid))
    },
    mats: beatQuestNormalizeMats({
      ...mats,
      shard: mats.shard + gained
    }),
    gained,
    count: gone.length
  };
};
const beatQuestItemName = it => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
  return b ? `${it.star === 3 ? '極・' : it.star === 2 ? '真・' : ''}${b.name}` : '';
};
const beatQuestEvolveCost = it => it ? BEAT_QUEST_FORGE.evolve[(it.star || 1) - 1] || null : null;
const beatQuestEvolve = (gear, mats, uid) => {
  const it = gear.items.find(x => x.uid === uid),
    cost = beatQuestEvolveCost(it);
  if (!it || !cost || !beatQuestCanEnhance(it) || (it.plus || 0) < BEAT_QUEST_FORGE.plusMax || mats.stone < cost.stone || mats.shard < cost.shard) return null;
  return {
    gear: {
      items: gear.items.map(x => {
        if (x.uid !== uid) return x;
        const {
          plus,
          ...rest
        } = x;
        return {
          ...rest,
          star: (x.star || 1) + 1
        };
      })
    },
    mats: {
      ...mats,
      stone: mats.stone - cost.stone,
      shard: mats.shard - cost.shard
    }
  };
};
const beatQuestLimitFodder = (gear, loadout, uid) => {
  const it = gear.items.find(x => x.uid === uid);
  if (!it || it.lb) return null;
  const worn = new Set(Object.values(loadout || {}).flatMap(v => Object.values(v)));
  const pool = gear.items.filter(x => x.uid !== uid && x.base === it.base && !x.lock && !worn.has(x.uid) && !x.lb);
  pool.sort((a, c) => (a.star || 1) - (c.star || 1) || (a.plus || 0) - (c.plus || 0));
  return pool[0] || null;
};
const beatQuestLimitBreak = (gear, loadout, uid) => {
  const f = beatQuestLimitFodder(gear, loadout, uid);
  if (!f) return null;
  return {
    gear: {
      items: gear.items.filter(x => x.uid !== f.uid).map(x => x.uid === uid ? {
        ...x,
        lb: true
      } : x)
    },
    used: f.uid
  };
};
const beatQuestFuseSlots = rarity => {
  const up = BEAT_QUEST_FORGE.fuseUp[rarity];
  return up ? BEAT_QUEST_GEAR_SLOTS.filter(s => BEAT_QUEST_GEAR_BASES.some(b => b.rarity === up && b.slot === s.id)).map(s => s.id) : [];
};
const beatQuestFuse = (gear, loadout, uids, slot, newUid, rnd = Math.random) => {
  const worn = new Set(Object.values(loadout || {}).flatMap(v => Object.values(v)));
  const ids = [...new Set(uids)],
    src = ids.map(u => gear.items.find(x => x.uid === u));
  if (ids.length !== BEAT_QUEST_FORGE.fuseNeed || src.some(x => !x || x.lock || worn.has(x.uid)) || !src.every(x => x.rarity === src[0].rarity)) return null;
  const up = BEAT_QUEST_FORGE.fuseUp[src[0].rarity],
    pool = BEAT_QUEST_GEAR_BASES.filter(b => b.rarity === up && b.slot === slot);
  if (!up || !pool.length || typeof newUid !== 'string' || !BEAT_QUEST_UID_RE.test(newUid) || gear.items.some(x => x.uid === newUid)) return null;
  const base = pool[Math.floor(rnd() * pool.length) % pool.length],
    gone = new Set(ids);
  return {
    gear: {
      items: [...gear.items.filter(x => !gone.has(x.uid)), {
        uid: newUid,
        base: base.id,
        rarity: base.rarity,
        insc: beatQuestRollInsc(base.rarity, rnd)
      }]
    },
    base: base.id,
    uid: newUid
  };
};
const beatQuestInscSlots = it => BEAT_QUEST_INSC_SLOTS + (it && it.lb ? 1 : 0);
const beatQuestRerollCost = it => it ? (BEAT_QUEST_FORGE.salvage[it.rarity] || 0) * BEAT_QUEST_FORGE.rerollMul : 0;
const beatQuestInheritDonors = (gear, loadout, toUid) => {
  const worn = new Set(Object.values(loadout || {}).flatMap(v => Object.values(v)));
  return gear.items.filter(x => x.uid !== toUid && !x.lock && !worn.has(x.uid) && Array.isArray(x.insc) && x.insc.length);
};
const beatQuestInherit = (gear, loadout, mats, fromUid, inscId, toUid) => {
  const to = gear.items.find(x => x.uid === toUid),
    from = beatQuestInheritDonors(gear, loadout, toUid).find(x => x.uid === fromUid);
  const x = from && from.insc.find(y => y.id === inscId),
    have = to && to.insc || [];
  if (!to || !x || have.some(y => y.id === inscId) || have.length >= beatQuestInscSlots(to)) return null;
  const cost = beatQuestRerollCost(from);
  if (mats.shard < cost) return null;
  return {
    gear: {
      items: gear.items.filter(y => y.uid !== fromUid).map(y => y.uid === toUid ? {
        ...y,
        insc: [...have, {
          id: x.id,
          v: x.v
        }]
      } : y)
    },
    mats: {
      ...mats,
      shard: mats.shard - cost
    }
  };
};
const beatQuestReroll = (gear, mats, uid, inscId, rnd = Math.random) => {
  const it = gear.items.find(x => x.uid === uid),
    have = it && it.insc || [],
    at = have.findIndex(y => y.id === inscId);
  const cost = beatQuestRerollCost(it);
  if (!it || at < 0 || mats.shard < cost) return null;
  const pool = BEAT_QUEST_INSCS.filter(d => d.live && !have.some(y => y.id === d.id));
  if (!pool.length) return null;
  const d = pool[Math.floor(rnd() * pool.length) % pool.length],
    rule = BEAT_QUEST_INSC_RULE[it.rarity] || BEAT_QUEST_INSC_RULE.N;
  const next = {
    id: d.id,
    v: Math.max(1, Math.round(d.max * (rule.lo + rnd() * (rule.hi - rule.lo))))
  };
  return {
    gear: {
      items: gear.items.map(y => y.uid === uid ? {
        ...y,
        insc: have.map((z, i) => i === at ? next : z)
      } : y)
    },
    mats: {
      ...mats,
      shard: mats.shard - cost
    },
    made: next
  };
};
const BEAT_QUEST_UID_RE = /^[\w-]{1,40}$/;
const beatQuestNormalizeGear = raw => {
  const list = raw && Array.isArray(raw.items) ? raw.items : [];
  const seen = new Set();
  const items = [];
  for (const it of list) {
    if (!it || typeof it !== 'object' || typeof it.uid !== 'string' || !BEAT_QUEST_UID_RE.test(it.uid) || seen.has(it.uid)) continue;
    const b = BEAT_QUEST_GEAR_BY_ID[it.base];
    if (!b) continue;
    const plus = Number.isFinite(it.plus) ? Math.max(0, Math.min(BEAT_QUEST_FORGE.plusMax, Math.floor(it.plus))) : 0;
    const insc = beatQuestNormalizeInsc(it.insc, it.lb === true);
    const star = Number.isFinite(it.star) ? Math.max(1, Math.min(BEAT_QUEST_FORGE.starMax, Math.floor(it.star))) : 1;
    seen.add(it.uid);
    items.push({
      uid: it.uid,
      base: b.id,
      rarity: b.rarity,
      ...(it.lock === true ? {
        lock: true
      } : {}),
      ...(plus ? {
        plus
      } : {}),
      ...(star > 1 ? {
        star
      } : {}),
      ...(it.lb === true ? {
        lb: true
      } : {}),
      ...(insc.length ? {
        insc
      } : {})
    });
    if (items.length >= BEAT_QUEST_GEAR_MAX) break;
  }
  return {
    items
  };
};
const beatQuestNormalizeLoadout = (raw, gear) => {
  const byUid = new Map((gear && gear.items ? gear.items : []).map(it => [it.uid, it]));
  const used = new Set();
  const out = {};
  if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw)) {
    const keyOk = typeof beatQuestKeyOk === 'function' ? beatQuestKeyOk(k) : typeof k === 'string';
    if (!keyOk || !v || typeof v !== 'object') continue;
    const slots = {};
    for (const s of BEAT_QUEST_GEAR_SLOTS) {
      const it = byUid.get(v[s.id]);
      if (it && !used.has(it.uid) && BEAT_QUEST_GEAR_BY_ID[it.base].slot === s.id) {
        slots[s.id] = it.uid;
        used.add(it.uid);
      }
    }
    for (const s of BEAT_QUEST_GEAR_SLOTS) {
      const it = byUid.get(v[s.id]);
      const to = it && BEAT_QUEST_GEAR_BY_ID[it.base].slot;
      if (it && !used.has(it.uid) && to !== s.id && !slots[to]) {
        slots[to] = it.uid;
        used.add(it.uid);
      }
    }
    if (Object.keys(slots).length) out[k] = slots;
  }
  return out;
};
const BEAT_QUEST_SETS = Object.freeze([Object.freeze({
  id: 'perc',
  name: '打楽器の組',
  bases: Object.freeze(['drum_stick', 'stone_pendant', 'metronome']),
  two: Object.freeze({
    tapUp: 0.1
  }),
  three: Object.freeze({
    chain: 1
  }),
  twoText: 'タップの成績 +10%',
  threeText: '3回続けて成績90%以上で次の技 ×1.5',
  twoShort: 'タップ +10%',
  threeShort: '連続で ×1.5'
})]);
const BEAT_QUEST_SET_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_SETS.map(x => [x.id, x])));
const BEAT_QUEST_SET_CHAIN = Object.freeze({
  at: 0.9,
  need: 3,
  up: 0.5
});
const beatQuestSetsOn = (loadout, gear, memberKey) => {
  const slots = loadout && loadout[memberKey] || {};
  const byUid = new Map((gear && gear.items ? gear.items : []).map(it => [it.uid, it]));
  const got = {};
  for (const sl of BEAT_QUEST_GEAR_SLOTS) {
    const it = byUid.get(slots[sl.id]);
    const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
    if (b && b.set && BEAT_QUEST_SET_BY_ID[b.set]) (got[b.set] = got[b.set] || new Set()).add(b.id);
  }
  return BEAT_QUEST_SETS.filter(x => got[x.id]).map(x => ({
    id: x.id,
    name: x.name,
    n: got[x.id].size,
    max: x.bases.length
  }));
};
const BEAT_QUEST_FX_SUM_KEYS = Object.freeze(['atk', 'hp', 'drop', 'foeHurt', 'guardUp', 'holdUp', 'flickUp', 'outerUp', 'marvUp', 'fullUp', 'greatUp', 'tapUp']);
const beatQuestGearFx = (loadout, gear, memberKey) => {
  const slots = loadout && loadout[memberKey] || {};
  const byUid = new Map((gear && gear.items ? gear.items : []).map(it => [it.uid, it]));
  const fx = {};
  const add = (k, v) => {
    fx[k] = BEAT_QUEST_FX_SUM_KEYS.includes(k) ? (fx[k] || 0) + v : v;
  };
  for (const s of BEAT_QUEST_GEAR_SLOTS) {
    const it = byUid.get(slots[s.id]);
    const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
    if (!b) continue;
    for (const [k, v] of Object.entries(beatQuestItemFx(it))) add(k, v);
  }
  for (const on of beatQuestSetsOn(loadout, gear, memberKey)) {
    const d = BEAT_QUEST_SET_BY_ID[on.id];
    if (on.n >= 2) for (const [k, v] of Object.entries(d.two)) add(k, v);
    if (on.n >= 3) for (const [k, v] of Object.entries(d.three)) add(k, v);
  }
  return fx;
};
const BEAT_QUEST_RARITY_RANK = Object.freeze({
  N: 0,
  U: 1,
  R: 2,
  L: 3
});
const beatQuestGearScore = base => base ? (BEAT_QUEST_RARITY_RANK[base.rarity] || 0) * 100 + Math.round(((base.fx.atk || 0) + (base.fx.hp || 0) * 0.5 + (base.fx.guardUp || 0) * 0.5) * 100) : -1;
const beatQuestItemScore = it => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
  if (!b) return -1;
  const fx = beatQuestItemFx(it),
    n = k => Number.isFinite(fx[k]) ? fx[k] : 0;
  return (BEAT_QUEST_RARITY_RANK[b.rarity] || 0) * 1000 + Math.round((n('atk') + (n('hp') + n('guardUp') + n('marvUp')) * 0.5 + (n('holdUp') + n('flickUp') + n('outerUp') + n('fullUp') + n('greatUp')) * 0.25) * 1000) / 10;
};
const beatQuestAutoEquip = (loadout, gear, memberKey) => {
  const items = gear && Array.isArray(gear.items) ? gear.items : [];
  const byUid = new Map(items.map(it => [it.uid, it]));
  const others = new Set(Object.entries(loadout || {}).filter(([k]) => k !== memberKey).flatMap(([, v]) => Object.values(v)));
  const mine = {
    ...(loadout && loadout[memberKey] || {})
  };
  for (const s of BEAT_QUEST_GEAR_SLOTS) {
    const scoreOf = beatQuestItemScore;
    const cur = byUid.get(mine[s.id]);
    let best = cur || null,
      bestScore = cur ? scoreOf(cur) : -1;
    for (const it of items) {
      const b = BEAT_QUEST_GEAR_BY_ID[it.base];
      if (!b || b.slot !== s.id || others.has(it.uid)) continue;
      const sc = scoreOf(it);
      if (sc > bestScore) {
        best = it;
        bestScore = sc;
      }
    }
    if (best) mine[s.id] = best.uid;
  }
  return beatQuestNormalizeLoadout({
    ...(loadout || {}),
    [memberKey]: mine
  }, gear);
};
const beatQuestGearPerf = (perf, fx, notes, habit) => {
  if (!fx || !Array.isArray(notes) || !notes.length || !(fx.outer || fx.hold || fx.flick || fx.holdUp || fx.flickUp || fx.outerUp || fx.greatUp || fx.tapUp)) return perf;
  const W = habit === 'sure' ? BEAT_QUEST_RATE_W_SURE : BEAT_QUEST_RATE_W;
  const gp = Number.isFinite(fx.greatUp) ? Math.max(0, Math.min(1, fx.greatUp)) : 0;
  let sum = 0;
  for (const n of notes) {
    let v = n.j === 'GREAT' && gp > 0 ? W.GREAT + gp * (W.EXCELLENT - W.GREAT) : W[n.j] || 0;
    if (fx.outer) v *= n.lane === 0 || n.lane === 5 ? 2 : n.lane === 2 || n.lane === 3 ? 0 : 1;
    if (fx.hold) v *= n.type === 'HOLD' ? 2 : n.type === 'TAP' ? 0.5 : 1;
    if (fx.flick) v *= n.type === 'FLICK' ? 2 : 0.8;
    if (fx.holdUp && n.type === 'HOLD') v *= 1 + fx.holdUp;
    if (fx.flickUp && n.type === 'FLICK') v *= 1 + fx.flickUp;
    if (fx.outerUp && (n.lane === 0 || n.lane === 5)) v *= 1 + fx.outerUp;
    if (fx.tapUp && n.type === 'TAP') v *= 1 + fx.tapUp;
    sum += v;
  }
  return {
    ...perf,
    rate: Math.max(0, Math.min(1.5, sum / notes.length)),
    base: perf && Number.isFinite(perf.rate) ? perf.rate : 0
  };
};
const beatQuestDropChoices = ({
  won = true,
  mimic = false,
  extra = 0,
  tier = 2
} = {}, rnd = Math.random) => {
  const n = 3 + Math.max(0, Math.min(2, Math.floor(Number(extra) || 0)));
  const T = beatQuestTierOf(tier);
  const boost = (mimic ? 3 : won ? 1.8 : 1) * BEAT_QUEST_TIER_POWER.rare[T];
  const weights = BEAT_QUEST_RARITIES.map(r => r.id === 'N' ? r.weight : r.weight * boost * (r.id === 'L' ? BEAT_QUEST_TIER_POWER.legend[T] : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    let x = rnd() * total,
      rid = 'N';
    for (let k = 0; k < weights.length; k++) {
      if (x < weights[k]) {
        rid = BEAT_QUEST_RARITIES[k].id;
        break;
      }
      x -= weights[k];
    }
    const pool = BEAT_QUEST_GEAR_BASES.filter(b => b.rarity === rid && !out.includes(b.id));
    const pick = pool.length ? pool[Math.floor(rnd() * pool.length) % pool.length] : BEAT_QUEST_GEAR_BASES.find(b => !out.includes(b.id));
    if (pick) out.push(pick.id);
  }
  return out;
};
const BEAT_QUEST_BATTLE_CSS = `
.mhqb-foe{position:relative;flex:1 0 200px;min-height:200px;border-radius:16px;border:1px solid #3b3566;background:radial-gradient(90% 70% at 50% 60%,#2a1650,#140f2a);overflow:hidden}
.mhqb-foe img.art{position:absolute;left:50%;bottom:0;height:92%;max-width:80%;transform:translateX(-50%);object-fit:contain}
.mhqb-foe img.art.hit{animation:mhqbHit .6s ease-out}
.mhqb-foe img.art.down{opacity:.45;filter:grayscale(.6)}
@keyframes mhqbHit{0%{filter:brightness(2.2)}20%{transform:translateX(calc(-50% - 10px))}40%{transform:translateX(calc(-50% + 8px))}60%{transform:translateX(calc(-50% - 4px))}100%{transform:translateX(-50%);filter:none}}
.mhqb-foe .tag{position:absolute;left:12px;top:12px;right:12px}
.mhqb-foe .tag b{font-size:16px;font-weight:900}
.mhqb-foe .tag small{margin-left:6px;font-size:11px;font-weight:700;color:#fca5a5}
.mhqb-hp{height:8px;margin-top:4px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
.mhqb-hp i{display:block;height:100%}
.mhqb-num{font-size:11px;font-weight:700;color:#e2e8f0;font-variant-numeric:tabular-nums}
.mhqb-run{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-run .step{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-run .step img,.mhqb-run .step i{width:32px;height:32px;flex:0 0 32px;border-radius:8px;object-fit:cover;background:#140f2a}
.mhqb-run .step i{display:flex;align-items:center;justify-content:center;font-style:normal;font-size:16px;font-weight:900;color:#94a3b8}
.mhqb-run .step small{font-size:11px;font-weight:900;color:#cbd5e1;white-space:nowrap;line-height:1.3}
.mhqb-run .step.now{border:2px solid #fde047}
.mhqb-run .step.done{opacity:.55}
.mhqb-foe .tag small.k-elite{color:#d8b4fe}
.mhqb-foe .tag small.k-mimic{color:#fde047}
.mhqb-foe .tag small.k-minion{color:#cbd5e1}
.mhqb-order{display:flex;align-items:center;gap:4px;min-height:36px}
.mhqb-order small{font-size:11px;font-weight:700;color:#cbd5e1;margin-right:4px}
.mhqb-order img{width:32px;height:32px;border-radius:8px;border:1px solid #3b3566;background:#1e1a36;object-fit:cover}
.mhqb-order img.now{border:2px solid #fde047}
.mhqb-order img.foe{border-color:#f87171}
.mhqb-party{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-mem{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-mem.now{border:2px solid #fde047}
.mhqb-mem.down{opacity:.4}
.mhqb-mem.hurt{animation:mhqbHurt .5s ease-out}
@keyframes mhqbHurt{0%{background:#7f1d1d}30%{transform:translateX(-6px)}60%{transform:translateX(5px)}100%{transform:none;background:#1e1a36}}
.mhqb-mem img{width:44px;height:44px;border-radius:12px;object-fit:cover}
.mhqb-mem b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-mem .mhqb-hp{width:80%}
.mhqb-log{word-break:auto-phrase;padding:8px 12px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;font-size:13px;font-weight:900;text-align:center;line-height:1.5}
.mhqb-log.foe{border-color:#93c5fd}
.mhqb-log.ally{border-color:#fde047}
.mhqb-panel{display:flex;flex-direction:column;gap:8px;padding:8px 16px calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #3b3566;background:#0f0b22}
.mhqb-panel h3{font-size:16px;font-weight:900}
.mhqb-panel .warn{font-size:13px;font-weight:700;color:#fca5a5}
.mhqb-techs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mhqb-tech{min-height:52px;padding:6px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-tech:active{transform:translateY(3px);box-shadow:none}
.mhqb-tech[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tech b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0}
.mhqb-tsheet.tech .mhqb-tech{display:flex;flex-direction:column;gap:2px;min-height:0}
.mhqb-tsheet.tech .mhqb-tech b{display:block;height:2.6em;line-height:1.3;white-space:normal;word-break:auto-phrase;overflow-wrap:anywhere;overflow:hidden}
.mhqb-tsheet.tech .mhqb-tech small i{font-style:normal;color:#cbd5e1;margin-right:4px}
.mhqb-tsheet.tech .mhqb-tech.locked{opacity:.55;box-shadow:none}
.mhqb-tsheet.tech .mhqb-tech.look{background:#2a2350}
.mhqb-tsheet.tech{min-height:min(640px,calc(var(--mh-vh) - 190px))}
.mhqb-tsheet .info{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:14px;border:1px solid #3b3566;background:#141a36}
.mhqb-tsheet .info .nm{display:flex;align-items:baseline;gap:8px;min-width:0}
.mhqb-tsheet .info .nm b{font-size:16px;font-weight:900;line-height:1.3;min-width:0;word-break:auto-phrase;overflow-wrap:anywhere}
.mhqb-tsheet .info .nm i{font-style:normal;font-size:13px;color:#fde047;white-space:nowrap}
.mhqb-tsheet .info dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 8px;margin:0;font-size:11px;font-weight:700;line-height:1.5;color:#cbd5e1}
.mhqb-tsheet .info dt{color:#94a3b8;white-space:nowrap}
.mhqb-tsheet .info dd{margin:0;min-width:0;word-break:auto-phrase}
.mhqb-tsheet .info dd b{color:#fff;font-weight:900;margin-right:6px}
.mhqb-tech b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.mhqb-tech b i{font-style:normal;font-size:11px;color:#cbd5e1}
.mhqb-tech:disabled{opacity:.45;box-shadow:none}
.mhqb-tech small .cost{color:#cbd5e1}
.mhqb-tech small .cost i{font-style:normal}
@media (max-width:360px){.mhqb-tech small .cost{display:block}.mhqb-tech small .cost i{display:none}}
.mhqb-gut{width:80%;height:4px;border-radius:999px;background:#2a2450;overflow:hidden}
.mhqb-gut i{display:block;height:100%;background:#fbbf24}
.mhqb-panel .head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.mhqb-panel .head small{font-size:11px;font-weight:900;color:#fbbf24;white-space:nowrap}
.mhqb-acts{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px;align-items:end}
.mhqb-log.rest{border-color:#fbbf24}
.mhqb-tsheet{display:flex;flex-direction:column;gap:8px}
.mhqb-tsheet .who{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-tsheet .who button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:44px;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff}
.mhqb-tsheet .who button[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tsheet .who img{width:32px;height:32px;border-radius:8px;object-fit:cover}
.mhqb-tsheet .who b{font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-tsheet .cnt{font-size:13px;font-weight:900;display:flex;gap:8px;align-items:baseline}
.mhqb-tsheet .cnt small{font-size:11px;font-weight:700;color:#cbd5e1}
.mhqb-tsheet .who.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.mhqb-tsheet .rank-h{display:flex;flex-direction:column;gap:2px}
.mhqb-tsheet .rank-h b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-tsheet .rank-h small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.mhqb-rank{display:flex;flex-direction:column;gap:4px;list-style:none;margin:0;padding:0}
.mhqb-rank li{display:grid;grid-template-columns:32px minmax(0,1fr) auto auto;align-items:center;gap:8px;min-height:44px;padding:4px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-rank .pl{font-size:16px;font-weight:900;text-align:center;font-variant-numeric:tabular-nums}
.mhqb-rank .nm{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-rank .faces{display:flex;gap:2px}
.mhqb-rank .faces img{width:28px;height:28px;border-radius:8px;object-fit:cover}
.mhqb-rank .sc{font-size:13px;font-weight:900;color:#fde68a;font-variant-numeric:tabular-nums;white-space:nowrap}
.mhqb-tsheet .who b.eq{font-size:11px;color:#fde68a}
.mhqb-drops{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));grid-auto-rows:1fr;gap:8px}
.mhqb-gear{display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 8px;border-radius:12px;border:1px solid #3b3566;border-left:4px solid;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-gear:active{transform:translateY(3px);box-shadow:none}
.mhqb-gear[aria-pressed="true"]{border-top:2px solid #fde047;border-right:2px solid #fde047;border-bottom:2px solid #fde047}
.mhqb-gear b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0}
.mhqb-gear b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.mhqb-gear b i{font-style:normal;font-size:11px}
.mhqb-gear small{font-size:11px;font-weight:700;line-height:1.4;word-break:auto-phrase}
.mhqb-gear small.slot{color:#cbd5e1}
.mhqb-gear small.gain{color:#a7f3d0}
.mhqb-gear small.cost{color:#fca5a5}
.mhqb-gear:disabled{opacity:.45;box-shadow:none}
.mhqb-gear.drop{border-top-color:#ef4444;border-right-color:#ef4444;border-bottom-color:#ef4444}
.mhqb-tech small{display:block;font-size:11px;font-weight:700;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-act{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.mhqb-act img,.mhqb-act i{position:absolute;opacity:0}
.mhqb-act .beam{left:50%;bottom:0;width:18px;height:62%;margin-left:-9px;border-radius:999px;background:linear-gradient(#fff,#fde68a 40%,rgba(253,230,138,0));transform-origin:50% 100%;animation:mhqbBeam .9s ease-out forwards}
@keyframes mhqbBeam{0%{opacity:1;transform:scaleY(0)}35%{opacity:1;transform:scaleY(1)}100%{opacity:0;transform:scaleY(1) scaleX(3)}}
.mhqb-act .glow{left:50%;top:38%;width:180px;height:180px;margin:-90px 0 0 -90px;animation:mhqbPop .9s ease-out .3s forwards}
@keyframes mhqbPop{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.4)}}
.mhqb-act .slash{left:50%;top:40%;width:220px;height:220px;margin:-110px 0 0 -110px;animation:mhqbSlash .8s ease-out forwards}
.mhqb-act .slash.b{animation-delay:.15s}
@keyframes mhqbSlash{0%{opacity:1;transform:rotate(var(--r)) scale(.2)}40%{opacity:1;transform:rotate(var(--r)) scale(1)}100%{opacity:0;transform:rotate(var(--r)) scale(1.1)}}
.mhqb-act .dash{left:50%;bottom:-10%;width:120px;height:120px;margin-left:-60px;object-fit:contain;animation:mhqbDash .9s ease-in forwards}
@keyframes mhqbDash{0%{opacity:1;transform:translateY(0) scale(.6)}50%{opacity:1;transform:translateY(-60%) scale(1.5)}70%{opacity:1;transform:translateY(-55%) scale(1.4)}100%{opacity:0;transform:translateY(-40%) scale(1.2)}}
.mhqb-act .star{left:50%;top:40%;width:150px;height:150px;margin:-75px 0 0 -75px;animation:mhqbPop .6s ease-out .45s forwards}
.mhqb-act .mini{width:80px;height:80px;margin:-40px 0 0 -40px;animation:mhqbPop .45s ease-out forwards}
.mhqb-act .dot{left:50%;top:40%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:999px;background:#a7f3d0;box-shadow:0 0 10px #34d399;animation:mhqbDrain .9s ease-in forwards}
@keyframes mhqbDrain{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(var(--x),var(--y))}}
.mhqb-act .orb{width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:999px;background:radial-gradient(circle,#fff7cc 0,#fdba74 35%,#f97316 60%,rgba(249,115,22,0) 72%);animation:mhqbOrb .7s ease-in forwards}
@keyframes mhqbOrb{0%{opacity:1;transform:translate(0,-140px) scale(.6)}70%{opacity:1;transform:translate(0,0) scale(1.2)}100%{opacity:0;transform:translate(0,0) scale(1.6)}}
.mhqb-act .ring{width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:999px;border:4px solid #93c5fd;animation:mhqbPop .5s ease-out .65s forwards}
.mhqb-act .wave{left:-20%;right:-20%;top:-40px;height:60px;border-radius:999px;background:linear-gradient(90deg,rgba(249,115,22,0),#fb923c 30%,#fde68a 50%,#fb923c 70%,rgba(249,115,22,0));animation:mhqbWave .8s ease-in forwards}
@keyframes mhqbWave{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(160px)}}
@media (max-height:640px){.mhqb-order{display:none}.mhqb-foe{flex-basis:130px;min-height:130px}.mhqb-foe img.art{height:70%}.mhqb-run .step{padding:2px}.mhqb-run .step small{display:none}.mhqb-run .step img,.mhqb-run .step i{width:28px;height:28px;flex-basis:28px}}

.mhqs{position:fixed;inset:0;z-index:60;overflow:hidden;background:radial-gradient(80% 60% at 50% 35%,#2a1650,#0b0820);animation:mhqsIn .16s ease-out,mhqsOut .2s 2.2s ease-in forwards}
.mhqs.big{animation:mhqsIn .16s ease-out,mhqsBg 1.3s .4s ease-out,mhqsOut .2s 2.2s ease-in forwards}
.mhqs .shake{position:absolute;inset:0;animation:mhqsQuake .5s 1.35s ease-out}
.mhqs .band{position:absolute;left:16px;right:16px;top:calc(12px + var(--mh-sa-top,0px));z-index:3;display:flex;align-items:baseline;justify-content:center;gap:8px;padding:8px 12px;border-radius:12px;background:#0f0b22;border:1px solid #3b3566;font-size:16px;font-weight:900;white-space:nowrap;min-width:0}
.mhqs .band em{font-style:normal;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mhqs .band small{font-size:11px;color:#fde68a;flex:0 0 auto}
.mhqs .band .fin{flex:0 0 auto;font-style:normal;font-size:11px;font-weight:900;color:#1a1300;background:#fde047;padding:1px 6px;border-radius:8px;align-self:center}
.mhqs .foe{position:absolute;left:30%;right:0;top:11%;height:40%}
.mhqs .foe img.art{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.mhqs .foe img.art.hit{animation:mhqsKnock .6s 1.35s ease-out}
.mhqs .foe img.art.m-lunge{animation:mhqsLunge .75s .2s ease-in-out}
.mhqs .foe .burst{position:absolute;left:50%;top:45%;width:110%;transform:translate(-50%,-50%);opacity:0;pointer-events:none;animation:mhqsBurst .7s 1.35s ease-out forwards}
.mhqs .foe .burst.b2{width:80%;animation-delay:1.42s;animation-duration:.6s}
.mhqs .foe .ring{position:absolute;left:50%;top:45%;width:40px;height:40px;border-radius:50%;border:6px solid #fff;transform:translate(-50%,-50%);opacity:0;animation:mhqsRing .55s 1.35s ease-out forwards}
.mhqs .sparks{position:absolute;left:50%;top:45%}
.mhqs .sparks i{position:absolute;left:0;top:0;width:10px;height:10px;border-radius:50%;background:var(--c);box-shadow:0 0 12px var(--c);opacity:0;animation:mhqsSpark .7s 1.37s ease-out forwards}
.mhqs .hp{height:10px;border-radius:999px;background:#2a2450;overflow:hidden;position:relative}
.mhqs .foe .hp{position:absolute;left:10%;right:6%;top:-14px}
@media (orientation:landscape) and (max-height:560px){.mhqs .foe .hp{top:auto;bottom:-18px}}
.mhqs .hp i{position:absolute;left:0;top:0;bottom:0;width:var(--b)}
.mhqs .hp i.ghost{background:#fff;animation:mhqsCut .5s 1.8s ease-out forwards}
.mhqs .hp i.cur{background:#ef4444;animation:mhqsCut 0s 1.35s forwards}
.mhqs .hp i.cur.g{background:#34d399}
.mhqs .num{position:absolute;left:50%;top:40%;z-index:2;transform:translate(-50%,-50%) scale(.6);font-size:32px;font-weight:900;color:#fff;-webkit-text-stroke:3px #1e1a36;paint-order:stroke;opacity:0;animation:mhqsNum .9s 1.35s ease-out forwards;font-variant-numeric:tabular-nums;white-space:nowrap}
.mhqs.big .foe .num{color:#fde047}
.mhqs-foe .party .num{top:-30px;color:#fca5a5}
.mhqs-heal .party .num{top:-30px;color:#a7f3d0}
.mhqs .hero{position:absolute;left:-4%;bottom:10%;width:70%;height:52%;object-fit:contain;display:block;z-index:1;animation:mhqsEnter .3s ease-out both}
.mhqs .hero.m-aim,.mhqs .hero.m-pray{animation:mhqsEnter .3s ease-out both,mhqsAim .6s .5s ease-in-out}
.mhqs .hero.m-dash{animation:mhqsEnter .3s ease-out both,mhqsDash .7s .62s cubic-bezier(.25,1.5,.5,1)}
.mhqs .hero.m-jump{animation:mhqsEnter .3s ease-out both,mhqsJump .85s .5s ease-in-out}
.mhqs .hero.m-sway{animation:mhqsEnter .3s ease-out both,mhqsSway .7s .5s ease-in-out}
.mhqs .hero.m-bob{animation:mhqsEnter .3s ease-out both,mhqsBob .7s .5s ease-in-out}
.mhqs .orbs{position:absolute;left:6%;right:6%;bottom:3%;height:10%}
.mhqs .orbs i{position:absolute;left:var(--x);bottom:0;width:14px;height:14px;border-radius:50%;background:var(--c);box-shadow:0 0 14px var(--c);opacity:0;animation:mhqsOrb .6s ease-in forwards}
.mhqs .fx{position:absolute;width:60%;opacity:0;pointer-events:none;z-index:2}
.mhqs .fx-up{left:4%;top:52%;animation:mhqsFly .4s .95s ease-in forwards}
.mhqs .fx-up.f2{width:44%;animation-delay:1.02s}
.mhqs .fx-down{left:30%;top:22%;animation:mhqsDrop .45s .95s ease-in forwards}
.mhqs .fx-heal{left:20%;top:58%;animation:mhqsHeal .8s .9s ease-out forwards}
.mhqs .fx.slash2{left:36%;top:16%;width:60%;animation:mhqsSlash .4s 1.3s ease-out forwards}
.mhqs .party{position:absolute;left:16px;right:16px;bottom:calc(16px + var(--mh-sa-bottom,0px));display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqs .pm{display:flex;flex-direction:column;align-items:center;gap:4px;position:relative}
.mhqs .pm img{width:64px;height:64px;border-radius:12px;object-fit:cover}
.mhqs .pm .hp{width:80%}
.mhqs .pm.hit img{animation:mhqsKnock .5s 1.35s ease-out}
.mhqs .pm .shield{position:absolute;left:50%;top:32px;width:104px;height:104px;transform:translate(-50%,-50%);border-radius:50%;border:4px solid #7dd3fc;box-shadow:0 0 28px #7dd3fc,inset 0 0 18px #7dd3fc;animation:mhqsShield .6s 1.1s ease-out both}
.mhqs .whiteout{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4;animation:mhqsWhite .35s 1.35s ease-out}
.mhqs-foe .whiteout{background:#7dd3fc;animation-delay:1.15s}
.mhqs .cutin{position:absolute;left:-10%;right:-10%;top:34%;height:22%;z-index:5;display:flex;align-items:center;justify-content:flex-end;padding-right:16%;background:linear-gradient(90deg,#f97316,#fde047);transform:skewY(-8deg) translateX(-110%);overflow:hidden;animation:mhqsCut1 .62s .38s cubic-bezier(.2,.9,.3,1) forwards}
.mhqs .cutin .face{position:absolute;left:8%;top:-40%;width:52%;height:200%;object-fit:cover;object-position:50% 18%;transform:skewY(8deg)}
.mhqs .cutin b{font-size:32px;font-weight:900;color:#fff;-webkit-text-stroke:3px #7c2d12;paint-order:stroke;transform:skewY(8deg);white-space:nowrap}
@keyframes mhqsIn{from{opacity:0}to{opacity:1}}
@keyframes mhqsOut{to{opacity:0}}
@keyframes mhqsBg{0%{background:radial-gradient(80% 60% at 50% 35%,#7c2d12,#0b0820)}100%{background:radial-gradient(80% 60% at 50% 35%,#2a1650,#0b0820)}}
@keyframes mhqsQuake{0%,100%{transform:none}15%{transform:translate(calc(-14px * var(--amp)),calc(8px * var(--amp)))}35%{transform:translate(calc(12px * var(--amp)),calc(-6px * var(--amp)))}55%{transform:translate(calc(-8px * var(--amp)),calc(4px * var(--amp)))}75%{transform:translate(calc(4px * var(--amp)),0)}}
@keyframes mhqsEnter{from{transform:translateX(-50%);opacity:0}to{transform:none;opacity:1}}
@keyframes mhqsAim{0%,100%{transform:none}40%{transform:scale(1.15);filter:drop-shadow(0 0 calc(26px * var(--amp)) #fde047)}}
@keyframes mhqsDash{0%{transform:none}45%{transform:translate(95%,-55%) scale(1.25) rotate(6deg)}70%{transform:translate(80%,-45%) scale(1.15)}100%{transform:none}}
@keyframes mhqsJump{0%{transform:none}15%{transform:translateY(6%) scale(1.08,.9)}50%{transform:translate(35%,-75%) rotate(-12deg) scale(1.15)}80%{transform:translate(45%,6%) scale(1.15,.85)}100%{transform:none}}
@keyframes mhqsSway{0%,100%{transform:none}25%{transform:rotate(-12deg) scale(1.08)}60%{transform:rotate(12deg) scale(1.12)}}
@keyframes mhqsBob{0%,100%{transform:none}12%,45%,78%{transform:translate(18%,-16%) scale(1.08)}28%,62%{transform:none}}
@keyframes mhqsLunge{0%,100%{transform:none}45%{transform:translate(-18%,34%) scale(1.3)}}
@keyframes mhqsKnock{0%,100%{transform:none}15%{transform:translate(calc(18px * var(--amp)),calc(-6px * var(--amp))) rotate(calc(4deg * var(--amp)));filter:brightness(2.2)}35%{transform:translate(calc(-12px * var(--amp)),calc(4px * var(--amp)));filter:brightness(1.4)}60%{transform:translate(calc(6px * var(--amp)),0);filter:none}}
@keyframes mhqsOrb{0%{opacity:0;transform:none}20%{opacity:1}100%{opacity:0;transform:translate(calc(18% - var(--x)),-320%) scale(.4)}}
@keyframes mhqsFly{0%{opacity:1;transform:scale(.6) rotate(-20deg)}88%{opacity:1}100%{opacity:0;transform:translate(85%,-175%) scale(calc(1 + .5 * var(--amp))) rotate(12deg)}}
@keyframes mhqsBurst{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}22%{opacity:1;transform:translate(-50%,-50%) scale(calc(1 + .7 * var(--amp)))}100%{opacity:0;transform:translate(-50%,-50%) scale(calc(1.4 + 1 * var(--amp)))}}
@keyframes mhqsRing{0%{opacity:1;transform:translate(-50%,-50%) scale(.5)}100%{opacity:0;transform:translate(-50%,-50%) scale(calc(5 + 3 * var(--amp)))}}
@keyframes mhqsSpark{0%{opacity:1;transform:none}100%{opacity:0;transform:translate(calc(var(--x) * (1 + var(--amp))),calc(var(--y) * (1 + var(--amp)))) scale(.3)}}
@keyframes mhqsDrop{0%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:translate(0,190%) scale(1.5)}}
@keyframes mhqsHeal{0%{opacity:0;transform:scale(.6)}40%{opacity:1}100%{opacity:0;transform:translateY(60%) scale(1.8)}}
@keyframes mhqsSlash{0%{opacity:0;transform:rotate(35deg) scale(.4)}35%{opacity:1}100%{opacity:0;transform:rotate(35deg) scale(1.4)}}
@keyframes mhqsWhite{0%{opacity:0}20%{opacity:calc(.35 + .45 * var(--amp))}100%{opacity:0}}
@keyframes mhqsCut1{0%{transform:skewY(-8deg) translateX(-110%)}25%{transform:skewY(-8deg) translateX(0)}75%{transform:skewY(-8deg) translateX(0);opacity:1}100%{transform:skewY(-8deg) translateX(110%);opacity:0}}
@keyframes mhqsNum{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}45%{opacity:1;transform:translate(-50%,-50%) scale(.9)}60%{transform:translate(-50%,-62%) scale(calc(1.6 + .6 * var(--amp)))}75%{transform:translate(-50%,-55%) scale(1.35)}100%{opacity:1;transform:translate(-50%,-55%) scale(1.35)}}
@keyframes mhqsCut{to{width:var(--a)}}
@keyframes mhqsShield{0%{transform:translate(-50%,-50%) scale(.4);opacity:0}50%{opacity:1}100%{transform:translate(-50%,-50%) scale(1)}}
@media (prefers-reduced-motion:reduce){.mhqs *{animation-duration:.01s!important;animation-delay:0s!important}}
`;
const BEAT_QUEST_FX = 'images/fx/battle/';
const BeatQuestAllyAct = ({
  log,
  sp
}) => {
  if (!log || log.k !== 'ally') return null;
  const sc = 0.55 + 0.45 * (log.rate / 100);
  const body = (() => {
    if (log.habit === 'sure') return React.createElement(React.Fragment, null, React.createElement("i", {
      className: "beam"
    }), React.createElement("img", {
      className: "glow",
      src: `${BEAT_QUEST_FX}holy-glow.webp`,
      alt: ""
    }));
    if (log.habit === 'crit') return React.createElement(React.Fragment, null, React.createElement("img", {
      className: "slash",
      style: {
        '--r': '-35deg'
      },
      src: `${BEAT_QUEST_FX}slash-cyan.webp`,
      alt: ""
    }), React.createElement("img", {
      className: "slash b",
      style: {
        '--r': '35deg'
      },
      src: `${BEAT_QUEST_FX}slash-cyan.webp`,
      alt: ""
    }), React.createElement("img", {
      className: "glow",
      src: `${BEAT_QUEST_FX}sparkle-cyan.webp`,
      alt: ""
    }));
    if (log.habit === 'heavy') return React.createElement(React.Fragment, null, React.createElement("img", {
      className: "dash",
      src: beatQuestMonImg(sp),
      alt: ""
    }), React.createElement("img", {
      className: "star",
      src: `${BEAT_QUEST_FX}toon-star.webp`,
      alt: ""
    }));
    if (log.habit === 'drain') return React.createElement(React.Fragment, null, [[-80, 120], [-30, 150], [20, 140], [70, 120], [0, 170]].map(([x, y], k) => React.createElement("i", {
      key: k,
      className: "dot",
      style: {
        '--x': `${x}px`,
        '--y': `${y}px`,
        animationDelay: `${k * 0.08}s`
      }
    })), React.createElement("img", {
      className: "glow",
      src: `${BEAT_QUEST_FX}leaf-green.webp`,
      alt: ""
    }));
    return React.createElement(React.Fragment, null, [[38, 34], [58, 46], [46, 30]].map(([l, t], k) => React.createElement("img", {
      key: k,
      className: "mini",
      style: {
        left: `${l}%`,
        top: `${t}%`,
        animationDelay: `${k * 0.18}s`
      },
      src: `${BEAT_QUEST_FX}toon-star.webp`,
      alt: ""
    })));
  })();
  return React.createElement("div", {
    "data-beat-quest-act": log.habit || 'eco',
    className: "mhqb-act",
    style: {
      transform: `scale(${sc})`,
      opacity: 0.6 + 0.4 * (log.rate / 100)
    }
  }, body);
};
const BeatQuestFoeAct = ({
  log,
  aim
}) => {
  if (!log || log.k !== 'foe') return null;
  const ring = log.rate >= 50;
  if (log.target === 'all') return React.createElement("div", {
    "data-beat-quest-act": "wave",
    className: "mhqb-act"
  }, React.createElement("i", {
    className: "wave"
  }), ring ? [17, 50, 83].map(x => React.createElement("i", {
    key: x,
    className: "ring",
    style: {
      left: `${x}%`,
      top: '40%'
    }
  })) : null);
  const x = [17, 50, 83][aim >= 0 ? aim : 1];
  return React.createElement("div", {
    "data-beat-quest-act": "orb",
    className: "mhqb-act"
  }, React.createElement("i", {
    className: "orb",
    style: {
      left: `${x}%`,
      top: '40%'
    }
  }), ring ? React.createElement("i", {
    className: "ring",
    style: {
      left: `${x}%`,
      top: '40%'
    }
  }) : null);
};
const BEAT_QUEST_CARRY = {
  audio: null,
  timer: 0
};
const beatQuestCarryStop = () => {
  const a = BEAT_QUEST_CARRY.audio;
  BEAT_QUEST_CARRY.audio = null;
  if (BEAT_QUEST_CARRY.timer) {
    clearTimeout(BEAT_QUEST_CARRY.timer);
    BEAT_QUEST_CARRY.timer = 0;
  }
  if (a && typeof a.stop === 'function') {
    try {
      a.stop();
    } catch (_) {}
  }
};
const BEAT_QUEST_CARRY_FADE_MS = 220;
const beatQuestCarryFade = ms => {
  const a = BEAT_QUEST_CARRY.audio;
  if (!a || typeof a.fadeOut !== 'function') {
    beatQuestCarryStop();
    return;
  }
  BEAT_QUEST_CARRY.audio = null;
  if (BEAT_QUEST_CARRY.timer) {
    clearTimeout(BEAT_QUEST_CARRY.timer);
    BEAT_QUEST_CARRY.timer = 0;
  }
  let faded = false;
  try {
    faded = a.fadeOut(ms) === true;
  } catch (_) {}
  const stop = () => {
    try {
      a.stop();
    } catch (_) {}
  };
  if (faded) setTimeout(stop, Math.max(0, Number(ms) || 0) + 40);else stop();
};
const beatQuestCarrySong = audio => {
  beatQuestCarryStop();
  if (!audio || typeof audio.stop !== 'function') return false;
  BEAT_QUEST_CARRY.audio = audio;
  BEAT_QUEST_CARRY.count = (BEAT_QUEST_CARRY.count || 0) + 1;
  BEAT_QUEST_CARRY.timer = setTimeout(beatQuestCarryStop, 30000);
  return true;
};
const BEAT_QUEST_WARM = {
  done: false
};
const beatQuestWarmPlay = () => {
  if (BEAT_QUEST_WARM.done || typeof window === 'undefined') return undefined;
  const jobs = [];
  if (typeof RHYTHM_NOTE_SE_RUNTIME !== 'undefined' && RHYTHM_NOTE_SE_RUNTIME && typeof RHYTHM_NOTE_SE_RUNTIME.prepare === 'function') jobs.push(() => RHYTHM_NOTE_SE_RUNTIME.prepare());
  if (typeof RHYTHM_FLICK_PLUME !== 'undefined' && RHYTHM_FLICK_PLUME && RHYTHM_FLICK_PLUME.rgb && typeof rhythmFlickImage === 'function') {
    Object.values(RHYTHM_FLICK_PLUME.rgb).forEach(rgb => {
      jobs.push(() => rhythmFlickImage('plume', rgb));
      jobs.push(() => rhythmFlickImage('wisp', rgb));
    });
  }
  let timer = 0,
    idle = 0,
    k = 0;
  const ric = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback.bind(window) : null;
  const next = () => {
    timer = 0;
    idle = 0;
    if (k >= jobs.length) {
      BEAT_QUEST_WARM.done = true;
      return;
    }
    try {
      jobs[k++]();
    } catch (_) {}
    timer = setTimeout(() => {
      if (ric) idle = ric(next, {
        timeout: 1500
      });else next();
    }, 120);
  };
  timer = setTimeout(() => {
    if (ric) idle = ric(next, {
      timeout: 1500
    });else next();
  }, 900);
  return () => {
    if (timer) clearTimeout(timer);
    if (idle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle);
  };
};
const BEAT_QUEST_SCENE_MS = 2400;
const BEAT_QUEST_SCENE_SEEN = {
  key: ''
};
const BEAT_QUEST_JUST_COLOR = '#fffbe6';
const BEAT_QUEST_JUDGE_COLOR = Object.freeze({
  MARVELOUS: '#fde047',
  EXCELLENT: '#f9a8d4',
  GREAT: '#7dd3fc',
  GOOD: '#a7f3d0',
  BAD: '#94a3b8',
  MISS: '#475569'
});
const BEAT_QUEST_SCENE_FX = Object.freeze({
  sure: 'holy-glow',
  crit: 'slash-cyan',
  heavy: 'toon-star',
  drain: 'leaf-green',
  eco: 'toon-star'
});
const BEAT_QUEST_FINISH_BY_TECH = Object.freeze({});
const beatQuestFinishLook = last => last && last.id && BEAT_QUEST_FINISH_BY_TECH[last.id] || null;
const BEAT_QUEST_SCENE_HIT_FX = Object.freeze({
  sure: 'sparkle-cyan',
  crit: 'sparkle-pink',
  heavy: 'flame-swirl',
  drain: 'leaf-green',
  eco: 'spark-rise'
});
const beatQuestSceneKey = b => `${b.run ? b.run.seed : ''}|${b.run ? b.run.step : 0}|${b.log.length}`;
const beatQuestSceneBig = last => !!(last && last.k === 'ally' && (last.crit || last.rate >= 95));
const beatQuestSceneSe = last => {
  if (!last || last.k === 'rest') return [];
  const a = f => `audio/${f}.mp3`;
  if (last.k === 'foe') return [{
    at: 0,
    src: a('se-bt-magic-cast')
  }, {
    at: 420,
    src: a('se-raid-whoosh')
  }, {
    at: 1150,
    src: a('se-bt-guard')
  }, ...(last.v > 0 ? [{
    at: 1350,
    src: a('se-bt-dark-hit')
  }] : []), {
    at: 1780,
    src: a('se-ms-strike-s')
  }];
  if (last.k === 'heal') return [{
    at: 0,
    src: a('se-ms-cut-rise')
  }, {
    at: 900,
    src: a('se-bt-magic-cast')
  }, {
    at: 1350,
    src: a('se-bt-holy-hit')
  }, {
    at: 1780,
    src: a('se-ms-cheer')
  }];
  const cast = {
    sure: 'se-bt-magic-cast',
    crit: 'se-ms-slash-l',
    heavy: 'se-bt-swing',
    drain: 'se-bt-plant-hit',
    eco: 'se-bt-jab'
  }[last.habit] || 'se-bt-jab';
  const hit = {
    sure: 'se-bt-holy-hit',
    crit: 'se-bt-blade-2',
    heavy: 'se-ms-strike-l',
    drain: 'se-bt-plant-hit',
    eco: 'se-bt-punch'
  }[last.habit] || 'se-bt-punch';
  const big = beatQuestSceneBig(last);
  return [{
    at: 0,
    src: a(big ? 'se-ms-big-rise' : 'se-ms-cut-rise')
  }, ...(big ? [{
    at: 450,
    src: a('se-ms-kiki-charge')
  }] : []), {
    at: 950,
    src: a(cast)
  }, {
    at: 1350,
    src: a(hit)
  }, {
    at: 1350,
    src: a('se-raid-boom')
  }, ...[1450, 1550, 1650].map(at => ({
    at,
    src: a('se-bt-card-pick')
  })), {
    at: 1780,
    src: a(big || last.rate >= 90 ? 'se-ms-big-boom' : 'se-ms-strike-s')
  }];
};
const BeatQuestSceneArt = ({
  m,
  className
}) => {
  if (typeof BeatQuestBody === 'function') return React.createElement(BeatQuestBody, {
    m: m,
    size: 280,
    className: className
  });
  const mon = beatQuestMonOf(m.sp);
  const src = mon ? mon.imgUrl || '' : '';
  return React.createElement("img", {
    className: className,
    src: src,
    alt: "",
    draggable: false
  });
};
const BeatQuestScene = ({
  b,
  onDone
}) => {
  const last = b.log[b.log.length - 1];
  const numRef = React.useRef(null);
  const doneRef = React.useRef(false);
  const timers = React.useRef([]);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    timers.current.forEach(clearTimeout);
    onDone();
  };
  const amp = Math.max(0.4, Math.min(1.25, (last.rate || 0) / 100 + (last.crit ? 0.2 : 0)));
  const split = beatQuestSplitOf(b, last);
  const shown = last.k === 'ally' ? split.fin : last.v;
  const big = beatQuestSceneBig(last);
  React.useEffect(() => {
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') {
      for (const se of beatQuestSceneSe(last)) timers.current.push(setTimeout(() => {
        if (!doneRef.current) Audio_.fgPlaySeFile(se.src);
      }, se.at));
    }
    let raf = 0;
    const t0 = performance.now();
    const from = 1350,
      to = 1750;
    const step = () => {
      const t = performance.now() - t0;
      if (numRef.current) {
        const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
        numRef.current.textContent = shown === 0 && last.k !== 'heal' ? u > 0 ? last.k === 'ally' ? '' : 'ノーダメージ' : '' : `${last.k === 'heal' ? '+' : last.k === 'foe' ? '−' : ''}${Math.round(shown * u).toLocaleString()}`;
      }
      if (t < BEAT_QUEST_SCENE_MS) raf = requestAnimationFrame(step);else finish();
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      timers.current.forEach(clearTimeout);
    };
  }, []);
  const ally = last.k === 'ally' || last.k === 'heal';
  const who = ally ? b.members[last.i] : null;
  const pct = (v, max) => `${Math.max(0, Math.min(100, v / max * 100))}%`;
  const foeAfter = b.foe.hp,
    foeBefore = last.k === 'ally' ? Math.min(b.foe.hpMax, b.foe.hp + split.fin) : b.foe.hp;
  const look = beatQuestFinishLook(last) || {};
  const fxName = last.k === 'heal' ? 'leaf-green' : last.k === 'foe' ? last.target === 'all' ? 'flame-swirl' : 'thunder-ball' : look.fx || BEAT_QUEST_SCENE_FX[last.habit] || 'toon-star';
  const hitFx = last.k === 'ally' ? look.hit || BEAT_QUEST_SCENE_HIT_FX[last.habit] || 'spark-rise' : 'smoke-dark';
  const motion = last.k === 'foe' ? 'lunge' : last.k === 'heal' ? 'pray' : look.motion || {
    sure: 'aim',
    crit: 'dash',
    heavy: 'jump',
    drain: 'sway',
    eco: 'bob'
  }[last.habit] || 'bob';
  const label = last.k === 'foe' ? `${b.foe.name}の「${last.tech}」` : `${who ? who.name || beatQuestMonName(who.sp) : ''}の「${last.tech}」`;
  const hurtEach = last.k === 'foe' ? last.target === 'all' ? Math.round(last.v / 3) : last.v : 0;
  const sparkN = Math.round(10 + 14 * Math.min(1, amp));
  const sparks = last.k === 'ally' ? Array.from({
    length: sparkN
  }, (_, k) => {
    const ang = k / sparkN * Math.PI * 2 + k % 3 * 0.2;
    const d = 90 + k % 4 * 30;
    return {
      x: `${Math.cos(ang) * d}px`,
      y: `${Math.sin(ang) * d}px`,
      c: ['#fde047', '#fff', '#f9a8d4', '#7dd3fc'][k % 4]
    };
  }) : [];
  return React.createElement("div", {
    "data-beat-quest-scene": last.k,
    "data-beat-quest-scene-big": big ? '1' : undefined,
    className: `mhqs mhqs-${last.k}${big ? ' big' : ''}`,
    style: {
      '--amp': amp
    },
    onClick: finish
  }, React.createElement("div", {
    className: "shake"
  }, React.createElement("div", {
    className: "band"
  }, last.k === 'ally' ? React.createElement("i", {
    className: "fin"
  }, "フィニッシュ") : null, React.createElement("em", null, label), React.createElement("small", null, last.k === 'foe' ? `${last.rate}% 防いだ` : `成績 ${last.rate}%`, last.crit ? '・会心' : '')), React.createElement("div", {
    className: "foe"
  }, React.createElement("img", {
    className: `art ${last.k === 'foe' ? 'm-lunge' : last.k === 'ally' ? 'hit' : ''}`,
    src: beatQuestMonImg(b.foe.sp),
    alt: "",
    draggable: false
  }), last.k === 'ally' ? React.createElement(React.Fragment, null, React.createElement("img", {
    className: "burst",
    src: `${BEAT_QUEST_FX}${hitFx}.webp`,
    alt: ""
  }), React.createElement("img", {
    className: "burst b2",
    src: `${BEAT_QUEST_FX}${fxName}.webp`,
    alt: ""
  }), React.createElement("i", {
    className: "ring"
  }), React.createElement("div", {
    className: "sparks"
  }, sparks.map((p, k) => React.createElement("i", {
    key: k,
    style: {
      '--x': p.x,
      '--y': p.y,
      '--c': p.c
    }
  }))), React.createElement("b", {
    className: "num",
    ref: numRef
  }, "0")) : null, React.createElement("div", {
    className: "hp"
  }, React.createElement("i", {
    className: "ghost",
    style: {
      '--b': pct(foeBefore, b.foe.hpMax),
      '--a': pct(foeAfter, b.foe.hpMax)
    }
  }), React.createElement("i", {
    className: "cur",
    style: {
      '--b': pct(foeBefore, b.foe.hpMax),
      '--a': pct(foeAfter, b.foe.hpMax)
    }
  }))), ally && who ? React.createElement(BeatQuestSceneArt, {
    m: who,
    className: `hero m-${motion}`
  }) : null, React.createElement("img", {
    className: `fx fx-${last.k === 'foe' ? 'down' : last.k === 'heal' ? 'heal' : 'up'}`,
    src: `${BEAT_QUEST_FX}${fxName}.webp`,
    alt: ""
  }), last.k === 'ally' ? React.createElement("img", {
    className: "fx fx-up f2",
    src: `${BEAT_QUEST_FX}${fxName}.webp`,
    alt: ""
  }) : null, last.k === 'ally' && last.habit === 'crit' ? React.createElement("img", {
    className: "fx slash2",
    src: `${BEAT_QUEST_FX}slash-cyan.webp`,
    alt: ""
  }) : null, last.k === 'foe' || last.k === 'heal' ? React.createElement("div", {
    className: "party"
  }, b.members.map((m, i) => {
    const hit = last.k === 'foe' && (last.target === 'all' || last.aim === i);
    const before = hit ? Math.min(m.hpMax, m.hp + hurtEach) : m.hp;
    return React.createElement("div", {
      key: i,
      className: `pm${hit ? ' hit' : ''}`
    }, typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
      m: m
    }) : React.createElement("img", {
      src: beatQuestFaceSrc(m.sp),
      alt: "",
      draggable: false
    }), hit ? React.createElement("i", {
      className: "shield",
      style: {
        opacity: 0.25 + 0.75 * (last.rate / 100)
      }
    }) : null, React.createElement("div", {
      className: "hp"
    }, React.createElement("i", {
      className: "ghost",
      style: {
        '--b': pct(before, m.hpMax),
        '--a': pct(m.hp, m.hpMax)
      }
    }), React.createElement("i", {
      className: "cur g",
      style: {
        '--b': pct(before, m.hpMax),
        '--a': pct(m.hp, m.hpMax)
      }
    })));
  }), React.createElement("b", {
    className: "num",
    ref: numRef
  }, "0")) : null), big && who ? React.createElement("div", {
    className: "cutin"
  }, React.createElement(BeatQuestSceneArt, {
    m: who,
    className: "face"
  }), React.createElement("b", null, last.crit ? '会心!' : 'パーフェクト!')) : null, React.createElement("i", {
    className: "whiteout"
  }));
};
const BeatQuestPlayCoachHost = () => {
  const st = useBeatQuestStore();
  return React.createElement(BeatQuestPlayCoach, {
    b: st && st.battle
  });
};
const BeatQuestTurnFx = ({
  quest
}) => {
  if (!quest || !quest.turn || !quest.label) return null;
  const foe = !!quest.foe;
  return React.createElement(React.Fragment, null, typeof BeatQuestPlayBack === 'function' ? React.createElement(BeatQuestPlayFront, {
    quest: quest
  }) : null, !foe && typeof BeatQuestPlayCoach === 'function' && typeof useBeatQuestStore === 'function' ? React.createElement(BeatQuestPlayCoachHost, null) : null, React.createElement("div", {
    "data-beat-quest-turn-band": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 'calc(var(--mh-sa-bottom,0px) + 10px)',
      zIndex: 30,
      pointerEvents: 'none',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '4px 10px',
      borderRadius: 12,
      background: foe ? 'rgba(127,29,29,.9)' : 'rgba(10,8,24,.86)',
      border: `1px solid ${foe ? '#fca5a5' : '#fde047'}`
    }
  }, quest.face ? React.createElement("img", {
    src: quest.face,
    alt: "",
    style: {
      width: 32,
      height: 32,
      borderRadius: 8,
      objectFit: 'cover',
      flex: '0 0 32px'
    }
  }) : null, React.createElement("span", {
    style: {
      minWidth: 0,
      color: '#fff',
      font: '900 13px/1.3 sans-serif',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, quest.label)));
};
const beatQuestElTable = () => typeof BEAT_QUEST_ELEMENTS === 'object' && BEAT_QUEST_ELEMENTS ? BEAT_QUEST_ELEMENTS : {};
const beatQuestElOf = sp => {
  const s = typeof beatQuestSpeciesOf === 'function' ? beatQuestSpeciesOf(sp) : null;
  return s && s.el ? s.el : '';
};
const BEAT_QUEST_EL_GOOD = Object.freeze({
  light: 'dark',
  dark: 'light'
});
const beatQuestElVs = (a, d) => !a || !d ? '' : BEAT_QUEST_EL_GOOD[a] === d ? 'good' : BEAT_QUEST_EL_GOOD[d] === a ? 'bad' : '';
const beatQuestElWeak = d => Object.keys(BEAT_QUEST_EL_GOOD).filter(a => BEAT_QUEST_EL_GOOD[a] === d);
const BeatQuestElementIcon = ({
  el,
  size = 16,
  label = false,
  className = ''
}) => {
  const m = BEAT_QUEST_EL_MARK[el],
    e = BEAT_QUEST_ELEMENTS[el];
  if (!m || !e) return null;
  return React.createElement("span", {
    "data-beat-quest-el": el,
    className: className,
    role: "img",
    "aria-label": `属性 ${e.label}`,
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 2,
      flex: '0 0 auto',
      lineHeight: 1
    }
  }, React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    style: {
      display: 'block',
      flex: `0 0 ${size}px`
    }
  }, React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "11.5",
    fill: "#0b0820",
    stroke: m.color,
    strokeWidth: "1.5"
  }), m.d ? React.createElement("path", {
    d: m.d,
    fill: m.color,
    transform: "translate(2.4 2.4) scale(.8)"
  }) : React.createElement("path", {
    d: m.stroke,
    fill: "none",
    stroke: m.color,
    strokeWidth: "2.6",
    strokeLinecap: "round",
    transform: "translate(2.4 2.4) scale(.8)"
  })), label ? React.createElement("small", {
    style: {
      fontSize: 10,
      fontWeight: 900,
      color: m.color
    }
  }, e.label) : null);
};
const BeatQuestEl = ({
  el,
  s
}) => React.createElement(BeatQuestElementIcon, {
  el: el,
  size: s ? 16 : 20
});
const beatQuestMarksOf = (m, foe = false) => {
  const out = [];
  if (foe) {
    if (m.drained) out.push({
      t: '弱体 1T',
      k: 'down'
    });
  } else {
    const fx = m.fx || {};
    if (m.streak > 0) out.push({
      t: `連打 ×${m.streak}`,
      k: 'up'
    });
    if (fx.chain) out.push({
      t: `組 ${Math.min(m.chain || 0, BEAT_QUEST_SET_CHAIN.need)}/${BEAT_QUEST_SET_CHAIN.need}`,
      k: 'up'
    });
  }
  for (const x of Array.isArray(m.buffs) ? m.buffs : []) if (x && x.name && x.turns > 0) out.push({
    t: `${x.name} ${x.turns}T`,
    k: x.bad ? 'down' : 'up'
  });
  return out;
};
const beatQuestFxShort = fx => {
  const p = v => `${Math.round(v * 100)}%`,
    out = [];
  if (!fx) return out;
  if (fx.atk) out.push(`攻撃+${p(fx.atk)}`);
  if (fx.hp) out.push(`体力+${p(fx.hp)}`);
  if (fx.guardUp) out.push(`防ぎ+${p(fx.guardUp)}`);
  if (fx.streak) out.push('連打の手甲');
  if (fx.gamble) out.push('賭けの指輪');
  if (fx.chain) out.push('打楽器の組');
  if (fx.healer) out.push('癒しの花');
  if (fx.gutsUp && fx.gutsUp !== 1) out.push(`ガッツ回復×${fx.gutsUp}`);
  if (fx.marvUp) out.push(`MARVELOUSで+${p(fx.marvUp)}`);
  if (fx.fullUp) out.push(`フルコンボで+${p(fx.fullUp)}`);
  if (fx.foeHurt) out.push(`受けるダメージ+${p(fx.foeHurt)}`);
  return out;
};
const beatQuestTry = (b, who, i, perf, techId) => {
  if (!b || typeof beatQuestTurnApply !== 'function') return null;
  const r = beatQuestTurnApply({
    ...b,
    over: null,
    queue: [{
      who,
      i
    }]
  }, perf, techId);
  return r.log.length > b.log.length ? r.log[r.log.length - 1] : null;
};
const beatQuestPredictAlly = (b, i, tech) => {
  if (!tech) return null;
  const lo = beatQuestTry(b, 'ally', i, {
    rate: 0.85,
    base: 0.85,
    crit: false,
    marv: 0.5,
    full: false
  }, tech.id);
  const hi = beatQuestTry(b, 'ally', i, {
    rate: 1,
    base: 1,
    crit: tech.habit === 'crit',
    marv: 1,
    just: 1,
    full: true
  }, tech.id);
  if (!lo || !hi) return null;
  const a = Math.min(lo.v, hi.v),
    z = Math.max(lo.v, hi.v);
  return {
    lo: a,
    hi: z,
    heal: lo.k === 'heal',
    kill: lo.k === 'ally' && b.foe.hp > 0 && a >= b.foe.hp,
    maybe: lo.k === 'ally' && b.foe.hp > 0 && z >= b.foe.hp
  };
};
const beatQuestPredictFoe = b => {
  if (!b || b.over || !(b.foe.hp > 0) || typeof beatQuestFoeTechNow !== 'function') return null;
  const inQueue = b.queue.some(q => q.who === 'foe');
  const bb = inQueue ? b : {
    ...b,
    round: b.round + 1
  };
  const t = beatQuestFoeTechNow(bb);
  if (!t) return null;
  const l = beatQuestTry(bb, 'foe', 0, {
    rate: 0
  }, null);
  if (!l) return null;
  const g = beatQuestTry(bb, 'foe', 0, {
    rate: 0.85
  }, null);
  const each = x => x ? x.target === 'all' ? Math.round(x.v / 3) : x.v : 0;
  const hit = l.target === 'all' ? bb.members.map((m, i) => m.hp > 0 ? i : -1).filter(i => i >= 0) : [l.aim];
  return {
    t,
    target: l.target,
    aim: l.aim,
    v: each(l),
    lo: each(g),
    hit,
    stars: typeof beatQuestTechStars === 'function' ? beatQuestTechStars(t) : 1,
    dan: typeof beatQuestTechDan === 'function' ? beatQuestTechDan(t, bb.tier, true) : 3
  };
};
const BEAT_QUEST_TURN_LIVE = {
  q: null,
  unit: 0,
  dealt: 0,
  n: 0,
  w: 0,
  logAt: -1,
  on: null,
  playing: false
};
const beatQuestQuietLoading = () => !!BEAT_QUEST_TURN_LIVE.playing;
const beatQuestTurnLiveStart = (q, logAt) => {
  Object.assign(BEAT_QUEST_TURN_LIVE, {
    q,
    unit: Number(q && q.unit) || 0,
    dealt: 0,
    n: 0,
    w: 0,
    logAt
  });
};
const beatQuestTurnOnJudge = (q, judgment, precise = false) => {
  const L = BEAT_QUEST_TURN_LIVE;
  if (L.q !== q) beatQuestTurnLiveStart(q, L.logAt);
  const W = q && q.habit === 'sure' ? BEAT_QUEST_RATE_W_SURE : BEAT_QUEST_RATE_W;
  const w = Number(W[judgment]) || 0;
  L.n += 1;
  L.w += w;
  const v = q && !q.foe ? L.unit * w : 0;
  L.dealt += v;
  if (typeof L.on === 'function') {
    try {
      L.on(judgment, v, !!precise && judgment === 'MARVELOUS');
    } catch (_) {}
  }
};
const beatQuestSplitOf = (b, log) => {
  const notes = log && log.k === 'ally' && Number.isFinite(log.nd) ? Math.max(0, Math.min(log.v, log.nd)) : 0;
  return {
    notes,
    fin: Math.max(0, (log && log.v || 0) - notes),
    n: log && Number.isFinite(log.nn) ? log.nn : 0
  };
};
const BEAT_QUEST_VIEW_CSS = `
.bqv-main{flex:1;min-height:0;display:flex;flex-direction:column}
.bqv-scroll{flex:1;min-height:0;overflow-y:auto;padding:0 12px 8px;display:flex;flex-direction:column;gap:8px}
.bqv-el{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;flex:0 0 20px;border-radius:999px;font-style:normal;font-size:11px;font-weight:900;color:#0b0820;line-height:1}
.bqv-el.s{width:16px;height:16px;flex-basis:16px;font-size:10px}
.bqv-chip{display:inline-flex;align-items:center;gap:2px;height:20px;padding:0 6px;border-radius:8px;border:1px solid #3b3566;background:#0f0c22;font-size:11px;font-weight:900;color:#e2e8f0;white-space:nowrap}
.bqv-chip.up{border-color:#fbbf24;color:#fde68a}
.bqv-chip.down{border-color:#a78bfa;color:#c4b5fd}
.bqv-chip.good{border-color:#fde047;background:#fde047;color:#1a1300}
.bqv-chip.weak{border-color:#38bdf8;color:#7dd3fc}
.bqv-chip.none{color:#64748b}
.bqv-foe{position:relative;display:grid;grid-template-columns:104px minmax(0,1fr);gap:6px 10px;padding:8px;border-radius:16px;border:1px solid #3b3566;background:#1a1433}
.bqv-foe .artbox{position:relative;height:104px;border-radius:12px;background:radial-gradient(circle at 50% 62%,#3b2370,#140f2a);overflow:hidden}
.bqv-foe .artbox img.art{position:absolute;left:50%;bottom:2px;height:94%;max-width:96%;transform:translateX(-50%);object-fit:contain}
.bqv-foe .artbox img.art.hit{animation:mhqbHit .6s ease-out}
.bqv-foe .artbox img.art.down{opacity:.45;filter:grayscale(.6)}
.bqv-foe .info{min-width:0;display:flex;flex-direction:column;gap:4px}
.bqv-foe .nm{display:flex;align-items:center;gap:6px;min-width:0}
.bqv-foe .nm b{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-foe .nm small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-bar{position:relative;height:10px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
.bqv-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:999px}
.bqv-bar i.cur{background:#ef4444;transition:width .25s ease-out}
.bqv-bar i.pred{background:repeating-linear-gradient(45deg,#fde047 0 4px,#f59e0b 4px 8px);border-radius:0}
.bqv-bar i.pred.lo{opacity:.55}
.bqv-num{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:11px;font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-num b{font-size:13px;font-weight:900;color:#fff}
.bqv-chips{display:flex;gap:4px;flex-wrap:wrap;min-height:20px}
.bqv-low{grid-column:1 / -1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}
.bqv-pbox,.bqv-next{min-width:0;padding:6px 8px;border-radius:12px}
.bqv-pbox{border:2px solid #fde047;background:#2a2100}
.bqv-pbox.off{border:1px solid #3b3566;background:#0f0c22}
.bqv-pbox small i{font-style:normal}
.bqv-pbox small,.bqv-next small{display:block;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-pbox small{color:#fde68a}
.bqv-pbox.off small{color:#94a3b8}
.bqv-pbox b{display:flex;align-items:center;gap:4px;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.3}
.bqv-pbox.off b{font-size:13px;color:#94a3b8;line-height:1.9}
.bqv-pbox b em{font-style:normal;font-size:11px;font-weight:900;color:#1a1300;background:#fde047;padding:1px 6px;border-radius:8px}
.bqv-pbox b em.may{background:none;color:#fde68a;border:1px solid #fde047}
.bqv-next{border:2px solid #ef4444;background:#3b0d14}
.bqv-next small{color:#fca5a5}
.bqv-next b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;min-width:0}
.bqv-dan{margin-left:auto;display:inline-flex;align-items:flex-end;gap:2px;flex:0 0 auto;font-style:normal}
.bqv-dan span{width:4px;border-radius:2px;background:#4b4370}
.bqv-dan span:nth-child(1){height:5px}.bqv-dan span:nth-child(2){height:7px}.bqv-dan span:nth-child(3){height:9px}.bqv-dan span:nth-child(4){height:11px}.bqv-dan span:nth-child(5){height:13px}
.bqv-dan span.on{background:#f87171}
.bqv-mem .bqv-bar i.pred{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(45deg,#f87171 0 3px,#7f1d1d 3px 6px);border-radius:0}
.bqv-mem .bqv-bar i.pred.lo{background:repeating-linear-gradient(45deg,#fca5a5 0 3px,#b91c1c 3px 6px)}
.bqv-chip.danger{border-color:#ef4444;background:#7f1d1d;color:#fff}
.bqv-next .pd{display:flex;justify-content:space-between;align-items:baseline;gap:4px;font-size:11px;font-weight:700;color:#fecaca;white-space:nowrap}
.bqv-next .pd em{font-style:normal;font-size:16px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.bqv-order{display:flex;align-items:center;gap:4px;min-height:36px}
.bqv-order small{font-size:11px;font-weight:700;color:#cbd5e1;margin-right:2px;white-space:nowrap}
.bqv-order.r{display:none}
.bqv-order img{width:32px;height:32px;border-radius:8px;border:1px solid #3b3566;background:#1e1a36;object-fit:cover}
.bqv-order img.now{border:2px solid #fde047}
.bqv-order img.foe{border-color:#f87171}
.bqv-order img.foe.now{border-color:#fde047}
.bqv-party{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.bqv-mem{position:relative;min-width:0;padding:6px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.bqv-mem.now{border:2px solid #fde047;padding:5px}
.bqv-mem.down{opacity:.4}
.bqv-mem.hurt{animation:mhqbHurt .5s ease-out}
.bqv-mem .r1{display:flex;gap:6px;align-items:center;min-width:0}
.bqv-mem .r1 img{width:32px;height:32px;flex:0 0 32px;border-radius:8px;object-fit:cover;background:#140f2a}
.bqv-mem .r1 div{min-width:0}
.bqv-mem .r1 b{display:block;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-mem .r1 b.long{font-size:11px}
.bqv-mem .r1 small{display:flex;align-items:center;gap:4px;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-mem .r1 small .s2{display:none}
.bqv-mem .st{display:flex;gap:8px;margin-top:4px;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-mem .st b{font-size:11px;font-weight:900;color:#fff}
.bqv-g{margin-top:4px;font-size:10px;font-weight:700;color:#cbd5e1}
.bqv-g .lb{display:flex;justify-content:space-between;align-items:baseline;white-space:nowrap}
.bqv-g .lb b{font-size:11px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.bqv-g .bqv-bar{height:6px;margin-top:1px}
.bqv-g .bqv-bar i{transition:width .25s ease-out}
.bqv-mem .marks{display:flex;gap:3px;margin-top:4px;height:20px;overflow:hidden}
.bqv-mem .marks .bqv-chip{height:18px;padding:0 4px;font-size:10px}
.bqv-mem .gear{margin-top:3px;font-size:10px;font-weight:700;line-height:1.35;color:#a7f3d0;height:2.7em;overflow:hidden}
.bqv-mem .gear div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-mem .gear .none{color:#64748b}
.bqv-mem .dmg{position:absolute;right:4px;top:4px;padding:1px 5px;border-radius:8px;background:#b91c1c;font-size:11px;font-weight:900;color:#fff;animation:bqvFade 1.6s ease-out forwards}
@keyframes bqvFade{0%,70%{opacity:1}100%{opacity:0}}
.bqv-panel{display:flex;flex-direction:column;gap:6px;padding:8px 12px calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #3b3566;background:#0f0b22}
.bqv-panel .head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.bqv-panel .head h3{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-panel .head small{font-size:11px;font-weight:900;color:#fbbf24;white-space:nowrap}
.bqv-techs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.bqv-tech{display:flex;flex-direction:column;gap:1px;min-width:0;min-height:44px;padding:5px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.bqv-tech:active{transform:translateY(3px);box-shadow:none}
.bqv-tech[aria-pressed="true"]{border:2px solid #fde047;padding:4px 7px}
.bqv-tech:disabled{opacity:.45;box-shadow:none}
.bqv-tech b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0;line-height:1.3}
.bqv-tech b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.bqv-tech b i{font-style:normal;font-size:11px;color:#fbbf24}
.bqv-tech small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.4}
.bqv-tech small em{font-style:normal;color:#fde68a}
.bqv-tech small.ds{color:#94a3b8;white-space:normal;word-break:auto-phrase;height:2.8em}
.bqv-tech.rest b em{color:#fde68a}
.bqv-panel .warn{font-size:13px;font-weight:700;color:#fca5a5}
@media (max-width:360px){.bqv-tech small .hb{display:none}.bqv-mem .r1 small .s2{display:none!important}.bqv-mem .st{display:flex!important;margin-top:2px}.bqv-g{margin-top:2px}.bqv-pbox b{font-size:16px}.bqv-tech small.ds{display:none}.bqv-mem .gear{display:none}.bqv-mem .r1 img{width:24px;height:24px;flex-basis:24px}.bqv-mem .r1 b,.bqv-mem .r1 b.long{font-size:11px}.bqv-pbox small i{display:none}}
@media (max-height:640px){.bqv-foe{grid-template-columns:80px minmax(0,1fr)}.bqv-foe .artbox{height:80px}.bqv-tech small.ds{display:none}.bqv-mem .gear,.bqv-mem .st,.bqv-R .mhqb-run,.bqv-order{display:none}.bqv-mem .r1 small .s2{display:inline}.bqv-mem .marks{margin-top:2px}}
/* 横(左右に分ける・窓口 12/13 18時「左に味方3体と技・ガッツ、右に敵と体力のバー・ダメージ予測」) */
.bqv-wide{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;grid-template-areas:"L R" "P R";column-gap:10px;padding:0 10px 0 calc(10px + var(--mh-sa-left,0px))}
.bqv-wide .bqv-scroll{display:contents}
.bqv-wide .bqv-L{grid-area:L;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px}
.bqv-wide .bqv-R{grid-area:R;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding-right:var(--mh-sa-right,0px);padding-bottom:8px}
.bqv-wide .bqv-panel{grid-area:P;padding:6px 0 calc(6px + var(--mh-sa-bottom,0px));border-top:0;background:none}
.bqv-wide .bqv-foe{grid-template-columns:minmax(0,1fr) 150px}
.bqv-wide .bqv-foe .artbox{grid-column:2;grid-row:1;height:150px}
.bqv-wide .bqv-foe .info{grid-column:1;grid-row:1}
.bqv-wide .bqv-tech small.ds{display:none}
.bqv-wide .bqv-mem .gear,.bqv-wide .bqv-mem .st,.bqv-wide .bqv-L .mhqb-log{display:none}
.bqv-wide .bqv-mem .r1 small .s2{display:inline}
.bqv-wide .bqv-g{margin-top:2px}
.bqv-wide .bqv-mem .marks{margin-top:2px}
.bqv-wide .bqv-order{min-height:32px}
.bqv-wide .bqv-L .bqv-order{display:none}
.bqv-wide .bqv-R .bqv-order.r{display:flex}
.bqv-wide .bqv-order img{width:28px;height:28px}
/* 演奏を重ねているとき(後ろに敷いた戦いの画面) */
.bqv-back{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.bqv-back .bqv-dim{position:absolute;inset:0;background:rgba(2,6,23,.42);z-index:5}
.bqv-front{position:absolute;inset:0;z-index:29;pointer-events:none}
.bqv-front .bqv-fx{position:absolute;inset:0}
.bqv-front .bqv-fx i,.bqv-front .bqv-fx b{will-change:transform,opacity}
.bqv-front .bqv-fx i{position:absolute;left:0;top:0;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:999px;opacity:0;background:radial-gradient(circle,#fff 0 28%,var(--c,#67e8f9) 52%,rgba(255,255,255,0) 72%)}
.bqv-front .bqv-fx b{position:absolute;left:0;top:0;opacity:0;font-size:16px;font-weight:900;color:#fff;text-shadow:0 2px 0 #7c2d12;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-front .bqv-fx b[data-just]{color:#fef08a;text-shadow:0 2px 0 #7c2d12,0 0 6px rgba(255,255,255,.9)}
main[data-rhythm-quest-back],main[data-rhythm-quest-back] [data-rhythm-play-area]{background:none!important}
main[data-rhythm-quest-back] [data-rhythm-play-area]::before{opacity:.8}
main[data-rhythm-quest-back] [data-rhythm-lane-svg]>polygon:first-of-type{fill-opacity:.6}
main[data-rhythm-quest-back] [data-rhythm-lane-svg]>polygon[fill="url(#rhythmLaneSvgFill)"]{fill-opacity:.75}
main[data-rhythm-quest-back] [data-rhythm-hud-left],main[data-rhythm-quest-back] [data-rhythm-hud-songline],main[data-rhythm-quest-back] [data-rhythm-life],main[data-rhythm-quest-back] [data-rhythm-song-clock],main[data-rhythm-quest-back] [data-rhythm-luck]{visibility:hidden}
.bqv-back .bqv-faint{position:absolute;inset:0;display:flex;flex-direction:column;opacity:.32}
.bqv-back .bqv-faint .artbox{animation:bqvGone .3s ease-out both}
.bqv-stage{position:absolute;inset:0;z-index:6;pointer-events:none}
.bqv-stage .foe,.bqv-stage .hero{position:absolute;top:calc(74px + var(--mh-sa-top,0px));width:40%;height:28%;display:flex;align-items:flex-end;justify-content:center}
.bqv-stage .foe{left:0;animation:bqvInL .35s ease-out both}
.bqv-stage .hero{right:0;animation:bqvInR .35s ease-out both}
/* 影のフィルター(drop-shadow)は、動かすたびに大きな描きの面を作るのでやめた(描画 −27MB・切り分けの計測) */
.bqv-stage img{max-width:100%;max-height:100%;object-fit:contain}
/* 叩くたびに動かす物は、最初から1枚の層にしておく(動かすたびに層を作って捨てない) */
.bqv-stage .foe,.bqv-stage .hero,.bqv-stage .hero .one{will-change:transform}
.bqv-stage .hero .art{max-width:100%;max-height:100%;width:auto;height:100%;object-fit:contain;transform:scaleX(-1)}
.bqv-stage .hero.many{flex-direction:column;align-items:flex-end;justify-content:flex-start;gap:2px}
.bqv-stage .hero.many .one{height:32%;display:flex;justify-content:flex-end}
.bqv-stage.wide .foe,.bqv-stage.wide .hero{top:auto;bottom:6%;width:26%;height:55%}
/* コンボの字が味方の絵に重ならないよう、置き場が「自動・上」のときだけ動かす(遊び手が左・右・真ん中を選んでいればそのまま) */
main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-pos="AUTO"],main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-pos="HUD"]{left:3%;right:auto;top:42%}
main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-wide="1"][data-combo-pos="AUTO"],main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-wide="1"][data-combo-pos="HUD"]{left:auto;right:3%;top:20%}
@keyframes bqvInL{0%{transform:translateX(-40%);opacity:0}100%{transform:none;opacity:1}}
@keyframes bqvInR{0%{transform:translateX(40%);opacity:0}100%{transform:none;opacity:1}}
/* レーンは奥からせり上がる(位置を測るのに響かないよう transform は使わず、下から見せていく) */
main[data-rhythm-quest-back] [data-rhythm-play-area]{animation:bqvLaneRise .45s cubic-bezier(.2,.9,.3,1) both}
@keyframes bqvLaneRise{0%{clip-path:inset(70% 0 0 0);opacity:0}100%{clip-path:inset(0 0 0 0);opacity:1}}
/* 戦いの画面から演奏へ: 演奏の奥に敷いた戦いの画面が、押した瞬間の見た目(くっきり)から薄くなる。演奏から戻ったら、フィニッシュのあとに敵と味方が左右から戻る */
.bqv-back .bqv-faint{animation:bqvFaint .45s ease-out both}
@keyframes bqvFaint{0%{opacity:1}100%{opacity:.32}}
.bqv-entering .bqv-R{animation:bqvInL .35s ease-out both}
.bqv-entering .bqv-L{animation:bqvInR .35s ease-out both}
.bqv-entering .bqv-panel{animation:bqvInB .35s ease-out both}
@keyframes bqvInB{0%{transform:translateY(100%);opacity:0}100%{transform:none;opacity:1}}
/* 演奏の間は細かい字を出さない。並びは押した瞬間の戦いの画面と同じまま(跳ねない)、字だけ薄くなって消える */
.bqv-back .bqv-mem .st,.bqv-back .bqv-mem .marks,.bqv-back .bqv-mem .gear,.bqv-back .bqv-mem .r1 small,.bqv-back .bqv-mem .r1 b,.bqv-back .bqv-g .lb,.bqv-back .bqv-g+.bqv-g,.bqv-back .bqv-order,.bqv-back .bqv-foe .info,.bqv-back .bqv-low{animation:bqvGone .4s ease-out both}
@keyframes bqvGone{0%{opacity:1}100%{opacity:0}}
.bqv-band{position:absolute;z-index:7;left:calc(8px + var(--mh-sa-left,0px));right:calc(64px + var(--mh-sa-right,0px));top:calc(6px + var(--mh-sa-top,0px));display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:14px;border:1px solid #ef4444;background:rgba(15,12,34,.88)}
.bqv-band.foe{border-color:#7dd3fc}
.bqv-band.wide{right:auto;width:min(420px,42%)}
.bqv-band .face{flex:0 0 44px;width:44px;height:44px;border-radius:12px;overflow:hidden;background:#140f2a}
.bqv-band .face img{width:100%;height:100%;object-fit:cover}
.bqv-band .mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.bqv-band .mid p{display:flex;align-items:center;gap:4px;min-width:0}
.bqv-band .mid p b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-band .mid p small{margin-left:auto;font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-band .bqv-bar{height:8px}
.bqv-band .hpn{font-size:11px;font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-band .hpn b{font-size:13px;font-weight:900;color:#fff}
.bqv-band .run{flex:0 0 auto;min-width:64px;text-align:right}
.bqv-band .run small{display:block;font-size:10px;font-weight:700;color:#fde68a;white-space:nowrap}
.bqv-band.foe .run small{color:#bae6fd}
.bqv-band .run b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.bqv-chip.kill{border-color:#fde047;background:#3a2a00;color:#fde047}
`;
const useBeatQuestWideView = () => useBeatQuestWide();
const BeatQuestDanPips = ({
  d
}) => {
  const n = Math.max(1, Math.min(5, Math.round(Number(d) || 1)));
  return React.createElement("i", {
    className: "bqv-dan",
    "aria-label": `譜面の段 ${n}`
  }, [1, 2, 3, 4, 5].map(k => React.createElement("span", {
    key: k,
    className: k <= n ? 'on' : ''
  })));
};
const BeatQuestFoeCard = ({
  b,
  pred,
  fp,
  hit,
  live
}) => {
  const kind = BEAT_QUEST_RUN_KINDS[b.foe.kind || 'boss'] || BEAT_QUEST_RUN_KINDS.boss;
  const boss = (b.foe.kind || 'boss') === 'boss';
  const el = beatQuestElOf(b.foe.sp);
  const weak = beatQuestElWeak(el);
  const max = Math.max(1, b.foe.hpMax),
    hp = Math.max(0, b.foe.hp);
  const pct = v => `${Math.max(0, Math.min(100, v / max * 100))}%`;
  const marks = beatQuestMarksOf(b.foe, true);
  const show = pred && !pred.heal;
  return React.createElement("div", {
    "data-beat-quest-foe": true,
    className: "bqv-foe"
  }, React.createElement("div", {
    className: "artbox"
  }, React.createElement("img", {
    key: `art${b.log.length}`,
    className: `art${hit ? ' hit' : ''}${b.killed ? ' down' : ''}`,
    src: beatQuestMonImg(b.foe.sp),
    alt: "",
    draggable: false
  }), live ? null : React.createElement(BeatQuestAllyAct, {
    key: `act${b.log.length}`,
    log: hit ? b.log[b.log.length - 1] : null,
    sp: hit ? b.members[b.log[b.log.length - 1].i].sp : ''
  })), React.createElement("div", {
    className: "info"
  }, React.createElement("p", {
    className: "nm"
  }, React.createElement(BeatQuestEl, {
    el: el
  }), React.createElement("b", null, b.foe.name), kind.label && kind.label !== b.foe.name ? React.createElement("small", null, kind.label) : null), React.createElement("div", {
    className: "bqv-bar",
    "data-beat-quest-foe-hp": true
  }, React.createElement("i", {
    className: "cur",
    style: {
      width: pct(hp)
    }
  }), show ? React.createElement(React.Fragment, null, React.createElement("i", {
    className: "pred lo",
    style: {
      left: pct(Math.max(0, hp - pred.lo)),
      width: pct(Math.min(hp, pred.lo))
    }
  }), React.createElement("i", {
    className: "pred",
    style: {
      left: pct(Math.max(0, hp - pred.hi)),
      width: pct(Math.max(0, Math.min(hp, pred.hi) - Math.min(hp, pred.lo)))
    }
  })) : null), React.createElement("div", {
    className: "bqv-num"
  }, React.createElement("span", null, React.createElement("b", {
    "data-beat-quest-foe-hp-num": true
  }, hp.toLocaleString()), " / ", max.toLocaleString()), React.createElement("span", null, "攻 ×", (Number(b.foe.atk) || 1).toFixed(2), "・速 ", React.createElement("b", null, b.foe.speed))), React.createElement("div", {
    className: "bqv-chips"
  }, weak.length ? React.createElement("span", {
    className: "bqv-chip weak"
  }, "苦手 ", weak.map(w => React.createElement(BeatQuestEl, {
    key: w,
    el: w,
    s: true
  }))) : null, b.killed ? React.createElement("span", {
    "data-beat-quest-overkill": true,
    className: "bqv-chip kill"
  }, "撃破! 残り", Math.max(0, BEAT_QUEST_BOSS_ROUNDS - b.round + 1), "ターンで上乗せ") : null, marks.length ? marks.map((x, k) => React.createElement("span", {
    key: k,
    className: `bqv-chip ${x.k}`
  }, x.t)) : b.killed ? null : React.createElement("span", {
    className: "bqv-chip none"
  }, "弱体なし"), boss ? React.createElement("span", {
    className: "bqv-chip"
  }, "ターン ", b.round, "/", BEAT_QUEST_BOSS_ROUNDS) : React.createElement("span", {
    className: "bqv-chip"
  }, "ターン ", b.round))), React.createElement("div", {
    className: "bqv-low"
  }, show ? React.createElement("div", {
    "data-beat-quest-pred": true,
    className: "bqv-pbox"
  }, React.createElement("small", null, "ダメージ予測", React.createElement("i", null, "(成績85%以上)")), React.createElement("b", null, pred.lo === pred.hi ? pred.lo.toLocaleString() : `${pred.lo.toLocaleString()}〜${pred.hi.toLocaleString()}`, pred.kill ? React.createElement("em", null, "倒せる") : pred.maybe ? React.createElement("em", {
    className: "may"
  }, "倒せる?") : null)) : pred && pred.heal ? React.createElement("div", {
    "data-beat-quest-pred": true,
    className: "bqv-pbox"
  }, React.createElement("small", null, "全員の体力が戻る"), React.createElement("b", null, "+", pred.lo, "〜", pred.hi)) : React.createElement("div", {
    "data-beat-quest-pred": true,
    className: "bqv-pbox off"
  }, React.createElement("small", null, "ダメージ予測"), React.createElement("b", null, "技を選ぶと出る")), React.createElement("div", {
    "data-beat-quest-foe-next": true,
    className: "bqv-next"
  }, React.createElement("small", null, "次の行動"), fp ? React.createElement(React.Fragment, null, React.createElement("b", null, fp.t.name, React.createElement(BeatQuestDanPips, {
    d: fp.dan
  })), React.createElement("div", {
    className: "pd"
  }, React.createElement("span", null, fp.target === 'all' ? '全員に' : `${b.members[fp.aim] ? b.members[fp.aim].name || beatQuestMonName(b.members[fp.aim].sp) : ''}に`), React.createElement("span", null, "−", React.createElement("em", null, fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v), fp.target === 'all' ? 'ずつ' : ''))) : React.createElement(React.Fragment, null, React.createElement("b", null, "—"), React.createElement("div", {
    className: "pd"
  }, React.createElement("span", null, b.over ? '戦いは終わり' : 'なし'))))));
};
const BeatQuestMemCard = ({
  m,
  now,
  hurt,
  foeEl,
  inc = null
}) => {
  const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
  const name = m.name || beatQuestMonName(m.sp);
  const el = beatQuestElOf(m.sp);
  const vs = beatQuestElVs(el, foeEl);
  const danger = !!(inc && m.hp > 0 && inc.v >= m.hp);
  const marks = [...(danger ? [{
    t: inc.lo >= m.hp ? '倒される' : '危ない',
    k: 'danger'
  }] : []), ...(vs === 'good' ? [{
    t: '得意',
    k: 'good'
  }] : vs === 'bad' ? [{
    t: '苦手',
    k: 'down'
  }] : []), ...beatQuestMarksOf(m)];
  const fx = beatQuestFxShort(m.fx);
  const pct = (v, max) => `${Math.max(0, Math.min(100, v / Math.max(1, max) * 100))}%`;
  return React.createElement("div", {
    "data-beat-quest-mem": true,
    className: `bqv-mem${now ? ' now' : ''}${m.hp <= 0 ? ' down' : ''}${hurt ? ' hurt' : ''}`
  }, hurt ? React.createElement("span", {
    className: "dmg"
  }, "−", hurt) : null, React.createElement("div", {
    className: "r1"
  }, typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
    m: m,
    size: 32
  }) : React.createElement("img", {
    src: beatQuestFaceSrc(m.sp),
    alt: "",
    draggable: false
  }), React.createElement("div", null, React.createElement("b", {
    className: name.length > 4 ? 'long' : ''
  }, name), React.createElement("small", null, "Lv.", m.lv, React.createElement(BeatQuestEl, {
    el: el,
    s: true
  }), React.createElement("span", {
    className: "s2"
  }, "攻", m.atk, " 速", m.speed)))), React.createElement("div", {
    className: "st"
  }, React.createElement("span", null, "攻 ", React.createElement("b", null, m.atk)), React.createElement("span", null, "速 ", React.createElement("b", null, m.speed))), React.createElement("div", {
    className: "bqv-g"
  }, React.createElement("div", {
    className: "lb"
  }, "体力", React.createElement("b", null, m.hp, "/", m.hpMax)), React.createElement("div", {
    className: "bqv-bar",
    "data-beat-quest-mem-hp": true
  }, React.createElement("i", {
    style: {
      width: pct(m.hp, m.hpMax),
      background: '#34d399'
    }
  }), inc && m.hp > 0 ? React.createElement(React.Fragment, null, React.createElement("i", {
    className: "pred",
    style: {
      left: pct(Math.max(0, m.hp - inc.v), m.hpMax),
      width: pct(Math.min(m.hp, inc.v) - Math.min(m.hp, inc.lo), m.hpMax)
    }
  }), React.createElement("i", {
    className: "pred lo",
    style: {
      left: pct(Math.max(0, m.hp - inc.lo), m.hpMax),
      width: pct(Math.min(m.hp, inc.lo), m.hpMax)
    }
  })) : null)), React.createElement("div", {
    className: "bqv-g"
  }, React.createElement("div", {
    className: "lb"
  }, "ガッツ", React.createElement("b", null, g)), React.createElement("div", {
    className: "bqv-bar"
  }, React.createElement("i", {
    style: {
      width: pct(g, BEAT_QUEST_GUTS_MAX),
      background: '#facc15'
    }
  }))), React.createElement("div", {
    className: "marks"
  }, marks.length ? marks.map((x, k) => React.createElement("span", {
    key: k,
    className: `bqv-chip ${x.k}`
  }, x.t)) : React.createElement("span", {
    className: "bqv-chip none"
  }, "強化なし")), React.createElement("div", {
    className: "gear"
  }, fx.length ? fx.slice(0, 2).map((t, k) => React.createElement("div", {
    key: k
  }, k === 1 && fx.length > 2 ? `${t} ほか${fx.length - 2}` : t)) : React.createElement("div", {
    className: "none"
  }, "装備なし")));
};
const beatQuestOrderIcons = b => (b.over ? [] : b.queue).map((q, k) => q.who === 'foe' ? React.createElement("img", {
  key: `f${k}`,
  className: `foe${k === 0 ? ' now' : ''}`,
  src: beatQuestFaceSrc(b.foe.sp),
  alt: ""
}) : typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
  key: `a${k}`,
  m: b.members[q.i],
  size: 32,
  className: k === 0 ? 'now' : ''
}) : React.createElement("img", {
  key: `a${k}`,
  className: k === 0 ? 'now' : '',
  src: beatQuestFaceSrc(b.members[q.i].sp),
  alt: ""
}));
const BeatQuestRunSteps = ({
  run
}) => run ? React.createElement("div", {
  "data-beat-quest-run": true,
  className: "mhqb-run"
}, run.foes.map((f, k) => {
  const state = k < run.step ? 'done' : k === run.step ? 'now' : 'next';
  const open = state !== 'next' || f.kind === 'boss';
  return React.createElement("div", {
    key: k,
    className: `step ${state}`
  }, open ? React.createElement("img", {
    src: beatQuestFaceSrc(f.sp),
    alt: "",
    draggable: false
  }) : React.createElement("i", null, "?"), React.createElement("small", null, open ? (BEAT_QUEST_RUN_KINDS[f.kind] || {}).label : '—'));
})) : null;
const BeatQuestBattleView = ({
  b,
  pred,
  live,
  showLog = true,
  panel = null
}) => {
  const wide = useBeatQuestWideView();
  const now = beatQuestTurnNow(b);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const fp = beatQuestPredictFoe(b);
  const foeEl = beatQuestElOf(b.foe.sp);
  const nameOf = m => m.name || beatQuestMonName(m.sp);
  const icons = beatQuestOrderIcons(b);
  const hurtOf = i => !live && last && last.k === 'foe' && last.v > 0 && (last.target === 'all' || last.aim === i) ? last.target === 'all' ? Math.round(last.v / 3) : last.v : 0;
  return React.createElement("div", {
    className: `bqv-main${wide ? ' bqv-wide' : ''}`
  }, React.createElement("div", {
    className: "bqv-scroll"
  }, React.createElement("div", {
    className: "bqv-R"
  }, React.createElement(BeatQuestRunSteps, {
    run: b.run
  }), icons.length ? React.createElement("div", {
    "data-beat-quest-order-wide": true,
    className: "bqv-order r"
  }, React.createElement("small", null, "行動の順"), beatQuestOrderIcons(b)) : null, React.createElement(BeatQuestFoeCard, {
    b: b,
    pred: pred,
    fp: fp,
    hit: !live && last && last.k === 'ally',
    live: live
  })), React.createElement("div", {
    className: "bqv-L"
  }, icons.length ? React.createElement("div", {
    "data-beat-quest-order": true,
    className: "bqv-order"
  }, React.createElement("small", null, "行動の順"), icons) : null, React.createElement("div", {
    className: "bqv-party"
  }, live ? null : React.createElement(BeatQuestFoeAct, {
    key: `fact${b.log.length}`,
    log: last,
    aim: last && last.k === 'foe' ? last.aim : -1
  }), b.members.map((m, i) => React.createElement(BeatQuestMemCard, {
    key: `${i}-${b.log.length}`,
    m: m,
    now: !!(now && now.who === 'ally' && now.i === i),
    hurt: hurtOf(i),
    foeEl: foeEl,
    inc: !live && fp && fp.hit.includes(i) ? fp : null
  }))), showLog && last ? React.createElement("p", {
    "data-beat-quest-log": true,
    className: `mhqb-log ${last.k}`
  }, last.k === 'rest' ? `${nameOf(b.members[last.i])}はガッツをためた(+${last.v})` : last.k === 'heal' ? `「${last.tech}」 成績 ${last.rate}% → 全員の体力 +${last.v}` : last.k === 'ally' ? `${last.crit ? '会心! ' : ''}「${last.tech}」 成績 ${last.rate}% → ${last.v.toLocaleString()} ダメージ${last.drain ? '・敵を弱らせた' : ''}${last.streak ? `・連打 ${last.streak}` : ''}` : `${last.drained ? '弱った' : ''}「${last.tech}」を ${last.rate}% 防いだ → ${last.v} ダメージを受けた`) : null)), panel);
};
const BEAT_QUEST_BACK_ORBS = 6,
  BEAT_QUEST_BACK_NUMS = 4;
const BeatQuestPlayBack = ({
  quest
}) => {
  React.useEffect(() => {
    BEAT_QUEST_TURN_LIVE.playing = true;
    return () => {
      BEAT_QUEST_TURN_LIVE.playing = false;
      BEAT_QUEST_TURN_LIVE.back = true;
    };
  }, []);
  const st = typeof useBeatQuestStore === 'function' ? useBeatQuestStore() : null;
  const b = st && st.battle;
  if (!b) return null;
  const now = beatQuestTurnNow(b) || {
    i: 0
  };
  const pred = !quest.foe && quest.techId && b.members[now.i] ? beatQuestPredictAlly(b, now.i, beatQuestTechById(b.members[now.i].sp, quest.techId, b.members[now.i])) : null;
  const wide = useBeatQuestWideView();
  const fp = quest.foe ? beatQuestPredictFoe(b) : null;
  const heroes = !quest.foe ? [now.i] : fp && fp.target === 'one' ? [fp.aim] : b.members.map((m, i) => m.hp > 0 ? i : -1).filter(i => i >= 0);
  return React.createElement("div", {
    "data-beat-quest-back": true,
    "aria-hidden": "true",
    className: "mhbq bqv-back"
  }, React.createElement("style", null, BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS), React.createElement("div", {
    className: "bqv-faint"
  }, React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: () => {},
    backLabel: "ダンジョンへ",
    compact: true
  })), React.createElement(BeatQuestBattleView, {
    b: b,
    pred: pred,
    live: true,
    showLog: false
  })), React.createElement("i", {
    className: "bqv-dim"
  }), React.createElement("div", {
    "data-beat-quest-stage": true,
    className: `bqv-stage${wide ? ' wide' : ''}`
  }, React.createElement("div", {
    className: "foe"
  }, React.createElement("img", {
    src: beatQuestMonImg(b.foe.sp),
    alt: "",
    draggable: false
  })), heroes.length === 1 ? React.createElement("div", {
    className: "hero",
    "data-i": heroes[0]
  }, React.createElement(BeatQuestSceneArt, {
    m: b.members[heroes[0]],
    className: "art"
  })) : React.createElement("div", {
    className: "hero many"
  }, heroes.map(i => React.createElement("div", {
    key: i,
    className: "one",
    "data-i": i
  }, React.createElement(BeatQuestSceneArt, {
    m: b.members[i],
    className: "art"
  }))))));
};
const BeatQuestPlayFront = ({
  quest
}) => {
  const wide = useBeatQuestWideView();
  const st = typeof useBeatQuestStore === 'function' ? useBeatQuestStore() : null;
  const b = st && st.battle;
  const rootRef = React.useRef(null),
    fxRef = React.useRef(null),
    runRef = React.useRef(null);
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || !b) return undefined;
    const fx = fxRef.current;
    const orbs = fx ? [...fx.querySelectorAll('i')] : [];
    const nums = fx ? [...fx.querySelectorAll('b')] : [];
    const hpBar = root.querySelector('[data-beat-quest-band-hp] i.cur'),
      hpNum = root.querySelector('[data-beat-quest-band-hp-num]');
    const main = root.closest('main');
    const runB = runRef.current ? runRef.current.querySelector('b') : null;
    const stage = main ? main.querySelector('[data-beat-quest-stage]') : null;
    const art = stage ? stage.querySelector('.foe') : root.querySelector('.bqv-band .face');
    const heroEls = stage ? [...stage.querySelectorAll('.hero, .hero .one')].filter(x => !x.classList.contains('many')) : [];
    const party = main ? main.querySelector('[data-beat-quest-back] .bqv-party') : null;
    let ko = 0,
      kn = 0;
    const hp0 = b.foe.hp,
      max = Math.max(1, b.foe.hpMax);
    const anims = [];
    const keep = a => {
      anims.push(a);
      if (anims.length > 24) {
        const x = anims.shift();
        try {
          x.cancel();
        } catch (_) {}
      }
    };
    BEAT_QUEST_TURN_LIVE.on = (judgment, v, just = false) => {
      const L = BEAT_QUEST_TURN_LIVE;
      const color = just ? BEAT_QUEST_JUST_COLOR : BEAT_QUEST_JUDGE_COLOR[judgment] || '#fff';
      const rr = root.getBoundingClientRect();
      const hero = heroEls.length ? heroEls[L.n % heroEls.length] : party;
      const tgt = quest.foe ? hero : art;
      const src = quest.foe ? art : hero;
      if (!tgt || typeof tgt.animate !== 'function') return;
      const ctr = el => {
        const r = el.getBoundingClientRect();
        return [r.left - rr.left + r.width / 2, r.top - rr.top + r.height * 0.55, r];
      };
      const [tx, ty, t] = ctr(tgt);
      const [fromX, fromY] = src ? ctr(src) : [rr.width / 2, rr.height - 90];
      const good = judgment !== 'MISS' && judgment !== 'BAD',
        amp = just ? 1.25 : judgment === 'MARVELOUS' ? 1 : judgment === 'EXCELLENT' ? 0.85 : judgment === 'GREAT' ? 0.65 : 0.45;
      if (good && src && typeof src.animate === 'function') keep(src.animate([{
        transform: 'translateX(0)'
      }, {
        transform: `translateX(${quest.foe ? 10 : -14 * amp}px)`
      }, {
        transform: 'translateX(0)'
      }], {
        duration: 200,
        easing: 'ease-out'
      }));
      if (good && !quest.foe) keep(tgt.animate([{
        transform: 'translateX(0)'
      }, {
        transform: `translateX(${-8 * amp}px) scale(${1 - 0.04 * amp})`,
        offset: 0.4
      }, {
        transform: 'translateX(0)'
      }], {
        duration: 260,
        delay: 300,
        easing: 'ease-out'
      }));
      if (quest.foe && !good) keep(tgt.animate([{
        transform: 'translateX(0)'
      }, {
        transform: 'translateX(10px)',
        offset: 0.4
      }, {
        transform: 'translateX(0)'
      }], {
        duration: 260,
        delay: 300,
        easing: 'ease-out'
      }));
      if (judgment !== 'MISS' && judgment !== 'BAD') {
        const o = orbs[ko++ % orbs.length];
        if (o) {
          o.style.setProperty('--c', quest.foe ? '#7dd3fc' : color);
          const sz = just ? 1.7 : judgment === 'MARVELOUS' ? 1.3 : judgment === 'EXCELLENT' ? 1.1 : judgment === 'GREAT' ? 0.9 : 0.7;
          const ex = quest.foe ? fromX + (tx - fromX) * 0.82 : tx,
            ey = quest.foe ? fromY + (ty - fromY) * 0.82 : ty;
          keep(o.animate([{
            transform: `translate(${fromX}px,${fromY}px) scale(${sz})`,
            opacity: 1
          }, {
            transform: `translate(${ex}px,${ey}px) scale(${sz * 0.7})`,
            opacity: 1,
            offset: 0.85
          }, {
            transform: `translate(${ex}px,${ey}px) scale(${sz * (quest.foe ? 2.6 : 1.6)})`,
            opacity: 0
          }], {
            duration: 380,
            easing: 'ease-in'
          }));
        }
      }
      if (!quest.foe && v > 0) {
        const n = nums[kn++ % nums.length];
        const nx = tx - 12,
          ny = t.top - rr.top + 10;
        if (n) {
          n.textContent = String(Math.max(1, Math.round(v)));
          const dx = L.n * 29 % 40 - 20;
          const ns = just ? 1.5 : judgment === 'MARVELOUS' ? 1.15 : judgment === 'EXCELLENT' ? 1 : 0.85;
          if (just) n.dataset.just = '1';else delete n.dataset.just;
          keep(n.animate([{
            transform: `translate(${nx + dx}px,${ny + 10}px) scale(${0.6 * ns})`,
            opacity: 0
          }, {
            transform: `translate(${nx + dx}px,${ny}px) scale(${ns})`,
            opacity: 1,
            offset: 0.25
          }, {
            transform: `translate(${nx + dx}px,${ny - 8}px) scale(${ns})`,
            opacity: 0
          }], {
            duration: 700,
            delay: 300,
            easing: 'ease-out',
            fill: 'backwards'
          }));
        }
        const left = Math.max(0, hp0 - Math.round(L.dealt));
        if (hpBar) hpBar.style.width = `${left / max * 100}%`;
        if (hpNum) hpNum.textContent = left.toLocaleString();
        if (runB) runB.textContent = Math.round(L.dealt).toLocaleString();
      }
      if (quest.foe && runB && L.n > 0 && typeof beatQuestGuardEff === 'function') runB.textContent = `${Math.round(beatQuestGuardEff(L.w / L.n, quest.stars) * 100)}%`;
    };
    return () => {
      BEAT_QUEST_TURN_LIVE.on = null;
      anims.forEach(a => {
        try {
          a.cancel();
        } catch (_) {}
      });
    };
  }, [quest, wide]);
  if (!b) return null;
  return React.createElement("div", {
    ref: rootRef,
    "data-beat-quest-front": true,
    "aria-hidden": "true",
    className: "bqv-front"
  }, React.createElement("div", {
    "data-beat-quest-band": true,
    className: `bqv-band${quest.foe ? ' foe' : ''}${wide ? ' wide' : ''}`
  }, React.createElement("span", {
    className: "face"
  }, React.createElement("img", {
    src: beatQuestFaceSrc(b.foe.sp),
    alt: "",
    draggable: false
  })), React.createElement("div", {
    className: "mid"
  }, React.createElement("p", null, React.createElement(BeatQuestEl, {
    el: beatQuestElOf(b.foe.sp),
    s: true
  }), React.createElement("b", null, b.foe.name), React.createElement("small", null, "ターン ", b.round, (b.foe.kind || 'boss') === 'boss' ? `/${BEAT_QUEST_BOSS_ROUNDS}` : '')), React.createElement("div", {
    className: "bqv-bar",
    "data-beat-quest-band-hp": true
  }, React.createElement("i", {
    className: "cur",
    style: {
      width: `${Math.max(0, Math.min(100, b.foe.hp / Math.max(1, b.foe.hpMax) * 100))}%`
    }
  })), React.createElement("span", {
    className: "hpn"
  }, React.createElement("b", {
    "data-beat-quest-band-hp-num": true
  }, Math.max(0, b.foe.hp).toLocaleString()), " / ", b.foe.hpMax.toLocaleString())), React.createElement("div", {
    ref: runRef,
    "data-beat-quest-live": true,
    className: "run"
  }, React.createElement("small", null, quest.foe ? '防いでいる' : 'ダメージ'), React.createElement("b", null, quest.foe ? '0%' : '0'))), React.createElement("div", {
    ref: fxRef,
    className: "bqv-fx"
  }, Array.from({
    length: BEAT_QUEST_BACK_ORBS
  }, (_, k) => React.createElement("i", {
    key: `o${k}`
  })), Array.from({
    length: BEAT_QUEST_BACK_NUMS
  }, (_, k) => React.createElement("b", {
    key: `n${k}`
  }))));
};
const BEAT_QUEST_TOTAL_MS = 1600;
const BeatQuestTotal = ({
  b,
  log,
  onDone
}) => {
  React.useEffect(() => {
    const t = setTimeout(onDone, BEAT_QUEST_TOTAL_MS);
    return () => clearTimeout(t);
  }, []);
  const sp = beatQuestSplitOf(b, log);
  const who = log.k === 'foe' ? b.foe : b.members[log.i];
  const nm = who ? who.name || beatQuestMonName(who.sp) : '';
  return React.createElement("div", {
    "data-beat-quest-total": log.k,
    className: "bqv-total",
    onClick: onDone
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("small", null, nm, "の「", log.tech, "」"), React.createElement("small", {
    className: "h"
  }, log.k === 'foe' ? '受けたダメージ' : log.k === 'heal' ? '全員の体力' : '合計ダメージ'), React.createElement("b", {
    className: "sum"
  }, log.k === 'heal' ? '+' : '', (log.v || 0).toLocaleString()), React.createElement("div", {
    className: "rows"
  }, log.k === 'ally' ? React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "ノーツ", sp.n ? ` ${sp.n}回` : ''), React.createElement("b", null, sp.notes.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "フィニッシュ"), React.createElement("b", null, sp.fin.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "成績"), React.createElement("b", null, log.rate, "%"))) : log.k === 'foe' ? React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "防いだ"), React.createElement("b", null, log.rate, "%")), React.createElement("div", null, React.createElement("small", null, "相手"), React.createElement("b", null, log.target === 'all' ? '全員' : b.members[log.aim] ? b.members[log.aim].name || beatQuestMonName(b.members[log.aim].sp) : '—')), React.createElement("div", null, React.createElement("small", null, "1体ぶん"), React.createElement("b", null, log.target === 'all' ? Math.round(log.v / 3) : log.v))) : React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "成績"), React.createElement("b", null, log.rate, "%")))), log.crit ? React.createElement("span", {
    className: "rk"
  }, "会心!") : log.k === 'ally' && log.rate >= 95 ? React.createElement("span", {
    className: "rk"
  }, "パーフェクト!") : null));
};
const BEAT_QUEST_TOTAL_CSS = `
.bqv-total{position:fixed;inset:0;z-index:58;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.35);animation:mhqsIn .16s ease-out}
.bqv-total .card{width:min(340px,100%);padding:12px;border-radius:16px;border:2px solid #fde047;background:#1a1430;text-align:center;animation:bqvPop .35s cubic-bezier(.2,1.4,.4,1)}
.bqv-total[data-beat-quest-total="foe"] .card{border-color:#f87171}
.bqv-total .card>small{display:block;font-size:11px;font-weight:700;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-total .card>small.h{margin-top:4px;color:#cbd5e1}
.bqv-total .sum{display:block;font-size:48px;font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;text-shadow:0 3px 0 #b45309}
.bqv-total[data-beat-quest-total="foe"] .sum{text-shadow:0 3px 0 #7f1d1d}
.bqv-total .rows{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}
.bqv-total .rows div{min-width:0;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#0f0c22}
.bqv-total .rows small{display:block;font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-total .rows b{display:block;font-size:16px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-total .rk{display:inline-block;margin-top:8px;padding:2px 10px;border-radius:8px;background:#fde047;color:#1a1300;font-size:13px;font-weight:900}
@keyframes bqvPop{0%{transform:scale(.7);opacity:0}100%{transform:none;opacity:1}}
`;
const beatQuestMonImg = sp => {
  const m = beatQuestMonOf(sp);
  return m ? m.imgUrl || '' : '';
};
const BeatQuestGearCard = ({
  base,
  on = false,
  owner = '',
  drop = false,
  off = false,
  onClick
}) => {
  if (!base) return null;
  const r = BEAT_QUEST_RARITY_BY_ID[base.rarity] || BEAT_QUEST_RARITIES[0];
  const slot = BEAT_QUEST_GEAR_SLOTS.find(x => x.id === base.slot);
  return React.createElement("button", {
    type: "button",
    className: `mhqb-gear${drop ? ' drop' : ''}`,
    "aria-pressed": on,
    disabled: off,
    style: {
      borderLeftColor: r.color
    },
    onClick: onClick
  }, React.createElement("b", null, React.createElement("em", null, base.name), React.createElement("i", {
    style: {
      color: r.color
    }
  }, r.name)), React.createElement("small", {
    className: "slot"
  }, slot ? slot.name : '', owner ? `・${owner}` : ''), React.createElement("small", {
    className: "gain"
  }, base.gain), React.createElement("small", {
    className: "cost"
  }, base.cost || '—'));
};
const BeatQuestGearSheet = ({
  st,
  onClose
}) => {
  const [slot, setSlot] = React.useState(0);
  const [part, setPart] = React.useState('weapon');
  const [discard, setDiscard] = React.useState(false);
  const party = st.party,
    m = party.members[slot] || party.members[0],
    key = beatQuestMemberKey(m);
  const mine = st.loadout && st.loadout[key] || {};
  const ownerOf = uid => {
    const k = Object.keys(st.loadout || {}).find(x => Object.values(st.loadout[x]).includes(uid));
    if (!k || k === key) return '';
    const mm = party.members.find(x => beatQuestMemberKey(x) === k);
    return mm ? mm.name || beatQuestMonName(mm.sp) : 'ほかのマスモン';
  };
  const items = st.gear.items.filter(it => BEAT_QUEST_GEAR_BY_ID[it.base] && BEAT_QUEST_GEAR_BY_ID[it.base].slot === part);
  return React.createElement(ModalSheet, {
    title: "装備",
    onClose: onClose
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS), React.createElement("div", {
    "data-beat-quest-gear-sheet": true,
    className: "mhqb-tsheet"
  }, React.createElement("div", {
    className: "who"
  }, party.members.map((x, i) => React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => setSlot(i)
  }, typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
    m: x
  }) : React.createElement("img", {
    src: beatQuestFaceSrc(x.sp),
    alt: "",
    draggable: false
  }), React.createElement("b", null, x.name || beatQuestMonName(x.sp))))), React.createElement("div", {
    className: "who"
  }, BEAT_QUEST_GEAR_SLOTS.map(g => {
    const it = st.gear.items.find(x => x.uid === mine[g.id]);
    const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
    return React.createElement("button", {
      key: g.id,
      type: "button",
      "aria-pressed": part === g.id,
      onClick: () => setPart(g.id)
    }, React.createElement("b", null, g.name), React.createElement("b", {
      className: "eq"
    }, b ? b.name : 'なし'));
  })), items.length ? React.createElement("div", {
    className: "mhqb-drops"
  }, items.map(it => {
    const worn = Object.values(st.loadout || {}).some(v => Object.values(v).includes(it.uid));
    return React.createElement(BeatQuestGearCard, {
      key: it.uid,
      base: BEAT_QUEST_GEAR_BY_ID[it.base],
      on: !discard && mine[part] === it.uid,
      owner: ownerOf(it.uid),
      drop: discard && !worn && !it.lock,
      onClick: () => {
        if (discard) {
          if (!worn) void beatQuestDiscardGear(it.uid);
          return;
        }
        void beatQuestEquip(key, part, mine[part] === it.uid ? null : it.uid);
      }
    });
  })) : React.createElement("p", {
    className: "cnt"
  }, React.createElement("small", null, "この枠の装備はまだ無い。クエストの落とし物で手に入る")), React.createElement("p", {
    className: "cnt"
  }, "持ち物 ", st.gear.items.length, " / ", BEAT_QUEST_GEAR_MAX, React.createElement("small", null, discard ? '押すと捨てる(付けている物は捨てない)' : '')), React.createElement(PlateButton, {
    thin: true,
    tone: discard ? 'danger' : undefined,
    "data-beat-quest-discard": true,
    onClick: () => setDiscard(!discard)
  }, discard ? '捨てるのをやめる' : '捨てる物を選ぶ')));
};
const BeatQuestRankSheet = ({
  st,
  onClose
}) => {
  const [tab, setTab] = React.useState('boss');
  const [rows, setRows] = React.useState(undefined);
  const week = beatQuestWeekKey();
  React.useEffect(() => {
    let alive = true;
    setRows(undefined);
    beatQuestRankFetch(tab, tab === 'boss' ? week : 'all').then(r => {
      if (alive) setRows(r);
    });
    return () => {
      alive = false;
    };
  }, [tab]);
  const boss = beatQuestTurnWeeklyBoss();
  const unit = tab === 'depth' ? '階' : '';
  return React.createElement(ModalSheet, {
    title: "ランキング",
    onClose: onClose
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS), React.createElement("div", {
    "data-beat-quest-rank": true,
    className: "mhqb-tsheet"
  }, React.createElement("div", {
    className: "who two"
  }, React.createElement("button", {
    type: "button",
    "aria-pressed": tab === 'boss',
    onClick: () => setTab('boss')
  }, React.createElement("b", null, "今週のボス")), React.createElement("button", {
    type: "button",
    "aria-pressed": tab === 'depth',
    onClick: () => setTab('depth')
  }, React.createElement("b", null, "深層"))), React.createElement("div", {
    className: "rank-h"
  }, React.createElement("b", null, tab === 'boss' ? `${boss.name}へのダメージ` : '深層の最深到達階'), React.createElement("small", null, tab === 'boss' ? `4ターンの合計 × 段の倍率・自己ベスト ${(st.rank && st.rank.week === week ? st.rank.best : 0).toLocaleString()}` : '装備とマスモンを育てて潜る')), rows === undefined ? React.createElement("p", {
    className: "cnt"
  }, React.createElement("small", null, "読み込み中")) : !rows || !rows.length ? React.createElement("p", {
    className: "cnt"
  }, React.createElement("small", null, tab === 'depth' ? '深層はまだ開いていない' : 'まだ記録が無い')) : React.createElement("ol", {
    className: "mhqb-rank"
  }, rows.map((r, k) => React.createElement("li", {
    key: k
  }, React.createElement("b", {
    className: "pl"
  }, r.place), React.createElement("span", {
    className: "nm"
  }, r.user_name || '名無し'), React.createElement("span", {
    className: "faces"
  }, (Array.isArray(r.party) ? r.party : []).slice(0, 3).map((sp, q) => React.createElement("img", {
    key: q,
    src: beatQuestFaceSrc(sp),
    alt: "",
    draggable: false
  }))), React.createElement("b", {
    className: "sc"
  }, Number(r.score || 0).toLocaleString(), unit)))), !beatQuestRankOn() ? React.createElement("p", {
    className: "cnt"
  }, React.createElement("small", null, "公開の前なので、記録はまだ送らない")) : null));
};
const beatQuestHabitText = habit => ({
  sure: 'GREAT や GOOD でも成績が落ちにくい',
  crit: `MARVELOUS が${Math.round(BEAT_QUEST_CRIT_MARV * 100)}%以上なら、ダメージが2倍`,
  heavy: 'ダメージが1.2倍',
  drain: '成績が60%以上なら、次の敵の技が弱まる',
  eco: '使うガッツが半分'
})[habit] || '';
const beatQuestGutsText = () => `使うと減り、ターンごとに${BEAT_QUEST_GUTS_REGEN}戻る`;
const BEAT_QUEST_STARS_TEXT = Object.freeze(['', '技の譜面がやさしめ', '技の譜面がふつう', '技の譜面が1番難しい']);
const BeatQuestTechInfo = ({
  t,
  lv,
  on,
  full,
  onToggle
}) => {
  const sel = on.includes(t.id),
    stars = beatQuestTechStars(t);
  const label = sel ? on.length > 1 ? '外す' : '最後の1つ' : full ? '外してから付ける' : '付ける';
  return React.createElement("div", {
    "data-beat-quest-tech-info": true,
    className: "info"
  }, React.createElement("p", {
    className: "nm"
  }, React.createElement("b", null, t.name), React.createElement("i", null, '★'.repeat(stars))), React.createElement("dl", null, React.createElement("dt", null, "威力"), React.createElement("dd", null, React.createElement("b", {
    className: "num"
  }, t.power)), React.createElement("dt", null, "型"), React.createElement("dd", null, React.createElement("b", null, BEAT_QUEST_HABIT_NAME[t.habit] || '—'), beatQuestHabitText(t.habit)), React.createElement("dt", null, "ガッツ"), React.createElement("dd", null, React.createElement("b", {
    className: "num"
  }, beatQuestTechCost(t)), beatQuestGutsText()), React.createElement("dt", null, '★'.repeat(stars)), React.createElement("dd", null, BEAT_QUEST_STARS_TEXT[stars] || '')), React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-tech-toggle": true,
    disabled: sel && on.length <= 1 || !sel && full,
    onClick: () => onToggle(t)
  }, label));
};
const BeatQuestTechSheet = ({
  party,
  onClose
}) => {
  const [slot, setSlot] = React.useState(0);
  const m = party.members[slot] || party.members[0];
  const lv = beatQuestLevelOf(m.exp, m.aw).lv;
  const key = beatQuestMemberKey(m);
  const on = beatQuestLoadout(m.sp, lv, party.techs && party.techs[key]).map(t => t.id);
  const all = [...beatQuestTechsOf(m.sp)].sort((a, b) => a.rank - b.rank || a.power - b.power);
  const [focusId, setFocusId] = React.useState(null);
  const focus = all.find(t => t.id === focusId) || all.find(t => on.includes(t.id)) || all[0];
  const full = on.length >= BEAT_QUEST_TECH_MAX;
  const toggle = t => {
    if (on.includes(t.id)) {
      if (on.length > 1) void beatQuestSetTechs(key, on.filter(x => x !== t.id));
      return;
    }
    if (!full) void beatQuestSetTechs(key, [...on, t.id]);
  };
  return React.createElement(ModalSheet, {
    title: "技セット",
    onClose: onClose
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS), React.createElement("div", {
    "data-beat-quest-tech-sheet": true,
    className: "mhqb-tsheet tech"
  }, React.createElement("div", {
    className: "who"
  }, party.members.map((x, i) => React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => {
      setSlot(i);
      setFocusId(null);
    }
  }, typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
    m: x
  }) : React.createElement("img", {
    src: beatQuestFaceSrc(x.sp),
    alt: "",
    draggable: false
  }), React.createElement("b", null, x.name || beatQuestMonName(x.sp))))), focus ? React.createElement(BeatQuestTechInfo, {
    t: focus,
    lv: lv,
    on: on,
    full: full,
    onToggle: toggle
  }) : null, React.createElement("p", {
    className: "cnt"
  }, "付けた技 ", on.length, " / ", BEAT_QUEST_TECH_MAX), React.createElement("div", {
    className: "mhqb-techs"
  }, all.map(t => {
    const sel = on.includes(t.id);
    return React.createElement("button", {
      key: t.id,
      type: "button",
      className: `mhqb-tech${focus && focus.id === t.id ? ' look' : ''}`,
      "aria-pressed": sel,
      onClick: () => setFocusId(t.id)
    }, React.createElement("b", null, t.name), React.createElement("small", null, React.createElement("i", null, '★'.repeat(beatQuestTechStars(t))), React.createElement(React.Fragment, null, "威力 ", t.power, "・", BEAT_QUEST_HABIT_NAME[t.habit] || '')));
  }))));
};
const BeatQuestBattle = ({
  st,
  onBack,
  onPlay
}) => {
  const b = st.battle;
  const boss0 = BEAT_QUEST_TURN_BOSSES.find(x => x.id === b.bossId) || beatQuestTurnWeeklyBoss();
  const boss = {
    ...boss0,
    songId: b.songId || boss0.songId
  };
  const run = b.run || null;
  const now = beatQuestTurnNow(b);
  const [pick, setPick] = React.useState(0);
  const mem0 = now && now.who === 'ally' ? b.members[now.i] : null;
  const gutsOf = m => Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
  const canUse = (m, t) => !!t && beatQuestTechCost(t) <= gutsOf(m);
  React.useEffect(() => {
    const list = mem0 ? mem0.techs.map(id => beatQuestTechById(mem0.sp, id, mem0)).filter(Boolean) : [];
    const k = list.findIndex(t => canUse(mem0, t));
    setPick(k >= 0 ? k : list.length);
  }, [now && now.who, now && now.i, b.round, b.log.length]);
  const diffId = BEAT_QUEST_TIER_DIFF[b.tier] || 'HARD';
  const difficulty = typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES.find(d => d.id === diffId) : null;
  const nameOf = m => m.name || beatQuestMonName(m.sp);
  const play = (tech, foe) => {
    const ts = beatQuestTechSong(tech, boss, b.tier, foe, diffId, !!(foe && b.foe.drained));
    if (!ts || !difficulty) return;
    const who = foe ? b.foe : b.members[now.i];
    const label = foe ? `${b.foe.name}の「${tech.name}」 叩いて防ぐ` : `${nameOf(who)}の「${tech.name}」 叩いて攻撃`;
    const n = ts.chart && Array.isArray(ts.chart.notes) ? ts.chart.notes.length : 0;
    let unit = 0;
    if (!foe) {
      const l = beatQuestTry(b, 'ally', now.i, {
        rate: 1,
        base: 0,
        crit: false,
        marv: 0,
        full: false
      }, tech.id);
      if (l && l.k === 'ally') unit = l.v / 1.5 / Math.max(1, n);
    }
    const firstAt = n ? Math.min(...ts.chart.notes.map(x => Number(x.timeMs) || 0)) : 0;
    const quest = {
      turn: true,
      atMs: ts.atMs,
      firstAt,
      beatMs: ts.chart.section ? ts.chart.section.beatMs : 0,
      techId: foe ? null : tech.id,
      techName: tech.name,
      habit: tech.habit || '',
      stars: beatQuestTechStars(tech),
      unit,
      label,
      foe: !!foe,
      face: beatQuestFaceSrc(who.sp)
    };
    beatQuestTurnLiveStart(quest, b.log.length);
    onPlay(ts.song, difficulty, {
      damageScale: 1,
      quest
    });
  };
  const back = () => {
    beatQuestCarryStop();
    void beatQuestTurnClose();
    onBack();
  };
  const mem = now && now.who === 'ally' ? b.members[now.i] : null;
  const full = !!(st.gear && st.gear.items.length >= BEAT_QUEST_GEAR_MAX);
  const [gearOpen, setGearOpen] = React.useState(false);
  const techs = mem ? mem.techs.map(id => beatQuestTechById(mem.sp, id, mem)).filter(Boolean) : [];
  const restK = techs.length,
    resting = !!mem && pick === restK,
    picked = mem && !resting ? techs[pick] || null : null;
  const pred = mem && picked ? beatQuestPredictAlly(b, now.i, picked) : null;
  const foeTech = now && now.who === 'foe' ? beatQuestFoeTechNow(b) : null;
  const fp = foeTech ? beatQuestPredictFoe(b) : null;
  const sceneKey = beatQuestSceneKey(b);
  const sceneLog = b.log.length ? b.log[b.log.length - 1] : null;
  const sceneWant = !!(sceneLog && sceneLog.k !== 'rest' && BEAT_QUEST_SCENE_SEEN.key !== sceneKey);
  const [scene, setScene] = React.useState(sceneWant);
  const [total, setTotal] = React.useState(false);
  React.useEffect(() => {
    if (typeof beatQuestBakeArt !== 'function') return;
    b.members.forEach(m => {
      if (m && Array.isArray(m.colors) && m.colors.some(Boolean)) beatQuestBakeArt('body', m.sp, m.colors, 280).catch(() => {});
    });
  }, [b.members.map(m => m.sp).join('|')]);
  React.useEffect(() => beatQuestWarmPlay(), []);
  const [entering, setEntering] = React.useState(false);
  React.useEffect(() => {
    if (!entering) return undefined;
    const t = setTimeout(() => setEntering(false), 400);
    return () => clearTimeout(t);
  }, [entering]);
  React.useEffect(() => {
    if (sceneWant) setScene(true);
  }, [sceneKey]);
  const sceneDone = () => {
    BEAT_QUEST_SCENE_SEEN.key = sceneKey;
    setScene(false);
    setTotal(true);
    if (BEAT_QUEST_TURN_LIVE.back) {
      BEAT_QUEST_TURN_LIVE.back = false;
      setEntering(true);
    }
  };
  const panel = React.createElement("div", {
    className: "bqv-panel"
  }, b.over && run && Array.isArray(run.drop) && run.drop.length && !run.dropTaken ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.over === 'win' ? `${b.foe.name} 撃破!${b.foe.kind === 'mimic' ? ' 宝箱が開いた' : ''}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ターン)` : `パーティが倒れた(${run.step + 1}戦目)`), React.createElement("p", {
    className: "mhqb-num"
  }, full ? `持ち物がいっぱい(${BEAT_QUEST_GEAR_MAX})。捨ててから受け取る` : '落とし物を1つ選ぶ'), React.createElement("div", {
    "data-beat-quest-drops": true,
    className: "mhqb-drops"
  }, run.drop.map(id => React.createElement(BeatQuestGearCard, {
    key: id,
    base: BEAT_QUEST_GEAR_BY_ID[id],
    off: full,
    onClick: () => {
      if (!full) void beatQuestTakeDrop(id);
    }
  }))), full ? React.createElement("div", {
    className: "mhqb-acts"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-drop-skip": true,
    onClick: () => {
      void beatQuestSkipDrop();
    }
  }, "受け取らない"), React.createElement(PlateButton, {
    "data-beat-quest-drop-gear": true,
    onClick: () => setGearOpen(true)
  }, "捨てる物を選ぶ ▶")) : null) : b.over && run && !run.ended ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.foe.name, " 撃破!"), React.createElement("p", {
    className: "mhqb-num"
  }, run.dropTaken && BEAT_QUEST_GEAR_BY_ID[run.dropTaken] ? `${BEAT_QUEST_GEAR_BY_ID[run.dropTaken].name}を手に入れた・` : '', "経験値 +", run.gained, "・次の戦いの前に体力が少し戻る"), React.createElement(PlateButton, {
    "data-beat-quest-next": true,
    onClick: () => {
      void beatQuestRunAdvance();
    }
  }, "次の戦いへ ▶")) : b.over ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.over === 'win' ? `${b.foe.name} 撃破! ${run && run.train ? '修行完了' : 'クエストクリア'}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ターン)` : `パーティが倒れた(${run ? run.step + 1 : 1}戦目)`), React.createElement("p", {
    className: "mhqb-num"
  }, run && run.dropTaken && BEAT_QUEST_GEAR_BY_ID[run.dropTaken] ? `${BEAT_QUEST_GEAR_BY_ID[run.dropTaken].name}を手に入れた・` : '', run && run.train ? '' : `ボスへのダメージ ${(st.last ? st.last.dealt : b.dealt).toLocaleString()}${st.last && st.last.newBest ? '(今週の最大を更新)' : ''}・`, "経験値 +", st.last ? st.last.exp : 0, st.last && st.last.soul ? `・覚醒の魂 +1(今週 ${st.last.soul}/${BEAT_QUEST_AWAKE_WEEKLY.soul})` : ''), React.createElement(PlateButton, {
    "data-beat-quest-close": true,
    onClick: () => {
      beatQuestCarryStop();
      void beatQuestTurnClose();
    }
  }, "戻る")) : mem ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "head"
  }, React.createElement("h3", null, nameOf(mem), "の行動"), React.createElement("small", null, "ガッツ ", gutsOf(mem))), React.createElement("div", {
    "data-beat-quest-techs": true,
    className: "bqv-techs"
  }, techs.map((t, k) => React.createElement("button", {
    key: t.id,
    type: "button",
    className: "bqv-tech",
    "aria-pressed": pick === k,
    disabled: !canUse(mem, t),
    onClick: () => setPick(k)
  }, React.createElement("b", null, React.createElement("em", null, t.name), React.createElement("i", null, '★'.repeat(beatQuestTechStars(t)))), React.createElement("small", null, "威力 ", t.power, React.createElement("span", {
    className: "hb"
  }, "・", BEAT_QUEST_HABIT_NAME[t.habit] || ''), "・", React.createElement("em", null, "ガッツ ", beatQuestTechCost(t))), React.createElement("small", {
    className: "ds"
  }, beatQuestHabitText(t.habit)))), React.createElement("button", {
    type: "button",
    "data-beat-quest-rest-pick": true,
    className: "bqv-tech rest",
    "aria-pressed": resting,
    onClick: () => setPick(restK)
  }, React.createElement("b", null, React.createElement("em", null, "ガッツをためる")), React.createElement("small", null, "ガッツ +", BEAT_QUEST_GUTS_REST, "・", React.createElement("em", null, "演奏なし")), React.createElement("small", {
    className: "ds"
  }, "このターンは攻撃しない"))), resting ? React.createElement(PlateButton, {
    "data-beat-quest-rest": true,
    onClick: () => {
      void beatQuestTurnRest();
    }
  }, "ガッツをためる +", BEAT_QUEST_GUTS_REST, " ▶") : React.createElement(PlateButton, {
    "data-beat-quest-attack": true,
    disabled: !picked || !canUse(mem, picked),
    onClick: () => play(picked, false)
  }, picked ? `${picked.name}で攻撃 ▶` : '技を選ぶ')) : foeTech ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "head"
  }, React.createElement("h3", null, b.foe.name, "の「", foeTech.name, "」")), React.createElement("p", {
    className: "warn"
  }, fp ? `${fp.target === 'all' ? '全員' : nameOf(b.members[fp.aim])}に −${fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v}${fp.target === 'all' ? 'ずつ' : ''}` : '', "・叩いた成績で防ぐ", b.foe.drained ? '(弱って短い)' : ''), React.createElement(PlateButton, {
    "data-beat-quest-guard": true,
    onClick: () => play(foeTech, true)
  }, "叩いて防ぐ ▶")) : null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest": true,
    "data-beat-quest-battle": true,
    className: `mhbq${entering ? ' bqv-entering' : ''}`
  }, React.createElement("style", null, BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_TOTAL_CSS), React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: back,
    backLabel: "ダンジョンへ",
    compact: true
  })), React.createElement(BeatQuestBattleView, {
    b: b,
    pred: pred,
    panel: panel
  }), scene && sceneLog ? React.createElement(BeatQuestScene, {
    key: sceneKey,
    b: b,
    onDone: sceneDone
  }) : null, !scene && total && sceneLog && sceneLog.k !== 'rest' ? React.createElement(BeatQuestTotal, {
    key: `t${sceneKey}`,
    b: b,
    log: sceneLog,
    onDone: () => setTotal(false)
  }) : null, gearOpen ? React.createElement(BeatQuestGearSheet, {
    st: st,
    onClose: () => setGearOpen(false)
  }) : null);
};
const BQG_INK = '#2b1a10';
const BQG_MATS = Object.freeze({
  wood: {
    a: '#cf9152',
    b: '#8f5d2c',
    m: '#ecd9a8'
  },
  iron: {
    a: '#cdd6e6',
    b: '#8794ae',
    m: '#f2c44c'
  },
  gold: {
    a: '#f7cb48',
    b: '#d6951a',
    m: '#fff3b8'
  },
  silver: {
    a: '#e8edf6',
    b: '#a7b3ca',
    m: '#ffffff'
  },
  leaf: {
    a: '#72c76e',
    b: '#3f9150',
    m: '#fff2c9'
  },
  red: {
    a: '#ea5a51',
    b: '#b3332f',
    m: '#f7cb48'
  },
  dark: {
    a: '#51456e',
    b: '#2e2644',
    m: '#f2c44c'
  },
  sky: {
    a: '#93d6ff',
    b: '#4d9fe2',
    m: '#ffffff'
  },
  bone: {
    a: '#f5f0e5',
    b: '#cdc4b1',
    m: '#f2c44c'
  },
  stone: {
    a: '#adb2bf',
    b: '#787e90',
    m: '#ecd9a8'
  },
  leather: {
    a: '#bd7c42',
    b: '#885326',
    m: '#f2c44c'
  },
  pink: {
    a: '#ffb5c9',
    b: '#ee7c9e',
    m: '#fff3b8'
  },
  orange: {
    a: '#ffa24a',
    b: '#de711b',
    m: '#fff3b8'
  },
  violet: {
    a: '#b993ff',
    b: '#7c54d6',
    m: '#f2c44c'
  }
});
const BQG_ACCENTS = Object.freeze({
  green: '#58b45a',
  red: '#e5483f',
  blue: '#3f78e0',
  gold: '#f2c44c',
  violet: '#a66bff',
  sky: '#59b9ff',
  white: '#ffffff',
  pink: '#ff8fb0',
  dark: '#2b1a10'
});
const bqP = (d, f, o) => ({
  t: 'p',
  d,
  f,
  ...(o || {})
});
const bqC = (cx, cy, r, f, o) => ({
  t: 'c',
  cx,
  cy,
  r,
  f,
  ...(o || {})
});
const bqR = (x, y, w, h, rx, f, o) => ({
  t: 'r',
  x,
  y,
  w,
  h,
  rx,
  f,
  ...(o || {})
});
const bqL = (d, f, w, o) => ({
  t: 'l',
  d,
  f,
  w,
  ...(o || {})
});
const bqH = (d, o) => ({
  t: 'h',
  d,
  ...(o || {})
});
const bqRing = (cx, cy, r1, r2) => `M${cx} ${cy - r1}a${r1} ${r1} 0 1 0 .01 0ZM${cx} ${cy - r2}a${r2} ${r2} 0 1 0 .01 0Z`;
const bqStar = (cx, cy, r1, r2, n = 5) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1,
      a = Math.PI * i / n - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
};
const BQG_ROT = 'rotate(40 32 32)';
const BQG_FORMS = Object.freeze({
  sword: {
    rot: 1,
    s: [bqP('M32 2L39 11V41H25V11Z', 'a'), bqH('M29.5 13V38'), bqR(17, 40, 30, 6, 3, 'c'), bqR(28.5, 46, 7, 10, 2, 'b'), bqC(32, 59, 4, 'm')]
  },
  dagger: {
    rot: 1,
    s: [bqP('M32 8C41 17 41 30 37 41H27C27 29 27 17 32 8Z', 'a'), bqH('M31 16C30 24 30 32 30.5 38'), bqR(21, 40, 22, 5, 2.5, 'm'), bqR(28.5, 45, 7, 11, 2, 'b'), bqC(32, 58, 3.5, 'c')]
  },
  axe: {
    rot: 1,
    s: [bqR(29.5, 8, 5, 52, 2.5, 'b'), bqP('M34 9C49 6 58 18 55 33C47 28 41 28 34 31Z', 'a'), bqH('M38 13C46 12 51 18 51 26'), bqR(27.5, 13, 9, 5, 2, 'c'), bqR(27.5, 23, 9, 5, 2, 'c')]
  },
  mallet: {
    rot: 1,
    s: [bqR(29.5, 22, 5, 40, 2.5, 'b'), bqR(11, 5, 42, 21, 7, 'a'), bqR(17, 5, 6, 21, 0, 'c'), bqR(41, 5, 6, 21, 0, 'c'), bqH('M26 10H38')]
  },
  fork: {
    rot: 1,
    s: [bqR(30, 24, 4, 38, 2, 'b'), bqP('M21 3V16C21 26 43 26 43 16V3H37V15C37 20 27 20 27 15V3Z', 'a'), bqH('M24 5V15'), bqR(26.5, 24, 11, 5, 2, 'c')]
  },
  rod: {
    rot: 1,
    s: [bqR(29.5, 12, 5, 40, 2.5, 'a'), bqH('M31 18V46'), bqC(32, 9, 7.5, 'm'), bqL('M27 10H37', 'k', 1.5, {
      bare: 1
    }), bqC(32, 55, 7.5, 'm'), bqL('M27 56H37', 'k', 1.5, {
      bare: 1
    })]
  },
  sticks: {
    s: [bqR(29, 8, 6, 46, 3, 'a', {
      tr: 'rotate(28 32 32)'
    }), bqR(29, 8, 6, 46, 3, 'a', {
      tr: 'rotate(-28 32 32)'
    }), bqC(42.3, 12.6, 6, 'c'), bqC(21.7, 12.6, 6, 'c'), bqH('M40.5 10.5a3 3 0 0 1 3 0')]
  },
  bow: {
    s: [bqL('M22 6Q56 32 22 58', 'a', 6), bqL('M22 6V58', 'm', 1.5, {
      bare: 1
    }), bqL('M8 32H44', 'b', 3), bqP('M42 25L57 32L42 39Z', 'c'), bqL('M37 26.5Q39.5 32 37 37.5', 'c', 7)]
  },
  gauntlet: {
    s: [bqR(19, 45, 28, 14, 4, 'b'), bqP('M18 22C18 12 26 7 35 7C45 7 51 14 51 24V38H18Z', 'a'), bqP('M18 26C11 26 9 33 13 38H18Z', 'a'), bqC(25, 18, 3.2, 'm'), bqC(33.5, 15, 3.2, 'm'), bqC(42, 17.5, 3.2, 'm'), bqR(15, 36, 38, 10, 3, 'c'), bqH('M24 28H44')]
  },
  pouch: {
    s: [bqL('M32 15C22 0 42 0 32 15', 'c', 2.5), bqP('M20 16H44L48 56Q32 61 16 56Z', 'a'), bqR(18.5, 14, 27, 7, 3, 'b'), bqR(26, 27, 12, 21, 2.5, 'm'), bqC(32, 17.5, 3, 'c'), bqH('M21 26L19.5 50')]
  },
  kite: {
    s: [bqP('M32 4L55 12V30C55 45 44 55 32 60C20 55 9 45 9 30V12Z', 'a'), bqP('M32 13L47 18V30C47 40 40 47 32 51C24 47 17 40 17 30V18Z', 'b'), bqC(32, 30, 6.5, 'c'), bqH('M14 16L30 10')]
  },
  round: {
    s: [bqC(32, 32, 27, 'a'), bqC(32, 32, 19, 'b'), bqC(32, 32, 7, 'c'), bqC(32, 9.5, 2.2, 'm'), bqC(32, 54.5, 2.2, 'm'), bqC(9.5, 32, 2.2, 'm'), bqC(54.5, 32, 2.2, 'm'), bqH('M13 22A22 22 0 0 1 24 12')]
  },
  flower: {
    s: [bqL('M32 36V60', 'g', 4), bqP('M32 52C24 52 18 46 18 42C26 42 32 46 32 52Z', 'g'), bqP('M32 54C40 54 46 48 46 44C38 44 32 48 32 54Z', 'g'), ...[0, 1, 2, 3, 4].map(i => bqC(32 + 11.5 * Math.sin(i * 2 * Math.PI / 5), 24 - 11.5 * Math.cos(i * 2 * Math.PI / 5), 9, 'a')), bqC(32, 24, 7, 'c')]
  },
  bell: {
    s: [bqL('M32 3V14', 'c', 3), bqR(27.5, 12, 9, 7, 2.5, 'm'), bqC(32, 37, 21, 'a'), bqL('M17 41H47', 'k', 3, {
      bare: 1
    }), bqC(32, 48, 3.2, 'k', {
      flat: 1
    }), bqH('M17 29A16 16 0 0 1 28 19')]
  },
  pendant: {
    s: [bqL('M12 5Q32 32 52 5', 'm', 2.5), bqC(32, 39, 19, 'a'), bqL('M32 39m-9 0a9 9 0 1 1 9 9a5.5 5.5 0 1 1 -5.5 -5.5', 'c', 3, {
      bare: 1
    }), bqH('M19 31A15 15 0 0 1 27 24')]
  },
  moon: {
    s: [bqP('M41 5A27 27 0 1 0 56 45A21 21 0 1 1 41 5Z', 'a'), bqC(43, 29, 6.5, 'c'), bqH('M14 24A20 20 0 0 1 24 12'), bqP(bqStar(52, 14, 5, 2, 4), 'm')]
  },
  acorn: {
    s: [bqL('M32 6L20 26M32 6L44 26M32 6V40', 'c', 2.5), ...[[20, 30], [44, 30], [32, 44]].flatMap(([x, y]) => [bqP(`M${x - 8} ${y}C${x - 8} ${y + 15} ${x + 8} ${y + 15} ${x + 8} ${y}Z`, 'a'), bqP(`M${x - 10} ${y + 1}A10 8 0 0 1 ${x + 10} ${y + 1}Z`, 'b')])]
  },
  feathers: {
    s: [bqP('M32 4C43 15 43 38 32 52C21 38 21 15 32 4Z', 'a', {
      tr: 'rotate(-22 32 52)'
    }), bqP('M32 4C43 15 43 38 32 52C21 38 21 15 32 4Z', 'a', {
      tr: 'rotate(22 32 52)'
    }), bqL('M32 52L20 12', 'b', 1.5, {
      bare: 1
    }), bqL('M32 52L44 12', 'b', 1.5, {
      bare: 1
    }), bqC(32, 53, 6, 'c')]
  },
  vest: {
    s: [bqP('M18 7H26Q32 16 38 7H46L55 20L48 27V57H16V27L9 20Z', 'a'), bqR(16, 44, 32, 6, 0, 'b'), bqR(27.5, 42.5, 9, 9, 2, 'm'), bqH('M21 28V40')]
  },
  ring: {
    s: [bqP(bqRing(32, 41, 18, 11), 'm', {
      even: 1
    }), bqR(22, 4, 20, 20, 5, 'c'), bqC(28, 10, 1.8, 'w', {
      flat: 1
    }), bqC(36, 18, 1.8, 'w', {
      flat: 1
    }), bqC(32, 14, 1.8, 'w', {
      flat: 1
    })]
  },
  horn: {
    s: [bqP('M7 45C7 26 26 11 57 7C53 28 40 49 20 55Z', 'a'), bqP('M7 45C11 40 20 44 20 55C13 55 7 51 7 45Z', 'b'), bqL('M35 15C41 22 45 30 45 39', 'm', 4), bqH('M14 36C20 26 30 19 40 15')]
  },
  mask: {
    s: [bqP('M14 17L5 2L25 10Z', 'c'), bqP('M50 17L59 2L39 10Z', 'c'), bqP('M9 14H55V32C55 49 43 58 32 61C21 58 9 49 9 32Z', 'a'), bqP('M15 28Q22 23 28 30Q22 34 15 28Z', 'k', {
      flat: 1
    }), bqP('M49 28Q42 23 36 30Q42 34 49 28Z', 'k', {
      flat: 1
    }), bqL('M32 38V49', 'c', 3, {
      bare: 1
    }), bqL('M19 42L24 46M45 42L40 46', 'c', 2.5, {
      bare: 1
    })]
  },
  ribbon: {
    s: [bqP('M28 30L17 59L32 49Z', 'b'), bqP('M36 30L47 59L32 49Z', 'b'), bqP('M32 26L5 9V43Z', 'a'), bqP('M32 26L59 9V43Z', 'a'), bqR(25, 19, 14, 14, 4.5, 'c'), bqH('M9 16V34'), bqH('M55 16V34')]
  },
  earring: {
    s: [...[19, 45].flatMap(x => [bqP(bqRing(x, 13, 10.5, 5), 'm', {
      even: 1
    }), bqP(`M${x} 24C${x + 10} 37 ${x + 8} 53 ${x} 53C${x - 8} 53 ${x - 10} 37 ${x} 24Z`, 'a'), bqH(`M${x - 3} 34C${x - 4.5} 40 ${x - 4} 45 ${x - 2} 48`)])]
  },
  crown: {
    s: [bqP('M7 52V20L20 34L30 9L40 30L45 25L52 38L43 44L48 52Z', 'a'), bqR(7, 45, 38, 8, 2, 'b'), bqC(22, 49, 3.5, 'c'), bqC(30, 12, 3, 'c'), bqH('M11 28V42')]
  },
  wreath: {
    s: [bqP(bqRing(32, 34, 24, 15), 'g', {
      even: 1
    }), ...[0, 1, 2, 3, 4, 5].flatMap(i => {
      const x = 32 + 19.5 * Math.sin(i * Math.PI / 3),
        y = 34 - 19.5 * Math.cos(i * Math.PI / 3);
      return [bqC(x, y, 7, i % 2 ? 'c' : 'a'), bqC(x, y, 2.5, 'm', {
        flat: 1
      })];
    })]
  },
  scarf: {
    s: [bqP('M36 22C50 30 52 44 59 52L46 58C42 46 36 38 29 28Z', 'b'), bqP('M8 14C22 7 42 7 56 14L51 30C40 23 24 23 13 30Z', 'a'), bqL('M17 18C27 14 37 14 47 18', 'c', 2.5, {
      bare: 1
    }), bqL('M44 40L52 37', 'c', 2.5, {
      bare: 1
    })]
  },
  bangle: {
    s: [bqP(bqRing(32, 32, 26, 16), 'a', {
      even: 1
    }), bqL('M13 22A22 22 0 0 1 24 12', 'w', 2.5, {
      bare: 1,
      op: 0.5
    }), bqC(32, 11, 3.5, 'c'), bqC(11, 32, 3.5, 'c'), bqC(53, 32, 3.5, 'c'), bqC(32, 53, 3.5, 'c')]
  },
  brooch: {
    s: [bqP(bqStar(32, 33, 28, 12), 'a'), bqC(32, 34, 8, 'c'), bqH('M29 31a4 4 0 0 1 4 -2')]
  },
  twinbell: {
    s: [...[[19, -12], [45, 12]].flatMap(([x, r]) => [bqR(x - 3, 4, 6, 26, 3, 'b', {
      tr: `rotate(${r} ${x} 36)`
    }), bqP(`M${x - 11} 42C${x - 11} 24 ${x + 11} 24 ${x + 11} 42L${x + 14} 49H${x - 14}Z`, 'a', {
      tr: `rotate(${r} ${x} 36)`
    }), bqC(x, 52, 3.5, 'c', {
      tr: `rotate(${r} ${x} 36)`
    })])]
  },
  notestaff: {
    rot: 1,
    s: [bqR(30, 20, 4, 42, 2, 'b'), bqP(bqRing(32, 13, 12, 6), 'a', {
      even: 1
    }), bqC(32, 13, 3.6, 'c'), bqR(27, 26, 10, 5, 2, 'm')]
  },
  wing: {
    s: [bqP('M55 5C30 5 9 22 7 47L16 57C22 50 30 51 34 45C41 43 45 37 46 31C53 25 57 16 55 5Z', 'a'), bqL('M16 56C24 40 36 24 51 9', 'b', 2.5, {
      bare: 1
    }), bqL('M34 45C36 38 40 31 46 31M24 50C27 44 31 41 34 45', 'b', 1.5, {
      bare: 1
    }), bqH('M14 40C18 26 30 14 46 9')]
  },
  baton: {
    rot: 1,
    s: [bqR(29.5, 8, 5, 38, 2.5, 'a'), bqP('M32 40C41 43 43 57 32 62C21 57 23 43 32 40Z', 'b'), bqH('M28.5 47C27.5 51 28.5 55 30.5 57'), bqP(bqStar(32, 8, 9, 3.8), 'c')]
  },
  glass: {
    s: [bqP('M16 12H48C48 24 36 28 36 32C36 36 48 40 48 52H16C16 40 28 36 28 32C28 28 16 24 16 12Z', 'w'), bqP('M20 13H44C44 20 38 24 34 27H30C26 24 20 20 20 13Z', 'c', {
      flat: 1
    }), bqC(32, 37, 1.6, 'c', {
      flat: 1
    }), bqC(32, 43, 1.6, 'c', {
      flat: 1
    }), bqR(11, 5, 42, 8, 3, 'a'), bqR(11, 51, 42, 8, 3, 'a')]
  },
  metronome: {
    s: [bqP('M24 5H40L51 55H13Z', 'a'), bqP('M27 12H37L44 47H20Z', 'm'), bqL('M32 47L41 14', 'k', 2.5, {
      bare: 1
    }), bqR(35, 22, 8, 6, 2, 'c', {
      tr: 'rotate(15 39 25)'
    }), bqR(10, 52, 44, 8, 3, 'b')]
  },
  bookmark: {
    s: [bqL('M32 44V60', 'c', 3.5), bqP('M19 4H45V52L32 43L19 52Z', 'a'), bqL('M24 14H40M24 20H40M24 26H40', 'b', 1.5, {
      bare: 1
    }), bqC(29, 35, 3.2, 'k', {
      flat: 1
    }), bqL('M32 35V26', 'k', 2, {
      bare: 1
    })]
  },
  leafflute: {
    s: [bqP('M7 41C13 18 40 7 59 9C55 31 36 51 14 51Z', 'a'), bqL('M12 47C26 32 40 20 56 12', 'b', 2.5, {
      bare: 1
    }), bqC(12, 45, 6.5, 'b'), bqH('M16 32C22 22 32 16 44 13')]
  },
  drum: {
    s: [bqP('M11 22V44A21 9 0 0 0 53 44V22Z', 'a'), bqL('M11 30L20 46L29 32L38 48L46 32L53 44', 'c', 2.5, {
      bare: 1
    }), bqP('M11 22A21 9 0 0 0 53 22A21 9 0 0 0 11 22Z', 'm'), bqH('M20 21A14 5 0 0 1 34 17')]
  },
  castanet: {
    s: [bqP('M9 37C9 57 55 57 55 37Z', 'b', {
      tr: 'rotate(8 32 37)'
    }), bqP('M9 31C9 9 55 9 55 31Z', 'a', {
      tr: 'rotate(-10 32 31)'
    }), bqC(32, 16, 4, 'c', {
      tr: 'rotate(-10 32 31)'
    }), bqH('M16 24C20 16 28 13 36 13', {
      tr: 'rotate(-10 32 31)'
    })]
  }
});
const BEAT_QUEST_GEAR_LOOKS = Object.freeze({
  plain_sword: ['sword', 'wood', 'green'],
  combo_gauntlet: ['gauntlet', 'leather', 'red'],
  drum_stick: ['sticks', 'wood', 'red'],
  string_bow: ['bow', 'wood', 'violet'],
  village_mallet: ['mallet', 'wood', 'white'],
  stone_axe: ['axe', 'stone', 'green'],
  iron_sword: ['sword', 'iron', 'blue'],
  hunter_dagger: ['dagger', 'iron', 'red'],
  fork_spear: ['fork', 'silver', 'sky'],
  bell_rod: ['rod', 'red', 'gold'],
  plain_charm: ['pouch', 'leaf', 'white'],
  heavy_shield: ['kite', 'iron', 'gold'],
  heal_flower: ['flower', 'bone', 'gold'],
  bell_charm: ['bell', 'gold', 'red'],
  stone_pendant: ['pendant', 'stone', 'sky'],
  moon_charm: ['moon', 'silver', 'blue'],
  wood_shield: ['round', 'wood', 'green'],
  acorn_charm: ['acorn', 'wood', 'red'],
  feather_charm: ['feathers', 'bone', 'sky'],
  leather_vest: ['vest', 'leather', 'gold'],
  gamble_ring: ['ring', 'gold', 'red'],
  mu_horn: ['horn', 'dark', 'violet'],
  cursed_mask: ['mask', 'bone', 'violet'],
  ribbon: ['ribbon', 'red', 'gold'],
  earring: ['earring', 'sky', 'gold'],
  crown_shard: ['crown', 'gold', 'red'],
  flower_crown: ['wreath', 'pink', 'white'],
  traveler_scarf: ['scarf', 'orange', 'white'],
  wood_bangle: ['bangle', 'wood', 'green'],
  star_brooch: ['brooch', 'gold', 'blue'],
  twin_bell: ['twinbell', 'gold', 'red'],
  hold_staff: ['notestaff', 'wood', 'blue'],
  flick_wing: ['wing', 'sky', 'white'],
  conductor_baton: ['baton', 'silver', 'gold'],
  reverse_glass: ['glass', 'gold', 'violet'],
  metronome: ['metronome', 'wood', 'red'],
  score_mark: ['bookmark', 'bone', 'red'],
  grass_flute: ['leafflute', 'leaf', 'gold'],
  small_drum: ['drum', 'red', 'gold'],
  castanet: ['castanet', 'red', 'blue']
});
const bqgShape = (sh, i, pal) => {
  const fill = sh.f === 'k' ? BQG_INK : sh.f === 'w' ? '#f7f4ec' : sh.f === 'g' ? '#58b45a' : pal[sh.f] || pal.a;
  const line = sh.flat ? {} : {
    stroke: BQG_INK,
    strokeWidth: 2.6,
    strokeLinejoin: 'round'
  };
  const tr = sh.tr ? {
    transform: sh.tr
  } : {};
  if (sh.t === 'p') return React.createElement("path", _extends({
    key: i,
    d: sh.d,
    fill: fill
  }, sh.even ? {
    fillRule: 'evenodd'
  } : {}, line, tr));
  if (sh.t === 'c') return React.createElement("circle", _extends({
    key: i,
    cx: sh.cx,
    cy: sh.cy,
    r: sh.r,
    fill: fill
  }, line, tr));
  if (sh.t === 'r') return React.createElement("rect", _extends({
    key: i,
    x: sh.x,
    y: sh.y,
    width: sh.w,
    height: sh.h,
    rx: sh.rx,
    fill: fill
  }, line, tr));
  if (sh.t === 'h') return React.createElement("path", _extends({
    key: i,
    d: sh.d,
    fill: "none",
    stroke: "#fff",
    strokeOpacity: ".55",
    strokeWidth: "2.4",
    strokeLinecap: "round"
  }, tr));
  return React.createElement("g", _extends({
    key: i
  }, tr, {
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }), sh.bare ? null : React.createElement("path", {
    d: sh.d,
    stroke: BQG_INK,
    strokeWidth: sh.w + 4
  }), React.createElement("path", _extends({
    d: sh.d,
    stroke: fill,
    strokeWidth: sh.w
  }, sh.op ? {
    strokeOpacity: sh.op
  } : {})));
};
const BeatQuestGearIcon = ({
  baseId,
  look: lookIn = null,
  className = '',
  style
}) => {
  const look = lookIn || BEAT_QUEST_GEAR_LOOKS[baseId] || ['pouch', 'stone', 'white'];
  const form = BQG_FORMS[look[0]] || BQG_FORMS.pouch;
  const pal = {
    ...(BQG_MATS[look[1]] || BQG_MATS.stone),
    c: BQG_ACCENTS[look[2]] || BQG_ACCENTS.gold
  };
  return React.createElement("svg", {
    className: className,
    style: style,
    viewBox: "-2 -2 68 68",
    "aria-hidden": "true",
    focusable: "false"
  }, React.createElement("g", {
    transform: form.rot ? BQG_ROT : undefined
  }, form.s.map((sh, i) => bqgShape(sh, i, pal))));
};
const BQG_WEAPON_FORM_LOOK = Object.freeze({
  sword: 'sword',
  dagger: 'dagger',
  stick: 'sticks',
  bell: 'bell',
  staff: 'rod',
  bow: 'bow',
  gauntlet: 'gauntlet',
  spear: 'fork',
  flute: 'leafflute',
  axe: 'axe',
  fan: 'wing',
  whip: 'ribbon',
  baton: 'baton',
  claw: 'gauntlet',
  hammer: 'mallet',
  katana: 'sword',
  chakram: 'bangle',
  greatsword: 'sword',
  tome: 'bookmark',
  scythe: 'axe'
});
const BQG_WEAPON_RARITY_LOOK = Object.freeze({
  N: ['wood', 'green'],
  U: ['iron', 'blue'],
  R: ['silver', 'violet'],
  L: ['gold', 'red']
});
const bqgWeaponLook = w => [BQG_WEAPON_FORM_LOOK[w.form] || 'sword', ...(BQG_WEAPON_RARITY_LOOK[w.rarity] || BQG_WEAPON_RARITY_LOOK.N)];
const BeatQuestWeaponTile = ({
  w,
  on = false,
  onClick,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhqg-tile r${w.rarity}`,
  "aria-pressed": on,
  "aria-label": beatQuestWeaponName(w),
  onClick: onClick
}), React.createElement(BeatQuestGearIcon, {
  look: bqgWeaponLook(w)
}), w.plus ? React.createElement("i", {
  className: "pl num"
}, "+", w.plus) : null, w.star > 1 ? React.createElement("i", {
  className: "st num"
}, "★", w.star) : null, w.lock ? BQG_LOCK : null);
const BEAT_QUEST_GEAR_CSS = `
.mhqg{--rc:#e2e8f0;--g:16px;position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:#eef2ff;background:#0b1024;font-weight:700}
.mhqg .num{font-variant-numeric:tabular-nums}
.mhqg-hd{padding:8px var(--g) 0;flex:none}
.mhqg .rN{--rc:#e2e8f0}.mhqg .rU{--rc:#60a5fa}.mhqg .rR{--rc:#c084fc}.mhqg .rL{--rc:#fb923c}
.mhqg-who{display:flex;gap:6px;padding:0 var(--g) 6px;flex:none}
.mhqg-who button{flex:1;min-width:0;min-height:52px;display:flex;align-items:center;gap:6px;padding:0 8px;border:1px solid #343e66;border-radius:12px;background:#161d38;color:inherit;font-size:13px;font-weight:900;text-align:left;overflow:hidden}
.mhqg-who button[aria-pressed="true"]{border:2px solid #fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-who img{width:36px;height:36px;border-radius:999px;background:#1b2340;object-fit:cover;flex:none}
.mhqg-who span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}
.mhqg-who small{display:block;font-size:10px;font-weight:700;color:#9aa6c8}
.mhqg-hero{flex:1 1 0;min-height:100px;position:relative;margin:0 var(--g);border:1px solid #343e66;border-radius:16px;overflow:hidden;background:#0a0f20}
.mhqg-hero.short{min-height:0}
.mhqg-hero .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.45) saturate(.8)}
.mhqg-hero .mon{position:absolute;left:0;bottom:0;width:100%;height:92%;display:flex;align-items:flex-end;justify-content:center}
.mhqg-hero .mon img,.mhqg-hero .mon canvas{max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom}
.mhqg-hero .type{position:absolute;right:8px;top:8px;height:32px;padding:0 10px;line-height:32px;border-radius:8px;background:rgba(5,7,15,.8);border:1px solid #343e66;font-size:11px;white-space:nowrap}
.mhqg-hero .type b{font-size:13px;font-weight:900;margin-left:6px}
.mhqg-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:6px var(--g) 0;flex:none}
.mhqg-stats div{border:1px solid #343e66;border-radius:12px;background:#161d38;padding:3px 0 2px;text-align:center;white-space:nowrap}
.mhqg-stats span{display:block;font-size:10px;color:#9aa6c8;line-height:13px}
.mhqg-stats b{display:block;font-size:20px;font-weight:900;line-height:24px}
.mhqg-stats em{display:block;font-style:normal;font-size:11px;line-height:13px;height:13px}
.mhqg .up{color:#fde047}.mhqg .down{color:#f87171}
.mhqg-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:8px var(--g) 0;flex:none}
.mhqg-slots figure{margin:0;min-width:0}
.mhqg-slots figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-slots p{margin:2px 0 0;font-size:11px;text-align:center;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;color:var(--rc)}
.mhqg-slots figure.set .mhqg-tile{box-shadow:0 0 0 2px #facc15}
.mhqg-slots .pv,.mhqg-subs .pv{display:block;font-size:10px;font-weight:900;line-height:14px;height:14px;text-align:center;color:#fde047;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-slots.five{gap:6px 8px}
.mhqg-subs{grid-column:2/5;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding-left:8px;border-left:2px solid #343e66}
.mhqg-subs figure{margin:0;min-width:0}
.mhqg-subs figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-subs .mhqg-tile{width:74%;margin:0 auto}
.mhqg-subs p{margin:2px 0 0;font-size:10px;text-align:center;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--rc)}
.mhqg-set{grid-column:1/-1;display:flex;justify-content:center;gap:12px;padding-top:4px;border-top:2px solid #343e66;font-size:11px;line-height:16px;color:#9aa6c8;white-space:nowrap}
.mhqg-set:has(.on){border-top-color:#facc15}
.mhqg-set span.on{color:#fde047}
.mhqg-d .nm .set{display:flex;flex-direction:column;margin-top:4px;color:#fde047;line-height:16px}
.mhqg-d .nm .set b{font-size:12px;line-height:16px;color:#fde047}.mhqg-d .nm .set em{font-style:normal}
.mhqg-d .nm .set small{font-size:11px;color:#cbd5e1}
.mhqg-tile{position:relative;display:block;width:100%;aspect-ratio:1;padding:0;border:2px solid var(--rc);border-radius:12px;background:#0d1228;box-shadow:0 3px 0 #05070f;color:inherit;-webkit-tap-highlight-color:transparent}
.mhqg-tile:active{transform:translateY(2px);box-shadow:0 1px 0 #05070f}
.mhqg-tile.rU{background:#0c1730}.mhqg-tile.rR{background:#1a1133}.mhqg-tile.rL{background:#2a1708}
.mhqg-tile.rL::before{content:'';position:absolute;inset:0;border-radius:10px;background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(251,146,60,.2) 0 12deg,transparent 12deg 30deg)}
.mhqg-tile > svg:not(.lk){position:absolute;left:11%;top:9%;width:78%;height:78%}
.mhqg-tile[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:1px}
.mhqg-tile.dim{opacity:.4}
.mhqg-tile .own{position:absolute;left:2px;bottom:2px;width:20px;height:20px;border-radius:999px;border:1px solid #fff;background:#1b2340;object-fit:cover}
.mhqg-tile .cmp{position:absolute;right:2px;bottom:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85)}
.mhqg-tile .lk{position:absolute;left:50%;bottom:2px;width:14px;height:14px;margin-left:-7px}
.mhqg-tile .dot{position:absolute;left:-5px;top:-5px;width:12px;height:12px;border-radius:999px;background:#ef4444;border:2px solid #0b1024}
.mhqg-tile.empty{border:1px solid #343e66;background:#10162c;box-shadow:none}
.mhqg-tile.empty::after{content:'+';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#9aa6c8}
.mhqg-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:10px var(--g);align-content:start}
.mhqg-ft{display:flex;gap:8px;padding:8px var(--g) calc(8px + var(--mh-sa-bottom,0px));flex:none;border-top:1px solid #343e66;background:#10162c;margin-top:8px}
.mhqg-ft > *{flex:1;min-width:0}
.mhqg-pick{flex:none;margin-top:8px;border-top:2px solid #e8bc62;background:#161d38;padding-bottom:var(--mh-sa-bottom,0px)}
.mhqg-pick .tools{display:flex;align-items:center;gap:8px;padding:8px var(--g) 0;white-space:nowrap}
.mhqg-pick .tools b{font-size:16px;font-weight:900;flex:1}
.mhqg-now{margin:6px var(--g) 0;padding:6px 10px;border:1px solid #343e66;border-radius:12px;background:#10162c;min-height:62px}
.mhqg-now b{display:block;font-size:13px;font-weight:900;line-height:18px;color:var(--rc);white-space:nowrap}
.mhqg-now span{display:block;font-size:11px;line-height:16px;min-height:16px}
.mhqg-now .cost{color:#fca5a5}
.mhqg-pick .mhqg-grid{max-height:calc((100vw - var(--g)*2 - 24px)/2 + 30px);max-height:min(calc((100vw - var(--g)*2 - 24px)/2 + 30px),200px);overflow-y:auto}
.mhqg-none{padding:16px var(--g);font-size:11px;color:#9aa6c8;text-align:center}
.mhqg-tabs{display:flex;gap:4px;padding:0 var(--g);flex:none;border-bottom:1px solid #343e66}
.mhqg-tabs button{position:relative;flex:1;min-width:0;min-height:44px;padding:0;border:1px solid #343e66;border-bottom:0;border-radius:12px 12px 0 0;background:#10162c;color:#9aa6c8;font-size:11px;font-weight:700;white-space:nowrap}
.mhqg-tabs button[aria-pressed="true"]{background:#161d38;color:#eef2ff;border-top:3px solid #e8bc62}
.mhqg-tabs small{font-size:10px;margin-left:3px;color:#9aa6c8}
.mhqg-tabs i{position:absolute;right:2px;top:2px;min-width:16px;height:16px;border-radius:999px;background:#dc2626;color:#fff;font-style:normal;font-size:10px;line-height:16px;text-align:center}
.mhqg-quick{display:flex;align-items:center;gap:8px;padding:8px var(--g) 0;background:#161d38;flex:none}
.mhqg .mhg-chip{min-width:44px;justify-content:center}
.mhqg-quick .mhg-seg > button{flex:0 0 auto;padding:0 10px}
.mhqg-quick .cnt{font-size:13px;white-space:nowrap}
.mhqg-list{flex:1;min-height:0;overflow-y:auto;background:#161d38;padding-bottom:var(--mh-sa-bottom,0px)}
.mhqg-d{--rc:#e2e8f0;color:#eef2ff;font-weight:700}
.mhqg-d.rU{--rc:#60a5fa}.mhqg-d.rR{--rc:#c084fc}.mhqg-d.rL{--rc:#fb923c}
.mhqg-d .top{display:flex;gap:10px;align-items:center}
.mhqg-d .top .mhqg-tile{width:72px;flex:none}
.mhqg-d .nm{min-width:0;flex:1}
.mhqg-d .nm b{display:block;font-size:16px;font-weight:900;line-height:1.3;color:var(--rc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-d .nm span{display:block;font-size:11px;color:#9aa6c8;white-space:nowrap;line-height:16px}
.mhqg-d .ops{display:flex;flex-direction:column;gap:10px}
.mhqg-d .ops .on{border:2px solid #fde047;color:#fde047}
.mhqg-d .tbl{margin-top:8px;border:1px solid #343e66;border-radius:12px;overflow:hidden;background:#10162c}
.mhqg-d .tbl div{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.2fr);align-items:center;min-height:26px;padding:0 8px;font-size:13px;white-space:nowrap;border-top:1px solid #232b4a}
.mhqg-d .tbl div:first-child{border-top:0;min-height:22px;font-size:10px;color:#9aa6c8;background:#0a0f20}
.mhqg-d .tbl span{text-align:right;overflow:hidden;text-overflow:ellipsis}
.mhqg-d .tbl span:first-child{text-align:left;font-size:11px;color:#9aa6c8}
.mhqg-d .tbl em{font-style:normal;font-size:11px;margin-left:3px}
.mhqg-d .insc{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.mhqg-d .insc i{font-style:normal;font-size:11px;color:#9aa6c8;width:100%;line-height:14px}
.mhqg-d .insc span{font-size:11px;line-height:24px;height:24px;padding:0 8px;border:1px solid var(--rc);border-radius:8px;background:#10162c;white-space:nowrap}
.mhqg-d .insc span.none{border-color:#343e66;color:#9aa6c8;min-width:44px;text-align:center}
.mhqg-d .fx{margin-top:8px;padding:8px 10px;border:1px solid var(--rc);border-radius:12px;background:#10162c;font-size:13px}
.mhqg-d .fx p{display:flex;gap:6px;margin:0;line-height:20px}
.mhqg-d .fx i{font-style:normal;font-size:11px;flex:none;width:50px;color:#9aa6c8;white-space:nowrap}
.mhqg-d .fx .cost{color:#fca5a5}
.mhqg-d .fx.cur{border-color:#343e66}
.mhqg-d .foot2{display:flex;gap:8px;width:100%}
.mhqg-d .foot2 > *{flex:1;min-width:0}
.mhqg-quick .tools{margin-left:auto;display:flex;gap:6px;align-items:center}
.mhqg .mhg-chip.on{border:2px solid #fde047;color:#fde047}
.mhqg-active{display:flex;gap:6px;align-items:center;padding:8px var(--g) 0;background:#161d38;flex:none;white-space:nowrap;overflow:hidden}
.mhqg-active .x{color:#9aa6c8;margin-left:3px}
.mhqg-active .cnt{margin-left:auto;font-size:11px;color:#9aa6c8}
.mhqg-f h4{margin:0 0 6px;font-size:11px;font-weight:700;color:#9aa6c8;line-height:16px}
.mhqg-f .cs{display:flex;flex-wrap:wrap;gap:12px 6px;margin-bottom:14px}
.mhqg-f .rc{border-color:var(--rc);color:var(--rc)}
.mhqg-f .mhg-chip[aria-pressed="true"]{border:2px solid #fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-tabs.two button{line-height:14px}
.mhqg-tabs.two small{display:block;margin:0;line-height:12px}
.mhqg-bar{height:6px;border-radius:3px;background:#05070f;overflow:hidden;margin:0 var(--g) 8px;flex:none}
.mhqg-bar i{display:block;height:100%;background:#e8bc62}
.mhqg-grid.g5{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.mhqg-cx{min-width:0}
.mhqg-cx p{margin:1px 0 0;font-size:10px;line-height:14px;height:14px;text-align:center;white-space:nowrap;overflow:hidden;color:#9aa6c8}
.mhqg-tile.unk{border:1px solid #343e66;background:#10162c;box-shadow:none}
.mhqg-tile.unk > svg{filter:brightness(0);opacity:.5}
.mhqg-tile.unk::after{content:'？';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#9aa6c8}
.mhqg-tile .got{position:absolute;right:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fff}
.mhqg-hint{display:flex;gap:10px;align-items:center;padding:8px var(--g) calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #343e66;background:#10162c;flex:none;min-height:62px}
.mhqg-hint .mhqg-tile{width:44px;flex:none}
.mhqg-hint div{min-width:0}
.mhqg-hint b{display:block;font-size:13px;font-weight:900;line-height:18px;color:var(--rc);white-space:nowrap}
.mhqg-hint span{display:block;font-size:11px;line-height:16px;color:#9aa6c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-tile .pl{position:absolute;right:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fff}
.mhqg-tile .chk{position:absolute;inset:0;border-radius:10px;background:rgba(127,29,29,.6);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px;font-weight:900;color:#fff}
.mhqg .shard{width:20px;height:20px;flex:none}
.mhqg-mat{display:inline-flex;align-items:center;gap:4px;font-size:13px;white-space:nowrap}
.mhqg-ft.two{align-items:center;margin-top:0}
.mhqg-ft.two > *{flex:0 0 auto}
.mhqg-ft.two .gain{flex:1 1 auto;display:flex;align-items:center;gap:4px;font-size:13px;white-space:nowrap}
.mhqg-ft.two .gain b{font-size:20px;font-weight:900;color:#fde047}
.mhqg-quick .note{margin-left:auto;font-size:11px;color:#9aa6c8;white-space:nowrap}
.mhqg-forge{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px var(--g) 0;background:#161d38;overflow:hidden}
.mhqg-stage{flex:1 1 0;min-height:110px;position:relative;border:1px solid #343e66;border-radius:16px;background:#0a0f20;overflow:hidden}
.mhqg-stage::before{content:'';position:absolute;left:14%;right:14%;bottom:9%;height:16%;border-radius:50%;background:#1c2444}
.mhqg-stage > svg{position:absolute;left:0;right:0;margin:0 auto;top:17%;height:72%;width:auto;max-width:80%}
.mhqg-stage > svg.pop{animation:mhqgPop .45s ease-out}
.mhqg-stage .cap{position:absolute;left:0;right:0;top:6px;margin:0;text-align:center;font-size:13px;white-space:nowrap}
.mhqg-stage .cap b{color:var(--rc);font-weight:900;margin-right:6px}.mhqg-stage .cap span{color:#9aa6c8;font-size:11px}
.mhqg-stage .res{position:absolute;right:10px;bottom:10px;font-style:normal;font-size:20px;font-weight:900;padding:2px 12px;border-radius:8px;border:2px solid;transform:rotate(-6deg);background:rgba(5,7,15,.85)}
.mhqg-stage .res.ok{color:#fde047;border-color:#fde047}.mhqg-stage .res.fail{color:#9aa6c8;border-color:#55618a}
@keyframes mhqgPop{0%{transform:scale(1)}40%{transform:scale(1.14)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.mhqg-stage > svg.pop{animation:none}}
.mhqg-step{display:flex;align-items:baseline;justify-content:center;gap:10px;font-size:20px;font-weight:900;white-space:nowrap;line-height:1.3;flex:none}
.mhqg-step small{font-size:13px;color:#9aa6c8}.mhqg-step .to{color:#fde047}
.mhqg-step span.to:not(.num){font-size:13px}
.mhqg-rows{border:1px solid #343e66;border-radius:12px;background:#10162c;overflow:hidden;flex:none}
.mhqg-rows div{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:28px;padding:0 10px;font-size:13px;white-space:nowrap;border-top:1px solid #232b4a}
.mhqg-rows div:first-child{border-top:0}
.mhqg-rows span{font-size:11px;color:#9aa6c8}.mhqg-rows em{font-style:normal}
.mhqg-rate{display:flex;align-items:center;gap:10px;padding:6px 10px;border:2px solid #fde047;border-radius:12px;background:rgba(42,36,10,.35);flex:none}
.mhqg-rate b{font-size:24px;font-weight:900;line-height:1.2;color:#fde047}
.mhqg-rate span{font-size:11px;color:#9aa6c8;white-space:nowrap}
.mhqg-rate p{margin:0 0 0 auto;font-size:11px;text-align:right;white-space:nowrap;line-height:1.4}
.mhqg-mats{display:flex;gap:8px;flex:none}
.mhqg-mats > div{flex:1;min-width:0;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 10px;border:1px solid #343e66;border-radius:12px;background:#10162c;font-size:13px;white-space:nowrap}
.mhqg-mats .shard{width:28px;height:28px}
.mhqg-mats small{display:block;font-size:10px;color:#9aa6c8;line-height:1.2}
.mhqg-mats small b{color:#eef2ff}.mhqg-mats small b.down{color:#f87171}
.mhqg-mats small.wk{color:#7dd3fc;overflow:hidden;text-overflow:ellipsis}
.mhqg-mats > div > span{min-width:0}
.mhqg-warn{margin:0;font-size:11px;color:#fca5a5;text-align:center;white-space:nowrap;flex:none}
.mhqg-tile .st{position:absolute;left:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fb923c}
.mhqg-stage.lit{background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(253,224,71,.14) 0 10deg,transparent 10deg 30deg),#0a0f20}
.mhqg-pair{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px;align-items:center;flex:none}
.mhqg-pair small{display:block;font-size:10px;color:#9aa6c8;line-height:14px}
.mhqg-pair b{display:block;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-pair .cost{display:block;font-size:11px;color:#fca5a5}
.mhqg-boxes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 20px minmax(0,1fr);gap:8px;align-items:center;flex:none}
.mhqg-boxes .arrow{text-align:center;color:#9aa6c8;font-size:16px}
.mhqg-boxes .mhqg-tile.empty::after{content:''}
.mhqg-boxes > .mhqg-tile > svg{position:absolute;left:11%;top:9%;width:78%;height:78%}
.mhqg-line{display:flex;align-items:center;gap:8px;flex:none;white-space:nowrap}
.mhqg-line small{font-size:11px;color:#9aa6c8;flex:none;width:92px}
.mhqg-line .mhg-seg > button{flex:0 0 auto;padding:0 10px}
.mhqg-list.inner{border:1px solid #343e66;border-radius:12px;background:#10162c;flex:1 1 0;min-height:60px;padding-bottom:0}
.mhqg-forge .mhqg-grid{padding:8px}
.mhqg-list.inner.fit{flex:0 1 auto;max-height:42%}
.mhqg-recv{flex:none;text-align:center}
.mhqg-recv small{display:block;font-size:10px;color:#9aa6c8;line-height:14px}
.mhqg-recv .mhqg-chips{justify-content:center}
@media (max-width:340px){.mhqg-line small{width:auto}.mhqg-forge{gap:6px}}
.mhqg-chips{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0 0}
.mhqg-chips span,.mhqg-chips button{font-size:11px;font-weight:700;line-height:24px;height:24px;padding:0 6px;border:1px solid #55618a;border-radius:8px;background:#10162c;color:#eef2ff;white-space:nowrap;position:relative}
.mhqg-chips button{height:44px;line-height:42px;min-width:44px;padding:0 10px;font-size:13px;box-shadow:0 2px 0 #05070f}
.mhqg-chips button[aria-pressed="true"]{border:2px solid #fde047;color:#fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-chips button:disabled{color:#6b7694;border-color:#2a3350;box-shadow:none}
.mhqg-chips .hot{border:2px solid #fde047;color:#fde047}
.mhqg-chips .none{color:#9aa6c8;border-color:#343e66;min-width:36px;text-align:center}
.mhqg-note{margin:0;font-size:11px;color:#9aa6c8;text-align:center;white-space:nowrap;flex:none}
.mhqg-rows.pick button{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:44px;padding:0 10px;border:0;border-top:1px solid #232b4a;background:none;color:inherit;font-size:13px;font-weight:700;white-space:nowrap}
.mhqg-rows.pick button:first-child{border-top:0}
.mhqg-rows.pick button[aria-pressed="true"]{background:#060914;outline:2px solid #fde047;outline-offset:-2px}
.mhqg-rows.pick button.hot b{color:#fde047}
.mhqg-tabs button{letter-spacing:-.3px}
@media (max-width:340px){.mhqg-rate b{font-size:20px}}
@media (max-width:340px){.mhqg-grid.g5{grid-template-columns:repeat(4,minmax(0,1fr))}}
.mhqg-hero .awk{position:absolute;left:8px;top:8px;height:32px;display:flex;align-items:center;gap:5px;padding:0 10px;margin:0;border-radius:8px;background:rgba(5,7,15,.8);border:1px solid #343e66;font-size:11px;white-space:nowrap}
.mhqg-hero .awk i{width:9px;height:9px;transform:rotate(45deg);border:1px solid #9aa6c8;background:none}
.mhqg-hero .awk i.on{background:#fde047;border-color:#fde047}
.mhqg-hero .go{position:absolute;right:8px;bottom:8px}
.mhqg-hero.a1 .mon > *,.mhqg-hero.a2 .mon > *{filter:drop-shadow(0 0 2px #fde047) drop-shadow(0 0 7px rgba(253,224,71,.75))}
.mhqg-hero.a2 .bg{filter:brightness(.6) saturate(1)}
.mhqg-hero.a2::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 60%,rgba(253,224,71,.16) 0 10deg,transparent 10deg 30deg)}
.mhqg-hero.a2 .mon,.mhqg-hero.a2 .awk,.mhqg-hero.a2 .type,.mhqg-hero.a2 .go,.mhqg-hero.a2 .res{z-index:1}
.mhqg-hero .mon.pop{animation:mhqgPop .45s ease-out}
.mhqg-hero .res{position:absolute;right:10px;bottom:10px;font-style:normal;font-size:20px;font-weight:900;padding:2px 12px;border-radius:8px;border:2px solid #fde047;color:#fde047;transform:rotate(-6deg);background:rgba(5,7,15,.85)}
.mhqg-awake{display:flex;flex-direction:column;gap:8px;padding:8px var(--g) 0;flex:none}
@media (max-width:340px){.mhqg{--g:10px}.mhqg-who button{min-height:48px;font-size:11px;padding:0 6px;gap:4px}.mhqg-who img{width:30px;height:30px}.mhqg-stats b{font-size:16px;line-height:20px}.mhqg-slots p{font-size:10px;letter-spacing:-.5px}.mhqg-d .top .mhqg-tile{width:60px}}
`;
const BEAT_QUEST_GEAR_WIDE_CSS = `
/* 上の帯で隊員・種類を切り替え、下の帯で確定する。残りの高さを絵と持ち物に使う。 */
[data-beat-quest-gear].mhqg{--g:12px;display:grid;grid-template-columns:39% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;overflow-y:auto}
.mhqg .mhqg-hd{grid-area:1/1;padding-top:4px}
.mhqg .mhqg-who,.mhqg .mhqg-tabs{grid-area:1/2;align-self:center;padding:0 var(--g) 0 0}
.mhqg .mhqg-who button{min-height:46px}
.mhqg .mhqg-hero{grid-area:2/1/4/2;min-height:0;margin-bottom:calc(10px + var(--mh-sa-bottom,0px))}
.mhqg .mhqg-ft{grid-area:3/2;margin-top:0}
.mhqg[data-beat-quest-gear="loadout"]{grid-template-rows:auto auto minmax(0,1fr) auto}
.mhqg .mhqg-stats{grid-area:2/2;padding:0 var(--g) 0 0}
.mhqg .mhqg-slots{grid-area:3/2;align-self:center;padding:4px var(--g) 4px 0}
.mhqg .mhqg-slots .mhqg-tile{max-width:106px;margin:auto}
.mhqg .mhqg-slots.five{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px 6px}
.mhqg .mhqg-slots.five .mhqg-tile{max-width:84px}
.mhqg .mhqg-slots.five p{font-size:10px}
.mhqg > .mhqg-subs{grid-area:4/1;align-self:end;border-left:0;border-top:2px solid #343e66;margin:0 var(--g) calc(6px + var(--mh-sa-bottom,0px));padding:2px 0 0}
.mhqg > .mhqg-subs .mhqg-tile{width:54px}
.mhqg[data-beat-quest-gear="loadout"]:has(> .mhqg-subs) .mhqg-ft{align-self:end}
.mhqg .mhqg-slots .mhqg-subs{grid-column:1/-1;grid-template-columns:repeat(3,minmax(0,1fr));border-left:0;border-top:2px solid #343e66;padding:2px 0 0}
.mhqg .mhqg-slots .mhqg-subs .mhqg-tile{width:46px}
.mhqg[data-beat-quest-gear="loadout"]:has(> .mhqg-subs) .mhqg-hero{grid-row:2/4;margin-bottom:4px}
.mhqg[data-beat-quest-gear="loadout"] .mhqg-hero{grid-row:2/5}
.mhqg[data-beat-quest-gear="loadout"] .mhqg-ft{grid-row:4}
.mhqg[data-beat-quest-gear="loadout"]:has(.mhqg-pick){grid-template-columns:43% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto}
.mhqg .mhqg-hero.short[data-beat-quest-gear-hero]{grid-row:2;margin-bottom:4px}
.mhqg:has(.mhqg-pick) .mhqg-stats{grid-area:3/1;padding-inline:var(--g)}
.mhqg:has(.mhqg-pick) .mhqg-slots{grid-area:4/1;padding-inline:var(--g)}
.mhqg .mhqg-pick{grid-area:2/2/5/3;display:flex;flex-direction:column;min-height:0;margin:0}
.mhqg .mhqg-pick .mhqg-grid{min-height:0;max-height:none;overflow-y:auto}
.mhqg .mhqg-awake{grid-area:2/2;overflow-y:auto;padding:4px var(--g) 4px 0}
.mhqg .mhqg-grid,.mhqg .mhqg-grid.g5{grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}
.mhqg[data-beat-quest-gear="inv"]{grid-template-rows:auto auto minmax(0,1fr) auto}
.mhqg .mhqg-quick{grid-area:2/1/3/3;padding-block:2px}
.mhqg:has(.mhqg-active) .mhqg-quick{grid-column:1;padding-right:4px;gap:4px}
.mhqg .mhqg-active{grid-area:2/2;padding:2px;overflow-x:auto}
.mhqg .mhqg-active button{flex:none}
.mhqg[data-beat-quest-gear="inv"] .mhqg-list{grid-area:3/1/4/3}
.mhqg[data-beat-quest-gear="inv"] .mhqg-ft{grid-area:4/1/5/3;justify-content:center}
.mhqg[data-beat-quest-gear="codex"]{grid-template-rows:auto auto minmax(0,1fr)}
.mhqg .mhqg-bar{grid-area:2/1/3/3}
.mhqg[data-beat-quest-gear="codex"] .mhqg-list{grid-area:3/1/4/3;margin-right:23%}
.mhqg .mhqg-hint{grid-area:3/2;justify-self:end;width:37%;flex-direction:column;justify-content:center;text-align:center}
.mhqg .mhqg-hint .mhqg-tile{width:110px;max-width:100%}
.mhqg .mhqg-forge{grid-area:2/1/3/3;display:grid;grid-template-columns:38% minmax(0,1fr);grid-auto-rows:auto;row-gap:0;padding-block:4px;overflow-y:auto}
.mhqg .mhqg-forge>*{grid-column:2;margin-block:3px;align-self:center}
.mhqg .mhqg-forge .mhqg-stage{grid-area:1/1/12/2;min-height:172px;align-self:stretch}
.mhqg .mhqg-forge .mhqg-list.inner{min-height:84px;max-height:110px}
.mhqg[data-beat-quest-gear="forge"] .mhqg-ft,.mhqg[data-beat-quest-gear="fuse"] .mhqg-ft{grid-column:1/-1}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-forge{grid-template-columns:42% minmax(0,1fr);grid-template-rows:minmax(90px,1fr) auto auto}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-stage{grid-area:1/1;min-height:0}
.mhqg .mhqg-boxes{grid-area:2/1/4/2;align-self:center}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-list.inner{grid-area:1/2;max-height:none;align-self:stretch}
:is([data-beat-quest-gear-filter],[data-beat-quest-gear-detail]) .mh-msheet-box{max-width:790px}
.mh-msheet-bd .mhqg-f{display:grid;grid-template-columns:84px 1fr;align-items:center}
.mh-msheet-bd .mhqg-d{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;align-items:center}
.mh-msheet-bd .mhqg-d .top{grid-area:1/1/4/2}
.mh-msheet-bd .mhqg-d .top .mhqg-tile{width:112px}
.mh-msheet-bd .mhqg-d :is(.tbl,.insc,.fx){margin-top:0}
/* 器を回しても、疑似要素の外側に頼らずボタン本体で44pxを取る。 */
.mhqg .mhg-chip{height:44px}
.mhqg .mhg-chip::before{inset:0}
.mhqg .mhqg-grid.g5{grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;padding:4px}
.mhqg .mhqg-cx .mhqg-tile{width:50px;margin:auto}
.mhqg .mhqg-cx p{white-space:normal;height:auto;overflow-wrap:anywhere}
.mhqg[data-beat-quest-gear="codex"] .mhqg-list{margin-right:20%}
.mhqg[data-beat-quest-gear="codex"] .mhqg-hint{width:32%}
`;
const useBqgWide = () => {
  const read = () => typeof orientationIsLandscape === 'function' && orientationIsLandscape();
  const [wide, setWide] = React.useState(read);
  React.useEffect(() => {
    const refresh = () => setWide(read());
    const off = typeof RHYTHM_VIEW_ROTATION !== 'undefined' ? RHYTHM_VIEW_ROTATION.subscribe(refresh) : null;
    const media = window.matchMedia && window.matchMedia('(orientation: landscape)');
    if (media && media.addEventListener) media.addEventListener('change', refresh);
    window.addEventListener('resize', refresh);
    refresh();
    return () => {
      if (off) off();
      if (media && media.removeEventListener) media.removeEventListener('change', refresh);
      window.removeEventListener('resize', refresh);
    };
  }, []);
  return wide;
};
const BeatQuestGearStyle = () => {
  const wide = useBqgWide();
  return React.createElement("style", null, BEAT_QUEST_GEAR_CSS, wide ? BEAT_QUEST_GEAR_WIDE_CSS : null);
};
const BQG_LOCK = React.createElement("svg", {
  className: "lk",
  viewBox: "0 0 14 14",
  "aria-hidden": "true"
}, React.createElement("rect", {
  x: "2",
  y: "6",
  width: "10",
  height: "7",
  rx: "1.5",
  fill: "#fde047",
  stroke: "#05070f"
}), React.createElement("path", {
  d: "M4.5 6V4a2.5 2.5 0 0 1 5 0V6",
  fill: "none",
  stroke: "#fde047",
  strokeWidth: "1.6"
}));
const BQG_SHARD = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("polygon", {
  points: "14,2 24,12 14,26 4,12",
  fill: "#93c5fd",
  stroke: "#05070f",
  strokeWidth: "1.5"
}), React.createElement("polygon", {
  points: "14,2 14,26 4,12",
  fill: "#dbeafe"
}));
const BQG_STONE = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("polygon", {
  points: "14,2 25,8 25,20 14,26 3,20 3,8",
  fill: "#f0abfc",
  stroke: "#05070f",
  strokeWidth: "1.5"
}), React.createElement("polygon", {
  points: "14,8 20,11 20,17 14,20 8,17 8,11",
  fill: "#fdf4ff"
}));
const BQG_SOUL = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("path", {
  d: "M14 2C19 8 24 11 24 17a10 10 0 0 1-20 0c0-4 3-6 4-10 2 2 3 3 3 5 1-3 2-6 3-10Z",
  fill: "#fde047",
  stroke: "#05070f",
  strokeWidth: "1.5",
  strokeLinejoin: "round"
}), React.createElement("path", {
  d: "M14 13c2 2 4 4 4 6a4 4 0 0 1-8 0c0-2 2-4 4-6Z",
  fill: "#fff7cc"
}));
const BQG_KEEPER = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("path", {
  d: "M14 2 25 6V14C25 20 20 24 14 26 8 24 3 20 3 14V6Z",
  fill: "#6ee7b7",
  stroke: "#05070f",
  strokeWidth: "1.5",
  strokeLinejoin: "round"
}), React.createElement("path", {
  d: "M14 7 20 9V14C20 17 17 20 14 21Z",
  fill: "#d1fae5"
}));
const BQG_BOX = React.createElement("svg", {
  viewBox: "-2 -2 68 68",
  "aria-hidden": "true"
}, React.createElement("g", {
  stroke: "#2b1a10",
  strokeWidth: "2.6",
  strokeLinejoin: "round"
}, React.createElement("rect", {
  x: "9",
  y: "24",
  width: "46",
  height: "32",
  rx: "4",
  fill: "#f5f0e5"
}), React.createElement("path", {
  d: "M6 12H58V26H6Z",
  fill: "var(--rc)"
}), React.createElement("rect", {
  x: "27",
  y: "19",
  width: "10",
  height: "14",
  rx: "3",
  fill: "#2b1a10"
})), React.createElement("path", {
  d: "M12 16H30",
  stroke: "#fff",
  strokeOpacity: ".55",
  strokeWidth: "2.4",
  strokeLinecap: "round"
}));
const BQG_NUM_FX = Object.freeze([['atk', '攻撃'], ['hp', '体力'], ['guardUp', '防ぎ'], ['holdUp', '長押し'], ['flickUp', 'フリック'], ['outerUp', '外側レーン'], ['marvUp', 'MARVELOUS'], ['fullUp', 'フルコンボ'], ['greatUp', 'GREAT 救い']]);
const bqgPct = v => Math.round((Number(v) || 0) * 100);
const bqgCmp = (it, curIt) => {
  const a = beatQuestItemFx(it),
    c = curIt ? beatQuestItemFx(curIt) : {};
  for (const [k] of BQG_NUM_FX) {
    const d = bqgPct(a[k]) - bqgPct(c[k]);
    if (d) return d;
  }
  return 0;
};
const BeatQuestGearTile = ({
  it,
  on = false,
  owner = '',
  cmp = 0,
  isNew = false,
  dim = false,
  chk = false,
  onClick,
  ...rest
}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base];
  return React.createElement("button", _extends({
    type: "button"
  }, rest, {
    className: `mhqg-tile r${b.rarity}${dim ? ' dim' : ''}`,
    "aria-pressed": on,
    "aria-label": b.name,
    onClick: onClick
  }), React.createElement(BeatQuestGearIcon, {
    baseId: b.id
  }), owner ? React.createElement("img", {
    className: "own",
    src: beatQuestFaceSrc(owner),
    alt: "",
    draggable: false
  }) : null, cmp ? React.createElement("i", {
    className: `cmp num ${cmp > 0 ? 'up' : 'down'}`
  }, cmp > 0 ? '▲' : '▼', Math.abs(cmp)) : null, it.plus ? React.createElement("i", {
    className: "pl num"
  }, "+", it.plus) : null, it.star > 1 ? React.createElement("i", {
    className: "st num"
  }, "★", it.star) : null, it.lock ? BQG_LOCK : null, isNew ? React.createElement("i", {
    className: "dot"
  }) : null, chk ? React.createElement("i", {
    className: "chk"
  }, "✓") : null);
};
const bqgSetsOn5 = (mine5, byUid) => {
  const got = {};
  for (const u of Object.values(mine5 || {})) {
    const it = byUid.get(u);
    const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
    if (b && b.set && BEAT_QUEST_SET_BY_ID[b.set]) (got[b.set] = got[b.set] || new Set()).add(b.id);
  }
  return BEAT_QUEST_SETS.filter(x => got[x.id]).map(x => ({
    id: x.id,
    name: x.name,
    n: got[x.id].size,
    max: x.bases.length
  }));
};
const bqgStatsOf = (m, fx) => {
  const s = beatQuestMemberStats(m);
  return {
    lv: s.lv,
    atk: Math.max(1, Math.round(s.atk * beatQuestGearAtkMul(fx))),
    hp: Math.max(1, Math.round(s.hp * (1 + (fx.hp || 0)))),
    speed: s.spd,
    guard: Math.round((beatQuestGuardDiv(fx.guardUp) - 1) * 100)
  };
};
const BQG_CODEX_EXTRA = Object.freeze({
  weapon: {
    drum_stick: '太鼓のばち',
    string_bow: '弦の弓',
    village_mallet: '村の木槌',
    stone_axe: '石の斧',
    iron_sword: '鉄の剣',
    hunter_dagger: '狩人の短剣',
    fork_spear: '音叉の槍',
    bell_rod: '鈴の棍'
  },
  charm: {
    bell_charm: '鈴のお守り',
    stone_pendant: '石の胸飾り',
    moon_charm: '月のお守り',
    wood_shield: '木の盾',
    acorn_charm: 'どんぐり',
    feather_charm: '羽根のお守り',
    leather_vest: '皮の胸当て'
  },
  deco: {
    ribbon: 'リボン',
    earring: '耳飾り',
    crown_shard: '王冠のかけら',
    flower_crown: '花の冠',
    traveler_scarf: 'スカーフ',
    wood_bangle: '木の腕輪',
    star_brooch: '星のブローチ'
  },
  inst: {
    conductor_baton: 'タクト',
    reverse_glass: '逆さの砂時計',
    metronome: 'メトロノーム',
    score_mark: '譜面の栞',
    grass_flute: '草笛',
    small_drum: '小さな太鼓',
    castanet: 'カスタネット'
  }
});
const BQG_CODEX = Object.freeze(Object.keys(BEAT_QUEST_GEAR_LOOKS).map(id => {
  const b = BEAT_QUEST_GEAR_BY_ID[id];
  if (b) return {
    id,
    slot: b.slot,
    name: b.name,
    rarity: b.rarity
  };
  const slot = Object.keys(BQG_CODEX_EXTRA).find(k => BQG_CODEX_EXTRA[k][id]);
  return slot ? {
    id,
    slot,
    name: BQG_CODEX_EXTRA[slot][id],
    rarity: 'N'
  } : null;
}).filter(Boolean));
const BQG_FILTER_NONE = Object.freeze({
  rar: [],
  insc: [],
  free: false,
  fresh: false,
  open: false
});
const bqgFilterCount = f => (f.rar.length ? 1 : 0) + (f.insc.length ? 1 : 0) + (f.free ? 1 : 0) + (f.fresh ? 1 : 0) + (f.open ? 1 : 0);
const bqgFilterHit = (f, it, worn, seen) => (!f.rar.length || f.rar.includes(BEAT_QUEST_GEAR_BY_ID[it.base].rarity)) && (!f.insc.length || (it.insc || []).some(x => f.insc.includes(x.id))) && (!f.free || !worn.has(it.uid)) && (!f.fresh || !seen.has(it.uid)) && (!f.open || !it.lock);
const BQG_FILTER_FLAGS = Object.freeze([['free', '付けていない物'], ['fresh', '新着'], ['open', '鍵なし']]);
const BeatQuestGearFilter = ({
  value,
  count,
  onApply,
  onClose
}) => {
  const [f, setF] = React.useState(value);
  const tog = id => setF({
    ...f,
    rar: f.rar.includes(id) ? f.rar.filter(x => x !== id) : [...f.rar, id]
  });
  return React.createElement(ModalSheet, {
    title: "絞り込み",
    onClose: onClose,
    dataProps: {
      'data-beat-quest-gear-filter': ''
    },
    footer: React.createElement("div", {
      className: "mhqg-d foot2"
    }, React.createElement(ModalSheetButton, {
      "data-beat-quest-gear-filter-clear": true,
      onClick: () => setF(BQG_FILTER_NONE)
    }, "全部外す"), React.createElement(ModalSheetButton, {
      kind: "go",
      "data-beat-quest-gear-filter-go": true,
      onClick: () => {
        onApply(f);
        onClose();
      }
    }, count(f), "個を見る"))
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg mhqg-f",
    style: {
      height: 'auto',
      background: 'none'
    }
  }, React.createElement("h4", null, "レア度"), React.createElement("div", {
    className: "cs"
  }, BEAT_QUEST_RARITIES.map(r => React.createElement(ChipButton, {
    key: r.id,
    "data-beat-quest-gear-filter-rar": r.id,
    className: `rc r${r.id}`,
    "aria-pressed": f.rar.includes(r.id),
    onClick: () => tog(r.id)
  }, r.name))), React.createElement("h4", null, "刻印"), React.createElement("div", {
    className: "cs"
  }, BEAT_QUEST_INSCS.filter(x => x.live).map(x => React.createElement(ChipButton, {
    key: x.id,
    "data-beat-quest-gear-filter-insc": x.id,
    "aria-pressed": f.insc.includes(x.id),
    onClick: () => setF({
      ...f,
      insc: f.insc.includes(x.id) ? f.insc.filter(y => y !== x.id) : [...f.insc, x.id]
    })
  }, x.name))), React.createElement("h4", null, "そのほか"), React.createElement("div", {
    className: "cs",
    style: {
      marginBottom: 0
    }
  }, BQG_FILTER_FLAGS.map(([k, label]) => React.createElement(ChipButton, {
    key: k,
    "data-beat-quest-gear-filter-flag": k,
    "aria-pressed": !!f[k],
    onClick: () => setF({
      ...f,
      [k]: !f[k]
    })
  }, label)))));
};
const BeatQuestGearCodex = ({
  st,
  onBack
}) => {
  const [tab, setTab] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const got = beatQuestCodexGot(st.codex, st.gear);
  const inTab = id => BQG_CODEX.filter(c => id === 'all' || c.slot === id);
  const list = inTab(tab),
    total = BQG_CODEX.length,
    have = BQG_CODEX.filter(c => got.has(c.id)).length;
  const cur = BQG_CODEX.find(c => c.id === sel) || null,
    curGot = cur && got.has(cur.id),
    curBase = cur ? BEAT_QUEST_GEAR_BY_ID[cur.id] : null;
  const slotName = id => (BEAT_QUEST_GEAR_SLOTS.find(x => x.id === id) || {}).name || '';
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "codex",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "図鑑",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true,
    right: React.createElement("span", {
      className: "num",
      style: {
        fontSize: 13,
        whiteSpace: 'nowrap'
      }
    }, React.createElement("b", {
      style: {
        fontSize: 20,
        fontWeight: 900
      }
    }, have), "/", total)
  })), React.createElement("div", {
    className: "mhqg-bar"
  }, React.createElement("i", {
    style: {
      width: `${Math.round(have / total * 100)}%`
    }
  })), React.createElement("div", {
    className: "mhqg-tabs two",
    "data-beat-quest-gear-codex-tabs": true
  }, [{
    id: 'all',
    name: '全部'
  }, ...BEAT_QUEST_GEAR_SLOTS].map(g => React.createElement("button", {
    key: g.id,
    type: "button",
    "aria-pressed": tab === g.id,
    onClick: () => setTab(g.id)
  }, g.name, React.createElement("small", {
    className: "num"
  }, inTab(g.id).filter(c => got.has(c.id)).length, "/", inTab(g.id).length)))), React.createElement("div", {
    className: "mhqg-list"
  }, React.createElement("div", {
    className: "mhqg-grid g5"
  }, list.map(c => {
    const ok = got.has(c.id),
      n = st.codex.got[c.id] || 0;
    return React.createElement("div", {
      key: c.id,
      className: "mhqg-cx"
    }, React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-codex-item": c.id,
      className: `mhqg-tile ${ok ? `r${c.rarity}` : 'unk'}`,
      "aria-pressed": sel === c.id,
      "aria-label": ok ? c.name : 'まだ拾っていない装備',
      onClick: () => setSel(c.id)
    }, React.createElement(BeatQuestGearIcon, {
      baseId: c.id
    }), ok && n > 1 ? React.createElement("i", {
      className: "got num"
    }, "×", n) : null), React.createElement("p", null, ok ? c.name : '？？？'));
  }))), React.createElement("div", {
    className: `mhqg-hint${cur && curGot ? ` r${cur.rarity}` : ''}`,
    "data-beat-quest-gear-codex-hint": true
  }, cur ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: `mhqg-tile ${curGot ? `r${cur.rarity}` : 'unk'}`,
    style: {
      display: 'block'
    }
  }, React.createElement(BeatQuestGearIcon, {
    baseId: cur.id
  })), React.createElement("div", null, React.createElement("b", null, curGot ? cur.name : '？？？'), React.createElement("span", null, slotName(cur.slot), "・", curGot && curBase ? curBase.gain : '第1章の落とし物で出る'))) : React.createElement("div", null, React.createElement("b", null, "第1章"), React.createElement("span", null, have, "種類を拾った(全部で", total, "種類)"))));
};
const BQG_SORT_ITEMS = Object.freeze([{
  id: 'new',
  label: '新しい順'
}, {
  id: 'rarity',
  label: 'レア度'
}, {
  id: 'power',
  label: '強さ'
}]);
const bqgSorted = (items, sort) => {
  const list = items.map((it, i) => ({
    it,
    i,
    b: BEAT_QUEST_GEAR_BY_ID[it.base]
  }));
  if (sort === 'rarity') list.sort((x, y) => BEAT_QUEST_RARITY_RANK[y.b.rarity] - BEAT_QUEST_RARITY_RANK[x.b.rarity] || y.i - x.i);else if (sort === 'power') list.sort((x, y) => beatQuestItemScore(y.it) - beatQuestItemScore(x.it) || y.i - x.i);else list.sort((x, y) => y.i - x.i);
  return list.map(x => x.it);
};
const BeatQuestGearDetail = ({
  st,
  it,
  m,
  onClose,
  onForge = null
}) => {
  const [sure, setSure] = React.useState(false);
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    r = BEAT_QUEST_RARITY_BY_ID[b.rarity],
    slot = BEAT_QUEST_GEAR_SLOTS.find(x => x.id === b.slot);
  const key = beatQuestMemberKey(m),
    name = m.name || beatQuestMonName(m.sp);
  const mine = st.loadout && st.loadout[key] || {};
  const curIt = st.gear.items.find(x => x.uid === mine[b.slot]);
  const cur = curIt && curIt.uid !== it.uid ? BEAT_QUEST_GEAR_BY_ID[curIt.base] : null;
  const worn = mine[b.slot] === it.uid;
  const ownerKey = Object.keys(st.loadout || {}).find(k => Object.values(st.loadout[k]).includes(it.uid));
  const owner = ownerKey ? st.party.members.find(x => beatQuestMemberKey(x) === ownerKey) : null;
  const fxB = beatQuestItemFx(it),
    fxC = cur ? beatQuestItemFx(curIt) : {};
  const rows = BQG_NUM_FX.filter(([k]) => fxB[k] || fxC[k]);
  const pct = v => v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}%` : '—';
  const setDef = b.set ? BEAT_QUEST_SET_BY_ID[b.set] : null;
  const setCount = lo => {
    const x = setDef ? beatQuestSetsOn(lo, st.gear, key).find(y => y.id === setDef.id) : null;
    return x ? x.n : 0;
  };
  const setNow = setCount(st.loadout),
    setAfter = setDef ? setCount({
      ...(st.loadout || {}),
      [key]: {
        ...mine,
        [b.slot]: it.uid
      }
    }) : 0;
  return React.createElement(ModalSheet, {
    title: "装備の詳細",
    onClose: onClose,
    dataProps: {
      'data-beat-quest-gear-detail': b.id
    },
    footer: React.createElement("div", {
      className: `mhqg-d foot2`
    }, React.createElement(ModalSheetButton, {
      back: true,
      onClick: onClose
    }, "閉じる"), React.createElement(ModalSheetButton, {
      kind: "go",
      "data-beat-quest-gear-equip": true,
      onClick: () => {
        void beatQuestEquip(key, b.slot, worn ? null : it.uid);
        onClose();
      }
    }, worn ? '外す' : `${name}に付ける`))
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: `mhqg mhqg-d r${b.rarity}`,
    style: {
      height: 'auto',
      background: 'none'
    }
  }, React.createElement("div", {
    className: "top"
  }, React.createElement(BeatQuestGearTile, {
    it: {
      ...it,
      lock: false
    }
  }), React.createElement("div", {
    className: "nm"
  }, React.createElement("b", null, beatQuestItemName(it)), React.createElement("span", null, r.name, "・", slot ? slot.name : '', it.star > 1 ? `・★${it.star}` : '', it.plus ? `・+${it.plus}` : '', it.lb ? '・限界突破' : ''), React.createElement("span", null, owner ? `${owner.name || beatQuestMonName(owner.sp)}が装備中` : '誰も付けていない'), setDef ? React.createElement("span", {
    className: "set",
    "data-beat-quest-gear-set-row": setDef.id
  }, React.createElement("b", null, setDef.name, " ", React.createElement("em", {
    className: "num"
  }, setNow, "/", setDef.bases.length, setAfter !== setNow ? ` → ${setAfter}` : '')), React.createElement("small", null, "2つ ", setDef.twoShort), React.createElement("small", null, "3つ ", setDef.threeShort)) : null), React.createElement("div", {
    className: "ops"
  }, onForge ? React.createElement(ChipButton, {
    "data-beat-quest-gear-forge-open": true,
    onClick: () => {
      onClose();
      onForge(it.uid);
    }
  }, "鍛冶場") : null, React.createElement(ChipButton, {
    "data-beat-quest-gear-lock": true,
    className: it.lock ? 'on' : '',
    "aria-pressed": !!it.lock,
    onClick: () => void beatQuestSetGearLock(it.uid, !it.lock)
  }, "鍵"), !owner && !it.lock ? React.createElement(ChipButton, {
    "data-beat-quest-gear-discard": true,
    onClick: () => {
      if (!sure) {
        setSure(true);
        return;
      }
      void beatQuestDiscardGear(it.uid);
      onClose();
    }
  }, sure ? '本当に分解' : '分解') : null)), rows.length ? React.createElement("div", {
    className: "tbl"
  }, React.createElement("div", null, React.createElement("span", null, name, "では"), React.createElement("span", null, "今の物"), React.createElement("span", null, "この装備")), rows.map(([k, label]) => {
    const a = bqgPct(fxC[k]),
      z = bqgPct(fxB[k]),
      d = z - a;
    return React.createElement("div", {
      key: k
    }, React.createElement("span", null, label), React.createElement("span", {
      className: "num"
    }, pct(a)), React.createElement("span", {
      className: "num"
    }, pct(z), d ? React.createElement("em", {
      className: d > 0 ? 'up' : 'down'
    }, d > 0 ? '▲' : '▼', Math.abs(d)) : null));
  })) : null, React.createElement("div", {
    className: "insc",
    "data-beat-quest-gear-insc": true
  }, React.createElement("i", null, "刻印"), Array.from({
    length: BEAT_QUEST_INSC_SLOTS + (it.lb ? 1 : 0)
  }, (_, i) => {
    const x = (it.insc || [])[i],
      d = x && BEAT_QUEST_INSC_BY_ID[x.id];
    return d ? React.createElement("span", {
      key: i,
      className: "num"
    }, d.name, " +", x.v, "%") : React.createElement("span", {
      key: i,
      className: "none"
    }, "—");
  })), React.createElement("div", {
    className: "fx"
  }, React.createElement("p", null, React.createElement("i", null, "力"), React.createElement("span", null, b.gain)), React.createElement("p", null, React.createElement("i", null, "引き換え"), React.createElement("span", {
    className: "cost"
  }, b.cost || '—'))), cur ? React.createElement("div", {
    className: "fx cur"
  }, React.createElement("p", null, React.createElement("i", null, "今の物"), React.createElement("span", null, cur.name)), React.createElement("p", null, React.createElement("i", null, "力"), React.createElement("span", null, cur.gain)), React.createElement("p", null, React.createElement("i", null, "引き換え"), React.createElement("span", {
    className: "cost"
  }, cur.cost || '—'))) : null));
};
const BeatQuestGearForge = ({
  st,
  it,
  onBack
}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    r = BEAT_QUEST_RARITY_BY_ID[b.rarity];
  const plus = it.plus || 0,
    max = plus >= BEAT_QUEST_FORGE.plusMax,
    can = beatQuestCanEnhance(it);
  const cost = max ? 0 : BEAT_QUEST_FORGE.cost[plus],
    rate = max ? 0 : BEAT_QUEST_FORGE.rate[plus],
    lack = st.mats.shard < cost;
  const now = beatQuestItemFx(it),
    next = beatQuestItemFx({
      ...it,
      plus: plus + 1
    });
  const rows = BQG_NUM_FX.filter(([k]) => now[k] > 0);
  const flash = st.forge && st.forge.uid === it.uid ? st.forge : null;
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.forge && st.forge.n || 0);
  }, []);
  const hold = React.useRef(0);
  const stop = () => {
    if (hold.current) {
      clearInterval(hold.current);
      hold.current = 0;
    }
  };
  React.useEffect(() => stop, []);
  const ok = can && !max && !lack;
  const live = React.useRef({});
  live.current = {
    ok,
    plus
  };
  const press = () => {
    if (!ok) return;
    void beatQuestEnhanceGear(it.uid);
    if (plus < 4) {
      stop();
      hold.current = setInterval(() => {
        const c = live.current;
        if (!c.ok || c.plus >= 5) {
          stop();
          return;
        }
        void beatQuestEnhanceGear(it.uid);
      }, 420);
    }
  };
  const result = flash && flash.n > shown ? flash.result : '';
  const [mode, setMode] = React.useState('plus');
  const star = it.star || 1,
    starMax = star >= BEAT_QUEST_FORGE.starMax,
    ecost = beatQuestEvolveCost(it);
  const evNext = beatQuestItemFx({
    ...it,
    plus: 0,
    star: star + 1
  });
  const evOk = can && !starMax && plus >= BEAT_QUEST_FORGE.plusMax && ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const fodder = beatQuestLimitFodder(st.gear, st.loadout, it.uid);
  const stamp = {
    ok: '成功',
    fail: '失敗',
    evolve: '進化',
    limit: '突破',
    inherit: '継承',
    reroll: '作り直し'
  }[result] || '';
  const insc = it.insc || [],
    slotsN = beatQuestInscSlots(it),
    free = insc.length < slotsN;
  const donors = beatQuestInheritDonors(st.gear, st.loadout, it.uid);
  const [donorUid, setDonorUid] = React.useState(''),
    [giveId, setGiveId] = React.useState(''),
    [reId, setReId] = React.useState(''),
    [reSure, setReSure] = React.useState(false);
  const donor = donors.find(x => x.uid === donorUid) || null;
  const give = donor && donor.insc.find(x => x.id === giveId) ? giveId : '';
  const giveOk = x => free && !insc.some(y => y.id === x.id);
  const inhCost = donor ? beatQuestRerollCost(donor) : 0,
    inhOk = !!give && giveOk({
      id: give
    }) && st.mats.shard >= inhCost;
  const reCost = beatQuestRerollCost(it),
    rePick = insc.some(x => x.id === reId) ? reId : '',
    reOk = !!rePick && st.mats.shard >= reCost;
  const inscChip = (x, o = {}) => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("span", {
      key: x.id,
      className: `num${o.hot ? ' hot' : ''}`
    }, d ? d.name : '', " +", x.v, "%");
  };
  const mat = (icon, name, have, need) => React.createElement("div", null, icon, React.createElement("span", null, name, React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: have < need ? 'down' : ''
  }, have.toLocaleString()), " / ", need)));
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "forge",
    className: `mhqg r${b.rarity}`
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "鍛冶場",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true,
    right: React.createElement("span", {
      className: "mhqg-mat",
      "data-beat-quest-gear-shard": true
    }, mode === 'star' ? React.createElement(React.Fragment, null, BQG_STONE, React.createElement("b", {
      className: "num"
    }, st.mats.stone.toLocaleString())) : null, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString()))
  })), React.createElement("div", {
    className: "mhqg-tabs",
    "data-beat-quest-gear-forge-tabs": true
  }, [['plus', '強化'], ['star', '進化'], ['limit', '限界突破'], ['inherit', '継承'], ['reroll', '作り直し']].map(([id, name]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-beat-quest-gear-forge-tab": id,
    "aria-pressed": mode === id,
    onClick: () => {
      stop();
      setMode(id);
    }
  }, name))), React.createElement("div", {
    className: "mhqg-forge"
  }, React.createElement("div", {
    className: `mhqg-stage${star > 1 ? ' lit' : ''}`,
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, beatQuestItemName(it)), React.createElement("span", null, r.name, star > 1 ? `・★${star}` : '')), React.createElement(BeatQuestGearIcon, {
    baseId: b.id,
    className: result && result !== 'fail' ? 'pop' : '',
    key: flash ? flash.n : 0
  }), stamp ? React.createElement("i", {
    className: `res ${result === 'fail' ? 'fail' : 'ok'}`,
    "data-beat-quest-gear-result": result
  }, stamp) : null), mode === 'plus' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "強化"), React.createElement("span", {
    className: "num"
  }, "+", plus), !can ? null : max ? React.createElement("span", {
    className: "to"
  }, "これ以上は鍛えられない") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "+", plus + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, rows.length ? rows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label), React.createElement("b", {
    className: "num"
  }, "+", bqgPct(now[k]), "%", max ? null : React.createElement("em", {
    className: "up"
  }, " ▶ +", bqgPct(next[k]), "%")))) : React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, "なし"))), !can ? React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は、鍛えて伸びる数字を持っていない") : max ? null : React.createElement("div", {
    className: "mhqg-rate"
  }, React.createElement("span", null, "成功率"), React.createElement("b", {
    className: "num"
  }, rate >= 1 ? '必ず' : `${Math.round(rate * 100)}%`), React.createElement("p", null, rate >= 1 ? '失敗しない' : React.createElement(React.Fragment, null, "失敗しても失うのは", React.createElement("br", null), "かけら ", cost, " だけ"))), can && !max ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, cost)) : null, can && !max && lack ? React.createElement("p", {
    className: "mhqg-warn"
  }, "かけらが ", cost - st.mats.shard, " 足りない(装備を分解するともらえる)") : null) : mode === 'star' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "進化"), React.createElement("span", {
    className: "num"
  }, "★", star), !can ? null : starMax ? React.createElement("span", {
    className: "to"
  }, "これ以上は進化しない") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "★", star + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, can && !starMax ? React.createElement(React.Fragment, null, rows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label, "(+0 の時)"), React.createElement("b", {
    className: "num"
  }, "+", bqgPct(beatQuestItemFx({
    ...it,
    plus: 0
  })[k]), "%", React.createElement("em", {
    className: "up"
  }, " ▶ +", bqgPct(evNext[k]), "%")))), React.createElement("div", null, React.createElement("span", null, "強化"), React.createElement("b", {
    className: "num"
  }, "+", plus, React.createElement("em", null, " ▶ +0(鍛え直せる)")))) : React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, can ? `★${star} が上限` : 'なし'))), can && !starMax && ecost ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone), mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)) : null, !can ? React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は、進化で伸びる数字を持っていない") : starMax ? null : plus < BEAT_QUEST_FORGE.plusMax ? React.createElement("p", {
    className: "mhqg-warn"
  }, "+", BEAT_QUEST_FORGE.plusMax, " まで鍛えると進化できる(いま +", plus, ")") : !evOk ? React.createElement("p", {
    className: "mhqg-warn"
  }, "素材が足りない(進化の石はボスが落とす)") : null) : mode === 'limit' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "限界突破"), it.lb ? React.createElement("span", {
    className: "to"
  }, "済み") : React.createElement(React.Fragment, null, React.createElement("span", null, "まだ"), React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to"
  }, "済み"))), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement("div", null, React.createElement("span", null, "刻印の枠"), React.createElement("b", {
    className: "num"
  }, it.lb ? '+1' : React.createElement(React.Fragment, null, "+0", React.createElement("em", {
    className: "up"
  }, " ▶ +1"))))), it.lb ? null : fodder ? React.createElement("div", {
    className: "mhqg-pair",
    "data-beat-quest-gear-fodder": true
  }, React.createElement(BeatQuestGearTile, {
    it: {
      ...fodder,
      lock: false
    }
  }), React.createElement("div", null, React.createElement("small", null, "重ねる装備(同じ物・1回だけ)"), React.createElement("b", null, beatQuestItemName(fodder), fodder.plus ? ` +${fodder.plus}` : ''), React.createElement("span", {
    className: "cost"
  }, "重ねた装備は消える"))) : React.createElement("p", {
    className: "mhqg-warn"
  }, "同じ装備がもう1つ要る(付けていない・鍵なしの物)")) : mode === 'inherit' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-recv",
    "data-beat-quest-gear-inherit-to": true
  }, React.createElement("small", null, "受ける装備の刻印(空き枠 ", slotsN - insc.length, ")"), React.createElement("p", {
    className: "mhqg-chips"
  }, insc.map(x => inscChip(x, {
    hot: result === 'inherit' && flash.made === x.id
  })), give && giveOk({
    id: give
  }) ? inscChip(donor.insc.find(x => x.id === give), {
    hot: true
  }) : null, Array.from({
    length: Math.max(0, slotsN - insc.length - (give && giveOk({
      id: give
    }) ? 1 : 0))
  }, (_, i) => React.createElement("span", {
    key: `e${i}`,
    className: "none"
  }, "—")))), !free ? React.createElement("p", {
    className: "mhqg-warn"
  }, "刻印の空き枠が無い(限界突破で1つ増える)") : donor ? React.createElement("div", {
    className: "mhqg-pair",
    "data-beat-quest-gear-inherit-from": true
  }, React.createElement(BeatQuestGearTile, {
    it: donor,
    onClick: () => {
      setDonorUid('');
      setGiveId('');
    }
  }), React.createElement("div", null, React.createElement("small", null, "渡す装備 ・ 移す刻印を選ぶ"), React.createElement("b", null, beatQuestItemName(donor)), React.createElement("p", {
    className: "mhqg-chips"
  }, donor.insc.map(x => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "data-beat-quest-gear-inherit-insc": x.id,
      "aria-pressed": give === x.id,
      disabled: !giveOk(x),
      onClick: () => setGiveId(x.id),
      className: "num"
    }, d ? d.name : '', " +", x.v, "%");
  })))) : React.createElement("p", {
    className: "mhqg-note"
  }, "渡す装備を選ぶ(刻印を持つ・付けていない・鍵なしの物)"), free && donor ? React.createElement("p", {
    className: "mhqg-warn"
  }, "渡す装備「", beatQuestItemName(donor), "」は消える") : null, free && donor ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, inhCost)) : null, free ? React.createElement("div", {
    className: "mhqg-list inner fit"
  }, donors.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, donors.map(x => React.createElement(BeatQuestGearTile, {
    key: x.uid,
    "data-beat-quest-gear-uid": x.uid,
    it: x,
    on: donorUid === x.uid,
    onClick: () => {
      setDonorUid(x.uid);
      setGiveId('');
    }
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "渡せる装備が無い")) : null) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "作り直し"), React.createElement("span", {
    className: "to"
  }, rePick ? `${BEAT_QUEST_INSC_BY_ID[rePick].name} を別の刻印へ` : '刻印を1つ選ぶ')), insc.length ? React.createElement("div", {
    className: "mhqg-rows pick",
    "data-beat-quest-gear-reroll-rows": true
  }, insc.map(x => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "data-beat-quest-gear-reroll-insc": x.id,
      "aria-pressed": rePick === x.id,
      className: result === 'reroll' && flash.made === x.id ? 'hot' : '',
      onClick: () => {
        setReId(x.id);
        setReSure(false);
      }
    }, React.createElement("span", null, d ? d.name : ''), React.createElement("b", {
      className: "num"
    }, "+", x.v, "%"));
  })) : React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は刻印を持っていない"), insc.length ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, reCost)) : null, rePick ? React.createElement("p", {
    className: "mhqg-warn"
  }, "選んだ刻印は消え、別の種類が付く(前には戻せない)") : null)), React.createElement("div", {
    className: "mhqg-ft"
  }, mode === 'plus' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-enhance": true,
    disabled: !ok,
    onPointerDown: press,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (ok) void beatQuestEnhanceGear(it.uid);
      }
    }
  }, "鍛える") : mode === 'star' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-evolve": true,
    disabled: !evOk,
    onClick: () => void beatQuestEvolveGear(it.uid)
  }, "進化する") : mode === 'limit' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-limit": true,
    disabled: !!it.lb || !fodder,
    onClick: () => void beatQuestLimitGear(it.uid)
  }, "限界突破する") : mode === 'inherit' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-inherit": true,
    disabled: !inhOk,
    onClick: () => {
      void beatQuestInheritGear(donor.uid, give, it.uid);
      setDonorUid('');
      setGiveId('');
    }
  }, "継承する") : React.createElement(PlateButton, {
    "data-beat-quest-gear-reroll": true,
    disabled: !reOk,
    onClick: () => {
      if (!reSure) {
        setReSure(true);
        return;
      }
      void beatQuestRerollGear(it.uid, rePick);
      setReId('');
      setReSure(false);
    }
  }, reSure ? '本当に作り直す' : '作り直す')));
};
const BeatQuestGearFuse = ({
  st,
  onBack
}) => {
  const need = BEAT_QUEST_FORGE.fuseNeed;
  const [rar, setRar] = React.useState('N');
  const slots = beatQuestFuseSlots(rar);
  const [slot, setSlot] = React.useState(slots[0] || '');
  const [picks, setPicks] = React.useState([]);
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.forge && st.forge.n || 0);
  }, []);
  const worn = new Set(Object.values(st.loadout || {}).flatMap(v => Object.values(v)));
  const pool = st.gear.items.filter(it => it.rarity === rar && !it.lock && !worn.has(it.uid));
  const byUid = new Map(st.gear.items.map(it => [it.uid, it]));
  const chosen = picks.map(u => byUid.get(u)).filter(Boolean);
  const up = BEAT_QUEST_FORGE.fuseUp[rar],
    upR = BEAT_QUEST_RARITY_BY_ID[up];
  const made = st.forge && st.forge.result === 'fuse' && st.forge.n > shown && !chosen.length ? byUid.get(st.forge.uid) : null;
  const pickRar = id => {
    setRar(id);
    setPicks([]);
    const sl = beatQuestFuseSlots(id);
    setSlot(sl[0] || '');
  };
  const toggle = it => setPicks(picks.includes(it.uid) ? picks.filter(u => u !== it.uid) : picks.length < need ? [...picks, it.uid] : picks);
  const auto = () => {
    const cnt = {};
    pool.forEach(it => {
      cnt[it.base] = (cnt[it.base] || 0) + 1;
    });
    setPicks([...pool].filter(it => !it.plus && !(it.star > 1) && !it.lb).sort((a, c) => cnt[c.base] - cnt[a.base]).slice(0, need).map(it => it.uid));
  };
  const ok = chosen.length === need && !!slot && slots.includes(slot);
  const slotName = id => (BEAT_QUEST_GEAR_SLOTS.find(x => x.id === id) || {}).name || '';
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "fuse",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "合成",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true
  })), React.createElement("div", {
    className: "mhqg-forge"
  }, React.createElement("div", {
    className: `mhqg-stage r${made ? made.rarity : up}`,
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, made ? beatQuestItemName(made) : `${upR ? upR.name : ''}の箱`), React.createElement("span", null, made ? 'できた' : slotName(slot))), made ? React.createElement(BeatQuestGearIcon, {
    baseId: made.base,
    className: "pop",
    key: st.forge.n
  }) : BQG_BOX), React.createElement("div", {
    className: "mhqg-boxes",
    "data-beat-quest-gear-fuse-boxes": true
  }, Array.from({
    length: need
  }, (_, i) => chosen[i] ? React.createElement(BeatQuestGearTile, {
    key: i,
    it: {
      ...chosen[i],
      lock: false
    },
    onClick: () => toggle(chosen[i])
  }) : React.createElement("span", {
    key: i,
    className: "mhqg-tile empty"
  })), React.createElement("span", {
    className: "arrow"
  }, "▶"), React.createElement("span", {
    className: `mhqg-tile r${up}`,
    style: {
      display: 'block'
    }
  }, BQG_BOX)), React.createElement("div", {
    className: "mhqg-line"
  }, React.createElement("small", null, "入れるレア度"), React.createElement(SegSwitch, {
    "data-beat-quest-gear-fuse-rar": true,
    items: Object.keys(BEAT_QUEST_FORGE.fuseUp).map(id => ({
      id,
      label: BEAT_QUEST_RARITY_BY_ID[id].name
    })),
    value: rar,
    onChange: pickRar
  })), React.createElement("div", {
    className: "mhqg-line"
  }, React.createElement("small", null, "できる物の部位"), React.createElement(SegSwitch, {
    "data-beat-quest-gear-fuse-slot": true,
    items: slots.map(id => ({
      id,
      label: slotName(id)
    })),
    value: slot,
    onChange: setSlot
  })), React.createElement("div", {
    className: "mhqg-list inner"
  }, pool.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, pool.map(it => React.createElement(BeatQuestGearTile, {
    key: it.uid,
    "data-beat-quest-gear-uid": it.uid,
    it: it,
    dim: !picks.includes(it.uid) && picks.length >= need,
    chk: picks.includes(it.uid),
    onClick: () => toggle(it)
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "入れられる装備が無い(付けている物・鍵のある物は入れられない)"))), React.createElement("div", {
    className: "mhqg-ft two"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-gear-fuse-auto": true,
    disabled: pool.length < need,
    onClick: auto
  }, "おまかせ"), React.createElement(PlateButton, {
    "data-beat-quest-gear-fuse-go": true,
    disabled: !ok,
    style: {
      flex: '1 1 auto'
    },
    onClick: () => {
      void beatQuestFuseGear(picks, slot);
      setPicks([]);
    }
  }, "合成する")));
};
const BeatQuestAwakePips = ({
  aw
}) => React.createElement("p", {
  className: "awk",
  "data-beat-quest-awake-pips": aw
}, "覚醒", Array.from({
  length: BEAT_QUEST_AWAKE_MAX
}, (_, i) => React.createElement("i", {
  key: i,
  className: i < aw ? 'on' : ''
})));
const BeatQuestMonArt = ({
  m
}) => {
  return React.createElement(BeatQuestBody, {
    m: m,
    size: 300,
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain'
    }
  });
};
const BeatQuestAwakeScreen = ({
  st,
  m,
  who,
  onBack
}) => {
  const key = beatQuestMemberKey(m),
    c = beatQuestAwakenCheck(st.party, st.mats, key);
  const sp = beatQuestSpeciesOf(m.sp) || BEAT_QUEST_SPECIES.Mocchi,
    el = BEAT_QUEST_ELEMENTS[sp.el] || {};
  const [sure, setSure] = React.useState(false);
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.awake && st.awake.n || 0);
  }, []);
  const done = !!(st.awake && st.awake.key === key && st.awake.n > shown);
  const nextCap = c.cost ? beatQuestLevelCap(c.aw + 1) : c.cap;
  const go = () => {
    if (!c.ok) return;
    if (!sure) {
      setSure(true);
      return;
    }
    setSure(false);
    void beatQuestAwakenMember(key);
  };
  const wk = beatQuestNormalizeWeekly(st.weekly, beatQuestWeekKey());
  const left = k => Math.max(0, BEAT_QUEST_AWAKE_WEEKLY[k] - wk[k]);
  const mat = (icon, name, have, need, k, from) => React.createElement("div", null, icon, React.createElement("span", null, name, React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: have < need ? 'down' : ''
  }, have.toLocaleString()), " / ", need), React.createElement("small", {
    className: "wk",
    "data-beat-quest-awake-week": k
  }, left(k) > 0 ? `今週あと${left(k)}(${from})` : '今週の分は受け取り済み')));
  const at = (base, cap) => beatQuestStatAt(base, cap).toLocaleString();
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "awake",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "覚醒",
    onBack: onBack,
    backLabel: "装備へ",
    compact: true
  })), who, React.createElement("div", {
    className: `mhqg-hero a${c.aw}`,
    "data-beat-quest-awake-hero": c.aw
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/forest_night.jpg",
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: `mon${done ? ' pop' : ''}`,
    key: done ? st.awake.n : 0
  }, React.createElement(BeatQuestMonArt, {
    m: m
  })), React.createElement(BeatQuestAwakePips, {
    aw: c.aw
  }), React.createElement("p", {
    className: "type"
  }, el.label || '', React.createElement("b", {
    className: "num"
  }, "Lv.", c.lv)), done ? React.createElement("i", {
    className: "res",
    "data-beat-quest-awake-result": true
  }, "覚醒") : null), React.createElement("div", {
    className: "mhqg-awake"
  }, React.createElement("div", {
    className: "mhqg-step",
    "data-beat-quest-awake-step": true
  }, React.createElement("small", null, "Lv 上限"), React.createElement("span", {
    className: "num"
  }, c.cap), c.cost ? React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, nextCap)) : React.createElement("span", {
    className: "to"
  }, "これ以上は覚醒しない")), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement("div", null, React.createElement("span", null, "今の Lv"), React.createElement("b", {
    className: "num"
  }, c.lv, " / ", c.cap)), React.createElement("div", null, React.createElement("span", null, "攻撃(上限の時)"), React.createElement("b", {
    className: "num"
  }, at(sp.atk, c.cap), c.cost ? React.createElement("em", {
    className: "up"
  }, " ▶ ", at(sp.atk, nextCap)) : null)), React.createElement("div", null, React.createElement("span", null, "体力(上限の時)"), React.createElement("b", {
    className: "num"
  }, at(sp.hp, c.cap), c.cost ? React.createElement("em", {
    className: "up"
  }, " ▶ ", at(sp.hp, nextCap)) : null))), c.cost ? React.createElement("div", {
    className: "mhqg-mats",
    "data-beat-quest-awake-mats": true
  }, mat(BQG_SOUL, '覚醒の魂', st.mats.soul, c.cost.soul, 'soul', 'ボス'), mat(BQG_KEEPER, '番人の石', st.mats.keeper, c.cost.keeper, 'keeper', '回廊')) : null, React.createElement("p", {
    className: c.why === 'lv' || c.why === 'mats' ? 'mhqg-warn' : 'mhqg-note',
    "data-beat-quest-awake-why": c.why
  }, c.why === 'max' ? '覚醒の段はここまで' : c.why === 'lv' ? `Lv.${c.cap} になると覚醒できる` : c.why === 'mats' ? '素材が足りない(魂は今週のボス・石は無限回廊の20階)' : sure ? '素材は戻らない。もう一度押すと覚醒する' : '素材を使って Lv の上限を上げる')), React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-awake-go": true,
    disabled: !c.ok,
    onClick: go
  }, sure && c.ok ? '本当に覚醒する' : '覚醒する')));
};
const BeatQuestGearScreen = ({
  st,
  onBack
}) => {
  const [slot, setSlot] = React.useState(0);
  const [view, setView] = React.useState('loadout');
  const [pick, setPick] = React.useState('');
  const [tab, setTab] = React.useState('all');
  const [detail, setDetail] = React.useState('');
  const [filter, setFilter] = React.useState(BQG_FILTER_NONE);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [forge, setForge] = React.useState('');
  const [salv, setSalv] = React.useState(null);
  const [salvSure, setSalvSure] = React.useState(false);
  const [diff, setDiff] = React.useState(null);
  const wide = useBqgWide();
  const party = st.party,
    m = party.members[slot] || party.members[0],
    key = beatQuestMemberKey(m);
  const gc = typeof BEAT_GEAR_COMMON !== 'undefined' ? BEAT_GEAR_COMMON.get() : null;
  const slotDefs = gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS;
  const loQ = gc ? beatGearQuestLoadoutOf(gc) : st.loadout || {};
  const mine = loQ[key] || {};
  const mineAll = gc ? (gc.loadout.quest || {})[key] || {} : mine;
  const gcByUid = gc ? new Map(gc.gear.items.map(it => [it.uid, it])) : null;
  const byUid = new Map(st.gear.items.map(it => [it.uid, it]));
  const slotOf = it => gc ? beatGearSlotOf({
    ...it,
    from: 'quest'
  }) : BEAT_QUEST_GEAR_BY_ID[it.base].slot;
  const eq = beatQuestMemberEquipFx({
    gear: st.gear,
    loadout: st.loadout,
    weapons: st.weapons,
    wield: st.wield,
    sub: st.wsub,
    ...(gc ? {
      common: gc
    } : {})
  }, key, m.sp);
  const fx = eq.fx,
    stats = bqgStatsOf(m, fx);
  const seen = new Set(st.ui.seen);
  const ownerSp = uid => {
    const k = Object.keys(loQ).find(x => Object.values(loQ[x]).includes(uid));
    const mm = k ? party.members.find(x => beatQuestMemberKey(x) === k) : null;
    return mm ? mm.sp : '';
  };
  const curBaseOf = slotId => {
    const it = byUid.get(mine[slotId]);
    return it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
  };
  const before = React.useRef(null);
  React.useEffect(() => {
    if (!before.current || before.current.key !== key) return;
    const p = before.current.stats;
    before.current = null;
    setDiff({
      atk: stats.atk - p.atk,
      hp: stats.hp - p.hp,
      speed: stats.speed - p.speed,
      guard: stats.guard - p.guard
    });
  }, [st.loadout]);
  const equip = uid => {
    before.current = {
      key,
      stats
    };
    if (pick === 'weapon' && eq.wpn) void beatQuestWield(key, null);
    void (gc ? beatQuestEquip5(key, pick, uid) : beatQuestEquip(key, pick, uid));
    if (uid) void beatQuestUiPatch({
      seen: [uid]
    });
  };
  const myW = (st.weapons && st.weapons.items || []).filter(w => w.sp === m.sp);
  const wieldTo = uid => {
    before.current = {
      key,
      stats
    };
    void beatQuestWield(key, uid);
  };
  const subIdx = /^sub[0-2]$/.test(pick) ? Number(pick.slice(3)) : -1;
  const subCur = subIdx >= 0 ? eq.subs[subIdx] || null : null;
  const subTo = (uid, flow) => {
    before.current = {
      key,
      stats
    };
    void beatQuestWieldSub(key, subIdx, uid, flow);
  };
  const pickSlot = id => {
    setDiff(null);
    setPick(pick === id ? '' : id);
  };
  const who = React.createElement("div", {
    className: "mhqg-who",
    "data-beat-quest-gear-who": true
  }, party.members.map((x, i) => React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => {
      setSlot(i);
      setDiff(null);
    }
  }, React.createElement(BeatQuestFace, {
    m: x
  }), React.createElement("span", null, x.name || beatQuestMonName(x.sp), React.createElement("small", {
    className: "num"
  }, "Lv.", beatQuestLevelOf(x.exp, x.aw).lv)))));
  const detailIt = detail ? byUid.get(detail) : null;
  const detailNode = detailIt ? React.createElement(BeatQuestGearDetail, {
    st: st,
    it: detailIt,
    m: m,
    onClose: () => setDetail(''),
    onForge: view === 'inv' ? uid => {
      setForge(uid);
      setView('forge');
    } : null
  }) : null;
  if (view === 'forge' && byUid.get(forge)) return React.createElement(BeatQuestGearForge, {
    st: st,
    it: byUid.get(forge),
    onBack: () => setView('inv')
  });
  if (view === 'fuse') return React.createElement(BeatQuestGearFuse, {
    st: st,
    onBack: () => setView('inv')
  });
  if (view === 'codex') return React.createElement(BeatQuestGearCodex, {
    st: st,
    onBack: () => setView('inv')
  });
  if (view === 'awake') return React.createElement(BeatQuestAwakeScreen, {
    key: key,
    st: st,
    m: m,
    who: who,
    onBack: () => setView('loadout')
  });
  if (view === 'inv') {
    const newIn = id => st.gear.items.filter(it => !seen.has(it.uid) && (id === 'all' || slotOf(it) === id)).length;
    const cntIn = id => st.gear.items.filter(it => id === 'all' || slotOf(it) === id).length;
    const worn = new Set(Object.values(loQ).flatMap(v => Object.values(v)));
    const inTab = it => tab === 'all' || slotOf(it) === tab;
    const hitCount = f => st.gear.items.filter(it => inTab(it) && bqgFilterHit(f, it, worn, seen)).length;
    const list = bqgSorted(st.gear.items.filter(it => inTab(it) && bqgFilterHit(filter, it, worn, seen)), st.ui.sort);
    const fCount = bqgFilterCount(filter);
    const canSalv = it => !it.lock && !worn.has(it.uid);
    const salvList = salv ? st.gear.items.filter(it => salv.has(it.uid) && canSalv(it)) : [];
    const salvGain = salvList.reduce((a, it) => a + beatQuestSalvageGain(it), 0),
      salvRare = salvList.some(it => it.rarity === 'R' || it.rarity === 'L');
    const salvPick = ids => {
      setSalvSure(false);
      setSalv(new Set(st.gear.items.filter(it => canSalv(it) && !it.plus && ids.includes(it.rarity)).map(it => it.uid)));
    };
    const salvToggle = it => {
      if (!canSalv(it)) return;
      const n = new Set(salv);
      if (n.has(it.uid)) n.delete(it.uid);else n.add(it.uid);
      setSalvSure(false);
      setSalv(n);
    };
    const salvGo = () => {
      if (salvRare && !salvSure) {
        setSalvSure(true);
        return;
      }
      void beatQuestSalvageGear(salvList.map(it => it.uid));
      setSalv(null);
      setSalvSure(false);
    };
    const leave = () => {
      void beatQuestUiPatch({
        seen: st.gear.items.map(it => it.uid)
      });
      setView('loadout');
    };
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-beat-quest-gear": "inv",
      className: "mhqg"
    }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
      className: "mhqg-hd"
    }, React.createElement(ScreenHead, {
      title: salv ? 'まとめて分解' : '持ち物',
      onBack: salv ? () => {
        setSalv(null);
        setSalvSure(false);
      } : leave,
      backLabel: salv ? '持ち物へ' : '装備へ',
      compact: true,
      right: salv ? null : React.createElement(ChipButton, {
        "data-beat-quest-gear-codex-open": true,
        onClick: () => setView('codex')
      }, "図鑑")
    })), React.createElement("div", {
      className: "mhqg-tabs",
      "data-beat-quest-gear-tabs": true
    }, [{
      id: 'all',
      name: '全部'
    }, ...slotDefs].map(g => {
      const n = newIn(g.id);
      return React.createElement("button", {
        key: g.id,
        type: "button",
        "aria-pressed": tab === g.id,
        onClick: () => setTab(g.id)
      }, g.name, React.createElement("small", {
        className: "num"
      }, cntIn(g.id)), n ? React.createElement("i", {
        className: "num"
      }, n) : null);
    })), salv ? React.createElement("div", {
      className: "mhqg-quick",
      "data-beat-quest-gear-salv-quick": true
    }, React.createElement(ChipButton, {
      "data-beat-quest-gear-salv-n": true,
      onClick: () => salvPick(['N'])
    }, "ふつう全部"), React.createElement(ChipButton, {
      "data-beat-quest-gear-salv-u": true,
      onClick: () => salvPick(['N', 'U'])
    }, "レア以下"), React.createElement("span", {
      className: "note"
    }, "鍵と装備中は残る")) : React.createElement(React.Fragment, null, React.createElement("div", {
      className: "mhqg-quick"
    }, React.createElement(SegSwitch, {
      "data-beat-quest-gear-sort": true,
      items: BQG_SORT_ITEMS,
      value: st.ui.sort,
      onChange: id => void beatQuestUiPatch({
        sort: id
      })
    }), React.createElement("div", {
      className: "tools"
    }, React.createElement("span", {
      className: "cnt num"
    }, st.gear.items.length, "/", BEAT_QUEST_GEAR_MAX), React.createElement(ChipButton, {
      "data-beat-quest-gear-filter-open": true,
      className: fCount ? 'on' : '',
      onClick: () => setFilterOpen(true)
    }, "絞り込み", fCount ? ` ${fCount}` : ''))), fCount ? React.createElement("div", {
      className: "mhqg-active",
      "data-beat-quest-gear-filter-active": true
    }, filter.insc.length ? React.createElement(ChipButton, {
      onClick: () => setFilter({
        ...filter,
        insc: []
      })
    }, BEAT_QUEST_INSCS.filter(x => filter.insc.includes(x.id)).map(x => x.name).join('・'), React.createElement("span", {
      className: "x"
    }, "✕")) : null, filter.rar.length ? React.createElement(ChipButton, {
      onClick: () => setFilter({
        ...filter,
        rar: []
      })
    }, BEAT_QUEST_RARITIES.filter(r => filter.rar.includes(r.id)).map(r => r.name).join('・'), React.createElement("span", {
      className: "x"
    }, "✕")) : null, BQG_FILTER_FLAGS.filter(([k]) => filter[k]).map(([k, label]) => React.createElement(ChipButton, {
      key: k,
      onClick: () => setFilter({
        ...filter,
        [k]: false
      })
    }, label, React.createElement("span", {
      className: "x"
    }, "✕"))), React.createElement("span", {
      className: "cnt num"
    }, list.length, "個")) : null), React.createElement("div", {
      className: "mhqg-list"
    }, list.length ? React.createElement("div", {
      className: "mhqg-grid"
    }, list.map(it => React.createElement(BeatQuestGearTile, {
      key: it.uid,
      "data-beat-quest-gear-item": it.base,
      "data-beat-quest-gear-uid": it.uid,
      it: it,
      owner: ownerSp(it.uid),
      cmp: salv || mine[slotOf(it)] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[slotOf(it)])),
      isNew: !salv && !seen.has(it.uid),
      dim: !!salv && !canSalv(it),
      chk: !!salv && salv.has(it.uid) && canSalv(it),
      onClick: () => {
        if (salv) {
          salvToggle(it);
          return;
        }
        setDetail(it.uid);
        void beatQuestUiPatch({
          seen: [it.uid]
        });
      }
    }))) : React.createElement("p", {
      className: "mhqg-none"
    }, fCount ? '当てはまる装備が無い' : 'まだ無い。クエストの落とし物で手に入る')), salv ? React.createElement("div", {
      className: "mhqg-ft two",
      "data-beat-quest-gear-salv-ft": true
    }, React.createElement("span", {
      className: "gain"
    }, React.createElement("span", {
      className: "num"
    }, salvList.length, "個"), " ▶ ", BQG_SHARD, React.createElement("b", {
      className: "num"
    }, "+", salvGain)), React.createElement(PlateButton, {
      tone: "danger",
      "data-beat-quest-gear-salv-go": true,
      disabled: !salvList.length,
      onClick: salvGo
    }, salvSure ? '本当に分解する' : '分解する')) : React.createElement("div", {
      className: "mhqg-ft two"
    }, React.createElement("span", {
      className: "gain",
      "data-beat-quest-gear-shard": true
    }, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString())), React.createElement(PlateButton, {
      thin: true,
      "data-beat-quest-gear-fuse-open": true,
      disabled: !st.gear.items.length,
      onClick: () => setView('fuse')
    }, "合成"), React.createElement(PlateButton, {
      thin: true,
      "data-beat-quest-gear-salv-open": true,
      disabled: !st.gear.items.length,
      onClick: () => {
        setSalv(new Set());
        setSalvSure(false);
      }
    }, "まとめて分解")), filterOpen ? React.createElement(BeatQuestGearFilter, {
      value: filter,
      count: hitCount,
      onApply: setFilter,
      onClose: () => setFilterOpen(false)
    }) : null, detailNode);
  }
  const pickSlotDef = slotDefs.find(g => g.id === pick);
  const pickItems = pick ? bqgSorted(st.gear.items.filter(it => slotOf(it) === pick), 'power') : [];
  const pickCur = pick ? curBaseOf(pick) : null;
  const setsOn = gc ? bqgSetsOn5(mine, byUid) : beatQuestSetsOn(st.loadout, st.gear, key);
  const subsNode = gc ? React.createElement("div", {
    className: "mhqg-subs",
    "data-beat-quest-gear-subs": true
  }, Array.from({
    length: BEAT_QUEST_SUB.max
  }, (_, i) => {
    const x = eq.subs[i];
    const t = x ? beatQuestSubTech(x.w, x.s) : null;
    return React.createElement("figure", {
      key: i,
      className: x ? `r${x.w.rarity}` : ''
    }, React.createElement("figcaption", null, "サブ", i + 1), x ? React.createElement(BeatQuestWeaponTile, {
      "data-beat-quest-gear-sub": i,
      w: x.w,
      on: pick === `sub${i}`,
      onClick: () => pickSlot(`sub${i}`)
    }) : React.createElement("button", {
      type: "button",
      className: "mhqg-tile empty",
      "data-beat-quest-gear-sub": i,
      "aria-pressed": pick === `sub${i}`,
      "aria-label": `サブ${i + 1}を選ぶ`,
      onClick: () => pickSlot(`sub${i}`)
    }), React.createElement("p", null, x ? beatQuestWeaponName(x.w) : 'なし'), React.createElement("b", {
      className: "pv"
    }, t ? `${x.s === 'u' ? '②' : '①'}${t.name}` : ''));
  })) : null;
  const subsAside = !!(subsNode && wide && !pick);
  const dnum = (v, unit = '') => diff && v ? React.createElement("em", {
    className: `num ${v > 0 ? 'up' : 'down'}`
  }, v > 0 ? '▲' : '▼', Math.abs(v), unit) : React.createElement("em", null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "loadout",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "装備",
    onBack: onBack,
    backLabel: "クエストへ",
    compact: true,
    right: React.createElement(ChipButton, {
      "data-beat-quest-gear-inv-open": true,
      onClick: () => {
        setPick('');
        setDiff(null);
        setView('inv');
      }
    }, "持ち物 ", st.gear.items.length, "/", BEAT_QUEST_GEAR_MAX)
  })), who, React.createElement("div", {
    className: `mhqg-hero${pick ? ' short' : ''} a${m.aw || 0}`,
    "data-beat-quest-gear-hero": true
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/forest_night.jpg",
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "mon"
  }, React.createElement(BeatQuestBody, {
    m: m,
    size: 300,
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain'
    }
  })), React.createElement("p", {
    className: "type"
  }, (BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el] || {}).label || '', React.createElement("b", {
    className: "num"
  }, "Lv.", stats.lv)), pick ? null : React.createElement(BeatQuestAwakePips, {
    aw: m.aw || 0
  }), pick ? null : React.createElement(ChipButton, {
    className: "go",
    "data-beat-quest-awake-open": true,
    onClick: () => {
      setDiff(null);
      setView('awake');
    }
  }, "覚醒")), React.createElement("div", {
    className: "mhqg-stats",
    "data-beat-quest-gear-stats": true
  }, React.createElement("div", null, React.createElement("span", null, "攻撃"), React.createElement("b", {
    className: "num"
  }, stats.atk.toLocaleString()), dnum(diff && diff.atk)), React.createElement("div", null, React.createElement("span", null, "体力"), React.createElement("b", {
    className: "num"
  }, stats.hp.toLocaleString()), dnum(diff && diff.hp)), React.createElement("div", null, React.createElement("span", null, "素早さ"), React.createElement("b", {
    className: "num"
  }, stats.speed), dnum(diff && diff.speed)), React.createElement("div", null, React.createElement("span", null, "防ぎ"), React.createElement("b", {
    className: "num"
  }, "+", stats.guard, "%"), dnum(diff && diff.guard, '%'))), React.createElement("div", {
    className: `mhqg-slots${gc ? ' five' : ''}`,
    "data-beat-quest-gear-slots": true
  }, slotDefs.map(g => {
    const it = byUid.get(mine[g.id]);
    const b = it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
    const lit = !!(b && b.set && setsOn.some(x => x.id === b.set && x.n >= 2));
    const wpn = g.id === 'weapon' ? eq.wpn : null;
    const dIt = gc && !it && !wpn ? gcByUid.get(mineAll[g.id]) : null;
    const db = dIt ? beatGearBaseOf(dIt) : null;
    const pv = gc && g.id !== 'weapon' && it ? beatGearPassiveOf({
      ...it,
      from: 'quest'
    }) : null;
    const rar = wpn ? wpn.rarity : b ? b.rarity : dIt ? dIt.rarity : '';
    return React.createElement(React.Fragment, {
      key: g.id
    }, React.createElement("figure", {
      className: `${rar ? `r${rar}` : ''}${lit && !wpn ? ' set' : ''}`
    }, React.createElement("figcaption", null, g.name), wpn ? React.createElement(BeatQuestWeaponTile, {
      "data-beat-quest-gear-slot": g.id,
      "data-beat-quest-gear-wield": wpn.uid,
      w: wpn,
      on: pick === g.id,
      onClick: () => pickSlot(g.id)
    }) : it ? React.createElement(BeatQuestGearTile, {
      "data-beat-quest-gear-slot": g.id,
      it: it,
      on: pick === g.id,
      onClick: () => pickSlot(g.id)
    }) : dIt ? React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-slot": g.id,
      className: `mhqg-tile r${dIt.rarity}`,
      "aria-pressed": pick === g.id,
      "aria-label": db ? db.name : g.name,
      onClick: () => pickSlot(g.id)
    }, React.createElement(BeatQuestGearIcon, {
      baseId: ""
    })) : React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-slot": g.id,
      className: "mhqg-tile empty",
      "aria-pressed": pick === g.id,
      "aria-label": `${g.name}を選ぶ`,
      onClick: () => pickSlot(g.id)
    }), React.createElement("p", null, wpn ? beatQuestWeaponName(wpn) : b ? b.name : db ? db.name : 'なし'), gc ? React.createElement("b", {
      className: "pv",
      "data-beat-quest-gear-passive": pv ? pv.id : ''
    }, wpn ? '専用武器' : pv ? pv.name : '') : null), g.id === 'weapon' && !wide ? subsNode : null);
  }), wide && pick && subsNode ? subsNode : null, setsOn.length ? React.createElement("div", {
    className: "mhqg-set",
    "data-beat-quest-gear-set": true
  }, setsOn.map(x => React.createElement("span", {
    key: x.id,
    className: x.n >= 2 ? 'on' : ''
  }, x.name, " ", React.createElement("b", {
    className: "num"
  }, x.n, "/", x.max)))) : null), subsAside ? subsNode : null, subIdx >= 0 ? React.createElement("div", {
    className: "mhqg-pick",
    "data-beat-quest-gear-pick": pick
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, "サブ", subIdx + 1, "を選ぶ"), subCur ? React.createElement(ChipButton, {
    "data-beat-quest-gear-sub-off": true,
    onClick: () => subTo(null, 'n')
  }, "外す") : null, React.createElement(ChipButton, {
    onClick: () => {
      setPick('');
      setDiff(null);
    }
  }, "たたむ")), subCur ? React.createElement("div", {
    className: `mhqg-now r${subCur.w.rarity}`,
    "data-beat-quest-gear-sub-now": true
  }, React.createElement("b", null, beatQuestWeaponName(subCur.w)), React.createElement(SegSwitch, {
    "data-beat-quest-gear-sub-flow": true,
    items: BEAT_QUEST_SUB.slots.map(f => {
      const t = beatQuestWeaponTechOf(subCur.w, f);
      return {
        id: f,
        label: `${f === 'u' ? '②' : '①'}${t ? t.name : ''}`
      };
    }),
    value: subCur.s,
    onChange: f => subTo(subCur.w.uid, f)
  })) : React.createElement("div", {
    className: "mhqg-now"
  }, React.createElement("b", null, "なし"), React.createElement("span", null, "サブのわざは①か②から1つ")), myW.filter(w => !eq.wpn || w.uid !== eq.wpn.uid).length ? React.createElement("div", {
    className: "mhqg-grid"
  }, myW.filter(w => !eq.wpn || w.uid !== eq.wpn.uid).map(w => React.createElement(BeatQuestWeaponTile, {
    key: w.uid,
    "data-beat-quest-gear-weapon": w.uid,
    w: w,
    on: !!subCur && subCur.w.uid === w.uid,
    onClick: () => subTo(w.uid, subCur ? subCur.s : 'n')
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "このモンスターの専用武器はまだ無い。クエストの落とし物で手に入る")) : pick && pickSlotDef ? React.createElement("div", {
    className: "mhqg-pick",
    "data-beat-quest-gear-pick": pick
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, pickSlotDef.name, "を選ぶ"), pick === 'weapon' && eq.wpn ? React.createElement(ChipButton, {
    "data-beat-quest-gear-unwield": true,
    onClick: () => wieldTo(null)
  }, "外す") : mine[pick] ? React.createElement(ChipButton, {
    "data-beat-quest-gear-off": true,
    onClick: () => equip(null)
  }, "外す") : null, React.createElement(ChipButton, {
    onClick: () => {
      setPick('');
      setDiff(null);
    }
  }, "たたむ")), pick === 'weapon' && eq.wpn ? React.createElement("div", {
    className: `mhqg-now r${eq.wpn.rarity}`
  }, React.createElement("b", null, beatQuestWeaponName(eq.wpn)), React.createElement("span", null, beatQuestWeaponTechs(eq.wpn).map(t => t.name).join('・'))) : React.createElement("div", {
    className: `mhqg-now${pickCur ? ` r${pickCur.rarity}` : ''}`
  }, React.createElement("b", null, pickCur ? pickCur.name : 'なし'), React.createElement("span", null, pickCur ? pickCur.gain : '—'), React.createElement("span", {
    className: "cost"
  }, pickCur && pickCur.cost ? pickCur.cost : '')), pick === 'weapon' && gc && myW.length ? React.createElement("div", {
    className: "mhqg-grid",
    "data-beat-quest-gear-wield-list": true
  }, myW.map(w => React.createElement(BeatQuestWeaponTile, {
    key: w.uid,
    "data-beat-quest-gear-weapon": w.uid,
    w: w,
    on: !!eq.wpn && eq.wpn.uid === w.uid,
    onClick: () => wieldTo(w.uid)
  }))) : null, pickItems.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, pickItems.map(it => React.createElement(BeatQuestGearTile, {
    key: it.uid,
    "data-beat-quest-gear-item": it.base,
    it: it,
    on: mine[pick] === it.uid && !(pick === 'weapon' && eq.wpn),
    owner: ownerSp(it.uid) === m.sp && mine[pick] === it.uid ? '' : ownerSp(it.uid),
    cmp: mine[pick] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[pick])),
    isNew: !seen.has(it.uid),
    onClick: () => equip(it.uid)
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "この枠の装備はまだ無い。クエストの落とし物で手に入る")) : React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-gear-auto": true,
    disabled: !st.gear.items.length,
    onClick: () => {
      before.current = {
        key,
        stats
      };
      void (gc ? beatQuestEquipAuto5(key) : beatQuestEquipAuto(key));
    }
  }, "おすすめで付ける")), detailNode);
};
