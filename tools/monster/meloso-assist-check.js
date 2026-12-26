// アシストカード「メロソ」の定義・実処理・次ターン予約の流れを確認する。
//
//   node monster/meloso-assist-check.js
//
// 【このファイルの読み方】
// 前半は game-system.jsx / breeder.js の実コードに対する照合。
// 後半は「本体と同じ式を書き写したモデル」でカード使用→敵ターン→次ターンまでを通す。
// モデルは本体の計算式が変わると意味を失うため、書き写した式が実コードに残っているかを
// 必ず先に照合する(DRIFT GUARD)。ここが落ちたらモデル側を新しい式へ直すこと。
const fs = require('fs');
const assert = require('assert');
const breeder = fs.readFileSync('monster-hero/data/breeder.js', 'utf8');
const game = fs.readFileSync('monster-hero/src/game-system.jsx', 'utf8');
const help = fs.readFileSync('monster-hero/data/help.js', 'utf8');

// ---- カード定義 ----
assert(breeder.includes(`meloso: ["メロソの解析", "メロソの予測", "メロソの最適解"]`));
assert(breeder.includes(`id:'meloso',  baseName:"メロソの解析"`));
// 強化のたびに baseValue+step を計算するため、stepが無いとNaNになる。
// メロソは回復量が変わらないカードなので step:0 を明示しておく
assert(/id:'meloso',[^\n]*step:0[,\s]/.test(breeder), 'メロソに step が無い(強化するとbaseValueがNaNになる)');
assert(breeder.includes(`icon:MELOPANMAN_ICON`) && breeder.includes(`subType:'heal_guard_meloso'`));
const starter = breeder.match(/const STARTER_TEACHING_IDS = \[([^\n]+)\]/)[1];
assert(!starter.includes('meloso') && starter.split(',').length === 6);
assert(breeder.includes(`id:'meloso', name:"アシストカード「メロソ」", type:'assist', icon:MELOPANMAN_ICON, cost:150000`));

// ---- 実処理 ----
// ガッツは共通の gainGutsByRateAll(率) で全員へ戻す形になった(タクティクスでも1体ずつ効くように)
assert(game.includes(`liveEffectiveMaxHp()*0.3*effMul`) && (game.includes(`liveEffectiveMaxGuts()*0.3*effMul`) || game.includes('const gutsVal=gainGutsByRateAll(0.3*effMul);')));

// ---- ターン中の実効最大値は「いまの値」を読む ----
// みゅあ・かどみうむ・回復カードは同じターンにライフ/ガッツの上限を上げる。
// stateから作った effectiveMaxHp はレンダー時点の値なので、進行中のターンには反映されない。
// そのまま使うと回復が古い上限で頭打ちになり、新しい上限で描かれるゲージが満タンにならない
// (「みゅあ＋メロソ(3枚)で次ターン全回復にならない」不具合)。
assert(game.includes(`const liveEffectiveMaxHp = () => applyAllyMaxHpRate(resolveEffectiveMaxStat(maxHpRef.current, livePermaBuff('muaHpPct')), allyMaxHpRateRef.current);`));
assert(game.includes(`const liveEffectiveMaxGuts = () => resolveEffectiveMaxStat(maxGutsRef.current, livePermaBuff('muaGutsPct'));`));
{
  // handleEnemyTurn の先頭から handleNextWave の手前まで(=ターン処理の本体)には、
  // stateから作った effectiveMaxHp / effectiveMaxGuts を残さない
  const turnStart = game.indexOf('const handleEnemyTurn = async (lastActionType');
  const turnEnd = game.indexOf('const handleNextWave = async ()');
  assert(turnStart > 0 && turnEnd > turnStart);
  const turnCode = game.slice(turnStart, turnEnd);
  const staleHp = /(?<!live)effectiveMaxHp(?!\s*:)/.exec(turnCode);
  const staleGuts = /(?<!live)effectiveMaxGuts(?!\s*:)/.exec(turnCode);
  assert(!staleHp, `ターン処理でレンダー時点の effectiveMaxHp を使っている: ${staleHp && turnCode.slice(Math.max(0,staleHp.index-60), staleHp.index+60)}`);
  assert(!staleGuts, `ターン処理でレンダー時点の effectiveMaxGuts を使っている: ${staleGuts && turnCode.slice(Math.max(0,staleGuts.index-60), staleGuts.index+60)}`);
}
// permaBuffs の書き込みは writePermaBuffs に集約し、refとstateがずれないようにする
{
  const rawPermaCalls = (game.match(/setPermaBuffs\(/g) || []).length;
  assert.strictEqual(rawPermaCalls, 1,
    `setPermaBuffs を直接呼んでいる箇所が${rawPermaCalls}件ある(writePermaBuffs の中だけにすること)`);
}
assert(game.includes(`currentTurnGuardFlat+=GUARD_EVOLUTION[guardLevel].flat*effMul`));
assert(game.includes(`level>=1 && usedCards.length>=2`) && game.includes(`multiplyNextTakenMult(1-0.5*effMul)`));
// Lv2以降、メロソ1枚だけ(合計1枚)使った場合にも次ターン被ダメ25%減を予約する
assert(game.includes(`level>=1 && usedCards.length===1`) && game.includes(`multiplyNextTakenMult(1-0.25*effMul)`),
  'メロソ1枚使用時の被ダメ25%減予約が無い');
assert(game.includes(`level>=2 && usedCards.length>=3`) && game.includes(`setNextTurnBuff('melosoFullRecoveryMult',effMul)`));
// カードをタップしたときの説明文(getDynamicDesc)も、1枚使用時の恩恵に追随していること
assert(game.includes(`'ライフ・ガッツ30%回復・現在ガード・1枚使用で次ターン被ダメージ25%減・合計2枚以上で50%減'`),
  'メロソLv2の説明文(getDynamicDesc)が1枚使用時の恩恵に追随していない');
assert(game.includes(`'ライフ・ガッツ30%回復・現在ガード・1枚使用で次ターン被ダメージ25%減・合計2枚で50%減・合計3枚以上で50%減+次ターン開始時ライフ・ガッツ全回復'`),
  'メロソLv3の説明文(getDynamicDesc)が1枚使用時の恩恵に追随していない');
assert(game.includes(`card?.subType === 'heal_guard_meloso'`) && game.includes(`cardEffectMultiplier(card,halved)`));
assert(game.includes(`getTurnBuff('takenDamageMult',1.0)`) && game.includes(`getNextTurnBuff('melosoFullRecoveryMult',0)`));
assert(game.includes(`prev.length >= TEACHING_ROSTER_SIZE`));
// ガッツは消費を先に反映してから回復する(ゲージが上がってから下がる見え方にしない)
// 消費は cardCost へ切り出し、タクティクスでは1体ずつ払う分岐が足された。どちらの書き方でも消費の位置を取る
const gutsCostAt = Math.max(game.indexOf(`setGuts(p=>Math.max(0,p-getCardGuts(card,slotIdx)));`), game.indexOf('else setGuts(p=>Math.max(0,p-cardCost));'));
const melosoAt = game.indexOf(`if (card.id==='meloso')`);
assert(gutsCostAt > 0 && melosoAt > gutsCostAt, 'ガッツの消費より先にメロソの回復が走っている');
// 回復後のライフはローカル値で持ち回り、敵ターンへ引数で渡す(古いstateを読ませない)
assert(game.includes(`hpBeforeEnemyAttack=Math.min(liveEffectiveMaxHp(),hpBeforeEnemyAttack+cardHeal)`));
assert(/await handleEnemyTurn\([^)]*hpBeforeEnemyAttack[,)]/.test(game));

// ---- 次ターン予約の消費は「更新関数の外」で1回だけ行う ----
// Reactの更新関数はレンダーが中断・再実行されるともう一度呼ばれることがある。
// そこで回復すると二重に適用され、EXTREMEのLv3が50%回復のはずが100%回復になる。
assert(!/setNextTurnBuffs\(\s*[A-Za-z_$][\w$]*\s*=>/.test(game),
  'setNextTurnBuffs の更新関数の中で副作用を行っている(回復が二重に適用されうる)');
// 2026-10-06(0194a35ed)に時を止める EX のときは予約を読まない形(timeStopSlot==null?…:{})になった。ref から読む点は同じ
assert(/const pendingNextTurnBuffs = [^;\n]*nextTurnBuffsRef\.current/.test(game),
  '次ターン予約はrefから読むこと');
assert(game.includes(`writeNextTurnBuffs({});`), '消費後はrefとstateの両方を空にすること');
// stateとrefがずれないよう、書き込みは必ずwriteNextTurnBuffsを通す
const rawSetCalls = (game.match(/setNextTurnBuffs\(/g) || []).length;
assert.strictEqual(rawSetCalls, 1,
  `setNextTurnBuffs を直接呼んでいる箇所が${rawSetCalls}件ある(writeNextTurnBuffs の中だけにすること)`);

// ---- ヘルプ ----
// 数えているのは「使った枚数」であって成立判定ではない。実装と文言を食い違わせない
assert(help.includes('そのターンに使ったカードの合計枚数(1枚・2枚・3枚以上)に応じて次ターン効果を予約します'));
assert(!help.includes('実際に使用成立したカードが合計2枚・3枚'));
// 予約の吹き出しと状態の札の数字は、実際に効く量(EXTREMEでは半分)から作る。決め打ちの「50%減」「25%減」「全回復」に戻さない(2026-12-26)
assert(!/addPopup\('次ターン被ダメ(50|25)%減 予約!'/.test(game), '軽減の予約の吹き出しが、倍率を見ない決め打ちに戻っている');
assert(game.includes("addPopup(effMul>=1?'次ターンライフ・ガッツ全回復 予約!'"), '回復の予約の吹き出しが、倍率を見ていない');
assert(game.includes("heal>=1?'次ターン全回復':'次ターン回復'"), '状態の札「次ターン全回復」が、倍率を見ていない');
// メロソ1枚だけでも次ターン被ダメ25%減が予約されることを明記する
assert(help.includes('メロソだけ(合計1枚)使った場合でも次の1ターン被ダメージ25%減を予約し'));
// EXTREMEでは被ダメージ軽減も半分(1枚=12.5%減・2枚以上=25%減)になることを明記する
assert(help.includes('1枚使用時は25%減ではなく12.5%減、2枚以上使用時は50%減ではなく25%減'));
// 予約したターンにWAVEが終わると効果が消えることを明記する
assert(help.includes('次のWAVEへ持ち越されません'));

// ================= 本体と同じ式を書き写したモデル =================
// DRIFT GUARD: 下のモデルが写している式が実コードに残っているか先に確かめる。
// 丈夫さのバランス調整で式が変わると、モデルだけ古いまま通り続けてしまうため。
// 丈夫さは defVal(ふだんのバトルは effectiveDef・タクティクスは狙われた子の丈夫さ)という名前へ切り出した。式は同じ
// 2026-10-05: ゴースト・スプーキーの勇者特性「トリックスタート」で積んだ丈夫さを最後に掛けるようになった。
//   積んでいなければ1倍(勇者モンがゴースト・スプーキーでなければ常に1倍)なので、ここで見るメロソの場面の式は同じ
const defValIsEffectiveDef = game.includes('resolveEffectiveMaxStat(normalizeTacticsUnit(targetUnit).def, getPermaBuff(\'defPct\')) : effectiveDef;')
  || game.includes("resolveEffectiveMaxStat(normalizeTacticsUnit(targetUnit).def, getPermaBuff('defPct')) : effectiveDef)\n      * trickStartDefMult(trickStartStacksAt(isTacticsMode(runMode) ? targetSlot : null));")
  // 2026-10-27: ソラシドのAIコピー(5人目)が受けるときだけ、コピー自身の丈夫さ(targetDef)を渡せるようになった。渡さなければ式は同じ
  || game.includes("resolveEffectiveMaxStat(Number.isFinite(targetDef) ? targetDef : normalizeTacticsUnit(targetUnit).def, getPermaBuff('defPct')) : effectiveDef)\n      * trickStartDefMult(trickStartStacksAt(isTacticsMode(runMode) ? targetSlot : null));");
assert(game.includes(`const defenseRate = Math.min(0.5,effectiveDef*0.00015);`)
  || (defValIsEffectiveDef && game.includes(`const defenseRate = Math.min(0.5,defVal*0.00015);`)),
  '丈夫さの割合軽減の式が変わっている。モデル側も新しい式へ直すこと');
assert(game.includes(`Math.max(30,(atkVal-effectiveDef*0.5)*(1-defenseRate))`)
  || (defValIsEffectiveDef && game.includes(`Math.max(30,(atkVal-defVal*0.5)*(1-defenseRate))`)),
  '丈夫さの固定軽減と下限の式が変わっている。モデル側も新しい式へ直すこと');
// 2026-10-05: スエゾーのEX「サイコロックオン」の敵の与ダメ倍率が氷結のあとに並んだ(効いていなければ1。既存5モードでは常に1)
assert(game.includes(`Math.max(1,Math.floor(dmgBase*Math.max(0.01,(1.0-getPermaBuff('dmgCutPct')))*iceLockEnemyDamageMult*soulDamageRemaining))`)
  || game.includes(`Math.max(1,Math.floor(dmgBase*Math.max(0.01,(1.0-getPermaBuff('dmgCutPct')))*iceLockEnemyDamageMult*tacticsExPsychoLockNow().enemyDmgMult*soulDamageRemaining))`),
  '永続軽減の適用が変わっている。モデル側も新しい式へ直すこと');
// タクティクスでは「狙われた子だけ」のぶん(tacticsSlotRate)も掛ける形になった。ふだんのバトルは bySlot を渡さないので 1.0 で今までと同じ
// ふだんのバトルでは追加の掛け算がすべて 1 のままで、今までと同じ式。タクティクスだけ「狙われた子のぶん」と、EXの被ダメ軽減(世界樹の守り・複数効果・パーティ効果)が最後に掛かる。
// 後ろへ足されるEXの掛け算の中身までは固定せず、「isTacticsMode のときだけ掛け、そうでなければ :1」の形を見る(2026-10)
// 2026-10-08 からメロディーのクッキー(7個から味方全体の被ダメ軽減)の *cookieEffectNow().takenMult が最後に付く。クッキーが無いときは 1 なので、この検査の場面は変わらない
assert(game.includes(`? Math.max(1,Math.floor(damage*getTurnBuff('takenDamageMult',1.0)))`)
  || game.includes(`? Math.max(1,Math.floor(damage*getTurnBuff('takenDamageMult',1.0)\n      *tacticsSlotRate(isTacticsMode(runMode)?turnBuffs.bySlot:null,slotIdx,'takenDamageMult',1.0)))`)
  || /\? Math\.max\(1,Math\.floor\(damage\*getTurnBuff\('takenDamageMult',1\.0\)\s*\*tacticsSlotRate\(isTacticsMode\(runMode\)\?turnBuffs\.bySlot:null,slotIdx,'takenDamageMult',1\.0\)\s*\*\(isTacticsMode\(runMode\)\?[^:]+:1\)(?:\s*\*cookieEffectNow\(\)\.takenMult)?\)\)/.test(game)
  // 2026-10-22 からきゅうこの譜面(置いた子の被ダメ軽減)の *kyukoTakenMultAt(slotIdx) がさらに外側に付く。カードが無いときは 1 なので、この検査の場面は変わらない
  // 2026-10-27 からオリヒメの天河の契りの *orihimeTakenMultAt(slotIdx) がその後ろに付く。相方がいなければ 1 なので、この検査の場面は変わらない
  || /\? Math\.max\(1,Math\.floor\(damage\*getTurnBuff\('takenDamageMult',1\.0\)\s*\*tacticsSlotRate\(isTacticsMode\(runMode\)\?turnBuffs\.bySlot:null,slotIdx,'takenDamageMult',1\.0\)\s*\*\(isTacticsMode\(runMode\)\?[^:]+:1\)\s*\*cookieEffectNow\(\)\.takenMult\)[^\n]*\n\s*\*kyukoTakenMultAt\(slotIdx\)(?:[^\n]*\n\s*\*orihimeTakenMultAt\(slotIdx\))?\)/.test(game),
  '次ターン被ダメージ軽減の適用が変わっている。モデル側も新しい式へ直すこと');
// 予測表示は1発ずつ数えるため、ガードを引いた値(hit.taken)を resolveTacticsGuardedHit で出してから軽減を掛ける形になった(順番は同じ)
assert(game.includes(`applyTurnDamageReduction(Math.max(0,rawDmg-guardValueOf(previewGuardFlat,previewGuardMult)))`)
  || (game.includes('const hit = resolveTacticsGuardedHit(raw, hits, guard, guardHits);') && game.includes('const reduced = applyTurnDamageReduction(hit.taken, slotIdx);') && game.includes('const taken = share ? share.mine : reduced;')));
// 2026-09-29: 敵の番の被ダメは applyImmediateTakenReduction(大樹の加護の「使ったターンぶん」を掛けてから applyTurnDamageReduction)を通す
assert(game.includes(`const fd=applyTurnDamageReduction(Math.abs(diff))`) || game.includes(`const fd=applyImmediateTakenReduction(Math.abs(diff))`));

// getIncomingDamageBeforeTurnReduction と同じ計算(丈夫さ→固定軽減→割合軽減→永続軽減)
const enemyDamageBeforeTurnReduction = ({ attack, defense, permanentReduction=0 }) => {
  const defenseRate = Math.min(0.5, defense*0.00015);
  const dmgBase = Math.max(30, (attack - defense*0.5) * (1 - defenseRate));
  return Math.max(1, Math.floor(dmgBase * Math.max(0.01, 1 - permanentReduction)));
};
// applyTurnDamageReduction と同じ計算
const applyTurnDamageReduction = (damage, multiplier=1) => damage>0
  ? Math.max(1,Math.floor(damage*multiplier)) : 0;

// 次ターン予約を今ターンへ引き継ぎ、Lv3回復を1回だけ適用して消費する
const startPlayerTurn = state => {
  const recovery=state.turnBuffs.melosoFullRecoveryMult||0;
  const {melosoFullRecoveryMult,...turnBuffs}=state.turnBuffs;
  return {...state,
    hp:Math.min(state.maxHp,state.hp+Math.floor(state.maxHp*recovery)),
    guts:Math.min(state.maxGuts,state.guts+Math.floor(state.maxGuts*recovery)),
    turnBuffs,
  };
};
const advanceCombatTurn = (state, { guard=0 }={}) => {
  const beforeReduction=enemyDamageBeforeTurnReduction(state);
  const damage=applyTurnDamageReduction(Math.max(0,beforeReduction-guard),state.turnBuffs.takenDamageMult||1);
  return {
    ...state,
    hp:Math.max(0,state.hp-damage),
    damage,
    turnBuffs:{...state.nextTurnBuffs},
    nextTurnBuffs:{},
  };
};
// effMul はアシストカード効果倍率(EXTREMEなら0.5、それ以外は1)
const useMeloso = (state, { level, usedCardCount, guard=0, effMul=1 }) => ({
  ...state,
  hp:Math.min(state.maxHp,state.hp+Math.floor(state.maxHp*0.3*effMul)),
  guts:Math.min(state.maxGuts,state.guts+Math.floor(state.maxGuts*0.3*effMul)),
  immediateGuard:guard,
  nextTurnBuffs:{
    ...(level>=1&&usedCardCount>=2?{takenDamageMult:1-0.5*effMul}
      :level>=1&&usedCardCount===1?{takenDamageMult:1-0.25*effMul}:{}),
    ...(level>=2&&usedCardCount>=3?{melosoFullRecoveryMult:effMul}:{}),
  },
});

const base={hp:40,guts:20,maxHp:100,maxGuts:100,attack:200,defense:100,permanentReduction:0.2,turnBuffs:{},nextTurnBuffs:{}};
// 丈夫さ100: 固定軽減50 → 150 → 割合1.5%減 → 147.75 → 永続20%減 → 118
assert.strictEqual(enemyDamageBeforeTurnReduction(base), 118);

// Lv1(予約なし): 30%回復とそのターンのガードだけ
const lv1=useMeloso(base,{level:0,usedCardCount:1,guard:25});
assert.deepStrictEqual([lv1.hp,lv1.guts,lv1.immediateGuard],[70,50,25]);
const lv1Enemy=advanceCombatTurn(lv1,{guard:lv1.immediateGuard});
assert.strictEqual(lv1Enemy.damage,93); // ガードなし118、ガード25を引いて93

// Lv2: メロソ1枚だけ(合計1枚)でも次ターン被ダメ25%減を予約する
let lv2Solo=advanceCombatTurn(useMeloso(base,{level:1,usedCardCount:1}));
assert.strictEqual(lv2Solo.damage,118); // 予約したターンの敵攻撃にはまだ適用しない
lv2Solo=advanceCombatTurn(lv2Solo);
assert.strictEqual(lv2Solo.damage,88);  // 118の25%減
lv2Solo=advanceCombatTurn(lv2Solo);
assert.strictEqual(lv2Solo.damage,118); // 消費後は元へ戻る
// Lv1(予約なし)は1枚使用でも影響を受けない
const lv1Miss=advanceCombatTurn(useMeloso(base,{level:0,usedCardCount:1}));
assert.strictEqual(lv1Miss.turnBuffs.takenDamageMult,undefined);

// Lv2: 2枚以上なら被ダメ50%減(1枚のときより強い)
let lv2=advanceCombatTurn(useMeloso(base,{level:1,usedCardCount:2}));
assert.strictEqual(lv2.damage,118); // 予約したターンの敵攻撃にはまだ適用しない
lv2=advanceCombatTurn(lv2);
assert.strictEqual(lv2.damage,59);  // 防御・永続軽減後の118を50%軽減
lv2=advanceCombatTurn(lv2);
assert.strictEqual(lv2.damage,118); // 消費後は元へ戻る
// ガードが上回れば軽減の前に0まで落ちる
const guardedLv2=advanceCombatTurn({...base,turnBuffs:{takenDamageMult:0.5}},{guard:130});
assert.strictEqual(guardedLv2.damage,0);

// Lv3: 3枚で被ダメ軽減と次ターン回復の両方が成立する
const lv3Reserved=useMeloso(base,{level:2,usedCardCount:3});
assert.strictEqual(lv3Reserved.nextTurnBuffs.takenDamageMult,0.5);
assert.strictEqual(lv3Reserved.nextTurnBuffs.melosoFullRecoveryMult,1);
let lv3=advanceCombatTurn(lv3Reserved);
lv3=startPlayerTurn(lv3);
assert.deepStrictEqual([lv3.hp,lv3.guts,lv3.turnBuffs.melosoFullRecoveryMult],[100,100,undefined]);
assert.strictEqual(lv3.turnBuffs.takenDamageMult,0.5); // 軽減はこのターン有効なまま残る
lv3=startPlayerTurn({...lv3,hp:60,guts:70});
assert.deepStrictEqual([lv3.hp,lv3.guts],[60,70]); // 全回復は1回だけ

// EXTREME(アシストカード効果倍率0.5): 回復・軽減・予約のすべてが半分になる
const ex=useMeloso({...base,hp:20,guts:20},{level:2,usedCardCount:3,guard:0,effMul:0.5});
assert.deepStrictEqual([ex.hp,ex.guts],[35,35]); // 30%ではなく15%回復
assert.strictEqual(ex.nextTurnBuffs.takenDamageMult,0.75); // 50%減ではなく25%減
assert.strictEqual(ex.nextTurnBuffs.melosoFullRecoveryMult,0.5);
let exTurn=advanceCombatTurn(ex);
assert.strictEqual(exTurn.damage,118);
const exAfter=startPlayerTurn(exTurn);
// 予約したターンの敵攻撃で118受けているので 35-118 → 0、そこへ最大値の50%が入る
assert.deepStrictEqual([exAfter.hp,exAfter.guts],[50,85]);
exTurn=advanceCombatTurn(exAfter);
assert.strictEqual(exTurn.damage,88); // 118の25%減

// EXTREME・1枚使用: 25%減ではなく12.5%減になる
const exSolo=useMeloso(base,{level:1,usedCardCount:1,effMul:0.5});
assert.strictEqual(exSolo.nextTurnBuffs.takenDamageMult,0.875);
let exSoloTurn=advanceCombatTurn(advanceCombatTurn(exSolo));
assert.strictEqual(exSoloTurn.damage,103); // 118の12.5%減(floor)

// 回復量は「不足分の割合」ではなく「最大値の割合」を現在値へ加える
// 値を melosoHeal へ切り出し、ガッツは gainGuts で足す形になった(どちらも「最大値×率を今の値へ足す」のまま)
assert(game.includes(`p+Math.floor(liveEffectiveMaxHp()*recoveryMult)`)
  || (game.includes('const melosoHeal=Math.floor(liveEffectiveMaxHp()*recoveryMult);') && game.includes('setHp(p=>Math.min(liveEffectiveMaxHp(),p+melosoHeal));')));
assert(game.includes(`p+Math.floor(liveEffectiveMaxGuts()*recoveryMult)`)
  || game.includes('gainGuts(Math.floor(liveEffectiveMaxGuts()*recoveryMult));'));
assert(!game.includes(`(liveEffectiveMaxHp()-p)*recoveryMult`) && !game.includes(`(liveEffectiveMaxGuts()-p)*recoveryMult`));
for (const [before, after] of [[20,70],[50,100],[80,100]]) {
  const r = startPlayerTurn({...base,hp:before,guts:before,turnBuffs:{melosoFullRecoveryMult:0.5}});
  assert.strictEqual(r.hp, after);
  assert.strictEqual(r.guts, after);
}

console.log('meloso breeder check: OK');
