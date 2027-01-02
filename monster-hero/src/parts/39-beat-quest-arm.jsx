// ── ビートクエストの武器と技の作り直し: 土台(社長 12/24・台帳 r1223-229〜241・設計 docs/progress/beat-quest-mitra-2026-12-24/DESIGN.md) ──
// 決まり: 1体に武器4本(メイン1+サブ3)・技は武器と自分の技から4つまで。
// ここは計算と保存の形だけ(純粋な関数。渡された状態を書き替えるのは「かける・使い切る」と書いた関数だけ)。
//   戦い(39-beat-quest-turn.jsx)は、equip.arms を渡した時だけこの決まりで進む(st.armed)。画面・保存・落とし物へは、まだつないでいない。
//   EX(ゲージ・部品・合体技の元)は 39-beat-quest-ex.jsx
//   今の武器(39-beat-quest-weapon.jsx・_v2)はそのまま動く。
// 数字の元は docs/progress/beat-quest-mitra-2026-12-24/role-sim.js の W と balance-table.js。本体で直す時はここだけを直す(検査 tools/mode/beat-quest-arm-check.js)

// 保存は新しいキー2つ。前の _v2 は消さない・書き換えない・読まない
//   武器 { v:3, items:[{ uid, form, rarity, tier, plus, dup, lock?, isNew? }] } / 持ち方 { 隊員の鍵: [メイン, サブ1, サブ2, サブ3](uid か null) }
const BEAT_QUEST_ARMS_KEY = 'mh_beat_quest_open_weapons_v3';
const BEAT_QUEST_ARM_WIELD_KEY = 'mh_beat_quest_open_wield_v3';
const BEAT_QUEST_ARM_SLOTS = 4;
// 枠が開く話(メインは初めから)。その話に着いたら開く
const BEAT_QUEST_ARM_SLOT_AT = Object.freeze([1, 2, 6, 8]);

// 武器の役割。power 威力(本体の技の威力と同じ物差し)・rank 譜面の難しさ1〜4・guts ガッツ・turns 続くラウンド・ほかは効果の数字(割合)
//   say … 技の札に出す役割の一言
const BEAT_QUEST_ARM_NEW4 = typeof BEAT_QUEST_NEW4_ON !== 'undefined' && BEAT_QUEST_NEW4_ON;
const BEAT_QUEST_ARM_ROLES = Object.freeze({
  ...(BEAT_QUEST_ARM_NEW4 ? {
    cannon: Object.freeze({ power: 31, rank: 3, guts: 48, reload: 1, say: '次のラウンド使用不可' }),
    knuckle: Object.freeze({ power: 14, rank: 1, guts: 16, comboUp: 0.15, say: '連続使用ごと +15%' }),
    mirror: Object.freeze({ power: 10, rank: 2, guts: 20, reflect: 0.25, say: '反射 25%' }),
    flag: Object.freeze({ power: 0, rank: 2, guts: 28, lastStand: 1, say: '致死回避 1回' }),
  } : {}),
  sword: Object.freeze({ power: 22, rank: 2, guts: 20, longBuff: 1, say: '味方の強化を1ラウンド延長' }),
  dagger: Object.freeze({ power: 13, rank: 1, guts: 12, perWeak: 0.3, say: '敵の弱体1つごと：ダメージ +30%' }),
  stick: Object.freeze({ power: 12, rank: 1, guts: 10, teamGuts: 20, say: '味方全員のガッツ +20' }),
  bell: Object.freeze({ power: 8, rank: 1, guts: 18, regen: 0.1, turns: 3, say: '毎ラウンド ライフ10%回復' }),
  staff: Object.freeze({ power: 19, rank: 2, guts: 34, elWeak: 0.3, turns: 3, say: '有利属性：ダメージ +30%' }),
  bow: Object.freeze({ power: 20, rank: 2, guts: 26, pierce: 0.3, calm: 25, say: '防御無視 30%・ヘイト減少' }),
  gauntlet: Object.freeze({ power: 14, rank: 1, guts: 12, cover: 0.6, turns: 2, taunt: 40, say: 'かばう 60%' }),
  spear: Object.freeze({ power: 20, rank: 2, guts: 26, first: 0.4, say: '1手目：ダメージ +40%' }),
  flute: Object.freeze({ power: 12, rank: 2, guts: 28, heal: 0.3, revive: 0.4, say: 'ライフ30%回復・味方1体復活' }),
  axe: Object.freeze({ power: 24, rank: 3, guts: 46, defDown: 0.2, turns: 2, say: '敵の被ダメージ +20%' }),
  fan: Object.freeze({ power: 12, rank: 1, guts: 18, defUp: 0.35, turns: 3, say: '味方全員の被ダメージ −35%' }),
  whip: Object.freeze({ power: 16, rank: 2, guts: 18, atkDown: 0.35, turns: 3, say: '敵の攻撃 −35%' }),
  baton: Object.freeze({ power: 8, rank: 2, guts: 28, atkUp: 0.18, turns: 3, say: '味方全員の与ダメージ +18%' }),
  claw: Object.freeze({ power: 25, rank: 2, guts: 24, crit: 30, say: 'クリティカル率 +30' }),
  hammer: Object.freeze({ power: 22, rank: 2, guts: 24, stagger: 0.6, say: '敵の次の攻撃 −60%' }),
  katana: Object.freeze({ power: 28, rank: 3, guts: 40, spendBuff: 0.4, say: '強化1つ消費ごと：ダメージ +40%' }),
  chakram: Object.freeze({ power: 22, rank: 2, guts: 20, longWeak: 1, say: '敵の弱体を1ラウンド延長' }),
  greatsword: Object.freeze({ power: 30, rank: 3, guts: 42, vsDefDown: 0.5, say: '敵が防御ダウン中：ダメージ +50%' }),
  tome: Object.freeze({ power: 14, rank: 1, guts: 16, wall: 0.7, say: '味方全員の次の被ダメージ −70%' }),
  scythe: Object.freeze({ power: 27, rank: 3, guts: 34, spendWeak: 0.5, drain: 0.25, say: '弱体1つ消費ごと：ダメージ +50%' }),
});
// 1体ごとの違い(社長 r1226-269・272 の表のまま)。武器の役割は上の表のまま残し、ここに書いた数だけ替える。無い子・無い武器は上の表どおり
//   2つ目は、会心・ひるみ・攻撃低下のどれかを持つ。
const BEAT_QUEST_ARM_SP = Object.freeze({
  Tiger: Object.freeze({
    spear: Object.freeze({ power: 19, first: 0.5, say: '1手目：ダメージ +50%' }),
    bell: Object.freeze({ regen: 0.15, turns: 2, say: '毎ラウンド ライフ15%回復' }),
    axe: Object.freeze({ power: 26, defDown: 0.15, say: '敵の被ダメージ +15%' }),
    greatsword: Object.freeze({ power: 31, vsDefDown: 0.45, say: '敵が防御ダウン中：ダメージ +45%' }),
    fan: Object.freeze({ defUp: 0.5, turns: 2, say: '味方全員の被ダメージ −50%' }),
    gauntlet: Object.freeze({ power: 16, cover: 0.5, say: 'かばう 50%' }),
    katana: Object.freeze({ power: 29, spendBuff: 0.35, say: '強化1つ消費ごと：ダメージ +35%' }),
    flute: Object.freeze({ heal: 0.25, revive: 0.6, say: 'ライフ25%回復・味方1体復活' }),
    hammer: Object.freeze({ power: 23, stagger: 0.55, say: '敵の次の攻撃 −55%' }),
    whip: Object.freeze({ atkDown: 0.45, turns: 2, say: '敵の攻撃 −45%' }),
    scythe: Object.freeze({ power: 28, spendWeak: 0.45, say: '弱体1つ消費ごと：ダメージ +45%' }),
  }),
  Mocchi: Object.freeze({
    spear: Object.freeze({ power: 21, first: 0.35, say: '1手目：ダメージ +35%' }),
    bell: Object.freeze({ regen: 0.08, turns: 4, say: '毎ラウンド ライフ8%回復' }),
    axe: Object.freeze({ power: 23, defDown: 0.15, turns: 3, say: '敵の被ダメージ +15%' }),
    greatsword: Object.freeze({ power: 29, vsDefDown: 0.55, say: '敵が防御ダウン中：ダメージ +55%' }),
    fan: Object.freeze({ defUp: 0.27, turns: 4, say: '味方全員の被ダメージ −27%' }),
    gauntlet: Object.freeze({ cover: 0.6, turns: 3, say: 'かばう 60%' }), // 敵へのダメージは無し(BEAT_QUEST_ARM_HELP_SP)。無くした分、45% → 60%
    katana: Object.freeze({ power: 27, spendBuff: 0.45, say: '強化1つ消費ごと：ダメージ +45%' }),
    flute: Object.freeze({ heal: 0.35, revive: 0.3, say: 'ライフ35%回復・味方1体復活' }),
    hammer: Object.freeze({ power: 21, stagger: 0.65, say: '敵の次の攻撃 −65%' }),
    whip: Object.freeze({ atkDown: 0.27, turns: 4, say: '敵の攻撃 −27%' }),
    scythe: Object.freeze({ power: 26, drain: 0.3 }),
  }),
  Suezo: Object.freeze({
    spear: Object.freeze({ power: 19, first: 0.45, say: '1手目：ダメージ +45%' }),
    bell: Object.freeze({ regen: 0.09, teamGuts: 5, say: '毎ラウンド ライフ9%・ガッツ +5' }),
    axe: Object.freeze({ power: 22, defDown: 0.22, say: '敵の被ダメージ +22%' }),
    greatsword: Object.freeze({ power: 29, vsDefDown: 0.55, say: '敵が防御ダウン中：ダメージ +55%' }),
    fan: Object.freeze({ defUp: 0.3, teamGuts: 5, say: '全員の被ダメージ −30%・ガッツ +5' }),
    gauntlet: Object.freeze({ cover: 0.7, taunt: 50, say: 'かばう 70%' }), // 同じく 60% → 70%
    katana: Object.freeze({ power: 27, spendBuff: 0.45, say: '強化1つ消費ごと：ダメージ +45%' }),
    flute: Object.freeze({ heal: 0.25, teamGuts: 10, say: 'ライフ25%・ガッツ +10・復活' }),
    hammer: Object.freeze({ power: 21, stagger: 0.65, say: '敵の次の攻撃 −65%' }),
    scythe: Object.freeze({ power: 25, drain: 0.35 }),
  }),
});
// 武器の技の系統(社長 r1226-304「もっと増やしたほうがいいね」): 同じ種類の武器でも、品に付いた系統(w.line)で技が変わる。1つめ(line が無い)は上の表のまま。ここは2つめ・3つめ
//   働きは武器の種類で同じ(BEAT_QUEST_ARM_LINE_KIND)。数字は子で違う。体験版3体の技ランクと数値は下の専用表を使う。help … 味方だけを助ける技(敵へは当てない)
//   表に無い子・知らない番号は、1つめの技になる(品の番号は消さない)。数字は、1つめと並べて測ってそろえた(カゲンくん2・12/27)
const BEAT_QUEST_ARM_LINE_KIND = Object.freeze({
  ...(BEAT_QUEST_ARM_NEW4 ? { cannon: '次のラウンド使用不可', knuckle: '連続使用ごと +15%', mirror: '反射 25〜45%', flag: '致死回避 1回' } : {}),
  sword: '強化を延ばす|かばう|クリティカル', spear: '1手目に強い|防御を無視|攻撃を下げる', chakram: '弱体を延ばす|弱体に強い|ヘイト減少', hammer: 'ひるませる|防御を下げる', axe: '防御を下げる|クリティカル', greatsword: '防御ダウンに強い|ひるませる', katana: '強化を使い切る|クリティカル', scythe: '弱体を使い切る|吸収', claw: 'クリティカル|弱体に強い', staff: '属性の弱み|防御を下げる', whip: '攻撃を下げる|ひるませる', dagger: '弱体に強い|クリティカル', stick: 'ガッツ|与ダメージ', bell: '毎ラウンド回復|すぐ回復', gauntlet: 'かばう|全員を守る', flute: '回復と復活|回復とガッツ', fan: '全員を守る|ひるませる', baton: '与ダメージ|ガッツと攻め', tome: '次の攻撃を防ぐ|防いで回復' });
const BEAT_QUEST_ARM_LINES = Object.freeze({
  Mocchi: Object.freeze({
    greatsword: Object.freeze([Object.freeze({ power: 29, guts: 42, stagger: 0.55, say: '敵の次の攻撃 −55%' })]),
    axe: Object.freeze([Object.freeze({ power: 25, guts: 34, crit: 20, say: 'クリティカル率 +20' })]),
    sword: Object.freeze([Object.freeze({ power: 19, guts: 20, cover: 0.35, turns: 3, say: 'かばう 35%' }), Object.freeze({ power: 22, guts: 22, crit: 15, say: 'クリティカル率 +15' })]),
    spear: Object.freeze([Object.freeze({ power: 19, guts: 26, pierce: 0.25, say: '防御無視 25%' }), Object.freeze({ power: 16, guts: 24, atkDown: 0.12, turns: 3, say: '敵の攻撃 −12%' })]),
    hammer: Object.freeze([Object.freeze({ power: 20, guts: 24, defDown: 0.08, turns: 3, say: '敵の被ダメージ +8%' })]),
    chakram: Object.freeze([Object.freeze({ power: 19, guts: 20, perWeak: 0.15, say: '敵の弱体1つごと：ダメージ +15%' }), Object.freeze({ power: 21, guts: 20, calm: 25, say: 'ヘイト −25' })]),
    flute: Object.freeze([Object.freeze({ power: 8, guts: 26, help: 1, regen: 0.05, teamGuts: 10, turns: 4, say: '毎ラウンド ライフ5%回復・ガッツ +10' })]),
    stick: Object.freeze([Object.freeze({ power: 11, guts: 14, atkUp: 0.07, turns: 3, say: '味方全員の与ダメージ +7%' })]),
    bell: Object.freeze([Object.freeze({ power: 8, guts: 20, help: 1, heal: 0.14, say: 'ライフ14%回復' })]),
    gauntlet: Object.freeze([Object.freeze({ power: 8, guts: 14, help: 1, defUp: 0.22, turns: 3, say: '味方全員の被ダメージ −22%' })]),
  }),
  Tiger: Object.freeze({
    greatsword: Object.freeze([Object.freeze({ power: 31, guts: 42, stagger: 0.45, say: '敵の次の攻撃 −45%' })]),
    axe: Object.freeze([Object.freeze({ power: 27, guts: 36, crit: 20, say: 'クリティカル率 +20' })]),
    katana: Object.freeze([Object.freeze({ power: 30, guts: 40, crit: 20, say: 'クリティカル率 +20' })]),
    scythe: Object.freeze([Object.freeze({ power: 27, guts: 36, drain: 0.4, say: 'ライフ吸収 40%' })]),
    claw: Object.freeze([Object.freeze({ power: 24, guts: 24, perWeak: 0.18, say: '敵の弱体1つごと：ダメージ +18%' })]),
    sword: Object.freeze([Object.freeze({ power: 20, guts: 20, cover: 0.35, turns: 1, say: 'かばう 35%' }), Object.freeze({ power: 23, guts: 22, crit: 15, say: 'クリティカル率 +15' })]),
    spear: Object.freeze([Object.freeze({ power: 22, guts: 24, pierce: 0.3, say: '防御無視 30%' }), Object.freeze({ power: 19, guts: 22, atkDown: 0.3, turns: 2, say: '敵の攻撃 −30%' })]),
    chakram: Object.freeze([Object.freeze({ power: 21, guts: 20, perWeak: 0.15, say: '敵の弱体1つごと：ダメージ +15%' }), Object.freeze({ power: 22, guts: 20, calm: 25, say: 'ヘイト −25' })]),
    dagger: Object.freeze([Object.freeze({ power: 15, guts: 13, crit: 20, say: 'クリティカル率 +20' })]),
    gauntlet: Object.freeze([Object.freeze({ power: 8, guts: 14, help: 1, defUp: 0.35, turns: 2, say: '味方全員の被ダメージ −35%' })]),
    bell: Object.freeze([Object.freeze({ power: 8, guts: 20, help: 1, heal: 0.18, say: 'ライフ18%回復' })]),
  }),
  Suezo: Object.freeze({
    staff: Object.freeze([Object.freeze({ power: 17, guts: 32, defDown: 0.12, turns: 2, say: '敵の被ダメージ +12%' })]),
    sword: Object.freeze([Object.freeze({ power: 18, guts: 20, cover: 0.3, turns: 2, say: 'かばう 30%' }), Object.freeze({ power: 22, guts: 22, crit: 15, say: 'クリティカル率 +15' })]),
    hammer: Object.freeze([Object.freeze({ power: 20, guts: 24, defDown: 0.1, turns: 2, say: '敵の被ダメージ +10%' })]),
    chakram: Object.freeze([Object.freeze({ power: 19, guts: 20, perWeak: 0.15, say: '敵の弱体1つごと：ダメージ +15%' }), Object.freeze({ power: 20, guts: 20, calm: 25, say: 'ヘイト −25' })]),
    spear: Object.freeze([Object.freeze({ power: 19, guts: 26, pierce: 0.25, say: '防御無視 25%' }), Object.freeze({ power: 16, guts: 24, atkDown: 0.15, turns: 2, say: '敵の攻撃 −15%' })]),
    whip: Object.freeze([Object.freeze({ power: 16, guts: 18, stagger: 0.5, say: '敵の次の攻撃 −50%' })]),
    baton: Object.freeze([Object.freeze({ power: 8, guts: 22, atkUp: 0.12, teamGuts: 14, turns: 3, say: '全員の攻撃 +12%・ガッツ +14' })]),
    flute: Object.freeze([Object.freeze({ power: 8, guts: 24, help: 1, regen: 0.09, teamGuts: 14, turns: 3, say: '毎ラウンド ライフ9%回復・ガッツ +14' })]),
    dagger: Object.freeze([Object.freeze({ power: 13, guts: 13, crit: 20, say: 'クリティカル率 +20' })]),
    tome: Object.freeze([Object.freeze({ power: 8, guts: 16, help: 1, wall: 0.55, heal: 0.12, say: '次の被弾 −55%・ライフ12%回復' })]),
    bell: Object.freeze([Object.freeze({ power: 8, guts: 20, help: 1, heal: 0.14, teamGuts: 4, say: 'ライフ14%回復・ガッツ +4' })]),
    fan: Object.freeze([Object.freeze({ power: 12, guts: 14, stagger: 0.45, say: '敵の次の攻撃 −45%' })]),
  }),
});
const BEAT_QUEST_ARM_ALL_ON = typeof BEAT_QUEST_ALL31_ON !== 'undefined' && BEAT_QUEST_ALL31_ON; // 28体も、種族ごとの技の表(39-beat-quest-arm-all.jsx)で戦うか
const beatQuestArmLineOf = (w, sp) => { const n = Number(w && w.line) || 1; if (n > 1 && BEAT_QUEST_ARM_ALL_ON && Object.hasOwn(BEAT_QUEST_ARM_ALL, String(sp))) return Object.hasOwn(BEAT_QUEST_ARM_TRIAL[sp], w.form + n) ? n : 1; const L = n > 1 && Object.hasOwn(BEAT_QUEST_ARM_LINES, String(sp)) ? BEAT_QUEST_ARM_LINES[sp] : null; return L && Object.hasOwn(L, w.form) && L[w.form][n - 2] ? n : 1; };
// 落ちる・作る時に付ける系統。どれも同じ割合。1つめは項目を付けない(今までの品と同じ形)
const beatQuestArmLineRoll = (form, rnd = Math.random) => { const n = Object.hasOwn(BEAT_QUEST_ARM_LINE_KIND, form) ? BEAT_QUEST_ARM_LINE_KIND[form].split('|').length : 1, line = n > 1 ? 1 + Math.min(n - 1, Math.floor(rnd() * n)) : 1; return line > 1 ? { line } : {}; };
// 系統の働きのひとこと(「かばう」など)。持つ子を決めていない一覧に出す
const beatQuestArmLineSay = (w) => { const L = w && Object.hasOwn(BEAT_QUEST_ARM_LINE_KIND, w.form) ? BEAT_QUEST_ARM_LINE_KIND[w.form].split('|') : []; return L[(Number(w && w.line) || 1) - 1] || L[0] || ''; };
// 空いた枠を埋める自分の技(その子の元の技)。技に合う能力を1つずつ決めて持たせる(社長 r1226-427「技にあった能力に・全てに効果つけなくてもいい・強さのベースは消費ガッツとの比較」)
//   ガッツは承認表の値を使う。どの子も「効果なし」と「効果付き」を1つずつ。重さは子の持ち味で変える(社長 r1226-429)
//   2つ目は、会心・ひるみ・攻撃低下のどれかを持つ。
//   効果の書き方・効き方・説明の文は、武器の技(BEAT_QUEST_ARM_ROLES)と同じ。名前の規則(beatQuestTechFxIds)と型の上乗せ(重撃・クリティカル・省エネ)は使わない
//   ここに無い子は、下の ownPower・ownLift で弱めた前の形のまま。敵が使う同じ名前の技にも効かない(39-beat-quest-foe-set.jsx)
const BEAT_QUEST_ARM_PLAIN_SAY = '効果なし';
const BEAT_QUEST_ARM_EFFECT_LABEL = Object.freeze({
  reload: () => '次のラウンド使用不可',
  comboUp: n => `連続使用ごと +${n}%`,
  reflect: n => `反射 ${n}%`,
  lastStand: n => `致死回避 ${n}回`,
  longBuff: n => `味方の強化を${n}ラウンド延長`,
  longWeak: n => `敵の弱体を${n}ラウンド延長`,
  perWeak: n => `敵の弱体1つごとに +${n}%`,
  teamGuts: n => `味方全員のガッツ +${n}`,
  regen: n => `毎ラウンド ライフ${n}%回復`,
  heal: n => `味方全員のライフ${n}%回復`,
  revive: n => `味方1体復活・ライフ${n}%で復活`,
  elWeak: n => `有利属性：ダメージ +${n}%`,
  pierce: n => `防御無視 ${n}%`,
  cover: n => `かばう ${n}%`,
  first: n => `1手目：ダメージ +${n}%`,
  defDown: n => `敵の被ダメージ +${n}%`,
  defUp: n => `味方全員の被ダメージ −${n}%`,
  atkDown: n => `敵の攻撃 −${n}%`,
  atkUp: n => `味方全員のダメージ +${n}%`,
  crit: n => `クリティカル率 +${n}`,
  stagger: n => `敵の次の攻撃 −${n}%`,
  spendBuff: n => `強化1つ消費ごと：ダメージ +${n}%`,
  spendWeak: n => `弱体1つ消費ごと：ダメージ +${n}%`,
  drain: n => `ライフ吸収 ${n}%`,
  vsDefDown: n => `敵が防御ダウン中：ダメージ +${n}%`,
  wall: n => `味方全員の次の被ダメージ −${n}%`,
  calm: n => `ヘイト −${n}`,
});
const BEAT_QUEST_ARM_OWN = Object.freeze({
  Mocchi: Object.freeze({
    'sk-0402': Object.freeze({ power: 10, guts: 13, say: BEAT_QUEST_ARM_PLAIN_SAY }), // もんた
    'sk-0401': Object.freeze({ power: 14, guts: 18, stagger: 0.25, say: '敵の次の攻撃 −25%' }), // もちき
  }),
  Tiger: Object.freeze({
    'sk-0386': Object.freeze({ power: 12, guts: 10, say: BEAT_QUEST_ARM_PLAIN_SAY }), // かみつき
    'sk-0385': Object.freeze({ power: 13, guts: 14, crit: 25, say: 'クリティカル率 +25' }), // ひっかき
  }),
  Suezo: Object.freeze({
    'sk-0462': Object.freeze({ power: 7, guts: 11, say: BEAT_QUEST_ARM_PLAIN_SAY }), // しっぽアタック
    'sk-0461': Object.freeze({ power: 7, guts: 13, atkDown: 0.15, turns: 2, say: '敵の攻撃 −15%' }), // ツバはき
  }),
  ...(BEAT_QUEST_ARM_ALL_ON ? beatQuestArmAllOwn((fx, v) => (fx ? BEAT_QUEST_ARM_EFFECT_LABEL[fx](v) : BEAT_QUEST_ARM_PLAIN_SAY)) : {}),
});
// own … その技の役割(武器の役割の1行と同じ形)。これが付いた技は、武器の技と同じ計算・同じ説明で動く
const beatQuestArmOwnTech = (sp, t) => {
  const L = t && Object.hasOwn(BEAT_QUEST_ARM_OWN, String(sp)) ? BEAT_QUEST_ARM_OWN[sp] : null, r = L && Object.hasOwn(L, t.id) ? L[t.id] : null;
  return r ? { ...t, power: r.power, guts: r.guts, say: r.say, own: r } : t;
};
// 技から役割を引く(武器の技も、能力を決めた自分の技も)。技の効果を知りたい所は、全部これを通す
const beatQuestTechRole = (t) => {
  const R = t && (t.armRole || t.own) || beatQuestArmTechRole(t);
  return R && R.reflect && t.reflect ? { ...R, reflect: t.reflect, say: t.say } : R;
};
// 戦いの記録の技の番号から、武器と同じ仕組みの技か(効果の名前を引く所で使う)
const beatQuestArmLikeId = (id, foe = false) => /^wa:/.test(String(id || '')) || !foe && Object.values(BEAT_QUEST_ARM_OWN).some((L) => Object.hasOwn(L, String(id)));
// ふつうの技の名前(画面に出す)。今の武器の形の技の名前をそのまま使う
const BEAT_QUEST_ARM_TECH_NAMES = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_FORMS.map((f) => [f.id, f.f.name])));
// 防ぐ番に、防御の代わりに使える技(守りと回復だけ)
const BEAT_QUEST_ARM_GUARDS = Object.freeze(['bell', 'flute', 'fan', 'tome']);
// 味方だけを助ける技(社長 r1226-272・窓口 12/27): 敵へは当てない(威力0・help に札へ出す中身が入る)。中身を作り直した子(BEAT_QUEST_ARM_SP)だけ
//   魔導書・指揮棒・ばち は、味方へ届く動きができるまでは今のまま敵にも当てる(動きが入ったら、ここへ足す)
//   ほかの28体は、同じ武器に「パンチ」「サンダー」など敵へ当てる技の名前と動きが付いているので、その子を作り直す時に一緒に替える
const BEAT_QUEST_ARM_HELPS = Object.freeze(['bell', 'flute', 'fan']); // 2つめ・3つめの系統は、行の help で決まる
const BEAT_QUEST_ARM_HELP_SP = Object.freeze({ Mocchi: Object.freeze(['gauntlet']), Suezo: Object.freeze(['gauntlet']) }); // その子の時だけ助ける技になる武器: もちもちガード・大べろガード(社長 r1226-329)。ライガーの手甲は攻撃のまま
const beatQuestArmHelpOf = (form, sp, line = 1) => (BEAT_QUEST_ARM_NEW4 && form === 'flag') || (line > 1 ? !!beatQuestArmRoleOf(form, sp, line).help : Object.hasOwn(BEAT_QUEST_ARM_SP, String(sp)) && (BEAT_QUEST_ARM_HELPS.includes(form) || (Object.hasOwn(BEAT_QUEST_ARM_HELP_SP, String(sp)) && BEAT_QUEST_ARM_HELP_SP[sp].includes(form))));
const beatQuestPowText = (t) => (t && t.help ? 'なし' : t ? Math.round(Number(t.power) || 0) : '—'); // 画面に出す威力(整数。計算は小数のまま)。威力を画面に書く所は、全部これを通す
const BEAT_QUEST_ARM_HELP_GROW = 0.5; // 助ける技には威力が無いので、強化と装備ランクの伸びは、この割合で効果の大きさへ入れる
// 重ねて数える物は、この3つずつだけ。血統の個性は別の入れ物に置くので、ここには数えない
const BEAT_QUEST_ARM_BUFFS = Object.freeze(['atkUp', 'defUp', 'regen']);
const BEAT_QUEST_ARM_WEAKS = Object.freeze(['defDown', 'atkDown', 'elWeak']);
const BEAT_QUEST_ARM_RULE = Object.freeze({
  gutsStart: 60, gutsRate: 0.05, // 始めのガッツ / ラウンドの終わりに戻る割合(その子のガッツの上限に対して・社長 r1226-614)
 
  ownPower: 0.6, ownLift: 0.1, // 空いた枠を埋める自分の技: 威力に掛ける数と、小さい一撃を補う分の上限(前は 1 と 0.5。武器を持たない方が早かった・r1223-404)
  // 効果の大きさは成績で変わる(0 にはしない)。long … この成績から続く効果が1ラウンド長い
  grades: Object.freeze([Object.freeze([0.95, 1.25]), Object.freeze([0.8, 1]), Object.freeze([0.6, 0.8]), Object.freeze([0, 0.5])]), long: 0.95,
  mulMax: 4,        // 組み合わせで伸びる倍率の上限
  foeMin: 0.1,      // 敵の攻撃は、守りをどれだけ重ねても1割は残る
  drainMax: 0.3,    // 1回の吸収で戻るのはライフ上限の3割まで
  coverBack: 0.2,   // かばって受けた分の2割を敵へ返す
});
// 1つの効果の上限(成績・レア度・重ねで伸びても、ここで止める。無敵になるのを防ぐ)
const BEAT_QUEST_ARM_CAPS = Object.freeze({ wall: 0.85, stagger: 0.85, cover: 0.8, defUp: 0.55, atkDown: 0.55, defDown: 0.4, atkUp: 0.4, elWeak: 0.6, regen: 0.2, heal: 0.6, revive: 0.8, teamGuts: 40 });
// 武器の育ち: 技の強さの上乗せ(レア度・装備ランク・凸)。強化で伸びるのは能力だけ(BEAT_QUEST_ARM_STAT・社長 r1226-948)
//   hit … 1凸ごとの威力(%)。ふつう4・レア5・エピック6・伝説8 / dup … 1凸ごとの効果(総合力と、種類ごとの技が読む)/ plus・deep … 0凸の土台(beatQuestArmTechPlus)の数え方
const BEAT_QUEST_ARM_GROW = Object.freeze({ rarity: Object.freeze({ N: 0, U: 0.04, R: 0.08, L: 0.14 }), plus: 0.01, deep: 0.02, tier: 0.04, dup: 0.04, dupLv: 10, dupMax: 10, hit: Object.freeze({ N: 4, U: 5, R: 6, L: 8 }), stars: Object.freeze([1, 3, 6]) });
const BEAT_QUEST_ARM_SHARDS = Object.freeze({ N: 4, U: 8, R: 16, L: 30 }); // 分解で出るかけら

// sp … 使う子(1体ごとの違いを重ねる)。空なら武器の役割の表そのまま
const beatQuestArmRoleOf = (form, sp = '', line = 1) => {
  if (Number(line) > 1 && beatQuestArmLineOf({ form, line }, sp) > 1) return { rank: BEAT_QUEST_ARM_ROLES[form].rank, ...BEAT_QUEST_ARM_LINES[sp][form][line - 2] };
  const R = Object.hasOwn(BEAT_QUEST_ARM_ROLES, form) ? BEAT_QUEST_ARM_ROLES[form] : null, L = R && Object.hasOwn(BEAT_QUEST_ARM_SP, String(sp)) ? BEAT_QUEST_ARM_SP[sp] : null;
  return L && Object.hasOwn(L, form) ? { ...R, ...L[form] } : R;
};
// 港の2本。持ち物では既存の uniq で区別する。通常の伝説の槍・斧の名前や技は変わらない。
// 戦いでは legend が話の番号。技のランクと装備ランクは別。効果は通常の成績・レア度・重ね・上限で計算する。
const BEAT_QUEST_PORT_LEGENDS = Object.freeze({
  15: Object.freeze({ ep: 15, uniq: 'port_spear', form: 'spear', name: 'ラブキュート・スピア', move: 'ピーチトルネード',
    power: 20, rank: 4, guts: 24, teamGuts: 28, say: '攻撃・味方全員のガッツ回復' }),
  20: Object.freeze({ ep: 20, uniq: 'port_axe', form: 'axe', name: 'ミステリアス・アクス', move: 'デュー・オルタンシア',
    power: 20, rank: 3, guts: 24, heal: 0.4, weakest: true, say: '攻撃・ライフ割合が最低の味方1体を回復' }),
  // 島の1本(39-beat-quest-island.jsx)。働きは使うたびに替わる(39-beat-quest-island-arm.jsx)
  ...(typeof BEAT_QUEST_ISLAND_LEGEND === 'object' ? { 30: BEAT_QUEST_ISLAND_LEGEND } : {}),
});
const beatQuestPortLegend = (w) => {
  if (!w || w.rarity !== 'L' || !w.uniq) return null;
  return Object.values(BEAT_QUEST_PORT_LEGENDS).find((x) => x.form === w.form && x.uniq === w.uniq) || null;
};
const beatQuestArmTechRole = (t) => (t && t.armRole) || (t && t.legend && BEAT_QUEST_PORT_LEGENDS[t.legend]) || beatQuestArmRoleOf(t && t.form, t && t.by, t && t.line);
const beatQuestArmDupLv = (w) => Math.min(w && w.week ? 6 : BEAT_QUEST_ARM_GROW.dupLv, Math.max(0, Number(w && w.dup) || 0));
// ★(1〜4)は重ねた本数の目印。強さは重ねた本数ぶん、6本目まで伸びる(社長 r1226-903。前は5本で止まっていた)
const beatQuestLimitMark = (x) => (x && x.form ? (x.dup > 0 ? `${x.dup}凸` : '') : x && x.star > 1 ? '★'.repeat(x.star) : ''); // 絵の左上の印。武器は凸の数・前からの防具とアクセの進化は★
const beatQuestArmStar = (w) => 1 + BEAT_QUEST_ARM_GROW.stars.filter((n) => (Number(w && w.dup) || 0) >= n).length;
const beatQuestArmFxUp = (w) => 1 + (BEAT_QUEST_ARM_GROW.rarity[w && w.rarity] || 0) + BEAT_QUEST_ARM_GROW.dup * beatQuestArmDupLv(w);
// 技の強さは、強化では変わらない(強化は能力だけ・社長 r1226-948)。前は強化に入っていた技の分を、装備ランクで決まる0凸の土台にした
//   土台 = 前の上限(+10、ランク1つで +2)まで強化した時と同じ強さ。だから、前から持っている武器の技は弱くならない
//   was … 推奨と譜面の基準の隊を数える時だけ付ける印(保存しない)。技の強さを、限界突破の前の数え方(強化で伸びる)で出す。敵は変えていないので、基準も動かさないため
const beatQuestArmTechWas = (w) => !!w && !!(w.week || w.was);
const beatQuestArmTechPlus = (w) => (beatQuestArmTechWas(w) ? Math.max(0, Number(w.plus) || 0) : 10 + 2 * (Math.max(1, Number(w && w.tier) || 1) - 1));
// 威力の上乗せのうち、土台(0凸の分)と、1凸ごとの 4・5・6・8%(hit)の、全員に付く 4%(dup)を超えた分
const beatQuestArmPlusUp = (w) => { const G = BEAT_QUEST_ARM_GROW, p = beatQuestArmTechPlus(w); return w && w.week ? G.deep * p : w && w.was ? G.plus * Math.min(10, p) + G.deep * Math.max(0, p - 10) : G.plus * 10 + G.deep * (p - 10) + (((w && G.hit[w.rarity]) || 4) / 100 - G.dup) * beatQuestArmDupLv(w); };
const beatQuestArmRankUp = (w) => BEAT_QUEST_ARM_GROW.tier * (Math.max(1, Number(w && w.tier) || 1) - 1);
const beatQuestArmAtkUp = (w) => beatQuestArmFxUp(w) + beatQuestArmPlusUp(w) + beatQuestArmRankUp(w); // 足す順は前のまま(小数の端が変わらないように)
const beatQuestArmHelpUp = (w) => beatQuestArmFxUp(w) + BEAT_QUEST_ARM_GROW.deep * beatQuestArmTechPlus(w) + beatQuestArmRankUp(w); // 助ける技(攻撃しない技)
// 体験版の承認表 e4bd52b。種族・武器・系統ごとに、効果、持続ラウンド、技ランク1〜4の [名前, 威力, ガッツ, 効果量]。
// 持てない種類の1系統目は、持ち物で比べる時だけ使う。装備できる種類は arm-can 側で決める。
// 新4種の効果は成績・強化に左右されない。鏡は技ランクごとに5ポイントずつ、伝説の最上位でさらに5ポイント。
const beatQuestArmNewRanks = (cannon, knuckle, mirror, flag) => ({
  cannon1: ['reload', 0, [cannon[0], 17, 24, 1], [cannon[1], 23, 30, 1], [cannon[2], 31, 37, 1], [cannon[3], 41, 46, 1]],
  knuckle1: ['comboUp', 0, [knuckle[0], 7, 10, 15], [knuckle[1], 10, 13, 15], [knuckle[2], 14, 18, 15], [knuckle[3], 19, 24, 15]],
  mirror1: ['reflect', 0, [mirror[0], 6, 13, 25], [mirror[1], 9, 18, 30], [mirror[2], 13, 25, 35], [mirror[3], 18, 32, 40]],
  flag1: ['lastStand', 0, [flag[0], 0, 30, 1], [flag[1], 0, 28, 1], [flag[2], 0, 26, 1], [flag[3], 0, 24, 1]],
});
const BEAT_QUEST_ARM_TRIAL = Object.freeze({
  Tiger: {
    ...(BEAT_QUEST_ARM_NEW4 ? beatQuestArmNewRanks(
      ['火花弾', '牙の砲弾', '吹雪の一発', '天雷砲'],
      ['踏みこみ拳', '連続放電', '凍てつく拳', '稲妻乱れ打ち'],
      ['氷の鏡', '雪明かり', '真冬の幻', '月下の分身'],
      ['群れの目印', '奮い立つ咆哮', '狼煙の誓い', '不屈の遠吠え'],
    ) : {}),
    sword1: ['longBuff', 0, ['かけぬけ斬り', 11, 14, 1], ['並走の合図', 16, 19, 1], ['長駆け連斬', 22, 25, 2], ['群狼の凱旋', 30, 33, 2]],
    sword2: ['cover', 2, ['背中あずかり', 7, 14, 30], ['しっぽ受け', 12, 19, 40], ['飛びこみ返し', 16, 25, 50], ['仲間を守る刃', 22, 33, 60]],
    sword3: ['crit', 0, ['足払い斬り', 10, 14, 25], ['影撃', 15, 19, 30], ['空中回転アタック', 20, 25, 35], ['牙をむく稲妻', 27, 33, 40]],
    dagger1: ['perWeak', 0, ['鼻先ちくり', 12, 16, 10], ['傷あと探し', 17, 21, 15], ['二の足狩り', 23, 27, 20], ['逃がさぬ追跡', 31, 35, 25]],
    dagger2: ['crit', 0, ['爪先返し', 9, 13, 25], ['つむじ抜き', 14, 18, 30], ['雷撃コンボ', 19, 24, 35], ['瞬きの間に', 26, 32, 40]],
    bell1: ['regen', 3, ['癒しの遠吠え', 0, 16, 5], ['まどろみの鈴', 0, 21, 7], ['こだまする歌', 0, 26, 9], ['月に届ける声', 0, 34, 12]],
    bell2: ['heal', 0, ['毛づくろい', 0, 16, 12], ['いやしの毛並み', 0, 21, 16], ['温もりの輪', 0, 26, 20], ['命を呼ぶ山彦', 0, 33, 26]],
    gauntlet1: ['cover', 2, ['群れの盾', 8, 16, 30], ['肩で押し返す', 13, 21, 40], ['身代わり突進', 18, 27, 50], ['真っ向受け', 24, 35, 60]],
    gauntlet2: ['defUp', 3, ['低い構え', 0, 19, 20], ['氷の足場', 0, 23, 25], ['密集の陣', 0, 30, 35], ['吹雪の防壁', 0, 38, 45]],
    spear1: ['first', 0, ['こごえ突き', 12, 16, 20], ['一番駆け', 17, 21, 25], ['先陣突破', 23, 27, 30], ['白銀の開戦', 31, 35, 35]],
    spear2: ['pierce', 0, ['角合わせ', 12, 16, 15], ['走り高跳び', 17, 21, 20], ['つらら貫き', 23, 27, 25], ['突き刺し', 31, 35, 30]],
    spear3: ['atkDown', 2, ['すね狙い', 11, 16, 15], ['冷気弾', 16, 21, 20], ['前脚しびれ', 22, 27, 25], ['ブリザード', 30, 35, 30]],
    axe1: ['defDown', 2, ['たいあたり', 15, 18, 10], ['火の粉蹴り', 19, 22, 15], ['炎撃', 24, 27, 15], ['焔の大狼', 33, 36, 20]],
    axe2: ['crit', 0, ['跳ね上げ割り', 14, 19, 25], ['ワンツー', 19, 24, 30], ['逆さかかと落とし', 26, 30, 35], ['地平を割る一撃', 35, 38, 40]],
    claw1: ['crit', 0, ['じゃれ爪', 12, 16, 25], ['かぎ裂き', 17, 21, 30], ['交差する爪痕', 23, 27, 35], ['落雷共鳴', 31, 35, 40]],
    claw2: ['perWeak', 0, ['におい追い', 13, 18, 10], ['追いつきざま', 18, 23, 15], ['コンビネーション', 24, 29, 20], ['狩りの終わり', 32, 37, 25]],
    katana1: ['spendBuff', 0, ['すれちがい斬り', 14, 19, 20], ['溜め居合', 19, 24, 25], ['ひらり抜刀', 26, 30, 30], ['走馬灯一閃', 35, 38, 35]],
    katana2: ['crit', 0, ['聞き耳斬り', 13, 17, 25], ['雷撃', 18, 22, 30], ['超雷撃', 24, 28, 35], ['見えない太刀筋', 32, 36, 40]],
    chakram1: ['longWeak', 0, ['まとわり輪', 12, 16, 1], ['からみつく尾', 17, 21, 1], ['戻り道の罠', 23, 27, 2], ['終わらない狩場', 31, 35, 2]],
    chakram2: ['perWeak', 0, ['はずみ撃ち', 11, 15, 10], ['死角へ一跳び', 16, 20, 15], ['牙形の追い風', 22, 26, 20], ['八方囲い', 30, 34, 25]],
    chakram3: ['calm', 0, ['草むら隠れ', 13, 16, 20], ['足音消し', 18, 21, 25], ['霧まぎれ', 24, 27, 30], ['残像だけの森', 32, 35, 35]],
    greatsword1: ['vsDefDown', 0, ['ふみこみ', 15, 20, 15], ['押し倒し', 20, 25, 20], ['ほころび断ち', 27, 31, 25], ['城門くだき', 36, 39, 30]],
    greatsword2: ['stagger', 0, ['あご打ち', 14, 19, 25], ['おどし吠え', 19, 24, 30], ['横なぎ一周', 26, 30, 35], ['大地を揺らす咆哮', 35, 38, 40]],
    scythe1: ['drain', 0, ['いのち刈り', 11, 17, 15], ['喉を潤す牙', 16, 22, 20], ['狼の晩餐', 22, 28, 25], ['満月の息吹', 30, 36, 30]],
    scythe2: ['spendWeak', 0, ['引っかけ倒し', 13, 17, 20], ['踏ん張り崩し', 18, 22, 25], ['逃げ道断ち', 24, 28, 30], ['獲物をさらう嵐', 32, 36, 35]],
    stick1: ['teamGuts', 0, ['肉球の拍子', 11, 15, 10], ['早足行進', 16, 20, 15], ['駆け足の号令', 22, 26, 20], ['百里も一息', 30, 34, 25]],
    staff1: ['elWeak', 2, ['風読み', 13, 17, 15], ['稲光のしるし', 18, 22, 20], ['極寒の息', 24, 28, 25], ['雷雲を呼ぶ角', 32, 36, 30]],
    bow1: ['pierce', 0, ['伏せ射ち', 14, 18, 15], ['耳鳴り矢', 19, 23, 20], ['岩間を通す牙', 26, 29, 25], ['天を射る狼', 35, 37, 30]],
    flute1: ['heal', 0, ['寝息の歌', 0, 20, 15], ['遠くの仲間', 0, 26, 20], ['朝露のしずく', 0, 32, 25], ['谷を渡る調べ', 0, 41, 33]],
    fan1: ['defUp', 3, ['尾であおぐ', 0, 16, 15], ['砂ぼこりの幕', 0, 21, 20], ['舞い上がる雪', 0, 26, 25], ['野山の守り', 0, 34, 35]],
    whip1: ['atkDown', 2, ['後ろ足ばらい', 9, 15, 15], ['もつれる足元', 14, 20, 20], ['鳴り響く威嚇', 19, 26, 25], ['鎖を噛み切る牙', 26, 34, 30]],
    baton1: ['atkUp', 2, ['合図の一声', 0, 14, 15], ['疾風の陣', 0, 18, 20], ['狩人の足取り', 0, 22, 25], ['雷狼の号砲', 0, 29, 35]],
    hammer1: ['stagger', 0, ['ころがし打ち', 13, 18, 25], ['土煙の着地', 18, 23, 30], ['四つ足プレス', 24, 29, 35], ['雪崩落とし', 32, 37, 40]],
    tome1: ['wall', 0, ['まるくなる', 0, 16, 25], ['冬眠の術', 0, 21, 35], ['氷晶の繭', 0, 27, 45], ['北極星の加護', 0, 35, 60]],
  },
  Mocchi: {
    ...(BEAT_QUEST_ARM_NEW4 ? beatQuestArmNewRanks(
      ['もちだま砲', '桜もち花火', '夜ざくら砲', 'おもち山盛り砲'],
      ['もちパンチ', 'もちもち連打', 'もっさん', '特大もち張り手'],
      ['もち鏡', '花びら返し', '月見だいふく', '逆さざくら'],
      ['もち屋ののぼり', '春風の旗', '満開のしるし', '舞い散る桜旗'],
    ) : {}),
    sword1: ['longBuff', 0, ['きりもち一閃', 11, 14, 1], ['のびのび剣舞', 16, 19, 1], ['力もちのおすそ分け', 22, 25, 2], ['花道パレード', 30, 33, 2]],
    sword2: ['cover', 2, ['まるい背中', 10, 14, 30], ['ぷにっと返し', 15, 19, 40], ['抱えこみ受け', 20, 25, 50], ['もっさまの誓い', 27, 33, 60]],
    sword3: ['crit', 0, ['くるり斬り', 10, 14, 25], ['ガッチョ', 15, 19, 30], ['ガッチャー', 20, 25, 35], ['超ガッチョ', 27, 33, 40]],
    stick1: ['teamGuts', 0, ['ぺたぺた拍子', 11, 15, 10], ['お祭り太鼓', 16, 20, 15], ['跳んで手拍子', 22, 26, 20], ['満員御礼', 30, 34, 25]],
    stick2: ['atkUp', 2, ['気合いこねこね', 12, 17, 10], ['つきたて応援', 17, 22, 15], ['もっちりどすこい', 23, 28, 20], ['千人もちつき', 31, 36, 25]],
    bell1: ['regen', 4, ['桜もちの宴', 0, 16, 4], ['茶店でひと休み', 0, 21, 6], ['うとうと子守唄', 0, 27, 8], ['春眠の鐘', 0, 35, 11]],
    bell2: ['heal', 0, ['ひと口だいふく', 0, 16, 12], ['ほっぺのおすそ分け', 0, 21, 16], ['あんこ大盛り', 0, 26, 20], ['幸せのおかわり', 0, 33, 26]],
    gauntlet1: ['cover', 3, ['もちもちガード', 0, 14, 35], ['もっちり受け', 0, 18, 45], ['ふくらむおなか', 0, 23, 60], ['横綱の仁王立ち', 0, 28, 75]],
    gauntlet2: ['defUp', 3, ['ぴたり密着', 0, 19, 20], ['おもちスクラム', 0, 23, 25], ['重ねがさね', 0, 30, 35], ['鏡もちの城', 0, 38, 45]],
    spear1: ['first', 0, ['くしだんご突き', 12, 16, 20], ['ローリンだんご', 17, 21, 25], ['弾丸もちダッシュ', 23, 27, 30], ['開幕の大花火', 31, 35, 35]],
    spear2: ['pierce', 0, ['つま先立ち', 12, 16, 15], ['伸びるくちばし', 17, 21, 20], ['穴あきせんべい', 23, 27, 25], ['天井突きぬけ', 31, 35, 30]],
    spear3: ['atkDown', 2, ['くっつき針', 11, 16, 15], ['足どめあめ', 16, 21, 20], ['水あめの糸', 22, 27, 25], ['ぐるぐる包み', 30, 35, 30]],
    flute1: ['heal', 0, ['春風のしらべ', 0, 20, 15], ['口笛さんぽ', 0, 26, 20], ['野花の便り', 0, 32, 25], ['野原の大合唱', 0, 41, 33]],
    flute2: ['revive', 0, ['おめざの笛', 0, 16, 20], ['おはようモッチ', 0, 21, 30], ['めざめのぺろりん', 0, 27, 40], ['奇跡のアンコール', 0, 35, 55]],
    axe1: ['defDown', 2, ['のしもち割り', 14, 18, 10], ['ずっしり一発', 19, 23, 15], ['ひび割れおかき', 26, 29, 15], ['大地のもちひらき', 35, 37, 20]],
    axe2: ['crit', 0, ['ひざ跳ね打ち', 14, 19, 25], ['ぐるりんもっち', 19, 24, 30], ['宙返りどっすん', 26, 30, 35], ['山を割るおしり', 35, 38, 40]],
    hammer1: ['stagger', 0, ['もちこね打ち', 13, 18, 25], ['しりもち落とし', 18, 23, 30], ['ぺしゃんこプレス', 24, 29, 35], ['どたばた大震動', 32, 37, 40]],
    hammer2: ['defDown', 2, ['すりつぶし', 12, 16, 10], ['両手でぺったん', 17, 21, 15], ['岩せんべい', 23, 26, 15], ['大臼くだき', 31, 34, 20]],
    chakram1: ['longWeak', 0, ['ねばりの輪', 12, 16, 1], ['ぐにゃり巻き', 17, 21, 1], ['戻ってくる帯', 23, 27, 2], ['切れないもちの糸', 31, 35, 2]],
    chakram2: ['perWeak', 0, ['ローリンモッチ', 11, 15, 10], ['輪っかで追いかけ', 16, 20, 15], ['超ローリンモッチ', 22, 26, 20], ['地球をひとまわり', 30, 34, 25]],
    chakram3: ['calm', 0, ['かくれんぼ', 13, 16, 20], ['ころころ逃げ', 18, 21, 25], ['まぎれる花吹雪', 24, 27, 30], ['消える足あと', 32, 35, 35]],
    greatsword1: ['vsDefDown', 0, ['どすこいモッチ', 15, 20, 15], ['腰入れ両断', 20, 25, 20], ['がらあき一刀', 27, 31, 25], ['もっさま', 36, 39, 30]],
    greatsword2: ['stagger', 0, ['おっとっと', 14, 19, 25], ['大の字受け', 19, 24, 30], ['はずんで横なぎ', 26, 30, 35], ['前転大返し', 35, 38, 40]],
    dagger1: ['perWeak', 0, ['ちょい刺し', 12, 16, 10], ['すき間をちくり', 17, 21, 15], ['あとひと押し', 23, 27, 20], ['仕上げの千本串', 31, 35, 25]],
    staff1: ['elWeak', 2, ['つぼみ弾', 13, 17, 15], ['モッチ砲', 18, 22, 20], ['満開のつぼみ', 24, 28, 25], ['大モッチ砲', 32, 36, 30]],
    bow1: ['pierce', 0, ['つぶて飛ばし', 14, 18, 15], ['丸めてびゅん', 19, 23, 20], ['つらぬくだんご', 26, 29, 25], ['空まで一直線', 35, 37, 30]],
    fan1: ['defUp', 3, ['ひらひらもっち', 0, 16, 15], ['さくら吹雪', 0, 21, 20], ['花びらの布団', 0, 26, 25], ['枝垂ざくら', 0, 34, 35]],
    whip1: ['atkDown', 2, ['すらりと伸びる', 9, 15, 15], ['舌で巻き取る', 14, 20, 20], ['抜けない水あめ', 19, 26, 25], ['手足ぐるみ', 26, 34, 30]],
    baton1: ['atkUp', 2, ['ほほえみ', 0, 14, 15], ['おやつの時間', 0, 18, 20], ['もりもりもっちゃん', 0, 22, 25], ['とびきりの笑顔', 0, 29, 35]],
    claw1: ['crit', 0, ['ひっかけ爪', 12, 16, 25], ['ぱちんと弾く', 17, 21, 30], ['かりかり連打', 23, 27, 35], ['一瞬の早業', 31, 35, 40]],
    katana1: ['spendBuff', 0, ['ぐっとためる', 14, 19, 20], ['息止め居合', 19, 24, 25], ['もちふくらまし', 26, 30, 30], ['爆裂もっちり', 35, 38, 35]],
    tome1: ['wall', 0, ['ふわふわ包み', 0, 16, 25], ['白玉の守り', 0, 21, 35], ['おなかの結界', 0, 27, 45], ['雲の上の避難所', 0, 35, 60]],
    scythe1: ['drain', 0, ['ちゅうちゅう吸い', 11, 17, 15], ['もぐもぐ刈り', 16, 22, 20], ['あまい収穫', 22, 28, 25], ['命のごちそう', 30, 36, 30]],
  },
  Suezo: {
    ...(BEAT_QUEST_ARM_NEW4 ? beatQuestArmNewRanks(
      ['ツバ玉砲', 'ぎょろり砲', 'ぎらつく眼光', '目玉全開砲'],
      ['舌先こぶし', '舌の二段打ち', '目玉の鉄拳', 'しっぽ百裂拳'],
      ['心を読む目', 'ウインク返し', 'こだまの歌声', '丸のみ返し'],
      ['目立ちたがり', '大声援', '負けるなコール', '注目の的'],
    ) : {}),
    sword1: ['longBuff', 0, ['ぺろり斬り', 11, 14, 1], ['目くばせ合図', 16, 19, 1], ['尾を振って指揮', 22, 25, 2], ['まばたき禁止令', 30, 33, 2]],
    sword2: ['cover', 2, ['横入り受け', 10, 14, 30], ['しっぽ通せんぼ', 15, 19, 40], ['おとりの目玉', 20, 25, 50], ['大目玉ガード', 27, 33, 60]],
    sword3: ['crit', 0, ['ちら見斬り', 10, 14, 25], ['片目の見切り', 15, 19, 30], ['視線で両断', 20, 25, 35], ['一刀両断', 27, 33, 40]],
    dagger1: ['perWeak', 0, ['ちくりツバ', 12, 16, 10], ['かみつき', 17, 21, 15], ['泣きっ面に針', 23, 27, 20], ['とどめの悪知恵', 31, 35, 25]],
    dagger2: ['crit', 0, ['だまし突き', 9, 13, 25], ['舌先の早業', 14, 18, 30], ['目にも留まらぬ刃', 19, 24, 35], ['まばたきの一突き', 26, 32, 40]],
    bell1: ['regen', 3, ['やすらぐまなざし', 0, 16, 5], ['とろんとひと眠り', 0, 21, 7], ['寝顔の見守り', 0, 26, 9], ['夜通しの子守歌', 0, 34, 12]],
    bell2: ['heal', 0, ['なでなでベロ', 0, 16, 12], ['ほめほめキッス', 0, 21, 16], ['ご機嫌ウインク', 0, 26, 20], ['視界いっぱいの愛', 0, 33, 26]],
    staff1: ['elWeak', 2, ['目玉光線', 13, 17, 15], ['テレパシー', 18, 22, 20], ['熱視線', 24, 28, 25], ['ラブインパクト', 32, 36, 30]],
    staff2: ['defDown', 2, ['弱点さがし', 10, 14, 10], ['あら探し', 15, 19, 15], ['サイコキネシス', 20, 25, 15], ['裸の王様', 27, 33, 20]],
    spear1: ['first', 0, ['とんがり舌突き', 12, 16, 20], ['先回りの舌', 16, 20, 25], ['出会い頭の一突き', 22, 26, 30], ['音速ベロ突き', 30, 34, 35]],
    spear2: ['pierce', 0, ['細目の狙い', 12, 16, 15], ['隙間狙い', 17, 21, 20], ['鼻先すり抜け', 23, 27, 25], ['針穴を通す舌', 31, 35, 30]],
    spear3: ['atkDown', 2, ['くすぐり攻め', 11, 16, 15], ['滑る水たまり', 16, 21, 20], ['なめる', 22, 27, 25], ['ごっそりなめる', 30, 35, 30]],
    flute1: ['heal', 0, ['いやしの鼻歌', 0, 20, 15], ['上機嫌な口笛', 0, 26, 20], ['音はずれの愛情', 0, 32, 25], ['歌う', 0, 41, 33]],
    flute2: ['revive', 0, ['耳もとでひそひそ', 0, 16, 20], ['キッス', 0, 21, 30], ['とび起きる絶叫', 0, 27, 40], ['夢からの呼び声', 0, 35, 55]],
    fan1: ['defUp', 3, ['見切りの目', 0, 16, 15], ['うちわで目隠し', 0, 21, 20], ['あっち向いてほい', 0, 26, 25], ['何でもお見通し', 0, 34, 35]],
    fan2: ['stagger', 0, ['肩すかし', 11, 16, 25], ['じらし作戦', 16, 21, 30], ['投げキッス返し', 22, 27, 35], ['クロノキネシス', 30, 35, 40]],
    whip1: ['atkDown', 2, ['にらみつける', 9, 15, 15], ['じっとり視線', 14, 20, 20], ['ベロビンタ', 19, 26, 25], ['威圧の大目玉', 26, 34, 30]],
    whip2: ['stagger', 0, ['足もとぴしゃり', 10, 15, 25], ['くるぶし絡め', 15, 20, 30], ['なめキッス', 20, 26, 35], ['戦意をくじく平手', 27, 34, 40]],
    baton1: ['atkUp', 2, ['ほら吹き自慢', 0, 14, 15], ['はげましテレパシー', 0, 18, 20], ['やる気キネシス', 0, 22, 25], ['熱血インパクト', 0, 29, 35]],
    baton2: ['teamGuts', 0, ['おだて上手', 14, 18, 10], ['大声で応援', 19, 23, 15], ['ノリノリソング', 26, 29, 20], ['拍手喝采', 35, 37, 25]],
    hammer1: ['stagger', 0, ['どすんとしっぽ', 12, 17, 25], ['後ろ向き落とし', 17, 22, 30], ['よろけて大回転', 23, 28, 35], ['おしおき落雷', 31, 36, 40]],
    hammer2: ['defDown', 2, ['硬いもの試し', 12, 16, 10], ['こじ開け打ち', 17, 21, 15], ['頭上の不意打ち', 23, 26, 15], ['食う', 31, 34, 20]],
    chakram1: ['longWeak', 0, ['輪投げあそび', 12, 16, 1], ['しつこいお誘い', 17, 21, 1], ['回る目玉の暗示', 23, 27, 2], ['抜けられない夢', 31, 35, 2]],
    chakram2: ['perWeak', 0, ['戻り打ち', 11, 15, 10], ['おかえりキッス', 16, 20, 15], ['追いかけるひとみ', 22, 26, 20], ['千里先まで', 30, 34, 25]],
    chakram3: ['calm', 0, ['テレポート', 13, 16, 20], ['気配けし', 18, 21, 25], ['よそ見のすきに', 24, 27, 30], ['残像テレポート', 32, 35, 35]],
    tome1: ['wall', 0, ['まぶたの盾', 0, 16, 25], ['危険予知', 0, 21, 35], ['水晶のまなこ', 0, 27, 45], ['集団テレポート', 0, 35, 60]],
    tome2: ['heal', 0, ['つまみ食い', 0, 14, 10], ['なめなめドロップ', 0, 18, 13], ['不思議なレシピ', 0, 23, 17], ['秘伝の目薬', 0, 29, 22]],
    stick1: ['teamGuts', 0, ['リズム取り', 11, 15, 10], ['はずむおしり', 16, 20, 15], ['ぶかぶか行進', 22, 26, 20], ['お騒がせ楽団', 30, 34, 25]],
    bow1: ['pierce', 0, ['遠目の一射', 14, 18, 15], ['直線ツバ弾', 19, 23, 20], ['透視線', 26, 29, 25], ['夕日を射抜く瞳', 35, 37, 30]],
    gauntlet1: ['cover', 3, ['べろガード', 0, 14, 35], ['大べろガード', 0, 18, 45], ['大口の受け皿', 0, 23, 60], ['鉄壁べろバリア', 0, 28, 75]],
    axe1: ['defDown', 2, ['歯ぎしり', 15, 18, 10], ['歯形を重ねる', 19, 22, 15], ['奥歯でばりばり', 24, 27, 15], ['鎧ごとひとかじり', 33, 36, 20]],
    claw1: ['crit', 0, ['つっつき', 12, 16, 25], ['かすめ取り', 17, 21, 30], ['鋭いまつげ', 23, 27, 35], ['急所キネシス', 31, 35, 40]],
    katana1: ['spendBuff', 0, ['息を止める', 14, 19, 20], ['念力一閃', 19, 24, 25], ['とっておきの一太刀', 26, 30, 30], ['クロノ居合', 35, 38, 35]],
    greatsword1: ['vsDefDown', 0, ['ふらふら斬り', 15, 20, 15], ['狙い斬り', 20, 25, 20], ['重たいひと振り', 27, 31, 25], ['境目のない空', 36, 39, 30]],
    scythe1: ['drain', 0, ['味見', 11, 17, 15], ['横取りベロ', 16, 22, 20], ['ベロ刈り', 22, 28, 25], ['残さず丸のみ', 30, 36, 30]],
  },
  ...(BEAT_QUEST_ARM_ALL_ON ? beatQuestArmAllRows() : {}), // 28体(公開の印が切の間は入れない)
});
const beatQuestArmTrial = (sp) => Object.hasOwn(BEAT_QUEST_ARM_TRIAL, sp);
// 28体の武器の技か。同じ種類の武器でも能力が違うので、オート・総合力・印・刻印は、武器の種類でなく技の能力(armRole)を見る(3体は今までどおり種類で見る)
const beatQuestArmBySp = (t) => BEAT_QUEST_ARM_ALL_ON && !!t && !!t.armRole && Object.hasOwn(BEAT_QUEST_ARM_ALL, String(t.by));
const beatQuestArmHasFx = (t, ids) => !!t && !!t.armRole && ids.some((k) => t.armRole[k]);
// 味方が弱った時に選ぶ技(回復と守り)か。forms … 3体を見る時の武器の種類
const beatQuestArmCares = (t, forms) => (beatQuestArmBySp(t) ? !!t.help && beatQuestArmHasFx(t, ['heal', 'regen', 'revive', 'defUp', 'wall', 'cover', 'lastStand']) : !!t.help || (!(t.line > 1) && forms.includes(t.form)));
// ボス専用武器のうち、決まった能力が要る3本(あふれた回復・深まる防御ダウン・かばった後)。使い手の技にその能力が無い時は、専用武器の技に替える(空振りさせない)
const BEAT_QUEST_ARM_UNIQ_TECH = Object.freeze({
  u_bell: Object.freeze(['regen', 'regen.b', 'ゆれる鈴の音/ぷるんと鳴らす/満ちる響き/あふれる鈴の歌']),
  u_axe: Object.freeze(['defDown', 'defDown.d', '根を張る刃/足もと縛り/絡みつく大根/大地の根しばり']),
  u_gauntlet: Object.freeze(['cover', 'cover.c', '曲がり角の番/通せんぼ/迷路の守り手/出口なしの構え']),
});
const beatQuestArmUniqSeries = (w, sp) => {
  const U = BEAT_QUEST_ARM_ALL_ON && Object.hasOwn(BEAT_QUEST_ARM_ALL, sp) && Object.hasOwn(BEAT_QUEST_ARM_UNIQ_TECH, String(w.uniq)) ? BEAT_QUEST_ARM_UNIQ_TECH[w.uniq] : null; if (!U) return null;
  const own = [1, 2, 3].map((n) => BEAT_QUEST_ARM_TRIAL[sp][w.form + n]).find((s) => s && s[0] === U[0]), G = BEAT_QUEST_ARM_GRADES[U[1]];
  return own || [G.fx, G.turns, ...U[2].split('/').map((name, i) => [name, ...G.rows[i]])];
};
const beatQuestArmRankTech = (w, sp, second = false) => {
  const line = beatQuestArmLineOf(w, sp), series = beatQuestArmUniqSeries(w, sp) || BEAT_QUEST_ARM_TRIAL[sp][w.form + line];
  if (!series) return null;
  const tier = Math.min(16, Math.max(1, Math.floor(Number(w.tier) || 1))) - 1;
  const band = Math.floor(tier / 4), step = tier % 4;
  const offset = w.rarity === 'L' && !second ? 2 : ['R', 'L'].includes(w.rarity) ? 1 : 0;
  const rank = Math.min(4, 1 + band + offset);
  const [effect, turns] = series, [name, base, cost, value] = series[rank + 1];
  const rare = ({ N: 0, U: 8, R: 12, L: 16 })[w.rarity] || 0;
  const week = beatQuestArmTechWas(w), dup = beatQuestArmDupLv(w), grow = rare + 2 * beatQuestArmTechPlus(w) + (week ? 4 * dup : 0), up5 = week ? Math.round : (n) => Math.ceil(n - 1e-9); // 5きざみは切り上げる(前の強さより下がらないように)
  const hit = rare + 100 * beatQuestArmPlusUp(w) + 4 * beatQuestArmDupLv(w); // 威力の伸び。効果・消費は grow
  const unit = ['regen', 'heal', 'longBuff', 'longWeak'].includes(effect) ? 1 : 5;
  const flat = ['reload', 'lastStand', 'crit', 'longWeak', 'longBuff', 'calm', 'teamGuts'].includes(effect);
  const cap = Math.round((BEAT_QUEST_ARM_CAPS[effect] ?? (flat ? 100 : 1)) * (flat ? 1 : 100));
  let power = 0, amount = effect.startsWith('long') ? value : unit * up5(value * (100 + grow + 8 * step) / (100 * unit));
  // 丸めで成長が止まらないよう、前の装備ランクとふつうの値を下限にする。支援技は消費を軽くする。
  for (let j = 0; j <= band; j++) {
    const [, p, , v] = series[Math.max(1, rank - band + j) + 1];
    if (!base) {
      amount = Math.max(j ? amount + unit : unit, unit * up5(v * (100 + grow) / (100 * unit)));
      continue;
    }
    for (let i = 0; i <= (j === band ? step : 3); i++) {
      const pct = 100 + hit + 8 * i;
      power = Math.max(power + 1, Math.round(p * pct / 100), Math.round(p * (pct - rare) / 100) + (rare ? 1 : 0));
    }
  }
  if (effect === 'reflect') amount = value + (w.rarity === 'L' && rank === 4 ? 5 : 0);
  else if (['reload', 'comboUp', 'lastStand'].includes(effect)) amount = value;
  else if (week) amount = Math.min(cap, amount);
  else amount = Math.min(cap + dup, amount + (effect.startsWith('long') || !dup ? 0 : Math.ceil(dup * Math.max(1, value * 0.05) - 1e-9) + 1)); // 1凸ごとに元の数の5%(1ポイントより小さくしない・1凸めはもう1ポイント)。上限も1凸で1ポイント上がるので、10凸まで止まらない
  // 旗(致死回避)は威力も効果の数も増えないので、1凸ごとに消費が必ず1軽くなる
  const guts = base ? cost : Math.max(5, cost - Math.round((grow + (week || effect === 'lastStand' ? 0 : 4 * dup) + 8 * step) / 8) - (!week && effect === 'lastStand' ? dup : 0));
  const say = BEAT_QUEST_ARM_EFFECT_LABEL[effect](amount);
  const armRole = { [effect]: flat ? amount : amount / 100, turns, say };
  const island = !second && typeof beatQuestIslandUniqueOf === 'function' && beatQuestIslandUniqueOf(w); // 島の専用武器の働きは、1つ目の技に付く
  return { id: `wa:${w.uid}${second ? ':2' : ''}`, from: 'arm', uid: w.uid, form: w.form, by: sp, ...(line > 1 ? { line } : {}), ...(island ? { islandUq: island.ep } : {}), name, kind: 'best', dist: [], habit: '',
    power, rank, guts, armRole, say, fxUp: 1, ...(week || !dup ? {} : { capUp: flat ? dup : dup / 100 }), ...(!base ? { help: say, up: beatQuestArmHelpUp(w) } : {}) };
};
const beatQuestArmTech = (w, sp = '') => {
  const rank = w && beatQuestArmTrial(sp) && !beatQuestPortLegend(w) && beatQuestArmRankTech(w, sp); if (rank) return rank; // 種族の表に行が無い武器は、下の、武器の種類ごとの技へ戻る(技が出ない・札が落ちるのを防ぐ)
  const line = beatQuestArmLineOf(w, sp), R = beatQuestPortLegend(w) || beatQuestArmRoleOf(w && w.form, sp, line), help = !!R && !R.ep && beatQuestArmHelpOf(w.form, sp, line), up = help ? beatQuestArmHelpUp(w) : beatQuestArmAtkUp(w), fx = beatQuestArmFxUp(w), fxUp = help ? fx + (up - fx) * BEAT_QUEST_ARM_HELP_GROW : fx, island = typeof beatQuestIslandUniqueOf === 'function' && beatQuestIslandUniqueOf(w); if (!R) return null; // up … 武器の育ちの倍率(総合力が読む)
  // 体験版以外でも、鏡の反射率は同じ装備ランク・レア度の主技にそろえる。
  const mirror = R.reflect && beatQuestArmRankTech(w, 'Suezo');
  return { id: `wa:${w.uid}`, from: 'arm', uid: w.uid, form: w.form, by: sp, ...(line > 1 ? { line } : {}), ...(R.ep ? { legend: R.ep } : {}), ...(island ? { islandUq: island.ep } : {}), name: R.move || (typeof beatQuestArmMoveName === 'function' && beatQuestArmMoveName(sp, w.form, w.tier, line)) || BEAT_QUEST_ARM_TECH_NAMES[w.form], kind: 'best', dist: [], habit: '', power: help ? 0 : Math.round(R.power * up * 10) / 10, ...(help ? { help: beatQuestArmHelpText(R, fxUp), up } : {}), rank: R.rank, guts: R.guts, fxUp, say: R.say, ...(mirror ? { reflect: mirror.armRole.reflect, say: mirror.say } : {}) };
};

const beatQuestArmTechs = (w, sp) => {
  const main = beatQuestArmTech(w, sp);
  if (!main) return [];
  const second = main.armRole && w.rarity === 'L' && beatQuestArmRankTech(w, sp, true);
  return second && second.rank !== main.rank ? [main, second] : [main];
};

// 旧保存には同じ技の武器が複数ある。装備と総合力の計算用には全て残し、
// 技セットと戦いでは同名の技のうち威力が高い方、同じ威力なら消費の軽い方を出す。
const beatQuestArmChoices = (techs) => {
  const choices = new Map();
  for (const t of techs) {
    const key = t.armRole ? t.name : t.id, old = choices.get(key);
    if (!old || t.power > old.power || (t.power === old.power && t.guts < old.guts)) choices.set(key, t);
  }
  return [...choices.values()];
};

// ── 戦いの中の計算 ──
// 状態: 隊員 m.ab(強化 { id: { v, t } })・m.ac(かばう { v, t })/ 敵 foe.ad(弱体)・foe.stag(ひるみ)/ 戦い st.aw(次の1回の守り)・st.armActed(このラウンドに味方が動いたか)
const beatQuestArmRate = (p) => { const r = Number(p && typeof p === 'object' ? p.rate : p); return Number.isFinite(r) ? Math.max(0, Math.min(1, r)) : 0; };
// 判定を足し合わせた時の小さな誤差で段が落ちないよう、ごくわずかだけ許す
const beatQuestArmGrade = (rate) => BEAT_QUEST_ARM_RULE.grades.find(([at]) => beatQuestArmRate(rate) + 1e-9 >= at)[1];
const beatQuestArmFx = (t, id, rate) => {
  const R = beatQuestTechRole(t), v = R && R[id]; if (!(v > 0)) return 0;
  return Math.min((BEAT_QUEST_ARM_CAPS[id] ?? Infinity) + (Number(t.capUp) || 0), v * beatQuestArmGrade(rate) * (Number(t.fxUp) || 1));
};
// 武器の回復量。ヒールバッチは回復・吸収に効く。復活時のライフはそのまま。
const beatQuestArmHealUp = (st, m, id) => (st.tl ? beatQuestTalentHealUp(m) : 1) * (m?.itemFight && id !== 'revive' ? beatQuestItemsHealMul(m) : 1);
// その成績での、効果1つの大きさ。戦いの計算(beatQuestArmApply)と、画面の説明(beatQuestArmRows)が、同じここを読む
const beatQuestArmFxNow = (st, m, t, id, p) => {
  const v = beatQuestArmFx(t, id, st.tl ? beatQuestTalentRate(m, beatQuestArmRate(p)) : beatQuestArmRate(p)), up = beatQuestArmHealUp(st, m, id);
  return up > 1 && ['heal', 'regen', 'revive'].includes(id) ? Math.min(BEAT_QUEST_ARM_CAPS[id], v * up) : v;
};
const beatQuestArmOn = (box, id) => (box && box[id] && box[id].t > 0 ? box[id].v : 0);
const beatQuestArmCount = (box, ids) => ids.filter((id) => beatQuestArmOn(box, id) > 0).length;
// この技の倍率(状態は変えない)。good … 有利な属性の攻撃か。返す n は札に出す「今の数」
const beatQuestArmHit = (st, i, t, { good = false } = {}) => {
  const R = beatQuestTechRole(t) || {}, m = st.members[i], foe = st.foe;
  const buffs = beatQuestArmCount(m.ab, BEAT_QUEST_ARM_BUFFS), weaks = beatQuestArmCount(foe.ad, BEAT_QUEST_ARM_WEAKS);
  const n = R.spendBuff ? buffs : R.spendWeak || R.perWeak ? weaks : 0;
  const combo = BEAT_QUEST_ARM_NEW4 && R.comboUp && m.fist?.id === t.id ? m.fist.n * R.comboUp : 0;
  const own = combo + n * (R.spendBuff || R.spendWeak || R.perWeak || 0) + (R.first && !st.armActed ? R.first : 0) + (R.vsDefDown && beatQuestArmOn(foe.ad, 'defDown') > 0 ? R.vsDefDown : 0);
  const mul = (1 + beatQuestArmOn(m.ab, 'atkUp')) * (1 + beatQuestArmOn(foe.ad, 'defDown')) * (good ? 1 + beatQuestArmOn(foe.ad, 'elWeak') : 1) * (1 + own);
  const T = st.tl ? beatQuestTalentHit(st, i, t) : null; // 能力・刻印・専用武器(39-beat-quest-talent.jsx)。武器のつながりの上限の外で掛ける
  return { mul: Math.min(BEAT_QUEST_ARM_RULE.mulMax, mul) * (T ? T.mul : 1), own, n, crit: (R.crit || 0) + (T ? T.crit : 0), pierce: (R.pierce || 0) + (st.islandGear ? beatQuestIslandPierce(st, i, t) : 0) };
};
// 同じ効果は重ねない。「大きさ × 残り」が同じか上の時だけ入れ替える
const beatQuestArmPut = (box, id, v, t) => { const x = box[id]; if (v > 0 && t > 0 && (!x || !(x.t > 0) || x.v * x.t <= v * t)) box[id] = { v, t }; };
// 技を使った後: 使い切る → 効果をかける(st を書き替える)。dmg … 与えたダメージ。返すのは起きた事の一覧(画面と記録に使う)
const beatQuestArmApply = (st, i, t, p, dmg = 0) => {
  const R = beatQuestTechRole(t), out = []; st.armActed = true;
  if (BEAT_QUEST_ARM_NEW4) {
    // 連続回数は使い手ごと。守る番に別の技をはさんだ時も解除する。
    const x = st.members[i];
    if (R?.comboUp) x.fist = { id: t.id, n: x.fist?.id === t.id ? Math.min(3, x.fist.n + 1) : 1 };
    else delete x.fist;
    if (R?.reload) x.reload = { id: t.id, round: st.round + R.reload };
    if (R?.reflect) x.reflect = R.reflect;
    if (R?.lastStand) { st.flag = { i, active: true, until: st.round + 1 }; out.push('lastStand'); } // 記録に残す(無いと、結果の札に「変化なし」と出る)
  }
  if (!R) return out;
  const weakCount = st.islandGear ? beatQuestArmCount(st.foe.ad, BEAT_QUEST_ARM_WEAKS) : 0; // 島の鎌だけが読む。使い切る前に数える
  const m = st.members[i], foe = st.foe, rate = st.tl ? beatQuestTalentRate(m, beatQuestArmRate(p)) : beatQuestArmRate(p), healUp = beatQuestArmHealUp(st, m, 'drain');
  const fx = (id) => beatQuestArmFxNow(st, m, t, id, p);
  const turns = (R.turns || 0) + (rate + 1e-9 >= BEAT_QUEST_ARM_RULE.long ? 1 : 0), up = st.members.filter((x) => x.hp > 0);
  if (R.spendBuff && beatQuestArmCount(m.ab, BEAT_QUEST_ARM_BUFFS)) { m.ab = {}; out.push('spendBuff'); }
  if (R.spendWeak && beatQuestArmCount(foe.ad, BEAT_QUEST_ARM_WEAKS)) { foe.ad = {}; out.push('spendWeak'); }
  if (R.drain && dmg > 0 && m.hp > 0) { m.hp = Math.min(m.hpMax, m.hp + Math.round(Math.min(m.hpMax * BEAT_QUEST_ARM_RULE.drainMax, dmg * R.drain * healUp))); out.push('drain'); }
  if (foe.hp > 0) {
    foe.ad = foe.ad || {};
    const longer = st.tl && BEAT_QUEST_ARM_WEAKS.some((id) => R[id]) ? beatQuestTalentLinger(m) : 0;
    for (const id of BEAT_QUEST_ARM_WEAKS) if (R[id]) { beatQuestArmPut(foe.ad, id, fx(id), turns + longer); out.push(id); }
    if (R.longWeak && beatQuestArmCount(foe.ad, BEAT_QUEST_ARM_WEAKS)) { for (const x of Object.values(foe.ad)) if (x.t > 0) x.t += R.longWeak; out.push('longWeak'); }
    if (R.stagger) { foe.stag = Math.max(Number(foe.stag) || 0, fx('stagger')); out.push('stagger'); }
  }
  const patient = R.weakest ? st.members[beatQuestArmWeakest(st)] : null;
  for (const x of up) {
    x.ab = x.ab || {};
    for (const id of BEAT_QUEST_ARM_BUFFS) if (R[id]) beatQuestArmPut(x.ab, id, fx(id), turns + (st.tl ? beatQuestTalentLong(m) : 0));
    if (R.longBuff) for (const b of Object.values(x.ab)) if (b.t > 0) b.t += R.longBuff;
    if (R.teamGuts && Number.isFinite(x.guts)) x.guts = Math.min(beatQuestGutsMaxOf(x), x.guts + Math.round(fx('teamGuts')));
    if (R.heal && (!R.weakest || patient === x)) x.hp = Math.min(x.hpMax, x.hp + Math.round(x.hpMax * fx('heal')));
  }
  for (const id of [...BEAT_QUEST_ARM_BUFFS, 'longBuff', 'teamGuts', 'heal']) if (R[id]) out.push(id);
  if (R.revive) { const down = st.members.find((x) => !(x.hp > 0)); if (down) { down.hp = Math.max(1, Math.round(down.hpMax * fx('revive'))); down.ab = {}; down.ac = null; st.rv = st.members.indexOf(down); out.push('revive'); } }
  if (R.cover && m.hp > 0) { m.ac = { v: fx('cover'), t: turns }; out.push('cover'); }
  if (R.taunt) beatQuestHateAdd(st, i, R.taunt); if (R.calm) beatQuestHateAdd(st, i, -R.calm);
  if (R.wall) { st.aw = Math.max(Number(st.aw) || 0, fx('wall')); out.push('wall'); }
  if (st.islandGear && (t.islandUq || t.legend === 30)) beatQuestIslandArmApply(st, i, t, p, weakCount, out);
  return out;
};
// 敵の攻撃に掛ける数(隊全体)と、受ける子ごとの数。守りを全部重ねても foeMin は残す
const beatQuestArmTake = (st, j) => Math.max(BEAT_QUEST_ARM_RULE.foeMin, (1 - beatQuestArmOn(st.foe.ad, 'atkDown')) * (1 - (Number(st.foe.stag) || 0)) * (1 - (Number(st.aw) || 0)) * (1 - beatQuestArmOn(st.members[j].ab, 'defUp')) * beatQuestExTake(st, j) * (st.tl ? beatQuestTalentTake(st, j) : 1)) * (1 + (Number(st.members[j].bare) || 0));
// かばう: j が受ける e のうち、だれが(to)いくつ(moved)代わりに受け、いくつ(back)返すか
const beatQuestArmCover = (st, j, e) => {
  let to = -1, v = 0; st.members.forEach((x, k) => { if (k !== j && x.hp > 0 && x.ac && x.ac.t > 0 && x.ac.v > v) { v = x.ac.v; to = k; } });
  const moved = to < 0 ? 0 : Math.round(Math.max(0, e) * v); return { to, moved, back: Math.round(moved * BEAT_QUEST_ARM_RULE.coverBack) };
};
// かばった分・ボスのこだまも、実際に受ける子ごとに判定。守りで吸収した分と過剰な分は返さない。
const beatQuestArmSurvive = (st, i, before, damage) => {
  const m = st.members[i];
  if (!(before > 0) || !(damage > 0)) return;
  // 全体攻撃で肩代わりと直撃を両方受けても、同じ攻撃の中ではライフ1を保つ。
  if (m.hp <= 0 && st.flag?.active && (!m.flagSaved || m.flagHit)) {
    if (!m.flagSaved) beatQuestExNote(st, { k: 'lastStand', i });
    m.hp = 1; m.flagSaved = true; m.flagHit = true;
  }
  if (m.reflect) {
    const v = Math.round(Math.min(damage, before) * m.reflect);
    if (v) m.reflected = (m.reflected || 0) + v;
  }
};
// 1回分のダメージを、かばいこみで当てる(返すのは、かばった分)。vs … 1体ごとの受けたダメージの並び(ここへ足す)
const beatQuestArmHurt = (st, j, e, floor = 0, vs = []) => {
  if (beatQuestExDodge(st, j, e)) return 0;
  const c = beatQuestArmCover(st, j, e), f = st.foe;
  const took = (k, v) => {
    const prior = vs[k] || 0;
    if (st.members[k].itemFight) v = beatQuestItemsTaken(st.members[k], v);
    // 港の周回・修行は、かばった分を含む1手の合計も保護する。物語は計算した被害をそのまま使う。
    if (st.run?.ch >= 2 && ((st.run.lap && f.port) || st.run.train)) {
      const m = st.members[k];
      v = Math.min(v, Math.max(0, m.hpMax - 1 - prior) + (Number(m.sh) || 0));
    }
    if (st.members[k].shell) v = Math.round(v * 0.8); // 波止場の手甲
    const before = st.members[k].hp, hurt = beatQuestExSuffer(st, k, v, floor);
    if (BEAT_QUEST_ARM_NEW4) beatQuestArmSurvive(st, k, before, hurt);
    vs[k] = prior + hurt;
  };
  took(j, e - c.moved);
  if (c.to >= 0) {
    if (st.tl && c.moved > 0) st.members[c.to].tl.cov = 1;
    if (c.moved > 0 && st.members[c.to].shellCover) st.members[c.to].nextShell = true; // 波止場の手甲
    took(c.to, c.moved);
    // 返した分で敵は倒れない(1は残す)。数えるのは本当に減った分だけ・もう倒れている敵には返さない
    if (f.hp > 0) { const was = f.hp; f.hp = Math.max(1, was - c.back); st.dealt += was - f.hp; }
  }
  return c.moved;
};
// 使った時に戻ったライフと、復活した味方も数える(記録に出す)。heal … 戻ったライフの合計(復活した味方の分は入れない)/ rise … 復活した味方の番号(いなければ -1)
const beatQuestArmApplyLog = (st, i, t, p, dmg = 0) => {
  const h0 = st.members.map((m) => m.hp), fx = beatQuestArmApply(st, i, t, p, dmg), up = st.members.map((m, k) => (h0[k] > 0 ? Math.max(0, m.hp - h0[k]) : 0));
  return { fx, heal: up.reduce((n, v) => n + v, 0), rise: st.members.findIndex((m, k) => !(h0[k] > 0) && m.hp > 0) };
};
// ── 画面の説明 ── 名前は1か所(記録・効果の窓が読む)。数字は下の beatQuestArmRows が、戦いと同じ計算から出す
const BEAT_QUEST_ARM_FX_NAMES = Object.freeze({ teamGuts: 'ガッツ回復', heal: 'ライフ回復', regen: '毎ラウンド回復', revive: '復活', atkUp: '与ダメージ増加', defUp: '被ダメージ減少', defDown: '防御ダウン', atkDown: '攻撃ダウン', elWeak: '属性の弱み', stagger: 'ひるみ', wall: '守り', cover: 'かばう', longBuff: '強化を延長', longWeak: '弱体を延長', spendBuff: '強化を消費', spendWeak: '弱体を消費', drain: '吸収', lastStand: '致死回避', gravity: '追い打ち', islandBell: '八音の回復' });
const BEAT_QUEST_ARM_FX_SAY = Object.freeze({ // [何が, だれに(空なら書かない), 数の前の印, 点で書くか]
  teamGuts: ['ガッツ', '味方全員', '+', true], heal: ['ライフ回復', '味方全員', ''], regen: ['毎ラウンドのライフ回復', '味方全員', ''], revive: ['復活（復活時のライフ）', '戦闘不能の味方1体', ''],
  atkUp: ['与ダメージ', '味方全員', '+'], defUp: ['被ダメージ', '味方全員', '−'], defDown: ['敵の被ダメージ', '', '+'], atkDown: ['敵の攻撃', '', '−'], elWeak: ['有利属性ダメージ', '味方全員', '+'],
  stagger: ['敵の次の攻撃', '', '−'], wall: ['次の被ダメージ', '味方全員', '−'], cover: ['かばう（被ダメージ肩代わり）', '', ''],
});
// 助ける相手。かばう技は、自分には効かない
const beatQuestHelpWho = (t) => { const R = t && beatQuestTechRole(t); return R && R.cover ? 'ほかの味方' : '味方全員'; };
// ライフは整数にしてから戻す。18% × 1.25 が浮動小数点で 22.49999…% になっても表示は23%。
const beatQuestArmPercent = (id, v) => Math.round(v * 100 + (['heal', 'revive'].includes(id) ? 1e-9 : 0));
// 味方だけを助ける技の中身。成績80%の時の大きさ(「ライフ30%回復・復活」「被ダメージ −35%」)
const beatQuestArmHelpText = (R, up) => { const v = (id) => Math.min(BEAT_QUEST_ARM_CAPS[id], R[id] * up), pc = (id) => `${beatQuestArmPercent(id, v(id))}%`;
  if (R.lastStand) return R.say;
  return [R.cover ? `かばう ${pc('cover')}` : '', R.regen ? `継続回復 ${pc('regen')}` : '', R.heal ? `回復 ${pc('heal')}` : '', R.revive ? '復活' : '', R.defUp ? `被ダメージ −${pc('defUp')}` : '', R.wall ? `次の被弾 −${pc('wall')}` : '', R.teamGuts ? `ガッツ +${Math.round(v('teamGuts'))}` : ''].filter(Boolean).join('・'); };
// 技の効果の説明の並び。graded … 成績で変わる物 { id, name, who, at: [{ rate, s 数, turns }] }(at は成績の高い順)/ それ以外は { id, text }
const beatQuestArmRows = (st, m, t) => {
  if (t && t.legend === 30) return beatQuestGravityRows(m, t);
  const R = beatQuestTechRole(t), out = []; if (!R) return out; const pc = (v) => `${Math.round(v * 100)}%`, healUp = beatQuestArmHealUp(st, m, 'drain'), long = st.tl ? beatQuestTalentLong(m) : 0, linger = st.tl && m.tl.linger > 0 ? 1 : 0;
  for (const [id, [name, who, sign, point]] of Object.entries(BEAT_QUEST_ARM_FX_SAY)) if (R[id]) {
    const more = BEAT_QUEST_ARM_BUFFS.includes(id) ? long : BEAT_QUEST_ARM_WEAKS.includes(id) ? linger : 0;
    const target = R.weakest && id === 'heal' ? '残りライフの割合が最低の味方1体' : who;
    out.push({ id, name, who: target, at: BEAT_QUEST_ARM_RULE.grades.map(([rate]) => { const v = beatQuestArmFxNow(st, m, t, id, rate); return { rate, s: `${sign}${point ? Math.round(v) : beatQuestArmPercent(id, v) + '%'}`, turns: R.turns ? R.turns + (rate >= BEAT_QUEST_ARM_RULE.long ? 1 : 0) + more : 0 }; }) });
  }
  const add = (id, text) => { if (R[id]) out.push({ id, text }); };
  add('reload', '次のラウンドはこの技だけ使用不可');
  add('comboUp', `連続使用ごと +${pc(R.comboUp)}（3回まで・別の技で解除）`);
  add('reflect', `次の自分の番まで受けたダメージの${pc(R.reflect)}を反射`);
  add('lastStand', '次の自分の番まで致死回避・ライフ1で残る（1戦で各1回・連続使用不可）');
  add('longBuff', `味方全員の強化を${R.longBuff}ラウンド延長`); add('longWeak', `敵の弱体を${R.longWeak}ラウンド延長`);
  add('perWeak', `この技のダメージ：敵の弱体1つごとに +${pc(R.perWeak)}`); add('spendBuff', `この技のダメージ：自分の強化1つごとに +${pc(R.spendBuff)}（強化は消費）`); add('spendWeak', `この技のダメージ：敵の弱体1つごとに +${pc(R.spendWeak)}（弱体は消費）`);
  add('first', `この技のダメージ：ラウンドの1手目は +${pc(R.first)}`); add('vsDefDown', `この技のダメージ：敵が防御ダウン中は +${pc(R.vsDefDown)}`);
  add('crit', `クリティカル率：+${R.crit}`); add('pierce', `敵の防御を無視：${pc(R.pierce)}`); add('drain', `ライフ吸収：与ダメージの${pc(R.drain * healUp)}（最大ライフの${pc(BEAT_QUEST_ARM_RULE.drainMax)}まで）`);
  if (R.cover) out.push({ id: 'coverBack', text: `かばったダメージの${pc(BEAT_QUEST_ARM_RULE.coverBack)}を敵へ返す` });
  if (t.islandUq) out.push({ id: 'islandUq', text: beatQuestIslandUniqueText(t.islandUq) });
  add('taunt', `ヘイト：+${R.taunt}`); add('calm', `ヘイト：−${R.calm}`);
  return out;
};
const beatQuestArmGuardTech = (t) => !!t && t.from === 'arm' && (!!t.help || (!t.armRole && !(t.line > 1) && BEAT_QUEST_ARM_GUARDS.includes(t.form))); // 味方だけを助ける技と、(段の表に無い)1つめの守りと回復の武器
// 敵の番が終わったら、次の1回だけの物(ひるみ・守り)を使い切る
const beatQuestArmFoeDone = (st) => {
  st.foe.stag = 0; st.aw = 0; beatQuestExFoeDone(st);
  if (BEAT_QUEST_ARM_NEW4) st.members.forEach((m, i) => {
    delete m.flagHit;
    // 倒れた子は次の番が飛ぶ。全体攻撃・こだまの全員分を受け終えた所で切る。
    if (m.hp <= 0) {
      delete m.reflect;
      if (st.flag?.i === i) st.flag.active = false;
    }
  });
};
// 装備の刻印の、ガッツとライフの足し分(防具・アクセ m.fx + 武器 m.tl)。上限は1体に合わせて
const BEAT_QUEST_ARM_KEEP_CAPS = Object.freeze({ gutsStart: 40, gutsCap: 50, gutsRound: 0.1, lifeRound: 0.06 });
const beatQuestArmKeep = (m, k) => {
  const pt = k === 'gutsStart' || k === 'gutsCap' ? 100 : 1, own = m && m.keepOn && m.fx && Number.isFinite(m.fx[k]) ? m.fx[k] * pt : 0, arm = m && m.tl && typeof beatQuestTalentOwn === 'function' ? beatQuestTalentOwn(m, k) : 0;
  return Math.max(0, Math.min(BEAT_QUEST_ARM_KEEP_CAPS[k], own + arm));
};
// ラウンドの終わりに戻るガッツ(上限の5% + 刻印)
const beatQuestArmGutsBack = (m) => Math.round(beatQuestGutsMaxOf(m) * (BEAT_QUEST_ARM_RULE.gutsRate * (m.keepOn && m.fx && m.fx.gutsUp > 0 ? m.fx.gutsUp : 1) + beatQuestArmKeep(m, 'gutsRound')));
// ラウンドの終わり: 毎ラウンドの回復・ガッツ・残りラウンドを1つ減らす
const beatQuestArmRoundEnd = (st) => {
  const tick = (box) => Object.fromEntries(Object.entries(box || {}).map(([k, x]) => [k, { v: x.v, t: x.t - 1 }]).filter(([, x]) => x.t > 0));
  for (const m of st.members) {
    const rg = beatQuestArmOn(m.ab, 'regen') + beatQuestArmKeep(m, 'lifeRound') * (m.itemFight ? beatQuestItemsHealMul(m) : 1);
    if (m.hp > 0) { if (rg) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * rg)); if (Number.isFinite(m.guts)) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + beatQuestArmGutsBack(m)); }
    m.ab = m.hp > 0 ? tick(m.ab) : {}; m.ac = m.hp > 0 && m.ac && m.ac.t > 1 ? { v: m.ac.v, t: m.ac.t - 1 } : null;
  }
  st.foe.ad = tick(st.foe.ad); st.armActed = false; beatQuestExRoundEnd(st); if (st.tl) beatQuestTalentRoundEnd(st);
  if (Array.isArray(st.foe.quirks) && st.foe.quirks.includes('cheer')) st.foe.cheer = (Number(st.foe.cheer) || 0) + 1;
};
// 次の戦いへ持ち越す強化: 1つだけ・残り1ラウンド(全部持ち越すと、山場が毎回「開幕に刀」になる)
const beatQuestArmCarry = (m) => { const l = m && m.hp > 0 ? BEAT_QUEST_ARM_BUFFS.filter((id) => beatQuestArmOn(m.ab, id) > 0) : []; if (!l.length) return {}; const id = l.reduce((a, b) => (m.ab[b].t > m.ab[a].t ? b : a)); return { [id]: { v: m.ab[id].v, t: 1 } }; };

// ── 敵の癖(社長 r1223-246・255・QUIRKS.md)。山場の敵だけ・新しい武器で戦う時だけ ──
//   状態は敵に持つ: foe.quirks(癖の並び)・foe.acts(動いた回数)・foe.actAt(最後に動いたラウンド)・foe.cheer(歓声)・foe.top(いちばん強く撃った子)
const BEAT_QUEST_QUIRKS = Object.freeze({
  munch: Object.freeze({ name: 'もぐもぐ', up: 1.3, text: '奇数ラウンドは食べていて動かない。食べた次は攻撃が強い' }),
  swell: Object.freeze({ name: 'ふくらむ', up: 0.6, text: '体力が減るほど攻撃が上がる' }),
  shell: Object.freeze({ name: '固い守り', taken: 0.75, text: '被ダメージ減少。防御ダウン中だけ無効' }),
  twice: Object.freeze({ name: '追い風', at: 0.5, text: '体力が半分を切ると、1ラウンドに2回動く' }),
  aimWeak: Object.freeze({ name: 'にらむ', up: 1.6, text: '1番弱った相手を狙い、強く攻撃する' }),
  steal: Object.freeze({ name: '盗む', every: 2, heal: 0.1, text: '2回に1回、味方の強化を1種類取って元気になる' }),
  echo: Object.freeze({ name: 'こだま', back: 0.77, max: 0.35, text: '1番強く撃った相手へ、強さに合わせて返す' }),
  charge: Object.freeze({ name: 'ためる', every: 3, big: 2, bigBest: 1.3, small: 0.85, text: '3回に1回、大技を撃つ' }),
  brace: Object.freeze({ name: '大技の構え', mul: 0.6, open: 0.3, text: '大技の前に構える。守りの技か、敵の攻撃を弱らせる技を使っておくと受け止められ、体勢が崩れる' }), // 第1章は後半のボスだけ(社長 r1226-319)
  cheer: Object.freeze({ name: '歓声', up: 0.12, max: 10, text: 'ラウンドごとに攻撃が上がる。弱体をかけると静まる' }),
});
const BEAT_QUEST_STORY_QUIRKS = Object.freeze({ 1: ['munch'], 2: ['swell'], 3: ['shell'], 4: ['twice'], 5: ['aimWeak'], 6: ['steal'], 7: ['echo', 'brace'], 8: ['charge', 'brace'], 9: ['cheer', 'brace'], 10: ['shell', 'charge', 'brace'] });
const beatQuestQuirksOf = (bossId, kind) => { const m = /^bq_story_(\d+)$/.exec(String(bossId || '')); return (kind === 'boss' && m && BEAT_QUEST_STORY_QUIRKS[m[1]]) || []; };
const beatQuestQuirkHas = (st, id) => Array.isArray(st.foe.quirks) && st.foe.quirks.includes(id);
const beatQuestQuirkEvery = (st, id) => beatQuestQuirkHas(st, id) && ((Number(st.foe.acts) || 0) + 1) % BEAT_QUEST_QUIRKS[id].every === 0;
// 大技の構え: 次の敵の番が、決め技か、ためた大技か
const beatQuestBraceNow = (st) => {
  if (!st || !st.armed || st.over || !(st.foe.hp > 0) || !beatQuestQuirkHas(st, 'brace')) return false;
  const t = beatQuestFoeTechNow({ ...st, round: beatQuestFoeRound(st) }); return !!(t && t.best) || beatQuestQuirkEvery(st, 'charge');
};
// 受け止める用意ができているか: 立っている味方のだれかに、守りの効果(被ダメージ減・かばう・次の被弾・EX の守り)がかかっている。または、敵の次の技か攻撃が下がっている(社長 r1226-359。防御ダウンは数えない)
//   守りと弱体が両方かかっていても、受け止めた分(0.6倍・+30%)は1回だけ。測ると、弱体で受け止めた時に受ける量は守りで受け止めた時と同じくらいだったので、別の上限は付けない
const beatQuestBraceReady = (st) => (Number(st.aw) || 0) > 0 || beatQuestArmOn(st.foe.ad, 'atkDown') > 0 || (Number(st.foe.stag) || 0) > 0 || beatQuestFxNum(st.foe, 'atkDown') > 0 || st.members.some((m) => m.hp > 0 && (beatQuestArmOn(m.ab, 'defUp') > 0 || (m.ac && m.ac.t > 0) || m.sh > 0 || m.dodge > 0 || beatQuestArmOn(m.xb, 'take') > 0));
// この技を今使うと、受け止める用意ができるか(技の札の印)。本体の計算で1回試す
const beatQuestBraceBy = (st, i, t) => { const y = t ? beatQuestTurnApply({ ...st, over: null, queue: [{ who: 'ally', i }, { who: 'foe', i: 0 }] }, { rate: 0.8, base: 0.8, crit: false, critForce: 0, marv: 0.6, full: false }, t.id) : null; return !!y && !y.over && beatQuestBraceReady(y); };
// 大技を受け止めた後、体勢が崩れている間の「受けるダメージ」の上がり(%)。EX や合体技で上がっている時は 0(その印はほかに出る)
const beatQuestBraceOpen = (st) => { const x = st && st.foe && st.foe.xd && st.foe.xd.taken; return x && x.by === 'brace' && x.t > 0 ? Math.round(x.v * 100) : 0; };
const beatQuestArmWeakest = (st) => st.members.reduce((b, m, i) => (m.hp > 0 && (b < 0 || m.hp / m.hpMax < st.members[b].hp / st.members[b].hpMax) ? i : b), -1);
// 番の順: 食べているラウンドは敵の番が無い・追い風は最後にもう1回
//   EX で止めた番(st.foeSkip)は、次に来る敵の番を1つ飛ばす
const beatQuestArmOrder = (st, order) => {
  if (beatQuestQuirkHas(st, 'munch') && st.round % 2 === 1) return order.filter((x) => x.who !== 'foe');
  const out = beatQuestQuirkHas(st, 'twice') && st.foe.hp > 0 && st.foe.hp < st.foe.hpMax * BEAT_QUEST_QUIRKS.twice.at ? [...order, { who: 'foe', i: 0 }] : order.slice();
  const at = st.foeSkip ? out.findIndex((x) => x.who === 'foe') : -1; if (at >= 0) { out.splice(at, 1); st.foeSkip = 0; }
  return out;
};
// 敵が受けるダメージに掛ける数(固い守り)
const beatQuestQuirkTaken = (st) => (beatQuestQuirkHas(st, 'shell') && !beatQuestArmOn(st.foe.ad, 'defDown') ? BEAT_QUEST_QUIRKS.shell.taken : 1);
// 敵の攻撃に掛ける数。one … 1体を狙う技か。say … この番に出た癖(記録と画面に使う)
const beatQuestQuirkFoe = (st, one) => {
  const Q = BEAT_QUEST_QUIRKS, has = (id) => beatQuestQuirkHas(st, id); let mul = 1, say = '';
  if (has('munch')) { mul *= Q.munch.up; say = 'munch'; }
  if (has('swell')) mul *= 1 + Q.swell.up * (1 - st.foe.hp / st.foe.hpMax);
  if (has('cheer')) mul *= 1 + Q.cheer.up * Math.min(Q.cheer.max, Number(st.foe.cheer) || 0);
  if (has('aimWeak') && one) { mul *= Q.aimWeak.up; say = 'aimWeak'; }
  if (has('charge')) { const big = beatQuestQuirkEvery(st, 'charge'); mul *= big ? (beatQuestFoeTechNow(st)?.best ? Q.charge.bigBest : Q.charge.big) : Q.charge.small; /* 決め技と重なった番は、2倍にしない(1回で倒れきらないように) */ if (big) say = 'charge'; }
  if (beatQuestBraceNow(st) && beatQuestBraceReady(st)) { mul *= Q.brace.mul; say = 'brace'; }
  return { mul, say };
};
// 味方が撃った後: いちばん強く撃った子を覚える・弱体をかけたら歓声が静まる
const beatQuestQuirkHit = (st, i, dmg, done) => {
  if (beatQuestQuirkHas(st, 'echo') && dmg > 0 && (!st.foe.top || st.foe.top.d < dmg)) st.foe.top = { i, d: dmg };
  if (beatQuestQuirkHas(st, 'cheer') && done.some((x) => BEAT_QUEST_ARM_WEAKS.includes(x))) st.foe.cheer = -1;
};
// 敵の番の後: 盗む・こだま。返すのは起きた事。こだまのダメージも vs(1体ごとの並び)へ足す
const beatQuestQuirkAfter = (st, floor = 0, vs = [], say = '') => {
  const Q = BEAT_QUEST_QUIRKS, out = [], f = st.foe;
  if (beatQuestQuirkEvery(st, 'steal')) {
    const id = BEAT_QUEST_ARM_BUFFS.find((x) => st.members.some((m) => beatQuestArmOn(m.ab, x) > 0));
    if (id) { st.members.forEach((m) => { if (m.ab) delete m.ab[id]; }); f.hp = Math.min(f.hpMax, f.hp + Math.round(f.hpMax * Q.steal.heal)); out.push('steal'); }
  }
  if (beatQuestQuirkHas(st, 'echo') && f.top) {
    const i = f.top.i, m = st.members[i];
    if (m && m.hp > 0) {
      const before = m.hp, v = Math.round(m.hpMax * Math.min(Q.echo.max, Q.echo.back * f.top.d / f.hpMax));
      m.hp = Math.max(floor, before - v); vs[i] = (vs[i] || 0) + v; out.push('echo');
      if (BEAT_QUEST_ARM_NEW4) beatQuestArmSurvive(st, i, before, v);
    }
    f.top = null;
  }
  // 敵の技が終わってから反射し、通常の勝敗・形態変化の判定へ渡す。
  if (BEAT_QUEST_ARM_NEW4) st.members.forEach((m, i) => {
    if (!m.reflected) return;
    const v = beatQuestExDeal(st, i, m.reflected); delete m.reflected;
    if (v) beatQuestExNote(st, { k: 'reflect', i, v });
  });
  if (say === 'brace') { f.xd = f.xd || {}; const x = f.xd.taken; if (!(x && x.t > 0 && x.v > Q.brace.open)) f.xd.taken = { v: Q.brace.open, t: 2, by: 'brace' }; } // 体勢が崩れる: 次のラウンドの終わりまで、被ダメージが増える
  f.acts = (Number(f.acts) || 0) + 1; f.actAt = st.round;
  return out;
};
// 前もって見せる札: { id, name, text, hot }。hot … 次に起きる(ためる・盗む・食べた後)
const beatQuestQuirkNotice = (st) => (st && st.armed && Array.isArray(st.foe.quirks) ? st.foe.quirks : []).map((id) => {
  const hot = id === 'charge' || id === 'steal' ? beatQuestQuirkEvery(st, id) : id === 'munch' ? st.round % 2 === 0 : id === 'twice' ? st.foe.hp < st.foe.hpMax * BEAT_QUEST_QUIRKS.twice.at : id === 'shell' ? beatQuestQuirkTaken(st) < 1 : id === 'cheer' ? (Number(st.foe.cheer) || 0) > 0 : id === 'echo' ? !!st.foe.top : id === 'brace' ? beatQuestBraceNow(st) : true;
  return { id, name: BEAT_QUEST_QUIRKS[id].name, text: BEAT_QUEST_QUIRKS[id].text, hot };
});

// ── 戦いの始まり(equip.arms = v3 の武器・equip.armWield = 持ち方・equip.armSlots = 開いている枠の数) ──
const BEAT_QUEST_ARM_LV_UP = 0.02; // 1Lv の攻撃とライフの伸び(今の 1.2% と物語用の伸びをまとめた1つの式)。Lv だけで押し切れないよう小さめ(r1223-374)
// 物語の山場の敵の数字(新しい武器で戦う時)。hp … 体力そのもの(人数で下げた後の数)・atk … 今の攻撃に掛ける数。tools/mode/beat-quest-arm-balance.js --tune で合わせた後、第1章は易しめ(強化なしで、成績60%の人がほぼ全勝・80%で第10話が約13番)に合わせ直した(r1223-385・docs/progress/beat-quest-farm-2026-12-24/NUMBERS.md)
//   12/27: 選ばれている技を押すだけだと、途中で危なくなるよう、第2〜8話と第10話の攻撃を上げた(技・装備・EX を考える理由を作る・窓口 N28)。体力はそのまま
//   12/28: ボスが2〜3発で終わっていたので、体力を1.3〜2.1倍に。長くなった分だけ攻撃を下げ、苦手な人の勝ちやすさは変えない(社長 r1226-332。測り方 tools/mode/beat-quest-trial-balance.js --hits)
//   12/28: 仲間が入るのを第3話と第5話に替えたので、第2話(1体)・第3・4話(2体)を測り直した(r1226-347・353)。ここの体力は人数で下げた後の数なので、少ない間の弱め(BEAT_QUEST_FEW_MUL)は攻撃にだけ重なる
const BEAT_QUEST_ARM_FOE = Object.freeze({
  1: Object.freeze({ hp: 2250, atk: 1.38 }),
  2: Object.freeze({ hp: 1450, atk: 0.41 }),
  3: Object.freeze({ hp: 1800, atk: 0.8 }),
  4: Object.freeze({ hp: 3300, atk: 1.08 }),
  5: Object.freeze({ hp: 3200, atk: 1.12 }),
  6: Object.freeze({ hp: 3500, atk: 0.84 }),
  7: Object.freeze({ hp: 4400, atk: 0.8 }),
  8: Object.freeze({ hp: 4500, atk: 0.85 }),
  9: Object.freeze({ hp: 5000, atk: 0.52 }),
  10: Object.freeze({ hp: 4300, atk: 0.62 }),
});
// 新しい武器の時の、Lv による攻撃とライフの伸び(今の伸びからの倍率)。装備の画面の数字もこれを通す
const beatQuestArmLvUp = (lv) => (1 + BEAT_QUEST_ARM_LV_UP * (lv - 1)) / (1 + BEAT_QUEST_LV_GROW * (lv - 1));
// ── 武器の能力(社長 2026-12-31 r1226-590〜593「武器ってステータスないの？」→ 形ごとに違う能力を付ける) ──
//   種類: [元の数 [攻撃, ライフ, 防御, 素早さ], 強化1段で足す数 [攻撃, ライフ, 防御, 素早さ(+5 と +10 で)]]。強化の伸びは、技の威力よりこちらが主役(社長 r1226-927〜930・B案)
//   能力 = (元の数 + 1段の数 × 強化)× 装備ランクとレア度の伸び。+11から先は1段の数の半分。いちばん大きい能力は、どの種類でも1段ごとに必ず1つ以上増える
//   何本も持てば足す。今週のボスには足さない(ランキングの点が変わるため)。数を決めた時の表: docs/progress/beat-quest-tsuyosa-2027-01-02/README.md
const BEAT_QUEST_ARM_STAT = Object.freeze({
  ...(BEAT_QUEST_ARM_NEW4 ? { cannon: [[20, 0, 0, -4], [3, 0, 0, 0]], knuckle: [[25, 0, 0, 4], [3, 0, 0, 1]], mirror: [[16, 0, 18, 0], [1, 0, 3, 0]], flag: [[14, 48, 0, 0], [1, 6, 0, 0]] } : {}),
  greatsword: [[40, 0, 0, -4], [5, 0, 0, 0]], axe: [[36, 12, 0, -4], [4, 2, 0, 0]], staff: [[34, 0, 0, -2], [4, 0, 0, 0]],
  katana: [[31, 0, 0, 2], [3.5, 0, 0, 0]], bow: [[28, 0, 0, 2], [3, 0, 0, 0]], claw: [[27, 0, 0, 4], [3.5, 0, 0, 1]], dagger: [[25, 0, 0, 4], [3, 0, 0, 2]],
  spear: [[30, 0, 6, 2], [3, 0, 1, 0]], chakram: [[27, 0, 7, 0], [3, 0, 1, 0]], sword: [[27, 10, 5, 0], [3, 2, 1, 0]], scythe: [[27, 12, 0, 2], [3, 2, 0, 0]],
  hammer: [[22, 26, 20, -4], [2, 3, 2, 0]], gauntlet: [[18, 36, 18, -4], [1, 4, 2, 0]], tome: [[17, 28, 16, 0], [1, 3, 2, 0]],
  whip: [[21, 22, 0, 2], [2, 3, 0, 0]], stick: [[20, 27, 0, 2], [2, 3, 0, 0]], fan: [[17, 33, 11, 2], [1, 4, 1, 0]],
  baton: [[17, 36, 0, 2], [1, 5, 0, 0]], flute: [[13, 46, 8, 0], [1, 5, 1, 0]], bell: [[14, 50, 0, 0], [1, 6, 0, 0]],
});
const BEAT_QUEST_ARM_STAT_GROW = Object.freeze({ tier: 0.25, rarity: Object.freeze({ N: 0, U: 0.15, R: 0.3, L: 0.5 }) });
// 2027-01-02 の見直しの前の能力。点を競う遊び(ビートアタック)は、この数と前の伸び(1段 3%・技の威力 2%)のまま計算する。week … 隊を作る時だけ付ける印(保存しない)
const BEAT_QUEST_ARM_STAT_WEEK = Object.freeze({
  ...(BEAT_QUEST_ARM_NEW4 ? { cannon: [10, 0, 0, -4], knuckle: [16, 0, 0, 4], mirror: [12, 0, 8, 0], flag: [10, 26, 0, 0] } : {}),
  greatsword: [26, 0, 0, -4], axe: [24, 0, 0, -4], staff: [22, 0, 0, -2], spear: [20, 0, 0, 2], katana: [20, 0, 0, 2], sword: [18, 0, 0, 0], bow: [18, 0, 0, 2], scythe: [18, 0, 0, 2], chakram: [18, 0, 0, 0],
  claw: [17, 0, 0, 4], dagger: [16, 0, 0, 4], hammer: [16, 14, 12, -4], whip: [15, 12, 0, 2], gauntlet: [14, 20, 10, -4], stick: [14, 15, 0, 2], fan: [12, 18, 6, 2], baton: [12, 20, 0, 2], tome: [12, 16, 8, 0], bell: [10, 28, 0, 0], flute: [10, 26, 4, 0],
});
const beatQuestArmWeekStatOf = (w) => {
  const row = Object.hasOwn(BEAT_QUEST_ARM_STAT_WEEK, w.form) ? BEAT_QUEST_ARM_STAT_WEEK[w.form] : [0, 0, 0, 0], G = BEAT_QUEST_ARM_STAT_GROW;
  const up = 1 + G.tier * (Math.max(1, Number(w.tier) || 1) - 1) + 0.03 * Math.max(0, Number(w.plus) || 0) + (G.rarity[w.rarity] || 0);
  return { atk: Math.round(row[0] * up), hp: Math.round(row[1] * up), def: Math.round(row[2] * up), spd: row[3] };
};
const beatQuestArmStatOf = (w) => {
  if (w && w.week) return beatQuestArmWeekStatOf(w);
  const [base, step] = w && Object.hasOwn(BEAT_QUEST_ARM_STAT, w.form) ? BEAT_QUEST_ARM_STAT[w.form] : [[0, 0, 0, 0], [0, 0, 0, 0]], G = BEAT_QUEST_ARM_STAT_GROW;
  const plus = Math.max(0, Number(w && w.plus) || 0), n = Math.min(10, plus) + Math.max(0, plus - 10) / 2;
  const up = 1 + G.tier * (Math.max(1, Number(w && w.tier) || 1) - 1) + (G.rarity[w && w.rarity] || 0), v = (i) => Math.round((base[i] + step[i] * n) * up);
  return { atk: v(0), hp: v(1), def: v(2), spd: base[3] + step[3] * Math.min(2, Math.floor(plus / 5)) };
};
const beatQuestArmStatSum = (list) => list.map(beatQuestArmStatOf).reduce((n, x) => ({ atk: n.atk + x.atk, hp: n.hp + x.hp, def: n.def + x.def, spd: n.spd + x.spd }), { atk: 0, hp: 0, def: 0, spd: 0 });
// 画面に出す能力(攻撃+18 など。0 の物は出さない)。main … その種類でいちばん大きい能力 [名前, 数]
const BEAT_QUEST_ARM_STAT_ROWS = Object.freeze([['atk', '攻撃'], ['hp', 'ライフ'], ['def', '防御'], ['spd', '素早さ']]);
const beatQuestArmStatText = (w, skip = '') => { const s = beatQuestArmStatOf(w); return BEAT_QUEST_ARM_STAT_ROWS.filter(([k, name]) => s[k] && name !== skip).map(([k, name]) => `${name}${s[k] > 0 ? '+' : '−'}${Math.abs(s[k])}`); };
// 強化で変わる能力 [[名前, 今, 次]]。いちばん大きい能力が先(育てる画面)
const beatQuestArmStatSteps = (w) => { const a = beatQuestArmStatOf(w), b = beatQuestArmStatOf({ ...w, plus: (Number(w.plus) || 0) + 1 }), f = (n) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`; return BEAT_QUEST_ARM_STAT_ROWS.filter(([k]) => a[k] !== b[k]).sort((x, y) => (y[0] === 'spd' ? -1 : x[0] === 'spd' ? 1 : b[y[0]] - b[x[0]])).map(([k, name]) => [name, f(a[k]), f(b[k])]); };
const beatQuestArmStatMain = (w) => { const s = beatQuestArmStatOf(w); return BEAT_QUEST_ARM_STAT_ROWS.slice(0, 3).map(([k, name]) => [name, s[k]]).sort((a, b) => b[1] - a[1])[0]; };
// 味方が武器の能力で強くなった割合だけ、敵も強くする(社長 r1226-591「敵の難易度曲線は同じラインになるように」)。[敵の強さの番号, ライフの倍率, 攻撃の倍率]。間は線でつなぐ
//   11から先は第2章だけ。数は、落ちた武器を順に持ち替えて進む隊で測った、攻め・耐える力の伸び(第1話の案内の3戦はそのまま)
const BEAT_QUEST_ARM_FOE_UP = Object.freeze([[1, 1, 1], [2, 1.078, 1.058], [3, 1.125, 1.08], [4, 1.137, 1.095], [5, 1.166, 1.107], [6, 1.2, 1.128], [7, 1.22, 1.147], [8, 1.226, 1.152], [9, 1.233, 1.158], [10, 1.24, 1.168], [11, 1.26, 1.2], [13, 1.28, 1.24], [16, 1.32, 1.28], [20, 1.36, 1.32]]);
const beatQuestArmFoeUp = (lv) => {
  const L = BEAT_QUEST_ARM_FOE_UP, x = Math.max(1, Number(lv) || 1), k = L.findIndex((r) => r[0] >= x);
  if (k < 0) return L[L.length - 1].slice(1); if (k === 0 || L[k][0] === x) return L[k].slice(1);
  const a = L[k - 1], b = L[k], u = (x - a[0]) / (b[0] - a[0]); return [1, 2].map((i) => a[i] + (b[i] - a[i]) * u);
};
const beatQuestArmBegin = (st, party, equip0, carry, ch = 0) => {
  const equip = equip0.weekly ? { ...equip0, arms: { ...equip0.arms, items: equip0.arms.items.map((w) => ({ ...w, week: true })) } } : equip0;
  const statOn = !BEAT_QUEST_TURN_BOSSES.some((x) => x.id === st.bossId);
  st.armed = true; st.armActed = false; st.aw = 0;
  st.members.forEach((m, i) => {
    const key = beatQuestMemberKey(party.members[i]), up = beatQuestArmLvUp(m.lv), full = m.hp >= m.hpMax, was = m.hpMax;
    for (const k of ['atk', 'pow', 'wise']) if (Number.isFinite(m[k])) m[k] = Math.round(m[k] * up);
    m.hpMax = Math.round(m.hpMax * up);
    if (statOn) {
      const W = beatQuestArmStatSum(beatQuestArmsOf(equip.armWield, equip.arms, key, equip.armSlots || 1));
      for (const k of ['atk', 'pow', 'wise']) if (Number.isFinite(m[k])) m[k] += W.atk;
      m.hpMax += W.hp; if (Number.isFinite(m.tough)) m.tough += W.def; if (Number.isFinite(m.def)) m.def += W.def; if (Number.isFinite(m.speed)) m.speed = Math.max(1, m.speed + W.spd);
    }
    const c = Array.isArray(carry) && carry[i]; m.hp = c && Number.isFinite(c.hp) ? Math.max(0, Math.min(m.hpMax, Math.round(c.hp))) : full ? m.hpMax : Math.round(m.hp * m.hpMax / was);
    m.guts = BEAT_QUEST_ARM_RULE.gutsStart; m.ab = (c && c.ab) || {}; m.ac = null;
    // だれでもどの武器も持てるので、武器の技は「ちから」「かしこさ」の高い方で撃つ
    const kind = (Number(m.wise) || 0) > (Number(m.pow) || 0) ? 'wise' : 'pow';
    const wt = beatQuestArmsOf(equip.armWield, equip.arms, key, equip.armSlots || 1).flatMap((w) => beatQuestArmTechs(w, m.sp)).filter(Boolean).map((t) => ({ ...t, kind }));
    m.wt = Object.fromEntries(wt.map((t) => [t.id, t]));
    if (typeof BEAT_QUEST_WIELD === 'object') BEAT_QUEST_WIELD.begin(m, beatQuestArmsOf(equip.armWield, equip.arms, key, equip.armSlots || 1), equip, key); // 見た目だけ
    // 空いた枠は、その子の自分の技で埋まる(武器0本でも遊べる)
    const armIds = beatQuestArmChoices(wt).map((t) => t.id);
    m.techs = [...armIds, ...m.techs.filter((id) => !/^w[qa]:/.test(id)).slice(0, 2)].slice(0, BEAT_QUEST_ARM_SLOTS);
    // 旧版の自分の技だけの並びは、これまで通り武器を優先。手動選択後は、外した武器の枠だけを補う。
    const saved = party.techs && party.techs[key];
    if (beatQuestArmTrial(m.sp) && Array.isArray(saved) && saved.some((id) => typeof id === 'string' && id.startsWith('wa:'))) {
      const pool = [...armIds, ...beatQuestOwnTechs(m.sp).map((t) => t.id)];
      const ids = saved.map((id) => String(id).replace(/^wa:own:/, '')).filter((id) => pool.includes(id));
      m.techs = [...new Set([...ids, ...pool])].slice(0, Math.min(saved.length, BEAT_QUEST_ARM_SLOTS));
    }
    beatQuestExBegin(m, c, st.foe.kind === 'boss');
  });
  const f = st.foe; f.quirks = beatQuestQuirksOf(st.bossId, f.kind); f.acts = 0; f.actAt = 0; f.cheer = 0; f.ad = {}; f.stag = 0;
  const no = /^bq_story_(\d+)$/.exec(String(st.bossId || '')), F = no && f.kind === 'boss' && BEAT_QUEST_ARM_FOE[no[1]];
  if (F) { if (F.hp) f.hpMax = f.hp = F.hp; if (F.atk) for (const k of ['atk', 'pow', 'wise']) f[k] = Math.max(1, Math.round(f[k] * F.atk)); }
  if (statOn) { const [h, a] = beatQuestArmFoeUp(Math.min(ch >= 2 ? Infinity : 10, no ? Number(no[1]) : f.lv)); /* 第1章の場所(修行の Lv11〜16 も)は、公開している強さのまま10で止める */ f.hpMax = Math.max(1, Math.round(f.hpMax * h)); f.hp = f.hpMax; for (const k of ['atk', 'pow', 'wise']) if (Number.isFinite(f[k])) f[k] = Math.max(1, Math.round(f[k] * a)); }
  if (equip.talent) beatQuestTalentBegin(st, party, equip); // 渡すのは公開の印が入の時だけ(beatQuestEquipOf)
  if (st.members.some((m) => Object.values(m.wt).some((t) => t.islandUq || t.legend === 30))) st.islandGear = {}; // 島の武器の数えは、持って出た戦いだけ
  // ガッツの刻印: 上限を上げてから、始めのガッツを足す(今週のボスには足さない)
  if (statOn) st.members.forEach((m) => { m.keepOn = 1; const cap = Math.round(beatQuestArmKeep(m, 'gutsCap')); if (cap) m.gutsMax = BEAT_QUEST_GUTS_MAX + cap; if (Number.isFinite(m.guts)) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + Math.round(beatQuestArmKeep(m, 'gutsStart'))); });
};

// ── 保存の形 ──
const beatQuestArmInt = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d);
const beatQuestNormalizeArm = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (typeof raw.uid !== 'string' || !/^[\w-]{1,40}$/.test(raw.uid) || !beatQuestArmRoleOf(raw.form) || !Object.hasOwn(BEAT_QUEST_ARM_GROW.rarity, raw.rarity)) return null;
  const tier = beatQuestWeaponTierClamp(raw.form, beatQuestArmInt(raw.tier, 1, 99, 1));
  return { uid: raw.uid, form: raw.form, rarity: raw.rarity, tier, plus: beatQuestArmInt(raw.plus, 0, beatQuestWeaponPlusRead(tier), 0), dup: beatQuestArmInt(raw.dup, 0, BEAT_QUEST_ARM_GROW.dupMax, 0), ...(raw.lock === true ? { lock: true } : {}), ...(raw.lb === true ? { lb: true } : {}), ...(raw.isNew === true ? { isNew: true } : {}),
    ...(Array.isArray(raw.insc) && raw.insc.length ? { insc: raw.insc } : {}), ...(typeof raw.uniq === 'string' && raw.uniq ? { uniq: raw.uniq } : {}), ...(typeof raw.nick === 'string' && raw.nick.trim() ? { nick: raw.nick } : {}), ...(Array.isArray(raw.dye) && raw.dye.length ? { dye: raw.dye } : {}), ...(Number.isInteger(raw.line) && raw.line > 1 && raw.line < 100 ? { line: raw.line } : {}) }; // line … 技の系統(無ければ1つめ。知らない番号も捨てない)。刻印と専用の印は読んだまま持つ(知らない物も捨てない)。使える物だけを選ぶのは beatQuestArmInscOf・beatQuestUniqueOf
};
// 読めない1本は使わないが、捨てずに keep へ残して書き戻す(新しい版で足した武器を、古い版で開いて失わないため)。読んでよい数を超えた分・同じ uid の2本目も同じ
//   raw … 読んだままの中身。遊びには範囲の中へ直した数を使い、書く時は変えていない項目を元の値で戻す(知らない項目と、上限を超えた数を落とさない)
const beatQuestNormalizeArms = (raw) => {
  const items = [], keep = [], seen = new Set(), own = {};
  for (const x of raw && Array.isArray(raw.items) ? raw.items : []) {
    const w = beatQuestNormalizeArm(x);
    if (w && !seen.has(w.uid) && items.length < BEAT_QUEST_WEAPON_READ_MAX) { seen.add(w.uid); items.push(w); own[w.uid] = x; } else if (x && typeof x === 'object') keep.push(x);
  }
  const { items: _items, v: _v, ...rest } = beatQuestArmBox(raw) ? raw : {};
  // gifts … お話で渡した武器の印(39-beat-quest-arm-gift.jsx)。知らない印も rest に残して書き戻す
  return { v: 3, items, keep, gifts: Array.isArray(rest.gifts) ? [...new Set(rest.gifts.filter((x) => typeof x === 'string'))] : [], met: Array.isArray(rest.met) ? [...new Set(rest.met.filter((x) => typeof x === 'string'))] : [], raw: { own, rest } };
};
// 見つけた品の覚え(図鑑)。met … 「形-装備ランク」の並び(例 sword-3)。専用武器は「形-専用の印」(例 hammer-u_hammer)。分解・重ねるで手元から無くなっても残す
const beatQuestArmMetId = (w) => (w ? `${w.form}-${w.uniq || w.tier}` : '');
const beatQuestArmsMet = (arms) => [...new Set([...((arms && arms.met) || []), ...((arms && arms.items) || []).map(beatQuestArmMetId).filter(Boolean)])];
// 武器を書き換える時に、前から有った品と増えた品の両方を覚える(BEAT_QUEST_STORE.update が通す)
const beatQuestArmsMeet = (before, after) => { const met = [...new Set([...beatQuestArmsMet(before), ...beatQuestArmsMet(after)])]; return met.length === (after.met || []).length ? after : { ...after, met }; };
const beatQuestArmsForSave = (arms) => {
  const { own = {}, rest = {} } = arms.raw || {};
  const back = (w) => {
    const x = Object.hasOwn(own, w.uid) ? own[w.uid] : null, was = x && beatQuestNormalizeArm(x); if (!was) return w;
    const out = { ...x }; for (const k of ['form', 'rarity', 'tier', 'plus', 'dup', 'lock', 'lb', 'isNew', 'insc', 'uniq', 'nick', 'dye', 'line']) if (w[k] !== was[k]) { if (w[k] === undefined) delete out[k]; else out[k] = w[k]; }
    return out;
  };
  const old = Array.isArray(rest.gifts) ? rest.gifts : [], add = (Array.isArray(arms.gifts) ? arms.gifts : []).filter((x) => !old.includes(x));
  const metOld = Array.isArray(rest.met) ? rest.met : [], metAdd = (Array.isArray(arms.met) ? arms.met : []).filter((x) => !metOld.includes(x));
  return { ...rest, v: 3, items: [...arms.items.map(back), ...(Array.isArray(arms.keep) ? arms.keep : [])], ...(add.length ? { gifts: [...old, ...add] } : {}), ...(metAdd.length ? { met: [...metOld, ...metAdd] } : {}) };
};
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
// 持ち方を書く形。raw … 読んだままの持ち方。今は読めない武器を持っていた枠は、別の武器を入れない限りそのまま戻す(読めない武器の持ち方を落とさない)。形の違う行も残す
const beatQuestArmWieldForSave = (wield, raw, arms) => {
  const known = new Set(arms.items.map((w) => w.uid)), used = new Set(Object.values(wield || {}).flat().filter(Boolean)), old = beatQuestArmBox(raw) ? raw : {}, out = {};
  for (const k of new Set([...Object.keys(old), ...Object.keys(wield || {})])) {
    const row = Object.hasOwn(wield || {}, k) ? wield[k] : [], was = Object.hasOwn(old, k) ? old[k] : [];
    if (!Array.isArray(was) || !k || k.length > 70) { out[k] = row.some(Boolean) ? row : was; continue; }
    const next = Array.from({ length: Math.max(BEAT_QUEST_ARM_SLOTS, was.length) }, (_, s) => { const u = was[s]; if (row[s]) return row[s]; if (u === null || u === undefined || (typeof u === 'string' && (known.has(u) || used.has(u)))) return null; if (typeof u === 'string') used.add(u); return u; });
    if (next.some((u) => u !== null)) out[k] = next;
  }
  return out;
};
// 3つの記録(武器・持ち方・合体技の覚え書き)を読んだ形にする。armOk … 武器と持ち方を書いてよいか(読めない・形が違う・この版より新しい時は、使わず、書かない)
const beatQuestArmBox = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const beatQuestArmState = (armsRaw, wieldRaw, comboRaw, readOk = true, comboOk = true) => {
  const none = (x) => x === null || x === undefined;
  const armOk = readOk === true && (none(armsRaw) || (beatQuestArmBox(armsRaw) && armsRaw.v === 3 && Array.isArray(armsRaw.items))) && (none(wieldRaw) || beatQuestArmBox(wieldRaw));
  const arms = beatQuestNormalizeArms(armOk ? armsRaw : null);
  return { arms, armWield: beatQuestNormalizeArmWield(armOk ? wieldRaw : null, arms), armWieldRaw: armOk ? wieldRaw : null, armOk, combo: beatQuestNormalizeCombo(comboOk ? comboRaw : 'unreadable') };
};
// 新しい武器で遊ぶ端末か(読めていて、1本でも持っている時だけ。無ければ今までの画面と戦いのまま)
const beatQuestArmsOn = (st) => !!(st && st.armOk && st.arms && st.arms.items.length);
// 着いている話(終えた話の次)。枠が開くかを決める
const beatQuestArmReach = (story) => Math.max(1, ...((story && story.cleared) || []).filter(Number.isFinite).map((n) => n + 1));
const beatQuestArmSlotsAt = (no) => Math.max(1, BEAT_QUEST_ARM_SLOT_AT.filter((x) => (Number(no) || 1) >= x).length);
// その子が使える武器(開いている枠の分だけ。閉じた枠の武器も、保存には残る)
const beatQuestArmsOf = (wield, arms, key, slots = BEAT_QUEST_ARM_SLOTS) => (Object.hasOwn(wield || {}, key) ? wield[key] : []).slice(0, slots).map((u) => arms.items.find((w) => w.uid === u) || null).filter(Boolean);
// 同じ種類・同じ系統の武器は、1体に1本まで(同じ名前で威力の違う技を並べない・社長 r1226-273、窓口 12/27)。その枠へ持たせると重なる、ほかの枠の番号(無ければ -1)
//   もう2本持っている子は、そのまま使える(外さない)。同じ枠の武器と替える時は重ならない
const beatQuestArmTwinAt = (wield, arms, key, sp, slot, uid) => {
  const find = (u) => (u ? arms.items.find((w) => w.uid === u) || null : null), w = find(uid); if (!w) return -1;
  const names = beatQuestArmTrial(sp) ? beatQuestArmTechs(w, sp).map((t) => t.name) : [];
  return (Object.hasOwn(wield || {}, key) ? wield[key] : []).findIndex((u, i) => {
    const x = i !== slot && u !== uid ? find(u) : null;
    if (!x) return false;
    if (x.form === w.form && beatQuestArmLineOf(x, sp) === beatQuestArmLineOf(w, sp)) return true;
    return names.length > 0 && beatQuestArmTechs(x, sp).some((t) => names.includes(t.name));
  });
};
// 持たせる(uid が null なら外す)。ほかの子や別の枠が持っていた物は、そこから外して移す。前に入っていた武器は袋へ戻る
const beatQuestArmEquip = (wield, arms, key, slot, uid) => {
  if (!key || !Number.isInteger(slot) || slot < 0 || slot >= BEAT_QUEST_ARM_SLOTS || (uid !== null && !arms.items.some((w) => w.uid === uid))) return wield;
  const next = Object.fromEntries(Object.entries(wield || {}).map(([k, l]) => [k, l.map((u) => (uid !== null && u === uid ? null : u))]));
  const row = Array.from({ length: BEAT_QUEST_ARM_SLOTS }, (_, s) => (next[key] && next[key][s]) || null); row[slot] = uid; next[key] = row;
  return Object.fromEntries(Object.entries(next).filter(([, l]) => l.some(Boolean)));
};
// 重ねる・分解に使えるか: 鍵つき・だれかが持っている武器は使えない
const beatQuestArmFree = (w, wield) => !!w && !w.lock && !Object.values(wield || {}).some((l) => l.includes(w.uid));
// 限界突破の材料にできない理由('' なら使える)。全く同じ装備だけ: 同じ種類・同じ装備ランク。レア度は同じか上(社長 r1226-942・945)
//   系統(line)は違ってよい。専用武器は材料にしない(並びにも出さない)
const beatQuestArmMatNo = (wield, w, x) => {
  const order = Object.keys(BEAT_QUEST_ARM_GROW.rarity), held = Object.values(wield || {}).some((l) => l.includes(x.uid));
  return held ? '装備中' : x.tier !== w.tier ? `ランク${BEAT_QUEST_LIMIT_ROMA[x.tier] || x.tier}` : order.indexOf(x.rarity) < order.indexOf(w.rarity) ? 'レア度が下' : x.lock ? '鍵つき' : '';
};
// 限界突破: 全く同じ1本を材料にする(beatQuestArmMatNo)。1本で1凸。材料の凸も足す(育てた分を失わない)
const beatQuestArmMerge = (arms, wield, uid, matUid) => {
  const w = arms.items.find((x) => x.uid === uid), mat = arms.items.find((x) => x.uid === matUid);
  if (!w || !mat || w === mat || w.form !== mat.form || w.dup >= BEAT_QUEST_ARM_GROW.dupMax || mat.uniq || !beatQuestArmFree(mat, wield) || beatQuestArmMatNo(wield, w, mat)) return { ok: false, arms }; // 専用武器は材料にしない
  const add = 1 + mat.dup;
  return { ok: true, add, arms: { ...arms, items: arms.items.filter((x) => x !== mat).map((x) => (x === w ? { ...w, dup: Math.min(BEAT_QUEST_ARM_GROW.dupMax, w.dup + add) } : x)) } };
};
// 分解: かけらに替える(かけらを袋へ足すのは呼ぶ側)
const beatQuestArmBreak = (arms, wield, uid) => {
  const w = arms.items.find((x) => x.uid === uid); if (!beatQuestArmFree(w, wield)) return { ok: false, shards: 0, arms };
  return { ok: true, shards: BEAT_QUEST_ARM_SHARDS[w.rarity], arms: { ...arms, items: arms.items.filter((x) => x !== w) } };
};
