const rhythmDungeonShortOfHead = (() => {
  let map = null;
  return () => {
    if (map) return map;
    map = new Map();
    const groups = typeof RHYTHM_SONG_VERSION_GROUPS !== 'undefined' && Array.isArray(RHYTHM_SONG_VERSION_GROUPS) ? RHYTHM_SONG_VERSION_GROUPS : [];
    for (const group of groups) {
      if (!Array.isArray(group) || group.length < 2 || !Array.isArray(group[0])) continue;
      const short = group.slice(1).find(row => Array.isArray(row) && /short/i.test(String(row[1] || '')));
      if (short) map.set(String(group[0][0]), String(short[0]));
    }
    return map;
  };
})();
const rhythmDungeonDropLongOriginals = out => {
  if (!Array.isArray(out) || !out.length) return out;
  const shortOf = rhythmDungeonShortOfHead();
  const have = new Set(out.map(p => `${p.songId}|${p.diffId}`));
  let w = 0;
  for (let r = 0; r < out.length; r++) {
    const p = out[r];
    const short = shortOf.get(p.songId);
    if (short && have.has(`${short}|${p.diffId}`)) continue;
    out[w++] = p;
  }
  out.length = w;
  return out;
};
const rhythmDungeonFloorScoreParts = (state, result) => {
  const parts = [];
  if (!state) return parts;
  const boons = state.boons;
  const maxCombo = Number(result && result.maxCombo) || 0;
  if (rhythmDungeonBoonCount(boons, 'x2') > 0) parts.push({
    id: 'x2',
    label: '点数 ×2',
    rate: 2
  });
  const comboN = rhythmDungeonBoonCount(boons, 'combo');
  const comboSteps = Math.floor(maxCombo / 100);
  if (comboN > 0 && comboSteps > 0) parts.push({
    id: 'combo',
    label: `コンボ倍率(${comboSteps * 100}コンボ)`,
    rate: 1 + 0.05 * comboSteps * comboN
  });
  if (rhythmDungeonRoomCurses(state) > 0 && rhythmDungeonBoonCount(boons, 'cursebreak') > 0) parts.push({
    id: 'cursebreak',
    label: '呪い返し',
    rate: 1.5
  });
  if (state.v2) {
    const g = rhythmDungeonGearStats(state);
    const gearRate = 1 + g.score / 100 + g.claw / 100 * Math.floor(maxCombo / 50);
    if (gearRate !== 1) parts.push({
      id: 'gear',
      label: '装備',
      rate: gearRate
    });
    if (g.crown > 0 && rhythmDungeonRunBoss(state)) parts.push({
      id: 'crown',
      label: '王の冠(ボスの階)',
      rate: 1.5
    });
    const endLife = Number(result && result.dungeonEndLife);
    if (rhythmDungeonBoonCount(boons, 'backwater') > 0 && result && result.cleared !== false && Number.isFinite(endLife) && endLife > 0 && endLife < RHYTHM_DUNGEON_LIFE * 0.3) parts.push({
      id: 'backwater',
      label: '背水',
      rate: 1.3
    });
    const share = result && Number.isFinite(Number(result.dungeonBuddyShare)) ? Math.max(0, Math.min(1, Number(result.dungeonBuddyShare))) : 0;
    if (share > 0) parts.push({
      id: 'buddy',
      label: '助手が叩いたぶん',
      rate: 1 - share / 2
    });
  }
  return parts;
};
const rhythmDungeonResultInfo = (run, result, endless = false) => {
  if (!run || !result) return null;
  const raw = Math.max(0, Math.floor(Number(result.score) || 0));
  const total = rhythmDungeonFloorScore(run, result);
  const parts = rhythmDungeonFloorScoreParts(run, result);
  const maxLife = Math.max(1, Number(run.maxLife) || RHYTHM_DUNGEON_LIFE);
  const endLife = Number.isFinite(Number(result.dungeonEndLife)) ? Number(result.dungeonEndLife) : result.cleared === false ? 0 : RHYTHM_DUNGEON_LIFE;
  const lifeAtEnd = Math.round(Math.max(0, Math.min(RHYTHM_DUNGEON_LIFE, endLife)) * maxLife / RHYTHM_DUNGEON_LIFE);
  let after = null;
  try {
    after = rhythmDungeonAfterFloor({
      ...run,
      ended: false
    }, result, endLife, null, () => 0.999).state;
  } catch (_) {
    after = null;
  }
  const cleared = !!(after && !after.down) && result.cleared !== false && endLife > 0;
  const lifeNext = after && cleared ? Math.max(0, Number(after.life) || 0) : 0;
  const noHeal = !!(run.room && Array.isArray(run.room.curses) && run.room.curses.includes('noheal'));
  const full = cleared && !noHeal && rhythmDungeonBoonCount(run.boons, 'perfect') > 0 && result.fullCombo === true;
  return {
    raw,
    total,
    parts,
    floor: Number(run.floor) || 1,
    endless: !!endless,
    boss: rhythmDungeonRunBoss(run),
    cleared,
    maxLife,
    lifeAtEnd,
    lifeNext,
    heal: cleared ? Math.max(0, lifeNext - lifeAtEnd) : 0,
    full,
    noHeal,
    slain: !!(run.v2 && rhythmDungeonRunBoss(run) && Number(result.score) >= RHYTHM_DUNGEON_GUARD_HP)
  };
};
const rhythmDungeonRateText = rate => `×${(Math.round(Number(rate) * 100) / 100).toFixed(2).replace(/0$/, '').replace(/\.0$/, '')}`;
const rhythmDungeonGainReasons = (dg, run, judgment, chainDone = false) => {
  const out = [];
  if (!dg || !run) return out;
  if (dg.marvHeal > 0 && judgment === 'MARVELOUS' && run.dgMarv > 0 && run.dgMarv % 10 === 0) out.push({
    id: 'marvheal',
    label: '癒やしの MARVELOUS'
  });
  if (dg.drain > 0 && judgment && judgment !== 'BAD' && judgment !== 'MISS' && run.dgStreak > 0 && run.dgStreak % 50 === 0) out.push({
    id: 'drain',
    label: '吸い取り'
  });
  if (chainDone && dg.chainHeal > 0) out.push({
    id: 'chainheal',
    label: 'なぞり回復'
  });
  return out;
};
const rhythmDungeonBareOn = (dungeon, {
  assist = false,
  buddyLane = null,
  chartCurses = ''
} = {}) => {
  if (!dungeon || dungeon.quest) return '';
  if (assist) return 'assist';
  if (buddyLane !== null && buddyLane !== undefined) return 'buddy';
  if (String(chartCurses || '').split(',').includes('onehand')) return 'onehand';
  return 'on';
};
const rhythmDungeonBareStart = () => ({
  counts: Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => [id, 0])),
  combo: 0,
  maxCombo: 0,
  life: typeof RHYTHM_LIFE_MAX === 'number' ? RHYTHM_LIFE_MAX : 1000,
  depleted: false,
  lockedScore: 0,
  tickPtsLess: 0,
  tickMissMore: 0,
  conv: 0,
  nodeConv: 0
});
const rhythmDungeonBareBad = j => j === 'BAD' || j === 'MISS';
const rhythmDungeonBareTickPts = (j, node) => {
  if (rhythmDungeonBareBad(j)) return 0;
  if (!node) return 1;
  const rate = RHYTHM_JUDGMENTS.find(item => item.id === j)?.scoreRate;
  return Number.isFinite(rate) ? rate : 1;
};
const rhythmDungeonBareRest = (bare, rest, main, raw, node = false) => {
  if (!bare || !(rest > 0) || !raw || raw === main) return;
  bare.tickPtsLess += rest * (rhythmDungeonBareTickPts(main, node) - rhythmDungeonBareTickPts(raw, node));
  if (!rhythmDungeonBareBad(main) && rhythmDungeonBareBad(raw)) {
    bare.tickMissMore += rest;
    bare.conv += rest;
  }
  if (node) bare.nodeConv += rest;
};
const rhythmDungeonBareTicks = (bare, ok, drop, keep = false) => {
  if (!bare) return;
  const c = bare.conv;
  bare.conv = 0;
  const o = ok - c,
    d = drop + c;
  if (d > 0 && !(bare.combo > 0 && keep)) bare.combo = 0;
  if (o > 0) {
    bare.combo += o;
    bare.maxCombo = Math.max(bare.maxCombo, bare.combo);
  }
};
const rhythmDungeonBareJudge = (bare, raw, {
  abilities = null,
  songTimeMs = 0,
  scoreNow = () => 0
} = {}) => {
  if (!bare || !raw) return;
  let j = raw;
  if (typeof rhythmHisshiUpgrades === 'function' && rhythmHisshiUpgrades(abilities, j, songTimeMs)) j = 'MARVELOUS';
  let next = rhythmComboAfter(bare.combo, j);
  if (next === 0 && bare.combo > 0 && typeof rhythmItazuraKeepsCombo === 'function' && rhythmItazuraKeepsCombo(abilities, j, songTimeMs)) next = bare.combo;
  bare.combo = next;
  bare.maxCombo = Math.max(bare.maxCombo, next);
  if (Object.prototype.hasOwnProperty.call(bare.counts, j)) bare.counts[j]++;
  if (!bare.depleted) {
    bare.life = typeof rhythmLifeAfterWithMonsterAbilities === 'function' ? rhythmLifeAfterWithMonsterAbilities(bare.life, j, abilities, songTimeMs) : bare.life;
    if (!(bare.life > 0)) {
      bare.life = 0;
      bare.depleted = true;
      bare.lockedScore = Math.max(0, Math.floor(Number(scoreNow()) || 0));
    }
  }
};
const rhythmDungeonBareScore = (bare, o) => {
  if (!bare || !o) return 0;
  const base = {
    judgments: bare.counts,
    maxCombo: bare.maxCombo,
    totalNotes: o.totalNotes,
    maxScore: o.maxScore
  };
  if (o.tickRules) return Math.floor(rhythmCalculateScoreTicks({
    ...base,
    tickJust: (Number(o.tickJust) || 0) - (Number(o.nodeLoss) || 0) - bare.tickPtsLess,
    tickTotal: Number(o.tickTotal) || 0
  }));
  return Math.floor(rhythmCalculateScore(base));
};
const rhythmDungeonBareResult = (bare, o, {
  tickMiss = 0,
  nodeBelow = null,
  nodeJudgments = null,
  scoreVersion = 1
} = {}) => {
  if (!bare || !o) return null;
  const score = bare.depleted ? bare.lockedScore : rhythmDungeonBareScore(bare, o);
  const ach = rhythmResultAchievements(bare.counts, o.totalNotes, o.tickRules ? (Number(tickMiss) || 0) + bare.tickMissMore : 0, nodeBelow);
  return {
    score: Math.max(0, score),
    judgments: {
      ...bare.counts
    },
    maxCombo: bare.maxCombo,
    cleared: !bare.depleted,
    fullCombo: ach.fullCombo,
    allExcellent: ach.allExcellent,
    allMarvelous: ach.allMarvelous,
    ...(nodeJudgments && bare.nodeConv === 0 ? {
      nodeJudgments
    } : {}),
    ...(scoreVersion === 2 ? {
      scoreVersion: 2
    } : {})
  };
};
const RHYTHM_DUNGEON_BARE_OFF_TEXT = Object.freeze({
  onehand: '「片手だけ」の階はいつものベストに残りません',
  buddy: '助手と叩いた階はいつものベストに残りません',
  assist: 'アシストモードはいつものベストに残りません'
});
function RhythmDungeonResultScore({
  info,
  healedInPlay = 0,
  bare = null,
  bareNew = false,
  bareOff = ''
}) {
  if (!info) return null;
  const healed = Math.max(0, Math.round(Number(healedInPlay) || 0));
  let lifeText = '';
  if (!info.cleared) lifeText = '';else if (info.noHeal) lifeText = '呪いでこの階はライフが戻りません';else if (info.full) lifeText = '完璧の加護でライフが満タンに';else if (info.heal > 0) lifeText = `階を越えるとライフ +${info.heal}`;
  return React.createElement("div", {
    "data-rhythm-dungeon-result-score": true,
    "data-floor-score": info.total,
    "data-raw": info.raw,
    className: "mt-1 border-t border-white/10 pt-1 text-[11px] font-black"
  }, React.createElement("div", {
    className: "flex items-baseline justify-between gap-2"
  }, React.createElement("span", {
    className: "tracking-wider text-amber-200"
  }, info.endless ? '無限回廊' : 'ダンジョン', " ", info.floor, "階の点数"), React.createElement("b", {
    "data-rhythm-dungeon-floor-score": true,
    className: "tabular-nums text-amber-100"
  }, info.total.toLocaleString())), info.parts.length > 0 && React.createElement("p", {
    "data-rhythm-dungeon-score-parts": true,
    className: "mt-0.5 flex flex-wrap gap-x-1.5 gap-y-0.5 text-[10px] font-bold leading-snug text-slate-300"
  }, React.createElement("span", null, "演奏 ", info.raw.toLocaleString()), info.parts.map(p => React.createElement("span", {
    key: p.id,
    "data-rhythm-dungeon-score-part": p.id,
    className: "whitespace-nowrap text-amber-200/90"
  }, p.label, " ", rhythmDungeonRateText(p.rate)))), bare && Number.isFinite(Number(bare.score)) && React.createElement("div", {
    "data-rhythm-dungeon-bare": true,
    "data-bare-score": bare.score,
    "data-bare-new": bareNew ? '1' : '0',
    className: "mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 text-[10px] font-bold text-sky-100"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "装備・強化なしの点"), React.createElement("span", {
    className: "ml-auto flex shrink-0 items-baseline gap-1"
  }, bareNew && React.createElement("b", {
    "data-rhythm-dungeon-bare-new": true,
    className: "rounded-full bg-amber-400 px-1.5 py-px text-[9px] font-black leading-none text-slate-950"
  }, "BEST 更新"), React.createElement("b", {
    className: "tabular-nums text-[11px] text-sky-50"
  }, Math.max(0, Math.floor(Number(bare.score))).toLocaleString()))), !bare && RHYTHM_DUNGEON_BARE_OFF_TEXT[bareOff] && React.createElement("p", {
    "data-rhythm-dungeon-bare-off": bareOff,
    className: "mt-0.5 text-[10px] font-bold text-slate-400"
  }, RHYTHM_DUNGEON_BARE_OFF_TEXT[bareOff]), (lifeText || healed > 0 || info.slain) && React.createElement("p", {
    "data-rhythm-dungeon-result-life": true,
    className: "mt-0.5 flex flex-wrap gap-x-2 text-[10px] font-bold leading-snug text-emerald-200"
  }, healed > 0 && React.createElement("span", {
    "data-rhythm-dungeon-healed-in-play": true
  }, "演奏の中でライフ +", healed), lifeText && React.createElement("span", {
    "data-rhythm-dungeon-floor-heal": true
  }, lifeText), info.slain && React.createElement("span", {
    className: "text-rose-200"
  }, "番人を撃破！")));
}
const rhythmDungeonShowPop = (el, text, tone = 'heal') => {
  if (!el || !text) return;
  try {
    el.textContent = text;
    el.setAttribute('data-tone', tone);
    el.classList.remove('mh-dg-pop-on');
    void el.offsetWidth;
    el.classList.add('mh-dg-pop-on');
  } catch (_) {}
};
const RHYTHM_DUNGEON_POP_CSS = '[data-rhythm-dungeon-pop]{opacity:0}[data-rhythm-dungeon-pop].mh-dg-pop-on{animation:mhDgPop 1.1s ease-out both}' + '[data-rhythm-dungeon-pop][data-tone="heal"]{color:#bbf7d0;border-color:rgba(74,222,128,.6);background:rgba(6,78,59,.82)}' + '[data-rhythm-dungeon-pop][data-tone="guard"]{color:#bae6fd;border-color:rgba(56,189,248,.6);background:rgba(12,74,110,.82)}' + '[data-rhythm-dungeon-pop][data-tone="none"]{color:#e2e8f0;border-color:rgba(148,163,184,.5);background:rgba(15,23,42,.82)}' + '@keyframes mhDgPop{0%{opacity:0;transform:translate(-50%,6px) scale(.92)}12%{opacity:1;transform:translate(-50%,0) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px)}}' + '@media (prefers-reduced-motion:reduce){[data-rhythm-dungeon-pop].mh-dg-pop-on{animation:mhDgPopFade 1.1s linear both}@keyframes mhDgPopFade{0%,80%{opacity:1}100%{opacity:0}}}';
function RhythmDungeonLifePop({
  popRef
}) {
  return React.createElement(React.Fragment, null, React.createElement("style", null, RHYTHM_DUNGEON_POP_CSS), React.createElement("div", {
    ref: popRef,
    "data-rhythm-dungeon-pop": true,
    "aria-live": "polite",
    className: "pointer-events-none absolute left-1/2 z-30 whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-black shadow-lg",
    style: {
      top: '14%',
      transform: 'translate(-50%,0)'
    }
  }));
}
const BEAT_QUEST_RELEASE = false;
const BEAT_QUEST_TRIAL_NO_GEAR = false;
const BEAT_QUEST_TRIAL_LAST_CHAPTER = 1;
const BEAT_QUEST_LOGO_ART = 'images/ui/beat-quest-logo.webp';
const BEAT_QUEST_PARTY_KEY = 'mh_beat_quest_party_v2';
const BEAT_QUEST_BEST_KEY = 'mh_beat_quest_best_v2';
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
  }),
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: Object.freeze({
      id: 'Floriel',
      el: 'light',
      atk: 13,
      hp: 100,
      spd: 51,
      skill: 'heal',
      skillName: '雪原の花よ奇跡を灯せ'
    })
  } : {})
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
  need: Object.freeze([30, 50]),
  up: 0.05,
  cost: Object.freeze([Object.freeze({
    soul: 3,
    keeper: 1
  }), Object.freeze({
    soul: 6,
    keeper: 2
  })])
});
const BEAT_QUEST_AWAKE_MAX = BEAT_QUEST_AWAKE.need.length;
const beatQuestAwakeNum = v => Number.isFinite(Number(v)) ? Math.max(0, Math.min(BEAT_QUEST_AWAKE_MAX, Math.floor(Number(v)))) : 0;
const beatQuestAwakeMul = aw => 1 + BEAT_QUEST_AWAKE.up * beatQuestAwakeNum(aw);
const BEAT_QUEST_EXP_HEAVY = Object.freeze({
  from: 50,
  step: 0.04
});
const beatQuestAdventureBaseExp = enemyLv => 29 * (enemyLv + 1);
const beatQuestExpToNext = lv => {
  const L = Math.max(1, Math.floor(Number(lv) || 1)),
    b = Math.round(beatQuestAdventureBaseExp(L) * (1 + Math.pow(L - 1, 0.75)));
  return L > BEAT_QUEST_EXP_HEAVY.from ? Math.round(b * (1 + BEAT_QUEST_EXP_HEAVY.step * (L - BEAT_QUEST_EXP_HEAVY.from))) : b;
};
const BEAT_QUEST_LEVEL_LOOP = 100000;
const beatQuestLevelOf = (exp, aw = 0) => {
  void aw;
  let lv = 1,
    need = beatQuestExpToNext(1),
    left = Math.max(0, Math.floor(Number(exp) || 0));
  while (left >= need && lv < BEAT_QUEST_LEVEL_LOOP) {
    left -= need;
    lv += 1;
    need = beatQuestExpToNext(lv);
  }
  return {
    lv,
    into: left,
    need
  };
};
const beatQuestStatAt = (base, lv) => Math.round(base * (1 + 0.012 * (Math.max(1, lv) - 1)));
const beatQuestSpeedAt = (base, lv) => Math.round((Number.isFinite(base) ? base : 50) + (Math.max(1, lv) - 1));
const BEAT_QUEST_NAME_MAX = 12;
const beatQuestLookName = v => typeof v === 'string' ? v.trim().slice(0, BEAT_QUEST_NAME_MAX) : '';
const beatQuestNormalizeLook = raw => {
  const look = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return look;
  for (const [k, x] of Object.entries(raw)) {
    if (!beatQuestKeyOk(k) || !x || typeof x !== 'object' || Array.isArray(x)) continue;
    const name = beatQuestLookName(x.name);
    const colors = Array.isArray(x.colors) ? x.colors.slice(0, 8).map(c => typeof c === 'string' && c.length <= 32 ? c : null) : null;
    const v = {
      ...(name ? {
        name
      } : {}),
      ...(colors ? {
        colors
      } : {})
    };
    if (Object.keys(v).length) look[k] = v;
  }
  return look;
};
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
  const look = beatQuestNormalizeLook(raw && raw.look);
  members.forEach(m => {
    const v = look[beatQuestMemberKey(m)];
    if (!v) return;
    if (v.name) m.name = v.name;
    if (Array.isArray(v.colors)) {
      if (v.colors.some(c => c !== null)) m.colors = v.colors;else delete m.colors;
    }
  });
  return {
    members,
    bank,
    ...(Object.keys(techs).length ? {
      techs
    } : {}),
    ...(Object.keys(awake).length ? {
      awake
    } : {}),
    ...(Object.keys(look).length ? {
      look
    } : {})
  };
};
const beatQuestAwakeOf = (party, key) => beatQuestAwakeNum(party && party.awake && party.awake[key]);
const beatQuestAwakenCheck = (party, mats, key) => {
  const aw = beatQuestAwakeOf(party, key);
  const m = party && Array.isArray(party.members) ? party.members.find(x => beatQuestMemberKey(x) === key) : null;
  const exp = m ? m.exp : party && party.bank && party.bank[key] || 0;
  const {
    lv
  } = beatQuestLevelOf(exp, aw);
  const cost = aw >= BEAT_QUEST_AWAKE_MAX ? null : BEAT_QUEST_AWAKE.cost[aw];
  const need = cost ? BEAT_QUEST_AWAKE.need[aw] : 0;
  const have = k => mats && Number.isFinite(mats[k]) ? mats[k] : 0;
  const why = !beatQuestKeyOk(key) ? 'key' : !cost ? 'max' : lv < need ? 'lv' : have('soul') < cost.soul || have('keeper') < cost.keeper ? 'mats' : '';
  return {
    ok: !why,
    why,
    aw,
    cost,
    lv,
    need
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
    ...beatQuestAwakeStats(beatQuestStatsAt(sp.id, lv), m && m.aw),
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
const BEAT_QUEST_BGM_KEEP_HUB = Object.freeze(['gear']);
const beatQuestSetBgmScene = scene => {
  const k = BEAT_QUEST_BGM[scene] || BEAT_QUEST_BGM_KEEP_HUB.includes(scene) ? scene : 'home';
  if (beatQuestBgmSceneNow === k) return;
  beatQuestBgmSceneNow = k;
  beatQuestBgmListeners.forEach(f => {
    try {
      f(k);
    } catch (_) {}
  });
};
const beatQuestBgmKey = () => BEAT_QUEST_BGM_KEEP_HUB.includes(beatQuestBgmSceneNow) ? null : BEAT_QUEST_BGM[beatQuestBgmSceneNow] || BEAT_QUEST_BGM.home;
