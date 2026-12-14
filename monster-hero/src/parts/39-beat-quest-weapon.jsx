// ==================== ビートクエストの血統の専用武器(段1: データと計算だけ・2026-12-14) ====================
// 台帳 r1213-001 追記1〜4(技は「その子自身の技」と「武器の技」の両方から選ぶ・血統ごとの専用武器・1本に技4つ・
//   持ち替えで技が変わる・上手に叩いて熟練がたまるとその武器の上で技が次の段へ進化・同じ武器がどのレア度でも落ちる)。
// 案: docs/progress/beat-quest-design-2026-12-11/LEVEL-AND-TECH-PLAN.md(§1〜3・§5・§6・§10)。決めてほしい事 Q1〜Q7 は先頭(推奨)で作る。
// ここは計算と形だけ(画面・保存の読み書きを持たない)。戦いで使うのは段2・熟練を書くのは段3・落とすのは段4。
// 新しいキー(読み書きは段3から): mh_beat_quest_weapons_v1(専用武器の持ち物と熟練)・mh_beat_quest_wield_v1(隊員ごとの持っている武器)。
//   今の装備のキー(mh_beat_quest_gear_v1・mh_gear_common_*_v1)は消さない・書き換えない。今の武器の枠の3品は「ふつうの武器」として読む(§6)。

const BEAT_QUEST_WEAPONS_KEY = 'mh_beat_quest_weapons_v1';
const BEAT_QUEST_WIELD_KEY = 'mh_beat_quest_wield_v1';
const BEAT_QUEST_WEAPON_BAG_MAX = 120;
const BEAT_QUEST_WEAPON_STAGE_MAX = 9;   // 流れの段(モンヒロバトルの9段)
const BEAT_QUEST_WEAPON_ROLE_LV_MAX = 5; // 形の技・添えの技の熟練の段(1段 +5%・5段まで)

// ── 20の形(§1-2)。n … 通常の流れの始まりの段 / u … 固有の流れの始まりの段 / freq … 出やすさ ──
//   f … 形の技(その形だけの技・レア以上)。habit は今の技の型(sure 精密・eco 省エネ・heavy 重撃・crit 会心・drain 弱体)に寄せる。
//   role は形の技の役目(回復・全体・先に動く などの特別な効き目は、数ラウンド続く強化・弱体 §14 と一緒に足す。今は型の効き目だけ)
const BEAT_QUEST_WEAPON_FORMS = Object.freeze([
  Object.freeze({ id: 'sword', name: '剣', n: 1, u: 1, freq: 'common', f: Object.freeze({ name: '切り返し', habit: 'sure', role: 'sure' }) }),
  Object.freeze({ id: 'dagger', name: '短剣', n: 2, u: 1, freq: 'common', f: Object.freeze({ name: '二段突き', habit: 'eco', role: 'eco' }) }),
  Object.freeze({ id: 'stick', name: 'ばち', n: 1, u: 2, freq: 'common', f: Object.freeze({ name: '連打', habit: 'eco', role: 'tap' }) }),
  Object.freeze({ id: 'bell', name: '鈴', n: 2, u: 2, freq: 'common', f: Object.freeze({ name: '鈴の音', habit: 'eco', role: 'guts' }) }),
  Object.freeze({ id: 'staff', name: '杖', n: 3, u: 2, freq: 'common', f: Object.freeze({ name: '癒しの光', habit: 'sure', role: 'heal' }) }),
  Object.freeze({ id: 'bow', name: '弓', n: 3, u: 3, freq: 'common', f: Object.freeze({ name: '狙い撃ち', habit: 'sure', role: 'outer' }) }),
  Object.freeze({ id: 'gauntlet', name: '手甲', n: 4, u: 3, freq: 'normal', f: Object.freeze({ name: '連撃', habit: 'crit', role: 'streak' }) }),
  Object.freeze({ id: 'spear', name: '槍', n: 4, u: 4, freq: 'normal', f: Object.freeze({ name: '突進', habit: 'crit', role: 'first' }) }),
  Object.freeze({ id: 'flute', name: '笛', n: 5, u: 4, freq: 'normal', f: Object.freeze({ name: '調べ', habit: 'sure', role: 'hold' }) }),
  Object.freeze({ id: 'axe', name: '斧', n: 5, u: 5, freq: 'normal', f: Object.freeze({ name: '叩き割り', habit: 'heavy', role: 'heavy' }) }),
  Object.freeze({ id: 'fan', name: '扇', n: 6, u: 5, freq: 'normal', f: Object.freeze({ name: '風払い', habit: 'sure', role: 'all' }) }),
  Object.freeze({ id: 'whip', name: '鞭', n: 6, u: 6, freq: 'normal', f: Object.freeze({ name: '絡め取り', habit: 'drain', role: 'stall' }) }),
  Object.freeze({ id: 'baton', name: 'タクト', n: 7, u: 6, freq: 'rare', f: Object.freeze({ name: '指揮', habit: 'sure', role: 'cheer' }) }),
  Object.freeze({ id: 'claw', name: '爪', n: 7, u: 7, freq: 'rare', f: Object.freeze({ name: '引き裂き', habit: 'crit', role: 'crit' }) }),
  Object.freeze({ id: 'hammer', name: '大槌', n: 8, u: 7, freq: 'rare', f: Object.freeze({ name: '地鳴り', habit: 'heavy', role: 'all' }) }),
  Object.freeze({ id: 'katana', name: '刀', n: 8, u: 8, freq: 'rare', f: Object.freeze({ name: '居合', habit: 'crit', role: 'flick' }) }),
  Object.freeze({ id: 'chakram', name: '投げ輪', n: 9, u: 8, freq: 'rare', f: Object.freeze({ name: '返し刃', habit: 'heavy', role: 'twice' }) }),
  Object.freeze({ id: 'greatsword', name: '大剣', n: 9, u: 9, freq: 'vrare', f: Object.freeze({ name: '断ち切り', habit: 'heavy', role: 'heavy' }) }),
  Object.freeze({ id: 'tome', name: '魔導書', n: 7, u: 9, freq: 'vrare', f: Object.freeze({ name: '詠唱', habit: 'heavy', role: 'element' }) }),
  Object.freeze({ id: 'scythe', name: '鎌', n: 9, u: 7, freq: 'vrare', f: Object.freeze({ name: '刈り取り', habit: 'drain', role: 'drain' }) }),
]);
const BEAT_QUEST_WEAPON_FORM_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_FORMS.map((f) => [f.id, f])));
// 出やすさの重み(よく出る 6形・ふつう 6形・まれ 5形・とてもまれ 3形)
const BEAT_QUEST_WEAPON_FREQ_W = Object.freeze({ common: 10, normal: 5, rare: 2, vrare: 1 });

// ── 添えの技(④・エピック以上で初めから・ふつう/レアは改造で付け足す)。属性・全体・ガッツ・守りから1つ ──
const BEAT_QUEST_WEAPON_EXTRAS = Object.freeze([
  Object.freeze({ id: 'el', name: '属性の一撃', habit: 'heavy', role: 'element' }),
  Object.freeze({ id: 'all', name: '総攻撃', habit: 'sure', role: 'all' }),
  Object.freeze({ id: 'guts', name: '気合いの拍', habit: 'eco', role: 'guts' }),
  Object.freeze({ id: 'guard', name: '守りの構え', habit: 'sure', role: 'guard' }),
]);
const BEAT_QUEST_WEAPON_EXTRA_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_EXTRAS.map((x) => [x.id, x])));

// ── レア度で変わる物(§1-3)。id は今の装備と同じ N・U・R・L(名前と色は BEAT_GEAR_RARITIES) ──
//   atk … 武器の攻撃 / slots … 技の枠 / off … 流れの技の始まりの段(形の段から)/ cap … 進化の上限(形の段から・9まで)/ add … 改造の付け足しの回数
const BEAT_QUEST_WEAPON_RARITY = Object.freeze({
  N: Object.freeze({ atk: 0.06, slots: Object.freeze(['n', 'u']), off: -2, cap: 0, add: 2, insc: Object.freeze([0, 1]), w: 55 }),
  U: Object.freeze({ atk: 0.10, slots: Object.freeze(['n', 'u', 'f']), off: -1, cap: 1, add: 1, insc: Object.freeze([1, 2]), w: 30 }),
  R: Object.freeze({ atk: 0.14, slots: Object.freeze(['n', 'u', 'f', 'x']), off: 0, cap: 2, add: 0, insc: Object.freeze([2, 3]), w: 12 }),
  L: Object.freeze({ atk: 0.18, slots: Object.freeze(['n', 'u', 'f', 'x', 'L']), off: 0, cap: 3, add: 0, insc: Object.freeze([3, 3]), w: 3 }),
});
const BEAT_QUEST_WEAPON_SLOTS = Object.freeze(['n', 'u', 'f', 'x', 'L']);
const BEAT_QUEST_WEAPON_SLOT_NAME = Object.freeze({ n: '通常', u: '固有', f: '形の技', x: '添えの技', L: '伝説の技' });

// ── 段 → 譜面の段と威力(§2・§3-3) ──
// 譜面の段(1〜5): 通常 1・2 → 1 / 3・4 → 2 / 5・6 → 3 / 7・8 → 4 / 9 → 5。固有 1〜3 → 3 / 4〜6 → 4 / 7〜9 → 5
const beatQuestWeaponDanOf = (flow, stage) => {
  const s = Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(stage)) || 1));
  return flow === 'u' || flow === 'L' ? (s <= 3 ? 3 : s <= 6 ? 4 : 5) : Math.min(5, Math.ceil(s / 2));
};
// 威力。設計 §3-3 の満点(段1 12・段2 21・段3 35・段4 54・段5 80)を、今の攻める番の倍率(満点 ×1.5・r1213-001 追記37)で割り戻した値。
//   同じ譜面の段の中では、流れの段が上の方が +10%(例: 通常の段7 と 8 はどちらも譜面の段4 で、段8 が少し強い)
const BEAT_QUEST_WEAPON_DAN_POWER = Object.freeze([0, 8, 14, 24, 36, 53]);
const BEAT_QUEST_WEAPON_DAN_GUTS = Object.freeze([0, 14, 20, 26, 34, 44]);
const beatQuestWeaponFirstStageOf = (flow, dan) => { for (let s = 1; s <= BEAT_QUEST_WEAPON_STAGE_MAX; s++) if (beatQuestWeaponDanOf(flow, s) === dan) return s; return 1; };
const beatQuestWeaponPowerOf = (flow, stage) => {
  const dan = beatQuestWeaponDanOf(flow, stage);
  const up = Math.max(0, Math.floor(Number(stage) || 1) - beatQuestWeaponFirstStageOf(flow, dan));
  return Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * (1 + 0.1 * up));
};
// 譜面の段から技の★(今の譜面の重さ・倍率の表 BEAT_QUEST_TECH_CURVE の 1〜3 に合わせる)
const beatQuestWeaponStarsOf = (dan) => (dan <= 1 ? 1 : dan <= 3 ? 2 : 3);

// ── 30種の技の名前(モンヒロバトルの通常攻撃9段 HERO_ATK_NAMES・固有技9段 ALL_PLAYER_MONSTERS[種].unique.names) ──
const beatQuestWeaponNamesOf = (sp) => {
  const n = typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES && Array.isArray(HERO_ATK_NAMES[sp]) ? HERO_ATK_NAMES[sp] : null;
  const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  const u = m && m.unique && Array.isArray(m.unique.names) ? m.unique.names : null;
  return n && n.length >= 9 && u && u.length >= 9 ? { n, u } : null;
};
// 専用武器を持てる子(技の名前が両方そろっている子・ジャックは音楽の技を18に広げてから)
const beatQuestWeaponSpecies = () => (typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES ? Object.keys(HERO_ATK_NAMES).filter((sp) => !!beatQuestWeaponNamesOf(sp)) : []);
const beatQuestWeaponMonName = (sp) => {
  const m = typeof beatQuestMonOf === 'function' ? beatQuestMonOf(sp) : typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  return (m && m.name) || sp;
};
const beatQuestWeaponName = (w) => { const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form]; return f ? `${beatQuestWeaponMonName(w.sp)}の${f.name}` : ''; };

// ── 段の幅(§1-3) ──
const beatQuestWeaponClampStage = (s) => Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(s)) || 1));
// 始まりの段(形の段 + レア度の差)。伝説の技は固有の流れの始まりの段の1つ上
const beatQuestWeaponStartStage = (form, rarity, slot) => {
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[form], R = BEAT_QUEST_WEAPON_RARITY[rarity]; if (!f || !R) return 1;
  if (slot === 'L') return beatQuestWeaponClampStage(f.u + 1);
  return beatQuestWeaponClampStage((slot === 'u' ? f.u : f.n) + R.off);
};
// 進化の上限(形の段 + レア度の上げ幅 + ★の上げ幅・9まで)。形の技・添えの技は熟練の段の上限
const beatQuestWeaponCapStage = (w, slot) => {
  if (slot === 'f' || slot === 'x') return BEAT_QUEST_WEAPON_ROLE_LV_MAX;
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form], R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity]; if (!f || !R) return 1;
  const star = Math.max(0, Math.min(2, (Math.floor(Number(w.star)) || 1) - 1));
  if (slot === 'L') return beatQuestWeaponClampStage(f.u + 1 + R.cap + star);
  return beatQuestWeaponClampStage((slot === 'u' ? f.u : f.n) + R.cap + star);
};

// ── 熟練(§3-1) ──
// 1回の技の成績から熟練(60% 未満 0 / 60〜80% 1 / 80〜90% 2 / 90〜95% 3 / 95% 以上 4・フルコンボで +1)
const beatQuestMasteryGain = (rate, full = false) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  const g = r < 0.6 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 0.95 ? 3 : 4;
  return g + (g > 0 && full === true ? 1 : 0);
};
// 次の段まで要る熟練(20 × いまの段)。形の技・添えの技は熟練の段(0〜5)を「いまの段 = 熟練の段 + 1」として数える
const beatQuestMasteryNeed = (stage) => 20 * Math.max(1, Math.floor(Number(stage)) || 1);

// 技1つ分を足す。返すのは新しい武器と、段が上がったか(上がった時は from → to)。上限に着いたら熟練は止める(あふれは捨てる)
const beatQuestWeaponAddMastery = (w0, slot, gain) => {
  const g = Math.max(0, Math.floor(Number(gain)) || 0);
  if (!w0 || !Array.isArray(w0.techs) || !g) return { weapon: w0, up: null };
  const w = { ...w0, techs: w0.techs.map((t) => ({ ...t })) };
  const t = w.techs.find((x) => x.slot === slot); if (!t) return { weapon: w0, up: null };
  const role = slot === 'f' || slot === 'x';
  const cap = beatQuestWeaponCapStage(w, slot);
  let lv = role ? t.lv || 0 : t.stage, m = (t.mastery || 0) + g; const from = lv;
  while (lv < cap && m >= beatQuestMasteryNeed(role ? lv + 1 : lv)) { m -= beatQuestMasteryNeed(role ? lv + 1 : lv); lv += 1; }
  if (lv >= cap) m = 0;
  if (role) t.lv = lv; else {
    // 選んでいた段がいちばん上だったら、進化した段をそのまま選ぶ。前の段を選んでいた人はそのまま(§3-2)
    if (!Number.isFinite(t.pick) || t.pick >= t.stage) t.pick = lv;
    t.stage = lv;
  }
  t.mastery = m;
  return { weapon: w, up: lv > from ? { slot, from, to: lv } : null };
};
// 使う段を選ぶ(進化した後も前の段を選べる・§3-2 Q4 ①)。始まりの段より下・いまの段より上は選べない
const beatQuestWeaponPick = (w0, slot, stage) => {
  if (!w0 || !Array.isArray(w0.techs) || slot === 'f' || slot === 'x') return w0;
  const t0 = w0.techs.find((x) => x.slot === slot); if (!t0) return w0;
  const lo = beatQuestWeaponStartStage(w0.form, w0.rarity, slot);
  const s = Math.max(lo, Math.min(t0.stage, Math.floor(Number(stage)) || t0.stage));
  return { ...w0, techs: w0.techs.map((t) => (t.slot === slot ? { ...t, pick: s } : t)) };
};

// ── 戦いで使う技の形(段2 で使う)。今の技表と同じ形 { id, name, kind, dist, power, guts, rank, habit } に dan・stars・from を足す ──
//   id は「武器の uid:枠」。同じ子が別の武器に持ち替えても、技の id がぶつからない
const BEAT_QUEST_WEAPON_TECH_RE = /^wq:([\w-]{1,40}):(n|u|f|x|L)$/;
const beatQuestWeaponTechId = (uid, slot) => `wq:${uid}:${slot}`;
// わざのランク(社長 12/14・案R1)。段から(通常の流れ 1・2→1 … 9→5・固有の流れ 1〜3→3 / 4〜6→4 / 7〜9→5)。
//   名前の家族(頭の 大・超・メガ・ギガ・テラ などを外した語が同じわざ)は、段の順(通常 1〜9 → 固有 1〜9)に必ず上がるように、上がらない所だけ1つ上げる(5まで)。
//   上げた後も、同じ流れの中で後ろの段は前の段より下げない。
//   下書きの道具 tools/mode/beat-quest-tech-kind-draft.js と同じ決め方(beat-quest-weapon-check.js が突き合わせる)
const BEAT_QUEST_WEAPON_NAME_PRE = Object.freeze(['超炎', '超蒼炎', '超', '大', 'メガ', 'ギガ', 'テラ', 'コズミック', 'コズミッグ', 'ビッグ', 'ダブル', 'トリプル', 'ドリル']);
const beatQuestWeaponStem = (n) => { for (const p of BEAT_QUEST_WEAPON_NAME_PRE) if (n.startsWith(p) && n.length > p.length + 1) return n.slice(p.length); return n; };
const BEAT_QUEST_WEAPON_RANKS = {}; // 種族 → [通常 1〜9, 固有 1〜9] のランク(使う時に作ってためる)
const beatQuestWeaponRankOf = (sp, flow, stage) => {
  const s = beatQuestWeaponClampStage(stage);
  const names = beatQuestWeaponNamesOf(sp); if (!names) return beatQuestWeaponDanOf(flow, s);
  if (!BEAT_QUEST_WEAPON_RANKS[sp]) {
    const rows = [...names.n.slice(0, 9).map((n, i) => ['n', i + 1, n]), ...names.u.slice(0, 9).map((n, i) => ['u', i + 1, n])];
    const rk = rows.map(([f2, s2]) => beatQuestWeaponDanOf(f2, s2)), fam = {};
    rows.forEach(([, , n], i) => { const k = beatQuestWeaponStem(n); (fam[k] = fam[k] || []).push(i); });
    // 家族で上げる → 同じ流れで後ろの段が下がらないようにそろえる、を変わらなくなるまで
    for (let loop = 0, moved = true; moved && loop < 20; loop++) {
      moved = false;
      for (const list of Object.values(fam)) for (let j = 1; j < list.length; j++) { const a = list[j - 1], b = list[j]; if (rk[b] <= rk[a] && rk[a] < 5) { rk[b] = rk[a] + 1; moved = true; } }
      for (const o of [0, 9]) for (let i = o + 1; i < o + 9; i++) if (rk[i] < rk[i - 1]) { rk[i] = rk[i - 1]; moved = true; }
    }
    BEAT_QUEST_WEAPON_RANKS[sp] = rk;
  }
  return BEAT_QUEST_WEAPON_RANKS[sp][(flow === 'n' ? 0 : 9) + s - 1];
};
// 追加の効果の熟練 fxMastery(0〜5・r1213-001 追記47 案A): 流れのわざは「選んでいる段 − 始まりの段」・形のわざ/添えのわざは熟練の段 lv。
//   今の進化と同じ物差し(保存は今の techs[].stage・pick・lv をそのまま読む・新しいキーは作らない)。上限の段が始まりと同じ武器は 0 のまま
const beatQuestWeaponTechOf = (w, slot) => {
  if (!w || !Array.isArray(w.techs)) return null;
  const t = w.techs.find((x) => x.slot === slot); if (!t) return null;
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[w.form]; const names = beatQuestWeaponNamesOf(w.sp); if (!f || !names) return null;
  const id = beatQuestWeaponTechId(w.uid, slot);
  if (slot === 'n' || slot === 'u' || slot === 'L') {
    const flow = slot === 'n' ? 'n' : 'u';
    const s = beatQuestWeaponClampStage(Number.isFinite(t.pick) ? t.pick : t.stage);
    // ランク(名前の家族で上げた所はその値)は、見せ方・成績の曲線・譜面の難しさ(dan)に使う。威力とガッツは段のまま
    //   (上げた所でいきなり強くならない。ピクシーの固有の流れは段2からランク5になるが、威力は段2の物)
    const dan = beatQuestWeaponRankOf(w.sp, flow, s), dan0 = beatQuestWeaponDanOf(flow, s);
    return { id, name: (flow === 'n' ? names.n : names.u)[s - 1], kind: flow === 'n' ? 'pow' : 'wise', dist: [1], power: Math.round(beatQuestWeaponPowerOf(flow, s) * (slot === 'L' ? 1.1 : 1)),
      guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan0], rank: dan, habit: flow === 'n' ? f.f.habit : 'crit', dan, stars: beatQuestWeaponStarsOf(dan), slot, stage: s, from: 'weapon', sp: w.sp, rarity: w.rarity,
      fxMastery: Math.max(0, Math.min(5, s - beatQuestWeaponStartStage(w.form, w.rarity, slot))) };
  }
  // 形の技・添えの技: 段は形の通常の流れの段の譜面。威力は熟練の段ごとに +5%
  // 新しく作ったわざ(BEAT_QUEST_NEW_TECHS・社長 12/14)がある子は、形のわざがそのわざになる(役目は種類から)
  const nt = slot === 'f' && typeof BEAT_QUEST_NEW_TECHS === 'object' && Array.isArray(BEAT_QUEST_NEW_TECHS[w.sp]) && BEAT_QUEST_NEW_TECHS[w.sp][0];
  const base = nt ? { name: nt[0], habit: f.f.habit, role: BEAT_QUEST_ROLE_OF_SORT[nt[1]] || f.f.role } : slot === 'f' ? f.f : BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id]; if (!base) return null;
  const dan = Math.max(1, Math.min(5, beatQuestWeaponDanOf('n', f.n)));
  const lv = Math.max(0, Math.min(BEAT_QUEST_WEAPON_ROLE_LV_MAX, Math.floor(Number(t.lv)) || 0));
  return { id, name: base.name, kind: base.role === 'all' ? 'wise' : 'pow', dist: base.role === 'all' ? [3] : [1], power: Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * 1.05 * (1 + 0.05 * lv)),
    guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan], rank: dan, habit: base.habit, role: base.role, dan, stars: beatQuestWeaponStarsOf(dan), slot, lv, from: 'weapon', sp: w.sp, rarity: w.rarity, fxMastery: lv };
};
// 武器の技の全部(枠の順)
const beatQuestWeaponTechs = (w) => (w && Array.isArray(w.techs) ? BEAT_QUEST_WEAPON_SLOTS.map((s) => beatQuestWeaponTechOf(w, s)).filter(Boolean) : []);

// ── 武器の戦いの数字(攻撃 + レア度 × 強化 × ★)。強化の1段・★の伸びは今の鍛冶場と同じ(BEAT_QUEST_FORGE) ──
const beatQuestWeaponFx = (w) => {
  const R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity]; if (!R) return {};
  const F = typeof BEAT_QUEST_FORGE === 'object' && BEAT_QUEST_FORGE ? BEAT_QUEST_FORGE : { stepUp: 0.08, starUp: 0.3, plusMax: 10 };
  const plus = Math.max(0, Math.min(F.plusMax, Math.floor(Number(w.plus)) || 0)), star = Math.max(1, Math.min(3, Math.floor(Number(w.star)) || 1));
  return { atk: Math.round(R.atk * (1 + F.stepUp * plus) * (1 + F.starUp * (star - 1)) * 1000) / 1000 };
};

// ── 落とし物の作り(段4 で使う)。形は出やすさの重み・レア度は今の重み。sp は落ちる場所が決める ──
const beatQuestWeaponPickW = (list, rnd) => { const sum = list.reduce((n, x) => n + x.w, 0); let r = rnd() * sum; for (const x of list) { r -= x.w; if (r < 0) return x.v; } return list[list.length - 1].v; };
const beatQuestWeaponRollForm = (rnd = Math.random, freqs = null) => beatQuestWeaponPickW(BEAT_QUEST_WEAPON_FORMS.filter((f) => !freqs || freqs.includes(f.freq)).map((f) => ({ v: f.id, w: BEAT_QUEST_WEAPON_FREQ_W[f.freq] })), rnd);
const beatQuestWeaponRollRarity = (rnd = Math.random, min = 'N') => {
  const lo = ['N', 'U', 'R', 'L'].indexOf(min);
  return beatQuestWeaponPickW(['N', 'U', 'R', 'L'].filter((_, i) => i >= Math.max(0, lo)).map((id) => ({ v: id, w: BEAT_QUEST_WEAPON_RARITY[id].w })), rnd);
};
// 1本を作る。添えの技はエピック以上で、4つから1つ(厳選の的)
const beatQuestWeaponMake = ({ uid, sp, form, rarity }, rnd = Math.random) => {
  const R = BEAT_QUEST_WEAPON_RARITY[rarity]; if (!R || !BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  const techs = R.slots.map((slot) => {
    if (slot === 'f') return { slot, lv: 0, mastery: 0 };
    if (slot === 'x') return { slot, id: BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id, lv: 0, mastery: 0 };
    const s = beatQuestWeaponStartStage(form, rarity, slot);
    return { slot, stage: s, pick: s, mastery: 0 };
  });
  return { uid: String(uid), sp, form, rarity, plus: 0, star: 1, insc: [], lock: false, isNew: true, techs };
};

// ── 倒した敵から落ちる専用武器(段4・設計 §4「この武器が出たからこの子を使ってみたい」) ──
// 倒した敵の種族の専用武器が、落とし物の候補の1つ(いちばん後ろ)に入る。負けた時・専用武器の無い種族(音を食べる影など)からは落ちない。
//   rate … 落ちる割合(ボスは確定)/ forms … 出る形の出やすさ(手下・エリートは「よく出る・ふつう」の形だけ・ボスは全部)/ min … いちばん低いレア度
const BEAT_QUEST_WEAPON_DROP = Object.freeze({
  minion: Object.freeze({ rate: 0.2, forms: Object.freeze(['common', 'normal']), min: 'N' }),
  elite: Object.freeze({ rate: 0.5, forms: Object.freeze(['common', 'normal']), min: 'N' }),
  mimic: Object.freeze({ rate: 0.5, forms: null, min: 'U' }),
  boss: Object.freeze({ rate: 1, forms: null, min: 'U' }),
});
// 候補の印(run.drop に入る字。装備の土台の id と混ざらないよう w: で始める)。w:種族:形:レア度[:添えの技]。
//   戦いの状態は保存しないので、この字も保存されない(持ち物へ入るのは beatQuestWeaponFromDrop で作った1本だけ)
const BEAT_QUEST_WEAPON_DROP_RE = /^w:([A-Za-z0-9_]{1,30}):([a-z]{1,12}):(N|U|R|L)(?::([a-z]{1,8}))?$/;
const beatQuestWeaponDropOf = (id) => {
  const m = typeof id === 'string' ? BEAT_QUEST_WEAPON_DROP_RE.exec(id) : null; if (!m) return null;
  const [, sp, form, rarity, x] = m;
  if (!BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  if (x && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[x]) return null;
  return { sp, form, rarity, x: x || '' };
};
const beatQuestIsWeaponDrop = (id) => !!beatQuestWeaponDropOf(id);
// 倒した敵(foe.kind・foe.sp)から落ちる1本を決める。落ちなければ ''
// weekFirst … 今週のボスを、その週に初めて倒した時(設計 §4「週の初めて倒した時にエピック以上が確定」)。レア度の下限をエピック(R)に上げる
const BEAT_QUEST_WEAPON_WEEK_FIRST_MIN = 'R';
// aim … 修行の場で選んだ「狙う子」(窓口の判断 12/14 案A)。その子が手下・エリートで出た時は落ちる割合 ×1.5(主はもとから必ず落ちる)
const BEAT_QUEST_WEAPON_AIM_MUL = 1.5;
const beatQuestWeaponDropRoll = ({ foe, won, weekFirst = false, aim = '' }, rnd = Math.random) => {
  const D = foe && BEAT_QUEST_WEAPON_DROP[foe.kind];
  if (!won || !D || !beatQuestWeaponNamesOf(foe.sp)) return '';
  const rate = aim && foe.sp === aim ? Math.min(1, D.rate * BEAT_QUEST_WEAPON_AIM_MUL) : D.rate;
  if (rate < 1 && rnd() >= rate) return '';
  const first = !!weekFirst && foe.kind === 'boss';
  const form = beatQuestWeaponRollForm(rnd, D.forms), rarity = beatQuestWeaponRollRarity(rnd, first ? BEAT_QUEST_WEAPON_WEEK_FIRST_MIN : D.min);
  const x = BEAT_QUEST_WEAPON_RARITY[rarity].slots.includes('x') ? BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id : '';
  return `w:${foe.sp}:${form}:${rarity}${x ? `:${x}` : ''}`;
};
// 候補の印から1本を作る(札に出した技と同じ物ができる)。uid が無ければ見せるだけの1本
const beatQuestWeaponFromDrop = (id, uid = 'drop') => {
  const d = beatQuestWeaponDropOf(id); if (!d) return null;
  const w = beatQuestWeaponMake({ uid, sp: d.sp, form: d.form, rarity: d.rarity }, () => 0); if (!w) return null;
  return d.x ? { ...w, techs: w.techs.map((t) => (t.slot === 'x' ? { ...t, id: d.x } : t)) } : w;
};

// ── 保存の形の正規化(§10・読み書きは段3)。壊れた1品は読まない(ほかは残す)。数は型を確かめてから使う ──
const beatQuestWeaponNum = (v, lo, hi, d) => (Number.isFinite(Number(v)) && v !== null && v !== '' && typeof v !== 'boolean' ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d);
const beatQuestNormalizeWeapon = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const uid = typeof raw.uid === 'string' && /^[\w-]{1,40}$/.test(raw.uid) ? raw.uid : null;
  const sp = typeof raw.sp === 'string' && beatQuestWeaponNamesOf(raw.sp) ? raw.sp : null;
  const form = typeof raw.form === 'string' && BEAT_QUEST_WEAPON_FORM_BY_ID[raw.form] ? raw.form : null;
  const rarity = typeof raw.rarity === 'string' && BEAT_QUEST_WEAPON_RARITY[raw.rarity] ? raw.rarity : null;
  if (!uid || !sp || !form || !rarity) return null;
  const w = { uid, sp, form, rarity, plus: beatQuestWeaponNum(raw.plus, 0, 10, 0), star: beatQuestWeaponNum(raw.star, 1, 3, 1),
    insc: Array.isArray(raw.insc) ? (typeof beatQuestNormalizeInsc === 'function' ? beatQuestNormalizeInsc(raw.insc) : []) : [], lock: raw.lock === true, isNew: raw.isNew === true, techs: [] };
  // 枠: レア度の枠 + 改造で付け足した枠(③④・ふつうは2回・レアは1回まで)。同じ枠は1つ
  const R = BEAT_QUEST_WEAPON_RARITY[rarity], seen = new Set();
  const allowed = new Set([...R.slots, ...(R.add >= 1 ? ['x'] : []), ...(R.add >= 2 ? ['f'] : [])]);
  for (const t of Array.isArray(raw.techs) ? raw.techs : []) {
    if (!t || typeof t !== 'object' || !allowed.has(t.slot) || seen.has(t.slot)) continue;
    if (t.slot === 'x' && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id]) continue;
    seen.add(t.slot);
    if (t.slot === 'f' || t.slot === 'x') { const lv = beatQuestWeaponNum(t.lv, 0, BEAT_QUEST_WEAPON_ROLE_LV_MAX, 0); w.techs.push({ slot: t.slot, ...(t.slot === 'x' ? { id: t.id } : {}), lv, mastery: lv >= BEAT_QUEST_WEAPON_ROLE_LV_MAX ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0) }); continue; }
    const lo = beatQuestWeaponStartStage(form, rarity, t.slot), cap = beatQuestWeaponCapStage(w, t.slot);
    const stage = Math.max(lo, Math.min(cap, beatQuestWeaponNum(t.stage, 1, 9, lo)));
    const pick = Math.max(lo, Math.min(stage, beatQuestWeaponNum(t.pick, 1, 9, stage)));
    w.techs.push({ slot: t.slot, stage, pick, mastery: stage >= cap ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0) });
  }
  // 流れの2つ(①②)は武器の芯。無ければ始まりの段で補う(伝説の技も同じ)
  for (const slot of R.slots) if (!seen.has(slot) && slot !== 'f' && slot !== 'x') { const s = beatQuestWeaponStartStage(form, rarity, slot); w.techs.push({ slot, stage: s, pick: s, mastery: 0 }); }
  w.techs.sort((a, b) => BEAT_QUEST_WEAPON_SLOTS.indexOf(a.slot) - BEAT_QUEST_WEAPON_SLOTS.indexOf(b.slot));
  return w;
};
// 今の武器の枠の物(木の剣など)を「ふつうの武器」として持つときの熟練(§6)。どの子も持てる・①通常の流れ 段1〜2 で始まり、進化で段3まで
const BEAT_QUEST_PLAIN_WEAPON = Object.freeze({ start: 1, cap: 3 });
const beatQuestNormalizePlainMastery = (raw) => {
  const stage = beatQuestWeaponNum(raw && raw.stage, BEAT_QUEST_PLAIN_WEAPON.start, BEAT_QUEST_PLAIN_WEAPON.cap, BEAT_QUEST_PLAIN_WEAPON.start);
  return { stage, pick: Math.max(1, Math.min(stage, beatQuestWeaponNum(raw && raw.pick, 1, 9, stage))), mastery: stage >= BEAT_QUEST_PLAIN_WEAPON.cap ? 0 : beatQuestWeaponNum(raw && raw.mastery, 0, 9999, 0) };
};
const beatQuestNormalizeWeapons = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const items = [], seen = new Set();
  for (const x of Array.isArray(src.items) ? src.items : []) { const w = beatQuestNormalizeWeapon(x); if (w && !seen.has(w.uid) && items.length < BEAT_QUEST_WEAPON_BAG_MAX) { seen.add(w.uid); items.push(w); } }
  // 技の譜(分解で出る・入れ替えの素材 §5): { 形の id か添えの技の id: 数 }
  const scores = {};
  if (src.scores && typeof src.scores === 'object') for (const [k, v] of Object.entries(src.scores)) if ((BEAT_QUEST_WEAPON_FORM_BY_ID[k] || BEAT_QUEST_WEAPON_EXTRA_BY_ID[k]) && beatQuestWeaponNum(v, 0, 9999, 0) > 0) scores[k] = beatQuestWeaponNum(v, 0, 9999, 0);
  // ふつうの武器の熟練: { 今の装備の uid: { stage, pick, mastery } }
  const plain = {};
  if (src.plain && typeof src.plain === 'object') for (const [k, v] of Object.entries(src.plain)) if (/^[\w-]{1,40}$/.test(k) && v && typeof v === 'object') plain[k] = beatQuestNormalizePlainMastery(v);
  return { v: 1, items, scores, plain };
};
// 隊員ごとの持っている専用武器 { 隊員の鍵: 武器の uid }。持ち物に無い uid・その子が持てない武器は読まない(今の装備の武器の枠へ戻る)
//   spOf … 隊員の鍵から種族を引く関数(育てたマスモンの鍵 m:〜 は種族が字に入っていないので、呼ぶ側が渡す)
const beatQuestNormalizeWield = (raw, weapons, spOf = null) => {
  const out = {}; if (!raw || typeof raw !== 'object') return out;
  const byUid = new Map(((weapons && weapons.items) || []).map((w) => [w.uid, w]));
  for (const [k, uid] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || typeof uid !== 'string') continue;
    const w = byUid.get(uid); if (!w) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    if (sp && sp !== w.sp) continue;
    out[k] = uid;
  }
  // 同じ1本を2体で持たない(先の鍵を残す)
  const used = new Set(); for (const k of Object.keys(out)) { if (used.has(out[k])) delete out[k]; else used.add(out[k]); }
  return out;
};
// その隊員がいま持っている専用武器(無ければ null)
const beatQuestWieldOf = (wield, weapons, memberKey, sp) => {
  const uid = wield && typeof wield === 'object' ? wield[memberKey] : null; if (!uid) return null;
  const w = ((weapons && weapons.items) || []).find((x) => x.uid === uid) || null;
  return w && (!sp || w.sp === sp) ? w : null;
};

// ── サブ武器(社長 12/14 案A・LEVEL-AND-TECH-PLAN.md §16-3) ──
// メインの1本のほかに3本まで。サブ1本につき、その武器の ①通常 か ②固有 のどちらか選んだ方のわざを1つ(威力はメインと同じ)。
// 社長 12/14「サブのわざの威力は変えずに、装備したときのステータスへの影響を変えたほうが良さそう」: 差はステータスの上乗せで付ける。
// サブ1本の数字(攻撃・あとで足す体力や刻印の数字も)は、その武器の数字の 30% だけ効く(stat)。熟練はサブで使ったわざにもたまる(わざの id がメインと同じ形なので段3の書き方がそのまま効く)。
// 新しいキー(読み書きは段3から): mh_beat_quest_wield_sub_v1 { 隊員の鍵: [{ u: 武器の uid, s: 'n'|'u' }] }。メインの持ち方 mh_beat_quest_wield_v1 は変えない
const BEAT_QUEST_WIELD_SUB_KEY = 'mh_beat_quest_wield_sub_v1';
const BEAT_QUEST_SUB = Object.freeze({ max: 3, stat: 0.3, slots: Object.freeze(['n', 'u']) });
// 持ち物に無い・その子が持てない・メインと同じ・ほかの子が持っている武器は読まない。並びは先の物を残す
const beatQuestNormalizeWieldSub = (raw, weapons, wield = {}, spOf = null) => {
  const out = {}; if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const byUid = new Map(((weapons && weapons.items) || []).map((w) => [w.uid, w]));
  const used = new Set(Object.values(wield && typeof wield === 'object' ? wield : {}).filter((u) => typeof u === 'string'));
  for (const [k, list] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || !Array.isArray(list)) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    const main = wield && typeof wield[k] === 'string' ? byUid.get(wield[k]) : null;
    const mine = [];
    for (const x of list) {
      if (mine.length >= BEAT_QUEST_SUB.max || !x || typeof x !== 'object' || typeof x.u !== 'string') continue;
      const w = byUid.get(x.u); if (!w || used.has(w.uid)) continue;
      if ((sp && sp !== w.sp) || (main && main.sp !== w.sp)) continue;
      used.add(w.uid); mine.push({ u: w.uid, s: BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n' });
    }
    if (mine.length) out[k] = mine;
  }
  return out;
};
// その隊員のサブ武器 [{ w, s }](持ち物に無い物・ほかの種族の物は飛ばす)
const beatQuestSubOf = (sub, weapons, memberKey, sp) => {
  const list = sub && typeof sub === 'object' && Array.isArray(sub[memberKey]) ? sub[memberKey] : [];
  const byUid = new Map(((weapons && weapons.items) || []).map((w) => [w.uid, w]));
  return list.slice(0, BEAT_QUEST_SUB.max).map((x) => ({ w: x && byUid.get(x.u), s: x && BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n' })).filter((x) => x.w && (!sp || x.w.sp === sp));
};
// サブのわざ(sub の印だけ)。威力・譜面の段・ガッツはメインで持つときと同じ(強いわざは難しいまま)
const beatQuestSubTech = (w, s) => { const t = beatQuestWeaponTechOf(w, s); return t ? { ...t, sub: true } : null; };
// サブの数字の上乗せ { atk, … }(その武器の数字 × 30% の合計)。メインと同じ系統として装備の上限の中に入る
//   足すのは足し算の数字(BEAT_QUEST_FX_SUM_KEYS)だけ。有る/無しの印(gamble・healer・chain など)は 30% にしない(ミハリ 12/14 の気がかり)
const beatQuestSubSumKey = (k) => (typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS.includes(k) : k === 'atk' || k === 'hp' || k === 'guardUp');
const beatQuestSubFx = (subs) => {
  const out = {};
  for (const x of subs) for (const [k, v] of Object.entries(beatQuestWeaponFx(x.w))) if (Number.isFinite(v) && beatQuestSubSumKey(k)) out[k] = (out[k] || 0) + v * BEAT_QUEST_SUB.stat;
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 1000) / 1000;
  return out;
};
// 専用武器の状態 { weapons, wield, wsub, wkeep, wok }(BEAT_QUEST_STORE が読む・段3から書く)。隊員の鍵から種族を引けない子は種族を確かめない
//   wkeep … 保存にあるが今は読めない武器(先の版で増えた種族など)。書くときは後ろへそのまま戻す(消さない)
//   wok … 3つのキーがどれも「無い」か「物の形」で読めたか。false のときは書かない(読めない時に既定値で上書きしない・ミハリ 12/14)
const beatQuestWeaponState = (wRaw, wieldRaw, subRaw, party, readOk = true) => {
  const weapons = beatQuestNormalizeWeapons(wRaw);
  const members = party && Array.isArray(party.members) ? party.members : [];
  const spOf = (k) => { const m = members.find((x) => beatQuestMemberKey(x) === k); return m ? m.sp : null; };
  const wield = beatQuestNormalizeWield(wieldRaw, weapons, spOf);
  const got = new Set(weapons.items.map((w) => w.uid));
  const wkeep = wRaw && Array.isArray(wRaw.items) ? wRaw.items.filter((x) => x && typeof x === 'object' && !(typeof x.uid === 'string' && got.has(x.uid))).slice(0, BEAT_QUEST_WEAPON_BAG_MAX) : [];
  const shape = (v) => v === null || v === undefined || (typeof v === 'object' && !Array.isArray(v));
  const wok = readOk === true && shape(wRaw) && shape(wieldRaw) && shape(subRaw) && !(wRaw && wRaw.items !== undefined && !Array.isArray(wRaw.items));
  return { weapons, wield, wsub: beatQuestNormalizeWieldSub(subRaw, weapons, wield, spOf), wkeep, wok };
};
// 保存に書く武器の形(読めなかった物を後ろへ戻す)
const beatQuestWeaponsForSave = (weapons, wkeep) => ({ ...weapons, items: [...((weapons && weapons.items) || []), ...(Array.isArray(wkeep) ? wkeep : [])] });
// 持たせる(メイン)。uid が null なら外す。同じ1本をほかの子のメイン・サブから外す
const beatQuestWieldApply = (wield, sub, key, uid) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => k !== key && u !== uid));
  if (uid) nw[key] = uid;
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) { const l = (list || []).filter((x) => x && x.u !== uid); if (l.length) ns[k] = l; }
  return { wield: nw, sub: ns };
};
// サブの i 本目を替える(uid が null なら外す)。s … 'n' | 'u'(①か②)。ほかの子のメイン・サブからは外す
const beatQuestSubApply = (wield, sub, key, i, uid, s) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => !(uid && u === uid && k !== key)));
  if (uid && nw[key] === uid) return null; // メインと同じ1本はサブにしない
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) { const l = (list || []).filter((x) => x && !(uid && x.u === uid && !(k === key))); if (l.length) ns[k] = l; }
  const mine = [...(ns[key] || [])];
  const idx = Math.max(0, Math.min(BEAT_QUEST_SUB.max - 1, Math.floor(Number(i)) || 0));
  const flow = BEAT_QUEST_SUB.slots.includes(s) ? s : 'n';
  const j = uid ? mine.findIndex((x) => x.u === uid) : -1;
  if (j >= 0) mine[j] = { u: uid, s: flow }; // もう持っている1本は、その場所のまま(①②の切り替え)
  else if (uid) { if (idx < mine.length) mine[idx] = { u: uid, s: flow }; else mine.push({ u: uid, s: flow }); } else mine.splice(idx, 1);
  if (mine.length) ns[key] = mine.slice(0, BEAT_QUEST_SUB.max); else delete ns[key];
  return { wield: nw, sub: ns };
};
// 戦いの記録(新しく足された分)から熟練を足す。返すのは新しい武器の持ち物と、段が上がった技 [{ uid, slot, from, to }]
//   記録の id が wq:<uid>:<枠> の味方の手だけ。成績は rate(%)・フルコンボは full
const beatQuestWeaponsAddFromLog = (weapons, logs) => {
  let items = (weapons && weapons.items) || []; const ups = [];
  for (const x of Array.isArray(logs) ? logs : []) {
    if (!x || (x.k !== 'ally' && x.k !== 'heal') || typeof x.id !== 'string') continue; // 支援・回復のわざ(k: 'heal')も熟練がたまる
    const mm = BEAT_QUEST_WEAPON_TECH_RE.exec(x.id); if (!mm) continue;
    const gain = beatQuestMasteryGain((Number(x.rate) || 0) / 100, x.full === true); if (!gain) continue;
    const i = items.findIndex((w) => w.uid === mm[1]); if (i < 0) continue;
    const r = beatQuestWeaponAddMastery(items[i], mm[2], gain);
    if (r.weapon !== items[i]) { items = items.map((w, j) => (j === i ? r.weapon : w)); if (r.up) ups.push({ uid: mm[1], ...r.up }); }
  }
  return { weapons: items === ((weapons && weapons.items) || []) ? weapons : { ...weapons, items }, ups };
};
