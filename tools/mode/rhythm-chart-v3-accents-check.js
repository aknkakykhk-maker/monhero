#!/usr/bin/env node
// Rev.50 の打点・手の仕上げを小さい入力で検査。曲・書き出しファイルは触らない。
'use strict';
const assert=require('node:assert/strict');
const {spaceRuns,alignOnsets,chartOnsets,strongBassBeat}=require('./rhythm-chart-v3-onsets.js');
const {toRuntimeChart}=require('./rhythm-chart-review.js');
const {heldBandBlocked,sideHeightSwitch}=require('./rhythm-chart-hand-rules.js');
const {settleFastSide,toRuntime}=require('./rhythm-hell-mix.js');
const {CHART_REVISION_LATEST}=require('./rhythm-chart-v3-revision.js');

const timing={beatMs:400,beatZeroMs:0,gridMs:100,subdivisionsPerBeat:4,beatsPerBar:4};
const hit=(grid,strength,character='PUNCH')=>({grid,timeMs:grid*100,gridOffsetMs:0,strength,character});
const run=(middle,last)=>spaceRuns([hit(0,1),middle,last,hit(6,.2),hit(8,1)],
  {lattice:2,maxRun:2},4).map(o=>o.grid);
assert.deepEqual(run(hit(2,.2),hit(4,1)),[0,4,8]);
assert.deepEqual(run(hit(2,.2,'FULL'),hit(4,1)),[0,2,8]);
assert.deepEqual(run(hit(2,.75),hit(4,.8)),[0,2,8]);
assert.equal(strongBassBeat(hit(4,.8),'NORMAL',4),true);
assert.equal(strongBassBeat(hit(4,.79),'EASY',4),false);
assert.equal(strongBassBeat(hit(2,1),'EASY',4),false);
assert.equal(strongBassBeat(hit(4,1),'HARD',4),false);

const raw=Object.freeze({...hit(4,1),share:{low:.8}});
const [shifted]=alignOnsets({timing,onsets:[raw]},12,{active:true,at:()=>-110});
assert.equal(shifted.grid,5);
assert.equal(shifted.timeMs,400);
assert.equal(shifted.gridOffsetMs,-2);
const audio={timing,onsets:[hit(4,.5),{...hit(4,1,'FULL'),timeMs:444,gridOffsetMs:44},hit(14,.7)]};
const {traitsByGrid}=chartOnsets(audio,CHART_REVISION_LATEST);
assert.equal(traitsByGrid.get(4).strength,.5);
assert.equal(traitsByGrid.get(4).release,false); // 候補外でも44ms後の音で切れ目ではなくなる

const hold={type:'HOLD',grid:10,durationGrids:10,subLane:0,subLaneWidth:2,
  holdPoints:[{grid:10,subLane:0,subLaneWidth:2},{grid:15,subLane:0,subLaneWidth:6},{grid:20,subLane:0,subLaneWidth:6}]};
const tap={type:'TAP',grid:15,subLane:3,subLaneWidth:2};
const blocked=n=>heldBandBlocked(toRuntimeChart({notes:[hold,n]},audio).notes).length;
assert.equal(blocked(tap),1);
assert.equal(blocked({...tap,subLane:7}),0);

const notes=[{k:'t',t:1000,sub:0,w:2,sky:0,mon:1},{k:'t',t:1120,sub:0,w:2,sky:1}];
const original=structuredClone(notes);
assert.equal(sideHeightSwitch(toRuntime(notes)).length,1);
assert.equal(settleFastSide(notes,400).after,0);
assert.equal(sideHeightSwitch(toRuntime(notes)).length,0);
assert.deepEqual(notes[0],original[0]);
assert.deepEqual(notes.map(n=>n.t),[1000,1120]);
assert.equal(settleFastSide(notes,400).actions.length,0);
console.log('OK 強拍・連打上限・テンポ補正・余韻・帯の幅・HELLの持ち替え');

const {alternateQuickTaps,fromRuntime,toRuntime:ground}=require('./rhythm-chart-flow-fix.js');
const {fastSameSide}=require('./rhythm-chart-hand-rules.js');
const taps=gap=>fromRuntime([0,1,2,3].map(k=>({type:'TAP',timeMs:2000+k*gap,subLane:2,subLaneWidth:2})));
const quick=taps(89);
assert.equal(fastSameSide(ground(quick)).length,3);
assert.equal(alternateQuickTaps(quick,400).length,2);
assert.equal(fastSameSide(ground(quick)).length,0);
assert.deepEqual(quick.map(n=>n.t),[2000,2089,2178,2267]);
assert.deepEqual(alternateQuickTaps(quick,400),[]);
assert.deepEqual(alternateQuickTaps(taps(90),400),[]);
const protectedTaps=taps(80);
protectedTaps[0].mon=1;
protectedTaps.push({...protectedTaps[1],sub:8});
alternateQuickTaps(protectedTaps,400);
assert.deepEqual([0,1,4].map(k=>protectedTaps[k].sub),[2,2,8]);

const {PATTERNS,phraseChoices,shapeCandidatesFor,maxStepOf,baseRange}=require('./rhythm-chart-v3-patterns.js');
const variants=PATTERNS.filter(p=>p.phrase);
assert.equal(new Set(variants.map(p=>p.id)).size,16);
for(const p of variants)for(let n=p.minLength;n<=p.maxLength;n++){
  const seq=p.lanes(n),{from,to}=baseRange(seq);
  assert.equal(seq.length,n);
  assert(from<=to&&maxStepOf(seq)<=3);
}
const shapeInput={length:4,heights:[.2,.7,.4,.3],maxStep:2,fastest:true};
const traits=[hit(0,.8),hit(1,.3),hit(2,.5),hit(3,.2)];
const phrase=phraseChoices({...shapeInput,traits,role:'body',fill:false});
const ranked=shapeCandidatesFor({...shapeInput,phrase});
assert.equal(ranked[0].pattern.id,'early_turn');
assert(!shapeCandidatesFor(shapeInput).some(x=>x.pattern.phrase));
assert(!shapeCandidatesFor({...shapeInput,phrase,maxStep:1}).some(x=>x.step>1));
assert(phraseChoices({...shapeInput,traits,fill:true}).has('fan_gather'));
assert(!phraseChoices({...shapeInput,traits,role:'climax'}).has('fan_return'));
assert(phraseChoices({...shapeInput,traits:[{...traits[0],accent:true},...traits.slice(1)],role:'climax'}).has('fan_return'));
console.log('OK 速い単打・同時押しの保護・旋律と区切りで選ぶ16の型・歩幅');
const {pitchGridAt}=require('./rhythm-chart-v3-onsets.js');
assert.equal(pitchGridAt(50,{active:true,at:g=>g===50?-620:0},100),44);
assert.equal(pitchGridAt(50,{active:false},100),50);
const endTraits=Array.from({length:6},(_,i)=>({...hit(i,.5),phraseEnd:i===5}));
const endPhrase=phraseChoices({heights:[],traits:endTraits,fastest:false});
assert(shapeCandidatesFor({length:6,heights:[],phrase:endPhrase,maxStep:1}).slice(0,4).some(x=>x.pattern.id==='long_wave'));
console.log('OK テンポ補正後の音高・長い語尾の候補');

const crowded=[
  {k:'s',hand:'L',pts:[[1000,3,2,1,0],[1475,3,3,1,0],[1554,4,3,1,0],[1634,4.5,3,1,0],[2240,3.5,2,0,0]]},
  {k:'t',t:1317,w:4,sub:6,sky:0}];
assert.equal(settleFastSide(structuredClone(crowded),317,[[1000,1600]]).actions.length,0);
const clear=settleFastSide(crowded,317);
assert.equal(clear.before,1);
assert.equal(clear.after,0);
assert.equal(crowded[1].w,3);
assert.equal(crowded[1].t,1317);
const crossing=[
  {k:'s',hand:'R',pts:[[1000,1.5,3,0,0],[1305,1,2,0,0],[1915,1.5,2,0,0],[2220,0,2,0,0]]},
  {k:'t',t:1305,sub:5,w:4,sky:0,mon:3},{k:'t',t:1915,sub:0,w:2,sky:0}];
const backup=structuredClone(crossing),finish=settleFastSide(crossing,305);
assert.equal(finish.blockedBefore,1);
assert.equal(finish.blockedAfter,0);
assert.equal(crossing[0].hand,'L');
assert.deepEqual(crossing[0].pts,backup[0].pts);
assert.deepEqual(crossing[1],backup[1]);
assert.equal(settleFastSide(crossing,305).actions.length,0);
console.log('OK 山場の内外・空中との重なり・押さえ中の交差とスライドの担当');
const twoOnly={pairsOnly:true};
assert.equal(alternateQuickTaps(taps(80).slice(0,2),400,twoOnly).length,1);
assert.equal(alternateQuickTaps(taps(80).slice(0,3),400,twoOnly).length,0);
assert.equal(alternateQuickTaps(taps(80).slice(0,2),400,{...twoOnly,windows:[[2000,2150]]}).length,0);
const skyPair=taps(80).slice(0,2);
skyPair[0].sky=1;
assert.equal(alternateQuickTaps(skyPair,400,twoOnly).length,0);
console.log('OK HELLの地上の2打だけを対象にする条件');
