#!/usr/bin/env node
// ききのアシストカードの定義。
const fs = require('fs');
const assert = require('assert');
const breederSource = fs.readFileSync('monster-hero/data/breeder.js','utf8');
const gameSource = fs.readFileSync('monster-hero/src/game-system.jsx','utf8');
assert(breederSource.includes(`kiki: ["ききの応援", "ききの本気", "ききの全力全開"]`));
assert(breederSource.includes(`id:'kiki',    baseName:"ききの応援"`));
assert(breederSource.includes(`subType:'buff_kiki'`));
assert(breederSource.includes(`evoLevel:0, guts:20`));
const starter=breederSource.match(/const STARTER_TEACHING_IDS = \[([^\n]+)\]/)[1];
assert(!starter.includes('kiki') && starter.split(',').length===6, '初期6人を維持し、ききを含めない');
assert(breederSource.includes(`id:'kiki', name:"アシストカード「きき」", type:'assist', icon:KIKI_FACE_ICON, cost:150000`));
assert(breederSource.includes(`images/breeder-icons/kiki.PNG?v=35362d7b6e3e`));
// ききのカード上限+1は、その+1ぶんをどのモンスターへ重ねて使ってもよい
// (以前はハムの連続攻撃だけが同じスロットへの複数割当を許していて、
//  ききの+1は「違うモンスターにしか使えない」状態になっていた)
// 条件は勇者特性を持つ種が増えるたびに伸びるので、行を丸ごと写さない
// (実際に剣士モッチーの二刀流を足したとき、値が何も変わっていないのに落ちた)。
// 見たいのは「kikiCardBonus>0 のときも1枚ではなく上限まで許すか」だけ
{
  // 魂格「連携」で複数行になったので、1行ではなく関数の本体ごと見る
  const slotMaxUsesAt = gameSource.indexOf('const slotMaxUses = ');
  const slotMaxUsesBody = slotMaxUsesAt < 0 ? '' : gameSource.slice(slotMaxUsesAt, gameSource.indexOf('\n  };', slotMaxUsesAt));
  assert(slotMaxUsesBody.includes('kikiCardBonus>0') && slotMaxUsesBody.includes('? baseCardLimit : 1;')
    && slotMaxUsesBody.includes('Math.min(cardLimit,'),
    `ききのカード上限+1が同じモンスターへ重ねて使えない(slotMaxUsesが古いまま): ${slotMaxUsesBody.trim() || '見つからない'}`);
}
assert((gameSource.match(/slotMaxUses\((?:targetMon|s|monster)\s*,\s*(?:slotIdx|i)\)/g)||[]).length===4,
  'カード割当のチェック箇所(ドラッグ・予測・スロット表示・AUTO)がslotMaxUsesに揃っていない');
// カードをタップしたときの説明文(getDynamicDesc)も、バランス調整後の継続ターン数と一致していること
assert(gameSource.includes("if(t.id==='kiki') return `次の${level+2}ターン 使えるカード +1枚・全体連撃 ${3+level*2}%アップ（バトル中永続・使用ごとに加算）`;"),
  'ききのカード説明(getDynamicDesc)が継続ターン数の変更に追随していない');
[
  "getPermaBuff('globalComboDmgPct')",
  "addPermaBuff('globalComboDmgPct',comboAdd)",
  "combo(globalComboRate, '全体連撃', true)",
  // 状態の表示は「全体連撃」の札(chip)で値を出す形になった
  "'全体連撃',`+${Math.round(getPermaBuff('globalComboDmgPct')*100)}%`",
  "kikiCardBonusTurns",
  'heroCardBonus + kikiCardBonus',
  "prev.length >= TEACHING_ROSTER_SIZE",
  // 予測ダメージにはスロットの番号(タクティクスの距離)が足された
  // さらに「2枚目以降か(パンドラの箱の半減)」の引数が末尾に足されたので、閉じかっこの手前までで見る
  "getAttackPredictedDmg(card,slots[slotIdx],baseDmg,b.combo,slotIdx",
].forEach(text=>assert(gameSource.includes(text),`実装結線が不足: ${text}`));
assert(gameSource.includes("globalComboRate:getPermaBuff('globalComboDmgPct')+additionalGlobalCombo") && gameSource.includes("if (globalComboRate > 0) combo(globalComboRate, '全体連撃', true);"),'共通予測に全体連撃を含める');
// ききの絵は全身なので、顔へ寄せる値を 15-face-fit.jsx の表1か所に持つ(2026-12-26 r1226-005)。
// カード・マーケット・プロフィールのどれも同じ絵の道なので、表の1行がそのまま全部に効く
const { faceFitOf } = require('../assistant/face-fit-lib').load();
const kikiFit = faceFitOf('images/breeder-icons/kiki.PNG?v=35362d7b6e3e');
assert(kikiFit && kikiFit.s >= 1.9 && kikiFit.s <= 2.5,`ききの全身の絵を顔へ寄せていない: ${JSON.stringify(kikiFit)}`);
assert(kikiFit.y + kikiFit.s * .175 >= 0,'ききの耳の先が枠の上で切れる');
assert(!/KIKI_FACE_ICON_ADJUSTMENT|ASSIST_CARD_ICON_STYLES|<AssistCardIcon/.test(gameSource),'ききの顔寄せが表の外にもある(二重に拡大する)');
assert((gameSource.match(/<img src=\{item\.icon\} alt=\{item\.name\} className=\{`[^`]*\$\{item\.type==='assist'\?'rounded-full':''\}`\}\/>/g)||[]).length===2,'マーケット一覧と拡大表示の両方で、アシストカードを丸枠で出す');
// アイコンの大きさは画面の作り替えで変わる(40 → 52 など)。カードIDを渡して専用表示を通していればよい
assert(/cardIconNode\(t\.icon,\d+,t\.id\)/.test(gameSource),'編成画面のカード一覧へ専用表示を適用する');
assert(gameSource.includes('cardIconNode(c.icon,32,c.id)'),'バトル中のカードへ専用表示を適用する');
assert(gameSource.includes('zanHero: 0.3,')&&gameSource.includes('zanUnique: 0.2,')
  &&gameSource.includes('combo(ATTACK_COMBO_RULES.zanHero + comboDmgBonus)')
  &&gameSource.includes('combo(ATTACK_COMBO_RULES.zanUnique + comboDmgBonus)'),'ザン既存補正を維持する');
assert(!/globalComboDmgPct[^\n]*comboDmgPct|comboDmgPct[^\n]*globalComboDmgPct/.test(gameSource),'ザン補正と全体連撃を混ぜない');
const actionHeaderStart=gameSource.indexOf('flex-1 min-w-0 flex flex-wrap');
const actionHeader=gameSource.slice(actionHeaderStart,gameSource.indexOf('使うカードが決まっている番は',actionHeaderStart));
['flex-1 min-w-0 flex flex-wrap','gap-y-0.5','flex items-center gap-0.5 shrink-0'].forEach(text=>
  assert(actionHeader.includes(text),`ACTION操作列を守るレイアウトが不足: ${text}`));
// ACTIONボタンは幅が 84px → 96px へ広がった。高さ44px以上・幅84px以上で縮まないことを見る
assert(/data-battle-action [\s\S]{0,120}?className=\{`min-h-\[(4[4-9]|[5-9]\d)px\] min-w-\[(8[4-9]|9\d|1\d\d)px\] shrink-0/.test(gameSource),
  'ACTION操作列を守るレイアウトが不足: ACTIONボタンの大きさ(min-h 44px・min-w 84px以上・shrink-0)');
for(const width of [320,390,430]) {
  // 右側はVIEW約40px + 統合AUTO44px + ACTION84px + gap。ACTIONを縮めず左側だけを折り返す。
  assert(width-16-(40+44+84+4)>=100,`${width}pxで左側の折り返し領域を確保できない`);
}
for(const [hero,kiki] of [[0,0],[1,0],[0,1],[1,1]]) {
  assert((hero?gameSource.includes('heroCardBonus>0'):true)&&(kiki?gameSource.includes('kikiCardBonus>0'):true),
    `勇者+${hero}・応援+${kiki}の表示条件がない`);
}
console.log('kiki assist check: OK');
