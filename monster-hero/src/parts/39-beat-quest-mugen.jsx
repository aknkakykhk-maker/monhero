// ── ビートクエスト: 無限回廊(3体で、倒れるまで階段を下りる。社長 r1226-692・689・693。設計 docs/progress/beat-quest-mugen-2026-12-31/README.md) ──
// 計算と保存の形だけ(画面は 39-beat-quest-mugen-ui.jsx)。戦いは物語・修行と同じ BEAT_QUEST_STORE の battle を使い、run.mugen に階を入れて見分ける
//   1階 = 戦い1つ。階の間に扉を3つから選ぶ。5階ごとに番人。拾った物は、番人をたおすまで「まだ持ち帰れない物」(loose)、たおすと「持ち帰れる物」(safe)になる
//   倒れた・途中でやめた時: safe は全部、loose は半分(端数は残る)。経験値は1階ごとにその場で入るので、いつも全部残る
// 保存: mh_beat_quest_open_mugen_v1(新しいキー・データ1〜3ごと)。読めない・この版より新しい時は使わず、書かない
const BEAT_QUEST_MUGEN_ON = false; // 公開の印。切の間は、入口は準備中のまま・保存は読まない・書かない
const beatQuestMugenOn = () => BEAT_QUEST_MUGEN_ON === true;
const BEAT_QUEST_MUGEN_KEY = 'mh_beat_quest_open_mugen_v1';
if (BEAT_QUEST_MUGEN_ON && typeof BEAT_QUEST_SLOT_PRIVATE !== 'undefined') BEAT_QUEST_SLOT_PRIVATE.add(BEAT_QUEST_MUGEN_KEY); // 印を入れる時は、tools/mode/lib/beat-quest-slots.js の名簿と tools/boot/saved-value-lock.json にも足す
const BEAT_QUEST_MUGEN = Object.freeze({
  band: 5,                                             // 番人は5階ごと
  // 敵の強さ。hp … 1階のライフ / atk … 1階の攻撃 / hpUp・atkUp … 1階ごとの伸び [knee 階まで, その後]。測り方: tools/mode/beat-quest-mugen-balance.js
  hp: 850, atk: 0.55, hpUp: Object.freeze([1.09, 1.06]), atkUp: Object.freeze([1.14, 1.09]), knee: 20,
  easy: 0.5, easyTo: 10,                               // 始めの階は弱い。1階は半分で、10階で表のとおりになる
  guard: Object.freeze({ hp: 2, atk: 1.2 }), strong: Object.freeze({ hp: 1.5, atk: 1.15 }),
  heal: 0.25, rest: 0.4,                               // 階の間に戻るライフ / 「ひと休み」の扉で戻るライフ
  rageFrom: 6, rage: 0.15,                             // 6ラウンド目から、1ラウンドごとに敵の攻撃が上がる(回復で粘って、いつまでも終わらない戦いを作らない)
  exp: Object.freeze({ minion: 0.35, strong: 0.6, guard: 1 }), // 同じ強さの修行の主に対する経験値
  tries: 2,                                            // 1つの戦いを始められる回数。途中で閉じても1回だけやり直せる(何度もやり直して深く潜るのを防ぐ)
});
const beatQuestMugenIsGuard = (floor) => floor % BEAT_QUEST_MUGEN.band === 0;
// その階の敵の強さ { hp, atk }。kind … 'minion' | 'strong' | 'guard'
const beatQuestMugenPower = (floor, kind = 'minion') => {
  const M = BEAT_QUEST_MUGEN, d = Math.max(1, Math.floor(floor)), a = Math.min(d, M.knee) - 1, b = Math.max(0, d - M.knee), ez = d >= M.easyTo ? 1 : M.easy + (1 - M.easy) * (d - 1) / (M.easyTo - 1), k = M[kind] || { hp: 1, atk: 1 };
  return { hp: Math.round(M.hp * M.hpUp[0] ** a * M.hpUp[1] ** b * ez * k.hp), atk: Math.round(M.atk * M.atkUp[0] ** a * M.atkUp[1] ** b * ez * k.atk * 1000) / 1000 };
};

// ── 階の中身 ──
// 階の景色(images/beat-quest-mugen/ の名前。縦横の絵は 39-beat-quest-mugen-ui.jsx の beatQuestMugenArt が選ぶ)。10階ごとに変わり、扉の奥に見える所でそのまま戦う(r1226-717)
const beatQuestMugenScene = (floor, guard = false) => (guard ? (floor <= 20 ? 'mugen-guard-a' : 'mugen-guard-b') : `mugen-${Math.min(5, Math.max(1, Math.ceil(floor / 10)))}`);
const BEAT_QUEST_MUGEN_DOORS = Object.freeze({ arm: '武器', mats: '素材2倍', item: '道具', strong: '強い敵', rest: 'ひと休み' });
const beatQuestMugenSps = () => Object.keys(BEAT_QUEST_SPECIES);
const beatQuestMugenShuffle = (list, rnd) => { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// その週・その区切りの番人。週の中では、だれが潜っても同じ相手(属性に合わせて隊と装備を組めるように)。1つ前の番人とは違う相手にする
const beatQuestMugenGuardOf = (floor, week) => {
  const sps = beatQuestMugenSps(), n = Math.ceil(floor / BEAT_QUEST_MUGEN.band), at = (k) => beatQuestHash(`mugen|${week}|${k}`) % sps.length;
  return sps[n > 1 && at(n) === at(n - 1) ? (at(n) + 1) % sps.length : at(n)];
};
// 階の中身。run の seed と階だけで決まるので、開き直しても同じ扉が並ぶ
//   { guard: { sp, pic } } か { doors: [{ id, sp, pic, set }] }。set … 落ちる素材の場所
const beatQuestMugenFloor = (seed, floor, week) => {
  if (beatQuestMugenIsGuard(floor)) return { guard: { id: 'guard', sp: beatQuestMugenGuardOf(floor, week), pic: beatQuestMugenScene(floor, true), set: '' } };
  const rnd = beatQuestRng((seed ^ Math.imul(floor, 0x9e3779b1)) >>> 0), band = Math.floor((floor - 1) / BEAT_QUEST_MUGEN.band), sets = Object.keys(BEAT_QUEST_MAT_SETS);
  const restAt = band * BEAT_QUEST_MUGEN.band + 2 + beatQuestHash(`rest|${seed}|${band}`) % 3, base = beatQuestMugenShuffle(['arm', 'mats', 'item'], rnd); // ひと休みは、番人から番人の間に1回だけ(2〜4階目のどこか)
  const third = floor === restAt ? 'rest' : floor > 2 && rnd() < 0.5 ? 'strong' : base[2], sps = beatQuestMugenShuffle(beatQuestMugenSps(), rnd);
  return { doors: beatQuestMugenShuffle([base[0], base[1], third], rnd).map((id, i) => ({ id, sp: id === 'rest' ? '' : sps[i], pic: beatQuestMugenScene(floor), set: sets[Math.floor(rnd() * sets.length) % sets.length] })) };
};
const beatQuestMugenFoe = (floor, door) => {
  const kind = door.id === 'guard' ? 'guard' : door.id === 'strong' ? 'strong' : 'minion', p = beatQuestMugenPower(floor, kind);
  return { kind: kind === 'guard' ? 'boss' : 'minion', id: `bq_mugen_${kind}`, sp: door.sp, name: beatQuestMonName(door.sp), songId: beatQuestMinionSongOf(door.sp), hp: p.hp, atk: p.atk, lv: floor, speed: beatQuestSpeedOf(door.sp, floor), cutPic: door.pic };
};
// 6ラウンド目から敵の攻撃が上がる(ラウンドが替わった所で1回だけ呼ぶ。39-beat-quest-turn.jsx)
const beatQuestMugenRage = (st) => { if (!st.run || !st.run.mugen || st.round < BEAT_QUEST_MUGEN.rageFrom) return; for (const k of ['atk', 'pow', 'wise']) if (Number.isFinite(st.foe[k])) st.foe[k] = Math.round(st.foe[k] * (1 + BEAT_QUEST_MUGEN.rage)); };
const beatQuestMugenRageNow = (st) => (st && st.run && st.run.mugen && st.round >= BEAT_QUEST_MUGEN.rageFrom ? Math.round(((1 + BEAT_QUEST_MUGEN.rage) ** (st.round - BEAT_QUEST_MUGEN.rageFrom + 1) - 1) * 100) : 0);

// ── 拾った物の入れ物 { arms: [武器], gears: [防具・アクセ], shard, mats: { 素材: 数 }, items: { 道具: 数 } } ──
const beatQuestMugenBag = (raw) => {
  const r = beatQuestArmBox(raw) ? raw : {}, list = (l) => (Array.isArray(l) ? l.filter(beatQuestArmBox).slice(0, 400) : []), nums = (x) => Object.fromEntries(Object.entries(beatQuestArmBox(x) ? x : {}).filter(([k, v]) => /^[\w-]{1,24}$/.test(k) && beatQuestLapNum(v)).map(([k, v]) => [k, beatQuestLapNum(v)]));
  return { arms: list(r.arms), gears: list(r.gears), shard: beatQuestLapNum(r.shard), mats: nums(r.mats), items: nums(r.items) };
};
const beatQuestMugenBagAdd = (a, b) => ({ arms: [...a.arms, ...b.arms], gears: [...a.gears, ...b.gears], shard: a.shard + b.shard, mats: beatQuestMatsAdd(a.mats, b.mats), items: beatQuestMatsAdd(a.items, b.items) });
const beatQuestMugenBagN = (x) => x.arms.length + x.gears.length + x.shard + Object.values(x.mats).reduce((n, v) => n + v, 0) + Object.values(x.items).reduce((n, v) => n + v, 0);
// 半分にする。端数は残し、武器・防具・アクセはレア度の高い方から残す
const beatQuestMugenBagHalf = (x) => {
  const half = (n) => Math.ceil(n / 2), order = Object.keys(BEAT_QUEST_ARM_GROW.rarity), best = (l) => l.map((it, i) => ({ it, i })).sort((a, b) => order.indexOf(b.it.rarity) - order.indexOf(a.it.rarity) || a.i - b.i).slice(0, half(l.length)).map((v) => v.it), nums = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, half(v)]));
  return { arms: best(x.arms), gears: best(x.gears), shard: half(x.shard), mats: nums(x.mats), items: nums(x.items) };
};
// 1階ぶんの落とし物。同じ潜り・同じ階なら、いつも同じ物(閉じてやり直しても、引き直しにならない)
const BEAT_QUEST_MUGEN_HARD = Object.freeze([['kedama', 'silver', 'kagayaki', 'gold'], ['papas', 'emerald', 'gold', 'diamond']]); // 番人が落とす強化素材 [20階まで, 21階から]
const beatQuestMugenLoot = (s, r, floor, door) => {
  const rnd = beatQuestRng((r.seed ^ Math.imul(floor, 0x85ebca6b)) >>> 0), guard = door.id === 'guard', strong = door.id === 'strong', X = strong ? 2 : 1, out = beatQuestMugenBag(null);
  const cleared = ((s.story && s.story.cleared) || []).filter(Number.isFinite), no = Math.min(10, Math.max(1, ...cleared.map((n) => n + 1))), done = Math.floor((cleared.length ? Math.max(...cleared) : 0) / 10);
  const chapter = beatQuestCorridorChapter(floor), cap = beatQuestCorridorTierCap(done), usable = beatQuestArmUsable(beatQuestFieldParty(s.party, s.starter).members), n = guard || strong || door.id === 'arm' ? 1 : rnd() < 0.3 ? 1 : 0;
  for (let i = 0; i < n; i++) { const boss = guard || strong, w = beatQuestFarmArm({ kind: boss ? 'boss' : 'minion', no, chapter, owned: s.arms.items.map((x) => x.form), usable, axe: beatQuestFarmAxeOk(s) }, rnd); out.arms.push({ ...w, tier: beatQuestWeaponTierClamp(w.form, beatQuestWeaponRollTier({ chapter, boss, cap }, rnd)) }); }
  if (typeof beatQuestGcOn === 'function' && beatQuestGcOn()) { const it = beatQuestGcRoll({ kind: guard || strong ? 'boss' : 'minion', no, chapter, rate: guard ? 2 : 0.5 }, `bqa-m${r.seed.toString(36)}-${floor}`, rnd); if (it) out.gears.push(it); }
  out.shard = (guard ? 20 + floor : 4 + Math.floor(floor / 5)) * X;
  const [low, high] = BEAT_QUEST_MAT_SETS[door.set] || ['stone', 'rock'], twice = door.id === 'mats' ? 2 : 1;
  out.mats = beatQuestMatsAdd({}, { [low]: 2 * X * twice, [high]: (guard ? 3 : twice > 1 ? 2 : rnd() < 0.5 ? 1 : 0) * X });
  if (door.id === 'item') { const pool = BEAT_QUEST_ITEMS.filter((x) => x.kind !== 'material'); out.items[pool[Math.floor(rnd() * pool.length) % pool.length].id] = 1; }
  if (guard) { const l = BEAT_QUEST_MUGEN_HARD[floor > 20 ? 1 : 0]; out.items[l[Math.floor(rnd() * l.length) % l.length]] = 1; }
  return out;
};

// ── 保存の形 { v:1, week, best, guard, all, by, sent, run } ──
//   week … best(今週クリアした最深の階)と guard(今週たおした、いちばん深い番人の階)の週 / by … best を出した隊の種族 / sent … 順位へ送れた階 / all … これまでの最深 / run … 潜っている途中(無ければ null)
//   run { seed, week, floor, at:'door'|'fight'|'camp', door, tries, exp, team:[{ k, hp:割合, x, xq }], charm, bag, next, safe, loose, last }
const beatQuestMugenInt = (v, lo, hi, d) => (Number.isSafeInteger(v) && v >= lo && v <= hi ? v : d);
const beatQuestMugenRunOf = (raw) => {
  if (!beatQuestArmBox(raw) || !Number.isSafeInteger(raw.seed) || raw.seed < 0 || !beatQuestMugenInt(raw.floor, 1, 9999, 0) || !['door', 'fight', 'camp'].includes(raw.at)) return null;
  const team = (Array.isArray(raw.team) ? raw.team : []).filter((m) => beatQuestArmBox(m) && typeof m.k === 'string' && Number.isFinite(m.hp)).map((m) => ({ k: m.k, hp: Math.max(0, Math.min(1, m.hp)), ...(Number.isFinite(m.x) && m.x >= 0 ? { x: m.x, xq: Number.isFinite(m.xq) ? m.xq : 0 } : {}), ...(typeof beatQuestJukurenLeft === 'function' ? beatQuestJukurenLeft(m.jc) : {}) }));
  if (!team.length) return null;
  const item = (id, kind) => (typeof id === 'string' && BEAT_QUEST_ITEM_BY_ID[id] && BEAT_QUEST_ITEM_BY_ID[id].kind === kind ? id : '');
  return { seed: raw.seed, week: typeof raw.week === 'string' ? raw.week : '', floor: raw.floor, at: raw.at, door: beatQuestMugenInt(raw.door, 0, 2, 0), tries: beatQuestMugenInt(raw.tries, 0, 99, 0), exp: beatQuestLapNum(raw.exp), team, charm: item(raw.charm, 'charm'), bag: (Array.isArray(raw.bag) ? raw.bag : []).map((id) => item(id, 'rest')).filter(Boolean).slice(0, BEAT_QUEST_ITEM_BAG),
    next: (Array.isArray(raw.next) ? raw.next : []).filter((v) => beatQuestArmBox(v) && item(v.id, 'rest') && typeof v.key === 'string').map((v) => ({ id: v.id, key: v.key })), safe: beatQuestMugenBag(raw.safe), loose: beatQuestMugenBag(raw.loose), last: beatQuestMugenBag(raw.last) };
};
const beatQuestMugenBy = (l) => (Array.isArray(l) ? l : []).filter((x) => typeof x === 'string' && /^[A-Za-z]{2,32}$/.test(x)).slice(0, 3);
const beatQuestNormalizeMugen = (raw, week = beatQuestWeekKey()) => { const r = beatQuestArmBox(raw) ? raw : {}, now = r.week === week; return { week, best: now ? beatQuestLapNum(r.best, 9999) : 0, guard: now ? beatQuestLapNum(r.guard, 9999) : 0, by: now ? beatQuestMugenBy(r.by) : [], sent: now ? beatQuestLapNum(r.sent, 9999) : 0, all: beatQuestLapNum(r.all, 9999), run: beatQuestMugenRunOf(r.run), raw: r }; };
// 読む。壊れた JSON・先の版は使わない(mugenOk が偽の間は書かない)
const beatQuestMugenState = (raw, readOk = true) => { const none = raw === null || raw === undefined, ok = readOk === true && (none || (beatQuestArmBox(raw) && raw.v === 1)); return { mugenOk: ok, mugen: beatQuestNormalizeMugen(ok ? raw : null) }; };
const beatQuestMugenForSave = (m) => ({ ...m.raw, v: 1, week: m.week, best: m.best, guard: m.guard, by: m.by, sent: m.sent, all: m.all, run: m.run });
const beatQuestMugenNow = (s) => { const m = s && s.mugen; return !m ? beatQuestNormalizeMugen(null) : m.week === beatQuestWeekKey() ? m : { ...m, week: beatQuestWeekKey(), best: 0, guard: 0, by: [], sent: 0 }; };
// 階をクリアした後の記録。週をまたいだ続きは、今週の最深と始める階には数えない(これまでの最深には数える)
const beatQuestMugenReach = (m, r, floor, s) => { const now = r.week === m.week; return { ...m, all: Math.max(m.all, floor), ...(now ? { ...(floor > m.best ? { best: floor, by: beatQuestMugenBy(beatQuestFieldParty(s.party, s.starter).members.map((x) => x.sp)) } : {}), guard: beatQuestMugenIsGuard(floor) ? Math.max(m.guard, floor) : m.guard } : {}) }; };
// 始められる階: 地下1階と、今週たおした番人の次の階
const beatQuestMugenStarts = (m) => (m.guard ? [1, m.guard + 1] : [1]);

// ── 潜る ── どれも (状態) → 書き換える物(できない時は null)
const beatQuestMugenReady = (s) => beatQuestMugenOn() && !!s.mugenOk && !!s.armOk && !!s.farmOk && !!s.party;
const beatQuestMugenTeam = (party, members, st) => members.map((m, i) => ({ k: beatQuestMemberKey(party.members[i] || m), hp: m.hpMax > 0 ? Math.max(m.hp > 0 ? 0.001 : 0, Math.round(m.hp / m.hpMax * 1000) / 1000) : 0, ...beatQuestExCarry(m), ...(st.jk ? beatQuestJukurenLeft(beatQuestJukurenCarry(st, i)) : {}) })); // jc … 武器の熟練の、次の戦いへ残る物
const beatQuestMugenStart = (s, from, seed) => {
  const m = beatQuestMugenNow(s); if (!beatQuestMugenReady(s) || s.battle || m.run || !beatQuestMugenStarts(m).includes(from)) return null;
  const party = beatQuestFieldParty(s.party, s.starter), set = beatQuestItemSetOf(s), none = beatQuestMugenBag(null);
  const run = { seed, week: m.week, floor: from, at: 'door', door: 0, tries: 0, exp: 0, team: party.members.map((x) => ({ k: beatQuestMemberKey(x), hp: 1 })), charm: set.charm, bag: set.bag.filter(Boolean), next: [], safe: none, loose: none, last: none };
  return { mugen: { ...m, run }, battle: beatQuestMugenHold(s, run), mugenOut: null };
};
// その階の戦いを組み立てる。ライフは前の階の割合に heal を足した所から。隊を入れ替えていたら、いちばん減っていた割合で始める
const beatQuestMugenMake = (s, r, door, heal) => {
  const party = beatQuestFieldParty(s.party, s.starter), foe = beatQuestMugenFoe(r.floor, door), equip = beatQuestEquipOf(s, true), by = new Map(r.team.map((x) => [x.k, x])), low = Math.min(...r.team.map((x) => x.hp));
  const team = party.members.map((x) => by.get(beatQuestMemberKey(x)) || { hp: low }), of = { party, boss: foe, tier: 2, equip, progression: true, ch: 1 }, full = beatQuestTurnStart(of).members;
  const b = beatQuestTurnStart({ ...of, carry: team.map((x, i) => ({ hp: Math.min(full[i].hpMax, Math.round(full[i].hpMax * Math.min(1, x.hp + heal))), ...(Number.isFinite(x.x) ? { x: x.x, xq: x.xq } : {}), ...(x.jc ? { jk: x.jc } : {}) })) });
  b.run = { step: 0, foes: [foe], exp: 0, bossDealt: 0, ended: false, gained: 0, seed: (r.seed ^ Math.imul(r.floor, 0x9e3779b1)) >>> 0, train: 'mugen', trainLv: r.floor, ch: 1, mugen: r.floor, mugenSeed: r.seed, pic: door.pic, expK: BEAT_QUEST_MUGEN.exp[door.id] || BEAT_QUEST_MUGEN.exp.minion, itemNext: r.next, itemCharm: r.charm, itemBag: r.bag };
  return b;
};
// 階の間で隊を見せる形(勝って終えた戦いの形)。合間の道具は、この形のまま物語と同じ窓で使う
const beatQuestMugenHold = (s, r) => {
  const F = beatQuestMugenFloor(r.seed, r.floor, r.week), door = F.guard || F.doors.find((d) => d.sp) || F.doors[0], b = beatQuestMugenMake(s, r, door, 0);
  return { ...b, foe: { ...b.foe, hp: 0 }, over: 'win', queue: [], log: [], run: { ...b.run, ended: true, settled: 0, drop: [], hold: true } };
};
const beatQuestMugenDoorOf = (r) => { const F = beatQuestMugenFloor(r.seed, r.floor, r.week); return F.guard || F.doors[r.door] || F.doors[0]; };
// 扉に入る。ひと休みは戦わずに次の階へ
const beatQuestMugenEnter = (s, at = 0) => {
  const m = beatQuestMugenNow(s), r = m.run; if (!beatQuestMugenReady(s) || !r || r.at !== 'door' || (s.battle && !s.battle.over)) return null;
  const door = beatQuestMugenDoorOf({ ...r, door: at });
  if (door.id === 'rest') { const run = { ...r, floor: r.floor + 1, last: beatQuestMugenBag(null), team: r.team.map((x) => ({ ...x, hp: Math.min(1, x.hp + BEAT_QUEST_MUGEN.rest) })) }; return { mugen: { ...beatQuestMugenReach(m, r, r.floor, s), run }, battle: beatQuestMugenHold(s, run) }; }
  const run = { ...r, at: 'fight', door: at, tries: 1 }; return { mugen: { ...m, run }, battle: beatQuestItemBegin(beatQuestMugenMake(s, run, door, BEAT_QUEST_MUGEN.heal), r.charm, false, r.bag), last: null, mugenOut: null };
};
// 中断した所から。戦いの途中で閉じていた時は、その階の戦いを始めからもう1回。それも閉じていたら、倒れたのと同じ
const beatQuestMugenBack = (s) => {
  const m = beatQuestMugenNow(s), r = m.run; if (!beatQuestMugenReady(s) || !r || s.battle) return null;
  if (r.at !== 'fight') return { battle: beatQuestMugenHold(s, r), mugenOut: null };
  if (r.tries >= BEAT_QUEST_MUGEN.tries) return beatQuestMugenLeave(s, false);
  const run = { ...r, tries: r.tries + 1 }; return { mugen: { ...m, run }, battle: beatQuestItemBegin(beatQuestMugenMake(s, run, beatQuestMugenDoorOf(run), BEAT_QUEST_MUGEN.heal), r.charm, false, r.bag), last: null, mugenOut: null };
};
const beatQuestMugenDown = (s) => { const m = beatQuestMugenNow(s), r = m.run; if (!beatQuestMugenReady(s) || !r || r.at !== 'camp') return null; const run = { ...r, floor: r.floor + 1, at: 'door', tries: 0, last: beatQuestMugenBag(null) }; return { mugen: { ...m, run }, battle: beatQuestMugenHold(s, run) }; };
// 帰る。番人をたおした所(camp)からは全部、ほかは safe 全部と loose の半分を、1回の保存で持ち物へ入れる
const beatQuestMugenLeave = (s, won, farm0 = s.farm) => {
  const m = beatQuestMugenNow(s), r = m.run; if (!beatQuestMugenReady(s) || !r) return null;
  const all = won && r.at === 'camp', kept = beatQuestMugenBagAdd(r.safe, all ? r.loose : beatQuestMugenBagHalf(r.loose)), put = beatQuestFarmPut(s, farm0, kept.arms);
  let farm = { ...farm0, shard: beatQuestMatNum(farm0.shard + kept.shard + put.melt), owed: put.owed, mats: beatQuestMatsAdd(farm0.mats, kept.mats) }, gear = null, gears = [];
  if (kept.gears.length && typeof beatQuestGcPut === 'function') { const g = beatQuestGcPut(s, farm, kept.gears, typeof beatQuestGcReady !== 'function' || beatQuestGcReady()); if (g) { farm = g.farm; gear = g.gear || null; gears = g.got; } }
  const cleared = r.at === 'camp' ? r.floor : r.floor - 1;
  return { farm, items: beatQuestNormalizeItems(beatQuestMatsAdd(s.items || {}, kept.items)), ...(put.arms ? { arms: put.arms } : {}), ...(gear ? { gear } : {}), mugen: { ...m, run: null }, battle: null,
    mugenOut: { home: all, floor: cleared, at: r.floor, best: m.best, exp: r.exp, lost: !all && beatQuestMugenBagN(r.loose) > 0, got: { arms: put.got, gears, shard: kept.shard + put.melt, mats: kept.mats, items: kept.items } } };
};
// 戦いの1手ごとの更新(beatQuestTurnResolve から)。戦いが終わった時だけ、経験値と記録を一緒に書く
const beatQuestMugenResolve = (s, battle) => {
  const base = beatQuestTurnResolveBase(s, battle), run = battle.run, m = beatQuestMugenNow(s), r = m.run; if (!battle.over || !run.ended || !beatQuestMugenReady(s) || !r || r.at !== 'fight' || r.seed !== run.mugenSeed || r.floor !== run.mugen) return base;
  const shared = beatQuestSharedOf(run.exp), farm = { ...s.farm, exp: beatQuestLapNum(s.farm.exp + shared) }, exp = r.exp + run.exp;
  if (battle.over !== 'win') { const out = beatQuestMugenLeave({ ...s, mugen: { ...m, run: { ...r, exp } } }, false, farm); return { ...base, ...out, battle: { ...battle, run: { ...run, farmExp: shared } } }; }
  const door = beatQuestMugenDoorOf(r), loot = beatQuestMugenLoot(s, r, r.floor, door), guard = door.id === 'guard', after = (BEAT_QUEST_ITEM_BY_ID[r.charm] || { effect: {} }).effect.after, members = after ? battle.members.map((x) => beatQuestItemHeal(x, after)) : battle.members, loose = beatQuestMugenBagAdd(r.loose, loot), none = beatQuestMugenBag(null);
  const next = { ...r, exp, tries: 0, next: [], team: beatQuestMugenTeam(beatQuestFieldParty(s.party, s.starter), members, battle), last: loot, ...(guard ? { at: 'camp', safe: beatQuestMugenBagAdd(r.safe, loose), loose: none } : { at: 'door', floor: r.floor + 1, loose }) };
  // 番人の石(週1つ)。20階より深い番人をたおした時。持っている石と週の数え方は、今までのまま
  const stone = guard && r.floor >= BEAT_QUEST_AWAKE_WEEKLY.keeperDepth && r.week === m.week && beatQuestAwakeMatsOn() ? beatQuestAwakeGrant(s.mats, s.weekly, m.week, 'keeper') : null;
  return { ...base, farm, ...(stone ? { weekly: stone.weekly, ...(stone.got ? { mats: stone.mats } : {}) } : {}), mugen: { ...beatQuestMugenReach(m, r, r.floor, s), run: next }, battle: { ...battle, members, run: { ...run, farmExp: shared, itemNext: [], ...(stone && stone.got ? { keeper: true } : {}) } } };
};
// 合間に道具を使った後の隊を、潜っている記録にも写す(39-beat-quest-items.jsx の beatQuestItemSpend から)
const beatQuestMugenKeep = (s, b) => { const m = beatQuestMugenNow(s), r = m.run; return r && b.run.mugen ? { mugen: { ...m, run: { ...r, team: beatQuestMugenTeam(beatQuestFieldParty(s.party, s.starter), b.members, b), bag: b.run.itemBag || [], next: b.run.itemNext || [] } } } : {}; };
