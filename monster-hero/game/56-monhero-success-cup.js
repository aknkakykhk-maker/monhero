const MSC_STAT_KEYS = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const MSC_STAT_JP = Object.freeze({
  life: 'ライフ',
  pow: 'ちから',
  wise: 'かしこさ',
  hit: '命中',
  eva: '回避',
  tough: '丈夫さ'
});
const MSC_STAT_ICON = Object.freeze({
  life: '❤️',
  pow: '🏋️',
  wise: '📖',
  hit: '🎯',
  eva: '👣',
  tough: '🛡️'
});
const MSC_STARS = n => n >= 4 ? '👑' : '★'.repeat(Math.max(1, Math.min(3, n || 1)));
const MSC_FORECAST = Object.freeze([[0.85, 'easy', '楽勝'], [0.65, 'good', '有利'], [0.4, 'even', '互角'], [0.15, 'hard', '苦戦'], [0, 'none', '勝ち目なし…']]);
const MSC_ODDS_N = 40;
const mscOddsCache = new Map();
const monsucOdds = (engine, input, n) => {
  if (!engine || typeof engine.simulate !== 'function' || !input || !input.teamA || !input.teamB) return null;
  const N = Math.max(1, Math.round(n || MSC_ODDS_N));
  let key = null;
  try {
    key = JSON.stringify([input.seed, input.teamA, input.teamB, input.buffs || null, input.rules || null, N]);
  } catch (_) {
    key = null;
  }
  if (key && mscOddsCache.has(key)) return mscOddsCache.get(key);
  let win = 0;
  for (let i = 0; i < N; i++) {
    try {
      const r = engine.simulate({
        ...MONSUC_MATCH_RULE,
        ...input,
        trace: false,
        seed: `${input.seed}:odds${i}`
      });
      if (r && r.winner === 'A') win++;
    } catch (_) {
      return null;
    }
  }
  const rate = win / N;
  const f = MSC_FORECAST.find(([m]) => rate >= m) || MSC_FORECAST[MSC_FORECAST.length - 1];
  const out = Object.freeze({
    win,
    n: N,
    rate,
    key: f[1],
    label: f[2]
  });
  if (key) {
    if (mscOddsCache.size > 64) mscOddsCache.clear();
    mscOddsCache.set(key, out);
  }
  return out;
};
const monsucLossWhy = (log, meName) => {
  if (!Array.isArray(log) || !log.length) return null;
  const st = log[0] || {};
  const aMoves = Array.isArray(st.aMoves) ? st.aMoves : [];
  const reach = (i, d) => (aMoves[i] || aMoves[0] || []).some(m => m && Array.isArray(m.dist) && m.dist.includes(d));
  let acts = 0;
  let sulk = 0;
  let stuck = 0;
  let tries = 0;
  let hits = 0;
  const foe = {};
  for (const e of log) {
    if (!e || !e.ev) continue;
    if (e.side === 'A') {
      if (e.ev === 'tech' || e.ev === 'guard' || e.ev === 'charge' || e.ev === 'blow' || e.ev === 'move' && e.why !== 'techMove' && e.why !== 'blown' && e.why !== 'moveAtk') acts++;
      if (e.ev === 'charge' && e.why === 'sulk') sulk++;
      if (e.ev === 'move' && e.why !== 'techMove' && e.why !== 'blown' && e.why !== 'moveAtk' && Number.isInteger(e.to) && Number.isInteger(e.step) && !reach(e.i || 0, e.to - e.step)) stuck++;
      if (e.ev === 'tech') {
        tries++;
        if (e.hit) hits++;
      }
    } else if (e.side === 'B' && e.ev === 'tech' && e.hit && e.name) foe[e.name] = (foe[e.name] || 0) + 1;
  }
  const me = meName || 'こちら';
  if (sulk >= 2 && sulk / Math.max(1, acts) >= 0.15) return `${me}が 意味不明な行動で、${sulk}回 技を出さなかった(忠誠が低いと 言うことを聞かない)`;
  if (stuck >= 2 && stuck / Math.max(1, acts) >= 0.15) return `技の届く間合いへ動くのに ${stuck}回 番を使って、そのあいだ 技を撃てなかった`;
  const foeAll = Object.values(foe).reduce((x, y) => x + y, 0);
  if (foeAll > 0 && foeAll <= 5) return `相手の技が重く、${foeAll}回 受けただけで 倒れた`;
  if (tries <= 2) return `技を ${tries}回しか 撃てなかった`;
  if (hits / tries < 0.45) return `技が ${tries}回中 ${hits}回しか 当たらなかった`;
  const top = Object.entries(foe).sort((a, b) => b[1] - a[1])[0];
  return top ? `相手の「${top[0]}」を ${top[1]}回 受けたのが 大きかった` : 'あと少しの 差だった';
};
const monsucReachOf = techs => [0, 1, 2, 3].map(d => (Array.isArray(techs) ? techs : []).some(t => t && Array.isArray(t.dist) && t.dist.includes(d)));
const MSC_VENUE_IMG = Object.freeze({
  debut: 'images/success/scenes/venue-debut.png',
  cup: 'images/success/scenes/venue-cup.png',
  hero: 'images/success/scenes/venue-hero.png',
  summit: 'images/success/scenes/venue-summit.png'
});
const MSC_SPECIAL = Object.freeze({
  mua: {
    word: '声援!',
    sub: 'みんなの声が 届いた'
  },
  atsu: {
    word: '気合!',
    sub: 'あつの特別な1話の効き目が かがやいた'
  },
  kiki: {
    word: '集中!',
    sub: 'ききの特別な1話の効き目が かがやいた'
  },
  momosuke: {
    word: '見せ場!',
    sub: 'ももすけの特別な1話の効き目が かがやいた'
  },
  dra: {
    word: '直伝!',
    sub: 'ドラの特別な1話の効き目が かがやいた'
  },
  kyuko: {
    word: '見切り!',
    sub: 'きゅうこの特別な1話の効き目が かがやいた'
  },
  sorashido: {
    word: '計算どおり!',
    sub: 'ソラシドの特別な1話の効き目が かがやいた'
  },
  erubin: {
    word: '見守り!',
    sub: 'エルビンの特別な1話の効き目が かがやいた'
  }
});
const MSC_LINE = Object.freeze({
  mua: '「みんな見てるよ! いつもどおりで だいじょうぶ!」',
  atsu: '「最初から全開でいけ!」',
  kiki: '「そのまま、まっすぐ…!」',
  momosuke: '「ここが見せ場だよ! いちばん目立っちゃお!」',
  dra: '「教えたとおりに。おまえならできる」',
  kyuko: '「相手の動き、もう見えてるよ」',
  sorashido: '「計算どおりっす! 落ち着いていきましょう!」',
  erubin: '「ちゃんと見てるからね」'
});
const monsucBuffsOf = mods => {
  const m = mods && typeof mods === 'object' ? mods : {};
  const buffs = {};
  const rows = [];
  const frac = v => Number.isFinite(v) && v > 0 ? v > 1 ? v / 100 : v : 0;
  if (Number.isFinite(m.guts) && m.guts > 0) {
    buffs.guts = m.guts;
    rows.push(`試合の初めから ガッツ +${m.guts}`);
  }
  const hit1 = frac(m.hit1) || frac(m.firstHit);
  if (hit1) {
    buffs.hit1 = hit1;
    rows.push('最初の技が 当たりやすい');
  }
  const crit = frac(m.crit);
  if (crit) {
    buffs.crit = crit;
    rows.push('会心が 出やすい');
  }
  const eva = frac(m.eva);
  if (eva) {
    buffs.eva = eva;
    rows.push('相手の技を かわしやすい');
  }
  const miss = frac(m.missCut) || (Number.isFinite(m.techFail) && m.techFail < 0 ? Math.min(1, -m.techFail / 100) : 0);
  if (miss) {
    buffs.missCut = miss;
    rows.push('技の はずれが 減る');
  }
  if (m.noSulk || m.noIdle) {
    buffs.noSulk = true;
    rows.push('意味不明な行動をしない');
  }
  if (m.noInjury) rows.push('この試合では けがをしない');
  if (m.showFirst) rows.push('相手の 最初の手が 見える');
  if (m.line) rows.push('声援で 気持ちが落ち着く');
  return {
    buffs: Object.keys(buffs).length ? buffs : null,
    rows
  };
};
const mscNum = (v, d = 0) => Number.isFinite(Number(v)) ? Number(v) : d;
const mscMonName = sp => (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[sp] ? ALL_PLAYER_MONSTERS[sp].name : sp) || '';
const mscMonImg = sp => (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[sp] ? ALL_PLAYER_MONSTERS[sp].imgUrl : '') || '';
const mscDyed = colors => Array.isArray(colors) && colors.some(Boolean) && typeof DyedMonsterImage === 'function';
const MscMyMon = ({
  sp,
  colors,
  className
}) => mscDyed(colors) ? React.createElement(DyedMonsterImage, {
  baseId: sp,
  src: mscMonImg(sp),
  masuColors: colors,
  alt: "",
  draggable: false,
  className: className
}) : React.createElement("img", {
  className: className,
  src: mscMonImg(sp),
  alt: ""
});
const mscAssistant = id => typeof ASSISTANT_LIST !== 'undefined' ? ASSISTANT_LIST.find(a => a.id === id) || ASSISTANT_LIST[0] : null;
const mscFace = (id, ex) => {
  const a = mscAssistant(id);
  return a && typeof assistantFaceSrc === 'function' ? typeof msxWearPick === 'function' ? msxWearPick(a.id, ex || 'normal', e => assistantFaceSrc(a, e)) : assistantFaceSrc(a, ex || 'normal') : '';
};
const monsucCupTitle = (suc, s) => {
  const b = s && s.battle;
  if (!b) return {
    name: '大会',
    star: 1,
    venue: 'cup'
  };
  if (b.kind === 'summit') return {
    name: (suc.SUMMIT[b.round] || {}).name || 'ヒーローズファイナル',
    star: 4,
    venue: 'summit'
  };
  if (b.kind === 'cup') {
    const list = typeof suc.cupsOf === 'function' ? (() => {
      try {
        return suc.cupsOf({
          ...s,
          battle: null,
          over: null
        });
      } catch (_) {
        return [];
      }
    })() : [];
    const hit = list.find(c => c.id === b.id);
    const name = hit ? hit.name : typeof globalThis !== 'undefined' && globalThis.MONSUC_REGULAR_CUPS && globalThis.MONSUC_REGULAR_CUPS[b.sys] || '大会';
    return {
      name,
      star: b.star,
      venue: String(b.sys || '').startsWith('hero') || b.star >= 4 ? 'hero' : 'cup'
    };
  }
  const f = suc.FORCED[b.kind] || {};
  return {
    name: f.name || '大会',
    star: f.star || 1,
    venue: b.kind === 'debut' ? 'debut' : 'cup'
  };
};
const monsucCupInfo = (suc, s, me) => {
  const b = s.battle || {};
  const t = monsucCupTitle(suc, s);
  const opp = (suc.opponents(s) || [])[0] || null;
  const bracket = suc.bracketOf(s);
  const mods = typeof suc.battleMods === 'function' ? suc.battleMods(s) : {};
  const {
    buffs,
    rows
  } = monsucBuffsOf(mods);
  const seed = ['monsuc', s.id, s.turn, b.kind, b.id || '', b.round || 0, b.retry || 0, b.again || 0, b.reroll || 0].join('|');
  const meName = me && me.name || mscMonName(s.species);
  return {
    title: t.name,
    star: t.star,
    venue: t.venue,
    bracket,
    opp,
    mods,
    buffs,
    buffRows: rows,
    seed,
    meName,
    rival: Boolean(opp && opp.rival),
    champ: Boolean(opp && opp.champ),
    kind: b.kind || null,
    round: Number.isInteger(b.round) ? b.round : null
  };
};
const monsucBattleCatalog = (engine, suc) => {
  const base = ambwTechTable();
  const own = suc && typeof suc.techsOf === 'function' ? suc.techsOf('Floriel') : null;
  const table = base && base.species && Array.isArray(own) && own.length && own !== base.species.Floriel ? {
    ...base,
    species: {
      ...base.species,
      Floriel: own
    }
  } : base;
  return engine.buildCatalog({
    ALL_PLAYER_MONSTERS,
    ASSISTANT_MASMON_TECHS: table
  });
};
const monsucTeams = (catalog, suc, s, info) => {
  const loy = typeof suc.loyalOf === 'function' ? suc.loyalOf(s) : 100;
  const mine = {
    species: s.species,
    name: info.meName,
    lv: mscNum(s.lv, 1),
    stats: s.stats,
    ...(s.techFrom && typeof s.techFrom === 'object' ? {
      techFrom: s.techFrom
    } : {}),
    ...(typeof suc.aptSendOf === 'function' ? {
      aptUp: suc.aptSendOf(s)
    } : {}),
    techs: Array.isArray(s.techs) ? s.techs.slice() : undefined,
    mastery: s.mastery || {},
    loy,
    pop: mscNum(s.pop),
    ...(s.awake ? {
      awake: s.awake
    } : {})
  };
  const o = info.opp || {
    species: s.species,
    stats: s.stats,
    techs: 2,
    mastery: 20,
    tactics: 10
  };
  const all = catalog && catalog.species[o.species] && catalog.species[o.species].techs || [];
  const n = Math.max(1, mscNum(o.techs, 2));
  const techs = all.slice(0, n).map(t => t.id);
  const mastery = {};
  techs.forEach(id => {
    mastery[id] = mscNum(o.mastery, 0);
  });
  ['guard', 'dist', 'swap'].forEach(k => {
    mastery[k] = mscNum(o.mastery, 0);
  });
  const foe = {
    species: o.species,
    name: o.name || mscMonName(o.species),
    lv: 30,
    stats: o.stats,
    techs,
    mastery,
    loy: Number.isFinite(Number(o.loy)) && o.loy != null ? Math.max(0, Math.min(100, Number(o.loy))) : 100,
    pop: Number.isFinite(Number(o.pop)) && o.pop != null ? Math.max(0, Math.min(100, Number(o.pop))) : o.champ ? 60 : o.rival ? 50 : 30
  };
  const tac = mscNum(o.tactics, 20);
  return {
    teamA: {
      assistantId: s.aid,
      tactics: tac,
      members: [mine]
    },
    teamB: {
      assistantId: 'atsu',
      tactics: tac,
      members: [foe]
    }
  };
};
const MONSUC_MATCH_RULE = Object.freeze({
  statMax: 99999,
  judgeTie: 'B',
  antiStall: true,
  cpuFocus: true
});
const monsucMoveAtkOn = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monsucMoveAttack === true || typeof msxDebugOpened !== 'undefined' && msxDebugOpened === true;
const monsucMoveAtkRule = () => monsucMoveAtkOn() ? {
  moveAttack: true
} : {};
const monsucCupMatch = (engine, catalog, suc, s, me, info0) => {
  const info = info0 || monsucCupInfo(suc, s, me);
  const {
    teamA,
    teamB
  } = monsucTeams(catalog, suc, s, info);
  const r = engine.simulate({
    ...MONSUC_MATCH_RULE,
    ...monsucMoveAtkRule(),
    seed: info.seed,
    catalog,
    teamA,
    teamB,
    balance: 'A',
    trace: true,
    ...(info.buffs ? {
      buffs: {
        A: info.buffs
      }
    } : {})
  });
  return {
    r,
    teamA,
    teamB,
    buffs: info.buffs,
    seed: info.seed,
    info
  };
};
const monsucPopOrder = (suc, s, entrants) => {
  const rng = suc.rngOf(s.id, s.turn, 'pop');
  const score = entrants.map((e, i) => ({
    i,
    v: e.champ ? 1000 : e.rival ? 900 : e.you ? 200 + mscNum(s.pop) * 5 : rng() * 600
  }));
  const order = score.slice().sort((a, b) => b.v - a.v);
  const no = [];
  order.forEach((x, k) => {
    no[x.i] = k + 1;
  });
  return no;
};
const MSC_CSS = `
.msc-root{position:fixed;inset:0;z-index:9000;overflow-y:auto;color:#fff;background:linear-gradient(180deg,#221a44,#141026 45%);
  padding:max(calc(8px + env(safe-area-inset-top)),52px) calc(10px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));font-family:inherit}
.msc-wrap{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:8px;min-height:100%}
.msc-top{display:flex;align-items:center;gap:8px}
.msc-btn:disabled{opacity:.45;cursor:default;box-shadow:none}
.msc-btn .msc-qsub{display:block;font-size:10px;font-weight:800;line-height:1.2;margin-top:1px}
.msc-btn.s:disabled{padding-top:5px;padding-bottom:5px}
.msc-top b{flex:1;min-width:0;font-size:14px;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msc-btn{border:0;border-radius:999px;padding:12px 14px;font-weight:900;font-size:15px;color:#fff;background:linear-gradient(90deg,#f472b6,#fb923c);box-shadow:0 3px 0 #9d174d;cursor:pointer;min-height:44px}
.msc-btn.y{background:#fde047;color:#3b2a05;box-shadow:0 3px 0 #a16207}
.msc-btn.g{background:#334155;box-shadow:0 3px 0 #0f172a;color:#e2e8f0}
.msc-btn.s{padding:8px 12px;font-size:13px;min-height:36px}
.msc-foot{display:flex;gap:8px;margin-top:auto;padding-top:6px}
/* 2026-11-20 再点検 バ-02・58: PC(1280×800)で「結果だけ見る・試合へ」が画面の下で切れていた → ボタンの段は下に留め、低い画面では能力の行を詰める */
.msc-wrap .msc-foot{position:sticky;bottom:0;z-index:5;background:linear-gradient(180deg,#0000,#140f2a 30%);padding-bottom:max(4px,env(safe-area-inset-bottom))}
@media (max-height:860px) and (min-width:700px){.msc-st{height:25px}}
.msc-foot>*{flex:1}
/* 結果の中身が長いと「次へ」が送った先に隠れていた。下に貼り付けて、いつも同じ位置に見せる(r1119-033 窓-41) */
.msc-foot{position:sticky;bottom:0;z-index:3;padding-bottom:max(6px,var(--mh-sa-bottom,0px));background:#0b0920;box-shadow:0 -10px 12px -4px #0b0920;margin-top:auto}
.msc-panel{border-radius:16px;overflow:hidden;background:#f6ead0;color:#3b2a14;box-shadow:0 4px 0 rgba(0,0,0,.35)}
.msc-head{background:linear-gradient(180deg,#7c4a1e,#5a3313);color:#fde68a;text-align:center;font-weight:900;padding:7px 8px;font-size:14px;letter-spacing:.04em}
.msc-bk{position:relative;padding:8px 6px 10px 8px}
.msc-row{position:relative;display:flex;align-items:center;gap:5px;height:40px;transition:opacity .4s}
.msc-row.out{opacity:.45}
.msc-row.tap{cursor:pointer}.msc-row.tap:active .msc-name{filter:brightness(.92)}
.msc-peek{margin-left:auto;flex:none;font-style:normal;font-size:12px;line-height:1;color:#b45309;opacity:.8}
.msc-peekwin{position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center;padding:16px}
.msc-peekwin .in{width:100%;max-width:340px;max-height:calc(100% - 8px);overflow:auto;background:#f6ead0;color:#3b2a14;border-radius:16px;border:3px solid #d6a45a;padding:10px 12px 12px;box-shadow:0 8px 0 #0006}
.msc-peekwin .h{text-align:center;font-weight:900;font-size:14px;background:linear-gradient(180deg,#7c4a1e,#5a3313);color:#fde68a;border-radius:10px;padding:3px 0;margin:-2px -2px 8px}
.msc-peekwin .top{display:flex;align-items:center;gap:10px}
.msc-peekwin .msc-face.big{width:64px;height:64px;margin:0}
.msc-peekwin .nm{display:flex;flex-direction:column;min-width:0}.msc-peekwin .nm b{font-size:16px}.msc-peekwin .nm small{font-size:12px;font-weight:800;color:#78350f}
.msc-peekwin .sts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:8px}
.msc-peekwin .sts i{font-style:normal}
.msc-peekwin .sts div{background:#fffaf0;border:1.5px solid #e2c89a;border-radius:8px;padding:2px 6px;display:flex;justify-content:space-between;align-items:baseline;font-size:12px;font-weight:800}.msc-peekwin .sts b{font-size:15px}
.msc-peekwin .apt{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;font-weight:800}.msc-peekwin .apt i{font-style:normal;color:#78350f}.msc-peekwin .apt b{margin-left:2px;color:#b45309}
.msc-peekwin .sub{margin-top:8px;font-size:12px;font-weight:900;color:#78350f}
.msc-peekwin .tk{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.msc-peekwin .tk span{background:#fff;border:1.5px solid #e2c89a;border-radius:8px;padding:2px 6px;font-size:13px;font-weight:800}.msc-peekwin .tk small{margin-left:4px;color:#b45309;font-size:11px}
.msc-peekwin .nt{margin:8px 0 0;font-size:12px;line-height:1.5;color:#57534e}
.msc-peekwin .cl{display:block;width:100%;margin-top:10px}
.msc-no{flex:0 0 auto;width:22px;height:22px;border-radius:6px;background:#fff;border:2px solid #d6a45a;color:#b45309;font-weight:900;font-size:13px;display:grid;place-items:center}
.msc-name{flex:1 1 auto;width:auto;min-width:0;margin-right:6px;height:26px;border-radius:7px;background:#fffaf0;border:1.5px solid #e2c89a;display:flex;align-items:center;gap:4px;padding:0 6px;font-weight:800;font-size:13px}
.msc-name span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msc-name.you{background:#fde68a;border-color:#f59e0b}
.msc-name.foe{background:#fecdd3;border-color:#fb7185}
.msc-tag{flex:0 0 auto;font-size:9.5px;font-weight:900;color:#fff;border-radius:5px;padding:1px 4px;background:#9a3412}
.msc-tag.you{background:#f59e0b}.msc-tag.rv{background:#e11d48}.msc-tag.ch{background:#7c2d12}
.msc-face{flex:0 0 auto;width:32px;height:32px;border-radius:50%;background:#fff;border:2px solid #e5e7eb;overflow:hidden;display:grid;place-items:center;margin-left:auto}
.msc-face.you,.msc-face.foe{border-color:#f43f5e;box-shadow:0 0 0 2px #fecdd3}
.msc-face img{width:120%;height:120%;object-fit:contain}
/* 2026-11-20 再点検 バ-56・66: 絵が右端に約28pxで押し込まれ、誰か分からない → 名前の左に大きく置く */
.msc-row .msc-face{order:-1;width:38px;height:38px;max-height:calc(100% - 2px);margin-left:0}
.msc-row .msc-no{order:-2}
.msc-lines{position:absolute;top:8px;bottom:10px;right:6px;pointer-events:none}
.msc-lines path{fill:none;stroke-linecap:round}
.msc-lines .base{stroke:#cbb48b;stroke-width:2}
.msc-lines .win{stroke:#f97316;stroke-width:3.2;stroke-dasharray:1;stroke-dashoffset:1;animation:msc-draw .55s ease-out forwards}
.msc-lines .win.me{stroke:#ef4444}
@keyframes msc-draw{to{stroke-dashoffset:0}}
.msc-cupbadge{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:48px;padding:6px 0;border-radius:10px;background:linear-gradient(180deg,#7f1d1d,#4c0519);border:2px solid #f59e0b;color:#fde68a;font-weight:900;font-size:11px;text-align:center;line-height:1.2}
.msc-cupbadge.lit{animation:msc-glow 1.2s ease-in-out infinite alternate}
@keyframes msc-glow{from{box-shadow:0 0 0 rgba(251,191,36,0)}to{box-shadow:0 0 16px rgba(251,191,36,.9)}}
.msc-note{font-size:12px;color:#fde68a;line-height:1.5}
.msc-note .nw{white-space:nowrap}.msc-note small{display:block;color:#cbd5e1;font-size:11px}
.msc-talk{display:flex;gap:8px;align-items:flex-start;background:#fffaf0;color:#3b2a14;border-radius:14px;padding:8px 10px;border:2px solid #e2c89a}
.msc-talk img{width:52px;height:52px;border-radius:50%;object-fit:cover;flex:0 0 auto;background:#fde68a}
.msc-talk p{margin:0;font-size:13px;font-weight:700;line-height:1.55}
.msc-talk em{font-style:normal;color:#e11d48}
.msc-talk{position:relative}.msc-sk{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;border-radius:99px;background:#a67c3c;color:#fff;font-size:13px;font-weight:900;padding:0 12px;min-height:44px;min-width:72px}
.msc-talk:has(.msc-sk)>p{padding-right:84px}
.msc-row{transition:opacity .5s}
/* 2026-11-21 組み合わせ表の作り直し 案A「参考に寄せる」(r1119-052 ③・社長の選択 r1119-061・参考 taikai-bracket.png・v2 84〜90秒)。
   上に会場の絵の帯と大会名・顔は名前の帯の右の端(顔から線が出る)・負けた行は帯を灰色に沈めて顔を白黒・人気の1〜3番に色・WINNER の札・解説の立ち絵 */
.msc-ttl{display:inline-block;max-width:calc(100% - 16px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle;background:linear-gradient(180deg,#7c4a1e,#5a3313);color:#fde68a;border:1.5px solid #d6a45a;border-radius:99px;padding:3px 14px;font-weight:900;font-size:14px;letter-spacing:.04em;line-height:1.35;box-shadow:0 2px 0 rgba(0,0,0,.35)} /* バ-42: 大会まわりの見出しは この1つの形(受付・組み合わせ表・試合) */
.msc-venue{position:relative;height:64px;background:#3b2a52 center 38%/cover no-repeat;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px}
.msc-venue::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,16,38,0),rgba(20,16,38,.45))}
.msc-venue .msc-ttl{position:relative;z-index:1}
.msc-venue.low{height:auto;padding:6px 0;background:linear-gradient(180deg,#7c4a1e,#5a3313)}
.msc-venue.low::after{display:none}
.msc-bk.a .msc-row .msc-face{order:0;margin-left:-16px;position:relative;z-index:1;border:2px solid #d6a45a;background:#fff}
.msc-bk.a .msc-row .msc-no{order:0}
.msc-bk.a .msc-name{margin-right:0;border-radius:99px;padding:0 20px 0 9px}
.msc-bk.a .msc-row.out{opacity:1}
.msc-bk.a .msc-row.out .msc-name{background:#a8a29e;border-color:#78716c;color:#f5f5f4}
.msc-bk.a .msc-row.out .msc-face{border-color:#a8a29e}
.msc-bk.a .msc-row.out .msc-face img{filter:grayscale(1) brightness(.92)}
.msc-bk.a .msc-row.out .msc-peek{color:#f5f5f4}
.msc-bk.a .msc-no.p1{background:#f59e0b;border-color:#b45309;color:#fff}
.msc-bk.a .msc-no.p2{background:#2563eb;border-color:#1e40af;color:#fff}
.msc-bk.a .msc-no.p3{background:#dc2626;border-color:#991b1b;color:#fff}
.msc-bk.a .msc-cupbadge{width:52px;padding:4px 0 5px;font-size:9.5px;letter-spacing:.04em}
.msc-bk.a .msc-cupbadge .tr{display:block;font-size:20px;line-height:1.1}
.msc-panel .msc-note.in{color:#78350f;padding:0 10px 8px;font-weight:700}
.msc-talk.st{margin-top:14px;padding-left:92px;min-height:76px;align-items:center}
.msc-talk.st .msc-stand{position:absolute;left:4px;bottom:0;width:84px;height:96px;overflow:hidden;pointer-events:none}
.msc-talk.st .msc-stand img{width:100%;height:auto;border-radius:0;background:none;object-fit:initial;display:block;margin-top:-2px}
.msc-talk.st .msc-stand img.face{width:72px;height:72px;border-radius:50%;object-fit:cover;background:#fde68a;margin:14px 0 0 6px}
.msc-vs{position:relative;height:200px;border-radius:16px;overflow:hidden;background:#3b2a52 center/cover no-repeat}
.msc-vs::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,16,38,.25),rgba(20,16,38,.05) 50%,rgba(20,16,38,.75))}
.msc-vs .cap{position:absolute;z-index:2;top:6px;left:50%;transform:translateX(-50%);background:rgba(20,16,38,.8);border-radius:999px;padding:3px 12px;font-size:12px;font-weight:900;color:#fde68a;white-space:nowrap}
.msc-vs .mon{position:absolute;z-index:1;bottom:26px;width:44%;height:150px;display:flex;align-items:flex-end;justify-content:center}
.msc-vs .mon img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 6px 6px rgba(0,0,0,.45))}
.msc-vs .mon.a{left:2%;animation:msc-inL .5s ease-out both}.msc-vs .mon.b{right:2%;animation:msc-inR .5s ease-out both}
.msc-vs .mon.a img{transform:scaleX(-1)}
@keyframes msc-inL{from{transform:translateX(-60%);opacity:0}}@keyframes msc-inR{from{transform:translateX(60%);opacity:0}}
.msc-vs .vs{position:absolute;z-index:2;left:50%;top:48%;transform:translate(-50%,-50%);font-size:44px;font-weight:900;font-style:italic;color:#e0e7ff;text-shadow:0 3px 0 #312e81,0 0 14px rgba(129,140,248,.8);animation:msc-pop .5s .35s ease-out both}
@keyframes msc-pop{from{transform:translate(-50%,-50%) scale(2.2);opacity:0}}
.msc-vs .nm{position:absolute;z-index:2;bottom:4px;display:flex;align-items:center;gap:4px;background:rgba(20,16,38,.85);border-radius:8px;padding:2px 8px;font-size:12.5px;font-weight:900;max-width:48%}
.msc-vs .nm span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msc-vs .nm.a{left:6px}.msc-vs .nm.b{right:6px}
.msc-tabs{display:flex;gap:6px}
.msc-tabs button{flex:1;border:2px solid #475569;border-radius:999px;background:transparent;color:#e2e8f0;font-weight:900;font-size:13px;padding:7px 0;cursor:pointer;min-height:36px}
.msc-tabs button.on{background:#fde047;border-color:#fde047;color:#3b2a05}
.msx .msc-tabs button{text-align:center}
.msc-sheet{background:rgba(15,12,34,.85);border:1.5px solid #3f3a6b;border-radius:14px;padding:10px 8px}
.msc-sheet.grow{flex:1 1 auto;display:flex;flex-direction:column;justify-content:space-evenly}
.msc-st{display:grid;grid-template-columns:47px 1fr 60px 1fr 47px;align-items:center;gap:4px;height:30px;font-size:12.5px}
.msc-st b{text-align:center;font-weight:900;color:#cbd5e1}.msc-st b.up{color:#fde047}
.msc-st .lab{text-align:center;font-size:11.5px;font-weight:800;color:#e2e8f0;white-space:nowrap}
.msc-bar{height:9px;border-radius:5px;background:#1e1b3a;overflow:hidden;position:relative}
.msc-bar i{position:absolute;top:0;bottom:0;border-radius:5px;transform:scaleX(0);animation:msc-grow .8s ease-out forwards}
.msc-bar.l i{right:0;background:var(--bc,linear-gradient(90deg,#f472b6,#fb923c));transform-origin:right}
.msc-bar.r i{left:0;background:var(--bc,linear-gradient(90deg,#60a5fa,#3b82f6));transform-origin:left}
.msc-st b .msx-srk{font-size:10px;margin:0 2px}
.msx .msc-st b.up{position:static;font-size:inherit;text-shadow:none;white-space:nowrap;color:#fde047}
.msx .msc-btn{border-radius:999px;padding:12px 14px;font-weight:900;font-size:15px;color:#fff;background:linear-gradient(90deg,#f472b6,#fb923c);box-shadow:0 3px 0 #9d174d;min-height:44px;text-align:center}
.msx .msc-btn.y{background:#fde047;color:#3b2a05;box-shadow:0 3px 0 #a16207}
.msx .msc-btn.g{background:#334155;box-shadow:0 3px 0 #0f172a;color:#e2e8f0}
.msx .msc-btn.s{padding:8px 12px;font-size:13px;min-height:36px}
@keyframes msc-grow{to{transform:scaleX(1)}}
.msc-apt{display:flex;gap:3px;justify-content:center}
.msc-apt span{width:21px;height:21px;border-radius:6px;display:grid;place-items:center;font-size:11px;font-weight:900;background:#1e293b;color:#64748b}
.msc-apt span.S,.msc-apt span.A{background:#fde047;color:#3b2a05}.msc-apt span.B{background:#be123c;color:#fff}.msc-apt span.C{background:#4c1d95;color:#ddd6fe}
.msc-aptrow{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:6px}
.msc-aptrow .lab{font-size:11.5px;font-weight:800;color:#e2e8f0;white-space:nowrap}
.msc-tl{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.msc-tl div{display:flex;flex-direction:column;gap:4px}
.msc-tl span{display:block;border-radius:8px;padding:5px 7px;background:#1e1b3a;font-size:12px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msc-tl small{color:#94a3b8;font-size:10.5px;margin-left:4px}
/* 育てた人が長いときだけ折り返す(名札はひとかたまりで割らない) */
.msc-tl span.msc-brd-wrap{white-space:normal;overflow:visible}
.msc-tl span .msc-lbl{font-style:normal;white-space:nowrap}
/* 技・能力の一覧は枠の上から並べる(space-evenly で下に寄っていた r1115-202 L10) */
.msc-sheet.grow>.msc-tl{flex:none;margin-bottom:auto;align-items:start}
.msc-hint{display:flex;gap:8px;align-items:center;font-size:12.5px;font-weight:800;color:#fff}
.msc-fc{display:flex;gap:6px}
.msc-fcnote{margin:-2px 2px 0;font-size:11.5px;font-weight:800;color:#cbd5e1;text-align:center}
.msc-fc>span{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:5px 4px;border-radius:12px;background:#1e1a36;border:1.5px solid #475569;color:#e2e8f0}
.msc-fc small{font-size:10.5px;font-weight:800;color:#cbd5e1;white-space:nowrap}
.msc-fc b{font-size:15px;font-weight:900;color:#fff;white-space:nowrap}
.msc-fc .p.easy{border-color:#fde047}.msc-fc .p.easy b,.msc-fc .p.good b{color:#fde047}.msc-fc .p.hard b{color:#fb923c}.msc-fc .p.none b{color:#f87171}
.msc-fc b.r{display:flex;gap:2px}.msc-fc b.r i{font-style:normal;font-size:11px;width:19px;height:19px;border-radius:5px;display:grid;place-items:center;background:#1e293b;color:#64748b}.msc-fc b.r i.y{background:#fde047;color:#3b2a05}
.msc-why{display:flex;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;background:#2a1530;border:1.5px solid #be123c;color:#fff;font-size:12.5px;font-weight:800}
.msc-why b{flex:0 0 auto;font-size:11px;padding:2px 7px;border-radius:99px;background:#be123c;color:#fff;white-space:nowrap}
.msc-hint img{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:0 0 auto}
.msc-hint em{font-style:normal;color:#fde047}
.msc-stage{position:relative;border-radius:16px;overflow:hidden;background:#2a2147 center/cover no-repeat}
.msc-stage .ambw-ring{background:linear-gradient(180deg,rgba(20,16,38,.15),rgba(20,16,38,.55))}
.msc-mp{border-radius:12px;padding:7px 9px;background:rgba(15,12,34,.88);border:1.5px solid #3f3a6b}
.msc-mp.a{border-color:#f472b6}.msc-mp.b{border-color:#60a5fa}
.msc-mp .h{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:900;min-width:0}
.msc-mp .h span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.msc-mp .h small{color:#94a3b8;font-size:10.5px;font-weight:700}
.msc-mp .h img{width:24px;height:24px;border-radius:50%;object-fit:cover}
.msc-mp .bars{display:flex;align-items:center;gap:6px;margin-top:4px}
.msc-mp .bars>div{flex:1}
.msc-mp .num{font-size:12px;font-weight:900;text-align:right;min-width:62px}
.msc-mp .num small{color:#94a3b8;font-size:10px}
.msc-buff{display:inline-flex;align-items:center;gap:3px;margin-left:4px;padding:1px 6px;border-radius:999px;background:#fde047;color:#3b2a05;font-size:10px;font-weight:900}
.msc-speed{display:flex;gap:5px}
.msc-speed button{flex:1;border:1.5px solid #475569;border-radius:999px;background:transparent;color:#e2e8f0;font-size:12px;font-weight:900;padding:6px 0;min-height:34px;cursor:pointer}
.msc-speed button.on{background:#a5f3fc;color:#0c4a6e;border-color:#a5f3fc}
.msc-end{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:rgba(10,8,24,.45);font-size:46px;font-weight:900;letter-spacing:.06em;animation:msc-fade .35s ease-out both}
.msc-end.w{color:#fde047;text-shadow:0 4px 0 #9a3412,0 0 18px rgba(251,191,36,.9)}
.msc-end.l{color:#cbd5e1;text-shadow:0 4px 0 #1e293b}
@keyframes msc-fade{from{opacity:0;transform:scale(1.3)}}
.msc-hero{position:relative;flex:1 1 auto;min-height:330px;border-radius:16px;overflow:hidden;background:#3b2a52 center/cover no-repeat}
.msc-rays{position:absolute;inset:-40%;background:repeating-conic-gradient(from 0deg,rgba(253,224,71,.38) 0 9deg,rgba(253,186,116,.08) 9deg 18deg);animation:msc-spin 14s linear infinite}
.msc-hero.lose .msc-rays{display:none}
.msc-hero.lose::before{content:'';position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(15,23,42,.78),rgba(15,23,42,.9));-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)} /* バ-03: 観客席の点に字が埋もれる → 暗く・ぼかす */
@keyframes msc-spin{to{transform:rotate(360deg)}}
.msc-hero .big{position:absolute;z-index:3;left:0;right:0;top:14px;text-align:center;font-size:54px;font-weight:900;letter-spacing:.06em;animation:msc-fade .5s ease-out both}
.msc-hero.win .big{color:#fde047;-webkit-text-stroke:2px #9a3412;text-shadow:0 5px 0 #7c2d12,0 0 22px rgba(251,191,36,.85)}
.msc-hero.lose .big{left:50%;right:auto;width:max-content;max-width:92%;color:#fff;-webkit-text-stroke:2px #0f172a;paint-order:stroke fill;text-shadow:0 4px 0 #0f172a,0 0 14px rgba(0,0,0,.9);font-size:46px;background:rgba(2,6,23,.72);border-radius:14px;padding:0 16px 4px;animation:msc-lose-drop .7s cubic-bezier(.3,1.5,.6,1) both}
@keyframes msc-lose-drop{from{opacity:0;transform:translate(-50%,-60px) rotate(0)}to{opacity:1;transform:translate(-50%,0) rotate(-4deg)}}
.msc-hero.lose .sub{top:92px}
.msc-hero .sub{position:absolute;z-index:3;left:8px;right:8px;top:84px;text-align:center;font-size:13px;font-weight:900;color:#fff;text-shadow:0 2px 3px rgba(0,0,0,.8)}
.msc-hero .sub .nw{display:inline-block;white-space:nowrap}
.msc-hero .who{position:absolute;z-index:2;left:50%;bottom:58px;transform:translateX(-50%);width:62%;height:56%;display:flex;align-items:flex-end;justify-content:center}
.msc-hero .who img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.5))}
.msc-hero.win .who{height:46%}
.msc-hero.win .who img{animation:msc-hop 1.1s ease-in-out infinite}
.msc-hero.lose .who img{filter:grayscale(.75) brightness(.72) drop-shadow(0 8px 8px rgba(0,0,0,.5));transform-origin:50% 100%;animation:msc-droop 1.1s ease-out .2s both} /* バ-03: しょんぼり(うなだれて沈む) */
@keyframes msc-droop{from{transform:none}to{transform:translateY(7%) rotate(-7deg) scaleY(.93)}}
@media (prefers-reduced-motion:reduce){.msc-hero.lose .who img,.msc-hero.lose .big{animation:none}.msc-hero.lose .who img{transform:translateY(7%) rotate(-7deg) scaleY(.93)}.msc-hero.lose .big{transform:translate(-50%,0) rotate(-4deg)}}
@keyframes msc-hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-14px)}}
/* 優勝の画面(2026-11-14 社長): 勝ったモンスターを大きく・明るく、字と帯に隠れない所へ。上から 優勝! → モンスター → 大会の帯 → ライバルの帯 と縦に並べて重ねない */
.msc-hero.hi{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 8px 10px}
.msc-hero.hi::after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse 58% 42% at 50% 52%,rgba(255,251,225,.62),rgba(255,236,170,.18) 58%,rgba(24,14,48,.5) 100%)}
.msc-hero.hi .big{position:relative;top:auto;left:auto;right:auto;z-index:3;font-size:50px;line-height:1.05}
.msc-hero.hi .who{position:relative;z-index:2;left:auto;bottom:auto;transform:none;width:92%;height:clamp(200px,44vh,340px);flex:none}
.msc-hero.hi .who img{filter:brightness(1.1) saturate(1.08) drop-shadow(0 0 16px rgba(255,236,150,.95)) drop-shadow(0 10px 10px rgba(0,0,0,.45))}
.msc-hero.hi .who::after{content:'';position:absolute;left:33%;right:33%;bottom:-6px;height:18px;border-radius:50%;background:rgba(0,0,0,.35);z-index:-1}
.msc-hero.hi .sub{position:relative;top:auto;left:auto;right:auto;z-index:3;max-width:100%;border-radius:999px;background:rgba(15,23,42,.82);border:1.5px solid #fde04799;padding:4px 14px;text-shadow:none}
.msc-hero.hi .rival{position:relative;left:auto;right:auto;bottom:auto;width:100%;box-sizing:border-box}
@media (max-height:500px) and (orientation:landscape){.msc-hero.hi .who{height:clamp(190px,58vh,260px)}.msc-hero.hi .big{font-size:42px}}
.msc-hero .rival{position:absolute;z-index:3;left:8px;right:8px;bottom:10px;display:flex;align-items:center;gap:6px;border-radius:999px;background:rgba(76,5,25,.9);border:1.5px solid #fb7185;padding:5px 10px;font-size:12.5px;font-weight:900}
.msc-hero .rival span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msc-hero .rival em{font-style:normal;background:#fde047;color:#3b2a05;border-radius:999px;padding:1px 8px;font-size:11px}
.msc-rw{display:flex;align-items:center;gap:8px;border-radius:12px;background:rgba(15,12,34,.88);border:1.5px solid #3f3a6b;padding:9px 10px;font-size:13px;font-weight:800;animation:msc-fade .35s ease-out both}
.msc-rw .i{font-size:20px;width:26px;text-align:center}
.msc-rw .k{flex:0 0 6.6em;white-space:nowrap} /* 見出しの列の幅をそろえて、値の書き出しをそろえる(r1115-051。1番長い「修行チケット」「能力ポイント」が入る幅) */
.msc-rw .v{flex:1;min-width:0;color:#e2e8f0;font-size:12.5px}
.msc-rw.big{background:linear-gradient(90deg,rgba(161,98,7,.55),rgba(15,12,34,.88));border-color:#fde047}
.msc-rw.band{padding:12px 12px;font-size:15px;box-shadow:0 0 16px rgba(253,224,71,.35)}.msc-rw.band .v{font-size:15px;color:#fef9c3;font-weight:900}.msc-rw.band .k em{font-style:normal;margin-left:4px;color:#fde047}
.msc-rws{display:flex;flex-direction:column;gap:4px}.msc-rw.sm{padding:5px 10px;font-size:12px;font-weight:700;border-radius:10px}.msc-rw.sm .i{font-size:15px}.msc-rw.sm .v{font-size:12px}
.msc-pops{position:absolute;z-index:4;right:6px;top:22%;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
.msc-pops b{font-size:22px;font-weight:900;color:#fff;-webkit-text-stroke:1.5px #7c2d12;paint-order:stroke fill;text-shadow:0 3px 0 #7c2d12,0 0 12px rgba(251,191,36,.9);background:rgba(15,12,34,.55);border-radius:10px;padding:1px 8px;white-space:nowrap;animation:msc-pop-in .5s cubic-bezier(.3,1.6,.6,1) both}
@keyframes msc-pop-in{from{opacity:0;transform:translateX(-30px) scale(.4)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.msc-pops b{animation:none}}
.msc-again{border-radius:16px;background:rgba(15,12,34,.92);border:1.5px solid #3f3a6b;padding:10px;display:flex;flex-direction:column;gap:7px}
.msc-again h3{margin:0;text-align:center;font-size:15px;font-weight:900}
.msc-again p{margin:0;text-align:center;font-size:11.5px;color:#cbd5e1}
.msc-again p em{font-style:normal;color:#fde047;font-weight:900}
.msc-pick{display:flex;align-items:center;gap:8px;border:0;border-radius:12px;padding:9px 10px;color:#fff;font-weight:900;font-size:14px;text-align:left;cursor:pointer;min-height:48px}
.msc-pick img{width:30px;height:30px;object-fit:contain;flex:0 0 auto}
.msc-pick small{display:block;font-size:12px;font-weight:700;opacity:.95}
.msc-pick>span{flex:1;min-width:0}
.msc-pick .n{flex:0 0 auto;font-size:20px;font-weight:900;line-height:1;padding:4px 8px;border-radius:10px;background:rgba(0,0,0,.28)} /* バ-43: 持っている数は右端に大きく */
.msc-pick .n small{display:inline;font-size:11px;margin-right:1px}
.msc-pick.sand{background:linear-gradient(90deg,#ea580c,#f59e0b)}
.msc-pick.rain{background:linear-gradient(90deg,#be185d,#6d28d9,#2563eb)}
.msc-pick.quit{background:#334155;justify-content:center;font-size:13px}
.msc-pick:disabled{background:#475569;color:#fff;cursor:default;opacity:1}.msc-pick:disabled img{filter:grayscale(1);opacity:.7}.msc-pick:disabled small{color:#e2e8f0} /* バ-44: 押せない札も字は読めるまま・理由を1行 */
.msc-cut{position:relative;flex:1 1 auto;min-height:380px;border-radius:16px;overflow:hidden;background:#3b2a52 center/cover no-repeat}
.msc-cut .word{position:absolute;z-index:3;left:0;right:0;top:20px;text-align:center;font-size:56px;font-weight:900;color:#fde047;-webkit-text-stroke:2px #9a3412;text-shadow:0 5px 0 #7c2d12,0 0 22px rgba(251,191,36,.9);animation:msc-fade .45s ease-out both}
.msc-cut .sub{position:absolute;z-index:3;left:8px;right:8px;top:94px;text-align:center;font-size:13px;font-weight:900;text-shadow:0 2px 3px rgba(0,0,0,.85)}
.msc-cut .duo{position:absolute;z-index:2;left:0;right:0;bottom:80px;height:52%;display:flex;align-items:flex-end;justify-content:center;gap:2%}
.msc-cut .duo img{max-width:46%;max-height:100%;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.5))}
.msc-cut .duo img.a{transform:scaleX(-1);filter:drop-shadow(0 0 14px rgba(253,224,71,.95)) drop-shadow(0 8px 8px rgba(0,0,0,.5))}
.msc-cut .say{position:absolute;z-index:3;left:8px;right:8px;bottom:8px;display:flex;align-items:center;gap:8px;border-radius:14px;background:rgba(15,12,34,.9);border:1.5px solid #fde047;padding:6px 10px}
.msc-cut .say img{width:50px;height:50px;border-radius:50%;object-fit:cover;flex:0 0 auto;border:2px solid #fde047}
.msc-cut .say b{display:block;font-size:11px;color:#fde047}
.msc-cut .say p{margin:0;font-size:13.5px;font-weight:800}
.msc-eff{border-radius:12px;background:rgba(15,12,34,.88);border:1.5px solid #3f3a6b;padding:8px 10px;font-size:12px;display:grid;grid-template-columns:auto 1fr;gap:4px 10px}
.msc-eff b{color:#fbcfe8;white-space:nowrap}
@media (orientation:landscape) and (max-height:520px){
  .msc-wrap{max-width:760px}
  .msc-hero,.msc-cut{min-height:260px}
  .msc-hero .who{height:50%}
  .msc-cut .duo{bottom:70px;height:46%}
  .msc-vs{height:170px}.msc-vs .mon{height:120px}
}
@media (max-width:340px){
  .msc-name{font-size:12px}
  .msc-tag{font-size:8.5px;padding:1px 3px}
  .msc-st{grid-template-columns:30px 1fr 64px 1fr 30px;font-size:12px}
  .msc-hero .big,.msc-cut .word{font-size:46px}
}
`;
function MscEntrantPeek({
  suc,
  s,
  info,
  catalog,
  e,
  isFoe,
  known,
  name,
  no,
  colors,
  onClose
}) {
  const o = isFoe && info.opp || {};
  const DIST = typeof AMBW_DIST !== 'undefined' ? AMBW_DIST : ['零', '近', '中', '遠'];
  const sp = catalog && catalog.species ? catalog.species[e.species] : null;
  const allTechs = sp && Array.isArray(sp.techs) ? sp.techs : [];
  const techs = isFoe ? allTechs.slice(0, Math.max(1, mscNum(o.techs, 2))) : allTechs.slice(0, 3);
  const apt = sp && Array.isArray(sp.apt) ? sp.apt : null;
  const st = o.stats || null;
  const brd = e.breeder && typeof msxBreederLabel === 'function' ? msxBreederLabel(e.breeder, e.rivalKind || o.rivalKind) : '';
  return React.createElement("div", {
    className: "msc-peekwin",
    onClick: onClose,
    "data-msc-peek": isFoe ? 'foe' : 'other'
  }, React.createElement("div", {
    className: "in",
    onClick: ev => ev.stopPropagation()
  }, React.createElement("div", {
    className: "h"
  }, isFoe ? '決勝の相手' : '出場者'), React.createElement("div", {
    className: "top"
  }, React.createElement("span", {
    className: "msc-face big"
  }, React.createElement(MscMyMon, {
    sp: e.species,
    colors: colors
  })), React.createElement("div", {
    className: "nm"
  }, React.createElement("b", null, name), React.createElement("small", null, no, "番人気", e.champ ? '・👑王者' : '', e.rival ? '・ライバル' : ''), brd ? React.createElement("small", null, brd) : null)), isFoe && st ? React.createElement("div", {
    className: "sts"
  }, MSC_STAT_KEYS.map(k => React.createElement("div", {
    key: k
  }, React.createElement("i", null, MSC_STAT_JP[k]), React.createElement("b", null, mscNum(st[k]))))) : null, apt ? React.createElement("div", {
    className: "apt"
  }, React.createElement("i", null, "間合いの適性"), DIST.map((d, k) => React.createElement("span", {
    key: d
  }, d, React.createElement("b", null, apt[k] || '—')))) : null, React.createElement("div", {
    className: "sub"
  }, isFoe ? '使う技' : '覚える技(一部)'), React.createElement("div", {
    className: "tk"
  }, techs.length ? techs.map(t => React.createElement("span", {
    key: t.id
  }, t.kind === 'pow' ? '🏋️' : '📖', t.name, React.createElement("small", null, (t.dist || []).map(d => DIST[d]).join('')))) : React.createElement("span", null, "—")), isFoe ? null : React.createElement("p", {
    className: "nt msx-kp"
  }, known ? 'この大会では戦わない相手です。' : '決勝の相手は、表が決勝まで進むと分かります。', "能力は、決勝の相手だけ見られます"), React.createElement("button", {
    type: "button",
    className: "msc-btn g s cl",
    onClick: onClose,
    "data-msc-peek-close": true
  }, "閉じる")));
}
function MonsucBracket({
  suc,
  s,
  info,
  catalog,
  result: resultProp,
  onFight,
  onResultOnly,
  onClose,
  canSkip
}) {
  const [peek, setPeek] = useState(null);
  const result = resultProp || typeof window !== 'undefined' && window.__MSC_BK_RESULT || null;
  const bk = info.bracket;
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const k = typeof window !== 'undefined' && Number(window.__MSC_BK_T) || 1;
    const up = n => setStage(v => Math.max(v, n));
    const ts = [setTimeout(() => up(1), 1200 * k), setTimeout(() => up(2), 3000 * k), setTimeout(() => up(3), 4800 * k)];
    return () => ts.forEach(clearTimeout);
  }, []);
  const [vh, setVh] = useState(() => typeof window !== 'undefined' ? window.innerHeight : 844);
  useEffect(() => {
    const f = () => setVh(window.innerHeight);
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  if (!bk) return null;
  const Z = '\u200b';
  const E = bk.entrants;
  const st = result ? 3 : stage;
  const no = bk.pop && bk.pop.length === E.length ? bk.pop : monsucPopOrder(suc, s, E);
  const r1 = bk.rounds[0] || [];
  const r2 = bk.rounds[1] || [];
  const fi = bk.final && bk.final[1] || 4;
  const out = i => st >= 1 && !r1.includes(i) || st >= 2 && r1.includes(i) && !r2.includes(i) || result === 'win' && i === fi || result === 'lose' && i === 0;
  const band = vh >= 700;
  const H = Math.max(36, Math.min(68, Math.floor((vh - (band ? 404 : 354)) / 8)));
  const yOf = i => i * H + H / 2;
  const X = [0, 22, 44, 66, 84];
  const W = 90;
  const pair = (a, c, lv) => `M${X[lv]} ${a}H${X[lv + 1]}M${X[lv]} ${c}H${X[lv + 1]}M${X[lv + 1]} ${a}V${c}`;
  const m1 = [0, 1, 2, 3].map(k => (yOf(2 * k) + yOf(2 * k + 1)) / 2);
  const m2 = [0, 1].map(j => (m1[2 * j] + m1[2 * j + 1]) / 2);
  const m3 = (m2[0] + m2[1]) / 2;
  const base = [0, 1, 2, 3].map(k => pair(yOf(2 * k), yOf(2 * k + 1), 0)).concat(pair(m1[0], m1[1], 1), pair(m1[2], m1[3], 1), pair(m2[0], m2[1], 2), `M${X[3]} ${m3}H${X[4]}`);
  const win = [];
  if (st >= 1) r1.forEach((w, k) => win.push({
    d: `M${X[0]} ${yOf(w)}H${X[1]}V${m1[k]}`,
    key: `a${k}`
  }));
  if (st >= 2) r2.forEach((w, j) => win.push({
    d: `M${X[1]} ${m1[2 * j + (w === r1[2 * j] ? 0 : 1)]}H${X[2]}V${m2[j]}`,
    key: `b${j}`
  }));
  if (st >= 3) [0, 1].forEach(j => win.push({
    d: `M${X[2]} ${m2[j]}H${X[3]}`,
    key: `c${j}`
  }));
  if (result === 'win' || result === 'lose') win.push({
    d: `M${X[3]} ${m2[result === 'win' ? 0 : 1]}V${m3}H${X[4]}`,
    key: 'f'
  });
  const foe = E[fi];
  const champ = E.find(e => e.champ) || foe;
  const shownName = (() => {
    const base = E.map(e => e.you ? info.meName : e.name || mscMonName(e.species));
    const keep = E.map((e, i) => Boolean(e.you || i === fi || e.champ || e.rival));
    const used = new Set(base.filter((n, i) => keep[i]));
    const out = base.slice();
    E.forEach((e, i) => {
      if (keep[i]) return;
      let n = base[i];
      for (let k = 2; used.has(n) && k < 10; k++) n = `${base[i]}${['', '', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ'][k]}`;
      used.add(n);
      out[i] = n;
    });
    return out;
  })();
  const nm = e => {
    const i = E.indexOf(e);
    return i >= 0 ? shownName[i] : e.you ? info.meName : e.name || mscMonName(e.species);
  };
  const shownColors = (() => {
    const pal = ['blue', 'green', 'purple', 'orange', 'red', 'teal'];
    const keepFirst = E.map((e, i) => Boolean(e.you || i === fi || e.champ || e.rival));
    const seen = {};
    const out = E.map(e => e.you ? info.colors : e.colors);
    E.map((e, i) => ({
      e,
      i
    })).sort((a, b) => (keepFirst[b.i] ? 1 : 0) - (keepFirst[a.i] ? 1 : 0) || a.i - b.i).forEach(({
      e,
      i
    }) => {
      const k = e.species;
      const n = seen[k] || 0;
      seen[k] = n + 1;
      if (n > 0 && !keepFirst[i] && !mscDyed(out[i])) {
        const c = pal[(n - 1) % pal.length];
        out[i] = [c, c, c];
      }
    });
    return out;
  })();
  const coach = mscAssistant(s.aid);
  const top = E[no.indexOf(1)] || E[0];
  const upsets = r1.filter(w => w !== 0 && w !== fi && no[w] >= 5);
  const foeNo = no[fi];
  const lines = [top.you ? React.createElement(React.Fragment, null, "「", React.createElement("em", null, "1番人気は", Z, " ", info.meName, "!"), Z, " まずは", Z, " 1回戦から", Z, " 見ていこう。", Z, info.meName, "が", Z, " 戦うのは", Z, " 決勝の1戦だよ」") : React.createElement(React.Fragment, null, "「", React.createElement("em", null, "1番人気は", Z, " ", top.champ ? '王者の ' : '', nm(top), "!"), Z, " ", info.meName, "が", Z, " 戦うのは", Z, " 決勝の1戦だよ。", Z, "まずは", Z, " 1回戦を", Z, " 見ていこう」"), upsets.length ? React.createElement(React.Fragment, null, "「", React.createElement("em", null, "大穴!", Z, " ", nm(E[upsets[0]])), " が", Z, " 勝ち上がったぞ!", Z, " ", info.meName, "も", Z, " 1回戦を", Z, " 勝ち上がり!」") : React.createElement(React.Fragment, null, "「1回戦が", Z, " おわったよ。", Z, React.createElement("em", null, info.meName), "は", Z, " 順当に", Z, " 勝ち上がり!」"), foeNo >= 4 ? React.createElement(React.Fragment, null, "「", React.createElement("em", null, "大穴!", Z, " ", nm(foe)), Z, " 決勝まで", Z, " きたぞ!", Z, " ", info.meName, "は", Z, " 準決勝も", Z, " 勝って", Z, " 決勝へ!」") : React.createElement(React.Fragment, null, "「準決勝も", Z, " おわったよ。", Z, React.createElement("em", null, info.meName), "は", Z, " 決勝へ!", Z, " 反対の山からは", Z, " ", React.createElement("em", null, nm(foe)), "」")];
  const champNo1 = no[E.indexOf(champ)] === 1;
  const finalLine = foe.rival ? React.createElement(React.Fragment, null, "「", champNo1 && champ !== foe ? React.createElement(React.Fragment, null, "1番人気は", Z, " 王者の ", nm(champ), "!", Z, " でも、", Z) : null, "決勝の相手は", Z, " ", React.createElement("em", null, "ライバルの ", nm(foe)), " だよ。", Z, "勝てば", Z, " 能力ポイントが1.5倍!」") : foe.champ ? React.createElement(React.Fragment, null, "「決勝の相手は", Z, " 1番人気の王者", Z, " ", React.createElement("em", null, nm(foe)), "!", Z, " ", info.opp && info.opp.note ? `${info.opp.note}、だって。` : '', Z, "ここで勝てば", Z, " 大金星だよ!」") : React.createElement(React.Fragment, null, "「決勝の相手は", Z, " ", React.createElement("em", null, nm(foe)), "!", Z, " あわてずに", Z, " いこうね」");
  return React.createElement("div", {
    className: "msc-wrap",
    "data-msc-bracket": true,
    "data-msc-stage": st
  }, React.createElement("div", {
    className: "msc-top"
  }, React.createElement("button", {
    className: "msc-btn g s",
    "data-msc-close": true,
    onClick: onClose
  }, "← 戻る")), React.createElement("div", {
    className: "msc-panel"
  }, React.createElement("div", {
    className: `msc-venue ${band ? '' : 'low'}`,
    style: band ? {
      backgroundImage: `url(${MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup})`
    } : undefined,
    "data-msc-venue": true
  }, React.createElement("span", {
    className: "msc-ttl"
  }, info.title, " ", MSC_STARS(info.star))), React.createElement("div", {
    className: "msc-bk a"
  }, E.map((e, i) => React.createElement("div", {
    key: i,
    className: `msc-row ${out(i) ? 'out' : ''} ${e.you ? '' : 'tap'}`,
    style: {
      paddingRight: W,
      height: H
    },
    "data-msc-entrant": e.you ? 'you' : i === fi ? 'foe' : i,
    role: e.you ? undefined : 'button',
    tabIndex: e.you ? undefined : 0,
    onClick: e.you ? undefined : () => setPeek(i),
    onKeyDown: e.you ? undefined : ev => {
      if (ev.key === 'Enter' || ev.key === ' ') setPeek(i);
    }
  }, React.createElement("span", {
    className: `msc-no ${no[i] <= 3 ? `p${no[i]}` : ''}`,
    title: `${no[i]}番人気`,
    "aria-label": `${no[i]}番人気`
  }, no[i]), React.createElement("span", {
    className: `msc-name ${e.you ? 'you' : i === fi ? 'foe' : ''}`
  }, React.createElement("span", null, nm(e)), e.you && React.createElement("i", {
    className: "msc-tag you"
  }, "あなた"), e.rival && React.createElement("i", {
    className: "msc-tag rv"
  }, "ライバル"), e.champ && React.createElement("i", {
    className: "msc-tag ch"
  }, "👑王者"), e.you ? null : React.createElement("i", {
    className: "msc-peek",
    "aria-hidden": "true"
  }, "ⓘ")), React.createElement("span", {
    className: `msc-face ${e.you ? 'you' : i === fi ? 'foe' : ''}`
  }, React.createElement(MscMyMon, {
    sp: e.species,
    colors: shownColors[i]
  })))), React.createElement("svg", {
    className: "msc-lines",
    width: W,
    height: H * 8,
    viewBox: `0 0 ${W} ${H * 8}`,
    style: {
      width: W,
      height: H * 8
    }
  }, base.map((d, k) => React.createElement("path", {
    key: k,
    className: "base",
    d: d
  })), win.map(w => React.createElement("path", {
    key: w.key,
    className: "win me",
    d: w.d,
    pathLength: "1"
  }))), React.createElement("div", {
    className: `msc-cupbadge ${result === 'win' ? 'lit' : ''}`,
    style: {
      right: 4
    },
    "aria-label": "優勝"
  }, React.createElement("span", {
    className: "tr"
  }, "🏆"), "WINNER")), React.createElement("div", {
    className: "msc-note in"
  }, st >= 3 ? React.createElement(React.Fragment, null, React.createElement("b", null, "決勝は ", React.createElement("span", {
    className: "nw"
  }, info.meName, " VS ", nm(foe))), "。") : null, React.createElement("span", {
    className: "nw"
  }, "左の数字は人気の順"), React.createElement("span", {
    className: "nw"
  }, "(1が 1番人気)。"))), peek != null && E[peek] ? React.createElement(MscEntrantPeek, {
    suc: suc,
    s: s,
    info: info,
    catalog: catalog,
    e: E[peek],
    isFoe: peek === fi && st >= 3,
    known: st >= 3,
    name: nm(E[peek]),
    no: no[peek],
    colors: shownColors[peek],
    onClose: () => setPeek(null)
  }) : null, React.createElement("div", {
    className: "msc-talk st"
  }, (() => {
    const full = coach && typeof assistantFullBodyImage === 'function' ? typeof msxWearPick === 'function' ? msxWearPick(coach.id, 'happy', e => assistantFullBodyImage(coach, e)) : assistantFullBodyImage(coach, 'happy') : null;
    return React.createElement("span", {
      className: "msc-stand",
      "aria-hidden": "true"
    }, full ? React.createElement("img", {
      src: full,
      alt: ""
    }) : React.createElement("img", {
      className: "face",
      src: mscFace(s.aid),
      alt: ""
    }));
  })(), React.createElement("p", {
    className: "msx-kp"
  }, coach ? React.createElement("b", {
    style: {
      display: 'block',
      fontSize: 11,
      color: '#b45309'
    }
  }, "解説 ", coach.name) : null, st >= 3 ? finalLine : lines[st]), st < 3 ? React.createElement("button", {
    type: "button",
    className: "msc-sk",
    "data-msc-skip": true,
    onClick: () => setStage(3)
  }, "スキップ ⏭") : null), React.createElement("div", {
    className: "msc-foot"
  }, React.createElement("button", {
    className: "msc-btn y s",
    "data-msc-quick": true,
    disabled: !canSkip,
    onClick: () => canSkip && onResultOnly()
  }, "結果だけ見る", canSkip ? React.createElement("small", {
    className: "msc-qsub"
  }, "1度優勝したので使えます") : React.createElement("small", {
    className: "msc-qsub",
    "data-msc-quick-why": true
  }, "1度優勝すると使えます")), React.createElement("button", {
    className: "msc-btn",
    "data-msc-go": true,
    onClick: onFight
  }, "試合へ ▶")));
}
function MonsucBattleCard({
  suc,
  s,
  info,
  catalog,
  odds,
  noSulk,
  onReady,
  onResultOnly,
  onBack,
  canSkip
}) {
  const [tab, setTab] = useState('st');
  const o = info.opp || {};
  const me = s.stats || {};
  const op = o.stats || {};
  const mx = Math.max(1, ...MSC_STAT_KEYS.map(k => Math.max(mscNum(me[k]), mscNum(op[k])))) * 1.08;
  const venue = MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup;
  const aptOf = (sp, me) => me && typeof suc.aptGradesOf === 'function' ? suc.aptGradesOf(s) : catalog && catalog.species[sp] && catalog.species[sp].apt || ['C', 'C', 'C', 'C'];
  const techsOf = (sp, ids) => {
    const all = catalog && catalog.species[sp] && catalog.species[sp].techs || [];
    return ids.map(id => all.find(t => t.id === id)).filter(Boolean);
  };
  const myTechs = typeof suc.techsOfRun === 'function' ? suc.techsOfRun(s) : techsOf(s.species, Array.isArray(s.techs) ? s.techs : []);
  const foeTechs = (catalog && catalog.species[o.species] && catalog.species[o.species].techs || []).slice(0, Math.max(1, mscNum(o.techs, 2)));
  const loy = typeof suc.loyalOf === 'function' ? suc.loyalOf(s) : 0;
  const sumMe = MSC_STAT_KEYS.reduce((a, k) => a + mscNum(me[k]), 0);
  const brdLabel = o.breeder ? msxBreederLabel(o.breeder, o.rivalKind) : '';
  const brdLong = brdLabel.length > 9;
  const ahead = MSC_STAT_KEYS.map(k => ({
    k,
    d: mscNum(me[k]) - mscNum(op[k])
  })).filter(x => x.d > 0).sort((a, b) => b.d - a.d).slice(0, 2);
  const apt = aptOf(s.species, true);
  const rankOf = g => ['M', 'SS+', 'SS', 'S+', 'S', 'A', 'B', 'C', 'D', 'E', 'F', 'G'].indexOf(g) < 0 ? 99 : ['M', 'SS+', 'SS', 'S+', 'S', 'A', 'B', 'C', 'D', 'E', 'F', 'G'].indexOf(g);
  const bestD = apt.map((g, d) => ({
    g,
    d
  })).sort((a, b) => rankOf(a.g) - rankOf(b.g))[0] || {
    d: 1
  };
  const distWord = ['くっついた間合い', '近い間合い', '中くらいの間合い', '遠い間合い'][bestD.d];
  const allAhead = MSC_STAT_KEYS.every(k => mscNum(me[k]) > mscNum(op[k]));
  const reach = monsucReachOf(myTechs.length ? myTechs : (catalog && catalog.species[s.species] && catalog.species[s.species].techs || []).filter(t => t.start));
  const foeApt = aptOf(o.species);
  const foeBest = foeApt.map((g, d) => ({
    g,
    d
  })).sort((a, b) => rankOf(a.g) - rankOf(b.g))[0] || {
    d: 1
  };
  const noReach = [0, 1, 2, 3].filter(d => !reach[d]);
  const kindOf = ts => {
    const p = ts.filter(x => x.kind === 'pow').length;
    const w = ts.filter(x => x.kind === 'wise').length;
    return p === w ? null : p > w ? 'pow' : 'wise';
  };
  const other = k => k === 'pow' ? 'wise' : 'pow';
  const foeKind = kindOf(foeTechs);
  const myKind = kindOf(myTechs);
  const kindWhy = foeKind && mscNum(op[foeKind]) < mscNum(op[other(foeKind)]) * 0.7 ? React.createElement(React.Fragment, null, "相手の技は ", React.createElement("em", null, MSC_STAT_JP[foeKind], "技"), "が中心。相手の", MSC_STAT_JP[foeKind], "は低めで、こちらへの痛手は小さいよ!") : myKind && mscNum(me[myKind]) < mscNum(me[other(myKind)]) * 0.7 ? React.createElement(React.Fragment, null, "こちらの技は ", React.createElement("em", null, MSC_STAT_JP[myKind], "技"), "が中心。", MSC_STAT_JP[myKind], "が低めで、痛手を与えにくいよ…") : null;
  const hint = loy < 40 && !noSulk ? React.createElement(React.Fragment, null, "忠誠が ", loy, " だと、", React.createElement("em", null, "意味不明な行動"), "で 技を出さない番が あるよ…") : kindWhy ? kindWhy : noReach.includes(foeBest.d) ? React.createElement(React.Fragment, null, "相手の得意な", AMBW_DIST[foeBest.d], "の間合いに、", React.createElement("em", null, "届く技が無い"), "よ。入られたら 動いて離れよう!") : allAhead ? React.createElement(React.Fragment, null, "6つの能力は ", React.createElement("em", null, "どれも"), " 勝ってる! ", distWord, "で 押していこう!") : ahead.length ? React.createElement(React.Fragment, null, ahead.map(x => MSC_STAT_JP[x.k]).join('と'), "は 勝ってる! ", React.createElement("em", null, distWord), " で押していこう!") : React.createElement(React.Fragment, null, "能力は 相手が上…。", React.createElement("em", null, distWord), " で 技を当てていこう!");
  const aptRow = (sp, me) => {
    const gs = aptOf(sp, me);
    const order = me ? [0, 1, 2, 3] : [3, 2, 1, 0];
    return React.createElement("div", {
      className: "msc-apt"
    }, order.map(d => React.createElement("span", {
      key: d,
      className: ['S+', 'SS', 'SS+', 'M'].includes(gs[d]) ? 'S' : gs[d]
    }, AMBW_DIST[d])));
  };
  return React.createElement("div", {
    className: "msc-wrap",
    "data-msc-card": true
  }, React.createElement("div", {
    className: "msc-top"
  }, React.createElement("button", {
    className: "msc-btn g s",
    onClick: onBack
  }, "← 戻る"), React.createElement("b", null, info.title, " ", MSC_STARS(info.star), "・1戦")), React.createElement("div", {
    className: "msc-vs",
    style: {
      backgroundImage: `url(${venue})`
    }
  }, React.createElement("div", {
    className: "mon a"
  }, (() => {
    const im = React.createElement(MscMyMon, {
      sp: s.species,
      colors: info.colors
    });
    const k = s.awake && typeof msxKiraOf === 'function' ? msxKiraOf(s.awake) : null;
    return k && typeof cardKiraWrap === 'function' ? cardKiraWrap(k, im, {
      src: mscMonImg(s.species),
      calm: typeof msxAwCalm === 'function' && msxAwCalm()
    }) : im;
  })()), React.createElement("div", {
    className: "mon b"
  }, React.createElement(MscMyMon, {
    sp: o.species,
    colors: o.colors
  })), React.createElement("div", {
    className: "vs"
  }, "VS"), React.createElement("div", {
    className: "nm a"
  }, React.createElement("span", null, info.meName)), React.createElement("div", {
    className: "nm b"
  }, React.createElement("span", {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4
    }
  }, o.rival ? React.createElement(MsxRivalOwnerIcon, {
    rival: msxRivalFaceOf(s.rivals, o),
    size: 20
  }) : null, o.name || mscMonName(o.species)), o.champ && React.createElement("i", {
    className: "msc-tag ch"
  }, "👑王者"), o.rival && React.createElement("i", {
    className: "msc-tag rv"
  }, "ライバル"))), React.createElement("div", {
    className: "msc-fc",
    "data-msc-forecast": true
  }, React.createElement("span", {
    className: `p ${odds ? odds.key : ''}`,
    "data-msc-odds": odds ? odds.win : ''
  }, React.createElement("small", null, "予想"), React.createElement("b", null, odds ? odds.label : '…'), odds ? React.createElement("small", null, "オートで ", odds.n, "回中 ", odds.win, "勝") : null), React.createElement("span", null, React.createElement("small", null, "相手の得意"), React.createElement("b", null, AMBW_DIST[foeBest.d])), React.createElement("span", {
    "data-msc-reach": reach.map(x => x ? 1 : 0).join('')
  }, React.createElement("small", null, "技が届く"), React.createElement("b", {
    className: "r"
  }, AMBW_DIST.map((dn, d) => React.createElement("i", {
    key: dn,
    className: reach[d] ? 'y' : ''
  }, dn))))), React.createElement("div", {
    className: "msc-fcnote",
    "data-msc-dist-note": true
  }, "間合いは 零(くっつく)・近・中・遠 の順に離れます"), React.createElement("div", {
    className: "msc-tabs"
  }, [['st', 'ステータス'], ['tech', '技'], ['abl', '能力']].map(([k, l]) => React.createElement("button", {
    key: k,
    "data-msc-tab": k,
    className: tab === k ? 'on' : '',
    onClick: () => setTab(k)
  }, l))), React.createElement("div", {
    className: "msc-sheet grow",
    key: tab
  }, tab === 'st' && React.createElement(React.Fragment, null, MSC_STAT_KEYS.map((k, j) => {
    const a = mscNum(me[k]);
    const b = mscNum(op[k]);
    return React.createElement("div", {
      key: k,
      className: "msc-st",
      "data-msc-stat": k
    }, React.createElement("b", {
      className: a >= b ? 'up' : ''
    }, a, typeof msxStatRankOf === 'function' ? React.createElement("i", {
      className: msxStatRankCls(a)
    }, msxStatRankOf(a)) : null), React.createElement("div", {
      className: "msc-bar l"
    }, React.createElement("i", {
      style: {
        width: `${Math.round(a / mx * 100)}%`,
        animationDelay: `${j * 0.07}s`,
        '--bc': typeof MSX_STAT_COLOR !== 'undefined' ? MSX_STAT_COLOR[k] : undefined
      }
    })), React.createElement("span", {
      className: "lab"
    }, MSC_STAT_ICON[k], " ", MSC_STAT_JP[k]), React.createElement("div", {
      className: "msc-bar r"
    }, React.createElement("i", {
      style: {
        width: `${Math.round(b / mx * 100)}%`,
        animationDelay: `${j * 0.07}s`,
        '--bc': typeof MSX_STAT_COLOR !== 'undefined' ? MSX_STAT_COLOR[k] : undefined
      }
    })), React.createElement("b", {
      className: b > a ? 'up' : ''
    }, typeof msxStatRankOf === 'function' ? React.createElement("i", {
      className: msxStatRankCls(b)
    }, msxStatRankOf(b)) : null, b));
  }), React.createElement("div", {
    className: "msc-st"
  }, React.createElement("b", null, mscNum(s.pop)), React.createElement("div", {
    className: "msc-bar l"
  }, React.createElement("i", {
    style: {
      width: `${mscNum(s.pop)}%`,
      animationDelay: '.45s'
    }
  })), React.createElement("span", {
    className: "lab"
  }, "⭐ 人気"), Number.isFinite(o.pop) ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msc-bar r"
  }, React.createElement("i", {
    style: {
      width: `${o.pop}%`,
      animationDelay: '.45s'
    }
  })), React.createElement("b", {
    className: o.pop > mscNum(s.pop) ? 'up' : ''
  }, o.pop)) : React.createElement(React.Fragment, null, React.createElement("div", null), React.createElement("b", null))), React.createElement("div", {
    className: "msc-st"
  }, React.createElement("b", null, loy), React.createElement("div", {
    className: "msc-bar l"
  }, React.createElement("i", {
    style: {
      width: `${loy}%`,
      animationDelay: '.5s'
    }
  })), React.createElement("span", {
    className: "lab"
  }, "🤝 忠誠"), Number.isFinite(o.loy) ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msc-bar r"
  }, React.createElement("i", {
    style: {
      width: `${o.loy}%`,
      animationDelay: '.5s'
    }
  })), React.createElement("b", {
    className: o.loy > loy ? 'up' : ''
  }, o.loy)) : React.createElement(React.Fragment, null, React.createElement("div", null), React.createElement("b", null))), React.createElement("div", {
    className: "msc-aptrow"
  }, aptRow(s.species, true), React.createElement("span", {
    className: "lab"
  }, "間合いの適性"), aptRow(o.species))), tab === 'tech' && React.createElement("div", {
    className: "msc-tl"
  }, React.createElement("div", null, myTechs.length ? myTechs.map(t => React.createElement("span", {
    key: t.id
  }, t.kind === 'pow' ? '🏋️' : '📖', t.name, React.createElement("small", null, (t.dist || []).map(d => AMBW_DIST[d]).join('')))) : React.createElement("span", null, "—")), React.createElement("div", null, foeTechs.length ? foeTechs.map(t => React.createElement("span", {
    key: t.id
  }, t.kind === 'pow' ? '🏋️' : '📖', t.name, React.createElement("small", null, (t.dist || []).map(d => AMBW_DIST[d]).join('')))) : React.createElement("span", null, "—"))), tab === 'abl' && React.createElement("div", {
    className: "msc-tl"
  }, React.createElement("div", null, React.createElement("span", null, "能力の合計 ", sumMe), React.createElement("span", null, "技 ", myTechs.length, "つ"), React.createElement("span", null, "Lv ", mscNum(s.lv, 1)), React.createElement("span", null, "間合い"), aptRow(s.species, true)), React.createElement("div", null, React.createElement("span", null, o.champ ? '大会の王者' : o.rival ? 'ライバル' : '大会の常連'), React.createElement("span", null, "技 ", foeTechs.length, "つ"), React.createElement("span", {
    className: brdLong ? 'msc-brd-wrap' : ''
  }, o.breeder ? brdLong ? React.createElement(React.Fragment, null, "育てた人 ", React.createElement("em", {
    className: "msc-lbl"
  }, msxBreederLabel('', o.rivalKind)), o.breeder) : `育てた人 ${brdLabel}` : '育てた人 —'), React.createElement("span", null, "間合い"), aptRow(o.species)))), React.createElement("div", {
    className: "msc-hint"
  }, React.createElement("img", {
    src: mscFace(s.aid),
    alt: ""
  }), React.createElement("span", {
    style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
  }, hint)), React.createElement("div", {
    className: "msc-foot"
  }, React.createElement("button", {
    className: "msc-btn y s",
    "data-msc-quick": true,
    disabled: !canSkip,
    onClick: () => canSkip && onResultOnly()
  }, "結果だけ見る", canSkip ? null : React.createElement("small", {
    className: "msc-qsub",
    "data-msc-quick-why": true
  }, "1度優勝すると使えます")), React.createElement("button", {
    className: "msc-btn",
    "data-msc-ready": true,
    onClick: onReady
  }, "試合へ ▶")));
}
function MonsucCutin({
  s,
  info,
  onGo
}) {
  const sp = MSC_SPECIAL[s.aid] || {
    word: '集中!',
    sub: '特別な1話の効き目が かがやいた'
  };
  const coach = mscAssistant(s.aid);
  const o = info.opp || {};
  return React.createElement("div", {
    className: "msc-wrap",
    "data-msc-cutin": true
  }, React.createElement("div", {
    className: "msc-cut",
    style: {
      backgroundImage: `url(${MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup})`
    }
  }, React.createElement("div", {
    className: "msc-rays"
  }), React.createElement("div", {
    className: "word"
  }, sp.word), React.createElement("div", {
    className: "sub"
  }, sp.sub), React.createElement("div", {
    className: "duo"
  }, React.createElement(MscMyMon, {
    className: "a",
    sp: s.species,
    colors: info.colors
  }), React.createElement(MscMyMon, {
    sp: o.species,
    colors: o.colors
  })), React.createElement("div", {
    className: "say"
  }, React.createElement("img", {
    src: mscFace(s.aid, 'happy'),
    alt: ""
  }), React.createElement("div", null, React.createElement("b", null, coach ? coach.name : ''), React.createElement("p", null, MSC_LINE[s.aid] || '「いっしょに がんばろう!」')))), React.createElement("div", {
    className: "msc-eff"
  }, React.createElement("b", null, "効いているあいだ"), React.createElement("span", null, info.title, "の この1戦だけ"), React.createElement("b", null, "効き目"), React.createElement("span", null, info.buffRows.join('・') || '—')), React.createElement("div", {
    className: "msc-foot"
  }, React.createElement("button", {
    className: "msc-btn",
    "data-msc-go": true,
    onClick: onGo
  }, "試合へ ▶")));
}
function MscPanel({
  side,
  team,
  frame,
  maxHp,
  info,
  s,
  buffed
}) {
  const i = frame.act[side];
  const m = team.members[i] || team.members[0];
  const hp = Math.max(0, frame.hp[side][i] || 0);
  const mx = maxHp[side][i] || 1;
  const g = frame.g[side];
  const o = info.opp || {};
  return React.createElement("div", {
    className: `msc-mp ${side === 'A' ? 'a' : 'b'}`,
    "data-msc-panel": side
  }, React.createElement("div", {
    className: "h"
  }, side === 'A' ? React.createElement("img", {
    src: mscFace(s.aid),
    alt: ""
  }) : null, React.createElement("span", null, m.name, side === 'B' && o.breeder ? React.createElement("small", null, " ・", msxBreederLabel(o.breeder, o.rivalKind)) : null, side === 'A' && buffed ? React.createElement("i", {
    className: "msc-buff"
  }, "✨ 特別な1話") : null)), React.createElement("div", {
    className: "bars"
  }, React.createElement("div", null, React.createElement("div", {
    className: `ambw-bar ${hp / mx < 0.3 ? 'low' : ''}`
  }, React.createElement("i", {
    style: {
      width: `${Math.round(hp / mx * 100)}%`
    }
  })), React.createElement("div", {
    className: "ambw-gbar"
  }, React.createElement("i", {
    style: {
      width: `${Math.max(0, Math.min(100, g))}%`
    }
  }), [25, 50, 75].map(x => React.createElement("u", {
    key: x,
    style: {
      left: `${x}%`
    }
  })))), React.createElement("div", {
    className: "num"
  }, hp, React.createElement("small", null, "/", mx), React.createElement("br", null), React.createElement("small", null, "ガッツ ", Math.round(g)))));
}
function MonsucMatchSkip({
  won,
  onEnd
}) {
  useEffect(() => {
    const t = setTimeout(() => onEnd(won), 900);
    return () => clearTimeout(t);
  }, []);
  return React.createElement("div", {
    className: "msc-wrap",
    "data-msc-match-skip": true
  }, React.createElement("p", {
    className: "msc-note",
    style: {
      textAlign: 'center',
      marginTop: 40
    }
  }, "試合中…"));
}
function MonsucCupWin({
  suc,
  s,
  info,
  match,
  out,
  onNext
}) {
  const o = info.opp || {};
  const rows = Array.isArray(out && out.rows) ? out.rows : [...(out && out.prize ? [{
    i: '💰',
    k: '賞金',
    v: `+${out.prize}G`
  }] : []), ...(out && out.tickets ? [{
    i: '🎫',
    k: '修行チケット',
    v: `+${out.tickets}`
  }] : []), ...(out && out.title ? [{
    i: '🏅',
    k: '称号',
    v: `「${out.title}」`
  }] : [])];
  const coach = mscAssistant(s.aid);
  const SUM = Array.isArray(suc && suc.SUMMIT) ? suc.SUMMIT : [];
  const mid = info.kind === 'summit' && Number.isInteger(info.round) && info.round < SUM.length - 1;
  const winWord = mid ? '勝ち抜け!' : '優勝!';
  const nextName = mid && SUM[info.round + 1] ? String(SUM[info.round + 1].name || '').replace(/^ヒーローズファイナル\s*/, '') : '';
  const POP_K = ['能力', '忠誠度', '人気'];
  const pops = rows.filter(r => POP_K.includes(r.k)).flatMap(r => r.k === '能力' ? String(r.v).split('・') : [`${r.k} ${r.v}`]).filter(Boolean);
  const isBand = r => r.big && /ランク|称号/.test(r.k);
  const band = rows.filter(r => !POP_K.includes(r.k) && isBand(r));
  const small = rows.filter(r => !POP_K.includes(r.k) && !isBand(r));
  return React.createElement("div", {
    className: "msc-wrap",
    "data-msc-win": true
  }, React.createElement("div", {
    className: "msc-hero win hi",
    "data-msc-win-hero": true,
    style: {
      backgroundImage: `url(${MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup})`
    }
  }, React.createElement("div", {
    className: "msc-rays"
  }), React.createElement("div", {
    className: "big",
    "data-msc-win-word": true
  }, winWord), React.createElement("div", {
    className: "who"
  }, (() => {
    const im = React.createElement(MscMyMon, {
      sp: s.species,
      colors: info.colors
    });
    const k = s.awake && typeof msxKiraOf === 'function' ? msxKiraOf(s.awake) : null;
    return k && typeof cardKiraWrap === 'function' ? cardKiraWrap(k, im, {
      src: mscMonImg(s.species),
      calm: typeof msxAwCalm === 'function' && msxAwCalm()
    }) : im;
  })()), React.createElement("div", {
    className: "sub",
    "data-msc-win-sub": true
  }, React.createElement("span", {
    className: "nw"
  }, info.title, MSC_STARS(info.star)), " ", React.createElement("span", {
    className: "nw"
  }, "1戦目"), " ", React.createElement("span", {
    className: "nw"
  }, o.name || mscMonName(o.species), "に勝ち", match && match.r ? `(${match.r.rounds}ラウンド)` : '')), pops.length ? React.createElement("div", {
    className: "msc-pops",
    "data-msc-win-pops": true
  }, pops.map((t, k) => React.createElement("b", {
    key: k,
    style: {
      animationDelay: `${0.6 + k * 0.32}s`
    }
  }, t))) : null, info.rival && React.createElement("div", {
    className: "rival"
  }, React.createElement("span", null, "ライバルの ", o.name || mscMonName(o.species), " にも 勝った!"), React.createElement("em", null, "能力ポイント1.5倍"))), band.map((r, k) => React.createElement("div", {
    key: `b${k}`,
    className: "msc-rw big band",
    "data-msc-win-band": true,
    style: {
      animationDelay: `${0.6 + pops.length * 0.32 + k * 0.2}s`
    }
  }, React.createElement("span", {
    className: "i"
  }, r.i), React.createElement("span", {
    className: "k"
  }, r.k, /ランク/.test(r.k) ? React.createElement("em", null, "UP!") : null), React.createElement("span", {
    className: "v"
  }, r.v))), small.length ? React.createElement("div", {
    className: "msc-rws",
    "data-msc-win-small": true
  }, small.map((r, k) => React.createElement("div", {
    key: k,
    className: "msc-rw sm",
    style: {
      animationDelay: `${0.9 + pops.length * 0.32 + k * 0.08}s`
    }
  }, React.createElement("span", {
    className: "i"
  }, r.i), React.createElement("span", {
    className: "k"
  }, r.k), React.createElement("span", {
    className: "v"
  }, r.v)))) : null, React.createElement("div", {
    className: "msc-talk"
  }, React.createElement("img", {
    src: mscFace(s.aid, 'happy'),
    alt: ""
  }), React.createElement("p", null, coach ? React.createElement("b", {
    style: {
      display: 'block',
      fontSize: 11,
      color: '#b45309'
    }
  }, coach.name) : null, info.rival ? '「ライバルに勝った! 能力ポイントが 1.5倍だよ!」' : mid ? `「${info.meName}、勝ち抜けだよ! つぎは${nextName || '次の戦'}!」` : `「${info.meName}、やったね! 優勝だよ!」`)), React.createElement("div", {
    className: "msc-foot"
  }, React.createElement("button", {
    className: "msc-btn",
    "data-msc-next": true,
    onClick: onNext
  }, "次へ ▶")));
}
function MonsucCupLose({
  suc,
  s,
  info,
  match,
  onRematch,
  onGiveUp,
  onSkipAnim
}) {
  const o = info.opp || {};
  const b = s.battle || {};
  const left = Math.max(0, mscNum(suc.REMATCH && suc.REMATCH.max, 3) - mscNum(s.rematchUsed));
  const has = k => mscNum(s.items && s.items[k]);
  const can = k => typeof suc.canRematch === 'function' ? suc.canRematch(s, k) : has(k) > 0 && left > 0;
  const summit = b.kind === 'summit';
  const coach = mscAssistant(s.aid);
  const why = (() => {
    if (!match || !match.r) return '';
    const t = match.r.log.filter(x => x.ev === 'tech' && x.side === 'B' && x.hit);
    return t.length ? `${t[t.length - 1].name}が 効いてたね…` : 'あと少しだったね…';
  })();
  const lossWhy = match && match.r ? monsucLossWhy(match.r.log, info.meName) : null;
  return React.createElement("div", {
    className: "msc-wrap",
    "data-msc-lose": true
  }, React.createElement("div", {
    className: "msc-hero lose",
    style: {
      backgroundImage: `url(${MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup})`
    }
  }, React.createElement("div", {
    className: "big"
  }, "負けた…"), React.createElement("div", {
    className: "sub"
  }, info.title, " ", MSC_STARS(info.star), "・", o.name || mscMonName(o.species), " に 負け"), React.createElement("div", {
    className: "who"
  }, (() => {
    const im = React.createElement(MscMyMon, {
      sp: s.species,
      colors: info.colors
    });
    const k = s.awake && typeof msxKiraOf === 'function' ? msxKiraOf(s.awake) : null;
    return k && typeof cardKiraWrap === 'function' ? cardKiraWrap(k, im, {
      src: mscMonImg(s.species),
      calm: typeof msxAwCalm === 'function' && msxAwCalm()
    }) : im;
  })())), lossWhy ? React.createElement("div", {
    className: "msc-why",
    "data-msc-loss-why": true
  }, React.createElement("b", null, "負けたわけ"), React.createElement("span", {
    style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
  }, typeof jaWrap === 'function' ? jaWrap(lossWhy) : lossWhy)) : null, React.createElement("div", {
    className: "msc-again"
  }, React.createElement("h3", null, "時をもどして、やり直す?"), React.createElement("p", null, "やり直せるのは 1回の育成で", mscNum(suc.REMATCH && suc.REMATCH.max, 3), "回まで・", React.createElement("em", null, "残り ", left, "/", mscNum(suc.REMATCH && suc.REMATCH.max, 3))), React.createElement("button", {
    className: "msc-pick sand",
    "data-msc-rematch": "sand",
    disabled: !can('sand'),
    onClick: () => onRematch('sand')
  }, React.createElement("img", {
    src: "images/success/items/hourglass.png",
    alt: ""
  }), React.createElement("span", null, "時渡りの砂時計で やり直す", React.createElement("small", null, can('sand') ? '同じ相手と もう1度' : mscRematchNg(left, has('sand')))), React.createElement("b", {
    className: "n",
    "aria-label": `持っている数 ${has('sand')}`
  }, React.createElement("small", null, "×"), has('sand'))), React.createElement("button", {
    className: "msc-pick rain",
    "data-msc-rematch": "rainbow",
    disabled: !can('rainbow'),
    onClick: () => onRematch('rainbow')
  }, React.createElement("img", {
    src: "images/success/items/hourglass-rainbow.png",
    alt: ""
  }), React.createElement("span", null, "虹の時渡りの砂時計で 相手を変えて やり直す", React.createElement("small", null, !can('rainbow') ? mscRematchNg(left, has('rainbow')) : info.rival ? '同じライバルと もう1度' : 'ちがう相手と 戦える')), React.createElement("b", {
    className: "n",
    "aria-label": `持っている数 ${has('rainbow')}`
  }, React.createElement("small", null, "×"), has('rainbow'))), React.createElement("button", {
    className: "msc-pick quit",
    "data-msc-giveup": true,
    onClick: onGiveUp
  }, summit ? 'あきらめる(ヒーローズファイナルは ここまで)' : info.star >= 2 ? 'あきらめる(準優勝の ごほうびを もらう)' : 'あきらめる')), React.createElement("div", {
    className: "msc-talk"
  }, React.createElement("img", {
    src: mscFace(s.aid, 'sad'),
    alt: ""
  }), React.createElement("p", null, coach ? React.createElement("b", {
    style: {
      display: 'block',
      fontSize: 11,
      color: '#b45309'
    }
  }, coach.name) : null, "「おしかった! ", why, " もう1回 いく?」")));
}
const mscRematchNg = (left, n) => left <= 0 ? '今回の育成では もう使えない(やり直しは使い切った)' : n <= 0 ? '持っていないので 使えない' : '今は 使えない';
function MonsucCupShow(props) {
  const {
    s
  } = props;
  const b = s && s.battle || {};
  return React.createElement(MonsucCupShowInner, _extends({
    key: [s && s.id, s && s.turn, b.kind, b.id, b.round, b.retry, b.again, b.reroll].join('|')
  }, props));
}
function MonsucCupShowInner({
  suc,
  s,
  me,
  settle,
  onRematch,
  onNext,
  onClose,
  startAt,
  previewOut,
  fight,
  opp,
  title,
  autoOnly,
  onPhase
}) {
  const [engine, setEngine] = useState(typeof window !== 'undefined' ? window.ASSISTANT_MASMON_BATTLE || null : null);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState(startAt || 'bracket');
  const [out, setOut] = useState(startAt === 'win' ? previewOut || {} : null);
  const rootRef = useRef(null);
  if (typeof useMhBattleBgmHold === 'function') useMhBattleBgmHold(phase === 'cutin' || phase === 'match');
  useEffect(() => {
    if (typeof onPhase === 'function') onPhase(phase);
  }, [phase]);
  useEffect(() => {
    let alive = true;
    if (!engine && typeof ambwLoadEngine === 'function') ambwLoadEngine().then(x => {
      if (!alive) return;
      if (x) setEngine(x);else setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (rootRef.current) rootRef.current.scrollTop = 0;
  }, [phase]);
  const info = useMemo(() => {
    if (!s || !s.battle) return null;
    const i1 = monsucCupInfo(suc, s, me);
    const i0 = me && Array.isArray(me.colors) ? {
      ...i1,
      colors: me.colors.slice(0, 6)
    } : i1;
    const i = title ? {
      ...i0,
      title
    } : i0;
    return opp && typeof opp === 'object' ? {
      ...i,
      opp: {
        ...(i.opp || {}),
        ...opp
      }
    } : i;
  }, [suc, s]);
  const catalog = useMemo(() => {
    if (!engine || typeof engine.buildCatalog !== 'function') return null;
    try {
      return monsucBattleCatalog(engine, suc);
    } catch (_) {
      return null;
    }
  }, [engine, suc]);
  const fightRes = (() => {
    if (typeof fight !== 'function') return undefined;
    try {
      return fight(s) || null;
    } catch (_) {
      return null;
    }
  })();
  const match = useMemo(() => {
    if (!info) return null;
    if (typeof fight === 'function') {
      if (!fightRes) return null;
      try {
        const f = fightRes;
        const won = Boolean(f.won != null ? f.won : f.r && f.r.winner === 'A');
        const input = !autoOnly && f.input && f.input.teamA && f.input.teamB ? f.input : null;
        return {
          ...f,
          won,
          input,
          r: f.r && Array.isArray(f.r.log) && f.teamA && f.teamB ? f.r : null
        };
      } catch (_) {
        return null;
      }
    }
    if (!engine || !catalog) return null;
    try {
      const m = monsucCupMatch(engine, catalog, suc, s, me, info);
      const input = autoOnly ? null : {
        ...MONSUC_MATCH_RULE,
        ...monsucMoveAtkRule(),
        seed: m.seed,
        catalog,
        teamA: m.teamA,
        teamB: m.teamB,
        balance: 'A',
        ...(m.buffs ? {
          buffs: {
            A: m.buffs
          }
        } : {})
      };
      return {
        ...m,
        won: m.r.winner === 'A',
        input
      };
    } catch (_) {
      return null;
    }
  }, [engine, catalog, info, fightRes]);
  const oddsInput = fightRes && fightRes.input || match && match.input || null;
  const odds = useMemo(() => engine && oddsInput ? monsucOdds(engine, oddsInput) : null, [engine, oddsInput]);
  const [played, setPlayed] = useState(null);
  const shown = played && played.result ? {
    ...match,
    r: played.result
  } : match;
  const finish = (won, extra) => {
    if (extra && extra.result) setPlayed(extra);
    if (won) {
      const o = typeof settle === 'function' ? settle(true) : null;
      setOut(o || {});
      setPhase('win');
    } else setPhase('lose');
  };
  const canSkip = typeof suc.canSkip === 'function' && suc.canSkip(s);
  let body = null;
  if (!info) body = React.createElement("p", {
    className: "msc-note"
  }, "大会が見つかりませんでした");else if (phase === 'bracket') body = React.createElement(MonsucBracket, {
    suc: suc,
    s: s,
    info: info,
    catalog: catalog,
    canSkip: canSkip,
    onClose: onClose,
    onFight: () => setPhase('card'),
    onResultOnly: () => canSkip && match && finish(match.won)
  });else if (phase === 'card') body = React.createElement(MonsucBattleCard, {
    suc: suc,
    s: s,
    info: info,
    catalog: catalog,
    odds: odds,
    noSulk: Boolean(oddsInput && oddsInput.buffs && oddsInput.buffs.A && oddsInput.buffs.A.noSulk || info.buffs && info.buffs.noSulk),
    canSkip: canSkip,
    onBack: () => setPhase('bracket'),
    onReady: () => setPhase(info.buffs || info.buffRows.length ? 'cutin' : 'match'),
    onResultOnly: () => canSkip && match && finish(match.won)
  });else if (phase === 'cutin') body = React.createElement(MonsucCutin, {
    s: s,
    info: info,
    onGo: () => setPhase('match')
  });else if (phase === 'match') {
    const canPlay = match && match.input && engine && typeof engine.createMatch === 'function';
    body = canPlay ? React.createElement(MonsucArena, {
      s: s,
      info: info,
      engine: engine,
      input: match.input,
      onEnd: finish
    }) : match && match.r ? React.createElement(MonsucArena, {
      s: s,
      info: info,
      watch: match,
      onEnd: finish
    }) : match ? React.createElement(MonsucMatchSkip, {
      won: match.won,
      onEnd: finish
    }) : React.createElement("p", {
      className: "msc-note"
    }, failed ? '試合を読み込めませんでした。もう1度開いてください' : '試合の準備をしています…');
  } else if (phase === 'win') body = React.createElement(MonsucCupWin, {
    suc: suc,
    s: s,
    info: info,
    match: shown,
    out: out,
    onNext: () => onNext && onNext(out)
  });else if (phase === 'lose') body = React.createElement(MonsucCupLose, {
    suc: suc,
    s: s,
    info: info,
    match: shown,
    onRematch: k => onRematch && onRematch(k),
    onGiveUp: () => {
      const o = typeof settle === 'function' ? settle(false) : null;
      if (onNext) onNext(o);
    }
  });
  return React.createElement("div", {
    className: "msc-root ambw-root",
    ref: rootRef,
    "data-msc-root": true,
    "data-msc-phase": phase
  }, React.createElement("style", null, AMBW_CSS, MSC_CSS), body);
}
const ASSISTANT_MASMON_CHEER_KEY = 'mh_assistant_masmon_cheer_v1';
const AMGC_NUM = Object.freeze({
  mastery: 1,
  bond: 5,
  perDay: 3,
  soloMult: 0.5,
  friendDays: 7
});
const amgcOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonCheer === true && typeof amgtOn === 'function' && amgtOn();
const amgcOkAid = aid => typeof aid === 'string' && /^[a-z]{2,12}$/.test(aid);
const amgcInt = (v, d, lo, hi) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d;
const normalizeAssistantMasmonCheer = raw => {
  const out = {
    v: 1,
    day: {},
    fr: -1
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (raw.day && typeof raw.day === 'object' && !Array.isArray(raw.day)) for (const [aid, x] of Object.entries(raw.day)) {
    if (!amgcOkAid(aid) || !x || typeof x !== 'object') continue;
    out.day[aid] = {
      d: amgcInt(x.d, -1, -1, 1e7),
      n: amgcInt(x.n, 0, 0, 99),
      s: [...new Set((Array.isArray(x.s) ? x.s : []).filter(n => Number.isInteger(n) && n >= 0))].slice(-12)
    };
  }
  out.fr = amgcInt(raw.fr, -1, -1, 1e7);
  return out;
};
const AMGC_STORE = {
  state: normalizeAssistantMasmonCheer(null),
  loaded: false,
  subs: new Set(),
  set(next) {
    this.state = next;
    this.subs.forEach(f => {
      try {
        f(next);
      } catch (_) {}
    });
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    this._p = this._p || (async () => {
      let raw = null;
      try {
        raw = typeof storeGet === 'function' ? await storeGet(ASSISTANT_MASMON_CHEER_KEY, null, false) : null;
      } catch (_) {}
      this.loaded = true;
      this.set(normalizeAssistantMasmonCheer(raw));
      return this.state;
    })();
    return this._p;
  }
};
const amgcSave = next => {
  if (!AMGC_STORE.loaded) return false;
  AMGC_STORE.set(next);
  try {
    if (typeof storeSet === 'function') storeSet(ASSISTANT_MASMON_CHEER_KEY, next, false);
  } catch (_) {}
  return true;
};
if (typeof window !== 'undefined') setTimeout(() => {
  try {
    if (amgcOn()) AMGC_STORE.load();
  } catch (_) {}
}, 0);
const amgcToday = (now = Date.now()) => amgtSlotDay(amgtSlotOf(now));
const amgcRowsOf = aid => {
  try {
    return typeof assistantMasmonRowsOf === 'function' && typeof ASSISTANT_MASMON_STORE !== 'undefined' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, aid).filter(t => t && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[t.monster]) : [];
  } catch (_) {
    return [];
  }
};
const amgcPartnerOk = aid => {
  try {
    return typeof assistantPartnerOkNow === 'function' ? assistantPartnerOkNow(aid) !== false : true;
  } catch (_) {
    return true;
  }
};
const amgcLife = () => typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state && ASSISTANT_LIFE_STORE.state.life || null;
const amgcAtBattle = (aid, life = amgcLife()) => {
  try {
    const w = typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, aid) : null;
    return !!(w && w.place === AMGT_PLACE);
  } catch (_) {
    return false;
  }
};
const AMGC_KIND_SENTENCE = Object.freeze({
  pow: 'ちからを伸ばす修行',
  wise: 'かしこさを伸ばす修行',
  hit: '命中を伸ばす修行',
  eva: '回避を伸ばす修行',
  tough: '防御を伸ばす修行',
  real: '実戦で技を磨く修行'
});
const amgcSparOf = (aid, now = Date.now()) => {
  const fr = AMGC_STORE.state.fr;
  if (fr >= 0 && amgcToday(now) - fr < AMGC_NUM.friendDays) return 'friend';
  if (amgcRowsOf(aid).length >= 2) return 'own';
  return 'solo';
};
const amgcSparMult = aid => {
  try {
    return amgcOn() && AMGC_STORE.loaded && amgcSparOf(aid) === 'solo' ? AMGC_NUM.soloMult : 1;
  } catch (_) {
    return 1;
  }
};
const amgcNoteFriend = (found, now = Date.now()) => {
  if (!found || !AMGC_STORE.loaded) return;
  const d = amgcToday(now);
  if (AMGC_STORE.state.fr === d) return;
  amgcSave({
    ...AMGC_STORE.state,
    fr: d
  });
};
const amgcLastShugyo = (aid, now = Date.now()) => {
  const rows = amgcRowsOf(aid);
  const mons = (AMGT_STORE.state.mons || {})[aid] || {};
  let best = null;
  for (const row of rows) {
    const me = mons[amgtKeyOf(row)];
    const x = me && me.log[me.log.length - 1];
    if (x && (!best || x.s > best.log.s)) best = {
      row,
      key: amgtKeyOf(row),
      me,
      log: x
    };
  }
  if (best) best.today = amgtSlotDay(best.log.s) === amgcToday(now);
  return best;
};
const amgcTechName = (monster, id) => (AMGT_SENSE.find(x => x[0] === id) || [])[1] || (amgtTechsOf(monster).find(t => t.id === id) || {}).name || '';
const assistantMasmonTrainRowInfo = (aid, now = Date.now()) => {
  if (!amgcOn() || !amgcOkAid(aid) || !amgcPartnerOk(aid)) return null;
  const rows = amgcRowsOf(aid);
  if (!rows.length) return null;
  const last = amgcLastShugyo(aid, now);
  let today = null;
  if (last && last.today) {
    const g = last.log.g || {};
    const mainId = Object.keys(g).sort((a, b) => g[b] - g[a])[0];
    today = {
      nick: last.row.nick || '',
      monster: last.row.monster,
      kindText: AMGC_KIND_SENTENCE[last.log.k] || '',
      kind: (AMGT_KINDS[last.log.k] || {}).name || '',
      act: (AMGT_KINDS[last.log.k] || {}).act || '',
      learned: last.log.l ? amgcTechName(last.row.monster, last.log.l) : '',
      main: mainId ? amgcTechName(last.row.monster, mainId) : '',
      gain: mainId ? g[mainId] : 0,
      fail: !!last.log.f
    };
  }
  const st = AMGC_STORE.state.day[aid];
  const d = amgcToday(now);
  const used = st && st.d === d ? st.n : 0;
  const life = amgcLife();
  const thisMove = !!(st && st.d === d && life && Number.isInteger(life.abs) && st.s.includes(life.abs));
  const left = Math.max(0, AMGC_NUM.perDay - used);
  const why = !AMGC_STORE.loaded ? '読み込み中です' : !amgcAtBattle(aid, life) ? 'モンヒロバトルにいるときにできます' : left <= 0 ? '今日はもう応援しました(朝4時に戻ります)' : thisMove ? '次の時間帯にまた応援できます' : null;
  return {
    today,
    last: last ? {
      nick: last.row.nick || '',
      today: last.today
    } : null,
    left,
    perDay: AMGC_NUM.perDay,
    canCheer: !why,
    why,
    spar: amgcSparOf(aid, now)
  };
};
const assistantMasmonCheer = (aid, via = 'cheer', now = Date.now()) => {
  const info = assistantMasmonTrainRowInfo(aid, now);
  if (!info) return {
    ok: false,
    why: 'off'
  };
  if (!info.canCheer) return {
    ok: false,
    why: info.why
  };
  if (!AMGT_STORE.loaded) return {
    ok: false,
    why: '読み込み中です'
  };
  const life = amgcLife();
  if (!life || !Number.isInteger(life.abs)) return {
    ok: false,
    why: '読み込み中です'
  };
  const rows = amgcRowsOf(aid);
  const last = amgcLastShugyo(aid, now);
  const row = (last && last.today ? last.row : null) || rows.slice().sort((a, b) => a.slot - b.slot)[0];
  const e = typeof amgEntryOf === 'function' ? amgEntryOf(aid, row) : null;
  const {
    next,
    me
  } = amgtEnsure(AMGT_STORE.state, aid, row, e);
  const tid = me.learn.slice().sort((a, b) => (me.m[a] || 0) - (me.m[b] || 0) || a.localeCompare(b))[0];
  let from = 0,
    to = 0;
  if (tid) {
    from = me.m[tid] || 0;
    to = Math.min(100, from + AMGC_NUM.mastery);
    me.m[tid] = to;
  }
  if (amgtSave(next) === false) return {
    ok: false,
    why: '読み込み中です'
  };
  const d = amgcToday(now);
  const st0 = AMGC_STORE.state.day[aid];
  const st = st0 && st0.d === d ? st0 : {
    d,
    n: 0,
    s: []
  };
  amgcSave({
    ...AMGC_STORE.state,
    day: {
      ...AMGC_STORE.state.day,
      [aid]: {
        d,
        n: st.n + 1,
        s: [...st.s, life.abs].slice(-12)
      }
    }
  });
  try {
    if (typeof assistantLifeAddBondWithFx === 'function') assistantLifeAddBondWithFx(aid, 'lifeCheer', AMGC_NUM.bond);
  } catch (_) {}
  return {
    ok: true,
    via,
    nick: row.nick || '',
    tech: tid ? amgcTechName(row.monster, tid) : '',
    from,
    to,
    bond: AMGC_NUM.bond,
    left: Math.max(0, AMGC_NUM.perDay - st.n - 1)
  };
};
const AMGC_HOST = {
  open: null,
  subs: new Set(),
  set(v) {
    this.open = v;
    this.subs.forEach(f => {
      try {
        f(v);
      } catch (_) {}
    });
  }
};
const assistantMasmonTrainWatchOpen = aid => {
  if (!amgcOn() || !amgcOkAid(aid) || !amgcPartnerOk(aid) || !amgcRowsOf(aid).length) return false;
  AMGC_HOST.set({
    assistantId: aid,
    at: Date.now()
  });
  return true;
};
function AssistantMasmonTrainWatchHost() {
  const [open, setOpen] = useState(AMGC_HOST.open);
  useEffect(() => {
    const f = v => setOpen(v);
    AMGC_HOST.subs.add(f);
    return () => {
      AMGC_HOST.subs.delete(f);
      if (!AMGC_HOST.subs.size) AMGC_HOST.open = null;
    };
  }, []);
  if (!open) return null;
  return React.createElement(AssistantMasmonTrainWatch, {
    key: open.at,
    assistantId: open.assistantId,
    onClose: () => AMGC_HOST.set(null)
  });
}
const amgcFoeOf = async (engine, aid, mineKey) => {
  try {
    if (typeof masmonPvpFriends === 'function' && typeof masmonPvpEntriesOf === 'function') {
      const r = await masmonPvpFriends();
      const f = r && r.ok ? r.friends.find(x => x.registered) : null;
      if (f) {
        amgcNoteFriend(true);
        const rows = await masmonPvpEntriesOf([f.friendId]);
        const t = rows && rows[0] && rows[0].team;
        const m = t && Array.isArray(t.members) ? t.members[0] : null;
        if (m) return {
          kind: 'friend',
          label: `${f.name || 'フレンド'}の${m.name || ''}`,
          team: {
            assistantId: rows[0].assistant_id,
            tactics: Number.isFinite(t.tactics) ? t.tactics : 40,
            members: [m]
          }
        };
      }
    }
  } catch (_) {}
  const others = ambbUnitsOf(engine, aid, amgcRowsOf(aid).filter(r => amgtKeyOf(r) !== mineKey)).sort((a, b) => b.total - a.total);
  if (others[0]) return {
    kind: 'own',
    label: others[0].row.nick || '',
    team: {
      assistantId: aid,
      tactics: ambbTacticsOf(aid, [others[0].row]),
      members: [others[0].unit]
    }
  };
  return {
    kind: 'solo',
    label: '',
    team: null
  };
};
function AssistantMasmonTrainWatch({
  assistantId,
  onClose
}) {
  const aid = assistantId;
  const who = typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST.find(a => a.id === aid) || null;
  const [engine, setEngine] = useState(typeof window !== 'undefined' ? window.ASSISTANT_MASMON_BATTLE || null : null);
  const [battle, setBattle] = useState(null);
  const [pos, setPos] = useState(0);
  const [speed, setSpeed] = useState('hl');
  const [done, setDone] = useState(false);
  const [gift, setGift] = useState(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [foeSheet, setFoeSheet] = useState(null);
  const [bg, setBg] = useState(() => typeof msaBgRead === 'function' ? msaBgRead() : 'arena');
  const reduce = useMemo(() => typeof msaReduce === 'function' ? msaReduce() : false, []);
  const last = amgcLastShugyo(aid);
  const row = last ? last.row : amgcRowsOf(aid).slice().sort((a, b) => a.slot - b.slot)[0];
  useEffect(() => {
    let alive = true;
    if (!engine && typeof ambwLoadEngine === 'function') ambwLoadEngine().then(e => {
      if (!alive) return;
      if (e) setEngine(e);else setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!engine || !row || battle) return undefined;
    let alive = true;
    (async () => {
      try {
        if (typeof amgTick === 'function') await amgTick(aid);
      } catch (_) {}
      let catalog = null;
      try {
        catalog = engine.buildCatalog({
          ALL_PLAYER_MONSTERS,
          ASSISTANT_MASMON_TECHS: ambwTechTable()
        });
      } catch (_) {}
      const mine = ambbUnitsOf(engine, aid, [row])[0];
      if (!catalog || !mine) {
        if (alive) setFailed(true);
        return;
      }
      const foe = await amgcFoeOf(engine, aid, amgtKeyOf(row));
      if (!alive) return;
      const teamA = {
        assistantId: aid,
        tactics: ambbTacticsOf(aid, [row]),
        members: [mine.unit]
      };
      if (!foe.team) {
        const T = amgtTechsOf(row.monster);
        const own = (mine.unit.techs || []).map(x => typeof x === 'string' ? T.find(t => t.id === x) : x).filter(Boolean);
        setBattle({
          solo: true,
          teamA,
          techs: (own.length ? own : T.filter(t => t.learn && t.learn.start)).slice(0, 4)
        });
        return;
      }
      const seed = `amgc-${aid}-${last ? last.log.s : 0}`;
      let r;
      try {
        r = engine.simulate({
          seed,
          catalog,
          teamA,
          teamB: foe.team,
          balance: 'A',
          trace: true
        });
      } catch (_) {
        setFailed(true);
        return;
      }
      const st = r.log[0] || {};
      setBattle({
        r,
        frames: ambwFramesOf(r.log),
        maxHp: {
          A: st.aHp || [],
          B: st.bHp || []
        },
        moves: {
          A: st.aMoves || [],
          B: st.bMoves || []
        },
        teamA,
        teamB: foe.team,
        foe,
        catalog
      });
    })();
    return () => {
      alive = false;
    };
  }, [engine]);
  const len = battle ? battle.solo ? battle.techs.length + 1 : battle.r.log.length : 0;
  const sf = speed === 'x2' ? 0.55 : 1;
  useEffect(() => {
    if (!battle || done || paused) return undefined;
    if (pos >= len - 1) {
      const t = setTimeout(() => setDone(true), 800);
      return () => clearTimeout(t);
    }
    const next = () => {
      let n = pos + 1;
      if (!battle.solo && speed === 'hl') while (n < len - 1 && !ambwIsHighlight(battle.r.log[n], battle.maxHp)) n++;
      return n;
    };
    let ms = 1100;
    if (!battle.solo && typeof msaStepMs === 'function') {
      const cur = battle.r.log[pos] || {};
      ms = Math.round(msaStepMs(cur, cur.side === 'B' ? battle.teamB : battle.teamA, reduce, battle.r.log, sf) * sf);
    }
    const t = setTimeout(() => setPos(next()), ms);
    return () => clearTimeout(t);
  }, [battle, pos, speed, done, paused]);
  const info = assistantMasmonTrainRowInfo(aid);
  useEffect(() => {
    if (done && !gift) setGift(assistantMasmonCheer(aid, 'watch'));
  }, [done]);
  const g = last ? last.log.g || {} : {};
  const gains = Object.entries(g).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const me = last ? last.me : null;
  const aimNames = gains.map(([k]) => amgcTechName(row.monster, k));
  const learnedName = last && last.log.l ? amgcTechName(row.monster, last.log.l) : '';
  const growNames = aimNames.filter(n => n && n !== learnedName);
  const aim = learnedName ? `新しい技「${learnedName}」を覚えるための練習試合${growNames.length ? `(${growNames.join('・')}の熟練も伸ばします)` : ''}` : growNames.length ? `「${growNames.join('」「')}」の技の熟練度を伸ばす練習試合` : '技の熟練を伸ばす練習試合';
  const faceOf = aId => {
    const a = typeof ASSISTANT_LIST !== 'undefined' ? ASSISTANT_LIST.find(x => x.id === aId) : null;
    return a ? {
      a,
      src: assistantFaceSrc(a, 'normal')
    } : null;
  };
  const stageBlock = () => {
    if (failed) return React.createElement("p", {
      className: "ambw-small",
      style: {
        padding: 24,
        textAlign: 'center'
      }
    }, "練習試合を読み込めませんでした。もう1度開いてください");
    if (!battle) return React.createElement("p", {
      className: "ambw-small",
      style: {
        padding: 24,
        textAlign: 'center'
      },
      "data-amgc-loading": true
    }, "練習の相手を探しています…");
    if (battle.solo) {
      const tch = battle.techs[Math.min(pos, battle.techs.length - 1)] || {};
      return React.createElement("div", {
        className: "ambw-ring",
        "data-amgc-solo": true
      }, React.createElement("div", {
        className: "ambw-stage"
      }, React.createElement("div", {
        key: `a-${pos}`,
        className: "ambw-f ambw-lungeA"
      }, React.createElement("img", {
        className: "ambw-flip",
        src: ALL_PLAYER_MONSTERS[row.monster].imgUrl,
        alt: ""
      }), React.createElement("em", null, row.nick)), React.createElement("div", {
        className: "ambw-gap",
        style: {
          width: 44
        }
      }), React.createElement("div", {
        className: "ambw-f",
        "data-amgc-shadow": true
      }, React.createElement("img", {
        src: ALL_PLAYER_MONSTERS[row.monster].imgUrl,
        alt: "",
        style: {
          filter: 'brightness(.15) drop-shadow(0 0 6px #a78bfa)'
        }
      }), React.createElement("em", null, "かげ"))), tch.name && React.createElement("div", {
        key: `s-${pos}`,
        className: `ambw-cut ${tch.kind || 'pow'}`
      }, React.createElement("small", null, "ひとりで型の稽古"), React.createElement("b", null, tch.name)));
    }
    if (typeof MsaStage !== 'function') return null;
    const log = battle.r.log,
      frames = battle.frames,
      f = frames[Math.min(pos, frames.length - 1)] || frames[0],
      e = log[pos] || {};
    const teams = {
      A: battle.teamA,
      B: battle.teamB
    };
    const nm = (side, i) => {
      const t = teams[side];
      const ms = t && t.members || [];
      const m = ms[Number.isFinite(i) ? i : f.act[side]] || ms[0];
      return m && m.name || '';
    };
    let call = null;
    if (typeof msaCallOf === 'function') for (let q = pos; q >= Math.max(1, pos - 2) && !call; q--) {
      const c = msaCallOf(log, frames, q, battle.maxHp, nm);
      if (c) call = {
        ...c,
        at: q
      };
    }
    const foeFace = faceOf(battle.teamB.assistantId),
      meFace = faceOf(aid);
    const foeLine = battle.foe.kind === 'friend' ? battle.foe.label : `${foeFace ? foeFace.a.name : ''}の${battle.foe.label}`;
    const venue = typeof msaVenueBg === 'function' ? msaVenueBg('cup', bg) : null;
    const st0 = log[0] || {},
      mvB = (st0.bMoves || [])[f.act.B],
      mbB = battle.teamB.members ? battle.teamB.members[f.act.B] : null;
    const itemsB = typeof ambwTechItems === 'function' && Array.isArray(mvB) ? ambwTechItems(battle.catalog, mbB, mvB) : null;
    const hitAtB = (t, d) => {
      const v = battle.catalog && typeof ambwHitPct === 'function' ? ambwHitPct(battle.catalog, teams, 'B', {
        ...f,
        d
      }, t.id) : null;
      return v != null ? v : t.hit;
    };
    const foeOn = Boolean(itemsB && itemsB.length && !done);
    const tools = React.createElement(React.Fragment, null, React.createElement("button", {
      type: "button",
      className: "msa-pause",
      "data-amgc-pause": true,
      "aria-label": paused ? 'つづける' : '一時停止',
      onClick: () => setPaused(v => !v)
    }, paused ? '▶' : '⏸'), AMBW_SPEEDS.filter(x => x.id === 'hl' || x.id === 'x2').map(x => React.createElement("button", {
      key: x.id,
      type: "button",
      className: speed === x.id ? 'on' : '',
      "data-amgc-speed": x.id,
      onClick: () => {
        setSpeed(x.id);
        setPaused(false);
      }
    }, x.label)), typeof MsaBgToggle === 'function' ? React.createElement(MsaBgToggle, {
      bg: bg,
      onChange: setBg
    }) : null, React.createElement("button", {
      type: "button",
      "data-amgc-skip": true,
      onClick: () => {
        setPos(Math.max(0, len - 1));
        setDone(true);
      }
    }, "⏭ 結果へ"));
    return React.createElement(MsaMatchView, {
      className: "amgc-wrap",
      mode: "watch",
      fitMin: typeof window !== 'undefined' && window.innerWidth < 360 ? 220 : 300,
      attrs: {
        'data-amgc-match': '',
        'data-msa-pos': pos
      },
      head: React.createElement("div", {
        className: "amgc-side foe",
        "data-amgc-side": "foe"
      }, foeFace ? React.createElement("img", {
        src: foeFace.src,
        alt: ""
      }) : null, React.createElement("span", null, React.createElement("small", null, "練習相手"), React.createElement("b", null, foeLine))),
      foe: foeOn ? {
        list: itemsB,
        rep: msaRepIds(itemsB, null),
        dist: f.d,
        guts: f.g.B,
        lastMove: typeof msaLastTechOf === 'function' ? msaLastTechOf(log, pos, 'B') : null,
        hitAt: hitAtB,
        danger: typeof msaFoeDangerOf === 'function' ? msaFoeDangerOf(itemsB, f.d, hitAtB) : 0,
        onOpen: d => setFoeSheet(d)
      } : null,
      stage: React.createElement(MsaStage, {
        log: log,
        frames: frames,
        pos: pos,
        teams: teams,
        venueImg: venue,
        ended: done,
        win: battle.r.winner,
        introTitle: "練習試合",
        speedF: sf,
        fill: true,
        wide: true,
        lite: speed === 'hl'
      }),
      say: call ? React.createElement("div", {
        key: `call-${call.at}`,
        className: `msa-call ${call.k}`,
        "data-msa-call": call.k
      }, "🎙 ", call.t) : msaSay(e, nm),
      why: React.createElement("div", {
        className: "amgc-side me msa-why",
        "data-amgc-side": "me"
      }, meFace ? React.createElement("img", {
        src: meFace.src,
        alt: ""
      }) : null, React.createElement("span", null, React.createElement("small", null, "修行中"), React.createElement("b", null, who ? who.name : '', "の", row.nick))),
      tools: tools,
      overlay: foeSheet != null && itemsB && typeof MsaTechSheet === 'function' ? React.createElement(MsaTechSheet, {
        title: `${nm('B')}(練習相手)の${AMBW_DIST[foeSheet]}の技`,
        list: itemsB,
        d: foeSheet,
        dist: f.d,
        rep: msaRepIds(itemsB, null),
        hitAt: hitAtB,
        onClose: () => setFoeSheet(null)
      }) : null
    });
  };
  return React.createElement("div", {
    className: "ambw-root amgc-root",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 9000,
      overflowY: 'auto',
      background: 'linear-gradient(180deg,#221a44,#141026 40%)',
      color: '#fff',
      padding: 'calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left))',
      display: 'flex',
      flexDirection: 'column'
    }
  }, React.createElement("style", null, AMBW_CSS, `
.amgc-root>*{flex-shrink:0}
.amgc-root>.msa.msa-mv{flex:none;height:auto}
.amgc-root .msa-mv .msa-tools button{white-space:nowrap;font-size:11.5px}
.amgc-root .msa-mv .msa-tools button[data-amgc-speed=hl]{flex:1.5}
.amgc-root .msa-mv .msa-tools button[data-amgc-skip]{flex:1.3}
.amgc-root .msa-mv .msa-tools button.msa-bgsw{flex:1.5}
@media (max-width:359.98px){.amgc-root .msa-mv .msa-tools{gap:3px}.amgc-root .msa-mv .msa-tools button{font-size:10.5px}}
.amgc-head{display:block;color:#fde68a}.amgc-head span{display:inline-block;white-space:nowrap}.amgc-head .who{margin-top:2px;font-size:12.5px;color:#fde68a}
.amgc-side{display:flex;align-items:center;gap:8px;padding:4px 10px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566}
.amgc-side.me{border-color:#f472b6}.amgc-side.foe{border-color:#38bdf8}
.amgc-side img{width:30px;height:30px;border-radius:50%;object-fit:cover;object-position:top;background:#312e5a;flex:none}
.amgc-side span{display:flex;flex-direction:column;min-width:0}.amgc-side small{font-size:10px;color:#a5b4fc}.amgc-side b{font-size:13px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
.amgc-aim{margin:0 0 6px;padding:6px 10px;border-radius:12px;background:#312e5a;border:1px solid #6b64a8;font-size:12px;font-weight:800;line-height:1.45}
.amgc-aim b{color:#fde68a}
`), React.createElement("div", {
    className: "ambw-row",
    style: {
      marginBottom: 6
    }
  }, React.createElement("button", {
    className: "ambw-btn2",
    "data-amgc-close": true,
    onClick: onClose
  }, "← 戻る"), React.createElement("b", {
    style: {
      flex: 1,
      fontSize: 15,
      color: '#a5f3fc'
    }
  }, "👀 ", who ? who.name : '', "の修行"), React.createElement("span", {
    className: "ambw-small",
    "data-amgc-foe": battle ? battle.solo ? 'solo' : battle.foe.kind : ''
  }, battle ? battle.solo ? 'ひとりで稽古' : '練習試合' : '練習試合')), React.createElement("div", {
    className: "amgc-aim",
    "data-amgc-aim": true
  }, "🎯 ", React.createElement("b", null, "狙い"), ": ", row ? `${row.nick}の${aim}` : aim), stageBlock(), battle && battle.solo ? React.createElement("div", {
    className: "ambw-ctl",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    className: "ambw-btn2",
    "data-amgc-pause": true,
    onClick: () => setPaused(v => !v)
  }, paused ? '▶' : '⏸'), AMBW_SPEEDS.filter(s => s.id === 'hl' || s.id === 'x2').map(s => React.createElement("button", {
    key: s.id,
    className: speed === s.id ? 'ambw-btn' : 'ambw-btn2',
    onClick: () => {
      setSpeed(s.id);
      setPaused(false);
    }
  }, s.label)), typeof msaBgWrite === 'function' && React.createElement("button", {
    className: "ambw-btn2",
    "data-msa-bg": bg,
    "aria-label": "背景を切り替える",
    onClick: () => {
      const nx = bg === 'stadium' ? 'arena' : 'stadium';
      msaBgWrite(nx);
      setBg(nx);
    }
  }, bg === 'stadium' ? '🏟️' : '🏛️'), React.createElement("button", {
    className: "ambw-btn2",
    "data-amgc-skip": true,
    onClick: () => {
      setPos(Math.max(0, len - 1));
      setDone(true);
    }
  }, "⏭ 結果へ")) : null, battle && !battle.solo && battle.foe && battle.foe.kind === 'friend' && React.createElement("p", {
    className: "ambw-small",
    style: {
      textAlign: 'center'
    }
  }, "フレンドが練習相手です(編成を見つけてから7日間は、この相手として数えます)"), battle && battle.solo && React.createElement("p", {
    className: "ambw-small",
    style: {
      textAlign: 'center'
    }
  }, "いまはひとりで稽古中なので、修行の伸びが半分になります。👀で見るか、マスモンをもう1体迎えると相手ができます(フレンドが相手になるのは、編成を見つけてから7日間です)"), !done && battle && !failed ? React.createElement("div", {
    className: "ambw-card",
    "data-amgc-result-wait": true,
    style: {
      textAlign: 'center'
    }
  }, React.createElement("b", {
    style: {
      color: '#fde68a',
      fontSize: 12.5
    }
  }, "🥋 試合が終わると、今日の修行の結果が出ます")) : React.createElement("div", {
    className: "ambw-card",
    "data-amgc-result": true
  }, React.createElement("b", {
    className: "amgc-head"
  }, React.createElement("span", null, "🥋 ", last ? last.today ? '今日の修行の結果' : '前回の修行の結果' : 'まだ修行していません'), last ? React.createElement("span", {
    className: "who",
    style: {
      display: 'block'
    }
  }, React.createElement("span", null, row.nick), " ", React.createElement("span", null, "― ", AMGC_KIND_SENTENCE[last.log.k] || (AMGT_KINDS[last.log.k] || {}).name || '')) : null), last && last.log.l && React.createElement("p", {
    "data-amgc-learned": true,
    style: {
      margin: '4px 0 0',
      fontWeight: 800
    }
  }, React.createElement("span", {
    style: {
      background: '#fbbf24',
      color: '#111',
      borderRadius: 6,
      padding: '0 4px',
      fontSize: 10
    }
  }, "NEW"), " 新しい技「", amgcTechName(row.monster, last.log.l), "」を覚えた"), gains.map(([k, n]) => {
    const to = me ? me.m[k] || 0 : 0;
    const from = Math.max(0, to - n);
    return React.createElement("p", {
      key: k,
      "data-amgc-gain": k,
      style: {
        margin: '3px 0 0',
        fontSize: 12,
        fontWeight: 800
      }
    }, React.createElement("span", {
      style: {
        whiteSpace: 'nowrap'
      }
    }, "技の熟練度"), " ", React.createElement("span", {
      style: {
        whiteSpace: 'nowrap'
      }
    }, amgcTechName(row.monster, k)), " ", React.createElement("span", {
      style: {
        whiteSpace: 'nowrap'
      }
    }, from, "→", to, "(+", n, ")"), " ", React.createElement("span", {
      style: {
        color: '#fde68a',
        whiteSpace: 'nowrap'
      }
    }, "熟練の段: ", amgtRankOf(from) === amgtRankOf(to) ? amgtRankOf(to) : `${amgtRankOf(from)}→${amgtRankOf(to)}`));
  }), gift && gift.ok && React.createElement("p", {
    "data-amgc-gift": true,
    style: {
      margin: '6px 0 0',
      color: '#fdba74',
      fontWeight: 900
    }
  }, who ? who.name : '', "「見に来てくれてうれしいです！」 🥋 ", gift.nick, " ", gift.tech, " 技の熟練度 +", gift.to - gift.from, " ・ 💗 +", gift.bond), done && gift && !gift.ok && info && info.why && React.createElement("p", {
    className: "ambw-small",
    style: {
      marginTop: 6
    },
    "data-amgc-nogift": true
  }, info.why)));
}
const ASSISTANT_MASMON_RANCH_KEY = 'mh_assistant_masmon_ranch_v1';
const AMGR_NUM = Object.freeze({
  light: [3, 6],
  heavyMain: [8, 12],
  heavySub: [2, 4],
  heavyDown: [2, 4],
  heavyFat: 10,
  serverDayBond: 200,
  serverDay: 40
});
const AMGR_TICKET = Object.freeze({
  light: 'training_ticket',
  heavy: 'training_ticket_l'
});
const AMGR_TICKET_NAME = Object.freeze({
  light: 'トレーニングチケット',
  heavy: '重トレーニングチケット'
});
const AMGR_DOWN = Object.freeze({
  life: 'wise',
  pow: 'eva',
  wise: 'pow',
  hit: 'tough',
  eva: 'tough',
  tough: 'eva'
});
const amgrOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonRanchTicket === true && typeof amgOn === 'function' && amgOn();
const amgrOkAid = aid => typeof aid === 'string' && /^[a-z]{2,12}$/.test(aid);
const amgrStatName = k => (AMG_STATS.find(s => s[0] === k) || [])[1] || '';
const normalizeAssistantMasmonRanch = raw => {
  const out = {
    v: 1,
    used: {},
    mon: {},
    gain: {},
    last: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (raw.used && typeof raw.used === 'object' && !Array.isArray(raw.used)) for (const [aid, xs] of Object.entries(raw.used)) {
    if (amgrOkAid(aid) && Array.isArray(xs)) out.used[aid] = [...new Set(xs.filter(n => Number.isInteger(n) && n >= 0))].slice(-12);
  }
  if (raw.mon && typeof raw.mon === 'object' && !Array.isArray(raw.mon)) for (const [aid, m] of Object.entries(raw.mon)) {
    if (!amgrOkAid(aid) || !m || typeof m !== 'object' || Array.isArray(m)) continue;
    const o = {};
    for (const [key, d] of Object.entries(m).slice(-16)) if (/^[1-8]:\w{2,40}$/.test(key) && Number.isInteger(d) && d >= 0) o[key] = d;
    out.mon[aid] = o;
  }
  if (raw.gain && typeof raw.gain === 'object' && !Array.isArray(raw.gain)) for (const [aid, m] of Object.entries(raw.gain)) {
    if (!amgrOkAid(aid) || !m || typeof m !== 'object' || Array.isArray(m)) continue;
    const o = {};
    for (const [key, x] of Object.entries(m).slice(-16)) if (/^[1-8]:\w{2,40}$/.test(key) && x && Number.isInteger(x.d) && x.d >= 0 && Number.isFinite(x.n) && x.n >= 0) o[key] = {
      d: x.d,
      n: Math.min(9999, Math.round(x.n))
    };
    out.gain[aid] = o;
  }
  if (raw.last && typeof raw.last === 'object' && !Array.isArray(raw.last)) for (const [aid, x] of Object.entries(raw.last)) {
    if (!amgrOkAid(aid) || !x || typeof x !== 'object' || !Number.isInteger(x.a)) continue;
    const rows = (Array.isArray(x.rows) ? x.rows : []).filter(r => r && AMG_KEYS.includes(r.k) && Number.isFinite(r.from) && Number.isFinite(r.to)).slice(0, 3).map(r => ({
      k: r.k,
      from: amgClamp(Math.round(r.from), 0, AMG_MAX),
      to: amgClamp(Math.round(r.to), 0, AMG_MAX)
    }));
    out.last[aid] = {
      a: x.a,
      nick: typeof x.nick === 'string' ? x.nick.slice(0, 24) : '',
      kind: x.kind === 'heavy' ? 'heavy' : 'light',
      rows
    };
  }
  return out;
};
const AMGR_STORE = {
  state: normalizeAssistantMasmonRanch(null),
  loaded: false,
  subs: new Set(),
  set(next) {
    this.state = next;
    this.subs.forEach(f => {
      try {
        f(next);
      } catch (_) {}
    });
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    this._p = this._p || (async () => {
      let raw = null;
      try {
        raw = typeof storeGet === 'function' ? await storeGet(ASSISTANT_MASMON_RANCH_KEY, null, false) : null;
      } catch (_) {}
      this.loaded = true;
      this.set(normalizeAssistantMasmonRanch(raw));
      return this.state;
    })();
    return this._p;
  }
};
const amgrSave = next => {
  if (!AMGR_STORE.loaded) return false;
  AMGR_STORE.set(next);
  try {
    if (typeof storeSet === 'function') storeSet(ASSISTANT_MASMON_RANCH_KEY, next, false);
  } catch (_) {}
  return true;
};
if (typeof window !== 'undefined') setTimeout(() => {
  try {
    if (amgrOn()) AMGR_STORE.load();
  } catch (_) {}
}, 0);
const amgrLife = () => typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state && ASSISTANT_LIFE_STORE.state.life || null;
const amgrAtRanch = (aid, life = amgrLife()) => {
  try {
    const w = typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, aid) : null;
    return !!(w && w.place === 'ranch');
  } catch (_) {
    return false;
  }
};
const amgrPartnerOk = aid => {
  try {
    return typeof assistantPartnerOkNow === 'function' ? assistantPartnerOkNow(aid) !== false : true;
  } catch (_) {
    return true;
  }
};
const amgrRowsOf = aid => {
  try {
    return typeof assistantMasmonRowsOf === 'function' && typeof ASSISTANT_MASMON_STORE !== 'undefined' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, aid).filter(t => t && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[t.monster]).sort((a, b) => a.slot - b.slot) : [];
  } catch (_) {
    return [];
  }
};
const amgrSeed = () => typeof ASSISTANT_MASMON_STORE !== 'undefined' && ASSISTANT_MASMON_STORE.state && ASSISTANT_MASMON_STORE.state.seed || '';
const amgrTickets = kind => {
  try {
    const f = typeof ASSISTANT_LIFE_LINKS !== 'undefined' && ASSISTANT_LIFE_LINKS ? ASSISTANT_LIFE_LINKS.ticketCount : null;
    const n = typeof f === 'function' ? Number(f(AMGR_TICKET[kind])) : 0;
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  } catch (_) {
    return 0;
  }
};
const amgrToday = (now = Date.now()) => amgSlotDay(amgSlotOf(now));
const amgrAskOf = (aid, abs) => {
  const rows = amgrRowsOf(aid);
  if (!rows.length) return null;
  const rnd = assistantMasmonRng(`${amgrSeed()}|${aid}|ranch-ask|${abs}`);
  const row = rows[Math.floor(rnd() * rows.length)];
  const e = typeof amgEntryOf === 'function' ? amgEntryOf(aid, row) : null;
  const kind = typeof assistantMasmonGrowKind === 'function' ? assistantMasmonGrowKind(row.grow) : '';
  const want = [...new Set([...(AMG_POLICY[kind] || []), ...((AMG_TRAIT[aid] || {}).like || [])])].filter(k => !e || e.st[k] < AMG_MAX);
  let k = want.length ? want[Math.floor(rnd() * want.length)] : '';
  if (!k) k = e ? AMG_KEYS.filter(x => e.st[x] < AMG_MAX).sort((a, b) => e.st[a] - e.st[b])[0] || '' : AMG_KEYS[Math.floor(rnd() * AMG_KEYS.length)];
  return k ? {
    row,
    k
  } : null;
};
const AMGR_ASK_VOICE = {
  mua: {
    v: ['{n}の{s}、鍛えたいんだけど！ まぢ気になるー', '{n}の{s}あげたいぢゃん！ 手伝ってｗ', 'ねね、{n}の{s}鍛えよー♪'],
    ticket: 'チケット、使ってくれる？ おねがい♪'
  },
  kiki: {
    v: ['{n}の{s}を鍛えたいでつ♪', '{n}の{s}、少しずつ育てたいでつ', '{n}の{s}を伸ばしたいんでつ。お願いしまつ♪'],
    ticket: 'チケット、使ってもらえまつか？'
  },
  momosuke: {
    v: ['{n}の{s}、もっと鍛えたい！！', 'ももね、{n}の{s}を強くしたいの♡', '{n}の{s}アップ大作戦だよ！！'],
    ticket: 'チケット使って！！ お願い♡'
  },
  dra: {
    v: ['{n}の{s}を鍛えたいな、えへへ', 'おで、{n}の{s}が気になってるな', '{n}の{s}、ちょっと伸ばしてやりたいな'],
    ticket: 'チケット、使ってくれるか？'
  },
  atsu: {
    v: ['{n}の{s}鍛えたい笑', '{n}の{s}、上げたいんだよね笑', '{n}の{s}、もっと上げたい！'],
    ticket: 'チケット使ってくれる？'
  },
  kyuko: {
    v: ['ほい、{n}の{s}を鍛えたいなぁ笑', '{n}の{s}、育てたいんだよねぇ', '{n}の{s}を伸ばす作戦だぁw'],
    ticket: 'チケット、使ってくれるぅ？'
  },
  sorashido: {
    v: ['{n}の{s}を鍛えたいです', '{n}の{s}、上げたいなと思ってます', '{n}の{s}を、少し伸ばしたいんです'],
    ticket: 'チケットを使ってもらえますか？'
  },
  erubin: {
    v: ['{n}の{s}を鍛えたいな☺️', '{n}の{s}、伸ばしてあげたいんだ', '{n}の{s}を鍛えたいんだけど、どうかな'],
    ticket: 'チケット、使ってくれるかな？'
  }
};
const assistantMasmonRanchAskText = (aid, ask, abs, withTicket) => {
  const o = AMGR_ASK_VOICE[aid] || AMGR_ASK_VOICE.erubin;
  const n = Number.isFinite(abs) ? Math.abs(Math.floor(abs)) : 0;
  const t = o.v[n % o.v.length].replace('{n}', ask && ask.nick || '').replace('{s}', ask && ask.stat || '');
  return withTicket ? `${t} ${o.ticket}` : t;
};
const assistantMasmonRanchRowInfo = (aid, now = Date.now()) => {
  if (!amgrOn() || !amgrOkAid(aid) || !amgrPartnerOk(aid)) return null;
  const life = amgrLife();
  if (!life || !Number.isInteger(life.abs) || !amgrAtRanch(aid, life)) return null;
  const ask = amgrAskOf(aid, life.abs);
  if (!ask) return null;
  const used = (AMGR_STORE.state.used[aid] || []).includes(life.abs);
  const last = AMGR_STORE.state.last[aid];
  return {
    abs: life.abs,
    ask: {
      nick: ask.row.nick || '',
      k: ask.k,
      stat: amgrStatName(ask.k),
      key: amgMonKey(ask.row.slot, ask.row.monster)
    },
    used,
    last: used && last && last.a === life.abs ? last : null,
    light: amgrTickets('light'),
    heavy: amgrTickets('heavy'),
    loaded: AMGR_STORE.loaded && AMG_STORE.loaded
  };
};
const assistantMasmonRanchIds = (now = Date.now()) => {
  if (!amgrOn()) return [];
  const ids = typeof ASSISTANT_LIFE_HOUSE_ORDER !== 'undefined' ? ASSISTANT_LIFE_HOUSE_ORDER : [];
  return ids.filter(id => {
    try {
      return !!assistantMasmonRanchRowInfo(id, now);
    } catch (_) {
      return false;
    }
  });
};
const amgrPlanOf = (kind, k) => kind === 'heavy' ? {
  name: AMG_HEAVY[k],
  main: k,
  sub: AMG_SUB[k],
  down: AMGR_DOWN[k]
} : {
  name: AMG_LIGHT[k],
  main: k,
  sub: '',
  down: ''
};
const amgrLifeOverText = row => `${row && row.nick || 'このマスモン'}は寿命が来たので、伸びは少しだけです`;
const AMGR_LIFE_OVER_RATE = 0.25;
const amgrLifeOverAmt = n => n > 0 ? Math.max(1, Math.ceil(n * AMGR_LIFE_OVER_RATE)) : n;
const amgrDayCap = () => {
  const pace = typeof amgbPace === 'function' ? amgbPace() : 1;
  return Math.max(1, (pace > 1 ? AMGR_NUM.serverDayBond : AMGR_NUM.serverDay) - (Number(AMG_CARE.viewCap) || 20) * pace);
};
const amgrDayPrior = (aid, key, day) => {
  const g0 = ((AMGR_STORE.state.gain || {})[aid] || {})[key];
  return g0 && g0.d === day ? g0.n : 0;
};
const assistantMasmonRanchUse = (aid, key, kind, k, now = Date.now()) => {
  if (!amgrOn() || !amgrOkAid(aid)) return {
    ok: false,
    why: 'off'
  };
  if (!AMGR_STORE.loaded || !AMG_STORE.loaded) return {
    ok: false,
    why: '読み込み中です'
  };
  if (!AMGR_TICKET[kind] || !AMG_KEYS.includes(k)) return {
    ok: false,
    why: '選び直してください'
  };
  const life = amgrLife();
  if (!life || !Number.isInteger(life.abs)) return {
    ok: false,
    why: '読み込み中です'
  };
  if (!amgrAtRanch(aid, life)) return {
    ok: false,
    why: 'M/B管理にいるときに使えます'
  };
  const R = AMGR_STORE.state;
  if ((R.used[aid] || []).includes(life.abs)) return {
    ok: false,
    why: 'この時間帯はもう使いました'
  };
  const row = amgrRowsOf(aid).find(r => amgMonKey(r.slot, r.monster) === key);
  if (!row) return {
    ok: false,
    why: '選び直してください'
  };
  const day = amgrToday(now);
  const e0 = (AMG_STORE.state.mons[aid] || {})[key];
  if (!e0) return {
    ok: false,
    why: '読み込み中です'
  };
  const lifeOver = typeof amgbLifeOver === 'function' && amgbLifeOver(aid, row);
  if (e0.st[k] >= AMG_MAX) return {
    ok: false,
    why: `${amgrStatName(k)}はもう上限です`
  };
  if (amgrTickets(kind) <= 0) return {
    ok: false,
    why: `${AMGR_TICKET_NAME[kind]}が足りません`
  };
  const pace = typeof amgbPace === 'function' ? amgbPace() : 1;
  const dayCap = amgrDayCap();
  const prior = amgrDayPrior(aid, key, day);
  if (prior >= dayCap) return {
    ok: false,
    why: `${row.nick || 'このマスモン'}は今日はもう十分きたえました(明日また使えます)`
  };
  const prevR = R;
  if (!amgrSave({
    ...R,
    used: {
      ...R.used,
      [aid]: [...(R.used[aid] || []), life.abs].slice(-12)
    },
    mon: {
      ...R.mon,
      [aid]: {
        ...(R.mon[aid] || {}),
        [key]: day
      }
    }
  })) return {
    ok: false,
    why: '読み込み中です'
  };
  let spent = false;
  try {
    const f = ASSISTANT_LIFE_LINKS && ASSISTANT_LIFE_LINKS.ticketSpend;
    spent = typeof f === 'function' && f(AMGR_TICKET[kind]) === true;
  } catch (_) {
    spent = false;
  }
  if (!spent) {
    amgrSave(prevR);
    return {
      ok: false,
      why: `${AMGR_TICKET_NAME[kind]}が足りません`
    };
  }
  const apt = amgAptOf(row.monster);
  const rnd = assistantMasmonRng(`${amgrSeed()}|${aid}|ranch|${key}|${life.abs}|${kind}|${k}`);
  const e = {
    ...e0,
    st: {
      ...e0.st
    },
    cg: {
      ...(e0.cg || {})
    }
  };
  const g = {};
  const rows = [];
  const bump = (s, n) => {
    const from = e.st[s];
    const to = amgClamp(from + n, 1, AMG_MAX);
    if (to === from) return;
    e.st[s] = to;
    g[s] = (g[s] || 0) + (to - from);
    rows.push({
      k: s,
      from,
      to
    });
  };
  const upOf = (s, [lo, hi]) => {
    const n = Math.max(1, Math.round(amgRange(rnd, lo, hi) * AMG_APT_MULT[apt[s]] * (1 + 0.1 * (e.ind[s] || 0)) * pace));
    return lifeOver ? amgrLifeOverAmt(n) : n;
  };
  const plan = amgrPlanOf(kind, k);
  const room = Math.max(1, dayCap - prior);
  if (kind === 'heavy') {
    const main = Math.min(upOf(plan.main, AMGR_NUM.heavyMain), room);
    bump(plan.main, main);
    bump(plan.sub, Math.min(upOf(plan.sub, AMGR_NUM.heavySub), Math.max(0, room - main)));
    bump(plan.down, -(lifeOver ? amgrLifeOverAmt(amgRange(rnd, AMGR_NUM.heavyDown[0], AMGR_NUM.heavyDown[1])) : amgRange(rnd, AMGR_NUM.heavyDown[0], AMGR_NUM.heavyDown[1])));
    e.fat = amgClamp(e.fat + AMGR_NUM.heavyFat, 0, 100);
  } else bump(plan.main, Math.min(upOf(plan.main, AMGR_NUM.light), room));
  const net = Object.values(g).reduce((a, n) => a + n, 0);
  if (net > 0) e.cg.ranch = Math.round(((e.cg.ranch || 0) + net) * 100) / 100;
  e.log = [...e.log, {
    s: amgSlotOf(now),
    a: kind === 'heavy' ? 'tktH' : 'tkt',
    k,
    g
  }].slice(-AMG_LOG);
  const S = AMG_STORE.state;
  amgSave({
    ...S,
    mons: {
      ...S.mons,
      [aid]: {
        ...(S.mons[aid] || {}),
        [key]: e
      }
    }
  });
  const R2 = AMGR_STORE.state;
  const up = Object.values(g).reduce((a, n) => a + Math.max(0, n), 0);
  amgrSave({
    ...R2,
    gain: {
      ...(R2.gain || {}),
      [aid]: {
        ...((R2.gain || {})[aid] || {}),
        [key]: {
          d: day,
          n: prior + up
        }
      }
    },
    last: {
      ...R2.last,
      [aid]: {
        a: life.abs,
        nick: row.nick || '',
        kind,
        rows
      }
    }
  });
  return {
    ok: true,
    nick: row.nick || '',
    kind,
    name: plan.name,
    rows,
    fat: kind === 'heavy' ? AMGR_NUM.heavyFat : 0,
    lifeOver
  };
};
const AMGR_HOST = {
  open: null,
  subs: new Set(),
  set(v) {
    this.open = v;
    this.subs.forEach(f => {
      try {
        f(v);
      } catch (_) {}
    });
  }
};
const assistantMasmonRanchOpen = aid => {
  if (!amgrOn() || !assistantMasmonRanchRowInfo(aid)) return false;
  AMGR_HOST.set({
    assistantId: aid,
    at: Date.now()
  });
  return true;
};
function AssistantMasmonRanchHost() {
  const [open, setOpen] = useState(AMGR_HOST.open);
  useEffect(() => {
    const f = v => setOpen(v);
    AMGR_HOST.subs.add(f);
    return () => {
      AMGR_HOST.subs.delete(f);
    };
  }, []);
  if (!open || !amgrOn()) return null;
  return React.createElement(AssistantMasmonRanchSheet, {
    key: open.at,
    assistantId: open.assistantId,
    onClose: () => AMGR_HOST.set(null)
  });
}
const amgrUseStores = () => {
  const [, setTick] = useState(0);
  useEffect(() => {
    const f = () => setTick(n => n + 1);
    AMGR_STORE.subs.add(f);
    AMG_STORE.subs.add(f);
    void AMGR_STORE.load().then(f);
    void AMG_STORE.load().then(f);
    const M = typeof ASSISTANT_MASMON_STORE !== 'undefined' ? ASSISTANT_MASMON_STORE : null;
    const L = typeof ASSISTANT_LIFE_STORE !== 'undefined' ? ASSISTANT_LIFE_STORE : null;
    if (M && M.subs) {
      M.subs.add(f);
      void Promise.resolve(M.load()).then(f, () => {});
    }
    if (L && L.listeners) {
      L.listeners.add(f);
      void Promise.resolve(L.load()).then(f, () => {});
    }
    return () => {
      AMGR_STORE.subs.delete(f);
      AMG_STORE.subs.delete(f);
      if (M && M.subs) M.subs.delete(f);
      if (L && L.listeners) L.listeners.delete(f);
    };
  }, []);
};
const amgrSignText = n => n >= 0 ? `+${n}` : `−${-n}`;
function AssistantMasmonRanchSheet({
  assistantId,
  onClose
}) {
  const aid = assistantId;
  amgrUseStores();
  const who = typeof assistantById === 'function' ? assistantById(aid) : null;
  const info0 = assistantMasmonRanchRowInfo(aid);
  const [key, setKey] = useState(info0 ? info0.ask.key : '');
  const [kind, setKind] = useState('light');
  const [k, setK] = useState(info0 ? info0.ask.k : 'life');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof amgTick === 'function') await amgTick(aid);
      } catch (_) {}
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [aid]);
  const info = assistantMasmonRanchRowInfo(aid);
  const rows = amgrRowsOf(aid);
  const row = rows.find(r => amgMonKey(r.slot, r.monster) === key) || rows[0];
  const e = row && typeof amgEntryOf === 'function' ? amgEntryOf(aid, row) : null;
  const apt = row ? amgAptOf(row.monster) : {};
  const plan = amgrPlanOf(kind, k);
  const name = who ? who.name : aid;
  const have = info ? info[kind] : 0;
  const dayFull = row && amgrDayPrior(aid, amgMonKey(row.slot, row.monster), amgrToday()) >= amgrDayCap();
  const block = !info ? `${name}はもうM/B管理にいません` : info.used && !res ? 'この時間帯はもう使いました(次は M/B管理に来たときに)' : !ready || !e ? '読み込み中です' : dayFull && !res ? `${row.nick || 'このマスモン'}は今日はもう十分きたえました(明日また使えます)` : e.st[k] >= AMG_MAX ? `${amgrStatName(k)}はもう上限です` : have <= 0 ? `${AMGR_TICKET_NAME[kind]}がありません` : '';
  const lifeOver = !!row && typeof amgbLifeOver === 'function' && amgbLifeOver(aid, row);
  const use = () => {
    if (!row) return;
    const r = assistantMasmonRanchUse(aid, amgMonKey(row.slot, row.monster), kind, k);
    if (r.ok) {
      setRes(r);
      setErr('');
      try {
        if (typeof Audio_ !== 'undefined' && Audio_.se && Audio_.se.levelUp) Audio_.se.levelUp();
      } catch (_) {}
    } else setErr(r.why === 'off' ? '' : r.why);
  };
  const btn = 'min-h-[44px] rounded-xl px-3 py-1 text-[12.5px] font-black text-white active:scale-95';
  return React.createElement("div", {
    className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/60",
    onClick: onClose,
    "data-amgr-sheet": true
  }, React.createElement("div", {
    className: "w-full max-w-md rounded-t-3xl border-t-2 border-emerald-300/70 bg-slate-900 p-3 pb-6 text-white",
    onClick: ev => ev.stopPropagation(),
    style: {
      maxHeight: '92dvh',
      overflowY: 'auto'
    }
  }, React.createElement("p", {
    className: "text-[16px] font-black"
  }, "🥚 ", name, "のマスモンにチケットを使う"), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, "この時間帯に1枚。自分のモンスターには入りません・絆ランキングには効きません。上げた能力は、マスモン対戦の強さにも効きます"), info && React.createElement("div", {
    className: "mt-2 flex items-center gap-2"
  }, who && typeof AssistantFace === 'function' && React.createElement("span", {
    className: "shrink-0"
  }, React.createElement(AssistantFace, {
    who: who,
    size: 40,
    accent: who.accent,
    expression: res ? 'happy' : null
  })), React.createElement("p", {
    className: "min-w-0 flex-1 rounded-xl bg-lime-100 px-3 py-2 text-[12.5px] font-black text-lime-950",
    "data-amgr-say": true
  }, res ? `わあ、${res.nick}がんばったね！ ありがとう！` : assistantMasmonRanchAskText(aid, info.ask, info.abs, true))), res ? React.createElement("div", {
    className: "mt-3 rounded-2xl border-2 border-emerald-300 bg-emerald-950 p-3",
    "data-amgr-result": true
  }, React.createElement("p", {
    className: "text-[13px] font-black"
  }, res.kind === 'heavy' ? '🏋️' : '🎫', " ", res.name, "(", AMGR_TICKET_NAME[res.kind], ")"), res.rows.map(r => React.createElement("p", {
    key: r.k,
    className: "mt-1 flex justify-between text-[13px] font-black",
    "data-amgr-row": r.k
  }, React.createElement("span", null, amgrStatName(r.k)), React.createElement("span", {
    className: r.to >= r.from ? 'text-emerald-300' : 'text-rose-300'
  }, r.from, " → ", r.to, "(", amgrSignText(r.to - r.from), ")"))), res.fat > 0 && React.createElement("p", {
    className: "mt-1 flex justify-between text-[11px] font-bold text-slate-300"
  }, React.createElement("span", null, "疲れ"), React.createElement("span", null, "+", res.fat)), res.lifeOver && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-amber-200",
    "data-amgr-life": true
  }, "寿命が来たので、伸びは少しだけでした"), React.createElement("button", {
    type: "button",
    onClick: onClose,
    "data-mhl-sheet-close": true,
    className: `${btn} mt-3 w-full bg-slate-700`
  }, "閉じる")) : React.createElement(React.Fragment, null, rows.length > 1 && React.createElement("div", {
    className: "mt-2 flex flex-wrap gap-1.5",
    "data-amgr-mons": true
  }, rows.map(r => {
    const kk = amgMonKey(r.slot, r.monster);
    const m = ALL_PLAYER_MONSTERS[r.monster];
    return React.createElement("button", {
      key: kk,
      type: "button",
      onClick: () => setKey(kk),
      className: `flex min-h-[44px] items-center gap-1 rounded-xl border px-2 text-[11.5px] font-black ${kk === (row && amgMonKey(row.slot, row.monster)) ? 'border-emerald-300 bg-emerald-900' : 'border-white/15 bg-slate-800'}`
    }, m && m.iconUrl && React.createElement("img", {
      src: m.iconUrl,
      alt: "",
      className: "h-7 w-7 object-contain"
    }), r.nick || m && m.name || '', info && kk === info.ask.key && React.createElement("span", {
      className: "rounded bg-amber-300 px-1 text-[9.5px] text-slate-900"
    }, "頼み"));
  })), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-1.5"
  }, ['light', 'heavy'].map(x => React.createElement("button", {
    key: x,
    type: "button",
    onClick: () => setKind(x),
    "data-amgr-kind": x,
    className: `min-h-[44px] rounded-xl border text-[12px] font-black ${kind === x ? x === 'heavy' ? 'border-orange-300 bg-orange-800' : 'border-emerald-300 bg-emerald-800' : 'border-white/20 bg-slate-800'}`
  }, x === 'heavy' ? '🎟️ 重トレーニング' : '🎫 トレーニング', React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-200"
  }, "残り ", info ? info[x] : 0, "枚")))), row && typeof AmgbLifeChip === 'function' && React.createElement("p", {
    className: "mt-2 flex items-center gap-1.5 text-[11.5px] font-black",
    "data-amgr-life-row": true
  }, React.createElement("span", {
    className: "min-w-0 truncate"
  }, row.nick || ALL_PLAYER_MONSTERS[row.monster] && ALL_PLAYER_MONSTERS[row.monster].name || ''), React.createElement(AmgbLifeChip, {
    aid: aid,
    row: row
  })), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-1.5",
    "data-amgr-stats": true
  }, AMG_KEYS.map(s => React.createElement("button", {
    key: s,
    type: "button",
    onClick: () => setK(s),
    "data-amgr-stat": s,
    className: `flex min-h-[52px] flex-col items-center justify-center rounded-xl border text-[12px] font-black ${k === s ? 'border-2 border-emerald-300 bg-emerald-900' : 'border-white/15 bg-slate-800'}`
  }, info && row && s === info.ask.k && amgMonKey(row.slot, row.monster) === info.ask.key && React.createElement("span", {
    className: "rounded bg-amber-300 px-1 text-[9.5px] text-slate-900"
  }, "頼み"), amgrStatName(s), React.createElement("small", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, e ? e.st[s] : '—', " ・", apt[s] || 'C')))), React.createElement("p", {
    className: "mt-2 text-[11px] font-bold leading-relaxed text-amber-200",
    "data-amgr-plan": true
  }, kind === 'heavy' ? `${plan.name}: ${amgrStatName(plan.main)}が大きく上がり、${amgrStatName(plan.sub)}も少し上がる。かわりに${amgrStatName(plan.down)}が少し下がる。疲れが少したまる` : `${plan.name}: ${amgrStatName(plan.main)}が上がる`), (err || block) && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-rose-200",
    "data-amgr-why": true
  }, err || block), !err && !block && lifeOver && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-amber-200",
    "data-amgr-life": true
  }, amgrLifeOverText(row)), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-1.5"
  }, React.createElement("button", {
    type: "button",
    onClick: onClose,
    "data-mhl-sheet-close": true,
    className: `${btn} bg-slate-700`
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    disabled: !!block,
    onClick: use,
    "data-amgr-use": true,
    className: `${btn} ${block ? 'bg-slate-700 text-slate-400' : kind === 'heavy' ? 'bg-orange-700' : 'bg-emerald-700'}`
  }, "この1枚を使う", React.createElement("small", {
    className: "block text-[10px] font-bold"
  }, AMGR_TICKET_NAME[kind], " 残り ", have, " → ", Math.max(0, have - 1), "枚"))))));
}
function AssistantMasmonRanchBand() {
  amgrUseStores();
  if (!amgrOn()) return null;
  const ids = assistantMasmonRanchIds();
  if (!ids.length) return null;
  const nm = id => typeof assistantLifeName === 'function' ? assistantLifeName(id) : id;
  const open = ids.filter(id => {
    const x = assistantMasmonRanchRowInfo(id);
    return x && !x.used;
  });
  const first = open[0] ? assistantMasmonRanchRowInfo(open[0]) : null;
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: "w-full max-w-md mx-auto mb-2 rounded-2xl border border-emerald-300/70 bg-emerald-950/90 p-2.5 text-white",
    "data-amgr-band": true
  }, React.createElement("p", {
    className: "text-[12px] font-black"
  }, "🥚 ", ids.map(nm).join('・'), "が来ています"), first && React.createElement("p", {
    className: "text-[11.5px] font-bold text-emerald-100"
  }, nm(open[0]), "「", assistantMasmonRanchAskText(open[0], first.ask, first.abs), "」"), first && typeof AmgbLifeChip === 'function' && (() => {
    const r = amgrRowsOf(open[0]).find(x => amgMonKey(x.slot, x.monster) === first.ask.key);
    return r ? React.createElement("p", {
      className: "mt-0.5 flex items-center gap-1.5 text-[11px] font-bold text-emerald-100",
      "data-amgr-band-life": true
    }, React.createElement("span", {
      className: "min-w-0 truncate"
    }, first.ask.nick), React.createElement(AmgbLifeChip, {
      aid: open[0],
      row: r
    })) : null;
  })(), open.length ? React.createElement("button", {
    type: "button",
    onClick: () => assistantMasmonRanchOpen(open[0]),
    "data-amgr-band-open": true,
    className: "mt-1.5 min-h-[44px] w-full rounded-xl bg-emerald-500 px-3 text-[12.5px] font-black text-emerald-950 active:scale-95"
  }, "🎫 助手マスモンにチケットを使う(あと", open.length, "人)") : React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-300"
  }, "この時間帯はみんなに使いました")), React.createElement(AssistantMasmonRanchHost, null));
}
const ASSISTANT_MASMON_PLAN_KEY = 'mh_assistant_masmon_plan_v1';
const ASSISTANT_MASMON_COND_KEY = 'mh_assistant_masmon_cond_v1';
const AMGP_STAGE_DAYS = Object.freeze([0, 5, 12, 20, 30]);
const AMGP_MAX = AMGP_STAGE_DAYS.length;
const AMGP_NUM = Object.freeze({
  sabFat: 60,
  sabStr: 50,
  sabMax: 0.35,
  hurtFat: 70,
  hurtPer: 0.015,
  hurtMax: 0.30,
  hurtN: 6,
  sickStr: 60,
  sickPer: 0.01,
  sickMax: 0.30,
  sickN: 9,
  awayStr: 80,
  awayBase: 0.03,
  awayPer: 0.005,
  awayN: 6,
  careSlots: 3,
  careStr: 10,
  findStr: 40,
  hospSlots: 3,
  hospStr: 10
});
const AMGP_COND = Object.freeze({
  hurt: {
    icon: '🤕',
    name: 'けが'
  },
  sick: {
    icon: '🤒',
    name: '病気'
  },
  away: {
    icon: '🏃',
    name: '家出'
  }
});
const AMGP_IDLE = Object.freeze({
  saboru: {
    fat: -5,
    str: -5
  },
  hurt: {
    fat: -30,
    str: -5
  },
  sick: {
    fat: -30,
    str: -10
  },
  away: {
    fat: -30,
    str: -5
  }
});
const AMGP_IDLE_NAME = Object.freeze({
  saboru: 'サボった',
  hurt: 'けがで休み',
  sick: '病気で休み',
  away: '家出中'
});
const AMGP_CODE_RE = /^(A|R|P|S|[LH]:(life|pow|wise|hit|eva|tough))$/;
const AMGP_DAY_NAME = Object.freeze(['月', '火', '水', '木', '金', '土', '日']);
const amgpOkCode = c => typeof c === 'string' && AMGP_CODE_RE.test(c);
const amgpKey = (aid, slot, monster) => `${aid}:${slot}:${monster}`;
const amgpKeyOk = k => typeof k === 'string' && /^[a-z]{2,12}:[1-8]:\w{2,40}$/.test(k);
const amgpSplitKey = k => {
  const [aid, slot, monster] = String(k).split(':');
  return {
    aid,
    slot: Number(slot),
    monster
  };
};
const amgpWeekday = day => (day % 7 + 7 + 3) % 7;
const amgpCellOf = slot => amgpWeekday(Math.floor(slot / 3)) * 3 + slot % 3;
const amgpBlankWeek = () => Array.from({
  length: 21
}, () => 'A');
const normalizeAssistantMasmonPlan = raw => {
  const out = {
    v: 1,
    picks: [],
    week: {},
    once: {},
    days: 0,
    dd: {},
    done: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const p of (Array.isArray(raw.picks) ? raw.picks : []).slice(0, AMGP_MAX)) {
    if (!p || typeof p !== 'object' || !Number.isInteger(p.slot)) continue;
    const k = amgpKey(p.aid, p.slot, p.monster);
    if (amgpKeyOk(k) && !out.picks.some(q => amgpKey(q.aid, q.slot, q.monster) === k)) out.picks.push({
      aid: p.aid,
      slot: p.slot,
      monster: p.monster,
      at: Number.isInteger(p.at) ? p.at : 0
    });
  }
  if (raw.week && typeof raw.week === 'object') for (const [k, w] of Object.entries(raw.week).slice(-64)) if (amgpKeyOk(k) && Array.isArray(w) && w.length === 21) out.week[k] = w.map(c => amgpOkCode(c) ? c : 'A');
  if (raw.once && typeof raw.once === 'object') for (const [k, x] of Object.entries(raw.once).slice(-64)) if (amgpKeyOk(k) && x && Number.isInteger(x.s) && amgpOkCode(x.c)) out.once[k] = {
    s: x.s,
    c: x.c
  };
  out.days = amgNum(raw.days, 0, 0, 1e6);
  if (raw.dd && typeof raw.dd === 'object') for (const [k, d] of Object.entries(raw.dd).slice(-64)) if (amgpKeyOk(k) && Number.isInteger(d)) out.dd[k] = d;
  if (raw.done && typeof raw.done === 'object' && raw.done.pickMoved_v1 === true) out.done.pickMoved_v1 = true;
  return out;
};
const normalizeAssistantMasmonCond = raw => {
  const out = {
    v: 1,
    mons: {},
    log: []
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const int = (v, d) => Number.isInteger(v) ? v : d;
  if (raw.mons && typeof raw.mons === 'object') for (const [k, c] of Object.entries(raw.mons).slice(-64)) {
    if (!amgpKeyOk(k) || !c || typeof c !== 'object' || !AMGP_COND[c.k] || !Number.isInteger(c.from) || !Number.isInteger(c.until)) continue;
    out.mons[k] = {
      k: c.k,
      from: c.from,
      until: c.until,
      care: int(c.care, -1),
      find: int(c.find, -1),
      hosp: (Array.isArray(c.hosp) ? c.hosp : []).filter(Number.isInteger).slice(-30)
    };
  }
  out.log = (Array.isArray(raw.log) ? raw.log : []).filter(x => x && Number.isInteger(x.s) && amgpKeyOk(x.key) && AMGP_COND[x.k] && ['start', 'care', 'hosp', 'cure', 'find'].includes(x.t)).slice(-40).map(x => ({
    s: x.s,
    key: x.key,
    k: x.k,
    t: x.t
  }));
  return out;
};
const amgpMakeStore = (key, norm) => ({
  key,
  norm,
  state: norm(null),
  loaded: false,
  subs: new Set(),
  dirty: false,
  set(next) {
    this.state = next;
    this.subs.forEach(f => {
      try {
        f(next);
      } catch (_) {}
    });
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    this._p = this._p || (async () => {
      let raw = null;
      try {
        raw = typeof storeGet === 'function' ? await storeGet(this.key, null, false) : null;
      } catch (_) {}
      this.loaded = true;
      this.set(this.norm(raw));
      return this.state;
    })();
    return this._p;
  },
  save(next) {
    if (!this.loaded) return false;
    this.set(next);
    if (!this.dirty) {
      this.dirty = true;
      Promise.resolve().then(() => {
        this.dirty = false;
        try {
          if (typeof storeSet === 'function') storeSet(this.key, this.state, false);
        } catch (_) {}
      });
    }
    return true;
  }
});
const AMGP_STORE = amgpMakeStore(ASSISTANT_MASMON_PLAN_KEY, normalizeAssistantMasmonPlan);
const AMGP_CSTORE = amgpMakeStore(ASSISTANT_MASMON_COND_KEY, normalizeAssistantMasmonCond);
const amgpOn = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.assistantMasmonPlan === true && typeof amgOn === 'function' && amgOn();
const amgpLoad = () => Promise.all([AMGP_STORE.load(), AMGP_CSTORE.load()]);
try {
  setTimeout(() => {
    try {
      if (amgpOn()) void amgpLoad();
    } catch (_) {}
  }, 0);
} catch (_) {}
const amgpStageOf = days => {
  const d = Number.isFinite(days) ? days : 0;
  const lv = AMGP_STAGE_DAYS.filter(x => d >= x).length;
  return {
    lv,
    cap: lv,
    next: lv < AMGP_MAX ? AMGP_STAGE_DAYS[lv] : null
  };
};
const amgpPickIndex = (aid, row, st = AMGP_STORE.state) => row ? st.picks.findIndex(p => p.aid === aid && p.slot === row.slot && p.monster === row.monster) : -1;
const amgpCodeAt = (key, slot, st = AMGP_STORE.state) => st.once[key] && st.once[key].s === slot ? st.once[key].c : (st.week[key] || [])[amgpCellOf(slot)] || 'A';
const amgpCondAt = (key, slot, cs = AMGP_CSTORE.state) => {
  const c = cs.mons[key];
  return c && c.from < slot && slot <= c.until ? c : null;
};
const amgpSabChance = (fat, str) => fat >= AMGP_NUM.sabFat || str >= AMGP_NUM.sabStr ? Math.min(AMGP_NUM.sabMax, Math.max(0, fat - AMGP_NUM.sabFat) / 100 + Math.max(0, str - AMGP_NUM.sabStr) / 100) : 0;
const amgpHurtChance = (a, fat) => (a === 'heavy' || a === 'shugyo') && fat >= AMGP_NUM.hurtFat ? Math.min(AMGP_NUM.hurtMax, (fat - AMGP_NUM.hurtFat) * AMGP_NUM.hurtPer) : 0;
const amgpSickChance = (a, str) => a !== 'rest' && str >= AMGP_NUM.sickStr ? Math.min(AMGP_NUM.sickMax, (str - AMGP_NUM.sickStr) * AMGP_NUM.sickPer) : 0;
const amgpAwayChance = str => str >= AMGP_NUM.awayStr ? AMGP_NUM.awayBase + (str - AMGP_NUM.awayStr) * AMGP_NUM.awayPer : 0;
const amgpPolicyKey = (row, e) => {
  const pol = AMG_POLICY[typeof assistantMasmonGrowKind === 'function' ? assistantMasmonGrowKind(row && row.grow) : String(row && row.grow || '').split('(')[0]] || [];
  return pol[0] || AMG_KEYS.reduce((a, b) => e && e.st[b] < e.st[a] ? b : a, AMG_KEYS[0]);
};
const amgpShugyoAct = (aid, row, e, slot, seed) => {
  try {
    if (typeof amgtOn !== 'function' || !amgtOn() || typeof AMGT_STORE === 'undefined' || !AMGT_STORE.loaded || typeof amgtWasAtPlace !== 'function' || !amgtWasAtPlace(aid, slot)) return null;
    const me = (AMGT_STORE.state.mons[aid] || {})[`${row.slot}:${row.monster}`] || amgtInitMon(row.monster, e.lv, e.st);
    if (me.day && me.day.d === amgSlotDay(slot) && me.day.n >= AMGT_NUM.perDay) return null;
    return {
      a: 'shugyo',
      k: amgtPickKind(aid, me, amgtTechsOf(row.monster), e.st, amgtRngOf(`${seed}|${aid}|plan-shugyo|${row.slot}:${row.monster}|${slot}`), '')
    };
  } catch (_) {
    return null;
  }
};
const amgpActOfCode = (aid, row, e, slot, code, seed) => {
  if (code === 'R') return {
    a: 'rest'
  };
  if (code === 'P') return {
    a: 'play'
  };
  if (code === 'S') return amgpShugyoAct(aid, row, e, slot, seed) || {
    a: 'light',
    k: amgpPolicyKey(row, e)
  };
  const [t, k] = code.split(':');
  return {
    a: t === 'H' ? 'heavy' : 'light',
    k
  };
};
const amgpAbsToSlot = abs => {
  try {
    const s = typeof amgtLifeSlotsToGrow === 'function' ? amgtLifeSlotsToGrow(abs) : [];
    return Number.isInteger(s[0]) ? s[0] : null;
  } catch (_) {
    return null;
  }
};
const amgpHospital = (aid, key, slot, e) => {
  if (!(typeof assistantLifeHospitalSlotsOf === 'function')) return false;
  const cs = AMGP_CSTORE.state;
  const c0 = cs.mons[key];
  if (!c0 || c0.k === 'away' || c0.until < slot) return false;
  let abs = [];
  try {
    abs = assistantLifeHospitalSlotsOf(aid);
  } catch (_) {
    abs = [];
  }
  if (!Array.isArray(abs)) return false;
  let cures = [];
  try {
    cures = typeof assistantLifeHospitalCureSlotsOf === 'function' ? assistantLifeHospitalCureSlotsOf(aid) : [];
  } catch (_) {
    cures = [];
  }
  const cureSet = new Set(Array.isArray(cures) ? cures.filter(Number.isInteger) : []);
  abs = [...abs, ...cureSet].filter((a, i, l) => l.indexOf(a) === i);
  let c = c0;
  const log = [];
  for (const a of abs) {
    if (!Number.isInteger(a) || c.hosp.includes(a)) continue;
    const gs = amgpAbsToSlot(a);
    if (gs === null || gs < c.from || gs > slot || gs > c.until) continue;
    const cure = cureSet.has(a);
    c = {
      ...c,
      until: cure ? Math.max(c.from, gs - 1) : Math.max(gs, c.until - AMGP_NUM.hospSlots),
      hosp: [...c.hosp, a].slice(-30)
    };
    if (e) e.str = amgClamp(e.str - AMGP_NUM.hospStr, 0, 100);
    log.push({
      s: gs,
      key,
      k: c.k,
      t: cure ? 'cure' : 'hosp'
    });
  }
  if (c === c0) return false;
  AMGP_CSTORE.save({
    ...cs,
    mons: {
      ...cs.mons,
      [key]: c
    },
    log: [...cs.log, ...log].slice(-40)
  });
  return true;
};
const amgpActAt = (aid, row, slot, e, seed) => {
  if (!amgpOn() || !AMGP_STORE.loaded || !AMGP_CSTORE.loaded || !row || !e) return null;
  const key = amgpKey(aid, row.slot, row.monster);
  amgpHospital(aid, key, slot, e);
  const c = amgpCondAt(key, slot);
  if (c) return {
    act: {
      a: c.k
    },
    idle: true,
    key
  };
  if (amgpPickIndex(aid, row) < 0) return null;
  const code = amgpCodeAt(key, slot);
  if (code === 'A') return null;
  if (/^[LHS]/.test(code)) {
    const p = amgpSabChance(e.fat, e.str) * (typeof amgbSabMult === 'function' ? amgbSabMult(aid, row) : 1);
    if (p > 0 && typeof assistantMasmonRng === 'function' && assistantMasmonRng(`${seed}|${aid}|plan-sab|${key}|${slot}`)() < p) return {
      act: {
        a: 'saboru'
      },
      plan: true,
      key,
      code
    };
  }
  return {
    act: {
      ...amgpActOfCode(aid, row, e, slot, code, seed),
      picked: true
    },
    plan: true,
    key,
    code
  };
};
const amgpAfterAct = (aid, row, slot, e, pp, seed) => {
  if (!pp || !pp.plan || !amgpOn() || !e) return;
  const st = AMGP_STORE.state;
  const day = amgSlotDay(slot);
  let next = st;
  if (st.dd[pp.key] !== day) next = {
    ...next,
    days: next.days + 1,
    dd: {
      ...next.dd,
      [pp.key]: day
    }
  };
  if (next.once[pp.key] && next.once[pp.key].s <= slot) {
    const once = {
      ...next.once
    };
    delete once[pp.key];
    next = {
      ...next,
      once
    };
  }
  if (next !== st) AMGP_STORE.save(next);
  const a = pp.act.a;
  if (a === 'saboru' || typeof assistantMasmonRng !== 'function') return;
  const rnd = assistantMasmonRng(`${seed}|${aid}|plan-ev|${pp.key}|${slot}`);
  let k = '';
  if (rnd() < amgpAwayChance(e.str)) k = 'away';else if (rnd() < amgpHurtChance(a, e.fat)) k = 'hurt';else if (rnd() < amgpSickChance(a, e.str)) k = 'sick';
  if (!k) return;
  const len = typeof amgbCondLen === 'function' ? amgbCondLen(k === 'hurt' ? e.fat : e.str, rnd()) : null;
  const cs = AMGP_CSTORE.state;
  AMGP_CSTORE.save({
    ...cs,
    mons: {
      ...cs.mons,
      [pp.key]: {
        k,
        from: slot,
        until: slot + (Number.isInteger(len) ? len : AMGP_NUM[`${k}N`]),
        care: -1,
        find: -1,
        hosp: []
      }
    },
    log: [...cs.log, {
      s: slot,
      key: pp.key,
      k,
      t: 'start'
    }].slice(-40)
  });
};
const amgpLowerStr = (key, n) => {
  if (typeof AMG_STORE === 'undefined' || !AMG_STORE.loaded) return false;
  const {
    aid,
    slot,
    monster
  } = amgpSplitKey(key);
  const st = AMG_STORE.state;
  const mk = amgMonKey(slot, monster);
  const e = st.mons[aid] && st.mons[aid][mk];
  if (!e) return false;
  return amgSave({
    ...st,
    mons: {
      ...st.mons,
      [aid]: {
        ...st.mons[aid],
        [mk]: {
          ...e,
          str: amgClamp(e.str - n, 0, 100)
        }
      }
    }
  }) !== false;
};
const amgpCare = (key, now = Date.now()) => {
  if (!amgpOn() || !AMGP_CSTORE.loaded) return false;
  const s = amgSlotOf(now);
  const day = amgSlotDay(s);
  const cs = AMGP_CSTORE.state;
  const c = cs.mons[key];
  if (!c || c.k === 'away' || c.until < s || c.care === day) return false;
  AMGP_CSTORE.save({
    ...cs,
    mons: {
      ...cs.mons,
      [key]: {
        ...c,
        until: Math.max(s, c.until - AMGP_NUM.careSlots),
        care: day
      }
    },
    log: [...cs.log, {
      s,
      key,
      k: c.k,
      t: 'care'
    }].slice(-40)
  });
  amgpLowerStr(key, AMGP_NUM.careStr);
  return true;
};
const amgpFind = (key, now = Date.now()) => {
  if (!amgpOn() || !AMGP_CSTORE.loaded) return false;
  const s = amgSlotOf(now);
  const day = amgSlotDay(s);
  const cs = AMGP_CSTORE.state;
  const c = cs.mons[key];
  if (!c || c.k !== 'away' || c.until < s || c.find === day) return false;
  AMGP_CSTORE.save({
    ...cs,
    mons: {
      ...cs.mons,
      [key]: {
        ...c,
        until: s,
        find: day
      }
    },
    log: [...cs.log, {
      s,
      key,
      k: c.k,
      t: 'find'
    }].slice(-40)
  });
  amgpLowerStr(key, AMGP_NUM.findStr);
  return true;
};
const amgpSetPick = (aid, row, on, now = Date.now()) => {
  if (!amgpOn() || !AMGP_STORE.loaded || !row) return false;
  const st = AMGP_STORE.state;
  const i = amgpPickIndex(aid, row, st);
  const key = amgpKey(aid, row.slot, row.monster);
  if (!on) {
    if (i < 0) return false;
    return AMGP_STORE.save({
      ...st,
      picks: st.picks.filter((_, j) => j !== i)
    });
  }
  if (i >= 0 || st.picks.length >= amgpStageOf(st.days).cap || !amgpKeyOk(key)) return false;
  return AMGP_STORE.save({
    ...st,
    picks: [...st.picks, {
      aid,
      slot: row.slot,
      monster: row.monster,
      at: amgSlotOf(now)
    }],
    week: st.week[key] ? st.week : {
      ...st.week,
      [key]: amgpBlankWeek()
    }
  });
};
const amgpSetCells = (key, cells) => {
  if (!AMGP_STORE.loaded || !amgpKeyOk(key)) return false;
  const st = AMGP_STORE.state;
  const w = [...(st.week[key] || amgpBlankWeek())];
  for (const [i, c] of Object.entries(cells)) {
    const n = Number(i);
    if (Number.isInteger(n) && n >= 0 && n < 21 && amgpOkCode(c)) w[n] = c;
  }
  return AMGP_STORE.save({
    ...st,
    week: {
      ...st.week,
      [key]: w
    }
  });
};
const amgpCopyDay = (key, from, to) => {
  const w = AMGP_STORE.state.week[key] || amgpBlankWeek();
  const days = to === 'weekday' ? [0, 1, 2, 3, 4] : to === 'holiday' ? [5, 6] : [0, 1, 2, 3, 4, 5, 6];
  const cells = {};
  for (const d of days) for (let p = 0; p < 3; p++) cells[d * 3 + p] = w[from * 3 + p];
  return amgpSetCells(key, cells);
};
const amgpSetOnce = (key, code, now = Date.now()) => {
  if (!AMGP_STORE.loaded || !amgpKeyOk(key)) return false;
  const st = AMGP_STORE.state;
  const once = {
    ...st.once
  };
  if (code === 'clear') delete once[key];else if (amgpOkCode(code)) once[key] = {
    s: amgSlotOf(now) + 1,
    c: code
  };else return false;
  return AMGP_STORE.save({
    ...st,
    once
  });
};
const amgpMigrate = (now = Date.now()) => {
  if (!amgpOn() || !AMGP_STORE.loaded || AMGP_STORE.state.done.pickMoved_v1 || typeof AMG_STORE === 'undefined' || !AMG_STORE.loaded || typeof ASSISTANT_MASMON_STORE === 'undefined' || !ASSISTANT_MASMON_STORE.loaded) return false;
  let st = AMGP_STORE.state;
  const nowSlot = amgSlotOf(now);
  const g = AMG_STORE.state;
  for (const [aid, p] of Object.entries(g.plan || {})) for (const [sl, x] of Object.entries(p || {})) {
    if (!x || !Number.isInteger(x.s) || x.s <= nowSlot) continue;
    const row = (typeof assistantMasmonRowsOf === 'function' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, aid) : []).find(r => r.slot === Number(sl));
    if (!row) continue;
    const key = amgpKey(aid, row.slot, row.monster);
    const code = x.a === 'rest' ? 'R' : x.a === 'play' ? 'P' : (x.a === 'light' || x.a === 'heavy') && AMG_KEYS.includes(x.k) ? `${x.a === 'heavy' ? 'H' : 'L'}:${x.k}` : '';
    if (!code || !amgpKeyOk(key)) continue;
    if (!st.picks.some(q => amgpKey(q.aid, q.slot, q.monster) === key)) {
      if (st.picks.length >= amgpStageOf(st.days).cap) continue;
      st = {
        ...st,
        picks: [...st.picks, {
          aid,
          slot: row.slot,
          monster: row.monster,
          at: nowSlot
        }],
        week: st.week[key] ? st.week : {
          ...st.week,
          [key]: amgpBlankWeek()
        }
      };
    }
    st = {
      ...st,
      once: {
        ...st.once,
        [key]: {
          s: x.s,
          c: code
        }
      }
    };
  }
  return AMGP_STORE.save({
    ...st,
    done: {
      ...st.done,
      pickMoved_v1: true
    }
  });
};
const AMGP_FS = Object.freeze({
  L: [5, 1],
  H: [14, 4],
  S: [12, 2],
  R: [-30, -5],
  P: [-10, -15]
});
const amgpGainOf = (row, e, code, fat, mult = AMG_CARE.pickMult) => {
  const apt = amgAptOf(row.monster);
  const g = {};
  const add = (k, lo, hi) => {
    const m = AMG_APT_MULT[apt[k]] * (1 + 0.1 * (e.ind && e.ind[k] || 0)) * (fat >= 50 ? 0.7 : 1) * mult;
    const a = Math.max(1, Math.round(lo * m)),
      b = Math.max(1, Math.round(hi * m));
    g[k] = [(g[k] ? g[k][0] : 0) + a, (g[k] ? g[k][1] : 0) + b];
  };
  if (code === 'S') add(amgpPolicyKey(row, e), 2, 4);else if (/^L:/.test(code)) add(code.slice(2), 3, 6);else if (/^H:/.test(code)) {
    add(code.slice(2), 7, 12);
    add(AMG_SUB[code.slice(2)], 1, 3);
  }
  return g;
};
const amgpForecastDay = (aid, row, e, codes, fat0, str0, opt = {}) => {
  const T = AMG_TRAIT[aid] || AMG_TRAIT.atsu;
  let fat = fat0,
    str = str0;
  const pace = typeof amgbPace === 'function' ? amgbPace() : 1;
  const bm = typeof amgbGainMult === 'function' ? amgbGainMult(aid, row, null) : 1;
  let leftHi = Math.max(0, AMG_CARE.viewCap * pace - (opt.used || 0));
  let leftLo = leftHi;
  const out = [];
  for (let p = 0; p < codes.length; p++) {
    const c0 = codes[p];
    if (!c0) {
      out.push(null);
      continue;
    }
    const cond = opt.key && opt.slots ? amgpCondAt(opt.key, opt.slots[p]) : null;
    if (cond) {
      fat = amgClamp(fat - 30, 0, 100);
      str = amgClamp(str - 5, 0, 100);
      out.push({
        code: c0,
        as: 'X',
        cond: cond.k,
        auto: false,
        fat,
        str,
        sab: 0,
        hurt: 0,
        sick: 0,
        away: 0,
        g: {}
      });
      continue;
    }
    let code = c0;
    let auto = false;
    if (code === 'A') {
      auto = true;
      code = fat >= T.rest ? 'R' : str >= 50 ? 'P' : `L:${amgpPolicyKey(row, e)}`;
    }
    const sab = !auto && /^[LHS]/.test(code) ? amgpSabChance(fat, str) : 0;
    const g0 = bm > 0 ? amgpGainOf(row, e, code, fat, (auto ? 1 : AMG_CARE.pickMult) * bm) : {};
    const g = {};
    for (const [k, [a, b]] of Object.entries(g0)) {
      const bb = Math.min(b, leftHi);
      if (bb > 0) {
        const aa = Math.min(a, bb, leftLo);
        g[k] = [aa, bb];
        leftHi -= bb;
        leftLo -= aa;
      }
    }
    const capped = Object.entries(g0).some(([k, [, b]]) => !g[k] || g[k][1] < b);
    const [df, ds] = AMGP_FS[code[0]] || [0, 0];
    fat = amgClamp(fat + df, 0, 100);
    str = amgClamp(str + ds, 0, 100);
    const a = code[0] === 'H' ? 'heavy' : code[0] === 'S' ? 'shugyo' : code[0] === 'R' ? 'rest' : code[0] === 'P' ? 'play' : 'light';
    out.push({
      code: c0,
      as: code,
      auto,
      capped,
      fat,
      str,
      sab,
      hurt: auto ? 0 : amgpHurtChance(a, fat),
      sick: auto ? 0 : amgpSickChance(a, str),
      away: auto ? 0 : amgpAwayChance(str),
      g
    });
  }
  return out;
};
const amgpForecastWeek = (aid, row, e, key, now = Date.now()) => {
  const st = AMGP_STORE.state;
  const s0 = amgSlotOf(now);
  const day0 = amgSlotDay(s0);
  let fat = e.fat,
    str = e.str;
  const days = [];
  const total = {};
  for (let i = 0; i < 7; i++) {
    const day = day0 + i;
    const codes = [0, 1, 2].map(p => amgpCodeAt(key, day * 3 + p, st));
    const startFat = fat,
      startStr = str;
    const live = codes.map((c, p) => i === 0 && day * 3 + p <= s0 ? null : c);
    const f = amgpForecastDay(aid, row, e, live, fat, str, {
      key,
      slots: [0, 1, 2].map(p => day * 3 + p),
      used: i === 0 && e.dg && e.dg.d === day ? e.dg.n : 0
    });
    for (const x of f) if (x) {
      fat = x.fat;
      str = x.str;
      for (const [k, [a, b]] of Object.entries(x.g)) total[k] = [(total[k] ? total[k][0] : 0) + a, (total[k] ? total[k][1] : 0) + b];
    }
    days.push({
      day,
      wd: amgpWeekday(day),
      codes,
      f,
      startFat,
      startStr,
      fat,
      str
    });
  }
  return {
    days,
    total
  };
};
const amgpCodeName = c => {
  if (c === 'A') return 'まかせる';
  if (c === 'R') return '休み';
  if (c === 'P') return '遊び';
  if (c === 'S') return '修行';
  const [t, k] = String(c).split(':');
  return t === 'H' ? AMG_HEAVY[k] : AMG_LIGHT[k];
};
const amgpCodeIcon = c => ({
  A: '🍃',
  R: '😴',
  P: '🎈',
  S: '⚔'
})[c] || (String(c)[0] === 'H' ? '🏋' : '💪');
const amgpStatName = k => (AMG_STATS.find(x => x[0] === k) || [])[1] || '';
const amgpActName = x => x && AMGP_IDLE_NAME[x.a] || '';
const AMGP_HOST = {
  open: null,
  subs: new Set(),
  set(v) {
    this.open = v;
    this.subs.forEach(f => {
      try {
        f(v);
      } catch (_) {}
    });
  }
};
const assistantMasmonNoteOpen = (aid = null) => {
  if (!amgpOn()) return false;
  AMGP_HOST.set({
    aid: typeof aid === 'string' ? aid : null,
    at: Date.now()
  });
  return true;
};
function AssistantMasmonNoteHost({
  land = false
}) {
  const [open, setOpen] = React.useState(AMGP_HOST.open);
  React.useEffect(() => {
    const f = v => setOpen(v);
    AMGP_HOST.subs.add(f);
    return () => {
      AMGP_HOST.subs.delete(f);
    };
  }, []);
  if (!open || !amgpOn()) return null;
  return React.createElement(AssistantMasmonNote, {
    key: open.at,
    aid: open.aid,
    land: land,
    onClose: () => AMGP_HOST.set(null)
  });
}
function AssistantMasmonNoteBand({
  land = false
}) {
  const [st, setSt] = React.useState(AMGP_STORE.state);
  const [, setCs] = React.useState(0);
  React.useEffect(() => {
    const f = () => setCs(n => n + 1);
    AMGP_STORE.subs.add(setSt);
    AMGP_CSTORE.subs.add(f);
    if (amgpOn()) void amgpLoad();
    return () => {
      AMGP_STORE.subs.delete(setSt);
      AMGP_CSTORE.subs.delete(f);
    };
  }, []);
  if (!amgpOn()) return null;
  const sg = amgpStageOf(st.days);
  const hurt = Object.values(AMGP_CSTORE.state.mons).filter(c => c.until >= amgSlotOf()).length;
  return React.createElement("button", {
    type: "button",
    onClick: () => assistantMasmonNoteOpen(),
    "data-amgp-band": true,
    className: `mx-3 ${land ? 'mb-1' : 'mb-2'} flex min-h-[44px] w-[calc(100%-24px)] items-center gap-2 rounded-2xl border border-emerald-300/60 bg-slate-950/85 px-3 py-1.5 text-left text-white active:scale-[.98]`
  }, React.createElement("span", {
    className: "text-[20px]",
    "aria-hidden": "true"
  }, "📒"), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-emerald-200"
  }, "育成ノート"), React.createElement("span", {
    className: "block text-[11px] font-bold text-slate-200"
  }, "計画中 ", st.picks.length, "/", sg.cap, "体", hurt ? ` ・ 休んでいるマスモン ${hurt}体` : '')), React.createElement("span", {
    className: "text-[11px] font-black text-emerald-200",
    "aria-hidden": "true"
  }, "▶"));
}
function AssistantMasmonNoteRoomLink({
  id
}) {
  if (!amgpOn()) return null;
  return React.createElement("button", {
    type: "button",
    className: "mhl-row w-full text-left",
    "data-amgp-room-link": true,
    onClick: () => assistantMasmonNoteOpen(id)
  }, React.createElement("span", {
    className: "k"
  }, "📒 育成ノート"), React.createElement("span", {
    className: "min-w-0 text-[11px] font-bold"
  }, "予定を組む・疲れとストレスを見る"), React.createElement("span", {
    className: "ml-auto pl-1 text-[12px] font-black text-pink-300"
  }, "›"));
}
const amgpUseStores = () => {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const f = () => setTick(n => n + 1);
    const ss = [AMGP_STORE, AMGP_CSTORE, ...(typeof AMG_STORE !== 'undefined' ? [AMG_STORE] : []), ...(typeof ASSISTANT_MASMON_STORE !== 'undefined' ? [ASSISTANT_MASMON_STORE] : []), ...(typeof AMGS_STORE !== 'undefined' && AMGS_STORE ? [AMGS_STORE] : [])];
    ss.forEach(s => s.subs.add(f));
    return () => {
      ss.forEach(s => s.subs.delete(f));
    };
  }, []);
};
const amgpMonIcon = monster => {
  const m = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[monster] : null;
  return m && m.iconUrl ? React.createElement("img", {
    src: m.iconUrl,
    alt: "",
    className: "h-9 w-9 shrink-0 object-contain"
  }) : React.createElement("span", {
    className: "w-9 shrink-0 text-center text-[22px]"
  }, "🐾");
};
const amgpWhoName = aid => typeof assistantLifeName === 'function' ? assistantLifeName(aid) : aid;
const amgpPct = p => `${Math.round(p * 100)}%`;
const AMGP_TABS = Object.freeze([['list', '一覧'], ['plan', '計画'], ['log', '記録'], ['train', '修行'], ['ticket', 'チケット']]);
const AMGP_RO_TABS = Object.freeze([['list', '一覧'], ['deck', 'デッキ']]);
const AMGP_OPTIONS = Object.freeze(['A', ...AMG_KEYS.map(k => `L:${k}`), ...AMG_KEYS.map(k => `H:${k}`), 'S', 'R', 'P']);
const amgpOptionLabel = c => c === 'A' ? '🍃 助手にまかせる' : c === 'R' ? '😴 休み' : c === 'P' ? '🎈 遊び' : c === 'S' ? '⚔ 修行(いなければ軽い訓練)' : `${c[0] === 'H' ? '🏋 重' : '💪 軽'} ${amgpCodeName(c)}(${amgpStatName(c.slice(2))})`;
function AmgpShell({
  title,
  sub,
  tabs,
  tab,
  setTab,
  onClose,
  land,
  children,
  ro = false
}) {
  return React.createElement("div", {
    className: "fixed inset-0 z-[85] flex items-end justify-center bg-[#0b1020]/90",
    "data-amgp-note": ro ? 'readonly' : 'mine'
  }, React.createElement("div", {
    className: "flex w-full max-w-md flex-col rounded-t-3xl border-t-2 border-emerald-300/70 bg-slate-900 text-white",
    style: {
      height: land ? '96dvh' : '92dvh'
    }
  }, React.createElement("div", {
    className: `flex items-center gap-2 px-3 ${land ? 'pt-1.5' : 'pt-3'}`
  }, React.createElement("button", {
    type: "button",
    onClick: onClose,
    "aria-label": "閉じる",
    "data-mhl-sheet-close": true,
    className: "order-last min-h-[44px] min-w-[44px] shrink-0 rounded-xl border border-white/20 bg-slate-800 text-[18px] font-black leading-none text-white active:scale-95"
  }, "✕"), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: `truncate font-black ${land ? 'text-[14px]' : 'text-[16px]'}`
  }, "📒 ", title), !land && React.createElement("p", {
    className: "truncate text-[10.5px] font-bold text-slate-300"
  }, sub)), land && React.createElement("div", {
    className: "flex shrink-0 gap-1",
    role: "tablist"
  }, tabs.map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": tab === k,
    "data-amgp-tab": k,
    onClick: () => setTab(k),
    className: `min-h-[40px] rounded-xl px-2.5 text-[12px] font-black ${tab === k ? 'bg-emerald-400 text-emerald-950' : 'bg-slate-800 text-slate-200'}`
  }, label)))), !land && React.createElement("div", {
    className: "mt-2 flex gap-1 px-3",
    role: "tablist"
  }, tabs.map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": tab === k,
    "data-amgp-tab": k,
    onClick: () => setTab(k),
    className: `min-h-[40px] flex-1 rounded-xl text-[12px] font-black ${tab === k ? 'bg-emerald-400 text-emerald-950' : 'bg-slate-800 text-slate-200'}`
  }, label))), React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto px-3 pb-6 pt-2"
  }, children)));
}
function AmgpBars({
  st,
  add = null
}) {
  return React.createElement("div", {
    className: "grid gap-y-1",
    "data-amgp-stats": true
  }, AMG_STATS.map(([k, label]) => {
    const v = Number(st && st[k]) || 0;
    const g = add && add[k];
    return React.createElement("div", {
      key: k,
      className: "flex items-center gap-1.5 text-[11px] font-bold"
    }, React.createElement("span", {
      className: "w-[48px] shrink-0"
    }, label), React.createElement("span", {
      className: "relative h-2 flex-1 overflow-hidden rounded bg-slate-700"
    }, React.createElement("i", {
      className: "absolute inset-y-0 left-0 bg-emerald-400",
      style: {
        width: `${Math.min(100, v / AMG_MAX * 100)}%`
      }
    }), g && React.createElement("i", {
      className: "absolute inset-y-0 bg-amber-300",
      style: {
        left: `${Math.min(100, v / AMG_MAX * 100)}%`,
        width: `${Math.min(100, g[1] / AMG_MAX * 100)}%`
      }
    })), React.createElement("b", {
      className: "w-[30px] shrink-0 text-right text-amber-200"
    }, v), add && React.createElement("span", {
      className: "w-[54px] shrink-0 text-right text-[10px] text-amber-300",
      "data-amgp-gain": k
    }, g ? `+${g[0]}〜${g[1]}` : ''));
  }));
}
const AMGP_FS_LINES = Object.freeze({
  fat: Object.freeze([[60, '#fbbf24', 'サボりやすい'], [70, '#fb7185', 'けが']]),
  str: Object.freeze([[50, '#fbbf24', 'サボりやすい'], [60, '#fb923c', '病気'], [80, '#f43f5e', '家出']])
});
const amgpOptionSub = c => c === 'A' ? '助手が決める' : c === 'R' ? '疲れがとれる' : c === 'P' ? 'ストレスがとれる' : c === 'S' ? 'いなければ軽い訓練' : `${amgpStatName(c.slice(2))}・${c[0] === 'H' ? '重い' : '軽い'}`;
const amgpDayCapNow = () => Math.round(AMG_CARE.viewCap * (typeof amgbPace === 'function' ? amgbPace() : 1));
const amgpRiskOf = f => f && !f.auto && !f.cond ? [['サボり', f.sab], ['けが', f.hurt], ['病気', f.sick], ['家出', f.away]].filter(([, v]) => v > 0) : [];
function AmgpFsGauge({
  kind,
  start,
  ends
}) {
  const label = kind === 'fat' ? '疲れ' : 'ストレス';
  const vals = ends.filter(v => Number.isFinite(v));
  const peak = vals.length ? Math.max(start, ...vals) : start;
  const last = vals.length ? vals[vals.length - 1] : start;
  const pct = v => `${Math.max(0, Math.min(100, v))}%`;
  const lines = AMGP_FS_LINES[kind];
  const over = lines.filter(([v]) => peak >= v).pop();
  return React.createElement("div", {
    className: "mt-1.5",
    "data-amgp-gauge": kind
  }, React.createElement("div", {
    className: "flex items-baseline gap-1.5 text-[11px] font-black"
  }, React.createElement("span", {
    className: "w-[56px] shrink-0 text-left"
  }, label), React.createElement("span", {
    className: "flex-1 text-left text-[10px] font-bold",
    style: {
      color: over ? over[1] : '#94a3b8'
    }
  }, over ? `⚠ ${over[2]}の線をこえる` : 'だいじょうぶ'), React.createElement("b", {
    className: "shrink-0 text-right text-amber-200",
    "data-amgp-gauge-num": true
  }, start, " → ", last, peak > last ? `(1番高い ${peak})` : '')), React.createElement("div", {
    className: "relative mt-1 h-3 overflow-hidden rounded-full bg-slate-700"
  }, React.createElement("i", {
    className: "absolute inset-y-0 left-0 bg-slate-300",
    style: {
      width: pct(Math.min(start, peak))
    }
  }), peak > start && React.createElement("i", {
    className: "absolute inset-y-0",
    style: {
      left: pct(start),
      width: pct(peak - start),
      background: kind === 'fat' ? '#f59e0b' : '#f472b6'
    },
    "data-amgp-gauge-add": true
  }), lines.map(([v, c]) => React.createElement("i", {
    key: v,
    className: "absolute inset-y-0 w-[2px]",
    style: {
      left: `calc(${pct(v)} - 1px)`,
      background: c
    }
  }))), React.createElement("div", {
    className: "relative h-3 text-[8.5px] font-black"
  }, lines.map(([v, c]) => React.createElement("span", {
    key: v,
    className: "absolute -translate-x-1/2",
    style: {
      left: pct(v),
      color: c
    }
  }, v))));
}
function AmgpDayPlan({
  x,
  d,
  di,
  setDi,
  w
}) {
  const [open, setOpen] = React.useState(null);
  const [help, setHelp] = React.useState(false);
  const [copied, setCopied] = React.useState('');
  const wd = d.wd;
  const g = {};
  for (const f of d.f) if (f) for (const [k, [a, b]] of Object.entries(f.g)) g[k] = [(g[k] ? g[k][0] : 0) + a, (g[k] ? g[k][1] : 0) + b];
  const risks = [0, 1, 2].flatMap(p => amgpRiskOf(d.f[p]).map(([n, v]) => `${AMG_PERIOD_NAME[p]}: ${n} ${amgpPct(v)}`));
  const copy = (mode, msg) => {
    amgpCopyDay(x.key, wd, mode);
    setCopied(msg);
  };
  return React.createElement("div", {
    "data-amgp-dayplan": true
  }, React.createElement("div", {
    className: "mt-2 flex items-center gap-1.5"
  }, React.createElement("button", {
    type: "button",
    disabled: di <= 0,
    onClick: () => {
      setDi(di - 1);
      setOpen(null);
      setCopied('');
    },
    className: "min-h-[36px] rounded-full bg-slate-800 px-3 text-[12px] font-black disabled:opacity-40",
    "aria-label": "前の日"
  }, "‹"), React.createElement("span", {
    className: "flex-1 text-center text-[13px] font-black"
  }, AMGP_DAY_NAME[wd], "曜日", di === 0 ? '(今日)' : ''), React.createElement("button", {
    type: "button",
    disabled: di >= 6,
    onClick: () => {
      setDi(di + 1);
      setOpen(null);
      setCopied('');
    },
    className: "min-h-[36px] rounded-full bg-slate-800 px-3 text-[12px] font-black disabled:opacity-40",
    "aria-label": "次の日"
  }, "›")), React.createElement("div", {
    className: "mt-2 flex items-center gap-1.5"
  }, React.createElement("p", {
    className: "flex-1 text-left text-[12px] font-black text-emerald-200"
  }, "📅 この日の予定(押して変える)"), React.createElement("button", {
    type: "button",
    onClick: () => setHelp(!help),
    className: `min-h-[30px] min-w-[30px] rounded-full text-[12px] font-black ${help ? 'bg-sky-400 text-sky-950' : 'bg-slate-700'}`,
    "aria-label": "説明",
    "data-amgp-help-btn": true
  }, "？")), help && React.createElement("div", {
    className: "mt-1 space-y-1 rounded-xl bg-slate-800 p-2 text-left text-[10.5px] font-bold text-slate-200",
    "data-amgp-help": true
  }, React.createElement("p", null, "朝(4:00)・昼(12:00)・夜(18:00)に何をするかを決めます。決めた予定は毎週くり返します。"), React.createElement("p", null, "計画の回はよく伸びて(1.3倍)、失敗しにくくなります。1日に伸びるのは", amgpDayCapNow(), "までで、こえる分は伸びません。「🍃 まかせる」の回は", amgpWhoName(x.aid), "が様子を見て決めます。"), React.createElement("p", null, "疲れ60・ストレス50からサボりやすく、疲れ70で重い訓練・修行のけが、ストレス60で病気、80で家出が起きることがあります。計画のマスモンは自動では休まないので、「😴 休み」「🎈 遊び」を入れてください。")), React.createElement("div", {
    className: "mt-1.5 grid grid-cols-3 gap-1.5",
    "data-amgp-slots": true
  }, [0, 1, 2].map(p => {
    const f = d.f[p];
    const code = w[wd * 3 + p];
    const cond = f && f.cond && AMGP_COND[f.cond];
    const rk = amgpRiskOf(f);
    return React.createElement("button", {
      key: p,
      type: "button",
      disabled: !f,
      onClick: () => setOpen(open === p ? null : p),
      "data-amgp-slot": p,
      className: `flex min-h-[96px] flex-col items-center justify-start rounded-xl border-2 px-1 py-1.5 text-center disabled:opacity-40 ${open === p ? 'border-emerald-300 bg-emerald-950/70' : rk.length ? 'border-rose-300/70 bg-slate-800' : 'border-white/10 bg-slate-800'}`
    }, React.createElement("span", {
      className: "text-[10px] font-black text-slate-300"
    }, AMG_PERIOD_NAME[p], " ", ['4:00', '12:00', '18:00'][p]), React.createElement("span", {
      className: "mt-0.5 text-[24px] leading-none"
    }, cond ? cond.icon : amgpCodeIcon(code)), React.createElement("span", {
      className: "mt-1 whitespace-nowrap text-[11.5px] font-black"
    }, cond ? cond.name : amgpCodeName(code)), React.createElement("span", {
      className: "whitespace-nowrap text-[9.5px] font-bold text-slate-300"
    }, !f ? 'もう過ぎた' : cond ? '休みになる' : amgpOptionSub(code)), f && f.capped && React.createElement("span", {
      className: "mt-0.5 whitespace-nowrap rounded bg-amber-700 px-1 text-[9px] font-black",
      "data-amgp-slot-capped": true
    }, "⏸ 上限で止まる"), rk.length > 0 && React.createElement("span", {
      className: "mt-0.5 rounded bg-rose-700 px-1 text-[9px] font-black",
      "data-amgp-slot-risk": true
    }, "⚠ ", rk[0][0], " ", amgpPct(rk[0][1])));
  })), open !== null && d.f[open] && React.createElement("div", {
    className: "mt-1.5 rounded-xl border border-emerald-300/50 bg-slate-950 p-2",
    "data-amgp-picker": true
  }, React.createElement("p", {
    className: "text-left text-[11px] font-black text-emerald-200"
  }, AMG_PERIOD_NAME[open], "にすること"), React.createElement("div", {
    className: "mt-1 grid grid-cols-2 gap-1"
  }, AMGP_OPTIONS.map(c => {
    const full = c.length > 2 && x.e.st[c.slice(2)] >= AMG_MAX;
    const on = w[wd * 3 + open] === c;
    return React.createElement("button", {
      key: c,
      type: "button",
      disabled: full,
      onClick: () => {
        amgpSetCells(x.key, {
          [wd * 3 + open]: c
        });
        setOpen(null);
        setCopied('');
      },
      "data-amgp-opt": c,
      className: `flex min-h-[40px] items-center gap-1.5 rounded-lg px-1.5 text-left disabled:opacity-40 ${on ? 'bg-emerald-400 text-emerald-950' : c[0] === 'H' ? 'bg-violet-800' : c[0] === 'L' ? 'bg-blue-800' : 'bg-slate-700'}`
    }, React.createElement("span", {
      className: "text-[16px] leading-none"
    }, amgpCodeIcon(c)), React.createElement("span", {
      className: "min-w-0 leading-tight"
    }, React.createElement("b", {
      className: "block whitespace-nowrap text-[11px] font-black"
    }, amgpCodeName(c)), React.createElement("span", {
      className: "block whitespace-nowrap text-[9px] font-bold opacity-80"
    }, full ? 'もう上限' : amgpOptionSub(c))));
  }))), React.createElement("p", {
    className: "mt-3 text-left text-[11px] font-black text-slate-200"
  }, "📈 この日で伸びる見通し(黄色が伸びる分)"), React.createElement("div", {
    className: "mt-1"
  }, React.createElement(AmgpBars, {
    st: x.e.st,
    add: g
  })), d.f.some(f => f && f.capped) && React.createElement("p", {
    className: "mt-1 rounded-xl bg-amber-950/70 p-2 text-left text-[10.5px] font-bold text-amber-100",
    "data-amgp-capped": true
  }, "⏸ 1日に伸びるのは", amgpDayCapNow(), "まで。", [0, 1, 2].filter(p => d.f[p] && d.f[p].capped).map(p => AMG_PERIOD_NAME[p]).join('・'), "の訓練は、上限で伸びが止まります(疲れ・ストレスはたまります)"), React.createElement("p", {
    className: "mt-3 text-left text-[11px] font-black text-slate-200"
  }, "🔋 疲れとストレスの見通し(色が、この日に増える分)"), React.createElement("div", {
    "data-amgp-fs": true
  }, React.createElement(AmgpFsGauge, {
    kind: "fat",
    start: d.startFat,
    ends: d.f.map(f => f ? f.fat : NaN)
  }), React.createElement(AmgpFsGauge, {
    kind: "str",
    start: d.startStr,
    ends: d.f.map(f => f ? f.str : NaN)
  })), risks.length > 0 && React.createElement("p", {
    className: "mt-1 rounded-xl border border-rose-300/60 bg-rose-950/60 p-2 text-left text-[10.5px] font-bold text-rose-100",
    "data-amgp-day-risk": true
  }, "⚠ ", risks.join(' ・ ')), React.createElement("p", {
    className: "mt-3 text-left text-[11px] font-black text-slate-200"
  }, "📄 この日と同じ予定にする"), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1.5",
    "data-amgp-copy": true
  }, React.createElement("button", {
    type: "button",
    onClick: () => copy('all', '毎日'),
    className: "min-h-[40px] rounded-xl bg-slate-700 px-1 text-center text-[11px] font-black"
  }, "毎日(7日)"), React.createElement("button", {
    type: "button",
    onClick: () => copy('weekday', '平日'),
    className: "min-h-[40px] rounded-xl bg-slate-700 px-1 text-center text-[11px] font-black"
  }, "平日(月〜金)"), React.createElement("button", {
    type: "button",
    onClick: () => copy('holiday', '土日'),
    className: "min-h-[40px] rounded-xl bg-slate-700 px-1 text-center text-[11px] font-black"
  }, "土日")), copied && React.createElement("p", {
    className: "mt-1 text-left text-[10.5px] font-bold text-emerald-200",
    "data-amgp-copied": true
  }, "✓ ", copied, "を", AMGP_DAY_NAME[wd], "曜日と同じ予定にしました"));
}
const amgpLevelColor = v => v >= 70 ? 'text-rose-300' : v >= 60 ? 'text-amber-300' : 'text-slate-200';
function AssistantMasmonNote({
  readOnly = false,
  data = null,
  ownerName = '',
  onClose,
  aid = null,
  land = false
}) {
  if (readOnly) return React.createElement(AmgpReadOnly, {
    data: data,
    ownerName: ownerName,
    onClose: onClose,
    land: land,
    aid: aid
  });
  return React.createElement(AmgpMine, {
    onClose: onClose,
    aid: aid,
    land: land
  });
}
function AmgpMine({
  onClose,
  aid = null,
  land = false
}) {
  amgpUseStores();
  const [tab, setTab] = React.useState('list');
  const [filter, setFilter] = React.useState(aid);
  const [sel, setSel] = React.useState(null);
  const [ready, setReady] = React.useState(AMGP_STORE.loaded && AMGP_CSTORE.loaded);
  const ids = typeof ASSISTANT_LIFE_HOUSE_ORDER !== 'undefined' ? ASSISTANT_LIFE_HOUSE_ORDER : [];
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await amgpLoad();
        if (typeof ASSISTANT_MASMON_STORE !== 'undefined') await ASSISTANT_MASMON_STORE.load();
        if (typeof AMG_STORE !== 'undefined') await AMG_STORE.load();
        for (const id of ids) {
          try {
            if (typeof amgTick === 'function') await amgTick(id);
          } catch (_) {}
        }
        amgpMigrate();
      } catch (_) {}
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);
  if (!amgpOn()) return null;
  const ms = typeof ASSISTANT_MASMON_STORE !== 'undefined' ? ASSISTANT_MASMON_STORE.state : null;
  const all = [];
  for (const id of ids) for (const row of ms && typeof assistantMasmonRowsOf === 'function' ? assistantMasmonRowsOf(ms, id) : []) {
    const e = typeof amgEntryOf === 'function' ? amgEntryOf(id, row) : null;
    if (e) all.push({
      aid: id,
      row,
      e,
      key: amgpKey(id, row.slot, row.monster)
    });
  }
  const st = AMGP_STORE.state;
  const sg = amgpStageOf(st.days);
  const nowSlot = amgSlotOf();
  const picked = st.picks.map(p => all.find(x => x.aid === p.aid && x.row.slot === p.slot && x.row.monster === p.monster)).filter(Boolean);
  const others = all.filter(x => !picked.includes(x) && (!filter || x.aid === filter));
  const cur = all.find(x => x.key === sel) || picked[0] || null;
  const nameOf = x => x.row.nick || (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[x.row.monster] || {}).name || '';
  const todayN = x => x.e.dg && x.e.dg.d === amgSlotDay(nowSlot) ? x.e.dg.n : 0;
  const condTag = x => {
    const c = amgpCondAt(x.key, nowSlot + 1) || amgpCondAt(x.key, nowSlot);
    return c ? c : null;
  };
  const pickSel = x => React.createElement("div", {
    className: "flex flex-wrap gap-1.5",
    "data-amgp-pick-sel": true
  }, (picked.length ? picked : all.slice(0, 8)).map(x => React.createElement("button", {
    key: x.key,
    type: "button",
    onClick: () => setSel(x.key),
    className: `flex min-h-[40px] items-center gap-1 rounded-xl border px-2 text-[11.5px] font-black ${cur && cur.key === x.key ? 'border-emerald-300 bg-emerald-900' : 'border-white/15 bg-slate-800'}`
  }, nameOf(x), React.createElement("small", {
    className: "text-[9.5px] text-slate-300"
  }, amgpWhoName(x.aid)))));
  const card = (x, isPick) => {
    const c = condTag(x);
    const today = amgSlotDay(nowSlot);
    const nextCode = isPick ? amgpCodeAt(x.key, nowSlot + 1) : 'A';
    return React.createElement("div", {
      key: x.key,
      className: `mt-1.5 rounded-2xl border p-2 ${isPick ? 'border-emerald-300 bg-emerald-950/70' : 'border-white/10 bg-slate-800/70'}`,
      "data-amgp-mon": x.key
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, amgpMonIcon(x.row.monster), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("div", {
      className: "flex min-w-0 items-center gap-1",
      "data-amgp-name-row": true
    }, React.createElement("p", {
      className: "min-w-0 truncate text-[13px] font-black"
    }, nameOf(x), " ", React.createElement("small", {
      className: "text-[10px] text-slate-300"
    }, amgpWhoName(x.aid), "のマスモン・育成Lv.", x.e.lv)), typeof AmgbPowerTag === 'function' && React.createElement("span", {
      className: "shrink-0",
      "data-amgp-power-tag": true
    }, React.createElement(AmgbPowerTag, {
      aid: x.aid,
      row: x.row
    }))), React.createElement("p", {
      className: "text-[10.5px] font-bold text-slate-300"
    }, isPick ? `次の回: ${amgpCodeIcon(nextCode)} ${amgpCodeName(nextCode)} ・ ` : '', "疲れ ", React.createElement("b", {
      className: amgpLevelColor(x.e.fat)
    }, x.e.fat), " ・ ストレス ", React.createElement("b", {
      className: amgpLevelColor(x.e.str + 10)
    }, x.e.str), " ・ 今日の伸び ", todayN(x), "/", (isPick ? 20 : 15) * (typeof amgbPace === 'function' ? amgbPace() : 1)), c && React.createElement("p", {
      className: "text-[11px] font-black text-rose-200",
      "data-amgp-cond": c.k
    }, AMGP_COND[c.k].icon, " ", AMGP_COND[c.k].name, "(あと", Math.max(1, Math.ceil((c.until - nowSlot) / 3)), "日くらい・対戦には出られます)")), isPick ? React.createElement("span", {
      className: "shrink-0 rounded-lg bg-emerald-400 px-1.5 py-0.5 text-[10px] font-black text-emerald-950"
    }, "計画中") : React.createElement("span", {
      className: "shrink-0 rounded-lg bg-slate-600 px-1.5 py-0.5 text-[10px] font-black"
    }, "まかせる")), React.createElement("div", {
      className: "mt-1.5 flex flex-wrap gap-1.5"
    }, isPick && React.createElement("button", {
      type: "button",
      onClick: () => {
        setSel(x.key);
        setTab('plan');
      },
      "data-amgp-go-plan": true,
      className: "min-h-[40px] rounded-xl bg-emerald-600 px-3 text-[11.5px] font-black"
    }, "🗓 予定を組む"), isPick && React.createElement("button", {
      type: "button",
      onClick: () => amgpSetPick(x.aid, x.row, false),
      "data-amgp-unpick": true,
      className: "min-h-[40px] rounded-xl bg-slate-700 px-3 text-[11.5px] font-black"
    }, "計画から外す"), !isPick && React.createElement("button", {
      type: "button",
      disabled: st.picks.length >= sg.cap,
      onClick: () => amgpSetPick(x.aid, x.row, true),
      "data-amgp-pick": true,
      className: "min-h-[40px] rounded-xl bg-emerald-700 px-3 text-[11.5px] font-black disabled:bg-slate-700 disabled:text-slate-400"
    }, "📌 計画して育てる"), typeof AmgsSleepButton === 'function' && React.createElement(AmgsSleepButton, {
      aid: x.aid,
      row: x.row
    }), c && c.k !== 'away' && React.createElement("button", {
      type: "button",
      disabled: c.care === today,
      onClick: () => amgpCare(x.key),
      "data-amgp-care": true,
      className: "min-h-[40px] rounded-xl bg-pink-700 px-3 text-[11.5px] font-black disabled:bg-slate-700 disabled:text-slate-400"
    }, c.care === today ? '🩹 今日は看病した' : `🩹 ${amgpWhoName(x.aid)}に看病してもらう`), c && c.k === 'away' && React.createElement("button", {
      type: "button",
      disabled: c.find === today,
      onClick: () => amgpFind(x.key),
      "data-amgp-find": true,
      className: "min-h-[40px] rounded-xl bg-sky-700 px-3 text-[11.5px] font-black disabled:bg-slate-700"
    }, "🔎 ", amgpWhoName(x.aid), "にさがしに行ってもらう")));
  };
  let body = null;
  if (!ready) body = React.createElement("p", {
    className: "mt-6 text-center text-[12px] font-bold text-slate-300"
  }, "読み込み中…");else if (tab === 'list') {
    const toNext = sg.next !== null ? sg.next - st.days : 0;
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "rounded-2xl border border-amber-300/50 bg-slate-950 p-2",
      "data-amgp-stage": sg.lv
    }, React.createElement("p", {
      className: "text-[12px] font-black text-amber-200"
    }, "📒 ノートの段 ", sg.lv, " ・ 計画で育てた日 ", st.days, sg.next !== null ? `/${sg.next}` : ''), React.createElement("span", {
      className: "mt-1 block h-2 overflow-hidden rounded bg-slate-700"
    }, React.createElement("i", {
      className: "block h-full bg-amber-300",
      style: {
        width: `${sg.next === null ? 100 : Math.min(100, st.days / sg.next * 100)}%`
      }
    })), React.createElement("p", {
      className: "mt-1 text-[10.5px] font-bold text-slate-300"
    }, sg.next === null ? '最後の段です。5体まで計画して育てられます' : `あと${toNext}日で段${sg.lv + 1} → 計画できるマスモンが${sg.lv + 1}体に(計画のマスモンが予定で育った日を、1体ごとに数えます)`)), React.createElement("p", {
      className: "mt-3 text-[12px] font-black text-emerald-200"
    }, "📌 計画して育てるマスモン(", picked.length, "/", sg.cap, ")"), picked.map(x => card(x, true)), Array.from({
      length: Math.max(0, AMGP_MAX - Math.max(sg.cap, picked.length))
    }).slice(0, 1).map((_, i) => React.createElement("p", {
      key: i,
      className: "mt-1.5 rounded-2xl border-2 border-dashed border-white/20 p-2 text-center text-[11px] font-bold text-slate-400",
      "data-amgp-locked": true
    }, "🔒 ", sg.cap + 1, "体目は段", sg.cap + 1, "で(あと", toNext, "日)")), picked.length < sg.cap && React.createElement("p", {
      className: "mt-1 text-[10.5px] font-bold text-slate-300"
    }, "下の一覧の「📌 計画して育てる」で選べます(いつでも外せます)"), React.createElement("p", {
      className: "mt-3 text-[12px] font-black text-slate-200"
    }, "🍃 助手まかせ(自主育成) ", others.length, "体"), React.createElement("div", {
      className: "mt-1 flex flex-wrap gap-1",
      "data-amgp-filter": true
    }, [null, ...ids.filter(id => all.some(x => x.aid === id))].map(id => React.createElement("button", {
      key: id || 'all',
      type: "button",
      onClick: () => setFilter(id),
      className: `min-h-[34px] rounded-full px-3 text-[11px] font-black ${filter === id ? 'bg-emerald-400 text-emerald-950' : 'bg-slate-800'}`
    }, id ? amgpWhoName(id) : '全員'))), others.map(x => card(x, false)), typeof AmgsSection === 'function' && React.createElement(AmgsSection, {
      filter: filter
    }), !all.length && React.createElement("p", {
      className: "mt-3 text-[11.5px] font-bold text-slate-300"
    }, "まだ育成している助手のマスモンがいません"));
  } else if (tab === 'plan') body = cur && picked.includes(cur) ? React.createElement(AmgpPlanTab, {
    x: cur,
    nameOf: nameOf,
    pickSel: pickSel(cur)
  }) : React.createElement("p", {
    className: "mt-4 text-[12px] font-bold text-slate-300",
    "data-amgp-plan-empty": true
  }, "「一覧」で計画して育てるマスモンを選ぶと、ここで朝・昼・夜の予定を組めます");else if (tab === 'log') body = cur ? React.createElement(AmgpLogTab, {
    x: cur,
    nameOf: nameOf,
    pickSel: pickSel(cur)
  }) : React.createElement("p", {
    className: "mt-4 text-[12px] font-bold text-slate-300"
  }, "記録はまだありません");else if (tab === 'train') {
    const who = cur && typeof assistantById === 'function' ? assistantById(cur.aid) : null;
    body = React.createElement(React.Fragment, null, pickSel(cur), cur && who && typeof AmgtCard === 'function' ? React.createElement("div", {
      className: "mt-2"
    }, React.createElement(AmgtCard, {
      who: who,
      t: cur.row,
      e: cur.e
    })) : React.createElement("p", {
      className: "mt-3 text-[11.5px] font-bold text-slate-300"
    }, "修行は、助手がモンヒロバトルにいる時間にできます。予定の「⚔ 修行」の回は、助手がいればその回に修行します"));
  } else if (tab === 'ticket') {
    const rows = ids.map(id => {
      let info = null;
      try {
        info = typeof assistantMasmonRanchRowInfo === 'function' ? assistantMasmonRanchRowInfo(id) : null;
      } catch (_) {
        info = null;
      }
      return info ? {
        id,
        info
      } : null;
    }).filter(Boolean);
    body = React.createElement(React.Fragment, null, React.createElement("p", {
      className: "text-[11.5px] font-bold text-slate-300"
    }, "助手がM/B管理にいる時間帯に、その助手のマスモンへトレーニングチケットを使ってあげられます(時間帯ごとに助手1人1枚)"), rows.length ? rows.map(({
      id,
      info
    }) => React.createElement("button", {
      key: id,
      type: "button",
      disabled: info.used,
      onClick: () => {
        try {
          assistantMasmonRanchOpen(id);
        } catch (_) {}
      },
      "data-amgp-ticket": id,
      className: "mt-1.5 min-h-[44px] w-full rounded-xl bg-emerald-700 px-3 text-left text-[12px] font-black disabled:bg-slate-700 disabled:text-slate-400"
    }, "🎫 ", amgpWhoName(id), "のマスモンに使う", info.used ? '(この時間帯は済み)' : '')) : React.createElement("p", {
      className: "mt-2 rounded-xl bg-slate-800 p-2 text-[11.5px] font-bold text-slate-300",
      "data-amgp-ticket-none": true
    }, "いまM/B管理にいる助手はいません"), typeof AssistantMasmonRanchHost === 'function' && React.createElement(AssistantMasmonRanchHost, null));
  }
  return React.createElement(AmgpShell, {
    title: "育成ノート",
    sub: `助手のマスモン ${all.length}体 ・ 計画中 ${picked.length}/${sg.cap}体`,
    tabs: AMGP_TABS,
    tab: tab,
    setTab: setTab,
    onClose: onClose,
    land: land
  }, body);
}
function AmgpPlanTab({
  x,
  nameOf,
  pickSel
}) {
  const [mode, setMode] = React.useState('week');
  const now = Date.now();
  const s0 = amgSlotOf(now);
  const day0 = amgSlotDay(s0);
  const [di, setDi] = React.useState(0);
  const fw = amgpForecastWeek(x.aid, x.row, x.e, x.key, now);
  const w = AMGP_STORE.state.week[x.key] || amgpBlankWeek();
  const once = AMGP_STORE.state.once[x.key] && AMGP_STORE.state.once[x.key].s === s0 + 1 ? AMGP_STORE.state.once[x.key].c : '';
  const d = fw.days[di];
  const wd = d.wd;
  const sel = (code, onChange, attr) => React.createElement("select", _extends({
    className: "min-w-0 rounded-lg bg-slate-800 px-1.5 py-1 text-[11px] font-black text-white",
    value: code,
    onChange: ev => onChange(ev.target.value)
  }, attr), AMGP_OPTIONS.map(c => React.createElement("option", {
    key: c,
    value: c,
    disabled: c.length > 2 && x.e.st[c.slice(2)] >= AMG_MAX
  }, amgpOptionLabel(c))));
  const warn = fw.days.flatMap(dd => (dd.f || []).map((f, p) => f && !f.auto && (f.fat >= 70 || f.str >= 60 || f.sab > 0) ? {
    dd,
    p,
    f
  } : null)).filter(Boolean)[0];
  return React.createElement(React.Fragment, null, pickSel, React.createElement("div", {
    className: "mt-2 flex items-center gap-1.5"
  }, [['week', '週'], ['day', '1日']].map(([k, l]) => React.createElement("button", {
    key: k,
    type: "button",
    onClick: () => setMode(k),
    "data-amgp-mode": k,
    className: `min-h-[36px] rounded-full px-4 text-[12px] font-black ${mode === k ? 'bg-emerald-400 text-emerald-950' : 'bg-slate-800'}`
  }, l)), React.createElement("span", {
    className: "ml-auto truncate text-[11px] font-bold text-slate-300"
  }, nameOf(x), "(", amgpWhoName(x.aid), ")")), React.createElement("div", {
    className: "mt-2 rounded-xl border border-sky-300/40 bg-slate-950 p-2",
    "data-amgp-once": true
  }, React.createElement("p", {
    className: "text-[10.5px] font-black text-sky-200"
  }, "次の回(", AMG_PERIOD_NAME[(s0 + 1) % 3], ")だけ変える"), React.createElement("div", {
    className: "mt-1 flex items-center gap-1.5"
  }, sel(once || amgpCodeAt(x.key, s0 + 1), c => amgpSetOnce(x.key, c), {
    'data-amgp-once-select': 1
  }), once && React.createElement("button", {
    type: "button",
    onClick: () => amgpSetOnce(x.key, 'clear'),
    className: "min-h-[34px] rounded-lg bg-slate-700 px-2 text-[11px] font-black"
  }, "予定どおりに戻す"))), mode === 'week' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-2 grid gap-1",
    style: {
      gridTemplateColumns: '28px 1fr 1fr 1fr 52px'
    },
    "data-amgp-week": true
  }, React.createElement("span", null), AMG_PERIOD_NAME.map(p => React.createElement("span", {
    key: p,
    className: "text-center text-[10px] font-black text-slate-400"
  }, p)), React.createElement("span", {
    className: "text-center text-[10px] font-black text-slate-400"
  }, "疲/ス"), fw.days.map((dd, i) => React.createElement(React.Fragment, {
    key: dd.day
  }, React.createElement("span", {
    className: `flex items-center justify-center rounded-lg text-[11px] font-black ${i === 0 ? 'bg-emerald-400 text-emerald-950' : 'bg-slate-800'}`
  }, AMGP_DAY_NAME[dd.wd]), dd.codes.map((c, p) => React.createElement("button", {
    key: p,
    type: "button",
    onClick: () => {
      setDi(i);
      setMode('day');
    },
    "data-amgp-cell": dd.wd * 3 + p,
    className: `min-h-[34px] truncate rounded-lg px-1 text-[10.5px] font-black ${dd.f[p] && dd.f[p].cond ? 'bg-slate-700 text-slate-300' : c === 'A' ? 'bg-teal-800' : c === 'R' || c === 'P' ? 'bg-slate-600' : c === 'S' ? 'bg-orange-700' : c[0] === 'H' ? 'bg-violet-700' : 'bg-blue-700'} ${!dd.f[p] ? 'opacity-40' : ''}`,
    "data-amgp-cond": dd.f[p] && dd.f[p].cond ? dd.f[p].cond : undefined
  }, dd.f[p] && dd.f[p].cond && AMGP_COND[dd.f[p].cond] ? `${AMGP_COND[dd.f[p].cond].icon}${AMGP_COND[dd.f[p].cond].name}` : React.createElement(React.Fragment, null, amgpCodeIcon(c), amgpCodeName(c)))), React.createElement("span", {
    className: `flex items-center justify-center rounded-lg text-[10.5px] font-black ${dd.fat >= 70 || dd.str >= 70 ? 'bg-rose-700' : dd.fat >= 60 || dd.str >= 60 ? 'bg-amber-700' : 'bg-slate-800'}`,
    "data-amgp-day-end": dd.wd
  }, dd.fat, "/", dd.str)))), warn && React.createElement("p", {
    className: "mt-2 rounded-xl border border-rose-300/60 bg-rose-950/60 p-2 text-[11px] font-bold text-rose-100",
    "data-amgp-warn": true
  }, "⚠ ", AMGP_DAY_NAME[warn.dd.wd], "の", AMG_PERIOD_NAME[warn.p], ": 疲れ", warn.f.fat, "・ストレス", warn.f.str, warn.f.sab > 0 ? ` → サボり ${amgpPct(warn.f.sab)}` : '', warn.f.hurt > 0 ? ` ・ けが ${amgpPct(warn.f.hurt)}` : '', warn.f.sick > 0 ? ` ・ 病気 ${amgpPct(warn.f.sick)}` : '', warn.f.away > 0 ? ` ・ 家出 ${amgpPct(warn.f.away)}` : ''), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-slate-400"
  }, "疲/ス = その日の終わりの疲れ/ストレス(60で黄・70で赤)。マスを押すとその日の「1日」の画面へ。7日でくり返します"), React.createElement("p", {
    className: "mt-2 rounded-xl bg-slate-800 p-2 text-[11px] font-bold text-slate-100",
    "data-amgp-week-total": true
  }, "見通し(この7日): ", Object.entries(fw.total).map(([k, [a, b]]) => `${amgpStatName(k)} +${a}〜${b}`).join(' ・ ') || '伸びなし')) : React.createElement(AmgpDayPlan, {
    x: x,
    d: d,
    di: di,
    setDi: setDi,
    w: w
  }), mode === 'week' && React.createElement("p", {
    className: "mt-2 text-[10px] font-bold text-slate-400"
  }, "計画の回はよく伸びて(1.3倍)、失敗しにくくなります。1日に伸びるのは", amgpDayCapNow(), "まで。「🍃 まかせる」の回は", amgpWhoName(x.aid), "が様子を見て決めます"));
}
function AmgpLogTab({
  x,
  nameOf,
  pickSel
}) {
  const nowSlot = amgSlotOf();
  const from = nowSlot - 20;
  const logs = x.e.log.filter(l => l.s >= from);
  const sum = {};
  for (const l of logs) for (const [k, n] of Object.entries(l.g || {})) sum[k] = (sum[k] || 0) + n;
  const before = Object.fromEntries(AMG_KEYS.map(k => [k, x.e.st[k] - (sum[k] || 0)]));
  const cg = typeof amgCareGainOf === 'function' ? amgCareGainOf(x.e) : null;
  const ev = AMGP_CSTORE.state.log.filter(l => l.key === x.key && l.s >= from);
  const when = s => `${AMGP_DAY_NAME[amgpWeekday(amgSlotDay(s))]} ${AMG_PERIOD_NAME[s % 3]}`;
  const cTxt = {
    start: 'になった',
    care: 'を看病してもらった',
    hosp: 'で病院へ',
    cure: 'が特別な治療で治った',
    find: 'から帰ってきた'
  };
  return React.createElement(React.Fragment, null, pickSel, React.createElement("p", {
    className: "mt-2 text-[12px] font-black text-slate-200"
  }, nameOf(x), "の、この7日の能力の変化"), React.createElement("div", {
    className: "mt-1 grid gap-0.5",
    "data-amgp-log-change": true
  }, AMG_STATS.map(([k, label]) => React.createElement("p", {
    key: k,
    className: "flex justify-between text-[11.5px] font-bold"
  }, React.createElement("span", null, label), React.createElement("span", null, before[k], " → ", React.createElement("b", {
    className: "text-amber-200"
  }, x.e.st[k]), sum[k] ? React.createElement("span", {
    className: "ml-1 text-emerald-300"
  }, "+", sum[k]) : null)))), React.createElement("p", {
    className: "mt-3 text-[12px] font-black text-slate-200"
  }, "できごと"), [...logs].reverse().map((l, i) => React.createElement("p", {
    key: `${l.s}-${i}`,
    className: "mt-0.5 flex justify-between gap-2 border-b border-white/5 py-0.5 text-[11px] font-bold",
    "data-amgp-log": l.a
  }, React.createElement("span", {
    className: "min-w-0 truncate"
  }, when(l.s), " ", amgActName(l) || amgpActName(l), l.p ? '(計画)' : '', l.r ? '(M/B管理)' : '', l.f ? '(うまくいかなかった)' : ''), React.createElement("span", {
    className: "shrink-0 text-emerald-300"
  }, Object.entries(l.g || {}).map(([k, n]) => `${amgpStatName(k)} ${n >= 0 ? '+' : '−'}${Math.abs(n)}`).join(' ') || (AMGP_IDLE[l.a] ? '伸びなし' : '')))), ev.map((l, i) => React.createElement("p", {
    key: `c${i}`,
    className: "mt-0.5 text-[11px] font-bold text-rose-200",
    "data-amgp-log-cond": l.t
  }, when(l.s), " ", AMGP_COND[l.k].icon, " ", AMGP_COND[l.k].name, cTxt[l.t])), !logs.length && !ev.length && React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400"
  }, "まだ記録がありません"), cg && cg.total > 0 && React.createElement("p", {
    className: "mt-2 rounded-xl bg-slate-800 p-2 text-[11px] font-bold text-sky-200",
    "data-amgp-care-gain": true
  }, "関わって伸びた分(これまで): 計画・指定 +", cg.pick, " ・ 見に来た +", cg.view, " ・ 相談 +", cg.ask, cg.ranch ? ` ・ M/B管理 +${cg.ranch}` : ''));
}
function AmgpReadOnly({
  data,
  ownerName = '',
  onClose,
  land = false,
  aid = null
}) {
  const [tab, setTab] = React.useState('list');
  const [sel, setSel] = React.useState(0);
  const d = data && typeof data === 'object' ? data : null;
  const ms = d && Array.isArray(d.ms) ? d.ms : [];
  const dk = d && Array.isArray(d.dk) ? d.dk : [];
  const owner = typeof ownerName === 'string' && ownerName ? `${ownerName.slice(0, 16)}さんの` : '';
  const monName = mo => (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[mo] || {}).name || '';
  const cur = ms[Math.min(sel, Math.max(0, ms.length - 1))] || null;
  let body;
  if (!d || d.off) body = React.createElement("p", {
    className: "mt-6 text-center text-[12px] font-bold text-slate-300",
    "data-amgp-ro-off": true
  }, d && d.off ? '見せない設定になっています' : 'まだ見られません');else if (tab === 'list') body = React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-[12px] font-black text-emerald-200"
  }, "🐾 マスモン ", ms.length, "体", d.wt ? `(ほかに まだ迎えていない枠 ${d.wt})` : ''), ms.map((t, i) => React.createElement("button", {
    key: i,
    type: "button",
    onClick: () => setSel(i),
    "data-amgp-ro-mon": i,
    className: `mt-1.5 flex w-full items-center gap-2 rounded-2xl border p-2 text-left ${cur === t ? 'border-emerald-300 bg-emerald-950/70' : 'border-white/10 bg-slate-800/70'}`
  }, amgpMonIcon(t.monster), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block truncate text-[13px] font-black"
  }, t.nick || monName(t.monster), t.lead ? ' 👑' : ''), React.createElement("small", {
    className: "block text-[10.5px] font-bold text-slate-300"
  }, monName(t.monster), t.lv ? ` ・ Lv ${t.lv}` : '', t.grow ? ` ・ ${t.grow}` : '')))), cur && React.createElement("div", {
    className: "mt-3 rounded-2xl border border-white/10 bg-slate-950 p-2",
    "data-amgp-ro-detail": true
  }, React.createElement("p", {
    className: "text-[12px] font-black"
  }, "6能力(", cur.nick || monName(cur.monster), ")"), cur.stats ? React.createElement("div", {
    className: "mt-1"
  }, React.createElement(AmgpBars, {
    st: cur.stats
  })) : React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-400"
  }, "能力はまだ見られません"), cur.why && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-300"
  }, cur.why)), React.createElement("p", {
    className: "mt-3 rounded-xl bg-slate-800 p-2 text-[10.5px] font-bold text-slate-400"
  }, "見るだけです(計画・チケット・修行のボタンは出しません)"));else body = React.createElement(React.Fragment, null, dk.length && typeof CardAssistantDeckView === 'function' && typeof cardAssistantDeckViewOn === 'function' && cardAssistantDeckViewOn() ? dk.map((x, i) => React.createElement("div", {
    key: i,
    className: "mt-1.5",
    "data-amgp-ro-deck": x.face
  }, React.createElement(CardAssistantDeckView, {
    who: aid,
    deck: x,
    land: land
  }))) : dk.length ? dk.map((x, i) => React.createElement("div", {
    key: i,
    className: "mt-1.5 rounded-2xl border border-white/10 bg-slate-800/70 p-2",
    "data-amgp-ro-deck": x.face
  }, React.createElement("p", {
    className: "text-[13px] font-black"
  }, "🃏 ", x.name || 'デッキ'), x.line && React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, x.line), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-200"
  }, (x.monsters || []).map(monName).filter(Boolean).join('・'), x.ace ? ` ・ エース ${x.ace}` : ''), React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-400"
  }, "カード ", (x.cards || []).reduce((a, c) => a + (Number(c[1]) || 0), 0), "枚"))) : React.createElement("p", {
    className: "mt-3 text-[11.5px] font-bold text-slate-300"
  }, "見せているデッキはありません"));
  const shown = !!d && !d.off;
  return React.createElement(AmgpShell, {
    ro: true,
    title: `${owner}育成ノート`,
    sub: shown ? `見るだけ ・ 助手のマスモン ${ms.length}体` : '見るだけ',
    tabs: shown ? AMGP_RO_TABS : [],
    tab: tab,
    setTab: setTab,
    onClose: onClose,
    land: land
  }, body);
}
const ASSISTANT_MASMON_SLEEP_KEY = 'mh_assistant_masmon_sleep_v1';
const AMGS_CAP = Object.freeze([10, 15, 20, 25, 30]);
const AMGS_MAX_BEDS = 200;
const amgsOn = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.assistantMasmonSleep === true && typeof amgpOn === 'function' && amgpOn();
const amgsMonOk = mo => typeof mo === 'string' && /^\w{2,40}$/.test(mo) && typeof ALL_PLAYER_MONSTERS !== 'undefined' && !!ALL_PLAYER_MONSTERS[mo];
const amgsRowOf = r => {
  if (!r || typeof r !== 'object' || !amgsMonOk(r.monster)) return null;
  const txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  return {
    monster: r.monster,
    nick: txt(r.nick, 16),
    lv: Number.isFinite(Number(r.lv)) ? Math.max(1, Math.min(999, Math.round(Number(r.lv)))) : 1,
    grow: txt(r.grow, 24),
    why: txt(r.why, 60),
    role: txt(r.role, 12),
    welcome: Number.isFinite(Number(r.welcome)) ? Math.round(Number(r.welcome)) : 1,
    colors: (Array.isArray(r.colors) ? r.colors : []).slice(0, 5).map(c => typeof c === 'string' ? c.slice(0, 40) : null),
    ai: !!r.ai
  };
};
const amgsGrowOk = (aid, monster, g) => {
  try {
    if (!g || typeof normalizeAssistantMasmonGrow !== 'function') return null;
    const n = normalizeAssistantMasmonGrow({
      mons: {
        [aid]: {
          [`1:${monster}`]: g
        }
      }
    });
    return (n.mons[aid] || {})[`1:${monster}`] || null;
  } catch (_) {
    return null;
  }
};
const amgsTrainOk = (aid, monster, t) => {
  try {
    if (!t || typeof normalizeAssistantMasmonTrain !== 'function') return null;
    const n = normalizeAssistantMasmonTrain({
      mons: {
        [aid]: {
          [`1:${monster}`]: t
        }
      }
    });
    return (n.mons[aid] || {})[`1:${monster}`] || null;
  } catch (_) {
    return null;
  }
};
const normalizeAssistantMasmonSleep = raw => {
  const out = {
    v: 1,
    beds: [],
    seen: {},
    seq: 0
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const ids = new Set();
  for (const b of (Array.isArray(raw.beds) ? raw.beds : []).slice(-AMGS_MAX_BEDS)) {
    if (!b || typeof b !== 'object' || typeof b.id !== 'string' || !/^b\d{1,9}$/.test(b.id) || ids.has(b.id) || typeof b.aid !== 'string' || !/^[a-z]{2,12}$/.test(b.aid) || !Number.isInteger(b.slot) || b.slot < 1 || b.slot > 8) continue;
    const row = amgsRowOf(b.row);
    if (!row) continue;
    ids.add(b.id);
    out.beds.push({
      id: b.id,
      aid: b.aid,
      slot: b.slot,
      src: b.src === 'former' ? 'former' : 'sleep',
      at: typeof b.at === 'string' ? b.at.slice(0, 10) : '',
      fat: typeof b.fat === 'string' ? b.fat.slice(0, 20) : '',
      row,
      g: amgsGrowOk(b.aid, row.monster, b.g),
      t: amgsTrainOk(b.aid, row.monster, b.t),
      c: b.c && typeof AMGP_COND !== 'undefined' && AMGP_COND[b.c.k] && Number.isInteger(b.c.left) && b.c.left > 0 ? {
        k: b.c.k,
        left: Math.min(30, b.c.left)
      } : null,
      ...(b.bd && typeof amgbBedOk === 'function' && amgbBedOk(b.bd) ? {
        bd: amgbBedOk(b.bd)
      } : {})
    });
  }
  if (raw.seen && typeof raw.seen === 'object') for (const [k, v] of Object.entries(raw.seen).slice(-400)) if (v === true && /^[a-z]{2,12}:[1-8]:[\w-]{0,20}:\w{2,40}$/.test(k)) out.seen[k] = true;
  out.seq = Number.isInteger(raw.seq) && raw.seq > 0 ? Math.min(raw.seq, 999999999) : out.beds.reduce((a, b) => Math.max(a, Number(b.id.slice(1))), 0);
  return out;
};
const AMGS_STORE = typeof amgpMakeStore === 'function' ? amgpMakeStore(ASSISTANT_MASMON_SLEEP_KEY, normalizeAssistantMasmonSleep) : null;
try {
  setTimeout(() => {
    try {
      if (amgsOn() && AMGS_STORE) void AMGS_STORE.load();
    } catch (_) {}
  }, 0);
} catch (_) {}
const amgsCapOf = days => AMGS_CAP[Math.max(0, (typeof amgpStageOf === 'function' ? amgpStageOf(days).lv : 1) - 1)] || AMGS_CAP[0];
const amgsCap = () => amgsCapOf(typeof AMGP_STORE !== 'undefined' ? AMGP_STORE.state.days : 0);
const amgsDropRows = (aid, keys) => {
  const run = () => {
    try {
      const live = new Set((typeof assistantMasmonRowsOf === 'function' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, aid) : []).map(r => `${r.slot}:${r.monster}`));
      const ks = [...new Set(keys)].filter(k => !live.has(k));
      if (!ks.length) return;
      if (typeof AMG_STORE !== 'undefined' && AMG_STORE.loaded) {
        const gs = AMG_STORE.state;
        const m = {
          ...(gs.mons[aid] || {})
        };
        let c = false;
        for (const k of ks) if (m[k]) {
          delete m[k];
          c = true;
        }
        if (c) amgSave({
          ...gs,
          mons: {
            ...gs.mons,
            [aid]: m
          }
        });
      }
      if (typeof AMGT_STORE !== 'undefined' && AMGT_STORE.loaded && typeof amgtSave === 'function') {
        const ts = AMGT_STORE.state;
        const m = {
          ...(ts.mons[aid] || {})
        };
        let c = false;
        for (const k of ks) if (m[k]) {
          delete m[k];
          c = true;
        }
        if (c) amgtSave({
          ...ts,
          mons: {
            ...ts.mons,
            [aid]: m
          }
        });
      }
    } catch (_) {}
  };
  if (typeof storeSet !== 'function' || !AMGS_STORE) {
    run();
    return;
  }
  void Promise.resolve().then(() => storeSet(ASSISTANT_MASMON_SLEEP_KEY, AMGS_STORE.state, false)).then(ok => {
    if (ok !== false) run();
  }).catch(() => {});
};
const amgsFormerSig = (aid, slot, x) => `${aid}:${slot}:${String(x.at || '').slice(0, 20)}:${x.monster}`;
const amgsSyncFormer = () => {
  if (!amgsOn() || !AMGS_STORE || !AMGS_STORE.loaded || typeof ASSISTANT_MASMON_STORE === 'undefined' || !ASSISTANT_MASMON_STORE.loaded) return false;
  if (typeof AMG_STORE !== 'undefined' && !AMG_STORE.loaded) return false;
  if (typeof AMGT_STORE !== 'undefined' && !AMGT_STORE.loaded) return false;
  if (typeof amgbOn === 'function' && amgbOn() && typeof AMGB_STORE !== 'undefined' && !AMGB_STORE.loaded) return false;
  let st = AMGS_STORE.state;
  const ms = ASSISTANT_MASMON_STORE.state;
  let changed = false;
  const drop = {};
  const g = typeof AMG_STORE !== 'undefined' && AMG_STORE.loaded ? AMG_STORE.state : null;
  const tr = typeof AMGT_STORE !== 'undefined' && AMGT_STORE.loaded ? AMGT_STORE.state : null;
  for (const [aid, m] of Object.entries(ms && ms.mine || {})) for (const [sl, list] of Object.entries(m && m.former || {})) {
    const slot = Number(sl);
    const arr = Array.isArray(list) ? list : [];
    for (const [i, x] of arr.entries()) {
      if (!x || !amgsMonOk(x.monster)) continue;
      const newest = !arr.slice(i + 1).some(y => y && y.monster === x.monster);
      const sig = amgsFormerSig(aid, slot, x);
      if (st.seen[sig]) continue;
      const row = amgsRowOf(x);
      if (!row) continue;
      const key = `${slot}:${x.monster}`;
      const seq = st.seq + 1;
      const skip = !newest || typeof assistantMasmonRowsOf === 'function' && assistantMasmonRowsOf(ms, aid).some(r => r.slot === slot && r.monster === x.monster);
      st = {
        ...st,
        seq,
        seen: {
          ...st.seen,
          [sig]: true
        },
        beds: [...st.beds, {
          id: `b${seq}`,
          aid,
          slot,
          src: 'former',
          at: String(x.at || '').slice(0, 10),
          fat: String(x.at || '').slice(0, 20),
          row,
          g: !skip && g && g.mons[aid] ? g.mons[aid][key] || null : null,
          t: !skip && tr && tr.mons[aid] ? tr.mons[aid][key] || null : null,
          c: null,
          ...(!skip && typeof amgbCopyOf === 'function' && amgbCopyOf(aid, slot, x.monster) ? {
            bd: amgbCopyOf(aid, slot, x.monster)
          } : {})
        }]
      };
      if (!skip) (drop[aid] = drop[aid] || []).push(key);
      changed = true;
    }
  }
  if (!changed) return false;
  const ok = AMGS_STORE.save(st);
  if (ok) for (const [aid, keys] of Object.entries(drop)) amgsDropRows(aid, keys);
  return ok;
};
const amgsSwap = (bedId, slot, now = Date.now()) => {
  if (!amgsOn() || !AMGS_STORE || !AMGS_STORE.loaded || typeof assistantMasmonSleepSwap !== 'function') return 'まだ使えません';
  if (typeof AMG_STORE === 'undefined' || !AMG_STORE.loaded || !AMGP_STORE.loaded || !AMGP_CSTORE.loaded) return '読み込み中です';
  if (typeof AMGT_STORE !== 'undefined' && !AMGT_STORE.loaded) {
    void AMGT_STORE.load();
    return '読み込み中です';
  }
  if (typeof amgbOn === 'function' && amgbOn() && typeof AMGB_STORE !== 'undefined' && !AMGB_STORE.loaded) {
    void AMGB_STORE.load();
    return '読み込み中です';
  }
  amgsSyncFormer();
  const st = AMGS_STORE.state;
  const bed = st.beds.find(b => b.id === bedId);
  if (!bed) return 'もういません';
  const ms = ASSISTANT_MASMON_STORE.state;
  const rows = assistantMasmonRowsOf(ms, bed.aid);
  const row = rows.find(r => r.slot === slot);
  if (!row) return '起こす枠がありません';
  if (rows.some(r => r.slot !== slot && r.monster === bed.row.monster)) return '同じ種類のマスモンがほかの枠にいます';
  const s = amgSlotOf(now);
  const outKey = amgMonKey(row.slot, row.monster);
  const inKey = amgMonKey(slot, bed.row.monster);
  const gOut = (AMG_STORE.state.mons[bed.aid] || {})[outKey] || null;
  const tOut = typeof AMGT_STORE !== 'undefined' && AMGT_STORE.loaded ? (AMGT_STORE.state.mons[bed.aid] || {})[outKey] || null : null;
  const cKeyOut = amgpKey(bed.aid, row.slot, row.monster);
  const cOut = amgpCondAt(cKeyOut, s + 1);
  const bdOut = typeof amgbCopyOf === 'function' ? amgbCopyOf(bed.aid, row.slot, row.monster) : null;
  const out = assistantMasmonSleepSwap(bed.aid, slot, bed.row, bed.src === 'former' ? {
    slot: bed.slot,
    at: bed.fat
  } : null);
  if (!out) return '入れ替えられませんでした';
  {
    const gs = AMG_STORE.state;
    const gm = {
      ...(gs.mons[bed.aid] || {})
    };
    if (bed.g) gm[inKey] = {
      ...bed.g
    };else delete gm[inKey];
    amgSave({
      ...gs,
      mons: {
        ...gs.mons,
        [bed.aid]: gm
      }
    });
  }
  if (typeof AMGT_STORE !== 'undefined' && AMGT_STORE.loaded && typeof amgtSave === 'function') {
    const ts = AMGT_STORE.state;
    const tm = {
      ...(ts.mons[bed.aid] || {})
    };
    if (bed.t) tm[inKey] = bed.t;else delete tm[inKey];
    amgtSave({
      ...ts,
      mons: {
        ...ts.mons,
        [bed.aid]: tm
      }
    });
  }
  const ps = AMGP_STORE.state;
  if (ps.picks.some(p => p.aid === bed.aid && p.slot === row.slot && p.monster === row.monster)) AMGP_STORE.save({
    ...ps,
    picks: ps.picks.filter(p => !(p.aid === bed.aid && p.slot === row.slot && p.monster === row.monster))
  });
  const cs = AMGP_CSTORE.state;
  const mons = {
    ...cs.mons
  };
  if (cOut) mons[cKeyOut] = {
    ...cOut,
    until: s
  };
  if (bed.c) mons[amgpKey(bed.aid, slot, bed.row.monster)] = {
    k: bed.c.k,
    from: s,
    until: s + bed.c.left,
    care: -1,
    find: -1,
    hosp: []
  };
  if (cOut || bed.c) AMGP_CSTORE.save({
    ...cs,
    mons
  });
  if (typeof amgbWake === 'function') amgbWake(bed.aid, slot, row.monster, bed.row.monster, bed.bd || null, now);
  const day = typeof assistantMasmonToday === 'function' ? assistantMasmonToday() : '';
  const seq = st.seq + 1;
  AMGS_STORE.save({
    ...st,
    seq,
    beds: [...st.beds.filter(b => b.id !== bedId), {
      id: `b${seq}`,
      aid: bed.aid,
      slot,
      src: 'sleep',
      at: day,
      fat: '',
      row: amgsRowOf(out),
      g: gOut,
      t: tOut,
      c: cOut ? {
        k: cOut.k,
        left: Math.max(1, cOut.until - s)
      } : null,
      ...(bdOut ? {
        bd: bdOut
      } : {})
    }]
  });
  if (outKey !== inKey) amgsDropRows(bed.aid, [outKey]);
  try {
    if (typeof amgTick === 'function') void amgTick(bed.aid);
  } catch (_) {}
  return true;
};
const ASSISTANT_MASMON_FUSE_KEY = 'mh_assistant_masmon_fuse_v1';
const AMGS_FUSE = Object.freeze({
  log: 50
});
const amgsFuseOn = () => amgsOn() && RELEASE_FLAGS.assistantMasmonFuse === true;
const amgsFuseSt = o => {
  const st = {};
  for (const k of AMG_KEYS) st[k] = amgNum(o && o[k], 0, 0, AMG_MAX);
  return st;
};
const normalizeAssistantMasmonFuse = raw => {
  const out = {
    v: 1,
    log: [],
    seq: 0
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const one = x => x && typeof x === 'object' && amgsMonOk(x.monster) ? {
    monster: x.monster,
    nick: typeof x.nick === 'string' ? x.nick.slice(0, 16) : '',
    lv: amgNum(x.lv, 1, 1, 999),
    st: amgsFuseSt(x.st)
  } : null;
  for (const x of (Array.isArray(raw.log) ? raw.log : []).slice(-AMGS_FUSE.log)) {
    if (!x || typeof x !== 'object' || typeof x.aid !== 'string' || !/^[a-z]{2,12}$/.test(x.aid)) continue;
    const main = one(x.main);
    const mat = one(x.mat);
    if (!main || !mat) continue;
    out.log.push({
      at: typeof x.at === 'string' ? x.at.slice(0, 10) : '',
      aid: x.aid,
      main,
      mat,
      out: amgsFuseSt(x.out)
    });
  }
  out.seq = Number.isInteger(raw.seq) && raw.seq > 0 ? Math.min(raw.seq, 999999999) : out.log.length;
  return out;
};
const AMGS_FSTORE = typeof amgpMakeStore === 'function' ? amgpMakeStore(ASSISTANT_MASMON_FUSE_KEY, normalizeAssistantMasmonFuse) : null;
const amgsFuseBonus = (a, b) => MASMON_CALC.fuseBonus(a, b);
const amgsFuseBase = monster => {
  const b = AMG_INIT[monster] || [110, 110, 110, 110, 110, 110];
  const st = {};
  AMG_KEYS.forEach((k, i) => {
    st[k] = amgClamp(Math.round(b[i]), Math.max(1, AMG_INIT_FLOOR), AMG_MAX);
  });
  return st;
};
const amgsFusePlan = (main, mat) => {
  if (!main || !mat || !main.g || !mat.g || main.aid !== mat.aid || main.id === mat.id) return null;
  const base = amgsFuseBase(main.row.monster);
  const st = {};
  const add = {};
  for (const k of AMG_KEYS) {
    add[k] = amgsFuseBonus(main.g.st[k], mat.g.st[k]);
    st[k] = amgClamp(base[k] + add[k], 1, AMG_MAX);
  }
  const mine = typeof amgtTechsOf === 'function' ? amgtTechsOf(main.row.monster) : [];
  const theirs = typeof amgtTechsOf === 'function' ? amgtTechsOf(mat.row.monster) : [];
  const mt = main.t || {
    m: {},
    learn: []
  };
  const xt = mat.t || {
    m: {},
    learn: []
  };
  const learn = [...mt.learn];
  const from = {};
  const carried = [];
  for (const id of xt.learn) {
    const tx = theirs.find(x => x.id === id);
    const tm = mine.find(x => x.id === id || tx && x.name === tx.name);
    if (!tm) continue;
    from[tm.id] = Math.max(from[tm.id] || 0, Number(xt.m[id]) || 0);
    if (!learn.includes(tm.id)) {
      learn.push(tm.id);
      carried.push(tm.name);
    }
  }
  const m = {};
  for (const k of typeof AMGT_SENSE_KEYS !== 'undefined' ? AMGT_SENSE_KEYS : []) m[k] = Math.floor(Math.max(Number(mt.m[k]) || 0, Number(xt.m[k]) || 0) / 2);
  for (const id of learn) m[id] = Math.floor(Math.max(Number(mt.m[id]) || 0, from[id] || 0) / 2);
  return {
    base,
    add,
    st,
    learn: learn.slice(0, typeof AMGT_TECH_MAX === 'number' ? AMGT_TECH_MAX : 64),
    m,
    carried
  };
};
let amgsFuseBusy = false;
const amgsFuse = (mainId, matId) => {
  if (!amgsFuseOn() || !AMGS_STORE || !AMGS_FSTORE) return 'まだ使えません';
  if (!AMGS_STORE.loaded || !AMGS_FSTORE.loaded || typeof ASSISTANT_MASMON_STORE === 'undefined' || !ASSISTANT_MASMON_STORE.loaded) return '読み込み中です';
  if (amgsFuseBusy) return '合体しています';
  const st = AMGS_STORE.state;
  const main = st.beds.find(b => b.id === mainId);
  const mat = st.beds.find(b => b.id === matId);
  if (!main || !mat) return 'もういません';
  if (main.id === mat.id) return '同じマスモンどうしでは合体できません';
  if (main.aid !== mat.aid) return '同じ助手のマスモンどうしだけ合体できます';
  const plan = amgsFusePlan(main, mat);
  if (!plan) return '能力が育っていないマスモンは合体できません';
  amgsFuseBusy = true;
  try {
    const day = typeof assistantMasmonToday === 'function' ? assistantMasmonToday() : '';
    const fs = AMGS_FSTORE.state;
    const logged = AMGS_FSTORE.save({
      ...fs,
      seq: fs.seq + 1,
      log: [...fs.log, {
        at: day,
        aid: main.aid,
        main: {
          monster: main.row.monster,
          nick: main.row.nick,
          lv: main.row.lv,
          st: main.g.st
        },
        mat: {
          monster: mat.row.monster,
          nick: mat.row.nick,
          lv: mat.row.lv,
          st: mat.g.st
        },
        out: plan.st
      }].slice(-AMGS_FUSE.log)
    });
    if (logged === false) return '記録できませんでした';
    for (const b of [main, mat]) if (b.src === 'former' && typeof assistantMasmonFormerDrop === 'function') assistantMasmonFormerDrop(b.aid, b.slot, b.row.monster, b.fat);
    const g = {
      ...main.g,
      st: plan.st,
      fat: 0,
      str: 0,
      log: [],
      dg: {
        d: 0,
        n: 0
      },
      lv: 1,
      xp: 0
    };
    const t = amgsTrainOk(main.aid, main.row.monster, {
      ...(main.t || {}),
      m: plan.m,
      learn: plan.learn,
      day: {
        d: -1,
        n: 0
      },
      log: []
    });
    const bd = typeof amgbFuseChild === 'function' ? amgbFuseChild(main.aid, {
      slot: main.slot,
      monster: main.row.monster
    }, main.bd || null, mat.bd || null) : null;
    const seq = st.seq + 1;
    AMGS_STORE.save({
      ...st,
      seq,
      beds: [...st.beds.filter(b => b.id !== main.id && b.id !== mat.id), {
        id: `b${seq}`,
        aid: main.aid,
        slot: main.slot,
        src: 'sleep',
        at: day,
        fat: '',
        row: {
          ...main.row,
          lv: 1
        },
        g: amgsGrowOk(main.aid, main.row.monster, g),
        t,
        c: null,
        ...(bd ? {
          bd
        } : {})
      }]
    });
    return true;
  } finally {
    amgsFuseBusy = false;
  }
};
const amgsColorDots = colors => (colors || []).filter(Boolean).slice(0, 5).map((c, i) => React.createElement("span", {
  key: i,
  className: "inline-block h-3 w-3 rounded-full border border-white/40 align-middle",
  style: {
    background: typeof assistantMasmonSwatch === 'function' ? assistantMasmonSwatch(c) : '#94a3b8'
  }
}));
function AmgsSection({
  filter = null
}) {
  const [st, setSt] = React.useState(AMGS_STORE ? AMGS_STORE.state : null);
  const [open, setOpen] = React.useState(null);
  const [fuse, setFuse] = React.useState(false);
  React.useEffect(() => {
    if (!AMGS_STORE) return undefined;
    AMGS_STORE.subs.add(setSt);
    const loads = [AMGS_STORE.load(), typeof AMG_STORE !== 'undefined' ? AMG_STORE.load() : null, typeof AMGT_STORE !== 'undefined' ? AMGT_STORE.load() : null, typeof amgbOn === 'function' && amgbOn() && typeof AMGB_STORE !== 'undefined' ? AMGB_STORE.load() : null];
    void Promise.all(loads).then(() => {
      amgsSyncFormer();
    }).catch(() => {});
    if (AMGS_FSTORE && amgsFuseOn()) void AMGS_FSTORE.load();
    return () => {
      AMGS_STORE.subs.delete(setSt);
    };
  }, []);
  if (!amgsOn() || !st) return null;
  const cap = amgsCap();
  const beds = st.beds.filter(b => !filter || b.aid === filter);
  const bed = st.beds.find(b => b.id === open) || null;
  return React.createElement("div", {
    className: "mt-3",
    "data-amgs-section": st.beds.length
  }, React.createElement("p", {
    className: "text-[12px] font-black text-sky-200"
  }, "💤 冬眠中(", st.beds.length, "/", cap, ") ", React.createElement("small", {
    className: "text-[10px] font-bold text-slate-400"
  }, "眠っている間は育たず、対戦にも出ません")), st.beds.length > cap && React.createElement("p", {
    className: "text-[10.5px] font-bold text-amber-300",
    "data-amgs-over": true
  }, "しまえる数を超えています(消えはしません)"), beds.map(b => {
    const m = ALL_PLAYER_MONSTERS[b.row.monster];
    return React.createElement("button", {
      key: b.id,
      type: "button",
      onClick: () => setOpen(b.id),
      "data-amgs-bed": b.id,
      className: "mt-1.5 flex w-full items-center gap-2 rounded-2xl border border-sky-300/60 bg-sky-950/70 p-2 text-left"
    }, typeof amgpMonIcon === 'function' ? amgpMonIcon(b.row.monster) : null, React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block truncate text-[13px] font-black"
    }, b.row.nick || m && m.name, " ", React.createElement("small", {
      className: "text-[10px] text-slate-300"
    }, typeof amgpWhoName === 'function' ? amgpWhoName(b.aid) : b.aid, "のマスモン")), React.createElement("small", {
      className: "block text-[10.5px] font-bold text-slate-300"
    }, "Lv ", b.row.lv, b.row.grow ? ` ・ ${b.row.grow}` : '', " ・ ", b.src === 'former' ? '前にいたマスモン' : `${String(b.at).slice(5).replace('-', '/')}から`), typeof AmgbBedTag === 'function' && React.createElement(AmgbBedTag, {
      bed: b
    })), React.createElement("span", {
      className: "shrink-0 rounded-full bg-blue-900 px-2 py-0.5 text-[10px] font-black text-blue-100"
    }, "💤 冬眠中"));
  }), !beds.length && React.createElement("p", {
    className: "mt-1 rounded-xl bg-slate-800 p-2 text-[11px] font-bold text-slate-400"
  }, "冬眠中のマスモンはいません。助手のマスモンの「💤 眠らせる」で、冬眠中のマスモンと入れ替えられます"), amgsFuseOn() && beds.some(b => beds.filter(x => x.aid === b.aid && x.g).length >= 2 && b.g) && React.createElement("button", {
    type: "button",
    onClick: () => setFuse(true),
    "data-amgs-fuse-open": true,
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-fuchsia-700 text-[13px] font-black"
  }, "🧬 合体する", React.createElement("small", {
    className: "block text-[10px] font-bold text-fuchsia-100"
  }, "同じ助手の冬眠中のマスモンどうしで、Lv 1 から強く育て直す")), bed && React.createElement(AmgsDetail, {
    bed: bed,
    onClose: () => setOpen(null)
  }), fuse && React.createElement(AmgsFuseSheet, {
    beds: beds,
    onClose: () => setFuse(false)
  }));
}
function AmgsDetail({
  bed,
  onClose
}) {
  const [pick, setPick] = React.useState(false);
  const [err, setErr] = React.useState('');
  const m = ALL_PLAYER_MONSTERS[bed.row.monster] || {};
  const rows = typeof ASSISTANT_MASMON_STORE !== 'undefined' && typeof assistantMasmonRowsOf === 'function' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, bed.aid) : [];
  const techs = bed.t && typeof amgtTechsOf === 'function' ? amgtTechsOf(bed.row.monster).filter(x => bed.t.learn.includes(x.id)) : [];
  const go = slot => {
    const r = amgsSwap(bed.id, slot);
    if (r === true) onClose();else setErr(r);
  };
  return React.createElement("div", {
    className: "fixed inset-0 z-[90] flex items-end justify-center bg-black/60",
    "data-amgs-detail": true
  }, React.createElement("div", {
    className: "w-full max-w-md rounded-t-3xl border-t-2 border-sky-300/70 bg-slate-900 p-3 pb-6 text-white",
    style: {
      maxHeight: '92dvh',
      overflowY: 'auto'
    }
  }, React.createElement("p", {
    className: "text-[16px] font-black"
  }, "💤 ", bed.row.nick || m.name, "(冬眠中)"), React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, typeof amgpWhoName === 'function' ? amgpWhoName(bed.aid) : bed.aid, "のマスモン ・ ", bed.src === 'former' ? '入れ替えで前にいたマスモン' : `${String(bed.at).slice(5).replace('-', '/')} から眠っています`), React.createElement("div", {
    className: "mt-2 flex items-center gap-2 rounded-2xl border border-sky-300/60 bg-sky-950/70 p-2"
  }, m.iconUrl ? React.createElement("img", {
    src: m.iconUrl,
    alt: "",
    className: "h-16 w-16 object-contain"
  }) : null, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[14px] font-black"
  }, bed.row.nick || m.name, " ", React.createElement("span", {
    className: "rounded-full bg-blue-900 px-2 py-0.5 text-[10px] text-blue-100"
  }, "💤 冬眠中")), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, m.name, " ・ Lv ", bed.row.lv, bed.row.grow ? ` ・ ${bed.row.grow}` : '', bed.g ? ` ・ 育成Lv.${bed.g.lv}` : ''), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, "色: ", amgsColorDots(bed.row.colors)))), typeof AmgbBedPanel === 'function' && React.createElement(AmgbBedPanel, {
    bed: bed
  }), React.createElement("p", {
    className: "mt-2 text-[12px] font-black text-amber-200"
  }, "6能力(眠らせたときのまま)"), bed.g ? React.createElement("div", {
    className: "mt-1"
  }, typeof AmgpBars === 'function' && React.createElement(AmgpBars, {
    st: bed.g.st
  })) : React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400"
  }, "能力は、起こすと助手がはじめから育てます"), techs.length > 0 && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-2 text-[12px] font-black text-amber-200"
  }, "技と熟練"), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-200",
    "data-amgs-techs": true
  }, techs.map(x => `${x.name} 熟練 ${typeof amgtRankOf === 'function' ? amgtRankOf(bed.t.m[x.id] || 0) : ''}`).join(' ・ '))), bed.g && React.createElement("p", {
    className: "mt-2 text-[11px] font-bold text-slate-300"
  }, "疲れ ", bed.g.fat, " ・ ストレス ", bed.g.str, "(眠っている間は動きません)"), bed.c && typeof AMGP_COND !== 'undefined' && React.createElement("p", {
    className: "text-[11px] font-bold text-rose-200"
  }, AMGP_COND[bed.c.k].icon, " ", AMGP_COND[bed.c.k].name, "の残りは、起きてから続きます"), !pick ? React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    onClick: () => setPick(true),
    "data-amgs-wake": true,
    className: "mt-3 min-h-[48px] w-full rounded-xl bg-amber-400 text-[14px] font-black text-slate-900"
  }, "☀ 起こす"), React.createElement("button", {
    type: "button",
    onClick: onClose,
    "data-mhl-sheet-close": true,
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-700 text-[13px] font-black"
  }, "閉じる")) : React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-3 text-[12px] font-black text-amber-200"
  }, "☀ どの枠に起こしますか"), React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, typeof amgpWhoName === 'function' ? amgpWhoName(bed.aid) : '', "の枠に戻します。その枠にいたマスモンは、かわりに冬眠へ入ります"), rows.map(r => {
    const rm = ALL_PLAYER_MONSTERS[r.monster] || {};
    const dup = rows.some(x => x.slot !== r.slot && x.monster === bed.row.monster);
    return React.createElement("button", {
      key: r.slot,
      type: "button",
      disabled: dup,
      onClick: () => go(r.slot),
      "data-amgs-slot": r.slot,
      className: "mt-1.5 flex min-h-[48px] w-full items-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-2 text-left disabled:opacity-40"
    }, rm.iconUrl ? React.createElement("img", {
      src: rm.iconUrl,
      alt: "",
      className: "h-9 w-9 object-contain"
    }) : null, React.createElement("span", {
      className: "min-w-0 flex-1 text-[12px] font-black"
    }, "枠", r.slot, " ・ ", r.nick || rm.name, React.createElement("small", {
      className: "block text-[10px] text-slate-300"
    }, "Lv ", r.lv, " ・ このマスモンが冬眠へ")), React.createElement("span", {
      className: "shrink-0 rounded-lg bg-amber-700 px-1.5 text-[10px] font-black"
    }, "入れ替え"));
  }), err && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-rose-200",
    "data-amgs-err": true
  }, err), React.createElement("button", {
    type: "button",
    onClick: () => setPick(false),
    "data-mhl-sheet-close": true,
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-700 text-[13px] font-black"
  }, "キャンセル"))));
}
function AmgsSleepButton({
  aid,
  row
}) {
  const [open, setOpen] = React.useState(false);
  const [err, setErr] = React.useState('');
  if (!amgsOn() || !AMGS_STORE) return null;
  const beds = AMGS_STORE.state.beds.filter(b => b.aid === aid);
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    disabled: !beds.length,
    onClick: () => setOpen(true),
    "data-amgs-sleep": true,
    className: "min-h-[40px] rounded-xl bg-blue-800 px-3 text-[11.5px] font-black disabled:bg-slate-700 disabled:text-slate-400"
  }, "💤 眠らせる", beds.length ? '' : '(入れ替える相手なし)'), open && React.createElement("div", {
    className: "fixed inset-0 z-[90] flex items-end justify-center bg-black/60",
    "data-amgs-sleep-sheet": true
  }, React.createElement("div", {
    className: "w-full max-w-md rounded-t-3xl border-t-2 border-sky-300/70 bg-slate-900 p-3 pb-6 text-white",
    style: {
      maxHeight: '80dvh',
      overflowY: 'auto'
    }
  }, React.createElement("p", {
    className: "text-[15px] font-black"
  }, "💤 ", row.nick, "を眠らせる"), React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, "名前・色・6能力・Lv・技と熟練・疲れとストレスを、そのまま保っておきます。かわりに起こす冬眠中のマスモンを選んでください(枠は空けられません)"), beds.map(b => React.createElement("button", {
    key: b.id,
    type: "button",
    onClick: () => {
      const r = amgsSwap(b.id, row.slot);
      if (r === true) setOpen(false);else setErr(r);
    },
    "data-amgs-sleep-with": b.id,
    className: "mt-1.5 flex min-h-[48px] w-full items-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-2 text-left"
  }, typeof amgpMonIcon === 'function' ? amgpMonIcon(b.row.monster) : null, React.createElement("span", {
    className: "text-[12px] font-black"
  }, b.row.nick, " を起こす", React.createElement("small", {
    className: "block text-[10px] text-slate-300"
  }, "Lv ", b.row.lv, b.row.grow ? ` ・ ${b.row.grow}` : '')))), err && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-rose-200"
  }, err), React.createElement("button", {
    type: "button",
    onClick: () => setOpen(false),
    "data-mhl-sheet-close": true,
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-700 text-[13px] font-black"
  }, "キャンセル"))));
}
function AmgsFuseSheet({
  beds,
  onClose
}) {
  const [mainId, setMain] = React.useState(null);
  const [matId, setMat] = React.useState(null);
  const [sure, setSure] = React.useState(0);
  const [err, setErr] = React.useState('');
  const [done, setDone] = React.useState(null);
  const [ready, setReady] = React.useState(true);
  const all = AMGS_STORE ? AMGS_STORE.state.beds : beds;
  const main = all.find(b => b.id === mainId) || null;
  const mat = all.find(b => b.id === matId) || null;
  const plan = main && mat ? amgsFusePlan(main, mat) : null;
  const nm = b => b.row.nick || (ALL_PLAYER_MONSTERS[b.row.monster] || {}).name || '';
  const pickable = beds.filter(b => b.g && beds.some(x => x.id !== b.id && x.aid === b.aid && x.g));
  const card = (b, on, tone) => React.createElement("button", {
    key: b.id,
    type: "button",
    onClick: on,
    "data-amgs-fuse-pick": b.id,
    className: `mt-1.5 flex min-h-[48px] w-full items-center gap-2 rounded-xl border px-2 text-left ${tone}`
  }, typeof amgpMonIcon === 'function' ? amgpMonIcon(b.row.monster) : null, React.createElement("span", {
    className: "min-w-0 flex-1 text-[12px] font-black"
  }, nm(b), " ", React.createElement("small", {
    className: "text-[10px] text-slate-300"
  }, typeof amgpWhoName === 'function' ? amgpWhoName(b.aid) : b.aid, "のマスモン"), React.createElement("small", {
    className: "block text-[10px] text-slate-300"
  }, "Lv ", b.row.lv, b.row.grow ? ` ・ ${b.row.grow}` : '', " ・ 6能力の合計 ", AMG_KEYS.reduce((a, k) => a + (b.g.st[k] || 0), 0))));
  const go = () => {
    if (!ready) return;
    if (sure < 1) {
      setSure(1);
      setReady(false);
      setTimeout(() => setReady(true), 800);
      return;
    }
    const r = amgsFuse(main.id, mat.id);
    if (r === true) {
      setDone({
        name: nm(main),
        lost: nm(mat)
      });
      setErr('');
    } else setErr(r);
  };
  return React.createElement("div", {
    className: "fixed inset-0 z-[90] flex items-end justify-center bg-black/60",
    "data-amgs-fuse": true
  }, React.createElement("div", {
    className: "w-full max-w-md rounded-t-3xl border-t-2 border-fuchsia-300/70 bg-slate-900 p-3 pb-6 text-white",
    style: {
      maxHeight: '92dvh',
      overflowY: 'auto'
    }
  }, React.createElement("p", {
    className: "text-[16px] font-black"
  }, "🧬 合体する"), done ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-2 rounded-xl bg-fuchsia-950 p-3 text-[13px] font-black",
    "data-amgs-fuse-done": true
  }, done.name, "が生まれ変わりました。Lv 1", typeof amgbOn === 'function' && amgbOn() ? '・0歳' : '', " から育て直せます(冬眠中のまま)", React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-300"
  }, done.lost, "は、いなくなりました")), React.createElement("button", {
    type: "button",
    onClick: onClose,
    "data-mhl-sheet-close": true,
    className: "mt-3 min-h-[44px] w-full rounded-xl bg-slate-700 text-[13px] font-black"
  }, "閉じる")) : !main ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, "① 残すマスモン(主)を選んでください。種類・名前・色・型は主のままです"), pickable.map(b => card(b, () => setMain(b.id), 'border-white/15 bg-slate-800')), !pickable.length && React.createElement("p", {
    className: "mt-2 text-[11px] font-bold text-slate-400"
  }, "同じ助手の冬眠中のマスモンが2体そろうと合体できます")) : !mat ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, "② 合わせるマスモン(素材)を選んでください。素材になったマスモンはいなくなります"), card(main, () => setMain(null), 'border-emerald-300/70 bg-emerald-950'), all.filter(b => b.aid === main.aid && b.id !== main.id && b.g).map(b => card(b, () => setMat(b.id), 'border-white/15 bg-slate-800'))) : plan ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, "③ できあがりの見通し: ", nm(main), "が Lv 1 に戻り、", ALL_PLAYER_MONSTERS[main.row.monster] ? ALL_PLAYER_MONSTERS[main.row.monster].name : '', "のはじめの能力に、2体の強さに応じた上乗せが付きます"), React.createElement("div", {
    className: "mt-1 rounded-xl bg-slate-800 p-2",
    "data-amgs-fuse-plan": true
  }, AMG_STATS.map(([k, label]) => React.createElement("p", {
    key: k,
    className: "flex justify-between text-[12px] font-black"
  }, React.createElement("span", null, label), React.createElement("span", null, plan.base[k], " → ", React.createElement("b", {
    className: "text-amber-200"
  }, plan.st[k]), " ", React.createElement("small", {
    className: "text-fuchsia-200"
  }, "(+", plan.add[k], ")"))))), React.createElement("p", {
    className: "mt-1 text-[10.5px] font-bold text-slate-300"
  }, "2体ともに強いほど、上乗せが大きくなります(片方だけ強くても、あまり上がりません)"), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-200"
  }, "技: ", main.t ? `${nm(main)}の技は全部残ります` : '技はまだありません', plan.carried.length ? ` ・ 引き継ぐ技 ${plan.carried.join('・')}` : '', "(熟練は半分から)"), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-200"
  }, "Lv・育成Lv は 1、疲れ・ストレスは 0 から"), typeof AmgbFusePreview === 'function' && React.createElement(AmgbFusePreview, {
    main: main,
    mat: mat,
    plan: plan
  }), React.createElement("div", {
    className: "mt-2 rounded-xl border-2 border-rose-400 bg-rose-950/70 p-2",
    "data-amgs-fuse-lose": true
  }, React.createElement("p", {
    className: "text-[12px] font-black text-rose-100"
  }, nm(mat), "(Lv ", mat.row.lv, ")はいなくなります。元に戻せません"), typeof AmgpBars === 'function' && React.createElement(AmgpBars, {
    st: mat.g.st
  })), err && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-rose-200",
    "data-amgs-fuse-err": true
  }, err), React.createElement("button", {
    type: "button",
    onClick: go,
    disabled: !ready,
    "data-amgs-fuse-go": sure,
    "data-amgs-fuse-ready": ready ? 1 : 0,
    className: `mt-3 disabled:opacity-50 min-h-[48px] w-full rounded-xl text-[14px] font-black ${sure ? 'bg-rose-500 text-white' : 'bg-fuchsia-500 text-white'}`
  }, sure ? '本当に合体する' : '🧬 合体する'), React.createElement("button", {
    type: "button",
    onClick: () => {
      setMat(null);
      setSure(0);
    },
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-700 text-[13px] font-black"
  }, "選び直す")) : React.createElement("p", {
    className: "mt-2 text-[11px] font-bold text-slate-400"
  }, "このマスモンどうしでは合体できません"), !done && React.createElement("button", {
    type: "button",
    onClick: onClose,
    "data-mhl-sheet-close": true,
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-700 text-[13px] font-black"
  }, "キャンセル")));
}
const ASSISTANT_TASTE_KEY = 'mh_assistant_life_taste_v1';
const AMT_LIKE_AT = 40;
const AMT_UP_DAY = 6,
  AMT_DOWN_DAY = 3;
const AMT_CORE_RATE = 0.2;
const AMT_SPREAD = 0.3;
const AMT_KINDS = Object.freeze({
  win: {
    p: 3,
    once: false
  },
  praise: {
    p: 4,
    once: true
  },
  gift: {
    p: 5,
    once: false
  },
  color: {
    p: 3,
    once: false
  },
  friend: {
    p: 1,
    once: true
  },
  raise: {
    p: 1,
    once: true
  },
  lose: {
    p: -2,
    once: false
  }
});
const amtOn = () => {
  try {
    return typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.assistantLifeTaste === true;
  } catch (_) {
    return false;
  }
};
const amtNum = (v, lim) => Number.isFinite(Number(v)) ? Math.max(-lim, Math.min(lim, Math.round(Number(v) * 100) / 100)) : 0;
const amtMonKey = k => typeof k === 'string' && /^\w{2,40}$/.test(k);
const amtEmptyRec = () => ({
  mon: {},
  lin: {},
  day: {
    d: '',
    m: {}
  },
  log: [],
  raised: ''
});
const normalizeAssistantLifeTaste = raw => {
  const out = {
    v: 1,
    by: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !raw.by || typeof raw.by !== 'object' || Array.isArray(raw.by)) return out;
  for (const [aid, r] of Object.entries(raw.by)) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || !/^[a-z0-9_]{2,24}$/.test(aid)) continue;
    const rec = amtEmptyRec();
    for (const [k, v] of Object.entries(r.mon && typeof r.mon === 'object' && !Array.isArray(r.mon) ? r.mon : {}).slice(0, 80)) if (amtMonKey(k)) {
      const n = amtNum(v, 100);
      if (n) rec.mon[k] = n;
    }
    for (const [k, v] of Object.entries(r.lin && typeof r.lin === 'object' && !Array.isArray(r.lin) ? r.lin : {}).slice(0, 60)) if (amtMonKey(k)) {
      const n = amtNum(v, 100);
      if (n) rec.lin[k] = n;
    }
    const d = r.day && typeof r.day === 'object' ? r.day : null;
    if (d && typeof d.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.d) && d.m && typeof d.m === 'object' && !Array.isArray(d.m)) {
      rec.day.d = d.d;
      for (const [k, v] of Object.entries(d.m).slice(0, 80)) if (amtMonKey(k) && v && typeof v === 'object') rec.day.m[k] = {
        up: Math.max(0, amtNum(v.up, 99)),
        down: Math.max(0, amtNum(v.down, 99)),
        k: (Array.isArray(v.k) ? v.k : []).filter(x => typeof x === 'string' && AMT_KINDS[x]).slice(0, 8)
      };
    }
    rec.log = (Array.isArray(r.log) ? r.log : []).filter(x => x && typeof x === 'object' && typeof x.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.day) && amtMonKey(x.target) && ['like', 'dislike', 'normal'].includes(x.from) && ['like', 'dislike', 'normal'].includes(x.to)).map(x => ({
      day: x.day,
      target: x.target,
      from: x.from,
      to: x.to
    })).slice(-30);
    rec.raised = typeof r.raised === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.raised) ? r.raised : '';
    out.by[aid] = rec;
  }
  return out;
};
const AMT_STORE = typeof amgpMakeStore === 'function' ? amgpMakeStore(ASSISTANT_TASTE_KEY, normalizeAssistantLifeTaste) : null;
const amtRawPlan = aid => {
  try {
    return ASSISTANT_MASMON_PLAN.find(a => a && a.id === aid) || null;
  } catch (_) {
    return null;
  }
};
const amtLin = m => {
  try {
    return typeof assistantMasmonLineage === 'function' ? assistantMasmonLineage(m) : null;
  } catch (_) {
    return null;
  }
};
const amtTier = v => v >= AMT_LIKE_AT ? 'like' : v <= -AMT_LIKE_AT ? 'dislike' : 'normal';
const amtBase = (raw, m) => {
  if (!raw) return 0;
  const lin = amtLin(m);
  const some = (xs, f) => (Array.isArray(xs) ? xs : []).some(x => x && f(x));
  if (some(raw.dislikeMon, x => x.monster === m)) return -60;
  if (some(raw.likeMon, x => x.monster === m)) return 60;
  if (lin && some(raw.dislikeMon, x => x.lineage === lin)) return -60;
  if (lin && some(raw.likeMon, x => x.lineage === lin)) return 60;
  let s = 0;
  if (lin && some(raw.likeMon, x => x.monster && x.monster !== m && amtLin(x.monster) === lin)) s += 18;
  if (lin && some(raw.dislikeMon, x => x.monster && x.monster !== m && amtLin(x.monster) === lin)) s -= 18;
  return s;
};
const amtCoreLin = aid => {
  try {
    const mat = typeof assistantLifeCardMaterial === 'function' ? assistantLifeCardMaterial(aid) : null;
    return mat && mat.core ? mat.core : null;
  } catch (_) {
    return null;
  }
};
const amtIsCore = (aid, m) => {
  const c = amtCoreLin(aid);
  return !!c && amtLin(m) === c;
};
const amtEff = (aid, raw, rec, m) => {
  const b = amtBase(raw, m),
    lin = amtLin(m);
  let v = b + (rec && rec.mon[m] || 0) + (lin && rec && rec.lin[lin] || 0);
  v = Math.max(-100, Math.min(100, v));
  if (b >= AMT_LIKE_AT && amtIsCore(aid, m)) v = Math.max(AMT_LIKE_AT, v);
  return v;
};
const amtAllMons = () => typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS ? Object.keys(ALL_PLAYER_MONSTERS) : [];
const amtMonName = m => {
  try {
    const x = typeof assistantMasmonMon === 'function' ? assistantMasmonMon(m) : null;
    return x ? x.name : m;
  } catch (_) {
    return m;
  }
};
const amtCache = {
  st: null,
  by: {}
};
function assistantLifeTasteOverlay(base) {
  try {
    if (!base || !amtOn() || !AMT_STORE || !AMT_STORE.loaded) return base;
    const st = AMT_STORE.state;
    const rec = st.by[base.id];
    if (!rec || !Object.keys(rec.mon).length && !Object.keys(rec.lin).length) return base;
    if (amtCache.st !== st) {
      amtCache.st = st;
      amtCache.by = {};
    }
    if (amtCache.by[base.id]) return amtCache.by[base.id];
    let like = [...(base.likeMon || [])],
      dis = [...(base.dislikeMon || [])];
    for (const m of amtAllMons()) {
      const bt = amtTier(amtBase(base, m)),
        t = amtTier(amtEff(base.id, base, rec, m));
      if (bt === t) continue;
      if (bt === 'like') like = like.filter(x => !(x && x.monster === m));
      if (bt === 'dislike') dis = dis.filter(x => !(x && x.monster === m));
      if (t === 'like') like.push({
        monster: m,
        why: '遊んでいるうちに好きになった',
        grown: true
      });
      if (t === 'dislike') dis.push({
        monster: m,
        why: '遊んでいるうちに苦手になった',
        grown: true
      });
    }
    return amtCache.by[base.id] = {
      ...base,
      likeMon: like,
      dislikeMon: dis
    };
  } catch (_) {
    return base;
  }
}
const AMT_SAY = Object.freeze({
  like: c => ['最近', c, 'のこと…', 'ちょっと好きに', 'なってきた', 'かも'],
  normal_from_dislike: c => [c, 'のこと、', '前ほど', '苦手じゃ', 'なくなってきた', 'かも'],
  normal_from_like: c => [c, 'は、', '前ほど', '夢中じゃ', 'なくなった', 'かも'],
  dislike: c => [c, 'は、', 'ちょっと', '苦手に', 'なってきた', 'かも']
});
const assistantLifeTasteSay = x => {
  const c = amtMonName(x.target);
  if (x.to === 'like') return AMT_SAY.like(c);
  if (x.to === 'dislike') return AMT_SAY.dislike(c);
  return x.from === 'dislike' ? AMT_SAY.normal_from_dislike(c) : AMT_SAY.normal_from_like(c);
};
const assistantLifeTasteRecent = (aid, days = 14) => {
  try {
    if (!amtOn() || !AMT_STORE || !AMT_STORE.loaded) return [];
    const rec = AMT_STORE.state.by[aid];
    if (!rec) return [];
    const now = typeof assistantLifeDayKey === 'function' ? assistantLifeDayKey() : '';
    const t0 = Date.parse(`${now}T00:00:00Z`);
    return rec.log.filter(x => !Number.isFinite(t0) || (t0 - Date.parse(`${x.day}T00:00:00Z`)) / 86400000 <= days).slice().reverse().map(x => ({
      ...x,
      name: amtMonName(x.target)
    }));
  } catch (_) {
    return [];
  }
};
const assistantLifeTasteBump = (aid, monsterId, kind, now = Date.now()) => {
  try {
    if (!amtOn() || !AMT_STORE || !AMT_STORE.loaded) return [];
    const k = AMT_KINDS[kind],
      raw = amtRawPlan(aid);
    if (!k || !raw || !amtMonKey(monsterId) || !(typeof assistantMasmonMon === 'function' && assistantMasmonMon(monsterId))) return [];
    const st = AMT_STORE.state,
      old = st.by[aid] || amtEmptyRec();
    const rec = {
      mon: {
        ...old.mon
      },
      lin: {
        ...old.lin
      },
      day: {
        d: old.day.d,
        m: {
          ...old.day.m
        }
      },
      log: [...old.log],
      raised: old.raised
    };
    const day = typeof assistantLifeDayKey === 'function' ? assistantLifeDayKey(now) : '';
    if (!day) return [];
    if (rec.day.d !== day) rec.day = {
      d: day,
      m: {}
    };
    const dm = {
      up: 0,
      down: 0,
      k: [],
      ...(rec.day.m[monsterId] || {})
    };
    dm.k = [...dm.k];
    if (k.once && dm.k.includes(kind)) return [];
    let p = k.p * (amtIsCore(aid, monsterId) ? AMT_CORE_RATE : 1);
    if (p > 0) {
      p = Math.min(p, Math.max(0, AMT_UP_DAY - dm.up));
      dm.up += p;
    } else {
      p = -Math.min(-p, Math.max(0, AMT_DOWN_DAY - dm.down));
      dm.down += -p;
    }
    if (!p) return [];
    if (k.once) dm.k.push(kind);
    rec.day.m[monsterId] = dm;
    const lin = amtLin(monsterId);
    rec.mon[monsterId] = amtNum((rec.mon[monsterId] || 0) + p * (1 - AMT_SPREAD), 100);
    if (lin) rec.lin[lin] = amtNum((rec.lin[lin] || 0) + p * AMT_SPREAD, 100);
    const changes = [];
    for (const m of amtAllMons()) {
      const a = amtTier(amtEff(aid, raw, old, m)),
        b = amtTier(amtEff(aid, raw, rec, m));
      if (a !== b) changes.push({
        target: m,
        from: a,
        to: b
      });
    }
    for (const c of changes.slice(0, 3)) rec.log.push({
      day,
      target: c.target,
      from: c.from,
      to: c.to
    });
    rec.log = rec.log.slice(-30);
    AMT_STORE.save({
      ...st,
      by: {
        ...st.by,
        [aid]: rec
      }
    });
    for (const c of changes.slice(0, 3)) {
      try {
        if (typeof assistantLifeDiaryAdd === 'function') {
          const who = typeof assistantLifeName === 'function' ? assistantLifeName(aid) : aid,
            n = amtMonName(c.target);
          const txt = c.to === 'like' ? `${who}が ${n}を 好きになってきたみたい` : c.to === 'dislike' ? `${who}は ${n}が 苦手になってきたみたい` : c.from === 'dislike' ? `${who}は ${n}が 前ほど苦手じゃ なくなってきたみたい` : `${who}は ${n}に 前ほど夢中じゃ なくなったみたい`;
          void assistantLifeDiaryAdd(txt, [aid], {
            kind: 'note'
          });
        }
      } catch (_) {}
    }
    return changes;
  } catch (_) {
    return [];
  }
};
const assistantLifeTasteOnTalk = x => {
  try {
    if (x && x.positive === true && typeof x.assistantId === 'string' && typeof x.monsterId === 'string') assistantLifeTasteBump(x.assistantId, x.monsterId, 'praise');
  } catch (_) {}
};
if (typeof ASSISTANT_CHAT_TASTE_HOOKS === 'object' && ASSISTANT_CHAT_TASTE_HOOKS) {
  ASSISTANT_CHAT_TASTE_HOOKS.onTalk = assistantLifeTasteOnTalk;
}
const assistantLifeTasteDaily = () => {
  try {
    if (!amtOn() || !AMT_STORE || !AMT_STORE.loaded || typeof ASSISTANT_MASMON_STORE === 'undefined' || !ASSISTANT_MASMON_STORE.loaded || typeof assistantMasmonRowsOf !== 'function') return;
    for (const a of ASSISTANT_MASMON_PLAN) {
      if (!a || !a.id) continue;
      for (const r of assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, a.id) || []) if (r && r.monster) assistantLifeTasteBump(a.id, r.monster, 'raise');
    }
    if (typeof ASSISTANT_PEER_STORE !== 'undefined' && ASSISTANT_PEER_STORE.state && ASSISTANT_PEER_STORE.state.loaded && typeof assistantPeerLevel === 'function') {
      const st = ASSISTANT_PEER_STORE.state;
      for (const a of ASSISTANT_MASMON_PLAN) {
        if (!a || !a.id) continue;
        for (const b of ASSISTANT_MASMON_PLAN) {
          if (!b || !b.id || b.id === a.id || !Array.isArray(b.likeMon)) continue;
          let lv = 0;
          try {
            lv = Number(assistantPeerLevel(st, a.id, b.id));
          } catch (_) {
            lv = 0;
          }
          if (!(lv >= 5)) continue;
          for (const x of b.likeMon) if (x && typeof x.monster === 'string' && x.monster) assistantLifeTasteBump(a.id, x.monster, 'friend');
        }
      }
    }
  } catch (_) {}
};
let amtDailyDay = '';
const amtDailyTry = () => {
  try {
    const d = typeof assistantLifeDayKey === 'function' ? assistantLifeDayKey() : '';
    if (!d || amtDailyDay === d || !AMT_STORE || !AMT_STORE.loaded || typeof ASSISTANT_MASMON_STORE === 'undefined' || !ASSISTANT_MASMON_STORE.loaded || typeof ASSISTANT_PEER_STORE !== 'undefined' && ASSISTANT_PEER_STORE.state && !ASSISTANT_PEER_STORE.state.loaded) return;
    amtDailyDay = d;
    assistantLifeTasteDaily();
  } catch (_) {}
};
try {
  setTimeout(() => {
    try {
      if (amtOn() && AMT_STORE) {
        void AMT_STORE.load().then(amtDailyTry).catch(() => {});
        if (typeof ASSISTANT_MASMON_STORE !== 'undefined' && ASSISTANT_MASMON_STORE.subs) ASSISTANT_MASMON_STORE.subs.add(amtDailyTry);
        if (typeof ASSISTANT_PEER_STORE !== 'undefined' && ASSISTANT_PEER_STORE.listeners) ASSISTANT_PEER_STORE.listeners.add(amtDailyTry);
      }
    } catch (_) {}
  }, 0);
} catch (_) {}
