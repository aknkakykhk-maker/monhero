// ── ビートクエストの EX(社長 12/24・台帳 r1223-258〜273・設計 docs/progress/beat-quest-mitra-2026-12-24/EX.md) ──
// 決まり: 31体とも自分の EX を最初から持つ・1体に1本のゲージ・演奏でたまる・満タンを1〜3体選んで同時に撃つ・撃ってもその番の技は使える。
//   得意な武器(BEAT_QUEST_WEAPON_FORMS_OF)を1本でも持つと「真EX」になり、plus が足される。名前はモンヒロバトルの EX と同じ。
// ここは表と計算だけ(純粋な関数)。新しい武器で戦う時(st.armed)だけ動く。画面・保存へは、まだつないでいない。
// 効果の強化・弱体は武器の物(m.ab・foe.ad)とは別の入れ物(m.xb・foe.xd)に置く。刀や鎌で使い切らず、つながりの数にも入らない。
//
// 部品 [種類, だれ, 数字…]。だれ … me 自分・all 立っている全員・mates 自分以外・weak 1番弱った1体・we 合体した子
//   hit 威力(,'crit', 画面に出す回数) / guts・heal・shield だれ 割合(ガッツは点) / atk・take・crit・regen・gutsRegen・back だれ 大きさ ラウンド / bolt だれ 合計の割合 回数 ラウンド
//   dodge だれ 回数 / counter 威力 回数 / bare 次に受ける攻撃が増える割合 / cost だれ 払うライフ / revive 倒れた1体を起こす / cover かばう割合 ラウンド / long 味方の強化を延ばす
//   stop 敵の次の番を止める(何体が止めても、1ラウンドに1回だけ) / foeTaken・foeAtk 大きさ ラウンド / flinch 敵の次の技を弱める / confuse 1回おきに空振り ラウンド / stage 仲間が技を撃つたびに全員のガッツ ラウンド / bloom 花 5輪で返す割合
//   合体技だけ: wall 次の敵の攻撃を弱める / relay 片方が撃つと、もう片方の次の技が伸びる 大きさ ラウンド / unbare 守りを捨てずに撃つ / free ライフを払わずに撃つ / bloomUp 初めの輪の数 返す割合の倍
const beatQuestExRow = (name, say, parts, up, plus) => Object.freeze({ name, say, parts: Object.freeze(parts.map(Object.freeze)), up, plus: Object.freeze(plus.map(Object.freeze)) });
const BEAT_QUEST_EX = Object.freeze({
  Mocchi: beatQuestExRow('ガッツ全開っちー', '攻撃 +50%・ガッツ全回復', [['guts', 'me', 100], ['atk', 'me', 0.5, 3]], '味方のガッツも全回復', [['guts', 'mates', 100]]),
  KenshiMocchi: beatQuestExRow('ソード・コンバージョン', '敵を攻撃・クリティカル率 +40・追加ダメージ1回', [['hit', 30], ['crit', 'me', 40, 3], ['bolt', 'me', 0.2, 1, 3]], '追加ダメージが2回', [['bolt', 'me', 0.4, 2, 3]]),
  Mitarashi: beatQuestExRow('ドラゴンだっちー', '敵を攻撃・攻撃 +35%', [['hit', 35], ['atk', 'me', 0.35, 3]], '被ダメージ −30%', [['take', 'me', 0.3, 3]]),
  Tiger: beatQuestExRow('雷狼影', '雷で攻撃・技を使うたびに雷の追加ダメージ', [['hit', 25], ['bolt', 'me', 0.45, 1, 3]], '雷の追加ダメージが2回', [['bolt', 'me', 0.7, 2, 3]]),
  Ham: beatQuestExRow('ハムボクシング', '攻撃を1回回避・反撃2回', [['dodge', 'me', 1], ['counter', 40, 2]], '攻撃 +30%', [['atk', 'me', 0.3, 3]]),
  Suezo: beatQuestExRow('サイコロックオン', '敵の次の行動を止める・敵の被ダメージ +30%', [['stop'], ['foeTaken', 0.3, 3]], '被ダメージ増加を1ラウンド延長', [['foeTaken', 0.3, 4]]),
  Golem: beatQuestExRow('捨て身', '特大ダメージ・次の被ダメージ2倍', [['hit', 95], ['bare', 1]], '敵の次の攻撃 −60%', [['flinch', 0.6]]),
  Pixie: beatQuestExRow('お気に入りの魔法', '大ダメージ・必ずクリティカル', [['hit', 70, 'crit']], 'ほかの味方のガッツ +30', [['guts', 'mates', 30]]),
  Mia: beatQuestExRow('オン・ステージ！', '攻撃 +12%・技を使うたびにガッツ +8（全員）', [['atk', 'all', 0.12, 3], ['stage', 8, 3]], '全員のライフ20%回復', [['heal', 'all', 0.2]]),
  Pandora: beatQuestExRow('パンドラの箱', '敵を攻撃・全員のライフ20%回復', [['hit', 50], ['heal', 'all', 0.2]], '技を使うたびに追加ダメージ2回', [['bolt', 'me', 0.35, 2, 3]]),
  Monol: beatQuestExRow('みんなをかばう', '敵を攻撃・味方をかばう・被ダメージ −50%', [['hit', 25], ['cover', 0.8, 2], ['take', 'me', 0.5, 2]], 'ライフ30%回復', [['heal', 'me', 0.3]]),
  Zan: beatQuestExRow('血踊', '攻撃を2回回避・技の追加ダメージ3回', [['dodge', 'me', 2], ['bolt', 'me', 0.36, 3, 3]], 'クリティカル率 +40', [['crit', 'me', 40, 3]]),
  Eiki: beatQuestExRow('緋桜瞬歩', '敵を攻撃・1回回避・攻撃 +30%', [['hit', 30], ['dodge', 'me', 1], ['atk', 'me', 0.3, 3]], 'ほかの味方も1回回避', [['dodge', 'mates', 1]]),
  Ark: beatQuestExRow('抗えぬ宿命を追え', '敵を攻撃・攻撃 +30%・被ダメージ −20%', [['hit', 30], ['atk', 'me', 0.3, 3], ['take', 'me', 0.2, 3]], 'ほかの味方の攻撃 +15%', [['atk', 'mates', 0.15, 3]]),
  Iblis: beatQuestExRow('堕天の烙印', 'ライフ20%消費・敵を攻撃・技の追加ダメージ5回', [['cost', 'me', 0.2], ['hit', 30], ['bolt', 'me', 0.45, 5, 3]], '毎ラウンド ライフ10%回復', [['regen', 'me', 0.1, 3]]),
  Floriel: beatQuestExRow('花結びの輪舞', '味方が技を5回使うと、合計の60%の追加ダメージ', [['bloom', 0.6]], '技のたびに全員のライフ5%回復', [['bloom', 0.6, 0.05]]),
  Snegurochka: beatQuestExRow('クリスマスプレゼント', '全員のガッツ +30・ライフ15%・攻撃 +12%', [['guts', 'all', 30], ['heal', 'all', 0.15], ['atk', 'all', 0.12, 3]], '敵の攻撃 −25%', [['foeAtk', 0.25, 3]]),
  Undine: beatQuestExRow('生命の泉', '1体復活・1体のライフ全回復・毎ラウンド8%回復', [['revive', 0.5], ['heal', 'weak', 1], ['regen', 'all', 0.08, 3]], '全員のガッツ +25', [['guts', 'all', 25]]),
  Yaobikuni: beatQuestExRow('悠久の刻', '敵の行動停止・強化1ラウンド延長・ガッツ +15', [['stop'], ['long', 1], ['guts', 'all', 15]], '全員のライフ20%回復', [['heal', 'all', 0.2]]),
  Yggdrasil: beatQuestExRow('世界樹の守り', '全員の被ダメージ −30%・毎ラウンド10%回復', [['take', 'all', 0.3, 3], ['regen', 'all', 0.1, 3]], '毎ラウンド 全員のガッツ +10', [['gutsRegen', 'all', 10, 3]]),
  MelWhip: beatQuestExRow('スイーツパラダイス', '敵を攻撃・全員のガッツ +20', [['hit', 45], ['guts', 'all', 20]], '全員のライフ20%回復', [['heal', 'all', 0.2]]),
  Melody: beatQuestExRow('おねがい♪メロディボックス', '全員のライフ25%回復・攻撃 +15%', [['heal', 'all', 0.25], ['atk', 'all', 0.15, 3]], '全員の被ダメージ −20%', [['take', 'all', 0.2, 3]]),
  Kuromy: beatQuestExRow('悪夢全開！メロディ・キー', '敵を攻撃・敵の被ダメージ +18%', [['hit', 35], ['foeTaken', 0.18, 3]], 'クリティカル率 +40', [['crit', 'me', 40, 3]]),
  Oboro: beatQuestExRow('おぼろ返し', '回復10%・攻撃 +10%・被ダメージの50%を回復', [['heal', 'all', 0.1], ['back', 'all', 0.5, 3], ['atk', 'all', 0.1, 3]], '全員の被ダメージ −15%', [['take', 'all', 0.15, 3]]),
  Plant: beatQuestExRow('緑のめぐみ', '攻撃 +12%・被ダメージ −15%・毎ラウンド回復', [['atk', 'all', 0.12, 3], ['take', 'all', 0.15, 3], ['regen', 'all', 0.06, 3]], '毎ラウンド 全員のガッツ +10', [['gutsRegen', 'all', 10, 3]]),
  Ghost: beatQuestExRow('オフリィアボイド', '敵を攻撃・2回回避・クリティカル率 +50', [['hit', 25], ['dodge', 'me', 2], ['crit', 'me', 50, 3]], 'ほかの味方も1回回避', [['dodge', 'mates', 1]]),
  Spooky: beatQuestExRow('トリックコンフューズ', 'ライフ15%・ガッツ +20・敵は1回おきに空振り', [['heal', 'all', 0.15], ['guts', 'all', 20], ['confuse', 3]], '全員の攻撃 +12%', [['atk', 'all', 0.12, 3]]),
  Illumine: beatQuestExRow('ジエンド', '敵を攻撃・技の追加ダメージ3回', [['hit', 30], ['bolt', 'me', 0.36, 3, 3]], 'クリティカル率 +40', [['crit', 'me', 40, 3]]),
  Dreamy: beatQuestExRow('ミルフィーシールド', '全員に守り（ライフの30%分）・攻撃 +12%', [['shield', 'all', 0.3], ['atk', 'all', 0.12, 3]], '全員のガッツ +20', [['guts', 'all', 20]]),
  Kyubi: beatQuestExRow('九尾幻灯', '敵を攻撃・全員の攻撃 +12%・被ダメージ −10%', [['hit', 25], ['atk', 'all', 0.12, 3], ['take', 'all', 0.1, 3]], '敵の攻撃 −25%', [['foeAtk', 0.25, 3]]),
  Orihime: beatQuestExRow('星合の刻', '敵を攻撃・ほかの味方の技に追加ダメージ', [['hit', 25], ['bolt', 'mates', 0.2, 1, 3]], '自分の技にも追加ダメージ', [['bolt', 'me', 0.3, 1, 3]]),
});
// ゲージ(満タン100): 自分の番の演奏・防ぐ番の演奏(立っている全員)。成績 95%・80%・60%・それより下。与えたダメージでは変わらない(支える役も同じ速さ)
// left … 単発で撃った子に残るゲージ(合体技に入った子は 0)/ moodUp・moodMax … その戦いで単発を撃つたびに、次の合体技の一撃が大きくなる割合と回数の上限(r1223-335)
const BEAT_QUEST_EX_RULE = Object.freeze({ max: 100, left: 30, moodUp: 0.25, moodMax: 3, at: Object.freeze([0.95, 0.8, 0.6]), own: Object.freeze([30, 25, 20, 12]), guard: Object.freeze([10, 8, 6, 4]), bossStart: 40, bossRate: 0.8, rank: 4, bloomNeed: 5, takeMax: 0.6, critMax: 60 });
const beatQuestExOf = (sp) => (Object.hasOwn(BEAT_QUEST_EX, sp) ? BEAT_QUEST_EX[sp] : null);
const beatQuestExStep = (rate) => { const k = BEAT_QUEST_EX_RULE.at.findIndex((a) => beatQuestArmRate(rate) + 1e-9 >= a); return k < 0 ? 3 : k; };
// 成績は、ゲージをためた時の演奏の平均を覚えておき(xq)、撃つ時の大きさに使う(撃つ前に、大きさを見せられる)
const beatQuestExGain = (m, kind, rate, t = null) => {
  if (!m || !(m.hp > 0) || !Number.isFinite(m.x)) return;
  const g0 = BEAT_QUEST_EX_RULE[kind][beatQuestExStep(rate)], g = m.tl ? Math.round(g0 * beatQuestTalentGain(m, t)) : g0, x = m.x; m.xq = x > 0 ? (m.xq * x + beatQuestArmRate(rate) * g) / (x + g) : beatQuestArmRate(rate); m.x = Math.min(BEAT_QUEST_EX_RULE.max, x + g);
};
// 戦いの始まり: c … 前の戦いから持ち越した { x, xq }。山場だけを遊ぶ時は、少したまった所から
const beatQuestExBegin = (m, c, boss) => {
  const has = c && Number.isFinite(c.x); m.x = has ? Math.max(0, Math.min(BEAT_QUEST_EX_RULE.max, c.x)) : boss ? BEAT_QUEST_EX_RULE.bossStart : 0;
  m.xq = has ? beatQuestArmRate(c.xq) : BEAT_QUEST_EX_RULE.bossRate; m.xc = 0; m.xb = {}; m.sh = 0; m.dodge = 0; m.counter = null; m.bare = 0;
  const best = beatQuestWeaponFormsOf(m.sp); m.xt = Object.values(m.wt || {}).some((t) => t.from === 'arm' && !t.jkt && best.includes(t.form));
};
const beatQuestExCarry = (m) => (Number.isFinite(m.x) ? { x: m.x, xq: m.xq } : {});
const beatQuestExReady = (st) => (st && st.armed ? st.members.map((m, i) => (m.hp > 0 && m.x >= BEAT_QUEST_EX_RULE.max && beatQuestExOf(m.sp) ? i : -1)).filter((i) => i >= 0) : []);
const beatQuestExNote = (st, ev) => { (st.xe = st.xe || []).push(ev); };
// 起きた事を最後の記録へ移す
const beatQuestExFlush = (st) => { const e = st.xe; delete st.xe; if (e && e.length && st.log.length) st.log[st.log.length - 1].ex = e; };

// ── 1発の計算(武器の技と同じ物差し)。q … 成績 ──
const beatQuestExHit = (st, i, power, q, crit = false) => {
  const m = st.members[i], f = st.foe; if (!(f.hp > 0) && !beatQuestBossOverkill(st)) return 0;
  const story = !!(st.run && (st.run.story || st.run.train)), kind = (Number(m.wise) || 0) > (Number(m.pow) || 0) ? 'wise' : 'pow', a = Number.isFinite(m[kind]) ? m[kind] : m.atk;
  const el = beatQuestElAtkMul(m.el || beatQuestElOf(m.sp), f.el || beatQuestElOf(f.sp)), taken = beatQuestDefFrac(story ? beatQuestAdventureDefense(f) : f, kind);
  const mul = (story ? 1.5 : 1) * (1 + beatQuestArmOn(f.ad, 'defDown')) * (1 + beatQuestArmOn(f.xd, 'taken')) * beatQuestQuirkTaken(st) * (crit ? BEAT_QUEST_CRIT.mul : 1) * beatQuestBossTaken(st);
  return beatQuestExDeal(st, i, beatQuestItemsAttack(m, null, Math.round(beatQuestAtkValue(a) * taken * (power / 20) * BEAT_QUEST_FORMULA.allyK * beatQuestTechMul(q, BEAT_QUEST_EX_RULE.rank) * el * mul)));
};
// 敵のライフを減らす(返すのは、与えた数)
const beatQuestExDeal = (st, i, v) => {
  if (!(v > 0) || (!(st.foe.hp > 0) && !beatQuestBossOverkill(st))) return 0; // 今週のボスは、倒した後の分も数える
  st.foe.hp = Math.max(0, st.foe.hp - beatQuestPortShield(st, v)); st.dealt += v; if (Array.isArray(st.rd)) st.rd[i] = (Number(st.rd[i]) || 0) + v; return v;
};
const beatQuestExPut = (box, id, v, t, n) => { const x = box[id]; if (v > 0 && t > 0 && (!x || !(x.t > 0) || x.v * x.t <= v * t)) box[id] = n ? { v, t, n } : { v, t }; };
const beatQuestExWho = (st, i, who, team = [i]) => {
  const up = st.members.map((_, k) => k).filter((k) => st.members[k].hp > 0);
  return who === 'me' ? up.filter((k) => k === i) : who === 'we' ? up.filter((k) => team.includes(k)) : who === 'mates' ? up.filter((k) => k !== i) : who === 'weak' ? [beatQuestArmWeakest(st)].filter((k) => k >= 0) : up;
};
// 部品の並びを1体ぶん起こす(st を書き替える)。合体技も、この同じ部品を使う。返すのは与えたダメージ
const beatQuestExRun = (st, i, parts, q, team) => {
  const g = beatQuestArmGrade(q), R = BEAT_QUEST_EX_RULE, m = st.members[i], f = st.foe; f.xd = f.xd || {}; let dmg = 0;
  const each = (who, fn) => beatQuestExWho(st, i, who, team).forEach((k) => fn(st.members[k])), heal = (x, v) => { x.hp = Math.min(x.hpMax, x.hp + Math.round(x.hpMax * v * beatQuestItemsHealMul(x))); };
  for (const [k, a, b, c, d] of parts) {
    if (k === 'hit') dmg += beatQuestExHit(st, i, a, q, b === 'crit');
    else if (k === 'guts') each(a, (x) => { const top = beatQuestGutsMaxOf(x); x.guts = b * g >= 100 ? top : Math.min(top, x.guts + Math.round(b * g)); });
    else if (k === 'heal') each(a, (x) => heal(x, Math.min(1, b * g)));
    else if (k === 'shield') each(a, (x) => { x.sh = Math.max(Number(x.sh) || 0, Math.round(x.hpMax * b * g)); });
    else if (k === 'atk' || k === 'take' || k === 'crit' || k === 'regen' || k === 'gutsRegen' || k === 'back') each(a, (x) => { x.xb = x.xb || {}; beatQuestExPut(x.xb, k, Math.min(k === 'take' ? R.takeMax : k === 'crit' ? R.critMax : Infinity, b * g), c); });
    else if (k === 'bolt') each(a, (x) => { x.xb = x.xb || {}; beatQuestExPut(x.xb, 'bolt', b * g, d, c); });
    else if (k === 'dodge') each(a, (x) => { x.dodge = Math.max(Number(x.dodge) || 0, b); });
    else if (k === 'counter') m.counter = [...(m.counter || []), { p: a, n: b, q }];
    else if (k === 'bare') m.bare = Math.max(Number(m.bare) || 0, a);
    else if (k === 'cost') each(a, (x) => { x.hp = Math.max(1, x.hp - Math.round(x.hpMax * b)); });
    else if (k === 'revive') { const x = st.members.find((y) => !(y.hp > 0)); if (x) { x.hp = Math.max(1, Math.round(x.hpMax * Math.min(1, a * g))); x.ab = {}; x.ac = null; x.xb = {}; } }
    else if (k === 'cover') m.ac = { v: Math.min(BEAT_QUEST_ARM_CAPS.cover, a * g), t: b };
    else if (k === 'long') st.members.forEach((x) => { for (const box of [x.ab, x.xb]) for (const y of Object.values(box || {})) if (y.t > 0) y.t += a; });
    else if (k === 'stop') { if (st.stopAt === st.round) continue; st.stopAt = st.round; const at = st.queue.findIndex((y) => y.who === 'foe'); if (at >= 0) st.queue.splice(at, 1); else st.foeSkip = 1; }
    else if (k === 'foeTaken') beatQuestExPut(f.xd, 'taken', a * g, b);
    else if (k === 'foeAtk') beatQuestExPut(f.xd, 'atkDown', Math.min(R.takeMax, a * g), b);
    else if (k === 'flinch') f.stag = Math.max(Number(f.stag) || 0, Math.min(BEAT_QUEST_ARM_CAPS.stagger, a * g));
    else if (k === 'confuse') { beatQuestExPut(f.xd, 'confuse', 1, a); f.xm = 0; }
    else if (k === 'stage') st.stage = { v: Math.round(a * g), t: b };
    else if (k === 'wall') st.aw = Math.max(Number(st.aw) || 0, Math.min(BEAT_QUEST_ARM_CAPS.wall, a * g));
    else if (k === 'relay') st.relay = { team: [...(team || [i])], v: a * g, t: b, on: [] };
    else if (k === 'bloomUp') { if (st.bloom) { st.bloom.n = Math.max(st.bloom.n, a); st.bloom.v *= b; } }
    else if (k === 'bloom') st.bloom = { i, n: 0, d: 0, v: a * g, heal: b || 0 };
  }
  return dmg;
};
// 撃つ: 満タンの子を1〜3体。組が合体技の表(39-beat-quest-combo.jsx)にあれば、それぞれの EX の上に合体技の分が足される。
//   番は進まない(その後、いつもどおり技を選ぶ)。だれも撃てない時は、そのままの状態を返す
// 次の合体技の一撃に掛ける数(単発を撃った回数ぶん)
const beatQuestExMood = (st) => 1 + BEAT_QUEST_EX_RULE.moodUp * Math.min(BEAT_QUEST_EX_RULE.moodMax, Math.max(0, Number(st && st.xMood) || 0));
const beatQuestExForce = (m) => Math.max(Number(m.pow) || 0, Number(m.wise) || 0) || Number(m.atk) || 0;
// 撃つ子たち(go)の組と、それぞれが起こす部品。撃つ所(beatQuestExFire)と、撃つ前の説明(beatQuestExNow)が同じここを読む
const beatQuestExPartsOf = (st, go) => {
  const hit = beatQuestComboFind(go.map((i) => st.members[i].sp)), team = hit ? hit.at.map((k) => go[k]) : [], has = (k) => !!hit && hit.c.parts.some((p) => p[0] === k);
  // サポートの合体技(kind aid)は、合体した子の EX の一撃と反撃も出さない(強化・回復などは残る)
  const aid = !!hit && hit.c.kind === 'aid';
  const pick = (parts, i) => parts.filter(([k]) => !(team.includes(i) && ((aid && (k === 'hit' || k === 'counter')) || (k === 'bare' && has('unbare')) || (k === 'cost' && has('free')))));
  return { hit, team, pick, of: (i) => { const m = st.members[i], X = beatQuestExOf(m.sp); return pick(m.xt ? [...X.parts, ...X.plus] : X.parts, i); } };
};
// 部品1つを、成績 q の時に本当に効く大きさにする(beatQuestExRun と同じ倍率と上限)。撃った後の効果の板(39-beat-quest-fx-board.jsx)が使う
const beatQuestExAt = (p, q) => {
  const g = beatQuestArmGrade(q), R = BEAT_QUEST_EX_RULE, C = BEAT_QUEST_ARM_CAPS, two = { guts: 100, heal: 1, shield: Infinity, atk: Infinity, take: R.takeMax, crit: R.critMax, regen: Infinity, gutsRegen: Infinity, back: 1, bolt: Infinity }, one = { revive: 1, cover: C.cover, foeTaken: Infinity, foeAtk: R.takeMax, flinch: C.stagger, stage: Infinity, wall: C.wall, relay: Infinity, bloom: Infinity };
  const at = Object.hasOwn(two, p[0]) ? 2 : Object.hasOwn(one, p[0]) ? 1 : 0; if (!at) return p;
  const v = Math.min((at === 2 ? two : one)[p[0]], p[at] * g), out = [...p]; out[at] = ['guts', 'crit', 'gutsRegen', 'stage'].includes(p[0]) ? Math.round(v) : v; return out;
};
// 同じ効果が2つある時に、戦いで実際に効く方だけを残す(「大きさ × 残り」が上の方。ガッツとライフは両方効く)。文と、効果の板(39-beat-quest-fx-board.jsx)で同じ
const beatQuestExKept = (parts, ok = () => true) => {
  const put = new Map(), size = ([k, a, b, c, d]) => (k === 'bolt' ? b * d : ['atk', 'take', 'crit', 'regen', 'gutsRegen', 'back'].includes(k) ? b * c : k === 'foeTaken' || k === 'foeAtk' ? a * b : k === 'dodge' ? b : 0);
  parts.forEach((p, i) => { if (!ok(p)) return; const who = typeof p[1] === 'string' ? p[1] : '', one = ['guts', 'heal'].includes(p[0]) ? i : '', key = `${p[0]}|${who}|${one}`, was = put.get(key); if (!was || size(p) >= size(was)) put.set(key, p); });
  return [...put.values()];
};
// 部品の並びを、成績 q の時の数字の文にする(一撃のダメージは、撃った結果の方に出す)。同じ効果が2つある時は、戦いと同じく「大きさ × 残り」が上の方だけ
const beatQuestExSay = (parts, q) => {
  const g = beatQuestArmGrade(q), R = BEAT_QUEST_EX_RULE, pc = (v) => `${Math.round(v * 100)}%`, W = { me: '', all: '全員の', mates: 'ほかの味方の', weak: '最も弱った味方の', we: '合体した味方の' }, t = (n) => `（${n}ラウンド）`;
  const say = {
    guts: (w, v) => (v * g >= 100 ? `${W[w]}ガッツ全回復` : `${W[w]}ガッツ +${Math.round(v * g)}`), heal: (w, v) => (v * g >= 1 ? `${W[w]}ライフ全回復` : `${W[w]}ライフ${pc(v * g)}回復`), shield: (w, v) => `${W[w]}守り（ライフの${pc(v * g)}分）`,
    atk: (w, v, n) => `${W[w]}攻撃 +${pc(v * g)}${t(n)}`, take: (w, v, n) => `${W[w]}被ダメージ −${pc(Math.min(R.takeMax, v * g))}${t(n)}`, crit: (w, v, n) => `${W[w]}クリティカル率 +${Math.round(Math.min(R.critMax, v * g))}${t(n)}`,
    regen: (w, v, n) => `毎ラウンド ${W[w]}ライフ${pc(v * g)}回復${t(n)}`, gutsRegen: (w, v, n) => `毎ラウンド ${W[w]}ガッツ +${Math.round(v * g)}${t(n)}`, back: (w, v, n) => `${W[w]}被ダメージの${pc(Math.min(1, v * g))}を回復${t(n)}`,
    bolt: (w, v, c, n) => `${W[w]}技に追加ダメージ${c}回・合計${pc(v * g)}${t(n)}`, dodge: (w, n) => `${W[w].replace(/の$/, 'が')}攻撃を${n}回回避`, counter: (p, n) => `敵の攻撃の後に反撃${n}回`, bare: (v) => `次の被ダメージ${1 + v}倍`, cost: (w, v) => `ライフ${pc(v)}消費`,
    revive: (v) => `戦闘不能の味方1体が復活（ライフ${pc(Math.min(1, v * g))}）`, cover: (v, n) => `ほかの味方をかばう・ダメージの${pc(Math.min(BEAT_QUEST_ARM_CAPS.cover, v * g))}${t(n)}`, long: (n) => `味方の強化を${n}ラウンド延長`, stop: () => '敵の次の行動を止める',
    foeTaken: (v, n) => `敵の被ダメージ +${pc(v * g)}${t(n)}`, foeAtk: (v, n) => `敵の攻撃 −${pc(Math.min(R.takeMax, v * g))}${t(n)}`, flinch: (v) => `敵の次の攻撃 −${pc(Math.min(BEAT_QUEST_ARM_CAPS.stagger, v * g))}`, confuse: (n) => `敵の攻撃が1回おきに空振り${t(n)}`,
    stage: (v, n) => `味方が技を使うたびに全員のガッツ +${Math.round(v * g)}${t(n)}`, bloom: (v, h) => `味方が技を${R.bloomNeed}回使うと、合計の${pc(v * g)}の追加ダメージ${h ? `・技のたびに全員のライフ${pc(h)}回復` : ''}`,
  };
  return beatQuestExKept(parts, (p) => !!say[p[0]]).map(([k, ...a]) => say[k](...a));
};
// 撃つ前に見せる、今の数字。{ v 与えるダメージの合計, rows: [{ i, q ためた時の成績, say: [文…] }] }
const beatQuestExNow = (st, list) => {
  const a = beatQuestExFire(st, list), log = a === st ? null : a.log[a.log.length - 1]; if (!log) return null; const X = beatQuestExPartsOf(st, log.list.map((x) => x.i));
  return { v: log.v, rows: log.list.map(({ i }) => ({ i, q: st.members[i].xq, say: beatQuestExSay(X.of(i), st.members[i].xq) })) };
};
const beatQuestExFire = (st0, list) => {
  const now = beatQuestTurnNow(st0), ready = beatQuestExReady(st0), go = [...new Set(Array.isArray(list) ? list : [])].filter((i) => ready.includes(i)).slice(0, 3);
  if (!go.length || !now || now.who !== 'ally') return st0;
  const st = JSON.parse(JSON.stringify(st0)), rows = [];
  const { hit, team, pick, of } = beatQuestExPartsOf(st, go);
  const cq = team.length ? team.reduce((n, i) => n + st.members[i].xq, 0) / team.length : 0;
  for (const i of go) {
    if (st.members[i].fist) delete st.members[i].fist;
    const m = st.members[i], X = beatQuestExOf(m.sp), q = m.xq; m.x = Math.min(BEAT_QUEST_EX_RULE.max - 1, (team.includes(i) ? 0 : BEAT_QUEST_EX_RULE.left) + Math.round(m.tl ? beatQuestTalentOwn(m, 'encore') : 0));
    const exUp = m.tl ? 1 + beatQuestTalentOwn(m, 'exHit') : 1; m.xc = (Number(m.xc) || 0) + 1;
    rows.push({ i, name: X.name, ...(m.xt ? { best: true } : {}), v: beatQuestExRun(st, i, of(i).map((p) => (p[0] === 'hit' && exUp > 1 ? [p[0], p[1] * exUp, ...p.slice(2)] : p)), q) });
  }
  const lead = team.length ? team.reduce((a, i) => (beatQuestExForce(st.members[i]) > beatQuestExForce(st.members[a]) ? i : a), team[0]) : 0; // 威力は、合体した子の中でいちばん強い子の力(選んだ順では変わらない)
  const mood = beatQuestExMood(st), cv = hit ? beatQuestExRun(st, lead, pick(hit.c.parts, lead).map((p) => (p[0] === 'hit' ? [p[0], p[1] * mood, ...p.slice(2)] : p)), cq, team) : 0; // 合体技の分(成績は、合体した子の平均)
  st.xMood = (hit ? 0 : Math.max(0, Number(st.xMood) || 0)) + go.filter((i) => !team.includes(i)).length;
  st.log.push({ k: 'ex', i: go[0], list: rows, ...(hit ? { combo: hit.c.id, team, cv } : {}), v: rows.reduce((n, x) => n + x.v, cv) }); beatQuestPortRevive(st); if (st.foe.hp <= 0) { st.killed = true; if (!beatQuestBossOverkill(st)) st.over = 'win'; }
  if (st.trial) beatQuestShirenEx(st, st0); // 武器の熟練の試練は、数で勝ち負けを決める
  return st;
};

// ── 戦いの流れからの呼び出し口 ──
const beatQuestExMul = (st, i) => (1 + beatQuestArmOn(st.members[i].xb, 'atk')) * (1 + beatQuestArmOn(st.foe.xd, 'taken')) * (st.relay && st.relay.on.includes(i) ? 1 + st.relay.v : 1);
const beatQuestExCrit = (st, i) => beatQuestArmOn(st.members[i].xb, 'crit');
// 技を使った後: 追い打ち・舞台のガッツ・花。dmg … その技で与えたダメージ
const beatQuestExAfterTech = (st, i, dmg) => {
  const b = st.members[i].xb && st.members[i].xb.bolt;
  if (b && b.t > 0 && dmg > 0) { const v = beatQuestExDeal(st, i, Math.round(dmg * b.v)); if (v) beatQuestExNote(st, { k: 'bolt', i, v, n: b.n || 1 }); }
  const L = st.relay; if (L) L.on = L.team.includes(i) ? L.team.filter((k) => k !== i) : L.on;
  if (st.stage && st.stage.t > 0) { st.members.forEach((x) => { if (x.hp > 0) x.guts = Math.min(beatQuestGutsMaxOf(x), x.guts + st.stage.v); }); beatQuestExNote(st, { k: 'stage', v: st.stage.v }); }
  const B = st.bloom; if (!B) return;
  B.n += 1; B.d += dmg; if (B.heal) st.members.forEach((x) => { if (x.hp > 0) x.hp = Math.min(x.hpMax, x.hp + Math.round(x.hpMax * B.heal * beatQuestItemsHealMul(x))); });
  if (B.n < BEAT_QUEST_EX_RULE.bloomNeed) { beatQuestExNote(st, { k: 'bloom', n: B.n }); return; }
  st.bloom = null; beatQuestExNote(st, { k: 'bloomed', i: B.i, v: beatQuestExDeal(st, B.i, Math.round(B.d * B.v)) });
};
// 敵の攻撃に掛ける数: まどっている間は1回おきに空振り(初めの1回から)
const beatQuestExFoe = (st) => { if (!beatQuestArmOn(st.foe.xd, 'confuse')) return 1; st.foe.xm = st.foe.xm ? 0 : 1; if (st.foe.xm) beatQuestExNote(st, { k: 'miss' }); return st.foe.xm ? 0 : 1; };
const beatQuestExTake = (st, j) => (1 - beatQuestArmOn(st.foe.xd, 'atkDown')) * (1 - beatQuestArmOn(st.members[j].xb, 'take'));
const beatQuestExDodge = (st, j, e) => { const m = st.members[j]; if (!(e > 0) || !(m.dodge > 0)) return false; m.dodge -= 1; beatQuestExNote(st, { k: 'dodge', i: j }); return true; };
// ダメージを受ける: 守りが先に減り、受けた分の何割かがライフに戻る。返すのは、守りで止めた分を引いたダメージ
const beatQuestExSuffer = (st, k, v, floor = 0) => {
  const x = st.members[k], s = Math.min(Math.max(0, v), Number(x.sh) || 0); if (s) x.sh -= s;
  const was = x.hp; x.hp = Math.max(floor, x.hp - (v - s)); const back = beatQuestArmOn(x.xb, 'back'); if (back && x.hp > 0) x.hp = Math.min(x.hpMax, x.hp + Math.round((was - x.hp) * Math.min(1, back * beatQuestItemsHealMul(x))));
  return Math.max(0, v - s);
};
// 敵の番の後: カウンター・次の1回だけの物を使い切る
const beatQuestExFoeDone = (st) => {
  st.members.forEach((m, i) => { m.bare = 0; const l = m.counter; if (!l || !(m.hp > 0)) return; const v = l.reduce((n, c) => n + beatQuestExHit(st, i, c.p, c.q), 0); if (v) beatQuestExNote(st, { k: 'counter', i, v }); const rest = l.filter((c) => c.n > 1).map((c) => ({ ...c, n: c.n - 1 })); m.counter = rest.length ? rest : null; });
};
const beatQuestExRoundEnd = (st) => {
  const tick = (box) => Object.fromEntries(Object.entries(box || {}).map(([k, x]) => [k, { ...x, t: x.t - 1 }]).filter(([, x]) => x.t > 0));
  for (const m of st.members) {
    if (m.hp > 0) { const r = beatQuestArmOn(m.xb, 'regen'), g = beatQuestArmOn(m.xb, 'gutsRegen'); if (r) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * r * beatQuestItemsHealMul(m))); if (g) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + Math.round(g)); }
    m.xb = m.hp > 0 ? tick(m.xb) : {}; if (!(m.hp > 0)) { m.sh = 0; m.dodge = 0; m.counter = null; }
  }
  st.foe.xd = tick(st.foe.xd); if (st.stage) st.stage = st.stage.t > 1 ? { ...st.stage, t: st.stage.t - 1 } : null;
  if (st.relay) st.relay = st.relay.t > 1 ? { ...st.relay, t: st.relay.t - 1 } : null;
};
