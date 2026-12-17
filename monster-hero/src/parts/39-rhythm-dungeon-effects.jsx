// ビートダンジョン・無限回廊の効き目を、遊ぶ人に見えるようにする(2026-12-17 社長「コンボ数でライフ回復とか能力の効果出てない」)
//   調べた表: docs/progress/rhythm-dungeon-effects-2026-12-17/README.md
//   ★数字は変えない。点数・ライフ・ごほうびの計算は 39-rhythm-dungeon.jsx のまま(ここはその答えを読んで見せるだけ)
//   ・原曲とショートの両方がある曲は、ダンジョン・無限回廊の候補から原曲を外す(社長「長い曲来るとやだからそこは省く」)
//   ・結果の画面: 「BEST SCORE 0」の代わりに、この階の点数(倍率の内わけ)と、階を越えたときのライフの戻りを出す
//   ・演奏の中: ライフが戻った・盾・不屈が働いたときに、ライフの近くへ短い札を出す(描き直しはしない)

// ── 原曲とショート ──────────────────────────────
// 同じ曲の組(RHYTHM_SONG_VERSION_GROUPS)で「short ver.」の版がある組の、原曲(組の先頭)の songId → ショートの songId
//   リミックスなど、ショートでない別の版は外さない(原曲だけを外す)
const rhythmDungeonShortOfHead = (() => {
  let map = null;
  return () => {
    if (map) return map;
    map = new Map();
    const groups = typeof RHYTHM_SONG_VERSION_GROUPS !== 'undefined' && Array.isArray(RHYTHM_SONG_VERSION_GROUPS) ? RHYTHM_SONG_VERSION_GROUPS : [];
    for (const group of groups) {
      if (!Array.isArray(group) || group.length < 2 || !Array.isArray(group[0])) continue;
      const short = group.slice(1).find((row) => Array.isArray(row) && /short/i.test(String(row[1] || '')));
      if (short) map.set(String(group[0][0]), String(short[0]));
    }
    return map;
  };
})();
// 候補の札(rhythmDungeonPool の out)から、同じ難易度のショートが並んでいる原曲を外す。out をその場で詰める
//   ショートのその難易度がまだ開いていない人は、原曲を残す(その曲がダンジョンから消えないように)
const rhythmDungeonDropLongOriginals = (out) => {
  if (!Array.isArray(out) || !out.length) return out;
  const shortOf = rhythmDungeonShortOfHead();
  const have = new Set(out.map((p) => `${p.songId}|${p.diffId}`));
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

// ── 結果の画面: この階の点数の内わけ ─────────────────────
// rhythmDungeonFloorScore と同じ順で、掛かった倍率を1つずつ名前つきで返す(倍率1の物は出さない)。合計は rhythmDungeonFloorScore の答え
const rhythmDungeonFloorScoreParts = (state, result) => {
  const parts = [];
  if (!state) return parts;
  const boons = state.boons;
  const maxCombo = Number(result && result.maxCombo) || 0;
  if (rhythmDungeonBoonCount(boons, 'x2') > 0) parts.push({ id: 'x2', label: '点数 ×2', rate: 2 });
  const comboN = rhythmDungeonBoonCount(boons, 'combo');
  const comboSteps = Math.floor(maxCombo / 100);
  if (comboN > 0 && comboSteps > 0) parts.push({ id: 'combo', label: `コンボ倍率(${comboSteps * 100}コンボ)`, rate: 1 + 0.05 * comboSteps * comboN });
  if (rhythmDungeonRoomCurses(state) > 0 && rhythmDungeonBoonCount(boons, 'cursebreak') > 0) parts.push({ id: 'cursebreak', label: '呪い返し', rate: 1.5 });
  if (state.v2) {
    const g = rhythmDungeonGearStats(state);
    const gearRate = 1 + g.score / 100 + (g.claw / 100) * Math.floor(maxCombo / 50);
    if (gearRate !== 1) parts.push({ id: 'gear', label: '装備', rate: gearRate });
    if (g.crown > 0 && rhythmDungeonIsBoss(state.floor)) parts.push({ id: 'crown', label: '王の冠(ボスの階)', rate: 1.5 });
    const endLife = Number(result && result.dungeonEndLife);
    if (rhythmDungeonBoonCount(boons, 'backwater') > 0 && result && result.cleared !== false && Number.isFinite(endLife) && endLife > 0 && endLife < RHYTHM_DUNGEON_LIFE * 0.3) parts.push({ id: 'backwater', label: '背水', rate: 1.3 });
    const share = result && Number.isFinite(Number(result.dungeonBuddyShare)) ? Math.max(0, Math.min(1, Number(result.dungeonBuddyShare))) : 0;
    if (share > 0) parts.push({ id: 'buddy', label: '助手が叩いたぶん', rate: 1 - share / 2 });
  }
  return parts;
};
// 結果の画面に出す物。run … 演奏を始めたときの潜り(80-screen-rhythm-dungeon の play で渡す)・result … 演奏の結果
//   heal … 階を越えたときに戻るライフ(実際のライフの単位)。full … 完璧の加護で満タン。noHeal … 呪い「回復なし」
const rhythmDungeonResultInfo = (run, result, endless = false) => {
  if (!run || !result) return null;
  const raw = Math.max(0, Math.floor(Number(result.score) || 0));
  const total = rhythmDungeonFloorScore(run, result);
  const parts = rhythmDungeonFloorScoreParts(run, result);
  const maxLife = Math.max(1, Number(run.maxLife) || RHYTHM_DUNGEON_LIFE);
  const endLife = Number.isFinite(Number(result.dungeonEndLife)) ? Number(result.dungeonEndLife) : (result.cleared === false ? 0 : RHYTHM_DUNGEON_LIFE);
  const lifeAtEnd = Math.round(Math.max(0, Math.min(RHYTHM_DUNGEON_LIFE, endLife)) * maxLife / RHYTHM_DUNGEON_LIFE);
  // 階を越えたあとのライフは、本当に使う計算(rhythmDungeonAfterFloor)で見積もる。落とし物の引きは結果の見せ方に使わない
  let after = null;
  try { after = rhythmDungeonAfterFloor({ ...run, ended: false }, result, endLife, null, () => 0.999).state; } catch (_) { after = null; }
  const cleared = !!(after && !after.down) && result.cleared !== false && endLife > 0;
  const lifeNext = after && cleared ? Math.max(0, Number(after.life) || 0) : 0;
  const noHeal = !!(run.room && Array.isArray(run.room.curses) && run.room.curses.includes('noheal'));
  const full = cleared && !noHeal && rhythmDungeonBoonCount(run.boons, 'perfect') > 0 && result.fullCombo === true;
  return {
    raw, total, parts, floor: Number(run.floor) || 1, endless: !!endless, boss: rhythmDungeonIsBoss(run.floor),
    cleared, maxLife, lifeAtEnd, lifeNext, heal: cleared ? Math.max(0, lifeNext - lifeAtEnd) : 0, full, noHeal,
    slain: !!(run.v2 && rhythmDungeonIsBoss(run.floor) && Number(result.score) >= RHYTHM_DUNGEON_GUARD_HP),
  };
};
const rhythmDungeonRateText = (rate) => `×${(Math.round(Number(rate) * 100) / 100).toFixed(2).replace(/0$/, '').replace(/\.0$/, '')}`;

// ── 演奏の中: 効き目の札 ──────────────────────────
// 演奏の中で回復が働いた理由(rhythmDungeonPlayGain のあとに呼ぶ。run.dgMarv・run.dgStreak はもう数えてある)
//   戻り値: [{ id, label }]。数字は rhythmDungeonPlayGain と同じ決まりで、ここでは見分けるだけ
const rhythmDungeonGainReasons = (dg, run, judgment, chainDone = false) => {
  const out = [];
  if (!dg || !run) return out;
  if (dg.marvHeal > 0 && judgment === 'MARVELOUS' && run.dgMarv > 0 && run.dgMarv % 10 === 0) out.push({ id: 'marvheal', label: '癒やしの MARVELOUS' });
  if (dg.drain > 0 && judgment && judgment !== 'BAD' && judgment !== 'MISS' && run.dgStreak > 0 && run.dgStreak % 50 === 0) out.push({ id: 'drain', label: '吸い取り' });
  if (chainDone && dg.chainHeal > 0) out.push({ id: 'chainheal', label: 'なぞり回復' });
  return out;
};
