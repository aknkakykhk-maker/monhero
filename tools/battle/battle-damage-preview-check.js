const fs = require('fs');
const assert = require('assert');
const source = fs.readFileSync('monster-hero/src/game-system.jsx', 'utf8');

assert(source.includes('const getAttackPredictedDmg = useCallback'), '攻撃1枚の共通予測関数が必要');
// 予測と実処理はヒット列の共通の正本 buildAttackHits を使う(分岐は ATTACK_COMBO_RULES にまとまっている)
assert(source.includes('const buildAttackHits = ({') && (source.match(/buildAttackHits\(\{/g)||[]).length >= 2, '定義と、実処理・予測の2か所の呼び出しがある');
// 2026-09-22: ザンの連撃だけ「特性の持ち主(traitOwnerId)」で決まる。タクティクスでは供モンでも出る
// (エイキ・パンドラ・剣士モッチーは勇者モン限定のまま。tactics-enemy-actions-check.js が見張る)
assert(source.includes("if (traitOwnerId === 'Zan' && attackerId === 'Zan') combo(ATTACK_COMBO_RULES.zanHero + comboDmgBonus);"), 'ザン勇者特性の連撃');
assert(source.includes("if (isUniqueOf('Zan')) combo(ATTACK_COMBO_RULES.zanUnique + comboDmgBonus);"), '連斬の連撃');
assert(source.includes("if (heroId === 'Eiki' && attackerId === 'Eiki') {"), 'エイキ勇者特性の連撃');
assert(source.includes("if (isUniqueOf('Eiki')) for (const rate of ATTACK_COMBO_RULES.eikiUnique) combo(rate + comboDmgBonus);"), 'エイキ固有技の連撃');
assert(source.includes("const pandoraSplitNormal = heroId === 'Pandora' && attackerId === 'Pandora' && ['atk', 'range_atk'].includes(card.type);"), 'パンドラ勇者の通常攻撃分割');
assert(source.includes("const kenshiSplitNormal = kenshiHero && ['atk', 'range_atk'].includes(card.type);"), '剣士モッチー勇者の通常攻撃分割');
// 通常攻撃を「分割前ダメージの50%」から始める種は今後も増えるので、条件のidを並べて持たない。
// 見たいのは「その条件のときだけ Math.floor(d * 0.5) から始まるか」と「両方の種が条件に居るか」
{
  // mainBase という名前は別の用途(合体元のベースモン)でも使われているので、
  // 「分割前ダメージの半分」を作っている代入式だけを、セミコロンまで丸ごと取り出す
  // (条件が増えて複数行になっても拾えるようにしてある)
  const mainBaseExpr = (source.match(/const mainBase = (?:(?!;)[\s\S])*?Math\.floor\(d \* 0\.5\)(?:(?!;)[\s\S])*?;/) || [''])[0];
  assert(mainBaseExpr.includes('pandoraSplitNormal') && mainBaseExpr.includes('kenshiSplitNormal') && mainBaseExpr.includes(': d;'),
    `通常攻撃を分割する勇者特性(禁忌解錠・二刀流)の1ヒット目を、分割前ダメージの50%にする（実装: ${mainBaseExpr || '見つからない'}）`);
  // 禁忌解錠は公開済みの挙動そのまま(両方 floor)。二刀流は「合計は元のまま」が仕様なので、
  // 奇数の余り1をメインへ寄せる。どちらの丸めなのかを取り違えると1ダメージ変わる
  assert(/pandoraSplitNormal \? Math\.floor\(d \* 0\.5\)/.test(mainBaseExpr),
    'パンドラの分割は従来どおり両方切り捨てのまま');
  assert(/kenshiSplitNormal \? d - Math\.floor\(d \* 0\.5\)/.test(mainBaseExpr),
    '剣士モッチーの分割は、奇数のときの余りをメインへ寄せて合計を保つ');
}
assert(source.includes("if (pandoraSplitNormal) combo(ATTACK_COMBO_RULES.pandoraSplitNormal + comboDmgBonus, '連撃', true);") && source.includes('pandoraSplitNormal: 0.5,'), 'パンドラ通常攻撃の連撃を分割前ダメージ基準で積む');
assert(source.includes('if (kenshiSplitNormal) combo(ATTACK_COMBO_RULES.kenshiSplitNormal + comboDmgBonus);') && source.includes('kenshiSplitNormal: 0.5,'), '剣士モッチー通常攻撃の連撃を分割前ダメージ基準で積む');
// ★swordSkill はタクティクスのEX「ソード・コンバージョン」(片手盾)だけが false、hitRepeat は二刀流だけが 2 にする。既存5モードは渡さないので常に true / 1
assert(source.includes("if (swordSkill && isUniqueOf('KenshiMocchi')) for (const rate of ATTACK_COMBO_RULES.kenshiUnique) combo(rate + comboDmgBonus);")
  && source.includes('kenshiExtraCombos = 0, comboFinalMultiplier = 1, swordSkill = true, hitRepeat = 1, exCombos = null'), 'ソードスキルの連撃'); // 引数の並びの最後は固定しない(critDmgMult などが後ろへ足される)
// ★exCombos はタクティクスのEX「スイーツパラダイス」と、運命のコイン・運命の輪で積んだ「この子の連撃+10%」が渡す。
//   予測と実処理(3か所)の両方へ同じ値を渡す(2026-10-05 運命の連撃を withFateCombo で並べるようになった)
//   2026-10-12: クロミーの黒音符の連撃(withBlackNoteCombo)も3か所そろえて渡す。あつの挑発だけ抜けていたので、黒音符まで含めて数える
// 2026-10-27 からキュービ・オリヒメの連撃(九尾四相・狐火・星合)が楔の連撃と同じ並び [...kusabiCombosAt(...), ...] に入る(3か所とも)
assert((source.match(/exCombos:withBlackNoteCombo\(withFateCombo\(tacticsExCombosAt\(slotIdx(,halved,card|,true)?\),(getPermaBuff|livePermaBuff)\('fateStacks',null\),slotIdx\),blackNoteEffectAt\(slotIdx,(mon|activeMon|stunMon)\?\.id\)\.combo(,kusabiCombosAt\(slotIdx,(mon|activeMon|stunMon)\?\.id,card\)|,\[\.\.\.kusabiCombosAt\(slotIdx,(mon|activeMon|stunMon)\?\.id,card\)(,[^\]\n]*)?\])?\)/g) || []).length === 3, 'スイーツパラダイス・運命・黒音符の連撃を予測と実処理(あつの挑発も)の両方へ渡す');
// 永久追加連撃の本数は永続バフから読む。予測(getAttackPredictedDmg)にも同じ本数を渡していないと
// 「予測より実際が多い」になるので、buildAttackHits を呼ぶ3か所すべてで渡していることを見る
assert((source.match(/kenshiExtraCombos:getPermaBuff\('kenshiExtraCombo'\)/g) || []).length === 3,
  '剣士モッチーの永久追加連撃の本数を、予測と実処理の両方へ渡す');
// 2026-12-18 #10179 フロリエル(クリスマス特別編)も同じ贖罪の追撃を持つ
assert(source.includes("if (!(card.type === 'unique' && (card.monId === 'Ark' || card.monId === 'Iblis' || card.monId === 'Floriel'))) return 0;")
  && source.includes('const base = Math.floor(mainDmg * ATTACK_COMBO_RULES.atonement);')
  && source.includes('attackAtonementDmg(card, hits[0].dmg, soulAttack.comboFinalMultiplier)'), '贖罪の追撃を予測する');
assert((source.match(/getAttackPredictedDmg\(/g)||[]).length >= 4, '合計と個別表示が共通予測関数を使う');
// 2026-09-20: 新モードの連撃を 0.6×3 の3ヒットにし、ガードが届くのは1ヒットぶんだけにした。
// 予告も実処理と同じ splitTacticsGuardedHit を通す。「ガードを引いてからターン軽減」の順は変わらない
// 2026-09-22: 予告は枠ごとになった(全体攻撃は丈夫さで1体ずつ変わる)。ガードも枠ごとにまとめてから
// 数え、被ダメ軽減へは狙われた枠を渡す(アーク/イブリースの贖罪が「その子だけ」になったため)
assert(source.includes("guard = enemyIntent.variant === 'pierce' ? 0 : tacticsSlotGuardValue(bySlot, slotIdx);")
  && source.includes("guard = enemyIntent.variant === 'pierce' ? 0 : guardValueOf(flat, mult, slotIdx);")
  && source.includes('const hit = resolveTacticsGuardedHit(raw, hits, guard, guardHits);')
  && source.includes('const reduced = applyTurnDamageReduction(hit.taken, slotIdx);'),
  '敵の予定ダメージへガードとターン軽減を実処理と同じ順で反映する');
// 2026-09-22: 連撃は1発ずつに加えて合計も出す(合計がどこにも出ず「結局いくつ食らうか」が読めなかった)。
// ★同じ日に予告を敵の絵の右下の札へ移したので、吹き出し1本に詰める書き方(plannedBubbleText)はやめ、
//   合計を大きい字・1発ずつの内訳をその下の小さい字に分けた(札の幅100pxでは1行に入らない)
assert(source.includes("const plannedTotalText=plannedHit.raw>plannedDmg?battleFit(f=>`${f(plannedHit.raw)}→${f(plannedDmg)}`,92,13).t:battleFit(f=>f(plannedDmg),92,13).t;")
  && source.includes('>{plannedTotalText}</div>')
  && source.includes('>{plannedText}</div>'), '敵予告は軽減後の予定値を表示する');

const pandoraPredictedDmg=(baseDmg,comboDmgBonus=0)=>
  Math.floor(baseDmg*0.5)+Math.floor(baseDmg*(0.5+comboDmgBonus));
assert.strictEqual(pandoraPredictedDmg(1000),1000, 'パンドラ通常攻撃は500 + 500になる');
assert.strictEqual(pandoraPredictedDmg(1000,0.03),1030, '連撃ダメージ+3%時は500 + 530になる');

// 確定追加ヒットを持つ全モンスター系統の代表値。ランダム会心は予測対象外。
const extraHit=(baseDmg,rate)=>Math.floor(baseDmg*rate);
const deterministicPreview=({kind,baseDmg=1000,combo=0})=>{
  let total=baseDmg;
  if(kind==='zanHero') total+=extraHit(baseDmg,0.3+combo);
  if(kind==='zanUnique') total+=extraHit(baseDmg,0.2+combo);
  if(kind==='eikiHeroNormal') total+=extraHit(baseDmg,0.1+combo)*2;
  if(kind==='eikiHeroUnique') total+=extraHit(baseDmg,0.1+combo)*2+extraHit(baseDmg,0.3+combo)+extraHit(baseDmg,0.15+combo)*2;
  if(kind==='eikiInheritedUnique') total+=extraHit(baseDmg,0.15+combo)*2;
  if(kind==='pandoraUnique') total+=extraHit(baseDmg,1+combo);
  // 剣士モッチー: 通常攻撃はメインが50%になり、そのぶん50%の連撃が付く(合計は元のまま)。
  // 自身の固有技はメイン100%＋10%×3(二刀流)＋20%×2(ソードスキル)。extra は永久追加連撃の本数
  if(kind==='kenshiHeroNormal') total=(baseDmg-Math.floor(baseDmg*0.5))+extraHit(baseDmg,0.5+combo);
  if(kind==='kenshiHeroUnique') total+=extraHit(baseDmg,0.1+combo)*3+extraHit(baseDmg,0.2+combo)*2;
  if(kind==='kenshiInheritedUnique') total+=extraHit(baseDmg,0.2+combo)*2;
  if(kind==='atonement') total+=Math.floor(baseDmg*0.2);
  if(kind==='globalCombo') total+=extraHit(baseDmg,combo);
  return total;
};
assert.strictEqual(deterministicPreview({kind:'zanHero'}),1300, 'ザン勇者の予測はメイン+30%');
assert.strictEqual(deterministicPreview({kind:'zanUnique'}),1200, 'ザン固有技の予測はメイン+20%');
assert.strictEqual(deterministicPreview({kind:'eikiHeroNormal'}),1200, 'エイキ通常技の予測はメイン+10%×2');
assert.strictEqual(deterministicPreview({kind:'eikiHeroUnique'}),1800, 'エイキ自身の固有技予測はメイン+10%×2+30%+15%×2');
assert.strictEqual(deterministicPreview({kind:'eikiInheritedUnique'}),1300, '継承したエイキ固有技の予測はメイン+15%×2');
assert.strictEqual(deterministicPreview({kind:'pandoraUnique'}),2000, 'パンドラ固有技の予測はメイン+100%');
assert.strictEqual(deterministicPreview({kind:'kenshiHeroNormal'}),1000, '剣士モッチー通常攻撃の予測は500+500(合計は元のまま)');
assert.strictEqual(deterministicPreview({kind:'kenshiHeroUnique'}),1700, '剣士モッチー自身の固有技予測はメイン+10%×3+20%×2');
assert.strictEqual(deterministicPreview({kind:'kenshiInheritedUnique'}),1400, '継承した剣士モッチー固有技の予測はメイン+20%×2');
assert.strictEqual(deterministicPreview({kind:'kenshiHeroNormal',combo:0.03}),1030, '連撃強化は二刀流の後半へも加算する(500+530)');
assert.strictEqual(deterministicPreview({kind:'kenshiHeroNormal',baseDmg:1001}),1001, '二刀流は基準ダメージが奇数でも合計が減らない(501+500)');
assert.strictEqual(deterministicPreview({kind:'atonement'}),1200, 'アーク/イブリース固有技の予測はメイン+20%');
assert.strictEqual(deterministicPreview({kind:'globalCombo',combo:0.07}),1070, 'きき全体連撃の予測はメイン+全体連撃率');
assert.strictEqual(deterministicPreview({kind:'eikiHeroUnique',combo:0.03}),1949, '連撃強化はエイキの5連撃すべてへ加算する（各ヒット切り捨て）');

// ==========================================================================
// おりょう・ゴーレム・モッチー/ミタラシ・ききは「使ったターンからすぐ効く」設計だが、
// カード選択中の予測(合計DMG)は以前この4枚の同ターン即時ぶんを一切見ていなかった。
// 実行(processTurn)は先に使ったバフカードの効果を後続の攻撃へ正しく乗せるのに、
// 予測はカードを選ぶたびその場のpermaBuffsしか読まないため、
// 「バフカードを攻撃カードより先に使ったときだけ、実行後の数字が予測より増える」不具合があった。
//
// これを直した localBoostFromCard / previewLocalBoosts が、実処理(processTurn)と
// 同じ並び順・同じ半減規則で値を作れているかを、実際に式を書き写して検算する。
// ==========================================================================

assert(source.includes('const localBoostFromCard = (card) => {'), '同ターン即時ボーナスの共通定義が必要');
assert(source.includes('const previewLocalBoosts = (excludeIdx=null) => {'), 'カード選択中のプレビュー用スキャンが必要');

// DRIFT GUARD: 下のモデルが書き写している式が実コードに残っているか先に確かめる。
// 効果量を調整したときは、このファイルの期待値も一緒に直すこと。
assert(source.includes("if (card.subType==='atk_buff') return { oryo: card.baseValue };"),
  'おりょうの力の値の出どころが変わっている。モデル側も直すこと');
assert(source.includes("if (card.type==='unique' && card.monId==='Golem') return { oryo: 0.075 };"),
  'ゴーレムの与ダメージ増加(0.075)が変わっている。モデル側も直すこと');
// 目印に「||で並んだidの一覧」を書かない。同じ効果を共有する新しいモンスターを1体足すだけで
// 一致しなくなり、値が変わっていなくてもここで落ちる(実際に剣士モッチーを足したとき落ちた)。
// 見たいのは「モッチー系の敵被ダメ増加が 0.1 のままか」だけなので、idの並びは飲み込む
assert(/if \(card\.type==='unique' && \(card\.monId==='Mocchi'[^)\n]*\)\) return \{ dmgMod: 0\.1 \};/.test(source),
  'モッチー系の敵被ダメ増加(0.1)が変わっている。モデル側も直すこと');
// モデル側が実装と同じ顔ぶれを見ているか(片方だけ増えていないか)も突き合わせる
{
  const ids = (source.match(/if \(card\.type==='unique' && \(card\.monId==='Mocchi'[^)\n]*\)\) return \{ dmgMod: 0\.1 \};/) || [''])[0]
    .match(/monId==='([A-Za-z]+)'/g) || [];
  const modelIds = (fs.readFileSync(__filename, 'utf8')
    .match(/if \(card\.type==='unique' && \(card\.monId==='Mocchi'[^)\n]*\)\) return \{ dmgMod: 0\.1 \}; \/\/ ← モデル/) || [''])[0]
    .match(/monId==='([A-Za-z]+)'/g) || [];
  assert(ids.length > 0 && ids.join(',') === modelIds.join(','),
    `モッチー系の敵被ダメ増加を持つモンスターが実装とモデルでずれている（実装: ${ids.join(',')} / モデル: ${modelIds.join(',')}）`);
}
assert(/return \{ combo: 0\.03\+level\*0\.02 \};/.test(source),
  'ききの応援の全体連撃(0.03+Lv*0.02)が変わっている。モデル側も直すこと');

// processTurn側が数字を直接持たず、共通定義(localBoostFromCard)を参照していること。
// ここが切れると、2つの値がバラバラに調整されて再びずれる
assert(source.includes("const boost=localBoostFromCard(card).oryo*effMul; addPermaBuff('atkPct',boost); localOryoAdd+=boost;"),
  'おりょうの力がlocalBoostFromCardを参照していない');
assert(source.includes("const comboAdd=localBoostFromCard(card).combo*effMul;"),
  'ききの応援がlocalBoostFromCardを参照していない');
assert(source.includes("const boost=localBoostFromCard(card).dmgMod*effMul; addWaveBuff('enemyTakenDmgBonus',boost); localDmgModAdd+=boost;"),
  'モッチー/ミタラシの固有技がlocalBoostFromCardを参照していない');
assert(source.includes("const boost=localBoostFromCard(card).oryo*effMul; addPermaBuff('atkPct',boost); localOryoAdd+=boost; addPopup('闘志UP!'"),
  'ゴーレムの固有技がlocalBoostFromCardを参照していない');

// 4箇所すべてのプレビューが、もうgetDmg(...,0,0,...)を固定で渡していないこと
// (直っていない箇所が1つでも残っていると、そこだけ古いズレが再発する)
const zeroZeroCalls = (source.match(/getDmg\([^)]*,0,0,/g) || []).length;
assert.strictEqual(zeroZeroCalls, 0,
  `getDmg へ additionalOryo/additionalDmgMod を 0,0 で固定している箇所が${zeroZeroCalls}件残っている`);

// ==========================================================================
// 実際に式を書き写して、実行(processTurn)と予測(previewLocalBoosts)が
// 同じ並び順で同じ結果を出すことを検算する
// ==========================================================================
const cardEffectMultiplier = (card, halved, breederEffMul=1) =>
  card.isBreeder ? breederEffMul : (halved ? 0.5 : 1);

const localBoostFromCard = (card) => {
  if (card.subType==='atk_buff') return { oryo: 0.1 }; // おりょうの力Lv0相当
  if (card.subType==='buff_kiki') return { combo: 0.03 }; // ききの応援Lv0相当
  if (card.type==='unique' && card.monId==='Golem') return { oryo: 0.075 };
  if (card.type==='unique' && (card.monId==='Mocchi'||card.monId==='Mitarashi')) return { dmgMod: 0.1 }; // ← モデル
  return null;
};

// 固有技は「効果を足してから、その同じカードで攻撃する」。processTurnの
//   if(card.type==='unique'){ …localOryoAdd+=boost… } の直後に getDmg(...,localOryoAdd,...)
// という並びがそのまま自分への適用になっている。おりょう・ききのバフカードは自分では
// 攻撃しないので、この違いはダメージに出ない。
const appliesToSelf = (card) => card.type==='unique';

// processTurnと同じ「並び順どおりに1回だけ回す」実行モデル。
// 攻撃カードの最終ダメージは baseAtk*(1+dmgModがそのターン加算されたぶん)*(1+oryoがそのターン加算されたぶん) とし、
// comboは別ヒットとして加算する簡略モデル(本物と同じ4値の受け渡し方だけを見る)
const runProcessTurnOrder = (orderedCards, baseAtk=100) => {
  let oryo=0, dmgMod=0, combo=0, penaltyCnt=0, totalDmg=0;
  const perCardDmg=[];
  for (const card of orderedCards) {
    const isPenalty=!card.isBreeder;
    const halved=isPenalty&&penaltyCnt>0;
    const effMul=cardEffectMultiplier(card,halved);
    const boost=localBoostFromCard(card);
    // 固有技は自分の効果を先に乗せる
    if (boost&&appliesToSelf(card)) { oryo+=(boost.oryo||0)*effMul; dmgMod+=(boost.dmgMod||0)*effMul; combo+=(boost.combo||0)*effMul; }
    if (card.isAttack) {
      const dmg=Math.floor(baseAtk*(1+oryo)*(1+dmgMod));
      const comboHit=Math.floor(dmg*combo);
      totalDmg+=dmg+comboHit;
      perCardDmg.push(dmg+comboHit);
    }
    if (boost&&!appliesToSelf(card)) { oryo+=(boost.oryo||0)*effMul; dmgMod+=(boost.dmgMod||0)*effMul; combo+=(boost.combo||0)*effMul; }
    if (isPenalty) penaltyCnt++;
  }
  return { totalDmg, perCardDmg };
};

// previewLocalBoosts + boostsForCardDamage と同じ「そのカードのダメージを出すときの値」を作るスキャン。
// 固有技は自分のぶんを含める(含めないと、実行した瞬間だけダメージが増える)
const runPreviewOrder = (orderedCards, baseAtk=100) => {
  let oryo=0, dmgMod=0, combo=0, penaltyCnt=0, totalDmg=0;
  const perCardDmg=[];
  for (const card of orderedCards) {
    const isPenalty=!card.isBreeder;
    const halved=isPenalty&&penaltyCnt>0;
    const effMul=cardEffectMultiplier(card,halved);
    const boost=localBoostFromCard(card);
    const own=(boost&&appliesToSelf(card))?boost:null;
    if (card.isAttack) {
      // その時点までの累計に、自分に乗るぶん(固有技)を足した値で予測する
      const useOryo=oryo+(own?(own.oryo||0)*effMul:0);
      const useDmgMod=dmgMod+(own?(own.dmgMod||0)*effMul:0);
      const useCombo=combo+(own?(own.combo||0)*effMul:0);
      const dmg=Math.floor(baseAtk*(1+useOryo)*(1+useDmgMod));
      const comboHit=Math.floor(dmg*useCombo);
      totalDmg+=dmg+comboHit;
      perCardDmg.push(dmg+comboHit);
    }
    if (boost) { oryo+=(boost.oryo||0)*effMul; dmgMod+=(boost.dmgMod||0)*effMul; combo+=(boost.combo||0)*effMul; }
    if (isPenalty) penaltyCnt++;
  }
  return { totalDmg, perCardDmg };
};

const golem = { type:'unique', monId:'Golem', isBreeder:false, isAttack:true };
const mocchi = { type:'unique', monId:'Mocchi', isBreeder:false, isAttack:true };
const kiki = { subType:'buff_kiki', isBreeder:true, isAttack:false };
const oryo = { subType:'atk_buff', isBreeder:true, isAttack:false };
const attack = { type:'atk', isBreeder:false, isAttack:true };

// ケース1: バフカードを攻撃より先に使う → 修正前は予測が実行結果より少なかった
for (const [label, order] of [
  ['ゴーレム→攻撃', [golem, attack]],
  ['きき→攻撃', [kiki, attack]],
  ['モッチー→攻撃', [mocchi, attack]],
  ['おりょう→攻撃', [oryo, attack]],
  ['きき→ゴーレム→攻撃', [kiki, golem, attack]],
]) {
  const actual=runProcessTurnOrder(order);
  const predicted=runPreviewOrder(order);
  assert.deepStrictEqual(predicted, actual,
    `${label}: 予測と実行がずれている(予測=${JSON.stringify(predicted)} / 実行=${JSON.stringify(actual)})`);
}

// ケース2: バフカードを攻撃より後に使う → その回の攻撃には乗らない(予測・実行とも変化なし)
for (const [label, order] of [
  ['攻撃→ゴーレム', [attack, golem]],
  ['攻撃→きき', [attack, kiki]],
]) {
  const actual=runProcessTurnOrder(order);
  const predicted=runPreviewOrder(order);
  assert.deepStrictEqual(predicted, actual, `${label}: 予測と実行がずれている`);
  assert.strictEqual(actual.perCardDmg[0], 100, `${label}: 先に使った攻撃にバフが乗ってしまっている`);
}

// ケース3: 固有技は自分の効果を自分にも乗せる。
// 予測がここを含めないと「カードを選んでいるときは低く、実行した瞬間に増える」ことになる
// (実際の報告: ゴーレムの攻撃アップぶん +7.5% / モッチー・ミタラシ +10%)
for (const [label, card, expected] of [
  ['ゴーレム1枚', golem, Math.floor(100*1.075)],
  ['モッチー1枚', mocchi, Math.floor(100*1.1)],
]) {
  const actual=runProcessTurnOrder([card]);
  const predicted=runPreviewOrder([card]);
  assert.deepStrictEqual(predicted, actual, `${label}: 予測と実行がずれている`);
  assert.strictEqual(actual.perCardDmg[0], expected,
    `${label}: 固有技が自分の効果を自分に乗せていない(実行=${actual.perCardDmg[0]} / 期待=${expected})`);
}

// ケース4: 2枚目以降の半減もバフの量に正しく反映されること(ゴーレムが2枚目なら半分の効果)
{
  const filler = { type:'atk', isBreeder:false, isAttack:false }; // 攻撃はしないがpenaltyCntだけ進める枠
  const order=[filler, golem, attack];
  const actual=runProcessTurnOrder(order);
  const predicted=runPreviewOrder(order);
  assert.deepStrictEqual(predicted, actual, '2枚目以降半減時: 予測と実行がずれている');
  // filler(1枚目、非ブリーダー) → 何もしない。golem(2枚目、非ブリーダーなので半減) →
  // oryo += 0.075*0.5 = 0.0375。固有技は自分にも乗るので golem 自身も 1.0375 倍(perCardDmg[0])、
  // attack(3枚目、golemの後)も同じぶんを受け取る(perCardDmg[1])
  assert.strictEqual(actual.perCardDmg[0], Math.floor(100*1.0375), '2枚目以降半減時: ゴーレム自身に半減後の効果が乗っていない');
  assert.strictEqual(actual.perCardDmg[1], Math.floor(100*1.0375), '2枚目以降半減時: ゴーレムの効果が半分になっていない');
}

// ケース5: 保留中(タップしただけでまだ置いていない)のカードも、置いたときの値で予測する。
// 保留カードは積み上げにも枚数にも数えないが、自分に乗る効果だけは含める(forPending)
{
  const order=[kiki, golem];           // ききを選んだ状態で、ゴーレムを保留にしている想定
  const actual=runProcessTurnOrder(order);
  const predicted=runPreviewOrder(order);
  assert.deepStrictEqual(predicted, actual, '保留カード: 予測と実行がずれている');
  // きき(ブリーダー、combo+0.03) → ゴーレム(自分の+7.5%が乗り、ききの連撃も乗る)
  const base=Math.floor(100*1.075);
  assert.strictEqual(actual.perCardDmg[0], base+Math.floor(base*0.03),
    '保留カード: 手前のバフと自分の効果の両方が乗っていない');
}

// DRIFT GUARD: 上のモデルが前提にしている「固有技だけが自分に乗る」判定と、
// 予測側がそれを使っていることを実コードで確かめる
assert(source.includes("const localBoostAppliesToSelf = (card) => card?.type==='unique';"),
  '固有技だけが自分に乗る、という判定が実コードから消えている');
assert(source.includes('const boostsForCardDamage = (base, card, halved) => {'),
  'そのカードのダメージに使う補正をまとめる関数が必要');
// 距離撃のあとの距離(dist)も一緒に持つようになった(2026-11-11)。補正の入れ物は同じ関数から作る
assert(source.includes('perCard[idx]={...boostsForCardDamage({oryo,dmgMod,combo},card,halved), dist:previewAttackStartDist(card,dist)};'),
  '選択済みカードの予測が自分のぶんを含めていない');
assert(/forPending:\{\.\.\.boostsForCardDamage\(\{oryo,dmgMod,combo\},pendingCard,pendingHalved\), dist:previewAttackStartDist\(pendingCard,dist\)\}/.test(source),
  '保留カードの予測が自分のぶんを含めていない');
assert(!/getDmg\(pendingCardObj,[^)]*\.final\./.test(source),
  '保留カードの予測が forPending ではなく final を使っている(自分のぶんが抜ける)');

console.log('battle damage preview checks passed');
