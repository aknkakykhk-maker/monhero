// モンサクβ3の試し「みゅあの褒めは甘え度と恐れ度が0.5ずつ」(追跡表 r1204-003・既定は切)の見張り。2026-12-03 クラフト
//   node tools/success/monsuc-mua05-check.js
// 1. 切(既定): 育成に mh05・amaHalf の項目が無い。褒めると今までどおり甘え度 +1 の上乗せ(恐れ度の上乗せなし)
// 2. 入: 褒めるたびの上乗せは 0.5 ずつ(1回目は上乗せなし・端数 amaHalf=1、2回目で甘え度・恐れ度 +1 ずつ・端数 0)
// 3. 入でも、みゅあ以外の助手は上乗せなし。true 以外を渡しても切
// 4. 入の育成を途中で読み直しても(restore)、mh05 と端数はそのまま。壊れた端数は 0
'use strict';
const { load } = require('./load');
const { SUC } = load();
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const start = (o) => SUC.newRun({ id: 'mua05-chk', species: 'Mocchi', aid: 'mua', team: [], aidBondLv: 1, ...o });
// トレーニング1回 → 褒める。甘え度・恐れ度の増え方を返す
// トレーニングが大成功だった直後の状態を作って褒める(褒められるのは大成功・失敗・サボり・修行のあとだけ)。甘え度・恐れ度の増え方を返す
const praiseOnce = (s0) => {
  const s = { ...JSON.parse(JSON.stringify(s0)), last: { kind: 'train', res: 'great', members: [] }, acted: true, reacted: false };
  const r = SUC.react(s, 'praise');
  if (!r.out || !r.out.ok) return { s: s0, d: { ama: NaN, fear: NaN, res: String(r.out && r.out.why) } };
  return { s: { ...r.state, reacted: false }, d: { ama: r.state.ama - s.ama, fear: r.state.fear - s.fear, res: 'great' } };
};
const off = start({});
check('切: 育成に mh05・amaHalf の項目が無い', !('mh05' in off) && !('amaHalf' in off));
['1', 1, 'true', null, false].forEach((v) => { const s = start({ muaHalf: v }); check(`切: muaHalf=${JSON.stringify(v)} は切のまま`, !('mh05' in s)); });
const on = start({ muaHalf: true });
check('入: mh05=1・amaHalf=0 を持つ', on.mh05 === 1 && on.amaHalf === 0);

// 同じ種・同じ手で、切と入の褒めの差を2回ぶん比べる(トレーニングの結果は同じ乱数なので同じ)
let a = off; let b = on; const diffs = [];
for (let i = 0; i < 4; i++) {
  const ra = praiseOnce(a); const rb = praiseOnce(b); a = ra.s; b = rb.s;
  diffs.push({ res: ra.d.res, off: ra.d, on: rb.d, half: b.amaHalf });
}
console.log('  褒めの増え方(切 / 入):', diffs.map((x) => `${x.res} 甘${x.off.ama}/${x.on.ama} 恐${x.off.fear}/${x.on.fear} 端${x.half}`).join(' | '));
check('入: 1回目は上乗せなし(切より甘え度が少ない・恐れ度は同じ)・端数 1', diffs[0].on.ama < diffs[0].off.ama && diffs[0].on.fear === diffs[0].off.fear && diffs[0].half === 1);
check('入: 2回目で甘え度・恐れ度に上乗せ(恐れ度が切より多い)・端数 0', diffs[1].on.fear > diffs[1].off.fear && diffs[1].half === 0);
check('入: 端数は 0 と 1 を行き来する', diffs.map((x) => x.half).join('') === '1010');

// みゅあ以外
const k0 = SUC.newRun({ id: 'mua05-chk', species: 'Mocchi', aid: 'kiki', team: [], aidBondLv: 1 });
const k1 = SUC.newRun({ id: 'mua05-chk', species: 'Mocchi', aid: 'kiki', team: [], aidBondLv: 1, muaHalf: true });
const pk0 = praiseOnce(k0); const pk1 = praiseOnce(k1); const pk0b = praiseOnce(pk0.s); const pk1b = praiseOnce(pk1.s);
check('入でも、ききは上乗せなし(切と同じ増え方)', pk0.d.ama === pk1.d.ama && pk0.d.fear === pk1.d.fear && pk0b.d.ama === pk1b.d.ama && pk0b.d.fear === pk1b.d.fear);

// 読み直し
const mid = praiseOnce(SUC.newRun({ id: 'mua05-r', species: 'Golem', aid: 'mua', team: [], aidBondLv: 1, muaHalf: true })).s;
const back = SUC.restore(JSON.parse(JSON.stringify(mid)));
check('読み直し: mh05 と端数がそのまま', back && back.mh05 === 1 && back.amaHalf === mid.amaHalf && mid.amaHalf === 1, `${mid.amaHalf} → ${back && back.amaHalf}`);
const broken = SUC.restore({ ...JSON.parse(JSON.stringify(mid)), amaHalf: 'x' });
check('読み直し: 壊れた端数は 0', broken && broken.amaHalf === 0);
const offBack = SUC.restore(JSON.parse(JSON.stringify(praiseOnce(start({})).s)));
check('読み直し: 切の育成には項目が付かない', offBack && !('mh05' in offBack) && !('amaHalf' in offBack));

console.log(failed ? `NG monsuc-mua05-check: ${failed} 件` : 'OK monsuc-mua05-check: すべて');
process.exit(failed ? 1 : 0);
