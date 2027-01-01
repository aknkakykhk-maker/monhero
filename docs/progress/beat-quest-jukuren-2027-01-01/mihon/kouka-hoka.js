// kouka.js が読む、手甲・鈴・弓の中身。JXS は、ビートクエストの計算と同じ所で動く
'use strict';
const TEAMS = { gauntlet: [['Tiger', 'Eiki', 'Snegurochka'], ['Mocchi', 'KenshiMocchi', 'Yaobikuni'], ['Golem', 'Zan', 'Undine']], bell: [['Yaobikuni', 'Tiger', 'Eiki'], ['Undine', 'Zan', 'Mocchi'], ['Dreamy', 'KenshiMocchi', 'Golem']], bow: [['Snegurochka', 'Tiger', 'Zan'], ['Pixie', 'Mocchi', 'Yaobikuni'], ['Eiki', 'Golem', 'Undine']] };
// 隊の強さを比べる隊。先頭の子が持つ武器だけを替え、子も仲間も同じにする(武器どうしを比べられるように)
const FOR = { katana: ['KenshiMocchi', 'Yaobikuni', 'Tiger'], gauntlet: ['KenshiMocchi', 'Tiger'], bell: ['Yaobikuni', 'Tiger'], bow: ['KenshiMocchi', 'Yaobikuni'] }, MATES = { KenshiMocchi: [['Tiger', 'Yaobikuni'], ['Golem', 'Undine']], Yaobikuni: [['KenshiMocchi', 'Tiger'], ['Golem', 'Zan']], Tiger: [['KenshiMocchi', 'Yaobikuni'], ['Eiki', 'Snegurochka']] };
const SAME = Object.fromEntries(Object.entries(FOR).map(([k, v]) => [k, v.flatMap((w) => MATES[w].map((m) => [w, ...m]))]));
// 測れていない前の物(0の行が出ないように、並びから外す): 手甲 押し返し64・底力68・しんがり81・総受け94 / 鈴 長い尾26・拍子合わせ34・ひと息43・渡り鈴64・つなぎ68・二重奏72・張り81 / 弓 物陰18・狙いの型26・矢継ぎ40・かわし身43・貫き通し55・向かい風64・二の矢68・星読み72・射抜き81
const SETS = {
  gauntlet: { old: { traits: [1, 8, 18, 23, 26, 34, 40, 43, 55, 72], stat: { 3: ['def', 3], 10: ['def', 4], 20: ['def', 4], 28: ['def', 4], 37: ['def', 5], 46: ['def', 5], 60: ['def', 6], 87: ['hp', 5] } },
    new: { traits: [1, 8, 18, 23, 26, 30, 34, 40, 43, 46, 50, 55, 64, 68, 72, 81, 87, 94, 100], stat: { 3: ['def', 8], 20: ['def', 8], 37: ['def', 9] } } },
  bell: { old: { traits: [1, 8, 18, 23, 40, 55, 94], stat: { 3: ['hp', 4], 10: ['hp', 5], 20: ['hp', 6], 28: ['hp', 6], 37: ['hp', 7], 46: ['hp', 7], 60: ['hp', 8], 87: ['def', 3] } },
    new: { traits: [1, 8, 18, 23, 26, 30, 34, 40, 43, 46, 50, 55, 64, 68, 72, 81, 87, 94, 100], stat: { 3: ['hp', 15], 20: ['hp', 15], 37: ['hp', 16] } } },
  bow: { old: { traits: [1, 23, 34, 94], stat: { 3: ['atk', 2], 10: ['spd', 1], 20: ['atk', 3], 28: ['atk', 3], 37: ['spd', 1], 46: ['atk', 4], 60: ['atk', 5], 87: ['spd', 1] } },
    new: { traits: [1, 8, 18, 23, 26, 30, 34, 40, 43, 46, 50, 55, 64, 68, 72, 81, 87, 94, 100], stat: { 3: ['atk', 8], 20: ['atk', 8], 37: ['atk', 9] } } },
};
const VAL = {
  g1: .015, g8: .01, g18: .01, g23: .05, g30: .4, g34: .15, g40: .05, g46: .06, g50: .01, g55: .06, g64: 2, g68: .08, g72: .5, g81: .06, g87: .06, g94: .06, g100: .35,
  b1: .01, b8: .01, b18: .01, b23: .08, b26: .02, b30: .04, b34: .03, b40: .04, b43: .04, b46: .08, b50: .04, b50g: 4, b64: .015, b68: .03, b72: .09, b81: .1, b94: .08, b100: .07, b50d: .05, b87: .03, bover: .0025,
  y1: .02, y18: .15, y30: .25, y34: .03, y40: .15, y43: .12, y46: .05, y55: .03, y64: .06, y68: .015, y81: .04, y87: .12, y100: .1, over: .005,
};
// 戦いの始め。last … 前の戦いの終わり
const begin = (h, last, c, n) => { const on = (x) => (c.on || []).includes(x), z = last || {}, W = h.jk.kind; if (W === 'gauntlet') h.uke = c.set === 'new' ? Math.max(on(43) ? 2 : 0, on(50) ? z.uke || 0 : 0) : 0; if (W === 'bell') { h.yo = (c.set === 'new' ? on(55) : on(94)) ? 3 : 0; h.bc = last ? z.bc || 0 : n % 3; } if (W === 'bow') h.aim = c.set === 'new' ? (on(50) ? 2 : on(8) ? 1 : 0) : 0; };
const JXS = () => {
  const V = JXV, on = (m, lv) => !!(m.jk && m.jk.on[lv]), nw = (m) => m.jk.set === 'new', W = (m) => (m && m.jk ? m.jk.kind : ''), mine = (m, t) => !!(t && t.from === 'arm' && t.form === W(m)), jt = (t) => !!(t && t.jkt), up = (st) => st.members.filter((x) => x.hp > 0);
  const back = (m, v) => { if (v > 0 && Number.isFinite(m.guts)) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + v); }, heal = (m, v) => { if (m && m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * v)); }, low = (st) => up(st).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0], ex = (m, v) => { if (Number.isFinite(m.x)) m.x = Math.min(100, m.x + v); };
  const who = (st, k) => st.members.find((x) => x.hp > 0 && W(x) === k), plus = (m, v) => beatQuestAtkValue((m.atk || 0) + v) / beatQuestAtkValue(m.atk || 0), deal = (st, v) => { const d = Math.round(v); if (d > 0 && st.foe.hp > 0) { st.dealt += d; st.foe.hp = Math.max(0, st.foe.hp - d); } /* もう倒れた敵には出ない。追い打ちでも倒せる */ }, cap = (m) => (nw(m) && on(m, 43) ? 7 : 5);
  return {
    dmg(st, i, t, crit) { const m = st.members[i], b = who(st, 'bell'); let v = 1;
      if (b && b !== m && nw(b) && b.yo > 0) { if (on(b, 30)) v *= 1 + V.b30 + (on(b, 64) ? V.b64 : 0) + V.bover * (b.jk.over || 0); if (on(b, 50) && st.jbig >= st.round) v *= 1 + V.b50d + (on(b, 87) ? V.b87 : 0) + (on(b, 100) ? V.b100 : 0); if (on(b, 40) && m.hp >= m.hpMax) v *= 1 + (on(b, 94) ? V.b94 : V.b40); }
      if (st.jmk && st.jmk.i !== i && st.jmk.r >= st.round) v *= 1 + st.jmk.v;
      if (m.gb && t) v *= 1 + m.gb; if (t && st.jr && st.jr.cap && st.jr.i !== i) v *= 1 + V.b34;
      if (!m.jk || !t) return v;
      if (W(m) === 'gauntlet') { if (jt(t)) v *= plus(m, m.tough * (m.jk.fx + (nw(m) && on(m, 68) ? V.g68 : 0))); if (!mine(m, t) || !nw(m)) return v; const u = m.uke || 0; if (on(m, 1)) v *= 1 + u * (V.g1 + (on(m, 50) ? V.g50 : 0)); if (on(m, 46) && st.round >= 3) v *= 1 + V.g46; if (on(m, 94)) v *= plus(m, m.tough * V.g94); if (on(m, 100) && u >= 5) v *= 1 + V.g100; v *= 1 + V.over * (m.jk.over || 0); }
      if (W(m) === 'bow' && mine(m, t)) { const a = m.aim || 0; if (!nw(m)) return v * (on(m, 1) ? 1 + beatQuestPierceAdd(st.foe, beatQuestKindOf(t), 3 * a) : 1); if (on(m, 1)) v *= 1 + a * V.y1; if (on(m, 46) && a >= 2) v *= 1 + V.y46; if (on(m, 55)) v *= 1 + V.y55; if (on(m, 68) && jt(t)) v *= 1 + V.y68 * a; if (on(m, 81) && m.mh) v *= 1 + V.y81; v *= 1 + V.over * (m.jk.over || 0); }
      return v; },
    take(st, j) { const m = st.members[j], g = who(st, 'gauntlet'), b = who(st, 'bell'); let v = 1 - (m.sx || 0), all = beatQuestTechTarget(beatQuestFoeTechNow(st)) === 'all';
      if (g && nw(g) && g !== m && on(g, 40) && all) v *= 1 - V.g40; if (b && nw(b) && b.yo > 0) { if (on(b, 8)) v *= 1 - V.b8; if (on(b, 46) && low(st) === m) v *= 1 - V.b46; if (on(b, 81) && b === m) v *= 1 - V.b81; }
      if (W(m) === 'gauntlet') { const u = m.uke || 0; if (nw(m)) { if (on(m, 8)) v *= 1 - V.g8 * u; if (on(m, 81) && u >= 5) v *= 1 - V.g81; } else { if (on(m, 8) && u >= 3) v *= .94; if (on(m, 40) && all) v *= .85; if (on(m, 43)) v *= 1 - .03 * Math.min(3, m.same || 0); if (on(m, 72) && m.rh > 0) v *= .8; v *= 1 - .001 * (m.jk.over || 0) * u; } }
      if (W(m) === 'bow' && nw(m)) { if (on(m, 43) && (m.aim || 0) >= 2) v *= 1 - V.y43; if (on(m, 87) && m.calm) v *= 1 - V.y87; }
      return v; },
    seen(m) { return W(m) === 'bow' && nw(m) && on(m, 18) ? 1 - V.y18 * (m.aim || 0) : 1; }, // 敵の狙われやすさ
    guard(st, j) { const g = who(st, 'gauntlet'), m = st.members[j]; if (!g || g === m || low(st) !== m) return null; return nw(g) ? (on(g, 30) ? { k: st.members.indexOf(g), v: on(g, 72) ? V.g72 : V.g30 } : null) : on(g, 23) ? { k: st.members.indexOf(g), v: .2 } : null; },
    hurt(st, j, to, e) { const b = who(st, 'bell'), g = to >= 0 ? st.members[to] : null;
      for (const k of new Set([j, to])) { if (k < 0) continue; const m = st.members[k]; m.sx = 0; m.rh = (m.rh || 0) + 1; m.same = (m.same || 0) + 1; if (!m.jk) continue;
        if (W(m) === 'gauntlet' && on(m, 1)) { m.uke = Math.min(cap(m), (m.uke || 0) + 1); if (nw(m)) { if (on(m, 64)) back(m, V.g64); if (on(m, 87) && m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round((k === to ? 0 : e) * V.g87)); } }
        if (W(m) === 'bow') { const a = m.aim || 0; m.hn = 1; m.aim = nw(m) ? (on(m, 94) ? Math.max(1, a - 1) : on(m, 23) ? Math.min(1, a) : 0) : on(m, 94) ? Math.floor(a / 2) : 0; } }
      const y = who(st, 'bow'); if (y && y !== st.members[j]) y.mh = 1;
      if (g && W(g) === 'gauntlet') { if (nw(g)) { if (g.hp > 0) g.hp = Math.min(g.hpMax, g.hp + Math.round(e * (on(g, 72) ? V.g72 : V.g30) * .5)); if (on(g, 34)) st.members[j].gb = V.g34; } else if (on(g, 34)) back(st.members[j], 5); }
      const m = st.members[j]; if (b && m.hp > 0) { if (b.jb > 0) heal(m, b.jk.fx); if (b.yo > 0 && on(b, 23) && m.hp < m.hpMax * .5 && !m.kit) { m.kit = 1; heal(m, nw(b) ? V.b23 : .08); } } },
    after(st, i, t, dealt) { const m = st.members[i], b = who(st, 'bell'), pw = Number(t.power) || 0; st.jr = null; m.gb = 0; if (b && b.yo > 0 && on(b, 1)) { if (!nw(b)) heal(m, .01); } if (dealt > 0 && !m.jk) st.dl = dealt; if (!m.jk || !mine(m, t)) { if (m.jk) m.aj = 0; return; }
      if (W(m) === 'gauntlet') { const u = m.uke || 0;
        if (!nw(m)) { back(m, on(m, 1) ? u : 0); if (on(m, 18)) heal(m, .01 * u); if (on(m, 26) && jt(t)) m.sx = .08; if (on(m, 55) && u >= 5) up(st).forEach((x) => { x.sx = Math.max(x.sx || 0, .1); }); m.uke = 0; }
        else { if (on(m, 18) && u >= 3) heal(m, V.g18); if (on(m, 23)) m.sx = Math.max(m.sx || 0, V.g23); if (on(m, 55) && u >= 5) up(st).forEach((x) => { x.sx = Math.max(x.sx || 0, V.g55); }); if (on(m, 100) && u >= 5) m.uke = u - 5; if (on(m, 26) && jt(t)) m.uke = Math.min(cap(m), (m.uke || 0) + 1); } }
      if (W(m) === 'bell') {
        if (!nw(m)) { if (on(m, 8) && m.yo > 0) back(m, 3); const R = beatQuestTechRole(t) || {}, h = R.heal || R.regen || 0, full = st.members.filter((x) => x.hp >= x.hpMax); if (on(m, 18) && h && full.length) heal(low(st), h * .5 * full.length); if (on(m, 40)) full.forEach((x) => ex(x, 3)); if (on(m, 1)) m.yo = on(m, 55) && m.yo > 0 ? Math.min(5, m.yo + 1) : 3; if (jt(t)) m.jb = 3; }
        else { if (on(m, 1)) m.yo = 3; if (on(m, 18)) heal(low(st), V.b18); if (jt(t)) { m.jb = 3; if (on(m, 26)) heal(low(st), V.b26); } if (on(m, 34)) st.jr = { i }; if (on(m, 43) && st.dl) deal(st, (on(m, 72) ? V.b72 : V.b43) * st.dl); m.bc = (m.bc || 0) + 1; if (on(m, 50) && m.bc >= (on(m, 100) ? 2 : 3)) { m.bc = 0; up(st).forEach((x) => { heal(x, V.b50); back(x, V.b50g); }); st.jbig = st.round + (on(m, 87) ? 2 : 1); } } }
      if (W(m) === 'bow') { const a = m.aim || 0;
        if (!nw(m)) { if (on(m, 34)) st.jmk = { i, r: st.round + 1, v: beatQuestPierceAdd(st.foe, beatQuestKindOf(t), 5) }; if (jt(t)) m.ar = dealt * m.jk.fx; }
        else { const big = on(m, 40) ? 1 + V.y40 : 1; if (on(m, 34)) st.jmk = { i, r: st.round + 1, v: V.y34 }; if (jt(t)) m.ar = dealt * m.jk.fx * big; if (on(m, 30) && a >= (on(m, 50) ? 2 : 3)) { deal(st, dealt * (V.y30 + (on(m, 100) ? V.y100 : 0)) * big); m.aim = a - (on(m, 72) ? 1 : 2); if (on(m, 64)) st.jmk.v += V.y64; } if (on(m, 26) && jt(t)) m.aim = Math.min(4, (m.aim || 0) + 2); m.mh = 0; } }
      m.aj = jt(t) ? 1 : 0; },
    round(st) { for (const m of st.members) { m.rh = 0; if (!m.jk) continue;
      if (W(m) === 'bow') { if (!m.hn && on(m, 1)) { m.aim = Math.min(4, (m.aim || 0) + 1); } m.calm = m.hn ? 0 : 1; m.hn = 0; if (m.ar) { deal(st, m.ar); m.ar = 0; } if (!nw(m) && on(m, 23)) back(m, m.aim || 0); }
      if (W(m) === 'bell') { if (nw(m) && on(m, 1) && m.yo > 0) heal(low(st), on(m, 68) ? V.b68 : V.b1); if (m.yo > 0) m.yo -= 1; if (m.jb > 0) m.jb -= 1; } } },
  };
};
module.exports = { TEAMS, SAME, SETS, VAL, begin, JXS };
