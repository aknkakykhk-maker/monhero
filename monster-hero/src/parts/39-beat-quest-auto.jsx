// ── ビートクエスト: 周回の計算(社長 12/24・台帳 r1223-341〜395。設計 docs/progress/beat-quest-farm-2026-12-24/FARM.md) ──
// クエストバトル(連勝・ボスまでの進み)・オート・素材・作る・修行チケット・共通経験値。数字はこの下の表だけから読む。
// ここは計算と保存の形だけ(画面・読み書きは持たない)。保存は mh_beat_quest_farm_v1 に項目を足す(39-beat-quest-farm.jsx)
const BEAT_QUEST_LAP = Object.freeze({
  need: 15, play: 5, auto: 3,                       // ボスが出るまでの進み。演奏した勝ち +5(3勝)・オートだけの勝ち +3(5勝)
  streakUp: 0.1, streakMax: 0.5,                    // 連勝ボーナス: 2勝目から +10% ずつ、6勝目で +50% が上限
  exp: 0.25, unit: 13, weight: Object.freeze({ minion: 1, boss: 10 }), // 1周(手下3+ボス = 13)で、初めてのクリアの 1/4
  share: 1,                                         // 戦いの経験値とは別に、1体分と同じ量が共通経験値にたまる(r1223-406)
  autoLoot: 1,                                      // 1回も演奏しなかった勝ちで、もらえる物と経験値の倍率(1 = 減らさない・r1223-373)
  autoRate: 0.5,                                    // オートの技の成績の扱い
});
// 周回で落ちる物。rate … 武器の割合 / mat … 手下の素材・loot … ボスの素材(1つ落ちる割合か数) / ticket … 修行チケット
const BEAT_QUEST_LAP_DROP = Object.freeze({
  minion: Object.freeze({ rate: 0.12, shard: 2, mat: 0.5, loot: 0, ticket: 0 }),
  boss: Object.freeze({ rate: 0.5, shard: 8, mat: 0, loot: 1, ticket: 0.05 }),
});
const BEAT_QUEST_TRAIN_MATS = Object.freeze({ mat: 3, loot: 2 }); // 修行の場は1回で素材5つ
const BEAT_QUEST_RUSH_RATE = 0.5;                   // ビートラッシュは、1体から落ちる量が半分
const BEAT_QUEST_TICKET_EPS = Object.freeze([3, 6, 9]); // 初めて終えた時に、修行チケットを1枚もらえる話
const BEAT_QUEST_TICKET_MAX = 999;
// 素材。場所ごとに手下とボスの1つずつ。大岩の鼓石は第10話のボスだけ
const BEAT_QUEST_MATS = Object.freeze({ grass: '鈴なり草', note: '食べかけの音符', straw: '麦わらの弦', vane: '風車の羽根', stone: 'ひびき石', skin: '割れた太鼓の皮', rock: '大岩の鼓石' });
const BEAT_QUEST_MAT_SETS = Object.freeze({ gate: Object.freeze(['grass', 'note']), windmill: Object.freeze(['straw', 'vane']), wheat: Object.freeze(['straw', 'vane']), cave: Object.freeze(['stone', 'skin']) });
const BEAT_QUEST_CRAFT_OPEN = Object.freeze({ craft: 5, legend: 10 }); // 作るのは第5話の後・伝説は第10話の後
const BEAT_QUEST_CRAFT_COST = Object.freeze({
  N: Object.freeze({ mat: 6, loot: 0, rock: 0, shard: 10 }), U: Object.freeze({ mat: 12, loot: 4, rock: 0, shard: 30 }),
  R: Object.freeze({ mat: 24, loot: 12, rock: 0, shard: 80 }), L: Object.freeze({ mat: 60, loot: 40, rock: 5, shard: 200 }),
});
const BEAT_QUEST_FUSE_LOOT = 3; // 重ねる武器が無い時は、その武器のボスの素材3つが1本の代わり

// ── 保存の形: 足す項目だけ。壊れた値は 0・空にして読み、知らない素材は消さずに残す ──
const beatQuestLapNum = (v, max = 1e9) => (Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
const beatQuestLapState = (raw) => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, box = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const nums = (x, max) => Object.fromEntries(Object.entries(box(x)).filter(([k, v]) => /^[\w-]{1,24}$/.test(k) && beatQuestLapNum(v, max)).map(([k, v]) => [k, beatQuestLapNum(v, max)]));
  const ep = beatQuestLapNum(box(r.streak).no, 999), n = beatQuestLapNum(box(r.streak).n, 9999);
  return { mats: nums(r.mats), ticket: beatQuestLapNum(r.ticket, BEAT_QUEST_TICKET_MAX), ticketGot: Array.isArray(r.ticketGot) ? [...new Set(r.ticketGot.filter((x) => Number.isInteger(x) && x > 0 && x < 1000))] : [],
    streak: ep && n ? { no: ep, n } : { no: 0, n: 0 }, aura: nums(r.aura, BEAT_QUEST_LAP.need), exp: beatQuestLapNum(r.exp), rushBest: nums(r.rushBest, 9999), rushLast: Number.isSafeInteger(r.rushLast) && r.rushLast > 0 ? r.rushLast : 0 };
};
const BEAT_QUEST_LAP_KEYS = Object.freeze(['mats', 'ticket', 'ticketGot', 'streak', 'aura', 'exp', 'rushBest', 'rushLast']);

// ── 連勝とボスまでの進み ──
const beatQuestLapStreak = (farm, no) => (farm && farm.streak && farm.streak.no === no ? farm.streak.n : 0);
// 連勝 n の時にかかる倍率。n … この勝ちを入れた数(1勝目は1倍)
const beatQuestLapMul = (n) => 1 + Math.min(BEAT_QUEST_LAP.streakMax, Math.max(0, n - 1) * BEAT_QUEST_LAP.streakUp);
const beatQuestLapAura = (farm, no) => Math.min(BEAT_QUEST_LAP.need, (farm && farm.aura && farm.aura[no]) || 0);
const beatQuestLapBossReady = (farm, no) => beatQuestLapAura(farm, no) >= BEAT_QUEST_LAP.need;
// 「ボスまで あと◯勝」。auto … ずっとオートの間は、オートの勝ちで数える
const beatQuestLapLeft = (farm, no, auto = false) => Math.ceil((BEAT_QUEST_LAP.need - beatQuestLapAura(farm, no)) / (auto ? BEAT_QUEST_LAP.auto : BEAT_QUEST_LAP.play));
// 勝ち負けの後の連勝と進み。played … 1回でも演奏した戦いか。オートだけの勝ちは、連勝が途切れないが増えもしない
const beatQuestLapStep = (farm, { no, kind, won, played }) => {
  if (!won) return { ...farm, streak: { no: 0, n: 0 } };
  const n = beatQuestLapStreak(farm, no), aura = { ...farm.aura };
  if (kind === 'boss') delete aura[no]; else aura[no] = Math.min(BEAT_QUEST_LAP.need, beatQuestLapAura(farm, no) + (played ? BEAT_QUEST_LAP.play : BEAT_QUEST_LAP.auto));
  return { ...farm, aura, streak: { no, n: played ? n + 1 : Math.max(1, n) } };
};
// 端数は、その割合で1つ増える(平均が合う)
const beatQuestLapRound = (v, rnd) => { const n = Math.floor(v + 1e-9), rest = v - n; return n + (rest > 1e-9 && rnd() < rest ? 1 : 0); };
// その話・その場所の素材 [手下, ボス]。第10話は手下がひびき石・ボスが大岩の鼓石。第2章からは、まだ素材を決めていないので無し
const beatQuestMatsOf = (spot, no) => { if (!spot && no === 10) return ['stone', 'rock']; const k = spot ? BEAT_QUEST_FARM_SPOTS[spot] : BEAT_QUEST_FARM_EPS[no]; return k ? BEAT_QUEST_MAT_SETS[k] : null; };
const beatQuestMatsAdd = (mats, more, sign = 1) => { const out = { ...mats }; for (const [k, v] of Object.entries(more || {})) { const n = beatQuestLapNum((out[k] || 0) + sign * v); if (n) out[k] = n; else delete out[k]; } return out; };
const beatQuestMatsRoll = (spot, no, mat, loot, rnd) => {
  const ids = beatQuestMatsOf(spot, no), out = {}; if (!ids) return out;
  const a = beatQuestLapRound(mat, rnd), b = beatQuestLapRound(loot, rnd); if (a) out[ids[0]] = a; if (b) out[ids[1]] = (out[ids[1]] || 0) + b; return out;
};
// 周回の1体ぶん。mul … 連勝の倍率(ビートラッシュは半分)
const beatQuestLapRoll = ({ kind, no, chapter = 1, owned = [], mul = 1 }, rnd = Math.random) => {
  const K = kind === 'boss' ? 'boss' : 'minion', D = BEAT_QUEST_LAP_DROP[K], arms = [];
  if (rnd() < Math.min(1, D.rate * mul)) arms.push(beatQuestFarmArm({ kind: K, no, chapter, owned }, rnd));
  return { arms, shard: beatQuestLapRound(D.shard * mul, rnd), mats: beatQuestMatsRoll('', no, D.mat * mul, D.loot * mul, rnd), ticket: D.ticket && rnd() < D.ticket * mul ? 1 : 0 };
};
// 周回の経験値。fade … 話より強すぎる時の減り(beatQuestExpFade)
const beatQuestLapExp = ({ kind, no, rate, fade = 1, mul = 1 }) => Math.max(1, Math.round(beatQuestAdventureBaseExp(no) * BEAT_QUEST_LAP.exp * (BEAT_QUEST_LAP.weight[kind] || 1) / BEAT_QUEST_LAP.unit
  * Math.max(BEAT_QUEST_EXP.rateMin, Math.min(BEAT_QUEST_EXP.rateMax, Number(rate) || 0)) / BEAT_QUEST_EXP.rateRef * fade * mul));
const beatQuestSharedOf = (exp) => Math.round(beatQuestLapNum(exp) * BEAT_QUEST_LAP.share);

// ── 修行チケット ── 初めて終えた話の分は、渡した印(ticketGot)で1回だけ
const beatQuestTicketGift = (farm, cleared) => {
  const due = BEAT_QUEST_TICKET_EPS.filter((no) => Array.isArray(cleared) && cleared.includes(no) && !farm.ticketGot.includes(no));
  return due.length ? { ...farm, ticket: Math.min(BEAT_QUEST_TICKET_MAX, farm.ticket + due.length), ticketGot: [...farm.ticketGot, ...due] } : farm;
};
// 修行の出発。1日の回数が先・無くなったらチケット。{ trainDaily } か { farm } を返す。どちらも無ければ null
const beatQuestTrainPay = (daily, farm, now = Date.now()) => {
  if (daily && daily.unreadable === true) return null; // 1日の記録が読めない時は、チケットも減らさない
  const next = beatQuestTrainDailySpend(daily, now); if (next) return { trainDaily: next };
  return farm.ticket > 0 ? { farm: { ...farm, ticket: farm.ticket - 1 } } : null;
};

// ── だれがどの武器を持てるか(r1223-422) ── 表 BEAT_QUEST_ARM_CAN は { 種族: [持てる form の並び] }。載っていない種族は全部持てる
const BEAT_QUEST_ARM_CAN = Object.freeze({});
const beatQuestArmCan = (sp, form) => !Object.hasOwn(BEAT_QUEST_ARM_CAN, sp) || BEAT_QUEST_ARM_CAN[sp].includes(form);

// ── 作る ──
// 素材が落ちる話のうち、終えたいちばん後ろの話(「行く」の行き先)。無ければ 0
const beatQuestMatEpisode = (mat, story) => { const cleared = (story && story.cleared) || []; for (let no = 10; no >= 1; no--) if (cleared.includes(no) && (beatQuestMatsOf('', no) || []).includes(mat)) return no; return 0; };
const beatQuestFormSet = (form) => Object.keys(BEAT_QUEST_FARM_SETS).find((k) => BEAT_QUEST_FARM_SETS[k].includes(form)) || '';
const beatQuestCraftOpen = (story, rarity = 'N') => !!(story && Array.isArray(story.cleared) && story.cleared.includes(BEAT_QUEST_CRAFT_OPEN.craft) && (rarity !== 'L' || story.cleared.includes(BEAT_QUEST_CRAFT_OPEN.legend)));
// 要る物の並び [{ id, need, have }]。id … 素材の名前か 'shard'
const beatQuestCraftNeeds = (s, form, rarity) => {
  const c = BEAT_QUEST_CRAFT_COST[rarity], ids = BEAT_QUEST_MAT_SETS[beatQuestFormSet(form)]; if (!c || !ids) return null;
  return [[ids[0], c.mat], [ids[1], c.loot], ['rock', c.rock], ['shard', c.shard]].filter(([, n]) => n > 0).map(([id, need]) => ({ id, need, have: id === 'shard' ? beatQuestShardTotal(s) : s.farm.mats[id] || 0 }));
};
// 1本作る。{ arms, farm, mats } か、できない時 null(素材が足りない・持ち物がいっぱい・記録が読めない)
const beatQuestCraft = (s, form, rarity, uid) => {
  if (!s.armOk || !s.farmOk || s.arms.items.length >= BEAT_QUEST_WEAPON_BAG_MAX) return null;
  const needs = beatQuestCraftNeeds(s, form, rarity); if (!needs || needs.some((n) => n.have < n.need)) return null;
  const left = beatQuestMatsAdd(s.farm.mats, Object.fromEntries(needs.filter((n) => n.id !== 'shard').map((n) => [n.id, n.need])), -1), cost = BEAT_QUEST_CRAFT_COST[rarity].shard, use = Math.min(s.farm.shard, cost);
  const w = { uid, form, rarity, tier: 1, plus: 0, dup: 0, ...(rarity === 'L' ? { lock: true } : {}), isNew: true };
  return { arms: { ...s.arms, items: [...s.arms.items, w] }, farm: { ...s.farm, mats: left, shard: s.farm.shard - use }, ...(cost > use ? { mats: { ...s.mats, shard: s.mats.shard - (cost - use) } } : {}) };
};
// 素材で重ねる(同じ種類の武器が無い時)。{ arms, farm } か null
const beatQuestFuseByLoot = (s, uid) => {
  const w = s.armOk && s.farmOk ? s.arms.items.find((x) => x.uid === uid) : null, ids = w && BEAT_QUEST_MAT_SETS[beatQuestFormSet(w.form)];
  if (!ids || w.dup >= BEAT_QUEST_ARM_GROW.dupMax || (s.farm.mats[ids[1]] || 0) < BEAT_QUEST_FUSE_LOOT) return null;
  return { arms: { ...s.arms, items: s.arms.items.map((x) => (x === w ? { ...w, dup: w.dup + 1 } : x)) }, farm: { ...s.farm, mats: beatQuestMatsAdd(s.farm.mats, { [ids[1]]: BEAT_QUEST_FUSE_LOOT }, -1) } };
};

// ── 共通経験値 ── 隊でいちばん高い Lv まで・戻せない
const beatQuestExpAtLv = (lv) => { let n = 0; for (let l = 1; l < lv; l++) n += beatQuestExpToNext(l); return n; };
const beatQuestSharedPlan = (party, farm, key, field = party.members) => {
  const m = party.members.find((x) => beatQuestMemberKey(x) === key); if (!m) return null;
  const lv = beatQuestLevelOf(m.exp).lv, top = Math.max(...field.map((x) => beatQuestLevelOf(x.exp).lv)); let max = lv;
  while (max < top && beatQuestExpAtLv(max + 1) - m.exp <= farm.exp) max++;
  return { lv, top, max, costTo: (to) => Math.max(0, beatQuestExpAtLv(to) - m.exp) };
};
const beatQuestSharedGive = (party, farm, key, to, field = party.members) => {
  const p = beatQuestSharedPlan(party, farm, key, field); if (!p || !Number.isInteger(to) || to <= p.lv || to > p.max) return null;
  const cost = p.costTo(to), members = party.members.map((m) => (beatQuestMemberKey(m) === key ? { ...m, exp: m.exp + cost } : m)), m = members.find((x) => beatQuestMemberKey(x) === key);
  return { party: { ...party, members, bank: { ...party.bank, [key]: m.exp } }, farm: { ...farm, exp: farm.exp - cost }, cost };
};

// ── オート ── 弱った子がいれば守りと回復、あとは強い技に寄せたくじ。撃てる技が無ければガッツをためる。EX は撃たない
const BEAT_QUEST_AUTO_HELP = Object.freeze(['bell', 'flute', 'fan', 'tome']);
const beatQuestAutoPick = (st, i, rnd = Math.random) => {
  const m = st.members[i], list = m.techs.map((id) => ({ id, t: id && beatQuestTechById(m.sp, id, m) })).filter((x) => x.t && beatQuestTechCost(x.t) <= m.guts); if (!list.length) return BEAT_QUEST_REST_ID;
  const help = list.filter((x) => BEAT_QUEST_AUTO_HELP.includes(x.t.form));
  if (help.length && st.members.some((x) => x.hp > 0 && x.hp / x.hpMax < 0.55) && rnd() < 0.75) return help[Math.floor(rnd() * help.length)].id;
  const hit = list.filter((x) => !help.includes(x) || rnd() < 0.3), l = (hit.length ? hit : list).sort((a, b) => (b.t.pow || 0) - (a.t.pow || 0));
  return l[Math.floor(rnd() * rnd() * l.length)].id;
};
// オートで1手。味方の番は成績50%の扱い・敵の番は防がない。techId … 自分で選んだ技(無ければ自動)
const beatQuestAutoTurn = (st, techId = '', rnd = Math.random) => {
  const now = beatQuestTurnNow(st); if (!now) return st;
  if (now.who === 'foe') return beatQuestTurnApply(st, 0, null);
  const id = techId || beatQuestAutoPick(st, now.i, rnd);
  return beatQuestTurnApply(st, id === BEAT_QUEST_REST_ID ? 0 : { rate: BEAT_QUEST_LAP.autoRate, crit: false }, id);
};

// ── クエストバトルの1戦 ── run.lap … 周回の戦いの印(物語の1話ではなく、1戦ずつ受け取る)。物語の番号(run.story)は強さと経験値の物差しに使う
const beatQuestLapStart = ({ party, equip, boss, no, ch = 1, seed, tier = 2, farm, carry = null, step = 0 }) => {
  const plan = beatQuestRunPlan({ party, boss, seed }), foe = beatQuestLapBossReady(farm, no) ? plan[plan.length - 1] : plan[0];
  const battle = beatQuestTurnStart({ party, boss: foe, tier, carry, equip, progression: true });
  battle.run = { lap: true, story: no, ch, step, foes: [foe], exp: 0, bossDealt: 0, ended: false, gained: 0, seed: seed >>> 0, drop: [], dropTaken: '', firstClear: false };
  return battle;
};
const beatQuestLapSettle = (st) => ({ ...st, run: { ...st.run, settled: st.run.step, gained: 0, drop: [], dropTaken: '', ended: false } }); // 負けた時も戦いの板で見せる(物語の結果の画面へは行かない)
// 1戦の決着: 経験値・共通経験値・落ちた物・連勝・ボスまでの進みを、1回の更新にまとめる。同じ戦いを2回は受け取らない(run.lapDone)
const beatQuestLapResolve = (s, battle, uidOf) => {
  const run = battle.run; if (!battle.over || run.lapDone || run.settled !== run.step) return { battle };
  const won = battle.over === 'win', no = run.story, kind = battle.foe.kind === 'boss' ? 'boss' : 'minion', played = run.hand === true;
  if (!won) return { battle: { ...battle, run: { ...run, lapDone: true } }, ...(s.farmOk ? { farm: beatQuestLapStep(s.farm, { no, kind, won, played }) } : {}), last: { won, dealt: battle.dealt, newBest: false, exp: 0, lap: no } };
  const farm = s.farmOk ? beatQuestLapStep(s.farm, { no, kind, won, played }) : s.farm, streak = beatQuestLapStreak(farm, no), mul = beatQuestLapMul(streak) * (played ? 1 : BEAT_QUEST_LAP.autoLoot), rnd = beatQuestRng((run.seed ^ 2654435761) >>> 0);
  const hits = battle.log.filter((x) => (x.k === 'ally' || (x.k === 'heal' && x.onAttack)) && Number.isFinite(x.rate)), rate = hits.length ? hits.reduce((n, x) => n + x.rate, 0) / hits.length / 100 : 0;
  const exp = beatQuestLapExp({ kind, no, rate, fade: beatQuestExpFade(battle, no), mul }), shared = s.farmOk ? beatQuestSharedOf(exp) : 0;
  const field = new Set(beatQuestFieldParty(s.party, s.starter).members.map(beatQuestMemberKey));
  const members = s.party.members.map((m) => (field.has(beatQuestMemberKey(m)) ? { ...m, exp: m.exp + exp } : m)), bank = { ...s.party.bank }; members.forEach((m) => { bank[beatQuestMemberKey(m)] = m.exp; });
  const roll = beatQuestLapRoll({ kind, no, chapter: Math.min(run.ch || 1, Math.ceil(no / 10)), owned: s.arms.items.map((w) => w.form), mul }, rnd), put = beatQuestFarmPut(s, farm, roll.arms, uidOf);
  return { battle: { ...battle, run: { ...run, lapDone: true, gained: exp, farmGot: put.got, farmShard: s.farmOk ? roll.shard + put.melt : 0, farmMats: s.farmOk ? roll.mats : {}, farmTicket: s.farmOk ? roll.ticket : 0, farmExp: shared, ...(s.farmOk ? {} : { farmBad: true }) } },
    party: { ...s.party, members, bank }, ...(put.arms ? { arms: put.arms } : {}),
    ...(s.farmOk ? { farm: { ...farm, shard: beatQuestMatNum(farm.shard + roll.shard + put.melt), owed: put.owed, mats: beatQuestMatsAdd(farm.mats, roll.mats), ticket: Math.min(BEAT_QUEST_TICKET_MAX, farm.ticket + roll.ticket), exp: beatQuestLapNum(farm.exp + shared) } } : {}),
    last: { won, dealt: battle.dealt, newBest: false, exp, lap: no } };
};
// 勝った後の次の1戦。ライフ・ゲージは物語の戦いの合間と同じだけ戻して持ち越す
const beatQuestLapNext = (st, { party, equip, boss, farm, seed }) => {
  if (!st || !st.run || !st.run.lap || st.over !== 'win' || !st.run.lapDone) return st;
  const carry = st.members.map((m) => ({ hp: Math.min(m.hpMax, m.hp + Math.round(m.hpMax * BEAT_QUEST_RUN_HEAL)), ...(st.armed ? { ab: beatQuestArmCarry(m), ...beatQuestExCarry(m) } : {}) }));
  return beatQuestLapStart({ party, equip, boss, no: st.run.story, ch: st.run.ch, seed, tier: st.tier, farm, carry, step: st.run.step + 1 });
};

// ── ビートラッシュの受け取り ── kills … 倒した順の種類('minion' / 'boss')。同じ seed は2回受け取らない。経験値は隊の全員へ
const beatQuestRushLoot = (s, { no, kills, rate, seed, chapter = 1, fade = 1, loot = BEAT_QUEST_RUSH_RATE }, uidOf) => {
  const id = seed >>> 0; if (!s.farmOk || !id || s.farm.rushLast === id || !Array.isArray(kills)) return null;
  const rnd = beatQuestRng((id ^ 1597334677) >>> 0), owned = s.arms.items.map((w) => w.form), arms = []; let shard = 0, ticket = 0, exp = 0, mats = {};
  for (const k of kills.slice(0, 200)) { const kind = k === 'boss' ? 'boss' : 'minion', r = beatQuestLapRoll({ kind, no, chapter, owned: [...owned, ...arms.map((x) => x.form)], mul: loot }, rnd); arms.push(...r.arms); shard += r.shard; ticket += r.ticket; mats = beatQuestMatsAdd(mats, r.mats); exp += beatQuestLapExp({ kind, no, rate, fade, mul: loot }); }
  const put = beatQuestFarmPut(s, s.farm, arms, uidOf), shared = beatQuestSharedOf(exp), was = s.farm.rushBest[no] || 0, best = kills.length > was, field = new Set(beatQuestFieldParty(s.party, s.starter).members.map(beatQuestMemberKey));
  const members = s.party.members.map((m) => (field.has(beatQuestMemberKey(m)) ? { ...m, exp: m.exp + exp } : m)), bank = { ...s.party.bank }; members.forEach((m) => { bank[beatQuestMemberKey(m)] = m.exp; });
  return { patch: { party: { ...s.party, members, bank }, ...(put.arms ? { arms: put.arms } : {}), farm: { ...s.farm, shard: beatQuestMatNum(s.farm.shard + shard + put.melt), owed: put.owed, mats: beatQuestMatsAdd(s.farm.mats, mats), ticket: Math.min(BEAT_QUEST_TICKET_MAX, s.farm.ticket + ticket), exp: beatQuestLapNum(s.farm.exp + shared), rushLast: id, rushBest: best ? { ...s.farm.rushBest, [no]: kills.length } : s.farm.rushBest } },
    out: { got: put.got, shard: shard + put.melt, mats, exp, common: shared, fade, ticket, best } };
};
