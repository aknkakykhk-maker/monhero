// ==================== ビートクエスト(モンヒロビートの新しい遊び・完全ハクスラ型)の計算(2026-12-11 段1) ====================
// 台帳 r1211-019・r1211-020・r1211-022。案: docs/progress/beat-hackslash-mode-2026-12-11/PLAN.md
// 芯は「ノーツを叩くこと自体が攻撃になる」: 6レーンを左・中・右の2レーンずつに分け、マスモンを1体ずつ置く(3体)。
//   叩いた所の子がボスを攻撃し、コンボで倍率が上がる(MISS で戻る)。ボスの攻撃は「守るノーツ」の時間として来て、叩けば防ぎ、落とすと傷。
//   ゲージが満ちた子は、次に自分の所を叩いたときに必殺を出す。曲の盛り上がり(後半)でボスが本気になる。
// 譜面・判定・点数・自己ベスト・全国ランキングには触れない。演奏画面のライフを「パーティの体力」に置きかえるだけ(30-rhythm-play.jsx の dungeon.quest)。
// マスモンのレベルと強さはこのモードだけの物(バトルの能力値は使わない・r1211-020)。保存は新しいキー mh_beat_quest_*_v1 だけ。
// 公開の印は偽。見る印 mh_beat_quest_preview_proto を入れた端末だけに出る(入口まとめも同じ印・12/14 4時のダンジョン v2 の見え方は変えない)。

// 見る印(mh_beat_quest_preview_proto)を読むのは画面の部品(80-screen-rhythm-quest.jsx の beatQuestOpen)。ここは計算だけ
const BEAT_QUEST_RELEASE = false;

const BEAT_QUEST_PARTY_KEY = 'mh_beat_quest_party_v1';
const BEAT_QUEST_BEST_KEY = 'mh_beat_quest_best_v1';
const BEAT_QUEST_SLOTS = 3; // 左・中・右

// このモードだけの4属性。弱点を突くと 1.3倍
const BEAT_QUEST_ELEMENTS = Object.freeze({
  fire: Object.freeze({ id: 'fire', label: '火', color: '#f87171' }),
  water: Object.freeze({ id: 'water', label: '水', color: '#60a5fa' }),
  wind: Object.freeze({ id: 'wind', label: '風', color: '#4ade80' }),
  earth: Object.freeze({ id: 'earth', label: '土', color: '#facc15' }),
});
const BEAT_QUEST_WEAK_MUL = 1.3;

// 必殺の種類。blast = 大きな一撃 / heal = パーティの体力を戻す / stall = 次のボスの攻撃を止める
const BEAT_QUEST_SKILL_KINDS = Object.freeze({
  blast: Object.freeze({ id: 'blast', note: '大きな一撃' }),
  heal: Object.freeze({ id: 'heal', note: '体力を戻す' }),
  stall: Object.freeze({ id: 'stall', note: '次の攻撃を止める' }),
});

// 隊員にできる種族(段1は6種。見た目と名前はゲームの味方モンスターの絵を使う)。強さはこのモードだけの数字
const BEAT_QUEST_SPECIES = Object.freeze({
  Mocchi: Object.freeze({ id: 'Mocchi', el: 'fire', atk: 14, hp: 110, skill: 'blast', skillName: 'モッチ砲' }),
  Tiger: Object.freeze({ id: 'Tiger', el: 'water', atk: 16, hp: 90, skill: 'blast', skillName: '雷撃' }),
  Pixie: Object.freeze({ id: 'Pixie', el: 'wind', atk: 12, hp: 80, skill: 'heal', skillName: 'いやしの風' }),
  Golem: Object.freeze({ id: 'Golem', el: 'earth', atk: 18, hp: 140, skill: 'blast', skillName: '合掌' }),
  Suezo: Object.freeze({ id: 'Suezo', el: 'wind', atk: 13, hp: 85, skill: 'stall', skillName: 'にらみ' }),
  Ham: Object.freeze({ id: 'Ham', el: 'earth', atk: 12, hp: 95, skill: 'heal', skillName: 'ひと休み' }),
});
const BEAT_QUEST_SPECIES_IDS = Object.freeze(Object.keys(BEAT_QUEST_SPECIES));
// 表に無い種族(育てたマスモンを連れてきたとき・段2)は、種族の元の数字の比だけを使ってこのモードの数字を作る。
//   育てた能力値・ランク・レベルは使わない(r1211-020「強さは1から」)。属性は種族の名前から決める
const BEAT_QUEST_ELEMENT_IDS = Object.freeze(['fire', 'water', 'wind', 'earth']);
const beatQuestSpeciesOf = (id) => {
  if (BEAT_QUEST_SPECIES[id]) return BEAT_QUEST_SPECIES[id];
  const base = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[id] : null;
  if (!base || base.debugOnly) return null;
  let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const atk = Math.max(10, Math.min(20, Math.round(8 + (Number(base.baseAtk) || 140) / 18)));
  const hp = Math.max(70, Math.min(150, Math.round(50 + (Number(base.baseHp) || 500) / 10)));
  const skill = (Number(base.baseHp) || 0) >= 700 ? 'heal' : (Number(base.baseGuts) || 0) >= 160 ? 'stall' : 'blast';
  const skillName = base.unique && typeof base.unique.name === 'string' ? base.unique.name.slice(0, 10) : '必殺';
  return Object.freeze({ id, el: BEAT_QUEST_ELEMENT_IDS[h % 4], atk, hp, skill, skillName });
};
// レベルで覚える技(段2)。覚えた技はいつも効く。数字だけでなく、戦い方が変わる物にする
const BEAT_QUEST_ARTS = Object.freeze([
  Object.freeze({ id: 'rally', lv: 5, name: 'のりのり', note: '30コンボから、この子の攻撃 1.2倍' }),
  Object.freeze({ id: 'counter', lv: 15, name: 'かえし', note: '守るノーツを叩くと、小さく反撃' }),
  Object.freeze({ id: 'charge', lv: 30, name: 'ためる', note: '必殺のゲージが 1.3倍たまる' }),
]);
const beatQuestArtsAt = (lv) => BEAT_QUEST_ARTS.filter((a) => lv >= a.lv).map((a) => a.id);
const BEAT_QUEST_DEFAULT_PARTY = Object.freeze(['Mocchi', 'Tiger', 'Pixie']);

// ボス(週替わり・月曜4時)。曲は無料のボス曲から。絵は敵の絵。弱点の属性が1つ
const BEAT_QUEST_BOSSES = Object.freeze([
  Object.freeze({ id: 'lamia', name: 'ラミア', songId: 'lamia', img: 'images/enemies/lamia.png', weak: 'fire', atk: 0.07 }),
  Object.freeze({ id: 'durahan', name: 'デュラハン', songId: 'grievous_lady', img: 'images/enemies/durahan.png', weak: 'water', atk: 0.08 }),
  Object.freeze({ id: 'naga', name: 'ナーガ', songId: 'sheriruth', img: 'images/enemies/naga.png', weak: 'earth', atk: 0.08 }),
]);
const BEAT_QUEST_BOSS_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_BOSSES.map((b) => [b.id, b])));
// 選べる難易度(段1)。ボスの体力はノーツ数から決まるので、難しいほど体力も多い
const BEAT_QUEST_DIFFS = Object.freeze(['NORMAL', 'HARD', 'EXPERT']);

// 週の区切り(月曜4時 JST)。今のダンジョンと同じ区切り(rhythmDungeonWeekKey)があればそれを使う
const beatQuestWeekKey = (nowMs = Date.now()) => {
  if (typeof rhythmDungeonWeekKey === 'function') return rhythmDungeonWeekKey(nowMs);
  const d = new Date(Number(nowMs) + 9 * 3600000 - 4 * 3600000); const day = (d.getUTCDay() + 6) % 7;
  const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return m.toISOString().slice(0, 10);
};
// 今週のボス(週の文字から決める。同じ週はだれでも同じボス)
const beatQuestWeeklyBoss = (week = beatQuestWeekKey()) => {
  let h = 0; for (const c of String(week)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return BEAT_QUEST_BOSSES[h % BEAT_QUEST_BOSSES.length];
};

// ── レベル(このモードだけ・Lv.1〜50) ──
const BEAT_QUEST_LEVEL_MAX = 50;
const beatQuestExpToNext = (lv) => Math.round(40 + 18 * Math.pow(Math.max(1, lv), 1.35));
const beatQuestLevelOf = (exp) => {
  let lv = 1, need = beatQuestExpToNext(1), left = Math.max(0, Math.floor(Number(exp) || 0));
  while (lv < BEAT_QUEST_LEVEL_MAX && left >= need) { left -= need; lv += 1; need = beatQuestExpToNext(lv); }
  return { lv, into: left, need: lv >= BEAT_QUEST_LEVEL_MAX ? 0 : need };
};
// レベルで伸びる攻撃・体力(1レベルで約 4%)
const beatQuestStatAt = (base, lv) => Math.round(base * (1 + 0.04 * (Math.max(1, lv) - 1)));

// ── 保存の形(読むときは必ず整える) ──
// 隊員: { members: [{ sp: 種族, exp, name? }] ×3 } 。並びが左・中・右
const beatQuestNormalizeParty = (raw) => {
  const list = raw && Array.isArray(raw.members) ? raw.members : [];
  const members = Array.from({ length: BEAT_QUEST_SLOTS }, (_, i) => {
    const m = list[i] && typeof list[i] === 'object' ? list[i] : null;
    const okSp = m && typeof m.sp === 'string' && beatQuestSpeciesOf(m.sp);
    const sp = okSp ? m.sp : BEAT_QUEST_DEFAULT_PARTY[i];
    const exp = okSp && Number.isFinite(Number(m.exp)) ? Math.max(0, Math.floor(Number(m.exp))) : 0;
    // 育てたマスモンから連れてきた子(段2): 写すのは見た目(種族・染めた色)と名前だけ。from は元のマスモンの id(読むだけ・書かない)
    const from = okSp && typeof m.from === 'string' && /^[\w:.-]{1,64}$/.test(m.from) ? m.from : '';
    const name = okSp && typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 12) : '';
    // 染めた色は部位ごとの並び(空きの null にも意味がある)。並びを詰めずに、字でない物は null にする
    const colors = okSp && Array.isArray(m.colors) ? m.colors.slice(0, 8).map((c) => (typeof c === 'string' && c.length <= 32 ? c : null)) : [];
    return { sp, exp, ...(from ? { from } : {}), ...(name ? { name } : {}), ...(colors.some((c) => c !== null) ? { colors } : {}) };
  });
  // 経験値のしまい場所(並びを替えても育てた分は残る)。種族の子は種族の名前、連れてきた子は「m:元の id」
  const bank = {};
  if (raw && raw.bank && typeof raw.bank === 'object') for (const [k, x] of Object.entries(raw.bank)) { const v = Number(x); if ((beatQuestSpeciesOf(k) || /^m:[\w:.-]{1,64}$/.test(k)) && Number.isFinite(v) && v > 0) bank[k] = Math.floor(v); }
  return { members, bank };
};
// 自己ベスト: { week, bossId, best(1回の戦いで与えた最大ダメージ), wins, plays }
const beatQuestNormalizeBest = (raw, week = beatQuestWeekKey()) => {
  const ok = raw && typeof raw === 'object' && raw.week === week;
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  return { week, bossId: ok && BEAT_QUEST_BOSS_BY_ID[raw.bossId] ? raw.bossId : beatQuestWeeklyBoss(week).id, best: ok ? n(raw.best) : 0, wins: ok ? n(raw.wins) : 0, plays: ok ? n(raw.plays) : 0 };
};

// 隊員の経験値のしまい場所の名前
const beatQuestMemberKey = (m) => (m && m.from ? `m:${m.from}` : (m && m.sp) || '');
// 隊員の今の強さ(種族の数字 × レベル)と覚えた技
const beatQuestMemberStats = (m) => {
  const sp = beatQuestSpeciesOf(m && m.sp) || BEAT_QUEST_SPECIES.Mocchi;
  const lv = beatQuestLevelOf(m && m.exp).lv;
  return { sp: sp.id, el: sp.el, lv, atk: beatQuestStatAt(sp.atk, lv), hp: beatQuestStatAt(sp.hp, lv), skill: sp.skill, skillName: sp.skillName, arts: beatQuestArtsAt(lv), ...(m && m.name ? { name: m.name } : {}), ...(m && m.colors ? { colors: m.colors } : {}) };
};

// ── 1回の戦いの組み立て(曲の譜面から。譜面は読むだけ) ──
const BEAT_QUEST_GUARD_FIRST_MS = 15000; // 最初の攻撃は始まってから約15秒後
const BEAT_QUEST_GUARD_EVERY_MS = 22000; // 攻撃の間隔(本気になると 15秒)
const BEAT_QUEST_GUARD_EVERY_RAGE_MS = 15000;
const BEAT_QUEST_GUARD_LEN_MS = 3600; // 守るノーツの時間
const BEAT_QUEST_WARN_MS = 2600; // 来る前に知らせる長さ
const BEAT_QUEST_RAGE_AT = 0.62; // 曲の 62% を過ぎたら本気
const beatQuestComboMul = (combo) => 1 + Math.min(Math.max(0, combo), 60) / 40; // ×1.0 → 60コンボで ×2.5
const BEAT_QUEST_JUDGE_MUL = Object.freeze({ MARVELOUS: 1.1, EXCELLENT: 1, GREAT: 0.7, GOOD: 0.3, BAD: 0, MISS: 0 });
const beatQuestJudgeHit = (j) => j === 'MARVELOUS' || j === 'EXCELLENT' || j === 'GREAT' || j === 'GOOD';
// ノーツがどの子の受け持ちか(0 左・1 中・2 右)。6レーンを2レーンずつ
const beatQuestSlotOfNote = (note, laneCount = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6) => {
  if (!note) return 1;
  const sub = Number.isFinite(Number(note.subLane)) ? Number(note.subLane) : Number(note.lane) * 2;
  const w = Number(note.subLaneWidth) > 0 ? Number(note.subLaneWidth) : 2;
  const center = (sub + w / 2) / 2; // レーンの単位
  return Math.max(0, Math.min(BEAT_QUEST_SLOTS - 1, Math.floor(center / (laneCount / BEAT_QUEST_SLOTS))));
};

// 守るノーツの時間を、譜面のノーツの時刻から決める(ノーツのある所に合わせる)
const beatQuestGuardWindows = (times, endMs, lenMul = 1) => {
  const out = [];
  if (!times.length) return out;
  const first = times[0], rageAt = first + (endMs - first) * BEAT_QUEST_RAGE_AT;
  let t = first + BEAT_QUEST_GUARD_FIRST_MS;
  while (t < endMs - 4000) {
    // t より後で最初のノーツから始める
    const k = times.findIndex((x) => x >= t);
    if (k < 0) break;
    const a = times[k], b = a + Math.round(BEAT_QUEST_GUARD_LEN_MS * lenMul);
    const count = times.filter((x) => x >= a && x < b).length;
    if (count >= 3) out.push({ a, b, count });
    t = a + (a >= rageAt ? BEAT_QUEST_GUARD_EVERY_RAGE_MS : BEAT_QUEST_GUARD_EVERY_MS);
  }
  return out;
};

// 戦いの設定(曲を選んだ所で作り、演奏画面へ渡す)。live は演奏の間だけ書き換わる入れ物
const beatQuestBattleConfig = ({ party, boss, chart, difficultyId, gearFx = [] }) => {
  const notes = chart && Array.isArray(chart.notes) ? chart.notes : [];
  const times = notes.map((n) => Number(n.timeMs)).filter(Number.isFinite).sort((a, b) => a - b);
  const endMs = times.length ? Math.max(...notes.map((n) => Number(n.endTimeMs) || Number(n.timeMs) || 0)) : 0;
  // 装備(段3)の効き目は隊員ごとに fx として持つ。攻撃・体力の足し引きはここで済ませる
  const members = party.members.map((m, i) => {
    const st = beatQuestMemberStats(m); const fx = gearFx[i] && typeof gearFx[i] === 'object' ? gearFx[i] : {};
    return { ...st, atk: Math.max(1, Math.round(st.atk * (1 + (Number(fx.atk) || 0)))), hp: Math.max(1, Math.round(st.hp * (1 + (Number(fx.hp) || 0)))), fx };
  });
  const partyMax = members.reduce((s, m) => s + m.hp, 0);
  // ボスの体力: ノーツ数 × パーティの平均の攻撃 × 2.2(Lv.1 で上手につなげ続けると曲の終わり近くで倒せる。育てると早くなる)
  const avgAtk = members.reduce((s, m) => s + m.atk, 0) / members.length;
  const bossMax = Math.max(1000, Math.round(times.length * avgAtk * 2.2));
  const cursed = members.some((m) => m.fx.curse); // 呪いの仮面: 守るノーツの時間が長い
  const guards = beatQuestGuardWindows(times, endMs, cursed ? 1.4 : 1);
  const rageAt = times.length ? times[0] + (endMs - times[0]) * BEAT_QUEST_RAGE_AT : 0;
  return {
    v: 1, bossId: boss.id, difficultyId, members, partyMax, bossMax, guards, rageAt,
    bossHit: Math.max(1, Math.round(partyMax * boss.atk * (members.some((m) => m.fx.guardMore) ? 1.3 : 1))), // 守るノーツを1つ落としたときの傷(ムーの角笛で +30%)
    chipHit: Math.max(1, Math.round(partyMax * boss.atk * 0.2)), // 攻撃の外で落としたときの小さな傷
    noteCount: times.length,
    drop: members.reduce((n, m) => n + (Number(m.fx.drop) || 0), 0),
  };
};

// 演奏の間だけ使う入れ物(演奏画面が作る)。演出は fx に積み、絵の部品が読み出して消す
const beatQuestLiveStart = (cfg) => ({
  bossHp: cfg.bossMax, partyHp: cfg.partyMax, combo: 0, maxCombo: 0, dealt: 0, guarded: 0, guardMissed: 0, hits: 0,
  gauges: cfg.members.map(() => 0), streak: cfg.members.map(() => ({ lane: -1, n: 0 })), skills: 0, stalled: new Set(), fx: [], seq: 0, ended: false,
});
const beatQuestGuardAt = (cfg, live, ms) => { for (let i = 0; i < cfg.guards.length; i++) { const g = cfg.guards[i]; if (ms >= g.a && ms < g.b) return live.stalled.has(i) ? null : { i, g }; } return null; };
const beatQuestNextGuard = (cfg, live, ms) => { for (let i = 0; i < cfg.guards.length; i++) { const g = cfg.guards[i]; if (g.b > ms && !live.stalled.has(i)) return { i, g }; } return null; };
const beatQuestPush = (live, fx) => { live.seq += 1; live.fx.push({ ...fx, id: live.seq }); if (live.fx.length > 40) live.fx.splice(0, live.fx.length - 40); };

// 装備の攻撃の倍率(段3)。streak … その子の「同じレーンを続けて叩いた数」の入れ物(ここで書き換える)
const beatQuestNoteLane = (note) => { const sub = Number.isFinite(Number(note && note.subLane)) ? Number(note.subLane) : Number(note && note.lane) * 2; const w = Number(note && note.subLaneWidth) > 0 ? Number(note.subLaneWidth) : 2; return Math.floor((sub + w / 2) / 2); };
const beatQuestGearMul = (fx, note, judgment, slot, streak) => {
  let mul = 1;
  const lane = beatQuestNoteLane(note);
  if (fx.outer !== undefined && slot !== 1) { const outerLane = slot === 0 ? 0 : 5; mul *= lane === outerLane ? fx.outer : fx.inner; } // 中のレーンでは効かない
  if (fx.streak && streak) { if (streak.lane === lane) streak.n += 1; else { streak.lane = lane; streak.n = 0; } mul *= 1 + Math.min(streak.n, 10) * 0.06; }
  const type = note && note.type;
  if (fx.hold !== undefined) mul *= type === 'HOLD' ? fx.hold : type === 'TAP' ? fx.tap : 1;
  if (fx.flick !== undefined) mul *= type === 'FLICK' ? fx.flick : fx.other;
  if (fx.gamble !== undefined) mul *= judgment === 'MARVELOUS' || judgment === 'EXCELLENT' ? fx.gamble : 0;
  return mul;
};

// 1つの判定で戦いを進める。戻り値は演奏画面のライフ(0〜lifeMax)
const beatQuestOnJudge = (cfg, live, note, judgment, ms, lifeMax = typeof RHYTHM_LIFE_MAX === 'number' ? RHYTHM_LIFE_MAX : 1000) => {
  if (!cfg || !live) return lifeMax;
  const hit = beatQuestJudgeHit(judgment);
  const slot = beatQuestSlotOfNote(note);
  const guard = beatQuestGuardAt(cfg, live, ms);
  if (hit) { live.combo += 1; live.hits += 1; live.maxCombo = Math.max(live.maxCombo, live.combo); } else live.combo = 0;
  if (guard) {
    if (hit) {
      live.guarded += 1; beatQuestPush(live, { k: 'guard', slot });
      // 技「かえし」: 守るノーツを叩くと小さく反撃
      const m = cfg.members[slot];
      if (m && Array.isArray(m.arts) && m.arts.includes('counter')) { const v = m.atk * 0.8; live.bossHp = Math.max(0, live.bossHp - v); live.dealt += v; beatQuestPush(live, { k: 'hit', slot, v: Math.max(1, Math.round(v)), weak: false }); }
    }
    else { const mf = (cfg.members[slot] && cfg.members[slot].fx) || {}; const hurt = Math.max(1, Math.round(cfg.bossHit * (mf.guardHurt || 1))); live.guardMissed += 1; live.partyHp = Math.max(0, live.partyHp - hurt); beatQuestPush(live, { k: 'hurt', slot, v: hurt }); }
  } else if (hit) {
    const m = cfg.members[slot] || cfg.members[0];
    const boss = BEAT_QUEST_BOSS_BY_ID[cfg.bossId];
    const weak = boss && boss.weak === m.el ? BEAT_QUEST_WEAK_MUL : 1;
    const rage = ms >= cfg.rageAt ? 0.85 : 1;
    const arts = Array.isArray(m.arts) ? m.arts : [];
    const rally = arts.includes('rally') && live.combo >= 30 ? 1.2 : 1; // 技「のりのり」
    const gm = beatQuestGearMul(m.fx || {}, note, judgment, slot, live.streak[slot]);
    let v = m.atk * (BEAT_QUEST_JUDGE_MUL[judgment] || 0) * beatQuestComboMul(live.combo) * weak * rage * rally * gm;
    live.gauges[slot] = Math.min(1, live.gauges[slot] + 0.03 * (arts.includes('charge') ? 1.3 : 1) * ((m.fx && m.fx.gauge) || 1)); // 技「ためる」・ムーの角笛
    if (live.gauges[slot] >= 1) {
      // 必殺(ゲージが満ちた子が、次に自分の所を叩いたとき)
      live.gauges[slot] = 0; live.skills += 1;
      if (m.skill === 'heal' || (m.fx && m.fx.healSkill)) { const h = Math.round(cfg.partyMax * 0.25); live.partyHp = Math.min(cfg.partyMax, live.partyHp + h); beatQuestPush(live, { k: 'skill', slot, kind: 'heal', v: h }); }
      else if (m.skill === 'stall') { const ng = beatQuestNextGuard(cfg, live, ms); if (ng) live.stalled.add(ng.i); beatQuestPush(live, { k: 'skill', slot, kind: 'stall' }); }
      else { const big = m.atk * 12 * beatQuestComboMul(live.combo) * weak; v += big; beatQuestPush(live, { k: 'skill', slot, kind: 'blast', v: Math.round(big) }); }
    }
    // 倒した後も「追い討ち」でダメージは伸びる(ランキングは今週のボスへ与えた最大ダメージ・r1211-022 Q5)
    const wasUp = live.bossHp > 0;
    live.bossHp = Math.max(0, live.bossHp - v); live.dealt += v;
    beatQuestPush(live, { k: 'hit', slot, v: Math.max(1, Math.round(v)), weak: weak > 1 });
    if (wasUp && live.bossHp <= 0) beatQuestPush(live, { k: 'down' });
  } else if (!hit) {
    live.partyHp = Math.max(0, live.partyHp - cfg.chipHit);
    beatQuestPush(live, { k: 'chip', slot });
  }
  return Math.max(0, Math.min(lifeMax, Math.round((live.partyHp / Math.max(1, cfg.partyMax)) * lifeMax)));
};

// 戦いの後の経験値: 叩いた数(途中でやめた戦いは、そこまでの分)。倒したら少し足す。3体に同じだけ入る
const beatQuestExpGain = (cfg, live, won) => {
  const hits = live && Number.isFinite(Number(live.hits)) ? Number(live.hits) : 0;
  const base = Math.round(hits * 0.4 + (won ? 60 : 0));
  return cfg.members.map(() => base);
};

// 戦いの結果をまとめる(演奏の結果と live から)
const beatQuestSummarize = (cfg, live, result) => {
  const won = !!live && live.bossHp <= 0 && result && result.cleared !== false;
  const dealt = live ? Math.round(live.dealt) : 0;
  return { bossId: cfg.bossId, difficultyId: cfg.difficultyId, won, dealt, bossMax: cfg.bossMax, guarded: live ? live.guarded : 0, guardMissed: live ? live.guardMissed : 0, skills: live ? live.skills : 0, maxCombo: live ? live.maxCombo : 0, exp: beatQuestExpGain(cfg, live || {}, won) };
};

// ── 装備(段3・r1211-022 Q6): マスモン1体に3枠(武器・お守り・飾り) ──
// 中心は「遊び方が変わる」物と「得と引き換え」の物。数字だけ楽になる物は「ふつう」に少しだけ(PLAN.md §4-4)。
// 保存は新しいキー2つ: 持ち物 mh_beat_quest_gear_v1 { items:[{ uid, base, rarity }] } / 付け方 mh_beat_quest_loadout_v1 { [隊員のしまい場所]: { weapon?, charm?, deco? } }
const BEAT_QUEST_GEAR_KEY = 'mh_beat_quest_gear_v1';
const BEAT_QUEST_LOADOUT_KEY = 'mh_beat_quest_loadout_v1';
const BEAT_QUEST_GEAR_MAX = 60;
const BEAT_QUEST_GEAR_SLOTS = Object.freeze([
  Object.freeze({ id: 'weapon', name: '武器' }), Object.freeze({ id: 'charm', name: 'お守り' }), Object.freeze({ id: 'deco', name: '飾り' }),
]);
const BEAT_QUEST_RARITIES = Object.freeze([
  Object.freeze({ id: 'N', name: 'ふつう', weight: 55 }), Object.freeze({ id: 'U', name: 'めずらしい', weight: 30 }),
  Object.freeze({ id: 'R', name: 'レア', weight: 12 }), Object.freeze({ id: 'L', name: '伝説', weight: 3 }),
]);
const BEAT_QUEST_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_RARITIES.map((r) => [r.id, r])));
// gain … 得 / cost … 引き換え(無い物は数字だけの物)。fx の読み方は beatQuestGearFx
const BEAT_QUEST_GEAR_BASES = Object.freeze([
  Object.freeze({ id: 'plain_sword', slot: 'weapon', rarity: 'N', name: '木の剣', art: 'images/monster-icons/face/mocchi.png', fx: { atk: 0.08 }, gain: '攻撃 +8%', cost: '' }),
  Object.freeze({ id: 'plain_charm', slot: 'charm', rarity: 'N', name: '草のお守り', art: 'images/monster-icons/face/plant.png', fx: { hp: 0.1 }, gain: '体力 +10%', cost: '' }),
  Object.freeze({ id: 'twin_bell', slot: 'weapon', rarity: 'U', name: '二刀の鈴', art: 'images/monster-icons/face/zan.png', fx: { outer: 1.5, inner: 0 }, gain: '外側のレーンの攻撃 ×1.5', cost: '内側のレーンは攻撃 0' }),
  Object.freeze({ id: 'combo_gauntlet', slot: 'weapon', rarity: 'U', name: '連打の手甲', art: 'images/monster-icons/face/tiger.png', fx: { streak: 1 }, gain: '同じレーンを続けて叩くほど攻撃が上がる', cost: '別のレーンで戻る' }),
  Object.freeze({ id: 'hold_staff', slot: 'weapon', rarity: 'U', name: '長押しの杖', art: 'images/monster-icons/face/mia.png', fx: { hold: 2, tap: 0.5 }, gain: '長押しの攻撃 ×2', cost: 'タップの攻撃は半分' }),
  Object.freeze({ id: 'flick_wing', slot: 'deco', rarity: 'U', name: 'フリックの羽', art: 'images/monster-icons/face/pixie.png', fx: { flick: 2, other: 0.8 }, gain: 'フリックの攻撃 ×2', cost: 'ほかは ×0.8' }),
  Object.freeze({ id: 'heavy_shield', slot: 'charm', rarity: 'R', name: '重い盾', art: 'images/monster-icons/face/golem.png', fx: { guardHurt: 0.5, atk: -0.2 }, gain: '守るノーツを落としても傷が半分', cost: '攻撃 −20%' }),
  Object.freeze({ id: 'gamble_ring', slot: 'deco', rarity: 'R', name: '賭けの指輪', art: 'images/monster-icons/face/suezo.png', fx: { gamble: 1.6 }, gain: 'MARVELOUS・EXCELLENT の攻撃 ×1.6', cost: 'GREAT 以下は攻撃 0' }),
  Object.freeze({ id: 'heal_flower', slot: 'charm', rarity: 'R', name: '癒しの花', art: 'images/monster-icons/face/plant.png', fx: { healSkill: 1 }, gain: '必殺が体力 25% の回復に変わる', cost: '必殺のダメージは無い' }),
  Object.freeze({ id: 'mu_horn', slot: 'deco', rarity: 'L', name: 'ムーの角笛', art: 'images/enemies/moo.png', fx: { gauge: 1.6, guardMore: 1 }, gain: '必殺のゲージが 1.6倍たまる', cost: 'ボスの攻撃の傷が +30%' }),
  Object.freeze({ id: 'cursed_mask', slot: 'deco', rarity: 'L', name: '呪いの仮面', art: 'images/monster-icons/face/kuromy.png', fx: { drop: 1, curse: 1 }, gain: '戦いの後の落とし物が1つ増える', cost: '守るノーツの時間が長い(呪い)' }),
]);
const BEAT_QUEST_GEAR_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_GEAR_BASES.map((b) => [b.id, b])));

// 持ち物を整える(知らない元・壊れた値は落とす・数の上限)
const beatQuestNormalizeGear = (raw) => {
  const list = raw && Array.isArray(raw.items) ? raw.items : [];
  const seen = new Set(); const items = [];
  for (const it of list) {
    if (!it || typeof it !== 'object' || typeof it.uid !== 'string' || !/^[\w-]{1,40}$/.test(it.uid) || seen.has(it.uid)) continue;
    const b = BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) continue;
    seen.add(it.uid); items.push({ uid: it.uid, base: b.id, rarity: b.rarity, ...(it.isNew === true ? { isNew: true } : {}) });
    if (items.length >= BEAT_QUEST_GEAR_MAX) break;
  }
  return { items };
};
// 付け方を整える(持っていない物・枠の違う物は外す・同じ物を2体に付けない)
const beatQuestNormalizeLoadout = (raw, gear) => {
  const byUid = new Map((gear && gear.items ? gear.items : []).map((it) => [it.uid, it]));
  const used = new Set(); const out = {};
  if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw)) {
    if (!(typeof k === 'string' && (beatQuestSpeciesOf(k) || /^m:[\w:.-]{1,64}$/.test(k))) || !v || typeof v !== 'object') continue;
    const slots = {};
    for (const s of BEAT_QUEST_GEAR_SLOTS) { const it = byUid.get(v[s.id]); if (it && !used.has(it.uid) && BEAT_QUEST_GEAR_BY_ID[it.base].slot === s.id) { slots[s.id] = it.uid; used.add(it.uid); } }
    if (Object.keys(slots).length) out[k] = slots;
  }
  return out;
};
// 隊員1体が付けている装備の効き目をまとめる
const beatQuestGearFx = (loadout, gear, memberKey) => {
  const slots = (loadout && loadout[memberKey]) || {};
  const byUid = new Map((gear && gear.items ? gear.items : []).map((it) => [it.uid, it]));
  const fx = {};
  for (const s of BEAT_QUEST_GEAR_SLOTS) {
    const it = byUid.get(slots[s.id]); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) continue;
    for (const [k, v] of Object.entries(b.fx)) fx[k] = k === 'atk' || k === 'hp' || k === 'drop' ? (fx[k] || 0) + v : v;
  }
  return fx;
};
// 戦いの後の落とし物の候補(3つ・呪いの仮面で4つ)。倒したらレア以上が出やすい。rnd は 0〜1 を返す関数
const beatQuestDropChoices = (won, extra = 0, rnd = Math.random) => {
  const n = 3 + Math.max(0, Math.min(2, Math.floor(Number(extra) || 0)));
  const weights = BEAT_QUEST_RARITIES.map((r) => (won && r.id !== 'N' ? r.weight * 1.8 : r.weight));
  const total = weights.reduce((a, b) => a + b, 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    let x = rnd() * total, rid = 'N';
    for (let k = 0; k < weights.length; k++) { if (x < weights[k]) { rid = BEAT_QUEST_RARITIES[k].id; break; } x -= weights[k]; }
    const pool = BEAT_QUEST_GEAR_BASES.filter((b) => b.rarity === rid && !out.includes(b.id));
    const pick = pool.length ? pool[Math.floor(rnd() * pool.length) % pool.length] : BEAT_QUEST_GEAR_BASES.find((b) => !out.includes(b.id));
    if (pick) out.push(pick.id);
  }
  return out;
};
