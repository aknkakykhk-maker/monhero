#!/usr/bin/env node
// だれがどの武器を使えるか(39-beat-quest-arm-can.jsx・台帳 r1223-438・449)の表と計算を確かめる。保存を通した動きは beat-quest-arm-save-check.js
//   node tools/mode/beat-quest-arm-can-check.js
'use strict';
const { Q } = require('./beat-quest-measure'), T = Q.BEAT_QUEST_ARM_CAN, F = Q.BEAT_QUEST_WEAPON_FORMS.map((f) => f.id), S = Object.keys(Q.BEAT_QUEST_EX);
let ng = 0; const ok = (name, bad) => { const l = Array.isArray(bad) ? bad : bad ? [] : ['-']; if (l.length) ng++; console.log(`${l.length ? 'NG' : 'OK'} ${name}${l.length ? ` (${l.join()})` : ''}`); }, uni = (l) => new Set(l.flatMap((x) => T[x]));
// 攻める・支える・弱らせる
const KIND = { attack: ['dagger', 'bow', 'spear', 'claw', 'katana', 'greatsword', 'scythe'], support: ['sword', 'stick', 'bell', 'gauntlet', 'flute', 'fan', 'baton', 'tome'], weaken: ['staff', 'axe', 'whip', 'hammer', 'chakram'] };
// 絵に無理がある組(武器を持たせる見本の担当の見立て)
const BAD = { Tiger: ['bow', 'flute', 'stick', 'fan', 'tome', 'whip'], Suezo: ['gauntlet', 'claw', 'bow'], Oboro: ['gauntlet', 'claw'], Plant: ['gauntlet', 'claw'], Monol: ['bow', 'flute', 'gauntlet', 'claw'], Melody: ['bow'], Yggdrasil: ['bow'] };
ok('31体の全部に行がある', JSON.stringify(Object.keys(T).sort()) === JSON.stringify(S.slice().sort()));
ok('1体8〜12種・知らない種類や重なりが無い', S.filter((x) => T[x].length < 8 || T[x].length > 12 || new Set(T[x]).size !== T[x].length || !T[x].every((f) => F.includes(f))));
ok('EX の得意な武器は全部使える', S.filter((x) => !Q.beatQuestWeaponFormsOf(x).every((f) => T[x].includes(f))));
ok('攻める・支える・弱らせるを2種以上から選べる', S.filter((x) => !Object.values(KIND).every((l) => T[x].filter((f) => l.includes(f)).length >= 2)));
ok('どの武器も8体以上が使える', F.filter((f) => S.filter((x) => T[x].includes(f)).length < 8));
ok('絵に無理がある組が入っていない', S.filter((x) => (BAD[x] || []).some((f) => T[x].includes(f))));
ok('第1章は、だれを選んでも18種以上を隊で使える', S.filter((x) => uni([x, 'Tiger', 'Suezo']).size < 18));
ok('使い手の一言が全員にある(14字まで)', S.filter((x) => { const n = [...Q.beatQuestArmUserSay(x)].length; return !n || n > 14; }));
// 計算
ok('武器1本で聞く: 使える・使えない・お話の1本はだれでも・無い武器は偽', Q.beatQuestArmCanUse('Mocchi', { uid: 'a1', form: 'bell' }) && !Q.beatQuestArmCanUse('Mocchi', { uid: 'a1', form: 'whip' }) && Q.beatQuestArmCanUse('Mocchi', { uid: 'gift-9-whip', form: 'whip' }) && !Q.beatQuestArmCanUse('Mocchi', { uid: 'agift-9-whip', form: 'whip' }) && !Q.beatQuestArmCanUse('Mocchi', undefined));
{
  const arms = { items: [{ uid: 'a', form: 'whip' }, { uid: 'b', form: 'bell' }] }, m = [{ sp: 'Mocchi' }], wd = { Mocchi: ['a', 'b', null, null], Zan: ['a', null, null, null] }, was = JSON.stringify(wd), out = Q.beatQuestArmWieldFit(wd, arms, m), all = { Mocchi: ['b', null, null, null] };
  ok('使えない組だけ枠から外れ、隊にいない行と元の状態は変わらない・直す物が無ければ同じ物', JSON.stringify(out) === JSON.stringify({ Mocchi: [null, 'b', null, null], Zan: ['a', null, null, null] }) && JSON.stringify(wd) === was && Q.beatQuestArmWieldFit(all, arms, m) === all);
}
{
  let s = 9; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, low = [], pairs = [];
  for (let k = 0; k < 40; k++) { const t = [0, 1, 2].map(() => S[Math.floor(rnd() * S.length)]); pairs.push(t); }
  for (const t of [...pairs, ['MelWhip', 'Melody', 'Plant']]) { const usable = Q.beatQuestArmUsable(t.map((sp) => ({ sp }))); for (const spot of ['', ...Object.keys(Q.BEAT_QUEST_FARM_SPOTS)]) { if (!Q.beatQuestFarmForms(spot, 10).some((f) => usable.includes(f))) continue; let n = 0; for (let i = 0; i < 600; i++) if (usable.includes(Q.beatQuestFarmArm({ kind: 'boss', spot, no: 10, usable }, rnd).form)) n++; if (n / 600 < 0.66) low.push(`${t} ${spot} ${n}`); } }
  ok('落ちる武器の7割以上は、隊のだれかが使える(くじのぶれ4点まで)', low);
}
console.log(ng ? `NG が ${ng} 件` : 'すべて OK'); process.exit(ng ? 1 : 0);
