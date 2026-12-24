
// ── ビートクエスト: 新しい武器の落ち方・育て方(社長 12/24・台帳 r1223-341〜370。設計 docs/progress/beat-quest-farm-2026-12-24/FARM.md) ──
// 数字はこの表だけから読む。物語と修行で勝った時、戦いの結果と同じ1回の更新で、武器とかけらを渡す(beatQuestFarmLoot)。
//   武器の記録が読めない端末(armOk が偽)では、武器を owed に残し、読めるようになってから渡す。
// よく出る5種ずつ(4つの修行の場と、第1章の話で同じ分け方)。第10話と第2章からは全部の種類
const BEAT_QUEST_FARM_SETS = Object.freeze({
  gate: Object.freeze(['spear', 'bell', 'axe', 'sword', 'dagger']), windmill: Object.freeze(['fan', 'greatsword', 'bow', 'flute', 'baton']),
  wheat: Object.freeze(['gauntlet', 'katana', 'chakram', 'whip', 'stick']), cave: Object.freeze(['hammer', 'scythe', 'claw', 'staff', 'tome']),
});
const BEAT_QUEST_FARM_SPOTS = Object.freeze({ c1_gate: 'gate', c1_windmill: 'windmill', c1_wheat: 'wheat', c1_cave: 'cave' });
const BEAT_QUEST_FARM_EPS = Object.freeze({ 1: 'gate', 2: 'gate', 3: 'gate', 4: 'windmill', 5: 'wheat', 6: 'wheat', 7: 'cave', 8: 'cave', 9: 'cave' });
// rate … 武器が落ちる割合 / n … 落ちる本数 / w … レア度の重み / shard … かけら。rest … 敵の種類が表に無い時に見る行
const BEAT_QUEST_FARM_DROP = Object.freeze({
  minion: Object.freeze({ rate: 0.5, n: 1, shard: 2, w: Object.freeze({ N: 60, U: 30, R: 9.3, L: 0.7 }) }),
  boss: Object.freeze({ rate: 1, n: 1, shard: 8, w: Object.freeze({ N: 0, U: 71, R: 26, L: 3 }) }),
  train: Object.freeze({ rate: 1, n: 3, shard: 25, w: Object.freeze({ N: 0, U: 67, R: 30, L: 3 }) }),
});
const BEAT_QUEST_FARM_FROM = Object.freeze({ R: 4, L: 7 }); // エピックは第4話から・伝説は第7話から。それより前の分は1つ下のレア度になる
// ── 保存: mh_beat_quest_farm_v1(新しいキー)。shard … 周回で拾ったかけら / owed … 武器の記録が読めなかった時の、まだ渡していない武器 ──
//   読めない・この版より新しい時は farmOk が偽。使わず、書かない。知らない項目(raw)は書く時に戻す
const BEAT_QUEST_FARM_KEY = 'mh_beat_quest_farm_v1';
const BEAT_QUEST_FARM_OWED_MAX = 60;
const beatQuestFarmState = (raw, readOk = true) => {
  const none = raw === null || raw === undefined, farmOk = readOk === true && (none || (beatQuestArmBox(raw) && raw.v === 1)), r = farmOk && !none ? raw : {};
  return { farmOk, farm: { shard: beatQuestMatNum(r.shard), owed: Array.isArray(r.owed) ? r.owed : [], raw: r } };
};
const beatQuestFarmForSave = (farm) => ({ ...farm.raw, v: 1, shard: beatQuestMatNum(farm.shard), owed: farm.owed });
// かけらの合計で見せる・使う。減った分は周回の分から、足りない分だけ装備の袋から
const beatQuestShardTotal = (s) => beatQuestMatNum(s.mats && s.mats.shard) + (s.farmOk ? s.farm.shard : 0);
const beatQuestShardView = (s) => (s.farmOk && s.farm.shard ? { ...s, mats: { ...s.mats, shard: beatQuestShardTotal(s) } } : s);
const beatQuestShardSplit = (s, patch) => {
  if (!patch || !patch.mats || !s.farmOk || !s.farm.shard) return patch;
  const diff = patch.mats.shard - beatQuestShardTotal(s), use = Math.min(s.farm.shard, Math.max(0, -diff)), { mats, ...rest } = patch, bag = beatQuestMatNum(s.mats.shard + diff + use);
  const same = bag === s.mats.shard && ['stone', 'soul', 'keeper'].every((k) => mats[k] === s.mats[k]); // 袋が変わらなければ袋へは書かない(1回の書き込みで済む)
  return { ...rest, ...(same ? {} : { mats: { ...mats, shard: bag } }), ...(use ? { farm: { ...s.farm, shard: s.farm.shard - use } } : {}) };
};
const beatQuestFarmRow = (kind) => (kind === 'train' || kind === 'minion' ? BEAT_QUEST_FARM_DROP[kind] : BEAT_QUEST_FARM_DROP.boss); // エリートとミミックは山場と同じ
// 出るレア度の割合(合計1)。画面の表と抽選で、同じこれを使う
const beatQuestFarmRarity = (kind, no) => {
  const w = { ...beatQuestFarmRow(kind).w }; if (no < BEAT_QUEST_FARM_FROM.L) { w.R += w.L; w.L = 0; } if (no < BEAT_QUEST_FARM_FROM.R) { w.U += w.R; w.R = 0; }
  const sum = w.N + w.U + w.R + w.L; return { N: w.N / sum, U: w.U / sum, R: w.R / sum, L: w.L / sum };
};
const beatQuestFarmPick = (w, rnd) => { let r = rnd(); for (const k of ['N', 'U', 'R', 'L']) { r -= w[k]; if (r < 0) return k; } return w.L ? 'L' : w.R ? 'R' : 'U'; };
// その場所で出る種類。spot … 修行の場の id / no … 話の番号
const beatQuestFarmForms = (spot, no) => { const k = spot ? BEAT_QUEST_FARM_SPOTS[spot] : BEAT_QUEST_FARM_EPS[no]; return k ? BEAT_QUEST_FARM_SETS[k] : Object.values(BEAT_QUEST_FARM_SETS).flat(); };
// 1戦ぶんの抽選。owned … 今持っている種類(候補の半分は、まだ持っていない種類から選ぶ)
const beatQuestFarmRoll = ({ kind, spot = '', no = 1, chapter = 1, owned = [] }, rnd = Math.random) => {
  const D = beatQuestFarmRow(kind), rare = beatQuestFarmRarity(kind, no), forms = beatQuestFarmForms(spot, no), have = new Set(owned), out = [];
  for (let i = 0; i < D.n; i++) {
    if (D.rate < 1 && rnd() >= D.rate) continue;
    const fresh = forms.filter((f) => !have.has(f)), pool = fresh.length && rnd() < 0.5 ? fresh : forms, form = pool[Math.floor(rnd() * pool.length) % pool.length], rarity = beatQuestFarmPick(rare, rnd);
    have.add(form); out.push({ form, rarity, tier: beatQuestWeaponTierClamp(form, beatQuestWeaponRollTier({ chapter, boss: kind !== 'minion' }, rnd)) });
  }
  return { arms: out, shard: D.shard };
};
// 勝った戦いの更新(beatQuestTurnResolve の patch)へ、落ちた物を足す。同じ戦いで2回は渡さない(run.farmStep)
//   持ち物がいっぱいの時、伝説は箱のうしろ(keep)に残して後で使えるようにし、ほかはかけらに替える
const beatQuestFarmLoot = (s, patch, uidOf = (i) => `a${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}${i}`) => {
  const b = patch && patch.battle, run = b && b.run;
  if (!run || !b.armed || b.over !== 'win' || run.nextPhase || run.settled !== run.step || run.farmStep === run.step || !(run.story || run.train)) return patch;
  if (typeof beatQuestNoGear === 'function' && beatQuestNoGear()) return patch;
  const no = beatQuestAdventureRewardLv(run) || 1, chapter = Math.min(run.ch || 1, Math.ceil(no / 10)), rnd = beatQuestRng(((run.seed || 1) ^ (run.step + 23) * 2654435761) >>> 0);
  const kinds = run.train ? ['train'] : run.replayPlan ? run.replayPlan.map((f) => f.kind) : [b.foe.kind], owned = s.arms.items.map((w) => w.form);
  let shard = 0; const got = [], items = s.arms.items.slice(), keep = s.arms.keep.slice(), owed = s.farm.owed.slice();
  // 前に渡せなかった武器があれば、先に入れる
  if (s.armOk && s.farmOk) while (owed.length && items.length < BEAT_QUEST_WEAPON_BAG_MAX) { const w = beatQuestNormalizeArm(owed.shift()); if (w && !items.some((x) => x.uid === w.uid)) items.push(w); }
  for (const kind of kinds) {
    const r = beatQuestFarmRoll({ kind, spot: run.train || '', no, chapter, owned: [...owned, ...got.map((x) => x.form)] }, rnd); shard += r.shard;
    for (const x of r.arms) {
      const w = { uid: uidOf(got.length), ...x, plus: 0, dup: 0, ...(x.rarity === 'L' ? { lock: true } : {}), isNew: true };
      if (!s.armOk) { if (s.farmOk && owed.length < BEAT_QUEST_FARM_OWED_MAX) { owed.push(w); got.push({ ...w, later: true }); } } else if (items.length < BEAT_QUEST_WEAPON_BAG_MAX) { items.push(w); got.push(w); } else if (x.rarity === 'L') { keep.push(w); got.push({ ...w, later: true }); } else { shard += BEAT_QUEST_ARM_SHARDS[x.rarity]; got.push({ ...w, melt: BEAT_QUEST_ARM_SHARDS[x.rarity] }); }
    }
  }
  return { ...patch, battle: { ...b, run: { ...run, farmStep: run.step, farmGot: [...(run.farmGot || []), ...got], farmShard: (run.farmShard || 0) + (s.farmOk ? shard : 0), ...(s.farmOk ? {} : { farmBad: true }) } },
    ...(s.farmOk ? { farm: { ...s.farm, shard: beatQuestMatNum(s.farm.shard + shard), owed } } : {}), ...(s.armOk && (items.length > s.arms.items.length || keep.length > s.arms.keep.length) ? { arms: { ...s.arms, items, keep } } : {}) };
};

// ── 育てる ──
// 開く話(終えたら使える)。重ねるは第7話、強化は第3話
const BEAT_QUEST_FARM_OPEN = Object.freeze({ plus: 3, dup: 7 });
const beatQuestFarmOpen = (story, id) => !!(story && Array.isArray(story.cleared) && story.cleared.includes(BEAT_QUEST_FARM_OPEN[id]));
const beatQuestArmPlusMax = (w) => beatQuestWeaponPlusMax(beatQuestWeaponTierOf(w));
// 強化を1回。{ arms, mats, result } か、できない時 null(上限・かけら不足・無い武器)。失敗はかけらだけ失う
const beatQuestArmEnhance = (arms, mats, uid, rnd = Math.random) => {
  const w = arms.items.find((x) => x.uid === uid); if (!w || w.plus >= beatQuestArmPlusMax(w)) return null;
  const cost = beatQuestWeaponForgeCost(w.plus), have = beatQuestMatNum(mats && mats.shard); if (have < cost) return null;
  const ok = rnd() < beatQuestWeaponForgeRate(w.plus);
  return { arms: ok ? { ...arms, items: arms.items.map((x) => (x === w ? { ...w, plus: w.plus + 1 } : x)) } : arms, mats: { ...mats, shard: have - cost }, result: ok ? 'ok' : 'fail' };
};
// 重ねる材料になる武器: 同じ種類で、だれも持っていない・鍵なし。育てていない・レア度の低い物が先
const beatQuestArmFodder = (arms, wield, w) => {
  const order = Object.keys(BEAT_QUEST_ARM_GROW.rarity);
  return w ? arms.items.filter((x) => x !== w && x.form === w.form && beatQuestArmFree(x, wield)).sort((a, b) => a.dup - b.dup || a.plus - b.plus || order.indexOf(a.rarity) - order.indexOf(b.rarity)) : [];
};
