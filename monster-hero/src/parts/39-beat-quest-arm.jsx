// ── ビートクエストの武器と技の作り直し: 土台(社長 12/24・台帳 r1223-229〜241・設計 docs/progress/beat-quest-mitra-2026-12-24/DESIGN.md) ──
// 決まり: 1体に武器4本(メイン1+サブ3)・武器1本 = 技1つ・役割は武器の種類で決まる(20種)・どの子も全部の武器を持てる。
// ここは計算と保存の形だけ(純粋な関数。渡された状態を書き替えるのは「かける・使い切る」と書いた関数だけ)。
//   戦い(39-beat-quest-turn.jsx)・画面・落とし物へは、まだつないでいない。今の武器(39-beat-quest-weapon.jsx・_v2)はそのまま動く。
// 数字の元は docs/progress/beat-quest-mitra-2026-12-24/role-sim.js の W と balance-table.js。本体で直す時はここだけを直す(検査 tools/mode/beat-quest-arm-check.js)

// 保存は新しいキー2つ。前の _v2 は消さない・書き換えない・読まない
//   武器 { v:3, items:[{ uid, form, rarity, tier, plus, dup, lock?, isNew? }] } / 持ち方 { 隊員の鍵: [メイン, サブ1, サブ2, サブ3](uid か null) }
const BEAT_QUEST_ARMS_KEY = 'mh_beat_quest_weapons_v3';
const BEAT_QUEST_ARM_WIELD_KEY = 'mh_beat_quest_wield_v3';
const BEAT_QUEST_ARM_SLOTS = 4;
// 枠が開く話(メインは初めから)。その話に着いたら開く
const BEAT_QUEST_ARM_SLOT_AT = Object.freeze([1, 4, 6, 8]);

// 20種の役割。power 威力(本体の技の威力と同じ物差し)・rank 譜面の難しさ1〜4・guts ガッツ・turns 続くラウンド・ほかは効果の数字(割合)
//   say … 技の札に出す役割の一言
const BEAT_QUEST_ARM_ROLES = Object.freeze({
  sword: Object.freeze({ power: 22, rank: 2, guts: 20, longBuff: 1, say: '味方の強化を1ラウンド延ばす' }),
  dagger: Object.freeze({ power: 13, rank: 1, guts: 12, perWeak: 0.3, say: '敵の弱体1つにつき +30%' }),
  stick: Object.freeze({ power: 12, rank: 1, guts: 10, teamGuts: 20, say: '味方全員のガッツ +20' }),
  bell: Object.freeze({ power: 8, rank: 1, guts: 18, regen: 0.1, turns: 3, say: '毎ラウンド ライフ10%回復' }),
  staff: Object.freeze({ power: 19, rank: 2, guts: 34, elWeak: 0.3, turns: 3, say: '有利な属性の攻撃が +30%' }),
  bow: Object.freeze({ power: 20, rank: 2, guts: 26, pierce: 0.3, calm: 25, say: '敵の防御を30%無視・狙われにくい' }),
  gauntlet: Object.freeze({ power: 14, rank: 1, guts: 12, cover: 0.6, turns: 2, taunt: 40, say: '仲間のダメージを60%かばう' }),
  spear: Object.freeze({ power: 20, rank: 2, guts: 26, first: 0.4, say: 'ラウンドの1手目なら +40%' }),
  flute: Object.freeze({ power: 12, rank: 2, guts: 28, heal: 0.3, revive: 0.4, say: 'ライフ30%回復・倒れた仲間を1体起こす' }),
  axe: Object.freeze({ power: 24, rank: 3, guts: 46, defDown: 0.2, turns: 2, say: '敵が受けるダメージ +20%' }),
  fan: Object.freeze({ power: 12, rank: 1, guts: 18, defUp: 0.35, turns: 3, say: '味方全員の受けるダメージ −35%' }),
  whip: Object.freeze({ power: 16, rank: 2, guts: 18, atkDown: 0.35, turns: 3, say: '敵の攻撃 −35%' }),
  baton: Object.freeze({ power: 8, rank: 2, guts: 28, atkUp: 0.18, turns: 3, say: '味方全員の与えるダメージ +18%' }),
  claw: Object.freeze({ power: 22, rank: 2, guts: 24, crit: 30, say: 'クリティカル率 +30' }),
  hammer: Object.freeze({ power: 22, rank: 2, guts: 24, stagger: 0.6, say: '敵の次の技を −60%' }),
  katana: Object.freeze({ power: 28, rank: 3, guts: 40, spendBuff: 0.4, say: '自分の強化を使い切る・1つ +40%' }),
  chakram: Object.freeze({ power: 22, rank: 2, guts: 20, longWeak: 1, say: '敵の弱体を1ラウンド延ばす' }),
  greatsword: Object.freeze({ power: 48, rank: 4, guts: 62, vsDefDown: 0.5, say: '敵が防御ダウン中なら +50%' }),
  tome: Object.freeze({ power: 14, rank: 1, guts: 16, wall: 0.7, say: '味方全員が次に受ける攻撃を −70%' }),
  scythe: Object.freeze({ power: 24, rank: 3, guts: 34, spendWeak: 0.5, drain: 0.25, say: '敵の弱体を使い切る・1つ +50%' }),
});
// 重ねて数える物は、この3つずつだけ。血統の個性は別の入れ物に置くので、ここには数えない
const BEAT_QUEST_ARM_BUFFS = Object.freeze(['atkUp', 'defUp', 'regen']);
const BEAT_QUEST_ARM_WEAKS = Object.freeze(['defDown', 'atkDown', 'elWeak']);
const BEAT_QUEST_ARM_RULE = Object.freeze({
  gutsStart: 60, gutsRound: 25,
  // 効果の大きさは成績で変わる(0 にはしない)。long … この成績から続く効果が1ラウンド長い
  grades: Object.freeze([Object.freeze([0.95, 1.25]), Object.freeze([0.8, 1]), Object.freeze([0.6, 0.8]), Object.freeze([0, 0.5])]), long: 0.95,
  mulMax: 4,        // 組み合わせで伸びる倍率の上限
  foeMin: 0.1,      // 敵の攻撃は、守りをどれだけ重ねても1割は残る
  drainMax: 0.3,    // 1回の吸収で戻るのはライフ上限の3割まで
  coverBack: 0.2,   // かばって受けた分の2割を敵へ返す
});
// 1つの効果の上限(成績・レア度・重ねで伸びても、ここで止める。無敵になるのを防ぐ)
const BEAT_QUEST_ARM_CAPS = Object.freeze({ wall: 0.85, stagger: 0.85, cover: 0.8, defUp: 0.55, atkDown: 0.55, defDown: 0.4, atkUp: 0.4, elWeak: 0.6, regen: 0.2, heal: 0.6, revive: 0.8, teamGuts: 40 });
// 武器の育ち: 攻撃の上乗せ(レア度・強化+1・装備ランク1つ・重ね1本)。効果はレア度と重ねだけで伸びる
const BEAT_QUEST_ARM_GROW = Object.freeze({ rarity: Object.freeze({ N: 0, U: 0.06, R: 0.12, L: 0.2 }), plus: 0.02, tier: 0.06, dup: 0.04, dupLv: 5, dupMax: 6, stars: Object.freeze([1, 3, 6]) });
const BEAT_QUEST_ARM_SHARDS = Object.freeze({ N: 4, U: 8, R: 16, L: 30 }); // 分解で出るかけら

const beatQuestArmRoleOf = (form) => (Object.hasOwn(BEAT_QUEST_ARM_ROLES, form) ? BEAT_QUEST_ARM_ROLES[form] : null);
const beatQuestArmDupLv = (w) => Math.min(BEAT_QUEST_ARM_GROW.dupLv, Math.max(0, Number(w && w.dup) || 0));
// ★(1〜4)は重ねた本数の目印。強さは重ねの段(5まで)で決まる
const beatQuestArmStar = (w) => 1 + BEAT_QUEST_ARM_GROW.stars.filter((n) => (Number(w && w.dup) || 0) >= n).length;
const beatQuestArmFxUp = (w) => 1 + (BEAT_QUEST_ARM_GROW.rarity[w && w.rarity] || 0) + BEAT_QUEST_ARM_GROW.dup * beatQuestArmDupLv(w);
const beatQuestArmAtkUp = (w) => beatQuestArmFxUp(w) + BEAT_QUEST_ARM_GROW.plus * (Number(w && w.plus) || 0) + BEAT_QUEST_ARM_GROW.tier * (Math.max(1, Number(w && w.tier) || 1) - 1);
// 武器1本 = 技1つ。fxUp … 効果の伸び
const beatQuestArmTech = (w) => {
  const R = beatQuestArmRoleOf(w && w.form); if (!R) return null;
  return { id: `wa:${w.uid}`, from: 'arm', uid: w.uid, form: w.form, power: Math.round(R.power * beatQuestArmAtkUp(w) * 10) / 10, rank: R.rank, guts: R.guts, fxUp: beatQuestArmFxUp(w), say: R.say };
};

// ── 戦いの中の計算 ──
// 状態: 隊員 m.ab(強化 { id: { v, t } })・m.ac(かばう { v, t })/ 敵 foe.ad(弱体)・foe.stag(ひるみ)/ 戦い st.aw(次の1回の守り)・st.armActed(このラウンドに味方が動いたか)
const beatQuestArmRate = (p) => { const r = Number(p && typeof p === 'object' ? p.rate : p); return Number.isFinite(r) ? Math.max(0, Math.min(1, r)) : 0; };
// 判定を足し合わせた時の小さな誤差で段が落ちないよう、ごくわずかだけ許す
const beatQuestArmGrade = (rate) => BEAT_QUEST_ARM_RULE.grades.find(([at]) => beatQuestArmRate(rate) + 1e-9 >= at)[1];
const beatQuestArmFx = (t, id, rate) => {
  const R = beatQuestArmRoleOf(t && t.form), v = R && R[id]; if (!(v > 0)) return 0;
  return Math.min(BEAT_QUEST_ARM_CAPS[id] ?? Infinity, v * beatQuestArmGrade(rate) * (Number(t.fxUp) || 1));
};
const beatQuestArmOn = (box, id) => (box && box[id] && box[id].t > 0 ? box[id].v : 0);
const beatQuestArmCount = (box, ids) => ids.filter((id) => beatQuestArmOn(box, id) > 0).length;
// この技の倍率(状態は変えない)。good … 有利な属性の攻撃か。返す n は札に出す「今の数」
const beatQuestArmHit = (st, i, t, { good = false } = {}) => {
  const R = beatQuestArmRoleOf(t && t.form) || {}, m = st.members[i], foe = st.foe;
  const buffs = beatQuestArmCount(m.ab, BEAT_QUEST_ARM_BUFFS), weaks = beatQuestArmCount(foe.ad, BEAT_QUEST_ARM_WEAKS);
  const n = R.spendBuff ? buffs : R.spendWeak || R.perWeak ? weaks : 0;
  const own = n * (R.spendBuff || R.spendWeak || R.perWeak || 0) + (R.first && !st.armActed ? R.first : 0) + (R.vsDefDown && beatQuestArmOn(foe.ad, 'defDown') > 0 ? R.vsDefDown : 0);
  const mul = (1 + beatQuestArmOn(m.ab, 'atkUp')) * (1 + beatQuestArmOn(foe.ad, 'defDown')) * (good ? 1 + beatQuestArmOn(foe.ad, 'elWeak') : 1) * (1 + own);
  return { mul: Math.min(BEAT_QUEST_ARM_RULE.mulMax, mul), own, n, crit: R.crit || 0, pierce: R.pierce || 0 };
};
// 同じ効果は重ねない。「大きさ × 残り」が同じか上の時だけ入れ替える
const beatQuestArmPut = (box, id, v, t) => { const x = box[id]; if (v > 0 && t > 0 && (!x || !(x.t > 0) || x.v * x.t <= v * t)) box[id] = { v, t }; };
// 技を使った後: 使い切る → 効果をかける(st を書き替える)。dmg … 与えたダメージ。返すのは起きた事の一覧(画面と記録に使う)
const beatQuestArmApply = (st, i, t, p, dmg = 0) => {
  const R = beatQuestArmRoleOf(t && t.form), out = []; st.armActed = true; if (!R) return out;
  const m = st.members[i], foe = st.foe, rate = beatQuestArmRate(p), fx = (id) => beatQuestArmFx(t, id, rate);
  const turns = (R.turns || 0) + (rate + 1e-9 >= BEAT_QUEST_ARM_RULE.long ? 1 : 0), up = st.members.filter((x) => x.hp > 0);
  if (R.spendBuff && beatQuestArmCount(m.ab, BEAT_QUEST_ARM_BUFFS)) { m.ab = {}; out.push('spendBuff'); }
  if (R.spendWeak && beatQuestArmCount(foe.ad, BEAT_QUEST_ARM_WEAKS)) { foe.ad = {}; out.push('spendWeak'); }
  if (R.drain && dmg > 0 && m.hp > 0) { m.hp = Math.min(m.hpMax, m.hp + Math.round(Math.min(m.hpMax * BEAT_QUEST_ARM_RULE.drainMax, dmg * R.drain))); out.push('drain'); }
  if (foe.hp > 0) {
    foe.ad = foe.ad || {};
    for (const id of BEAT_QUEST_ARM_WEAKS) if (R[id]) { beatQuestArmPut(foe.ad, id, fx(id), turns); out.push(id); }
    if (R.longWeak && beatQuestArmCount(foe.ad, BEAT_QUEST_ARM_WEAKS)) { for (const x of Object.values(foe.ad)) if (x.t > 0) x.t += R.longWeak; out.push('longWeak'); }
    if (R.stagger) { foe.stag = Math.max(Number(foe.stag) || 0, fx('stagger')); out.push('stagger'); }
  }
  for (const x of up) {
    x.ab = x.ab || {};
    for (const id of BEAT_QUEST_ARM_BUFFS) if (R[id]) beatQuestArmPut(x.ab, id, fx(id), turns);
    if (R.longBuff) for (const b of Object.values(x.ab)) if (b.t > 0) b.t += R.longBuff;
    if (R.teamGuts && Number.isFinite(x.guts)) x.guts = Math.min(100, x.guts + Math.round(fx('teamGuts')));
    if (R.heal) x.hp = Math.min(x.hpMax, x.hp + Math.round(x.hpMax * fx('heal')));
  }
  for (const id of [...BEAT_QUEST_ARM_BUFFS, 'longBuff', 'teamGuts', 'heal']) if (R[id]) out.push(id);
  if (R.revive) { const down = st.members.find((x) => !(x.hp > 0)); if (down) { down.hp = Math.max(1, Math.round(down.hpMax * fx('revive'))); down.ab = {}; down.ac = null; out.push('revive'); } }
  if (R.cover && m.hp > 0) { m.ac = { v: fx('cover'), t: turns }; out.push('cover'); }
  if (R.wall) { st.aw = Math.max(Number(st.aw) || 0, fx('wall')); out.push('wall'); }
  return out;
};
// 敵の攻撃に掛ける数(隊全体)と、受ける子ごとの数。守りを全部重ねても foeMin は残す
const beatQuestArmTake = (st, j) => Math.max(BEAT_QUEST_ARM_RULE.foeMin, (1 - beatQuestArmOn(st.foe.ad, 'atkDown')) * (1 - (Number(st.foe.stag) || 0)) * (1 - (Number(st.aw) || 0)) * (1 - beatQuestArmOn(st.members[j].ab, 'defUp')));
// かばう: j が受ける e のうち、だれが(to)いくつ(moved)代わりに受け、いくつ(back)返すか
const beatQuestArmCover = (st, j, e) => {
  let to = -1, v = 0; st.members.forEach((x, k) => { if (k !== j && x.hp > 0 && x.ac && x.ac.t > 0 && x.ac.v > v) { v = x.ac.v; to = k; } });
  const moved = to < 0 ? 0 : Math.round(Math.max(0, e) * v); return { to, moved, back: Math.round(moved * BEAT_QUEST_ARM_RULE.coverBack) };
};
// 敵の番が終わったら、次の1回だけの物(ひるみ・守り)を使い切る
const beatQuestArmFoeDone = (st) => { st.foe.stag = 0; st.aw = 0; };
// ラウンドの終わり: 毎ラウンドの回復・ガッツ・残りラウンドを1つ減らす
const beatQuestArmRoundEnd = (st) => {
  const tick = (box) => Object.fromEntries(Object.entries(box || {}).map(([k, x]) => [k, { v: x.v, t: x.t - 1 }]).filter(([, x]) => x.t > 0));
  for (const m of st.members) {
    const rg = beatQuestArmOn(m.ab, 'regen');
    if (m.hp > 0) { if (rg) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * rg)); if (Number.isFinite(m.guts)) m.guts = Math.min(100, m.guts + BEAT_QUEST_ARM_RULE.gutsRound); }
    m.ab = m.hp > 0 ? tick(m.ab) : {}; m.ac = m.hp > 0 && m.ac && m.ac.t > 1 ? { v: m.ac.v, t: m.ac.t - 1 } : null;
  }
  st.foe.ad = tick(st.foe.ad); st.armActed = false;
};
// 次の戦いへ持ち越す強化: 1つだけ・残り1ラウンド(全部持ち越すと、山場が毎回「開幕に刀」になる)
const beatQuestArmCarry = (m) => { const l = m && m.hp > 0 ? BEAT_QUEST_ARM_BUFFS.filter((id) => beatQuestArmOn(m.ab, id) > 0) : []; if (!l.length) return {}; const id = l.reduce((a, b) => (m.ab[b].t > m.ab[a].t ? b : a)); return { [id]: { v: m.ab[id].v, t: 1 } }; };

// ── 保存の形 ──
const beatQuestArmInt = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d);
const beatQuestNormalizeArm = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (typeof raw.uid !== 'string' || !/^[\w-]{1,40}$/.test(raw.uid) || !beatQuestArmRoleOf(raw.form) || !Object.hasOwn(BEAT_QUEST_ARM_GROW.rarity, raw.rarity)) return null;
  const tier = beatQuestWeaponTierClamp(raw.form, beatQuestArmInt(raw.tier, 1, 99, 1));
  return { uid: raw.uid, form: raw.form, rarity: raw.rarity, tier, plus: beatQuestArmInt(raw.plus, 0, beatQuestWeaponPlusMax(tier), 0), dup: beatQuestArmInt(raw.dup, 0, BEAT_QUEST_ARM_GROW.dupMax, 0), ...(raw.lock === true ? { lock: true } : {}), ...(raw.isNew === true ? { isNew: true } : {}) };
};
// 読めない1本は使わないが、捨てずに keep へ残して書き戻す(新しい版で足した武器を、古い版で開いて失わないため)。上限を超えた分も同じ
const beatQuestNormalizeArms = (raw) => {
  const items = [], keep = [], seen = new Set();
  for (const x of raw && Array.isArray(raw.items) ? raw.items : []) {
    const w = beatQuestNormalizeArm(x);
    if (w && seen.has(w.uid)) continue;
    if (w && items.length < BEAT_QUEST_WEAPON_BAG_MAX) { seen.add(w.uid); items.push(w); } else if (x && typeof x === 'object') keep.push(x);
  }
  return { v: 3, items, keep };
};
const beatQuestArmsForSave = (arms) => ({ v: 3, items: [...arms.items, ...(Array.isArray(arms.keep) ? arms.keep : [])] });
// 持ち方: 1体4枠。持ち物に無い uid は空き・同じ1本は先の枠だけ
const beatQuestNormalizeArmWield = (raw, arms) => {
  const has = new Set(arms.items.map((w) => w.uid)), used = new Set(), out = {};
  for (const [k, l] of Object.entries(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})) {
    if (!k || k.length > 70 || !Array.isArray(l)) continue;
    const row = Array.from({ length: BEAT_QUEST_ARM_SLOTS }, (_, s) => { const u = l[s]; if (typeof u !== 'string' || !has.has(u) || used.has(u)) return null; used.add(u); return u; });
    if (row.some(Boolean)) out[k] = row;
  }
  return out;
};
const beatQuestArmSlotsAt = (no) => Math.max(1, BEAT_QUEST_ARM_SLOT_AT.filter((x) => (Number(no) || 1) >= x).length);
// その子が使える武器(開いている枠の分だけ。閉じた枠の武器も、保存には残る)
const beatQuestArmsOf = (wield, arms, key, slots = BEAT_QUEST_ARM_SLOTS) => (Object.hasOwn(wield || {}, key) ? wield[key] : []).slice(0, slots).map((u) => arms.items.find((w) => w.uid === u) || null).filter(Boolean);
// 持たせる(uid が null なら外す)。ほかの子や別の枠が持っていた物は、そこから外して移す。前に入っていた武器は袋へ戻る
const beatQuestArmEquip = (wield, arms, key, slot, uid) => {
  if (!key || !Number.isInteger(slot) || slot < 0 || slot >= BEAT_QUEST_ARM_SLOTS || (uid !== null && !arms.items.some((w) => w.uid === uid))) return wield;
  const next = Object.fromEntries(Object.entries(wield || {}).map(([k, l]) => [k, l.map((u) => (uid !== null && u === uid ? null : u))]));
  const row = Array.from({ length: BEAT_QUEST_ARM_SLOTS }, (_, s) => (next[key] && next[key][s]) || null); row[slot] = uid; next[key] = row;
  return Object.fromEntries(Object.entries(next).filter(([, l]) => l.some(Boolean)));
};
// 重ねる・分解に使えるか: 鍵つき・だれかが持っている武器は使えない
const beatQuestArmFree = (w, wield) => !!w && !w.lock && !Object.values(wield || {}).some((l) => l.includes(w.uid));
// 重ねる: 同じ種類の1本を材料にする。レア度が高い材料は2本ぶん・材料が重ねていた分も足す(育てた分を失わない)
const beatQuestArmMerge = (arms, wield, uid, matUid) => {
  const w = arms.items.find((x) => x.uid === uid), mat = arms.items.find((x) => x.uid === matUid), order = Object.keys(BEAT_QUEST_ARM_GROW.rarity);
  if (!w || !mat || w === mat || w.form !== mat.form || w.dup >= BEAT_QUEST_ARM_GROW.dupMax || !beatQuestArmFree(mat, wield)) return { ok: false, arms };
  const add = (order.indexOf(mat.rarity) > order.indexOf(w.rarity) ? 2 : 1) + mat.dup;
  return { ok: true, add, arms: { ...arms, items: arms.items.filter((x) => x !== mat).map((x) => (x === w ? { ...w, dup: Math.min(BEAT_QUEST_ARM_GROW.dupMax, w.dup + add) } : x)) } };
};
// 分解: かけらに替える(かけらを袋へ足すのは呼ぶ側)
const beatQuestArmBreak = (arms, wield, uid) => {
  const w = arms.items.find((x) => x.uid === uid); if (!beatQuestArmFree(w, wield)) return { ok: false, shards: 0, arms };
  return { ok: true, shards: BEAT_QUEST_ARM_SHARDS[w.rarity], arms: { ...arms, items: arms.items.filter((x) => x !== w) } };
};
