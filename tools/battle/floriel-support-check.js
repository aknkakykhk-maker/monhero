// フロリエルの勇者特性「花開く意志」の、味方全員への支援(ガッツ回復・会心率)を確かめる。ブラウザは使わない。
//   仕様: docs/spec/FLORIEL_TRAIT_REVISION.md の7節
//
//   node tools/battle/floriel-support-check.js
//
// 60-app.jsx の本物の処理(咲く・回復する・会心の抽選)を切り出し、
// クラシックとタクティクスの両方で1ターンずつ動かす。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const P = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const read = (f) => fs.readFileSync(path.join(P, f), 'utf8');
const app = read('60-app.jsx'), entries = read('22-enemy-and-bond-entries.jsx'), units32 = read('32-tactics-units.jsx'), battle = read('71-screen-battle.jsx');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail !== '' ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error(`切り出せない: ${a}`); return src.slice(i, j); };
const near = (a, b) => Math.abs(a - b) < 1e-9;

const guardLine = app.split('\n').find((l) => l.includes('flowerGuard=true;'));
// 会心の抽選は2か所(ふつうの攻撃・あつの挑発)。式の中の「抽選に使う率」だけを取り出す
const critLines = app.split('\n').filter((l) => l.includes('rollCrit:()=>Math.random()<')).map((l) => {
  const from = l.indexOf('rollCrit:()=>Math.random()<') + 'rollCrit:()=>Math.random()<'.length;
  let depth = 0, i = from;
  for (; i < l.length; i++) { if (l[i] === '(') depth++; if (l[i] === ')') { depth--; if (depth === 0) break; } }
  return l.slice(from, i + 1);
});

const make = (mode, party, hero) => {
  const c = { FLORIEL_OPEN: true, console };
  vm.createContext(c);
  vm.runInContext(`${units32}
${cut(entries, 'const FLORIEL_FLOWER_MAX', '// 黒音符の効き目')}
const MODE=${JSON.stringify(mode)}; const runMode=MODE; const isTacticsMode=(m)=>m==='tactics';
let slots=${JSON.stringify(party)}; let mainHero=slots[${hero}]; const heroDist=${hero};
let waveBuffs={}, nextWave={}; let turnCount=1; let guts=0, maxGuts=1000;
const tacticsUnitsRef={current:slots.map(m=>m?{id:m.id,hp:100,maxHp:100,guts:0,maxGuts:m.maxGuts,atk:100,def:50}:null)};
const popups=[]; const addPopup=(t)=>popups.push(t);
const setWaveBuffs=(f)=>{ nextWave=typeof f==='function'?f(nextWave):f; };
const liveEffectiveMaxGuts=()=>maxGuts; const gainGuts=(n)=>{ guts=Math.min(maxGuts,guts+n); };
const tacticsRateHeal=(h,g,d)=>{ const r=rateHealTacticsBoard(tacticsUnitsRef.current,h,g,d); tacticsUnitsRef.current=r.units; return {hp:r.hp,guts:r.guts,total:0}; };
const traitOwnerOf=(mon)=>(isTacticsMode(runMode)?(mon?.id||null):(mainHero?.id||null));
${cut(app, '  // 花開く意志(フロリエル)の持ち主の枠。', '  // 黒音符の効き目(持ち主本人')}
let exMult=1; const tacticsExLiveRef={current:{enabled:true,now:{wave:1,turn:1}}}, tacticsExStateRef={current:null};
const tacticsExPartyBuffNow=()=>({dmg:1,critRate:exMult}), tacticsExCrossMultNow=()=>1;
${cut(app, '  const tacticsExMultiBuffNow = (slotIdx) => {', '  // パンドラの箱の悪魔側の力')}
const render=()=>{ waveBuffs=nextWave; };
const useEx=()=>{ setWaveBuffs(p=>({...p,florielFlowers:0})); render(); };
const cardsPhase=(cards)=>{ let flowerGuard=false;
  for(const entry of cards){ const {card,slotIdx}=entry;
${guardLine}
  }
${cut(app, '    if(flowerGuard){\n', '    if(rondo?.flowers===3){')}
  return flowerGuard; };
const turnEnd=(immediateEffects)=>{ let didRegen=false;
${cut(app, '    // 花開く意志(フロリエル): 咲いている花の数ぶん', '    if (didRegen) {')}
  turnCount++; render(); return didRegen; };
const playTurn=(cards=[])=>turnEnd({florielBloomed:cardsPhase(cards)});
const flowers=()=>florielSupportNow().flowers;
const wave=()=>{ nextWave={}; turnCount=1; render(); };
const resetGuts=()=>{ guts=0; tacticsUnitsRef.current=tacticsUnitsRef.current.map(u=>u?{...u,guts:0}:u); };
const gutsNow=()=>isTacticsMode(runMode)?tacticsUnitsRef.current.map(u=>u?u.guts:null):guts;
const critRate=(expr,base,o={})=>{ const card={crit:base}, slotIdx=0, stunMon=slots[0], activeMon=slots[0], soulAttack={critRateBonus:o.soul||0}, critRateBonus=o.soul||0;
  exMult=o.mult||1; const getPermaBuff=()=>0, blackNoteEffectAt=()=>({critAdd:0}), kyubiAttackAt=()=>({critAdd:0});
  return eval(expr); };
const down=(i)=>{ tacticsUnitsRef.current=tacticsUnitsRef.current.map((u,k)=>k===i?{...u,hp:0,downed:true}:u); };
globalThis.api={playTurn,useEx,wave,flowers,resetGuts,gutsNow,critRate,down,setFlowers:(v)=>{ nextWave={florielFlowers:v}; render(); },turn:()=>turnCount,popups,freezeTurn:()=>{turnCount--;}};`, c);
  return c.api;
};

const FL = { id: 'Floriel', maxGuts: 140 }, GO = { id: 'Golem', maxGuts: 99 }, PI = { id: 'Pixie', maxGuts: 203 };
const guard = (slotIdx, type = 'guard') => ({ card: { type }, slotIdx });
check('会心の抽選は2か所とも見つかる', critLines.length === 2, critLines.length);

for (const mode of ['classic', 'tactics']) {
  const label = mode === 'classic' ? 'クラシック' : 'タクティクス';
  const g = make(mode, [FL, GO, PI, null], 0);
  const expect = (rate) => (mode === 'classic' ? Math.floor(1000 * rate) : [Math.floor(140 * rate), Math.floor(99 * rate), Math.floor(203 * rate), null]);
  const same = (rate) => JSON.stringify(g.gutsNow()) === JSON.stringify(expect(rate));
  const crit = (base, o) => critLines.map((e) => g.critRate(e, base, o));

  g.wave();
  check(`${label}: WAVEの始めは花1輪`, g.flowers() === 1);
  g.playTurn();
  check(`${label}: 花1輪で5%回復(最大ガッツごと・1ターンに1回)`, same(0.05), JSON.stringify(g.gutsNow()));
  check(`${label}: 花1輪で会心率×1.1`, crit(0.45).every((v) => near(v, 0.45 * 1.1)));
  g.resetGuts(); g.playTurn([guard(0), guard(0, 'weak_guard')]);
  check(`${label}: ガードで2輪(同じターンに2枚でも1輪)。咲いた後の数で10%回復`, g.flowers() === 2 && same(0.1), JSON.stringify(g.gutsNow()));
  check(`${label}: 花2輪で会心率×1.2`, crit(0.45).every((v) => near(v, 0.45 * 1.2)));
  g.resetGuts(); g.playTurn([guard(0, 'weak_guard')]);
  check(`${label}: 満開で15%回復`, g.flowers() === 3 && same(0.15), JSON.stringify(g.gutsNow()));
  check(`${label}: 満開で会心率45%→58.5%(足し算ではない)`, crit(0.45).every((v) => near(v, 0.585)), crit(0.45).join('/'));
  g.resetGuts(); g.playTurn([guard(0)]); g.playTurn([guard(0)]);
  check(`${label}: 3輪を超えない・倍率も重ならない`, g.flowers() === 3 && crit(0.45).every((v) => near(v, 0.585)));
  check(`${label}: ほかの会心の足し算の後に掛け、100%で止まる`, crit(0.3, { soul: 0.1, mult: 1.5 }).every((v) => near(v, 0.4 * 1.5 * 1.3)) && crit(0.9).every((v) => v === 1));
  g.wave(); g.playTurn([guard(1), { card: { type: 'atk' }, slotIdx: 0 }]);
  check(`${label}: ほかの子のガード・フロリエルの攻撃では咲かない。WAVEが変われば1輪に戻る`, g.flowers() === 1);
  g.playTurn([{ ...guard(0), aiCopy: true }]);
  check(`${label}: AIコピーのガードでは咲かない`, g.flowers() === 1);
  for (const bad of [undefined, null, NaN, '2', {}, Infinity]) { g.setFlowers(bad); if (g.flowers() !== 1) check(`${label}: 壊れた値 ${String(bad)}`, false, g.flowers()); }
  g.setFlowers(9); const hi = g.flowers(); g.setFlowers(-4);
  check(`${label}: 花の数が無い・壊れていても1輪、範囲の外は0〜3`, hi === 3 && g.flowers() === 0);
}
{
  const g = make('tactics', [FL, GO, PI, null], 0);
  g.wave(); g.playTurn([guard(0)]); g.playTurn([guard(0)]); g.resetGuts(); g.useEx();
  check('EXで花を使い切ると、会心率もガッツも支援が止まる', g.flowers() === 0 && critLines.every((e) => near(g.critRate(e, 0.45), 0.45)));
  g.playTurn();
  check('EXのあとガードしなければ、回復は0のまま', JSON.stringify(g.gutsNow()) === '[0,0,0,null]');
  g.playTurn([guard(0)]);
  check('EXのあとガードすると1輪から支援が戻る(5%)', g.flowers() === 1 && JSON.stringify(g.gutsNow()) === '[7,4,10,null]', JSON.stringify(g.gutsNow()));
  g.wave(); g.useEx(); g.resetGuts(); g.playTurn([guard(0)]);
  check('EXと同じターンのガードも、使う→咲く の順で1輪', g.flowers() === 1 && JSON.stringify(g.gutsNow()) === '[7,4,10,null]');
  g.wave(); g.playTurn([guard(0)]); g.freezeTurn(); g.playTurn([guard(0)]);
  check('時間を止めて同じターンをくり返しても、2輪目は咲かない', g.flowers() === 2);
  g.wave(); g.resetGuts(); g.down(1); g.playTurn();
  check('倒れている仲間のガッツは戻らない', JSON.stringify(g.gutsNow()) === '[7,0,10,null]', JSON.stringify(g.gutsNow()));
  g.down(0); g.resetGuts(); g.playTurn();
  check('フロリエルが倒れているあいだは支援が止まる', g.flowers() === 0 && g.gutsNow()[2] === 0);
  const ally = make('tactics', [GO, FL, null, null], 0);
  check('タクティクスは勇者モンでなくても働く', ally.flowers() === 1);
}
{
  const ally = make('classic', [GO, FL, null, null], 0); ally.playTurn([guard(1)]);
  check('クラシックは勇者モンにした時だけ働く(ほかの特性と同じ)', ally.flowers() === 0 && ally.gutsNow() === 0);
  for (const mode of ['classic', 'tactics']) {
    const none = make(mode, [GO, PI, null, null], 0); none.playTurn([guard(0)]);
    check(`フロリエルのいない編成は何も変わらない(${mode})`, none.flowers() === 0 && critLines.every((e) => near(none.critRate(e, 0.45), 0.45)) && [].concat(none.gutsNow()).every((v) => !v) && none.popups.length === 0);
  }
}
// 結線(切り出して動かせない所)
check('WAVEの始めに花の入れ物を空にする', cut(app, '    setTurnCount(1); setSelectedCards([]);', '// WAVE毎リセットのバフ').includes('setWaveBuffs({});'));
check('EXは花をすべて使い、使った数を控える', app.includes("setWaveBuffs(p=>({...p,florielFlowers:0}));") && app.includes('bloom={flowers,allies,owner:slotIdx};'));
check('咲いたことを敵の番(ターンの終わり)へ渡す', app.includes('florielBloomed:flowerGuard,'));
check('花の数と効き目が、どちらの戦いの画面にも出る', battle.includes("put(florielSupport.slot, 'flower', florielSupport.flowers)") && battle.includes("chip('floriel',") && app.includes('florielSupport={florielOwnerSlot()!=null?'));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
