// ── ビートクエスト: 周回の計算(社長 12/24・台帳 r1223-341〜395。設計 docs/progress/beat-quest-farm-2026-12-24/FARM.md) ──
// クエストバトル(手下3戦とボス・今日の勝利)・オート・素材・作る・修行チケット・共有経験値。数字はこの下の表だけから読む。
// ここは計算と保存の形だけ(画面・読み書きは持たない)。保存は mh_beat_quest_open_farm_v1 に項目を足す(39-beat-quest-farm.jsx)
const BEAT_QUEST_LAP = Object.freeze({
  minions: 3,                                       // 1回は、手下3戦とボスの4戦(r1223-437)。演奏でもオートでも同じ
  dayUp: 0.02, dayMax: 0.5,                         // 今日の勝利の上乗せ: 2勝目から +2% ずつ、26勝目で +50% が上限(r1223-969)
  exp: 0.25, unit: 13, weight: Object.freeze({ minion: 1, boss: 10 }), // 1周(手下3+ボス = 13)で、初めてのクリアの 1/4
  share: 1,                                         // 戦いの経験値とは別に、1体分と同じ量が共有経験値にたまる(r1223-406)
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
// 素材。場所ごとに手下とボスの1つずつ
const BEAT_QUEST_MATS = Object.freeze({ grass: '鈴なり草', note: '食べかけの音符', straw: '麦わらの弦', vane: '風車の羽根', stone: 'ひびき石', skin: '割れた太鼓の皮', rock: '大岩の鼓石' });
const BEAT_QUEST_MAT_SETS = Object.freeze({ gate: Object.freeze(['grass', 'note']), windmill: Object.freeze(['straw', 'vane']), wheat: Object.freeze(['straw', 'vane']), cave: Object.freeze(['stone', 'skin']) });
const BEAT_QUEST_CRAFT_OPEN = Object.freeze({ craft: 5, legend: 10 }); // 作るのは第5話の後・伝説は第10話の後
const BEAT_QUEST_CRAFT_COST = Object.freeze({
  N: Object.freeze({ mat: 6, loot: 0, rock: 0, shard: 10 }), U: Object.freeze({ mat: 12, loot: 4, rock: 0, shard: 30 }),
  R: Object.freeze({ mat: 24, loot: 12, rock: 0, shard: 80 }), L: Object.freeze({ mat: 60, loot: 40, rock: 5, shard: 200 }),
});
// 作る武器の装備ランクは、レア度に合わせる(ふつうⅠ・レアⅡ・エピックⅢ・伝説Ⅳ)。落ちる物は、レア度と別に引く(39-beat-quest-farm.jsx の beatQuestFarmArm・r1226-305)
const BEAT_QUEST_ARM_RANK = Object.freeze({ N: 1, U: 2, R: 3, L: 4 });
const beatQuestArmRank = (form, rarity, tier = 1) => beatQuestWeaponTierClamp(form, Math.max(tier, BEAT_QUEST_ARM_RANK[rarity] || 1));
const BEAT_QUEST_FUSE_LOOT = 3; // 重ねる武器が無い時は、その武器のボスの素材3つが1本の代わり

// ── 保存の形: 足す項目だけ。壊れた値は 0・空にして読み、知らない素材は消さずに残す ──
const beatQuestLapNum = (v, max = 1e9) => (Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
const beatQuestLapState = (raw) => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, box = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const nums = (x, max) => Object.fromEntries(Object.entries(box(x)).filter(([k, v]) => /^[\w-]{1,24}$/.test(k) && beatQuestLapNum(v, max)).map(([k, v]) => [k, beatQuestLapNum(v, max)]));
  const ep = beatQuestLapNum(box(r.streak).no, 999), n = beatQuestLapNum(box(r.streak).n, 9999), dw = box(r.dayWins), dn = typeof dw.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dw.day) ? beatQuestLapNum(dw.n, 9999) : 0; // streak … 前の連勝。もう読まないが、消さずに持っておく
  return { mats: nums(r.mats), ticket: beatQuestLapNum(r.ticket, BEAT_QUEST_TICKET_MAX), ticketGot: Array.isArray(r.ticketGot) ? [...new Set(r.ticketGot.filter((x) => Number.isInteger(x) && x > 0 && x < 1000))] : [],
    streak: ep && n ? { no: ep, n } : { no: 0, n: 0 }, dayWins: dn ? { day: dw.day, n: dn } : { day: '', n: 0 }, exp: beatQuestLapNum(r.exp), rushBest: nums(r.rushBest, 9999), rushLast: Number.isSafeInteger(r.rushLast) && r.rushLast > 0 ? r.rushLast : 0, bagUsed: beatQuestLapNum(r.bagUsed) }; // bagUsed … 装備の袋のかけらから、武器などに使った数(袋は減らさず、合計から引く)
};
const BEAT_QUEST_LAP_KEYS = Object.freeze(['mats', 'ticket', 'ticketGot', 'streak', 'dayWins', 'exp', 'rushBest', 'rushLast', 'bagUsed']);

// ── 今日の勝利 ── 全部の話で同じ数。負けても、途中でやめても減らない。朝4時に0へ戻る(日の区切りと、時計を戻した時の扱いは修行の場の1日の回数と同じ)
const beatQuestLapDay = (farm, now = Date.now()) => (farm && farm.dayWins && farm.dayWins.n && farm.dayWins.day >= beatQuestTrainDayKey(now) ? farm.dayWins.n : 0);
// 今日 n 勝の時にかかる倍率。n … この勝ちを入れた数(1勝目は1倍)
const beatQuestLapMul = (n) => 1 + Math.min(BEAT_QUEST_LAP.dayMax, Math.max(0, n - 1) * BEAT_QUEST_LAP.dayUp);
// 勝ち負けの後の記録。played … 1回でも演奏した戦いか。オートだけの勝ちは数えない(上乗せは、今日の数のまま付く)
const beatQuestLapStep = (farm, { won, played }, now = Date.now()) => { const today = beatQuestTrainDayKey(now), n = beatQuestLapDay(farm, now); return won && played ? { ...farm, dayWins: { day: n && farm.dayWins.day > today ? farm.dayWins.day : today, n: Math.min(9999, n + 1) } } : farm; };
// 端数は、その割合で1つ増える(平均が合う)
const beatQuestLapRound = (v, rnd) => { const n = Math.floor(v + 1e-9), rest = v - n; return n + (rest > 1e-9 && rnd() < rest ? 1 : 0); };
// 港の手下とボスの素材。通常の武器は全種から選ぶので、素材だけを第1章と共有する。
const beatQuestPortEpisode = (no) => Number.isInteger(no) && no >= 11 && no <= 20;
const beatQuestPortRock = (no, target) => (no === 18 || no === 19) && target === 'rock';
const BEAT_QUEST_PORT_TRAIN_MATS = Object.freeze({ c2_breakwater: 'gate', c2_pier: 'windmill', c2_reef: 'wheat', c2_undersea: 'cave' });
// 宝箱の島。修行の場は、近い話と同じ組の素材
const beatQuestIslandNo = (no) => typeof beatQuestIslandEpisode === 'function' && beatQuestIslandEpisode(no);
const BEAT_QUEST_ISLAND_TRAIN_MATS = Object.freeze({ c3_beach: 'gate', c3_grove: 'gate', c3_hill: 'windmill', c3_quay: 'cave' });
// 大岩の鼓石を指名して回れる話か(港は第20話、島は第30話のクリア後)
const beatQuestLateNo = (no) => beatQuestPortEpisode(no) || beatQuestIslandNo(no); // 港と島。初回の素材・通算の話数・周回の案内を同じ形にそろえる
const beatQuestRockLap = (no, target) => beatQuestPortRock(no, target) || (beatQuestIslandNo(no) && beatQuestIslandRock(no, target));
const beatQuestRockLapOpen = (no, target, story) => beatQuestRockLap(no, target) && !!story?.cleared?.includes(beatQuestIslandNo(no) ? 30 : 20);
const beatQuestMatsOf = (spot, no, target = '') => {
  if (spot && Object.hasOwn(BEAT_QUEST_PORT_TRAIN_MATS, spot)) return BEAT_QUEST_MAT_SETS[BEAT_QUEST_PORT_TRAIN_MATS[spot]];
  if (!spot && (no === 10 || no === 20 || beatQuestPortRock(no, target))) return ['stone', 'rock'];
  if (spot && Object.hasOwn(BEAT_QUEST_ISLAND_TRAIN_MATS, spot)) return BEAT_QUEST_MAT_SETS[BEAT_QUEST_ISLAND_TRAIN_MATS[spot]];
  if (!spot && beatQuestIslandNo(no)) return beatQuestIslandMats(no, target);
  if (!spot && beatQuestPortEpisode(no)) return BEAT_QUEST_MAT_SETS[no < 14 ? 'gate' : no < 17 ? 'windmill' : 'cave'];
  const k = spot ? BEAT_QUEST_FARM_SPOTS[spot] : BEAT_QUEST_FARM_EPS[no];
  return k ? BEAT_QUEST_MAT_SETS[k] : null;
};
const beatQuestMatsAdd = (mats, more, sign = 1) => { const out = { ...mats }; for (const [k, v] of Object.entries(more || {})) { const n = beatQuestLapNum((out[k] || 0) + sign * v); if (n) out[k] = n; else delete out[k]; } return out; };
const beatQuestMatsRoll = (spot, no, mat, loot, rnd, target = '') => {
  const ids = beatQuestMatsOf(spot, no, target), out = {}; if (!ids) return out;
  const a = beatQuestLapRound(mat, rnd), b = beatQuestLapRound(loot, rnd); if (a) out[ids[0]] = a; if (b) out[ids[1]] = (out[ids[1]] || 0) + b; return out;
};
// 周回の1体ぶん。mul … 今日の勝利の倍率(ビートラッシュは半分)
const beatQuestLapRoll = ({ kind, no, chapter = 1, owned = [], usable = null, axe = true, mul = 1, target = '' }, rnd = Math.random) => {
  const K = kind === 'boss' ? 'boss' : 'minion', D = BEAT_QUEST_LAP_DROP[K], arms = [];
  if (rnd() < Math.min(1, D.rate * mul)) arms.push(beatQuestFarmArm({ kind: K, no, chapter, owned, usable, axe }, rnd));
  return { arms, shard: beatQuestLapRound(D.shard * mul, rnd), mats: beatQuestMatsRoll('', no, D.mat * mul, D.loot * mul, rnd, target), ticket: D.ticket && rnd() < D.ticket * mul ? 1 : 0 };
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

// ── 作る ──
// 素材が落ちる話のうち、終えたいちばん後ろの話(「行く」の行き先)。無ければ 0
const beatQuestMatEpisodes = (mat, story) => {
  const cleared = (story && story.cleared) || [], dest = [];
  const last = beatQuestTrialForm() ? 10 : typeof beatQuestIslandTryOn === 'function' && beatQuestIslandTryOn() ? 30 : 20;
  for (let no = last; no >= 1; no--) {
    const target = cleared.includes(no > 20 ? 30 : 20) ? mat : '';
    if (cleared.includes(no) && (beatQuestMatsOf('', no, target) || []).includes(mat)) dest.push(no);
  }
  return dest;
};
const beatQuestMatEpisode = (mat, story) => beatQuestMatEpisodes(mat, story)[0] || 0;
// 伝説を直接もらえる話から案内する。かけらはどこでも入るため、この話だけでよい。
const beatQuestPortRoutes = (mat, story, weapon) => {
  // 伝説ごとに、同じ章の話だけを案内する
  const routes = beatQuestMatEpisodes(mat, story).filter((no) => (!weapon || weapon.ep <= 20) && beatQuestPortEpisode(no) || (!weapon || weapon.ep > 20) && beatQuestIslandNo(no));
  if (!weapon || !beatQuestPortOpen(story, weapon.ep)) return routes;
  if (mat === 'shard') return [weapon.ep];
  return routes.includes(weapon.ep) ? [weapon.ep, ...routes.filter((no) => no !== weapon.ep)] : routes;
};
const beatQuestFormSet = (form) => Object.keys(BEAT_QUEST_FARM_SETS).find((k) => BEAT_QUEST_FARM_SETS[k].includes(form)) || '';
const beatQuestCraftOpen = (story, rarity = 'N') => !!(story && Array.isArray(story.cleared) && story.cleared.includes(BEAT_QUEST_CRAFT_OPEN.craft) && (rarity !== 'L' || story.cleared.includes(BEAT_QUEST_CRAFT_OPEN.legend)));
// 要る物の並び [{ id, need, have }]。id … 素材の名前か 'shard'
const beatQuestNeedRows = (s, list) => list.filter(([, n]) => n > 0).map(([id, need]) => ({ id, need, have: id === 'shard' ? beatQuestShardTotal(s) : s.farm.mats[id] || 0 }));
const beatQuestCraftNeeds = (s, form, rarity) => {
  const c = BEAT_QUEST_CRAFT_COST[rarity], ids = BEAT_QUEST_MAT_SETS[beatQuestFormSet(form)]; if (!c || !ids) return null;
  return beatQuestNeedRows(s, [[ids[0], c.mat], [ids[1], c.loot], ['rock', c.rock], ['shard', c.shard]]);
};
// 要る物を払って1本を足す。{ arms, farm } か、できない時 null(素材が足りない・持ち物がいっぱい・記録が読めない)。make … 払えると決まってから作る
const beatQuestCraftPay = (s, needs, make) => {
  if (!s.armOk || !s.farmOk || s.arms.items.length >= BEAT_QUEST_WEAPON_BAG_MAX || !needs || needs.some((n) => n.have < n.need)) return null;
  const left = beatQuestMatsAdd(s.farm.mats, Object.fromEntries(needs.filter((n) => n.id !== 'shard').map((n) => [n.id, n.need])), -1), farm = beatQuestShardPay(s, needs.reduce((n, x) => n + (x.id === 'shard' ? x.need : 0), 0), { ...s.farm, mats: left });
  return farm ? { arms: { ...s.arms, items: [...s.arms.items, make()] }, farm } : null;
};
const beatQuestCraft = (s, form, rarity, uid) => !beatQuestTrialFormOk(form) ? null : beatQuestCraftPay(s, beatQuestCraftNeeds(s, form, rarity), () => beatQuestArmDress({ uid, form, rarity, tier: beatQuestArmRank(form, rarity), plus: 0, dup: 0, ...beatQuestArmLineRoll(form), ...(rarity === 'L' ? { lock: true } : {}), isNew: true }));
// 港の伝説は、そのボスに勝ってから研究所かクエストバトルで入手。通常の伝説の費用表は共通のまま。
const BEAT_QUEST_PORT_COST = Object.freeze({ mat: 60, loot: 80, shard: 300, rate: 0.005 });
const beatQuestPortCost = (no) => (no === 30 ? BEAT_QUEST_ISLAND_COST : BEAT_QUEST_PORT_COST);
const beatQuestPortOpen = (story, no) => !beatQuestTrialForm() && (no <= 20 || beatQuestIslandTryOn()) && Object.hasOwn(BEAT_QUEST_PORT_LEGENDS, no) && beatQuestCraftOpen(story, 'L') && story.cleared.includes(no);
const beatQuestPortArm = (no) => {
  const { form, uniq } = BEAT_QUEST_PORT_LEGENDS[no];
  return { form, uniq, rarity: 'L', tier: beatQuestArmRank(form, 'L') };
};
const beatQuestPortNeeds = (s, no) => {
  const [mat, loot] = beatQuestMatsOf('', no), c = beatQuestPortCost(no);
  return beatQuestNeedRows(s, [[mat, c.mat], [loot, c.loot], ['shard', c.shard]]);
};
const beatQuestPortCraft = (s, no, uid) => s.storyOk && beatQuestPortOpen(s.story, no)
  ? beatQuestCraftPay(s, beatQuestPortNeeds(s, no), () => beatQuestArmDress({ uid, ...beatQuestPortArm(no), plus: 0, dup: 0, lock: true, isNew: true })) : null;
// 1日5周をすべて演奏して勝った時の目安。各戦の端数は期待値。ほかでの消費・武器の直接入手は含めない。
const beatQuestPortEstimate = (s, no) => {
  const [mat, loot, shard] = beatQuestPortNeeds(s, no), d = BEAT_QUEST_LAP_DROP, laps = 5, count = BEAT_QUEST_LAP.minions + 1;
  let small = 0, boss = 0;
  for (let i = 1; i <= count * laps; i++) { if (i % count) small += beatQuestLapMul(i); else boss += beatQuestLapMul(i); }
  const days = Math.max(0, (mat.need - mat.have) / (small * d.minion.mat), (loot.need - loot.have) / (boss * d.boss.loot), (shard.need - shard.have) / (small * d.minion.shard + boss * d.boss.shard));
  return { days: Math.ceil(days), laps: Math.ceil(days * laps) };
};
// 素材で重ねる(同じ種類の武器が無い時)。{ arms, farm } か null
const beatQuestFuseByLoot = (s, uid) => {
  const w = s.armOk && s.farmOk ? s.arms.items.find((x) => x.uid === uid) : null, ids = w && BEAT_QUEST_MAT_SETS[beatQuestFormSet(w.form)];
  if (!ids || w.dup >= BEAT_QUEST_ARM_GROW.dupMax || (s.farm.mats[ids[1]] || 0) < BEAT_QUEST_FUSE_LOOT) return null;
  return { arms: { ...s.arms, items: s.arms.items.map((x) => (x === w ? { ...w, dup: w.dup + 1 } : x)) }, farm: { ...s.farm, mats: beatQuestMatsAdd(s.farm.mats, { [ids[1]]: BEAT_QUEST_FUSE_LOOT }, -1) } };
};

// ── 共有経験値 ── 隊でいちばん高い Lv まで・戻せない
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
  const m = st.members[i], list = m.techs.map((id) => ({ id, t: id && beatQuestTechById(m.sp, id, m) })).filter((x) => x.t && !beatQuestTechLocked(st, m, x.t) && beatQuestTechCost(x.t) <= m.guts); if (!list.length) return BEAT_QUEST_REST_ID;
  const help = list.filter((x) => beatQuestArmCares(x.t, BEAT_QUEST_AUTO_HELP));
  if (help.length && st.members.some((x) => x.hp > 0 && x.hp / x.hpMax < 0.55) && rnd() < 0.75) return help[Math.floor(rnd() * help.length)].id;
  const hit = list.filter((x) => !help.includes(x) || rnd() < 0.3), l = (hit.length ? hit : list).sort((a, b) => (b.t.pow || 0) - (a.t.pow || 0));
  return l[Math.floor(rnd() * rnd() * l.length)].id;
};
// オートで1手。味方の番は成績50%の扱い・敵の番は防がない。techId … 自分で選んだ技(無ければ自動)
const beatQuestAutoTurn = (st, techId = '', rnd = Math.random) => {
  const now = beatQuestTurnNow(st); if (!now) return st;
  if (now.who === 'foe') return beatQuestTurnApply(st, 0, null);
  const id = techId || beatQuestAutoPick(st, now.i, rnd);
  const next = beatQuestTurnApply(st, id === BEAT_QUEST_REST_ID ? 0 : { rate: BEAT_QUEST_LAP.autoRate, crit: false, auto: true }, id);
  return typeof beatQuestJukurenAuto === 'function' ? beatQuestJukurenAuto(st, next) : next;
};

// ── クエストバトルの1回(手下3戦とボス) ── run.lap … 周回の印。1戦ずつ受け取る。物語の番号(run.story)は強さと経験値の物差しに使うだけで、物語の進みは変えない
// 周回専用。物語より手下が1戦多いので、4戦通した手動の成績で調整する。
// 各戦の開始時に、武器による敵の補正を済ませた後で1回だけ掛ける。敵の並び・Lv・保存は共通のまま。
const BEAT_QUEST_LAP_POWER = Object.freeze({
  3: Object.freeze({ roadHp: 1.03, roadAtk: 1.05, bossHp: 1.07, bossAtk: 1.21 }),
  4: Object.freeze({ roadHp: 1.04, roadAtk: 1.08, bossHp: 1.125, bossAtk: 1.76 }),
  5: Object.freeze({ roadHp: 1.04, roadAtk: 1.07, bossHp: 1.06, bossAtk: 1.14 }),
  6: Object.freeze({ roadHp: 1.04, roadAtk: 1.08, bossHp: 1.05, bossAtk: 1.15 }),
  7: Object.freeze({ roadHp: 1.03, roadAtk: 1.05, bossHp: 1.02, bossAtk: 1.26 }),
  8: Object.freeze({ roadHp: 1.06, roadAtk: 1.15, bossHp: 1.13, bossAtk: 2.14 }),
  9: Object.freeze({ roadHp: 1.07, roadAtk: 1.18, bossHp: 1.14, bossAtk: 2.32 }),
  10: Object.freeze({ roadHp: 1.08, roadAtk: 1.2, bossHp: 1.1, bossAtk: 1.73 }),
  11: Object.freeze({ roadHp: 1.31, roadAtk: 5.75, bossHp: 0.64, bossAtk: 1.5 }),
  12: Object.freeze({ roadHp: 1.26, roadAtk: 4.95, bossHp: 0.59, bossAtk: 1.44 }),
  13: Object.freeze({ roadHp: 1.24, roadAtk: 5, bossHp: 0.56, bossAtk: 1.6 }),
  14: Object.freeze({ roadHp: 1.24, roadAtk: 4.14, bossHp: 0.52, bossAtk: 1.31 }),
  15: Object.freeze({ roadHp: 1.14, roadAtk: 4.15, bossHp: 0.46, bossAtk: 1.4 }),
  16: Object.freeze({ roadHp: 1.13, roadAtk: 4.34, bossHp: 0.5, bossAtk: 1.5 }),
  17: Object.freeze({ roadHp: 1.11, roadAtk: 3.52, bossHp: 0.47, bossAtk: 1.1 }),
  18: Object.freeze({ roadHp: 1.09, roadAtk: 3.92, bossHp: 0.43, bossAtk: 1.21 }),
  19: Object.freeze({ roadHp: 1.08, roadAtk: 3.4, bossHp: 0.41, bossAtk: 1.44 }),
  20: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.35, bossAtk: 1.41, roadSpeed: 69, bossSpeed: 68 }),
  21: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.5, bossAtk: 1.5, roadSpeed: 69, bossSpeed: 68 }),
  22: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.42, bossAtk: 1.2, roadSpeed: 69, bossSpeed: 68 }),
  23: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.4, bossAtk: 1.35, roadSpeed: 69, bossSpeed: 68 }),
  24: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.42, bossAtk: 1.5, roadSpeed: 69, bossSpeed: 68 }),
  25: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.35, bossAtk: 1.35, roadSpeed: 69, bossSpeed: 68 }),
  26: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.34, bossAtk: 1.1, roadSpeed: 69, bossSpeed: 68 }),
  27: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.36, bossAtk: 1.5, roadSpeed: 69, bossSpeed: 68 }),
  28: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.44, bossAtk: 1.5, roadSpeed: 69, bossSpeed: 68 }),
  29: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.46, bossAtk: 1.5, roadSpeed: 69, bossSpeed: 68 }),
  30: Object.freeze({ roadHp: 1.05, roadAtk: 3.5, bossHp: 0.44, bossAtk: 1.5, roadSpeed: 69, bossSpeed: 68 }),
});
const beatQuestLapFightBegin = (st) => {
  const row = (st.run.ch === 1 && st.run.story <= 10 || st.run.ch >= 2 && st.foe.port) && BEAT_QUEST_LAP_POWER[st.run.story];
  return row ? beatQuestFoePower(st, row, true) : st;
};
const beatQuestLapStart = ({ party, equip, boss, no, ch = 1, seed, tier = 2, matTarget = '' }) => {
  const foes = [], plans = Array.from({ length: BEAT_QUEST_LAP.minions * 3 }, (_, i) => beatQuestRunPlan({ party, boss, seed: (seed + i * 977) >>> 0, mix: true })[0]);
  for (const f of plans) if (foes.length < BEAT_QUEST_LAP.minions && !foes.some((x) => x.sp === f.sp)) foes.push(f); // 同じ手下は続けて出さない
  while (foes.length < BEAT_QUEST_LAP.minions) foes.push(plans[foes.length]);
  const all = beatQuestRunPlan({ party, boss, seed }); foes.push(all[all.length - 1]);
  const battle = beatQuestTurnStart({ party, boss: foes[0], tier, equip, progression: true, ch });
  battle.run = { lap: true, story: no, ch, ...(beatQuestRockLap(no, matTarget) ? { matTarget } : {}), step: 0, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: seed >>> 0, drop: [], dropTaken: '', firstClear: false, sum: { down: 0, exp: 0, shared: 0, farmGot: [], farmMats: {}, farmShard: 0, farmTicket: 0 } };
  return beatQuestLapFightBegin(battle);
};
const beatQuestLapSettle = (st) => ({ ...st, run: { ...st.run, settled: st.run.step, gained: 0, drop: [], dropTaken: '', ended: st.over !== 'win' || st.run.step >= st.run.foes.length - 1 } });
// 1戦の決着: 経験値・共有経験値・落ちた物・今日の勝利を、1回の更新にまとめる。同じ戦いを2回は受け取らない(run.lapDone … 受け取った戦いの番号)
const beatQuestLapResolve = (s, battle, uidOf, now = Date.now()) => {
  const run = battle.run; if (!battle.over || run.lapDone === run.step || run.settled !== run.step) return { battle };
  const won = battle.over === 'win', no = run.story, kind = battle.foe.kind === 'boss' ? 'boss' : 'minion', played = run.hand === true, farm = s.farmOk ? beatQuestLapStep(s.farm, { won, played }, now) : s.farm;
  if (!won) return { battle: { ...battle, run: { ...run, lapDone: run.step } }, ...(s.farmOk ? { farm } : {}), last: { won, dealt: battle.dealt, newBest: false, exp: 0, lap: no } };
  const mul = beatQuestLapMul(beatQuestLapDay(farm, now)), rnd = beatQuestRng((run.seed ^ (run.step + 1) * 2654435761) >>> 0);
  const hits = battle.log.filter((x) => (x.k === 'ally' || (x.k === 'heal' && x.onAttack)) && Number.isFinite(x.rate)), rate = hits.length ? hits.reduce((n, x) => n + x.rate, 0) / hits.length / 100 : 0;
  const fade = beatQuestExpFade(battle, no), exp = beatQuestLapExp({ kind, no, rate, fade, mul }), shared = s.farmOk ? beatQuestSharedOf(exp) : 0;
  const field = new Set(beatQuestFieldParty(s.party, s.starter).members.map(beatQuestMemberKey));
  const members = s.party.members.map((m) => (field.has(beatQuestMemberKey(m)) ? { ...m, exp: m.exp + exp } : m)), bank = { ...s.party.bank }; members.forEach((m) => { bank[beatQuestMemberKey(m)] = m.exp; });
  const roll = beatQuestLapRoll({ kind, no, chapter: Math.min(run.ch || 1, Math.ceil(no / 10)), owned: s.arms.items.map((w) => w.form), usable: beatQuestArmUsable(beatQuestFieldParty(s.party, s.starter).members), axe: beatQuestFarmAxeOk(s), mul, target: run.matTarget }, rnd);
  // 通常の抽選の後に1回だけ。ビートラッシュ・修行・物語はここを通らない。
  if (run.lap && kind === 'boss' && s.storyOk && beatQuestPortOpen(s.story, no) && rnd() < beatQuestPortCost(no).rate * mul) roll.arms.push(beatQuestPortArm(no));
  const put = beatQuestFarmPut(s, farm, roll.arms, uidOf);
  const gc = beatQuestGearGive(s, farm, [kind], { no, chapter: Math.min(run.ch || 1, Math.ceil(no / 10)), seed: run.seed, step: run.step, mul, rateOf: (k) => BEAT_QUEST_LAP_DROP[k] });
  const got = { farmGot: [...put.got, ...gc.got], farmShard: s.farmOk ? roll.shard + put.melt + gc.melt : 0, farmMats: s.farmOk ? roll.mats : {}, farmTicket: s.farmOk ? roll.ticket : 0 }, a = run.sum;
  const sum = { down: a.down + 1, exp: a.exp + exp, shared: a.shared + shared, fade, farmGot: [...a.farmGot, ...got.farmGot], farmMats: beatQuestMatsAdd(a.farmMats, got.farmMats), farmShard: a.farmShard + got.farmShard, farmTicket: a.farmTicket + got.farmTicket };
  return { battle: { ...battle, run: { ...run, lapDone: run.step, gained: exp, farmExp: shared, ...got, sum, ...(s.farmOk ? {} : { farmBad: true }) } },
    party: { ...s.party, members, bank }, ...(put.arms ? { arms: put.arms } : {}), ...(gc.gear ? { gear: gc.gear } : {}),
    ...(s.farmOk ? { farm: { ...gc.farm, shard: beatQuestMatNum(gc.farm.shard + roll.shard + put.melt), owed: put.owed, mats: beatQuestMatsAdd(farm.mats, roll.mats), ticket: Math.min(BEAT_QUEST_TICKET_MAX, farm.ticket + roll.ticket), exp: beatQuestLapNum(farm.exp + shared) } } : {}),
    last: { won, dealt: battle.dealt, newBest: false, exp, lap: no } };
};
// 勝った後の次の1戦。ライフ・ゲージは物語の戦いの合間と同じだけ戻して持ち越す(beatQuestRunNext)
const beatQuestLapNext = (st, party, equip) => {
  if (!st || !st.run || !st.run.lap || st.over !== 'win' || st.run.ended || st.run.lapDone !== st.run.step) return st;
  const next = beatQuestRunNext(st, party, equip); for (const k of ['hand', 'farmGot', 'farmShard', 'farmMats', 'farmTicket', 'farmExp', 'jkGot', 'jkNow']) delete next.run[k]; return next;
};

// ── ビートラッシュの受け取り ── kills … 倒した順の種類('minion' / 'boss')。同じ seed は2回受け取らない。経験値は隊の全員へ
const beatQuestRushLoot = (s, { no, kills, rate, seed, chapter = 1, fade = 1, loot = BEAT_QUEST_RUSH_RATE }, uidOf) => {
  const id = seed >>> 0; if (!s.farmOk || !id || s.farm.rushLast === id || !Array.isArray(kills)) return null;
  const rnd = beatQuestRng((id ^ 1597334677) >>> 0), owned = s.arms.items.map((w) => w.form), usable = beatQuestArmUsable(beatQuestFieldParty(s.party, s.starter).members), arms = []; let shard = 0, ticket = 0, exp = 0, mats = {};
  for (const k of kills.slice(0, 200)) { const kind = k === 'boss' ? 'boss' : 'minion', r = beatQuestLapRoll({ kind, no, chapter, owned: [...owned, ...arms.map((x) => x.form)], usable, axe: beatQuestFarmAxeOk(s), mul: loot }, rnd); arms.push(...r.arms); shard += r.shard; ticket += r.ticket; mats = beatQuestMatsAdd(mats, r.mats); exp += beatQuestLapExp({ kind, no, rate, fade, mul: loot }); }
  const gc = beatQuestGearGive(s, s.farm, kills.slice(0, 200).map((k) => (k === 'boss' ? 'boss' : 'minion')), { no, chapter, seed: id, mul: loot, rateOf: (k) => BEAT_QUEST_LAP_DROP[k] });
  const put = beatQuestFarmPut(s, s.farm, arms, uidOf), shared = beatQuestSharedOf(exp), was = s.farm.rushBest[no] || 0, best = kills.length > was, field = new Set(beatQuestFieldParty(s.party, s.starter).members.map(beatQuestMemberKey));
  const members = s.party.members.map((m) => (field.has(beatQuestMemberKey(m)) ? { ...m, exp: m.exp + exp } : m)), bank = { ...s.party.bank }; members.forEach((m) => { bank[beatQuestMemberKey(m)] = m.exp; });
  const skill = typeof beatQuestJukurenSim === 'function' ? beatQuestJukurenSim(s, kills.slice(0, 200).map((k) => ({ lv: no, boss: k === 'boss' })), null, loot) : null; // 武器の熟練
  return { patch: { ...(skill ? { jukuren: skill.jukuren } : {}), party: { ...s.party, members, bank }, ...(put.arms ? { arms: put.arms } : {}), ...(gc.gear ? { gear: gc.gear } : {}), farm: { ...gc.farm, shard: beatQuestMatNum(gc.farm.shard + shard + put.melt), owed: put.owed, mats: beatQuestMatsAdd(s.farm.mats, mats), ticket: Math.min(BEAT_QUEST_TICKET_MAX, s.farm.ticket + ticket), exp: beatQuestLapNum(s.farm.exp + shared), rushLast: id, rushBest: best ? { ...s.farm.rushBest, [no]: kills.length } : s.farm.rushBest } },
    out: { got: [...put.got, ...gc.got], shard: shard + put.melt + gc.melt, mats, exp, common: shared, fade, ticket, best, ...(skill ? { jk: skill.rows } : {}) } };
};
