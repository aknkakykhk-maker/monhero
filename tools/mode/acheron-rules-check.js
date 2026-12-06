#!/usr/bin/env node
// ACHERON(アケロン・EREBUS と COCYTUS のあいだの段・2026-12-06 社長の決定)の正式設定・層のシールド・蘇り・ごほうび・
// 解放の順(EREBUS → ACHERON → COCYTUS)・COCYTUS を開いたままにする印を、本体helperを切り出して検査する。erebus-rules-check.js と同じ作り。
//   決めごと: 社長「今の強さ(COCYTUS)のまま、ウェーブ1と2のシールドを2枚減らしてみて」。強度500・敵ライフ50倍・1枚目の厚さ・攻撃の上がり方・
//   蘇り(デュラハン1回・ムー2回)は COCYTUS と同じ。層の枚数だけ W1・2 が 2枚(W3〜10 は5枚)。
//   ごほうび 経験値×155・ダイヤ×135・虹242・勇者の証5・種族チャレンジ初回155
const fs=require('fs');
const path=require('path');
const vm=require('vm');
const root=path.resolve(__dirname,'../..');
const source=fs.readFileSync(path.join(root,'monster-hero/src/game-system.jsx'),'utf8');
const help=fs.readFileSync(path.join(root,'monster-hero/data/help.js'),'utf8');
const changelog=fs.readFileSync(path.join(root,'monster-hero/data/changelog.js'),'utf8');
let failed=0;
const check=(name,ok,detail='')=>{console.log(`${ok?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!ok)failed++;};
const slice=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);if(a<0||b<=a)throw new Error(`section not found: ${from}`);return source.slice(a,b);};
const sandbox={DIFFICULTY_SETTINGS:{},RANGE_LABELS:['零','近','中','遠'],QUICK_GROWTH_MULT:1.1,isQuickMode:()=>false,isProMode:()=>false,PRO_RANKING_PREFIX:'Pro',EXTREME_MODE:{id:'extreme'},console};
vm.createContext(sandbox);
vm.runInContext([
  "const BATTLE_MODE_CHALLENGE='challenge',BATTLE_MODE_QUICK='quick',BATTLE_MODE_PRO='pro',BATTLE_MODE_SPECIES_CHALLENGE='speciesChallenge',"
  + "BATTLE_MODE_TACTICS='tactics',BATTLE_MODE_TACTICS_SPECIES='tacticsSpecies',BATTLE_MODE_TACTICS_PRO='tacticsPro';"
  + "const isTacticsMode=()=>false,isSpeciesChallengeMode=(m)=>m===BATTLE_MODE_SPECIES_CHALLENGE,isRaidJackMode=()=>false;",
  slice('const EXTREME_DIFFICULTIES = Object.freeze([','// ===== トレーニング'),
  slice('const TRAINING_PICK_COUNT','// 極限チャレンジの説明には'),
  slice('const EXTREME_RANKING_PREFIX','// ランキングの難易度キーから'),
  slice('const extremeBestScoreKey','const normalizeExtremeRecordValue'),
  slice('const isNightmareUnlocked','const normalizeBattleDifficulty'),
].join('\n'),sandbox);
const G=name=>vm.runInContext(name,sandbox);
const h=G('HELHEIM_SETTING'),under=G('helheimUnderworldRules');
const near=(a,b)=>Math.abs(a-b)<1e-9;
const revivalCount=G('extremeRevivalCount'),revive=G('extremeRevivedEnemyStats');
const adjust=G('extremeEnemyStatAdjust'),allyRate=G('extremeAllyMaxHpRate'),applyRate=G('applyAllyMaxHpRate');
const waveEnemy=G('extremeWaveEnemyMultiplier'),damage=G('extremeDamageTurnMultiplier');


const M=G('ACHERON_SETTING'),C=G('COCYTUS_SETTING'),rules=G('acheronStageRules'),coc=G('cocytusStageRules'),plan=G('extremeShieldLayerPlan');
const rush=G('extremeLayerRushHits');
check('基本設定(強度500・スコア×20・経験値×155・ダイヤ×135・虹242・EREBUSクリアで解放・冥界タブ)',M.available&&M.debugAvailable&&M.power===500
  &&M.score===20&&M.xp===155&&M.gold===135&&M.psyche===242&&M.unlockRequirement==='EREBUS'&&M.tab==='underworld'&&C.unlockRequirement==='ACHERON');
check('IDと動的キー(新しいキーで足す)',M.recordId===M.id&&M.rankingId===`Extreme${M.id}`
  &&G('extremeBestScoreKey')(M.id)==='mh_extreme_hs_ACHERON'&&G('extremeClearCountKey')(M.id)==='mh_extreme_clears_ACHERON'
  &&G('rankingDifficultyForMode')('extreme',M.id)==='ExtremeACHERON');
check('既存の段のキーとランキングの枠は変わらない',['EREBUS','COCYTUS'].every(id=>G('extremeRuleSetting')(id).rankingId===`Extreme${id}`&&G('extremeBestScoreKey')(id)===`mh_extreme_hs_${id}`));
check('極限の一覧と種族チャレンジの並びは EREBUS と COCYTUS のあいだ',(()=>{const ids=G('ALL_EXTREME_DIFFICULTIES').map(x=>x.id);const sp=G('SPECIES_CHALLENGE_DIFFICULTY_IDS');
  return ids.indexOf(M.id)===ids.indexOf('EREBUS')+1&&ids.indexOf('COCYTUS')===ids.indexOf(M.id)+1&&sp.indexOf(M.id)===sp.indexOf('EREBUS')+1&&sp[sp.length-1]==='COCYTUS';})()
  &&/'GOD','RAGNAROK','HELHEIM','ETERNAL','INFERNO','EREBUS','ACHERON','COCYTUS',/.test(source));
check('EREBUSクリアで解放・COCYTUSはACHERONクリアで解放',!G('isAcheronUnlocked')(0)&&G('isAcheronUnlocked')(1)&&!G('isCocytusUnlocked')(0,null,0)&&G('isCocytusUnlocked')(1,null,0));
check('種族チャレンジ: 初回クリア報酬155・EREBUSのあとに開く・COCYTUSはACHERONのあと',G('speciesChallengeFirstClearReward')(M.id)===155
  &&(()=>{const f=G('isSpeciesChallengeDifficultyUnlocked');return !f(M.id,['INFERNO'])&&f(M.id,['EREBUS'])&&!f('COCYTUS',['EREBUS'])&&f('COCYTUS',['ACHERON']);})());
check('クイックに入れない',G('QUICK_EXTREME_SETTINGS')[M.id]===undefined);
const cocBase=G('cocytusBaseStageRules');
check('強化する前のCOCYTUSと同じ: 敵ライフ50倍・デュラハン1.3倍・冥府・貫き・1枚目の厚さ・攻撃の上がり方',G('extremeEnemyStatAdjust')(M.id,'Dino').lifeRate===50&&near(G('extremeEnemyStatAdjust')(M.id,'Durahan').lifeRate,65)
  &&[1,3,9,10].every(w=>{const a=rules(w),b=cocBase(w);return a.level===b.level&&a.enemyMultiplier===b.enemyMultiplier&&a.pierceRate===b.pierceRate&&a.layerFirstRate===b.layerFirstRate&&a.layerAtkGain===b.layerAtkGain;}));
check('層の数: W1・2 だけ2枚(COCYTUS より2枚少ない)・W3〜10 5枚',[[1,2],[2,2],[3,5],[4,5],[5,5],[6,5],[7,5],[8,5],[9,5],[10,5]].every(([w,n])=>rules(w).shieldLayers===n)
  &&coc(1).shieldLayers===4&&coc(2).shieldLayers===4);
check('1枚目の厚さ: W1 は COCYTUS と同じ厚さで2枚、W3〜10 は強化前の COCYTUS のまま(W10 1枚目=最大ライフ×4.4)',(()=>{const a=plan(M.id,1,1000,500),c=plan('COCYTUS',1,1000,500),b=plan(M.id,10,1000,500);
  return a.layers.join()==='3000,3900'&&c.layers.length===4&&b.layers[0]===4400&&b.layers.length===5;})());
check('COCYTUS は WAVE3 から強化(W1・2 はそのまま・1枚目 3.9/4.9/5.7倍・攻撃+25%)',(()=>{const r=coc,b=cocBase;
  return [1,2].every(w=>JSON.stringify(r(w))===JSON.stringify(b(w)))&&[3,4,5,6,7,8].every(w=>r(w).layerFirstRate===3.9&&r(w).layerAtkGain===0.25)
    &&r(9).layerFirstRate===4.9&&r(10).layerFirstRate===5.7&&r(10).layerAtkGain===0.25&&r(10).shieldLayers===5&&plan('COCYTUS',10,1000,500).layers[0]===5700;})());
check('連撃は COCYTUS と同じ',rush(M.id,9,4)===2&&rush(M.id,10,4)===2&&rush(M.id,10,5)===3&&rush(M.id,3,5)===1);
check('蘇りはデュラハン1回・ムー2回(COCYTUS と同じ)',G('extremeRevivalCount')(M.id,9)===1&&G('extremeRevivalCount')(M.id,10)===2&&[3,5,7].every(w=>G('extremeRevivalCount')(M.id,w)===0));
check('蘇りの札の名前は「悲嘆の再起」',(()=>{const r=G('extremeRevivalRule')(M.id);return r&&r.reveal[9][0].name==='悲嘆の再起'&&r.reveal[10].every(x=>x.name==='悲嘆の再起');})());
check('COCYTUS を開いたままにする印(2nd・EREBUS のクリアから作る)',(()=>{
  const b=G('buildCocytusOpenKept2nd'),m=G('mergeCocytusOpenKept');
  const sp={species:{mocchi:{cleared:{EREBUS:true}},pixie:{cleared:{INFERNO:true}}}};
  const k=b({EREBUS:1},sp),z=b({INFERNO:3},{});
  const mm=m({extreme:false,species:['pixie']},k);
  return G('COCYTUS_OPEN_KEPT_2ND_KEY')==='mh_cocytus_open_kept_2nd_v1'&&G('COCYTUS_OPEN_KEPT_KEY')==='mh_cocytus_open_kept_v1'
    &&k.extreme===true&&k.species.join()==='mocchi'&&z.extreme===false&&mm.extreme===true&&mm.species.sort().join()==='mocchi,pixie'
    &&G('isCocytusUnlocked')(0,mm,0)&&G('cocytusKeptOpenIdsFor')(mm,'pixie').join()==='COCYTUS';})());
check('勇者の証は5個(極限・種族チャレンジ)',/extreme:Object\.freeze\(\{ GOD:1, RAGNAROK:2, HELHEIM:3, ETERNAL:4, INFERNO:5, EREBUS:5, ACHERON:5, COCYTUS:6 \}\)/.test(source)
  &&/speciesChallenge:Object\.freeze\(\{ GOD:1, RAGNAROK:2, HELHEIM:3, ETERNAL:4, INFERNO:5, EREBUS:5, ACHERON:5, COCYTUS:6 \}\)/.test(source));
check('ルール詳細: 先頭は層のシールドの欄',(()=>{const g=G('extremeRuleDetailGroups')(M.id);return g.length>0&&g[0].title==='層のシールド';})());
check('本体: 解放の連鎖(EREBUS → ACHERON → COCYTUS)と印の読み込み',source.includes("setting.id==='ACHERON'?acheronUnlocked:setting.id==='COCYTUS'?cocytusUnlocked:false")
  &&source.includes("setting.id==='ACHERON'&&!acheronUnlocked?`${EREBUS_SETTING.label}クリアで解放`")&&source.includes('isAcheronUnlocked(erebusClearCount)')
  &&source.includes('isCocytusUnlocked(acheronClearCount, cocytusOpenKept, cocytusRecord)')&&source.includes('loadCocytusKept(COCYTUS_OPEN_KEPT_2ND_KEY, buildCocytusOpenKept2nd)'));
check('見た目: カードの色・札・登場・蘇り',/\[data-underworld-card="ACHERON"\]/.test(source)&&source.includes("title: '🌊 ACHERON'")&&/ACHERON: Object\.freeze\(\{ glow:/.test(source)&&/ACHERON: Object\.freeze\(\{ icon: '🌊'/.test(source));
// 2026-12-06 社長「なになにの次の難易度の追加ぐらいでいい」: ヘルプの ACHERON は短い1つの説明だけ。COCYTUS の強化はヘルプにも更新履歴にも書かない(まだ誰も後半へ行っていない)
check('ヘルプと更新履歴',help.includes("title:'ACHERON', text:'EREBUSの次の難易度です。")&&help.includes('川のACHERON')&&changelog.includes("update_notice_acheron_v1")
  &&!/WAVE3から/.test(help.slice(help.indexOf("title:'COCYTUSの記録と報酬'"),help.indexOf("title:'COCYTUS専用ルール「凍土の再起」'"))));
check('助手のランキングの上限は22(本体とサーバ)',/const ASSISTANT_CHAT_RANKING_MAX = 22;/.test(source)
  &&/export const RANKING_PLAN_MAX = 22;/.test(fs.readFileSync(path.join(root,'supabase/functions/assistant-chat/ranking.js'),'utf8')));

console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
