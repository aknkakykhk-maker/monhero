// ── ビートクエスト: ビートアタック(今週の大ボス1体に、1曲を丸ごと演奏して与えたダメージを競う。社長 r1226-690・691・712。設計 docs/progress/beat-quest-attack-2027-01-01/README.md) ──
// 計算と保存の形だけ(画面は 39-beat-quest-attack-ui.jsx)。演奏の道はビートラッシュを借りる(dungeon.quest = { turn: true, rush: R }・R.attack が真)
//   点 = 総ダメージ ÷ ノーツの数 × 1,000 × 難易度の倍率。1回の攻撃のダメージは、叩いたノーツの数に比例する(20ノーツで技1回分)。曲の長さやノーツの多さは、得にも損にもならない
//   大ボスは曲の中で8回攻撃する。攻撃の前の、ためている間の成績が良いほど、受けるダメージが減る。隊のライフが無くなったら、そこで終わり。そこまでの点は残る
// 保存: mh_beat_quest_open_attack_v1(新しいキー・データ1〜3ごと)。読めない・この版より新しい時は使わず、書かない
const BEAT_QUEST_ATTACK_ON = false; // 公開の印。切の間は、入口は準備中のまま・保存は読まない・書かない
const beatQuestAttackOn = () => BEAT_QUEST_ATTACK_ON === true;
const BEAT_QUEST_ATTACK_KEY = 'mh_beat_quest_open_attack_v1';
if (BEAT_QUEST_ATTACK_ON && typeof BEAT_QUEST_SLOT_PRIVATE !== 'undefined') BEAT_QUEST_SLOT_PRIVATE.add(BEAT_QUEST_ATTACK_KEY); // 印を入れる時は、tools/mode/lib/beat-quest-slots.js の名簿と tools/boot/saved-value-lock.json にも足す
const BEAT_QUEST_ATTACK = Object.freeze({
  unit: 20,            // 技1回分のノーツの数
  slotSec: 4,          // 味方1体が攻撃する間(秒)
  blows: 8,            // 1曲で大ボスが攻撃する回数
  lv: 20,              // 大ボスの丈夫さの元
  atk: Object.freeze([0.39, 0.026]), // 大ボスの攻撃 = [0] + [1] × 隊の平均Lv。演奏60%くらいが、倒れるかどうかの境目
  mul: Object.freeze({ EASY: 0.5, NORMAL: 0.7, HARD: 1, EXPERT: 1.4, MASTER: 2, HELL: 2.8 }), // 難易度の倍率(1つ上がるごとに約1.4倍)。成績が5ポイント下がっても、1つ上の難易度の点が下回らない(差は3%まで。測り方: tools/mode/beat-quest-attack-balance.js)
  loot: 0.29, plays: Object.freeze(['minion', 'minion', 'minion', 'minion', 'minion', 'boss']), // 1回の経験値・かけら・素材(ビートラッシュの6体ぶん)。武器は落ちない
  open: 3,             // この話をクリアすると開く
});
// 点の段。週に1回ずつ、届いた段までまとめて受け取る。hard … 強化素材の候補 / shard … かけら(社長 r1226-737「週のボスでも出す」: 強化素材は週に3つまで)
const BEAT_QUEST_ATTACK_TIERS = Object.freeze([
  Object.freeze({ id: 'wood', name: '木', at: 10000, hard: Object.freeze(['kedama', 'silver']) }),
  Object.freeze({ id: 'bronze', name: '銅', at: 25000, shard: 30 }),
  Object.freeze({ id: 'silver', name: '銀', at: 50000, hard: Object.freeze(['kedama', 'silver', 'kagayaki', 'gold']) }),
  Object.freeze({ id: 'gold', name: '金', at: 100000, shard: 60 }),
  Object.freeze({ id: 'rainbow', name: '虹', at: 200000, hard: Object.freeze(['papas', 'emerald', 'gold', 'diamond']) }),
]);
const beatQuestAttackTierOf = (score) => BEAT_QUEST_ATTACK_TIERS.filter((t) => score >= t.at).length; // 0 … どの段にも届いていない
// 今週のボス(4ターンの戦い)を、その週に初めて倒した時の強化素材(r1226-737)。週に1つ
const BEAT_QUEST_ATTACK_BOSS_HARD = Object.freeze(['kedama', 'silver', 'kagayaki', 'gold']);

// 大ボス4体(名前 r1226-725)。sp … 技の数字を借りる種族(絵と名前は使わない)/ songs … 週ごとに順に替わる曲。どれも無料で2分半くらい
const BEAT_QUEST_ATTACK_BOSSES = Object.freeze([
  Object.freeze({ id: 'donga', pic: 1, name: '炎鼓ドンガ', el: 'fire', sp: 'Golem', songs: Object.freeze(['big_bridge_no_shitou', 'monster_hero_another', 'megalovania_smash']) }),
  Object.freeze({ id: 'triton', pic: 2, name: '嵐貝トリトン', el: 'water', sp: 'Golem', flip: true, songs: Object.freeze(['emerald_rush', 'rebellion_short', 'mf_ichika_mix']) }), // flip … 右を向いた絵。右に置く時は左右を返す
  Object.freeze({ id: 'campane', pic: 3, name: '宵鈴カンパネ', el: 'earth', sp: 'Golem', songs: Object.freeze(['six_eternel_remix', 'makutsu_no_senritsu', 'altar_world_tree_short']) }),
  Object.freeze({ id: 'organu', pic: 4, name: '天風オルガヌ', el: 'wind', sp: 'Golem', songs: Object.freeze(['light_player_short', 'monster_hero', 'journey']) }),
]);
// その週の大ボスと曲。だれが開いても同じ。4週で1周し、1周ごとに曲が替わる(12週で全部)
const beatQuestAttackOf = (week = beatQuestWeekKey()) => {
  const t = Date.parse(`${week}T00:00:00Z`), n = Number.isFinite(t) ? Math.max(0, Math.round(t / 604800000)) : 0, B = BEAT_QUEST_ATTACK_BOSSES, boss = B[n % B.length];
  return { week, boss, songId: boss.songs[Math.floor(n / B.length) % boss.songs.length] };
};
const beatQuestAttackDiffMul = (diff) => (Object.hasOwn(BEAT_QUEST_ATTACK.mul, diff) ? BEAT_QUEST_ATTACK.mul[diff] : 0);
const beatQuestAttackScore = (dealt, notes, diff) => { const n = Math.floor(Number(notes)), d = Number(dealt); return n > 0 && d > 0 && Number.isFinite(d) ? Math.min(9999999, Math.round(d / n * 1000 * beatQuestAttackDiffMul(diff))) : 0; };

// ── 曲の前に1回だけ: 成績ごとの、技1回分のダメージと、大ボスの1回の攻撃で減るライフの割合を、本体の戦いの計算で出す ──
//   敵の攻撃を受けるたびに全員のライフを戻すので、倒れた時の損得は入らない(倒れるかどうかは演奏の中で決める)
const beatQuestAttackPower = ({ party, equip, boss, no = 10, tries = 4 }) => {
  const A = BEAT_QUEST_ATTACK, lvs = party.members.map((m) => beatQuestLevelOf(m.exp, m.aw).lv), lv = lvs.reduce((a, b) => a + b, 0) / Math.max(1, lvs.length);
  const foe = { kind: 'boss', id: `bq_attack_${boss.id}`, sp: boss.sp, name: boss.name, hp: 1000, atk: Math.round((A.atk[0] + A.atk[1] * lv) * 1000) / 1000, lv: A.lv, speed: 60 }, sum = (l) => l.reduce((n, m) => n + Math.max(0, m.hp), 0);
  const out = { hits: [], hurts: [] };
  BEAT_QUEST_RUSH_RATES.forEach((rate, ri) => {
    let hit = 0, own = 0, hurt = 0, foes = 0;
    for (let k = 0; k < tries; k++) {
      const rnd = beatQuestRng(ri * 7919 + k * 977 + 1); let st = beatQuestTurnStart({ party, boss: foe, tier: 2, equip, progression: true }); const full = sum(st.members);
      st.run = { story: no, step: 0, foes: [], seed: k + 1 }; st.foe.el = boss.el; st.foe.hp = st.foe.hpMax = 1e8;
      for (let n = 0; n < 24 && !st.over; n++) {
        const now = beatQuestTurnNow(st); if (!now) break;
        if (now.who === 'foe') {
          st = beatQuestTurnApply(st, beatQuestRushPerf(rate), null); st.log = st.log.slice(-2);
          hurt += Math.max(0, full - sum(st.members)) / full; foes++; st.members = st.members.map((m) => ({ ...m, hp: m.hpMax })); if (st.over === 'lose') st.over = null; continue;
        }
        const ex = beatQuestExReady(st); if (ex.length) st = beatQuestExFire(st, ex); // たまった EX はすぐ撃つ
        own++; const x = beatQuestRushPick(st, st.members[now.i], rnd);
        st = x && rate ? beatQuestTurnApply(st, beatQuestRushPerf(Math.max(0, rate - (BEAT_QUEST_RUSH_HARD[beatQuestTechRank(x.t)] || 0) * (1 - rate) / 0.2)), x.id) : beatQuestTurnApply(st, 0, BEAT_QUEST_REST_ID);
        st.members = st.members.map((m) => ({ ...m, hp: m.hpMax }));
      }
      if (rate) hit += 1e8 - Math.max(0, st.foe.hp);
    }
    out.hits.push(own ? hit / own : 0); out.hurts.push(foes ? hurt / foes : 0);
  });
  for (let i = 1; i < out.hits.length; i++) { out.hits[i] = Math.max(out.hits[i - 1], Number.isFinite(out.hits[i]) ? out.hits[i] : 0); out.hurts[i] = Math.min(out.hurts[i - 1], Number.isFinite(out.hurts[i]) ? out.hurts[i] : 1); } // 上手いほど強く、受ける傷は少ない
  return out;
};
const beatQuestAttackAt = (list, rate) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0)), R = BEAT_QUEST_RUSH_RATES; let i = 1; while (i < R.length - 1 && r > R[i]) i++;
  return list[i - 1] + (list[i] - list[i - 1]) * (r - R[i - 1]) / (R[i] - R[i - 1]);
};

// ── 演奏の間の数え ── R をその場で書き換える(毎回の作り直しをしない)
//   per … 1回の攻撃の中で、大ボスがためて攻撃するまでの味方の攻撃の数。hits … 1曲の味方の攻撃の数 / life … 隊のライフ(1 → 0)
const beatQuestAttackStart = ({ week, bossId, songId, diff, seed, power, notes, sec, allies = 3, no = 1 }) => {
  const A = BEAT_QUEST_ATTACK, n = Math.max(1, Math.floor(Number(notes) || 0)), per = Math.max(2, Math.round(Math.max(1, Number(sec) || 0) / A.slotSec / A.blows)), hits = Math.max(1, Math.min(n, per * A.blows));
  return beatQuestAttackReset({ attack: true, week, bossId, songId, diff, seed: seed >>> 0, power, notes: n, hits, per, allies: Math.max(1, allies), no });
};
const beatQuestAttackReset = (R) => (!R || R.ended ? R : Object.assign(R, { n: 0, w: 0, turn: 0, cn: 0, cw: 0, end: Math.round(R.notes / R.hits), dealt: 0, life: 1, fell: false }));
const beatQuestAttackCharging = (R) => !R.fell && R.turn % R.per === R.per - 1 && R.turn < R.hits; // いま大ボスがためているか
// 1つ叩くたび。攻撃の時だけ { who, dmg, rate, blow: 大ボスの攻撃か, hurt: 減ったライフ, fell } を返す。倒れた後は何も起きない
const beatQuestAttackTap = (R, w) => {
  if (R.fell || R.n >= R.notes) return null;
  const v = Math.max(0, Math.min(1, Number(w) || 0)); R.n++; R.w += v; R.cn++; R.cw += v;
  return R.n < R.end && R.n < R.notes ? null : beatQuestAttackHit(R);
};
const beatQuestAttackHit = (R) => {
  const rate = R.cn ? R.cw / R.cn : 0, who = R.turn % R.allies, blow = beatQuestAttackCharging(R), dmg = beatQuestAttackAt(R.power.hits, rate) * R.cn / BEAT_QUEST_ATTACK.unit;
  R.dealt += dmg; R.turn++; R.cn = 0; R.cw = 0; R.end = Math.round(R.notes * (R.turn + 1) / R.hits);
  let hurt = 0; if (blow) { hurt = Math.min(R.life, beatQuestAttackAt(R.power.hurts, rate)); R.life = Math.max(0, R.life - hurt); if (R.life < 0.0005) { R.life = 0; R.fell = true; } }
  return { who, dmg: Math.round(dmg), rate, blow, hurt, fell: R.fell };
};
const beatQuestAttackCells = (R) => { const from = R.n - R.cn, all = Math.max(1, R.end - from); return Math.min(BEAT_QUEST_RUSH.cells, Math.floor(R.cn / all * BEAT_QUEST_RUSH.cells)); };
// 曲を最後まで終えた時か、倒れて終わった時に1回だけ。途中でやめた時は呼ばない。2回目は null
const beatQuestAttackEnd = (R) => {
  if (!R || R.ended) return null; if (!R.fell && R.cn) beatQuestAttackHit(R); R.ended = true;
  const dealt = Math.round(R.dealt); return { week: R.week, bossId: R.bossId, songId: R.songId, diff: R.diff, seed: R.seed, no: R.no, dealt, notes: R.notes, played: Math.min(1, R.n / R.notes), rate: R.n ? Math.max(0, Math.min(1, R.w / R.n)) : 0, fell: R.fell, life: R.life, score: beatQuestAttackScore(dealt, R.notes, R.diff) };
};

// ── 保存の形 { v:1, week, best, diff, by, sent, first, tier, plays, hard, last, all } ──
//   week … best(今週いちばん高い点)・diff(その難易度)・by(その隊の種族)・sent(順位へ送れた点)・first(週の初めの武器をもらった)・tier(受け取った点の段)・plays・hard(今週のボスの強化素材をもらった)の週
//   last … 最後に受け取った1回の印(同じ1回を2度受け取らない)/ all … これまでの最高
const beatQuestAttackState = (raw, readOk = true) => { const none = raw === null || raw === undefined, ok = readOk === true && (none || (beatQuestArmBox(raw) && raw.v === 1)); return { attackOk: ok, attack: beatQuestNormalizeAttack(ok ? raw : null) }; };
const beatQuestNormalizeAttack = (raw, week = beatQuestWeekKey()) => {
  const r = beatQuestArmBox(raw) ? raw : {}, now = r.week === week, num = (v, max = 9999999) => beatQuestLapNum(v, max);
  return { week, best: now ? num(r.best) : 0, diff: now && beatQuestAttackDiffMul(r.diff) ? r.diff : '', by: now ? beatQuestAttackBy(r.by) : [], sent: now ? num(r.sent) : 0, first: now && r.first === true, tier: now ? num(r.tier, BEAT_QUEST_ATTACK_TIERS.length) : 0, plays: now ? num(r.plays, 9999) : 0, hard: now && r.hard === true, last: Number.isSafeInteger(r.last) && r.last > 0 ? r.last : 0, all: num(r.all), raw: r };
};
const beatQuestAttackBy = (l) => (Array.isArray(l) ? l : []).filter((x) => typeof x === 'string' && /^[A-Za-z]{2,32}$/.test(x)).slice(0, 3);
const beatQuestAttackForSave = (a) => ({ ...a.raw, v: 1, week: a.week, best: a.best, diff: a.diff, by: a.by, sent: a.sent, first: a.first, tier: a.tier, plays: a.plays, hard: a.hard, last: a.last, all: a.all });
const beatQuestAttackNow = (s) => { const a = s && s.attack; return !a ? beatQuestNormalizeAttack(null) : a.week === beatQuestWeekKey() ? a : { ...a, week: beatQuestWeekKey(), best: 0, diff: '', by: [], sent: 0, first: false, tier: 0, plays: 0, hard: false }; };
const beatQuestAttackReady = (s) => beatQuestAttackOn() && !!s.attackOk && !!s.armOk && !!s.farmOk && !!s.party;
const beatQuestAttackOpen = (story) => beatQuestAttackOn() && !!story && Array.isArray(story.cleared) && story.cleared.includes(BEAT_QUEST_ATTACK.open);

// ── 受け取り ── 1回のまとめ書きで、経験値・かけら・素材・週の武器・点の段のごほうび・記録を一緒に書く。同じ1回(seed)は2度受け取らない。どの物も seed だけで決まる
//   週をまたいで終えた時: 経験値とかけらは入り、点は「これまでの最高」にだけ数える(今週の曲ではないので、今週の点・段・週の武器には数えない)
const beatQuestAttackLoot = (s, run, uidOf) => {
  const a = beatQuestAttackNow(s), id = run.seed >>> 0; if (!beatQuestAttackReady(s) || !id || a.last === id) return null;
  const A = BEAT_QUEST_ATTACK, rnd = beatQuestRng((id ^ 0x5bd1e995) >>> 0), cleared = ((s.story && s.story.cleared) || []).filter(Number.isFinite), no = Math.min(10, Math.max(1, ...cleared.map((n) => n + 1))), now = run.week === a.week, field = beatQuestFieldParty(s.party, s.starter).members, keys = new Set(field.map(beatQuestMemberKey));
  const mul = A.loot * beatQuestRushDiffMul(run.diff) * Math.max(0, Math.min(1, run.played)), fade = beatQuestExpFade({ armed: true, members: field.map((m) => ({ lv: beatQuestLevelOf(m.exp).lv })) }, no); let exp = 0, shard = 0, mats = {};
  if (run.dealt > 0) for (const kind of A.plays) { exp += beatQuestLapExp({ kind, no, rate: run.rate, fade, mul }); shard += beatQuestLapRound(BEAT_QUEST_LAP_DROP[kind].shard * mul, rnd); mats = beatQuestMatsAdd(mats, beatQuestMatsRoll('', no, BEAT_QUEST_LAP_DROP[kind].mat * mul, BEAT_QUEST_LAP_DROP[kind].loot * mul, rnd)); }
  const reach = now ? beatQuestAttackTierOf(run.score) : 0, tiers = [], items = {}, arms = [], first = now && !a.first && run.dealt > 0;
  for (let i = a.tier; i < reach; i++) { const T = BEAT_QUEST_ATTACK_TIERS[i], hard = T.hard ? T.hard[Math.floor(rnd() * T.hard.length) % T.hard.length] : ''; if (hard) items[hard] = (items[hard] || 0) + 1; shard += T.shard || 0; tiers.push({ id: T.id, hard, shard: T.shard || 0 }); }
  if (first) { const w = beatQuestFarmArm({ kind: 'boss', no, chapter: 1, owned: s.arms.items.map((x) => x.form), usable: beatQuestArmUsable(field), axe: beatQuestFarmAxeOk(s) }, rnd); arms.push({ ...w, rarity: w.rarity === 'L' ? 'L' : 'R' }); } // 週の初めの1回は、エピック以上の武器1本
  const put = beatQuestFarmPut(s, s.farm, arms, uidOf), shared = beatQuestSharedOf(exp), best = now && run.score > a.best, members = s.party.members.map((m) => (keys.has(beatQuestMemberKey(m)) ? { ...m, exp: m.exp + exp } : m)), bank = { ...s.party.bank }; members.forEach((m) => { bank[beatQuestMemberKey(m)] = m.exp; });
  const attack = { ...a, last: id, all: Math.max(a.all, run.score), ...(now ? { plays: Math.min(9999, a.plays + 1), first: a.first || first, tier: Math.max(a.tier, reach), ...(best ? { best: run.score, diff: run.diff, by: beatQuestAttackBy(field.map((m) => m.sp)) } : {}) } : {}) };
  const skill = run.dealt > 0 && typeof beatQuestJukurenSim === 'function' ? beatQuestJukurenSim(s, A.plays.map((k) => ({ lv: no, boss: k === 'boss' })), run.rate, mul) : null; // 武器の熟練
  return { patch: { ...(skill ? { jukuren: skill.jukuren } : {}), attack, party: { ...s.party, members, bank }, ...(put.arms ? { arms: put.arms } : {}), ...(Object.keys(items).length ? { items: beatQuestNormalizeItems(beatQuestMatsAdd(s.items || {}, items)) } : {}),
    farm: { ...s.farm, shard: beatQuestMatNum(s.farm.shard + shard + put.melt), owed: put.owed, mats: beatQuestMatsAdd(s.farm.mats, mats), exp: beatQuestLapNum(s.farm.exp + shared) } },
  out: { got: put.got, shard: shard + put.melt, mats, items, exp, common: shared, fade, tiers, reach, best, was: a.best, late: !now, ...(skill ? { jk: skill.rows } : {}) } };
};
// 今週のボスを、その週に初めて倒した時の強化素材(80-screen-rhythm-quest.jsx の beatQuestTurnResolveBase から)。覚えは同じ記録の hard
const beatQuestAttackBossHard = (s, week, seed) => {
  const a = beatQuestAttackNow(s); if (!beatQuestAttackOn() || !s.attackOk || a.week !== week || a.hard) return null;
  const l = BEAT_QUEST_ATTACK_BOSS_HARD, id = l[beatQuestHash(`hard|${week}|${seed >>> 0}`) % l.length]; return { id, attack: { ...a, hard: true }, items: beatQuestNormalizeItems(beatQuestMatsAdd(s.items || {}, { [id]: 1 })) };
};
