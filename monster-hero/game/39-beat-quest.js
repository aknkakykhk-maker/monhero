const BEAT_QUEST_RELEASE = false;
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
  })
});
const BEAT_QUEST_WEAK_MUL = 1.3;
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
    skill: 'blast',
    skillName: 'モッチ砲'
  }),
  Tiger: Object.freeze({
    id: 'Tiger',
    el: 'water',
    atk: 16,
    hp: 90,
    skill: 'blast',
    skillName: '雷撃'
  }),
  Pixie: Object.freeze({
    id: 'Pixie',
    el: 'wind',
    atk: 12,
    hp: 80,
    skill: 'heal',
    skillName: 'いやしの風'
  }),
  Golem: Object.freeze({
    id: 'Golem',
    el: 'earth',
    atk: 18,
    hp: 140,
    skill: 'blast',
    skillName: '合掌'
  }),
  Suezo: Object.freeze({
    id: 'Suezo',
    el: 'wind',
    atk: 13,
    hp: 85,
    skill: 'stall',
    skillName: 'にらみ'
  }),
  Ham: Object.freeze({
    id: 'Ham',
    el: 'earth',
    atk: 12,
    hp: 95,
    skill: 'heal',
    skillName: 'ひと休み'
  }),
  Pandora: Object.freeze({
    id: 'Pandora',
    el: 'wind',
    atk: 16,
    hp: 90,
    skill: 'blast',
    skillName: '堕天のデュエット'
  }),
  Jack: Object.freeze({
    id: 'Jack',
    el: 'fire',
    atk: 17,
    hp: 120,
    skill: 'blast',
    skillName: 'パンプキングルーヴ'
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
  const atk = Math.max(10, Math.min(20, Math.round(8 + (Number(base.baseAtk) || 140) / 18)));
  const hp = Math.max(70, Math.min(150, Math.round(50 + (Number(base.baseHp) || 500) / 10)));
  const skill = (Number(base.baseHp) || 0) >= 700 ? 'heal' : (Number(base.baseGuts) || 0) >= 160 ? 'stall' : 'blast';
  const skillName = base.unique && typeof base.unique.name === 'string' ? base.unique.name.slice(0, 10) : '必殺';
  return Object.freeze({
    id,
    el: BEAT_QUEST_ELEMENT_IDS[h % 4],
    atk,
    hp,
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
const BEAT_QUEST_DIFFS = Object.freeze(['NORMAL', 'HARD', 'EXPERT']);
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
const BEAT_QUEST_LEVEL_MAX = 50;
const beatQuestExpToNext = lv => Math.round(40 + 18 * Math.pow(Math.max(1, lv), 1.35));
const beatQuestLevelOf = exp => {
  let lv = 1,
    need = beatQuestExpToNext(1),
    left = Math.max(0, Math.floor(Number(exp) || 0));
  while (lv < BEAT_QUEST_LEVEL_MAX && left >= need) {
    left -= need;
    lv += 1;
    need = beatQuestExpToNext(lv);
  }
  return {
    lv,
    into: left,
    need: lv >= BEAT_QUEST_LEVEL_MAX ? 0 : need
  };
};
const beatQuestStatAt = (base, lv) => Math.round(base * (1 + 0.04 * (Math.max(1, lv) - 1)));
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
  const bank = {};
  if (raw && raw.bank && typeof raw.bank === 'object') for (const [k, x] of Object.entries(raw.bank)) {
    const v = Number(x);
    if (beatQuestKeyOk(k) && Number.isFinite(v) && v > 0) bank[k] = Math.floor(v);
  }
  const techs = {};
  if (raw && raw.techs && typeof raw.techs === 'object') for (const [k, x] of Object.entries(raw.techs)) {
    if (!beatQuestKeyOk(k)) continue;
    const list = Array.isArray(x) ? [...new Set(x.filter(y => typeof y === 'string' && y.length > 0 && y.length <= 24))].slice(0, 4) : [];
    if (list.length) techs[k] = list;
  }
  return {
    members,
    bank,
    ...(Object.keys(techs).length ? {
      techs
    } : {})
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
  const lv = beatQuestLevelOf(m && m.exp).lv;
  return {
    sp: sp.id,
    el: sp.el,
    lv,
    atk: beatQuestStatAt(sp.atk, lv),
    hp: beatQuestStatAt(sp.hp, lv),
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
  Zan: 'zenbu_hissatsuwaza'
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
  })
});
const beatQuestMonOf = sp => typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS[sp] || BEAT_QUEST_EXTRA_MONS[sp] || null;
const BEAT_QUEST_RANK_LV = Object.freeze({
  1: 1,
  2: 5,
  3: 12,
  4: 22,
  5: 35
});
const beatQuestLearnedTechs = (sp, lv) => beatQuestTechsOf(sp).filter(t => (Number(lv) || 1) >= (BEAT_QUEST_RANK_LV[t.rank] || 99));
const beatQuestAutoTechs = (sp, lv) => {
  const list = [...beatQuestLearnedTechs(sp, lv)].sort((a, b) => b.power - a.power);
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
const beatQuestLoadout = (sp, lv, saved) => {
  const learned = beatQuestLearnedTechs(sp, lv);
  const picked = Array.isArray(saved) ? saved.map(id => learned.find(t => t.id === id)).filter(Boolean).slice(0, BEAT_QUEST_TECH_MAX) : [];
  return picked.length ? picked : beatQuestAutoTechs(sp, lv);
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
const beatQuestTechStars = t => Math.max(1, Math.min(3, Math.round(((Number(t.power) || 10) / 15 + (Number(t.rank) || 1) / 2) / 1.4)));
const BEAT_QUEST_HABIT_NAME = Object.freeze({
  sure: '精密',
  crit: '会心',
  heavy: '重撃',
  drain: '削り',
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
  })
});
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
  const T = Math.max(1, Math.min(3, Number(tier) || 2));
  const rnd = beatQuestRng(beatQuestHash(`${tech.id}|${songId}|${T}|${foe ? 'f' : 'a'}`));
  const b = sec.beatMs,
    t0 = sec.startMs + BEAT_QUEST_TURN_LEAD_BEATS * b,
    tEnd = sec.endMs - b;
  const stars = beatQuestTechStars(tech),
    big = stars >= 3 || (Number(tech.rank) || 1) >= 4;
  const shape = BEAT_QUEST_TIER_SHAPE[T];
  const airP = T === 1 ? 0 : T === 3 || big || foe ? shape.air : 0;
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
      if (T === 3) hit(t + 3 * b / 4, s, {
        sky
      });
    },
    hold: (t, s) => {
      const hl = T === 3 ? 2 : 1 + Math.floor(rnd() * 2);
      const ok = hit(t, s, {
        type: 'HOLD',
        endT: t + hl * b
      });
      const step = T >= 2 ? b / 2 : b / 2;
      for (let x = t; x < t + hl * b + 1; x += step) hit(x, other(s), {});
      if (ok && T >= 2) hit(t + hl * b + b / 2, s, {});
      return hl;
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
        mid: T === 3 ? from : undefined,
        endT: t + len * b
      });
      for (let x = t + b / 2; x < t + len * b + 1; x += b / 2) hit(x, other(s), {});
      return len;
    }
  };
  const weights = BEAT_QUEST_HABIT_CELLS[tech.habit] || BEAT_QUEST_HABIT_CELLS.eco;
  const pick = () => {
    const list = Object.entries(weights).map(([k, w]) => [k, w + (foe && k === 'chord8' ? 3 : 0)]);
    let r = rnd() * list.reduce((s0, [, w]) => s0 + w, 0);
    for (const [k, w] of list) {
      r -= w;
      if (r < 0) return k;
    }
    return list[0][0];
  };
  let s = rnd() < 0.5 ? 0 : 1;
  const beats = Math.floor((tEnd - t0) / b + 1e-6);
  const DENSE = new Set(['alt16', 'trill', 'zig', 'tri', 'off']);
  const airMax = [0, 0, 3, 5][T];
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
    if (c === 'alt16' && b < 335 && rnd() < 0.35) c = 'tri';
    if (prevDense && DENSE.has(c) && rnd() < [0, 0.75, 0.6, 0.5][T]) c = 'alt8';
    prevDense = DENSE.has(c);
    const sky = airP > 0 && airBeats < airMax && !DENSE.has(c) && c !== 'hold' && c !== 'slide' && rnd() < airP * 1.6;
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
  const level = [0, 28, 36, 44][T] + stars * 2;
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
const beatQuestShortChart = chart => {
  const cut = chart.section.startMs + (chart.section.endMs - chart.section.startMs) * 0.6;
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
  const chart = beatQuestWithFx(full && short ? beatQuestShortChart(full) : full);
  if (!song || !chart) return null;
  return {
    song: Object.freeze({
      songId: `beat_quest_${boss.songId}`,
      displayName: tech.name,
      bgmTrackId: song.bgmTrackId,
      artwork: song.artwork,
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
  return {
    rate: n > 0 ? w / n : 0,
    crit: habit === 'crit' && n > 0 && marv / n >= BEAT_QUEST_CRIT_MARV,
    jc
  };
};
const beatQuestSpeedOf = (sp, lv) => {
  const m = beatQuestMonOf(sp);
  const base = m ? Number(m.baseGuts) || 120 : 120;
  return Math.round(30 + base / 5 + (Number(lv) || 1));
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
    const fx = equip ? beatQuestGearFx(equip.loadout, equip.gear, key) : {};
    const atk = Math.max(1, Math.round(st.atk * (1 + (fx.atk || 0)))),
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
      speed: beatQuestSpeedOf(m.sp, st.lv),
      techs: beatQuestLoadout(m.sp, st.lv, saved).map(t => t.id)
    };
  });
  const kind = boss.kind || 'boss';
  const maxRank = kind === 'minion' ? tier + 1 : kind === 'boss' ? tier + 2 : tier + 2;
  const foeTechs = [...beatQuestTechsOf(boss.sp)].filter(t => t.rank <= maxRank).sort((a, b) => a.rank - b.rank || a.power - b.power).slice(kind === 'minion' ? -3 : -5).map(t => t.id);
  const foe = {
    sp: boss.sp,
    name: boss.name,
    kind,
    hpMax: Math.round(boss.hp * [0, 0.7, 1, 1.35][tier]),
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
const beatQuestTechById = (sp, id) => beatQuestTechsOf(sp).find(t => t.id === id) || null;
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
    const t = beatQuestTechById(m.sp, techId);
    const fx = m.fx || {};
    if (Number.isFinite(m.guts) && t) m.guts = Math.max(0, m.guts - beatQuestTechCost(t));
    const streak = fx.streak && t && m.lastTech === t.id ? Math.min(3, (m.streak || 0) + 1) : 0;
    m.lastTech = t ? t.id : '';
    m.streak = streak;
    const gearMul = (1 + streak * 0.2) * (fx.gamble ? raw >= 0.95 ? 1.6 : 0.5 : 1);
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
      const dmg = Math.round(m.atk * (t ? t.power : 10) * 0.5 * (0.5 + r) * habitMul * gearMul);
      st.foe.hp = Math.max(0, st.foe.hp - dmg);
      st.dealt += dmg;
      const drain = !!(t && t.habit === 'drain' && r >= 0.6);
      if (drain) st.foe.drained = true;
      st.log.push({
        k: 'ally',
        i: now.i,
        tech: t ? t.name : '',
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
    const rg = Math.min(1, r + guardUp);
    const power = Math.round((t ? t.power : 15) * 2.2 * BEAT_QUEST_FOE_HURT * st.foe.atk * [0, 0.8, 1, 1.25][st.tier] * (drained ? 0.75 : 1) * (1 + foeHurt));
    const hurt = Math.round(power * (1 - rg));
    if (target === 'all') {
      const each = Math.round(hurt / 3);
      st.members.forEach(m => {
        if (m.hp > 0) m.hp = Math.max(0, m.hp - each);
      });
    }
    let aim = -1;
    if (target !== 'all') {
      aim = beatQuestFoeAim(st);
      st.members[aim].hp = Math.max(0, st.members[aim].hp - hurt);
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
  if (st.foe.hp <= 0 && !st.killed) st.killed = true;
  if (st.foe.hp <= 0 && !bossFight) st.over = 'win';else if (st.members.every(m => m.hp <= 0)) st.over = 'lose';else {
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
    const sp = pickSp();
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
  const gained = Math.round(st.log.filter(x => x.k === 'ally').length * 12 + (st.over === 'win' ? kind.exp : 0));
  const last = st.run.step >= st.run.foes.length - 1;
  const extra = st.members.reduce((n, m) => n + (m.fx && m.fx.drop || 0), 0);
  const drop = beatQuestDropChoices({
    won: st.over === 'win',
    mimic: st.over === 'win' && st.foe.kind === 'mimic',
    extra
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
  gain: '敵の番の成績 +15%',
  cost: '攻撃 −20%'
}), Object.freeze({
  id: 'gamble_ring',
  slot: 'deco',
  rarity: 'R',
  name: '賭けの指輪',
  fx: {
    gamble: 1
  },
  gain: '成績95%以上でダメージ ×1.6',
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
  cost: '敵の技の傷 +20%'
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
  cost: '敵の技の傷 +30%(呪い)'
})]);
const BEAT_QUEST_GEAR_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_GEAR_BASES.map(b => [b.id, b])));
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
  })
});
const BEAT_QUEST_MATS_KEY = 'mh_beat_quest_mats_v1';
const beatQuestNormalizeMats = raw => ({
  shard: raw && Number.isFinite(raw.shard) ? Math.max(0, Math.min(9999999, Math.floor(raw.shard))) : 0
});
const BEAT_QUEST_PLUS_KEYS = Object.freeze(['atk', 'hp', 'guardUp']);
const beatQuestPlusMul = plus => 1 + BEAT_QUEST_FORGE.stepUp * Math.max(0, Math.min(BEAT_QUEST_FORGE.plusMax, Math.floor(Number(plus) || 0)));
const beatQuestItemFx = it => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
  if (!b) return {};
  const mul = beatQuestPlusMul(it.plus),
    fx = {};
  for (const [k, v] of Object.entries(b.fx)) fx[k] = BEAT_QUEST_PLUS_KEYS.includes(k) && v > 0 ? Math.round(v * mul * 1000) / 1000 : v;
  return fx;
};
const beatQuestCanEnhance = it => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
  return !!b && BEAT_QUEST_PLUS_KEYS.some(k => b.fx[k] > 0);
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
const beatQuestGearFx = (loadout, gear, memberKey) => {
  const slots = loadout && loadout[memberKey] || {};
  const byUid = new Map((gear && gear.items ? gear.items : []).map(it => [it.uid, it]));
  const fx = {};
  for (const s of BEAT_QUEST_GEAR_SLOTS) {
    const it = byUid.get(slots[s.id]);
    const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
    if (!b) continue;
    for (const [k, v] of Object.entries(beatQuestItemFx(it))) fx[k] = ['atk', 'hp', 'drop', 'foeHurt', 'guardUp'].includes(k) ? (fx[k] || 0) + v : v;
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
const beatQuestAutoEquip = (loadout, gear, memberKey) => {
  const items = gear && Array.isArray(gear.items) ? gear.items : [];
  const byUid = new Map(items.map(it => [it.uid, it]));
  const others = new Set(Object.entries(loadout || {}).filter(([k]) => k !== memberKey).flatMap(([, v]) => Object.values(v)));
  const mine = {
    ...(loadout && loadout[memberKey] || {})
  };
  for (const s of BEAT_QUEST_GEAR_SLOTS) {
    const scoreOf = x => beatQuestGearScore(BEAT_QUEST_GEAR_BY_ID[x.base]) + (x.plus || 0);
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
const beatQuestGearPerf = (perf, fx, notes) => {
  if (!fx || !Array.isArray(notes) || !notes.length || !(fx.outer || fx.hold || fx.flick)) return perf;
  const W = BEAT_QUEST_RATE_W;
  let sum = 0;
  for (const n of notes) {
    let v = W[n.j] || 0;
    if (fx.outer) v *= n.lane === 0 || n.lane === 5 ? 2 : n.lane === 2 || n.lane === 3 ? 0 : 1;
    if (fx.hold) v *= n.type === 'HOLD' ? 2 : n.type === 'TAP' ? 0.5 : 1;
    if (fx.flick) v *= n.type === 'FLICK' ? 2 : 0.8;
    sum += v;
  }
  return {
    ...perf,
    rate: Math.max(0, Math.min(1.5, sum / notes.length))
  };
};
const beatQuestDropChoices = ({
  won = true,
  mimic = false,
  extra = 0
} = {}, rnd = Math.random) => {
  const n = 3 + Math.max(0, Math.min(2, Math.floor(Number(extra) || 0)));
  const boost = mimic ? 3 : won ? 1.8 : 1;
  const weights = BEAT_QUEST_RARITIES.map(r => r.id !== 'N' ? r.weight * boost : r.weight);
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
@keyframes mhqbOrb{0%{opacity:1;transform:translate(0,-140px) scale(.6)}100%{opacity:1;transform:translate(0,0) scale(1.2)}}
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
.mhqs .foe .hp{position:absolute;left:10%;right:6%;bottom:-18px}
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
const beatQuestCarrySong = audio => {
  beatQuestCarryStop();
  if (!audio || typeof audio.stop !== 'function') return false;
  BEAT_QUEST_CARRY.audio = audio;
  BEAT_QUEST_CARRY.count = (BEAT_QUEST_CARRY.count || 0) + 1;
  BEAT_QUEST_CARRY.timer = setTimeout(beatQuestCarryStop, 30000);
  return true;
};
const BEAT_QUEST_SCENE_MS = 2400;
const BEAT_QUEST_SCENE_SEEN = {
  key: ''
};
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
  const mon = beatQuestMonOf(m.sp);
  const src = mon ? mon.imgUrl || '' : '';
  if (m.colors && m.colors.length && typeof DyedMonsterImage === 'function' && src) return React.createElement("span", {
    className: className
  }, React.createElement(DyedMonsterImage, {
    baseId: m.sp,
    src: src,
    masuColors: m.colors,
    alt: "",
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  }));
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
        numRef.current.textContent = last.v === 0 && last.k !== 'heal' ? u > 0 ? 'ノーダメージ' : '' : `${last.k === 'heal' ? '+' : last.k === 'foe' ? '−' : ''}${Math.round(last.v * u).toLocaleString()}`;
      }
      if (t < BEAT_QUEST_SCENE_MS) raf = requestAnimationFrame(step);else finish();
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      timers.current.forEach(clearTimeout);
    };
  }, []);
  const jc = last.jc || {};
  const total = Object.values(jc).reduce((n, v) => n + v, 0) || 1;
  const orbs = [];
  for (const [k, v] of Object.entries(jc)) {
    const n = Math.round(v / total * 18);
    for (let q = 0; q < n && orbs.length < 18; q++) orbs.push(BEAT_QUEST_JUDGE_COLOR[k] || '#fff');
  }
  const ally = last.k === 'ally' || last.k === 'heal';
  const who = ally ? b.members[last.i] : null;
  const pct = (v, max) => `${Math.max(0, Math.min(100, v / max * 100))}%`;
  const foeAfter = b.foe.hp,
    foeBefore = last.k === 'ally' ? Math.min(b.foe.hpMax, b.foe.hp + last.v) : b.foe.hp;
  const fxName = last.k === 'heal' ? 'leaf-green' : last.k === 'foe' ? last.target === 'all' ? 'flame-swirl' : 'thunder-ball' : BEAT_QUEST_SCENE_FX[last.habit] || 'toon-star';
  const hitFx = last.k === 'ally' ? BEAT_QUEST_SCENE_HIT_FX[last.habit] || 'spark-rise' : 'smoke-dark';
  const motion = last.k === 'foe' ? 'lunge' : last.k === 'heal' ? 'pray' : {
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
  }, React.createElement("em", null, label), React.createElement("small", null, last.k === 'foe' ? `${last.rate}% 防いだ` : `成績 ${last.rate}%`, last.crit ? '・会心' : '')), React.createElement("div", {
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
  }) : null, ally ? React.createElement("div", {
    className: "orbs"
  }, orbs.map((c, k) => React.createElement("i", {
    key: k,
    style: {
      '--c': c,
      '--x': `${k % 6 * 16 + 10}%`,
      animationDelay: `${k % 9 * 35}ms`
    }
  }))) : null, React.createElement("img", {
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
    }, React.createElement("img", {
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
const BeatQuestTurnFx = ({
  quest
}) => {
  if (!quest || !quest.turn || !quest.label) return null;
  const foe = !!quest.foe;
  return React.createElement("div", {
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
  }, quest.label));
};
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
  }, React.createElement("img", {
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
  }, React.createElement("small", null, "この枠の装備はまだ無い。遠征の落とし物で手に入る")), React.createElement("p", {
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
  }, React.createElement("b", null, tab === 'boss' ? `${boss.name}へのダメージ` : '深層の最深到達階'), React.createElement("small", null, tab === 'boss' ? `4ラウンドの合計・自己ベスト ${(st.best && st.best.best ? st.best.best : 0).toLocaleString()}` : '装備とマスモンを育てて潜る')), rows === undefined ? React.createElement("p", {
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
const BeatQuestTechSheet = ({
  party,
  onClose
}) => {
  const [slot, setSlot] = React.useState(0);
  const m = party.members[slot] || party.members[0];
  const lv = beatQuestLevelOf(m.exp).lv;
  const key = beatQuestMemberKey(m);
  const on = beatQuestLoadout(m.sp, lv, party.techs && party.techs[key]).map(t => t.id);
  const all = [...beatQuestTechsOf(m.sp)].sort((a, b) => a.rank - b.rank || a.power - b.power);
  const toggle = t => {
    if (on.includes(t.id)) {
      if (on.length > 1) void beatQuestSetTechs(key, on.filter(x => x !== t.id));
      return;
    }
    if (on.length < BEAT_QUEST_TECH_MAX) void beatQuestSetTechs(key, [...on, t.id]);
  };
  return React.createElement(ModalSheet, {
    title: "技の付け替え",
    onClose: onClose
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS), React.createElement("div", {
    "data-beat-quest-tech-sheet": true,
    className: "mhqb-tsheet"
  }, React.createElement("div", {
    className: "who"
  }, party.members.map((x, i) => React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => setSlot(i)
  }, React.createElement("img", {
    src: beatQuestFaceSrc(x.sp),
    alt: "",
    draggable: false
  }), React.createElement("b", null, x.name || beatQuestMonName(x.sp))))), React.createElement("p", {
    className: "cnt"
  }, "付けた技 ", on.length, " / ", BEAT_QUEST_TECH_MAX, React.createElement("small", null, on.length >= BEAT_QUEST_TECH_MAX ? '外してから付ける' : '')), React.createElement("div", {
    className: "mhqb-techs"
  }, all.map(t => {
    const need = BEAT_QUEST_RANK_LV[t.rank] || 99,
      learned = lv >= need,
      sel = on.includes(t.id);
    return React.createElement("button", {
      key: t.id,
      type: "button",
      className: "mhqb-tech",
      "aria-pressed": sel,
      disabled: !learned,
      onClick: () => toggle(t)
    }, React.createElement("b", null, React.createElement("em", null, t.name), React.createElement("i", null, '★'.repeat(beatQuestTechStars(t)))), React.createElement("small", null, learned ? React.createElement(React.Fragment, null, "威力 ", t.power, "・", BEAT_QUEST_HABIT_NAME[t.habit] || '', React.createElement("span", {
      className: "cost"
    }, React.createElement("i", null, "・"), "ガッツ ", beatQuestTechCost(t))) : `Lv.${need} で覚える`));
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
  const kind = BEAT_QUEST_RUN_KINDS[b.foe.kind || 'boss'] || BEAT_QUEST_RUN_KINDS.boss;
  const now = beatQuestTurnNow(b);
  const [pick, setPick] = React.useState(0);
  const mem0 = now && now.who === 'ally' ? b.members[now.i] : null;
  const gutsOf = m => Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
  const canUse = (m, t) => !!t && beatQuestTechCost(t) <= gutsOf(m);
  React.useEffect(() => {
    const list = mem0 ? mem0.techs.map(id => beatQuestTechById(mem0.sp, id)).filter(Boolean) : [];
    const k = list.findIndex(t => canUse(mem0, t));
    setPick(k >= 0 ? k : -1);
  }, [now && now.who, now && now.i, b.round, b.log.length]);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const diffId = BEAT_QUEST_TIER_DIFF[b.tier] || 'HARD';
  const difficulty = typeof RHYTHM_DIFFICULTIES !== 'undefined' ? RHYTHM_DIFFICULTIES.find(d => d.id === diffId) : null;
  const play = (tech, foe) => {
    const ts = beatQuestTechSong(tech, boss, b.tier, foe, diffId, !!(foe && b.foe.drained));
    if (!ts || !difficulty) return;
    const who = foe ? b.foe : b.members[now.i];
    const label = foe ? `${b.foe.name}の「${tech.name}」 叩いて防ぐ` : `${who.name || beatQuestMonName(who.sp)}の「${tech.name}」 叩いて攻撃`;
    onPlay(ts.song, difficulty, {
      damageScale: 1,
      quest: {
        turn: true,
        atMs: ts.atMs,
        techId: foe ? null : tech.id,
        label,
        foe: !!foe,
        face: beatQuestFaceSrc(who.sp)
      }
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
  const techs = mem ? mem.techs.map(id => beatQuestTechById(mem.sp, id)).filter(Boolean) : [];
  const foeTech = now && now.who === 'foe' ? beatQuestFoeTechNow(b) : null;
  const aim = foeTech && beatQuestTechTarget(foeTech) === 'one' ? beatQuestFoeAim(b) : -1;
  const nameOf = m => m.name || beatQuestMonName(m.sp);
  const orderIcons = (b.over ? [] : b.queue).map((q, k) => q.who === 'foe' ? React.createElement("img", {
    key: `f${k}`,
    className: `foe${k === 0 ? ' now' : ''}`,
    src: beatQuestFaceSrc(b.foe.sp),
    alt: ""
  }) : React.createElement("img", {
    key: `a${k}`,
    className: k === 0 ? 'now' : '',
    src: beatQuestFaceSrc(b.members[q.i].sp),
    alt: ""
  }));
  const sceneKey = beatQuestSceneKey(b);
  const sceneLog = b.log.length ? b.log[b.log.length - 1] : null;
  const sceneWant = !!(sceneLog && sceneLog.k !== 'rest' && BEAT_QUEST_SCENE_SEEN.key !== sceneKey);
  const [scene, setScene] = React.useState(sceneWant);
  React.useEffect(() => {
    if (sceneWant) setScene(true);
  }, [sceneKey]);
  const sceneDone = () => {
    BEAT_QUEST_SCENE_SEEN.key = sceneKey;
    setScene(false);
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest": true,
    "data-beat-quest-battle": true,
    className: "mhbq"
  }, React.createElement("style", null, BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS), React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: back,
    backLabel: "ダンジョンへ",
    compact: true
  })), React.createElement("div", {
    className: "mhbq-body overflow-y-auto"
  }, run ? React.createElement("div", {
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
  })) : null, React.createElement("div", {
    "data-beat-quest-foe": true,
    className: "mhqb-foe"
  }, React.createElement("img", {
    key: `art${b.log.length}`,
    className: `art${last && last.k === 'ally' ? ' hit' : ''}${b.killed ? ' down' : ''}`,
    src: beatQuestMonImg(b.foe.sp),
    alt: "",
    draggable: false
  }), React.createElement(BeatQuestAllyAct, {
    key: `act${b.log.length}`,
    log: last,
    sp: last && last.k === 'ally' ? b.members[last.i].sp : ''
  }), React.createElement("div", {
    className: "tag"
  }, React.createElement("b", null, b.foe.name), React.createElement("small", {
    className: `k-${b.foe.kind || 'boss'}`
  }, kind.label, "・ラウンド ", b.round, (b.foe.kind || 'boss') === 'boss' ? `/${BEAT_QUEST_BOSS_ROUNDS}` : '', b.killed ? '・撃破・追い打ち' : ''), React.createElement("div", {
    className: "mhqb-hp"
  }, React.createElement("i", {
    style: {
      width: `${b.foe.hp / b.foe.hpMax * 100}%`,
      background: '#ef4444'
    }
  })), React.createElement("div", {
    className: "mhqb-num"
  }, b.foe.hp.toLocaleString(), " / ", b.foe.hpMax.toLocaleString()))), orderIcons.length ? React.createElement("div", {
    "data-beat-quest-order": true,
    className: "mhqb-order"
  }, React.createElement("small", null, "番の順"), orderIcons) : null, React.createElement("div", {
    className: "mhqb-party",
    style: {
      position: 'relative'
    }
  }, React.createElement(BeatQuestFoeAct, {
    key: `fact${b.log.length}`,
    log: last,
    aim: last && last.k === 'foe' ? last.aim : -1
  }), b.members.map((m, i) => React.createElement("div", {
    key: `${i}-${b.log.length}`,
    className: `mhqb-mem${now && now.who === 'ally' && now.i === i ? ' now' : ''}${m.hp <= 0 ? ' down' : ''}${last && last.k === 'foe' && last.v > 0 && (last.target === 'all' || last.aim === i) ? ' hurt' : ''}`
  }, m.colors && typeof BeatQuestMemberArt === 'function' ? React.createElement(BeatQuestMemberArt, {
    m: m,
    color: "#3b3566"
  }) : React.createElement("img", {
    src: beatQuestFaceSrc(m.sp),
    alt: "",
    draggable: false
  }), React.createElement("b", null, nameOf(m)), React.createElement("div", {
    className: "mhqb-hp"
  }, React.createElement("i", {
    style: {
      width: `${m.hp / m.hpMax * 100}%`,
      background: '#34d399'
    }
  })), React.createElement("span", {
    className: "mhqb-num"
  }, m.hp, " / ", m.hpMax), React.createElement("div", {
    className: "mhqb-gut",
    "aria-label": `ガッツ ${gutsOf(m)}`
  }, React.createElement("i", {
    style: {
      width: `${gutsOf(m)}%`
    }
  }))))), last ? React.createElement("p", {
    "data-beat-quest-log": true,
    className: `mhqb-log ${last.k}`
  }, last.k === 'rest' ? `${nameOf(b.members[last.i])}はガッツをためた(+${last.v})` : last.k === 'heal' ? `「${last.tech}」 成績 ${last.rate}% → 全員の体力 +${last.v}` : last.k === 'ally' ? `${last.crit ? '会心! ' : ''}「${last.tech}」 成績 ${last.rate}% → ${last.v.toLocaleString()} ダメージ${last.drain ? '・敵を弱らせた' : ''}${last.streak ? `・連打 ${last.streak}` : ''}` : `${last.drained ? '弱った' : ''}「${last.tech}」を ${last.rate}% 防いだ → 傷 ${last.v}`) : null), React.createElement("div", {
    className: "mhqb-panel"
  }, b.over && run && Array.isArray(run.drop) && run.drop.length && !run.dropTaken ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.over === 'win' ? `${b.foe.name} 撃破!${b.foe.kind === 'mimic' ? ' 宝箱だった' : ''}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ラウンド)` : `パーティが倒れた(${run.step + 1}戦目)`), React.createElement("p", {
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
  }, b.over === 'win' ? `${b.foe.name} 撃破! 遠征成功` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ラウンド)` : `パーティが倒れた(${run ? run.step + 1 : 1}戦目)`), React.createElement("p", {
    className: "mhqb-num"
  }, run && run.dropTaken && BEAT_QUEST_GEAR_BY_ID[run.dropTaken] ? `${BEAT_QUEST_GEAR_BY_ID[run.dropTaken].name}を手に入れた・` : '', "ボスへのダメージ ", (st.last ? st.last.dealt : b.dealt).toLocaleString(), st.last && st.last.newBest ? '(今週の最大を更新)' : '', "・経験値 +", st.last ? st.last.exp : 0), React.createElement(PlateButton, {
    "data-beat-quest-close": true,
    onClick: () => {
      beatQuestCarryStop();
      void beatQuestTurnClose();
    }
  }, "戻る")) : mem ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "head"
  }, React.createElement("h3", null, nameOf(mem), "の番"), React.createElement("small", null, "ガッツ ", gutsOf(mem))), React.createElement("div", {
    "data-beat-quest-techs": true,
    className: "mhqb-techs"
  }, techs.map((t, k) => React.createElement("button", {
    key: t.id,
    type: "button",
    className: "mhqb-tech",
    "aria-pressed": pick === k,
    disabled: !canUse(mem, t),
    onClick: () => setPick(k)
  }, React.createElement("b", null, React.createElement("em", null, t.name), React.createElement("i", null, '★'.repeat(beatQuestTechStars(t)))), React.createElement("small", null, "威力 ", t.power, "・", BEAT_QUEST_HABIT_NAME[t.habit] || '', React.createElement("span", {
    className: "cost"
  }, React.createElement("i", null, "・"), "ガッツ ", beatQuestTechCost(t)))))), React.createElement("div", {
    className: "mhqb-acts"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-rest": true,
    onClick: () => {
      void beatQuestTurnRest();
    }
  }, "ためる"), React.createElement(PlateButton, {
    "data-beat-quest-attack": true,
    disabled: !techs[pick] || !canUse(mem, techs[pick]),
    onClick: () => play(techs[pick], false)
  }, "この技で攻撃 ▶"))) : foeTech ? React.createElement(React.Fragment, null, React.createElement("h3", null, b.foe.name, "の「", foeTech.name, "」"), React.createElement("p", {
    className: "warn"
  }, aim >= 0 ? `${nameOf(b.members[aim])}に大きく` : '全員に少しずつ', "・叩いた成績で防ぐ", b.foe.drained ? '(弱って短い)' : ''), React.createElement(PlateButton, {
    "data-beat-quest-guard": true,
    onClick: () => play(foeTech, true)
  }, "防ぐ ▶")) : null), scene && sceneLog ? React.createElement(BeatQuestScene, {
    key: sceneKey,
    b: b,
    onDone: sceneDone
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
  className = '',
  style
}) => {
  const look = BEAT_QUEST_GEAR_LOOKS[baseId] || ['pouch', 'stone', 'white'];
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
.mhqg-warn{margin:0;font-size:11px;color:#fca5a5;text-align:center;white-space:nowrap;flex:none}
@media (max-width:340px){.mhqg-rate b{font-size:20px}}
@media (max-width:340px){.mhqg-grid.g5{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (max-width:340px){.mhqg{--g:10px}.mhqg-who button{min-height:48px;font-size:11px;padding:0 6px;gap:4px}.mhqg-who img{width:30px;height:30px}.mhqg-stats b{font-size:16px;line-height:20px}.mhqg-slots p{font-size:10px;letter-spacing:-.5px}.mhqg-d .top .mhqg-tile{width:60px}}
`;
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
const BQG_NUM_FX = Object.freeze([['atk', '攻撃'], ['hp', '体力'], ['guardUp', '防ぎ']]);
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
  }, "+", it.plus) : null, it.lock ? BQG_LOCK : null, isNew ? React.createElement("i", {
    className: "dot"
  }) : null, chk ? React.createElement("i", {
    className: "chk"
  }, "✓") : null);
};
const bqgStatsOf = (m, fx) => {
  const s = beatQuestMemberStats(m);
  return {
    lv: s.lv,
    atk: Math.max(1, Math.round(s.atk * (1 + (fx.atk || 0)))),
    hp: Math.max(1, Math.round(s.hp * (1 + (fx.hp || 0)))),
    speed: beatQuestSpeedOf(m.sp, s.lv),
    guard: bqgPct(fx.guardUp)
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
  free: false,
  fresh: false,
  open: false
});
const bqgFilterCount = f => (f.rar.length ? 1 : 0) + (f.free ? 1 : 0) + (f.fresh ? 1 : 0) + (f.open ? 1 : 0);
const bqgFilterHit = (f, it, worn, seen) => (!f.rar.length || f.rar.includes(BEAT_QUEST_GEAR_BY_ID[it.base].rarity)) && (!f.free || !worn.has(it.uid)) && (!f.fresh || !seen.has(it.uid)) && (!f.open || !it.lock);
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
  }, React.createElement("style", null, BEAT_QUEST_GEAR_CSS), React.createElement("div", {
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
  }, r.name))), React.createElement("h4", null, "そのほか"), React.createElement("div", {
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
  }, React.createElement("style", null, BEAT_QUEST_GEAR_CSS), React.createElement("div", {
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
  if (sort === 'rarity') list.sort((x, y) => BEAT_QUEST_RARITY_RANK[y.b.rarity] - BEAT_QUEST_RARITY_RANK[x.b.rarity] || y.i - x.i);else if (sort === 'power') list.sort((x, y) => beatQuestGearScore(y.b) - beatQuestGearScore(x.b) || y.i - x.i);else list.sort((x, y) => y.i - x.i);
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
  }, React.createElement("style", null, BEAT_QUEST_GEAR_CSS), React.createElement("div", {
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
  }, React.createElement("b", null, b.name), React.createElement("span", null, r.name, "・", slot ? slot.name : '', it.plus ? `・+${it.plus}` : ''), React.createElement("span", null, owner ? `${owner.name || beatQuestMonName(owner.sp)}が装備中` : '誰も付けていない')), React.createElement("div", {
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
  const rows = BQG_NUM_FX.filter(([k]) => b.fx[k] > 0);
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
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "forge",
    className: `mhqg r${b.rarity}`
  }, React.createElement("style", null, BEAT_QUEST_GEAR_CSS), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "鍛冶場",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true,
    right: React.createElement("span", {
      className: "mhqg-mat",
      "data-beat-quest-gear-shard": true
    }, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString()))
  })), React.createElement("div", {
    className: "mhqg-forge"
  }, React.createElement("div", {
    className: "mhqg-stage",
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, b.name), React.createElement("span", null, r.name)), React.createElement(BeatQuestGearIcon, {
    baseId: b.id,
    className: result === 'ok' ? 'pop' : '',
    key: flash ? flash.n : 0
  }), result ? React.createElement("i", {
    className: `res ${result}`,
    "data-beat-quest-gear-result": result
  }, result === 'ok' ? '成功' : '失敗') : null), React.createElement("div", {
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
  }, React.createElement("div", null, BQG_SHARD, React.createElement("span", null, "かけら", React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: lack ? 'down' : ''
  }, st.mats.shard.toLocaleString()), " / ", cost)))) : null, can && !max && lack ? React.createElement("p", {
    className: "mhqg-warn"
  }, "かけらが ", cost - st.mats.shard, " 足りない(装備を分解するともらえる)") : null), React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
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
  }, "鍛える")));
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
  const party = st.party,
    m = party.members[slot] || party.members[0],
    key = beatQuestMemberKey(m);
  const mine = st.loadout && st.loadout[key] || {};
  const byUid = new Map(st.gear.items.map(it => [it.uid, it]));
  const fx = beatQuestGearFx(st.loadout, st.gear, key),
    stats = bqgStatsOf(m, fx);
  const seen = new Set(st.ui.seen);
  const ownerSp = uid => {
    const k = Object.keys(st.loadout || {}).find(x => Object.values(st.loadout[x]).includes(uid));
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
    void beatQuestEquip(key, pick, uid);
    if (uid) void beatQuestUiPatch({
      seen: [uid]
    });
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
  }, React.createElement("img", {
    src: beatQuestFaceSrc(x.sp),
    alt: "",
    draggable: false
  }), React.createElement("span", null, x.name || beatQuestMonName(x.sp), React.createElement("small", {
    className: "num"
  }, "Lv.", beatQuestLevelOf(x.exp).lv)))));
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
  if (view === 'codex') return React.createElement(BeatQuestGearCodex, {
    st: st,
    onBack: () => setView('inv')
  });
  if (view === 'inv') {
    const newIn = id => st.gear.items.filter(it => !seen.has(it.uid) && (id === 'all' || BEAT_QUEST_GEAR_BY_ID[it.base].slot === id)).length;
    const cntIn = id => st.gear.items.filter(it => id === 'all' || BEAT_QUEST_GEAR_BY_ID[it.base].slot === id).length;
    const worn = new Set(Object.values(st.loadout || {}).flatMap(v => Object.values(v)));
    const inTab = it => tab === 'all' || BEAT_QUEST_GEAR_BY_ID[it.base].slot === tab;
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
    }, React.createElement("style", null, BEAT_QUEST_GEAR_CSS), React.createElement("div", {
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
    }, ...BEAT_QUEST_GEAR_SLOTS].map(g => {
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
    }, filter.rar.length ? React.createElement(ChipButton, {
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
      cmp: salv || mine[BEAT_QUEST_GEAR_BY_ID[it.base].slot] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[BEAT_QUEST_GEAR_BY_ID[it.base].slot])),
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
    }, fCount ? '当てはまる装備が無い' : 'まだ無い。遠征の落とし物で手に入る')), salv ? React.createElement("div", {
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
  const pickSlotDef = BEAT_QUEST_GEAR_SLOTS.find(g => g.id === pick);
  const pickItems = pick ? bqgSorted(st.gear.items.filter(it => BEAT_QUEST_GEAR_BY_ID[it.base].slot === pick), 'power') : [];
  const pickCur = pick ? curBaseOf(pick) : null;
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[m.sp] : null;
  const dnum = (v, unit = '') => diff && v ? React.createElement("em", {
    className: `num ${v > 0 ? 'up' : 'down'}`
  }, v > 0 ? '▲' : '▼', Math.abs(v), unit) : React.createElement("em", null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "loadout",
    className: "mhqg"
  }, React.createElement("style", null, BEAT_QUEST_GEAR_CSS), React.createElement("div", {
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
    className: `mhqg-hero${pick ? ' short' : ''}`,
    "data-beat-quest-gear-hero": true
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/forest_night.jpg",
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "mon"
  }, m.colors && m.colors.length && mon && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
    baseId: m.sp,
    src: mon.imgUrl,
    masuColors: m.colors,
    alt: "",
    draggable: false,
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain'
    }
  }) : React.createElement("img", {
    src: beatQuestStandSrc(m.sp),
    alt: "",
    draggable: false
  })), React.createElement("p", {
    className: "type"
  }, (BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el] || {}).label || '', React.createElement("b", {
    className: "num"
  }, "Lv.", stats.lv))), React.createElement("div", {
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
    className: "mhqg-slots",
    "data-beat-quest-gear-slots": true
  }, BEAT_QUEST_GEAR_SLOTS.map(g => {
    const it = byUid.get(mine[g.id]);
    const b = it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
    return React.createElement("figure", {
      key: g.id,
      className: b ? `r${b.rarity}` : ''
    }, React.createElement("figcaption", null, g.name), it ? React.createElement(BeatQuestGearTile, {
      "data-beat-quest-gear-slot": g.id,
      it: it,
      on: pick === g.id,
      onClick: () => pickSlot(g.id)
    }) : React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-slot": g.id,
      className: "mhqg-tile empty",
      "aria-pressed": pick === g.id,
      "aria-label": `${g.name}を選ぶ`,
      onClick: () => pickSlot(g.id)
    }), React.createElement("p", null, b ? b.name : 'なし'));
  })), pick && pickSlotDef ? React.createElement("div", {
    className: "mhqg-pick",
    "data-beat-quest-gear-pick": pick
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, pickSlotDef.name, "を選ぶ"), mine[pick] ? React.createElement(ChipButton, {
    "data-beat-quest-gear-off": true,
    onClick: () => equip(null)
  }, "外す") : null, React.createElement(ChipButton, {
    onClick: () => {
      setPick('');
      setDiff(null);
    }
  }, "たたむ")), React.createElement("div", {
    className: `mhqg-now${pickCur ? ` r${pickCur.rarity}` : ''}`
  }, React.createElement("b", null, pickCur ? pickCur.name : 'なし'), React.createElement("span", null, pickCur ? pickCur.gain : '—'), React.createElement("span", {
    className: "cost"
  }, pickCur && pickCur.cost ? pickCur.cost : '')), pickItems.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, pickItems.map(it => React.createElement(BeatQuestGearTile, {
    key: it.uid,
    "data-beat-quest-gear-item": it.base,
    it: it,
    on: mine[pick] === it.uid,
    owner: ownerSp(it.uid) === m.sp && mine[pick] === it.uid ? '' : ownerSp(it.uid),
    cmp: mine[pick] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[pick])),
    isNew: !seen.has(it.uid),
    onClick: () => equip(it.uid)
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "この枠の装備はまだ無い。遠征の落とし物で手に入る")) : React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-gear-auto": true,
    disabled: !st.gear.items.length,
    onClick: () => {
      before.current = {
        key,
        stats
      };
      void beatQuestEquipAuto(key);
    }
  }, "おすすめで付ける")), detailNode);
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
