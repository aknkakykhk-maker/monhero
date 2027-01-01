// 島の専用武器。通常の同じ形の技に働きを1つ加える。持ち物は既存の uniq、回数は1戦の中だけ。
const beatQuestIslandWeapon = (ep, form, name, say) => Object.freeze({ ep, form, name, say });
const BEAT_QUEST_ISLAND_UNIQUES = Object.freeze({
  island_claw: beatQuestIslandWeapon(21, 'claw', '砂はらいの爪', '次の仲間の一撃は敵の防御を20%無視'),
  island_dagger: beatQuestIslandWeapon(22, 'dagger', 'まねっこ短剣', '直前の仲間の一撃の15%を追加'),
  island_fan: beatQuestIslandWeapon(23, 'fan', '巣立ちの扇', '最初の全体技の防御で全員のガッツ +5'),
  island_baton: beatQuestIslandWeapon(24, 'baton', '八段跳びの指揮棒', '4ラウンドごとに使用で攻撃上昇を1ラウンド延長'),
  island_scythe: beatQuestIslandWeapon(25, 'scythe', 'かごさらいの鎌', '弱体消費1つにつき残り割合最低の味方を5%回復'),
  island_gauntlet: beatQuestIslandWeapon(26, 'gauntlet', '波止場の手甲', 'かばった後の次の被ダメージ −20%'),
  island_whip: beatQuestIslandWeapon(27, 'whip', '荷札の鞭', '次に攻撃する仲間のガッツ +8'),
  island_greatsword: beatQuestIslandWeapon(28, 'greatsword', '五線断ちの大剣', '防御ダウン中の敵の次の技を20%軽減'),
  island_stick: beatQuestIslandWeapon(29, 'stick', '荷運びのばち', '全員健在ならガッツ最低の1体にさらに +8'),
  island_bell: beatQuestIslandWeapon(30, 'bell', '八音の鈴', '回復中に攻めの演奏8回で全員10%回復・1戦1回'),
});
const beatQuestIslandUniqueOf = (w) => {
  const u = w?.rarity === 'R' && Object.hasOwn(BEAT_QUEST_ISLAND_UNIQUES, w.uniq) && BEAT_QUEST_ISLAND_UNIQUES[w.uniq];
  return u && u.form === w.form ? u : null;
};
const beatQuestIslandUniqueText = (ep) => Object.values(BEAT_QUEST_ISLAND_UNIQUES).find((u) => u.ep === ep)?.say || '';
const beatQuestIslandRecipes = (story) => {
  if (!story || !Array.isArray(story.cleared) || !beatQuestIslandTryOn()) return [];
  return Object.keys(BEAT_QUEST_ISLAND_UNIQUES).filter((id) => story.cleared.includes(BEAT_QUEST_ISLAND_UNIQUES[id].ep));
};
const BEAT_QUEST_GRAVITY_PHASES = Object.freeze(['追い打ち', '次の敵技を軽減', '全員の攻撃上昇']);
const beatQuestGravityFx = (t, rate) => {
  const k = (t.fxUp || 1) * beatQuestArmGrade(rate);
  return [Math.round(44 * k), Math.min(BEAT_QUEST_ARM_CAPS.stagger, 0.6 * k), Math.min(BEAT_QUEST_ARM_CAPS.atkUp, 0.25 * k)];
};
const beatQuestGravityRows = (m, t) => BEAT_QUEST_GRAVITY_PHASES.map((name, i) => ({
  id: 'gravity' + i, name: (i + 1) + '回目　' + name, who: i === 2 ? '味方全員' : '',
  at: BEAT_QUEST_ARM_RULE.grades.map(([rate]) => {
    const v = beatQuestGravityFx(t, rate)[i];
    return { rate, s: i ? (i === 1 ? '−' : '+') + Math.round(v * 100) + '%' : '威力 +' + v, turns: i === 2 ? 2 : 0 };
  }),
}));
// 使う前の値で威力と敵の防御を決める。追い打ちは同じ一撃に合算。支援技には前の一撃を引き継がない。
const beatQuestIslandPower = (st, m, t, p) => {
  if (t?.legend !== 30 || m.gravity) return t?.power ?? 10;
  return t.power + beatQuestGravityFx(t, st.tl ? beatQuestTalentRate(m, beatQuestArmRate(p)) : p)[0];
};
const beatQuestIslandPierce = (st, i, t) => Number.isInteger(st.islandGear?.sand) && st.islandGear.sand !== i && beatQuestPortAttack(t) ? 0.2 : 0;
const beatQuestIslandEcho = (st, i, t) => {
  const recent = st.islandGear?.recent;
  return t?.islandUq === 22 && recent && recent.i !== i ? Math.round(recent.hit * 0.15) : 0;
};
const beatQuestIslandHeal = (m, v) => { if (m?.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * v)); };
const beatQuestIslandGuts = (m, v) => { if (m?.hp > 0 && Number.isFinite(m.guts)) m.guts = Math.min(BEAT_QUEST_GUTS_MAX, m.guts + v); };
// ふつうの働きを反映した直後。弱体を使い切る鎌だけは、使う前の個数を渡す。
const beatQuestIslandArmApply = (st, i, t, p, weakCount, out) => {
  const g = st.islandGear, m = st.members[i], up = st.members.filter((x) => x.hp > 0);
  if (t.legend === 30) {
    const effects = beatQuestGravityFx(t, st.tl ? beatQuestTalentRate(m, beatQuestArmRate(p)) : p);
    const phase = m.gravity || 0;
    if (phase === 1 && st.foe.hp > 0) st.foe.stag = Math.max(st.foe.stag || 0, effects[1]);
    if (phase === 2) for (const x of up) beatQuestArmPut(x.ab, 'atkUp', effects[2], 2);
    m.gravity = (phase + 1) % 3;
    out.push(['gravity', 'stagger', 'atkUp'][phase]);
    return;
  }
  switch (t.islandUq) {
    case 23: if (!g.fledgling) g.fan = true; break;
    case 24:
      if (st.round % 4 === 0) {
        for (const x of up) if (beatQuestArmOn(x.ab, 'atkUp')) x.ab.atkUp.t++;
        out.push('longBuff');
      }
      break;
    case 25:
      if (weakCount) { beatQuestIslandHeal(st.members[beatQuestArmWeakest(st)], 0.05 * weakCount); out.push('heal'); }
      break;
    case 26: m.shellCover = true; break;
    case 28:
      if (st.foe.hp > 0 && beatQuestArmOn(st.foe.ad, 'defDown')) { st.foe.stag = Math.max(st.foe.stag || 0, 0.2); out.push('stagger'); }
      break;
    case 29:
      if (up.length === st.members.length && up.length) beatQuestIslandGuts(up.reduce((a, b) => a.guts <= b.guts ? a : b), 8);
      break;
    case 30:
      if (!g.bellDone) g.bell = Math.max(0, ...up.map((x) => x.ab?.regen?.t || 0));
      break;
  }
};
// 島の武器がある戦いだけ。直接の攻撃を数える処理と、攻める番に演奏した回数は別。
const beatQuestIslandPlayed = (st, i, t, log, p) => {
  const g = st.islandGear, m = st.members[i];
  if (log.k === 'ally' && log.v > 0 && beatQuestPortAttack(t)) {
    if (g.sand !== i) delete g.sand;
    if (Number.isInteger(g.tag) && g.tag !== i) { beatQuestIslandGuts(m, 8); delete g.tag; }
    if (t.islandUq === 21) g.sand = i;
    if (t.islandUq === 27) g.tag = i;
    g.recent = { i, hit: log.v };
  }
  if (g.bell > 0 && !g.bellDone && !p.auto && st.members.some((x) => x.hp > 0 && beatQuestArmOn(x.ab, 'regen'))) {
    g.notes = (g.notes || 0) + 1;
    if (g.notes === 8) {
      const hp = st.members.reduce((v, x) => v + x.hp, 0);
      st.members.forEach((x) => beatQuestIslandHeal(x, 0.1));
      g.bellDone = true;
      log.hl = (log.hl || 0) + st.members.reduce((v, x) => v + x.hp, 0) - hp;
      log.fx = [...(log.fx || []), 'islandBell'];
    }
  }
};
// 自分の分・かばった分の両方が同じ全体攻撃なら、合わせて1回と数える。新しい殻は攻撃終了後から。
const beatQuestIslandGearAfterFoe = (st, log) => {
  const g = st.islandGear;
  if (g.fan && !g.fledgling && log.target === 'all' && (!log.pre && log.q > 0 || log.pre === 'sup') && st.members.some((x) => x.hp > 0 && beatQuestArmOn(x.ab, 'defUp'))) {
    st.members.forEach((x) => beatQuestIslandGuts(x, 5)); g.fledgling = true;
    log.fx = [...(log.fx || []), 'teamGuts'];
  }
  st.members.forEach((x, i) => {
    if (log.vs[i] > 0 || x.hp <= 0) delete x.shell;
    if (x.nextShell && x.hp > 0) x.shell = true;
    delete x.nextShell;
  });
};
const beatQuestIslandGearRoundEnd = (st) => {
  const g = st.islandGear;
  if (g.bell > 0) g.bell--;
  if (g.fan && !st.members.some((m) => m.hp > 0 && beatQuestArmOn(m.ab, 'defUp'))) delete g.fan;
  for (const m of st.members) if (!m.ac) delete m.shellCover;
};
