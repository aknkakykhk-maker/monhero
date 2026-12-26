// 神殿のお布施(buildMasuOffering)の計算を守る検査。
// 見積もりと実行が同じ関数なので、割合・上限・費用の合計が崩れていないかをここで見る。
const vm = require('vm'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/11-masu-progression.jsx'), 'utf8');
const sb = { console, BREEDER_MARKET_ITEMS: [], ALL_PLAYER_MONSTERS: { Test: { id:'Test', distAptitude:['C','C','C','C'], baseHp:10, baseAtk:10, baseDef:10, baseGuts:10 } } };
vm.createContext(sb);
vm.runInContext(src + '\nthis.__x={buildMasuOffering,buildMasuReincarnationBatch,totalBondXpForLevel,offeringXpForDiamonds,offeringDiamondsForXp,reincarnateSkillGain,masuRebirthCost};', sb);
const { buildMasuOffering: build, buildMasuReincarnationBatch: batch, totalBondXpForLevel: total, offeringXpForDiamonds: xpOf, offeringDiamondsForXp: dOf, reincarnateSkillGain: gain, masuRebirthCost: breakCost } = sb.__x;
let fail = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok ? '' : ' — ' + detail}`); if (!ok) fail++; };
const masu = (o = {}) => ({ id:'m1', baseId:'Test', name:'T', bondXp:0, distAptPoints:0, statPoints:{hp:0,atk:0,def:0,guts:0}, distAptBoosts:[0,0,0,0], rebirthCount:0, levelCap:30, ...o });
check('100ダイヤ=経験値15(トレーニングチケットと同じ)', xpOf(100) === 15 && xpOf(1000) === 150 && dOf(15) === 100);
const a = build({ masu:masu(), gold:1e6, ownedItems:{}, mode:'diamonds', amount:1000 });
check('1000ダイヤで経験値150・支払いも1000', a.ok && a.xpGained === 150 && a.spent === 1000 && a.nextGold === 1e6 - 1000, JSON.stringify(a.spent));
const b = build({ masu:masu(), gold:1e6, ownedItems:{}, mode:'diamonds', amount:1e6 });
check('上限Lv.30で止まり、使ったぶんだけ引く', b.toLevel === 30 && b.stopReason === 'cap' && b.spent === dOf(total(30)), JSON.stringify([b.toLevel, b.spent]));
const c = build({ masu:masu(), gold:1e6, ownedItems:{ rainbow_psyche:50 }, mode:'levels', amount:100, autoBreakthrough:true });
check('限界突破を続けると上限を越えて上がり、プシュケーを使う', c.breakthroughs > 0 && c.toLevel > 30 && c.psycheUsed > 0 && c.spent === c.xpDiamonds + c.breakDiamonds, JSON.stringify([c.breakthroughs, c.toLevel]));
check('持っているダイヤを超えて使わない', c.spent <= 1e6 && c.nextOwnedItems.rainbow_psyche === 50 - c.psycheUsed);
const d = build({ masu:masu({ bondXp:total(250), levelCap:250, rebirthCount:44 }), gold:1e8, ownedItems:{}, mode:'reincarnate', amount:3 });
check('転生は回数ぶん続き、Lvが99ずつ下がる(250→1)', d.reincarnations === 3 && d.toLevel === 1 && d.spent === d.xpDiamonds + d.reincDiamonds, JSON.stringify([d.reincarnations, d.toLevel]));
const e = build({ masu:masu({ bondXp:total(250), levelCap:250, rebirthCount:44 }), gold:1e8, ownedItems:{}, mode:'reincarnate', amount:2, lockedIds:['m1'] });
check('転生ロック中は転生しない', !e.ok && e.reincarnations === 0);
check('ダイヤ0なら実行できない', !build({ masu:masu(), gold:0, ownedItems:{}, mode:'diamonds', amount:100 }).ok);
const f = batch({ masu:masu({ bondXp:total(250), levelCap:250, rebirthCount:44 }), skillKey:'', gold:1e8, lockedIds:[], count:2 });
check('まとめて転生: 2回でLvが99ずつ下がり、費用は1回ごとの合計', f.ok && f.count === 2 && f.nextLevel === 52 && f.cost === (250 + 151) * 50, JSON.stringify([f.count, f.nextLevel, f.cost]));
const g = batch({ masu:masu({ bondXp:total(250), levelCap:250, rebirthCount:44 }), skillKey:'', gold:1e8, lockedIds:[], count:10 });
check('まとめて転生: Lvが足りなくなったら、そこまでで止まる', g.ok && g.count === 2 && g.stopReason !== '', JSON.stringify([g.count, g.stopReason]));
check('まとめて転生: ダイヤが足りなければ実行できない', !batch({ masu:masu({ bondXp:total(250), levelCap:250 }), skillKey:'', gold:10, lockedIds:[], count:1 }).ok);
// 止まった理由の書き分け(2026-12-26)。指定した額を使い切っただけなのに「ダイヤが足りない」と出ていた
const psy = { rainbow_psyche:50 };
const h = build({ masu:masu(), gold:5e7, ownedItems:psy, mode:'diamonds', amount:100, autoBreakthrough:true });
check('指定した額を使い切ったら、足りないとは書かない', h.ok && h.spent === 100 && h.xpGained === 15 && h.stopMessage === '', JSON.stringify([h.spent, h.stopReason, h.stopMessage]));
const i1 = build({ masu:masu(), gold:100, ownedItems:psy, mode:'diamonds', amount:100, autoBreakthrough:true });
check('持っている全額を指定して使い切ったときも同じ', i1.ok && i1.spent === 100 && i1.stopMessage === '', i1.stopMessage);
const j = build({ masu:masu(), gold:100, ownedItems:psy, mode:'levels', amount:20, autoBreakthrough:true });
check('頼んだレベルに所持が届かないときは「足りない」と書く', j.stopReason === 'funds' && /ダイヤが足りない/.test(j.stopMessage), j.stopReason);
const atCap = masu({ bondXp:total(30) });
const k = build({ masu:atCap, gold:5e7, ownedItems:psy, mode:'diamonds', amount:breakCost(30) - 1, autoBreakthrough:true });
check('指定額だけが限界突破に届かないときは、指定した額の話として書く', !k.ok && k.stopReason === 'amount' && /指定した/.test(k.reason), JSON.stringify([k.stopReason, k.reason]));
const l = build({ masu:atCap, gold:breakCost(30) - 1, ownedItems:psy, mode:'diamonds', amount:breakCost(30) - 1, autoBreakthrough:true });
check('所持そのものが限界突破に届かないときは「足りない」', l.stopReason === 'funds', l.stopReason);
check('入力が空・0のあいだ、お布施後の所持は今の所持のまま', build({ masu:masu(), gold:12345, ownedItems:{}, mode:'diamonds', amount:0 }).nextGold === 12345);
// 転生の内訳(固有技のLvと、残る固有技ポイント)が、まとめて転生した結果と同じ
for (const [lv, n] of [[0, 1], [0, 2], [7, 3], [8, 2]]) {
  const m = masu({ bondXp:total(400), levelCap:400, rebirthCount:35, uniqueSkillLevels:{ own:lv }, uniqueSkillPoints:0 });
  const r = batch({ masu:m, skillKey:'own', gold:1e12, lockedIds:[], count:n }), g2 = gain(lv, n);
  check(`固有技 Lv.${lv} を ${n}回: 画面の内訳と結果が同じ`, r.ok && r.count === n && (r.nextMasu.uniqueSkillLevels.own || 0) === g2.level && r.nextMasu.uniqueSkillPoints === g2.kept, JSON.stringify([r.count, r.nextMasu && r.nextMasu.uniqueSkillLevels, r.nextMasu && r.nextMasu.uniqueSkillPoints, g2]));
}
process.exit(fail ? 1 : 0);
