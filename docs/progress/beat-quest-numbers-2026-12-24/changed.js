// 初めの設計(role-sim.js の W・balance-table.js)から、測り直して変えた数だけ(r1223-404・405・大剣は903)。beat-quest-arm-check.js が、本体の表と照らす
module.exports = { W: { claw: { p: 25 }, greatsword: { p: 30, g: 42, k: 3 }, scythe: { p: 27 } }, rarity: { N: 0, U: 0.04, R: 0.08, L: 0.14 }, own: { ownPower: 0.6, ownLift: 0.1 }, shell: 0.75, tier: 0.04 }; // tier … 装備ランク1つの伸び。前からの決め(+3〜5%・r1215-010)に合わせた(12/27)
