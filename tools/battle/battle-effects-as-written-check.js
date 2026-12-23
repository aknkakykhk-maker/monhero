// 技・特性・カードの効き目が、画面の説明どおりに働くかを確かめる(2026-12-22)。ブラウザは使わない。
//
//   node tools/battle/battle-effects-as-written-check.js
//
// 計算の部品は本番のソースから切り出して動かし、画面の側の結線は文字で見る。
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const P = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const read = (f) => fs.readFileSync(path.join(P, f), 'utf8');
const app = read('60-app.jsx'), battle = read('71-screen-battle.jsx'), rules = read('19-difficulties-and-rules.jsx'), points = read('18-points-and-auto.jsx');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); return i >= 0 && j > i ? src.slice(i, j) : ''; };
const near = (a, b) => Math.abs(a - b) < 1e-9;

// ① 間合い適性: 全員ぶんを、そのWAVEの率で数え直す
{
  const c = { applyNightmareSignedModifier: (pct, rule, w) => (rule ? pct * (pct > 0 ? (w >= 7 ? 0.25 : 0.35) : (w >= 7 ? 3 : 2.5)) : pct), aptGradeToPct: (g) => ({ C: 0, M: 0.25, G: -0.2 }[g]), RANGE_LABELS: ['零', '近', '中', '遠'] };
  vm.createContext(c);
  vm.runInContext(`${cut(points, 'const getMonsterAptPct', '// 補正値の表示用文字列')};globalThis.f=partyAptPctAt;`, c);
  const mons = [{ distAptitude: ['M', 'C', 'G', 'C'] }, null, { distAptitude: ['M', 'G', 'C', 'C'] }, undefined];
  const w6 = c.f(mons, 'X', 6), w7 = c.f(mons, 'X', 7);
  check('適性はWAVEの段が変わると率も変わる(空きの枠は数えない)', near(w6[0], 0.175) && near(w7[0], 0.125) && near(w6[2], -0.5) && near(w7[2], -0.6) && w7[3] === 0, JSON.stringify(w7));
  const init = cut(app, 'const initBattle = ', 'setTurnBuffs({}); writeNextTurnBuffs({}); // WAVE毎');
  check('WAVEの始めに数え直し、通常技の段もその値で決める', /const stagedApt = extremeWaveStage\(stagedRule\) \? partyAptPctAt\(currentSlots, stagedRule, w\) : null;/.test(init) && init.includes('if (stagedApt) setDistAptPct(stagedApt);') && init.includes('computeAtkTier(currentSlots, dist, stagedApt || aptPctOverride)'));
}
// ② 適性が悪すぎても、ふつうの10%は通る
{
  const c = {}; vm.createContext(c);
  vm.runInContext(`${cut(rules, 'const DIST_BONUS_MULT_MIN', 'const extremeRuleSetting')};globalThis.f=distBonusMultOf;`, c);
  check('距離の補正の倍率は0.1を下回らず、ふつうの範囲は変わらない', near(c.f(0, -1.4), 0.1) && near(c.f(0.1, -2), 0.1) && near(c.f(0.2, 0.25), 1.45) && near(c.f(0, -0.2), 0.8) && near(c.f(undefined, undefined), 1));
  check('ダメージの計算がその倍率を使う', app.includes('const distBonusMult=distBonusMultOf(distDmgBonus[slotIdx],aptForSlot[slotIdx]);'));
}
// ③ 次のターンの軽減は、使う順番で変わらない
{
  const c = { buffs: {} }; vm.createContext(c);
  vm.runInContext(`const writeNextTurnBuffs=(f)=>{buffs=f(buffs);};${cut(app, 'const multiplyNextTakenMult', '\n  const setImmediateTurnBuff')};globalThis.f=(list)=>{buffs={};list.forEach(multiplyNextTakenMult);return buffs.takenDamageMult;};`, c);
  check('軽減 0.7 と 0.5 は、どちらを先に使っても 0.35', near(c.f([0.7, 0.5]), 0.35) && near(c.f([0.5, 0.7]), 0.35) && near(c.f([0.5]), 0.5));
  check('メロソ・贖罪・大樹の加護が、上書きせずに掛け合わせる', !app.includes("setNextTurnBuff('takenDamageMult'") && !app.includes("setTacticsNextSlotBuff(slotIdx,'takenDamageMult'") && (app.match(/multiplyNextTakenMult\(/g) || []).length >= 4);
}
// ④ 分け合いと狐火の盾(予告と実際が同じ関数)
{
  const parts22 = read('22-enemy-and-bond-entries.jsx');
  const c = { isTacticsMode: () => true, runMode: 'tactics', KYUBI_MONSTER_ID: 'Kyubi', normalizeTacticsUnit: (u) => u, kyubiRef: { current: { kitsunebi: { 1: { fires: 2 } } } },
    tacticsUnitsRef: { current: [{ id: 'Orihime' }, { id: 'Kyubi' }, null, { id: 'Golem' }] }, kitsunebiOnHit: (k) => (k && k.fires > 0 ? { next: { fires: k.fires - 1 }, takenMult: 0.5 } : { next: k, takenMult: 1 }) };
  c.orihimeBonds = () => [{ up: true, effect: { share: true }, selfSlot: 0, partnerSlot: 3 }];
  vm.createContext(c);
  vm.runInContext(`${cut(parts22, 'const shareOrihimeDamage', '// 星合の刻')};${cut(app, 'const tacticsShareHit', '// その枠の子が絆の2体')};globalThis.f=tacticsShareHit;`, c);
  const a = c.f(0, 353, [0]), both = c.f(0, 353, [0, 3]), k = c.f(1, 300, [1]), other = c.f(1, 0, [1]);
  check('相方と半分ずつ受け、合計は変わらない', a.mine + a.partner === 353 && a.partnerSlot === 3 && a.mine === 177);
  check('2体とも当たる攻撃では分け合わない', both.mine === 353 && both.partner === 0);
  check('狐火があれば半分だけ受ける。数を見るだけでは狐火を減らさない', k.mine === 150 && k.fire === true && c.kyubiRef.current.kitsunebi[1].fires === 2 && other.fire === false);
  c.tacticsUnitsRef.current[3].downed = true;
  check('倒れた相方とは分け合わない', c.f(0, 353, [0]).partner === 0);
  check('実際の受けと予告が、同じ関数を通る', app.includes('const share=tacticsShareHit(slotIdx,fd,targets);') && battle.includes('tacticsShareHit(slotIdx, reduced, aimedSlots)') && battle.includes('const taken = share ? share.mine : reduced;') && app.includes("writeKyubi('kitsunebi',k,after.next);"));
}
// ⑤ 結線
const spawn = cut(app, 'const spawnEnemy = ', '勇者特性「トリックスタート」');
const turn = cut(app, 'const processTurn = async', 'const runAutoTurnOnce');
check('眼力が当たったターンは、敵の番へスタンが渡る', /stunnedThisTurnRef\.current = false;[\s\S]*?TACTICS_INTIMIDATE_RATE\) \{\s*stunnedThisTurnRef\.current = true;/.test(turn) && turn.includes('immediateStun=stunnedThisTurnRef.current,') && turn.includes('stun:immediateStun'));
check('「動けない敵へ」は、同じターンに付いたスタンも見る', app.includes("enemyImmobile:!!getTurnBuff('stunEnemy',false)||stunnedThisTurnRef.current||") && (turn.match(/immediateStun=true; stunnedThisTurnRef\.current=true;/g) || []).length === 2);
check('そのスタンは、次のターンの予定にも次のWAVEにも残らない', /await handleEnemyTurn\([\s\S]{0,900}?stunnedThisTurnRef\.current=false;/.test(turn) && spawn.includes('resetReikon(); stunnedThisTurnRef.current=false;'));
check('あつの挑発も、ふつうの攻撃と同じ「当たったとき」の処理を通る', (turn.match(/onOwnAttackLanded\(slotIdx,/g) || []).length === 2 && ['gainSweetStack(slotIdx,monId,card,true)', 'gainKusabi(slotIdx,monId)', 'rollKogare(', 'writeEnemyConfuse('].every((t) => cut(turn, 'const onOwnAttackLanded', '\n    };').includes(t)));
check('時間を止めたターンは、ききの応援・きゅうこの譜面の残りを減らさない', turn.indexOf('const timeStoppedTurn=') < turn.indexOf('await handleEnemyTurn(') && /if\(!timeStoppedTurn\) writePermaBuffs\(p=>p\.kikiCardBonusTurns/.test(turn) && /if\(!timeStoppedTurn\) writePermaBuffs\(p=>p\.kyukoCutTurns/.test(turn));
check('相方が引き受ける予定の量も、相方の枠に出る', battle.includes('plannedSharedHit(i)') && battle.includes('share.partnerSlot === slotIdx ? sum + share.partner'));
check('分け合った相方も、シールドと根性で受け止めてからライフが減る', app.includes('const pd=absorbHitAt(share.partnerSlot,share.partner);') && app.includes('fd=absorbHitAt(slotIdx,fd);') && ['spendTacticsExShield(', 'spendTacticsExKonjo('].every((t) => cut(app, 'const absorbHitAt=', 'targets.forEach(slotIdx=>{').includes(t)));
check('WAVEの始めに、倒したターンの逢瀬を数えて記録を空にし、霊魂を消す', spawn.includes('settleOrihimeOuse(); resetReikon();'));
const trick = cut(app, '勇者特性「トリックスタート」(ゴースト・スプーキー)の抽選', '// defValは');
check('トリックスタートの抽選は、画面ではなく戦いの段階で動く', trick.includes("if (runStage !== 'BATTLE') return;") && trick.includes('[runStage, wave, turnCount, runMode, mainHero?.id]') && !trick.includes('gameState'));
const tier = cut(app, 'const appliedAtkTierRef', '// 通常攻撃・距離攻撃カードの上位レベルは');
check('通常技の段は、最後に手札へ当てた段と比べる', tier.includes('appliedAtkTierRef.current = lvl;') && tier.includes('if (nAtkL === appliedAtkTierRef.current) return;'));
check('MAXのアシストカードは候補に出さず、値も上げない', !app.includes('while(pool.length<4&&activeCards.length>=4)') && app.includes('baseValue:nextEvo>t.evoLevel?t.baseValue+t.step:t.baseValue') && app.includes('if(availableTeachings.length===0){ initBattle('));
check('あつの挑発の予測は、アシストカードの効果の倍率まで掛ける', app.includes("if (card.subType==='stun_atsu') baseDmg=Math.floor(baseDmg*cardEffectMultiplier(card,halved)/(halved?0.5:1));"));
check('きゅうこの譜面を選ぶと、受ける予定が減る', /subType === 'cover_kyuko'\) \{\s*if \(Array\.isArray\(tacticsUnits\) && owner !== slotIdx\) return;/.test(battle) && app.includes('kyukoTakenMultAt={kyukoTakenMultAt}'));
check('花が0輪のときは、EXを使えない理由を花の数で出す', app.includes(':flower&&check.ok&&!(count>0)?{ok:false,reason:FLORIEL_NO_FLOWER_TEXT}:check;') && app.includes('if(!(flowers>0)){ addPopup(FLORIEL_NO_FLOWER_TEXT'));
check('全国ランキングへ送れなかったら、次に HOME へ戻ったとき送り直す', app.includes('if (runHighlights.rankingFailed) resendCheckedRef.current = false;') && app.includes('setTimeout(async () => { resendCheckedRef.current = true; await resendPendingRankingScores();'));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
