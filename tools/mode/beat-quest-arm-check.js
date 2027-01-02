#!/usr/bin/env node
// ビートクエストの武器と技の作り直しの土台(39-beat-quest-arm.jsx・台帳 r1223-229〜241)を確かめる。
//   node tools/mode/beat-quest-arm-check.js
// 見張る事: 役割の表が武器24種と設計の計算(role-sim.js・balance-table.js)の数字とそろう / つながりの倍率 / 効果の上限(無敵にならない) /
//   v3 の保存の形(壊れた値・知らない武器・二重持ち)と、前の _v2 に触れない事 / 重ねる・分解で持っている武器が消えない事
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), P = 'monster-hero/src/parts/', read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note !== '' && !cond ? ` (${note})` : ''}`); };
const src = read(P + '39-beat-quest-arm.jsx'), names = [...src.matchAll(/^const (\w+) =/gm)].map((m) => m[1]);
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(`const beatQuestHateAdd = () => {};\n${read(P + "39-beat-quest-turn.jsx").match(/^const (?:BEAT_QUEST_GUTS_MAX|beatQuestGutsMaxOf) = .*$/gm).join("\n")}\n${read(P + '39-beat-quest-weapon.jsx')}\n${src}\n${read(P + '39-beat-quest-ex.jsx')}\nthis.Z = { BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_BAG_MAX, BEAT_QUEST_WEAPON_READ_MAX, ${names.join(', ')} };`, ctx);
const Z = ctx.Z, near = (a, b) => Math.abs(a - b) < 1e-9, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const roles = Z.BEAT_QUEST_ARM_ROLES, forms = Z.BEAT_QUEST_WEAPON_FORMS.map((f) => f.id);

// 1. 役割の表
ok('武器24種の全部に役割が1つずつある', forms.length === 24 && same([...forms].sort(), Object.keys(roles).sort()));
{
  const D = '../../docs/progress/beat-quest-mitra-2026-12-24/', { W } = require(D + 'role-sim.js'), T = require(D + 'balance-table.js'), N = require('../../docs/progress/beat-quest-numbers-2026-12-24/changed.js'), bad = []; // N … 測り直して変えた数
  const map = { p: 'power', k: 'rank', g: 'guts', t: 'turns', extendBuff: 'longBuff', extendDebuff: 'longWeak', perDebuff: 'perWeak', spendDebuff: 'spendWeak' };
  for (const id of forms) for (const [k, v] of Object.entries({ ...W[id], ...N.W[id] })) { if (k === 'n') continue; const got = roles[id][map[k] || k]; const want = k === 'elWeak' ? 0.3 : k === 'crit' ? v * 100 : v; if (!near(got, want)) bad.push(`${id}.${k} ${want}→${got}`); }
  ok('威力・難しさ・ガッツ・効果が、設計の計算と同じ(杖は「半分の攻撃で有利」と見た 0.15 の元の 0.3)', !bad.length, bad.join());
  const G = Z.BEAT_QUEST_ARM_GROW; ok('武器の育ちの数字が、バランスの表と同じ', same(G.rarity, N.rarity) && G.plus === 0.01 && G.deep === T.plus /* 2027-01-02 r1226-927・930: +10 までの技の威力は半分にし、その分を能力で伸ばす。+11 からは表のまま */ && G.tier === N.tier && G.dup === T.dup);
  // 自分の技が強いままだと、武器を持たない隊の方が早くなる(60%で同じ速さだった・r1223-404)
  ok('空いた枠を埋める自分の技は、武器の技より弱い', Object.entries(N.own).every(([k, v]) => Z.BEAT_QUEST_ARM_RULE[k] === v) && /st\.armed \? BEAT_QUEST_ARM_RULE\.ownLift : 0\.5/.test(read(P + '39-beat-quest-turn.jsx')) && /t\.from !== 'arm' && !t\.own \? BEAT_QUEST_ARM_RULE\.ownPower : 1/.test(read(P + '39-beat-quest-turn.jsx')));
  // 承認表 e4bd52b。自分の技は一律の威力換算をやめ、個別の威力・消費・効果を検査する。
  const expected = {
    'sk-0386': [12, 10], 'sk-0385': [13, 14, 'crit', 25],
    'sk-0402': [10, 13], 'sk-0401': [14, 18, 'stagger', 0.25],
    'sk-0462': [7, 11], 'sk-0461': [7, 13, 'atkDown', 0.15, 2],
  };
  ok('自分の技6つの威力・ガッツ・効果・持続が承認表に一致', Object.entries(expected).every(([id, [power, guts, fx, v, turns]]) => {
    const r = Object.values(Z.BEAT_QUEST_ARM_OWN).map((l) => l[id]).find(Boolean);
    return r && r.power === power && r.guts === guts && r.turns === turns && (!fx || r[fx] === v);
  }));
  { const FXK = ['stagger', 'crit', 'atkDown'], bad = [], own = Object.fromEntries(Object.values(Z.BEAT_QUEST_ARM_OWN).flatMap((L) => Object.entries(L)));
    for (const [sp, L] of Object.entries(Z.BEAT_QUEST_ARM_OWN)) { const l = Object.values(L), plain = l.filter((r) => !FXK.some((k) => r[k])), fx = l.filter((r) => FXK.some((k) => r[k]));
      if (l.length !== 2 || plain.length !== 1 || fx.length !== 1 || plain[0].guts === fx[0].guts) bad.push(`${sp} の2つの使い分け`);
      if (plain[0].power > fx[0].power || plain[0].guts >= fx[0].guts) bad.push(sp + ' 重い技と軽い技の逆転');
      if (plain[0].say !== '効果なし' || !fx.every((r) => { const k = FXK.find((x) => r[x]); return Object.keys(r).filter((x) => !['power', 'guts', 'say', 'turns', k].includes(x)).length === 0 && r.say.includes(String(k === 'crit' ? r[k] : Math.round(r[k] * 100))) && (k === 'atkDown') === (r.turns > 0); })) bad.push(`${sp} の一言`);
      for (const [id, r] of Object.entries(L)) { const t = Z.beatQuestArmOwnTech(sp, { id, name: id, habit: 'heavy', power: 1, guts: 1 }); if (Z.beatQuestTechRole(t) !== r || t.say !== r.say) bad.push(`${sp} ${id} が武器の技と同じ仕組みでない`); if (!Z.beatQuestArmLikeId(id)) bad.push(`${id} の記録の名前`); } }
    const all = Object.values(own); if (Math.max(...all.map((r) => r.power)) !== own['sk-0401'].power || Math.min(...all.map((r) => r.guts)) !== own['sk-0386'].guts) bad.push('もちきが1番強く、かみつきが1番軽い');
    ok('自分の技は、効果なしと効果付きが1つずつ・承認表どおり・一言が本当の効果と同じ・子の持ち味が出ている', !bad.length && /t\.from === 'arm' \|\| t\.own\) return \[\]/.test(read(P + '39-beat-quest-turn.jsx')), bad.join()); }
  // 1体ごとの違い(社長 r1226-272): 武器の役割はそのまま。ランクとガッツは変えない・書ける項目だけ・数字を変えたら一言も変える
  const SAY = ['first', 'regen', 'defDown', 'vsDefDown', 'defUp', 'cover', 'spendBuff', 'heal', 'stagger', 'atkDown', 'spendWeak', 'teamGuts'], odd = [];
  for (const [sp, L] of Object.entries(Z.BEAT_QUEST_ARM_SP)) for (const [f, x] of Object.entries(L)) { if (!roles[f] || 'rank' in x || 'guts' in x) odd.push(`${sp}.${f}`); for (const k of Object.keys(x)) if (!(k in (roles[f] || {})) && k !== 'teamGuts') odd.push(`${sp}.${f}.${k}`); const say = Z.beatQuestArmRoleOf(f, sp).say; for (const k of SAY) if (k in x && !say.includes(String(k === 'teamGuts' ? x[k] : Math.round(x[k] * 100)))) odd.push(`${sp}.${f} の一言に ${k} が無い`); if ([...say].length > 20) odd.push(`${sp}.${f} の一言が長い`); }
  ok('1体ごとの違いは、役割・ランク・ガッツを変えず、一言の数字も合っている', !odd.length, odd.join());
  ok('固い守りの軽減は、測り直した数', Z.BEAT_QUEST_QUIRKS.shell.taken === N.shell);
}
{ // 画面の威力は整数(窓口 12/28)。計算は小数のまま。画面の部品が t.power をそのまま書いていないか
  const raw = fs.readdirSync(path.join(__dirname, '../../monster-hero/src/parts')).filter((f) => /^39-beat-quest|^80-screen-rhythm-quest/.test(f)).filter((f) => /威力[^`'"\n]{0,40}\$?\{(?:Math\.round\()?\w+\.power/.test(fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', f), 'utf8')));
  const t = Z.beatQuestArmTech({ uid: 'p', form: 'spear', rarity: 'R', tier: 2, plus: 3, dup: 1 }, 'Mocchi'); ok('画面の威力は整数で、どの画面も同じ所を通す', !raw.length && t.power === 22 && Z.beatQuestPowText(t) === t.power && Z.beatQuestPowText({ ...t, power: 21.7 }) === 22, `${raw.join()} ${t.power}`); }
ok('役割の一言は、札に入る長さ(20字まで)', Object.values(roles).every((r) => [...r.say].length <= 20), Object.values(roles).filter((r) => [...r.say].length > 20).map((r) => r.say).join());

{ // 決めるボタンの字(#11232 の部品と #11224 の助ける技): 味方だけを助ける技に「攻撃する」と書かない。敵に当たる武器の技は「攻撃する」のまま
  const bt = read(P + '39-beat-quest-battle.jsx'), line = (n) => { const m = bt.match(new RegExp(`^const ${n} = .*$`, 'm')); if (!m) throw new Error('定義なし: ' + n); return m[0]; };
  const verb = new Function('beatQuestTechSort', `${['BEAT_QUEST_HELP_SORT', 'beatQuestActSort', 'BEAT_QUEST_GO_VERB', 'beatQuestGoVerb'].map(line).join('\n')}\nreturn beatQuestGoVerb;`)(() => 'atk');
  const odd = []; let help = 0;
  for (const sp of ['Mocchi', 'Tiger', 'Suezo', 'Golem']) for (const form of forms) for (const no of [1, 2, 3]) { const t = Z.beatQuestArmTech({ uid: 'v', form, rarity: 'N', tier: 1, plus: 0, dup: 0, ...(no > 1 ? { line: no } : {}) }, sp); if (t.help) help++; const r = Z.beatQuestTechRole(t), up = r.heal || r.regen || r.revive, wall = r.defUp || r.wall || r.cover || r.lastStand, want = !t.help ? ['攻撃する'] : [...(up ? ['回復する'] : []), ...(wall ? ['守りを固める'] : []), ...(r.atkUp ? ['強化する'] : [])]; if (!want.includes(verb(t))) odd.push(`${sp}.${form}.${no}「${t.name}」${verb(t)}`); }
  ok('決めるボタンの字が、技のする事と合う(助ける技は「攻撃する」にならない)', help > 0 && !odd.length, odd.join()); }

// 2. 戦いの計算
const mk = (n = 3) => ({ members: Array.from({ length: n }, () => ({ hp: 100, hpMax: 100, guts: 60 })), foe: { hp: 1000 } });
const t = (form, o = {}) => Z.beatQuestArmTech({ uid: 'a', form, rarity: 'N', tier: 1, plus: 0, dup: 0, ...o });
const use = (st, i, form, rate = 0.8, dmg = 0, o) => Z.beatQuestArmApply(st, i, t(form, o), rate, dmg);
ok('成績の段: 60%未満でも半分は出て、95%で1.25', same([0, 0.59, 0.6, 0.79, 0.8, 0.95, 1].map(Z.beatQuestArmGrade), [0.5, 0.5, 0.8, 0.8, 1, 1.25, 1.25]) && Z.beatQuestArmGrade(0.95 - 1e-12) === 1.25 && Z.beatQuestArmGrade(NaN) === 0.5);
{ const st = mk(); use(st, 0, 'axe'); const h = Z.beatQuestArmHit(st, 1, t('greatsword')); ok('崩して重い一撃: 斧 → 大剣は 1.2 × 1.5', near(h.mul, 1.8));
  Z.beatQuestArmRoundEnd(st); use(st, 0, 'chakram'); Z.beatQuestArmRoundEnd(st); ok('投げ輪で防御ダウンが1ラウンド延びる', near(Z.beatQuestArmHit(st, 1, t('greatsword')).mul, 1.8)); Z.beatQuestArmRoundEnd(st); ok('延びた分も終われば消える', Z.beatQuestArmHit(st, 1, t('greatsword')).mul === 1); }
{ const st = mk(); ['baton', 'fan', 'bell'].forEach((f, i) => use(st, i, f)); const k = t('katana'), h = Z.beatQuestArmHit(st, 0, k); ok('ためて使い切る: 強化3つの刀は +120%', h.n === 3 && near(h.own, 1.2) && near(h.mul, 1.18 * 2.2));
  use(st, 0, 'katana'); ok('刀は自分の強化だけを使い切る', Z.beatQuestArmHit(st, 0, k).n === 0 && Z.beatQuestArmHit(st, 1, k).n === 3); }
{ const st = mk(); ['whip', 'staff', 'axe'].forEach((f, i) => use(st, i, f)); ok('弱らせて刈る: 弱体3つの鎌は +150%・短剣は +90%', near(Z.beatQuestArmHit(st, 0, t('scythe')).own, 1.5) && near(Z.beatQuestArmHit(st, 0, t('dagger')).own, 0.9));
  ok('属性の弱みは、有利な属性の攻撃だけに効く', near(Z.beatQuestArmHit(st, 0, t('bow'), { good: true }).mul / Z.beatQuestArmHit(st, 0, t('bow')).mul, 1.3));
  st.members[0].hp = 10; use(st, 0, 'scythe', 0.8, 900); ok('鎌は弱体を使い切り、回復はライフ上限の3割まで', Z.beatQuestArmHit(st, 0, t('scythe')).n === 0 && st.members[0].hp === 40); use(st, 1, 'dagger'); }
{ const st = mk(); ok('槍は、ラウンドで味方が最初に動く時だけ', near(Z.beatQuestArmHit(st, 1, t('spear')).own, 0.4) && (use(st, 0, 'claw'), Z.beatQuestArmHit(st, 1, t('spear')).own === 0) && (Z.beatQuestArmRoundEnd(st), near(Z.beatQuestArmHit(st, 1, t('spear')).own, 0.4))); }
{ const best = { rarity: 'L', dup: 6, plus: 38, tier: 14 }, st = mk(); ['whip', 'hammer', 'tome', 'fan', 'gauntlet'].forEach((f) => use(st, 0, f, 1, 0, best));
  ok('いちばん育てた守りを全部重ねても、敵の攻撃は1割残る', near(Z.beatQuestArmTake(st, 1), 0.1));
  const over = Object.keys(Z.BEAT_QUEST_ARM_CAPS).filter((id) => forms.some((f) => Z.beatQuestArmFx(t(f, best), id, 1) > Z.BEAT_QUEST_ARM_CAPS[id] + 1e-9)); ok('どの効果も上限を超えない', !over.length, over.join());
  const c = Z.beatQuestArmCover(st, 1, 100); ok('手甲の子がかばい、一部を返す。自分への攻撃は、かばわない', c.to === 0 && c.moved === 80 && c.back === 16 && Z.beatQuestArmCover(st, 0, 100).to === -1);
  Z.beatQuestArmFoeDone(st); ok('ひるみと次の1回の守りは、敵の番が終わると消える', st.foe.stag === 0 && st.aw === 0 && Z.beatQuestArmTake(st, 1) > 0.1); }
{ const st = mk(); st.members[2].hp = 0; st.members[1].hp = 50; use(st, 0, 'flute'); ok('笛は生きている子を30%回復し、倒れた子を40%で起こす', st.members[1].hp === 80 && st.members[2].hp === 40 && st.members[0].hp === 100);
  use(st, 0, 'stick'); ok('ばちは味方全員のガッツ +20', st.members.every((m) => m.guts === 80)); use(st, 0, 'bell'); st.members[1].hp = 50; st.members[2].guts = 98; Z.beatQuestArmRoundEnd(st); ok('ラウンドの終わりに、鈴はライフを回復し、ガッツは5回復する(100まで)', st.members[1].hp === 60 && st.members[1].guts === 85 && st.members[2].guts === 100); }
{ const st = mk(); use(st, 0, 'baton', 0.95); const c = Z.beatQuestArmCarry(st.members[0]); ok('95%以上なら続く効果が1ラウンド長い・次の戦いへは1つだけ残り1ラウンドで持ち越す', st.members[0].ab.atkUp.t === 4 && Object.keys(c).length === 1 && c.atkUp.t === 1);
  use(st, 0, 'baton', 0.3); ok('弱いかけ直しで、よい効果が消えない', near(st.members[0].ab.atkUp.v, 0.225)); }
ok('倒した後に、敵へ弱体を足さない', (() => { const st = mk(); st.foe.hp = 0; use(st, 0, 'axe'); return !st.foe.ad; })());
ok('倍率の上限は4', (() => { const st = mk(); ['baton', 'fan', 'bell', 'axe'].forEach((f) => use(st, 0, f, 1, 0, { rarity: 'L', dup: 5 })); return Z.beatQuestArmHit(st, 0, t('katana')).mul <= 4; })());

// 3. 保存の形
// 重ねる: 1本ごとに威力と効果が同じだけ伸び、6本目も止まらない(社長 r1226-903)
ok('重ねた分は、1本目から6本目まで同じ幅で伸びる', (() => { const at = [0, 1, 2, 3, 4, 5, 6].map((dup) => Z.beatQuestArmFxUp({ rarity: 'N', dup })), G = Z.BEAT_QUEST_ARM_GROW; return at.every((v, i) => !i || Math.abs(v - at[i - 1] - G.dup) < 1e-9) && G.dupLv === G.dupMax && t('sword', { dup: 6, rarity: 'L', tier: 4 }).power > t('sword', { dup: 5, rarity: 'L', tier: 4 }).power; })());
const w = (uid, form = 'sword', o = {}) => ({ uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0, ...o });
for (const bad of [null, undefined, 0, '', [], 'x', { items: 1 }, { items: [null, 3, 'a', []] }]) if (!same(Z.beatQuestNormalizeArms(bad).items, [])) ok(`壊れた値で落ちない ${JSON.stringify(bad)}`, false);
{ const a = Z.beatQuestNormalizeArms({ items: [w('a', 'axe', { tier: 99, plus: 9999, dup: -4, lock: 'x' }), w('a'), w('b', '未来の武器', { zzz: 1 }), w('c', 'constructor'), w('d', 'bow', { rarity: 'toString' }), w('e', 'fan', { plus: '5', dup: NaN })] });
  ok('壊れた数は範囲の中へ・同じ uid は1本・知らない武器は使わない', same(a.items.map((x) => x.uid), ['a', 'e']) && a.items[0].dup === 0 && a.items[0].tier <= 14 && !a.items[0].lock && a.items[1].plus === 0);
  const s = Z.beatQuestArmsForSave(a); ok('知らない武器は捨てずに書き戻す(何度読み書きしても同じ)', s.items.some((x) => x.zzz === 1) && same(Z.beatQuestArmsForSave(Z.beatQuestNormalizeArms(s)), s));
  const many = Z.beatQuestNormalizeArms({ items: Array.from({ length: 130 }, (_, i) => w(`m${i}`)) }); ok('受け取ってよい数を超えて入っている分も、全部見えて、捨てない', many.items.length === 130 && 130 > Z.BEAT_QUEST_WEAPON_BAG_MAX && Z.beatQuestArmsForSave(many).items.length === 130);
  const huge = Z.beatQuestNormalizeArms({ items: Array.from({ length: Z.BEAT_QUEST_WEAPON_READ_MAX + 30 }, (_, i) => w(`h${i}`)) }); ok('読んでよい数を超えた分も、記録には残る', huge.items.length === Z.BEAT_QUEST_WEAPON_READ_MAX && huge.keep.length === 30 && Z.beatQuestArmsForSave(huge).items.length === Z.BEAT_QUEST_WEAPON_READ_MAX + 30); }
{ // 系統(社長 r1226-304): 今ある品は1つめのまま・表に無い子や知らない番号は1つめ・番号は消さない・書ける効果だけ・一言の数字が合う
  const L = Z.BEAT_QUEST_ARM_LINES, odd = [], fxOk = new Set(Object.values(roles).flatMap((r) => Object.keys(r)));
  for (const [sp, F] of Object.entries(L)) for (const [f, l] of Object.entries(F)) l.forEach((r, i) => { const R = Z.beatQuestArmRoleOf(f, sp, i + 2), fx = Object.keys(r).filter((k) => !['power', 'guts', 'help', 'say', 'turns'].includes(k)); if (R.rank !== roles[f].rank || !(r.power > 0) || !(r.guts > 0) || !fx.length || fx.some((k) => !fxOk.has(k))) odd.push(`${sp}.${f}.${i + 2}`);
    if (fx.some((k) => k !== 'calm' && !r.say.includes(String(['crit', 'teamGuts'].includes(k) ? r[k] : Math.round(r[k] * 100)))) || [...r.say].length > 24) odd.push(`${sp}.${f}.${i + 2} 一言`); if (fx.some((k) => ['cover', 'atkDown', 'defDown', 'regen', 'atkUp', 'defUp', 'elWeak'].includes(k)) !== (r.turns > 0)) odd.push(`${sp}.${f}.${i + 2} ラウンド`);
    const T = Z.beatQuestArmTech(w('a', f, { line: i + 2 }), sp); const help = ['bell', 'flute', 'gauntlet', 'tome'].includes(f);
    if (T.line !== i + 2 || T.rank !== 1 || R.rank !== roles[f].rank || (help ? T.power !== 0 || !T.help : !(T.power > 0) || T.help)) odd.push(`${sp}.${f}.${i + 2} 技`); if (T.help && !Z.beatQuestArmGuardTech(T)) odd.push(`${sp}.${f} 守り`); });
  ok('系統の表: 装備Ⅰの技はランク1・今ある効果だけ・一言の数字が合う・助ける技は威力0', !odd.length, odd.join());
  const plain = Z.beatQuestArmTech(w('a'), 'Mocchi'); ok('番号の無い品・表に無い子・知らない番号は、1つめの技のまま', !('line' in plain) && same(Z.beatQuestArmTech(w('a', 'sword', { line: 9 }), 'Mocchi'), plain) && same(Z.beatQuestArmTech(w('a', 'sword', { line: 2 }), 'Ham'), Z.beatQuestArmTech(w('a'), 'Ham')));
  const N = Z.beatQuestNormalizeArms({ v: 3, items: [w('a'), w('b', 'sword', { line: 2 }), w('c', 'sword', { line: 77 }), w('d', 'sword', { line: 'x' }), w('e', 'sword', { line: 1.5 })] }), S = Z.beatQuestArmsForSave(N); ok('保存: 番号を持ち続ける・壊れた番号は使わないが元の値は残す・無い品には足さない', same(N.items.map((x) => x.line), [undefined, 2, 77, undefined, undefined].map((x) => x)) && same(S.items.map((x) => x.line), [undefined, 2, 77, 'x', 1.5]) && !('line' in S.items[0]));
  // 系統を知らない版で開いて、強化して書き直しても、番号は残る(書く時に知らない項目を元の値で戻す)
  const old = Z.beatQuestNormalizeArms({ v: 3, items: [w('b', 'sword', { line: 2, future: 1 })] }); old.items[0] = { ...old.items[0], plus: 1 }; ok('知らない項目は書き戻す', same(Z.beatQuestArmsForSave(old).items[0], w('b', 'sword', { line: 2, future: 1, plus: 1 })));
  const at = (wield, uid, slot, sp = 'Mocchi') => Z.beatQuestArmTwinAt(wield, N, 'p', sp, slot, uid); ok('同じ種類・同じ系統は1体に1本: 違う系統・同じ枠の入れ替え・自分自身・ほかの子は重ならない', at({ p: ['a', null, null, null] }, 'd', 1) === 0 && at({ p: ['a', null, null, null] }, 'd', 0) === -1 && at({ p: ['a', null, null, null] }, 'b', 1) === -1 && at({ p: ['a', null, null, null] }, 'a', 1) === -1 && at({ q: ['a', null, null, null] }, 'd', 1) === -1 && at({ p: ['a', null, null, null] }, 'b', 1, 'Ham') === 0 && at({ p: ['a'] }, null, 1) === -1);
  const c = {}; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { const n = Z.beatQuestArmLineRoll('sword', rnd).line || 1; c[n] = (c[n] || 0) + 1; } ok('落ちる系統は、どれも同じ割合・弓は1つだけ', same(Object.keys(c), ['1', '2', '3']) && Object.values(c).every((n) => Math.abs(n / 3000 - 1) < 0.06) && same(Z.beatQuestArmLineRoll('bow', () => 0.99), {}));
}
const arms = Z.beatQuestNormalizeArms({ items: [w('a'), w('b', 'bow'), w('c', 'axe'), w('d', 'axe', { rarity: 'R', dup: 1 }), w('e', 'axe', { lock: true })] });
{ const d = Z.beatQuestNormalizeArmWield({ p: ['a', 'a', 'x', 'b', 'c'], q: ['b', null, 'c'], r: 'a', s: [1, {}] }, arms); ok('1体4枠・同じ1本を2か所で持たない・無い武器は空き', same(d, { p: ['a', null, null, 'b'], q: [null, null, 'c', null] }));
  let v = Z.beatQuestArmEquip({}, arms, 'p', 0, 'a'); v = Z.beatQuestArmEquip(v, arms, 'q', 2, 'a'); ok('持ち替えると、前の持ち主から外れる', same(v, { q: [null, null, 'a', null] })); ok('外せる・無い武器や枠の外は何も変えない', same(Z.beatQuestArmEquip(v, arms, 'q', 2, null), {}) && Z.beatQuestArmEquip(v, arms, 'q', 4, 'b') === v && Z.beatQuestArmEquip(v, arms, 'q', 1, 'zz') === v);
  ok('閉じた枠の武器は使えないが、持ち方には残る', Z.beatQuestArmsOf(v, arms, 'q', 1).length === 0 && Z.beatQuestArmsOf(v, arms, 'q', 4).length === 1 && Z.beatQuestArmsOf(v, arms, 'toString').length === 0); }
ok('枠は 第1・2・6・8話で開く(r1226-353 で2つ目を第4話から第2話へ)', same([1, 2, 3, 4, 5, 6, 7, 8, 120].map(Z.beatQuestArmSlotsAt), [1, 2, 2, 2, 2, 3, 3, 4, 4]));
{ const m = Z.beatQuestArmMerge(arms, {}, 'c', 'd'); ok('重ねる: レア度が高い材料は2本ぶん + 材料が重ねていた分・材料だけが消える', m.ok && m.add === 3 && m.arms.items.length === arms.items.length - 1 && m.arms.items.find((x) => x.uid === 'c').dup === 3 && Z.beatQuestArmStar(m.arms.items.find((x) => x.uid === 'c')) === 3);
  ok('重ねる: 種類がちがう・鍵つき・だれかが持っている・自分自身 は断り、何も変えない', [Z.beatQuestArmMerge(arms, {}, 'c', 'a'), Z.beatQuestArmMerge(arms, {}, 'c', 'e'), Z.beatQuestArmMerge(arms, { p: ['d', null, null, null] }, 'c', 'd'), Z.beatQuestArmMerge(arms, {}, 'c', 'c')].every((x) => !x.ok && x.arms === arms));
  const b = Z.beatQuestArmBreak(arms, {}, 'd'); ok('分解: かけらになる。鍵つき・持っている武器は断る', b.ok && b.shards === 16 && b.arms.items.length === 4 && !Z.beatQuestArmBreak(arms, {}, 'e').ok && !Z.beatQuestArmBreak(arms, { p: [null, 'a', null, null] }, 'a').ok); }
ok('新しいキーは _v3・前の _v2 のキーに触れない', Z.BEAT_QUEST_ARMS_KEY.endsWith('_v3') && Z.BEAT_QUEST_ARM_WIELD_KEY.endsWith('_v3') && !/mh_\w+_v[12]\b|BEAT_QUEST_(WEAPONS|WIELD|WIELD_SUB)_KEY/.test(src));

// 4. 本体の戦いへのつなぎ込み(equip.arms を渡した時だけ)
{
  const { Q, setup, start, perfOf } = require('./beat-quest-arm-balance'), turn = (st, id, r = 0.8, act) => Q.beatQuestTurnApply(st, perfOf(r), id, act), who = (st) => st.queue.map((q) => (q.who === 'foe' ? 'F' : q.i)).join('');
  const s10 = setup(10), { arms, armWield, armSlots, ...old } = s10.equip, plain = start(10, { ...s10, equip: old });
  ok('新しい武器を渡さない戦いは、前の決まりのまま', !plain.armed && !plain.foe.quirks && plain.members.every((m) => m.guts === 100 && m.ab === undefined) && !JSON.stringify(turn(plain, plain.members[plain.queue[0].i]?.techs[0])).includes('armActed'));
  const st = start(10, s10); ok('始まり: ガッツ60・1体に武器の技4つ・敵に癖', st.armed && st.members.every((m) => m.guts === 60 && m.techs.length === 4 && m.techs.every((id) => id.startsWith('wa:'))) && same(st.foe.quirks, ['shell', 'charge', 'brace']));
  ok('フロリエルも相棒に選べる(全部で31体)', Q.beatQuestStarterChoices().length === 31 && Q.beatQuestStarterChoices().includes('Floriel'), Q.beatQuestStarterChoices().length);
  const s1 = start(1, setup(1)); ok('武器1本なら、残りは自分の技', s1.members[0].techs.length === 3 && s1.members[0].techs[0].startsWith('wa:') && !s1.members[0].techs[1].startsWith('w'));
  ok('もぐもぐ: 1ラウンド目は敵の番が無い・2ラウンド目はある', who(s1) === '0' && who(turn(s1, Q.BEAT_QUEST_REST_ID)).includes('F'));
  let s4 = start(4, setup(4)); s4.foe.hp = Math.floor(s4.foe.hpMax * 0.4); while (s4.round === 1 && !s4.over) s4 = turn(s4, Q.BEAT_QUEST_REST_ID, 1); ok('追い風: 半分を切ると、次のラウンドの最後にもう1回動く', who(s4).split('F').length === 3 && who(s4).endsWith('F'), who(s4));
  const g = start(10, s10); let gi = g; while (Q.beatQuestTurnNow(gi).who !== 'foe') gi = turn(gi, Q.BEAT_QUEST_REST_ID);
  const acts = Q.beatQuestGuardActs(gi).filter((a) => a.t.from === 'arm'); ok('防ぐ番に使える武器の技は、鈴・笛・扇・魔導書と、味方だけを助ける技だけ', acts.length > 0 && acts.every((a) => ['bell', 'flute', 'fan', 'tome'].includes(a.t.form) || !!a.t.help));
  const a0 = acts[0], after = turn(gi, null, 0.9, { i: a0.i, techId: a0.t.id }); ok('防ぐ番の技はガッツを払い、効果がかかる', after.members[a0.i].guts === Math.min(100, gi.members[a0.i].guts - a0.t.guts + (after.round > gi.round ? 5 : 0)) && after.log.some((l) => l.k === 'heal' && l.id === a0.t.id && l.fx.length), JSON.stringify([gi.members[a0.i].guts, a0.t.guts, after.members[a0.i].guts, gi.round, after.round, after.log.slice(-2)]));
  { // 大技の構え(社長 r1226-319): 第7〜10話のボスだけ。大技の番だけ構え、守りの効果があると受け止めて(ダメージ0.6倍)体勢が崩れる。守りが無い時は、今までの大技のまま
    const at = (no, round) => { const x = start(no, setup(no)); x.round = round; x.queue = [{ who: 'foe', i: 0 }]; return x; }, foe = (x) => { const y = Q.beatQuestTurnApply(x, { rate: 0.5 }, null); return { y, l: y.log[y.log.length - 1] }; }, odd = [];
    for (let no = 1; no <= 10; no++) { const has = Z.beatQuestQuirksOf(`bq_story_${no}`, 'boss').includes('brace'); if (has !== (no >= 7)) odd.push(`第${no}話 癖`); if (no < 7) { if ([1, 2, 3, 4].some((r) => Q.beatQuestBraceNow(at(no, r)))) odd.push(`第${no}話 構え`); continue; }
      if (!Q.beatQuestBraceNow(at(no, 4)) || Q.beatQuestBraceNow(at(no, 1))) odd.push(`第${no}話 番`);
      const raw = foe(at(no, 4)); if ((raw.l.quirk || []).includes('brace') || raw.y.foe.xd?.taken) odd.push(`第${no}話 守りなし`);
      const g = at(no, 4), same0 = at(no, 4); g.members.forEach((m) => { m.xb = { take: { v: 1e-9, t: 2 } }; }); const got = foe(g), base = foe(same0); // 守りの大きさはほぼ0にして、受け止めた分だけを見る
      if (!(got.l.quirk || []).includes('brace') || Math.abs(got.l.v / base.l.v - Z.BEAT_QUEST_QUIRKS.brace.mul) > 0.03 || !(got.y.foe.xd?.taken?.v === Z.BEAT_QUEST_QUIRKS.brace.open)) odd.push(`第${no}話 受け止め ${got.l.v}/${base.l.v} ${JSON.stringify(got.y.foe.xd)}`); }
    for (const [what, put, want] of [['敵の次の技ダウン', (x) => { x.foe.stag = 1e-9; }, true], ['攻撃ダウン', (x) => { x.foe.ad = { atkDown: { v: 1e-9, t: 2 } }; }, true], ['防御ダウン', (x) => { x.foe.ad = { defDown: { v: 1e-9, t: 2 } }; }, false]]) {
      const x = at(7, 4), base = foe(at(7, 4)); put(x); const got = foe(x), hit = (got.l.quirk || []).includes('brace'); if (hit !== want || Math.abs(got.l.v / base.l.v - (want ? Z.BEAT_QUEST_QUIRKS.brace.mul : 1)) > 0.03) odd.push(`${what} ${hit} ${got.l.v}/${base.l.v}`); }
    { const x = at(7, 4), y = at(7, 4); for (const z of [x, y]) z.foe.stag = 1e-9; y.members.forEach((m) => { m.xb = { take: { v: 1e-9, t: 2 } }; }); if (foe(x).l.v !== foe(y).l.v) odd.push('守りと弱体が重なっても、受け止めは1回分'); }
    { // 敵の番に守りの技を選んで受け止める(行動ごとの予告と印は、この記録で決まる)。何もしないでは受け止められない
      const x = start(10, s10); x.round = 4; x.queue = [{ who: 'foe', i: 0 }]; const hit = (act) => { const l = Q.beatQuestTurnApply(x, act.idle ? 0 : { rate: 0.8 }, null, act).log.slice(-1)[0]; return l.k === 'foe' && (l.quirk || []).includes('brace'); };
      const by = Q.beatQuestGuardActs(x).map(({ i, t }) => [t, hit({ i, techId: t.id })]); if (hit({ idle: true })) odd.push('何もしないで受け止めた'); if (!by.some(([, h]) => h)) odd.push(`敵の番の守りの技で受け止められない ${by.map(([t]) => t.name).join('・')}`); }
    ok('大技の構え: 後半のボスだけ・大技の番だけ・守りか敵の攻撃の弱体があると受け止めて体勢が崩れる(防御ダウンは別)', !odd.length, odd.join(' / ')); }
  { // 決め技の来るラウンド(12/28): 戦いの状態を手で作らず、始まりから本当の流れで回す。1ラウンドに1回しか動かないボスで、決め技と構えが出なかった事がある(動いた回数の偶数・奇数で「2回目の番」を見分けていた)
    const odd = [], pin = (x, low) => { x.members.forEach((m) => { m.hp = m.hpMax; }); x.foe.hp = Math.round(x.foe.hpMax * (low ? 0.2 : 1)); return x; }, isF = (x) => x.queue[0] && x.queue[0].who === 'foe', isBest = (x) => { const t = Q.beatQuestFoeTechNow(x); return { t, best: x.foe.set.best.some((id) => id === t.id || id === t.chartId) }; };
    for (let no = 1; no <= 10; no++) for (const low of [false, true]) { // low … ライフが3分の1より少ない間(2ラウンドに1回)
      let x = pin(start(no, setup(no)), low), seen = 0, stance = 0, braced = 0; const guts = () => x.members.forEach((m) => { m.guts = 0; }), tag = `第${no}話${low ? '(終盤)' : ''}`;
      for (let g = 0, last = 0, say = 0; g < 400 && x.round <= 24 && !x.over; g++) {
        const nx = Q.beatQuestFoeRound(x); if (say && nx !== say) odd.push(`${tag} ${x.round}ラウンド目 次の敵の番の知らせが ${say} から ${nx} に変わる`); say = isF(x) ? 0 : nx;
        if (!isF(x)) { guts(); x = pin(turn(x, Q.BEAT_QUEST_REST_ID), low); continue; }
        const r = x.round, twice = last === r, want = !twice && (r % 4 === 0 || (low && r % 2 === 0)), { t, best } = isBest(x), big = Q.beatQuestQuirkEvery(x, 'charge'), up = Q.beatQuestBraceNow(x); last = r;
        if (best !== want) odd.push(`${tag} ${r}ラウンド目${twice ? '(2回目)' : ''} 決め技が${best ? '出た' : '出ない'}`);
        if (up !== (no >= 7 && (want || big))) odd.push(`${tag} ${r}ラウンド目 構えが${up ? '出た' : '出ない'}`);
        x = turn(x, null, 0.5); const l = x.log.filter((y) => y.k === 'foe').slice(-1)[0]; if (l.tech !== t.name) odd.push(`${tag} ${r}ラウンド目 予告${t.name} 実際${l.tech}`); if ((l.quirk || []).includes('brace')) braced++; x = pin(x, low); seen += best; stance += up; }
      if (x.round <= 24 || seen < (low ? 12 : 6) || (no >= 7 && stance < seen) || braced) odd.push(`${tag} 24ラウンドで決め技${seen}回 構え${stance}回 受け止め${braced}回`); }
    { // 敵の番を止めた時: 止めた番は飛ぶだけで、後の決め技のラウンドはずれない。次のラウンドの番を先に止めた時は、来ない番に構えない
      const go = (x) => pin(turn(x, isF(x) ? null : Q.BEAT_QUEST_REST_ID, 0.5)); let x = pin(start(7, setup(7))), got = []; for (let g = 0; g < 200 && x.round <= 12; g++) { if (x.round === 3 && isF(x)) { x.queue.shift(); if (!x.queue.length) x.queue = [{ who: 'ally', i: 0 }]; continue; } if (isF(x) && isBest(x).best) got.push(x.round); x = go(x); } if (!same(got, [4, 8, 12])) odd.push(`止めた後の決め技 ${got}`);
      const y = pin(start(7, setup(7))); y.round = 3; y.queue = [{ who: 'ally', i: 0 }]; const a = Q.beatQuestBraceNow(y), b = Q.beatQuestBraceNow({ ...y, foeSkip: 1 }), c = Q.beatQuestBraceNow({ ...y, round: 2, foeSkip: 1 }), d = go({ ...y, foeSkip: 1 }); if (!a || b || !c || d.round !== 4 || d.queue.some((q) => q.who === 'foe') || Q.beatQuestBraceNow(d)) odd.push(`先に止めた番の構え ${a} ${b} ${c} ${d.round}`); }
    for (const no of [8, 10]) { // ためた大技と決め技が重なった番は、2倍でなく1.3倍(1回で倒れきらない)
      const v = (round, acts) => { const x = start(no, setup(no)); x.round = round; x.foe.acts = acts; x.members.forEach((m) => { m.hp = m.hpMax = 1e6; }); x.queue = [{ who: 'foe', i: 0 }]; return Q.beatQuestTurnApply(x, { rate: 0.5 }, null).log.slice(-1)[0].v; }, C = Z.BEAT_QUEST_QUIRKS.charge;
      if (Math.abs(v(4, 2) / v(4, 0) - C.bigBest / C.small) > 0.03 || Math.abs(v(3, 2) / v(3, 0) - C.big / C.small) > 0.03) odd.push(`第${no}話 重なった番 ${v(4, 2) / v(4, 0)} ${v(3, 2) / v(3, 0)}`); }
    ok('決め技は、本当の流れで4ラウンドごと(終盤は2ラウンドごと)に必ず来る。構えも同じ番に出る。1ラウンドに2回動く敵の2回目には来ない・番を止めてもずれない・ためた番と重なっても2倍にしない', !odd.length, `${odd.length}件 ${odd.slice(0, 6).join(' / ')}`); }
  // 味方だけを助ける技(社長 r1226-272): 体験版の3体の 鈴・笛・扇・指揮棒・本 と、もちもちガード・大べろガード(手甲・r1226-329)は、敵のライフを減らさない・クリティカルも出ない・効果はかかる。ほかの武器と、ほかの子は、今までどおり敵に当たる
  { const HELP = ['bell', 'flute', 'fan', 'baton', 'tome'], odd = [], ally = (sp, form) => { let x = start(3, setup(3, false, [sp, ...['Mocchi', 'Tiger', 'Suezo', 'Golem'].filter((y) => y !== sp)].slice(0, 3))); while (!x.over && !(Q.beatQuestTurnNow(x).who === 'ally' && Q.beatQuestTurnNow(x).i === 0)) x = turn(x, Q.beatQuestTurnNow(x).who === 'ally' ? Q.BEAT_QUEST_REST_ID : null);
      const m = x.members[0], t = Z.beatQuestArmTech({ uid: 'h1', form, rarity: 'L', tier: 3, plus: 5, dup: 1 }, sp); m.wt = { ...m.wt, [t.id]: { ...t, kind: 'pow' } }; m.techs = [t.id, ...m.techs]; m.guts = 100; return { x, t, y: Q.beatQuestTurnApply(x, { ...perfOf(1), crit: true, critForce: 2 }, t.id) }; };
    for (const sp of ['Mocchi', 'Tiger', 'Suezo', 'Golem']) for (const form of forms) { const { x, t, y } = ally(sp, form), l = y.log.find((z) => z.id === t.id), help = form === 'flag' || (sp !== 'Golem' && (HELP.includes(form) || (form === 'gauntlet' && sp !== 'Tiger'))), lost = x.foe.hp - y.foe.hp;
      if (help ? lost !== 0 || !l || l.v !== 0 || l.crit || !l.help || !(l.fx || []).length || t.power !== 0 || !t.help || Z.beatQuestPowText(t) !== 'なし' : !(lost > 0) || !(t.power > 0) || t.help || (l && l.help)) odd.push(`${sp}.${form} ${lost}`); }
    ok('味方だけを助ける技は、敵に当たらず効果だけがかかる(3体×5種と、かばう技2つと、旗はどの子でも)。ほかは今までどおり敵に当たる', !odd.length, odd.join()); }
  // くじの手で全話を回す: 数が壊れない・必ず終わる
  let seed = 3; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, bad = [], seen = new Set(), okNum = (v, max) => Number.isFinite(v) && v >= 0 && v <= max;
  for (let no = 1; no <= 10; no++) for (let k = 0; k < 6; k++) {
    let x = start(no, setup(no)), n = 0;
    while (!x.over && n++ < 400) { const q = Q.beatQuestTurnNow(x), m = q.who === 'ally' && x.members[q.i], ids = m ? m.techs.filter((id) => Q.beatQuestTechCost(Q.beatQuestTechById(m.sp, id, m)) <= m.guts) : []; x = turn(x, m ? ids[Math.floor(rnd() * ids.length)] || Q.BEAT_QUEST_REST_ID : null, 0.3 + rnd() * 0.7); x.log.slice(-1).forEach((l) => (l.quirk || []).forEach((y) => seen.add(y)));
      if (!okNum(x.foe.hp, x.foe.hpMax) || x.members.some((y) => !okNum(y.hp, y.hpMax) || !okNum(y.guts, 100))) { bad.push(`${no}話 ${n}手`); break; } if (no === 1 && x.members[0].hp < 1) bad.push('第1話で倒れた'); }
    if (!x.over) bad.push(`${no}話が終わらない`); x.log = []; if (Q.beatQuestQuirkNotice(x).length !== Q.BEAT_QUEST_STORY_QUIRKS[no].length) bad.push(`${no}話の札`);
  }
  // 「ためる」の記録は、受け止めなかった時だけ残る(受け止めると「大技の構え」になる)。くじの手だと受け止めてばかりの事があるので、何もしないで受ける戦いも見る
  for (const no of [8, 10]) { let x = start(no, setup(no)); for (let g = 0; g < 60 && !x.over && x.round <= 4; g++) { x = turn(x, Q.beatQuestTurnNow(x).who === 'ally' ? Q.BEAT_QUEST_REST_ID : null); x.log.slice(-1).forEach((l) => (l.quirk || []).forEach((y) => seen.add(y))); } }
  ok('全10話をくじの手で60戦: 数が壊れず、必ず終わる・第1話は倒れない', !bad.length, bad.slice(0, 4).join(' / ')); ok('癖の出来事が記録に残る(食べた後・にらむ・盗む・こだま・ためる)', ['munch', 'aimWeak', 'steal', 'echo', 'charge'].every((y) => seen.has(y)), [...seen].join());
}

console.log(ng ? `\nNG ${ng} 件` : '\n全部 OK'); process.exit(ng ? 1 : 0);
